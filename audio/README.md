# audio

Drop MP3s here, then point tracklist rows at them in `index.html`:

```html
<ol class="tracklist" data-record="Record I">
  <li data-src="audio/opening-salvo.mp3" data-len="4:12">Opening Salvo</li>
  <li data-src="audio/blast-radius.mp3"  data-len="3:38">Blast Radius</li>
</ol>
```

- `data-src` — path to the file (required; a row without it is ignored).
- `data-len` — the printed running time. Optional; the real duration replaces
  it in the player once the file loads.

An empty `<ol class="tracklist">` renders an honest "no audio yet" line and the
player never appears, so shipping without audio is always safe.
