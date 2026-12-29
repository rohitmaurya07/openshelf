# OpenShelf Admin Application

Standalone, isolated administration console for managing the OpenShelf directory and running AI-assisted application research.

## Setup

```bash
cd admin
npm install
npm run dev
```

Runs on `http://localhost:5174` by default.

## Environment Variables

- `VITE_API_URL`: Backend API origin (e.g. `http://localhost:5000` in dev, `https://api.yourdomain.com` in production).
- `VITE_PUBLIC_SITE_URL`: Public frontend URL for external preview links.

## Security & Deployment

- Deploy this `admin/` directory as a **separate private deployment** (e.g. private subdomain or behind Cloudflare Access / Vercel Deployment Protection / VPN).
- Set `ADMIN_URL` in `server/.env` to match your deployed admin origin so CORS and `HttpOnly` auth cookies work securely.
- All `/api/admin/*` and write `/api/apps/*` endpoints enforce server-side JWT authentication and `admin`/`moderator` role authorization.
