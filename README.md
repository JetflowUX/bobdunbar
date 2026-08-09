# Bob Dunbar — website

A one-page site for a heavy-metal **songwriter, producer and engineer**.

- **World:** committed dark — obsidian black + bone type + a single **molten ember** accent (amber → orange → crimson, like forged metal / stage pyro).
- **Hero:** a **Flying V floating in an ember-lit room**, raymarched in a hand-written WebGL fragment shader — signed-distance geometry with a gloss-black arched body, tapered neck, real fret spacing, six strings and chrome hardware. Mouse- and scroll-reactive. No model file, no 3D library.
- **Records:** the discography is a real tab set (arrow-key navigable). Selecting a record reveals its track list, and playing a track raises a **custom audio player** with transport, seek, and OS media-key support.
- **Type:** **Anton** (impact display) · **Archivo** (body) · **JetBrains Mono** (credits / labels).
- 100% static, self-contained (self-hosted fonts and images, zero dependencies, no CDNs). No build step.

## Run locally
```bash
npx serve .        # or: python3 -m http.server 8000
```

## Deploy to Vercel
1. Push this folder to a GitHub repo.
2. Vercel → **Add New → Project** → import it. Framework preset: **Other** (static). No build command; output = repo root.
3. Deploy. `vercel.json` sets clean URLs, long-cache headers for `/fonts`, `/images`, `/audio`, and baseline security headers.

## ✏️ Replace before going live

The copy reflects **your stated facts** (4 albums; a record in the Heavy Metal Hall of Fame; own label & publishing; engineered/produced many records; studios in Nashville, New York, Muscle Shoals & DC; Music City Song Festival professional-division finalist). The items below are **placeholders** to swap in:

| Where | Placeholder | File |
|---|---|---|
| **Domain** | `bobdunbarmusic.com` — inferred from your email. Used in `canonical`, `og:url`, JSON-LD, `robots.txt`, `sitemap.xml`. **Confirm or change it.** | `index.html`, `robots.txt`, `sitemap.xml` |
| Email | `bob@bobdunbarmusic.com` | `index.html` (contact + footer), `script.js` |
| Album titles / artwork | "Record I–IV" + typographic covers | `index.html` → `.disc-grid` and `.deck` |
| **Audio** | none yet — tracklists are empty | see below |
| Which record is Hall of Fame | flagged on "Record III" | move the `Hall of Fame` flag to the right record |
| Collaborators | intentionally **not named** | add real names/logos you can substantiate |
| Photos | stock studio/stage imagery in `/images` | replace with your own studio / live shots (JPG + the `.webp` variants) |

### Adding music

Drop MP3s in `/audio`, then fill in the matching tracklist in `index.html`:

```html
<ol class="tracklist" data-record="Record I">
  <li data-src="audio/opening-salvo.mp3" data-len="4:12">Opening Salvo</li>
  <li data-src="audio/blast-radius.mp3"  data-len="3:38">Blast Radius</li>
</ol>
```

The player wires itself up — no other edits. `data-len` is the printed time; the real duration replaces it once the file loads. An empty list renders an honest "audio isn't up yet" line and the player never appears, so shipping without audio is always safe.

The contact form opens the visitor's email app (a pre-filled `mailto:`) — no server needed.

## Structure
```
index.html · styles.css · script.js
fonts/     Anton · Archivo · JetBrains Mono (woff2, self-hosted, SIL OFL)
images/    stage · studio · songwriting · arena (JPG + WebP, 1600w and 900w)
audio/     your MP3s (empty by default)
favicon.svg · robots.txt · sitemap.xml · vercel.json · package.json
```

## Notes
- **Nothing is fabricated:** no invented album titles, no invented collaborator names, no made-up numbers — only your stated facts, with clearly-labeled placeholders.
- **Accessibility:** WCAG AA contrast throughout (the muted grey and the error red were both re-tuned to clear 4.5:1); tabs and the player are fully keyboard-operable; the collapsed mobile menu is `inert` so it can't be tabbed into; anchors clear the fixed nav; form errors are announced and tied to their fields.
- **Performance:** the hero is ~7KB of GLSL instead of a 600KB 3D library plus a model file, images ship as WebP with explicit dimensions (no layout shift), rendering pauses off-screen and on tab-hide, and resolution drops automatically if the GPU can't hold frame budget.
- **Degrades honestly:** no JS → all content still renders; no WebGL → a CSS ember fallback; `prefers-reduced-motion` → one static shader frame, no marquee, no tilt, no counters.
- Fonts under SIL OFL. Photos: Unsplash — replace with your own for production.
