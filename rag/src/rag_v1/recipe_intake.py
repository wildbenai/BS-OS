from __future__ import annotations

import argparse
from pathlib import Path

from recipes import add_recipe

TEMPLATE = """title: 
source_url: 
source_type: tiktok
notes: 

ingredients_and_steps:
"""


def parse_intake(text: str) -> dict:
    lines = text.splitlines()
    data = {"title": "", "source_url": "", "source_type": "manual", "notes": "", "ingredients_and_steps": ""}

    key = None
    body = []
    for ln in lines:
        if ":" in ln and ln.split(":", 1)[0].strip() in {"title", "source_url", "source_type", "notes"}:
            k, v = ln.split(":", 1)
            data[k.strip()] = v.strip()
            key = None
            continue
        if ln.strip() == "ingredients_and_steps:":
            key = "ingredients_and_steps"
            continue
        if key == "ingredients_and_steps":
            body.append(ln)

    data["ingredients_and_steps"] = "\n".join(body).strip()
    return data


def main():
    p = argparse.ArgumentParser(description="Recipe intake helper")
    p.add_argument("--init-template", action="store_true")
    p.add_argument("--template-path", default="/home/ubuntu/.openclaw/workspace/rag/recipe-intake-template.txt")
    p.add_argument("--input-file")
    args = p.parse_args()

    if args.init_template:
        Path(args.template_path).write_text(TEMPLATE)
        print(f"template written: {args.template_path}")
        return

    if not args.input_file:
        raise SystemExit("Use --input-file <path>")

    raw = Path(args.input_file).read_text()
    data = parse_intake(raw)

    if not data["title"] or not data["ingredients_and_steps"]:
        raise SystemExit("title and ingredients_and_steps are required")

    full_text = data["ingredients_and_steps"]
    if data.get("notes"):
        full_text += f"\n\nNotes:\n{data['notes']}"

    rid = add_recipe(
        title=data["title"],
        raw_text=full_text,
        source_url=data.get("source_url") or None,
        source_type=data.get("source_type") or "manual",
    )
    print(f"saved recipe_id={rid}")


if __name__ == "__main__":
    main()
