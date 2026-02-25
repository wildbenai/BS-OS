from __future__ import annotations

import os
import re
from pathlib import Path
from typing import List

import psycopg

ROOT = Path('/home/ubuntu/.openclaw/workspace/knowledge/pa-brain/life_admin')


def parse_md_table(lines: List[str]) -> list[dict[str, str]]:
    if len(lines) < 2:
        return []
    headers = [h.strip() for h in lines[0].strip('|').split('|')]
    out = []
    for ln in lines[2:]:
        if '|' not in ln:
            continue
        vals = [v.strip() for v in ln.strip('|').split('|')]
        if len(vals) != len(headers):
            continue
        out.append(dict(zip(headers, vals)))
    return out


def extract_tables(md: str) -> list[list[dict[str, str]]]:
    blocks = []
    cur = []
    for ln in md.splitlines():
        if ln.strip().startswith('|'):
            cur.append(ln)
        else:
            if cur:
                blocks.append(parse_md_table(cur))
                cur = []
    if cur:
        blocks.append(parse_md_table(cur))
    return [b for b in blocks if b]


def upsert_person(cur, name: str, rel: str, source: str):
    cur.execute(
        """
        INSERT INTO life_people (full_name, relationship_to_ben, source_path)
        VALUES (%s,%s,%s)
        ON CONFLICT (full_name) DO UPDATE
          SET relationship_to_ben=COALESCE(EXCLUDED.relationship_to_ben, life_people.relationship_to_ben),
              source_path=EXCLUDED.source_path,
              updated_at=NOW()
        RETURNING id
        """,
        (name, rel, source),
    )
    return cur.fetchone()[0]


def migrate_key_dates(cur):
    path = ROOT / 'key_dates.md'
    md = path.read_text()
    tables = extract_tables(md)
    for table in tables:
        if {'Person', 'Relationship', 'Date', 'Type'}.issubset(table[0].keys()):
            for r in table:
                person = r.get('Person', '').strip()
                rel = r.get('Relationship', '').strip()
                date = r.get('Date', '').strip()
                typ = r.get('Type', '').strip() or 'Event'
                notes = r.get('Notes', '').strip()
                if not person or not date:
                    continue
                pid = upsert_person(cur, person, rel, str(path))
                cur.execute(
                    """
                    INSERT INTO life_key_dates (person_id, person_name_raw, event_type, event_date_text, is_exact, notes, source_path)
                    VALUES (%s,%s,%s,%s,%s,%s,%s)
                    ON CONFLICT (person_name_raw, event_type, event_date_text) DO UPDATE
                      SET notes=EXCLUDED.notes, source_path=EXCLUDED.source_path, updated_at=NOW()
                    """,
                    (pid, person, typ, date, ('~' not in date and 'TBD' not in date and 'Late' not in date), notes, str(path)),
                )
        elif {'Date', 'Type', 'Notes'}.issubset(table[0].keys()):
            for r in table:
                cur.execute(
                    """
                    INSERT INTO life_key_dates (person_name_raw, event_type, event_date_text, notes, source_path)
                    VALUES (%s,%s,%s,%s,%s)
                    ON CONFLICT (person_name_raw, event_type, event_date_text) DO UPDATE
                      SET notes=EXCLUDED.notes, source_path=EXCLUDED.source_path, updated_at=NOW()
                    """,
                    ('Ben/Jordi', r.get('Type','Event'), r.get('Date',''), r.get('Notes',''), str(path)),
                )


def migrate_contacts(cur):
    path = ROOT / 'key_contacts.md'
    md = path.read_text()
    for t in extract_tables(md):
        if 'Name' in t[0].keys():
            for r in t:
                name = r.get('Name','').strip('* ').strip()
                if not name:
                    continue
                rel = r.get('Role / Context') or r.get('Relationship') or r.get('Context') or ''
                cat = 'business' if any(k in (rel or '').lower() for k in ['business','partner','developer','client']) else None
                cur.execute(
                    """
                    INSERT INTO life_people (full_name, relationship_to_ben, category, notes, source_path)
                    VALUES (%s,%s,%s,%s,%s)
                    ON CONFLICT (full_name) DO UPDATE
                      SET relationship_to_ben=COALESCE(EXCLUDED.relationship_to_ben, life_people.relationship_to_ben),
                          category=COALESCE(EXCLUDED.category, life_people.category),
                          notes=COALESCE(EXCLUDED.notes, life_people.notes),
                          source_path=EXCLUDED.source_path,
                          updated_at=NOW()
                    """,
                    (name, rel, cat, r.get('Notes',''), str(path)),
                )


def migrate_preferences(cur):
    path = ROOT / 'gift_preferences.md'
    md = path.read_text()

    # Bullet preference lines like: - Brand: Nude Lucy
    section = None
    subject = None
    for ln in md.splitlines():
        if ln.startswith('## '):
            subject = ln.replace('##', '').strip()
            continue
        if ln.strip().startswith('- ') and ':' in ln:
            key, val = ln.strip()[2:].split(':', 1)
            key = key.strip().lower().replace(' ', '_')
            val = val.strip()
            if subject and val and val.upper() != 'TBD':
                cur.execute(
                    """
                    INSERT INTO life_preferences (subject, preference_key, preference_value, strength, source_path)
                    VALUES (%s,%s,%s,%s,%s)
                    ON CONFLICT (subject, preference_key, preference_value) DO UPDATE
                      SET updated_at=NOW(), source_path=EXCLUDED.source_path
                    """,
                    (subject, key, val, 3, str(path)),
                )


def migrate_routines(cur):
    path = ROOT / 'weekly_schedule.md'
    md = path.read_text()
    # Explicit recurring blocks
    if 'Sunday night' in md:
        cur.execute(
            """
            INSERT INTO life_routines (routine_name, cadence, day_of_week, time_text, owner, action_text, source_path)
            VALUES (%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT (routine_name) DO UPDATE SET updated_at=NOW(), action_text=EXCLUDED.action_text
            """,
            ('Sailing weather check', 'weekly', 'Sunday', 'night', 'Ben', 'First weather/wind check for Friday sailing', str(path)),
        )


def seed_decision_signals(cur):
    signals = [
        ('work', 'priority_lens', 'revenue', 1.5, 'Ben prioritizes leverage/revenue over distraction'),
        ('work', 'priority_lens', 'leverage', 1.5, 'Ben prioritizes leverage/revenue over distraction'),
        ('work', 'priority_lens', 'distraction_penalty', 1.2, 'Avoid low-leverage context switching'),
        ('family', 'gift_style', 'personal_thoughtful', 1.4, 'Prefers personal gifts with lead time'),
    ]
    for d, k, v, w, r in signals:
        cur.execute(
            """
            INSERT INTO life_decision_signals (domain, signal_key, signal_value, weight, rationale, source_path)
            VALUES (%s,%s,%s,%s,%s,%s)
            ON CONFLICT (domain, signal_key, signal_value) DO UPDATE
              SET weight=EXCLUDED.weight, rationale=EXCLUDED.rationale, updated_at=NOW()
            """,
            (d, k, v, w, r, 'memory+user-profile'),
        )


def main():
    dsn = os.getenv('RAG_DATABASE_URL')
    if not dsn:
        raise RuntimeError('RAG_DATABASE_URL required')

    with psycopg.connect(dsn) as conn, conn.cursor() as cur:
        sql = Path('/home/ubuntu/.openclaw/workspace/rag/sql/003_lifeos.sql').read_text()
        cur.execute(sql)

        migrate_key_dates(cur)
        migrate_contacts(cur)
        migrate_preferences(cur)
        migrate_routines(cur)
        seed_decision_signals(cur)
        conn.commit()

    print('lifeos migration complete')


if __name__ == '__main__':
    main()
