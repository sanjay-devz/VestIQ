# Closet Companion

A local-first wardrobe catalogue and outfit planner built with HTML, CSS, and browser JavaScript. Wardrobe pieces and planned outfits are saved to IndexedDB in the current browser profile. There are no accounts or remote data services.

## Run locally

From this folder, start Python's static file server:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The server only serves the app files; wardrobe data stays in the browser.

## Backups

Use the up-arrow button in the top bar to download a JSON backup. Use the down-arrow button to restore a backup. Restoring replaces the wardrobe currently saved in that browser.
