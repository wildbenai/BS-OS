from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import re


@dataclass
class Chunk:
    chunk_index: int
    heading: str | None
    content: str


HEADING_RE = re.compile(r"^(#{1,6})\s+(.*)$", re.MULTILINE)


def split_markdown(text: str, max_chars: int = 2200) -> list[Chunk]:
    sections: list[tuple[str | None, str]] = []
    matches = list(HEADING_RE.finditer(text))

    if not matches:
        return _split_plain(text, max_chars)

    for i, m in enumerate(matches):
        heading = m.group(2).strip()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        body = text[start:end].strip()
        if body:
            sections.append((heading, body))

    chunks: list[Chunk] = []
    idx = 0
    for heading, body in sections:
        if len(body) <= max_chars:
            chunks.append(Chunk(chunk_index=idx, heading=heading, content=body))
            idx += 1
        else:
            for part in _split_text(body, max_chars):
                chunks.append(Chunk(chunk_index=idx, heading=heading, content=part))
                idx += 1

    return chunks


def _split_plain(text: str, max_chars: int) -> list[Chunk]:
    return [Chunk(i, None, t) for i, t in enumerate(_split_text(text, max_chars))]


def _split_text(text: str, max_chars: int) -> list[str]:
    paras = [p.strip() for p in text.split("\n\n") if p.strip()]
    out: list[str] = []
    buf = ""
    for p in paras:
        if not buf:
            buf = p
            continue
        if len(buf) + 2 + len(p) <= max_chars:
            buf += "\n\n" + p
        else:
            out.append(buf)
            buf = p
    if buf:
        out.append(buf)
    return out


def gather_markdown_files(paths: list[str]) -> list[Path]:
    files: list[Path] = []
    for p in paths:
        path = Path(p)
        if path.is_file() and path.suffix.lower() in {".md", ".txt"}:
            files.append(path)
        elif path.is_dir():
            files.extend(sorted(x for x in path.rglob("*") if x.is_file() and x.suffix.lower() in {".md", ".txt"}))
    return files
