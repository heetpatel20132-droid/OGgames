# OGgames — hosting outside Maypop

This is a separate, standalone version of OGgames. It includes the site, Verity Clicker, Discord link, an owner login for two accounts, and a shared game list with optional cover images. Game links added here open their original websites in a new tab; the panel does not upload or host those games' files.

This package is for a Node web host such as Render. It is not a ready-to-install Wix Editor package; the owner panel and saved data would need to be adapted for Wix.

## Two ways to host

- **Plain website (static hosting):** the files at the top level (`index.html`, `game.js`, the `.css` files, the images and `intro.mp4`) work on their own. Upload them as they are. The owner login and game search are hidden in this version because they need the server.
- **Node server (full version):** the `public` folder plus `server.mjs` give you the owner login and the saved game list. Follow the steps below.

## Player names and the game

After the intro, a first-time visitor types a name once. It is saved in that browser (it does not go to the server), so the page never shows again. A small name button in the top bar lets a player change it. Verity Clicker progress is saved in the browser as before, and the Stats tab can copy or load a save code to move progress between devices.

## What you need

- A hosting service that runs a continuously running Node.js 20+ web service, such as Render. Static-only hosting (including GitHub Pages) cannot run the owner login, shared game list, or AI.
- A **persistent disk** attached to your service for the game list and cover images. Without one, games and covers you add can disappear when the service restarts or redeploys. Persistent disks may require a paid hosting plan.
- An OpenAI API key if you want AI-written descriptions. API use can cost money. You can still write descriptions yourself without a key.

## Example: host on Render

1. Create a private GitHub repository and upload the contents of this folder to it. Do not upload passwords, API keys, or your saved data.
2. In Render, create a **Web Service** from that repository. Select Node as the runtime. Set the build command to `npm install` and the start command to `npm start`.
3. Add a persistent disk mounted at `/var/data`. Set `DATA_DIR` to `/var/data`. Keep one running instance: login sessions and the game list are designed for a single instance, not multiple replicas.
4. In the service's environment settings, add all of the following. Set them as secret environment values, not in the repository:
   - `NODE_ENV`: `production`
   - `PUBLIC_ORIGIN`: the exact HTTPS address of your service, for example `https://your-site.onrender.com` (no trailing slash, path, or spaces). Update this if you use a custom domain.
   - `OWNER1_USERNAME` and `OWNER1_PASSWORD`: choose your first login.
   - `OWNER2_USERNAME` and `OWNER2_PASSWORD`: choose a different second login. Each password must be at least 16 characters. Use strong, unique passwords and keep them private.
   - `OPENAI_API_KEY`: your own OpenAI API key, only if you want AI-written descriptions. You can add it later.
5. Deploy. Open your HTTPS address, select **Owner login**, and sign in using either account. Add a public game link, title, description, and optional JPG, PNG, or WebP cover image (up to 5 MB), then select **Add to arcade**. You can replace or remove a cover when editing a game.

The service refuses to start without two distinct usernames and two sufficiently long passwords. The owner panel is protected by the server; never put credentials in the page, the repository, or a chat. Sessions expire after 12 hours and are cleared when the server restarts. Keep your hosting account protected too.

## Saved data and backups

The new host has its own game list; it does not automatically copy games or covers from Maypop. Back up both the `games.json` file and the `covers` folder on the persistent disk. Verity Clicker progress is saved in each player's browser and does not move automatically to the new website address.

## Run on your computer

Install Node.js 20 or newer, open a terminal in this folder, set the same four owner environment values, then run `npm start`. For local use the address defaults to `http://localhost:3000`. For a public deployment, always use HTTPS and set `NODE_ENV=production` and `PUBLIC_ORIGIN` as described above. Do not expose a local HTTP server to the internet.
