from __future__ import annotations

import argparse
import base64
from email.mime.text import MIMEText
from pathlib import Path
from typing import Dict, Set

from googleapiclient.discovery import build

from auth import get_credentials

BASE = Path(__file__).resolve().parent
STATE_PATH = BASE / "state.json"


def service():
    return build("gmail", "v1", credentials=get_credentials())


def load_state() -> Dict[str, Set[str]]:
    if not STATE_PATH.exists():
        return {"processed": set()}
    import json

    raw = json.loads(STATE_PATH.read_text())
    return {"processed": set(raw.get("processed", []))}


def save_state(state: Dict[str, Set[str]]):
    import json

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


def header(msg, name: str) -> str:
    for h in msg.get("payload", {}).get("headers", []):
        if h.get("name", "").lower() == name.lower():
            return h.get("value", "")
    return ""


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


def default_template(from_addr: str, subject: str) -> str:
    return (
        f"Draft reply for: {subject}\n\n"
        "Thanks for the note — I’ve received this and will review it shortly.\n\n"
        "[Skippy draft placeholder — replace with generated response]\n"
    )


def run_once(label_name: str = "AI_REPLY", max_messages: int = 20):
    svc = service()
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
        body = default_template(header(msg, "From"), header(msg, "Subject"))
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
