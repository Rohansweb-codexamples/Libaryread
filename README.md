# BookNest

BookNest is a static HTML, CSS and JavaScript reading tracker. It is designed to publish directly with **GitHub Pages** — no Vite, Node.js build, bundler or server-side frontend is required.

## GitHub Pages files

- `index.html` — main reading space, sign-in, bookshelf, groups and leaderboard
- `kiosk.html` — shared-tablet kiosk for ISBN barcode scanning, adding books and updating reading progress
- `admin.html` — group administration for members, roles and shared books
- `assets/css/` — shared styling
- `assets/js/` — page-specific JavaScript and Apps Script connection configuration
- `apps-script/` — Google Apps Script backend source and setup instructions

## Publish with GitHub Pages

1. Open the repository **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose the `apps-script-backend` branch and the `/ (root)` folder.
4. Save. GitHub Pages serves `index.html`, `kiosk.html` and `admin.html` directly.
5. Open the published site. Use the same site origin for all three pages.

There is no build command and no `dist` folder. Do not configure Vite or a GitHub Actions build workflow for this site.

## Google Apps Script backend

The backend runs on Google Apps Script and stores data in Google Sheets. Follow [the Apps Script installation guide](apps-script/README.md). The frontend's Apps Script `/exec` URL is set in `assets/js/config.js`.

The HTML Service bridge in `apps-script/Bridge.html` must be added to the Apps Script project and deployed as a new web-app version. Its allowed-origin list must match the GitHub Pages site origin.

## Main features

- First-name and password accounts
- Personal bookshelf and reading groups
- Manual book entry with title, author, ISBN, total word count and cover URL
- ISBN catalogue lookup and camera barcode scanning where the browser supports BarcodeDetector
- Individual cumulative words-read progress
- Group leaderboards
- Group admin tools for members and shared books
- Kiosk mode without borrowing, lending, due dates or returns

The original `main` branch is preserved. These GitHub Pages changes are on `apps-script-backend`.