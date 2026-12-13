#!/usr/bin/env node
/* MathPath translation audit (MPA-25). Needs only Node.js.

   Generates practice rounds for every topic at Easy, Medium and Hard (like scripts/content_audit.js) and runs each question
   through MP.I18N the way the screen does (each text segment between tags, the blank as its own piece). Per language and
   grade band it reports the share of questions whose whole prompt (text, answer choices, picture labels) is translated,
   and the same for explanations and hints, then lists the most common untranslated pieces (the work list for translators).

   node scripts/i18n_audit.js                 report for every language
   node scripts/i18n_audit.js --lang es --top 60 --band G35   (the untranslated list is for K2 unless --band G35 / contest)
   node scripts/i18n_audit.js --check         exit 1 if a language drops below its floor (K–2 prompts), or a table entry is broken
   node scripts/i18n_audit.js --release       also exit 1 if a shipped language has not passed native-speaker review (docs/i18n.md)
   node scripts/i18n_audit.js --md            Markdown report (CI writes it to the run's Summary page)

   Floors (raise them as the tables grow, never lower): K–2 prompts 85%. Grades 3–5 and contest prep are reported only. */
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
globalThis.window = globalThis;
for (const f of ['curriculum.js', 'curriculum35.js', 'qtypes.js', 'variety.js', 'interact.js', 'contest.js', 'i18n.js', 'i18n_es.js']) require(path.join(ROOT, f));
const MP = globalThis.MP, I = MP.I18N;
const args = process.argv.slice(2), has = a => args.includes(a), val = (a, d) => { const i = args.indexOf(a); return i >= 0 ? args[i + 1] : d; };
const FLOOR = { K2: .85 };
const SEEDS = +val('--rounds', 6), TOP = +val('--top', 25), onlyBand = val('--band', 'K2');
const langs = (val('--lang') ? [val('--lang')] : I.list().filter(l => l !== 'en'));
const band = g => (g === 'K' || g === '1' || g === '2') ? 'K2' : /^[345]$/.test(g) ? 'G35' : 'contest';
const BANDS = { K2: 'Grades K–2', G35: 'Grades 3–5', contest: 'Contest prep' };

let fail = 0;
const out = [];
const say = s => out.push(s);
/* broken entries: a rule whose translation uses $n beyond its captures, or an empty translation */
for (const l of langs) {
  const T = I._tables[l];
  T.rules.forEach(([re, o, kinds]) => { const m = o.match(/\$(\d)/g) || []; if (m.some(x => +x.slice(1) > kinds.length)) { say(`ERROR ${l}: rule ${re} uses a capture it does not have`); fail++; } });
  T.exact.forEach((v, k) => { if (v == null || (v === '' && !k.includes('‖'))) { say(`ERROR ${l}: empty translation for "${k}"`); fail++; } });
}

function pieces(q) {
  const prompt = [q.t.replace('{_}', '<span class="blank">?</span>'), q.v || '', ...(q.c && !q.cv ? q.c.map(String) : [])];
  return { prompt, more: [q.e || '', ...(q.h || []), ...(q.cl || [])] };
}
for (const l of langs) {
  const st = {}, miss = new Map();
  const note = h => { const r = I.html(h, l); if (!r.ok) String(h).split(/(<[^>]*>|\{_\})/).forEach(s => { if (!s || s[0] === '<' || s === '{_}') return; if (I.tr(s, l) == null) { const k = s.replace(/\s+/g, ' ').trim().replace(/\d[\d,.]*/g, '#'); miss.set(k, (miss.get(k) || 0) + 1); } }); return r.ok; };
  for (const t of MP.T) {
    if (!t.gens) continue;
    const b = band(t.g), s = st[b] = st[b] || { q: 0, ok: 0, m: 0, mok: 0, names: 0, nok: 0 };
    s.names++; if (I.tr(t.name, l) != null) s.nok++;
    for (let lv = 1; lv <= 3; lv++) for (let r = 1; r <= SEEDS; r++) {
      let qs; try { qs = MP.makeSet([t.id], 10, r * 7919 + lv, lv); } catch (e) { continue; }
      for (const q of qs) {
        const p = pieces(q);
        s.q++; if (p.prompt.every(h => (!onlyBand || onlyBand === b) ? note(h) : I.html(h, l).ok)) s.ok++;
        const m = p.more.filter(Boolean); if (m.length) { s.m++; if (m.every(h => I.html(h, l).ok)) s.mok++; }
      }
    }
  }
  const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '–';
  say(`\n## ${I.label(l)}: translated share`);
  say('| Band | Topic names | Question prompts | Explanations and hints |');
  say('|---|---|---|---|');
  for (const b of Object.keys(BANDS)) if (st[b]) say(`| ${BANDS[b]} | ${pct(st[b].nok, st[b].names)} | ${pct(st[b].ok, st[b].q)} | ${pct(st[b].mok, st[b].m)} |`);
  const K2 = st.K2 ? st.K2.ok / st.K2.q : 1;
  if (K2 < FLOOR.K2) { say(`\nERROR ${l}: K–2 prompts ${pct(st.K2.ok, st.K2.q)} is below the floor of ${FLOOR.K2 * 100}%`); fail++; }
  const L = I.LANGS[l];
  if (!L.review || L.review.status !== 'reviewed') { say(`\n${has('--release') ? 'ERROR' : 'NOTE'} ${l}: native-speaker review is ${L.review ? L.review.status : 'missing'} (docs/i18n.md). The language is shown as beta.`); if (has('--release')) fail++; }
  say(`\nMost common untranslated prompt pieces in ${BANDS[onlyBand]} (# = a number):`);
  [...miss.entries()].sort((a, b) => b[1] - a[1]).slice(0, TOP).forEach(([k, n]) => say(`- ${n} × ${k.slice(0, 140)}`));
}
const text = out.join('\n');
console.log(has('--md') ? text : text.replace(/^\|---.*\n/gm, '').replace(/\*\*/g, ''));
if ((has('--check') || has('--release')) && fail) { console.error(`\n${fail} problem(s).`); process.exit(1); }
