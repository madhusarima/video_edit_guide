# Abhyasa Video Editing Guide

A guided instructor for Abhyasa Vidyalayam teachers and editors. It turns footage, screenshots or photos into a reviewed, export-ready video by giving one clear step at a time, tool setup help, copy-ready prompts and a final project-specific checklist.

It is a **static website**: plain HTML, CSS and JavaScript. No build step, no server code, no database, no uploads, no analytics. Plans, prompts and checklists are generated in the browser. Editing and rendering happen in external tools (Claude Code, DaVinci Resolve, HyperFrames, Blender).

## What is in it

| PRD area | Where |
|---|---|
| Your project (6 fields, 4 source modes), guided one-question-at-a-time start | `#project` |
| Guided workflow: 8 stages per workflow, shortest route per project, Done/Mark complete/Next, per-source progress | `#guide`, `#guide/<stage id>` |
| Prompt builder (copy, edit, reset, clipboard fallback) and "Copy complete editing brief" | every step, final step, `#confirm` |
| Effects Library (12 patterns), Add to Scene, Remove, duplicate guard | beside the prompt (below it on small screens) |
| Refine this edit: HyperFrames, Blender, Style Recipe, B-roll index, license log, framing review, intro/3D | under each step |
| Confirm Plan: snapshot, three headed groups, stale flag and reconfirm | `#confirm` |
| Tools & Setup (13 cards incl. Node.js dependency), eight-step reference | `#tools` |
| Preview and improve: check and fix table | step 7 (footage), step 6 (images) |

The route changes with your answers. Example: Screenshot Tutorial, Telugu, 9:16, text only gives
Order screenshots, Build storyboard, Highlight controls, Preview and improve, Preview & Export.
Skipped steps stay reachable through "Show all 8 steps".

## Run it

No install is needed to use it. Either:

```bash
node scripts/serve.js 8080      # then open http://localhost:8080
```

or `python3 -m http.server 8080` in this folder, or just open `index.html` in a browser (scripts are classic scripts, so `file://` works).

## Edit the content

Everything a maintainer changes lives in readable data files. IDs are stable; labels are free to change.

| File | Contents |
|---|---|
| `js/data/options.js` | Questions, option lists, defaults, the two sample projects |
| `js/data/stages.js` | All steps, "how you know it worked", tasks inside prompts, preview checks and fixes, export steps |
| `js/data/tools.js` | Tool cards: tagline, cost, official links, numbered setup, quick check, alternatives. **Prices live here** (`cost`), separate from logic. Update `toolsMeta.reviewedOn` when you re-check |
| `js/data/effects.js` | The 12 effects (video text, still-image adaptation, reference timestamp) |
| `js/data/supporting.js` | Refine-section prompt templates |
| `js/core/plan.js` | Shortest-path and checklist rules (which tool is needed when) |
| `js/core/prompts.js` | Deterministic prompt and brief builder |
| `js/core/state.js` | Validation and versioned storage (`abhyasa-video-guide`, version 1) |
| `js/app.js`, `css/styles.css`, `index.html` | UI |

Checklist rules (in `plan.js`, `toolNeeded`): FFmpeg for footage, speech or HyperFrames; whisper.cpp and Subtitle Edit only with speech; Adobe cleanup only with speech and the cleanup option; Gyroflow only for footage with stabilization on; Node.js with HyperFrames; Blender, Canva and music only when chosen.

## Privacy and storage

Answers, progress, effects, tool ticks and the confirmed snapshot are saved in this browser's `localStorage` (per browser and per site address). Saved data is validated on load; broken or unavailable storage never stops the guide (the footer says when work is not being saved). Nothing is collected or sent. User text is always inserted as text. The Telugu font (Noto Sans Telugu, SIL OFL, in `fonts/`) is self-hosted, so there are no third-party requests.

## Deploy (Hostinger or any HTTPS static host)

The deployable site is this folder (`index.html`, `css/`, `js/`, `fonts/`). `tests/`, `scripts/` and `package.json` are not needed on the server.

1. In hPanel open **Websites > Manage > File manager**, go to `public_html`.
2. Upload `index.html`, `css/`, `js/` and `fonts/` (or upload a zip and extract).
3. Open the HTTPS address and run the manual checks below.

Alternatively connect this Git repository in hPanel (Websites > Git) and deploy as a static site. If it replaces an existing private deployment, keep that deployment's access setting (for example password protection) so privacy matches. Browser data is per origin: moving to a new domain starts with empty saved answers.

## Tests

```bash
node tests/unit.test.js     # 29 checks of plan logic, prompts, storage (no dependencies)
node tests/e2e.js           # 29 browser checks (needs Playwright with Chromium)
npm test                    # both
node scripts/check-links.js # run on a computer with open internet
```

If Playwright is installed globally: `NODE_PATH=$(npm root -g) node tests/e2e.js`.

### Checks that passed (27 Nov 2026, Chromium 1280 px and 360 px)

* Journey A, silent Telugu vertical Santha biryani tutorial: 5-step route; answer change via Back; effect added to "Scene 2 — Pre-book button" changes the visible and copied prompt; duplicate blocked, same effect on another scene allowed; Remove clears it; refresh keeps progress, preset and effects; confirm without finishing all steps; checklist has the three headings, a 1080 × 1920 MP4, and no whisper.cpp, Subtitle Edit, Adobe or FFmpeg; changing the frame flags the checklist out of date and reconfirm updates it to 1920 × 1080.
* Journey B, narrated landscape Children's Day film: 6-step route different from A; checklist adds whisper.cpp, Subtitle Edit, FFmpeg, Adobe, YouTube Audio Library, Canva; AAC, SRT, credits and thumbnail outputs; effect appears in the footage prompt; progress is separate per source mode; HyperFrames adds Node.js, FFmpeg and a step; Blender adds Blender.
* Clipboard success and failure fallback (text selected, Ctrl+C message), malformed and blocked localStorage, keyboard-only use (skip link, arrow keys in radio groups, visible focus), no horizontal scroll at 360 px on all views, Telugu font loaded, external links are https + `noopener`, hostile title text stays text, no console errors.

### Honest limits

* **Links and setup facts.** From the build sandbox only some hosts were reachable. Verified against live official pages: Claude Code Windows install (`irm https://claude.ai/install.ps1 | iex`, `winget install Anthropic.ClaudeCode`, `claude --version`), whisper.cpp (`whisper-cli`, 16-bit WAV input, `-osrt`, `-l`, `large-v3` model name), HyperFrames (Node.js 22+, FFmpeg, `npx hyperframes init/preview/render`, Claude Code plugin commands), and that the GitHub, nodejs.org and code.claude.com pages respond. **Not reachable from the sandbox and therefore not re-verified:** Blackmagic, Adobe, Canva, YouTube Help, FFmpeg, Gyroflow docs, Blender, Hugging Face. Their links come from the PRD or standard official addresses. The whisper.cpp Windows zip name and Resolve menu paths (Dynamic Zoom, Export Project, vertical resolution) are written from knowledge, not checked. **Run `node scripts/check-links.js` and walk through each setup card once on a Windows PC before sharing with staff.**
* Prices, free-tier limits and eligibility are not stated as numbers except the PRD's mic budget; each card says to confirm on the official page.
* Not tested: real Edge and phone browsers, a real Hostinger deployment, or the PRD's final deployed-site tests (silent screenshot tutorial and narrated event project). Do these after upload.
* Generated prompts are English instructions to Claude. Telugu text in prompts and captions needs a human Telugu reader to proofread.

## Lemo-Opuscar clone (`lemo-opuscar/`)

A local copy of <https://lemomo-ai.github.io/lemo-opuscar/>, the "99 film styles for your coding agent" workbench. It is separate from the guide above.

```bash
npm run start:opuscar      # then open http://localhost:8090
```

- Includes the home page, 99 style pages, the OPUSCAR 98 page, images, thumbnails, short preview clips and the hero video segments.
- Not included: the Chinese `/zh/` pages (the 中文 link will 404) and the full-length per-style films, which still stream from `lemomo-ai.github.io/lemo-opuscar-films/` and need an internet connection.
- Use `scripts/serve-opuscar.js`, not `scripts/serve.js`: it supports `.mp4` range requests and folder index pages.
