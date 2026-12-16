#!/usr/bin/env node
/* Performance budget (MPA-31). Builds the site exactly as it ships (scripts/build.py) and measures it in headless Chromium slowed down to
   a low-end tablet: CPU 6× slower and a slow mobile connection (1.6 Mbit/s, 150 ms), see "device" in scripts/perf_budget.json.

   Size (exact, the same on every machine; gzip, the way Netlify sends text files):
     totalGzipKB / requests   everything a first visit downloads before Home is ready (service-worker caching not counted)
     scriptGzipKB / scriptRawKB   JavaScript sent, and JavaScript the tablet has to parse
   Time (milliseconds, median of --runs runs, each in a fresh browser profile):
     firstPaint     first visit: something is on screen
     ready          first visit: the first screen is drawn and its buttons work
     readyOffline   next visit from the service worker's cache, no network: Home is drawn
     startRound     tap on a practice round until the first question is drawn
     nextQuestion   tap on Next until the next question is drawn (median over a round)
     worksheet      opening the worksheet maker with a topic until the sheet is drawn

   Usage:  node scripts/perf_test.js [--check] [--runs 5] [--md FILE] [--json FILE]
   --check exits 1 when a number is over budget. Times depend on the machine, so their budgets have room above what is measured; a
   time that is over is measured again once before it fails. Needs Node.js, Python 3 and Playwright. */
'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.error('Playwright is not installed: npm i playwright && npx playwright install chromium'); process.exit(2); }
const args = process.argv.slice(2), opt = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const RUNS = Math.max(1, +opt('--runs', 5) || 5), CHECK = args.includes('--check');
const ROOT = path.resolve(__dirname, '..'), B = JSON.parse(fs.readFileSync(path.join(__dirname, 'perf_budget.json'), 'utf8')), DEV = B.device;
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'mathpath-perf-'));
execFileSync('python3', [path.join(ROOT, 'scripts', 'build.py'), '--out', OUT, '--version', 'perf-test'], { stdio: 'ignore' });
const SITE = path.join(OUT, 'site');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const TEXT = /\.(html|js|css|webmanifest|json)$/, cache = new Map();
/* every file once, gzipped up front so that compressing is not part of the measured time */
const body = f => { if (!cache.has(f)) { const raw = fs.readFileSync(f), gz = TEXT.test(f); cache.set(f, { gz, raw: raw.length, buf: gz ? zlib.gzipSync(raw, { level: 6 }) : raw }); } return cache.get(f); };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(SITE, u === '/' ? 'index.html' : u);
  if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  const b = body(f), h = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Content-Length': b.buf.length, 'Cache-Control': 'no-cache' };
  if (b.gz) h['Content-Encoding'] = 'gzip';
  res.writeHead(200, h); res.end(b.buf);
});
const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const STORE = JSON.stringify({ v: 2, profiles: { Test: { name: 'Test', av: '🦊', prog: {} } }, current: 'Test', readMode: 'off', bkSeen: 1 });

async function slow(page, net) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: DEV.cpuSlowdown });
  if (net) {
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: DEV.latencyMs, downloadThroughput: DEV.downloadKbps * 1000 / 8, uploadThroughput: DEV.uploadKbps * 1000 / 8 });
  }
  return cdp;
}
/* in the page: run act, then the time until sel matches and the frame with it has been painted */
const until = (page, act, sel, gone) => page.evaluate(([act, sel, gone]) => new Promise((res, rej) => {
  const t0 = performance.now(), old = gone && document.querySelector(gone);
  new Function(act)();
  const look = () => { const el = document.querySelector(sel); if (el && !(old && old.isConnected)) return requestAnimationFrame(() => setTimeout(() => res(performance.now() - t0), 0)); if (performance.now() - t0 > 20000) return rej(new Error('never drawn: ' + sel)); requestAnimationFrame(look); };
  look();
}), [act, sel, gone || '']);

async function run(browser, base) {
  const r = {};
  const ctx = await browser.newContext({ viewport: { width: DEV.width, height: DEV.height }, hasTouch: true });
  /* when the first screen is drawn, measured inside the page from the start of the visit */
  await ctx.addInitScript(() => { const look = () => { if (document.querySelector('#newName, .grades')) requestAnimationFrame(() => setTimeout(() => { window.__ready = performance.now(); }, 0)); else requestAnimationFrame(look); }; look(); });
  const page = await ctx.newPage(), got = new Set();
  page.on('request', q => { if (!q.serviceWorker()) got.add(new URL(q.url()).pathname); });
  const cdp = await slow(page, true);
  const isReady = () => page.waitForFunction(() => window.__ready, null, { timeout: 60000 }).then(() => page.evaluate(() => window.__ready));
  await page.goto(base, { waitUntil: 'commit' });
  r.ready = await isReady(); r.files = [...got];
  r.firstPaint = await page.evaluate(() => { const e = performance.getEntriesByName('first-contentful-paint')[0]; return e ? e.startTime : window.__ready; });
  /* let the service worker finish at full speed, then come back without a network */
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.evaluate(s => localStorage.setItem('mathpath:v1', s), STORE);
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 });
  await ctx.setOffline(true);
  await page.reload({ waitUntil: 'commit' }); r.readyOffline = await isReady();
  r.startRound = await until(page, "location.hash = '#/q/g2_8?l=2'", '.qcard');
  const next = [];
  for (let i = 0; i < 9; i++) {
    const q = await page.evaluate(() => { const q = MP._cur(); return { a: q.a, c: !!q.c, ia: !!q.ia }; });
    if (q.ia) { await page.evaluate(() => { MP._iaSolve(false); document.getElementById('iaCheck').click(); }); }
    else if (q.c) await page.evaluate(a => [...document.querySelectorAll('.choice')].find(b => b.dataset.v === a).click(), q.a);
    else await page.evaluate(a => { [...a, 'enter'].forEach(k => document.querySelector(`.pad [data-v="${k}"]`).click()); }, q.a);
    await page.waitForSelector('#nextBtn');
    next.push(await until(page, "document.getElementById('nextBtn').click()", '.qcard', '#nextBtn'));
  }
  r.nextQuestion = median(next);
  r.worksheet = await until(page, "location.hash = '#/w?t=g2_8&l=2'", '.sheet');
  await ctx.close();
  return r;
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`, browser = await chromium.launch();
  const times = Object.keys(B.time);
  const measure = async () => { const rs = []; for (let i = 0; i < RUNS; i++) rs.push(await run(browser, base)); const o = { files: rs[0].files }; times.forEach(k => { o[k] = Math.round(median(rs.map(r => r[k]))); }); return o; };
  let m = await measure(), again = false;
  if (CHECK && times.some(k => m[k] > B.time[k])) { again = true; const m2 = await measure(); times.forEach(k => { m[k] = Math.min(m[k], m2[k]); }); }
  await browser.close(); server.close();

  const files = m.files.map(u => ({ u, f: path.join(SITE, u === '/' ? 'index.html' : u) })).filter(x => fs.existsSync(x.f)).map(x => Object.assign(x, body(x.f)));
  const js = files.filter(x => /\.js$/.test(x.u)), kb = (a, f) => Math.round(a.reduce((s, x) => s + f(x), 0) / 1024);
  const size = { totalGzipKB: kb(files, x => x.buf.length), scriptGzipKB: kb(js, x => x.buf.length), scriptRawKB: kb(js, x => x.raw), requests: files.length };
  fs.rmSync(OUT, { recursive: true, force: true });

  const LABEL = { totalGzipKB: 'First visit, all files (KB, gzip)', scriptGzipKB: 'JavaScript sent (KB, gzip)', scriptRawKB: 'JavaScript to parse (KB)', requests: 'Files requested', firstPaint: 'First visit: something on screen (ms)', ready: 'First visit: first screen ready (ms)', readyOffline: 'Next visit, offline: Home ready (ms)', startRound: 'Start a practice round (ms)', nextQuestion: 'Next question (ms)', worksheet: 'Open a worksheet (ms)' };
  const rows = [...Object.keys(B.size).map(k => [k, size[k], B.size[k]]), ...times.map(k => [k, m[k], B.time[k]])], over = rows.filter(([, v, b]) => !(v <= b));
  let md = `## Performance budget\n\nSimulated low-end tablet: CPU ${DEV.cpuSlowdown}× slower, ${DEV.downloadKbps / 1000} Mbit/s, ${DEV.latencyMs} ms. Median of ${RUNS} runs${again ? ' (times measured twice, the better one counts)' : ''}.\n\n| What | Measured | Budget | |\n|---|---|---|---|\n`;
  rows.forEach(([k, v, b]) => { md += `| ${LABEL[k] || k} | ${v} | ${b} | ${v <= b ? '✅' : '❌ over'} |\n`; });
  md += `\nBiggest files (gzip): ${files.slice().sort((a, b) => b.buf.length - a.buf.length).slice(0, 6).map(x => `${x.u.slice(1) || 'index.html'} ${Math.round(x.buf.length / 1024)} KB`).join(', ')}.\n`;
  console.log(md);
  if (opt('--md')) fs.writeFileSync(opt('--md'), md);
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify({ size, time: Object.fromEntries(times.map(k => [k, m[k]])) }, null, 1));
  if (over.length) console.error(`Over budget: ${over.map(([k, v, b]) => `${k} ${v} > ${b}`).join(', ')}`);
  process.exit(CHECK && over.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
