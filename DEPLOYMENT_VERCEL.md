# Vercel Deployment Guide — The Peace Holidays

> **Important:** Do **not** point `thepeaceholidays.com` DNS to Vercel until you have tested and approved the live Vercel Preview URL. Your existing Hostinger WordPress site remains live and untouched.

---

## 1. Architecture Overview

- **Frontend (Vercel Edge CDN):** Pure responsive HTML5, CSS3, and Vanilla JS (`index.html`, `visa.html`, `visa-country.html`, `destinations.html`, `destination.html`, `packages.html`, `package.html`, `services.html`, `reviews.html`, `about.html`, `contact.html`, `admin.html`, `404.html`).
- **Serverless Backend (Vercel Node.js 20 Functions):**
  - `api/auth.mjs` — Admin session authentication (HMAC-signed `HttpOnly` cookie + rate limiting)
  - `api/content.mjs` — Public reads & authenticated admin writes for Visas, Destinations, Packages, Videos, Promo Banners, and Company info
  - `api/enquiries.mjs` — Rate-limited enquiry submission (`POST`) + authenticated admin management (`GET`, `PATCH`, `DELETE`)
  - `api/reviews.mjs` — Published testimonials (`GET`), rate-limited review submissions (`POST`), and admin moderation
  - `api/upload.mjs` — Authenticated/review Cloudinary signed-upload generator (videos upload directly from browser to Cloudinary CDN, bypassing serverless size limits)
- **Database (MongoDB Atlas):** Stores enquiries, reviews, visas, destinations, packages, videos, and banners. Auto-seeds initial collections from `data/*.json` on first read.
- **Media Storage (Cloudinary):** Hosts large landscape background videos, destination clips, vertical reels, and customer video testimonials outside GitHub.

---

## 2. GitHub Repository Setup

1. Create a GitHub repository (e.g., `thepeaceholidays-web`) and push the `html-site/` folder (`.gitignore` already excludes `node_modules/`, `.env*`, `uploads/`, and `*.mp4/*.webm/*.mov`).
2. Never commit large video binaries or `.env` secrets into GitHub.

---

## 3. MongoDB Atlas & Cloudinary Setup

1. **MongoDB Atlas (Free M0 or Production Cluster):**
   - Create a database user and allow Network Access (`0.0.0.0/0` for Vercel serverless IPs, or Vercel integration).
   - Copy your connection string (`MONGODB_URI`) and set `MONGODB_DB=thepeaceholidays`.
2. **Cloudinary (Video & Image CDN):**
   - From your Cloudinary Dashboard, copy **Cloud Name**, **API Key**, and **API Secret**.
   - In `admin.html`, any uploaded video/poster automatically uploads directly to Cloudinary and saves the CDN URL in MongoDB (or you can paste any direct MP4/Cloudinary/YouTube/Vimeo URL).

---

## 4. Vercel Deployment (Preview URL First)

1. In [Vercel Dashboard](https://vercel.com), click **Add New → Project** and import your GitHub repo.
2. If you pushed the parent folder, set **Root Directory** to `html-site` (if `html-site/` is the repo root, leave default).
3. Framework Preset: **Other** (Build Command: `npm run build`, Output Directory: `.`).
4. Add **Environment Variables** (from `.env.example`):
   - `ADMIN_PASSWORD` — Strong passphrase for `/admin`
   - `SESSION_SECRET` — Long random secret string (32+ chars)
   - `MONGODB_URI` — Your MongoDB Atlas URI
   - `MONGODB_DB` — `thepeaceholidays`
   - `CLOUDINARY_CLOUD_NAME` — Your Cloudinary cloud name
   - `CLOUDINARY_API_KEY` — Your Cloudinary API key
   - `CLOUDINARY_API_SECRET` — Your Cloudinary API secret
   - `NOTIFY_EMAIL` — `info@thepeaceholidays.com` (comma-separated for multiple inboxes; receives instant email alerts on every enquiry)
   - `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` — Google Workspace / Gmail App Password (e.g., `smtp.gmail.com`, `465`, `info@thepeaceholidays.com`, App Password) OR `RESEND_API_KEY`
   - `CALLMEBOT_RECIPIENTS` — Comma-separated `phone:apikey` pairs (e.g. `918169473039:key1,917718020703:key2,919594141969:key3`) so ALL team WhatsApp numbers notify simultaneously (or `WHATSAPP_CLOUD_TOKEN` + `WHATSAPP_PHONE_ID` + comma-separated `WHATSAPP_NOTIFY_TO`)
5. Click **Deploy** and test everything on the generated `*.vercel.app` preview URL:
   - All pages & clean routes (`/visa`, `/destinations`, `/packages`, `/reviews`, `/admin`, `/no-such-route` → 404)
   - Visa search, filters, country pages, and Enquiry Boarding-Pass confirmation
   - Admin login, editing visa prices, uploading/linking videos, and checking enquiries
   - Mobile responsiveness & video playback

---

## 5. Connecting `thepeaceholidays.com` (Only After Your Approval)

Once you confirm the Vercel preview URL is ready:
1. In Vercel **Project → Settings → Domains**, add `thepeaceholidays.com` and `www.thepeaceholidays.com`.
2. Update your Hostinger DNS `A` / `CNAME` records exactly as shown by Vercel.
3. Keep existing `MX` (`SMTP.GOOGLE.com`) and `TXT` (`SPF`) records unchanged so business email continues without interruption.
