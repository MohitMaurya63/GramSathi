# GramSathi — Production Deployment Guide

## 1. Database (MongoDB Atlas)
1. Create a free M0/M10 cluster on MongoDB Atlas (`ap-south-1` Mumbai region for lowest latency in India).
2. Whitelist your server IP (or `0.0.0.0/0` for Render/serverless) and copy `MONGO_URI`.

## 2. Backend Deployment
### Option A: Render (1-Click Blueprint)
1. Push repository to GitHub.
2. On Render Dashboard → **New → Blueprint** → select repo (`render.yaml` is auto-detected).
3. Fill in secret env vars (`MONGO_URI`, `CLIENT_URL`, `GEMINI_API_KEY`, `CLOUDINARY_*`, optional `FAST2SMS_API_KEY` / `WHATSAPP_*`).
4. Verify health at `https://<your-api>/api/health`.

### Option B: Linux VPS (Ubuntu + PM2 + Nginx + HTTPS)
```bash
cd backend
cp .env.example .env   # fill in production values
npm ci --omit=dev
npm i -g pm2
pm2 start ecosystem.config.js
pm2 save && pm2 startup
```
Proxy port `5000` through Nginx with Certbot SSL (`certbot --nginx -d api.yourdomain.com`).

## 3. Frontend Deployment (Vercel)
1. Import repository in Vercel → set **Root Directory** to `frontend`.
2. Add Environment Variable: `VITE_API_URL=https://<your-backend-domain>/api`.
3. Deploy — `frontend/vercel.json` automatically handles React Router SPA rewrites & immutable asset caching.

## 4. Post-Launch Checklist
- Update `CLIENT_URL` in backend `.env` to your live Vercel/custom domain (for CORS).
- Rotate Super Admin password after first production login.
- Enable `FAST2SMS_API_KEY` and `WHATSAPP_TOKEN` for live OTP & booking alerts.
