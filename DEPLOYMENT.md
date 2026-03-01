# Deploying Bquest (Vercel + Render + custom domain)

This guide assumes you host the **frontend** on **Vercel** and the **API** on **Render**, then attach your own domain to both.

## 1. Deploy the API (Render)

1. Push your repo to GitHub (if you haven’t already).
2. In [Render](https://render.com), **New → Web Service**.
3. Connect the repo and set:
   - **Root Directory:** `server`
   - **Runtime:** Node
   - **Build Command:** (leave empty or `npm install`)
   - **Start Command:** `npm start`
4. **Environment** (Environment Variables):
   - `SUPABASE_URL` = your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase service role key
   - `CLIENT_ORIGIN` = your frontend URL (see below)
   - `NODE_ENV` = `production`
5. Create the service. Note the URL (e.g. `https://bquest-api.onrender.com`).  
   **CLIENT_ORIGIN** must match the URL users use to open the app (e.g. `https://bquest.com` or the Vercel URL until you add a domain).

Render may spin down free services after inactivity; the first request after that can be slow.

## 2. Deploy the frontend (Vercel)

1. In [Vercel](https://vercel.com), **Add New → Project** and import your repo.
2. Set:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. **Environment Variables:**
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon key
   - `VITE_API_URL` = your Render API URL (e.g. `https://bquest-api.onrender.com`) — no trailing slash
   - `VITE_APP_URL` (optional) = same as your final app URL (e.g. `https://bquest.com`) — used so the QR scanner recognises your item links; if omitted, the app uses the current origin.
4. Deploy. Note the Vercel URL (e.g. `https://bquest.vercel.app`).

Go back to Render and set **CLIENT_ORIGIN** to this Vercel URL (or to your custom domain once it’s set).

## 3. Custom domain (e.g. bquest.com)

### Option A: One domain for app, subdomain for API

- **App:** `https://bquest.com` → Vercel  
- **API:** `https://api.bquest.com` → Render  

**Vercel (bquest.com):**

1. Project → **Settings → Domains** → Add `bquest.com` (and `www.bquest.com` if you want).
2. In your domain registrar, add the DNS records Vercel shows (usually A/CNAME).

**Render (api.bquest.com):**

1. Service → **Settings → Custom Domains** → Add `api.bquest.com`.
2. At your registrar, add the CNAME record Render gives you (e.g. `api` → `...onrender.com`).

Then set:

- **Vercel env:** `VITE_APP_URL` = `https://bquest.com`, `VITE_API_URL` = `https://api.bquest.com`
- **Render env:** `CLIENT_ORIGIN` = `https://bquest.com`

Redeploy both after changing env vars.

### Option B: Same domain with path-based API (e.g. bquest.com/api)

You can put the app and API on one domain using Vercel rewrites so `/api/*` is proxied to Render. That avoids CORS and keeps one domain, but requires a bit more config (Vercel rewrites to your Render URL). If you do that, you can leave `VITE_API_URL` unset in production so the app uses relative `/api` requests.

## 4. After going live

- **QR codes:** Generated labels use `CLIENT_ORIGIN` + `/items/:id`. Once `CLIENT_ORIGIN` is your real domain (e.g. `https://bquest.com`), printed labels will open the correct item profile when scanned.
- **Scan page:** The in-app **Scan** feature uses the device camera to scan a Bquest QR code and open that item’s profile. It works when the scanned URL is your app (same origin or `VITE_APP_URL`).
- **Supabase:** In the Supabase dashboard, add your production app URL (e.g. `https://bquest.com`) under **Authentication → URL Configuration → Redirect URLs** if you use email redirects or OAuth.

## 5. Checklist

| Where   | Variable                    | Example / note                          |
|---------|-----------------------------|----------------------------------------|
| Render  | `SUPABASE_URL`              | Supabase project URL                    |
| Render  | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (secret)     |
| Render  | `CLIENT_ORIGIN`             | `https://bquest.com` (your app URL)   |
| Vercel  | `VITE_SUPABASE_URL`        | Same Supabase URL                       |
| Vercel  | `VITE_SUPABASE_ANON_KEY`   | Supabase anon key                       |
| Vercel  | `VITE_API_URL`             | `https://api.bquest.com` (Render URL)  |
| Vercel  | `VITE_APP_URL`             | `https://bquest.com` (optional)        |
