# ⬡ HiveMind Community Platform

A full-stack community platform with user profiles, Q&A forum, and real-time chat.

## Tech Stack
- **Frontend**: React 18, React Router, Socket.IO client, Axios
- **Backend**: Node.js, Express, Socket.IO, JWT auth, bcrypt
- **Database**: PostgreSQL
- **Hosting**: Oracle Cloud VM + Nginx

## Project Structure
```
hivemind/
├── frontend/          ← React app
│   └── src/
│       ├── pages/     ← All pages (Home, Community, Profile, etc.)
│       ├── components/← Navbar
│       ├── context/   ← Auth context
│       └── api.js     ← Axios API layer
├── backend/           ← Express API
│   ├── routes/        ← auth.js, profiles.js, posts.js
│   ├── middleware/    ← JWT auth middleware
│   ├── config/        ← db.js (PostgreSQL pool)
│   └── server.js      ← Entry point + Socket.IO
├── database/
│   └── schema.sql     ← Full DB schema
├── nginx.conf         ← Nginx reverse proxy config
├── docker-compose.yml ← Optional Docker deployment
└── DEPLOY_ORACLE_CLOUD.md ← Step-by-step deployment guide
```

## Quick Start (Local Dev)

```bash
# 1. Setup database
psql -U postgres -c "CREATE USER hivemind_user WITH PASSWORD 'password';"
psql -U postgres -c "CREATE DATABASE hivemind OWNER hivemind_user;"
psql -U hivemind_user -d hivemind -f database/schema.sql

# 2. Start backend
cd backend
cp .env.example .env   # fill in your values
npm install
npm run dev            # runs on :5000

# 3. Start frontend
cd frontend
npm install
npm start              # runs on :3000
```

## Features
- ✅ Register / Login with JWT
- ✅ Rich user profiles (name, bio, skills, education, job status, hobbies, social links)
- ✅ Community Q&A: post questions, comment answers, upvote, mark solutions
- ✅ Real-time live chat via Socket.IO
- ✅ Member directory with search & skill filter
- ✅ Public/private profile toggle
- ✅ Responsive design (mobile friendly)

## Deploy to Oracle Cloud
See **DEPLOY_ORACLE_CLOUD.md** for the full step-by-step guide.
