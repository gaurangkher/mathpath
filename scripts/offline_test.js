#!/usr/bin/env node
/* Offline and app-wrapper test (MPA-36). Builds the site exactly as it ships (scripts/build.py) and checks it in headless Chromium:

   1. Installed web app / Google Play (Trusted Web Activity runs the site in Chrome with its service worker):
      first visit online, then the network is cut and the app is reloaded. Home, a full practice round, a review of the lesson,
      the worksheet maker, the garden, the install page and a mini mock must all work offline.
   2. Store wrapper without a service worker (an iOS WebView wrapper such as Capacitor loads the files from the app bundle, and
      WKWebView may not run service workers): service workers are blocked and every request to another site is refused. The same
      screens must work, and the app must not ask for anything outside its own files (no CDN, fonts or trackers).
   3. The web app manifest: every icon and screenshot it lists is in the site with the size it declares, and it has the fields
      stores and install prompts need (id, name, short_name, start_url, display, icons 192 and 512, a maskable icon).

   Usage:  node scripts/offline_test.js [--keep]
   Needs Node.js, Python 3 and Playwright (npm i playwright && npx playwright install chromium). */
'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.error('Playwright is not installed: npm i playwright && npx playwright install chromium'); process.exit(2); }
const ROOT = path.resolve(__dirname, '..');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'mathpath-offline-'));
execFileSync('python3', [path.join(ROOT, 'scripts', 'build.py'), '--out', OUT, '--version', 'offline-test'], { stdio: 'ignore' });
const SITE = path.join(OUT, 'site');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(SITE, u === '/' ? 'index.html' : u);
  if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const fails = [], fail = (where, msg) => { fails.push(`${where}: ${msg}`); console.log('  FAIL', where, msg); };
const pngSize = f => { const b = fs.readFileSync(f); return b.toString('ascii', 1, 4) === 'PNG' ? `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` : null; };

/* the screens every mode must manage without a network */
async function tour(page, base, where) {
  const ok = async (hash, sel, name) => {
    await page.evaluate(h => { location.hash = h; }, hash);
    await page.waitForSelector(sel, { timeout: 5000 }).catch(() => fail(where, `${name} did not open`));
    const t = await page.$eval('#app', e => e.innerText).catch(() => '');
    if (/undefined|NaN|\[object/.test(t)) fail(where, `${name} has broken text`);
  };
  await ok('#/who', '#newName', 'learner screen');
  await page.fill('#newName', 'Off'); await page.click('[data-act="create"]');
  await page.waitForSelector('.grades', { timeout: 5000 }).catch(() => fail(where, 'Home did not open'));
  await ok('#/t/g1_5', '.lesson', 'topic page');
  await ok('#/q/g1_5?l=2', '.qcard', 'practice round');
  for (let i = 0; i < 10; i++) {
    const q = await page.evaluate(() => { const q = MP._cur(); return q && { a: q.a, c: q.c, ia: !!q.ia }; });
    if (!q) break;
    if (q.ia) { await page.evaluate(() => MP._iaSolve(false)); await page.click('#iaCheck'); }
    else if (q.c) await page.click(`.choice[data-v="${String(q.a).replace(/"/g, '\\"')}"]`);
    else { for (const ch of String(q.a)) await page.click(`.pad [data-v="${ch}"]`); await page.click('.pad [data-v="enter"]'); }
    await page.waitForSelector('#nextBtn', { timeout: 2000 }).catch(() => { }); await page.click('#nextBtn').catch(() => { }); await page.waitForTimeout(20);
  }
  if (!(await page.$('.result'))) fail(where, 'practice round did not finish');
  await ok('#/lesson/g3_9', '.ls-stage', 'short lesson');
  await ok('#/w?t=g2_8&l=2', '.sheet', 'worksheet maker');
  await ok('#/garden', '#app h1', 'garden');
  await ok('#/install', '.isteps li', 'install page');
  await ok('#/m/KA12?k=mini', '[data-act=mfinish]', 'mini mock');
  await page.click('[data-act=mfinish]'); await page.click('[data-act=msubmit]');
  await page.waitForSelector('.result', { timeout: 3000 }).catch(() => fail(where, 'mini mock could not be handed in'));
}

(async () => {
  /* 3. manifest */
  const man = JSON.parse(fs.readFileSync(path.join(SITE, 'manifest.webmanifest'), 'utf8'));
  ['id', 'name', 'short_name', 'start_url', 'display', 'description'].forEach(k => { if (!man[k]) fail('manifest', `missing ${k}`); });
  if (!(man.icons || []).some(i => i.sizes === '192x192') || !(man.icons || []).some(i => i.sizes === '512x512')) fail('manifest', 'needs 192 and 512 icons');
  if (!(man.icons || []).some(i => /maskable/.test(i.purpose || ''))) fail('manifest', 'needs a maskable icon');
  [...(man.icons || []), ...(man.screenshots || [])].forEach(i => {
    const f = path.join(SITE, i.src);
    if (!fs.existsSync(f)) return fail('manifest', `${i.src} is not in the site`);
    if (pngSize(f) !== i.sizes) fail('manifest', `${i.src} is ${pngSize(f)}, manifest says ${i.sizes}`);
  });
  ['narrow', 'wide'].forEach(ff => { if (!(man.screenshots || []).some(s => s.form_factor === ff)) fail('manifest', `no ${ff} screenshot`); });

  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const watch = (page, where) => {
    page.on('pageerror', e => fail(where, 'JS error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) fail(where, 'console error: ' + m.text()); });
  };
  const noVoice = () => { try { Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], cancel() { }, speak() { }, addEventListener() { } } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; } catch (e) { } };

  /* 1. service worker, then offline */
  {
    const where = 'offline (service worker)';
    const ctx = await browser.newContext({ viewport: { width: 420, height: 900 } });
    const page = await ctx.newPage(); watch(page, where); await page.addInitScript(noVoice);
    await page.goto(base);
    const ready = await page.evaluate(() => navigator.serviceWorker.ready.then(() => true)).catch(() => false);
    if (!ready) fail(where, 'service worker did not install');
    await page.reload(); await page.waitForTimeout(300);
    if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) fail(where, 'service worker does not control the page');
    await ctx.setOffline(true);
    await page.reload(); await page.waitForTimeout(200);
    if (!(await page.$('#app'))) fail(where, 'app did not load offline');
    await tour(page, base, where);
    await ctx.close();
  }
  /* 2. no service worker, nothing from other sites (store wrapper) */
  {
    const where = 'wrapper (no service worker)';
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, serviceWorkers: 'block', hasTouch: true });
    const outside = new Set();
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(base) || /^(data|blob):/.test(u)) return r.continue(); outside.add(u); return r.abort(); });
    const page = await ctx.newPage(); watch(page, where); await page.addInitScript(noVoice);
    await page.goto(base);
    await tour(page, base, where);
    if (outside.size) fail(where, 'asked for files from other sites: ' + [...outside].slice(0, 5).join(', '));
    await ctx.close();
  }
  await browser.close(); server.close();
  if (!process.argv.includes('--keep')) fs.rmSync(OUT, { recursive: true, force: true });
  console.log(fails.length ? `\n${fails.length} failure${fails.length === 1 ? '' : 's'}:\n${fails.join('\n')}` : 'Offline, wrapper and manifest checks passed.');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
