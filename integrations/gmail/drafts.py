from __future__ import annotations

import argparse
import base64
from email.mime.text import MIMEText
from pathlib import Path

from googleapiclient.discovery import build

from auth import get_credentials


def _service():
    creds = get_credentials()
    return build("gmail", "v1", credentials=creds)


def get_message_metadata(service, user_id: str, message_id: str):
    return (
        service.users()
        .messages()
        .get(userId=user_id, id=message_id, format="metadata", metadataHeaders=["From", "Subject", "Message-ID", "References"])
        .execute()
    )


def _header(msg, name: str) -> str:
    for h in msg.get("payload", {}).get("headers", []):
        if h.get("name", "").lower() == name.lower():
            return h.get("value", "")
    return ""


def create_reply_draft(user_id: str, message_id: str, body_text: str):
    service = _service()
    msg = get_message_metadata(service, user_id, message_id)

    to_addr = _header(msg, "From")
    subject = _header(msg, "Subject")
    message_id_hdr = _header(msg, "Message-ID")
    refs = _header(msg, "References")

    if subject and not subject.lower().startswith("re:"):
        subject = f"Re: {subject}"

    mime = MIMEText(body_text)
    mime["to"] = to_addr
    mime["subject"] = subject
    if message_id_hdr:
        mime["In-Reply-To"] = message_id_hdr
        mime["References"] = f"{refs} {message_id_hdr}".strip()

    raw = base64.urlsafe_b64encode(mime.as_bytes()).decode()

    draft = (
        service.users()
        .drafts()
        .create(userId=user_id, body={"message": {"raw": raw, "threadId": msg.get("threadId")}})
        .execute()
    )
    return draft


def find_messages_by_label(user_id: str, label: str, max_results: int = 10):
    service = _service()
    res = (
        service.users()
        .messages()
        .list(userId=user_id, labelIds=[label], maxResults=max_results)
        .execute()
    )
    return [m["id"] for m in res.get("messages", [])]


def main():
    parser = argparse.ArgumentParser(description="Create Gmail drafts only (no send).")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p1 = sub.add_parser("reply")
    p1.add_argument("--user", default="me")
    p1.add_argument("--message-id", required=True)
    p1.add_argument("--body-file", required=True)

    p2 = sub.add_parser("list-label")
    p2.add_argument("--user", default="me")
    p2.add_argument("--label", required=True, help="Gmail label ID, not display name")
    p2.add_argument("--max", type=int, default=10)

    args = parser.parse_args()

    if args.cmd == "reply":
        body_text = Path(args.body_file).read_text()
        draft = create_reply_draft(args.user, args.message_id, body_text)
        print(f"Draft created: {draft.get('id')}")
    elif args.cmd == "list-label":
        for mid in find_messages_by_label(args.user, args.label, args.max):
            print(mid)


if __name__ == "__main__":
    main()
