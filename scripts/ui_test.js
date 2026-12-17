#!/usr/bin/env node
/* MathPath browser test (MPA-31): plays the real app in headless Chromium and fails on any broken question.

   For every topic and level (Easy, Medium, Hard) it plays one full practice round through the UI:
     - checks the question renders without "undefined", "NaN" or "[object"
     - multiple choice: no duplicate choices, the answer is one of the buttons
     - keypad: the answer can be typed on the keypad (digits, and a decimal point only when the keypad has one)
     - answers right (one question per round is first answered wrong, to exercise the retry and feedback path) and
       checks the app marks it right; then checks the round ends on the results card
   It also plays one mini mock per contest grade (all answers right must score full marks), and one with typical wrong answers
   whose review names each mistake and whose missed problem types join the review list (MPA-43, MPA-10), renders a worksheet with an
   answer key for every topic, opens the review round, the Grown-ups PIN gate and the parent dashboard, checks the contest
   skills map and mock trends (MPA-26) and the daily goal setting and Home goal card (MPA-14).
   Hands-on questions (MPA-21) are answered through the widget's test hook in the topic rounds, and each kind is also played once
   with real input: keyboard for all four, mouse/pointer taps and drags for the number line, the cards and the blocks.
   The contest plan (MPA-28) is made on the Grown-ups page and must show its countdown and this week's steps on Home.
   Contest questions (MPA-27) show the hint ladder (nudge, strategy, full solution) and the lesson page lists strategies.
   After a missed question "Show me how" opens a worked example that fades by level, in one topic per grade (MPA-12).
   The play page, a story adventure with one miss and a 10-fact "beat your best" round are played (MPA-15, in the Grade 1 shard).
   Short lessons (MPA-20): a lesson opens from its topic page, steps forward and back with buttons and arrow keys, pauses, finishes
   and is counted (Kindergarten shard). Back up and restore (MPA-32): the Home notice, a backup download that parses, a restore
   with preview that adds a learner and never lowers stars, a hostile file refused, delete-all behind typed DELETE, and unreadable
   saved data kept aside with a warning. Usage counts (MPA-33): off by default, opt in, a drop-off and a finished round are counted,
   the summary has no names and validates, turning off deletes it. Install (MPA-36): the Home card, "Not now", the install page and
   the welcome when run from the home screen. Spanish (MPA-25): Home, a topic page and a Kindergarten round in Spanish, scored the same,
   read aloud in Spanish, then back to English (Kindergarten shard).
   Problem log (MPA-31): made-up errors are recorded without names, listed, copied and cleared; a missing script shows a message.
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
  const IA_T = await page.evaluate(() => MP.IA_TOPICS || []);
  const sel = topics.filter(t => (!ONLY_G || t.g === ONLY_G) && (!ONLY_T || ONLY_T.split(',').includes(t.id)));
  const t0 = Date.now(); let asked = 0;

  /* type or click an answer for the question on screen */
  async function answer(q, val) {
    if (q.ia) { await page.evaluate(w => MP._iaSolve(w), val === WRONG); await page.click('#iaCheck'); return true; }
    if (q.c) { const b = await page.$(`.choice[data-v="${String(val).replace(/"/g, '\\"')}"]:not([disabled])`); if (!b) return false; await b.click(); return true; }
    for (const ch of String(val)) { const k = await page.$(`.pad [data-v="${ch}"]`); if (!k) return false; await k.click(); }
    await page.click('.pad [data-v="enter"]'); return true;
  }
  const WRONG = '__wrong__';
  const wrongOf = q => q.ia ? WRONG : q.c ? q.c.find(c => c !== q.a) : String(Number(q.a) + 1 === Number(q.a) ? 1 : Math.abs(Math.round(Number(q.a))) + 1);

  for (const t of sel) {
    for (const l of LEVELS) {
      ctx = `${t.id} L${l}`;
      await page.goto(`${base}#/q/${t.id}?l=${l}`); await page.waitForSelector('.qcard', { timeout: 5000 }).catch(() => fail(ctx, 'round did not start'));
      let sawIa = false;
      for (let i = 0; i < 10; i++) {
        const q = await page.evaluate(() => { const q = MP._cur(); return q && { t: q.t, a: q.a, c: q.c, k: q.k, lv: q.lv, gen: q.gen, ia: q.ia ? q.ia.k : null }; });
        if (q && q.ia) sawIa = true;
        if (!q) { fail(ctx, 'no question on screen'); break; }
        const where = `${ctx} q${i + 1} (type ${q.gen})`, shown = await page.$eval('.qcard', e => e.innerText);
        asked++;
        if (/undefined|NaN|\[object/.test(shown)) fail(where, 'broken text: ' + plain(shown).slice(0, 120));
        if (q.a === '' || q.a == null) fail(where, 'empty answer');
        if (q.c) {
          const vs = await page.$$eval('.choice', bs => bs.map(b => b.dataset.v));
          if (new Set(vs).size !== vs.length) fail(where, 'duplicate choices: ' + vs.join(' | '));
          if (!vs.includes(q.a)) fail(where, `answer "${q.a}" is not a choice: ${vs.join(' | ')}`);
        } else if (q.ia) {
          if (!(await page.$('.iaw #iaLive, .iaw svg.nl'))) fail(where, `hands-on ${q.ia} widget did not render`);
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
      if (IA_T.includes(t.id) && !sawIa) fail(ctx, 'no hands-on question in the round (MPA-21)');
    }
    ctx = `${t.id} worksheet`;
    await page.goto(`${base}#/w?t=${t.id}&l=4`); await page.waitForTimeout(30);
    const n = await page.$$eval('.sheet:not(.key):not(.homecard) .sq', x => x.length), keys = await page.$$eval('.keygrid > div', x => x.length);
    if (!n || n !== keys) fail(ctx, `worksheet has ${n} questions but ${keys} answers in the key`);
    const ws = await page.$eval('#sheets', e => e.innerText); if (/undefined|NaN|\[object/.test(ws)) fail(ctx, 'broken text on the worksheet');
    if (!QUIET) process.stdout.write(`${t.id} `);
  }

  /* MPA-27: contest hint ladder (nudge, strategy, then the full solution after a warning) at Hard, the full solution stops the
     question counting toward stars, and the lesson page lists the topic's problem-solving strategies */
  if (!ONLY_T && (!ONLY_G || ONLY_G === 'KA34')) {
    ctx = 'contest hint ladder';
    await page.goto(`${base}#/t/ka34_3`); await page.waitForSelector('.lesson', { timeout: 3000 }).catch(() => fail(ctx, 'lesson page did not open'));
    const lt = await page.$eval('.lesson', e => e.innerText).catch(() => '');
    if (!/Problem-solving strategies/.test(lt) || !/Try each case/.test(lt)) fail(ctx, 'lesson page does not list the problem-solving strategies');
    await page.goto(`${base}#/q/ka34_3?l=3`); await page.waitForSelector('.qcard', { timeout: 5000 }).catch(() => fail(ctx, 'round did not start'));
    if (!(await page.$('#hintBtn'))) fail(ctx, 'no hint button on a Hard contest question');
    else {
      for (let i = 0; i < 2; i++) { await page.click('#hintBtn'); await page.waitForTimeout(20); }
      let st = await page.$$eval('#hintbox .hstage', x => x.map(e => e.innerText));
      if (st.length !== 2 || !/Nudge/.test(st[0]) || !/Strategy/.test(st[1])) fail(ctx, 'first two hints are not nudge and strategy: ' + st.join(' | '));
      await page.click('#hintBtn'); await page.waitForTimeout(20);
      if (!(await page.$('#hintbox .solwarn'))) fail(ctx, 'no warning before the full solution');
      await page.click('#hintBtn'); await page.waitForTimeout(20);
      st = await page.$$eval('#hintbox .hstage', x => x.map(e => e.innerText));
      if (st.length !== 3 || !/Full solution/.test(st[2]) || !/Strategy:/.test(st[2])) fail(ctx, 'full solution step missing or does not name its strategy');
      const q = await page.evaluate(() => { const q = MP._cur(); return { a: q.a, c: q.c, k: q.k }; });
      if (!(await answer(q, q.a))) fail(ctx, 'could not enter the answer');
      await page.waitForTimeout(20);
      const fb = await page.$eval('#fb', e => e.innerText).catch(() => '');
      if (!/does not count/.test(fb)) fail(ctx, 'answer after the full solution was counted: ' + plain(fb).slice(0, 100));
    }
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
  /* MPA-43 / MPA-10: a mock with typical wrong answers names each mistake in the review, counts it in the mix-ups and puts the
     missed problem types on the review list (blanks are not logged) */
  for (const g of grades.filter(g => g.contest && (!ONLY_G || ONLY_G === g.id) && !ONLY_T).slice(0, 1)) {
    ctx = `mock mistakes ${g.id}`;
    const before = await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test; return { mis: Object.values(p.mis || {}).reduce((a, r) => a + r.n, 0), rev: Object.keys(p.rev || {}), misses: Object.values(p.rev || {}).reduce((a, r) => a + (r.misses || 0), 0) }; });
    await page.goto(`${base}#/m/${g.id}?k=mini`); await page.waitForSelector('.qcard', { timeout: 5000 }).catch(() => fail(ctx, 'mock did not start'));
    const n = await page.evaluate(() => MP._mock() && MP._mock().n); let tagged = 0, wrong = 0;
    for (let i = 0; i < n; i++) {
      const q = await page.evaluate(() => { const q = MP._mock().q; return { a: q.a, c: q.c, m: q.m ? Object.keys(q.m) : [] }; });
      const tv = q.c ? q.c.find(c => q.m.includes(String(Number(String(c).replace(/,/g, ''))))) : q.m[0];
      if (tv !== undefined && q.c) { tagged++; wrong++; await page.click(`.choice[data-v="${tv.replace(/"/g, '\\"')}"]`); }
      else if (tv !== undefined) { tagged++; wrong++; await page.fill('#mAns', tv); await page.dispatchEvent('#mAns', 'input'); }
      else if (i === n - 1) { /* leave the last one blank */ }
      else if (q.c) await page.click(`.choice[data-v="${q.a.replace(/"/g, '\\"')}"]`);
      else { await page.fill('#mAns', String(q.a)); await page.dispatchEvent('#mAns', 'input'); }
      const next = await page.$('[data-act=mnext]'); if (next) await next.click();
      await page.waitForTimeout(15);
    }
    await page.click('[data-act=mfinish]'); await page.click('[data-act=msubmit]');
    await page.waitForSelector('.result', { timeout: 3000 }).catch(() => fail(ctx, 'mock results did not open'));
    if (!tagged) fail(ctx, 'no contest problem offered a tagged typical mistake');
    const msgs = await page.$$eval('.rv .fb.no', x => x.length);
    if (msgs !== tagged) fail(ctx, `review shows ${msgs} mistake messages for ${tagged} typical mistakes`);
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test);
    if (Object.values(st.mis || {}).reduce((a, r) => a + r.n, 0) - before.mis !== tagged) fail(ctx, 'mix-up tallies do not match the typical mistakes');
    const added = Object.keys(st.rev || {}).filter(k => !before.rev.includes(k)), misses = Object.values(st.rev || {}).reduce((a, r) => a + (r.misses || 0), 0);
    if (misses - before.misses !== wrong) fail(ctx, `${wrong} wrong mock answers but ${misses - before.misses} misses logged for review (blanks must not count)`);
    if (added.some(k => !k.startsWith(g.id.toLowerCase()))) fail(ctx, 'review list got a problem from another topic');
    if (wrong && !(await page.$('.mrev'))) fail(ctx, 'the result does not say the missed problems come back in Review');
  }

  /* MPA-21: each hands-on kind once with real input (keyboard, and mouse/pointer taps and drags) */
  /* a round has one hands-on question; a topic with two hands-on kinds (g5_1: order and number line) may show either, so try a
     few rounds before giving up */
  async function toIa(topicId, kind) {
    for (let round = 0; round < 6; round++) {
      await page.goto(`${base}#/q/${topicId}?l=2`); await page.reload(); await page.waitForSelector('.qcard', { timeout: 5000 });
      for (let i = 0; i < 10; i++) {
        const q = await page.evaluate(() => { const q = MP._cur(); return q && { a: q.a, c: q.c, ia: q.ia || null }; });
        if (q && q.ia && q.ia.k === kind) return q;
        if (q.ia) await answer({ ia: 1 }, q.a); else if (q.c) await answer(q, q.a); else await answer(q, q.a);
        await page.click('#nextBtn'); await page.waitForTimeout(15);
      }
    }
    return null;
  }
  const okNow = async () => !!(await page.$('.fb.ok'));
  const iaVal = () => page.evaluate(() => MP.IA.value());
  if (!ONLY_T && (!ONLY_G || ONLY_G === '2')) {   /* in the Grade 2 shard, so CI runs it too */
    ctx = 'hands-on number line';
    let q = await toIa('g2_15', 'nline');
    if (!q) fail(ctx, 'no number-line question in a round'); else {
      /* tap: click where the right tick is */
      const box = await page.$eval('.ianl svg.nl', e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
      const n = q.ia.ticks.length, px = box.x + (28 + q.ia.ans * (504 / (n - 1))) * box.w / 560;
      await page.mouse.click(px, box.y + box.h * .54);
      if ((await iaVal()) !== String(q.ia.ans)) fail(ctx, `tapping the line did not place the marker on tick ${q.ia.ans} (got ${await iaVal()})`);
      /* drag the marker away and back with the keyboard */
      await page.mouse.move(px, box.y + box.h * .5); await page.mouse.down(); await page.mouse.move(px + box.w * .3, box.y + box.h * .5, { steps: 4 }); await page.mouse.up();
      if ((await iaVal()) === String(q.ia.ans)) fail(ctx, 'dragging did not move the marker');
      await page.focus('.ianl svg.nl'); await page.keyboard.press('Home');
      for (let i = 0; i < q.ia.ans; i++) await page.keyboard.press('ArrowRight');
      if ((await iaVal()) !== String(q.ia.ans)) fail(ctx, 'arrow keys did not move the marker one tick at a time');
      await page.click('#iaCheck'); await page.waitForTimeout(20);
      if (!(await okNow())) fail(ctx, 'right placement was not accepted');
    }
    ctx = 'hands-on order';
    q = await toIa('g5_1', 'order');
    if (!q) fail(ctx, 'no ordering question in a round'); else {
      const cur = () => page.$$eval('.iaord:not(.ans) .iac', bs => bs.map(b => b.textContent));
      /* drag the last card onto the first: it moves to the front */
      const before = await cur(), bs = await page.$$('.iaord:not(.ans) .iac'), a0 = await bs[bs.length - 1].boundingBox(), b0 = await bs[0].boundingBox();
      await page.mouse.move(a0.x + a0.width / 2, a0.y + a0.height / 2); await page.mouse.down();
      await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(20);
      const after = await cur(); if (after[0] !== before[before.length - 1]) fail(ctx, `drag did not move the card (${before} → ${after})`);
      /* keyboard: move each card left into place */
      for (let i = 0; i < q.ia.ans.length; i++) {
        const o = await cur(); let j = o.indexOf(q.ia.ans[i]);
        if (j > i) { await page.focus(`.iaord:not(.ans) .iac[data-i="${j}"]`); while (j-- > i) await page.keyboard.press('ArrowLeft'); }
      }
      if ((await cur()).join('|') !== q.ia.ans.join('|')) fail(ctx, 'arrow keys did not reorder the cards');
      await page.click('#iaCheck'); await page.waitForTimeout(20);
      if (!(await okNow())) fail(ctx, 'right order was not accepted');
    }
    ctx = 'hands-on sort';
    q = await toIa('g2_4', 'group');
    if (!q) fail(ctx, 'no sorting question in a round'); else {
      await page.click('#iaCheck'); if (!/every card/i.test(await page.$eval('#fb', e => e.innerText))) fail(ctx, 'checking with unsorted cards did not ask to sort them first');
      /* tap a card, then a box (mouse), then move it back with the 0 key */
      await page.click('.iabin.pool .iac[data-i="0"]'); await page.click('.iabin[data-bin="A"] .iabtn');
      if (!(await page.$('.iabin[data-bin="A"] .iac[data-i="0"]'))) fail(ctx, 'tap card then box did not move the card');
      await page.focus('.iac[data-i="0"]'); await page.keyboard.press('0');
      if (!(await page.$('.iabin.pool .iac[data-i="0"]'))) fail(ctx, 'key 0 did not send the card back');
      /* drag card 1 into box B */
      const c1 = await (await page.$('.iac[data-i="1"]')).boundingBox(), bb = await (await page.$('.iabin[data-bin="B"]')).boundingBox();
      await page.mouse.move(c1.x + c1.width / 2, c1.y + c1.height / 2); await page.mouse.down(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height - 15, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(20);
      if (!(await page.$('.iabin[data-bin="B"] .iac[data-i="1"]'))) fail(ctx, 'dragging a card into a box did not move it');
      for (let i = 0; i < q.ia.items.length; i++) { await page.focus(`.iac[data-i="${i}"]`); await page.keyboard.press(q.ia.ans[i] === 'A' ? '1' : '2'); }
      await page.click('#iaCheck'); await page.waitForTimeout(20);
      if (!(await okNow())) fail(ctx, 'right sorting was not accepted');
    }
    ctx = 'hands-on build';
    q = await toIa('g1_8', 'build');
    if (!q) fail(ctx, 'no build-a-number question in a round'); else {
      /* drag a ones block from the tray onto the mat, then take it away with − */
      const src = await (await page.$('.iatray [data-add="1"]')).boundingBox(), mat = await (await page.$('.iamat')).boundingBox();
      await page.mouse.move(src.x + src.width / 2, src.y + src.height / 2); await page.mouse.down(); await page.mouse.move(mat.x + mat.width / 2, mat.y + 30, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(20);
      if ((await iaVal()) !== '0,1') fail(ctx, `dragging a block onto the mat did not add it (${await iaVal()})`);
      await page.click('[data-pm="-1"][data-k="1"]');
      for (let k = 0; k < q.ia.std.length; k++) for (let i = 0; i < q.ia.std[k]; i++) await page.click(`[data-pm="1"][data-k="${k}"]`);
      if ((await iaVal()) !== q.ia.std.join(',')) fail(ctx, `+ buttons did not build ${q.ia.std} (${await iaVal()})`);
      await page.focus('[data-pm="1"][data-k="0"]'); await page.keyboard.press('Enter'); const up1 = await iaVal(); await page.focus('[data-pm="-1"][data-k="0"]'); await page.keyboard.press('Enter');
      if ((await iaVal()) !== q.ia.std.join(',')) fail(ctx, `keyboard + and − did not work (${q.ia.std} → ${up1} → ${await iaVal()})`);
      await page.click('#iaCheck'); await page.waitForTimeout(20);
      if (!(await okNow())) fail(ctx, 'right blocks were not accepted');
    }
    /* MPA-40: counters on plates and fraction pieces on a strip */
    const dragTo = async (from, to, dy) => {
      const a = await (await page.$(from)).boundingBox(), b = await (await page.$(to)).boundingBox();
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + (dy || b.height / 2), { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(20);
    };
    ctx = 'hands-on counters on plates';
    q = await toIa('g3_4', 'make');
    if (!q) fail(ctx, 'no build-it question in a round'); else {
      await page.click('#iaCheck'); if (!/counters first/i.test(await page.$eval('#fb', e => e.innerText))) fail(ctx, 'checking with empty plates did not ask for counters');
      await dragTo('.iatray [data-add]', '.iacol[data-col="1"]', 40);
      if ((await iaVal()) !== '1,0,0,0,0') fail(ctx, `dragging a counter onto a plate did not add it (${await iaVal()})`);
      await dragTo('.iacol[data-col="1"] [data-rm]', '.iacol[data-col="0"]', 40);
      if (!(await page.$('.iacol[data-col="0"] [data-rm]')) || (await page.$('.iacol[data-col="1"] [data-rm]'))) fail(ctx, 'dragging a counter to another plate did not move it');
      await page.click('[data-pm="-1"][data-k="0"]');
      for (let k = 0; k < q.ia.std.length; k++) for (let i = 0; i < q.ia.std[k]; i++) { if (i % 2) await page.click(`.iacol[data-col="${k}"] .iahd`); else { await page.focus(`[data-pm="1"][data-k="${k}"]`); await page.keyboard.press('Enter'); } }
      if ((await iaVal()) !== q.ia.std.join(',')) fail(ctx, `tapping plates and + did not build ${q.ia.std} (${await iaVal()})`);
      await page.click('#iaCheck'); await page.waitForTimeout(20);
      if (!(await okNow())) fail(ctx, 'right groups were not accepted');
    }
    ctx = 'hands-on fraction pieces';
    q = await toIa('g4_9', 'make');
    if (!q) fail(ctx, 'no fraction-piece question in a round'); else {
      await dragTo('.iatray [data-add]', '.iafbar');
      if ((await iaVal()) !== '1') fail(ctx, `dragging a piece onto the strip did not add it (${await iaVal()})`);
      await dragTo('.iafbar [data-rm]', '.qprompt');
      if ((await iaVal()) !== null) fail(ctx, 'dragging a piece off the strip did not take it away');
      const most = q.ia.whole * q.ia.bars; for (let i = 0; i < most; i++) await page.click('[data-pm="1"]');
      if (!(await page.$('[data-pm="1"][disabled]'))) fail(ctx, 'a full strip still takes pieces');
      for (let i = most; i > q.ia.std[0]; i--) await page.click('[data-pm="-1"]');
      await page.click('#iaCheck'); await page.waitForTimeout(20);
      if (!(await okNow())) fail(ctx, 'right pieces were not accepted');
    }
  }

  /* MPA-12: "Show me how" after a missed question, at every level, in one topic per grade. Easy: objects picture and every step;
     Medium: drawn model, the last step hidden until "Check my thinking"; Hard: no picture, one step at a time */
  const cur = () => page.evaluate(() => { const q = MP._cur(); return q && { a: q.a, c: q.c, k: q.k, lv: q.lv, ia: q.ia ? q.ia.k : null }; });
  async function missIt() {
    for (let k = 0; k < 4; k++) {
      if (await page.$('#nextBtn')) return true;
      const q = await cur();
      if (q.c && !q.ia) { const v = await page.$$eval('.choice:not([disabled])', (bs, a) => bs.map(b => b.dataset.v).filter(v => v !== a), q.a); if (!v.length) return false; await answer(q, v[0]); }
      else await answer(q, wrongOf(q));
      await page.waitForTimeout(20);
    }
    return !!(await page.$('#nextBtn'));
  }
  const WK_T = { K: 'k6', 1: 'g1_5', 2: 'g2_7', 3: 'g3_9', 4: 'g4_9', 5: 'g5_9' };
  for (const g of Object.keys(WK_T).filter(g => !ONLY_T && (!ONLY_G || ONLY_G === g))) {
    for (const l of [1, 2, 3]) {
      ctx = `show me how ${WK_T[g]} L${l}`;
      await page.goto(`${base}#/q/${WK_T[g]}?l=${l}`); await page.waitForSelector('.qcard', { timeout: 5000 }).catch(() => fail(ctx, 'round did not start'));
      const before = await page.evaluate(() => ((JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test.wk || {}).n || 0));
      if (!(await missIt())) { fail(ctx, 'could not miss the question'); continue; }
      const btn = await page.$('#wkBtn'); if (!btn) { fail(ctx, 'no "Show me how" button after a missed question'); continue; }
      await btn.click(); await page.waitForSelector('.wk', { timeout: 2000 }).catch(() => fail(ctx, 'worked example did not open'));
      const txt = await page.$eval('.wk', e => e.innerText).catch(() => '');
      if (/undefined|NaN|\[object/.test(txt)) fail(ctx, 'broken text in the worked example: ' + plain(txt).slice(0, 120));
      const steps = () => page.$$eval('.wk-steps li:not(.wk-mine)', x => x.length), pic = !!(await page.$('.wk .wk-pic'));
      const s0 = await steps(), more = await page.$('#wkMore');
      if (l === 1 && (more || s0 < 2)) fail(ctx, `Easy should show every step at once (${s0} shown, more button: ${!!more})`);
      if (l === 1 && !pic && g === 'K') fail(ctx, 'Easy example has no objects picture');
      if (l === 2 && (!more || !(await page.$('.wk-mine')))) fail(ctx, 'Medium should leave the last step for the child');
      if (l === 3 && (pic || s0 !== 1 || !more)) fail(ctx, `Hard should show numbers only, one step at a time (picture: ${pic}, steps: ${s0})`);
      for (let k = 0; k < 8 && (await page.$('#wkMore')); k++) { await page.click('#wkMore'); await page.waitForTimeout(15); }
      if (l > 1 && (await steps()) <= s0) fail(ctx, 'revealing steps did not add a step');
      const after = await page.evaluate(() => ((JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test.wk || {}).n || 0));
      if (after !== before + 1) fail(ctx, 'opening the example was not counted');
      await page.click('#wkBtn'); if (await page.$('.wk')) fail(ctx, 'the example did not close');
    }
  }

  /* MPA-15: play hub, a story adventure (one question missed on purpose: the story still moves on) and a fact game */
  if (!ONLY_T && (!ONLY_G || ONLY_G === '1')) {
    ctx = 'play hub';
    await page.goto(`${base}#/play`); await page.waitForSelector('.fsets', { timeout: 3000 }).catch(() => fail(ctx, 'play page did not open'));
    if ((await page.$$('.fset')).length < 7) fail(ctx, 'fact sets missing');
    if (!(await page.$('a[href^="#/s/"]'))) fail(ctx, 'no story start button');
    ctx = 'story adventure';
    await page.goto(`${base}#/s/g1_5?l=1`); await page.waitForSelector('.scene', { timeout: 3000 }).catch(() => fail(ctx, 'story did not start'));
    for (let i = 0; i < 5; i++) {
      const q = await cur(); if (!q) { fail(ctx, 'no question'); break; }
      const scene = await page.$eval('.scene', e => e.innerText).catch(() => '');
      if (!new RegExp(`Part ${i + 1} of 5`).test(scene) || /undefined|NaN/.test(scene)) fail(ctx, `scene ${i + 1} looks wrong: ` + plain(scene).slice(0, 100));
      if (i === 1) await missIt(); else await answer(q, q.a);
      await page.waitForTimeout(20);
      const line = await page.$eval('.fb.story', e => e.innerText).catch(() => '');
      if (!line) fail(ctx, `no story line after question ${i + 1}`);
      const nb = await page.$('#nextBtn'); if (!nb) { fail(ctx, 'no Next button'); break; }
      await nb.click(); await page.waitForTimeout(15);
    }
    const end = await page.$eval('.result', e => e.innerText).catch(() => '');
    if (!/The end/.test(end) || !/4\/5/.test(end)) fail(ctx, 'story ending looks wrong: ' + plain(end).slice(0, 120));
    ctx = 'beat your best';
    await page.goto(`${base}#/f/add20?l=2`); await page.waitForSelector('.fhead', { timeout: 3000 }).catch(() => fail(ctx, 'fact game did not start'));
    for (let i = 0; i < 10; i++) {
      const q = await cur(); if (!q) { fail(ctx, 'no question'); break; }
      if (!/^\d+$/.test(q.a)) fail(ctx, 'not a fact: ' + q.a);
      await answer(q, q.a); await page.waitForTimeout(15);
      const nb = await page.$('#nextBtn'); if (!nb) { fail(ctx, 'no Next button'); break; }
      await nb.click(); await page.waitForTimeout(15);
    }
    const fr = await page.$eval('.result', e => e.innerText).catch(() => '');
    if (!/10 right on the first try/.test(fr)) fail(ctx, 'fact score looks wrong: ' + plain(fr).slice(0, 120));
    const pr = await page.evaluate(() => JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test);
    if (!pr.fbest || !pr.fbest['add20:2'] || pr.fbest['add20:2'].ok !== 10) fail(ctx, 'personal best not saved');
    if (!pr.modes || pr.modes.s.start !== 1 || pr.modes.s.done !== 1 || pr.modes.f.done !== 1) fail(ctx, 'mode use not counted: ' + JSON.stringify(pr.modes));
  }

  /* MPA-20: short lessons */
  if (!ONLY_T && (!ONLY_G || ONLY_G === 'K')) {
    ctx = 'short lesson';
    await page.goto(`${base}#/t/k6`); await page.waitForSelector('.lsbtn', { timeout: 3000 }).catch(() => fail(ctx, 'no lesson button on the topic page'));
    await page.click('.lsbtn'); await page.waitForSelector('.ls-stage', { timeout: 3000 }).catch(() => fail(ctx, 'lesson did not open'));
    const n = await page.evaluate(() => MP.LESSONS.k6.scenes.length);
    const capOf = () => page.$eval('#lsCap', e => e.innerText).catch(() => '');
    const c1 = await capOf();
    if (!c1 || /undefined|NaN/.test(c1)) fail(ctx, 'first caption missing or broken');
    if (!(await page.$('.ls-stage [role="img"][aria-label]'))) fail(ctx, 'lesson picture has no text alternative');
    await page.click('[data-act="lsplay"]'); await page.waitForTimeout(30);
    if (!/Play/.test(await page.$eval('[data-act="lsplay"]', b => b.innerText))) fail(ctx, 'pause did not pause');
    await page.click('[data-act="lsnext"]'); await page.waitForTimeout(30);
    if ((await capOf()) === c1 || !/Part 2 of/.test(await page.$eval('.lsplay', e => e.innerText))) fail(ctx, 'Next did not move to scene 2');
    await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(30);
    if ((await capOf()) !== c1) fail(ctx, '← key did not go back');
    for (let i = 0; i < n; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(25); }
    await page.waitForSelector('.ls-end', { timeout: 2000 }).catch(() => fail(ctx, 'lesson did not reach the end screen'));
    if (!(await page.$('.ls-end a[href^="#/q/k6"]'))) fail(ctx, 'no Practice button at the end');
    const lw = await page.evaluate(() => (JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test.lessons || {}).k6);
    if (!lw || lw.n !== 1 || lw.done !== 1) fail(ctx, 'lesson view not counted: ' + JSON.stringify(lw));
    /* every lesson opens and every scene renders through the app */
    for (const id of await page.evaluate(() => Object.keys(MP.LESSONS))) {
      await page.goto(`${base}#/lesson/${id}`); await page.waitForSelector('.ls-stage', { timeout: 3000 }).catch(() => fail(ctx, id + ' did not open'));
      const k = await page.evaluate(i => MP.LESSONS[i].scenes.length, id);
      for (let i = 0; i < k; i++) {
        const txt = await page.$eval('.lsplay', e => e.innerText).catch(() => '');
        if (/undefined|NaN|\[object/.test(txt)) fail(ctx, `${id} scene ${i + 1} looks broken`);
        await page.click('[data-act="lsnext"]'); await page.waitForTimeout(10);
      }
      if (!(await page.$('.ls-end'))) fail(ctx, id + ' did not finish');
    }
  }

  /* MPA-25: Spanish. Home, a topic and a Kindergarten round in Spanish (prompts translated, answers still scored), read-aloud in
     Spanish, the page language set for screen readers, and back to English. */
  if (!ONLY_T && (!ONLY_G || ONLY_G === 'K')) {
    ctx = 'spanish';
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('mathpath:v1')); s.profiles.Test.lang = 'es'; localStorage.setItem('mathpath:v1', JSON.stringify(s)); });
    await page.addInitScript(() => { window._said = []; const ss = window.speechSynthesis; if (ss) ss.speak = u => window._said.push([u.lang, u.text]); });
    await page.goto(base); await page.reload(); await page.waitForTimeout(80);
    if ((await page.evaluate(() => document.documentElement.lang)) !== 'es') fail(ctx, 'page language is not es');
    const home = await page.$eval('#app', e => e.innerText).catch(() => '');
    if (!/Hola, Test/.test(home) || !/Kínder/.test(home) || /Pick a grade/.test(home)) fail(ctx, 'Home is not in Spanish: ' + plain(home).slice(0, 120));
    await page.goto(`${base}#/t/k6`); await page.waitForTimeout(50);
    if (!/Entender la suma/.test(await page.$eval('#app', e => e.innerText))) fail(ctx, 'topic page is not in Spanish');
    await page.goto(`${base}#/q/k6?l=2`); await page.waitForTimeout(80);
    let es = 0;
    for (let i = 0; i < 10; i++) {
      const q = await page.evaluate(() => MP._cur()); if (!q) break;
      const shown = await page.$eval('.qprompt', e => e.innerText).catch(() => '');
      if (!/\b(How|What|Which|many|There|has|the|and|more|are)\b/.test(shown)) es++;
      if (/undefined|NaN/.test(shown)) fail(ctx, 'broken prompt: ' + shown);
      if (q.ia) { await page.evaluate(() => MP._iaSolve(false)); await page.click('#iaCheck'); }
      else if (q.c) await page.click(`[data-act="ch"][data-v="${String(q.a).replace(/"/g, '&quot;')}"]`);
      else { for (const ch of String(q.a)) await page.click(`[data-act="k"][data-v="${ch}"]`); await page.click('[data-act="k"][data-v="enter"]'); }
      await page.waitForTimeout(40);
      if (!(await page.$('.fb.ok'))) { fail(ctx, `right answer ${q.a} not marked right in Spanish`); break; }
      await page.click('[data-act="next"]'); await page.waitForTimeout(40);
    }
    if (es < 8) fail(ctx, `only ${es} of 10 Kindergarten prompts were shown without English`);
    const said = await page.evaluate(() => window._said || []);
    if (!said.some(([l, t]) => /^es/.test(l) && /[áéíóúñ¿]|cuánto|más|menos/i.test(t))) fail(ctx, 'nothing was read aloud in Spanish');
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('mathpath:v1')); s.profiles.Test.lang = 'en'; localStorage.setItem('mathpath:v1', JSON.stringify(s)); });
    await page.goto(base); await page.reload(); await page.waitForTimeout(50);
    if ((await page.evaluate(() => document.documentElement.lang)) !== 'en' || !/Pick a grade/.test(await page.$eval('#app', e => e.innerText))) fail(ctx, 'did not switch back to English');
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
    const gtxt = await page.$eval('#app', e => e.innerText).catch(() => '');
    if (!/Play modes/.test(gtxt) || !/Show me how/.test(gtxt)) fail(ctx, 'play modes and "Show me how" counts missing on the Grown-ups page (MPA-15, MPA-12)');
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
    /* MPA-28: contest plan on the Grown-ups page, countdown and this week's steps on Home, calendar file */
    ctx = 'contest plan';
    await page.goto(`${base}#/grownups`);
    /* the page reloaded, so the Grown-ups area is locked again: open it with the PIN */
    if (await page.$('[data-act="pinok"]')) { await page.fill('#pin1', '2468'); await page.click('[data-act="pinok"]'); }
    await page.waitForSelector('#planDate', { timeout: 3000 }).catch(() => fail(ctx, 'contest plan form missing'));
    const mk = await page.$('[data-act="planmake"]'); if (!mk || !(await mk.isDisabled())) fail(ctx, 'plan can be made before a date is entered and checked');
    const date = await page.evaluate(() => { const d = new Date(Date.now() + 40 * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
    await page.fill('#planDate', date); await page.waitForTimeout(30);
    if (!(await page.$eval('[data-act="planmake"]', b => b.disabled))) fail(ctx, 'plan can be made before the date is confirmed on the official site');
    await page.check('#planOk'); await page.waitForTimeout(30);
    await page.click('[data-act="planmake"]'); await page.waitForTimeout(50);
    const cp = await page.evaluate(() => JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test.cplan);
    if (!cp || !cp.weeks || cp.weeks.length !== 6 || !cp.weeks.every(w => w.t.length === 2)) fail(ctx, 'plan not saved with 6 weekly steps: ' + JSON.stringify(cp && cp.weeks && cp.weeks.length));
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 3000 }).catch(() => null), page.click('[data-act="planics"]')]);
    if (!dl || dl.suggestedFilename() !== 'mathpath-contest-plan.ics') fail(ctx, 'mock-session calendar file was not offered');
    const gp = await page.$eval('.ptable', e => e.textContent).catch(() => ''); if (!gp || /undefined|NaN/.test(gp)) fail(ctx, 'whole plan table missing or broken');
    await page.goto(base); await page.waitForSelector('.planc', { timeout: 3000 }).catch(() => fail(ctx, 'countdown card missing on Home'));
    const pc = await page.$eval('.planc', e => e.innerText).catch(() => '');
    if (!/40\s*days to go/.test(pc) || !/This week|Mock day/.test(pc) || /undefined|NaN/.test(pc)) fail(ctx, 'countdown card text looks wrong: ' + plain(pc).slice(0, 160));
    /* this week's mock step counts as done once a mock of the plan's grade is handed in this week. Only the shard for that grade
       played one above (--grade runs one contest grade or none), so hand in a mini mock here when none was, then check Home again */
    if (!/(Mini|Full) mock/.test(pc)) fail(ctx, 'this week\'s mock step missing: ' + plain(pc).slice(0, 200));
    const played = await page.evaluate(g => (JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test.mocks || []).some(m => m.g === g), cp && cp.g);
    if (!played && cp && cp.g) {
      if (/\(done\)/.test(pc)) fail(ctx, 'mock step counted as done before any mock of ' + cp.g + ' was handed in');
      await page.goto(`${base}#/m/${cp.g}?k=mini`); await page.waitForSelector('[data-act=mfinish]', { timeout: 5000 }).catch(() => fail(ctx, 'plan grade mock did not start'));
      await page.click('[data-act=mfinish]'); await page.click('[data-act=msubmit]');
      await page.waitForSelector('.result', { timeout: 3000 }).catch(() => fail(ctx, 'plan grade mock results did not open'));
      await page.goto(base); await page.waitForSelector('.planc', { timeout: 3000 }).catch(() => fail(ctx, 'countdown card missing on Home after the mock'));
    }
    const pc2 = await page.$eval('.planc', e => e.innerText).catch(() => '');
    if (!/(Mini|Full) mock[^]*\(done\)/.test(pc2)) fail(ctx, 'this week\'s mock step not counted as done after a mock was handed in: ' + plain(pc2).slice(0, 200));

    /* MPA-33: usage counts are off until a grown-up opts in; a round left early is a drop-off, a finished round is counted with
       its accuracy; the summary shown and downloaded has no names; turning off deletes the counts.
       MPA-36: install card on Home after a round (Not now hides it), the install page, and the welcome when run from the home screen */
    ctx = 'usage counts';
    const stA = () => page.evaluate(() => JSON.parse(localStorage.getItem('mathpath:v1')));
    const an0 = (await stA()).an;
    if (an0 && an0.on) fail(ctx, 'counting is on before a grown-up opted in');
    await page.goto(`${base}#/grownups`);
    if (await page.$('[data-act="pinok"]')) { await page.fill('#pin1', '2468'); await page.click('[data-act="pinok"]'); }
    await page.waitForSelector('#anToggle', { timeout: 3000 }).catch(() => fail(ctx, 'opt-in switch missing on the Grown-ups page'));
    if (await page.$eval('#anToggle', e => e.checked).catch(() => true)) fail(ctx, 'opt-in switch is on by default');
    await page.check('#anToggle'); await page.waitForTimeout(40);
    if (!((await stA()).an || {}).on) fail(ctx, 'opting in was not saved');
    await page.goto(`${base}#/q/k1?l=2`); await page.waitForSelector('.qcard', { timeout: 5000 });
    await page.goto(base); await page.waitForTimeout(30);
    await page.goto(`${base}#/q/k1?l=1`); await page.waitForSelector('.qcard', { timeout: 5000 });
    for (let i = 0; i < 10; i++) {
      const q = await page.evaluate(() => { const q = MP._cur(); return q && { a: q.a, c: q.c, ia: q.ia ? 1 : null }; });
      if (!q) break;
      if (!(await page.$('#nextBtn'))) await answer(q, q.a);
      await page.waitForTimeout(15); const nb = await page.$('#nextBtn'); if (!nb) break; await nb.click(); await page.waitForTimeout(15);
    }
    const anW = Object.values((await stA()).an.wk || {})[0] || {};
    if (!(anW.st && anW.st.p === 2 && anW.fin && anW.fin.p === 1)) fail(ctx, 'practice rounds started/finished not counted: ' + JSON.stringify([anW.st, anW.fin]));
    if (!(anW.quit && anW.quit.p && anW.quit.p[0] === 1)) fail(ctx, 'a round left at question 1 was not counted as a drop-off: ' + JSON.stringify(anW.quit));
    if (!(anW.lv && anW.lv[1] === 1 && anW.lv[2] === 1)) fail(ctx, 'levels chosen not counted: ' + JSON.stringify(anW.lv));
    if (!(anW.oc && anW.oc[1] && Object.values(anW.oc[1])[0][1] === 10)) fail(ctx, 'round accuracy not counted: ' + JSON.stringify(anW.oc));
    await page.goto(`${base}#/grownups`);
    if (await page.$('[data-act="pinok"]')) { await page.fill('#pin1', '2468'); await page.click('[data-act="pinok"]'); }
    await page.waitForSelector('.ansum', { timeout: 3000, state: 'attached' }).catch(() => fail(ctx, 'summary not shown to the grown-up'));
    const shownSum = await page.$eval('.ansum', e => e.textContent).catch(() => '');
    if (!/mathpath-usage/.test(shownSum) || /Test|🦊/.test(shownSum)) fail(ctx, 'summary shown looks wrong or has a name in it');
    const [adl] = await Promise.all([page.waitForEvent('download', { timeout: 3000 }).catch(() => null), page.click('[data-act="andown"]')]);
    if (!adl || !/^mathpath-usage-\d{4}-\d{2}-\d{2}\.json$/.test(adl.suggestedFilename())) fail(ctx, 'summary file was not offered');
    else {
      const txt = fs.readFileSync(await adl.path(), 'utf8');
      if (/Test|🦊/.test(txt) || !(await page.evaluate(t => MP.AN.validate(t).ok, txt))) fail(ctx, 'downloaded summary has a name in it or does not validate');
    }
    page.once('dialog', d => d.accept());
    await page.uncheck('#anToggle'); await page.waitForTimeout(60);
    if ((await stA()).an) fail(ctx, 'turning counting off did not delete the counts');

    /* MPA-31: an error in the app is recorded without names, shown to grown-ups, copied and cleared; a page that cannot open says so.
       Runs in its own browser profile, because errors are made on purpose here. */
    ctx = 'problem log';
    {
      const c2 = await browser.newContext({ viewport: { width: 420, height: 900 } }), p2 = await c2.newPage();
      await p2.goto(base);
      await p2.evaluate(() => localStorage.setItem('mathpath:v1', JSON.stringify({ v: 2, profiles: { Zelda: { name: 'Zelda', av: '🦊', prog: {} } }, current: 'Zelda' })));
      await p2.goto(`${base}#/t/g1_5`); await p2.reload(); await p2.waitForSelector('.lesson', { timeout: 3000 }).catch(() => fail(ctx, 'topic page did not open'));
      await p2.evaluate(() => { for (let i = 0; i < 3; i++) setTimeout(() => { throw new Error('made up problem for Zelda'); }); Promise.reject(new TypeError('promise problem')); });
      await p2.waitForTimeout(80);
      const list = await p2.evaluate(() => MPERR.read()), raw = JSON.stringify(list);
      if (list.length !== 2 || !list.some(e => e.n === 3 && /made up problem for \(name\)/.test(e.m)) || !list.some(e => /TypeError: promise problem/.test(e.m))) fail(ctx, 'errors not recorded as expected: ' + raw);
      if (/Zelda|Mozilla|http/.test(raw) || !list.every(e => e.p === 't/g1_5')) fail(ctx, 'recorded a name, address or full user agent, or the wrong screen: ' + raw);
      await p2.goto(`${base}#/grownups`); await p2.fill('#pin1', '2468'); if (await p2.$('#pin2')) await p2.fill('#pin2', '2468');
      await p2.click('.gate .btn.go'); await p2.waitForSelector('[data-act="errcopy"]', { timeout: 3000 }).catch(() => fail(ctx, 'problems not listed on the Grown-ups page'));
      if (!/App problems \(2\)/.test(await p2.$eval('#app', e => e.innerText))) fail(ctx, 'problem count not shown');
      await p2.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }));
      await p2.click('[data-act="errcopy"]'); if (!/problem report \(2\)/.test(await p2.$eval('#errOut', e => e.value).catch(() => ''))) fail(ctx, 'copy gave no text');
      await p2.click('[data-act="errclear"]'); await p2.waitForTimeout(30);
      if (await p2.evaluate(() => MPERR.read().length) || !/App problems \(0\)/.test(await p2.$eval('#app', e => e.innerText))) fail(ctx, 'clear did not empty the list');
      /* a script that does not load: the page says so, keeps the progress, and opens again once the file is back */
      await c2.route('**/app.js', r => r.abort());
      await p2.evaluate(() => navigator.serviceWorker.getRegistrations().then(rs => Promise.all(rs.map(r => r.unregister())))); await p2.evaluate(() => caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))));
      await p2.reload(); await p2.waitForSelector('#rescue', { timeout: 4000 }).catch(() => fail(ctx, 'no message when the app could not load'));
      if (!(await p2.evaluate(() => MPERR.read().some(e => /did not load/.test(e.m) && e.w === 'app.js')))) fail(ctx, 'a script that did not load was not recorded');
      await c2.unroute('**/app.js'); await p2.click('#rescueBtn'); await p2.waitForSelector('.grades', { timeout: 4000 }).catch(() => fail(ctx, 'Try again did not open Home'));
      await c2.close();
    }

    ctx = 'install';
    await page.goto(base); await page.waitForSelector('.instnote', { timeout: 3000 }).catch(() => fail(ctx, 'no install card on Home after a finished round'));
    const ic = await page.$eval('.instnote', e => e.innerText).catch(() => '');
    if (!/home screen/.test(ic) || !(await page.$('.instnote a[href="#/install"]'))) fail(ctx, 'install card text or link wrong: ' + plain(ic).slice(0, 120));
    await page.click('.instnote [data-act="instlater"]').catch(() => { }); await page.waitForTimeout(30);
    if (await page.$('.instnote')) fail(ctx, 'install card still shown after "Not now"');
    if (!((await stA()).inst || {}).snooze) fail(ctx, '"Not now" not saved');
    await page.goto(`${base}#/install`); await page.waitForSelector('.isteps li', { timeout: 3000 }).catch(() => fail(ctx, 'install page has no steps'));
    const ip = await page.$eval('#app', e => e.innerText).catch(() => '');
    if (!/Why install/.test(ip) || /undefined|NaN/.test(ip)) fail(ctx, 'install page text looks wrong: ' + plain(ip).slice(0, 160));
    await page.evaluate(() => { Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }); location.hash = '#/'; });
    await page.waitForSelector('.instnote', { timeout: 3000 }).catch(() => fail(ctx, 'no welcome when run from the home screen'));
    if (!/on your home screen/.test(await page.$eval('.instnote', e => e.innerText).catch(() => ''))) fail(ctx, 'welcome text wrong');
    await page.click('[data-act="instok"]').catch(() => { }); await page.waitForTimeout(30);
    if (await page.$('.instnote')) fail(ctx, 'welcome still shown after "Got it"');
    await page.reload(); await page.waitForTimeout(40);

    /* MPA-32: Home notice, back up, restore with preview (merge only), hostile file, delete all, unreadable data kept aside */
    ctx = 'backup';
    await page.goto(base); await page.waitForSelector('.bknote', { timeout: 3000 }).catch(() => fail(ctx, 'progress-lives-on-this-device notice missing on Home'));
    await page.click('.bknote [data-act="bkseen"]').catch(() => { }); await page.waitForTimeout(30);
    if (await page.$('.bknote')) fail(ctx, 'notice did not go away after "Got it"');
    await page.goto(`${base}#/grownups`);
    if (await page.$('[data-act="pinok"]')) { await page.fill('#pin1', '2468'); await page.click('[data-act="pinok"]'); }
    await page.waitForSelector('.bkcard', { timeout: 3000 }).catch(() => fail(ctx, 'back up card missing'));
    const [bdl] = await Promise.all([page.waitForEvent('download', { timeout: 3000 }).catch(() => null), page.click('[data-act="bkdown"]')]);
    let bk = null;
    if (!bdl || !/^mathpath-backup-\d{4}-\d{2}-\d{2}\.json$/.test(bdl.suggestedFilename())) fail(ctx, 'backup file was not offered');
    else { try { bk = JSON.parse(fs.readFileSync(await bdl.path(), 'utf8')); } catch (e) { fail(ctx, 'backup file is not JSON'); } }
    const st0 = await page.evaluate(() => JSON.parse(localStorage.getItem('mathpath:v1')));
    if (bk && (bk.kind !== 'mathpath-backup' || !bk.data.profiles.Test || /"pin"/.test(JSON.stringify(bk)))) fail(ctx, 'backup content looks wrong');
    if (!st0.bkAt) fail(ctx, 'backup time not recorded');
    if (bk) {
      /* the file gets a new learner and LOWER stars for Test: restoring must add Zoe and keep Test's stars */
      const ids = Object.keys(st0.profiles.Test.prog), id0 = ids[0];
      bk.data.profiles.Zoe = { name: 'Zoe', av: '🐸', prog: { k1: { best: 2, att: 1, date: 1 } } };
      ids.forEach(id => { bk.data.profiles.Test.prog[id] = { best: 0, att: 0, date: 0 }; });
      await page.setInputFiles('#bkFile', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(bk)) });
      await page.waitForSelector('.bkprev', { timeout: 3000 }).catch(() => fail(ctx, 'restore preview did not show'));
      const pvt = await page.$eval('.bkprev', e => e.innerText).catch(() => '');
      if (!/Zoe/.test(pvt) || !/New learner/.test(pvt) || /undefined|NaN/.test(pvt)) fail(ctx, 'preview text looks wrong: ' + plain(pvt).slice(0, 200));
      await page.click('[data-act="bkrestore"]'); await page.waitForTimeout(50);
      const st1 = await page.evaluate(() => JSON.parse(localStorage.getItem('mathpath:v1')));
      if (!st1.profiles.Zoe || st1.profiles.Zoe.prog.k1.best !== 2) fail(ctx, 'restore did not add the new learner');
      if (id0 && st1.profiles.Test.prog[id0].best !== st0.profiles.Test.prog[id0].best) fail(ctx, 'restore lowered stars');
      if (st1.current !== 'Test') fail(ctx, 'restore switched the learner');
      if (!/Restored/.test(await page.$eval('.bkcard', e => e.innerText))) fail(ctx, 'no restore confirmation');
    }
    await page.setInputFiles('#bkFile', { name: 'evil.json', mimeType: 'application/json', buffer: Buffer.from('{"kind":"mathpath-backup","v":1,"at":1,"data":{"profiles":{"__proto__":{"prog":{}}}}}') });
    await page.waitForTimeout(150);
    if (await page.$('.bkprev') || !/❌/.test(await page.$eval('.bkcard', e => e.innerText))) fail(ctx, 'a hostile file was not refused');
    await page.click('.bkdel summary'); await page.fill('#delConfirm', 'delete'); await page.click('[data-act="bkwipe"]'); await page.waitForTimeout(30);
    if (!(await page.evaluate(() => JSON.parse(localStorage.getItem('mathpath:v1')).profiles.Test))) fail(ctx, 'data deleted without typing DELETE exactly');
    await page.click('.bkdel summary').catch(() => { }); await page.fill('#delConfirm', 'DELETE'); await page.click('[data-act="bkwipe"]'); await page.waitForTimeout(50);
    const st2 = await page.evaluate(() => JSON.parse(localStorage.getItem('mathpath:v1')));
    if (Object.keys(st2.profiles).length || !/#\/who/.test(page.url())) fail(ctx, 'delete all did not clear the learners');
    await page.evaluate(() => localStorage.setItem('mathpath:v1', '{broken'));
    await page.reload(); await page.waitForTimeout(80);
    const wv = await page.$eval('#warn', e => !e.hidden && e.innerText).catch(() => '');
    if (!/could not be read/.test(wv || '')) fail(ctx, 'no warning for unreadable saved data');
    if ((await page.evaluate(() => localStorage.getItem('mathpath:v1:unreadable'))) !== '{broken') fail(ctx, 'unreadable data was not kept aside');
  }

  await browser.close(); server.close();
  const secs = Math.round((Date.now() - t0) / 1000);
  console.log(`\n${sel.length} topics × ${LEVELS.length} levels, ${asked} questions answered in ${secs}s. ${fails.length} failure${fails.length === 1 ? '' : 's'}.`);
  if (fails.length) { console.log(fails.slice(0, 50).join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
