# Chrome Home (New Tab Extension)

React + Vite Chrome extension that overrides the New Tab page with:
- Clock + greeting
- Google search
- Editable shortcuts
- Simple todo list
- TailwindCSS design system
- Dynamic wallpaper engine (images, Ken Burns motion, crossfade, overlay)
- GitHunt-style GitHub trending feed panel

## Build

```bash
bun install
bun run build
```

This produces `dist/` containing `manifest.json`, `newtab.html`, and `options.html`.

## Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `dist/` folder

## Dev workflow

Because Chrome’s New Tab override must load an extension page, the easiest loop is:

```bash
bun run build:watch
```

Then go to `chrome://extensions` and click **Reload** on the extension.

## Dynamic wallpapers

Edit `public/wallpapers.json` and add your **licensed** assets under `public/assets/media/`.

Example item:

```json
{ "type": "image", "src": "assets/media/bg1.jpg", "duration": 60000 }
```

Notes:
- Prefer high-resolution images (the engine will animate via transform only).

## Unsplash wallpapers (optional)

If you want random wallpapers from Unsplash, create a `.env` file (see `.env.example`) with:

```bash
VITE_UNSPLASH_ACCESS_KEY=...
```

Then set **Dynamic wallpaper → Source → Unsplash** in the extension Options page and rebuild/reload.

## GitHub feed (optional)

The New Tab page includes a GitHunt-style “most starred” feed using the GitHub Search API.

To avoid GitHub rate limits, set a Personal Access Token in Options (**GitHub feed → GitHub token**).
Use a token with no scopes (public data only).
