# Spin the Wheel (name picker)

A static, offline-capable spinner wheel for classrooms: pick a student, a turn or a decision.
Plain HTML, CSS and JavaScript. No build step, no server, no tracking.

Open `wheel-of-names/index.html`, or run `node scripts/serve.js 8080` from the repo root and visit `/wheel-of-names/`.

## Features
- Type or paste entries (one per line). Click the wheel or press **Ctrl+Enter** to spin.
- Physics-style spin that eases to a stop. Spin time 1–60 s. Winner comes from `crypto.getRandomValues`, never `Math.random()`.
- **Advanced** table: per-entry weight (segment size = chance), colour, visible/hidden.
- Winner pop-up with Close / Hide / Remove, optional message, confetti, sounds (WebAudio, no audio files), auto-remove.
- Shuffle, sort, results list with CSV export, several wheels in tabs.
- Customize: title, colours, show/hide text, centre text, page gradient. Light and dark mode. Fullscreen.
- Save/Open on this device (localStorage). Share: the wheel is encoded into the link itself, nothing is uploaded.
- "Run 10,000 spins" fairness check in the side panel.

## Test
```bash
node wheel-of-names/test.js
```

## Not included
Cloud accounts, Google Sheets import, image entries, Unsplash gallery, 65-language UI, OBS streaming page, spin-all-wheels.

This is an independent implementation written from the public feature list. No code, sounds or images were copied.
