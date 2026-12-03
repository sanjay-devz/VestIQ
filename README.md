# Closet Companion

A local-first 2D garment studio, wardrobe catalogue, and outfit planner built with HTML, CSS, and browser JavaScript. Wardrobe pieces and planned outfits are saved to IndexedDB in the current browser profile. There are no accounts or remote data services.

## Features

- **2D Dress & Garment Studio**: Choose from 2D technical flat-sketch garment templates (dresses, shirts, t-shirts, blouses, sweaters, sweatpants, jeans, skirts, shorts, jackets, coats, sneakers, boots, heels, bags, and accessories) or upload your own 2D black-and-white line sketch.
- **Per-Part 2D Customization**: Click directly on garment zones (such as bodice, skirt, collar & cuffs, waistband, drawstring, or sneaker sole & stripe) to customize each part's colour, fabric pattern, pattern ink colour, scale, angle, and contrast.
- **Wardrobe Storage & 2D Dummy Outfit Planner**: Store customized 2D pieces in your local IndexedDB wardrobe, edit them again in 2D anytime, try full costumes live on a neutral 2D human dummy while scheduling outfits, and press any calendar day to see the dummy wearing all selected pieces for that day.

## Run locally

From this folder, start Python's static file server:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The server only serves the app files; wardrobe data stays in the browser.

## Backups

Use the up-arrow button in the top bar to download a JSON backup. Use the down-arrow button to restore a backup. Restoring replaces the wardrobe currently saved in that browser.
