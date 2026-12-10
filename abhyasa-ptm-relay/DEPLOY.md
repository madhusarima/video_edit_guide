# Deploying to a server you control (for example kagitham.com)

This app needs a running Node 22 process (SQLite file plus WebSockets). Static-only hosting will not work.

1. On the server: install Node 22, Nginx and PM2.
2. `git clone` the repo, `cd abhyasa-ptm-relay`, `cp .env.example .env`, set `SESSION_SECRET`, `ADMIN_MASTER_PIN` and `TRUST_PROXY=1`.
3. `npm ci && npm run build`
4. `pm2 start "npm start" --name abhyasa-ptm && pm2 save && pm2 startup`
5. Nginx: proxy `/` to `http://127.0.0.1:4000` with `Upgrade` and `Connection "upgrade"` headers (needed for live timers), then add HTTPS with `certbot --nginx -d ptm.kagitham.com`.
6. Back up `server/data/*.db` before and during PTM day.
