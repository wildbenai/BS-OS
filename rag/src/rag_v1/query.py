from __future__ import annotations

import argparse

from resolver import resolve


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("query")
    parser.add_argument("--limit", type=int, default=8)
    args = parser.parse_args()

    out = resolve(args.query, args.limit)

    print(f"critical={out['critical']} | page_source={out.get('page_source','unknown')}")

    if out["life_hits"]:
        print("\n[LIFEOS-FIRST]")
        for i, (kind, text) in enumerate(out["life_hits"], start=1):
            print(f"{i}. [{kind}] {text}")

    print("\n[PAGE-INDEX]")
    for i, (source_path, heading, content, score, metadata) in enumerate(out["page_hits"], start=1):
        preview = (content[:240] + "...") if len(content) > 240 else content
        print(f"[{i}] score={score:.4f} | {source_path} | {heading or '-'}")
        print(preview)
        print()


if __name__ == "__main__":
    main()
