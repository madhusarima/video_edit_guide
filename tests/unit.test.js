/* Unit tests for the plan logic (no browser). Run: node tests/unit.test.js */
const assert = require('assert');
const { AV } = require('./load')();
let n = 0;
function t(name, fn) { try { fn(); n++; console.log('  ok   ' + name); } catch (e) { console.error('  FAIL ' + name + '\n       ' + e.message); process.exitCode = 1; } }
function st(over, tools) {
  const s = AV.freshState();
  Object.assign(s.project, over || {}); Object.assign(s.tools, tools || {});
  return s;
}
const ids = (s) => AV.neededTools(s).map((x) => x.id);
const route = (s) => AV.pathFor(s).map((x) => x.title).join(' > ');

console.log('Routes and tools');
const santha = st(AV.samples[0].project, AV.samples[0].tools);
const event = st(AV.samples[1].project, AV.samples[1].tools);
t('Santha route is the 5-step shortest path', () => assert.strictEqual(route(santha), 'Order screenshots > Build storyboard > Highlight controls > Preview and improve > Preview & Export'));
t('Event route differs and includes captions and sound', () => { assert.notStrictEqual(route(santha), route(event)); assert.ok(/Source B-roll and sound/.test(route(event))); assert.ok(/Add captions and graphics/.test(route(event))); });
t('Text-only images omit whisper, Subtitle Edit, Adobe, FFmpeg', () => { const l = ids(st({ source: 'screenshots', sound: 'text' }, { cleanup: true })); ['whisper', 'subtitleEdit', 'adobe', 'ffmpeg'].forEach((x) => assert.ok(!l.includes(x), x)); });
t('Narrated footage with cleanup+stabilize shows speech, subtitle, sound, gyroflow', () => { const l = ids(st({ source: 'video', sound: 'speech' }, { cleanup: true, stabilize: true })); ['whisper', 'subtitleEdit', 'adobe', 'gyroflow', 'ffmpeg'].forEach((x) => assert.ok(l.includes(x), x)); });
t('Gyroflow only for footage', () => assert.ok(!ids(st({ source: 'photos' }, { stabilize: true })).includes('gyroflow')));
t('Adobe only when speech planned', () => assert.ok(!ids(st({ sound: 'text' }, { cleanup: true })).includes('adobe')));
t('HyperFrames adds Node + FFmpeg + step 6', () => { const s = st({ source: 'screenshots', sound: 'text' }, { hyperframes: true }); const l = ids(s); ['hyperframes', 'node', 'ffmpeg'].forEach((x) => assert.ok(l.includes(x))); assert.ok(/intro or 3D/.test(route(s))); });
t('Blender adds Blender only', () => { const l = ids(st({ source: 'screenshots', sound: 'text' }, { blender: true })); assert.ok(l.includes('blender')); assert.ok(!l.includes('hyperframes')); });
t('Canva/music add only those browser services', () => { const base = ids(st({ source: 'screenshots', sound: 'text' })); const l = ids(st({ source: 'screenshots', sound: 'text' }, { canva: true, music: true })); assert.strictEqual(JSON.stringify(l.filter((x) => !base.includes(x)).sort()), JSON.stringify(['canva', 'music'])); });
t('Screenshots skip step 7 but photos/mixed keep it', () => { assert.ok(!/privacy/.test(route(st({ source: 'screenshots' })))); assert.ok(/privacy/.test(route(st({ source: 'photos' })))); });
t('Four source modes exist; image modes use images workflow', () => { assert.strictEqual(AV.options.source.length, 4); ['screenshots', 'photos', 'mixed'].forEach((x) => assert.strictEqual(AV.opt('source', x).workflow, 'images')); });

console.log('Prompts and effects');
t('12 effects', () => assert.strictEqual(AV.effects.length, 12));
t('Prompts are deterministic', () => assert.strictEqual(AV.buildStepPrompt('i2', santha), AV.buildStepPrompt('i2', santha)));
t('Image presets give distinct instructions', () => { const a = AV.buildStepPrompt('i2', st({ source: 'screenshots' })), b = AV.buildStepPrompt('i2', st({ source: 'photos' })), c = AV.buildStepPrompt('i2', st({ source: 'mixed' })); assert.ok(a !== b && b !== c && a !== c); });
t('Add Digital Zoom changes prompt; remove clears it', () => {
  const s = st(AV.samples[0].project); const before = AV.buildStepPrompt('i2', s);
  const r = AV.addEffect(s, 'digital-zoom', 'Scene 2 — Pre-book button'); assert.ok(r.ok);
  const mid = AV.buildStepPrompt('i2', s); assert.ok(mid.includes('Scene 2 — Pre-book button: Digital Zoom')); assert.notStrictEqual(before, mid);
  AV.removeEffect(s, r.assignment.id); assert.strictEqual(AV.buildStepPrompt('i2', s), before);
});
t('Duplicate effect/target prevented; same effect on other scene allowed', () => {
  const s = st(); assert.ok(AV.addEffect(s, 'checklist', 'Scene 1').ok); assert.ok(!AV.addEffect(s, 'checklist', ' scene  1 ').ok); assert.ok(AV.addEffect(s, 'checklist', 'Scene 2').ok); assert.strictEqual(s.effects.length, 2);
});
t('Blank target asks editor to suggest a scene', () => { const s = st(); AV.addEffect(s, 'vertigo', ''); assert.ok(AV.buildStepPrompt('v2', s).includes('suggest')); });
t('Still-image adaptation used for images', () => { const s = st({ source: 'screenshots' }); AV.addEffect(s, 'orbit', 'S1'); assert.ok(AV.buildStepPrompt('i2', s).includes('Use screenshot cards in still-image projects')); });
t('Brief contains key sections', () => { const b = AV.buildBrief(event); ['YOUR ROUTE', 'WHO DOES WHAT', 'CUT LIST', 'SCENE EFFECTS', 'NARRATION AND CAPTIONS', 'ASSETS AND LICENSES', 'REVIEW CHECKS', 'EXPORT SETTINGS'].forEach((x) => assert.ok(b.includes(x), x)); });

console.log('Confirmation');
t('9:16 shows 1080 × 1920 MP4', () => assert.ok(AV.outputs(santha)[0].text.includes('1080 × 1920')));
t('Silent project: no SRT, no AAC; narrated: SRT and AAC', () => { assert.ok(!AV.outputs(santha).some((o) => o.id === 'srt')); assert.ok(!/AAC/.test(AV.outputs(santha)[0].text)); assert.ok(AV.outputs(event).some((o) => o.id === 'srt')); assert.ok(/AAC/.test(AV.outputs(event)[0].text)); });
t('Changing format after confirm marks stale; reconfirm clears', () => {
  const s = st(AV.samples[0].project); s.confirmed = AV.makeSnapshot(s); assert.ok(!AV.isStale(s));
  s.project.frame = '16:9'; assert.ok(AV.isStale(s)); assert.ok(AV.changesSince(s.confirmed, s).length > 0);
  s.confirmed = AV.makeSnapshot(s); assert.ok(!AV.isStale(s));
});
t('Effect or tool change marks stale', () => { const s = st(); s.confirmed = AV.makeSnapshot(s); AV.addEffect(s, 'orbit', 'x'); assert.ok(AV.isStale(s)); const s2 = st(); s2.confirmed = AV.makeSnapshot(s2); s2.tools.blender = true; assert.ok(AV.isStale(s2)); });
t('Checklist items link to stages', () => { const cl = AV.checklist(event); assert.ok(cl.install.every((i) => i.why && i.verify && i.links)); assert.ok(cl.install.find((i) => i.toolId === 'resolve').usedIn.length > 0); });

console.log('Storage');
function fake(initial, failWrite) { let v = initial; return () => ({ getItem: () => v, setItem: (k, x) => { if (failWrite) throw new Error('quota'); v = x; }, removeItem: () => { v = null; } }); }
t('Round trip', () => { const s = AV.makeStore(fake(null)); const x = st(AV.samples[1].project, AV.samples[1].tools); AV.addEffect(x, 'orbit', 'a'); x.confirmed = AV.makeSnapshot(x); AV.setDone(x, 'v1', true); assert.ok(s.save(x)); const y = s.load(); assert.deepStrictEqual(y.project, x.project); assert.strictEqual(y.effects.length, 1); assert.ok(y.confirmed); assert.ok(AV.progressOf(y).done.v1); });
t('Malformed JSON recovers', () => { const s = AV.makeStore(fake('{not json')); const y = s.load(); assert.ok(s.status.recovered); assert.strictEqual(y.project.title, AV.defaults.project.title); });
t('Wrong version / garbage values are sanitized', () => { const bad = JSON.stringify({ version: 1, state: { project: { frame: 'bogus', title: 5, source: 'photos' }, effects: [{ effectId: 'nope' }, { effectId: 'orbit', target: 'x' }, { effectId: 'orbit', target: 'X' }], progress: { video: { done: { i1: true, v1: true } } } } }); const y = AV.makeStore(fake(bad)).load(); assert.strictEqual(y.project.frame, '16:9'); assert.strictEqual(y.project.source, 'photos'); assert.strictEqual(y.effects.length, 1); assert.strictEqual(JSON.stringify(Object.keys(y.progress.video.done)), '["v1"]'); assert.strictEqual(AV.makeStore(fake(JSON.stringify({ version: 99 }))).load().project.source, 'video'); });
t('Unavailable / failing storage keeps session usable', () => { const s = AV.makeStore(() => { throw new Error('denied'); }); s.load(); assert.strictEqual(s.save(AV.freshState()), false); assert.ok(s.status.message); const s2 = AV.makeStore(fake(null, true)); s2.load(); assert.strictEqual(s2.save(AV.freshState()), false); });
t('Progress is separate per source mode', () => { const s = st({ source: 'screenshots' }); AV.setDone(s, 'i1', true); s.project.source = 'photos'; assert.ok(!AV.progressOf(s).done.i1); });
console.log('\n' + n + ' unit checks passed' + (process.exitCode ? ' (with failures)' : ''));
