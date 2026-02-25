from __future__ import annotations

import argparse
from pathlib import Path
import yaml

from embedder import Embedder
from store_pg import PgStore
from recipes import search as recipe_search


def main():
    p = argparse.ArgumentParser(description="Simple RAG benchmark (hit@k by substring match)")
    p.add_argument("--benchmark", default="/home/ubuntu/.openclaw/workspace/rag/eval/benchmark.yaml")
    p.add_argument("--k", type=int, default=5)
    args = p.parse_args()

    bench = yaml.safe_load(Path(args.benchmark).read_text())
    store = PgStore.from_env()
    emb = Embedder()

    total = 0
    hits = 0

    for c in bench.get("cases", []):
        total += 1
        q = c["query"]
        expect_any = [x.lower() for x in c.get("expect_any", [])]

        domain = c.get("domain", "memory")
        if domain == "recipe":
            rows = recipe_search(q, args.k)
            joined = "\n".join((str(r[1]) + " " + str(r[3])) for r in rows).lower()
        else:
            qv = emb.embed(q)
            rows = store.query_hybrid(qv, q, limit=args.k)
            joined = "\n".join((r[2] or "") for r in rows).lower()

        ok = any(token in joined for token in expect_any)
        if ok:
            hits += 1
            status = "PASS"
        else:
            status = "FAIL"

        print(f"[{status}] {c['name']}: {q}")

    score = (hits / total * 100.0) if total else 0.0
    print(f"\nSummary: {hits}/{total} passed | hit@{args.k}={score:.1f}%")


if __name__ == "__main__":
    main()
