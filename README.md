# Bob Dunbar — website

A one-page site for a heavy-metal **songwriter, producer and engineer**.

- **World:** committed dark — obsidian black + bone type + a single **molten ember** accent (amber → orange → crimson, like forged metal / stage pyro).
- **3D + motion:** a live **Three.js** hero — a craggy obsidian orb with molten rim-light and drifting embers, mouse- and scroll-reactive; **3D-tilt** album covers; a credits marquee; scroll reveals; animated stat counters.
- **Type:** **Anton** (impact display) · **Archivo** (body) · **JetBrains Mono** (credits / labels).
- 100% static, self-contained (self-hosted fonts, images and Three.js — no CDNs). No build step.

## Run locally
```bash
npx serve .        # or: python3 -m http.server 8000
```

## Deploy to Vercel
1. Push this folder to a GitHub repo.
2. Vercel → **Add New → Project** → import it. Framework preset: **Other** (static). No build command; output = repo root.
3. Deploy. `vercel.json` sets clean URLs and long-cache headers for `/fonts`, `/images`, `/vendor`.

## ✏️ Replace before going live

The copy reflects **your stated facts** (4 albums; a record in the Heavy Metal Hall of Fame; own label & publishing; engineered/produced many records; studios in Nashville, New York, Muscle Shoals & DC; Music City Song Festival professional-division finalist). The items below are **placeholders** to swap in:

| Where | Placeholder | File |
|---|---|---|
| Email | `bob@bobdunbarmusic.com` | `index.html` (contact + footer) |
| Album titles / artwork | "Record I–IV" + typographic covers | `index.html` → `.records` (drop in real titles, years, cover art) |
| Which record is Hall of Fame | flagged on "Record III" | move the `Hall of Fame` flag to the right record |
| Collaborators | intentionally **not named** | add real names/logos you can substantiate (a "Worked with" strip) |
| Photos | stock studio/stage imagery in `/images` | replace with your own studio / live shots |

The contact form opens the visitor's email app (a pre-filled `mailto:`) — no server needed.

## Structure
```
index.html · styles.css · script.js
vendor/    three.min.js (r128, self-hosted)
fonts/     Anton · Archivo · JetBrains Mono (woff2, self-hosted, SIL OFL)
images/    stage · studio · songwriting · arena
favicon.svg · vercel.json · package.json
```

## Notes
- Nothing is fabricated: no invented album titles, no invented collaborator names, no made-up numbers — only your stated facts, with clearly-labeled placeholders for specifics.
- Accessibility/perf: respects `prefers-reduced-motion` (orb renders one static frame, embers/tilt disabled), pauses WebGL off-screen, caps pixel ratio, falls back gracefully if WebGL is unavailable, lazy-loads photos.
- Fonts under SIL OFL. Three.js under MIT. Photos: Unsplash — replace with your own for production.
