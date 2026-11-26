/* Deterministic prompt builder. Same state in -> same text out. No dates, no randomness. */
(function (g) {
  const AV = (g.AV = g.AV || {});

  const RULE_STAGES = {
    captions: ['v1', 'v5', 'v7', 'i5', 'i6', 'i7'],
    crops: ['i2', 'i4', 'i6', 'i7', 'v5', 'v7'],
    consent: ['v1', 'v7', 'i1', 'i6', 'i7', 'v8', 'i8']
  };

  AV.normalizeTarget = function (s) { return String(s || '').replace(/\s+/g, ' ').trim(); };

  AV.effectLines = function (state, c) {
    const still = c.mode === 'images';
    return (state.effects || []).map(function (a) {
      const e = AV.find(AV.effects, a.effectId);
      if (!e) return null;
      const target = a.target ? a.target : '(editor to suggest a suitable scene)';
      return { target: target, line: '- ' + target + ': ' + e.name + '. ' + (still ? e.still : e.video) };
    }).filter(Boolean);
  };

  AV.effectsBlock = function (state, c) {
    const lines = AV.effectLines(state, c);
    if (!lines.length) return ['SCENE EFFECTS', '- None assigned. Use straight cuts and gentle moves only. Add effects only where they improve a scene.'];
    return ['SCENE EFFECTS', 'Treat these as references for original designs with cleared assets. Do not copy another creator’s work.']
      .concat(lines.map(function (l) { return l.line; }))
      .concat(lines.some(function (l) { return l.target.indexOf('(editor to suggest') === 0; }) ? ['- Where a scene is not named, suggest the most suitable scene and tell me which one you chose.'] : []);
  };

  AV.projectLines = function (state, c) {
    const p = state.project;
    const tools = [];
    if (c.cleanup) tools.push('speech cleanup (Adobe Enhance Speech)');
    if (c.stab) tools.push('stabilization (Gyroflow)');
    if (c.canva) tools.push('Canva school branding');
    if (c.hf) tools.push('HyperFrames motion graphics');
    if (c.blender) tools.push('Blender 3D');
    return [
      'PROJECT',
      '- Title: ' + c.title,
      '- Source material: ' + c.srcLabel,
      '- Video type: ' + c.purposeLabel + ' (target ' + c.length + ')',
      '- Audience: ' + c.audienceLabel,
      '- Frame: ' + c.frameShort + ', ' + c.W + ' × ' + c.H,
      '- Caption and on-screen text language: ' + c.langName,
      '- Sound: ' + (c.speech ? 'Speech or voice-over' : 'Text only (silent video)'),
      '- Music: ' + (c.music ? 'yes, cleared music only' : 'none'),
      '- Other tools chosen: ' + (tools.length ? tools.join(', ') : 'none')
    ];
  };

  AV.rulesFor = function (stageId, c) {
    const r = [
      'Work only from the files in this folder that I supplied. If you need something that is missing, list what is missing and ask me. Do not invent files, screens, names or facts.',
      'Never change or overwrite my original files. Save new files in Working/. Save test previews in Export/test-preview/, separate from finals.'
    ];
    if (RULE_STAGES.captions.indexOf(stageId) >= 0) {
      r.push('Proofread every ' + c.langName + ' caption and on-screen text. List each word you are unsure of so I can check it.');
    }
    if (RULE_STAGES.crops.indexOf(stageId) >= 0) {
      r.push('Keep crops readable: text and controls must stay legible at phone size, and nothing important may be cut off.');
    }
    if (RULE_STAGES.consent.indexOf(stageId) >= 0) {
      r.push('Consent review: list every person visible. I will check my own permission records. Do not decide permission yourself, and never ask me to upload those records.');
    }
    return r;
  };

  /* Where in the shortest path is this stage? */
  AV.positionOf = function (stageId, state) {
    const path = AV.pathFor(state);
    const i = path.findIndex(function (x) { return x.stage.id === stageId; });
    return { index: i, total: path.length };
  };

  AV.buildStepPrompt = function (stageId, state) {
    const stage = AV.stageById(stageId);
    if (!stage) return '';
    const c = AV.context(state);
    const pos = AV.positionOf(stageId, state);
    const title = stage.title(c);
    const runIn = stage.apps(c).indexOf('Claude Code') >= 0 ? 'Claude Code (open it inside your project folder)' : 'Claude chat or Claude Code';
    const lines = [
      'ABHYASA VIDEO EDITING GUIDE',
      (pos.index >= 0 ? 'STEP ' + (pos.index + 1) + ' OF ' + pos.total : 'OPTIONAL STEP') + ': ' + title,
      'Run this in: ' + runIn,
      ''
    ];
    AV.projectLines(state, c).forEach(function (l) { lines.push(l); });
    lines.push('', 'RULES');
    AV.rulesFor(stageId, c).forEach(function (l) { lines.push('- ' + l); });
    lines.push('', 'TASK');
    stage.task(c).forEach(function (l) { lines.push(l); });
    lines.push('');
    AV.effectsBlock(state, c).forEach(function (l) { lines.push(l); });
    lines.push('', 'WHEN YOU ARE DONE', '- Tell me which files you created, what is missing, and what I should check next. Ask before you assume.');
    return lines.join('\n');
  };

  AV.buildSupporting = function (id, state) {
    const t = AV.find(AV.supporting, id);
    if (!t) return '';
    const c = AV.context(state);
    const r = state.refine || {};
    const lines = ['ABHYASA VIDEO EDITING GUIDE', 'SUPPORTING PROMPT: ' + t.title, 'Run this in: Claude Code (open it inside your project folder)', ''];
    AV.projectLines(state, c).forEach(function (l) { lines.push(l); });
    lines.push('', 'RULES');
    AV.rulesFor('', c).forEach(function (l) { lines.push('- ' + l); });
    lines.push('', 'TASK');
    t.build(c, r).forEach(function (l) { lines.push(l); });
    return lines.join('\n');
  };

  /* ------------------------------ Complete editing brief ------------------------------ */
  function matches(target, scene) {
    const t = AV.normalizeTarget(target).toLowerCase();
    const s = AV.normalizeTarget(scene).toLowerCase();
    if (!t) return false;
    return s === t || s.indexOf(t + ' ') === 0 || s.indexOf(t + ' —') === 0 || s.indexOf(t + ':') === 0;
  }

  AV.buildBrief = function (state) {
    const c = AV.context(state);
    const path = AV.pathFor(state);
    const L = [];
    L.push('ABHYASA VIDEO EDITING BRIEF', '===========================', '');
    AV.projectLines(state, c).forEach(function (l) { L.push(l); });

    L.push('', '1. YOUR ROUTE (shortest reliable path for this project)');
    path.forEach(function (x, i) { L.push((i + 1) + '. ' + x.title + '  [' + x.stage.apps(c).join(', ') + ']'); });
    const skipped = AV.stagesFor(state).filter(function (x) { return !x.applies; });
    if (skipped.length) L.push('Skipped for this project: ' + skipped.map(function (x) { return x.title; }).join('; ') + '.');

    L.push('', '2. WHO DOES WHAT');
    L.push('- Claude Code: inspect files, write ' + (c.mode === 'video' ? 'clips.csv, the contact sheet, the cut list' : 'image-manifest.csv, storyboard.csv, highlight overlays') + (c.speech ? ', run transcription tests' : '') + ', proofread, and prepare the archive.');
    L.push('- DaVinci Resolve: build the timeline, motion, sound mix, captions, preview renders and the final export.');
    if (c.speech) L.push('- whisper.cpp + Subtitle Edit: transcribe and proofread captions.');
    if (c.cleanup) L.push('- Adobe Enhance Speech (browser): clean the voice, after a sample comparison.');
    if (c.music) L.push('- YouTube Audio Library (browser): find music and record its license.');
    if (c.canva) L.push('- Canva for Education (browser): title cards, end card, thumbnail.');
    if (c.stab) L.push('- Gyroflow: steady supported clips only.');
    if (c.hf) L.push('- HyperFrames: reusable intro or motion graphic.');
    if (c.blender) L.push('- Blender: 3D animatic and test frames.');
    L.push('This website does not upload or render media. The work happens in the tools above.');

    L.push('', c.mode === 'video' ? '3. CUT LIST (to be built in Working/cut-list.csv)' : '3. STORYBOARD (to be built in Working/storyboard.csv)');
    const fx = state.effects || [];
    if (c.scenes.length) {
      c.scenes.forEach(function (s, i) {
        L.push((i + 1) + '. ' + s);
        fx.filter(function (a) { return matches(a.target, s); }).forEach(function (a) {
          const e = AV.find(AV.effects, a.effectId);
          if (e) L.push('     Effect: ' + e.name);
        });
      });
    } else {
      L.push('No scene list yet. Propose scenes, using ' + (c.mode === 'video' ? 'a cut list with filenames and source in/out times.' : 'one scene per image with seconds, focal area, text and motion.'));
    }
    L.push('Target length: ' + c.length + '.');
    if (c.mode === 'images' && c.src === 'screenshots') L.push('Screenshot rule: full interface, zoom to the control, highlight it, then hold for reading. Hold = 2 s + 0.5 s per word of text, at least 3 s. Keep visible button names exactly.');
    if (c.mode === 'images' && c.src === 'photos') L.push('Photo rule: strongest photo first, gentle moves, important photos at least 4 s.');
    if (c.mode === 'images' && c.src === 'mixed') L.push('Mixed rule: screenshots for instructions, photos for context, consistent titles, reframe wide screenshots for the chosen frame.');
    if (c.mode === 'video') L.push('Video rule: lead with the best moment. Build a 20 to 30 second preview before the full cut.');

    L.push('', '4. SCENE EFFECTS');
    AV.effectsBlock(state, c).slice(1).forEach(function (l) { L.push(l); });

    L.push('', '5. NARRATION AND CAPTIONS');
    if (c.speech) {
      L.push('- Language: ' + c.langName + '. Speech-to-text is a draft: test one short sample first, then proofread every caption.');
      L.push('- Captions: maximum two lines, away from faces' + (c.vertical ? ', and out of the bottom fifth of the vertical frame' : '') + '. Save as UTF-8 SRT.');
      if (c.mode === 'images') L.push('- Voice-over: write one short block per scene, then record close to the mic.');
    } else {
      L.push('- Silent video. On-screen text cards in ' + c.langName + ', one idea per card, readable at phone size. No transcription, speech cleanup or subtitle editing is needed.');
    }

    L.push('', '6. ASSETS AND LICENSES');
    L.push('- Originals stay untouched in ' + (c.mode === 'video' ? 'Footage/' : 'Images/') + '.');
    if (c.music) L.push('- Music: cleared tracks only. Log source, creator, license, permitted destination and attribution in Working/asset-log.csv.'); else L.push('- Music: none planned.');
    if (c.canva) L.push('- Canva: school branding, title card, end card, thumbnail (check account eligibility).');
    L.push('- Keep signed parent permission records separately from this folder. Check clearance for the intended audience.');

    L.push('', '7. REVIEW CHECKS (before export)');
    AV.previewChecks.filter(function (k) { return (!k.ifSpeech || c.speech) && (!k.ifScreens || c.src === 'screenshots' || c.src === 'mixed'); })
      .forEach(function (k) { L.push('- ' + k.area + ': ' + k.q); });

    L.push('', '8. EXPORT SETTINGS');
    L.push('- Format: MP4, H.264, ' + c.W + ' × ' + c.H + ' (' + c.frameId + '), at the project frame rate.');
    L.push('- Audio: ' + (c.audioOut ? 'AAC. Starting points: about −20 dB for a music bed under speech, about −14 LUFS integrated for the web mix. Judge by ear.' : 'none required.'));
    if (c.speech) L.push('- Subtitles: ' + c.langName + ' UTF-8 SRT (burn in for WhatsApp, separate file for YouTube).');
    L.push('- Test previews go in Export/test-preview/. Watch the final MP4 on a phone.');
    L.push('- Archive: final MP4, exported Resolve project, ' + (c.mode === 'video' ? 'cut list' : 'storyboard and image manifest') + (c.speech ? ', SRT' : '') + (c.music ? ', asset log and credits' : '') + '.');
    return L.join('\n');
  };
})(typeof window !== 'undefined' ? window : globalThis);
