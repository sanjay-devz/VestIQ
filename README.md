# VestIQ — Wardrobe Manager

A 2D/3D garment design studio, React-powered wardrobe catalogue & collections manager, GSAP-animated UI, and Three.js WebGL 3D dummy outfit planner built with a separated `frontend/`, `backend/`, and `assets/` architecture.

## Project Structure

```text
wardrobe-manager/
├── assets/         # Circular VestIQ logo & visual brand assets
├── backend/        # Python HTTP REST API & SQLite persistence (db.py, server.py)
├── frontend/       # HTML, CSS, 2D garment/dummy engine & client app
└── README.md
```

## Features

- **2D Dress & Garment Studio**: Customize 52 multi-zone 2D flat-sketch templates or upload your own 2D black-and-white sketch with custom colours, fabric patterns, scale, angle, and contrast. Switch between **Female**, **Unisex**, and **Male** design spaces in the studio without affecting saved wardrobe items or planned outfits.
- **2D Dummy Try-On (Boy & Girl Faces)**: Preview complete outfits live on the neutral 2D human dummy with selectable smiling **Boy** or **Girl** faces while scheduling, and click any calendar day to view the dummy wearing all pieces scheduled for that day.
- **User Details & Live Theme Settings**: Edit your profile details and switch between Linen, Light, and Dark modes with 5 accent themes directly from the sidebar.
- **SQLite Backend + Offline Mirror**: Persists items, outfits, user details, and theme settings to `backend/data/vestiq.db` via the Python backend, with an automatic browser IndexedDB mirror.

## Run locally

From this folder, start the VestIQ server:

```sh
python3 backend/server.py --port 8000
```

Then open <http://localhost:8000>.

## Deploy to Vercel

Import this repository into Vercel and deploy it as a static site. The root route serves `frontend/index.html`; the app's scripts, styles, and logo are served from the repository's `frontend/` and `assets/` folders.

On Vercel, wardrobe data is saved in the browser's IndexedDB. It persists in that browser, but it is not shared across browsers or devices. The SQLite API is for local development and is not deployed as a persistent Vercel backend. Export a backup from the top bar to move data between browsers. Shared cloud storage requires a hosted database and an API configured with its connection string.

## Backups

Use the up-arrow button in the top bar to download a JSON backup. Use the down-arrow button to restore a backup.
