# BookNest Apps Script backend

The GitHub repository contains the frontend. Google Apps Script runs the API and Google Sheets stores accounts, groups, books and reading activity.

## Install the backend files

1. Open your existing **BookNest Backend** project at [script.google.com](https://script.google.com/).
2. Replace all the contents of **Code.gs** with the current file in this folder: [Code.gs](./Code.gs).
3. In the Apps Script editor, click **+** next to Files, choose **HTML**, name the file exactly **Bridge**, and paste the contents of [Bridge.html](./Bridge.html). Do not include the .html suffix in the filename.
4. Save the project.
5. Select **setupBookNest** in the function selector and click **Run**. Approve permissions if Google asks. This creates or safely updates the BookNest spreadsheet tabs. The migration preserves the earlier BookNest account, group, book and reading-log data.
6. Run **testBookNest** and check that it completes without an error.
7. Click **Deploy → Manage deployments**, edit your existing web app deployment, choose **New version**, and deploy. Keep **Execute as: Me** and access set to **Anyone**.
8. Keep the same /exec URL. The GitHub frontend is already configured to use the URL you supplied.

**Important:** Updating files in GitHub does not automatically update your separate Apps Script project. You must paste both files into Apps Script and deploy a new version before the website can connect.

## Frontend connection

The website uses a hidden Apps Script HTML Service iframe as a secure browser bridge. This avoids relying on cross-origin JSON fetches from GitHub Pages. The bridge only accepts these website origins:

- https://rohansweb-codexamples.github.io
- https://rohansweb.co.uk
- https://www.rohansweb.co.uk

If the frontend is hosted on a different domain, add that exact origin to both the ALLOWED_ORIGINS list in Code.gs and the allowed list in Bridge.html, then deploy a new Apps Script version.

## API actions

Authenticated actions include the session token returned by register or login.

- Accounts: register, login, logout
- Groups: createGroup, joinGroup, myGroups
- Books: addBook, myBooks, deleteBook
- Reading: updateProgress, dashboard
- Group features: leaderboard, members, setMemberRole, removeMember, adminBooks

A book can be entered manually with its title, author, ISBN, total word count and optional cover URL. ISBN lookup in the frontend is an optional helper; users can always type the details themselves.

Each member has their own progress for a shared group book. The progress form accepts the new cumulative words-read total; the backend calculates the difference and writes a dated reading log for leaderboards.

## Google Sheets tabs

- **Users** — first names and salted password hashes, never plain-text passwords.
- **Groups** — group names, join codes and administrator IDs.
- **Memberships** — group membership and roles.
- **Books** — book catalogue details and group/personal ownership.
- **ReadingProgress** — each reader's individual progress for each book.
- **ReadingLogs** — dated word-count changes used for leaderboards.
- **Sessions** — expiring sign-in tokens.

Do not share the spreadsheet publicly. The web app executes as the owner and accesses the sheet on behalf of signed-in users.
