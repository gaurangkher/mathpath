#!/usr/bin/env node
/* Store listing screenshots and graphics (MPA-36).

   Plays the real app in headless Chromium with a sample learner ("Mia", sample stars, a garden and a daily goal) and saves:
     icons/screen-*.png         the 5 screenshots listed in manifest.webmanifest (shown by Chrome / Android in the install
                                dialog; committed and shipped with the site)        → only with --manifest
     dist/store/<set>/*.png     full store sets (not committed, regenerate any time):
                                  apple-iphone-6.9   1320 × 2868  (App Store: iPhone 6.9" display, required)
                                  apple-ipad-13      2064 × 2752  (App Store: iPad 13" display, required for iPad apps)
                                  play-phone         1080 × 1920  (Google Play phone, 9:16)
                                  play-tablet        2560 × 1600  (Google Play 10" tablet, 16:10)
                                  play-feature-graphic.png 1024 × 500 (Google Play feature graphic)
   The sample learner is made up. No real child's name or data is used.

   Usage:  node scripts/store_screenshots.js [--manifest] [--out dist/store]
   Needs Node.js and Playwright (npm i playwright && npx playwright install chromium). Serves the repo root itself. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.error('Playwright is not installed: npm i playwright && npx playwright install chromium'); process.exit(2); }
const args = process.argv.slice(2), opt = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const ROOT = path.resolve(__dirname, '..'), OUT = path.resolve(ROOT, opt('--out', 'dist/store')), MANIFEST = args.includes('--manifest');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!f.startsWith(ROOT) || /[\\/](research|\.git)[\\/]/.test(f) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

/* a made-up learner with some progress, so Home, the grade page and the garden look lived-in */
function sample() {
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5), prog = {};
  [['g2_1', 3, 3], ['g2_2', 3, 2], ['g2_3', 2, 2], ['g2_4', 2, 1], ['g2_5', 1, 1], ['k1', 3, 3], ['k2', 3, 2], ['g1_1', 3, 3], ['g1_2', 2, 2]]
    .forEach(([id, best, l]) => { prog[id] = { best, att: 3, lvs: { 1: 3, 2: best, 3: l === 3 ? 2 : 0 }, lastL: l, date: Date.now() - 864e5, d0: day - 6 }; });
  const log = [0, 1, 2, 3, 5, 6].map(k => ({ d: day - k, k: 'p', sec: 300, tp: { g2_3: { 2: [8, 10] } } }));
  return {
    v: 2, current: 'Mia', bkSeen: 1, bkAt: Date.now(), since: Date.now() - 20 * 864e5, inst: { never: 1, welcomed: 1 },
    profiles: { Mia: { name: 'Mia', av: '🦄', prog, lv: 2, log, place: { skipped: Date.now() }, garden: { pts: 31, day }, goal: { n: 2, met: [day - 1, day - 2, day - 3, day - 5] }, anFirst: 1 } }
  };
}

const SETS = [
  { dir: 'apple-iphone-6.9', w: 440, h: 956, dsf: 3, kind: 'phone' },
  { dir: 'apple-ipad-13', w: 1032, h: 1376, dsf: 2, kind: 'tablet' },
  { dir: 'play-phone', w: 540, h: 960, dsf: 2, kind: 'phone' },
  { dir: 'play-tablet', w: 1280, h: 800, dsf: 2, kind: 'tablet' }
];
/* what each set shows: [file, hash, how to get the screen ready] */
const SHOTS = {
  phone: [['1-home', ''], ['2-question', '#/q/g1_5?l=1', 'hint'], ['3-lesson', '#/lesson/g3_9', 'lesson'], ['4-garden', '#/garden'], ['5-topics', '#/g/2']],
  tablet: [['1-topics', '#/g/2'], ['2-question', '#/q/g2_4?l=2', 'hands-on'], ['3-home', ''], ['4-lesson', '#/lesson/g3_9', 'lesson'], ['5-worksheet', '#/w?t=g2_8&l=2']]
};
/* manifest screenshots: [file, set, shot] */
const MAN = [['screen-phone-home', 'play-phone', '1-home'], ['screen-phone-question', 'play-phone', '2-question'], ['screen-phone-lesson', 'play-phone', '3-lesson'], ['screen-tablet-topics', 'play-tablet', '1-topics'], ['screen-tablet-question', 'play-tablet', '2-question']];

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  for (const set of SETS) {
    const ctx = await browser.newContext({ viewport: { width: set.w, height: set.h }, deviceScaleFactor: set.dsf, hasTouch: true, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.on('pageerror', e => { console.error(set.dir, 'JS error', e.message); process.exitCode = 1; });
    await page.addInitScript(() => { try { Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], cancel() { }, speak() { }, addEventListener() { } } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; } catch (e) { } });
    await page.goto(base);
    await page.evaluate(s => localStorage.setItem('mathpath:v1', JSON.stringify(s)), sample());
    fs.mkdirSync(path.join(OUT, set.dir), { recursive: true });
    for (const [file, hash, how] of SHOTS[set.kind]) {
      await page.goto(base + hash); await page.reload(); await page.waitForTimeout(150);
      if (how === 'hint') { await page.click('#hintBtn').catch(() => { }); await page.waitForTimeout(80); }
      if (how === 'lesson') { await page.click('[data-act="lsplay"]').catch(() => { }); for (let i = 0; i < 2; i++) await page.click('[data-act="lsnext"]').catch(() => { }); await page.waitForTimeout(400); }
      if (how === 'hands-on') {
        /* answer until the round's hands-on question (question 6) is on screen */
        for (let i = 0; i < 8 && !(await page.evaluate(() => !!(MP._cur() && MP._cur().ia))); i++) {
          const q = await page.evaluate(() => { const q = MP._cur(); return q && { a: q.a, c: q.c }; });
          if (q.c) await page.click(`.choice[data-v="${String(q.a).replace(/"/g, '\\"')}"]`).catch(() => { });
          else { for (const ch of String(q.a)) await page.click(`.pad [data-v="${ch}"]`).catch(() => { }); await page.click('.pad [data-v="enter"]').catch(() => { }); }
          await page.waitForTimeout(40); await page.click('#nextBtn').catch(() => { }); await page.waitForTimeout(80);
        }
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(OUT, set.dir, file + '.png') });
      console.log(`${set.dir}/${file}.png`);
    }
    await ctx.close();
  }
  /* Google Play feature graphic: 1024 × 500, no screenshots or device frames, title readable at small sizes */
  const fg = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await fg.setContent(`<html><body style="margin:0;width:1024px;height:500px;display:flex;align-items:center;gap:48px;padding:0 64px;box-sizing:border-box;background:linear-gradient(135deg,#4f5bd5,#7b61ff);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#fff">
    <img src="${base}icons/icon-512.png" style="width:220px;height:220px;border-radius:48px;box-shadow:0 12px 40px rgba(0,0,0,.25)">
    <div><div style="font-size:88px;font-weight:800;letter-spacing:-1px">MathPath</div><div style="font-size:38px;font-weight:600;opacity:.95;margin-top:6px">K–5 math practice</div>
    <div style="font-size:28px;margin-top:22px;opacity:.9">Short lessons · Hints · Worksheets · Offline</div></div></body></html>`);
  await fg.waitForTimeout(200);
  await fg.screenshot({ path: path.join(OUT, 'play-feature-graphic.png') });
  console.log('play-feature-graphic.png');
  if (MANIFEST) MAN.forEach(([name, set, shot]) => { fs.copyFileSync(path.join(OUT, set, shot + '.png'), path.join(ROOT, 'icons', name + '.png')); console.log(`icons/${name}.png`); });
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
