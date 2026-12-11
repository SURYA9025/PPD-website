# HiredUp — College Student Internship & Job Portal

Full-stack internship & job portal (Student Portal + Employer Company Portal + Android APK + Node.js/Express/SQLite backend).

## One-Click Deploy on Render (Web + Backend Together)
1. Push this repo to GitHub (already done).
2. Open [Render](https://render.com) → **New +** → **Blueprint** (or **Web Service**).
3. Select this repository (`render.yaml` is auto-detected):
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Health Check:** `/api/health`
4. Render serves:
   - **Student Portal:** `https://<your-service>.onrender.com/`
   - **Company Portal:** `https://<your-service>.onrender.com/company-portal.html`
   - **REST API:** `https://<your-service>.onrender.com/api/*`

## Run Locally
```bash
cd backend
cp .env.example .env
npm install
node server.js
```
Open http://localhost:5000 in your browser.
