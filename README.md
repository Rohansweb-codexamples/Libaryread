# Little Library

A simple home-library web app. Deploy as a static site on Vercel.

## First version
- Add books manually
- Look up book details from an ISBN using Open Library
- Scan ISBN barcodes with a device camera (HTTPS required)
- Browse, search, sort and filter books by reading status
- Edit and delete books
- Local browser storage for this first deployment

## Deploy
Import this repository into Vercel and deploy with the default settings. No build command or environment variables are needed for this first version.

## Data note
This initial version saves data in the browser's local storage. It is not yet synced between devices. The next setup step is to connect Supabase Auth and a private books table with row-level security.

## ISBN lookup and scanning
ISBN metadata is requested from the Open Library Books API. Barcode scanning uses html5-qrcode from its public CDN. Camera access requires HTTPS and browser permission.
