from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from resolver import resolve


@dataclass
class PackedContext:
    workflow: str
    query: str
    approx_tokens: int
    life_lines: list[str]
    page_lines: list[str]


def approx_tokens(text: str) -> int:
    # lightweight estimate; good enough for relative optimization
    return max(1, int(len(text) / 4))


def _trim_lines(lines: list[str], max_chars: int) -> list[str]:
    out: list[str] = []
    used = 0
    for line in lines:
        add = len(line) + 1
        if used + add > max_chars:
            break
        out.append(line)
        used += add
    return out


def pack_for_workflow(query: str, workflow: str = "general", limit: int = 6, char_budget: int = 2200) -> PackedContext:
    out = resolve(query, limit=limit)

    life_lines = [f"[{kind}] {text}" for kind, text in out.get("life_hits", [])]

    page_lines = []
    for source, heading, content, score, metadata in out.get("page_hits", []):
        preview = content.replace("\n", " ").strip()
        if len(preview) > 180:
            preview = preview[:180] + "..."
        page_lines.append(f"{heading or '-'} | {preview}")

    # Allocate budget: prioritize LifeOS for critical facts
    life_budget = int(char_budget * 0.45)
    page_budget = int(char_budget * 0.55)

    life_lines = _trim_lines(life_lines, life_budget)
    page_lines = _trim_lines(page_lines, page_budget)

    packed_text = "\n".join(life_lines + page_lines)

    return PackedContext(
        workflow=workflow,
        query=query,
        approx_tokens=approx_tokens(packed_text),
        life_lines=life_lines,
        page_lines=page_lines,
    )
