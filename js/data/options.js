/* Project questions, option lists, defaults and sample projects.
   Edit this file to change wording or add options. IDs are stable; labels are not. */
(function (g) {
  const AV = (g.AV = g.AV || {});
  AV.DATA_VERSION = '1.0.0';

  AV.options = {
    source: [
      { id: 'video', label: 'Video footage', hint: 'Clips shot on a phone or camera.', workflow: 'video', icon: '🎥' },
      { id: 'screenshots', label: 'Screenshot Tutorial', hint: 'Screens shown in task order, with the exact button highlighted.', workflow: 'images', icon: '📱' },
      { id: 'photos', label: 'Photo Story', hint: 'Photos in a gentle sequence, with optional narration.', workflow: 'images', icon: '🖼️' },
      { id: 'mixed', label: 'Mixed Images', hint: 'Screenshots for steps plus photos for context.', workflow: 'images', icon: '🗂️' }
    ],
    purpose: [
      { id: 'explainer', label: 'Classroom explainer', hint: 'Teach one idea or process step by step.', length: 'about 2 to 4 minutes, one idea per scene' },
      { id: 'event', label: 'School event highlights', hint: 'Best moments of an event.', length: '2 to 3 minutes, with the best moment first' },
      { id: 'intro', label: 'YouTube channel intro', hint: 'A short reusable opening.', length: 'about 15 seconds' },
      { id: 'social', label: 'Short social clip', hint: 'A quick clip for WhatsApp, Reels or Shorts.', length: 'about 1 minute or less' }
    ],
    audience: [
      { id: 'parents', label: 'Parents', hint: 'Plain language, larger text, unhurried pace.' },
      { id: 'students', label: 'Students', hint: 'Friendly, visual, short sentences.' },
      { id: 'staff', label: 'Teachers and staff', hint: 'Practical and quick to follow.' },
      { id: 'public', label: 'Public / YouTube', hint: 'Strong opening, clear branding.' }
    ],
    frame: [
      { id: '16:9', label: '16:9 landscape', hint: 'TV, laptop and YouTube. 1920 × 1080.', w: 1920, h: 1080 },
      { id: '9:16', label: '9:16 vertical', hint: 'Phone, WhatsApp, Reels and Shorts. 1080 × 1920.', w: 1080, h: 1920 }
    ],
    captionLang: [
      { id: 'te-en', label: 'Telugu and English as spoken', hint: 'Captions follow the words as people say them.' },
      { id: 'te', label: 'Telugu', hint: 'All captions and on-screen text in Telugu.' },
      { id: 'en', label: 'English', hint: 'All captions and on-screen text in English.' }
    ],
    sound: [
      { id: 'speech', label: 'Speech or voice-over', hint: 'People speak, or you record narration.' },
      { id: 'text', label: 'Text only (silent)', hint: 'Silent video. Readable text cards carry the message.' }
    ]
  };

  /* Wizard questions: asked one at a time, in this order. */
  AV.questions = [
    { id: 'source', field: 'source', title: 'What are you starting with?', why: 'This decides the whole route. Footage needs cutting; images need a storyboard.' },
    { id: 'purpose', field: 'purpose', title: 'What is the video for?', why: 'It sets the target length and which finishing steps you need.' },
    { id: 'audience', field: 'audience', title: 'Who will watch it?', why: 'It sets the language level, text size and pace in your prompts.' },
    { id: 'frame', field: 'frame', title: 'Where will people watch it?', why: 'Choose the frame before editing. Changing it later means re-framing every scene.' },
    { id: 'captionLang', field: 'captionLang', title: 'Which language for captions and on-screen text?', why: 'It sets the fonts, the proofreading step and the caption rules.' },
    { id: 'sound', field: 'sound', title: 'Does the video have speech?', why: 'Silent projects skip transcription, speech cleanup and subtitle editing.' },
    { id: 'extras', field: null, title: 'Anything extra you want to use?', why: 'Tick only what you want. Each tick adds steps and tools. You can change it later.' }
  ];

  AV.defaults = {
    project: {
      title: 'Abhyasa school video',
      source: 'video',
      purpose: 'event',
      audience: 'parents',
      frame: '16:9',
      captionLang: 'te-en',
      sound: 'speech',
      scenes: ''
    },
    tools: {
      claudeCode: true,
      cleanup: false,
      stabilize: false,
      canva: false,
      music: false,
      hyperframes: false,
      blender: false
    }
  };

  /* Realistic sample projects so a first-time visitor can try the guide at once. */
  AV.samples = [
    {
      id: 'santha',
      label: 'Santha biryani pre-booking tutorial',
      summary: 'Silent Telugu vertical tutorial for parents, made from screenshots.',
      project: {
        title: 'How to pre-book biryani for the Abhyasa Santha',
        source: 'screenshots',
        purpose: 'explainer',
        audience: 'parents',
        frame: '9:16',
        captionLang: 'te',
        sound: 'text',
        scenes: [
          'Scene 1 — Santha home screen',
          'Scene 2 — Pre-book button',
          'Scene 3 — Choose biryani and quantity',
          'Scene 4 — Parent and child details',
          'Scene 5 — Confirm and pay',
          'Scene 6 — Booking confirmation'
        ].join('\n')
      },
      tools: { claudeCode: true, cleanup: false, stabilize: false, canva: false, music: false, hyperframes: false, blender: false }
    },
    {
      id: 'childrens-day',
      label: "Children's Day highlights film",
      summary: 'Narrated landscape event film with captions and optional music.',
      project: {
        title: "Children's Day Highlights",
        source: 'video',
        purpose: 'event',
        audience: 'parents',
        frame: '16:9',
        captionLang: 'te-en',
        sound: 'speech',
        scenes: [
          'Scene 1 — Opening: children entering with flags',
          'Scene 2 — Welcome speech',
          'Scene 3 — Games and activities',
          'Scene 4 — Cultural performance',
          'Scene 5 — Closing group photo'
        ].join('\n')
      },
      tools: { claudeCode: true, cleanup: true, stabilize: false, canva: true, music: true, hyperframes: false, blender: false }
    }
  ];

  /* Helpers shared by logic and UI. */
  AV.find = function (list, id) {
    return (list || []).find(function (x) { return x.id === id; });
  };
  AV.opt = function (kind, id) {
    return AV.find(AV.options[kind], id) || AV.options[kind][0];
  };
  AV.workflowOf = function (p) {
    return AV.opt('source', p.source).workflow;
  };
  AV.frameOf = function (p) {
    return AV.opt('frame', p.frame);
  };
  AV.hasSpeech = function (p) { return p.sound === 'speech'; };
  AV.sceneList = function (p) {
    return String(p.scenes || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  };
})(typeof window !== 'undefined' ? window : globalThis);
