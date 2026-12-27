# Sumit Gifts — Toys, Essentials, Sports & Custom Printing

A motion-rich, neo-brutalist storefront rebuild for **Sumit Gifts**, keeping every original section, product, description, and `₹` price intact while upgrading visual craft, interactivity, and animation.

## How to Run Locally

No build step or package installation is required. Serve the folder with any static HTTP server (recommended so smooth scroll, WebGL, and fonts behave cleanly):

### Option 1: Python
```bash
python -m http.server 8080 --bind 127.0.0.1
```
Then open [http://localhost:8080]).(http://localhost:8080

### Option 2: Node (`npx serve`)
```bash
npx serve .
```

### Option 3: VS Code Live Server
Open the folder in VS Code and click **Go Live** on `index.html`.

> Opening `index.html` directly via `file://` also works because all libraries use standard UMD script builds and all artwork is local SVG.

---

## Project Structure

```text
sumitgiffs/
├── index.html               # Semantic markup & progressive enhancement bootstrap
├── css/
│   ├── tokens.css           # Palette, borders, shadows, spacing & clamp() fluid type
│   ├── base.css             # Reset, chunky UI primitives, marquee, preloader, cursor, drawer
│   └── sections.css         # Header, hero, departments, print studio, sports, spotlight, footer
├── js/
│   ├── data.js              # Full product catalog (₹ prices) & initial 2-item bag seed
│   ├── cart.js              # Shopping bag drawer, qty/remove/total, localStorage, fly-to-bag
│   ├── hero-3d.js           # Three.js hero scene (gift, mug, cricket bat, shuttlecock)
│   ├── print-studio.js      # Morphing SVG mockup, photo upload, drag-drop, presets, magic mug
│   ├── shop-gallery.js      # 15-photo About Us gallery filters & keyboard lightbox
│   ├── animations.js        # Preloader, Lenis, ScrollTrigger, pinned tracks, motion paths, micro-FX
│   └── main.js              # Safe module bootstrap
├── assets/
│   ├── art/                 # Original local neo-brutalist SVG illustrations
│   │   ├── hero-fallback.svg
│   │   ├── toys.svg
│   │   ├── essentials.svg
│   │   ├── sports.svg
│   │   ├── print-studio.svg
│   │   ├── sports-cricket.svg
│   │   ├── sports-badminton.svg
│   │   └── sports-carrom.svg
│   └── shop/                # 15 real physical shop photos (almirah also featured on homepage)
```

---

## Key Features & Animations

1. **Gift-Box Preloader:** Shaking gift box pops its lid, bursts geometric confetti, and reveals the storefront (with a **Skip** button, failsafe timer, and automatic bypass for `prefers-reduced-motion`).
2. **Hero & Three.js Scene:** Split-letter bounce headline beside a cursor-reactive 3D scene featuring a floating gift box, ceramic mug, Kashmir willow cricket bat, and shuttlecock (falls back gracefully to `assets/art/hero-fallback.svg` if WebGL is unavailable).
3. **Scroll-Aware Header:** Shrinks smoothly on scroll with a live top progress bar, active-section nav highlight, and mobile menu drawer.
4. **Departments (Pinned Horizontal Scroll):** On desktop (`≥1024px`), vertical scrolling drives a horizontal track across Toys, Essentials, Sports & Gaming, and Custom Printing with 3D card flip-in, cursor tilt, and glare highlight.
5. **Custom Print Studio:** Pinned showcase where switching between **T-Shirts (`₹399`)**, **Mugs (`₹249`)**, and **Photo Prints (`₹49`)** morphs the SVG product silhouette. Upload or drag-and-drop a photo, try built-in presets, adjust zoom, toggle **Magic Mug Mode**, and book straight into the shopping bag with your customization label.
6. **Sports Motion Paths:** A stitched cricket ball rolls along a curved scroll-driven path while a shuttlecock arcs overhead above the Cricket Bat, Badminton Kit, and Carrom & Chess cards.
7. **Toys & Essentials Spotlight:** Multi-layer parallax stickers, diagonal `clip-path` image reveals, and stacking item cards.
8. **Micro-Interactions & Marquees:** Infinite marquee strips (pause on hover), magnetic buttons, custom cursor (desktop pointer only), ripple clicks, flying product-to-bag animation, bouncing bag counter, and oversized kinetic footer wordmark.
9. **Working Shopping Bag & Catalog Modal:** Full add/remove/quantity/subtotal drawer persisted in `localStorage`, plus a quick catalog modal via **View All 32 Items**.
10. **About Us & Physical Shop Gallery:** Features **Mr. Sumit** (owner of Sumit Gift Centre, Nagri Palampur — ready for his portrait at `assets/shop/owner-sumit.jpg`), shop contact details (`88949 98292`), a homepage quality spotlight featuring **only** the steel mini almirah photo (`13-steel-almirah.jpg`), and a filterable **15-photo** gallery with a keyboard-accessible lightbox.

---

## Quality & Accessibility Notes

- **60fps-first:** Animations prioritize GPU-friendly `transform`, `opacity`, and `clip-path`.
- **No-JS & CDN Resilient:** Content remains visible if JavaScript or external CDNs fail to load.
- **Reduced Motion:** Respects `@media (prefers-reduced-motion: reduce)` across CSS, GSAP, Lenis, Three.js, marquee, cursor, and preloader.
- **Responsive:** Lighter grid/stacking behaviors automatically apply on viewports below `1024px`.
