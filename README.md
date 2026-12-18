# BookNest

A little family library, kept in one browser. Add the names in your house, then
leave the kiosk open on a tablet: each person taps their own name, adds the book
they just read, says whether they finished it and how it was.

Plain HTML, CSS and JavaScript — no framework, no build step, no accounts and no
server. The same files run locally, in the preview, and on GitHub Pages.

## Pages

| Page | What it does |
| --- | --- |
| `index.html` | The welcoming front door: what BookNest is, and how to begin. |
| `kiosk.html` | Tap a name, see that person's shelf, then add a book by scanning its barcode, looking up an ISBN, searching the catalogue, or typing it in — and answer "did you read it all?" with a rating. |
| `admin.html` | Add, rename and remove the family's names, set the library name and festive decorations, and review or remove every book. |

## Where the data lives

Everything is stored in the browser's `localStorage` under
`booknest.library.v1` — names, books, ratings and settings. There is no account,
no password and no server, so nothing leaves the device. Clearing the browser's
site data clears the library, and **Family → This browser → Start a fresh
library** empties it on purpose.

Because the data is per browser, the kiosk and the family page need to be opened
in the same browser profile on the same device.

## Running it locally

Any static file server works, for example:

```bash
python3 scripts/dev-server.py 3000 .
```

then open <http://localhost:3000>. In this repository a `docker-compose.base44.yml`
serves the same files on port 3000. `scripts/dev-server.py` is a plain static
server that sends `Cache-Control: no-store` so an edit shows up on the next
reload; GitHub Pages needs nothing like it.

## Deploying to GitHub Pages

1. Push the repository to GitHub.
2. **Settings → Pages → Build and deployment**: source *Deploy from a branch*,
   branch `main`, folder `/ (root)`.
3. Open the published URL. Everything is relative, so it works from a project
   path such as `https://you.github.io/booknest/` as well as from a custom domain.

## Barcode scanning

Live scanning uses the browser's [BarcodeDetector API](https://developer.mozilla.org/docs/Web/API/BarcodeDetector)
(Chrome, Edge and most Android browsers, served over HTTPS). Where it is missing
— notably Safari on iOS — the kiosk still offers a photo scan (where supported)
and a plain ISBN box. ISBNs are resolved through the free
[Open Library](https://openlibrary.org/developers/api) search API, which needs no
key.

## Project structure

```
index.html  kiosk.html  admin.html
assets/css/               base tokens & type, components, page layouts
assets/js/
  store.js                the whole data layer, backed by localStorage
  ui.js                   chrome, covers, dialogs, toasts, formatting
  books.js                Open Library search and ISBN lookup
  scanner.js              camera barcode scanning
  pages/                  one module per page
scripts/dev-server.py     static preview server (sends no-store)
```

## Notes

- Every page is a real page; navigation is plain links, so it works from any
  static host and in the browser's back button.
- The design uses two web fonts (Fraunces and Karla) from Google Fonts and book
  covers from `covers.openlibrary.org`; both degrade gracefully when offline —
  covers fall back to a typographic jacket drawn in CSS.
- Festive decorations (a little snowfall and winter flourishes) appear through
  December and can be switched off in **Family → Library settings**.
