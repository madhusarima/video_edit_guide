/* Guided workflow content. Two workflows: 'video' (footage) and 'images' (screenshots, photos, mixed).
   Each stage has: id, n (PRD stage number), title(c), goal(c), apps, applies(c), skip (why it can be skipped),
   steps(c) -> [{app, t, code?}], tools[], worked(c) -> [..], task(c) -> prompt body, preview (bool).
   `c` is the context from AV.context(state): see plan.js. Edit freely; IDs must stay stable. */
(function (g) {
  const AV = (g.AV = g.AV || {});

  const T = function (c, te, en) { return c.lang === 'en' ? en : te; };
  const when = function (cond, arr) { return cond ? arr : []; };

  AV.stages = [
    /* ---------------------------- VIDEO FOOTAGE ---------------------------- */
    {
      id: 'v1', workflow: 'video', n: 1,
      title: function () { return 'Prepare footage'; },
      goal: function () { return 'Know exactly what you filmed, in one tidy folder, before you decide anything.'; },
      apps: function (c) { return ['File Explorer', 'Claude Code'].concat(c.speech ? ['PowerShell'] : []); },
      applies: function () { return true; },
      tools: ['claudeCode', 'ffmpeg', 'whisper', 'phone'],
      steps: function (c) {
        return [].concat(
          [
            { app: 'File Explorer', t: 'Create a project folder with five subfolders: Footage, Audio, Music, Export and Working.', code: c.folder + '\\Footage, Audio, Music, Export, Working' },
            { app: 'File Explorer', t: 'Copy (do not move) your clips from the phone into Footage. These are your originals. Never edit them.' }
          ],
          when(c.speech, [
            { app: 'PowerShell', t: 'Check FFmpeg. Type each line and press Enter. Both must print a version number.', code: 'ffmpeg -version\nffprobe -version' },
            { app: 'PowerShell', t: 'Test speech-to-text on ONE short clip before the whole folder. Claude Code will make the sample for you in the prompt below. Open the result in Subtitle Edit and read it.' }
          ]),
          [
            { app: 'PowerShell', t: 'Go to your project folder and start Claude Code.', code: 'cd "C:\\Abhyasa\\' + c.folder + '"\nclaude' },
            { app: 'Claude Code', t: 'Click the prompt box, paste the prompt below with Ctrl+V and press Enter.' }
          ]
        );
      },
      worked: function (c) {
        return [].concat(
          ['Working\\clips.csv lists every clip with its length and whether it is portrait or landscape.', 'Working\\contact-sheet.jpg shows a thumbnail of every clip.'],
          when(c.speech, ['Your 30-second sample transcript is readable, and only then the other clips were transcribed.']),
          ['Claude has listed anything missing or unusable, such as a silent or very dark clip.']
        );
      },
      task: function (c) {
        const wl = c.lang === 'en' ? 'en' : c.lang === 'te' ? 'te' : 'te';
        return [].concat(
          [
            '1. Inspect every file in Footage/ with ffprobe. Do not modify any file.',
            '2. Write Working/clips.csv with columns: filename, duration_seconds, width, height, orientation, frame_rate, has_audio.',
            '3. Make Working/contact-sheet.jpg with one thumbnail per clip, labelled with the filename.'
          ],
          when(c.speech, [
            '4. Test transcription first. Extract a 30-second 16 kHz mono WAV from the clip with the clearest speech. Run whisper.cpp (whisper-cli, model large-v3, language ' + wl + ') and save Working/transcripts/sample.srt.' + (c.lang === 'te-en' ? ' Also run it once with language auto and show both results.' : ''),
            '   STOP after the sample. Show me the result and wait for my OK before transcribing any other clip.',
            '5. After my OK, transcribe every clip into Working/transcripts/ as .srt and .txt.'
          ]),
          ['6. List clips in the wrong orientation for the ' + c.frameShort + ' frame, and any clip that looks very shaky, very dark' + (c.speech ? ' or has unclear speech' : '') + '.']
        );
      }
    },
    {
      id: 'v2', workflow: 'video', n: 2,
      title: function () { return 'Plan the story and style'; },
      goal: function () { return 'Choose the strongest opening and make a cut list with exact in and out times.'; },
      apps: function () { return ['Claude Code']; },
      applies: function () { return true; },
      tools: ['claudeCode', 'claude'],
      steps: function (c) {
        return [
          { app: 'Claude Code', t: 'In the same Claude Code window, paste the prompt below and press Enter.' },
          { app: 'Claude Code', t: 'Read the opening Claude proposes. Ask: “Is this the best moment in the whole film?” If not, reply with the filename and time you prefer.' },
          { app: 'Claude Code', t: 'Check the cut list is a table: order, filename, in time, out time, and why it is there.' },
          { app: 'Claude Code', t: 'Check the total length is close to the target (' + c.length + ').' },
          { app: 'Claude Code', t: 'Remove dead time. Long pauses and repeated takes can go. Keep the end of every sentence and every child’s reaction.' }
        ];
      },
      worked: function (c) {
        return ['Working\\cut-list.csv exists with a filename and in/out time on every row.', 'The first 5 seconds show the best moment, or a clear promise of it.', 'Total length is close to ' + c.length + '.', 'Every filename in the list really exists in Footage.'];
      },
      task: function (c) {
        return [
          'Using Working/clips.csv, the contact sheet' + (c.speech ? ' and the transcripts' : '') + ':',
          '1. Pick the single strongest opening moment (a face, an action or a clear statement within the first 5 seconds) and explain why in one line.',
          '2. Write Working/cut-list.csv with columns: order, filename, source_in (HH:MM:SS.ff), source_out, purpose, what_viewer_learns, ' + (c.speech ? 'caption_text' : 'on_screen_text') + '.',
          '3. Target length: ' + c.length + '. Show the total duration at the end.',
          '4. Remove dead time (long pauses, repeated takes, camera set-up) without cutting off the end of a sentence' + (c.speech ? ' or a child’s reaction' : '') + '.',
          '5. Mark moments where a title or caption would cover a face, board writing, hands or apparatus.',
          '6. Suggest two alternative openings and say which you recommend.'
        ];
      }
    },
    {
      id: 'v3', workflow: 'video', n: 3,
      title: function () { return 'Build the rough cut'; },
      goal: function () { return 'Prove the look and pace on a 20 to 30 second preview before you cut the whole film.'; },
      apps: function () { return ['Resolve', 'Claude Code']; },
      applies: function () { return true; },
      tools: ['resolve', 'gyroflow', 'claudeCode'],
      steps: function (c) {
        return [].concat(
          [
            { app: 'Resolve', t: 'Open DaVinci Resolve. Click New Project and name it after your video.' },
            { app: 'Resolve', t: 'File > Project Settings > Master Settings. Set timeline resolution to ' + c.W + ' × ' + c.H + ' and the frame rate to match your clips (usually 30). Click Save.' },
            { app: 'Resolve', t: 'Open the Media page and drag in your Footage folder.' }
          ],
          when(c.stab, [{ app: 'Resolve', t: 'Shaky clip? Test Gyroflow on ONE clip first (see Tools). If Gyroflow finds no motion data, select the clip on the Edit page and use Inspector > Stabilization > Stabilize.' }]),
          [
            { app: 'Resolve', t: 'Open the Edit page. Build ONLY the first 20 to 30 seconds from cut-list.csv. Press I and O to mark the part of a clip you want, then drag it down. To cut at the playhead press Ctrl+\\ .' },
            { app: 'Resolve', t: 'Play it full screen at the size viewers will use. Fix problems now, because they repeat across the whole film.' },
            { app: 'Resolve', t: 'When the preview feels right, build the rest in the same way. Save often with Ctrl+S.' },
            { app: 'Claude Code', t: 'Optional: ask Claude Code to draft a timeline file from your cut list (the prompt below). Test it on 3 clips first to check that the clips relink and the timecodes match.' }
          ]
        );
      },
      worked: function (c) {
        return ['The first 20 to 30 seconds play smoothly with no clipped words.', 'Timeline resolution shows ' + c.W + ' × ' + c.H + '.', 'You saved the project.'].concat(when(c.stab, ['A stabilized test clip looks steadier and the crop does not cut off faces.']));
      },
      task: function (c) {
        return [
          'Help me with the rough cut. Work only from Working/cut-list.csv.',
          '1. Write a timeline file Resolve can import (EDL or FCPXML) for the FIRST 25 SECONDS only. Use the ' + c.frameShort + ' frame at ' + c.W + ' × ' + c.H + '.',
          '2. Tell me exactly how to import it in Resolve and how to check that the clips relink and the timecodes match.',
          '3. List any cut that lands in the middle of a word or a sentence' + (c.speech ? ' (use the transcripts)' : '') + '.',
          '4. Only after I confirm the 25-second test works, prepare the same file for the rest of the film.'
        ];
      }
    },
    {
      id: 'v4', workflow: 'video', n: 4,
      title: function () { return 'Source B-roll and sound'; },
      goal: function () { return 'Add only cleared extra shots and music, and make the voice clear.'; },
      apps: function () { return ['Claude Code', 'Browser', 'Resolve']; },
      applies: function (c) { return c.music || c.cleanup; },
      skip: 'You did not choose music or speech cleanup.',
      tools: ['music', 'adobe', 'ffmpeg', 'claudeCode', 'resolve'],
      steps: function (c) {
        return [].concat(
          when(c.music, [
            { app: 'Claude Code', t: 'Paste the prompt below to build a searchable B-roll index and an asset and license log. Prefer school material you already have.' },
            { app: 'Browser', t: 'Open the YouTube Audio Library, search by mood, pick a calm track with no singing and download it into your Music folder.' },
            { app: 'Browser', t: 'Copy the track title, creator, license and attribution text into Working\\asset-log.csv.' }
          ]),
          when(c.cleanup, [
            { app: 'Browser', t: 'Make a 30-second speech sample. Open Adobe Enhance Speech, upload it, click Enhance, download. Listen to the original and the enhanced one with headphones.' },
            { app: 'Browser', t: 'Only if the enhanced sample sounds natural, process the full voice track. Send only approved audio to browser services.' }
          ]),
          [
            { app: 'Resolve', t: 'Open the Fairlight page. Put voice on the loudest track. Put music under it. Start with the music about −20 dB below the voice and judge by ear.' }
          ]
        );
      },
      worked: function (c) {
        return [].concat(
          when(c.music, ['asset-log.csv has a row for every music track and outside clip, with source, creator, license and permitted use.', 'Music never fights with speech. You can hear every word.']),
          when(c.cleanup, ['The cleaned sample has less noise and the voice does not sound robotic.']),
          ['The loudness meter is near −14 LUFS for a web mix (a starting point, then trust your ears).']
        );
      },
      task: function (c) {
        return [].concat(
          when(c.music, [
            'A. Searchable B-roll index. Scan Footage/ and write Working/broll-index.csv with: original_filename, useful_time_range, scene_tags, shot_size, orientation, permission_status. Do not rename or modify originals. Rank matching clips against Working/cut-list.csv.',
            'B. Asset and license log. Create Working/asset-log.csv with: asset, source_url, creator, license, permitted_destination, attribution_text. Prefer existing school material. Use PLACEHOLDER where rights are unclear. Never assume a license.'
          ]),
          when(c.cleanup, ['C. Speech cleanup plan. Extract a 30-second speech sample to Working/sample-clean-test.wav with FFmpeg. Do not process the full recording until I confirm the comparison.']),
          ['D. Mix notes. Suggest where music should duck under speech. Start with music about −20 dB under the voice and −14 LUFS integrated for the web mix, as starting points I will review by ear.']
        );
      }
    },
    {
      id: 'v5', workflow: 'video', n: 5,
      title: function () { return 'Add captions and graphics'; },
      goal: function (c) { return c.speech ? 'Correct the captions, then place titles and callouts around faces.' : 'Write readable on-screen text and place titles around faces.'; },
      apps: function (c) { return c.speech ? ['Subtitle Edit', 'Resolve', 'Claude Code'] : ['Resolve', 'Claude Code']; },
      applies: function () { return true; },
      tools: ['subtitleEdit', 'resolve', 'canva', 'claudeCode'],
      steps: function (c) {
        return [].concat(
          when(c.speech, [
            { app: 'Subtitle Edit', t: 'File > Open and choose the .srt from Working\\transcripts. Play it. Fix every name, every ' + T(c, 'Telugu', 'English') + ' spelling and any wrong timing.' },
            { app: 'Subtitle Edit', t: 'File > Save as. Choose SubRip (.srt) and UTF-8. Save into Export.', code: 'Export\\' + c.folder + '-' + c.lang + '.srt' },
            { app: 'Resolve', t: 'File > Import > Subtitle… and choose that file. A subtitle track appears above the video.' },
            { app: 'Resolve', t: 'Click the subtitle clip. In the Inspector choose the font (Noto Sans Telugu for Telugu), make the text large, keep two lines at most.' }
          ]),
          when(!c.speech, [
            { app: 'Resolve', t: 'Effects Library > Titles > Text+. Drag it above the video and type your on-screen text in ' + c.langName + '. One idea per card.' }
          ]),
          when(c.canva, [{ app: 'Browser', t: 'In Canva, make the title card, end card and thumbnail in your school branding. Download as PNG and drag them into Resolve.' }]),
          [
            { app: 'Resolve', t: 'Add titles and callouts. Keep them off faces and hands. Show each one for at least 3 seconds.' },
            { app: 'Resolve', t: c.vertical ? 'Vertical frame: keep text out of the bottom fifth and the right edge, where phone apps place buttons.' : 'Keep text inside the safe area, away from the edges.' },
            { app: 'Claude Code', t: 'Paste the prompt below to proofread, and to plan titles that avoid faces.' }
          ]
        );
      },
      worked: function (c) {
        return [].concat(
          when(c.speech, ['The saved .srt reopens in Subtitle Edit with the Telugu text unbroken.', 'Captions follow the speech and never cover a face.']),
          ['Every title can be read in full before it leaves the screen.', 'A second person who reads ' + c.langName + ' has proofread the text.']
        );
      },
      task: function (c) {
        return [].concat(
          when(c.speech, [
            'A. Caption proofreading. Read Working/transcripts/*.srt. Do NOT overwrite them. Write Working/captions-proofread.srt with corrections to names, ' + c.langName + ' spelling and timing. Keep at most 2 lines per caption (about 42 characters per line in English, about 32 in Telugu). List every word you are unsure of in Working/caption-questions.md for me to check.'
          ]),
          [
            (c.speech ? 'B' : 'A') + '. Titles and callouts plan. Write Working/graphics-plan.csv with: timecode, text, position, duration_seconds, avoids (face | hands | board | none). Use the cut list. Place text away from faces and demonstrations.'
          ]
        );
      }
    },
    {
      id: 'v6', workflow: 'video', n: 6,
      title: function () { return 'Create an intro or 3D shot'; },
      goal: function () { return 'Build one reusable motion graphic or test a 3D shot cheaply before rendering it fully.'; },
      apps: function (c) { return [].concat(c.hf ? ['PowerShell'] : [], c.blender ? ['Blender'] : [], ['Resolve']); },
      applies: function (c) { return c.hf || c.blender; },
      skip: 'You did not choose HyperFrames or Blender under Refine this edit.',
      tools: ['node', 'ffmpeg', 'hyperframes', 'blender', 'claudeCode', 'resolve'],
      steps: function (c) {
        return [].concat(
          when(c.hf, [
            { app: 'PowerShell', t: 'Check Node.js 22 or newer and FFmpeg.', code: 'node --version\nffmpeg -version' },
            { app: 'PowerShell', t: 'Make a test project, preview it, then render it.', code: 'npx hyperframes init abhyasa-intro\ncd abhyasa-intro\nnpx hyperframes preview\nnpx hyperframes render' },
            { app: 'Claude Code', t: 'Ask Claude Code (prompt below) to set the title text, colours and timing. Then preview and render again.' },
            { app: 'Resolve', t: 'Import the rendered MP4 and place it at the start of the timeline.' }
          ]),
          when(c.blender, [
            { app: 'Blender', t: 'Build the shot. In Output Properties set the resolution to 50% for a first test. Render > Render Animation. Watch it. This is the animatic.' },
            { app: 'Blender', t: 'Happy? Render just 3 sample frames at full size (set the frame number, press F12). Write down the time one frame took.' },
            { app: 'Blender', t: 'Multiply time per frame by number of frames to estimate the full render. Decide whether it is worth it.' },
            { app: 'Resolve', t: 'Import the rendered frames as an image sequence and place it on the timeline.' }
          ])
        );
      },
      worked: function (c) {
        return [].concat(
          when(c.hf, ['The test render finishes and the MP4 plays. The title is readable and the intro is about 15 seconds.']),
          when(c.blender, ['You have a sample-frame time estimate before starting the full render.'])
        );
      },
      task: function (c) {
        return [].concat(
          when(c.hf, [
            'Intro (optional, landscape, about 15 seconds). Build a HyperFrames project in Working/intro/ with editable text, brand colours and timing:',
            '- 0 to 2 s: school logo or name appears',
            '- 2 to 10 s: the title "' + c.title + '" with one supporting line',
            '- 10 to 15 s: settle, then fade out',
            'Put the text, hex colours and timings at the top of one file so I can edit them. School colours: [add hex codes here]. Render a short test and tell me the exact command.'
          ]),
          when(c.blender, [
            '3D shot. Do not render the full sequence yet. Give me: (1) a low-resolution animatic plan, (2) which 3 representative frames to render at full size, (3) how to time them and estimate the total render time.'
          ])
        );
      }
    },
    {
      id: 'v7', workflow: 'video', n: 7, preview: true,
      title: function () { return 'Preview and improve'; },
      goal: function () { return 'Judge the edit as a viewer, not as the editor. Fix what you see and hear before the full export.'; },
      apps: function () { return ['Resolve', 'Claude Code']; },
      applies: function () { return true; },
      tools: ['resolve', 'claudeCode'],
      steps: function (c) { return AV.previewSteps(c); },
      worked: function (c) { return AV.previewWorked(c); },
      task: function (c) { return AV.previewTask(c); }
    },
    {
      id: 'v8', workflow: 'video', n: 8,
      title: function () { return 'Export and archive'; },
      goal: function () { return 'Export one master MP4 and keep everything needed to edit it again.'; },
      apps: function () { return ['Resolve', 'File Explorer']; },
      applies: function () { return true; },
      tools: ['resolve', 'claudeCode'],
      steps: function (c) { return AV.exportSteps(c); },
      worked: function (c) { return AV.exportWorked(c); },
      task: function (c) { return AV.exportTask(c); }
    },

    /* --------------------- SCREENSHOTS, PHOTOS, MIXED IMAGES --------------------- */
    {
      id: 'i1', workflow: 'images', n: 1,
      title: function (c) { return c.src === 'screenshots' ? 'Order screenshots' : c.src === 'photos' ? 'Organize photos' : 'Organize images'; },
      goal: function (c) {
        return c.src === 'screenshots' ? 'Put every screen in the exact order a parent will tap through it, and find any missing screen.'
          : c.src === 'photos' ? 'Choose the strongest photo for the opening and a clear order for the rest.'
          : 'Separate instruction screens from context photos and put all of them in one clear order.';
      },
      apps: function () { return ['File Explorer', 'Claude Code']; },
      applies: function () { return true; },
      tools: ['claudeCode', 'claude'],
      steps: function (c) {
        return [].concat(
          [
            { app: 'File Explorer', t: 'Create a project folder with subfolders: Images, ' + (c.speech ? 'Audio, ' : '') + (c.music ? 'Music, ' : '') + 'Export and Working.', code: c.folder + '\\Images, ' + (c.speech ? 'Audio, ' : '') + (c.music ? 'Music, ' : '') + 'Export, Working' },
            { app: 'File Explorer', t: 'Copy your images into Images. Do not rename or edit these originals.' }
          ],
          when(c.src !== 'photos', [{ app: 'Phone', t: 'Missing a screen? Follow the task on your phone from the start and take a screenshot on every screen. Hide personal details first.' }]),
          [
            { app: 'PowerShell', t: 'Go to your project folder and start Claude Code.', code: 'cd "C:\\Abhyasa\\' + c.folder + '"\nclaude' },
            { app: 'Claude Code', t: 'Paste the prompt below and press Enter.' },
            { app: 'Claude Code', t: 'Open Working\\image-manifest.csv. If the order is wrong, change the number in the order column, or tell Claude the new order.' }
          ]
        );
      },
      worked: function (c) {
        return [].concat(
          ['Working\\image-manifest.csv has one row per image, with order, intended use and a redaction flag.', 'Working\\ordered has numbered copies (01, 02, 03…). Your originals are unchanged.'],
          when(c.src !== 'photos', ['Claude has listed any screen that is missing between two steps.'])
        );
      },
      task: function (c) {
        return [].concat(
          [
            '1. List every image in Images/ (read-only). Do not modify any original.',
            '2. Write Working/image-manifest.csv with columns: order, filename, width, height, orientation, intended_use (instruction | context | title), what_it_shows, visible_button_or_field_names, needs_redaction (yes | no), redaction_details.'
          ],
          c.src === 'screenshots' ? ['3. Put the screens in task order. Write the exact visible button or field names. FLAG any screen that is missing between two steps. Do not invent screens.']
            : c.src === 'photos' ? ['3. Start with the strongest photo. Sequence the rest by event or theme. Explain the order in one line per photo.']
            : ['3. Mark each image as instruction (screenshot) or context (photo). Order them so every instruction screen is followed by context only when it helps. FLAG any screen missing between two steps.'],
          [
            '4. Flag images whose text will be too small to read at phone size.',
            '5. Flag details that need redaction: student names, marks, phone numbers, faces without permission.',
            '6. Copy the ordered images to Working/ordered/ as 01-<name>, 02-<name>… leaving Images/ untouched.'
          ]
        );
      }
    },
    {
      id: 'i2', workflow: 'images', n: 2,
      title: function () { return 'Build storyboard'; },
      goal: function () { return 'Decide for every scene: which image, how long, where the viewer looks, what the text says, and how it moves.'; },
      apps: function () { return ['Claude Code']; },
      applies: function () { return true; },
      tools: ['claudeCode', 'claude'],
      steps: function (c) {
        return [
          { app: 'Claude Code', t: 'Paste the prompt below and press Enter.' },
          { app: 'Claude Code', t: 'Open Working\\storyboard.csv (or ask Claude to show it as a table). Check that every scene has all six fields.' },
          { app: 'Claude Code', t: c.src === 'screenshots' ? 'Check that every button name on screen is spelled exactly as it appears in the app.' : 'Check that the first image is your strongest one.' }
        ].concat(c.vertical && c.src !== 'photos' ? [{ app: 'Claude Code', t: 'Vertical frame: check wide screenshots have a crop that keeps the important part readable.' }] : [],
          when(!c.speech, [{ app: 'Claude Code', t: 'Silent video: the on-screen text cards are part of the storyboard. Read each card aloud. If it takes more than one breath, shorten it.' }]));
      },
      worked: function (c) {
        return ['Every scene has: image, seconds, focal area, ' + (c.speech ? 'narration' : 'on-screen text') + ', motion and transition.', 'Total seconds fit ' + c.length + '.', c.src === 'screenshots' ? 'Every visible button name is copied exactly.' : 'The first scene is the strongest image.'];
      },
      task: function (c) {
        return [].concat(
          [
            'Using Working/image-manifest.csv and Working/ordered/, write Working/storyboard.csv with columns: scene, image_filename, seconds, focal_area (x%, y%, w%, h% of the image), ' + (c.speech ? 'narration_text' : 'on_screen_text') + ' (' + c.langName + '), motion (hold | slow zoom to focal area | pan | cut), transition.',
            'Target length: ' + c.length + '.'
          ],
          c.src === 'screenshots' ? [
            'Screenshot rules: show the full interface first, then zoom to the actual control, highlight it, then hold for reading. Preserve visible button names exactly. Hold time per scene = 2 seconds plus 0.5 seconds per word of on-screen text, and never less than 3 seconds.'
          ] : c.src === 'photos' ? [
            'Photo rules: start with the strongest photo. Sequence by event or theme. Use gentle camera moves (slow push or pan, 5 to 8 percent scale). Give important photos at least 4 seconds on screen.'
          ] : [
            'Mixed rules: use screenshots for instructions and photos for context. Keep titles and captions consistent in style. Reframe each wide screenshot for ' + (c.vertical ? 'vertical export' : 'the landscape frame') + ' so the important content stays readable.'
          ],
          when(!c.speech, ['Silent video: write short readable text cards, one idea per card, about 8 words or fewer, in ' + c.langName + '.']),
          [c.scenes.length ? 'Use these scenes where they match (keep my scene names):\n' + c.scenes.map(function (s, i) { return '  ' + (i + 1) + '. ' + s; }).join('\n') : 'I have not listed scenes. Propose the scene list.']
        );
      }
    },
    {
      id: 'i3', workflow: 'images', n: 3,
      title: function () { return 'Write voice-over'; },
      goal: function (c) { return 'Write short ' + c.langName + ' narration for every scene, then record it.'; },
      apps: function () { return ['Claude Code', 'Phone']; },
      applies: function (c) { return c.speech; },
      skip: 'Your video is text only. On-screen text cards are planned in the storyboard.',
      tools: ['claude', 'claudeCode', 'phone'],
      steps: function (c) {
        return [
          { app: 'Claude Code', t: 'Paste the prompt below and press Enter.' },
          { app: 'Claude Code', t: 'Read each line aloud. Mark where you stumble. Ask Claude to shorten those lines.' },
          { app: 'Claude Code', t: 'Ask someone who reads ' + c.langName + ' to proofread the script.' },
          { app: 'Phone', t: 'Record the narration in a quiet room with the clip-on mic close. Save one file per scene into the Audio folder.' }
        ];
      },
      worked: function () { return ['Working\\voiceover-script.md has one block per scene.', 'Each line fits its scene time when read aloud at a calm pace.', 'Audio folder has the recorded files and a short test sounded clear.']; },
      task: function (c) {
        return [
          'Using Working/storyboard.csv, write Working/voiceover-script.md: one block per scene with the scene number, the narration in ' + c.langName + ', and the scene seconds.',
          'Write for ' + c.audienceLabel + '. Use short, plain sentences (about 15 words or fewer). Say button names exactly as they appear on screen.',
          'Telugu text must be correct Unicode Telugu script. Keep English words as people say them where the caption language is mixed.',
          'Mark natural pauses. If a line cannot be read in the scene time at a calm pace, shorten the line first and tell me before changing the scene time.'
        ];
      }
    },
    {
      id: 'i4', workflow: 'images', n: 4,
      title: function (c) { return c.src === 'screenshots' ? 'Highlight controls' : 'Plan pan, zoom & highlights'; },
      goal: function () { return 'Move the viewer’s eye to the right place without hiding anything important.'; },
      apps: function () { return ['Claude Code', 'Resolve']; },
      applies: function () { return true; },
      tools: ['claudeCode', 'resolve', 'canva'],
      steps: function (c) {
        return [
          { app: 'Claude Code', t: 'Paste the prompt below. Claude makes transparent highlight overlays at exact positions and a motion plan.' },
          { app: 'Resolve', t: 'New project. File > Project Settings > Master Settings: set timeline resolution to ' + c.W + ' × ' + c.H + '. Save.' },
          { app: 'Resolve', t: 'Media page: drag in Working\\ordered and Working\\overlays. Then open the Edit page.' },
          { app: 'Resolve', t: 'Drag the first image to the timeline. Click it and press Ctrl+D to type its duration in seconds from storyboard.csv.' },
          { app: 'Resolve', t: 'Zoom to the focal area: select the clip, open Inspector > Dynamic Zoom and tick it, then drag the green (start) and red (end) boxes in the viewer. Or keyframe Zoom and Position.' },
          { app: 'Resolve', t: 'Drag the matching highlight overlay onto the track above. Match its length to the hold time. Fade it in over about 6 frames.' },
          { app: 'Resolve', t: 'Check: can you read the exact button or field BEFORE the shot moves on? If not, zoom closer or hold longer.' }
        ];
      },
      worked: function (c) {
        return ['Every zoom ends on a control you can read at phone size.', 'The highlight sits exactly on the control, and does not hide it.', 'Each shot is held long enough to read ' + (c.speech ? 'while the narration says it' : 'the text card') + '.'];
      },
      task: function (c) {
        return [
          'Using Working/storyboard.csv:',
          '1. For every scene with a focal area, make Working/overlays/scene-XX-highlight.png: a transparent PNG at exactly ' + c.W + ' × ' + c.H + ' pixels with a thick rounded-rectangle outline around the focal area in a high-contrast colour. The outline must not cover the control itself.',
          '2. Write Working/motion-plan.csv: scene, start_crop, end_crop, hold_seconds, highlight_file.',
          '3. Check readability: after the zoom, the label of the control must be large enough to read comfortably on a phone (aim for text at least about 4 percent of the frame height). Report any scene that fails.',
          '4. Do not change the original images.'
        ];
      }
    },
    {
      id: 'i5', workflow: 'images', n: 5,
      title: function () { return 'Add captions & sound'; },
      goal: function (c) { return c.speech ? 'Line the captions up with the narration, and add optional cleared sound.' : 'Add a cleared music bed under the text cards.'; },
      apps: function (c) { return c.speech ? ['Subtitle Edit', 'Resolve', 'Browser'] : ['Browser', 'Resolve']; },
      applies: function (c) { return c.speech || c.music; },
      skip: 'Your video is text only and has no music.',
      tools: ['ffmpeg', 'whisper', 'subtitleEdit', 'adobe', 'music', 'resolve', 'claudeCode'],
      steps: function (c) {
        return [].concat(
          when(c.speech, [
            { app: 'Resolve', t: 'Drag your narration files onto the audio track under each scene. Trim each one to start with the scene.' },
            { app: 'PowerShell', t: 'Test speech-to-text on ONE narration file first (Claude Code can do it with the prompt below). Read the sample.' },
            { app: 'Subtitle Edit', t: 'Open the .srt. Fix names, ' + c.langName + ' spelling and timing. File > Save as > SubRip (.srt), UTF-8.' },
            { app: 'Resolve', t: 'File > Import > Subtitle… and pick the file. Set a large, readable font.' }
          ]),
          when(c.cleanup, [{ app: 'Browser', t: 'Compare a 30-second sample in Adobe Enhance Speech with the original. Only use it if it sounds natural.' }]),
          when(c.music, [
            { app: 'Browser', t: 'Pick a calm track in the YouTube Audio Library. Download it to Music and copy its license and credit text into Working\\asset-log.csv.' },
            { app: 'Resolve', t: 'Put the music under the voice. Start about −20 dB below it and judge by ear.' }
          ])
        );
      },
      worked: function (c) {
        return [].concat(
          when(c.speech, ['Captions appear with the matching narration, never after the scene has moved on.']),
          when(c.music, ['asset-log.csv lists the music track with license and credit.', 'Music is clearly quieter than the voice.'])
        );
      },
      task: function (c) {
        return [].concat(
          when(c.speech, [
            'A. Test transcription first. Use ffmpeg to make a 16 kHz mono WAV from ONE narration file in Audio/. Run whisper.cpp (whisper-cli, model large-v3, language ' + (c.lang === 'en' ? 'en' : 'te') + ') and save Working/transcripts/sample.srt. STOP and show me. Continue with the rest only after my OK.',
            'B. Align. Compare the proofread captions with Working/voiceover-script.md and Working/storyboard.csv. List any scene whose narration is longer than the scene, and propose the smallest fix.'
          ]),
          when(c.music, ['C. Asset and license log. Create Working/asset-log.csv with: asset, source_url, creator, license, permitted_destination, attribution_text. Use PLACEHOLDER where rights are unclear.'])
        );
      }
    },
    {
      id: 'i6', workflow: 'images', n: 6, preview: true,
      title: function () { return 'Preview and improve'; },
      goal: function () { return 'Render a short test, watch it at the real size, and fix what fails. Test the busiest screen.'; },
      apps: function () { return ['Resolve', 'Claude Code']; },
      applies: function () { return true; },
      tools: ['resolve', 'claudeCode'],
      steps: function (c) { return AV.previewSteps(c); },
      worked: function (c) { return AV.previewWorked(c); },
      task: function (c) { return AV.previewTask(c); }
    },
    {
      id: 'i7', workflow: 'images', n: 7,
      title: function () { return 'Check readability & privacy'; },
      goal: function () { return 'Find small text, blocked controls and personal details, and photos of children you may not use.'; },
      apps: function () { return ['Claude Code', 'Resolve']; },
      applies: function (c) { return c.src !== 'screenshots'; },
      skip: 'Screenshot tutorials check privacy in the order step and in Preview and improve.',
      tools: ['claudeCode', 'resolve'],
      steps: function (c) {
        return [
          { app: 'Claude Code', t: 'Paste the prompt below and press Enter.' },
          { app: 'File Explorer', t: 'Open Working\\readability-report.csv. For each photo, check the people listed against your signed parent permission records. Keep those records somewhere else, not in this folder.' },
          { app: 'Resolve', t: 'Replace any photo you lack permission for, or use the redacted copy from Working\\redacted.' },
          { app: 'Resolve', t: 'Replay the video once, watching only for names, marks, phone numbers and small text.' }
        ];
      },
      worked: function () { return ['Every flagged item is fixed or removed.', 'Each photo with children has permission for this audience.', 'No student name, marks or phone number is readable anywhere.']; },
      task: function (c) {
        return [
          'Using Working/image-manifest.csv and Working/storyboard.csv:',
          '1. Write Working/readability-report.csv: scene, image_filename, people_visible (count), names_or_ids_visible (yes/no), smallest_text_description, passes_readability (yes/no), notes.',
          '2. Flag small text, blocked controls, and details to hide: student names, marks, phone numbers.',
          '3. Make solid-box redacted copies of flagged images in Working/redacted/. Never modify the originals. Use solid boxes, not blur.',
          '4. Do not decide consent. List every photo with people in it so I can check my permission records myself.'
        ];
      }
    },
    {
      id: 'i8', workflow: 'images', n: 8,
      title: function () { return 'Preview & Export'; },
      goal: function () { return 'Export the approved image sequence as one MP4 and keep everything needed to change it later.'; },
      apps: function () { return ['Resolve', 'File Explorer']; },
      applies: function () { return true; },
      tools: ['resolve', 'claudeCode'],
      steps: function (c) { return AV.exportSteps(c); },
      worked: function (c) { return AV.exportWorked(c); },
      task: function (c) { return AV.exportTask(c); }
    }
  ];

  /* Intro / 3D step is shared by both workflows: the image version sits just before "Preview and improve". */
  (function () {
    const v6 = AV.find(AV.stages, 'v6');
    const copy = Object.assign({}, v6, { id: 'i5x', workflow: 'images', n: 6 });
    const at = AV.stages.findIndex(function (x) { return x.id === 'i6'; });
    AV.stages.splice(at, 0, copy);
  })();

  /* ------------------------ Shared: Preview and improve ------------------------ */
  AV.previewSteps = function (c) {
    return [].concat(
      [
        { app: 'Resolve', t: 'Choose a short, representative part (20 to 30 seconds). It must include ' + (c.mode === 'video' ? 'the opening, a spoken part, a caption and one transition.' : 'one transition and the most text-heavy ' + (c.src === 'photos' ? 'photo' : 'screenshot') + '.') },
        { app: 'Resolve', t: 'Deliver page > Custom Export. Format MP4, codec H.264, ' + c.W + ' × ' + c.H + '. Choose Selected In/Out range. Save into Export\\test-preview. Never overwrite a final file.', code: 'Export\\test-preview\\test-preview-01.mp4' },
        { app: c.vertical ? 'Phone' : 'File Explorer', t: c.vertical ? 'Copy the test to your phone and watch it at normal reading distance. Not full-screen on a laptop.' : 'Play it full-screen on a laptop or TV, sitting as far away as a viewer would.' },
        { app: 'Phone', t: 'Watch it twice: once with headphones for the sound, once with the phone speaker. Write down the time of every problem.' },
        { app: 'Resolve', t: 'Use the table below to fix each problem. Render a new test (test-preview-02.mp4). Repeat until the checks pass. Two or three rounds is normal.' }
      ],
      when(c.src === 'screenshots', [{ app: 'Phone', t: 'Pause on each screenshot as the shot ends: could you read the exact button or field before it moved on? If not, hold longer or zoom closer.' }]),
      when(c.src === 'screenshots', [{ app: 'File Explorer', t: 'Check privacy: pause on every screen. Look for student names, marks and phone numbers. Hide them with the redacted copies.' }]),
      [{ app: 'Claude Code', t: 'Optional: ask Claude Code to review framing (the prompt below). Then watch the full edit once from start to end.' }]
    );
  };
  AV.previewWorked = function (c) {
    return ['You can say what the video teaches in one sentence after watching once.', 'Nothing important is cut off or covered.', c.speech ? 'You hear every word and music never hides the voice.' : 'The text stays on screen long enough to read twice.', 'Captions and text are readable at the viewing size.', 'Transitions help the story, and none is distracting.'];
  };
  AV.previewTask = function (c) {
    return [
      'Review framing for my edit. Use Working/storyboard.csv' + (c.mode === 'video' ? ' and Working/cut-list.csv' : '') + ' and my timeline notes.',
      '1. Produce Working/framing-review.csv: timestamp, problem (collision with face | board writing | hands | apparatus | screenshot control), what_covers_it, suggested_fix.',
      '2. Distinguish intentional cutaways from overlays that cover something.',
      '3. Review every flagged moment in the ' + c.frameShort + ' frame' + (c.bothFrames ? ' and in the other aspect ratio too' : '') + '.',
      '4. Do not render or edit my project. Only report.'
    ];
  };

  /* Table of common problems and how to fix them. `if` hides rows that do not apply. */
  AV.previewChecks = [
    { area: 'Story clarity', q: 'Can a new viewer say what the video is about in one sentence?', problem: 'The point is not clear.', fix: 'Move the strongest moment to the first 5 seconds. Cut any scene that does not support the one idea. For tutorials, make sure every step has its own scene.' },
    { area: 'Pacing', q: 'Does it move along without rushing anyone?', problem: 'It drags, or it rushes.', fix: 'Drags: trim pauses over 1 second between sentences, keep the end of each sentence. Rushes: lengthen holds. Each screenshot: 2 seconds plus 0.5 seconds per word of text, at least 3 seconds.' },
    { area: 'Audio', q: 'Is every word clear on a phone speaker?', problem: 'Voice is quiet, noisy or echoing.', fix: 'Try Adobe Enhance Speech on a sample, or Fairlight Noise Reduction. Lower music to about −20 dB under the voice. Check about −14 LUFS for web.', ifSpeech: true },
    { area: 'Captions and text', q: 'Can you read every line before it changes?', problem: 'Text is small, long or crowded.', fix: 'Maximum two lines. Make the font bigger. Break long lines. Show each caption for at least 1.5 seconds longer than the speech if needed. Telugu needs slightly more room than English.' },
    { area: 'Framing', q: 'Is any face, hand or control covered or cut off?', problem: 'A title or crop hides something.', fix: 'Move the title to empty space. Re-crop the shot. For vertical, re-check wide shots: move the crop so the important part stays inside.' },
    { area: 'Transitions', q: 'Do transitions help, or distract?', problem: 'Flashy or repeated transitions.', fix: 'Use straight cuts by default. Use one soft dissolve (8 to 12 frames) for a change of place or time. Use the same transition type throughout.' },
    { area: 'Screenshot readability', q: 'Can you read the exact button or field before the shot moves on?', problem: 'The button name is too small or leaves too quickly.', fix: 'Zoom closer to the control. Add a highlight. Hold longer. Check on a real phone, not the editor window.', ifScreens: true },
    { area: 'Privacy', q: 'Is any student name, mark, phone number or unapproved face visible?', problem: 'Personal details are visible.', fix: 'Use the solid-box redacted copy and re-render. Replace photos you lack permission to use. Keep permission records outside this project folder.' }
  ];

  /* ---------------------------- Shared: Export ---------------------------- */
  AV.exportSteps = function (c) {
    return [].concat(
      [
        { app: 'Resolve', t: 'Open the Deliver page. In Render Settings choose Custom Export and set the file name and folder.', code: 'File name: ' + c.folder + '-final\nLocation: ' + c.folder + '\\Export' },
        { app: 'Resolve', t: 'Set Format MP4, Codec H.264, Resolution ' + c.W + ' × ' + c.H + ' and the same frame rate as your timeline.' }
      ],
      when(c.audioOut, [{ app: 'Resolve', t: 'Audio tab: tick Export Audio and choose the AAC codec if listed.' }]),
      when(c.speech, [{ app: 'Resolve', t: 'Subtitle settings: for WhatsApp choose Burn into video. For YouTube keep your .srt as a separate file.' }]),
      [
        { app: 'Resolve', t: 'Click Add to Render Queue, then Render All.' },
        { app: 'Phone', t: 'Copy the finished MP4 to your phone and watch it from start to end. This is the real test.' },
        { app: 'Resolve', t: 'Save the project (Ctrl+S). In the Project Manager right-click the project and choose Export Project to keep an editable copy.' },
        { app: 'File Explorer', t: 'Copy the final MP4, ' + (c.mode === 'video' ? 'cut-list.csv' : 'storyboard.csv and image-manifest.csv') + (c.speech ? ', the .srt' : '') + (c.music ? ', asset-log.csv and credits' : '') + ' into an Archive folder.' }
      ]
    );
  };
  AV.exportWorked = function (c) {
    return ['The MP4 plays on a phone with ' + (c.audioOut ? 'sound' : 'no sound problems') + (c.speech ? ' and captions' : '') + '.', 'File properties show ' + c.W + ' × ' + c.H + '.', 'The Archive folder holds the editable Resolve project and the planning files.'];
  };
  AV.exportTask = function (c) {
    return [
      'Prepare the archive. Do not delete or overwrite anything.',
      '1. Create Archive/ and copy into it: the final MP4, the exported Resolve project, ' + (c.mode === 'video' ? 'Working/cut-list.csv' : 'Working/storyboard.csv and Working/image-manifest.csv') + (c.speech ? ', the final .srt' : '') + (c.music ? ', Working/asset-log.csv' : '') + '.',
      '2. Run ffprobe on the final MP4 and report: resolution, frame rate, codec' + (c.audioOut ? ', audio codec' : '') + ', duration. Compare with the expected ' + c.W + ' × ' + c.H + ' H.264 MP4.',
      '3. ' + (c.music ? 'Write Archive/credits.txt from asset-log.csv (title, creator, license, attribution text).' : 'No credits file is needed unless an outside asset was used.'),
      '4. Write Archive/README.txt: project title, date, what each file is, and which tool made it.'
    ];
  };
})(typeof window !== 'undefined' ? window : globalThis);
