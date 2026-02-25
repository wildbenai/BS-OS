from __future__ import annotations

import argparse
import base64
import re
from collections import Counter
from pathlib import Path

from googleapiclient.discovery import build

from auth import get_credentials

ALLOWED = {"ben@wildpalms.com.au", "ben@eulogizememorials.com.au"}
OUT_PATH = Path("/home/ubuntu/.openclaw/workspace/integrations/gmail/style_profile.md")


def svc():
    return build("gmail", "v1", credentials=get_credentials())


def hdr(msg, name: str) -> str:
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


def addr_from_from_header(v: str) -> str:
    m = re.search(r"([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})", v or "")
    return (m.group(1).lower() if m else "")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--target", type=int, default=50)
    args = ap.parse_args()

    s = svc()
    # Paginate through SENT to find enough qualifying messages
    ids = []
    page_token = None
    while True:
        res = s.users().messages().list(
            userId="me", labelIds=["SENT"], maxResults=250, pageToken=page_token
        ).execute()
        ids.extend([m["id"] for m in res.get("messages", [])])
        page_token = res.get("nextPageToken")
        if not page_token or len(ids) >= 5000:
            break

    chosen = []
    thread_ids = set()

    for mid in ids:
        if len(chosen) >= args.target:
            break
        m = s.users().messages().get(userId="me", id=mid, format="full").execute()
        from_addr = addr_from_from_header(hdr(m, "From"))
        if from_addr not in ALLOWED:
            continue
        text = extract_text(m.get("payload", {})).strip() or m.get("snippet", "")
        if not text:
            continue
        chosen.append({
            "id": mid,
            "threadId": m.get("threadId"),
            "from": from_addr,
            "subject": hdr(m, "Subject"),
            "text": text,
        })
        thread_ids.add(m.get("threadId"))

    if not chosen:
        print("No qualifying sent messages found")
        return

    # Pull thread context (subject + participant addresses only)
    thread_meta = {}
    for tid in list(thread_ids)[:120]:
        t = s.users().threads().get(userId="me", id=tid, format="metadata", metadataHeaders=["From", "To", "Subject", "Date"]).execute()
        msgs = t.get("messages", [])
        participants = set()
        subj = ""
        for msg in msgs:
            subj = subj or hdr(msg, "Subject")
            participants.add(addr_from_from_header(hdr(msg, "From")))
            participants.add(addr_from_from_header(hdr(msg, "To")))
        thread_meta[tid] = {"participants": sorted(x for x in participants if x), "subject": subj, "count": len(msgs)}

    lengths = [len(c["text"]) for c in chosen]
    greetings = Counter()
    signoffs = Counter()
    punctuation = Counter()
    imperatives = 0

    for c in chosen:
        t = c["text"]
        first = t.strip().splitlines()[0].lower() if t.strip() else ""
        if first.startswith("hi"):
            greetings["hi"] += 1
        elif first.startswith("hey"):
            greetings["hey"] += 1
        elif first.startswith("thanks"):
            greetings["thanks-first"] += 1
        else:
            greetings["direct"] += 1

        tail = "\n".join(t.strip().splitlines()[-3:]).lower()
        if "thanks" in tail:
            signoffs["thanks"] += 1
        if "cheers" in tail:
            signoffs["cheers"] += 1
        if "ben" in tail:
            signoffs["name-signoff"] += 1

        punctuation["questions"] += t.count("?")
        punctuation["exclam"] += t.count("!")

        if re.search(r"\b(can you|please|let's|need to|do this)\b", t.lower()):
            imperatives += 1

    avg_len = sum(lengths) / len(lengths)

    top_threads = sorted(
        ({"tid": c["threadId"], **thread_meta.get(c["threadId"], {})} for c in chosen),
        key=lambda x: x.get("count", 0),
        reverse=True,
    )[:10]

    report = []
    report.append("# Ben Email Style Profile v1\n")
    report.append(f"Analyzed sent emails: {len(chosen)} (filtered to ben@wildpalms.com.au / ben@eulogizememorials.com.au)\n")
    report.append(f"Average body length: {avg_len:.0f} chars\n")
    report.append(f"Greeting mix: {dict(greetings)}\n")
    report.append(f"Signoff mix: {dict(signoffs)}\n")
    report.append(f"Question marks total: {punctuation['questions']} | Exclamation marks total: {punctuation['exclam']}\n")
    report.append(f"Directive/ask language present in: {imperatives}/{len(chosen)}\n")

    report.append("## Inferred style rules\n")
    report.append("- Prefer direct opening over long pleasantries.\n")
    report.append("- Keep messages concise and action-oriented.\n")
    report.append("- Use clear asks/next steps.\n")
    report.append("- Close politely, usually brief (often thanks/cheers).\n")

    report.append("## Thread context highlights (top active)\n")
    for t in top_threads:
        report.append(f"- {t.get('subject','(no subject)')} | msgs={t.get('count',0)} | participants={', '.join((t.get('participants') or [])[:4])}\n")

    OUT_PATH.write_text("".join(report))
    print(f"profile_written={OUT_PATH}")


if __name__ == "__main__":
    main()
