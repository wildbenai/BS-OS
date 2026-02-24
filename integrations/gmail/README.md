# Gmail Draft-Only Integration

This integration is intentionally **draft-only**.
It can read message metadata/body context and create Gmail drafts in-thread.
It does **not** send email.

## Scopes (least privilege)
- `gmail.readonly`
- `gmail.compose`

No `gmail.send` scope is used.

## Setup

```bash
cd /home/ubuntu/.openclaw/workspace/integrations/gmail
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
python auth.py
```

The OAuth browser flow will run once and write `token.json`.

## Usage

### 1) Create a reply draft for a specific message

Create a text file with your drafted reply, e.g.:
```bash
echo "Thanks — looks good. I'll review and revert by EOD." > /tmp/reply.txt
```

Then:
```bash
python drafts.py reply --message-id <gmail_message_id> --body-file /tmp/reply.txt
```

### 2) List message IDs in a label (for automation)
```bash
python drafts.py list-label --label <LABEL_ID> --max 20
```

> Note: this expects **label ID**, not display name.

## Automation pattern (next)
- Add label in Gmail: `AI_REPLY`
- Poll labeled emails
- Generate response body
- Call `drafts.py reply ...`
- Add marker label (e.g. `AI_DRAFTED`) to avoid duplicates (to be added)

## Security notes
- `credentials.json` and `token.json` are ignored in git
- Rotate OAuth client secret if it was shared publicly
