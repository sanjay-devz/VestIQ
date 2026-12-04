# VestIQ — Wardrobe Manager

A 2D/3D garment design studio, React-powered wardrobe catalogue & collections manager, GSAP-animated UI, Three.js WebGL 3D dummy outfit planner, and Supabase-authenticated per-user cloud workspace.

## Project Structure

```text
wardrobe-manager/
├── assets/                          # Circular VestIQ logo & visual brand assets
├── backend/                         # Local dev Python HTTP server & SQLite fallback (db.py, server.py)
├── frontend/                        # Static HTML, CSS, 2D/3D engines, auth UI & client modules
│   ├── css/styles.css
│   └── js/
│       ├── env-config.js            # Public runtime Supabase config (generated during Vercel build)
│       ├── auth.js                  # Supabase Auth controller (Sign In, Sign Up, Reset, Recovery, Sign Out)
│       ├── cloud-store.js           # Per-user Postgres JSONB workspace persistence & legacy IndexedDB import
│       └── app.js                   # Main VestIQ state, views, auth gating & sync handling
├── scripts/
│   └── build-config.mjs             # Vercel build script: injects SUPABASE_URL + publishable key safely
├── supabase/
│   └── migrations/
│       └── 001_wardrobe_workspaces.sql  # Postgres table, trigger & strict RLS policies
├── .env.example                     # Local Supabase environment variable template
├── vercel.json                      # Vercel static build + rewrites
└── README.md
```

## Features

- **Per-User Authentication & Privacy**: Email/password sign-up and sign-in, password visibility toggles, email confirmation handling, password reset & recovery, persisted/refreshed sessions, and strict in-memory state clearing on sign-out or account switch.
- **Private Cloud Storage (`wardrobe_workspaces`)**: Stores each user's items, outfits, collections, profile details, and theme settings in a single RLS-protected Supabase Postgres JSONB row (`auth.uid() = user_id`).
- **2D / 3D Dress Studio, Outfit Planner & Collections**: Customize multi-zone 2D/3D garments, try outfits on the 2D/3D dummy (`Boy` / `Girl` faces), schedule looks on the calendar, and save reusable Collections.
- **Safe Legacy Browser Import**: When a newly signed-in account has no cloud workspace yet and the browser has existing IndexedDB data, VestIQ explicitly offers to import it into that account or start empty (never auto-uploading local data).
- **JSON Backups**: Export and import JSON wardrobe backups anytime from the top bar.

---

## Supabase Setup

### 1. Apply the SQL Migration
1. Open your project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor** → **New query**.
3. Copy and run the full contents of [`supabase/migrations/001_wardrobe_workspaces.sql`](supabase/migrations/001_wardrobe_workspaces.sql).
   - Creates `public.wardrobe_workspaces` (`user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`, `workspace jsonb`, `created_at`, `updated_at`).
   - Adds an automatic `updated_at` trigger (`set_wardrobe_workspaces_updated_at`).
   - Enables Row Level Security (`RLS`), revokes `PUBLIC`/`anon` privileges, grants `SELECT, INSERT, UPDATE, DELETE` only to `authenticated`, and enforces separate `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies requiring `auth.uid() = user_id`.

### 2. Configure Email Auth & Redirect URLs
1. In **Authentication** → **Providers** → **Email**: ensure **Enable Email provider** is turned on.
   - If **Confirm email** is enabled, users will receive a verification link and see a "Check your inbox" screen with a **Resend confirmation email** action after signing up.
2. In **Authentication** → **URL Configuration**:
   - Set **Site URL** to your production deployment URL, e.g. `https://your-vestiq-app.vercel.app`.
   - Under **Redirect URLs**, add:
     - `https://your-vestiq-app.vercel.app/`
     - `https://your-vestiq-app.vercel.app/auth/callback`
     - `http://localhost:8000/` (for local testing with Supabase)
     - `http://127.0.0.1:8000/` (for local testing with Supabase)

### 3. Copy Public Keys Only
From **Project Settings** → **API**:
- Copy your **Project URL** (`https://<project-ref>.supabase.co`).
- Copy your **Publishable key** (`sb_publishable_...` or legacy `anon` public key).
- **Never** expose `service_role` or `sb_secret_*` keys in `frontend/`, `.env` client variables, or Vercel browser builds.

---

## Deploy to Vercel

`vercel.json` runs `node scripts/build-config.mjs` during deployment to write your public Supabase configuration into `frontend/js/env-config.js` (and refuses to build if a `service_role` or `sb_secret_` key is mistakenly provided).

1. Import this repository into Vercel.
2. In Vercel **Project Settings** → **Environment Variables**, add (for Production & Preview):
   - `SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_...` (your public publishable/anon key)
3. Deploy. Vercel runs `node scripts/build-config.mjs` and serves `/` via `/frontend/index.html` and `/auth/callback` via `/frontend/index.html`.
4. If Supabase environment variables are missing or invalid in production, VestIQ blocks access behind a **Cloud setup required** error screen rather than falling back to shared IndexedDB or SQLite.

---

## Run Locally

### Option A — Local Server with Supabase Auth (mirrors production)
1. Copy `.env.example` to `.env` and fill in `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.
2. Start the server:
   ```sh
   python3 backend/server.py --port 8000
   ```
3. Open <http://localhost:8000> or <http://127.0.0.1:8000>. `/api/config` serves your public Supabase config to the browser.

### Option B — Development-Only Local SQLite Mode (no cloud auth)
For offline local UI development against `backend/data/vestiq.db` (localhost only):
```sh
python3 backend/server.py --port 8000 --dev-sqlite
```
*(Or omit `.env` on localhost and click **Continue in Development-Only Local SQLite Mode** from the setup card.)*
The sidebar displays an explicit `DEV MODE · Local SQLite (No Auth)` badge; this mode is restricted to localhost development and never enabled in production.

## Backups

Use the up-arrow button (`↥`) in the top bar to download a JSON backup, and the down-arrow button (`↧`) to restore a backup into your active workspace.
