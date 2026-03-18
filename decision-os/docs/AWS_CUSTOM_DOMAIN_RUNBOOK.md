# SuttonOS AWS + Custom Domain Runbook (Phase 1)

## Target
- App: `decision-os` on port `3100`
- Runtime: EC2 (Ubuntu) + systemd + Nginx reverse proxy
- TLS: Let's Encrypt

## 1) EC2 bootstrap
```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install nginx certbot python3-certbot-nginx git
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt -y install nodejs
```

## 2) Deploy app
```bash
sudo mkdir -p /opt/decision-os
sudo chown -R $USER:$USER /opt/decision-os
git clone <repo-url> /opt/decision-os
cd /opt/decision-os
npm ci
npm run start   # quick smoke
```

## 3) systemd service
Create `/etc/systemd/system/decision-os.service`
```ini
[Unit]
Description=Decision OS
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/decision-os
Environment=PORT=3100
ExecStart=/usr/bin/node /opt/decision-os/server/index.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now decision-os
sudo systemctl status decision-os
```

## 4) Nginx reverse proxy
Create `/etc/nginx/sites-available/decision-os`
```nginx
server {
  listen 80;
  server_name app.yourdomain.com;

  location / {
    proxy_pass http://127.0.0.1:3100;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/decision-os /etc/nginx/sites-enabled/decision-os
sudo nginx -t && sudo systemctl reload nginx
```

## 5) DNS + TLS
1. Point DNS A record (`app.yourdomain.com`) to EC2 public IP.
2. Issue cert:
```bash
sudo certbot --nginx -d app.yourdomain.com --redirect
```

## 6) Backups
Daily backup of `data/store.json`:
```bash
mkdir -p /opt/decision-os/backups
0 2 * * * cp /opt/decision-os/data/store.json /opt/decision-os/backups/store-$(date +\%F).json
```

## 7) Health checks
- local: `curl -sSf http://127.0.0.1:3100/api/meta`
- remote: `curl -sSf https://app.yourdomain.com/api/meta`
- logs: `journalctl -u decision-os -f`

## Notes
- Strict role model enforced server-side.
- No outbound invites/messages.
- PDF endpoints:
  - `/api/print/weekly`
  - `/api/print/monthly`
