/* Usage: node render_frames.js <outDir> <startFrame> <endFrame> [step]  -- renders PNG/JPEG frames of src/index.html */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const [out, a, b, step = '1', fmt = 'jpeg'] = process.argv.slice(2);
  const FPS = 24; fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--font-render-hinting=none', '--disable-lcd-text'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('PAGEERR', e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
  await page.goto('file://' + path.resolve(__dirname, 'src/index.html'));
  await page.waitForFunction('window.ready === true', null, { timeout: 30000 });
  for (let f = +a; f <= +b; f += +step) {
    await page.evaluate(t => render(t), f / FPS);
    await page.screenshot({ path: path.join(out, 'f' + String(f).padStart(5, '0') + (fmt === 'png' ? '.png' : '.jpg')), type: fmt, quality: 95 });
  }
  await browser.close();
})();
