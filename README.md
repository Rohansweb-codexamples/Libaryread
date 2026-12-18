# BookNest

A personal digital bookshelf built with HTML, CSS and JavaScript. Designed for Vercel hosting with Supabase planned for sign-in and cloud storage.

## Project structure
- `index.html` — application entry point
- `assets/css/styles.css` — responsive styling
- `assets/js/app.js` — bookshelf interactions and local storage
- `assets/js/config.js` — public Supabase client configuration
- `pages/` — separate page entry points
- `supabase/schema.sql` — books table and Row Level Security policies

## Deploy on Vercel
Import this GitHub repository. Choose **Other** as the framework preset. Leave Build Command and Output Directory empty, then deploy.

## Supabase setup
1. Create a Supabase project.
2. Open **SQL Editor → New query**.
3. Copy the complete contents of `supabase/schema.sql` into the editor and click **Run**.
4. Open **Project Settings → API** and copy the Project URL and anon/public (publishable) key.
5. Add those values to `assets/js/config.js`.

Only the public anon/publishable key belongs in browser code. Never expose the service_role or secret key.

**Current status:** BookNest's first frontend version saves books in the current browser with localStorage. The Supabase table and security policies are prepared, but account sign-in and cloud synchronisation still need to be connected in the next step.
