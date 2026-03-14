# 🚀 HiveMind — Oracle Cloud Deployment Guide

## Architecture Overview
```
Oracle Cloud VM (Free Tier)
├── Nginx (port 80/443)   ← reverse proxy + serve frontend
├── Node.js/Express       ← backend API (port 5000)
├── Socket.IO             ← real-time chat
└── PostgreSQL            ← database
```

---

## STEP 1 — Create Oracle Cloud Instance

1. Sign up at https://cloud.oracle.com (Always Free tier available)
2. Go to **Compute > Instances > Create Instance**
3. Choose:
   - **Image**: Ubuntu 22.04
   - **Shape**: VM.Standard.E2.1.Micro (Always Free)
   - **Networking**: Allow public IP
4. Download your SSH private key
5. Note your **Public IP address**

---

## STEP 2 — Open Firewall Ports (Oracle Cloud)

In Oracle Cloud console:
1. Go to **Networking > Virtual Cloud Networks > your-VCN > Security Lists**
2. Add **Ingress Rules**:
   - Port 22 (SSH) — Source: 0.0.0.0/0
   - Port 80 (HTTP) — Source: 0.0.0.0/0
   - Port 443 (HTTPS) — Source: 0.0.0.0/0

---

## STEP 3 — SSH Into Your VM

```bash
chmod 400 your-private-key.pem
ssh -i your-private-key.pem ubuntu@YOUR_ORACLE_IP
```

---

## STEP 4 — Install Dependencies on VM

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install Nginx
sudo apt install -y nginx

# Install PM2 (process manager for Node.js)
sudo npm install -g pm2

# Open Ubuntu firewall
sudo ufw allow 22 && sudo ufw allow 80 && sudo ufw allow 443
sudo ufw enable
```

---

## STEP 5 — Setup PostgreSQL

```bash
# Switch to postgres user
sudo -u postgres psql

# Inside psql:
CREATE USER hivemind_user WITH PASSWORD 'your_strong_password';
CREATE DATABASE hivemind OWNER hivemind_user;
GRANT ALL PRIVILEGES ON DATABASE hivemind TO hivemind_user;
\q

# Run the schema
psql -U hivemind_user -d hivemind -f /path/to/database/schema.sql
```

---

## STEP 6 — Upload & Configure Project

**Option A: Git (recommended)**
```bash
# On your VM
git clone https://github.com/YOUR_USERNAME/hivemind.git
cd hivemind
```

**Option B: SCP upload**
```bash
# From your local machine
scp -i your-key.pem -r ./hivemind ubuntu@YOUR_ORACLE_IP:~/
```

---

## STEP 7 — Configure Backend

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
DB_PASSWORD=your_strong_password
JWT_SECRET=$(openssl rand -base64 64)
CORS_ORIGIN=http://YOUR_ORACLE_IP
```

```bash
# Install backend dependencies
npm install

# Run database schema
psql -U hivemind_user -d hivemind -h localhost -f ../database/schema.sql
```

---

## STEP 8 — Build Frontend

```bash
cd ~/hivemind/frontend

# Install dependencies
npm install

# Set backend URL (use your Oracle IP)
echo "REACT_APP_API_URL=/api" > .env.production
echo "REACT_APP_SOCKET_URL=http://YOUR_ORACLE_IP" >> .env.production

# Build for production
npm run build
```

---

## STEP 9 — Configure Nginx

```bash
# Copy the frontend build
sudo mkdir -p /var/www/hivemind
sudo cp -r ~/hivemind/frontend/build/* /var/www/hivemind/

# Copy nginx config
sudo cp ~/hivemind/nginx.conf /etc/nginx/sites-available/hivemind
sudo ln -s /etc/nginx/sites-available/hivemind /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Test and reload
sudo nginx -t
sudo systemctl reload nginx
sudo systemctl enable nginx
```

---

## STEP 10 — Start Backend with PM2

```bash
cd ~/hivemind/backend

# Start the backend
pm2 start server.js --name hivemind-api

# Save PM2 config (auto-restart on reboot)
pm2 save
pm2 startup
# Run the command PM2 outputs

# Check status
pm2 status
pm2 logs hivemind-api
```

---

## STEP 11 — Verify Everything Works

```bash
# Check backend health
curl http://localhost:5000/api/health

# Check Nginx
sudo nginx -t
sudo systemctl status nginx

# Check PostgreSQL
sudo systemctl status postgresql

# Check PM2
pm2 status
```

Visit `http://YOUR_ORACLE_IP` in your browser — HiveMind should be live! 🎉

---

## Optional: Add HTTPS with Let's Encrypt

```bash
# You need a domain name pointing to your Oracle IP first
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
sudo certbot renew --dry-run
```

---

## Updating the App

```bash
cd ~/hivemind
git pull

# Rebuild frontend
cd frontend && npm run build
sudo cp -r build/* /var/www/hivemind/

# Restart backend
cd ../backend && npm install
pm2 restart hivemind-api
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Can't connect to port 80 | Check Oracle Cloud Security List AND `sudo ufw status` |
| DB connection refused | `sudo systemctl start postgresql` |
| Backend crashes | `pm2 logs hivemind-api` to see errors |
| Socket.IO not working | Ensure nginx proxies `/socket.io/` (already in config) |
| CORS errors | Update `CORS_ORIGIN` in `.env` to match your frontend URL |
