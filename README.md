# Chrome Home (New Tab Extension)

React + Vite Chrome extension that overrides the New Tab page with:
- Clock + greeting
- Google search
- Editable shortcuts
- Simple todo list
- TailwindCSS + Apple-like glass/material UI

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
