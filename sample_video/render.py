import glob, os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':810})
    for f in sorted(glob.glob('slides/*.html')):
        pg.goto('file://'+os.path.abspath(f)); pg.screenshot(path=f.replace('.html','.png'))
    b.close()
