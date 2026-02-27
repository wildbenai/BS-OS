from __future__ import annotations

import argparse
import re

from lifeos_query import conn as life_conn
from page_index_query import search as page_search
from embedder import Embedder
from store_pg import PgStore

CRITICAL_HINTS = [
    "birthday",
    "anniversary",
    "wife",
    "daughter",
    "kids",
    "preference",
    "prefer",
    "routine",
    "every sunday",
    "contact",
    "phone",
    "email style",
    "decision",
]


def is_critical_fact_query(q: str) -> bool:
    s = q.lower()
    return any(h in s for h in CRITICAL_HINTS)


def life_lookup(query: str, limit: int = 8):
    q = f"%{query}%"
    rows = []
    with life_conn() as c, c.cursor() as cur:
        # dates
        cur.execute(
            """
            SELECT 'date' AS kind,
                   COALESCE(person_name_raw,'') || ' | ' || event_type || ' | ' || event_date_text || ' | ' || COALESCE(notes,'') AS text
            FROM life_key_dates
            WHERE person_name_raw ILIKE %s OR event_type ILIKE %s OR notes ILIKE %s
            ORDER BY confidence DESC, updated_at DESC
            LIMIT %s
            """,
            (q, q, q, limit),
        )
        rows.extend(cur.fetchall())

        # preferences
        cur.execute(
            """
            SELECT 'preference' AS kind,
                   subject || ' | ' || preference_key || ' | ' || preference_value || ' | strength=' || strength::text AS text
            FROM life_preferences
            WHERE subject ILIKE %s OR preference_key ILIKE %s OR preference_value ILIKE %s
            ORDER BY strength DESC, updated_at DESC
            LIMIT %s
            """,
            (q, q, q, limit),
        )
        rows.extend(cur.fetchall())

        # routines
        cur.execute(
            """
            SELECT 'routine' AS kind,
                   routine_name || ' | ' || cadence || ' | ' || COALESCE(day_of_week,'') || ' ' || COALESCE(time_text,'') || ' | ' || action_text AS text
            FROM life_routines
            WHERE routine_name ILIKE %s OR action_text ILIKE %s OR owner ILIKE %s
            ORDER BY updated_at DESC
            LIMIT %s
            """,
            (q, q, q, limit),
        )
        rows.extend(cur.fetchall())

    return rows[:limit]


def resolve(query: str, limit: int = 8):
    critical = is_critical_fact_query(query)

    life_rows = life_lookup(query, limit=limit) if critical else []

    # Preferred path: page-index search
    try:
        page_rows = page_search(query, limit=limit)
        page_source = "page_index"
    except Exception:
        # Fallback path: legacy chunks search
        emb = Embedder()
        store = PgStore.from_env()
        qv = emb.embed(query)
        page_rows = store.query_hybrid(qv, query, limit=limit)
        page_source = "legacy_chunks"

    return {
        "critical": critical,
        "life_hits": life_rows,
        "page_hits": page_rows,
        "page_source": page_source,
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Resolve query with LifeOS-first then Page-Index RAG")
    p.add_argument("query")
    p.add_argument("--limit", type=int, default=8)
    args = p.parse_args()

    out = resolve(args.query, args.limit)

    print(f"critical={out['critical']}")

    if out["life_hits"]:
        print("\n[LIFEOS-FIRST]")
        for i, (kind, text) in enumerate(out["life_hits"], 1):
            print(f"{i}. [{kind}] {text}")

    print("\n[PAGE-INDEX]")
    for i, (source, heading, content, score, metadata) in enumerate(out["page_hits"], 1):
        preview = (content[:180] + "...") if len(content) > 180 else content
        print(f"{i}. score={score:.4f} | {source} | {heading or '-'}")
        print(f"   {preview}")
