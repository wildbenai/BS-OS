from __future__ import annotations

from pathlib import Path
import os
from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.compose",
]

BASE = Path(__file__).resolve().parent
CREDENTIALS = BASE / "credentials.json"
TOKEN = BASE / "token.json"


def main():
    # Required for localhost callback during manual OAuth on headless SSH
    os.environ.setdefault("OAUTHLIB_INSECURE_TRANSPORT", "1")

    flow = InstalledAppFlow.from_client_secrets_file(str(CREDENTIALS), SCOPES)
    # Required for manual copy/paste flow with Desktop OAuth client
    flow.redirect_uri = "http://localhost"
    auth_url, _ = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
    )

    print("\nOpen this URL in your browser:\n")
    print(auth_url)
    print("\nAfter approval, paste the FULL redirect URL here:\n")
    redirect_url = input().strip()

    flow.fetch_token(authorization_response=redirect_url)
    creds = flow.credentials
    TOKEN.write_text(creds.to_json())
    print(f"\nDone. Wrote token to: {TOKEN}\n")


if __name__ == "__main__":
    main()
