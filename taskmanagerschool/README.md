# Office Task Tracker

A small shared to-do list for the school office.

- Shows **today's tasks** only. Tick a task and it is struck off.
- Anything not ticked **carries forward** to the next day ("Carried from 2 Dec").
- **Urgent** tasks are light red. Tasks the assistant adds herself are light yellow. Others are white.
- A task not done for **8 days** shows a "Pending 8 days" badge at the bottom right of its card.
- Tasks can **repeat**: every day, every day except Sunday, every week (for example every Monday), or every month.
- The principal and the assistant see the **same list** on their own computers.
- In the desktop app, **Pin to corner** keeps it on top in a screen corner. After 8 seconds it turns 70% see-through, and it is solid again when the mouse is over it.

## Where everything lives

| Piece | What it is | Where |
|---|---|---|
| **The page** | The list screen, opened in a browser or inside the desktop app. | `renderer/` in this repository, live at https://kagitham.com/tasks/taskmanagerschool/renderer/ |
| **The shared list** | `renderer/api.php` plus a MySQL database on the school's Hostinger plan. Both computers read and write the same list through it. | `kagitham.com` (database `u705956055_tasks`) |
| **The desktop app** | A thin Electron shell that opens the page in its own window and adds the pin, corner and fade. A copy of the page is bundled for when the computer is offline. | `main.js`, `preload.js` |

`renderer/config.php` holds the database login, the access code and the install-password hash. It exists **only on the web server**. It is not in the repository (see `.gitignore`) and the web server refuses to show it.

## First time on a computer
The app asks for the install password, then whether this computer is used by the principal or the office assistant. The password is checked on the server, and five wrong tries lock that internet address for 15 minutes. After that the app opens straight to the list.

## Installing
- **On a computer, in the desktop app:** get the installer from **Actions > Build Task Manager School installers** (download the Windows `.exe` or Mac `.dmg` from the run's Artifacts). Windows may say "unknown publisher": choose **More info > Run anyway**. On a Mac, right-click the app and choose **Open** the first time.
- **No install at all (works even when Windows "Smart App Control" blocks the installer):** open https://kagitham.com/tasks/taskmanagerschool/renderer/ in Chrome or Edge 116 or newer. Press **Float** to open the list in a small window that stays on top of everything. It fades to a pale colour after 8 seconds with the mouse away and is solid again when the mouse is over it. **Corner** tries to move it to a screen corner; if the browser refuses, drag the window. Keep the original tab open (it can be in the background). **Dock** brings the list back into the tab. The browser's "Install" option gives an icon on the desktop.
- The corner pin and the true see-through fade need the desktop app above.

## Changing the app later
- **How the list looks or works** (`renderer/`): push to the repository, then update the website copy (see below). The app shows it the next time it opens.
- **The window itself** (corner, size, fade: `main.js`, `preload.js`): run the installer workflow again and reinstall.
- **Updating the website copy:** on Hostinger, run a Git pull for the `tasks` folder (hPanel > Advanced > Git), or ask Claude to do it. The website copy follows the branch `claude/modest-pascal-63lw87`. When that branch is merged, point the `tasks` folder at the main branch.
- **Changing the install password:** replace `password_hash` in `config.php` on the server with `password_hash('new-password', PASSWORD_DEFAULT)`.

## Notes
- The password is a short number, so it stops accidental use rather than a determined person. Everything is also protected by a long access code the server only hands out after the password is right.
- Run it on your own computer for testing: `npm install`, then `npm start` (desktop app).


## Edge button and task times

- **Float / Pin to corner**: after a few seconds with the mouse away, the window shrinks to a small round button at the screen corner (like Grammarly's "G"). It shows the number of tasks left and turns red when something is urgent. Move the mouse onto it to open the list; move away and it shrinks again. Typing in the box keeps it open.
- **Task time**: the add form has an optional time. Today's list is grouped Carried forward / Morning / Afternoon / Evening / Anytime today and sorted by time. A task whose time has passed shows its time in bold.

## Plan-ahead reminders

When adding a task for a future date, "Remind me" can be set (1, 2, 3, 5 days, 1 or 2 weeks, 1 month before). From then until the date, the task shows in Today under "Coming up – plan ahead" with a countdown. "Got it" hides it for that day; it comes back next day until the date arrives, when it becomes a normal task.
