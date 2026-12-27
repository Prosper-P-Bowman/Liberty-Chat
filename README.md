# Liberty Chat — Community & Q&A

A lightweight, mobile-first community Q&A and town-square web app prototype with zero external dependencies.

## Project Structure

- `index.html` — Semantic HTML layout, bottom navigation, modals, and asset links
- `styles.css` — Warm editorial theme (`#FAF8F3` cream, `#142847` navy, `#D98A2B` amber)
- `data.js` — Topics, counties, roles, seeded members, and 6 Liberian community discussions
- `app.js` — Auth demo flow, feed filtering/search/sort, clickable member profiles, photo/camera uploads, post creation, replies, helpful toggles, bookmarks, report modal, and `localStorage` persistence

## Run in VS Code on macOS

### Option 1: Double-click `index.html` (Fastest)
1. Unzip `liberty-commons.zip` in Finder.
2. Open `liberty-commons/index.html` directly in Safari or Chrome.

### Option 2: VS Code + Live Server (Recommended for editing)
1. Unzip `liberty-commons.zip` in Finder.
2. Open **Visual Studio Code**, choose **File → Open Folder…**, and select the `liberty-commons` folder.
3. Open the **Extensions** panel (`Cmd + Shift + X`), search for **Live Server** (by Ritwick Dey), and install it if you don't already have it.
4. Open `index.html` and click **Go Live** in the bottom-right status bar (or right-click `index.html` → **Open with Live Server**).

## Connecting Supabase Later

All accounts, profiles, posts, replies, bookmarks, reports, and uploaded photos currently run in local browser `localStorage` demo mode (`liberty_commons_v2`). To wire this to Supabase:

1. Create a Supabase project and add tables for `profiles`, `posts`, `replies`, `helpful_votes`, `saved_posts`, and `reports`, plus a Storage bucket for post/reply/avatar images.
2. Replace the local auth handlers in `app.js` (`#loginForm`, `#signupForm`, `#logoutBtn`) with `supabase.auth.signInWithPassword`, `signUp`, and `signOut`.
3. Replace `loadState()` / `saveState()` reads and writes with Supabase queries and upload compressed photo blobs directly to Supabase Storage instead of saving base64 strings in `localStorage`.
4. Swap out the seeded arrays in `data.js` for your live initial data or keep `TOPICS`, `COUNTIES`, and `ROLES` as shared constants.
