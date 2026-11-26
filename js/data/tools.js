/* Tools & Setup content. Pricing and constraints live HERE, separate from workflow logic.
   kind:  'install' (Windows download), 'browser' (open in browser), 'device' (hardware)
   cost.type: free | limited | eligibility | plan | budget
   `plan` is the key in project.tools that switches an optional tool on (see plan.js for the rules).
   `checkedNote` tells the reader how current the facts are. Re-check the official page before relying on prices. */
(function (g) {
  const AV = (g.AV = g.AV || {});
  AV.toolsMeta = {
    priceNote: 'Prices and limits change. Confirm on the official page before you sign up or pay.',
    reviewedOn: '27 November 2026 (PRD v1.0)'
  };

  AV.tools = [
    {
      id: 'phone', name: 'Phone + clip-on mic', kind: 'device',
      tagline: 'Record the voice up close.',
      job: 'Record clean speech and useful close-ups in one session.',
      why: 'Clear voice is the biggest quality gain. Software cannot fully rescue a distant, noisy recording.',
      cost: { type: 'budget', label: 'Existing phone', note: 'Optional clip-on mic budget: ₹3,000 to ₹8,000.' },
      links: [],
      setup: [
        'Clip the mic about a hand-span from the speaker’s mouth. Plug it into the phone.',
        'Open the camera app. Record 10 seconds of normal speech in the same room.',
        'Play it back with headphones. You should hear the voice clearly, with no hiss and no clipping.'
      ],
      verify: 'Headphone playback of a 10-second test is clear, and the voice is louder than the room noise.',
      alternatives: [{ name: 'Phone alone, held close', note: 'Record in a quiet room, 30 cm from the speaker. Expect more room echo.' }]
    },
    {
      id: 'claude', name: 'Claude (chat)', kind: 'browser',
      tagline: 'Find the story.',
      job: 'Plan the edit from a transcript and frames, and write storyboards, voice-over and captions.',
      why: 'Good for planning and writing when you do not need to run commands on your computer.',
      cost: { type: 'plan', label: 'Plan limits apply', note: 'A free account has usage limits. Paid plans raise them.' },
      links: [{ label: 'Open Claude', url: 'https://claude.ai/' }],
      setup: [
        'Open claude.ai in Chrome or Edge and sign in.',
        'Click New chat.',
        'Paste the prompt from the guide. Attach screenshots or paste the transcript text if the step asks for it.'
      ],
      verify: 'Claude answers with the table or list the prompt asked for, using your scene names.',
      privacy: 'Only upload material you are allowed to share. Hide student names, marks and phone numbers first.',
      alternatives: []
    },
    {
      id: 'claudeCode', name: 'Claude Code', kind: 'install', plan: 'claudeCode',
      tagline: 'Do the local steps for you.',
      job: 'Reads your project folder, builds manifests, contact sheets and overlays, and runs FFmpeg or whisper.cpp when you ask.',
      why: 'It can see your files, so one prompt can inspect every clip or image and write results into your Working folder.',
      cost: { type: 'plan', label: 'Needs a Claude plan', note: 'Plan limits apply. Check the quickstart page for what your plan includes.' },
      links: [{ label: 'Claude Code quickstart', url: 'https://code.claude.com/docs/en/quickstart' }],
      setup: [
        'Press the Windows key, type PowerShell and open Windows PowerShell.',
        'Paste this and press Enter: irm https://claude.ai/install.ps1 | iex',
        'Close PowerShell and open a new one.',
        'Type: claude --version  and press Enter.',
        'Go to your project folder, for example: cd "C:\\Abhyasa\\My-Video"  then type: claude  and sign in when asked.'
      ],
      verify: 'claude --version prints a version number, and typing claude inside your project folder opens a chat prompt.',
      note: 'Git for Windows is recommended so Claude Code can use its Bash tool. Without it, Claude Code uses PowerShell.',
      alternatives: [
        { name: 'WinGet install', note: 'In PowerShell: winget install Anthropic.ClaudeCode (does not auto-update).' },
        { name: 'Use Claude chat instead', note: 'Skip local automation. You will run each local step yourself.' }
      ]
    },
    {
      id: 'resolve', name: 'DaVinci Resolve', kind: 'install',
      tagline: 'Finish in one timeline.',
      job: 'Assemble cuts, colour, sound mix, captions and the final export.',
      why: 'One free program covers the whole edit, so you do not move files between apps.',
      cost: { type: 'free', label: 'Free edition for Windows', note: 'The paid Studio edition is optional and not needed for this guide.' },
      links: [{ label: 'DaVinci Resolve download page', url: 'https://www.blackmagicdesign.com/products/davinciresolve' }],
      setup: [
        'Open the download page and choose DaVinci Resolve (the free one), then Windows.',
        'Fill the short registration form and download the installer.',
        'Run the installer and accept the defaults. Restart if it asks.',
        'Open DaVinci Resolve. Click New Project and name it with your video title.',
        'Set the timeline: File > Project Settings > Master Settings. Pick the resolution and frame rate shown in your plan (for vertical, tick “Use vertical resolution” if shown). Click Save.'
      ],
      verify: 'You can import one clip or image, drop it on the Edit page timeline and press Space to play it.',
      alternatives: [
        { name: 'Shotcut', note: 'Free, simpler editor. You lose Resolve’s caption import and audio tools.', url: 'https://shotcut.org/' }
      ]
    },
    {
      id: 'ffmpeg', name: 'FFmpeg', kind: 'install',
      tagline: 'Prepare and verify media.',
      job: 'Creates proxies, sample frames and audio extracts, and reads clip details with FFprobe.',
      why: 'Claude Code and whisper.cpp call it behind the scenes. It must be on your PATH.',
      cost: { type: 'free', label: 'Free', note: 'Open-source.' },
      links: [{ label: 'FFmpeg download page', url: 'https://ffmpeg.org/download.html' }],
      setup: [
        'Open PowerShell and type: winget install Gyan.FFmpeg  then press Enter. (Alternative: download a Windows build from the FFmpeg download page and add its bin folder to PATH.)',
        'Close PowerShell and open a new one so PATH refreshes.',
        'Type: ffmpeg -version  and press Enter.',
        'Type: ffprobe -version  and press Enter.'
      ],
      verify: 'Both commands print a version line instead of “not recognized”.',
      alternatives: [{ name: 'Manual install', note: 'Unzip a Windows build to C:\\Tools\\ffmpeg, then add C:\\Tools\\ffmpeg\\bin to Path in “Edit the system environment variables”.' }]
    },
    {
      id: 'whisper', name: 'whisper.cpp', kind: 'install',
      tagline: 'Turn speech into timecodes.',
      job: 'Runs the multilingual large-v3 model on your computer to make a Telugu and English transcript with timecodes.',
      why: 'Local and free. Your recordings stay on your computer.',
      cost: { type: 'free', label: 'Free local tool', note: 'The large-v3 model is a large download (about 3 GB). Smaller models are faster but less accurate.' },
      links: [
        { label: 'whisper.cpp on GitHub', url: 'https://github.com/ggml-org/whisper.cpp' },
        { label: 'Model files (Hugging Face)', url: 'https://huggingface.co/ggerganov/whisper.cpp/tree/main' }
      ],
      setup: [
        'First check FFmpeg works (see the FFmpeg card).',
        'On the whisper.cpp GitHub page open Releases and download the Windows x64 zip. Unzip it to C:\\Tools\\whisper.cpp. Find whisper-cli.exe inside.',
        'Download the model file ggml-large-v3.bin from the model files page and put it in C:\\Tools\\whisper.cpp\\models. If your computer is slow, use ggml-large-v3-q5_0.bin, a smaller version.',
        'Make a 16 kHz WAV sample from ONE short clip: ffmpeg -i Footage\\clip01.mp4 -t 30 -ar 16000 -ac 1 -c:a pcm_s16le Working\\sample.wav',
        'Run the sample: C:\\Tools\\whisper.cpp\\whisper-cli.exe -m C:\\Tools\\whisper.cpp\\models\\ggml-large-v3.bin -f Working\\sample.wav -l te -osrt -of Working\\sample',
        'Open Working\\sample.srt in Subtitle Edit and read it. Then process the whole folder only if it looks right.'
      ],
      verify: 'Working\\sample.srt exists and most Telugu and English words are readable. Expect to correct names and spellings.',
      note: 'whisper-cli reads 16-bit WAV files, so convert audio first. If English phrases come out wrong with -l te, test -l auto on the same sample and keep the better result.',
      alternatives: [
        { name: 'Type captions by hand in Subtitle Edit', note: 'Fine for a one-minute clip. Use the waveform to set timings.' }
      ]
    },
    {
      id: 'subtitleEdit', name: 'Subtitle Edit', kind: 'install',
      tagline: 'Correct every name and timecode.',
      job: 'Proofread subtitles and save a UTF-8 SRT file.',
      why: 'Speech-to-text makes mistakes in names and Telugu spellings. Parents notice them.',
      cost: { type: 'free', label: 'Free local tool', note: 'Open-source.' },
      links: [{ label: 'Subtitle Edit releases', url: 'https://github.com/SubtitleEdit/subtitleedit/releases' }],
      setup: [
        'Open the releases page and download the Windows installer (Setup .exe) or the zip.',
        'Run the installer, or unzip and double-click SubtitleEdit.exe.',
        'Choose File > Open and pick a .srt file.',
        'To save: File > Save as, choose the SubRip (.srt) format and UTF-8 encoding.'
      ],
      verify: 'Telugu letters show correctly in the list, and the saved .srt reopens with the same text.',
      alternatives: [{ name: 'Edit inside DaVinci Resolve', note: 'Resolve’s subtitle track is editable, but slower for long text.' }]
    },
    {
      id: 'adobe', name: 'Adobe Enhance Speech', kind: 'browser', plan: 'cleanup',
      tagline: 'Bring dialogue forward.',
      job: 'Cleans noise and echo from speech. Compare a sample against the original first.',
      why: 'Can rescue a good take recorded in a noisy hall.',
      cost: { type: 'limited', label: 'Free tier has limits', note: 'Strength adjustment depends on your plan.' },
      links: [{ label: 'Adobe Enhance Speech', url: 'https://podcast.adobe.com/en/enhance' }],
      setup: [
        'Open the Enhance Speech page and sign in with a free Adobe account.',
        'Upload a 30-second speech sample (extract it with FFmpeg first). Only upload audio the school allows you to share.',
        'Click Enhance. Download the result.',
        'Listen to the original and the enhanced file one after the other, with headphones.',
        'If the enhanced one sounds better and not robotic, process the full recording.'
      ],
      verify: 'The enhanced sample has less noise and the voice still sounds natural.',
      privacy: 'This is an online service. Send only approved audio.',
      alternatives: [{ name: 'Resolve Fairlight noise reduction', note: 'Built in. In Fairlight, open the Effects tab and try Noise Reduction on the clip.' }]
    },
    {
      id: 'canva', name: 'Canva for Education', kind: 'browser', plan: 'canva',
      tagline: 'Keep school branding consistent.',
      job: 'Makes title cards, end cards, thumbnails and reusable school branding.',
      why: 'The same colours, fonts and logo on every video look professional.',
      cost: { type: 'eligibility', label: 'Free for eligible K–12 users', note: 'Teachers must be verified. Otherwise the free plan has fewer features.' },
      links: [{ label: 'Canva for Education eligibility', url: 'https://www.canva.com/en_in/education/eligibility-guidelines/' }],
      setup: [
        'Open the eligibility page and follow the steps to apply as a teacher.',
        'Sign in. Click Create a design > Custom size and enter the width and height from your plan.',
        'Make one title card and one end card with the school logo. Download them as PNG.',
        'Import the PNGs into DaVinci Resolve’s Media Pool.'
      ],
      verify: 'A PNG title card is saved in your Images folder and the Telugu text is sharp.',
      alternatives: [{ name: 'Resolve Text+ title', note: 'No account needed. Choose a Telugu font such as Noto Sans Telugu.' }]
    },
    {
      id: 'music', name: 'YouTube Audio Library', kind: 'browser', plan: 'music',
      tagline: 'Find music that supports the voice.',
      job: 'Download a track and keep its license and credit text.',
      why: 'Music must be cleared for where you will post the video.',
      cost: { type: 'free', label: 'Free in the browser', note: 'Check each track’s permitted destinations and attribution rules.' },
      links: [{ label: 'About the YouTube Audio Library', url: 'https://support.google.com/youtube/answer/3376882' }],
      setup: [
        'Open the page above and follow the link to the Audio Library in YouTube Studio. Sign in with a Google account.',
        'Search by mood and length. Pick a calm track with no vocals.',
        'Download the track into your Music folder.',
        'Copy its title, artist, license and attribution text into your credits file.'
      ],
      verify: 'The MP3 is in your Music folder and the credits file lists its license.',
      alternatives: [{ name: 'School’s own recordings', note: 'A song the children sang. Keep the performer permission records.' }]
    },
    {
      id: 'gyroflow', name: 'Gyroflow', kind: 'install', plan: 'stabilize',
      tagline: 'Steady supported footage.',
      job: 'Stabilizes clips that contain motion-sensor data, then crops them to hide the edges.',
      why: 'Shaky hand-held shots look careless. Only works if your camera records motion data.',
      cost: { type: 'free', label: 'Free optional local tool', note: 'Open-source.' },
      links: [
        { label: 'Gyroflow documentation', url: 'https://docs.gyroflow.xyz/' },
        { label: 'Gyroflow releases', url: 'https://github.com/gyroflow/gyroflow/releases' }
      ],
      setup: [
        'Open the Gyroflow releases page and download the Windows build. Run the installer or unzip it.',
        'Open Gyroflow and drag in ONE shaky clip.',
        'Check whether motion data was found. If it was not, this clip is not supported.',
        'If supported, set smoothing, check the crop, then export a test.'
      ],
      verify: 'Either the test export is visibly steadier with acceptable crop, or you know the clip is not supported and use Resolve’s Stabilization instead.',
      alternatives: [{ name: 'Resolve Stabilization', note: 'Edit page: select the clip, open Inspector > Stabilization, click Stabilize.' }]
    },
    {
      id: 'node', name: 'Node.js', kind: 'install', hidden: true,
      tagline: 'Needed to run HyperFrames.',
      job: 'Runs the HyperFrames command line.',
      why: 'HyperFrames requires Node.js 22 or newer.',
      cost: { type: 'free', label: 'Free', note: 'Open-source.' },
      links: [{ label: 'Node.js download', url: 'https://nodejs.org/en/download' }],
      setup: [
        'Open the Node.js download page and pick the Windows installer for version 22 or newer.',
        'Run the installer and accept the defaults.',
        'Open a new PowerShell and type: node --version'
      ],
      verify: 'node --version prints v22 or higher.',
      alternatives: []
    },
    {
      id: 'hyperframes', name: 'HyperFrames', kind: 'install', plan: 'hyperframes',
      tagline: 'Make motion graphics reusable.',
      job: 'Previews and renders titles, diagrams and HTML-based animations to MP4.',
      why: 'Build a school title animation once, change the text, reuse it every time.',
      cost: { type: 'free', label: 'Free open-source tool (optional)', note: 'There is also a separate app with a free plan and a paid Pro plan. This guide uses the free command line.' },
      links: [
        { label: 'HyperFrames on GitHub', url: 'https://github.com/heygen-com/hyperframes' },
        { label: 'HyperFrames quickstart', url: 'https://hyperframes.heygen.com/quickstart' }
      ],
      setup: [
        'Check Node.js 22 or newer and FFmpeg work (see their cards).',
        'In PowerShell go to a new folder and type: npx hyperframes init test-title',
        'Type: cd test-title',
        'Type: npx hyperframes preview  to see it live in your browser.',
        'Type: npx hyperframes render  to make an MP4.',
        'Optional, to use it from Claude Code: claude plugin marketplace add heygen-com/hyperframes  then  claude plugin install hyperframes@hyperframes'
      ],
      verify: 'The test render finishes and the MP4 plays in a media player.',
      note: 'Requirements stated by the project: Node.js 22+ and FFmpeg.',
      alternatives: [{ name: 'Resolve Text+ and Fusion', note: 'Build the title directly in the editor. No extra install.' }]
    },
    {
      id: 'blender', name: 'Blender', kind: 'install', plan: 'blender',
      tagline: 'Test a 3D shot before the full render.',
      job: 'Builds a low-resolution animatic, then renders the approved shot as frames.',
      why: 'A 3D render can take hours. Testing small first saves a day.',
      cost: { type: 'free', label: 'Free optional local tool', note: 'Open-source.' },
      links: [{ label: 'Blender download', url: 'https://www.blender.org/download/' }],
      setup: [
        'Open the download page and get the Windows installer.',
        'Install it and open Blender.',
        'Press F12 to render the default cube. A render window should appear.',
        'In the render window choose Image > Save As and save a PNG.'
      ],
      verify: 'A rendered PNG of the default scene is saved. Then render 3 sample frames of your shot and note the time per frame.',
      alternatives: [{ name: 'Skip 3D', note: 'Use a flat animated title in Resolve or HyperFrames.' }]
    }
  ];

  AV.tool = function (id) {
    return AV.find(AV.tools, id);
  };
  AV.costTypes = {
    free: 'Free',
    limited: 'Free with limits',
    eligibility: 'Free if eligible',
    plan: 'Plan required',
    budget: 'Budget item'
  };
})(typeof window !== 'undefined' ? window : globalThis);
