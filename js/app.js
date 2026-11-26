/* UI: renders the four views from state. Everything user-typed is inserted as text, never as HTML. */
(function () {
  'use strict';
  const AV = window.AV;
  const store = AV.makeStore(function () { return window.localStorage; });
  let state = store.load();

  const root = document.getElementById('app');
  const live = document.getElementById('live');
  let selectedEffect = AV.effects[0].id;
  let fxMessage = null;          // {text, ok}
  let editingPrompt = null;      // stage id whose prompt is editable right now
  const registry = new Map();    // prompt box id -> {ta, build, stageId}

  /* ------------------------------------------------------------ helpers */
  function h(tag, props) {
    const e = document.createElement(tag);
    let deferredValue;
    if (props) {
      Object.keys(props).forEach(function (k) {
        const v = props[k];
        if (v == null || v === false) return;
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'value') deferredValue = v;
        else if (k === 'checked' || k === 'readOnly' || k === 'selected') e[k] = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v === true ? '' : v);
      });
    }
    const kids = Array.prototype.slice.call(arguments, 2);
    (function add(list) {
      list.forEach(function (k) {
        if (k == null || k === false) return;
        if (Array.isArray(k)) return add(k);
        e.append(k.nodeType ? k : document.createTextNode(String(k)));
      });
    })(kids);
    if (deferredValue !== undefined) e.value = deferredValue;
    return e;
  }
  function ext(label, url, cls) {
    return h('a', { class: 'ext ' + (cls || ''), href: url, target: '_blank', rel: 'noopener noreferrer' }, label, h('span', { class: 'sr-only', text: ' (opens in a new tab)' }));
  }
  function announce(msg) {
    live.textContent = '';
    setTimeout(function () { live.textContent = msg; }, 30);
  }
  function persist() {
    store.save(state);
    const s = document.getElementById('save-status');
    s.textContent = store.status.message || '';
  }
  let skipHashRender = null;
  function go(hash) {
    if (location.hash !== hash) { skipHashRender = hash; location.hash = hash; }
    render({ navigated: true });
  }
  function fmtDate(iso) {
    try { return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; }
  }

  /* Copy with a visible fallback: select the text and tell the user to press Ctrl+C. */
  async function copyText(text, node) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return { ok: true }; }
    } catch (e) { /* fall through */ }
    try {
      if (node && node.select) { node.focus(); node.select(); node.setSelectionRange(0, text.length); if (document.execCommand && document.execCommand('copy')) return { ok: true }; }
    } catch (e) { /* fall through */ }
    try {
      if (node) {
        if (node.select) { node.focus(); node.select(); }
        else { const r = document.createRange(); r.selectNodeContents(node); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); }
      }
    } catch (e) { /* ignore */ }
    return { ok: false };
  }
  const MANUAL = 'Copy did not work in this browser. The text is selected. Press Ctrl+C to copy it, then paste it where the step says.';

  /* ------------------------------------------------------------ routing */
  function currentRoute() {
    const raw = location.hash.replace(/^#\/?/, '');
    const parts = raw.split('/');
    let view = parts[0];
    if (['project', 'guide', 'confirm', 'tools'].indexOf(view) < 0) view = state.wizard.step >= AV.questions.length ? 'guide' : 'project';
    return { view: view, arg: parts[1] || '' };
  }
  const TITLES = { project: 'Your project', guide: 'Guided workflow', confirm: 'Confirm your plan', tools: 'Tools & Setup' };

  function render(opts) {
    opts = opts || {};
    const active = document.activeElement;
    const focusKey = active && active.getAttribute ? active.getAttribute('data-key') : null;
    const y = window.scrollY;
    registry.clear();
    const r = currentRoute();
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === r.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    let node;
    if (r.view === 'project') node = viewProject();
    else if (r.view === 'guide') node = viewGuide(r.arg);
    else if (r.view === 'confirm') node = viewConfirm();
    else node = viewTools();
    root.replaceChildren(node);
    document.title = TITLES[r.view] + ' · Abhyasa Video Editing Guide';
    renderHeaderProgress();
    document.getElementById('save-status').textContent = store.status.message || '';
    if (opts.navigated) {
      window.scrollTo(0, 0);
      const m = document.getElementById('main');
      m.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, y);
      if (focusKey) {
        const t = root.querySelector('[data-key="' + focusKey.replace(/"/g, '\\"') + '"]');
        if (t) t.focus({ preventScroll: true });
      }
    }
  }
  window.addEventListener('hashchange', function () {
    if (location.hash === '#main') { document.getElementById('main').focus(); return; }
    if (skipHashRender === location.hash) { skipHashRender = null; return; }
    skipHashRender = null;
    render({ navigated: true });
  });

  function renderHeaderProgress() {
    const box = document.getElementById('header-progress');
    const path = AV.pathFor(state);
    const done = path.filter(function (x) { return AV.progressOf(state).done[x.stage.id]; }).length;
    box.replaceChildren(
      h('span', { text: AV.opt('source', state.project.source).label + ': ' + done + ' of ' + path.length + ' steps done' }),
      h('progress', { max: path.length, value: done, 'aria-label': 'Steps completed' })
    );
  }

  /* ------------------------------------------------------------ prompt box */
  function refreshPrompts() {
    registry.forEach(function (rec) {
      if (rec.stageId && editingPrompt === rec.stageId) return;
      const gen = rec.build();
      const edit = rec.stageId ? state.promptEdits[rec.stageId] : null;
      rec.ta.value = edit ? edit.text : gen;
    });
  }

  function promptBox(o) {
    const id = o.id;
    const gen = o.build();
    const edited = o.stageId ? state.promptEdits[o.stageId] : null;
    const isEditing = !!o.stageId && editingPrompt === o.stageId;
    const status = h('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
    const ta = h('textarea', {
      id: id, readOnly: !isEditing, 'data-testid': o.testid || 'prompt-text', 'aria-label': o.label, rows: o.rows || 16, spellcheck: 'false',
      oninput: function () {
        if (!o.stageId) return;
        const g = o.build();
        if (ta.value === g) delete state.promptEdits[o.stageId]; else state.promptEdits[o.stageId] = { text: ta.value, base: g };
        persist();
      }
    });
    ta.value = edited ? edited.text : gen;
    registry.set(id, { ta: ta, build: o.build, stageId: o.stageId });
    const stale = edited && edited.base !== gen;

    const copyBtn = h('button', {
      type: 'button', class: 'btn', 'data-key': 'copy-' + id, 'data-testid': 'copy-prompt',
      onclick: async function () {
        const res = await copyText(ta.value, ta);
        status.className = 'status ' + (res.ok ? 'ok' : 'err');
        status.textContent = res.ok ? 'Copied. Now paste it where the step says.' : MANUAL;
        announce(status.textContent);
      }
    }, o.copyLabel || 'Copy prompt');

    const row = h('div', { class: 'btn-row' }, copyBtn);
    if (o.stageId) {
      row.append.apply(row, [
        h('button', {
          type: 'button', class: 'btn secondary', 'data-key': 'edit-' + id,
          onclick: function () { editingPrompt = isEditing ? null : o.stageId; render(); if (!isEditing) setTimeout(function () { const t = document.getElementById(id); if (t) t.focus(); }, 0); }
        }, isEditing ? 'Done editing' : 'Edit this prompt'),
        edited ? h('button', { type: 'button', class: 'btn secondary', onclick: function () { delete state.promptEdits[o.stageId]; editingPrompt = null; persist(); render(); announce('Prompt reset to the generated text.'); } }, 'Reset to generated text') : null,
        h('a', { class: 'btn secondary', href: '#confirm', 'data-testid': 'confirm-link' }, 'Confirm your plan')
      ].filter(Boolean));
    }
    return h('div', { class: 'prompt' },
      h('label', { class: 'label', for: id, text: o.label }),
      o.help ? h('p', { class: 'small muted', text: o.help }) : null,
      edited ? h('p', null, h('span', { class: 'chip amber', text: 'Edited by you' })) : null,
      stale ? h('p', { class: 'alert' }, 'Your project changed after you edited this prompt. Your edits are kept. Choose “Reset to generated text” to use the updated prompt.') : null,
      ta, row, status);
  }

  /* ------------------------------------------------------------ shared UI parts */
  function codeBlock(text) {
    const code = h('code', { text: text });
    const note = h('span', { class: 'sr-only', role: 'status' });
    const btn = h('button', {
      type: 'button', class: 'btn secondary small copy',
      onclick: async function () {
        const res = await copyText(text, code);
        note.textContent = res.ok ? 'Copied' : MANUAL;
        btn.textContent = res.ok ? 'Copied' : 'Select + Ctrl+C';
        setTimeout(function () { btn.textContent = 'Copy'; }, 2500);
        announce(note.textContent);
      }
    }, 'Copy');
    return h('div', { class: 'codeblock' }, code, btn, note);
  }
  function costChip(tool) {
    const t = tool.cost.type;
    const cls = t === 'free' ? 'ok' : t === 'budget' ? 'grey' : 'amber';
    return h('span', { class: 'chip ' + cls, text: tool.cost.label });
  }

  function toolBody(tool, c, opts) {
    opts = opts || {};
    const on = !!state.checks[tool.id];
    const parts = [];
    if (opts.why !== false) parts.push(h('p', { class: 'why' }, h('strong', { text: 'Why: ' }), AV.whyNeeded(tool.id, c) || tool.why));
    parts.push(h('p', { class: 'small muted', text: tool.job }));
    parts.push(h('p', { class: 'small' }, h('strong', { text: 'Cost: ' }), tool.cost.label + '. ' + tool.cost.note));
    if (tool.links.length) parts.push(h('div', { class: 'btn-row' }, tool.links.map(function (l) { return ext(l.label, l.url, 'btn secondary small'); })));
    parts.push(h('h4', { text: tool.kind === 'browser' ? 'How to open it' : tool.kind === 'device' ? 'How to set it up' : 'How to install or open it' }));
    parts.push(h('ol', null, tool.setup.map(function (s) {
      return h('li', { text: s });
    })));
    if (tool.note) parts.push(h('p', { class: 'small', text: tool.note }));
    if (tool.privacy) parts.push(h('p', { class: 'small' }, h('strong', { text: 'Privacy: ' }), tool.privacy));
    parts.push(h('div', { class: 'verify' }, h('strong', { text: 'Quick check: ' }), tool.verify));
    if (tool.alternatives && tool.alternatives.length) {
      parts.push(h('details', { class: 'plain' }, h('summary', { text: 'Use an alternative' }),
        h('ul', null, tool.alternatives.map(function (a) { return h('li', null, h('strong', { text: a.name + ': ' }), a.note + ' ', a.url ? ext('Official page', a.url) : null); }))));
    }
    parts.push(h('label', { class: 'check' },
      h('input', { type: 'checkbox', checked: on, 'data-key': 'have-' + tool.id + (opts.keySuffix || ''), onchange: function (e) { if (e.target.checked) state.checks[tool.id] = true; else delete state.checks[tool.id]; persist(); render(); announce(tool.name + (e.target.checked ? ' marked as ready.' : ' marked as not ready yet.')); } }),
      h('span', null, 'I already have it and the quick check works')));
    return parts;
  }

  function stagePath(stage, c) { return '#guide/' + stage.id; }

  /* ------------------------------------------------------------ view: project */
  function viewProject() {
    const nq = AV.questions.length;
    const step = state.wizard.step;
    const c = AV.context(state);
    const box = h('div');
    box.append(h('div', { class: 'hero' },
      h('h1', { text: 'Start a video project' }),
      h('p', { text: 'Answer a few questions. The guide then builds the shortest reliable route from your footage, screenshots or photos to a reviewed, export-ready video. You can go back and change any answer. Your work is saved in this browser.' })));

    box.append(h('section', { class: 'card tint', 'aria-labelledby': 'samples-h' },
      h('h2', { id: 'samples-h', text: 'Try a sample project' }),
      h('p', { class: 'small muted', text: 'Loading a sample replaces your project answers, scene list and effect assignments. Your step progress for each source type is kept.' }),
      h('div', { class: 'samples' }, AV.samples.map(function (s) {
        return h('div', { class: 'sample' },
          h('h3', { text: s.label }), h('p', { class: 'small', text: s.summary }),
          h('button', { type: 'button', class: 'btn accent small', 'data-key': 'sample-' + s.id, 'data-testid': 'sample-' + s.id,
            onclick: function () { AV.loadSample(state, s); persist(); go('#project'); announce('Loaded sample: ' + s.label); } }, 'Use this sample'));
      }))));

    box.append(h('div', { class: 'card' },
      h('div', { class: 'field' },
        h('label', { for: 'title', text: 'Video title' }),
        h('input', { type: 'text', id: 'title', maxlength: 120, value: state.project.title, 'data-testid': 'title',
          oninput: function (e) { state.project.title = e.target.value; persist(); },
          onchange: function () { render(); } }),
        h('span', { class: 'small muted', text: 'Shown as “Untitled video” if left blank. Used for folder and file names.' }))));

    if (step < nq) box.append(questionCard(AV.questions[step], step, nq));
    else box.append(summaryCard(c));

    box.append(routePreview(c, step >= nq));
    return box;
  }

  function answersChips(upTo) {
    const chips = [];
    AV.questions.slice(0, upTo).forEach(function (q, i) {
      if (!q.field) return;
      chips.push(h('button', { type: 'button', class: 'chip', 'data-key': 'chip-' + q.id, onclick: function () { state.wizard.step = i; state.wizard.returnToSummary = false; persist(); render(); } },
        AV.opt(q.field, state.project[q.field]).label + ' ✎'));
    });
    return chips.length ? h('div', { class: 'chip-row', role: 'group', 'aria-label': 'Your answers so far. Select one to change it.' }, chips) : null;
  }

  function questionCard(q, i, nq) {
    const back = state.wizard.returnToSummary;
    const body = h('div', { class: 'card' });
    body.append(h('p', { class: 'q-meta', text: 'Question ' + (i + 1) + ' of ' + nq }));
    if (!back) { const ch = answersChips(i); if (ch) body.append(ch); }
    if (q.id === 'extras') body.append(extrasBody(q));
    else {
      const list = AV.options[q.field];
      const fs = h('fieldset', null, h('legend', { id: 'q-' + q.id, text: q.title }), h('p', { class: 'muted', text: q.why }));
      const grid = h('div', { class: 'choices', role: 'radiogroup', 'aria-labelledby': 'q-' + q.id });
      list.forEach(function (o) {
        grid.append(h('label', { class: 'choice' },
          h('input', { type: 'radio', name: 'q-' + q.id, value: o.id, checked: state.project[q.field] === o.id, 'data-key': 'q-' + q.field + '-' + o.id,
            onchange: function () { state.project[q.field] = o.id; persist(); render(); announce(o.label + ' selected.'); } }),
          o.icon ? h('span', { class: 'icon', 'aria-hidden': 'true', text: o.icon }) : null,
          h('span', { class: 'choice-body' }, h('strong', { text: o.label }), h('small', { text: o.hint || '' }))));
      });
      fs.append(grid);
      body.append(fs);
    }
    const nav = h('div', { class: 'btn-row' });
    if (i > 0 || back) nav.append(h('button', { type: 'button', class: 'btn secondary', 'data-key': 'q-back', onclick: function () { state.wizard.step = back ? nq : i - 1; state.wizard.returnToSummary = false; persist(); render(); } }, back ? 'Back to my answers' : 'Back'));
    nav.append(h('button', { type: 'button', class: 'btn', 'data-key': 'q-next', 'data-testid': 'q-next', onclick: function () {
      state.wizard.step = back ? nq : i + 1; state.wizard.returnToSummary = false; persist(); render(); window.scrollTo(0, 0);
    } }, i === nq - 1 || back ? 'Done, show my route' : 'Done, continue'));
    body.append(nav);
    return body;
  }

  function extrasBody(q) {
    const c = AV.context(state);
    const opts = [
      { k: 'music', t: 'Add background music', d: 'Adds a step to find cleared music and keep its license. Skip it if you want a simple edit.', show: true },
      { k: 'cleanup', t: 'Clean up the voice with Adobe Enhance Speech', d: 'Browser service. Only for videos with speech.', show: c.speech },
      { k: 'stabilize', t: 'Steady shaky footage with Gyroflow', d: 'Only for recorded footage, and only if your camera saved motion data.', show: c.video },
      { k: 'canva', t: 'Use Canva for school branding', d: 'Title cards, end card and thumbnail. Free for eligible teachers.', show: true },
      { k: 'claudeCode', t: 'Run prompts in Claude Code on this computer', d: 'Untick to use Claude chat only and do local steps by hand.', show: true }
    ].filter(function (o) { return o.show; });
    const fs = h('fieldset', null, h('legend', { id: 'q-extras', text: q.title }), h('p', { class: 'muted', text: q.why }));
    const list = h('div', { class: 'checks' });
    opts.forEach(function (o) {
      list.append(h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: !!state.tools[o.k], 'data-key': 'x-' + o.k, 'data-testid': 'extra-' + o.k, onchange: function (e) { state.tools[o.k] = e.target.checked; persist(); render(); } }),
        h('span', null, h('strong', { text: o.t }), h('small', { text: o.d }))));
    });
    fs.append(list, h('p', { class: 'small muted', text: 'Motion graphics (HyperFrames) and 3D (Blender) are under “Refine this edit” in the guide, so they stay out of your way.' }));
    return fs;
  }

  function summaryCard(c) {
    const card = h('div', { class: 'card' });
    card.append(h('h2', { text: 'Your answers' }));
    const dl = h('dl', { class: 'answers' });
    AV.questions.forEach(function (q, i) {
      if (!q.field) return;
      dl.append(h('dt', { text: AV.fieldNames[q.field] }), h('dd', { text: AV.opt(q.field, state.project[q.field]).label }),
        h('button', { type: 'button', class: 'btn secondary small', 'data-key': 'change-' + q.id, 'aria-label': 'Change ' + AV.fieldNames[q.field],
          onclick: function () { state.wizard.step = i; state.wizard.returnToSummary = true; persist(); render(); } }, 'Change'));
    });
    const ex = AV.questions.length - 1;
    const extras = Object.keys(AV.toolOptionNames).filter(function (k) { return state.tools[k] && !(k === 'cleanup' && !c.speech) && !(k === 'stabilize' && !c.video); }).map(function (k) { return AV.toolOptionNames[k]; });
    dl.append(h('dt', { text: 'Extras' }), h('dd', { text: extras.length ? extras.join(', ') : 'None' }),
      h('button', { type: 'button', class: 'btn secondary small', 'data-key': 'change-extras', 'aria-label': 'Change extras', onclick: function () { state.wizard.step = ex; state.wizard.returnToSummary = true; persist(); render(); } }, 'Change'));
    card.append(dl);
    card.append(h('h3', { text: 'Your scenes (optional)' }),
      h('p', { class: 'small muted', text: 'One scene per line. They appear in your storyboard prompt and in the scene list for effects. Leave blank and Claude will propose scenes.' }),
      sceneEditor('project'));
    const path = AV.pathFor(state);
    const firstUndone = (path.find(function (x) { return !AV.progressOf(state).done[x.stage.id]; }) || path[0]).stage;
    card.append(h('div', { class: 'btn-row' },
      h('a', { class: 'btn', href: '#guide/' + firstUndone.id, 'data-testid': 'start-guide' }, AV.progressOf(state).done[path[0].stage.id] ? 'Continue the guided workflow' : 'Start the guided workflow'),
      h('a', { class: 'btn secondary', href: '#tools' }, 'See tools and setup')));
    return card;
  }

  function sceneEditor(suffix) {
    const ta = h('textarea', { id: 'scenes-' + suffix, rows: 6, 'data-testid': 'scenes', 'aria-label': 'Scene list, one scene per line', placeholder: 'Scene 1 — Opening screen\nScene 2 — Pre-book button\nScene 3 — Confirmation',
      oninput: function () { state.project.scenes = ta.value; persist(); refreshPrompts(); refreshDatalist(); } });
    ta.value = state.project.scenes;
    return ta;
  }
  function refreshDatalist() {
    const dl = document.getElementById('fx-scenes');
    if (!dl) return;
    dl.replaceChildren.apply(dl, AV.sceneList(state.project).map(function (s) { return h('option', { value: s }); }));
  }

  function routePreview(c, final) {
    const path = AV.pathFor(state);
    const all = AV.stagesFor(state);
    const skipped = all.filter(function (x) { return !x.applies; });
    const need = AV.neededTools(state).filter(function (t) { return !t.hidden || AV.toolNeeded(t.id, state); });
    return h('section', { class: 'card', 'aria-labelledby': 'route-h' },
      h('h2', { id: 'route-h', text: 'Your shortest route' + (final ? '' : ' so far') }),
      h('p', { class: 'small muted' }, path.length + ' steps for “' + c.srcLabel + '”, ' + c.frameId + ', ' + c.langName + ', ' + (c.speech ? 'with speech' : 'text only') + '.'),
      h('ol', { class: 'route', 'data-testid': 'route' }, path.map(function (x) { return h('li', null, h('a', { href: stagePath(x.stage), text: x.title })); })),
      skipped.length ? h('p', { class: 'small muted' }, 'Skipped for this project: ' + skipped.map(function (x) { return x.title; }).join('; ') + '. You can still open any step from the guide.') : null,
      h('p', { class: 'small' }, h('strong', { text: 'Tools you will need: ' }), need.map(function (t) { return t.name; }).join(', ') + '.'));
  }

  /* ------------------------------------------------------------ view: guide */
  function viewGuide(arg) {
    const c = AV.context(state);
    const all = AV.stagesFor(state);
    const path = all.filter(function (x) { return x.applies; });
    const pr = AV.progressOf(state);
    let stageId = all.some(function (x) { return x.stage.id === arg; }) ? arg : '';
    if (!stageId && all.some(function (x) { return x.stage.id === pr.current; })) stageId = pr.current;
    if (!stageId) stageId = (path.find(function (x) { return !pr.done[x.stage.id]; }) || path[0]).stage.id;
    if (pr.current !== stageId) { pr.current = stageId; persist(); }
    const cur = all.find(function (x) { return x.stage.id === stageId; });
    const stage = cur.stage;

    const box = h('div');
    box.append(h('div', { class: 'hero' },
      h('h1', { text: 'Guided workflow' }),
      h('p', { text: c.title + ' · ' + c.srcLabel + ' · ' + c.frameId + ' · ' + (c.speech ? 'speech' : 'text only') })));

    // stepper
    const list = state.ui.showAll ? all : path;
    const stepper = h('ol', { class: 'stepper', 'aria-label': 'Steps' });
    list.forEach(function (x) {
      const idxInPath = path.indexOf(x);
      const done = !!pr.done[x.stage.id];
      const label = x.applies ? String(idxInPath + 1) : '–';
      stepper.append(h('li', { class: (done ? 'done ' : '') + (x.applies ? '' : 'skipped') },
        h('a', { href: stagePath(x.stage), 'aria-current': x.stage.id === stageId ? 'step' : null, 'data-key': 'st-' + x.stage.id },
          h('span', { class: 'num', 'aria-hidden': 'true', text: done ? '✓' : label }), x.title,
          done ? h('span', { class: 'sr-only', text: ' (done)' }) : null, x.applies ? null : h('span', { class: 'sr-only', text: ' (not needed for your project)' }))));
    });
    box.append(stepper, h('p', { class: 'small' },
      h('button', { type: 'button', class: 'link-btn', 'data-key': 'toggle-all', 'aria-pressed': String(!!state.ui.showAll), onclick: function () { state.ui.showAll = !state.ui.showAll; persist(); render(); } },
        state.ui.showAll ? 'Show only my shortest route' : 'Show all ' + all.length + ' steps, including skipped ones')));

    const layout = h('div', { class: 'guide-layout' });
    layout.append(stageCard(stage, cur, c, all, path, pr));
    layout.append(h('aside', { class: 'fx-aside', 'aria-label': 'Effects Library' }, effectsPanel(c)));
    box.append(layout);
    box.append(refinePanel(c));
    return box;
  }

  function nextApplicable(all, stage) {
    const i = all.findIndex(function (x) { return x.stage.id === stage.id; });
    for (let j = i + 1; j < all.length; j++) if (all[j].applies) return all[j].stage;
    return null;
  }
  function prevApplicable(all, stage) {
    const i = all.findIndex(function (x) { return x.stage.id === stage.id; });
    for (let j = i - 1; j >= 0; j--) if (all[j].applies) return all[j].stage;
    return null;
  }

  function stageCard(stage, cur, c, all, path, pr) {
    const idx = path.findIndex(function (x) { return x.stage.id === stage.id; });
    const done = !!pr.done[stage.id];
    const next = nextApplicable(all, stage);
    const prev = prevApplicable(all, stage);
    const isLast = idx === path.length - 1 || (idx < 0 && !next);
    const card = h('article', { class: 'card step-card', 'aria-labelledby': 'step-h' });

    card.append(h('div', { class: 'step-head' },
      h('p', { class: 'kicker', text: idx >= 0 ? 'Step ' + (idx + 1) + ' of ' + path.length : 'Optional step (not on your shortest route)' }),
      h('h2', { id: 'step-h', text: stage.title(c) }),
      idx < 0 ? h('p', { class: 'alert' }, 'Skipped for your project: ' + cur.skip + ' You can still do this step if you want it.') : null,
      h('p', { class: 'goal', text: stage.goal(c) }),
      h('p', { class: 'small' }, h('strong', { text: 'Where you work: ' }), stage.apps(c).join(' · ')),
      done ? h('p', null, h('span', { class: 'chip ok', text: '✓ Marked complete' })) : null));

    card.append(h('h3', { text: 'What to do' }));
    const ol = h('ol', { class: 'steps' });
    stage.steps(c).forEach(function (s) {
      ol.append(h('li', null, h('span', { class: 'app-badge', 'data-app': s.app, text: s.app }), s.t, s.code ? codeBlock(s.code) : null));
    });
    card.append(ol);

    if (stage.id === 'v2' || stage.id === 'i2') {
      card.append(h('h3', { text: 'Your scenes (optional)' }), h('p', { class: 'small muted', text: 'One scene per line. They go into the prompt and the Effects Library scene list.' }), sceneEditor('stage'));
    }

    // tools
    const toolIds = (stage.tools || []).filter(function (id) { return AV.toolNeeded(id, state); });
    if (toolIds.length) {
      card.append(h('h3', { text: 'Tools for this step' }));
      toolIds.forEach(function (id) {
        const t = AV.tool(id);
        card.append(h('details', { class: 'tool-mini' },
          h('summary', null, t.name, costChip(t), state.checks[id] ? h('span', { class: 'chip ok', text: '✓ I have it' }) : h('span', { class: 'chip grey', text: t.kind === 'browser' ? 'Browser' : t.kind === 'device' ? 'Device' : 'Windows install' })),
          h('div', { class: 'body' }, toolBody(t, c, { keySuffix: '-s' }))));
      });
    }

    card.append(h('h3', { text: 'Copy this prompt' }),
      h('p', { class: 'small muted', text: 'Paste it into ' + (stage.apps(c).indexOf('Claude Code') >= 0 ? 'Claude Code' : 'Claude') + '. It changes when you change your project or effects.' }),
      promptBox({ id: 'prompt-' + stage.id, label: 'Prompt for ' + stage.title(c), stageId: stage.id, build: function () { return AV.buildStepPrompt(stage.id, state); } }));

    card.append(h('h3', { text: 'How you will know it worked' }), h('ul', { class: 'worked' }, stage.worked(c).map(function (w) { return h('li', { text: w }); })));

    if (stage.preview) {
      const rows = AV.previewChecks.filter(function (k) { return (!k.ifSpeech || c.speech) && (!k.ifScreens || c.src === 'screenshots' || c.src === 'mixed'); });
      card.append(h('h3', { text: 'Check each one and fix what fails' }),
        h('div', { class: 'table-wrap' }, h('table', { class: 'fix' },
          h('thead', null, h('tr', null, h('th', { scope: 'col', text: 'Check' }), h('th', { scope: 'col', text: 'Question' }), h('th', { scope: 'col', text: 'If it fails' }), h('th', { scope: 'col', text: 'How to fix it' }))),
          h('tbody', null, rows.map(function (k) { return h('tr', null, h('th', { scope: 'row', text: k.area }), h('td', { text: k.q }), h('td', { text: k.problem }), h('td', { text: k.fix })); })))));
    }

    // navigation
    const left = h('div', { class: 'group' });
    if (prev) left.append(h('a', { class: 'btn secondary', href: stagePath(prev), 'data-key': 'prev' }, '← Previous step'));
    const right = h('div', { class: 'group' });
    right.append(h('button', { type: 'button', class: 'btn secondary', 'data-key': 'toggle-done', 'data-testid': 'toggle-done', onclick: function () {
      AV.setDone(state, stage.id, !done); persist(); render(); announce(done ? 'Marked incomplete.' : 'Marked complete.');
    } }, done ? 'Mark incomplete' : 'Mark complete'));
    if (next) right.append(h('a', { class: 'btn secondary', href: stagePath(next), 'data-testid': 'next-step' }, 'Next step →'));
    right.append(h('button', { type: 'button', class: 'btn', 'data-key': 'done-continue', 'data-testid': 'done-continue', onclick: function () {
      AV.setDone(state, stage.id, true); persist(); announce('Step marked complete.');
      if (next) go('#guide/' + next.id); else go('#confirm');
    } }, next ? 'Done, continue' : 'Done, review the plan'));
    card.append(h('div', { class: 'nav-bar' }, left, right));

    if (isLast) {
      card.append(h('section', { class: 'card final', 'aria-labelledby': 'final-h' },
        h('h3', { id: 'final-h', text: 'Ready to lock in your plan?' }),
        h('p', { text: 'Confirming shows exactly what to install or open, and what you will have at the end. You do not need to finish every step first. You can change the project later and reconfirm.' }),
        h('div', { class: 'btn-row' },
          h('button', { type: 'button', class: 'btn accent', 'data-testid': 'confirm-btn', 'data-key': 'confirm-final', onclick: function () { confirmPlan(); } }, 'Confirm plan & show setup')),
        h('h3', { text: 'Complete editing brief' }),
        h('p', { class: 'small muted', text: 'One document with route, scenes, effects, narration, assets, review checks and export settings. Paste it into Claude Code to start, or keep it as your plan.' }),
        promptBox({ id: 'brief-guide', label: 'Complete editing brief', copyLabel: 'Copy complete editing brief', testid: 'brief-text', rows: 14, build: function () { return AV.buildBrief(state); } })));
    }
    return card;
  }

  function confirmPlan() {
    state.confirmed = AV.makeSnapshot(state);
    persist();
    announce('Plan confirmed. Your setup checklist is ready.');
    go('#confirm');
  }

  /* ------------------------------------------------------------ Effects Library */
  function effectsPanel(c) {
    const still = c.mode === 'images';
    const status = h('p', { class: 'fx-status' + (fxMessage ? (fxMessage.ok ? ' ok' : ' err') : ''), role: 'status', 'data-testid': 'fx-status', text: fxMessage ? fxMessage.text : '' });
    fxMessage = null;
    const sel = h('select', { id: 'fx-select', 'data-testid': 'effect-select', value: selectedEffect, onchange: function (e) { selectedEffect = e.target.value; markSelected(); } },
      AV.effects.map(function (e) { return h('option', { value: e.id, text: e.name }); }));
    const target = h('input', { type: 'text', id: 'fx-target', list: 'fx-scenes', maxlength: 120, autocomplete: 'off', 'data-testid': 'effect-target', placeholder: 'e.g. Scene 2 — Pre-book button' });
    const dl = h('datalist', { id: 'fx-scenes' }, AV.sceneList(state.project).map(function (s) { return h('option', { value: s }); }));
    function markSelected() {
      document.querySelectorAll('.fx-card').forEach(function (n) { n.setAttribute('data-selected', String(n.getAttribute('data-id') === selectedEffect)); });
      sel.value = selectedEffect;
    }
    function add() {
      const res = AV.addEffect(state, sel.value, target.value);
      if (!res.ok) { status.className = 'fx-status err'; status.textContent = res.reason; announce(res.reason); return; }
      fxMessage = { ok: true, text: res.message + ' The prompt has been updated.' };
      persist(); announce(res.message); render();
    }
    target.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } });

    const assigned = h('ul', { class: 'assigned', 'data-testid': 'assigned', 'aria-label': 'Effects added to scenes' });
    state.effects.forEach(function (a) {
      const e = AV.find(AV.effects, a.effectId);
      assigned.append(h('li', null,
        h('span', null, h('strong', { text: e.name }), ' → ' + (a.target || 'editor will suggest a scene')),
        h('button', { type: 'button', class: 'btn danger small', 'data-key': 'rm-' + a.id, 'aria-label': 'Remove ' + e.name + ' from ' + (a.target || 'suggested scene'),
          onclick: function () { AV.removeEffect(state, a.id); fxMessage = { ok: true, text: 'Removed ' + e.name + '. The prompt has been updated.' }; persist(); announce('Removed ' + e.name + '.'); render(); } }, 'Remove')));
    });

    const grid = h('div', { class: 'fx-grid' });
    AV.effects.forEach(function (e) {
      grid.append(h('div', { class: 'fx-card', 'data-id': e.id, 'data-selected': String(e.id === selectedEffect) },
        h('h4', null, e.name, e.ref ? ext(e.ref, AV.effectLink(e), 'small') : h('span', { class: 'small muted', text: 'Full short' })),
        h('p', { class: 'small', text: e.description }),
        h('dl', null,
          h('div', { class: 'row' }, h('dt', { text: still ? 'For still images: ' : 'How it works: ' }), h('dd', { text: still ? e.still : e.video })),
          h('div', { class: 'row' }, h('dt', { text: 'Good for: ' }), h('dd', { text: e.goodFor }))),
        h('button', { type: 'button', class: 'btn secondary small', 'data-key': 'pick-' + e.id, onclick: function () { selectedEffect = e.id; markSelected(); target.focus(); announce(e.name + ' selected. Type a scene and press Add to Scene.'); } }, 'Select ' + e.name)));
    });

    const det = h('details', { class: 'fx', 'data-testid': 'effects-panel', open: state.ui.effectsOpen, ontoggle: function (ev) { state.ui.effectsOpen = ev.target.open; persist(); } },
      h('summary', { 'data-key': 'fx-summary' }, h('span', { text: 'Effects Library (optional)' }), h('span', { class: 'chip amber', text: AV.effects.length + ' patterns · ' + state.effects.length + ' added' })),
      h('div', { class: 'inner' },
        h('p', { class: 'small muted' }, 'Add an effect only where it helps a scene. The copied prompt for every step includes your choices. Patterns are references for original designs with cleared assets. ', ext('Reference: ' + AV.effectsReference.label, AV.effectsReference.url)),
        h('div', { class: 'fx-form' },
          h('div', { class: 'field' }, h('label', { for: 'fx-select', text: 'Effect' }), sel),
          h('div', { class: 'field' }, h('label', { for: 'fx-target', text: 'Scene label or timestamp' }), target, dl,
            h('span', { class: 'small muted', text: 'Leave blank and the prompt asks the editor to suggest a suitable scene.' })),
          h('button', { type: 'button', class: 'btn', 'data-key': 'fx-add', 'data-testid': 'effect-add', onclick: add }, 'Add to Scene'),
          status),
        h('h3', { text: 'Added to your scenes' }),
        state.effects.length ? assigned : h('p', { class: 'small muted', text: 'Nothing added yet. Try Digital Zoom on the scene that shows the key button.' }),
        h('h3', { text: 'All ' + AV.effects.length + ' patterns' }), grid));
    sel.value = selectedEffect;
    return det;
  }

  /* ------------------------------------------------------------ Refine this edit */
  function refinePanel(c) {
    const body = h('div', { class: 'inner' });
    body.append(h('p', { class: 'muted', text: 'Optional. Use this after the basics work. Nothing here is needed for a good first video.' }));
    body.append(h('h3', { text: 'Add to my plan' }), h('div', { class: 'checks' },
      [{ k: 'hyperframes', t: 'Motion graphics with HyperFrames', d: 'Adds Node.js, FFmpeg and HyperFrames setup and a “Create an intro or 3D shot” step.' },
        { k: 'blender', t: 'A 3D shot with Blender', d: 'Adds Blender setup, a low-resolution animatic and a sample-frame check.' }].map(function (o) {
        return h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!state.tools[o.k], 'data-key': 'ref-' + o.k, 'data-testid': 'refine-' + o.k, onchange: function (e) { state.tools[o.k] = e.target.checked; persist(); render(); announce(o.t + (e.target.checked ? ' added to your plan.' : ' removed from your plan.')); } }),
          h('span', null, h('strong', { text: o.t }), h('small', { text: o.d })));
      })));
    body.append(h('h3', { text: 'Extra prompts' }));
    AV.supporting.forEach(function (t) {
      const inner = h('div', { class: 'body' }, h('p', { class: 'small muted', text: t.when }));
      if (t.id === 'style') {
        inner.append(
          h('div', { class: 'field' }, h('label', { for: 'style-url', text: 'Reference URL (optional)' }), h('input', { type: 'url', id: 'style-url', value: state.refine.styleUrl, maxlength: 300, oninput: function (e) { state.refine.styleUrl = e.target.value; persist(); refreshPrompts(); } })),
          h('div', { class: 'field' }, h('label', { for: 'style-notes', text: 'Timestamped observations (for example “0:05 fast cut, big caption”)' }),
            (function () { const ta = h('textarea', { id: 'style-notes', rows: 4, oninput: function (e) { state.refine.styleNotes = e.target.value; persist(); refreshPrompts(); } }); ta.value = state.refine.styleNotes; return ta; })()));
      }
      inner.append(promptBox({ id: 'sup-' + t.id, label: t.title + ' prompt', rows: 10, build: function () { return AV.buildSupporting(t.id, state); } }));
      body.append(h('details', { class: 'tool-mini' }, h('summary', { text: t.title }), inner));
    });
    return h('details', { class: 'fx', style: 'margin-top:18px', 'data-testid': 'refine-panel', open: state.ui.refineOpen, ontoggle: function (ev) { state.ui.refineOpen = ev.target.open; persist(); } },
      h('summary', { 'data-key': 'refine-summary' }, h('span', { text: 'Refine this edit (optional)' }), h('span', { class: 'chip grey', text: 'Motion graphics · reference styles · 3D' })), body);
  }

  /* ------------------------------------------------------------ view: confirm */
  function planSummary(snap, c) {
    const eff = snap.effects.map(function (a) { return AV.find(AV.effects, a.effectId).name + ' → ' + (a.target || 'editor will suggest'); });
    return h('div', { class: 'snapshot' },
      h('div', null, h('b', { text: 'Project' }), snap.project.title.trim() || 'Untitled video'),
      h('div', null, h('b', { text: 'Source mode' }), c.srcLabel),
      h('div', null, h('b', { text: 'Format' }), c.frameShort + ' · ' + c.W + ' × ' + c.H),
      h('div', null, h('b', { text: 'Captions and sound' }), c.langName + ' · ' + (c.speech ? 'speech' : 'text only')),
      h('div', null, h('b', { text: 'Video type' }), c.purposeLabel),
      h('div', { 'data-testid': 'snap-effects' }, h('b', { text: 'Selected effects' }), eff.length ? h('ul', { style: 'margin:0;padding-left:1.1rem' }, eff.map(function (t) { return h('li', { text: t }); })) : 'None'));
  }

  function viewConfirm() {
    const box = h('div');
    box.append(h('div', { class: 'hero' }, h('h1', { text: 'Confirm your plan' }),
      h('p', { text: 'Lock in your choices to get the exact list of what to install or open, and what you will have at the end.' })));
    const snap = state.confirmed;

    if (!snap) {
      const c = AV.context(state);
      box.append(h('section', { class: 'card', 'aria-labelledby': 'now-h' },
        h('h2', { id: 'now-h', text: 'Your plan right now' }), planSummary(state, c),
        h('p', { class: 'small muted', text: 'Confirming is your decision. You do not have to finish every step first.' }),
        h('div', { class: 'btn-row' },
          h('button', { type: 'button', class: 'btn accent', 'data-testid': 'confirm-btn', 'data-key': 'confirm-btn', onclick: confirmPlan }, 'Confirm plan & show setup'),
          h('a', { class: 'btn secondary', href: '#project' }, 'Change my answers'))));
      return box;
    }

    const stale = AV.isStale(state);
    const sc = AV.context(snap);
    const wrap = h('div', { class: stale ? 'stale' : '' });
    if (stale) {
      const changes = AV.changesSince(snap, state);
      wrap.append(h('div', { class: 'alert danger', role: 'alert', 'data-testid': 'stale-banner' },
        h('h2', { text: 'This checklist is out of date' }),
        h('p', { text: 'You changed your project after you confirmed it. The checklist below belongs to the old plan.' }),
        h('ul', null, changes.map(function (t) { return h('li', { text: t }); })),
        h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn accent', 'data-testid': 'reconfirm-btn', 'data-key': 'reconfirm', onclick: confirmPlan }, 'Reconfirm plan & update setup'),
          h('a', { class: 'btn secondary', href: '#project' }, 'Change my answers'))));
    } else {
      wrap.append(h('p', null, h('span', { class: 'chip ok', 'data-testid': 'confirmed-chip', text: '✓ Plan confirmed ' + fmtDate(snap.at) })));
    }
    wrap.append(h('section', { class: 'card', 'aria-labelledby': 'snap-h' }, h('h2', { id: 'snap-h', text: stale ? 'Previously confirmed plan' : 'Your confirmed plan' }), planSummary(snap, sc),
      h('div', { class: 'btn-row' }, h('a', { class: 'btn secondary', href: '#project' }, 'Change my answers'), h('a', { class: 'btn secondary', href: '#guide' }, 'Back to the guide'))));

    const cl = AV.checklist(snap);
    const checklist = h('div', { class: 'checklist', 'data-testid': 'checklist' });
    function group(title, id, items, hint) {
      const s = h('section', { class: 'card', 'aria-labelledby': id }, h('h2', { id: id, text: title }), hint ? h('p', { class: 'small muted', text: hint }) : null);
      if (!items.length) s.append(h('p', { class: 'muted', text: 'Nothing to install or open in this group for your plan.' }));
      const list = h('div', { class: 'items' });
      items.forEach(function (it) {
        const t = AV.tool(it.toolId);
        list.append(h('article', { class: 'item', 'data-tool': it.toolId, 'aria-label': it.name },
          h('div', { class: 'item-head' },
            h('label', null, h('input', { type: 'checkbox', checked: !!state.checks[it.toolId], 'data-key': 'chk-' + it.toolId, onchange: function (e) { if (e.target.checked) state.checks[it.toolId] = true; else delete state.checks[it.toolId]; persist(); render(); } }), it.name),
            costChip(t)),
          h('p', { class: 'why' }, h('strong', { text: 'Why you need it: ' }), it.why),
          h('p', { class: 'small' }, h('strong', { text: 'Used in: ' }), it.usedIn.length ? it.usedIn.map(function (u, i) { return [i ? ', ' : '', h('a', { href: '#guide/' + u.id, text: 'Step ' + u.n + ' ' + u.title })]; }) : 'Tools & Setup'),
          h('div', { class: 'btn-row' }, it.links.map(function (l) { return ext(l.label, l.url, 'btn secondary small'); })),
          h('details', { class: 'plain' }, h('summary', { text: it.group === 'browser' ? 'How to open it' : 'How to install or open it' }), h('ol', null, it.setup.map(function (s) { return h('li', { text: s }); })),
            it.note ? h('p', { class: 'small', text: it.note }) : null, it.privacy ? h('p', { class: 'small' }, h('strong', { text: 'Privacy: ' }), it.privacy) : null),
          h('div', { class: 'verify' }, h('strong', { text: 'Quick check: ' }), it.verify),
          it.alternatives.length ? h('details', { class: 'plain' }, h('summary', { text: 'Use an alternative' }), h('ul', null, it.alternatives.map(function (a) { return h('li', null, h('strong', { text: a.name + ': ' }), a.note + ' ', a.url ? ext('Official page', a.url) : null); }))) : null));
      });
      s.append(list);
      return s;
    }
    checklist.append(group('Install or verify on Windows', 'g-install', cl.install, 'Do these in order. Tick each when its quick check works.'));
    checklist.append(group('Open in a browser', 'g-browser', cl.browser, 'Nothing to install. Sign in and follow the steps. Send only approved material.'));
    const out = h('section', { class: 'card', 'aria-labelledby': 'g-out' }, h('h2', { id: 'g-out', text: "What you'll have at the end" }),
      h('ul', { class: 'out-list', 'data-testid': 'outputs' }, cl.outputs.map(function (o) { return h('li', { class: o.note ? 'note' : '', text: o.text }); })));
    checklist.append(out);
    wrap.append(checklist);

    wrap.append(h('section', { class: 'card', 'aria-labelledby': 'brief-h' }, h('h2', { id: 'brief-h', text: 'Complete editing brief' }),
      h('p', { class: 'small muted', text: stale ? 'This brief uses your current project, not the old confirmed plan.' : 'Copy this and paste it into Claude Code, or keep it with your project files.' }),
      promptBox({ id: 'brief-confirm', label: 'Complete editing brief', copyLabel: 'Copy complete editing brief', testid: 'brief-text', rows: 18, build: function () { return AV.buildBrief(state); } })));
    box.append(wrap);
    return box;
  }

  /* ------------------------------------------------------------ view: tools */
  function viewTools() {
    const c = AV.context(state);
    const box = h('div');
    box.append(h('div', { class: 'hero' }, h('h1', { text: 'Tools & Setup' }),
      h('p', { text: 'Every tool has a job. Install only what your route needs. ' + AV.toolsMeta.priceNote })));
    const filters = [['all', 'All tools'], ['needed', 'Needed for my project'], ['install', 'Windows installs'], ['browser', 'Browser services']];
    box.append(h('div', { class: 'filters', role: 'group', 'aria-label': 'Filter tools' }, filters.map(function (f) {
      return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(state.ui.toolFilter === f[0]), 'data-key': 'flt-' + f[0], onclick: function () { state.ui.toolFilter = f[0]; persist(); render(); } }, f[1]);
    })));
    const list = AV.tools.filter(function (t) {
      if (t.hidden && !AV.toolNeeded(t.id, state)) return false;
      const f = state.ui.toolFilter;
      if (f === 'needed') return AV.toolNeeded(t.id, state);
      if (f === 'install') return t.kind === 'install';
      if (f === 'browser') return t.kind === 'browser';
      return true;
    });
    const grid = h('div', { class: 'tool-grid', 'data-testid': 'tool-grid' });
    list.forEach(function (t) {
      const needed = AV.toolNeeded(t.id, state);
      const card = h('article', { class: 'tool-card', 'data-tool': t.id, 'aria-labelledby': 'tc-' + t.id },
        h('h2', { id: 'tc-' + t.id, text: t.name }),
        h('div', { class: 'chip-row' }, costChip(t), h('span', { class: 'chip grey', text: t.kind === 'browser' ? 'Open in a browser' : t.kind === 'device' ? 'Your phone and mic' : 'Install on Windows' }), needed ? h('span', { class: 'chip', text: 'Needed for my project' }) : null),
        h('p', { class: 'tagline', text: t.tagline }));
      if (t.plan) {
        const meaningful = !(t.plan === 'cleanup' && !c.speech) && !(t.plan === 'stabilize' && !c.video);
        card.append(h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!state.tools[t.plan], 'data-key': 'plan-' + t.plan, onchange: function (e) { state.tools[t.plan] = e.target.checked; persist(); render(); announce(t.name + (e.target.checked ? ' added to' : ' removed from') + ' your plan.'); } }),
          h('span', null, 'Include in my plan', meaningful ? null : h('small', { text: t.plan === 'cleanup' ? 'Only used when your video has speech.' : 'Only used for recorded footage.' }))));
      }
      toolBody(t, c, { why: false, keySuffix: '-t' }).forEach(function (n) { card.append(n); });
      grid.append(card);
    });
    box.append(grid);

    box.append(h('section', { class: 'card', style: 'margin-top:22px', 'aria-labelledby': 'eight-h' },
      h('h2', { id: 'eight-h', text: 'Practical eight-step reference' }),
      h('ol', null, [
        'Shoot in the target orientation. For landscape, begin with 1080p or 4K at 30 fps. Clip the mic close to the speaker, lock focus and exposure where supported, hold useful shots, and capture close-ups of hands at work.',
        'Copy originals into an event folder with Footage or Images, Audio, Music and Export subfolders.',
        'Transcribe a short speech sample first. Batch the folder after confirming the output. Skip this step for silent projects.',
        'Ask Claude for an edit plan with best moments, sequence, filenames and timecodes. If using a Resolve interchange file, test relinking and timecodes on a few clips first.',
        'Clean eligible speech if needed. Compare against untreated audio and send only approved material to browser services.',
        'Assemble in Resolve. Balance colours, keep music below speech, and check loudness in Fairlight. Treat about −20 dB for a music bed and −14 LUFS integrated for a web mix as starting points to review by ear.',
        'Correct Telugu and English subtitles, import the SRT, and add the title and school end card.',
        'Export 1080p in the selected orientation, then watch the actual MP4 on a phone.'
      ].map(function (t) { return h('li', { text: t }); })),
      h('p', { text: 'Lead with the best moment. Aim for two to three minutes for event highlights or about a minute for a social clip. Keep signed parent permission records separately and check clearance for the intended audience.' }),
      h('p', { class: 'small muted', text: 'Tool facts last reviewed: ' + AV.toolsMeta.reviewedOn + '.' })));
    return box;
  }

  /* ------------------------------------------------------------ footer */
  let resetArmed = false;
  document.getElementById('reset-all').addEventListener('click', function (e) {
    if (!resetArmed) {
      resetArmed = true; e.target.textContent = 'Click again to clear everything'; announce('Click the button again to clear all saved answers.');
      setTimeout(function () { resetArmed = false; e.target.textContent = 'Clear saved answers and start over'; }, 5000);
      return;
    }
    resetArmed = false; e.target.textContent = 'Clear saved answers and start over';
    store.clear(); state = AV.freshState(); persist(); editingPrompt = null; go('#project'); render({ navigated: true }); announce('All saved answers cleared.');
  });

  render();
  window.AVApp = { get state() { return state; } };
})();
