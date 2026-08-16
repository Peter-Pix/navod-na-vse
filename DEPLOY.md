# Deploy — Manual na všecko (VPS)

## Produkční prostředí

- **Doména:** `https://manual.petrpiskacek.cloud`
- **VPS:** `195.216.168.203` (Ubuntu 24.04, root)
- **App port:** `3109` (Next.js `next start`)
- **Process manager:** PM2 (`manual-na-vsecko`)
- **Reverse proxy:** Nginx (`/etc/nginx/sites-available/manual`)
- **DB:** SQLite (`/opt/manual-na-vsecko/sqlite.db`)

## Deploy kroky

1. **Build lokálně:**
   ```bash
   npm run build
   ```

2. **Přenést kód na VPS:**
   ```bash
   rsync -avz --exclude 'node_modules' --exclude '.next' --exclude '.git' \
     --exclude 'sqlite.db' --exclude '*.db.backup*' --exclude '.env.local' \
     ./ root@195.216.168.203:/opt/manual-na-vsecko/
   ```

3. **Přenést DB (pokud se změnila):**
   ```bash
   scp sqlite.db root@195.216.168.203:/opt/manual-na-vsecko/sqlite.db
   ```

4. **Přenést env:**
   ```bash
   scp .env.local root@195.216.168.203:/opt/manual-na-vsecko/.env.local
   ```

5. **Na VPS — build + restart:**
   ```bash
   ssh root@195.216.168.203
   cd /opt/manual-na-vsecko
   npm install
   npm run build
   PORT=3109 pm2 restart manual-na-vsecko
   ```

## Nginx config

`/etc/nginx/sites-available/manual` → symlink do `sites-enabled/`:
```nginx
server {
    listen 80;
    server_name manual.petrpiskacek.cloud;
    client_max_body_size 20M;
    location / {
        proxy_pass http://127.0.0.1:3109;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300;
    }
}
```

## DNS

`manual.petrpiskacek.cloud` → A záznam na `195.216.168.203` (VPS IP).
DNS je na Vercel DNS (`ns1.vercel-dns.com`).

## Poznámky

- **HTTPS:** Nginx běží na portu 80 (HTTP). Pro HTTPS je potřeba Let's Encrypt certifikát (certbot) po přesměrování DNS.
- **Caddy** na VPS neběží (port 80 obsazený Nginxem) — Nginx je hlavní proxy.
- **DB zálohy:** `sqlite.db.backup-*` v `/opt/manual-na-vsecko/`.
