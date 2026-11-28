# ShopSmart — Production Deployment & Operations Guide

> **Deployment Preparation Status:** ✅ **DEPLOYMENT-READY**  
> All routes, assets, clean URLs, mobile viewports, SEO metadata, and REST API endpoints have passed automated verification (75/75 QA checks passed).

---

## 📌 1. Deployment-Ready vs. Actually Live

- **Deployment-Ready (Current State):** The entire codebase is audited, dependencies locked in `package-lock.json`, static assets optimized, security policies applied (zero hardcoded secrets), automated QA suite passing, and hosting configurations finalized.
- **Actually Live (Next Step):** Pushing this repository to a Git provider (GitHub / GitLab) and connecting it to a cloud hosting platform (Render / Vercel / Railway) to broadcast it on the public internet.

---

## 🏗️ 2. Recommended Hosting Architecture

### Option A: Unified Full-Stack Service on Render.com (Recommended for FYP Defense)
- **Why it wins:** A single service hosts both the Express REST API (`/api/*`) and all web pages (`/`, `/categories`, `/deals`, `/compare`, `/about`, `/404`). Zero CORS issues, zero cross-domain cookie obstacles, and 100% free tier.
- **Runtime:** Node.js (v18, v20, or v22)
- **Build Command:** `npm install`
- **Start Command:** `npm start`

### Option B: Decoupled Deployment (Vercel + Render)
- **Frontend (Vercel):** Hosts static HTML/CSS/JS with automatic edge caching.
- **Backend (Render):** Hosts Node.js Express API.
- **Configuration:** Set `API_BASE = 'https://your-backend.onrender.com/api'` in `shopsmart-shared.js`.

---

## 🚀 3. Step-by-Step Deployment Walkthrough (Render.com)

### Step 1: Initialize Git & Push to GitHub
Open your terminal in this directory:
```bash
git init
git add .
git commit -m "feat: complete ShopSmart multi-page website and REST backend"
git branch -M main
git remote add origin https://github.com/<your-username>/shopsmart-fyp.git
git push -u origin main
```

### Step 2: Create Web Service on Render
1. Log in to [dashboard.render.com](https://dashboard.render.com) (free account).
2. Click **New +** → **Web Service**.
3. Select your GitHub repository `shopsmart-fyp`.
4. Configure basic settings:
   - **Name:** `shopsmart` (or your chosen name)
   - **Region:** Closest to your users (e.g., Frankfurt, Singapore, or Oregon)
   - **Branch:** `main`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** `Free`

### Step 3: Configure Environment Variables
In the Render dashboard, navigate to the **Environment** tab and add:

| Key | Example Value | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Enables production optimizations |
| `PORT` | `10000` *(Render sets this automatically)* | Port assigned by cloud container |
| `JWT_SECRET` | `generate-a-secure-random-string-here` | Secret for stateless authentication signatures |

> ⚠️ **Security Rule:** Never commit real secrets to GitHub. Always input them securely via the hosting provider's dashboard.

### Step 4: Click "Create Web Service"
Render will build the project, run `npm install`, start `server.js`, and provide you with a live URL:
`https://shopsmart-xyz.onrender.com`

---

## 🌐 4. Connecting a Custom Domain & Free Automatic HTTPS

If you have purchased a custom domain (e.g., `shopsmart.pk` or `shopsmart-compare.com`):

1. **In Render Dashboard:** Go to **Settings** → **Custom Domains** → **Add Custom Domain** (e.g., `www.yourdomain.com`).
2. **In Your Domain Registrar (Cloudflare, Namecheap, GoDaddy):**
   - Add a `CNAME` record:
     - **Name:** `www`
     - **Target:** `shopsmart-xyz.onrender.com`
   - Or add an `ALIAS` / `ANAME` record for apex domain (`yourdomain.com`).
3. **Automatic SSL/TLS:** Render provisions an industry-standard **Let's Encrypt SSL certificate** automatically within 15–30 minutes, giving you green padlock HTTPS encryption for your FYP defense.

---

## 🧪 5. Testing the Live Website

Once the site is live, run through this 5-minute sanity checklist:
1. **Homepage:** Visit `https://your-url.com` — verify hero metrics and category pills load.
2. **REST API Badge:** Confirm the green badge displays `REST API Online` in the header toolbar.
3. **All Pages Navigation:** Click **Categories**, **Deals**, **Compare**, and **About**; verify zero 404 errors.
4. **404 Handling:** Visit `https://your-url.com/random-page` — verify friendly 404 page with search tool appears.
5. **Mobile Responsiveness:** Open on a physical phone or Chrome DevTools mobile view; verify the hamburger menu works smoothly.
6. **API Verification:** Visit `https://your-url.com/api/health` — verify JSON response `{ "status": "OK", "totalProducts": 12 }`.

---

## 🔄 6. Content Updates & Instant Rollback Strategy

### How to Safely Update Content:
1. Make edits locally (e.g., adding a new product to `SHOP_PRODUCTS`).
2. Run the automated QA audit before deploying:
   ```bash
   node test-website-qa.js
   ```
3. Commit and push:
   ```bash
   git add .
   git commit -m "content: add 2 new smart home products"
   git push origin main
   ```
4. Render detects the push and deploys the new version automatically within 2 minutes with zero downtime.

### How to Instant Rollback if an Update Breaks:
1. In the **Render Dashboard**, click on your Web Service.
2. Navigate to the **Events** or **Deploys** tab.
3. Find the previous stable deployment (e.g., "Deploy #12").
4. Click the three dots `...` next to it → Select **Rollback to this deploy**.
5. Within 15 seconds, the server reverts to the previous working build.

---

## 📋 7. Launch Readiness Checklist

- [x] All 5 core pages built and styled consistently (`index`, `categories`, `deals`, `compare`, `about`).
- [x] Helpful 404 page created with search box and recommendation shelf.
- [x] Mobile drawer navigation with keyboard ESC support and touch targets >= 44px.
- [x] WCAG 2.1 AA accessible focus outlines and skip-to-content links.
- [x] `prefers-reduced-motion` responsive styling implemented.
- [x] SEO XML Sitemap (`sitemap.xml`) and Web Crawler rules (`robots.txt`) configured.
- [x] Open Graph social sharing cards and Schema.org JSON-LD structured data validated.
- [x] Express clean URL routing configured for `/deals`, `/categories`, etc.
- [x] 75/75 QA automated tests passing without failures.
- [x] `.gitignore` in place protecting `node_modules` and `.env`.
