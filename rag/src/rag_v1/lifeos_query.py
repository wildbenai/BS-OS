from __future__ import annotations

import argparse
import os
import psycopg


def conn():
    dsn = os.getenv('RAG_DATABASE_URL')
    if not dsn:
        raise RuntimeError('RAG_DATABASE_URL required')
    return psycopg.connect(dsn)


def main():
    p = argparse.ArgumentParser(description='LifeOS structured lookup')
    p.add_argument('kind', choices=['dates', 'prefs', 'people', 'signals'])
    p.add_argument('--q', default='')
    p.add_argument('--limit', type=int, default=20)
    args = p.parse_args()

    q = f"%{args.q}%"
    with conn() as c, c.cursor() as cur:
        if args.kind == 'dates':
            cur.execute("""
                SELECT person_name_raw, event_type, event_date_text, notes
                FROM life_key_dates
                WHERE person_name_raw ILIKE %s OR event_type ILIKE %s OR notes ILIKE %s
                ORDER BY confidence DESC, updated_at DESC
                LIMIT %s
            """, (q, q, q, args.limit))
        elif args.kind == 'prefs':
            cur.execute("""
                SELECT subject, preference_key, preference_value, strength
                FROM life_preferences
                WHERE subject ILIKE %s OR preference_key ILIKE %s OR preference_value ILIKE %s
                ORDER BY strength DESC, updated_at DESC
                LIMIT %s
            """, (q, q, q, args.limit))
        elif args.kind == 'people':
            cur.execute("""
                SELECT full_name, relationship_to_ben, category
                FROM life_people
                WHERE full_name ILIKE %s OR relationship_to_ben ILIKE %s OR notes ILIKE %s
                ORDER BY updated_at DESC
                LIMIT %s
            """, (q, q, q, args.limit))
        else:
            cur.execute("""
                SELECT domain, signal_key, signal_value, weight, rationale
                FROM life_decision_signals
                WHERE domain ILIKE %s OR signal_key ILIKE %s OR signal_value ILIKE %s
                ORDER BY weight DESC, updated_at DESC
                LIMIT %s
            """, (q, q, q, args.limit))

        for row in cur.fetchall():
            print(' | '.join(str(x) for x in row))


if __name__ == '__main__':
    main()
