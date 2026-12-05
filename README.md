# Winter Village ✨

A luxury, cinematic Christmas festival website in pine green, midnight navy and warm gold. The hero is a fully procedural Three.js village at night. It has falling snow, glowing shop windows, a cobbled lantern path, pine forests, layered mountains and a giant fir wrapped in softly breathing fairy lights under the North Star. As you scroll, the camera walks from the village gate to Tree Square, and then the rest of the site opens up.

No 3D models, photos or audio files are downloaded. The scene, illustrations and ambient sound are all generated in code.

## Quick start

```bash
npm install
npm run dev       # local dev server → http://localhost:5173
npm run build     # production build → dist/
npm run preview   # serve the production build → http://localhost:4173
npm run art       # regenerate the SVG illustrations in public/art (optional)
```

Requires Node 18+. The build uses relative paths, so you can upload the `dist/` folder to any static host (Netlify, Vercel, GitHub Pages, cPanel, an S3 bucket) or open it from a sub-folder.

## What's on the page

| # | Section | Notes |
|---|---|---|
| 01 | Sticky navigation | Anchors with active-section highlight, a mobile menu (Esc closes it), a wishlist counter and the "Explore the Festival" button |
| 02 | Cinematic hero | 3D village, two CTAs, **Play sound** (starts muted) and **Pause snow** controls. "Enter the Village" glides the camera down the path to the tree |
| 03 | Christmas countdown | Days, hours, minutes and seconds to midnight on 25 Dec in a configurable timezone. Shows a greeting on Christmas Day, then rolls on to next year |
| + | Lucky Window Christmas Draw *(added)* | 24 shuttered windows, one hides the prize. Visitors pick 1–24 and comment it on your post. The winning window opens on reveal day, and a sealed fingerprint proves the number never changed |
| 04 | Village guide: The North Star Express | Isometric 3D snow globe: a red train runs a curved track past 5 distinct landmarks with wooden signposts. Pick a stop on the line diagram (arrow keys work), tap a signpost, or swipe the ticket cards on mobile. The ticket-style details appear at once, the train rides there, the globe turns to show the landmark, and the ticket gets an “Arrived” stamp. Drag to turn the globe. Reduced motion or no WebGL shows a static illustrated globe |
| 05 | Festival schedule | Music / Food / Family filters. Every event is clearly marked **Demo** |
| 06 | Gift shop | Filters, a detail dialog and a wishlist saved in `localStorage`. You can copy the list; there is no checkout |
| 07 | Gallery | 8 original illustrations, a lightbox (← → Home End Esc) and descriptive alt text |
| 08 | Wish card studio | 4 designs, live canvas preview and **Download PNG** (1080×1350). The wish never leaves the device |
| 09 | Village story | Editorial story with a large illustration and gentle scroll reveals |
| 10 | FAQ, contact, footer | Accessible accordion and an honest contact block (see below). The footer has "Back to the top" |

## Before you launch

Set `SITE.contactEmail` in `src/data/content.js`. That one inbox powers:
- **Reserve Tickets**: the guest's email app opens with the event and party size filled in.
- **Place Order**: the cart is written out as an order email (the cart can also be copied).
- **Send Note**: the contact form.

Until it is set, events offer **Add to Calendar**, the cart offers **Copy order details**, and the contact card is hidden. No message is ever claimed as sent by the site itself.

## Changing content

**Everything editable lives in one file: `src/data/content.js`.**

- `SITE.timezone`: IANA timezone for the countdown and advent calendar (default `Asia/Kolkata`). An invalid value falls back to Asia/Kolkata.
- `SITE.contactEmail`: leave it as `''` to show the labelled demo form, which never sends anything. Set an address to show a real `mailto:` button.
- `STOPS`: village guide stops (name, kicker, hours, story, highlights). Where each landmark stands in the globe is set in `LAYOUT` at the top of `src/scene/express.js`.
- `EVENTS` / `EVENT_CATEGORIES`: festival schedule.
- `GIFTS` / `GIFT_FILTERS`: gift cards. `icon` picks one of the `g-*` line illustrations in the SVG sprite at the top of `index.html`.
- `GALLERY`: image path, title and alt text for each postcard.
- `DRAW`: the prize draw — prize, the post to comment on, hashtag, close and reveal times, rules, and the sealed winning number (see below).
- `FAQ`: questions and answers.

Hero copy, section headings and the story text are plain HTML in `index.html`.

### Running the Lucky Window draw

1. Choose the winning number and a secret phrase, then run:
   `npm run seal -- 7 "snowy owls sing at midnight"`
2. Paste the printed `sealedFingerprint` into `DRAW` and deploy. **Leave `winningNumber` as `null`.** This is a static site, so anything in the code can be read by visitors.
3. Set `DRAW.commentOn.url` to your post, and check `closes` / `reveal` (local to `SITE.timezone`).
4. On reveal day, set `winningNumber` and `secretPhrase` to the same values and redeploy. The winning window opens and the page shows **Verified** next to the fingerprint.
5. To see how the reveal looks without changing anything, open `?drawpreview=7`.

The site never collects entries. People enter by commenting on your post, and you pick the winner from those comments under the rules in `DRAW.rules`. Check your platform's promotion rules and local contest laws before running it.

### Product & gallery images

Gift photos (`public/shop/*.webp`), gallery frames (`public/gallery/*.webp`), the hero poster and story image (`public/art/*.webp`) are studio 3D renders made from this project:

```bash
npx vite --port 5174          # dev server (serves render.html)
python3 render_assets.py      # Playwright script used to capture them (see render/products.js)
```

Swap any of them for real photography by keeping the same file names, or change the paths in `content.js`.

### Changing assets

- **Illustrations**: `public/art/*.svg` are generated by `scripts/generate-art.mjs`, which is seeded so the output is the same every time. Edit the script and run `npm run art`, or drop in your own images (licensed, ideally WebP/AVIF) and update the paths in `GALLERY`.
- **Share image**: `public/og-image.jpg` (1200×630) is a render of the real 3D hero. Replace it with your own if you like. Use absolute URLs in the `og:` tags once you have a domain.
- **Favicon**: `public/favicon.svg` and `public/apple-touch-icon.png`.
- **Colours and type**: CSS custom properties at the top of `src/styles/main.css`. The page uses a red velvet & gold palette (the 3D hero stays a night scene). Snow falls over the whole page below the hero; one shared toggle controls it everywhere. The 3D palette is at the top of `src/scene/village.js`.

## Project structure

```
index.html                  semantic page + icon sprite
src/main.js                 boots each feature independently
src/data/content.js         ← all editable content
src/scene/village.js        procedural Three.js village (lazy-loaded)
src/scene/express.js        North Star Express snow globe (lazy-loaded)
src/scene/textures.js       canvas-generated glow / flare / mist textures
src/ui/*.js                 nav, hero, countdown, advent, guide, schedule,
                            gifts, gallery, studio, faq, audio, utils
src/styles/main.css         all styling
scripts/generate-art.mjs    SVG illustration generator
public/                     favicon, share image, art
```

## Performance, accessibility and fallbacks

- The 3D scene is a separate, lazy-loaded chunk. The page is readable and interactive before it arrives, because an illustrated version of the village shows instantly and cross-fades into the 3D scene.
- Pixel ratio is capped (2 on desktop, 1.5 on mobile). Mobile gets about half the particles, trees and houses, and no bloom. If the first 90 frames are slow, bloom turns off and resolution drops automatically.
- Rendering pauses when the hero is off-screen or the tab is hidden. Snow, lights and smoke all animate on the GPU.
- **Reduced motion** (`prefers-reduced-motion`): the snow starts paused, the lights hold steady, there's no parallax, the camera follows scroll directly and reveals are instant.
- **No WebGL**: a designed illustration with CSS snow is shown instead, and the rest of the site works unchanged. To test it, add `?nowebgl` to the URL.
- Semantic landmarks, a skip link, visible focus rings, real buttons and labels, native `<dialog>` modals with focus return, `aria-live` updates for filters and the countdown, and inert collapsed accordion panels.
- Fonts (Fraunces, Figtree) are bundled from npm. Nothing is hotlinked.

### Handy URL switches for testing

| URL | Effect |
|---|---|
| `?nowebgl` | Force the illustrated fallback |
| `?reducedmotion` | Simulate reduced motion |
| `?now=2026-12-25T06:00:00Z` | Pretend it is a different moment (try Christmas Day or 26 Dec) |
| `?drawpreview=7` | Preview the prize-draw reveal with window 7 (clearly labelled as a preview) |

## Privacy

Nothing is sent anywhere. The wishlist, your lucky-window pick and your wish card live only in this browser's `localStorage`. There are no analytics, cookies, trackers or backend.

## Credits

- 3D scene, illustrations, icons and ambient sound: original, made procedurally for this project.
- Fonts: [Fraunces](https://github.com/undercasetype/Fraunces) and [Figtree](https://github.com/erikdkennedy/figtree), both under the SIL Open Font License, via Fontsource.
- [Three.js](https://threejs.org) (MIT) and [Vite](https://vitejs.dev) (MIT).

## Known limitations

- The festival, gifts and prices are sample content. There is no real ticketing, checkout or mail.
- The contact form is a labelled demo until `contactEmail` is set. A real form needs a backend or a form service.
- Older iOS Safari versions without `<dialog>` support (before 15.4) will not show the modals.
- Ambient audio needs a user click to start, which is how browsers work.
- The share-preview tags use relative image paths. Some social networks need absolute URLs, so update them after you deploy.
