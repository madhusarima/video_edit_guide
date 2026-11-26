/* State, validation and versioned browser storage. No DOM. Storage is injected so tests can fake it. */
(function (g) {
  const AV = (g.AV = g.AV || {});
  AV.STORAGE_KEY = 'abhyasa-video-guide';
  AV.STORAGE_VERSION = 1;

  const SOURCE_IDS = function () { return AV.options.source.map(function (s) { return s.id; }); };

  AV.freshState = function () {
    const progress = {};
    SOURCE_IDS().forEach(function (id) { progress[id] = { done: {}, current: '' }; });
    return {
      project: Object.assign({}, AV.defaults.project),
      tools: Object.assign({}, AV.defaults.tools),
      wizard: { step: 0, returnToSummary: false },
      progress: progress,
      effects: [],
      confirmed: null,
      checks: {},
      promptEdits: {},
      refine: { styleUrl: '', styleNotes: '' },
      ui: { effectsOpen: false, refineOpen: false, showAll: false, toolFilter: 'all' }
    };
  };

  /* ---------- validation helpers ---------- */
  function str(v, max, dflt) { return typeof v === 'string' ? v.slice(0, max) : dflt; }
  function oneOf(v, list, dflt) { return list.indexOf(v) >= 0 ? v : dflt; }
  function bool(v, dflt) { return typeof v === 'boolean' ? v : dflt; }
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

  AV.sanitizeProject = function (raw) {
    const d = AV.defaults.project, o = AV.options;
    const r = isObj(raw) ? raw : {};
    function ids(k) { return o[k].map(function (x) { return x.id; }); }
    return {
      title: str(r.title, 120, d.title),
      source: oneOf(r.source, ids('source'), d.source),
      purpose: oneOf(r.purpose, ids('purpose'), d.purpose),
      audience: oneOf(r.audience, ids('audience'), d.audience),
      frame: oneOf(r.frame, ids('frame'), d.frame),
      captionLang: oneOf(r.captionLang, ids('captionLang'), d.captionLang),
      sound: oneOf(r.sound, ids('sound'), d.sound),
      scenes: str(r.scenes, 4000, '')
    };
  };
  AV.sanitizeTools = function (raw) {
    const d = AV.defaults.tools, r = isObj(raw) ? raw : {}, out = {};
    Object.keys(d).forEach(function (k) { out[k] = bool(r[k], d[k]); });
    return out;
  };
  AV.effectKey = function (effectId, target) {
    return effectId + '|' + AV.normalizeTarget(target).toLowerCase();
  };
  AV.sanitizeEffects = function (raw) {
    const out = [], seen = {};
    (Array.isArray(raw) ? raw : []).slice(0, 300).forEach(function (a) {
      if (!isObj(a) || !AV.find(AV.effects, a.effectId)) return;
      const target = AV.normalizeTarget(str(a.target, 120, ''));
      const k = AV.effectKey(a.effectId, target);
      if (seen[k]) return;
      seen[k] = 1;
      out.push({ id: str(a.id, 40, '') || AV.newId(), effectId: a.effectId, target: target });
    });
    return out;
  };
  let counter = 0;
  AV.newId = function () { counter += 1; return 'a' + Date.now().toString(36) + counter.toString(36); };

  AV.sanitizeState = function (raw) {
    const s = AV.freshState();
    if (!isObj(raw)) return s;
    s.project = AV.sanitizeProject(raw.project);
    s.tools = AV.sanitizeTools(raw.tools);
    const wz = isObj(raw.wizard) ? raw.wizard : {};
    const nq = AV.questions.length;
    s.wizard = { step: Math.min(Math.max(parseInt(wz.step, 10) || 0, 0), nq), returnToSummary: bool(wz.returnToSummary, false) };
    const prog = isObj(raw.progress) ? raw.progress : {};
    SOURCE_IDS().forEach(function (sid) {
      const mode = AV.opt('source', sid).workflow;
      const valid = AV.stages.filter(function (x) { return x.workflow === mode; }).map(function (x) { return x.id; });
      const pr = isObj(prog[sid]) ? prog[sid] : {};
      const done = {};
      if (isObj(pr.done)) Object.keys(pr.done).forEach(function (k) { if (valid.indexOf(k) >= 0 && pr.done[k] === true) done[k] = true; });
      s.progress[sid] = { done: done, current: oneOf(pr.current, valid, '') };
    });
    s.effects = AV.sanitizeEffects(raw.effects);
    if (isObj(raw.confirmed) && isObj(raw.confirmed.project)) {
      const snap = {
        at: str(raw.confirmed.at, 40, ''),
        project: AV.sanitizeProject(raw.confirmed.project),
        tools: AV.sanitizeTools(raw.confirmed.tools),
        effects: AV.sanitizeEffects(raw.confirmed.effects)
      };
      snap.fingerprint = AV.fingerprint(snap);
      s.confirmed = snap;
    }
    if (isObj(raw.checks)) Object.keys(raw.checks).slice(0, 60).forEach(function (k) { if (raw.checks[k] === true && AV.tool(k)) s.checks[k] = true; });
    if (isObj(raw.promptEdits)) Object.keys(raw.promptEdits).slice(0, 60).forEach(function (k) {
      const e = raw.promptEdits[k];
      if (AV.stageById(k) && isObj(e) && typeof e.text === 'string') s.promptEdits[k] = { text: e.text.slice(0, 30000), base: str(e.base, 30000, '') };
    });
    if (isObj(raw.refine)) s.refine = { styleUrl: str(raw.refine.styleUrl, 300, ''), styleNotes: str(raw.refine.styleNotes, 4000, '') };
    if (isObj(raw.ui)) s.ui = {
      effectsOpen: bool(raw.ui.effectsOpen, false), refineOpen: bool(raw.ui.refineOpen, false), showAll: bool(raw.ui.showAll, false),
      toolFilter: oneOf(raw.ui.toolFilter, ['all', 'needed', 'install', 'browser'], 'all')
    };
    return s;
  };

  /* ---------- storage ---------- */
  AV.makeStore = function (adapterFactory) {
    const status = { persistent: true, message: '', recovered: false };
    let memory = null;
    function adapter() {
      try { return adapterFactory ? adapterFactory() : null; } catch (e) { return null; }
    }
    return {
      status: status,
      load: function () {
        const a = adapter();
        if (!a) { status.persistent = false; status.message = 'This browser is not letting the site save. Your work will last until you close this tab.'; return AV.freshState(); }
        try {
          const txt = a.getItem(AV.STORAGE_KEY);
          if (!txt) return AV.freshState();
          const data = JSON.parse(txt);
          if (!isObj(data) || data.version !== AV.STORAGE_VERSION) throw new Error('version');
          return AV.sanitizeState(data.state);
        } catch (e) {
          status.recovered = true;
          status.message = 'Saved data could not be read, so the guide started fresh.';
          return AV.freshState();
        }
      },
      save: function (state) {
        memory = state;
        const a = adapter();
        if (!a) { status.persistent = false; status.message = 'Not saved: this browser blocks storage. Your work lasts until you close this tab.'; return false; }
        try {
          a.setItem(AV.STORAGE_KEY, JSON.stringify({ version: AV.STORAGE_VERSION, state: state }));
          status.persistent = true;
          if (!status.recovered) status.message = '';
          return true;
        } catch (e) {
          status.persistent = false;
          status.message = 'Not saved: the browser refused the write. You can keep working. Copy your prompts before closing.';
          return false;
        }
      },
      clear: function () {
        const a = adapter();
        try { if (a) a.removeItem(AV.STORAGE_KEY); } catch (e) { /* ignore */ }
        memory = null;
      }
    };
  };

  /* ---------- operations ---------- */
  AV.addEffect = function (state, effectId, target) {
    const e = AV.find(AV.effects, effectId);
    if (!e) return { ok: false, reason: 'Choose an effect first.' };
    const t = AV.normalizeTarget(target).slice(0, 120);
    const k = AV.effectKey(effectId, t);
    if (state.effects.some(function (a) { return AV.effectKey(a.effectId, a.target) === k; })) {
      return { ok: false, reason: e.name + ' is already added to ' + (t || 'a scene chosen by the editor') + '.' };
    }
    const a = { id: AV.newId(), effectId: effectId, target: t };
    state.effects.push(a);
    return { ok: true, assignment: a, message: 'Added ' + e.name + ' to ' + (t || 'a scene the editor will suggest') + '.' };
  };
  AV.removeEffect = function (state, id) {
    const i = state.effects.findIndex(function (a) { return a.id === id; });
    if (i < 0) return null;
    return state.effects.splice(i, 1)[0];
  };
  AV.progressOf = function (state) { return state.progress[state.project.source]; };
  AV.setDone = function (state, stageId, done) {
    const pr = AV.progressOf(state);
    if (done) pr.done[stageId] = true; else delete pr.done[stageId];
  };
  AV.loadSample = function (state, sample) {
    state.project = AV.sanitizeProject(sample.project);
    state.tools = AV.sanitizeTools(sample.tools);
    state.effects = [];
    state.promptEdits = {};
    state.wizard = { step: AV.questions.length, returnToSummary: false };
  };
})(typeof window !== 'undefined' ? window : globalThis);
