/* Plan logic: context, shortest path, tools needed, checklist and outputs. No DOM here, so it is unit-testable. */
(function (g) {
  const AV = (g.AV = g.AV || {});

  AV.slug = function (s) {
    const t = String(s || '').trim();
    const out = t.replace(/[^A-Za-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '');
    return out || 'Abhyasa-video';
  };

  /* One flat object with everything the stage templates need. */
  AV.context = function (state) {
    const p = state.project, t = state.tools;
    const src = AV.opt('source', p.source);
    const frame = AV.frameOf(p);
    const purpose = AV.opt('purpose', p.purpose);
    const lang = AV.opt('captionLang', p.captionLang);
    const speech = AV.hasSpeech(p);
    const video = src.workflow === 'video';
    const title = String(p.title || '').trim() || 'Untitled video';
    return {
      p: p, t: t, src: src.id, srcLabel: src.label, mode: src.workflow,
      title: title, folder: AV.slug(title),
      speech: speech, video: video,
      music: !!t.music, cleanup: !!t.cleanup && speech, stab: !!t.stabilize && video,
      canva: !!t.canva, hf: !!t.hyperframes, blender: !!t.blender, claudeCode: !!t.claudeCode,
      vertical: frame.id === '9:16', W: frame.w, H: frame.h,
      frameShort: frame.label, frameId: frame.id, bothFrames: false,
      lang: lang.id, langName: lang.id === 'te-en' ? 'Telugu and English as spoken' : lang.label,
      purposeLabel: purpose.label, length: purpose.length,
      audienceLabel: AV.opt('audience', p.audience).label,
      audioOut: speech || !!t.music,
      scenes: AV.sceneList(p)
    };
  };

  /* --- Shortest path --------------------------------------------------- */
  AV.stagesFor = function (state) {
    const c = AV.context(state);
    return AV.stages.filter(function (s) { return s.workflow === c.mode; }).map(function (s) {
      return { stage: s, applies: !!s.applies(c), title: s.title(c), skip: s.skip || '' };
    });
  };
  AV.pathFor = function (state) {
    return AV.stagesFor(state).filter(function (x) { return x.applies; });
  };
  AV.stageById = function (id) { return AV.find(AV.stages, id); };

  /* --- Which tools does this project need? ------------------------------ */
  AV.toolNeeded = function (id, state) {
    const c = AV.context(state);
    switch (id) {
      case 'resolve': return true;
      case 'claude': return true;
      case 'claudeCode': return c.claudeCode;
      case 'ffmpeg': return c.video || c.speech || c.hf;
      case 'whisper': return c.speech;
      case 'subtitleEdit': return c.speech;
      case 'adobe': return c.cleanup;
      case 'canva': return c.canva;
      case 'music': return c.music;
      case 'gyroflow': return c.stab;
      case 'node': return c.hf;
      case 'hyperframes': return c.hf;
      case 'blender': return c.blender;
      case 'phone': return c.speech;
      default: return false;
    }
  };
  AV.neededTools = function (state) {
    return AV.tools.filter(function (t) { return AV.toolNeeded(t.id, state); });
  };
  /* Stages (applicable ones first) where a tool is used. */
  AV.stagesUsingTool = function (toolId, state) {
    return AV.pathFor(state).filter(function (x) { return (x.stage.tools || []).indexOf(toolId) >= 0; }).map(function (x) { return x.stage; });
  };

  /* --- Confirm Plan checklist ------------------------------------------- */
  /* Why each tool is in the plan, specific to the project. */
  AV.whyNeeded = function (id, c) {
    const w = {
      resolve: 'Standard editing: you assemble cuts, colour, sound, captions and the final export in one timeline.',
      claude: 'Plan the edit and write the storyboard or script from your material.',
      claudeCode: 'Local automation: it inspects your folder and writes the manifest, cut list and overlays.',
      ffmpeg: c.video ? 'Your footage needs proxies, sample frames and audio extracts.' : c.speech ? 'whisper.cpp needs FFmpeg to convert narration to the WAV format it reads.' : 'HyperFrames renders through FFmpeg.',
      whisper: 'Your video has speech, so you need a transcript with timecodes for captions.',
      subtitleEdit: 'Proofread ' + c.langName + ' captions and save a UTF-8 SRT.',
      adobe: 'You chose speech cleanup. Compare a sample before processing the full recording.',
      canva: 'You chose consistent school branding for title cards, end cards and thumbnails.',
      music: 'You chose music. Keep its license and credit.',
      gyroflow: 'You chose to steady shaky footage. Check that your clips have usable motion data.',
      node: 'HyperFrames needs Node.js 22 or newer.',
      hyperframes: 'You chose a reusable motion graphic or intro.',
      blender: 'You chose a 3D shot. Test small before the full render.',
      phone: 'Your video has speech, so record it close with a clip-on mic.'
    };
    return w[id] || '';
  };

  /* Quick, project-specific verification wording (falls back to the tool's own `verify`). */
  AV.verifyFor = function (tool) { return tool.verify; };

  AV.checklist = function (state) {
    const c = AV.context(state);
    const items = [];
    AV.neededTools(state).forEach(function (tool) {
      const group = tool.kind === 'browser' ? 'browser' : 'install';
      items.push({
        id: tool.id, group: group, toolId: tool.id, name: tool.name,
        why: AV.whyNeeded(tool.id, c),
        links: tool.links, setup: tool.setup, verify: AV.verifyFor(tool),
        note: tool.note || '', privacy: tool.privacy || '',
        cost: tool.cost, alternatives: tool.alternatives || [],
        usedIn: AV.stagesUsingTool(tool.id, state).map(function (s) { return { id: s.id, n: s.n, title: s.title(c) }; })
      });
    });
    return { install: items.filter(function (i) { return i.group === 'install'; }), browser: items.filter(function (i) { return i.group === 'browser'; }), outputs: AV.outputs(state) };
  };

  /* --- What you'll have at the end ---------------------------------------- */
  AV.outputs = function (state) {
    const c = AV.context(state);
    const out = [];
    out.push({ id: 'mp4', text: 'One H.264 MP4, ' + c.W + ' × ' + c.H + ' (' + c.frameId + '), at your project frame rate' + (c.audioOut ? ', with AAC audio.' : ', with no narration or music.') });
    out.push({ id: 'resolve', text: 'An editable DaVinci Resolve project, saved and exported.' });
    out.push({ id: 'plan', text: c.mode === 'video' ? 'A timestamped edit plan (cut list) with filenames and in/out times.' : 'A project-specific storyboard and image manifest.' });
    if (c.speech) out.push({ id: 'srt', text: 'A proofread subtitle file (UTF-8 SRT) in ' + c.langName + '.' });
    if (state.project.purpose !== 'social') out.push({ id: 'cards', text: 'Title cards' + (c.canva ? ' in your school branding.' : ' made in Resolve.') });
    if (state.project.purpose === 'event' || state.project.purpose === 'intro' || c.canva) out.push({ id: 'thumb', text: 'A thumbnail image.' });
    if (c.music) out.push({ id: 'credits', text: 'A credits file and an asset and license log.' });
    if (c.hf) out.push({ id: 'hf', text: 'A reusable HyperFrames motion graphic that you can edit and re-render.' });
    if (c.blender) out.push({ id: 'blender', text: 'Rendered 3D frames and a render-time estimate.' });
    if (state.effects && state.effects.length) out.push({ id: 'fx', text: state.effects.length + ' scene effect' + (state.effects.length === 1 ? '' : 's') + ' planned in the editing brief.' });
    out.push({ id: 'note', text: 'This website writes the plan and prompts. The files above are produced in the editing tools, not here.', note: true });
    return out;
  };

  /* --- Fingerprint: a stable string of everything the checklist depends on --- */
  AV.fingerprint = function (state) {
    const p = state.project, t = state.tools;
    const eff = (state.effects || []).map(function (e) { return e.effectId + '@' + e.target.toLowerCase(); }).sort();
    return JSON.stringify({
      title: String(p.title || '').trim(), source: p.source, purpose: p.purpose, audience: p.audience, frame: p.frame,
      captionLang: p.captionLang, sound: p.sound, scenes: AV.sceneList(p),
      tools: Object.keys(t).sort().map(function (k) { return k + ':' + (t[k] ? 1 : 0); }), effects: eff
    });
  };

  /* Human-readable differences between the confirmed snapshot and the current plan. */
  AV.changesSince = function (snapshot, state) {
    const out = [];
    const a = snapshot.project, b = state.project;
    function lab(kind, id) { return AV.opt(kind, id).label; }
    if ((a.title || '').trim() !== (b.title || '').trim()) out.push('Title changed.');
    ['source', 'purpose', 'audience', 'frame', 'captionLang', 'sound'].forEach(function (k) {
      if (a[k] !== b[k]) out.push(AV.fieldNames[k] + ': ' + lab(k, a[k]) + ' → ' + lab(k, b[k]));
    });
    Object.keys(state.tools).forEach(function (k) {
      if (!!snapshot.tools[k] !== !!state.tools[k]) out.push((AV.toolOptionNames[k] || k) + ' turned ' + (state.tools[k] ? 'on' : 'off') + '.');
    });
    const ea = snapshot.effects.map(function (e) { return e.effectId + '@' + e.target; }).sort().join('|');
    const eb = state.effects.map(function (e) { return e.effectId + '@' + e.target; }).sort().join('|');
    if (ea !== eb) out.push('Scene effects changed.');
    if (!out.length && AV.fingerprint(snapshot) !== AV.fingerprint(state)) out.push('Scene list changed.');
    return out;
  };

  AV.fieldNames = { source: 'Source material', purpose: 'Video type', audience: 'Audience', frame: 'Frame', captionLang: 'Caption language', sound: 'Sound' };
  AV.toolOptionNames = { claudeCode: 'Claude Code', cleanup: 'Speech cleanup', stabilize: 'Stabilization', canva: 'Canva branding', music: 'Music', hyperframes: 'HyperFrames', blender: 'Blender 3D' };

  AV.makeSnapshot = function (state, now) {
    return {
      at: now || new Date().toISOString(),
      project: JSON.parse(JSON.stringify(state.project)),
      tools: JSON.parse(JSON.stringify(state.tools)),
      effects: JSON.parse(JSON.stringify(state.effects)),
      fingerprint: AV.fingerprint(state)
    };
  };
  AV.isStale = function (state) {
    return !!state.confirmed && state.confirmed.fingerprint !== AV.fingerprint(state);
  };
})(typeof window !== 'undefined' ? window : globalThis);
