# Abhyasa Home Voice 2026–27 — Telugu explainer video (source project)

9:16 vertical, 1080×1920, 24 fps, about 108 s. Every frame is drawn by code (HTML/SVG/CSS) and captured with Playwright, then encoded with ffmpeg. Nothing is a slideshow: characters, phone UI, finger taps, transitions and subtitles are all animated from one `render(t)` function.

## Deliverables (`deliverables/`)
| File | What |
|---|---|
| `abhyasa-home-voice-1080x1920.mp4` | Master video (H.264 + AAC) |
| `abhyasa-home-voice-whatsapp.mp4` | Compressed for WhatsApp (about 14.8 MB, under the 16 MB limit) |
| `abhyasa-home-voice-telugu-narration.mp3` | Narration only, timed to the video |
| `abhyasa-home-voice-telugu.srt` / `.vtt` | Telugu subtitles (timed from ElevenLabs word timestamps; also burned into the video) |
| `storyboard.md` + `storyboard/` | Scene-by-scene storyboard with frames |

## Editable source
- `src/index.html` — stage, fonts, phone and app screens (all Telugu text lives here and in `scenes.js`)
- `src/art.js` — hand-drawn style characters, props and the 12 activity icons
- `src/scenes.js` — scene layouts, animation timing, hand taps, headlines, subtitles
- `src/data.js` — scene lengths and narration cues
- `audio/s01..s10.mp3` — narration clips (one per scene)
- `fonts/` — Baloo Tammudu 2 and Hind Guntur (Telugu + Latin subsets, OFL)

## Rebuild
Needs Node + Playwright (Chromium), ffmpeg, Python 3 with numpy and Pillow.
```bash
./make_audio.sh                      # narration timeline, synthesised music, ducked mix
node make_subs.js deliverables       # SRT + VTT
node render_frames.js frames 0 2587  # PNG/JPEG frames (split the range across processes to go faster)
ffmpeg -framerate 24 -i frames/f%05d.jpg -i build/final_mix.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k out.mp4
```
To change timing, edit `src/data.js` (new clip lengths/cues) and re-run. To preview any moment open `src/index.html` and call `render(seconds)` in the console.

## Notes
- No screenshots of the real app were supplied, so the phone screens are a schematic built only from the brief (student code, password, question, tick options, తరువాత, progress, audio button, 0–5 rating, review, submit, confirmation). Sample answer options, the name "అనన్య", the "5 / 18" activity and the masked link are fictional. Replace them if real screenshots are available.
- Narration voice: the requested ElevenLabs voice *malathi* is a cloned voice that the current ElevenLabs plan rejects, so the narration uses the stock Telugu voice *Sudha – Warm, Clear*. Re-generate the ten clips with malathi once the plan allows it (same text, `audio/sNN.mp3`) and re-run the rebuild; word timings in `src/data.js` should be refreshed from the new clips.
- Background music is synthesised locally (`make_music.py`) as a placeholder; swap in licensed music if you prefer.
