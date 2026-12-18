# BookNest — Family Library

A static, browser-only family library for GitHub Pages. Built with plain HTML, CSS and JavaScript.

## Pages
- `index.html` — welcome page
- `dashboard.html` — family overview and recently added books
- `library.html` — search, filter, edit and remove books
- `kiosk.html` — choose a family member, search or scan a barcode, and add a book
- `admin.html` — manage family members, export a backup, or clear local data

## Storage and privacy
BookNest does not use accounts, sign-in, Supabase, a server, Apps Script or a backend. Family members and books are stored in this browser using `localStorage`. Data does not automatically sync to other devices or browsers. Use **Export library backup** in Settings to save a JSON copy.

## Book lookup and barcode scanning
Book search uses the public Open Library Search API. Barcode scanning uses the browser's native `BarcodeDetector` API where supported and requires camera permission; browsers generally require HTTPS (GitHub Pages provides HTTPS). If scanning is unsupported, enter the ISBN in the search field or add details manually.

## Publish
GitHub Pages can serve this repository directly from the `main` branch root. No build step or dependencies are required.