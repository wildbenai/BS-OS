from __future__ import annotations

import argparse
import base64
import json
import re
import sys
from email.mime.text import MIMEText
from pathlib import Path
from typing import Dict, Set

from googleapiclient.discovery import build

from auth import get_credentials

# Optional RAG imports (resolver-first compact context)
RAG_PATH = Path('/home/ubuntu/.openclaw/workspace/rag/src/rag_v1')
if str(RAG_PATH) not in sys.path:
    sys.path.append(str(RAG_PATH))

try:
    from context_packer import pack_for_workflow
    from token_meter import log_usage
except Exception:
    pack_for_workflow = None
    log_usage = None

BASE = Path(__file__).resolve().parent
STATE_PATH = BASE / "state.json"


def _service():
    return build("gmail", "v1", credentials=get_credentials())


def load_state() -> Dict[str, Set[str]]:
    if not STATE_PATH.exists():
        return {"processed": set()}
    raw = json.loads(STATE_PATH.read_text())
    return {"processed": set(raw.get("processed", []))}


def save_state(state: Dict[str, Set[str]]):
    STATE_PATH.write_text(json.dumps({"processed": sorted(state["processed"])}))


def get_label_id(svc, label_name: str) -> str | None:
    labels = svc.users().labels().list(userId="me").execute().get("labels", [])
    for l in labels:
        if l.get("name") == label_name:
            return l["id"]
    return None


def list_message_ids(svc, label_id: str, max_results: int = 20):
    resp = svc.users().messages().list(userId="me", labelIds=[label_id], maxResults=max_results).execute()
    return [m["id"] for m in resp.get("messages", [])]


def get_message_meta(svc, msg_id: str):
    return (
        svc.users()
        .messages()
        .get(userId="me", id=msg_id, format="metadata", metadataHeaders=["From", "Subject", "Message-ID", "References"])
        .execute()
    )


def get_message_full(svc, msg_id: str):
    return svc.users().messages().get(userId="me", id=msg_id, format="full").execute()


def header(msg, name: str) -> str:
    for h in msg.get("payload", {}).get("headers", []):
        if h.get("name", "").lower() == name.lower():
            return h.get("value", "")
    return ""


def extract_text(payload) -> str:
    if not payload:
        return ""
    mime = payload.get("mimeType", "")
    body = payload.get("body", {}).get("data")
    if mime == "text/plain" and body:
        try:
            return base64.urlsafe_b64decode(body + "==").decode("utf-8", errors="ignore")
        except Exception:
            return ""
    out = []
    for p in payload.get("parts", []) or []:
        out.append(extract_text(p))
    return "\n".join(x for x in out if x)


def parse_name(from_header: str) -> str:
    name = from_header.split("<", 1)[0].strip().strip('"')
    if not name:
        return "there"
    return name.split()[0]


def clean_body(text: str) -> str:
    lines = []
    for ln in text.splitlines():
        s = ln.strip()
        if not s:
            continue
        if s.startswith(">"):
            continue
        if s.lower().startswith(("from:", "sent:", "to:", "subject:")):
            continue
        lines.append(s)
    return "\n".join(lines)


def build_compact_context(subject: str, body: str) -> list[str]:
    if not pack_for_workflow:
        return []
    q = f"Email drafting context: {subject}. {body[:500]}"
    try:
        packed = pack_for_workflow(q, workflow="email_draft", limit=6, char_budget=1400)
        lines = []
        if packed.life_lines:
            lines.append("LifeOS context:")
            lines.extend([f"- {x}" for x in packed.life_lines[:4]])
        if packed.page_lines:
            lines.append("Reference context:")
            lines.extend([f"- {x}" for x in packed.page_lines[:3]])

        if log_usage:
            txt = "\n".join(lines)
            log_usage("email_draft_context", len(txt), packed.approx_tokens, model="resolver")
        return lines
    except Exception:
        return []


def classify_intent(subject: str, cleaned: str) -> str:
    s = f"{subject} {cleaned}".lower()
    if any(k in s for k in ["approve", "sign", "contract", "variation", "payment", "quote"]):
        return "decision"
    if any(k in s for k in ["meeting", "schedule", "time", "calendar", "availability"]):
        return "scheduling"
    if any(k in s for k in ["thanks", "fyi", "update only", "for your information"]):
        return "fyi"
    return "general"


def generate_draft_body(from_header: str, subject: str, inbound_text: str, snippet: str) -> str:
    name = parse_name(from_header)
    cleaned = clean_body(inbound_text or snippet or "")
    intent = classify_intent(subject, cleaned)

    questions = re.findall(r"([^\n\r\?]{8,}\?)", cleaned)
    questions = [q.strip() for q in questions[:3]]

    key_points = []
    for kw in ["confirm", "approve", "review", "sign", "quote", "payment", "schedule", "window", "variation", "contract"]:
        if re.search(rf"\b{kw}\b", cleaned, re.I):
            key_points.append(kw)
    key_points = list(dict.fromkeys(key_points))[:4]

    context_lines = build_compact_context(subject, cleaned)

    lines = [f"Hi {name},", ""]

    if intent == "decision":
        lines.append("Thanks — I’ve reviewed this and noted the decision points.")
    elif intent == "scheduling":
        lines.append("Thanks — noted. I’ll align timing and confirm next steps.")
    elif intent == "fyi":
        lines.append("Thanks for the update — received.")
    else:
        lines.append("Thanks for the email — got it.")

    if context_lines:
        lines.append("")
        lines.extend(context_lines)

    if questions:
        lines.append("")
        lines.append("Quick responses:")
        for q in questions:
            lines.append(f"- {q} I’ll confirm this shortly.")
    elif key_points:
        lines.append("")
        lines.append("I’ve noted the key points:")
        for k in key_points:
            lines.append(f"- {k.capitalize()}")

    lines.append("")
    if intent == "decision":
        lines.append("I’ll revert with a clear yes/no + any required changes shortly.")
    else:
        lines.append("I’ll revert with a clear update shortly.")
    lines.append("")
    lines.append("Thanks,")
    lines.append("Ben")

    if log_usage:
        out_text = "\n".join(lines)
        log_usage("email_draft_body", len(out_text), max(1, int(len(out_text)/4)), model=f"intent:{intent}")

    return "\n".join(lines)


def make_draft_reply(svc, msg_id: str, body_text: str):
    msg = get_message_meta(svc, msg_id)
    to_addr = header(msg, "From")
    subject = header(msg, "Subject")
    message_id_hdr = header(msg, "Message-ID")
    refs = header(msg, "References")

    if subject and not subject.lower().startswith("re:"):
        subject = f"Re: {subject}"

    mime = MIMEText(body_text)
    mime["to"] = to_addr
    mime["subject"] = subject
    if message_id_hdr:
        mime["In-Reply-To"] = message_id_hdr
        mime["References"] = f"{refs} {message_id_hdr}".strip()

    raw = base64.urlsafe_b64encode(mime.as_bytes()).decode()
    return (
        svc.users()
        .drafts()
        .create(userId="me", body={"message": {"raw": raw, "threadId": msg.get("threadId")}})
        .execute()
    )


def run_once(label_name: str = "AI_REPLY", max_messages: int = 20):
    svc = _service()
    state = load_state()

    src_label_id = get_label_id(svc, label_name)
    if not src_label_id:
        raise SystemExit(f"Label not found: {label_name}. Create it in Gmail first.")

    msg_ids = list_message_ids(svc, src_label_id, max_messages)
    created = 0

    for msg_id in msg_ids:
        if msg_id in state["processed"]:
            continue

        msg = get_message_meta(svc, msg_id)
        full = get_message_full(svc, msg_id)
        inbound_text = extract_text(full.get("payload", {}))
        body = generate_draft_body(
            header(msg, "From"),
            header(msg, "Subject"),
            inbound_text,
            full.get("snippet", ""),
        )
        make_draft_reply(svc, msg_id, body)

        state["processed"].add(msg_id)
        created += 1

    save_state(state)
    print(f"created_drafts={created}")


def main():
    ap = argparse.ArgumentParser(description="Gmail AI_REPLY -> draft loop (draft-only)")
    ap.add_argument("--label", default="AI_REPLY")
    ap.add_argument("--max", type=int, default=20)
    args = ap.parse_args()

    run_once(args.label, args.max)


if __name__ == "__main__":
    main()
