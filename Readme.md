# geocitiesize

View any web page as if it were 1997: Comic Sans, a tiled starry background,
a scrolling marquee, an "under construction" banner, a hit counter, a webring,
sparkle cursor trails and an autoplaying "MIDI".

![LinkedIn after geocitiesize: starry background, Comic Sans, marquee, under construction banner and flying objects](screenshot.png)

A revival of the old Geocities-izer joke sites. Nothing is hosted: the effect
is one script, [`inject.js`](inject.js), that runs in the browser.

## Command line (safest)

Opens the page in a separate, throwaway browser profile, so it never touches
your real browser, cookies or logins. Needs Node 18 or later.

```sh
git clone https://github.com/dave31415/geocitiesize.git && cd geocitiesize
npm install

node cli.js example.com                          # opens a window; close it to quit
node cli.js example.com --screenshot prank.png   # headless, saves a full-page PNG
node cli.js example.com --no-music
node cli.js example.com --theme dark             # light, dark or auto (default)
```

The background is pale yellow in light mode and a starry night sky in dark
mode. By default it follows your system setting; the bookmarklet does the same.

It uses Playwright's Chromium if you have it (`npx playwright install chromium`),
and otherwise falls back to an installed Chrome or Edge, still with a fresh
temporary profile.

Because the profile is clean, pages behind a login will show their logged-out
version. Use the bookmarklet for those.

## Bookmarklet

`index.html` is an install page: it turns `inject.js` into a bookmarklet you
drag to your bookmarks bar. It is live at
<https://dave31415.github.io/geocitiesize/>. To publish your own copy for free, fork this repo and
enable Pages for the repository root (Settings → Pages → Deploy from a branch → `/`).

To try it locally:

```sh
npx serve .      # or: python3 -m http.server
```

The bookmarklet only changes the tab you click it on. Click it again, press
Undo, or reload to put the page back. Sites with a strict content security
policy can block it; the command-line version bypasses that.

## Files

| File | What it is |
|---|---|
| `inject.js` | The whole effect. Self-contained, no dependencies, run twice to undo. |
| `cli.js` | Playwright wrapper that injects it into every page you visit. |
| `index.html` | Bookmarklet install page for GitHub Pages. |

All graphics are inline CSS and SVG, so nothing is hotlinked or downloaded.
