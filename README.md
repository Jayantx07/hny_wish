# Happy New Year, Kashish — Interactive 3D Memory Garden

A romantic, game-like 3D New Year garden built with **Three.js**, **React**, **TypeScript**, and **Vite** — crafted specially for **Kashish**.

## Features
- **Photorealistic-style 3D botanical garden**: Thousands of instanced volumetric 3D roses, dahlias, peonies, daisies, lilies, hydrangeas, lush foliage vines, and wind-swaying grass blades.
- **Monumental floating floral typography**: `"Kashish"` overhead at the grand floral arch, and `"2026"` blooming into vibrant crimson, rose, and gold `"2027"` at midnight.
- **Circular memory walk (Jan–Dec)**: 12 seasonal flower-wreathed picture frames encircling the reflective pond and central garden plaza, with interactive *"Look closer (E)"* Polaroid modals and discovery tracking.
- **Expressive 3D couple**: Hand-holding walk, run, jump, lakeside bench cuddle, and 8 interactive emotes (`1`–`8`): **Hug, Kiss, Propose, Dance, Spin, High five, Wave, Crackers**.
- **Dynamic sky, water & midnight finale**: Starry midnight sky with cratered full moon → countdown `3 · 2 · 1` → multi-stage fireworks & sparkler fountains → flower morph `2026 → 2027` → golden-rose sunrise → drifting flower petals & handmade parchment love letter.
- **Procedural romantic soundtrack**: Built-in Web Audio piano, music-box melody, string pad, discovery chimes, and fireworks audio (no external audio files needed).
- **Desktop & Mobile responsive**: WASD / Arrows + drag orbit + Shift to run + Space to jump on desktop; smooth virtual joystick + touch drag + compact emote drawer on mobile.

## Adding Your Monthly Photos
Drop your photos into `public/photos/` named by month:
- `january.jpg`, `february.jpg`, `march.jpg`, `april.jpg`, `may.jpg`, `june.jpg`, `july.jpg`, `august.jpg`, `september.jpg`, `october.jpg`, `november.jpg`, `december.jpg` (`.jpg`, `.jpeg`, `.png`, `.webp` supported; short names like `jan.jpg` or `01.jpg` also work).

No code edits required! Missing months automatically display bespoke botanical artwork.

## Customizing Text, Names & Letter
Edit [`src/config.ts`](src/config.ts) to customize:
- `recipientName` (`"Kashish"`)
- `senderName` (your name or sign-off at the bottom of the letter!)
- Every month's romantic caption and memory note
- The full love letter paragraphs

## Running Locally
```bash
npm install
npm run dev
```
Then open the displayed localhost URL in your browser (or your phone on the same Wi-Fi!).

To build for production:
```bash
npm run build
npm run preview
```
