from __future__ import annotations

from pathlib import Path
from google_auth_oauthlib.flow import InstalledAppFlow
from google.oauth2.credentials import Credentials

SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.compose",
]

BASE = Path(__file__).resolve().parent
CREDENTIALS_PATH = BASE / "credentials.json"
TOKEN_PATH = BASE / "token.json"


def get_credentials() -> Credentials:
    if TOKEN_PATH.exists():
        creds = Credentials.from_authorized_user_file(str(TOKEN_PATH), SCOPES)
        if creds and creds.valid:
            return creds

    flow = InstalledAppFlow.from_client_secrets_file(str(CREDENTIALS_PATH), SCOPES)
    try:
        creds = flow.run_local_server(port=0)
    except Exception:
        # Headless SSH fallback
        creds = flow.run_console()
    TOKEN_PATH.write_text(creds.to_json())
    return creds


if __name__ == "__main__":
    creds = get_credentials()
    print("OAuth complete. token.json written.")
