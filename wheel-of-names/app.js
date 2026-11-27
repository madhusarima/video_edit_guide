(function () {
  'use strict';
  var C = window.WheelCore, TAU = C.TAU;
  var $ = function (id) { return document.getElementById(id); };
  var LS = { cur: 'spinwheel.current', saved: 'spinwheel.saved', theme: 'spinwheel.theme' };

  /* ---------- state ---------- */
  function newWheel(n) { return { name: 'Wheel ' + n, entries: [], results: [] }; }
  function defaultSettings() {
    return { title: '', spinTime: 10, colors: C.DEFAULT_COLORS.slice(), text: true, sound: true, volume: 50,
      confetti: true, popup: true, message: '', autoRemove: false, gradient: true, center: '' };
  }
  function demoEntries() {
    return ['Ali', 'Beth', 'Charlie', 'Diya', 'Eve', 'Fatima', 'Gopal', 'Hari'].map(function (t) { return mkEntry(t); });
  }
  function mkEntry(t) { return { text: t, weight: 1, color: '', hidden: false }; }
  var state = { wheels: [newWheel(1)], active: 0, settings: defaultSettings(), advanced: false };
  state.wheels[0].entries = demoEntries();

  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function persist() { store(LS.cur, state); }
  function wheel() { return state.wheels[state.active]; }

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------- drawing ---------- */
  var cv = $('wheel'), ctx = cv.getContext('2d');
  var rotation = 0, spinning = false, hoverIdx = -1;

  function colorFor(slice, i) {
    if (slice.entry.color) return slice.entry.color;
    var cs = state.settings.colors;
    return cs[i % cs.length];
  }

  function resize() {
    var size = cv.parentElement.clientWidth, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(size * dpr); cv.height = Math.round(size * dpr);
    draw();
  }

  function fit(text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    var s = text;
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
  }

  function draw() {
    var W = cv.width, cx = W / 2, cy = W / 2, R = W / 2 - W * 0.03, dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, W, W);
    var slices = C.buildSlices(wheel().entries);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 14 * dpr;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.shadowColor = 'transparent';

    if (!slices.length) {
      ctx.fillStyle = '#9aa5ba'; ctx.textAlign = 'center'; ctx.font = (R * 0.08) + 'px system-ui, sans-serif';
      ctx.fillText('Add some entries', 0, 0);
    } else {
      ctx.rotate(rotation);
      var many = slices.length > 400;
      slices.forEach(function (s, i) {
        var col = colorFor(s, i);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, s.start, s.end); ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
        if (!many) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = dpr; ctx.stroke(); }
        if (state.settings.text && !many) {
          var span = s.end - s.start, size = Math.max(8 * dpr, Math.min(R * 0.09, span * R * 0.5));
          if (size < 9 * dpr && span * R < 9 * dpr) return;
          ctx.save();
          ctx.rotate((s.start + s.end) / 2);
          ctx.font = '600 ' + size + 'px system-ui, sans-serif';
          ctx.fillStyle = C.textColorFor(col); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(fit(s.entry.text, R * 0.62), R - R * 0.05, 0);
          ctx.restore();
        }
      });
      ctx.rotate(-rotation);
    }
    // hub
    var hub = R * 0.12;
    ctx.beginPath(); ctx.arc(0, 0, hub, 0, TAU); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 8 * dpr; ctx.fill();
    ctx.shadowColor = 'transparent';
    if (state.settings.center) {
      ctx.fillStyle = '#222'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 ' + hub * 0.6 + 'px system-ui, sans-serif'; ctx.fillText(state.settings.center, 0, 1);
    }
    // pointer (right side, pointing inward)
    ctx.beginPath(); ctx.moveTo(R - R * 0.1, 0); ctx.lineTo(R + R * 0.05, -R * 0.055); ctx.lineTo(R + R * 0.05, R * 0.055); ctx.closePath();
    ctx.fillStyle = '#222'; ctx.fill(); ctx.lineWidth = 2 * dpr; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
  }

  /* ---------- audio ---------- */
  var actx;
  function audio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function beep(freq, dur, type, vol, when) {
    if (!state.settings.sound) return;
    var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + (when || 0);
    o.type = type; o.frequency.value = freq;
    var v = (state.settings.volume / 100) * vol;
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function tick() { beep(900, 0.04, 'square', 0.25); }
  function fanfare() { [523, 659, 784, 1047].forEach(function (f, i) { beep(f, 0.22, 'triangle', 0.6, i * 0.12); }); }

  /* ---------- spin ---------- */
  var lastWinner = null, autoTimer;
  function spin() {
    if (spinning) return;
    var slices = C.buildSlices(wheel().entries);
    if (!slices.length) { toast('Add some entries first'); return; }
    audio();
    spinning = true; $('hint').textContent = 'Spinning…';
    var T = state.settings.spinTime, tau = T / 5, norm = 1 - Math.exp(-5);
    var dist = C.randomSpinDistance(T), start = rotation, t0 = performance.now(), lastIdx = -1, lastTick = 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) T = Math.min(T, 2), tau = T / 5;
    function frame(now) {
      var t = Math.min((now - t0) / 1000, T);
      rotation = start + dist * (1 - Math.exp(-t / tau)) / norm;
      var idx = C.winnerAtRotation(slices, rotation);
      if (idx !== lastIdx) { if (now - lastTick > 28) { tick(); lastTick = now; } lastIdx = idx; }
      draw();
      if (t < T) requestAnimationFrame(frame); else finish(slices, idx);
    }
    requestAnimationFrame(frame);
  }

  function finish(slices, idx) {
    spinning = false; $('hint').textContent = 'Click the wheel or press Ctrl+Enter to spin';
    rotation = ((rotation % TAU) + TAU) % TAU;
    var entry = slices[idx].entry;
    lastWinner = entry;
    wheel().results.push({ text: entry.text, time: new Date().toISOString() });
    persist(); renderResults(); fanfare();
    if (state.settings.confetti) confetti();
    if (state.settings.popup) showWinner(entry);
    else if (state.settings.autoRemove) setTimeout(function () { removeEntry(entry); }, 5000);
  }

  function showWinner(entry) {
    $('winnerName').textContent = entry.text;
    var m = $('winnerMsg'); m.hidden = !state.settings.message; m.textContent = state.settings.message;
    $('dlgWinner').showModal();
    clearTimeout(autoTimer);
    if (state.settings.autoRemove) autoTimer = setTimeout(function () {
      if ($('dlgWinner').open) { $('dlgWinner').close(); removeEntry(entry); }
    }, 5000);
  }
  function removeEntry(entry) {
    var w = wheel(), i = w.entries.indexOf(entry);
    if (i >= 0) { w.entries.splice(i, 1); persist(); renderEntries(); draw(); }
  }

  /* ---------- confetti ---------- */
  function confetti() {
    var c = $('confetti'), g = c.getContext('2d');
    c.width = innerWidth; c.height = innerHeight;
    var parts = [], cols = state.settings.colors.concat(['#fff']);
    for (var i = 0; i < 160; i++) parts.push({
      x: c.width / 2, y: c.height * 0.4, vx: (C.secureRandom() - .5) * 16, vy: -C.secureRandom() * 14 - 4,
      s: 5 + C.secureRandom() * 6, r: C.secureRandom() * TAU, vr: (C.secureRandom() - .5) * .4, c: cols[i % cols.length]
    });
    var f = 0;
    (function step() {
      g.clearRect(0, 0, c.width, c.height);
      parts.forEach(function (p) {
        p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
      });
      if (++f < 140) requestAnimationFrame(step); else g.clearRect(0, 0, c.width, c.height);
    })();
  }

  /* ---------- entries UI ---------- */
  var ta = $('entries');
  function renderEntries() {
    var w = wheel();
    $('countEntries').textContent = w.entries.length;
    if (document.activeElement !== ta) ta.value = w.entries.map(function (e) { return e.text; }).join('\n');
    var body = $('advBody'); body.textContent = '';
    if (state.advanced) w.entries.forEach(function (e, i) { body.appendChild(advRow(e, i)); });
    ta.hidden = state.advanced; $('advanced').hidden = !state.advanced;
    $('btnAdvanced').setAttribute('aria-pressed', state.advanced);
    renderTabs(); renderTitle();
  }
  function cell(child) { var td = document.createElement('td'); td.appendChild(child); return td; }
  function input(type, val, on, label) {
    var i = document.createElement('input'); i.type = type; i.value = val; i.setAttribute('aria-label', label);
    i.addEventListener('input', function () { on(i); }); return i;
  }
  function advRow(e, i) {
    var tr = document.createElement('tr');
    tr.appendChild(cell(input('text', e.text, function (x) { e.text = x.value; changed(); }, 'Entry text')));
    var wt = input('number', e.weight, function (x) { var n = parseFloat(x.value); e.weight = n >= 0 ? n : 1; changed(); }, 'Weight');
    wt.min = 0; wt.step = 'any'; tr.appendChild(cell(wt));
    var col = input('color', e.color || colorFor({ entry: e }, i), function (x) { e.color = x.value; changed(); }, 'Color');
    tr.appendChild(cell(col));
    var vis = input('checkbox', '', function (x) { e.hidden = !x.checked; changed(); }, 'Visible'); vis.checked = !e.hidden;
    tr.appendChild(cell(vis));
    var del = document.createElement('button'); del.textContent = '✕'; del.setAttribute('aria-label', 'Delete entry');
    del.addEventListener('click', function () { wheel().entries.splice(i, 1); changed(true); });
    tr.appendChild(cell(del));
    return tr;
  }
  function changed(rerender) {
    persist(); draw(); $('countEntries').textContent = wheel().entries.length;
    if (rerender) renderEntries();
  }

  ta.addEventListener('input', function () {
    var lines = C.parseLines(ta.value), old = wheel().entries;
    wheel().entries = lines.map(function (t, i) {
      var o = old[i]; return o ? { text: t, weight: o.weight, color: o.color, hidden: o.hidden } : mkEntry(t);
    });
    changed();
  });
  ta.addEventListener('blur', renderEntries);

  $('btnShuffle').onclick = function () { wheel().entries = C.shuffle(wheel().entries); changed(true); };
  var sortDesc = false;
  $('btnSort').onclick = function () { wheel().entries = C.sortEntries(wheel().entries, sortDesc); sortDesc = !sortDesc; changed(true); };
  $('btnAdvanced').onclick = function () { state.advanced = !state.advanced; renderEntries(); };
  $('btnAddEntry').onclick = function () { wheel().entries.push(mkEntry('New entry')); changed(true); };
  $('btnClear').onclick = function () {
    if (wheel().entries.length && confirm('Clear the list of entries?')) { wheel().entries = []; changed(true); }
  };

  /* ---------- tabs ---------- */
  function renderTabs() {
    var box = $('wheelTabs'); box.textContent = '';
    state.wheels.forEach(function (w, i) {
      var b = document.createElement('button'); b.textContent = w.name; b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', i === state.active);
      b.onclick = function () { if (!spinning) { state.active = i; renderAll(); } };
      b.ondblclick = function () {
        var n = prompt('Rename wheel', w.name); if (n) { w.name = n.slice(0, 30); persist(); renderTabs(); }
      };
      box.appendChild(b);
    });
    var add = document.createElement('button'); add.textContent = '+ Add wheel'; add.onclick = function () {
      if (spinning) return;
      var w = newWheel(state.wheels.length + 1); state.wheels.push(w); state.active = state.wheels.length - 1; persist(); renderAll();
    };
    box.appendChild(add);
    if (state.wheels.length > 1) {
      var rm = document.createElement('button'); rm.textContent = 'Remove wheel';
      rm.onclick = function () {
        if (spinning || !confirm('Delete "' + wheel().name + '"?')) return;
        state.wheels.splice(state.active, 1); state.active = Math.max(0, state.active - 1); persist(); renderAll();
      };
      box.appendChild(rm);
    }
  }
  function showPane(results) {
    $('paneEntries').hidden = results; $('paneResults').hidden = !results;
    $('tabEntries').setAttribute('aria-selected', !results); $('tabResults').setAttribute('aria-selected', results);
  }
  $('tabEntries').onclick = function () { showPane(false); };
  $('tabResults').onclick = function () { showPane(true); };

  function renderResults() {
    var list = $('resultsList'); list.textContent = '';
    var rs = wheel().results; $('countResults').textContent = rs.length;
    rs.slice().reverse().forEach(function (r) { var li = document.createElement('li'); li.textContent = r.text; list.appendChild(li); });
  }
  $('btnClearResults').onclick = function () { wheel().results = []; persist(); renderResults(); };
  $('btnExport').onclick = function () {
    var rows = ['spin,winner,time'].concat(wheel().results.map(function (r, i) {
      return (i + 1) + ',"' + r.text.replace(/"/g, '""') + '",' + r.time;
    }));
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); a.download = 'wheel-results.csv';
    document.body.appendChild(a); a.click(); a.remove();
  };

  /* ---------- title / settings ---------- */
  function renderTitle() {
    var h = $('wheelTitle'); h.hidden = !state.settings.title; h.textContent = state.settings.title;
    document.body.classList.toggle('gradient', !!state.settings.gradient);
    document.documentElement.style.setProperty('--g1', state.settings.colors[0] + '30');
    document.documentElement.style.setProperty('--g2', (state.settings.colors[1] || state.settings.colors[0]) + '24');
  }
  var S = function () { return state.settings; };
  function openCustomize() {
    var s = S();
    $('cTitle').value = s.title; $('cSpin').value = s.spinTime; $('cSpinOut').textContent = s.spinTime + ' s';
    $('cText').checked = s.text; $('cSound').checked = s.sound; $('cVol').value = s.volume;
    $('cConfetti').checked = s.confetti; $('cPopup').checked = s.popup; $('cMsg').value = s.message;
    $('cAuto').checked = s.autoRemove; $('cGrad').checked = s.gradient; $('cCenter').value = s.center;
    renderSwatches(); $('dlgCustomize').showModal();
  }
  function renderSwatches() {
    var box = $('cColors'); box.textContent = '';
    S().colors.forEach(function (c, i) {
      var inp = document.createElement('input'); inp.type = 'color'; inp.value = c; inp.setAttribute('aria-label', 'Color ' + (i + 1));
      inp.oninput = function () { S().colors[i] = inp.value; persist(); renderTitle(); draw(); };
      inp.ondblclick = function () { if (S().colors.length > 1) { S().colors.splice(i, 1); renderSwatches(); persist(); draw(); } };
      box.appendChild(inp);
    });
  }
  function bindSetting(id, key, kind) {
    $(id).addEventListener('input', function () {
      var el = $(id), v = kind === 'bool' ? el.checked : kind === 'num' ? Number(el.value) : el.value;
      S()[key] = v; if (id === 'cSpin') $('cSpinOut').textContent = v + ' s';
      persist(); renderTitle(); draw();
    });
  }
  [['cTitle', 'title'], ['cSpin', 'spinTime', 'num'], ['cText', 'text', 'bool'], ['cSound', 'sound', 'bool'], ['cVol', 'volume', 'num'],
   ['cConfetti', 'confetti', 'bool'], ['cPopup', 'popup', 'bool'], ['cMsg', 'message'], ['cAuto', 'autoRemove', 'bool'],
   ['cGrad', 'gradient', 'bool'], ['cCenter', 'center']].forEach(function (a) { bindSetting(a[0], a[1], a[2]); });
  $('cAddColor').onclick = function () { S().colors.push('#8e44ad'); renderSwatches(); persist(); draw(); };
  $('cResetColors').onclick = function () { S().colors = C.DEFAULT_COLORS.slice(); renderSwatches(); persist(); renderTitle(); draw(); };
  $('btnCustomize').onclick = openCustomize;

  /* ---------- winner dialog ---------- */
  $('winClose').onclick = function () { clearTimeout(autoTimer); $('dlgWinner').close(); };
  $('winRemove').onclick = function () { clearTimeout(autoTimer); $('dlgWinner').close(); removeEntry(lastWinner); };
  $('winHide').onclick = function () { clearTimeout(autoTimer); $('dlgWinner').close(); if (lastWinner) { lastWinner.hidden = true; changed(true); } };

  /* ---------- save / open / share ---------- */
  $('btnSave').onclick = function () {
    var name = prompt('Save this wheel on this device as:', state.settings.title || wheel().name);
    if (!name) return;
    var all = load(LS.saved) || {}; all[name.slice(0, 60)] = { wheels: state.wheels, settings: state.settings, active: state.active };
    store(LS.saved, all); toast('Saved on this device');
  };
  $('btnOpen').onclick = function () {
    var all = load(LS.saved) || {}, ul = $('savedList'); ul.textContent = '';
    var names = Object.keys(all); $('savedEmpty').hidden = names.length > 0;
    names.forEach(function (n) {
      var li = document.createElement('li'), sp = document.createElement('span'); sp.textContent = n;
      var o = document.createElement('button'); o.textContent = 'Open';
      o.onclick = function () { adopt(all[n]); $('dlgOpen').close(); };
      var d = document.createElement('button'); d.textContent = 'Delete';
      d.onclick = function () { delete all[n]; store(LS.saved, all); li.remove(); $('savedEmpty').hidden = Object.keys(all).length > 0; };
      li.append(sp, o, d); ul.appendChild(li);
    });
    $('dlgOpen').showModal();
  };
  function adopt(d) {
    if (!d || !Array.isArray(d.wheels) || !d.wheels.length) return;
    state.wheels = d.wheels; state.settings = Object.assign(defaultSettings(), d.settings || {});
    state.active = Math.min(d.active || 0, state.wheels.length - 1); rotation = 0; persist(); renderAll();
  }
  $('btnShare').onclick = function () {
    var payload = { wheels: state.wheels.map(function (w) { return { name: w.name, entries: w.entries, results: [] }; }), settings: state.settings, active: state.active };
    var url = location.href.split('#')[0] + '#w=' + C.encodeShare(payload);
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(
      function () { toast('Share link copied'); },
      function () { prompt('Copy this link:', url); });
  };

  /* ---------- fullscreen / theme ---------- */
  $('btnFullscreen').onclick = function () {
    document.body.classList.toggle('fs');
    if (document.body.classList.contains('fs')) { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); toast('Press Esc to exit'); }
    else if (document.fullscreenElement) document.exitFullscreen();
    setTimeout(resize, 50);
  };
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) { document.body.classList.remove('fs'); resize(); } });
  function setTheme(t) {
    document.documentElement.dataset.theme = t; $('btnTheme').textContent = t === 'dark' ? 'Light' : 'Dark';
    try { localStorage.setItem(LS.theme, t); } catch (e) { /* ignore */ }
  }
  $('btnTheme').onclick = function () { setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); };

  /* ---------- fairness test ---------- */
  $('btnFair').onclick = function () {
    var slices = C.buildSlices(wheel().entries);
    if (!slices.length) { $('fairOut').textContent = 'Add some entries first.'; return; }
    var counts = slices.map(function () { return 0; }), N = 10000;
    for (var i = 0; i < N; i++) counts[C.winnerAtRotation(slices, C.randomSpinDistance(state.settings.spinTime))]++;
    var tbl = document.createElement('table'), head = '<tr><th>Entry</th><th>Wins</th><th>Expected</th></tr>';
    tbl.innerHTML = head;
    slices.forEach(function (s, i) {
      var tr = document.createElement('tr'), exp = N * (s.end - s.start) / TAU;
      [s.entry.text, counts[i], exp.toFixed(0)].forEach(function (v) { var td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
      tbl.appendChild(tr);
    });
    var out = $('fairOut'); out.textContent = ''; out.appendChild(tbl);
  };

  /* ---------- input ---------- */
  cv.addEventListener('click', spin);
  cv.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); spin(); } });
  document.addEventListener('keydown', function (e) { if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); spin(); } });
  window.addEventListener('resize', resize);

  /* ---------- boot ---------- */
  function renderAll() { renderEntries(); renderResults(); renderTitle(); draw(); }
  function boot() {
    var th = null; try { th = localStorage.getItem(LS.theme); } catch (e) { /* ignore */ }
    setTheme(th || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    var saved = load(LS.cur);
    if (saved && Array.isArray(saved.wheels) && saved.wheels.length) {
      state.wheels = saved.wheels; state.settings = Object.assign(defaultSettings(), saved.settings || {});
      state.active = Math.min(saved.active || 0, state.wheels.length - 1); state.advanced = !!saved.advanced;
    }
    var m = /[#&]w=([\w-]+)/.exec(location.hash);
    if (m) { try { adopt(C.decodeShare(m[1])); history.replaceState(null, '', location.pathname + location.search); } catch (e) { toast('That share link could not be read'); } }
    renderAll(); resize();
  }
  boot();
})();
