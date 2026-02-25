from __future__ import annotations

import argparse
import os
import re
import psycopg

PREF_PATTERNS = [
    re.compile(r"\bI (?:prefer|want) (?P<val>.+)", re.I),
    re.compile(r"\bmy preference is (?P<val>.+)", re.I),
]

DECISION_PATTERNS = [
    re.compile(r"\blet'?s do (?P<val>.+)", re.I),
    re.compile(r"\bwe should (?P<val>.+)", re.I),
]

RECURRING_PATTERNS = [
    re.compile(r"\bevery (?P<dow>monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b.*\b(?P<val>.+)", re.I),
]


def get_conn():
    dsn = os.getenv("RAG_DATABASE_URL")
    if not dsn:
        raise RuntimeError("RAG_DATABASE_URL required")
    return psycopg.connect(dsn)


def ingest_line(cur, text: str, source: str = "chat"):
    t = text.strip()

    for p in PREF_PATTERNS:
        m = p.search(t)
        if m:
            val = m.group("val").strip()
            cur.execute(
                """
                INSERT INTO life_preferences (subject, preference_key, preference_value, strength, context, source_path)
                VALUES (%s,%s,%s,%s,%s,%s)
                ON CONFLICT (subject, preference_key, preference_value)
                DO UPDATE SET strength=GREATEST(life_preferences.strength, EXCLUDED.strength), updated_at=NOW()
                """,
                ("Ben", "chat_preference", val, 3, t[:300], source),
            )
            return "preference"

    for p in DECISION_PATTERNS:
        m = p.search(t)
        if m:
            val = m.group("val").strip()
            cur.execute(
                """
                INSERT INTO life_decisions (domain, decision_summary, chosen_option, confidence, source_path, decided_at_text)
                VALUES (%s,%s,%s,%s,%s,NOW()::text)
                """,
                ("general", t[:500], val[:300], 0.72, source),
            )
            return "decision"

    for p in RECURRING_PATTERNS:
        m = p.search(t)
        if m:
            dow = m.group("dow").capitalize()
            val = m.group("val").strip()
            name = f"Chat recurring: {dow}"
            cur.execute(
                """
                INSERT INTO life_routines (routine_name, cadence, day_of_week, owner, action_text, source_path)
                VALUES (%s,'weekly',%s,'Ben',%s,%s)
                ON CONFLICT (routine_name)
                DO UPDATE SET action_text=EXCLUDED.action_text, updated_at=NOW()
                """,
                (name, dow, val[:400], source),
            )
            return "routine"

    return "none"


def main():
    ap = argparse.ArgumentParser(description="Ingest explicit chat signals into LifeOS tables")
    ap.add_argument("--text", required=True, help="Single chat utterance")
    ap.add_argument("--source", default="chat")
    args = ap.parse_args()

    with get_conn() as conn, conn.cursor() as cur:
        kind = ingest_line(cur, args.text, args.source)
        conn.commit()
    print(f"ingested={kind}")


if __name__ == "__main__":
    main()
