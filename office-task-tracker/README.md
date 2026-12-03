# Office Task Tracker

A small shared to-do list for the school office.

- Shows **today's tasks** only. Tick a task and it is struck off.
- Anything not ticked **carries forward** to the next day ("Carried from 2 Dec").
- **Urgent** tasks are light red. Tasks the assistant adds herself are light yellow. Others are white.
- A task not done for **8 days** shows a "Pending 8 days" badge at the bottom right of its card.
- Tasks can **repeat**: every day, every day except Sunday, every week (for example every Monday), or every month.
- The principal and the assistant see the **same list** on their own computers.
- In the desktop app, **Pin to corner** keeps it on top in a screen corner. After 8 seconds it turns 70% see-through, and it is solid again when the mouse is over it.

## How the pieces fit

| Piece | What it is | Where |
|---|---|---|
| **The page** | The list screen. It is published from this repository with GitHub Pages, so a change pushed here shows up the next time the app opens. | `renderer/` |
| **The desktop app** | A thin Electron shell that opens the page in its own window and adds the pin, corner and fade. A copy of the page is bundled for when the computer is offline. | `main.js`, `preload.js` |
| **The shared list** | A free Supabase database that both computers read and write. | `supabase/schema.sql` |

## One-time setup (about 15 minutes)

### 1. Create the shared list
1. Go to https://supabase.com, sign up and make a **New project** (free plan is enough).
2. Open **SQL Editor > New query**, paste everything from `supabase/schema.sql`, and press **Run**.
3. Open **Project Settings > API** and copy the **Project URL** and the **anon public key**.

### 2. Lock the connection with the install password
On any computer with Node.js 20 or newer:

```bash
cd office-task-tracker
npm install
npm run seal -- https://YOUR-PROJECT.supabase.co YOUR-ANON-KEY 7691
```

This writes `renderer/config.enc.json`. Commit and push it. The first time the app opens on a computer, it asks for the password (7691) and the person says whether they are the principal or the office assistant. After that, it connects by itself.

If you skip this step, the app opens its **Settings** box after the password and you paste the URL and key by hand on each computer.

### 3. Publish the page from GitHub
1. Merge the branch into `main`.
2. In the repository, open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. After a minute the page is at `https://madhusarima.github.io/video_edit_guide/office-task-tracker/renderer/`. Open it in a browser to check. This is also the version you can open in a normal browser on your own computer.

> If the repository is private, GitHub Pages needs a paid GitHub plan. In that case change `REMOTE_URL` in `main.js` to wherever you host the `renderer` folder (your Hostinger site works: upload the `renderer` folder there), or rely on the bundled copy.

### 4. Make the installers
1. In the repository, open **Actions > Build Office Task Tracker installers > Run workflow**.
2. When it finishes, download the Windows `.exe` or Mac `.dmg` from the run's **Artifacts** section.
3. Run the installer on the principal's computer and on the assistant's computer.
   - Windows may say "unknown publisher". Choose **More info > Run anyway**.
   - On a Mac, right-click the app and choose **Open** the first time.

## Changing the app later
- **Change how the list looks or works:** edit the files in `renderer/` and push to `main`. The app shows it the next time it opens.
- **Change the window itself** (corner, size, fade): edit `main.js` or `preload.js`, then run the installer workflow again and reinstall.

## Honest notes about the password
The password 7691 only stops people from opening the app by accident. It is a short number stored inside the app, so it is not strong security. Keep the repository private if you can, and keep the Supabase address and key to yourself. Anyone who has both can read and edit the list.

## Run it on your own computer for testing
```bash
cd office-task-tracker
npm install
npm start        # the desktop app
npm run web      # the page in a browser at http://localhost:8090
```
