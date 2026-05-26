# 🛡️ CrowdSafe Sentinel: Bharat Road Safety Platform

A state-of-the-art, full-stack solution designed to empower the citizens of Bharat, India, to report road hazards, manage emergency incidents, and improve traffic safety in real-time. Built with a focus on community engagement, high performance, real-time tracking, and AI-driven verification.

## 🚀 Key Features

- **🚨 AI Hazard Detection**: Automated background processing and skin tone analysis integration for comprehensive hazard level assessment.
- **🗺️ Interactive Maps**: Real-time Leaflet dashboard with heat layers, threat zones, and geographical incident tracking across Bharat.
- **🚑 Emergency Response System & Green Corridor**: 
  - Real-time tracking of emergency vehicles using WebSockets.
  - Automated "Green Corridor" traffic light management for emergency paths.
  - Role-based restrictive access (Admin-only Traffic Control Interface).
- **🛒 Marketplace & Gamification**: Trade safety karma points for voucher coupons in the integrated marketplace. Earn badges and climb local leaderboards.
- **🗣️ Bilingual & Educational**: English/Malayalam UI with localized road rules quizzes to educate drivers.
- **📊 Admin Control Panel**: View comprehensive images/videos of traffic violations, manage speeding incidents, and oversee system operation.
- **📱 Premium Mobile-First Design**: Glassmorphic UI tailored for mobile on-road usage.

## 🛠️ Technology Stack

Our platform spans a microservices-inspired architecture:

- **Python API Backend** (FastAPI)
  - Python 3.11, FastAPI, SQLAlchemy (Async), PostgreSQL
  - Background task processing with Celery + Redis
- **Real-Time Node.js Backend** (Express)
  - Node.js, Socket.IO, Express for high-frequency GPS state and intelligent traffic light overrides
- **Frontend** (React + Vite)
  - React 18, Tailwind CSS, Framer Motion for animations
  - React-Leaflet for mapping UI
- **Containerization** (Docker)
  - Docker & Docker Compose for backing services

## 📦 Getting Started

### 1. Prerequisites
- [Docker & Docker Compose](https://www.docker.com/) (For PostgreSQL & Redis)
- [Node.js](https://nodejs.org/) (For Frontend & Node Server)
- [Python 3.11+](https://www.python.org/) (For main API Backend)

### 2. Infrastructure Setup (Database & Redis)
Start the PostgreSQL and Redis containers using Docker Compose:
```bash
docker-compose up -d db redis
```
*(Optionally, you can run the whole backend stack via `docker-compose up --build`, but local development setup is detailed below).*

### 3. Python API Backend Setup
Open a terminal and set up the FastAPI server:
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | Mac/Linux: source venv/bin/activate
pip install -r requirements.txt

# Start the FastAPI Server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 4. Real-time Node.js Setup
Open a new terminal for the Socket.IO server:
```bash
cd backend_js
npm install
npm start
```
*(Runs the Emergency Intelligent System on Port 8001)*

### 5. Frontend Application Setup
Open a new terminal for the React Interface:
```bash
cd frontend
npm install
npm run dev
```
*(Runs the Vite dev server typically on Port 5173)*

### 6. Seeding Demo Data
To populate the app with initial hazard reports, mock users, and test data:
```bash
cd backend
export DATABASE_URL="postgresql+asyncpg://crowdsafe:crowdsafe_password@localhost:5433/crowdsafe_db"
python -m app.utils.seed_db
```

## 🔐 Test Credentials

During initial setup and after database seeding, you can log in with:
- **Admin Access**: `admin@example.com` / `password`
- **Standard User**: `user@example.com` / `password`
- *Test Users*: `rahul@bharat.com` / `Password123`
- *Test Users*: `roshan@test.com` / `Password123`

*(Note: Admin accounts have exclusive access to the Traffic Control Panel inside the Emergency Response view).*

## 🏗️ Deployment Architecture

- **Backend (Render / Railway)**: Host the Python API & Node.js WebSocket Server. Ensure to supply `DATABASE_URL`, `REDIS_URL`, and `JWT_SECRET` in environment variables.
- **Frontend (Vercel / Netlify)**: Connect your repository, set the root directory to `frontend`, output to `dist`, and build using `npm run build`.
- **Database**: Managed PostgreSQL instance (e.g., Supabase / Neon / Render DB).

---
*Created with ❤️ for a safer Bharat.*
