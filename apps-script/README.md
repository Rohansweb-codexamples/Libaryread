# BookNest Apps Script backend

This folder contains the Google Apps Script server for BookNest. The GitHub website remains the frontend; Apps Script and Google Sheets store the shared data.

## Set up the server

1. Open [script.google.com](https://script.google.com/) and create a new standalone project named **BookNest Backend**.
2. Replace the contents of `Code.gs` with the code in this folder.
3. Save the project.
4. In the function selector, choose **setupBookNest** and click **Run**. Approve the Google permissions. This creates a spreadsheet called **BookNest Database** with the required tabs.
5. Run **testBookNest** to check the database connection.
6. Choose **Deploy → New deployment → Web app**.
7. Set **Execute as** to your account. Set access to **Anyone** if your group members are not all in your Google Workspace.
8. Deploy and copy the URL ending in `/exec`.

## API request format

Send JSON POST requests to the web app URL. Every successful response has `ok: true`; errors have `ok: false` and an `error` message.

### Account actions

```json
{ "action": "register", "firstName": "Rohan", "password": "example-password" }
{ "action": "login", "firstName": "Rohan", "password": "example-password" }
{ "action": "logout", "token": "SESSION_TOKEN" }
```

Registration returns a session token. Keep it in the frontend session storage and include it as `token` on authenticated requests. Do not put passwords or tokens in URL query strings.

### Groups

```json
{ "action": "createGroup", "token": "SESSION_TOKEN", "groupName": "Family Readers" }
{ "action": "joinGroup", "token": "SESSION_TOKEN", "groupCode": "ABC123" }
{ "action": "myGroups", "token": "SESSION_TOKEN" }
{ "action": "members", "token": "SESSION_TOKEN", "groupId": "GROUP_ID" }
```

The creator automatically becomes the group admin.

### Books and reading progress

```json
{ "action": "addBook", "token": "SESSION_TOKEN", "groupId": "GROUP_ID", "title": "The Hobbit", "author": "J. R. R. Tolkien", "isbn": "9780000000000", "totalWords": 95000, "coverUrl": "" }
{ "action": "myBooks", "token": "SESSION_TOKEN", "groupId": "GROUP_ID" }
{ "action": "updateProgress", "token": "SESSION_TOKEN", "bookId": "BOOK_ID", "wordsRead": 12000 }
{ "action": "dashboard", "token": "SESSION_TOKEN", "groupId": "GROUP_ID" }
{ "action": "leaderboard", "token": "SESSION_TOKEN", "groupId": "GROUP_ID", "period": "week" }
```

`wordsRead` is the member's new cumulative total for that book, not the number of words to add. The server calculates the difference and records a reading log. Set `period` to `week`, `month`, or `all`.

### Admin actions

```json
{ "action": "adminBooks", "token": "SESSION_TOKEN", "groupId": "GROUP_ID" }
{ "action": "setMemberRole", "token": "SESSION_TOKEN", "groupId": "GROUP_ID", "userId": "USER_ID", "role": "admin" }
{ "action": "removeMember", "token": "SESSION_TOKEN", "groupId": "GROUP_ID", "userId": "USER_ID" }
{ "action": "deleteBook", "token": "SESSION_TOKEN", "bookId": "BOOK_ID" }
```

## Data stored in Google Sheets

- Users: first names and salted password hashes (never plain-text passwords)
- Groups: group names, join codes and admin IDs
- Memberships: group membership and roles
- Books: book metadata, owner and current reading progress
- ReadingLogs: dated word-count changes for leaderboards
- Sessions: expiring sign-in tokens

## Important frontend integration note

Apps Script web apps use `doGet` and `doPost` and Content Service JSON responses. Google documents that Content Service responses are redirected to a `googleusercontent.com` URL. Cross-origin browser requests from GitHub Pages can therefore need a small browser-compatible bridge; do not assume a plain cross-origin `fetch` will work in every browser. The public GET leaderboard supports JSONP for read-only display. Do not send passwords or session tokens through JSONP or URL query strings.

The existing BookNest frontend still contains its earlier Supabase integration. It must be converted to this API before the new backend is live in the website. This branch preserves the old `main` branch as a fallback.
