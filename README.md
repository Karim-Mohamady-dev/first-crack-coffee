# First Crack — Coffee Roastery

An **original rebuild** created from a video description of a Facebook reel by
"Umair Web app developer" showing a coffee roastery landing + store called
"FIRST CRACK". All code, copy, layout, and design decisions in this project
were written from scratch by Muse — no source code, assets, or design files
from the original creator were copied or used.

## What it is

A bilingual (English / Arabic, full RTL) coffee roastery storefront built with
React + TypeScript + Vite + Tailwind CSS v4.

- **Interactive roast dial** — drag, click a segment, or use arrow keys/buttons
  to switch LIGHT / MEDIUM / DARK. The dial redraws the roast curve chart
  (with a moving "FIRST CRACK 196°C" marker), changes the roast badge, recolors
  the bean jar, and warms the page background tint. The chosen level persists
  in `localStorage`.
- **Beans store** — six single origins with tasting notes, roast level, ratings,
  and demo prices. Live search filters the cards. Add to cart updates the badge
  and opens a slide-in cart drawer with quantity controls, remove, subtotal,
  and a clearly labeled demo checkout that shows a "demo order placed"
  confirmation. No payment is taken.
- **Brew guide** — Pour Over, French Press, and Espresso with ratio, grind,
  time, and step-by-step instructions.
- **Story section, newsletter** (email validation with success/error states),
  mobile hamburger nav, and language toggle saved to `localStorage`.

## Demo data

All beans, prices, ratings, and story details are invented demo data, clearly
labeled as such in the UI and footer. The cart and checkout are demos only.

## Run

```bash
npm run build   # type-check + production build
npm run dev     # local dev server
```
