/* MathPath languages (MPA-25): English source text, translated on screen and for read-aloud.

   How it works
     The app and the question generators keep writing English. When the active language is not English, every text node and
     the aria-label / placeholder / title / alt attributes on the page are looked up in that language's table as they are
     drawn (a MutationObserver on <body>), so no screen needs its own translated template. Answers are never translated:
     choice buttons submit their data-v value, so scoring, fact keys, review lists and saved progress do not change.
   Tables (one file per language, e.g. i18n_es.js) register with MP.I18N.add(lang, { exact, rules, nouns }):
     exact   { 'English text': 'translation' }   whole text (trimmed) of one text node or attribute
     rules   [ ['English pattern', 'translation'], … ]   whole text matches a pattern. Placeholders in the pattern:
               {n}  a number (12, 1,000, 3.5, 3/4)        {w}  a story name (NAMES below), kept as written
               {x}  a noun from the nouns table (plural)  {e}  one emoji         {*}  any text, itself translated
             In the translation $1, $2 … are the captures in order (translated). {a|b} picks a by the gender of the first
             {x} noun: a for masculine, b for feminine (algunos|algunas).
     nouns   { 'dogs': ['perros', 'm'], … }   plural English noun → [plural translation, gender]
   A text that is not in the table is split into sentences and each sentence is looked up; if any sentence is missing,
   the whole text stays in English (never half translated) and is listed in MP.I18N.missing for the audit
   (scripts/i18n_audit.js). Text with no letters (numbers, symbols, emoji) is left as it is.
   Numbers: shown in the language's locale (es-US writes 1,234.5 like en-US). For a locale whose decimal mark is a comma, numbers
   in translated text are rewritten (3.5 → 3,5) and the keypad shows the comma; answers are still stored with a point.
   Review: a language ships with review.status 'pending' until a native speaker has checked it (docs/i18n.md). Pending
   languages are labelled "beta" in the language pickers, and the release check (scripts/i18n_audit.js --release) fails.   */
(function (root) {
  'use strict';
  const MP = root.MP = root.MP || {};
  const LANGS = { en: { name: 'English', loc: 'en-US', review: { status: 'source' } } };
  const T = {};          /* lang -> { exact: Map, rules: [[RegExp, out, kinds]], nouns: Map, nounRe } */
  let cur = 'en';
  const missing = new Set();
  /* names used in word problems (curriculum.js NAMES, contest.js); {w} matches only these, so an untranslated English word is never
     mistaken for a name */
  const NAMES = ['Mia', 'Leo', 'Ava', 'Sam', 'Zoe', 'Ben', 'Ivy', 'Max', 'Nora', 'Eli', 'Ana', 'Ali', 'Kim', 'Tom', 'Lily', 'Omar', 'Rosa', 'Kai', 'Jay', 'Amy', 'Ted', 'Liz'];

  const NUM = '(-?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?(?:\\/\\d+)?|-?\\.\\d+)';
  const EMO = '(\\p{Extended_Pictographic}(?:\\u{FE0F}|\\u{200D}\\p{Extended_Pictographic})*\\u{FE0F}?)';
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function compile(lang, en, out) {
    const kinds = [];
    const src = en.split(/(\{[nwxe*]\})/).map(p => {
      if (p === '{n}') { kinds.push('n'); return NUM; }
      if (p === '{w}') { kinds.push('w'); return '(' + NAMES.join('|') + ')'; }
      if (p === '{x}') { kinds.push('x'); return '(' + T[lang].nounSrc + ')'; }
      if (p === '{e}') { kinds.push('e'); return EMO; }
      if (p === '{*}') { kinds.push('*'); return '(.+?)'; }
      return reEsc(p).replace(/ /g, '\\s+');
    }).join('');
    return [new RegExp('^' + src + '$', 'u'), out, kinds];
  }
  function add(lang, tbl, meta) {
    const t = T[lang] = T[lang] || { exact: new Map(), rules: [], nouns: new Map(), nounSrc: '(?!)', raw: [] };
    if (meta) LANGS[lang] = Object.assign(LANGS[lang] || {}, meta);
    Object.entries(tbl.nouns || {}).forEach(([k, v]) => t.nouns.set(k.toLowerCase(), v));
    t.nounSrc = [...t.nouns.keys()].sort((a, b) => b.length - a.length).map(reEsc).join('|') || '(?!)';
    Object.entries(tbl.exact || {}).forEach(([k, v]) => t.exact.set(norm(k), v));
    t.raw = t.raw.concat(tbl.rules || []);
    t.rules = t.raw.map(([en, out]) => compile(lang, en, out));   /* recompiled so {x} sees every noun */
    delete memo[lang];
  }
  const norm = s => String(s).replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
  /* text worth translating: two lower-case letters in a row (so codes like K.CC.A.3, single letters and numbers are left alone) */
  const hasWords = s => /\p{Ll}{2}/u.test(s);
  /* text that is never translated: learner names (keep()), and every translation already made (so a translated node seen again
     by the observer is not looked up, or reported missing, a second time) */
  const kept = new Set(), outs = new Set();
  const keep = list => { let n = 0; [].concat(list || []).forEach(x => { if (x && !kept.has(norm(x))) { kept.add(norm(x)); n++; } }); if (n) Object.keys(memo).forEach(k => delete memo[k]); };

  function locNum(s, lang) {
    const L = LANGS[lang]; if (!L || !L.dec || L.dec === '.') return s;
    return s.replace(/(\d),(\d{3})/g, '$1\u0001$2').replace(/(\d)\.(\d)/g, '$1' + L.dec + '$2').replace(/\u0001/g, L.group || '.');
  }
  /* one whole string (already trimmed and normalised); returns the translation or null.
     prev: the text just before it on screen (the previous sibling), for the few short words whose translation depends on
     what comes before ('? ‖ square?' in the exact table). ctxG: gender of the last noun in earlier sentences, for [a|b]. */
  let ctxG = null;
  /* memo of one() per language: text + context gender → { r, g }. The generic patterns ('{*}, {*}', '{e} {*}' …) try many
     ways to split a long text, so without it an untranslatable sentence would be looked up again and again. */
  const memo = {};
  function one(s, lang, depth, prev) {
    const M = memo[lang] = memo[lang] || new Map(), key = (prev ? prev + ' ‖ ' : '') + s + '\u0003' + (ctxG || '');
    const hit = M.has(key) ? M.get(key) : null;
    if (hit && (hit.r != null || M.has(key + depth))) { if (hit.g) ctxG = hit.g; return hit.r; }
    const g0 = ctxG, r = one0(s, lang, depth, prev);
    M.set(key, { r, g: ctxG !== g0 ? ctxG : null });
    if (r == null) M.set(key + depth, M.get(key));
    if (M.size > 50000) M.clear();
    return r;
  }
  function one0(s, lang, depth, prev) {
    const t = T[lang]; if (!t) return null;
    if (prev && t.exact.has(prev + ' ‖ ' + s)) return t.exact.get(prev + ' ‖ ' + s);
    if (t.exact.has(s)) return t.exact.get(s);
    if (!hasWords(s) || kept.has(s) || outs.has(s)) return s;
    if (prev && t.exact.has(prev + ' ‖ ' + s)) return t.exact.get(prev + ' ‖ ' + s);
    if (t.exact.has(s)) return t.exact.get(s);
    if (depth > 8) return null;
    for (const [re, out, kinds] of t.rules) {
      const m = re.exec(s); if (!m) continue;
      let ok = true, gender = null;
      const caps = kinds.map((k, i) => {
        const v = m[i + 1];
        if (k === 'x') { const nn = t.nouns.get(v.toLowerCase()); if (gender == null) gender = nn[1]; return nn[0]; }
        if (k === '*') { const r = one(norm(v), lang, depth + 1); if (r == null) ok = false; return r; }
        return v;
      });
      if (!ok) continue;
      const g0 = gender;
      if (gender != null) ctxG = gender;
      return out.replace(/\[([^[\]|]*)\|([^[\]|]*)\]/g, (x, a, b) => (g0 || ctxG) === 'f' ? b : a).replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (x, a, b) => gender === 'f' ? b : a).replace(/\$(\d)/g, (x, i) => caps[i - 1] == null ? '' : caps[i - 1]);
    }
    /* a sentence-final period the table left out ('make 10.' with only 'make {n}' in the table) */
    if (/[^.]\.$/.test(s)) { const r = one(s.slice(0, -1), lang, depth + 1, null); if (r != null) return /[.?!]$/.test(r) ? r : r + '.'; }
    return null;
  }
  /* split into sentences; every one must translate */
  function sentences(s, lang) {
    const parts = s.split(/(?<=[.?!:])\s+(?=\S)/u);
    if (parts.length < 2) return null;
    const out = [];
    for (const p of parts) { const r = one(p, lang, 0, null); if (r == null) return null; out.push(r); }
    return out.join(' ');
  }
  /* translate a piece of text; keeps its leading and trailing spaces. Returns null when it cannot. */
  function tr(text, lang, prev) {
    lang = lang || cur;
    ctxG = null;
    if (lang === 'en' || text == null) return text;
    const raw = String(text), s = norm(raw);
    if (!s) return raw;
    let r = one(s, lang, 0, prev ? norm(prev) : null);
    if (r == null) r = sentences(s, lang);
    if (r == null) { missing.add(s); return null; }
    if (r !== s) outs.add(norm(r));
    const lead = /^\s/.test(raw) ? ' ' : '', trail = /\s$/.test(raw) ? ' ' : '';
    return lead + locNum(r, lang) + trail;
  }
  const t = (text, lang) => { const r = tr(text, lang); return r == null ? text : r; };
  /* an HTML string: every text segment between tags is translated. ok is false when any segment was not. */
  function html(h, lang) {
    lang = lang || cur;
    if (lang === 'en' || h == null) return { html: h, ok: true, lang: 'en' };
    let ok = true, prev = '';
    const out = String(h).split(/(<[^>]*>|\{_\})/).map(seg => {
      if (!seg || seg[0] === '<' || seg === '{_}') return seg;
      const dec = seg.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'), p0 = prev;
      if (norm(dec)) prev = dec;
      const r = tr(dec, lang, p0);
      if (r == null) { ok = false; return seg; }
      return r.replace(/&(?!\w+;)/g, '&amp;');
    }).join('');
    return { html: ok ? out : h, ok, lang: ok ? lang : 'en' };
  }

  /* ---------- the page ---------- */
  const ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
  const skip = el => !el || el.closest('script,style,noscript,textarea,[translate="no"],.notr');
  function apply(node) {
    if (cur === 'en' || !node) return;
    if (node.nodeType === 3) { if (!skip(node.parentElement)) { const v = node.nodeValue, r = tr(v, cur, prevText(node)); if (r != null && r !== v) { orig.set(node, v); node.nodeValue = r; } } return; }
    if (node.nodeType !== 1 && node.nodeType !== 9 && node.nodeType !== 11) return;
    if (node.nodeType === 1 && skip(node)) return;
    if (node.nodeType === 1) attrs(node);
    const w = document.createTreeWalker(node, 5 /* elements + text */);
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 1) { if (!skip(n)) attrs(n); continue; }
      if (skip(n.parentElement)) continue;
      const v = n.nodeValue, r = tr(v, cur, prevText(n)); if (r != null && r !== v) { orig.set(n, v); n.nodeValue = r; }
    }
  }
  /* the original (English) text of the previous sibling; translated nodes remember theirs */
  const orig = new WeakMap();
  function prevText(n) {
    let p = n.previousSibling;
    while (p && p.nodeType === 3 && !norm(p.nodeValue)) p = p.previousSibling;
    if (!p) return '';
    return orig.get(p) || (p.nodeType === 1 && p.firstChild && orig.get(p.firstChild)) || p.textContent || '';
  }
  function attrs(el) {
    for (const a of ATTRS) { const v = el.getAttribute(a); if (v && hasWords(v)) { const r = tr(v); if (r != null && r !== v) el.setAttribute(a, r); } }
    if (el.tagName === 'INPUT' && /^(button|submit)$/i.test(el.type) && el.value) { const r = tr(el.value); if (r != null && r !== el.value) el.value = r; }
  }
  let obs = null, title0 = null;
  function watch() {
    if (obs || typeof MutationObserver === 'undefined' || !root.document) return;
    obs = new MutationObserver(list => {
      if (cur === 'en') return;
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(apply);
        else if (m.type === 'characterData') apply(m.target);
        else if (m.type === 'attributes') attrs(m.target);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  /* switch language; the caller re-renders the screen (English source), which the observer then translates */
  function set(lang) {
    if (!LANGS[lang] || (lang !== 'en' && !T[lang])) lang = 'en';
    cur = lang;
    if (root.document) {
      document.documentElement.lang = LANGS[lang].loc ? LANGS[lang].loc.slice(0, 2) : lang;
      if (title0 == null) title0 = document.title;
      document.title = lang === 'en' ? title0 : t(title0);
      if (lang !== 'en') { watch(); apply(document.body); }
    }
    return lang;
  }
  const num = (n, lang) => { try { return new Intl.NumberFormat((LANGS[lang || cur] || LANGS.en).loc).format(n); } catch (e) { return String(n); } };
  const label = lang => { const L = LANGS[lang]; return L ? L.name + (L.review && L.review.status === 'pending' ? ' (beta)' : '') : lang; };
  const list = () => Object.keys(LANGS).filter(l => l === 'en' || T[l]);
  const options = sel => list().map(l => `<option value="${l}"${l === sel ? ' selected' : ''}>${label(l)}</option>`).join('');

  MP.I18N = { LANGS, add, keep, tr, t, html, set, apply, num, label, list, options, missing, locNum, get lang() { return cur; }, _tables: T };
})(typeof window !== 'undefined' ? window : globalThis);
