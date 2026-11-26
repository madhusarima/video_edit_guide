/* End-to-end tests in real Chromium. Run: node tests/e2e.js  (needs Playwright; see README) */
const assert = require('assert');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('playwright-core')); }
const create = require('../scripts/serve.js');

let passed = 0;
async function step(name, fn) { try { await fn(); passed++; console.log('  ok   ' + name); } catch (e) { console.error('  FAIL ' + name + '\n       ' + (e.message || e).split('\n')[0]); process.exitCode = 1; } }
const txt = (p, sel) => p.locator(sel).innerText();
async function openPanel(p, id) { const d = p.locator('[data-testid=' + id + ']'); if (!(await d.evaluate((e) => e.open))) await d.locator(':scope > summary').click(); }
const prompt = (p) => p.locator('[data-testid=prompt-text]').first().inputValue();

(async () => {
  const srv = create().listen(0);
  const base = 'http://localhost:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  ctx.setDefaultTimeout(4000);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base);

  console.log('Journey A: silent Telugu vertical Santha tutorial');
  await step('all four source modes appear under Your project', async () => {
    for (const l of ['Video footage', 'Screenshot Tutorial', 'Photo Story', 'Mixed Images']) assert.ok(await page.getByText(l, { exact: true }).first().isVisible(), l);
  });
  await step('load sample, route is the 5-step path', async () => {
    await page.click('[data-testid=sample-santha]');
    await page.waitForSelector('[data-testid=start-guide]');
    const r = await txt(page, '[data-testid=route]');
    assert.strictEqual(r.split('\n').map((s) => s.trim()).filter(Boolean).join(' > '), 'Order screenshots > Build storyboard > Highlight controls > Preview and improve > Preview & Export');
  });
  await step('wizard lets user go back and change an answer', async () => {
    await page.click('[data-key=change-frame]');
    assert.ok(await page.getByText('Where will people watch it?').isVisible());
    await page.getByRole('radio', { name: /16:9/ }).check();
    await page.click('[data-testid=q-next]');
    assert.ok((await txt(page, '#app')).includes('16:9 landscape'));
    await page.click('[data-key=change-frame]');
    await page.getByRole('radio', { name: /9:16/ }).check();
    await page.click('[data-testid=q-next]');
  });
  await page.click('[data-testid=start-guide]');
  await page.waitForSelector('#step-h');
  await step('step 1 shows what/where/click/verify', async () => {
    const t = await txt(page, '#app');
    for (const k of ['What to do', 'Where you work', 'How you will know it worked', 'Copy this prompt']) assert.ok(t.includes(k), k);
  });
  await step('open Effects Library, add Digital Zoom to Scene 2 — updates visible prompt', async () => {
    await page.getByText('Done, continue').first().click(); // -> step 2
    assert.ok((await prompt(page)).includes('STEP 2 OF 5'));
    await openPanel(page, 'effects-panel');
    await page.selectOption('[data-testid=effect-select]', 'digital-zoom');
    await page.fill('[data-testid=effect-target]', 'Scene 2 — Pre-book button');
    await page.click('[data-testid=effect-add]');
    assert.ok((await prompt(page)).includes('Scene 2 — Pre-book button: Digital Zoom'));
    assert.ok((await txt(page, '[data-testid=fx-status]')).includes('Added Digital Zoom'));
  });
  await step('duplicate blocked; same effect on another scene allowed', async () => {
    await page.fill('[data-testid=effect-target]', 'Scene 2 — Pre-book button');
    await page.click('[data-testid=effect-add]');
    assert.ok((await txt(page, '[data-testid=fx-status]')).includes('already added'));
    await page.fill('[data-testid=effect-target]', 'Scene 5 — Confirm and pay');
    await page.click('[data-testid=effect-add]');
    assert.strictEqual(await page.locator('[data-testid=assigned] li').count(), 2);
  });
  await step('copy succeeds and puts effect text on the clipboard', async () => {
    await page.locator('[data-testid=copy-prompt]').first().click();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(clip.includes('Digital Zoom') && clip.includes('Ease in on the key statement'));
  });
  await step('clipboard failure shows manual-copy fallback with text selected', async () => {
    await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) }, configurable: true }); document.execCommand = () => false; });
    await page.locator('[data-testid=copy-prompt]').first().click();
    assert.ok((await page.locator('.prompt .status').first().innerText()).includes('Ctrl+C'));
    const sel = await page.evaluate(() => { const t = document.querySelector('[data-testid=prompt-text]'); return t.value.substring(t.selectionStart, t.selectionEnd).length; });
    assert.ok(sel > 100);
  });
  await step('mark complete + reload preserves progress, preset and effects', async () => {
    await page.getByRole('button', { name: 'Mark complete' }).click();
    await page.reload();
    const hp = await txt(page, '#header-progress'), ap = await txt(page, '#app');
    assert.ok(hp.includes('2 of 5'), 'header: ' + hp);
    assert.ok(ap.includes('2 added'), 'effects count missing');
    assert.ok(ap.includes('Screenshot Tutorial') || hp.includes('Screenshot Tutorial'), 'preset missing');
  });
  await step('removing the effect clears its instructions', async () => {
    await openPanel(page, 'effects-panel');
    while (await page.getByRole('button', { name: /Remove Digital Zoom/ }).count()) await page.getByRole('button', { name: /Remove Digital Zoom/ }).first().click();
    assert.ok(!(await prompt(page)).includes('Digital Zoom'));
  });
  await step('re-add effect, walk to final step, confirm without finishing all', async () => {
    await page.selectOption('[data-testid=effect-select]', 'digital-zoom');
    await page.fill('[data-testid=effect-target]', 'Scene 2 — Pre-book button');
    await page.click('[data-testid=effect-add]');
    await page.goto(base + '#guide/i8');
    assert.ok(await page.getByText('Ready to lock in your plan?').isVisible());
    await page.click('[data-testid=confirm-btn]');
    assert.ok(page.url().endsWith('#confirm'));
  });
  let santhaChecklist;
  await step('confirm page: three headings, 1080 × 1920 MP4, no transcription/Adobe', async () => {
    const t = await txt(page, '#app');
    for (const h of ['Install or verify on Windows', 'Open in a browser', "What you'll have at the end"]) assert.ok(t.includes(h), h);
    assert.ok(t.includes('1080 × 1920'), 'size');
    assert.ok(t.includes('Digital Zoom → Scene 2'), 'effect in snapshot');
    for (const bad of ['whisper.cpp', 'Subtitle Edit', 'Adobe Enhance Speech', 'FFmpeg']) assert.ok(!t.includes(bad), 'should not list ' + bad);
    santhaChecklist = (await page.locator('[data-testid=checklist] .item').allInnerTexts()).map((s) => s.split('\n')[0]);
    assert.ok(santhaChecklist.length >= 3);
  });
  await step('each item has why, official link, install steps, quick check, step link', async () => {
    const item = page.locator('.item[data-tool=resolve]');
    const t = await item.innerText();
    for (const k of ['Why you need it', 'Used in', 'Quick check', 'How to install or open it']) assert.ok(t.includes(k), k);
    assert.ok(await item.locator('a[href*="blackmagicdesign.com"]').count());
    assert.ok(await item.locator('a[href^="#guide/"]').count());
  });
  await step('changing format after confirmation flags checklist; reconfirm clears and shows new size', async () => {
    await page.goto(base + '#project');
    await page.click('[data-key=change-frame]');
    await page.getByRole('radio', { name: /16:9/ }).check();
    await page.click('[data-testid=q-next]');
    await page.goto(base + '#confirm');
    assert.ok(await page.locator('[data-testid=stale-banner]').isVisible());
    assert.ok((await txt(page, '[data-testid=stale-banner]')).includes('Frame'));
    await page.click('[data-testid=reconfirm-btn]');
    assert.ok(!(await page.locator('[data-testid=stale-banner]').count()));
    assert.ok((await txt(page, '[data-testid=outputs]')).includes('1920 × 1080'));
  });
  await step('copy complete editing brief present with all sections', async () => {
    const b = await page.locator('[data-testid=brief-text]').inputValue();
    for (const k of ['YOUR ROUTE', 'WHO DOES WHAT', 'STORYBOARD', 'SCENE EFFECTS', 'REVIEW CHECKS', 'EXPORT SETTINGS', 'Digital Zoom']) assert.ok(b.includes(k), k);
  });

  console.log('Journey B: narrated landscape Children’s Day film');
  await page.goto(base + '#project');
  await page.click('[data-testid=sample-childrens-day]');
  let eventRoute;
  await step('route and tools differ from journey A', async () => {
    eventRoute = (await txt(page, '[data-testid=route]')).split('\n').map((s) => s.trim()).filter(Boolean);
    assert.ok(eventRoute.length >= 6 && eventRoute.includes('Source B-roll and sound') && eventRoute.includes('Add captions and graphics'));
    await page.goto(base + '#confirm');
    await page.click('[data-testid=confirm-btn], [data-testid=reconfirm-btn]');
    const names = (await page.locator('[data-testid=checklist] .item').allInnerTexts()).map((s) => s.split('\n')[0]);
    for (const n of ['whisper.cpp', 'Subtitle Edit', 'FFmpeg', 'Adobe Enhance Speech', 'YouTube Audio Library', 'Canva for Education']) assert.ok(names.includes(n), n + ' in ' + names);
    assert.notStrictEqual(names.join(), santhaChecklist.join());
    const out = await txt(page, '[data-testid=outputs]');
    for (const k of ['AAC', 'subtitle file', 'credits', 'thumbnail', 'Title cards']) assert.ok(out.includes(k), k);
  });
  await step('whisper card teaches FFmpeg check, model download and one-sample test', async () => {
    const t = await page.locator('.item[data-tool=whisper]').innerText();
    await page.locator('.item[data-tool=whisper] summary').first().click();
    const body = await page.locator('.item[data-tool=whisper]').innerText();
    for (const k of ['ggml-large-v3.bin', 'FFmpeg', 'whisper-cli', '-osrt']) assert.ok(body.includes(k), k);
  });
  await step('effect assignment appears in the footage prompt', async () => {
    await page.goto(base + '#guide/v5');
    await openPanel(page, 'effects-panel');
    await page.selectOption('[data-testid=effect-select]', 'circular-pip');
    await page.fill('[data-testid=effect-target]', 'Scene 2 — Welcome speech');
    await page.click('[data-testid=effect-add]');
    const p = await prompt(page);
    assert.ok(p.includes('Scene 2 — Welcome speech: Circular Picture-in-Picture') && p.includes('circular inset') && p.includes('Telugu and English as spoken'));
  });
  await step('progress is separate per source mode', async () => {
    await page.getByRole('button', { name: 'Mark complete' }).click();
    await page.goto(base + '#project');
    await page.click('[data-testid=sample-santha]');
    assert.ok((await txt(page, '#header-progress')).includes('Screenshot Tutorial'));
    await page.click('[data-testid=sample-childrens-day]');
    assert.ok((await txt(page, '#header-progress')).includes('1 of 7'));
  });
  await step('Preview and improve step has check/fix table', async () => {
    await page.goto(base + '#guide/v7');
    const t = await txt(page, '#app');
    for (const k of ['Preview and improve', 'Story clarity', 'Pacing', 'Audio', 'Captions and text', 'Framing', 'Transitions']) assert.ok(t.includes(k), k);
  });
  await step('Refine: HyperFrames adds Node/FFmpeg + step; Blender adds Blender', async () => {
    await page.goto(base + '#guide/v1');
    await openPanel(page, 'refine-panel');
    await page.locator('[data-testid=refine-hyperframes]').check();
    await page.locator('[data-testid=refine-blender]').check();
    assert.ok((await txt(page, '[data-testid=stepper], .stepper')).includes('Create an intro or 3D shot'));
    await page.goto(base + '#confirm');
    await page.click('[data-testid=confirm-btn], [data-testid=reconfirm-btn]');
    const names = (await page.locator('[data-testid=checklist] .item').allInnerTexts()).map((s) => s.split('\n')[0]);
    for (const n of ['HyperFrames', 'Node.js', 'Blender']) assert.ok(names.includes(n), n);
    assert.ok((await txt(page, '.item[data-tool=node]')).includes('node --version'));
  });

  console.log('Robustness and accessibility');
  await step('malformed localStorage recovers', async () => {
    const p2 = await ctx.newPage();
    await p2.addInitScript(() => localStorage.setItem('abhyasa-video-guide', '{{broken'));
    await p2.goto(base);
    assert.ok(await p2.getByText('Start a video project').isVisible());
    assert.ok((await p2.locator('#save-status').innerText()).includes('could not be read'));
    await p2.close();
  });
  await step('storage unavailable: still usable, user told', async () => {
    const p2 = await ctx.newPage();
    await p2.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }); });
    await p2.goto(base);
    await p2.click('[data-testid=sample-santha]');
    assert.ok((await p2.locator('#save-status').innerText()).toLowerCase().includes('not'));
    assert.ok(await p2.locator('[data-testid=route]').isVisible());
    await p2.close();
  });
  await step('keyboard-only: tab reaches controls, focus is visible, radios arrow-key', async () => {
    const p2 = await ctx.newPage();
    await p2.addInitScript(() => localStorage.clear());
    await p2.goto(base);
    await p2.keyboard.press('Tab'); await p2.keyboard.press('Enter'); // skip link
    const f = await p2.evaluate(() => document.activeElement.id);
    assert.strictEqual(f, 'main');
    await p2.focus('[data-key="q-source-video"]');
    await p2.keyboard.press('ArrowDown');
    assert.ok(await p2.getByRole('radio', { name: /Screenshot Tutorial/ }).isChecked());
    await p2.keyboard.press('Tab');
    const outline = await p2.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    assert.notStrictEqual(outline, 'none');
    await p2.close();
  });
  await step('360px layout has no horizontal scroll on every view', async () => {
    const p2 = await browser.newPage({ viewport: { width: 360, height: 740 } });
    await p2.goto(base);
    await p2.click('[data-testid=sample-childrens-day]');
    for (const h of ['#project', '#guide/v1', '#guide/v7', '#confirm', '#tools']) {
      await p2.goto(base + h);
      if (h === '#confirm') { const b = p2.locator('[data-testid=confirm-btn]'); if (await b.count()) await b.click(); }
      const over = await p2.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 1, h + ' overflows by ' + over);
    }
    await p2.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/mobile.png' : undefined, fullPage: false }).catch(() => {});
    await p2.close();
  });
  await step('Telugu text renders with bundled font', async () => {
    const ok = await page.evaluate(async () => { await document.fonts.load('400 16px "Noto Sans Telugu"', 'అభ్యాస'); return document.fonts.check('400 16px "Noto Sans Telugu"', 'అభ్యాస'); });
    assert.ok(ok);
  });
  await step('external links are https, new tab, noopener', async () => {
    const bad = [];
    for (const h of ['#tools', '#guide/v1']) {
      await page.goto(base + h);
      await page.waitForSelector(h === '#tools' ? '[data-testid=tool-grid]' : '#step-h');
      const links = await page.$$eval('a[target=_blank]', (as) => as.map((a) => [a.href, a.rel]));
      links.forEach(([href, rel]) => { if (!/^https:\/\//.test(href) || !/noopener/.test(rel)) bad.push(href); });
      assert.ok(links.length > (h === '#tools' ? 10 : 0), h + ' links: ' + links.length);
    }
    assert.deepStrictEqual(bad, [], 'bad links');
  });
  await step('user text is rendered as text, not HTML', async () => {
    await page.goto(base + '#project');
    await page.fill('[data-testid=title]', '<img src=x onerror=window.__pwned=1>');
    await page.goto(base + '#guide/v1');
    assert.ok(!(await page.evaluate(() => window.__pwned)));
    assert.ok((await prompt(page)).includes('<img src=x'));
  });
  await step('every view reachable via deep link, no console errors', async () => {
    for (const h of ['#project', '#guide', '#confirm', '#tools']) { await page.goto(base + h); assert.ok((await page.locator('h1').first().innerText()).length > 3); }
    assert.deepStrictEqual(errors, []);
  });

  await browser.close(); srv.close();
  console.log('\n' + passed + ' e2e checks passed' + (process.exitCode ? ' (with failures)' : ''));
})();
