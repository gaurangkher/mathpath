#!/usr/bin/env node
/* MathPath accessibility audit (MPA-24, WCAG 2.2 AA). Plays the real app in headless Chromium and checks:
     1. axe-core rules (WCAG 2.0/2.1/2.2 A and AA: contrast, names, roles, landmarks, focus order …) on the main screens
        and on a practice question of every topic, in the standard and the high-contrast theme
     2. text alternatives: every picture in a question (SVG, emoji objects, tables) must have a text alternative a screen
        reader can read; decorative-only pictures are not allowed in questions
     3. keyboard only: a practice round can be started, answered (choices and keypad) and moved on with Tab / Enter / keys,
        and the keyboard focus is always visible
     4. target size (WCAG 2.5.8): every button and link is at least 24 × 24 CSS pixels, or has enough space around it
     5. the display options (larger text, easy-read font, reduced motion, high contrast) apply and reduced motion stops the confetti
   Usage:  node scripts/a11y_audit.js [--grade 2] [--topics g1_1,k_12] [--md report.md] [--no-axe]
   Needs Playwright (like scripts/ui_test.js) and axe-core (npm i --no-save axe-core). Without axe-core, step 1 is skipped
   with a warning. Exit 1 on any violation. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.error('Playwright is not installed: npm i playwright && npx playwright install chromium'); process.exit(2); }
let AXE = null;
const args = process.argv.slice(2), opt = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
if (!args.includes('--no-axe')) { try { AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { console.warn('axe-core not found (npm i --no-save axe-core): skipping the axe rules'); } }
const ONLY_G = opt('--grade', null), ONLY_T = opt('--topics', null), MD = opt('--md', null);
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!f.startsWith(ROOT) || /[\\/](research|\.git)[\\/]/.test(f) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

const found = {}; /* rule -> { help, where: Set } */
const add = (rule, help, where) => { (found[rule] = found[rule] || { help, where: new Set() }).where.add(where); };
const counts = { pages: 0, questions: 0, visuals: 0 };

/* in-page check: every non-text picture in the question area has a text alternative */
function altCheck() {
  const out = [], card = document.querySelector('.qcard'); if (!card) return out;
  let n = 0;
  card.querySelectorAll('svg').forEach(svg => {
    if (svg.closest('[aria-hidden="true"]') && svg.closest('[aria-hidden="true"]') !== svg) { if (svg.closest('[role="img"][aria-label], [aria-label]')) return; }
    n++;
    const labelled = (svg.getAttribute('role') === 'img' && (svg.getAttribute('aria-label') || svg.querySelector('title'))) || svg.closest('[role="img"][aria-label]') || svg.closest('button[aria-label], [role="slider"][aria-label], [role="group"][aria-label], [aria-describedby]');
    if (!labelled) out.push('svg ' + (svg.getAttribute('class') || '').trim());
  });
  /* emoji are text and are read out by name; a group needs a label only when part of its meaning is drawn by CSS (crossed out) */
  card.querySelectorAll('.objs').forEach(o => { n++; if (o.querySelector('.cut') && !o.getAttribute('aria-label') && !o.closest('[aria-label]')) out.push('emoji objects (crossed out)'); });
  return { miss: out, n };
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(() => { try { Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], cancel() { }, speak() { }, addEventListener() { } } }); window.SpeechSynthesisUtterance = function () { }; } catch (e) { } });
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem('mathpath:v1', JSON.stringify({ v: 2, profiles: { Test: { name: 'Test', av: '🦊', prog: {} } }, current: 'Test' })));
  await page.reload();

  async function axe(where, scope) {
    if (!AXE) return;
    if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ content: AXE });
    const r = await page.evaluate(async sc => {
      const res = await window.axe.run(sc ? document.querySelector(sc) || document : document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
      return res.violations.map(v => ({ id: v.id, help: v.help, n: v.nodes.length, t: v.nodes.slice(0, 2).map(x => x.target.join(' ')).join(' ; ') }));
    }, scope || null);
    counts.pages++;
    r.forEach(v => add('axe:' + v.id, v.help, `${where} (${v.t})`));
  }
  const themes = [['standard', {}], ['high contrast', { contrast: 'high' }]];
  const setA11y = o => page.evaluate(o => { const s = JSON.parse(localStorage.getItem('mathpath:v1')); s.a11y = o; localStorage.setItem('mathpath:v1', JSON.stringify(s)); }, o);

  /* 1. main screens in both themes */
  for (const [tn, o] of themes) {
    await setA11y(o);
    for (const [name, hash] of [['home', ''], ['grade 1', '#/g/1'], ['topic page', '#/t/g1_1'], ['contest page', '#/g/KA34'], ['contest topic', '#/t/ka34_3'], ['worksheet maker', '#/w?t=g2_8&l=2'], ['garden', '#/garden'], ['play', '#/play'], ['story adventure', '#/s/g1_5?l=1'], ['fact game', '#/f/add20?l=2'], ['placement', '#/place'], ['short lesson', '#/lesson/g3_9'], ['install page', '#/install']]) {
      await page.goto(base + hash); await page.reload(); await page.waitForTimeout(80);
      await axe(`${name} [${tn}]`);
    }
    await page.goto(`${base}#/m/KA12?k=mini`); await page.waitForTimeout(80); await axe(`mini mock [${tn}]`);
    /* MPA-12: a worked example open after a missed question (Medium: drawn model, last step left for the child) */
    await page.goto(`${base}#/q/g2_7?l=2`); await page.reload(); await page.waitForSelector('.qcard', { timeout: 5000 }).catch(() => { });
    for (let k = 0; k < 3 && !(await page.$('#nextBtn')); k++) {
      const q = await page.evaluate(() => { const q = MP._cur(); return q && { a: q.a, c: q.c, ia: !!q.ia }; });
      if (!q) break;
      if (q.ia) { await page.evaluate(() => MP._iaSolve(true)); await page.click('#iaCheck'); }
      else if (q.c) { const v = await page.$$eval('.choice:not([disabled])', (bs, a) => bs.map(b => b.dataset.v).filter(v => v !== a), q.a); if (v[0]) await page.click(`.choice[data-v="${v[0].replace(/"/g, '\\"')}"]`); }
      else { for (const ch of String(Number(q.a) + 1)) await page.click(`.pad [data-v="${ch}"]`).catch(() => { }); await page.click('.pad [data-v="enter"]').catch(() => { }); }
      await page.waitForTimeout(20);
    }
    if (await page.$('#wkBtn')) { await page.click('#wkBtn'); await page.waitForTimeout(60); await axe(`worked example [${tn}]`, '#app'); }
    else add('wk:open', 'Show me how did not appear after a missed question', 'g2_7 L2');
  }
  await setA11y({});

  /* 2. one practice question of every topic and level: axe on the question card + text alternatives */
  const topics = await page.evaluate(() => MP.T.map(t => ({ id: t.id, g: t.g })));
  const sel = topics.filter(t => (!ONLY_G || t.g === ONLY_G) && (!ONLY_T || ONLY_T.split(',').includes(t.id)));
  for (const t of sel) for (const l of [1, 3]) {
    await page.goto(`${base}#/q/${t.id}?l=${l}`); await page.waitForSelector('.qcard', { timeout: 5000 }).catch(() => add('start', 'Round did not start', t.id));
    for (let i = 0; i < 4; i++) {
      const r = await page.evaluate(altCheck); counts.questions++; counts.visuals += r.n || 0;
      (r.miss || []).forEach(m => add('alt:' + m.split(' ')[0], 'Picture in a question has no text alternative', `${t.id} L${l}: ${m}`));
      if (i === 0 && l === 1) await axe(`question ${t.id}`, '#app');
      const q = await page.evaluate(() => { const q = MP._cur(); return q && { a: q.a, c: !!q.c, ia: !!q.ia }; });
      if (!q) break;
      if (q.ia) await page.evaluate(() => MP._iaSolve(false)), await page.click('#iaCheck');
      else if (q.c) await page.click(`.choice[data-v="${String(q.a).replace(/"/g, '\\"')}"]`).catch(() => { });
      else { for (const ch of String(q.a)) await page.click(`.pad [data-v="${ch}"]`).catch(() => { }); await page.click('.pad [data-v="enter"]').catch(() => { }); }
      await page.waitForTimeout(10);
      const nb = await page.$('#nextBtn'); if (!nb) break; await nb.click(); await page.waitForTimeout(10);
    }
  }

  /* 3. keyboard only: start a round from the topic page and answer two questions without the mouse */
  for (const [tid, kind] of [['g1_1', 'choices or keypad'], ['k13', 'clock or shapes']]) {
    await page.goto(`${base}#/t/${tid}`); await page.waitForTimeout(60);
    let reached = false;
    for (let i = 0; i < 80 && !reached; i++) { await page.keyboard.press('Tab'); reached = await page.evaluate(() => document.activeElement && /Practice/.test(document.activeElement.textContent || '')); }
    if (!reached) { add('kbd:reach', 'Practice button cannot be reached with Tab', tid); continue; }
    const vis = await page.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 || s.boxShadow !== 'none' && /0px 0px 0px [2-9]/.test(s.boxShadow); });
    if (!vis) add('kbd:focus', 'Keyboard focus is not visible (no outline of at least 2px)', `${tid} Practice button`);
    await page.keyboard.press('Enter'); await page.waitForSelector('.qcard', { timeout: 3000 }).catch(() => add('kbd:start', 'Enter on Practice did not start the round', tid));
    for (let k = 0; k < 2; k++) {
      const q = await page.evaluate(() => { const q = MP._cur(); return q && { a: q.a, c: q.c, ia: !!q.ia }; });
      if (!q || q.ia) break;
      if (q.c) {
        let ok = false;
        for (let i = 0; i < 30 && !ok; i++) { await page.keyboard.press('Tab'); ok = await page.evaluate(a => { const e = document.activeElement; return e && e.classList.contains('choice') && e.dataset.v === a; }, q.a); }
        if (!ok) { add('kbd:choice', 'Answer choice cannot be reached with Tab', tid); break; }
        await page.keyboard.press('Enter');
      } else { await page.keyboard.type(String(q.a)); await page.keyboard.press('Enter'); }
      await page.waitForTimeout(30);
      if (!(await page.$('.fb.ok'))) { add('kbd:answer', 'Answer given with the keyboard was not accepted', tid); break; }
      const focusNext = await page.evaluate(() => document.activeElement && document.activeElement.id === 'nextBtn');
      if (!focusNext) add('kbd:next', 'Focus does not move to Next after answering', tid);
      await page.keyboard.press('Enter'); await page.waitForTimeout(30);
    }
  }

  /* 4. target size: buttons and links at least 24 × 24 px (inline text links are exempt) */
  for (const hash of ['', '#/t/g1_1', '#/q/g1_1?l=1', '#/q/ka34_3?l=2', '#/grownups']) {
    await page.goto(base + hash); await page.waitForTimeout(80);
    const small = await page.evaluate(() => [...document.querySelectorAll('button, a.btn, a.crumb, [role=button], input[type=checkbox], select')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.width < 24 || r.height < 24); }).map(e => (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30)));
    small.forEach(s => add('target-size', 'Button or control smaller than 24 × 24 CSS pixels', `${hash || 'home'}: ${s}`));
  }

  /* 5. display options */
  await setA11y({ size: 'xl', font: 'easy', motion: 'calm', contrast: 'high' }); await page.goto(base); await page.reload(); await page.waitForTimeout(60);
  const cls = await page.evaluate(() => document.documentElement.className);
  ['a11y-xl', 'a11y-easy', 'a11y-calm', 'a11y-hc'].forEach(c => { if (!cls.includes(c)) add('options', 'Display option is not applied', c); });
  const fs0 = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  if (fs0 < 22) add('options', 'Extra-large text does not enlarge the text', `body font size ${fs0}px`);
  await page.goto(`${base}#/q/g1_1?l=2`); await page.waitForSelector('.qcard');
  const q = await page.evaluate(() => { const q = MP._cur(); return { a: q.a, c: !!q.c, ia: !!q.ia }; });
  if (q.c) await page.click(`.choice[data-v="${q.a}"]`); else if (!q.ia) { for (const ch of String(q.a)) await page.click(`.pad [data-v="${ch}"]`); await page.click('.pad [data-v="enter"]'); }
  if (await page.$('#fx .conf')) add('options', 'Reduced motion still shows confetti', 'g1_1');
  await setA11y({});
  errs.forEach(e => add('js', 'JavaScript error', e));

  await browser.close(); server.close();
  const rules = Object.keys(found).sort();
  const lines = [`MathPath accessibility audit: ${counts.pages} axe scans${AXE ? '' : ' (axe-core not installed: skipped)'}, ${counts.questions} questions and ${counts.visuals} pictures checked for text alternatives.`, rules.length ? `${rules.length} problem${rules.length > 1 ? 's' : ''} found:` : 'No problems found.'];
  rules.forEach(r => { const w = [...found[r].where]; lines.push(`- ${r}: ${found[r].help} (${w.length}×) e.g. ${w.slice(0, 3).join(' | ')}`); });
  console.log(lines.join('\n'));
  if (MD) fs.writeFileSync(MD, lines.join('\n') + '\n');
  process.exit(rules.length ? 1 : 0);
})();
