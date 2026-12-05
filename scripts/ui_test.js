#!/usr/bin/env node
/* MathPath browser test (MPA-31): plays the real app in headless Chromium and fails on any broken question.

   For every topic and level (Easy, Medium, Hard) it plays one full practice round through the UI:
     - checks the question renders without "undefined", "NaN" or "[object"
     - multiple choice: no duplicate choices, the answer is one of the buttons
     - keypad: the answer can be typed on the keypad (digits, and a decimal point only when the keypad has one)
     - answers right (one question per round is first answered wrong, to exercise the retry and feedback path) and
       checks the app marks it right; then checks the round ends on the results card
   It also plays one mini mock per contest grade (all answers right must score full marks), renders a worksheet with an
   answer key for every topic, opens the review round, the Grown-ups PIN gate and the parent dashboard, checks the contest
   skills map and mock trends (MPA-26) and the daily goal setting and Home goal card (MPA-14).
   Any JavaScript error or console error fails the run.

   Usage:  node scripts/ui_test.js [--grade 2] [--levels 1,3] [--topics g2_8,g3_9] [--quiet]
   Needs Node.js and Playwright (npm i playwright && npx playwright install chromium). Serves the repo root itself. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.error('Playwright is not installed: npm i playwright && npx playwright install chromium'); process.exit(2); }

const args = process.argv.slice(2), opt = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const ONLY_G = opt('--grade', null), LEVELS = opt('--levels', '1,2,3').split(',').map(Number), ONLY_T = opt('--topics', null), QUIET = args.includes('--quiet');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!f.startsWith(ROOT) || /[\\/](research|\.git)[\\/]/.test(f) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

const fails = [], fail = (where, msg) => { fails.push(`${where}: ${msg}`); if (!QUIET) console.log('  FAIL', where, msg); };
const plain = s => String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
  let ctx = 'startup';
  page.on('pageerror', e => fail(ctx, 'JS error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) fail(ctx, 'console error: ' + m.text()); });
  await page.addInitScript(() => { try { Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], cancel() { }, speak() { }, addEventListener() { } } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; } catch (e) { } });
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem('mathpath:v1', JSON.stringify({ v: 2, profiles: { Test: { name: 'Test', av: '🦊', prog: {} } }, current: 'Test', readMode: 'on' })));
  await page.reload();
  const topics = await page.evaluate(() => MP.T.map(t => ({ id: t.id, g: t.g, name: t.name })));
  const grades = await page.evaluate(() => MP.GRADES.map(g => ({ id: g.id, contest: !!g.contest })));
  const sel = topics.filter(t => (!ONLY_G || t.g === ONLY_G) && (!ONLY_T || ONLY_T.split(',').includes(t.id)));
  const t0 = Date.now(); let asked = 0;

  /* type or click an answer for the question on screen */
  async function answer(q, val) {
    if (q.c) { const b = await page.$(`.choice[data-v="${String(val).replace(/"/g, '\\"')}"]:not([disabled])`); if (!b) return false; await b.click(); return true; }
    for (const ch of String(val)) { const k = await page.$(`.pad [data-v="${ch}"]`); if (!k) return false; await k.click(); }
    await page.click('.pad [data-v="enter"]'); return true;
  }
  const wrongOf = q => q.c ? q.c.find(c => c !== q.a) : String(Number(q.a) + 1 === Number(q.a) ? 1 : Math.abs(Math.round(Number(q.a))) + 1);

  for (const t of sel) {
    for (const l of LEVELS) {
      ctx = `${t.id} L${l}`;
      await page.goto(`${base}#/q/${t.id}?l=${l}`); await page.waitForSelector('.qcard', { timeout: 5000 }).catch(() => fail(ctx, 'round did not start'));
      for (let i = 0; i < 10; i++) {
        const q = await page.evaluate(() => { const q = MP._cur(); return q && { t: q.t, a: q.a, c: q.c, k: q.k, lv: q.lv, gen: q.gen }; });
        if (!q) { fail(ctx, 'no question on screen'); break; }
        const where = `${ctx} q${i + 1} (type ${q.gen})`, shown = await page.$eval('.qcard', e => e.innerText);
        asked++;
        if (/undefined|NaN|\[object/.test(shown)) fail(where, 'broken text: ' + plain(shown).slice(0, 120));
        if (q.a === '' || q.a == null) fail(where, 'empty answer');
        if (q.c) {
          const vs = await page.$$eval('.choice', bs => bs.map(b => b.dataset.v));
          if (new Set(vs).size !== vs.length) fail(where, 'duplicate choices: ' + vs.join(' | '));
          if (!vs.includes(q.a)) fail(where, `answer "${q.a}" is not a choice: ${vs.join(' | ')}`);
        } else {
          const okChars = q.k === 'dec' ? /^\d*\.?\d+$/ : /^\d+$/;
          if (!okChars.test(String(q.a))) fail(where, `answer "${q.a}" cannot be typed on the keypad`);
        }
        if (i === 3) { await answer(q, wrongOf(q)); await page.waitForTimeout(20); }
        const locked = await page.$('#nextBtn');
        if (!locked) {
          if (!(await answer(q, q.a))) fail(where, 'could not enter the answer');
          await page.waitForTimeout(20);
          if (!(await page.$('.fb.ok')) && i !== 3) fail(where, `right answer "${q.a}" was not accepted: ${plain(await page.$eval('#fb', e => e.innerHTML)).slice(0, 100)}`);
        }
        const nb = await page.$('#nextBtn'); if (!nb) { fail(where, 'no Next button after answering'); break; }
        await nb.click(); await page.waitForTimeout(15);
      }
      if (!(await page.$('.result'))) fail(ctx, 'round did not end on the results card');
    }
    ctx = `${t.id} worksheet`;
    await page.goto(`${base}#/w?t=${t.id}&l=4`); await page.waitForTimeout(30);
    const n = await page.$$eval('.sheet:not(.key):not(.homecard) .sq', x => x.length), keys = await page.$$eval('.keygrid > div', x => x.length);
    if (!n || n !== keys) fail(ctx, `worksheet has ${n} questions but ${keys} answers in the key`);
    const ws = await page.$eval('#sheets', e => e.innerText); if (/undefined|NaN|\[object/.test(ws)) fail(ctx, 'broken text on the worksheet');
    if (!QUIET) process.stdout.write(`${t.id} `);
  }

  /* one mini mock per contest grade: all right must give full marks */
  for (const g of grades.filter(g => g.contest && (!ONLY_G || ONLY_G === g.id) && !ONLY_T)) {
    ctx = `mock ${g.id}`;
    await page.goto(`${base}#/m/${g.id}?k=mini`); await page.waitForSelector('.qcard', { timeout: 5000 }).catch(() => fail(ctx, 'mock did not start'));
    const n = await page.evaluate(() => MP._mock() && MP._mock().n);
    for (let i = 0; i < n; i++) {
      const q = await page.evaluate(() => { const q = MP._mock().q; return { a: q.a, c: q.c }; });
      if (q.c) { const vs = await page.$$eval('.choice', bs => bs.map(b => b.dataset.v)); if (new Set(vs).size !== vs.length || !vs.includes(q.a)) fail(`${ctx} q${i + 1}`, 'bad choices: ' + vs.join(' | ')); await page.click(`.choice[data-v="${q.a.replace(/"/g, '\\"')}"]`); }
      else { await page.fill('#mAns', String(q.a)); await page.dispatchEvent('#mAns', 'input'); }
      const next = await page.$('[data-act=mnext]'); if (next) await next.click();
      await page.waitForTimeout(15);
    }
    /* Finish, then confirm the hand-in */
    await page.click('[data-act=mfinish]'); await page.click('[data-act=msubmit]');
    await page.waitForSelector('.result', { timeout: 3000 }).catch(() => fail(ctx, 'mock results did not open'));
    const score = await page.$eval('.result .stat b', e => e.textContent).catch(() => '');
    const m = score.match(/(\d+)\/(\d+)/); if (!m || m[1] !== m[2]) fail(ctx, `all answers right did not give full marks (${score})`);
    /* MPA-26: skills map on the result screen, trends on the contest page */
    const map = await page.$eval('table.skills', e => e.innerText).catch(() => '');
    if (!map || /undefined|NaN/.test(map)) fail(ctx, 'skills map missing or broken: ' + plain(map).slice(0, 120));
    const tq = await page.evaluate(() => { const h = JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test.mocks || []; return h.length ? h[h.length - 1].q.length : 0; });
    if (tq !== n) fail(ctx, `mock history has ${tq} questions, expected ${n}`);
    await page.goto(`${base}#/g/${g.id}`); await page.waitForSelector('.mtrends', { timeout: 3000 }).catch(() => fail(ctx, 'mock trends missing on the contest page'));
    const tr = await page.$eval('.mtrends', e => e.innerText).catch(() => '');
    if (/undefined|NaN/.test(tr)) fail(ctx, 'mock trends text looks wrong: ' + plain(tr).slice(0, 120));
  }

  /* review, grown-up PIN gate and dashboard */
  if (!ONLY_T) {
    ctx = 'review';
    const hasRev = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test.rev || {}).length);
    if (!hasRev) fail(ctx, 'missed questions were not added to the review list');
    ctx = 'grown-ups';
    await page.goto(`${base}#/grownups`); await page.waitForSelector('#pin1');
    await page.fill('#pin1', '2468'); await page.fill('#pin2', '2468'); await page.click('[data-act=pinset]');
    await page.waitForSelector('.dash', { timeout: 3000 }).catch(() => fail(ctx, 'dashboard did not open after setting the PIN'));
    const dash = await page.$eval('.dash', e => e.innerText).catch(() => '');
    if (!/min/.test(dash) || /undefined|NaN/.test(dash)) fail(ctx, 'dashboard text looks wrong: ' + plain(dash).slice(0, 120));
    /* MPA-14: daily goal setting, reminder fields, and the goal card on Home */
    ctx = 'daily goal';
    await page.selectOption('#goalN', '3').catch(() => fail(ctx, 'goal setting missing'));
    await page.waitForTimeout(50);
    const n3 = await page.evaluate(() => (JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test.goal || {}).n);
    if (n3 !== 3) fail(ctx, `goal not saved (${n3})`);
    await page.check('#remindOn').catch(() => fail(ctx, 'reminder opt-in missing'));
    await page.waitForSelector('#remindAt', { timeout: 2000 }).catch(() => fail(ctx, 'reminder time missing after opting in'));
    await page.goto(base); await page.waitForSelector('.goalcard', { timeout: 3000 }).catch(() => fail(ctx, 'goal card missing on Home'));
    const gc = await page.$eval('.goalcard', e => e.innerText).catch(() => '');
    if (!/goal/i.test(gc) || /undefined|NaN/.test(gc)) fail(ctx, 'goal card text looks wrong: ' + plain(gc).slice(0, 120));
  }

  await browser.close(); server.close();
  const secs = Math.round((Date.now() - t0) / 1000);
  console.log(`\n${sel.length} topics × ${LEVELS.length} levels, ${asked} questions answered in ${secs}s. ${fails.length} failure${fails.length === 1 ? '' : 's'}.`);
  if (fails.length) { console.log(fails.slice(0, 50).join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
