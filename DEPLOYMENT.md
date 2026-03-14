# HiveMind — Oracle Cloud Deployment Guide
## Complete Step-by-Step Instructions

---

## ARCHITECTURE OVERVIEW

```
Oracle Cloud VM (Ubuntu 22.04)
├── Nginx (reverse proxy, port 80/443)
│   ├── /api  →  Node.js backend  (port 5000)
│   └── /     →  React frontend   (static build)
├── PostgreSQL 15 (port 5432, local only)
└── PM2 (process manager for Node.js)
```

---

## STEP 1 — Create Oracle Cloud VM

1. Log in to https://cloud.oracle.com
2. Go to **Compute → Instances → Create Instance**
3. Settings:
   - **Image**: Ubuntu 22.04 (Always Free tier works!)
   - **Shape**: VM.Standard.E2.1.Micro (Always Free) or better
   - **Networking**: Create/select a VCN, ensure public IP assigned
4. Download your private SSH key
5. Note your **Public IP address**

### Open firewall ports in Oracle Cloud:
- Go to **Networking → Virtual Cloud Networks → Your VCN → Security Lists**
- Add Ingress Rules:
  - Port 22  (SSH)
  - Port 80  (HTTP)
  - Port 443 (HTTPS)

---

## STEP 2 — Connect & Update Server

```bash
# Connect to your VM
ssh -i ~/your-private-key.key ubuntu@YOUR_ORACLE_IP

# Update system
sudo apt update && sudo apt upgrade -y

# Open Ubuntu firewall too
sudo ufw allow 22
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

---

## STEP 3 — Install Node.js 20

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # should show v20.x
npm -v
```

---

## STEP 4 — Install PostgreSQL 15

```bash
sudo apt install -y postgresql postgresql-contrib

# Start and enable
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql << 'EOF'
CREATE USER hivemind_user WITH PASSWORD 'YourStrongPassword123!';
CREATE DATABASE hivemind OWNER hivemind_user;
GRANT ALL PRIVILEGES ON DATABASE hivemind TO hivemind_user;
\q
EOF

# Run the schema
sudo -u postgres psql -d hivemind -f /path/to/database/schema.sql
```

---

## STEP 5 — Install Nginx

```bash
sudo apt install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

---

## STEP 6 — Install PM2 (Process Manager)

```bash
sudo npm install -g pm2
```

---

## STEP 7 — Upload & Configure the App

### Option A: Upload with SCP
```bash
# From your local machine:
scp -i ~/your-key.key -r ./hivemind ubuntu@YOUR_ORACLE_IP:~/
```

### Option B: Clone from Git
```bash
git clone https://github.com/yourusername/hivemind.git
cd hivemind
```

### Configure backend environment:
```bash
cd ~/hivemind/backend
cp .env.example .env
nano .env
```

Fill in your `.env`:
```
PORT=5000
NODE_ENV=production
DB_HOST=localhost
DB_PORT=5432
DB_NAME=hivemind
DB_USER=hivemind_user
DB_PASSWORD=YourStrongPassword123!
JWT_SECRET=run-this-to-generate: openssl rand -base64 64
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://YOUR_ORACLE_IP
```

### Install backend dependencies:
```bash
cd ~/hivemind/backend
npm install
```

---

## STEP 8 — Build the React Frontend

```bash
cd ~/hivemind/frontend

# Set the API URL for production
echo "REACT_APP_API_URL=/api" > .env.production

npm install
npm run build
# This creates frontend/build/ directory
```

---

## STEP 9 — Run the Schema

```bash
sudo -u postgres psql -d hivemind < ~/hivemind/database/schema.sql
```

---

## STEP 10 — Start Backend with PM2

```bash
cd ~/hivemind/backend
pm2 start server.js --name hivemind-api
pm2 startup   # follow the printed command to auto-start on reboot
pm2 save

# Check it's running
pm2 status
pm2 logs hivemind-api
```

---

## STEP 11 — Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/hivemind
```

Paste this config:
```nginx
server {
    listen 80;
    server_name YOUR_ORACLE_IP;   # or your domain name

    # Serve React frontend
    root /home/ubuntu/hivemind/frontend/build;
    index index.html;

    # API proxy to Node.js
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }

    # Socket.IO proxy (real-time chat)
    location /socket.io {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # React SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Static file caching
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

```bash
# Enable and test
sudo ln -s /etc/nginx/sites-available/hivemind /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t          # should say "syntax is ok"
sudo systemctl reload nginx
```

---

## STEP 12 — Test Your Deployment

Open in browser: `http://YOUR_ORACLE_IP`

Check health: `http://YOUR_ORACLE_IP/api/health`

---

## STEP 13 — (Optional) Add HTTPS with Let's Encrypt

If you have a domain name pointed at your Oracle IP:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renew
sudo certbot renew --dry-run
```

Then update `.env`:
```
CORS_ORIGIN=https://yourdomain.com
```

---

## USEFUL COMMANDS

```bash
# View app logs
pm2 logs hivemind-api

# Restart after code changes
pm2 restart hivemind-api

# Rebuild frontend after changes
cd ~/hivemind/frontend && npm run build

# Nginx logs
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

# Database access
sudo -u postgres psql -d hivemind
```

---

## DIRECTORY STRUCTURE

```
~/hivemind/
├── database/
│   └── schema.sql          ← Run once on PostgreSQL
├── backend/
│   ├── server.js           ← Entry point (PM2 runs this)
│   ├── .env                ← Your secrets (never commit!)
│   ├── config/db.js        ← DB connection pool
│   ├── middleware/auth.js  ← JWT middleware
│   └── routes/
│       ├── auth.js         ← /api/auth/*
│       ├── profiles.js     ← /api/profiles/*
│       └── posts.js        ← /api/posts/*
└── frontend/
    ├── build/              ← Production build (served by Nginx)
    ├── src/
    │   ├── App.js          ← Routes
    │   ├── api.js          ← Axios client
    │   ├── context/AuthContext.js
    │   ├── components/Navbar.js
    │   └── pages/
    │       ├── HomePage.js
    │       ├── LoginPage.js
    │       ├── RegisterPage.js
    │       ├── CommunityPage.js  ← Forum + Live Chat
    │       ├── PostPage.js       ← Q&A thread
    │       ├── ProfilePage.js    ← Public profile view
    │       ├── EditProfilePage.js ← Profile editor
    │       └── MembersPage.js   ← Member discovery
    └── package.json
```

---

## TROUBLESHOOTING

| Issue | Fix |
|-------|-----|
| 502 Bad Gateway | PM2 not running: `pm2 restart hivemind-api` |
| Cannot connect to DB | Check `.env` passwords match PostgreSQL user |
| CORS errors | Set `CORS_ORIGIN` in `.env` to your exact frontend URL |
| Socket.IO not connecting | Ensure `/socket.io` location block is in Nginx config |
| Port 5000 not accessible | That's correct — only Nginx (80/443) should be public |
