/* MathPath curriculum engine — question generators + K-2 topic map.
   Topics follow the scope & sequence themes of enVision Mathematics (Common Core) for K-2.
   Every generator returns a question object:
     { t: html prompt ('{_}' marks the blank), v: html visual, a: answer string,
       c: choices[] or null (null => numeric keypad), e: explanation, u: unit (optional) }  */
(function (root) {
  'use strict';

  /* ---------- seeded RNG (so worksheets and answer keys always match) ---------- */
  let _s = 1;
  function seed(n) { _s = (n >>> 0) || 1; }
  function rnd() {
    _s |= 0; _s = (_s + 0x6D2B79F5) | 0;
    let t = Math.imul(_s ^ (_s >>> 15), 1 | _s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /* difficulty level: 1 = easy, 2 = medium (default), 3 = hard. Every K-5 generator says what its levels mean (MPA-44, see rl / band / lpick below).
     ri on a wide range and pickSkew lean toward the low or high end of the SAME range. Only the contest generators and the
     choice of question type still use that lean; ri counts it in _skews so the content audit can fail a K-5 generator that does. */
  let _lv = 2, _skews = 0;
  const lv = () => _lv;
  const riU = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const ri = (a, b) => {
    let u = rnd();
    if (_lv !== 2 && b - a >= 4) { _skews++; u = _lv === 1 ? Math.pow(u, 2.4) : 1 - Math.pow(1 - u, 2.4); }
    return a + Math.floor(u * (b - a + 1));
  };
  /* pick is even at every level. pickSkew: lists of 4+ items are usually ordered simplest-first, so easy leans toward the start and hard toward the end */
  const pick = a => a[Math.floor(rnd() * a.length)];
  const pickSkew = a => {
    let u = rnd();
    if (_lv !== 2 && a.length >= 4) u = _lv === 1 ? Math.pow(u, 1.8) : 1 - Math.pow(1 - u, 1.8);
    return a[Math.floor(u * a.length)];
  };
  /* ---------- explicit level profiles (MPA-44) ----------
     The skew in ri/pick above only leans toward one end of the SAME range, so on its own Hard is not harder. Generators
     that matter say what each level means instead, using the helpers below; their draws use riU (no skew).
       L(e, m, h)        the value for the current level
       pair(lo, max, hmax)  a + b for the level. Easy: small sums. Medium: unchanged (uniform, sum ≤ max).
                         Hard: sum up to hmax (default max) from the top of the range with neither part tiny, and when
                         hmax is 11–20, mostly facts that bridge ten (8 + 5, 7 + 6).
       diff(lo, max, hmax)  a − b with the same profile; Hard bridging means the ones digit of a is smaller than b (13 − 5).
     Dependent operands are drawn from the level's target region, never by skewing each draw on its own. */
  const L = (e, m, h) => _lv === 1 ? e : _lv === 3 ? h : m;
  /*   rl(e, m, h)       a whole number from the level's own range, each given as [lo, hi] (h may be left out when Hard has its own branch)
       band(lo, hi)      for ranges fixed by the topic or its standard: Easy the lower three quarters, Medium all of it, Hard the upper three
                         quarters (a range of 10 numbers or fewer, like 0 to 5, stays whole: levels then differ by the form of the question)
       lpick(list)       from a list ordered simplest first: Easy the first 60%, Medium all of it, Hard the last 60%
     Each draws exactly one random number, so a Medium worksheet code keeps giving the same questions. */
  const rl = (e, m, h) => { const r = L(e, m, h || m); return riU(r[0], r[1]); };
  const band = (lo, hi) => { const w = hi - lo > 9 ? Math.round((hi - lo) * .25) : 0; return riU(L(lo, lo, lo + w), L(hi - w, hi, hi)); };
  const lpick = a => { const k = Math.ceil(a.length * .6); return pick(L(a.slice(0, k), a, a.slice(a.length - k))); };
  /* a number to compare with a: Easy and Medium anywhere in lo–hi (Easy differs in the first digit); Hard shares a's first digit, so
     the next place decides */
  const rival = (a, lo, hi) => {
    const w = 10 ** (String(hi).length - 1), f = Math.floor(a / w);
    if (_lv === 3) return riU(Math.max(lo, f * w), Math.min(hi, f * w + w - 1));
    let b = riU(lo, hi); while (_lv === 1 && Math.floor(b / w) === f) b = riU(lo, hi);
    return b;
  };
  const BR = .75;   /* share of bridging facts at Hard when the Hard range is within 20 */
  function pair(lo, max, hmax) {
    if (_lv === 3) {
      const M = hmax || max;
      if (M > 10 && M <= 20 && rnd() < BR) { const a = riU(Math.max(3, lo), 9), b = riU(Math.max(11 - a, lo, 2), 9); return rnd() < .5 ? [a, b] : [b, a]; }
      const s = riU(Math.max(2 * lo, Math.ceil(M * .6)), M), m = Math.max(lo, Math.ceil(s * .3)), a = riU(m, s - m); return [a, s - a];
    }
    /* Easy: smaller sums (up to 80% of the range) and, within 10, no part bigger than 5 */
    if (_lv === 1) { const s = riU(2 * lo, Math.max(2 * lo, max <= 5 ? max : Math.round(max * .8))), p5 = max <= 10 ? 5 : s, a = riU(Math.max(lo, s - p5), Math.max(lo, Math.min(p5, s - lo))); return [a, s - a]; }
    const a = riU(lo, max - lo), b = riU(lo, max - a); return [a, b];
  }
  function diff(lo, max, hmax) {
    if (_lv === 3) {
      const M = hmax || max;
      if (M > 10 && M <= 20 && rnd() < BR) { const a = riU(11, Math.min(18, M)), b = riU(Math.max(a % 10 + 1, lo, 2), 9); return [a, b]; }
      const a = riU(Math.max(2 * lo, Math.ceil(M * .6)), M), m = Math.max(lo, Math.ceil(a * .25)), b = riU(m, a - m); return [a, b];
    }
    if (_lv === 1) { const a = riU(2 * lo, Math.max(2 * lo, max <= 5 ? max : Math.round(max * .8))), b = riU(lo, Math.max(lo, Math.min(max <= 10 ? 5 : a, a - lo))); return [a, b]; }
    const a = riU(2 * lo, max), b = riU(lo, a - lo); return [a, b];
  }
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* numeric distractors near the answer */
  function nChoices(ans, o) {
    o = Object.assign({ min: 0, max: 1e9, n: 4, spread: 3, unit: 1 }, o || {});
    const s = new Set([ans]); let g = 0;
    while (s.size < o.n && g++ < 200) {
      const v = ans + riU(1, o.spread) * o.unit * (rnd() < .5 ? -1 : 1);
      if (v >= o.min && v <= o.max) s.add(v);
    }
    return shuf([...s]);
  }
  function wChoices(ans, pool, n) {
    n = n || 4;
    const others = shuf(pool.filter(x => x !== ans)).slice(0, n - 1);
    return shuf([ans, ...others]);
  }
  const Q = (t, v, a, c, e, x) => Object.assign({ t, v: v || '', a: String(a), c: c ? c.map(String) : null, e: e || '' }, x || {});
  const MINUS = '−';

  /* ---------- misconceptions (MPA-43) ----------
     A generator tags likely wrong answers with a misconception id and a child-friendly message:
       mis(q, [[wrongValue, id, message], ...], inject)
     q.m maps a wrong answer (as typed or chosen, normalised by mkey) to { id, msg }. With inject, a tagged value that is
     not already a choice replaces a plain distractor so the typical mistake is actually on offer.
     MIS holds the grown-up wording used for per-learner tallies (Grown-ups page now; parent dashboard and targeted
     worksheets later, MPA-16 / MPA-17). */
  const MIS = {
    'no-carry': 'Forgets to regroup (carry) when a place adds up to 10 or more',
    'ones-sum-written': 'Writes the whole ones total (like 15) instead of regrouping',
    'smaller-from-larger': 'Subtracts the smaller digit from the larger one instead of regrouping',
    'regroup-no-reduce': 'Regroups but forgets to take the ten away from the tens place',
    'op-swap': 'Goes the wrong way: adds instead of subtracting, or more instead of less',
    'tens-as-ones': 'Adds or subtracts tens as if they were ones',
    'wrong-place': 'Changes the wrong digit when finding 10 or 100 more or less',
    'digit-swap': 'Mixes up the tens digit and the ones digit',
    'blocks-as-ones': 'Counts every base-ten block as 1',
    'tens-ones-mixup': 'Gives the ones when asked for the tens',
    'symbol-reversed': 'Mixes up the < and > symbols',
    'unshaded-parts': 'Names the unshaded parts instead of the shaded parts',
    'hands-swapped': 'Mixes up the hour hand and the minute hand',
    'hour-hand-next': 'Reads the hour as the next number once the hour hand moves past',
    'coins-counted': 'Counts the coins instead of adding their values',
    'equals-answer': 'Reads the equal sign as “the answer comes next”',
    'count-start': 'Counts the starting number when counting on or back',
    'drop-zero': 'Drops a zero when multiplying by a multiple of 10',
    'one-step': 'Stops after the first step of a two-step problem',
    'area-perimeter': 'Mixes up area and perimeter',
    'half-perimeter': 'Adds only two sides (or uses half the perimeter) for a rectangle’s perimeter',
    'added-both': 'Adds the numbers shown instead of finding the missing part',
    'count-by-ones': 'Counts on by ones instead of by the skip-count number',
    'add-denominators': 'Adds or subtracts the denominators too',
    'bigger-denominator': 'Thinks a bigger denominator means a bigger fraction',
    'longer-decimal': 'Thinks a decimal with more digits is bigger',
    'decimal-align': 'Lines up the last digits instead of the decimal points',
    'mul-as-add': 'Adds the numbers instead of multiplying',
    'start-small': 'Counts on from the smaller number instead of the bigger one',
    'near-double': 'Uses the double but forgets the extra 1 in a near-doubles fact',
    'make10-rest': 'Adds or takes away the whole second number after already using part of it to make a ten',
    'comp-both': 'Changes the numbers the wrong way when making a friendly number, so the sum or difference changes',
    /* contest-prep problems (contest.js) */
    'fence-post': 'Off by one between posts and gaps (or pieces and cuts, floors and flights of stairs)',
    'undo-forward': 'Does the steps forward, or in the same order, instead of undoing them last step first',
    'smallest-only': 'Counts only the smallest squares or triangles, not the bigger ones made from them',
    'overlap-twice': 'Counts the overlap (things in both groups) twice, or forgets to take it away',
    'equal-share': 'Splits a total in half or equally when the parts are not the same size',
    'other-part': 'Answers for the other person or part, not the one the question asks about',
    'total-not-average': 'Gives the total instead of dividing it to find the average',
    'part-for-whole': 'Gives the known part when the question asks for the whole',
    'pairs-twice': 'Counts every pair twice (forgets to halve, as in handshakes)',
    'next-not-nth': 'Gives the next number in a pattern when the question asks for a later one',
    'shared-edges': 'Counts the sides where squares touch as part of the perimeter',
    'leftover-days': 'Counts only the full weeks and forgets the extra days',
    'median-unsorted': 'Takes the middle number without putting the numbers in order first',
    'minutes-only': 'Compares only the minutes and forgets the hours'
  };
  /* numbers compare by value (so 1,250 / 1250 / 1250.0 match); anything else, like 3/4 or 4:30, compares as text */
  const mkey = v => { const s = String(v).replace(/,/g, '').trim(); return s !== '' && /^-?\d*\.?\d+$/.test(s) ? String(Number(s)) : String(v).trim(); };
  function mis(q, list, inject) {
    const ans = mkey(q.a);
    (list || []).forEach(([v, id, msg]) => {
      if (v === null || v === undefined || (typeof v === 'number' && (!isFinite(v) || v < 0))) return;
      const k = mkey(v);
      if (k === ans || (q.m && q.m[k])) return;
      q.m = q.m || {}; q.m[k] = { id, msg };
      if (inject && q.c && !q.c.some(c => mkey(c) === k)) {
        const i = q.c.findIndex(c => mkey(c) !== ans && !q.m[mkey(c)]);
        if (i >= 0) q.c[i] = String(v);
      }
    });
    return q;
  }
  const digs = n => String(n).split('').reverse().map(Number);
  /* place-by-place result with no regrouping: adding keeps the top place whole (58 + 67 → 115), subtracting flips digits (52 − 38 → 26) */
  function placeWise(a, b, sub) {
    const x = digs(a), y = digs(b), n = Math.max(x.length, y.length); let r = 0;
    for (let i = n - 1; i >= 0; i--) { const p = x[i] || 0, q = y[i] || 0; r = sub ? r * 10 + Math.abs(p - q) : (i === n - 1 ? p + q : r * 10 + (p + q) % 10); }
    return r;
  }
  function misAdd(a, b) {
    const out = [[placeWise(a, b), 'no-carry', 'Check for regrouping: when a place adds up to 10 or more, carry 1 to the next place.']], os = a % 10 + b % 10;
    if (a < 100 && b < 100 && os >= 10) out.push([Number(String(Math.floor(a / 10) + Math.floor(b / 10)) + String(os)), 'ones-sum-written', `The ones make ${os}. That is 1 ten and ${os - 10} ones, so write ${os - 10} and add the 1 ten to the tens.`]);
    return out;
  }
  function misSub(a, b) {
    const out = [[placeWise(a, b, true), 'smaller-from-larger', 'Careful: you can’t flip the digits around. If the top digit is smaller, regroup 1 from the next place.']];
    if (a % 10 < b % 10) out.push([a - b + 10, 'regroup-no-reduce', 'You traded 1 ten for 10 ones. Remember the tens place now has 1 ten less.']);
    return out;
  }
  const symWhy = (bigger, sym) => `The open side of ${sym === '<' ? '&lt;' : '&gt;'} faces the bigger number, and ${bigger} is bigger.`;

  /* ---------- visual helpers (inline SVG / emoji, print-friendly) ---------- */
  /* MPA-24: a picture that carries information gets a text alternative (label → role="img" + aria-label) that describes what
     it shows the way a sighted child would read it (hands, marks, parts), so screen-reader users get the same question.
     Only purely decorative pictures (no label) stay hidden from assistive technology. */
  const alt = l => String(l).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const S = (w, h, inner, cls, label) => `<svg class="vis ${cls || ''}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${label ? `role="img" aria-label="${alt(label)}"` : 'aria-hidden="true"'}>${inner}</svg>`;
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + 's')}`;
  const EM = ['🍎', '⭐', '🐶', '🚗', '🌸', '🐟', '⚽', '🍪', '🦋', '🎈', '🍓', '🐥'];
  const NAMES = ['Mia', 'Leo', 'Ava', 'Sam', 'Zoe', 'Ben', 'Ivy', 'Max', 'Nora', 'Eli'];
  const THINGS = [['stickers', 'sticker'], ['shells', 'shell'], ['blocks', 'block'], ['cookies', 'cookie'], ['marbles', 'marble'], ['books', 'book'], ['crayons', 'crayon'], ['apples', 'apple']];

  function objs(em, n, per, cut) {
    per = per || 5; cut = cut || 0;
    if (n === 0) return '<div class="objs"><span class="none">(none)</span></div>';
    let h = `<div class="objs" role="img" aria-label="${alt(`${n} ${em}${cut ? `, the last ${cut} crossed out` : ''}`)}">`;
    for (let i = 0; i < n; i++) {
      h += `<span class="o${i >= n - cut ? ' cut' : ''}">${em}</span>`;
      if ((i + 1) % per === 0 && i < n - 1) h += '<br>';
    }
    return h + '</div>';
  }
  function tenFrame(n) {
    let s = '';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
      const x = 4 + c * 34, y = 4 + r * 34, i = r * 5 + c;
      s += `<rect x="${x}" y="${y}" width="32" height="32" fill="#fff" stroke="#334" stroke-width="2"/>`;
      if (i < n) s += `<circle cx="${x + 16}" cy="${y + 16}" r="11" fill="#ef5350"/>`;
    }
    return S(178, 74, s, 'tf', `Ten frame: ${plural(Math.min(n, 10), 'box')} with a dot, ${Math.max(0, 10 - n)} empty`);
  }
  function baseTen(h, t, o) {
    let x = 4, s = '';
    for (let i = 0; i < h; i++) { s += `<rect x="${x}" y="4" width="56" height="56" fill="#cfe8ff" stroke="#2b6cb0" stroke-width="2"/><path d="M${x + 14} 4V60M${x + 28} 4V60M${x + 42} 4V60M${x} 18H${x + 56}M${x} 32H${x + 56}M${x} 46H${x + 56}" stroke="#2b6cb0" stroke-width=".8" opacity=".5"/>`; x += 62; }
    if (h) x += 6;
    for (let i = 0; i < t; i++) { s += `<rect x="${x}" y="4" width="11" height="56" fill="#bfe5c8" stroke="#2f855a" stroke-width="2"/><path d="M${x} 18H${x + 11}M${x} 32H${x + 11}M${x} 46H${x + 11}" stroke="#2f855a" stroke-width=".8"/>`; x += 16; }
    if (t) x += 6;
    for (let i = 0; i < o; i++) {
      const col = Math.floor(i / 5), row = i % 5;
      s += `<rect x="${x + col * 16}" y="${4 + row * 12}" width="11" height="11" fill="#ffd9a0" stroke="#c05621" stroke-width="1.5"/>`;
    }
    x += (Math.ceil(o / 5) || 0) * 16 + 4;
    return S(Math.max(x, 40), 64, s, 'bt', 'Base-ten blocks: ' + ([h && plural(h, 'hundred flat'), t && plural(t, 'ten rod'), o && plural(o, 'one cube')].filter(Boolean).join(', ') || 'none'));
  }
  function clock(h, m) {
    let s = '<circle cx="60" cy="60" r="57" fill="#fff" stroke="#334" stroke-width="4"/>';
    for (let i = 0; i < 60; i++) {
      const a = i * Math.PI / 30, big = i % 5 === 0, r1 = big ? 49 : 52;
      s += `<line x1="${60 + r1 * Math.sin(a)}" y1="${60 - r1 * Math.cos(a)}" x2="${60 + 55 * Math.sin(a)}" y2="${60 - 55 * Math.cos(a)}" stroke="#334" stroke-width="${big ? 2 : 1}"/>`;
    }
    for (let i = 1; i <= 12; i++) {
      const a = i * Math.PI / 6;
      s += `<text x="${(60 + 39 * Math.sin(a)).toFixed(1)}" y="${(60 - 39 * Math.cos(a) + 5).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="700" fill="#334">${i}</text>`;
    }
    const ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    s += `<line x1="60" y1="60" x2="${(60 + 26 * Math.sin(ha)).toFixed(1)}" y2="${(60 - 26 * Math.cos(ha)).toFixed(1)}" stroke="#d6336c" stroke-width="5" stroke-linecap="round"/>`;
    s += `<line x1="60" y1="60" x2="${(60 + 40 * Math.sin(ma)).toFixed(1)}" y2="${(60 - 40 * Math.cos(ma)).toFixed(1)}" stroke="#1c7ed6" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="60" r="4" fill="#334"/>`;
    const hh = ((h % 12) || 12), nx = hh % 12 + 1, mm = m % 5 ? `${plural(m % 5, 'small mark')} after the ${Math.floor(m / 5) || 12}` : `at the ${m / 5 || 12}`;
    return S(120, 120, s, 'clock', `Clock face with the numbers 1 to 12. The short hour hand points ${m === 0 ? `at the ${hh}` : `between the ${hh} and the ${nx}`}. The long minute hand points ${mm}.`);
  }
  const COIN = { P: { r: 15, f: '#d9925b', l: '1¢' }, N: { r: 17, f: '#cfd3d8', l: '5¢' }, D: { r: 13, f: '#e6e9ee', l: '10¢' }, Q: { r: 21, f: '#bfc5cc', l: '25¢' } };
  function coins(list) {
    let x = 4, s = '';
    list.forEach(k => {
      const c = COIN[k]; x += c.r;
      s += `<circle cx="${x}" cy="26" r="${c.r}" fill="${c.f}" stroke="#4a5568" stroke-width="2"/><text x="${x}" y="31" text-anchor="middle" font-size="${k === 'Q' ? 13 : 12}" font-weight="700" fill="#2d3748">${c.l}</text>`;
      x += c.r + 4;
    });
    return S(Math.max(x, 60), 52, s, 'coins', 'Coins, left to right: ' + list.map(k => ({ P: 'penny (1¢)', N: 'nickel (5¢)', D: 'dime (10¢)', Q: 'quarter (25¢)' })[k]).join(', '));
  }
  const SHAPE_ALT = {
    circle: 'A flat round shape with no straight sides and no corners', square: 'A flat shape with 4 equal straight sides and 4 square corners',
    rectangle: 'A flat shape with 4 straight sides and 4 square corners: 2 long sides and 2 short sides', triangle: 'A flat shape with 3 straight sides and 3 corners',
    hexagon: 'A flat shape with 6 straight sides and 6 corners', pentagon: 'A flat shape with 5 straight sides and 5 corners',
    trapezoid: 'A flat shape with 4 straight sides: a short top side and a long bottom side that are parallel, and 2 slanted sides',
    rhombus: 'A flat shape with 4 equal straight sides, standing on one corner like a diamond', cube: 'A solid shape like a box, with 6 square faces',
    sphere: 'A solid round shape like a ball, with no flat faces', cone: 'A solid shape with one round flat face at the bottom and a point at the top',
    cylinder: 'A solid shape like a can, with 2 round flat faces and a curved side'
  };
  function shape(name) {
    const st = 'fill="#ffd166" stroke="#333" stroke-width="3" stroke-linejoin="round"';
    const m = {
      circle: `<circle cx="45" cy="45" r="36" ${st}/>`,
      square: `<rect x="12" y="12" width="66" height="66" ${st}/>`,
      rectangle: `<rect x="6" y="22" width="78" height="46" ${st}/>`,
      triangle: `<polygon points="45,10 82,78 8,78" ${st}/>`,
      hexagon: `<polygon points="24,12 66,12 86,45 66,78 24,78 4,45" ${st}/>`,
      pentagon: `<polygon points="45,8 82,35 68,80 22,80 8,35" ${st}/>`,
      trapezoid: `<polygon points="28,18 62,18 84,72 6,72" ${st}/>`,
      rhombus: `<polygon points="45,6 82,45 45,84 8,45" ${st}/>`,
      cube: `<polygon points="14,30 54,30 54,76 14,76" fill="#9ad0f5" stroke="#333" stroke-width="3"/><polygon points="14,30 34,10 74,10 54,30" fill="#c8e6fb" stroke="#333" stroke-width="3"/><polygon points="54,30 74,10 74,56 54,76" fill="#6fb1e0" stroke="#333" stroke-width="3"/>`,
      sphere: `<circle cx="45" cy="45" r="36" fill="#f4a1a1" stroke="#333" stroke-width="3"/><path d="M26 30 Q34 20 46 18" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      cone: `<path d="M45 8 L80 66 A35 12 0 0 1 10 66 Z" fill="#c7a6f0" stroke="#333" stroke-width="3" stroke-linejoin="round"/>`,
      cylinder: `<path d="M14 24 V68 A31 11 0 0 0 76 68 V24" fill="#a8e0b0" stroke="#333" stroke-width="3"/><ellipse cx="45" cy="24" rx="31" ry="11" fill="#cdf0d2" stroke="#333" stroke-width="3"/>`
    };
    return S(90, 90, m[name], 'shape', SHAPE_ALT[name]);
  }
  function wedge(cx, cy, r, a0, a1) {
    const f = n => n.toFixed(2);
    return `M${cx} ${cy} L${f(cx + r * Math.cos(a0))} ${f(cy + r * Math.sin(a0))} A${r} ${r} 0 ${(a1 - a0) > Math.PI + 1e-6 ? 1 : 0} 1 ${f(cx + r * Math.cos(a1))} ${f(cy + r * Math.sin(a1))} Z`;
  }
  function fraction(parts, shaded, kind) {
    let s = '';
    if (kind === 'circle') {
      for (let i = 0; i < parts; i++) {
        const a0 = -Math.PI / 2 + i * 2 * Math.PI / parts, a1 = a0 + 2 * Math.PI / parts;
        s += `<path d="${wedge(50, 50, 42, a0, a1)}" fill="${i < shaded ? '#ff8fa3' : '#fff'}" stroke="#333" stroke-width="3" stroke-linejoin="round"/>`;
      }
    } else {
      const w = 90 / parts;
      for (let i = 0; i < parts; i++) s += `<rect x="${5 + i * w}" y="22" width="${w}" height="56" fill="${i < shaded ? '#ff8fa3' : '#fff'}" stroke="#333" stroke-width="3"/>`;
    }
    return S(100, 100, s, 'frac', `A ${kind === 'circle' ? 'circle' : 'rectangle'} cut into ${parts} equal parts, ${plural(shaded, 'part')} shaded`);
  }
  function array(r, c) {
    let s = '';
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) s += `<circle cx="${18 + j * 30}" cy="${18 + i * 30}" r="11" fill="#4dabf7" stroke="#1864ab" stroke-width="2"/>`;
    return S(c * 30 + 6, r * 30 + 6, s, 'arr', `An array of dots: ${plural(r, 'row')} with ${c} in each row`);
  }
  function ruler(len, unit) {
    const u = 26, x0 = 14;
    let s = `<rect x="${x0}" y="6" width="${len * u}" height="22" rx="4" fill="#ffb74d" stroke="#8a5a00" stroke-width="2"/>`;
    s += `<line x1="${x0 + len * u}" y1="28" x2="${x0 + len * u}" y2="40" stroke="#8a5a00" stroke-width="1.5" stroke-dasharray="3 2"/>`;
    s += `<rect x="${x0 - 4}" y="38" width="${10 * u + 8}" height="46" fill="#fff6c7" stroke="#8a5a00" stroke-width="2"/>`;
    for (let i = 0; i <= 10; i++) {
      const x = x0 + i * u;
      s += `<line x1="${x}" y1="38" x2="${x}" y2="56" stroke="#4a3b00" stroke-width="2"/><text x="${x}" y="74" text-anchor="middle" font-size="13" font-weight="700" fill="#4a3b00">${i}</text>`;
    }
    s += `<text x="${x0 + 10 * u + 2}" y="14" text-anchor="end" font-size="12" fill="#666">${unit}</text>`;
    return S(x0 * 2 + 10 * u, 90, s, 'ruler', `An orange bar above a ruler marked 0 to 10 (${unit}). The bar starts at 0 and ends at the ${len} mark.`);
  }
  function bars2(a, b) {
    const u = 22;
    const row = (l, n, y, col) => `<text x="4" y="${y + 17}" font-size="16" font-weight="800" fill="#333">${l}</text><rect x="28" y="${y}" width="${n * u}" height="24" rx="5" fill="${col}" stroke="#333" stroke-width="2"/>`;
    return S(28 + 13 * u, 90, row('A', a, 8, '#74c0fc') + row('B', b, 50, '#ffa94d'), 'bars2', `Two bars. Bar A is ${a} squares long and bar B is ${b} squares long.`);
  }
  function unitBar(n, em) {
    return `<div class="ubar"><div class="pencil" style="width:${n * 32}px">✏️ pencil</div><div class="units">${Array(n).fill(`<span>${em}</span>`).join('')}</div></div>`;
  }
  function tally(n) {
    let x = 6, s = '';
    for (let g = 0; g < Math.floor(n / 5); g++) {
      for (let i = 0; i < 4; i++) s += `<line x1="${x + i * 9}" y1="6" x2="${x + i * 9}" y2="40" stroke="#333" stroke-width="3" stroke-linecap="round"/>`;
      s += `<line x1="${x - 4}" y1="34" x2="${x + 34}" y2="12" stroke="#333" stroke-width="3" stroke-linecap="round"/>`;
      x += 46;
    }
    for (let i = 0; i < n % 5; i++) s += `<line x1="${x + i * 9}" y1="6" x2="${x + i * 9}" y2="40" stroke="#333" stroke-width="3" stroke-linecap="round"/>`;
    x += (n % 5) * 9 + 6;
    return S(Math.max(x, 30), 46, s, 'tally', `Tally marks: ${plural(Math.floor(n / 5), 'bundle')} of 5 and ${n % 5} single mark${n % 5 === 1 ? '' : 's'}`);
  }
  function pictureGraph(cats) {
    return `<table class="pg">${cats.map(c => `<tr><th>${c.label}</th><td>${Array(c.n).fill(c.em).join('')}</td></tr>`).join('')}</table>`;
  }
  function barGraph(cats) {
    const W = 290, H = 170, x0 = 34, y0 = 140, uh = 12, bw = 38, gap = (W - x0 - 10 - cats.length * bw) / cats.length;
    let s = '';
    for (let i = 0; i <= 10; i++) {
      const y = y0 - i * uh;
      s += `<line x1="${x0}" y1="${y}" x2="${W - 6}" y2="${y}" stroke="${i === 0 ? '#333' : '#ddd'}" stroke-width="${i === 0 ? 2 : 1}"/>`;
      if (i % 2 === 0) s += `<text x="${x0 - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#333">${i}</text>`;
    }
    cats.forEach((c, i) => {
      const x = x0 + gap / 2 + i * (bw + gap);
      s += `<rect x="${x}" y="${y0 - c.n * uh}" width="${bw}" height="${c.n * uh}" fill="${['#74c0fc', '#ffa94d', '#8ce99a', '#f783ac'][i % 4]}" stroke="#333" stroke-width="2"/><text x="${x + bw / 2}" y="${y0 + 15}" text-anchor="middle" font-size="11" font-weight="700" fill="#333">${c.label}</text>`;
    });
    return S(W, H, s, 'bar', 'Bar graph with a scale from 0 to 10: ' + cats.map(c => `${String(c.label).replace(/<[^>]+>/g, '')} ${c.n}`).join(', '));
  }

  /* ---------- generators ---------- */
  const gCount = (lo, hi) => () => { const n = rl([lo, hi > 10 ? hi - 1 : hi], [lo, hi], [hi > 10 ? lo + 2 : lo, hi]), em = pick(EM); return Q('How many?', objs(em, n), n, nChoices(n, { min: 0, max: Math.max(10, hi + 2), spread: L(4, 2, 2) }), `Touch and count each one. There are ${n}.`, { say: 'How many?' }); };
  const gFrame = (lo, hi) => () => { const n = band(lo, hi); return Q('How many dots are in the ten frame?', tenFrame(n), n, nChoices(n, { min: 0, max: 10, spread: L(4, 2, 2) }), `${n} dots. ${10 - n} empty spaces make 10.`); };
  /* two different numbers to compare: Easy at least 2 apart, Medium any, Hard 1 or 2 apart */
  const twoNums = (lo, hi) => { const a = riU(lo, hi), bad = b => a === b || (_lv === 1 && Math.abs(a - b) < 2) || (_lv === 3 && Math.abs(a - b) > 2); let b = riU(lo, hi); while (bad(b)) b = riU(lo, hi); return [a, b]; };
  const gMoreFewer = (lo, hi) => () => {
    const [a, b] = twoNums(lo, hi);
    const more = rnd() < .5, em = pick(EM);
    const v = `<div class="two"><div class="grp"><b>A</b>${objs(em, a)}</div><div class="grp"><b>B</b>${objs(em, b)}</div></div>`;
    return Q(`Which group has <b>${more ? 'more' : 'fewer'}</b>?`, v, more ? (a > b ? 'A' : 'B') : (a < b ? 'A' : 'B'), ['A', 'B'], `A has ${a}. B has ${b}.`);
  };
  const gGreater = max => () => {
    const [a, b] = twoNums(0, max);
    const g = rnd() < .5;
    return Q(`Which number is <b>${g ? 'greater' : 'less'}</b>?`, `<div class="big2"><span>${a}</span><span>${b}</span></div>`, g ? Math.max(a, b) : Math.min(a, b), [a, b], `${Math.max(a, b)} is greater than ${Math.min(a, b)}.`);
  };
  const gNeighbor = (lo, hi) => () => {
    /* Easy: counting forward. Hard: counting back or filling the gap */
    const t = pick(L(['after', 'after', 'between', 'before'], ['after', 'before', 'between'], ['before', 'before', 'between', 'after'])), n = band(lo + 1, hi - 1);
    if (t === 'after') return Q(`What number comes <b>after</b> ${n}?`, '', n + 1, nChoices(n + 1, { min: lo, max: hi + 1, spread: 2 }), `Counting: ${n}, ${n + 1}.`);
    if (t === 'before') return Q(`What number comes <b>before</b> ${n}?`, '', n - 1, nChoices(n - 1, { min: Math.max(0, lo - 1), max: hi, spread: 2 }), `Counting: ${n - 1}, ${n}.`);
    return Q(`What number is <b>between</b> ${n - 1} and ${n + 1}?`, '', n, nChoices(n, { min: lo, max: hi, spread: 2 }), `${n - 1}, ${n}, ${n + 1}.`);
  };
  const gAddPic = (max, choice, hmax) => () => {
    const [a, b] = pair(1, max, hmax), e1 = pick(EM); let e2 = pick(EM); while (e2 === e1) e2 = pick(EM);
    return Q(`${a} + ${b} = {_}`, `<div class="eqv">${objs(e1, a)}<span class="op">+</span>${objs(e2, b)}</div>`, a + b, choice ? nChoices(a + b, { min: 0, max: Math.max(max, a + b + 2), spread: 2 }) : null, `Put them together: ${a} and ${b} make ${a + b}.`);
  };
  const gSubPic = (max, choice, hmax) => () => {
    const [a, b] = diff(1, max, hmax), em = pick(EM);
    return Q(`${a} ${MINUS} ${b} = {_}`, objs(em, a, 5, b), a - b, choice ? nChoices(a - b, { min: 0, max: Math.max(max, a), spread: 2 }) : null, `Start with ${a}. Take away ${b} (the faded ones). ${a - b} are left.`);
  };
  const gPartner10 = choice => () => {
    const a = rl([4, 9], [1, 9], [1, 7]), b = 10 - a;
    return Q(`${a} and {_} make 10.`, tenFrame(a), b, choice ? nChoices(b, { min: 0, max: 10, spread: 2 }) : null, `${a} dots + ${b} empty spaces fill the frame to make 10.`);
  };
  const gDecompose = () => {
    const n = L(riU(3, 6), riU(3, 10), riU(7, 10)), a = _lv === 3 ? riU(2, n - 2) : riU(1, n - 1), em = pick(EM);
    return Q(`You have ${a}. You need ${n}. How many more? {_}`, objs(em, a), n - a, nChoices(n - a, { min: 0, max: 10, spread: 2 }), `${a} and ${n - a} make ${n}.`);
  };
  const gTeen = () => {
    const e = rl([1, 6], [1, 9], [3, 9]);
    if (_lv === 3) return Q(`${10 + e} = 10 + {_}`, tenFrame(10), e, nChoices(e, { min: 1, max: 9, spread: 2 }), `${10 + e} is one ten and ${e} ones, so ${10 + e} = 10 + ${e}.`);
    return Q(`10 and ${e} is {_}`, `<div class="two">${tenFrame(10)}${tenFrame(e)}</div>`, 10 + e, nChoices(10 + e, { min: 11, max: 19, spread: 2 }), `One full ten and ${e} ones make ${10 + e}.`);
  };
  const gSkip = (steps, maxv, choice) => () => {
    const step = pick(steps);
    let start;
    if (step === 1) start = band(1, maxv - 6); else start = step * band(step >= 100 ? 1 : 0, Math.max(1, Math.floor((maxv - step * 5) / step)));
    if (step === 1 && maxv <= 20 && start < 1) start = 1;
    const seq = [0, 1, 2, 3, 4].map(i => start + i * step), bi = ri(1, 4), ans = seq[bi];
    const txt = seq.map((n, i) => i === bi ? '{_}' : n).join(', ');
    return mis(Q(`Count by ${step}s.<div class="seq">${txt}</div>`, '', ans, choice ? nChoices(ans, { min: 0, max: maxv, spread: 3, unit: step }) : null, `Count by ${step}s: ${seq.join(', ')}.`),
      step > 1 ? [[seq[bi - 1] + 1, 'count-by-ones', `This pattern jumps by ${step} each time, not by 1. ${seq[bi - 1]} + ${step} = ${ans}.`]] : [], true);
  };
  const SH2 = { circle: 0, square: 4, triangle: 3, rectangle: 4, hexagon: 6, pentagon: 5, trapezoid: 4, rhombus: 4 };
  const gName2D = set => () => { const s = pick(set); return Q('What shape is this?', shape(s), s, wChoices(s, set), `This is a ${s}.`); };
  const gName3D = () => { const set = ['cube', 'sphere', 'cone', 'cylinder'], s = pick(set); return Q('What solid shape is this?', shape(s), s, wChoices(s, set), `This is a ${s}.`); };
  /* K.G.A.3 flat vs solid, and K.G.A.2 find a named shape among others (MPA-45: grows the K shapes pool past 9 facts) */
  const S3 = ['cube', 'sphere', 'cone', 'cylinder'];
  const gFlatSolid = set => () => { const s = pick([...set, ...S3]), solid = S3.includes(s); return Q('Is this shape <b>flat</b> or <b>solid</b>?', shape(s), solid ? 'solid' : 'flat', ['flat', 'solid'], `A ${s} is ${solid ? 'solid: it is not flat, you can hold it like a ball or a box' : 'flat: you can draw it on paper'}.`); };
  const gFindShape = set => () => {
    const all = [...set, ...S3], s = pick(all), others = shuf(all.filter(x => x !== s)).slice(0, 2), row = shuf([s, ...others]), L3 = ['A', 'B', 'C'], ans = L3[row.indexOf(s)];
    return Q(`Which one is the <b>${s}</b>?`, `<div class="two">${row.map((x, i) => `<div class="grp"><b>${L3[i]}</b>${shape(x)}</div>`).join('')}</div>`, ans, L3, `The ${s} is ${ans}.`);
  };
  const gSides = set => () => { const s = pick(set), n = SH2[s]; return Q('How many sides does this shape have?', shape(s), n, nChoices(n, { min: 3, max: 8, spread: 2 }), `A ${s} has ${n} sides.`); };
  const gLonger = () => {
    /* Easy at least 4 units apart, Hard only 2 or 3 */
    const far = L([4, 9], [2, 9], [2, 3]), a = riU(3, 12), off = b => Math.abs(a - b) < far[0] || Math.abs(a - b) > far[1]; let b = riU(3, 12); while (off(b)) b = riU(3, 12);
    const lg = rnd() < .5;
    return Q(`Which is <b>${lg ? 'longer' : 'shorter'}</b>?`, bars2(a, b), lg ? (a > b ? 'A' : 'B') : (a < b ? 'A' : 'B'), ['A', 'B'], `A is ${a} units long and B is ${b} units long.`);
  };
  const gSort = () => {
    const ems = shuf(EM).slice(0, 3), cnt = ems.map(() => rl([1, 4], [1, 5], [2, 6])), list = [];
    ems.forEach((e, i) => { for (let k = 0; k < cnt[i]; k++) list.push(e); });
    const v = '<div class="objs mix">' + shuf(list).map(e => `<span class="o">${e}</span>`).join('') + '</div>';
    const t = ri(0, 2);
    return Q(`How many ${ems[t]} are there?`, v, cnt[t], nChoices(cnt[t], { min: 0, max: 8, spread: 2 }), `Sort them: ${ems.map((e, i) => cnt[i] + ' ' + e).join(', ')}.`);
  };
  const gWord = (lo, max, kinds, hmax) => () => {
    const k = pick(kinds || ['add', 'sub', 'cmp']), [n1, n2] = shuf(NAMES), th = pick(THINGS), p = th[0];
    if (k === 'add') { const [a, b] = pair(lo, max, hmax); return mis(Q(`${n1} has ${a} ${p}. ${n1} gets ${b} more ${p}. How many ${p} does ${n1} have now? {_}`, '', a + b, null, `Add: ${a} + ${b} = ${a + b}.`), [[Math.abs(a - b), 'op-swap', `${n1} gets more, so the number goes up. Add: ${a} + ${b}.`]]); }
    if (k === 'sub') { const [a, b] = diff(lo, max, hmax); return mis(Q(`${n1} has ${a} ${p}. ${n1} gives ${b} ${p} to ${n2}. How many ${p} does ${n1} have left? {_}`, '', a - b, null, `Subtract: ${a} ${MINUS} ${b} = ${a - b}.`), [[a + b, 'op-swap', `${n1} gives some away, so ${n1} ends up with fewer. Subtract: ${a} ${MINUS} ${b}.`]]); }
    const [a, b] = diff(lo, max, hmax); return mis(Q(`${n1} has ${a} ${p}. ${n2} has ${b} ${p}. How many more ${p} does ${n1} have than ${n2}? {_}`, '', a - b, null, `Compare by subtracting: ${a} ${MINUS} ${b} = ${a - b}.`), [[a + b, 'op-swap', `“How many more” asks for the difference between the two amounts, so subtract: ${a} ${MINUS} ${b}.`]]);
  };
  /* Hard within 20 (MPA-44) also asks for a missing addend or three addends (make a ten first), not only a + b = ? */
  const gAddEq = (lo, max, hmax) => () => {
    const [a, b] = pair(lo, max, hmax), M = hmax || max, r = _lv === 3 && M > 10 && M <= 20 ? rnd() : 1;
    if (r < .2) { const x = riU(1, 9), y = 10 - x, z = riU(2, Math.min(9, M - 10)); return Q(`${x} + ${z} + ${y} = {_}`, '', 10 + z, null, `Make a ten first: ${x} + ${y} = 10. Then 10 + ${z} = ${10 + z}.`); }
    if (r < .4) return mis(Q(`${a} + {_} = ${a + b}`, '', b, null, `${a} + ${b} = ${a + b}, so the missing number is ${b}.`), [[2 * a + b, 'added-both', `${a + b} is the total. Find the missing part: what do you add to ${a} to make ${a + b}?`]]);
    return Q(`${a} + ${b} = {_}`, '', a + b, null, `${a} + ${b} = ${a + b}.`);
  };
  const gSubEq = (lo, max, hmax) => () => {
    const [a, b] = diff(lo, max, hmax), M = hmax || max;
    if (_lv === 3 && M > 10 && M <= 20 && rnd() < .25) return mis(Q(`${a} ${MINUS} {_} = ${a - b}`, '', b, null, `${a} ${MINUS} ${b} = ${a - b}. Think: ${a - b} + ${b} = ${a}.`), [[2 * a - b, 'added-both', `Start with ${a} and take some away to leave ${a - b}. The missing number is smaller than ${a}.`]]);
    return Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `${a} ${MINUS} ${b} = ${a - b}.`);
  };
  const gMissing = (max, hmax) => () => {
    const t = ri(0, 2);
    if (t === 0) { const [a, b] = pair(1, max, hmax); return mis(Q(`${a} + {_} = ${a + b}`, '', b, null, `${a} + ${b} = ${a + b}, so the missing number is ${b}.`), [[2 * a + b, 'added-both', `${a + b} is the total. Find the missing part: what do you add to ${a} to make ${a + b}?`]]); }
    if (t === 1) { const [a, b] = pair(1, max, hmax); return mis(Q(`{_} + ${b} = ${a + b}`, '', a, null, `${a} + ${b} = ${a + b}, so the missing number is ${a}.`), [[a + 2 * b, 'added-both', `${a + b} is the total. Find the missing part: what plus ${b} makes ${a + b}?`]]); }
    const [c, a] = diff(1, max, hmax); return mis(Q(`${c} ${MINUS} {_} = ${a}`, '', c - a, null, `${c} ${MINUS} ${c - a} = ${a}.`), [[c + a, 'added-both', `Start with ${c} and take some away to leave ${a}. The missing number is smaller than ${c}.`]]);
  };
  const gFactFamily = (max, hmax) => () => {
    const [a, b] = pair(1, max, hmax), s = a + b;
    return Q(`${a} + ${b} = ${s}, so ${s} ${MINUS} ${b} = {_}`, '', a, null, `Addition and subtraction are partners: ${s} ${MINUS} ${b} = ${a}.`);
  };
  const gDoubles = () => {
    const a = L(riU(1, 5), riU(1, 10), riU(5, 9));
    if (rnd() < L(.6, .5, .35)) return Q(`${a} + ${a} = {_}`, '', 2 * a, null, `Doubles: ${a} + ${a} = ${2 * a}.`);
    return Q(`${a} + ${a + 1} = {_}`, '', 2 * a + 1, null, `Near doubles: ${a} + ${a} = ${2 * a}, then 1 more is ${2 * a + 1}.`);
  };
  const gMake10 = () => {
    const a = rl([8, 9], [6, 9], [6, 8]), b = riU(11 - a, L(6, 9, 9)), need = 10 - a;
    return Q(`${a} + ${b} = {_}`, '', a + b, null, `Make a ten: ${a} + ${need} = 10, then 10 + ${b - need} = ${a + b}.`);
  };
  const gTensOnes = () => {
    const t = rl([1, 5], [1, 9], [4, 9]), o = riU(0, 9), n = t * 10 + o, k = ri(0, 2);
    const swap = o ? [o * 10 + t, 'digit-swap', `The tens come first. ${t} tens and ${o} ones is ${n}, not ${o * 10 + t}.`] : null;
    if (k === 0) return mis(Q('What number do the blocks show?', baseTen(0, t, o), n, nChoices(n, { min: 10, max: 99, spread: 3, unit: rnd() < .5 ? 1 : 10 }), `${t} tens and ${o} ones is ${n}.`),
      [swap, [t + o, 'blocks-as-ones', `Each long block is a ten, worth 10. Count the tens by 10s: ${t * 10}, then add ${o} ones.`]].filter(Boolean), true);
    if (k === 1) return mis(Q(`${n} is {_} tens and ${o} ones.`, baseTen(0, t, o), t, null, `The tens digit of ${n} is ${t}.`), [[o, 'tens-ones-mixup', `${o} is the ones digit. The tens digit is the one on the left.`]]);
    return mis(Q(`${t} tens and ${o} ones = {_}`, '', n, null, `${t * 10} + ${o} = ${n}.`), [swap, [t + o, 'tens-as-ones', `${t} tens is ${t * 10}, not ${t}. Then add ${o} ones.`]].filter(Boolean));
  };
  const gCompareNum = (lo, hi) => () => {
    const a = band(lo, hi), b = rnd() < .2 ? a : rival(a, lo, hi);
    const ans = a < b ? '<' : a > b ? '>' : '=';
    return mis(Q('Which symbol goes in the circle?', `<div class="big2">${a} <span class="circ">○</span> ${b}</div>`, ans, ['<', '>', '='], `${a} is ${ans === '<' ? 'less than' : ans === '>' ? 'greater than' : 'equal to'} ${b}.`),
      ans === '=' ? [] : [[ans === '<' ? '>' : '<', 'symbol-reversed', symWhy(Math.max(a, b), ans)]]);
  };
  const gOrder3 = (lo = 100, hi = 999) => () => {
    /* Hard: all three share the first digit, so the next place decides */
    const s = new Set(), first = _lv === 3 ? band(lo, hi) : 0; while (s.size < 3) s.add(_lv === 3 ? rival(first, lo, hi) : band(lo, hi));
    const arr = [...s], g = rnd() < .5;
    return Q(`Which number is the <b>${g ? 'greatest' : 'least'}</b>?`, '', g ? Math.max(...arr) : Math.min(...arr), arr, lo >= 100 ? 'Compare hundreds first, then tens, then ones.' : 'Compare the tens first. If the tens match, compare the ones.');
  };
  const gMoreLess = (lo, hi, steps, dir) => () => {
    const st = pick(steps), more = dir ? dir === 'more' : rnd() < .5; let n = band(lo, hi);
    if (!more && n - st < 0) n += st;
    const how = st === 1 ? 'Count on or back by 1' : st === 10 ? 'The tens digit changes by 1' : 'The hundreds digit changes by 1';
    const place = st === 1 ? 'ones' : st === 10 ? 'tens' : 'hundreds', off = st === 1 ? 10 : st / 10;
    return mis(Q(`What is ${st} ${more ? 'more' : 'less'} than ${n}? {_}`, '', more ? n + st : n - st, null, `${how}: ${n} → ${more ? n + st : n - st}.`),
      [[more ? n + off : n - off, 'wrong-place', `${st} ${more ? 'more' : 'less'} changes the ${place} digit by 1.`], [more ? n - st : n + st, 'op-swap', `“${more ? 'More' : 'Less'}” means the number gets ${more ? 'bigger' : 'smaller'}.`]]);
  };
  const gAddTens1 = () => {
    /* Hard (MPA-44, 1.NBT.C.4): 2-digit + 1-digit with regrouping (47 + 6), or 2-digit + multiple of ten (36 + 40) */
    if (_lv === 3) {
      if (rnd() < .5) { const a = riU(11, 93), b = riU(Math.max(2, 10 - a % 10), 9); if (a + b <= 99) return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Make a ten: ${a} + ${10 - a % 10} = ${a + 10 - a % 10}, then add ${b - (10 - a % 10)} more: ${a + b}.`), misAdd(a, b)); }
      const a = riU(11, 79), b = 10 * riU(1, Math.floor((99 - a) / 10)); return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Add the tens: ${a} + ${b} = ${a + b}. The ones stay the same.`), [[a + b / 10, 'tens-as-ones', `${b} is ${b / 10} ten${b > 10 ? 's' : ''}, so the tens digit goes up by ${b / 10}. The ones stay the same.`]]);
    }
    const m = ri(0, 2);
    if (m === 0) { const a = 10 * rl([1, 3], [1, 5]), b = 10 * rl([1, 3], [1, 4]); return Q(`${a} + ${b} = {_}`, '', a + b, null, `${a / 10} tens + ${b / 10} tens = ${(a + b) / 10} tens = ${a + b}.`); }
    if (m === 1) { const a = rl([11, 40], [11, 60]), b = 10 * riU(1, Math.min(L(3, 9, 9), Math.floor((99 - a) / 10))); return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Add the tens: ${a} + ${b} = ${a + b}.`), [[a + b / 10, 'tens-as-ones', `${b} is ${b / 10} ten${b > 10 ? 's' : ''}, so the tens digit goes up by ${b / 10}. The ones stay the same.`]]); }
    const a = rl([11, 49], [11, 89]), b = riU(1, Math.min(L(5, 9, 9), 99 - a)); return Q(`${a} + ${b} = {_}`, '', a + b, null, `${a} + ${b} = ${a + b}.`);
  };
  const gSubTens = () => {
    /* Hard (MPA-44, 1.NBT.C.6): 2-digit − 1-digit across a ten (53 − 6), or 2-digit − multiple of ten (84 − 30) */
    if (_lv === 3) {
      if (rnd() < .5) { const a = riU(21, 99), b = riU(a % 10 + 1, 9); if (a % 10 < b && a - b > 9) return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Not enough ones. ${a} ${MINUS} ${a % 10} = ${a - a % 10}, then take away ${b - a % 10} more: ${a - b}.`), misSub(a, b)); }
      const a = riU(31, 99), b = 10 * riU(1, Math.floor((a - 1) / 10)); return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Take away ${b / 10} ${b / 10 === 1 ? 'ten' : 'tens'}: ${a} ${MINUS} ${b} = ${a - b}. The ones stay the same.`), [[a - b / 10, 'tens-as-ones', `${b} is ${b / 10} ten${b > 10 ? 's' : ''}. Take them from the tens digit; the ones stay the same.`]]);
    }
    if (rnd() < .5) { const a = 10 * rl([2, 5], [2, 9]), b = 10 * riU(1, a / 10 - 1); return Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `${a / 10} tens ${MINUS} ${b / 10} tens = ${(a - b) / 10} tens = ${a - b}.`); }
    const a = rl([21, 59], [21, 99]), b = 10 * riU(1, Math.floor((a - 1) / 10)); return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Take away ${b / 10} ${b / 10 === 1 ? 'ten' : 'tens'}: ${a} ${MINUS} ${b} = ${a - b}. The ones stay the same.`), [[a - b / 10, 'tens-as-ones', `${b} is ${b / 10} ten${b > 10 ? 's' : ''}. Take them from the tens digit; the ones stay the same.`]]);
  };
  const gPartner5 = () => {
    if (_lv === 3) { const n = riU(6, 9), a = riU(1, n - 1); return Q(`${a} and {_} make ${n}.`, '', n - a, nChoices(n - a, { min: 0, max: 9, spread: 2 }), `${a} and ${n - a} make ${n}.`); }
    const a = rl([1, 5], [0, 5]), b = 5 - a; return Q(`${a} and {_} make 5.`, objs(pick(EM), a), b, nChoices(b, { min: 0, max: 5, spread: 2 }), `${a} and ${b} make 5.`); };
  const gThinkAdd = () => {
    let c, b; if (_lv === 3) [c, b] = diff(2, 18, 18); else { c = rl([6, 13], [6, 18]); b = riU(2, Math.min(L(5, 9, 9), c - 1)); }
    const a = c - b; return Q(`${c} ${MINUS} ${b} = {_}`, `<div class="big2" style="font-size:1.4rem">Think: ${b} + ? = ${c}</div>`, a, null, `${b} + ${a} = ${c}, so ${c} ${MINUS} ${b} = ${a}.`);
  };
  const gSortMost = () => {
    const ems = shuf(EM).slice(0, 3); let cnt;
    do { cnt = ems.map(() => rl([1, 5], [1, 6], [3, 7])); } while (new Set(cnt).size < 3);
    const list = []; ems.forEach((e, i) => { for (let k = 0; k < cnt[i]; k++) list.push(e); });
    const v = '<div class="objs mix">' + shuf(list).map(e => `<span class="o">${e}</span>`).join('') + '</div>', most = rnd() < .5, idx = cnt.indexOf(most ? Math.max(...cnt) : Math.min(...cnt));
    return Q(`Which group has the <b>${most ? 'most' : 'fewest'}</b>?`, v, ems[idx], ems, `Count each group: ${ems.map((e, i) => cnt[i] + ' ' + e).join(', ')}.`);
  };
  /* MPA-45: more question forms for tiny fact pools (K.OA within 10, K.NBT teens) instead of repeating facts */
  const gSubMissing = max => () => {
    const [a, b] = diff(1, max), em = pick(EM);
    return mis(Q(`${a} ${MINUS} {_} = ${a - b}`, objs(em, a, 5, b), b, nChoices(b, { min: 0, max: Math.max(max, a), spread: 2 }), `Start with ${a}. ${a - b} are left, so ${b} were taken away (the faded ones).`), [[a + (a - b), 'added-both', `Start with ${a} and take some away to leave ${a - b}. The missing number is smaller than ${a}.`]]);
  };
  const gSubTF = max => () => {
    const [a, b] = diff(1, max); let c = a - b; const ok = rnd() < .5; if (!ok) c += pick([-2, -1, 1, 2]); if (c < 0) c = a - b + 1;
    const tr = c === a - b;
    return Q('Is this true or false?', `<div class="big2">${a} ${MINUS} ${b} = ${c}</div>`, tr ? 'true' : 'false', ['true', 'false'], `${a} ${MINUS} ${b} = ${a - b}, so it is ${tr ? 'true' : 'false'}.`);
  };
  const gTeenEq = () => { const e = rl([1, 6], [1, 9], [3, 9]); return Q(`10 + ${e} = {_}`, tenFrame(e), 10 + e, nChoices(10 + e, { min: 11, max: 19, spread: 2 }), `10 and ${e} more is ${10 + e}.`); };
  const gTeenTens = () => { const e = rl([1, 6], [1, 9], [3, 9]), n = 10 + e; return Q(`${n} is 1 ten and {_} ones.`, '', e, nChoices(e, { min: 0, max: 9, spread: 2 }), `${n} is 1 ten and ${e} ones.`); };
  const gTeenDecomp = () => { const n = rl([11, 16], [11, 19], [13, 19]), o = n - 10; return Q(`${n} is 10 and {_} more.`, `<div class="two">${tenFrame(10)}${tenFrame(o)}</div>`, o, nChoices(o, { min: 1, max: 9, spread: 2 }), `${n} is one ten and ${o} ones.`); };
  const PAIRS = [['🐘', '🐭', 'heavier', 'lighter'], ['🚛', '🚲', 'heavier', 'lighter'], ['🦒', '🐰', 'taller', 'shorter'], ['🌲', '🌱', 'taller', 'shorter'], ['🏢', '🏠', 'taller', 'shorter'], ['🐻', '🐦', 'heavier', 'lighter']];
  const gAttr = () => {
    const p = pick(PAIRS), big = rnd() < .5, w = big ? p[2] : p[3], flip = rnd() < .5, x = flip ? p[1] : p[0], y = flip ? p[0] : p[1];
    return Q(`Which is <b>${w}</b>?`, `<div class="big2"><span>${x}</span><span>${y}</span></div>`, big ? p[0] : p[1], [x, y], `The ${big ? p[0] : p[1]} is ${w}.`);
  };
  const gMoney2 = () => {
    const k = ri(0, 2);
    if (k === 0) { const c = pick([['dime', 10, 'D'], ['nickel', 5, 'N'], ['quarter', 25, 'Q']]), n = ri(2, 5); return Q(`${n} ${c[0]}s are worth {_}¢.`, coins(Array(n).fill(c[2])), n * c[1], null, `Count by ${c[1]}s: ${Array.from({ length: n }, (_, i) => (i + 1) * c[1]).join(', ')}.`); }
    if (k === 1) { const c = pick([['dime', 10], ['nickel', 5], ['quarter', 25], ['dollar', 100]]); return Q(`How many pennies make 1 ${c[0]}? {_}`, '', c[1], null, `1 ${c[0]} is worth ${c[1]}¢, the same as ${c[1]} pennies.`); }
    const d = ri(1, 3), c = pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75]); return Q(`${d} dollar${d > 1 ? 's' : ''} and ${c}¢ = {_}¢`, '', 100 * d + c, null, `1 dollar = 100¢. ${100 * d}¢ + ${c}¢ = ${100 * d + c}¢.`);
  };
  const gUnitPick = () => {
    const it = pick([['a pencil', 'inches', 'feet'], ['a pool', 'feet', 'inches'], ['a crayon', 'centimeters', 'meters'], ['a school bus', 'meters', 'centimeters'], ['a book', 'inches', 'feet'], ['a hallway', 'feet', 'inches'], ['a paper clip', 'centimeters', 'meters'], ['a playground', 'meters', 'centimeters']]);
    return Q(`Which unit is best to measure the length of <b>${it[0]}</b>?`, '', it[1], shuf([it[1], it[2]]), `${it[1]} are the better size of unit for ${it[0]}.`);
  };
  const gMeasureDiff = () => {
    const o = pick([['rope', 'ribbon'], ['pencil', 'crayon'], ['scarf', 'belt'], ['stick', 'twig']]), u = pick(['cm', 'in']), a = rl([6, 12], [6, 18], [9, 18]), b = riU(2, a - 2);
    const nm = pick(NAMES); return Q(`${nm}'s ${o[0]} is ${a} ${u} long. The ${o[1]} is ${b} ${u} long. How much longer is ${nm}'s ${o[0]}? {_} ${u}`, bars2(Math.min(a, 13), Math.min(b, 13)), a - b, null, `${a} ${MINUS} ${b} = ${a - b}.`);
  };
  const fmt = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
  const gClock = mode => () => {
    const h = riU(1, 12), m = mode === 'hour' ? 0 : mode === 'half' ? pick([0, 30]) : 5 * rl([0, 6], [0, 11], [5, 11]), ans = fmt(h, m);
    const pool = new Set([fmt(h, (m + 30) % 60), fmt(h % 12 + 1, m), fmt(h === 1 ? 12 : h - 1, m), fmt(h, m === 0 ? 30 : 0), fmt(m / 5 || 12, (h * 5) % 60), fmt(h, (m + 5) % 60)]);
    pool.delete(ans);
    const ch = shuf([ans, ...shuf([...pool]).slice(0, 3)]);
    const tags = [[fmt(m / 5 || 12, (h * 5) % 60), 'hands-swapped', 'The short hand shows the hour. The long hand shows the minutes.']];
    if (m >= 30) tags.push([fmt(h % 12 + 1, m), 'hour-hand-next', `The short hand has gone past ${h} but has not reached ${h % 12 + 1} yet, so the hour is still ${h}.`]);
    return mis(Q('What time does the clock show?', clock(h, m), ans, ch, m === 0 ? `The short hand points to ${h} and the long hand points to 12: ${h} o'clock.` : `The short hand is near ${h}. The long hand points to ${m / 5}, so it is ${m} minutes past.`), tags, true);
  };
  const gAmPm = () => {
    const ev = [['eats breakfast', '8:00', 'a.m.'], ['goes to school', '8:30', 'a.m.'], ['eats dinner', '6:00', 'p.m.'], ['goes to bed', '8:00', 'p.m.'], ['plays outside after school', '4:00', 'p.m.'], ['wakes up', '7:00', 'a.m.'], ['brushes teeth before bed', '8:30', 'p.m.']], e = pick(ev), n = pick(NAMES);
    return Q(`${n} ${e[0]} at ${e[1]}. Is that a.m. or p.m.?`, '', e[2], ['a.m.', 'p.m.'], `a.m. is from midnight to noon. p.m. is from noon to midnight.`);
  };
  const gCoins = () => {
    let q, d, n, p, tot;
    do { q = ri(0, 2); d = ri(0, 3); n = ri(0, 2); p = ri(0, 4); } while (q + d + n + p < 2);
    const list = [...Array(q).fill('Q'), ...Array(d).fill('D'), ...Array(n).fill('N'), ...Array(p).fill('P')];
    let run = 0; const steps = list.map(k => (run += parseInt(COIN[k].l, 10)));
    return mis(Q('How many cents in all? {_}¢', coins(list), run, null, `Count on: ${steps.map(x => x + '¢').join(', ')}.`), [[list.length, 'coins-counted', `There are ${list.length} coins, but each coin is worth a different amount. Add their values, biggest coins first.`]]);
  };
  const gRuler = () => { const len = rl([2, 6], [2, 9], [4, 9]), u = pick(['in', 'cm']); return Q(`How long is the crayon? {_} ${u === 'in' ? 'inches' : 'centimeters'}`, ruler(len, u), len, null, `The crayon starts at 0 and ends at ${len}.`); };
  const gUnits = () => { const n = rl([2, 6], [2, 9], [4, 9]), em = pick(['📎', '🧱', '🍪']); return Q(`How many ${em} long is the pencil? {_}`, unitBar(n, em), n, null, `Count the ${em} under the pencil: ${n}.`); };
  const gTally = () => { const n = rl([2, 12], [2, 20], [11, 25]); return Q('How many tally marks? {_}', tally(n), n, null, `Count by fives: each group is 5. Then count the extras.`); };
  const gGraph = kind => () => {
    const sets = [[['🍎', 'Apples'], ['🍌', 'Bananas'], ['🍇', 'Grapes'], ['🍊', 'Oranges']], [['🐶', 'Dogs'], ['🐱', 'Cats'], ['🐰', 'Rabbits'], ['🐟', 'Fish']], [['⚽', 'Soccer'], ['🏒', 'Hockey'], ['⚾', 'Baseball'], ['🎾', 'Tennis']]];
    const base = pick(sets), k = kind === 'pic' ? 3 : 4, vals = shuf([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k);
    const cats = base.slice(0, k).map((b, i) => ({ em: b[0], label: kind === 'pic' ? b[1] : b[1], n: vals[i] }));
    const v = kind === 'pic' ? pictureGraph(cats) : barGraph(cats), t = ri(0, 2);
    if (t === 0) { const c = pick(cats); return Q(`How many ${c.label.toLowerCase()}?`, v, c.n, nChoices(c.n, { min: 0, max: 10, spread: 2 }), `Read the ${kind === 'pic' ? 'pictures' : 'bar'} for ${c.label}: ${c.n}.`); }
    if (t === 1) { const mx = Math.max(...vals), c = cats.find(x => x.n === mx); return Q('Which has the <b>most</b>?', v, c.label, cats.map(x => x.label), `${c.label} has the most (${c.n}).`); }
    const [c1, c2] = shuf(cats).slice(0, 2), hi = c1.n > c2.n ? c1 : c2, lo = hi === c1 ? c2 : c1;
    return Q(`How many more ${hi.label.toLowerCase()} than ${lo.label.toLowerCase()}? {_}`, v, hi.n - lo.n, null, `${hi.n} ${MINUS} ${lo.n} = ${hi.n - lo.n}.`);
  };
  const FR = { 2: ['one half'], 3: ['one third', 'two thirds'], 4: ['one fourth', 'three fourths'] };
  const gFracName = set => () => {
    const p = pick(set);
    if (rnd() < .3) return Q('How many equal parts does the shape have? {_}', fraction(p, 0, pick(['circle', 'rect'])), p, null, `Count the equal parts: ${p}.`);
    const s = p === 2 ? 1 : pick([1, p - 1]), name = s === 1 ? FR[p][0] : FR[p][1];
    const pool = []; set.forEach(x => FR[x].forEach(n => pool.push(n))); pool.push('one whole');
    const other = p > 2 ? (s === 1 ? FR[p][1] : FR[p][0]) : null;
    return mis(Q('What part of the shape is shaded?', fraction(p, s, pick(['circle', 'rect'])), name, wChoices(name, pool), `${p} equal parts. ${s} ${s === 1 ? 'is' : 'are'} shaded: ${name}.`),
      other ? [[other, 'unshaded-parts', `That names the white parts. Count the shaded parts: ${s} of ${p}.`]] : [], true);
  };
  const gEvenOdd = max => () => {
    const n = band(2, max), em = pick(EM), ans = n % 2 ? 'odd' : 'even';
    return Q(`Is ${n} even or odd?`, n <= 20 ? objs(em, n, 2) : '', ans, ['even', 'odd'], `Make pairs. ${ans === 'even' ? 'Nothing is left over, so it is even.' : 'One is left over, so it is odd.'}`);
  };
  const gArray = () => {
    /* Hard (MPA-44): bigger arrays, and half the time the total is given and one equal addend is missing (2.OA.C.4) */
    const r = _lv === 3 ? riU(3, 5) : ri(2, 5), c = _lv === 3 ? riU(3, 5) : ri(2, 5);
    if (_lv === 3 && rnd() < .5) return Q(`${r * c} = ${Array(r - 1).fill(c).join(' + ')} + {_}`, array(r, c), c, null, `${r} rows of ${c} make ${r * c}: ${Array(r).fill(c).join(' + ')} = ${r * c}.`);
    return Q(`${Array(r).fill(c).join(' + ')} = {_}`, array(r, c), r * c, null, `${r} rows of ${c}: ${Array(r).fill(c).join(' + ')} = ${r * c}.`);
  };
  const gPV3 = () => {
    const h = rl([1, 5], [1, 9], [4, 9]), t = riU(0, 9), o = riU(0, 9), n = h * 100 + t * 10 + o, k = ri(0, 3);
    if (k === 0) { const hh = rl([1, 3], [1, 5], [2, 5]); const m = hh * 100 + t * 10 + o; return Q('What number do the blocks show?', baseTen(hh, t, o), m, nChoices(m, { min: 100, max: 999, spread: 3, unit: pick([1, 10, 100]) }), `${hh} hundreds, ${t} tens, ${o} ones = ${m}.`); }
    if (k === 1) return Q(`${h * 100} + ${t * 10} + ${o} = {_}`, '', n, null, `Put the hundreds, tens and ones together: ${n}.`);
    if (k === 2) { const place = pick(['hundreds', 'tens', 'ones']), d = place === 'hundreds' ? h : place === 'tens' ? t : o; return Q(`What digit is in the ${place} place of ${n}?`, '', d, nChoices(d, { min: 0, max: 9, spread: 3 }), `In ${n}: ${h} hundreds, ${t} tens, ${o} ones.`); }
    return Q(`${h} hundreds ${t} tens ${o} ones = {_}`, '', n, null, `${h * 100} + ${t * 10} + ${o} = ${n}.`);
  };
  const gAdd2d = regroup => () => {
    /* Hard (MPA-44, 2.NBT.B.5–6): regrouping with a sum near 100, or four addends */
    if (_lv === 3) {
      if (!regroup) { let v, g = 0; do { v = [0, 1, 2, 3].map(() => riU(11, 30)); g++; } while (g < 200 && v.reduce((x, y) => x + y, 0) > 99); const t = v.reduce((x, y) => x + y, 0); return Q(`${v.join(' + ')} = {_}`, '', t, null, `Add two at a time: ${v[0]} + ${v[1]} = ${v[0] + v[1]}, ${v[2]} + ${v[3]} = ${v[2] + v[3]}, then ${v[0] + v[1]} + ${v[2] + v[3]} = ${t}.`); }
      let a, b, g = 0; do { a = riU(56, 79); b = riU(11, 43); g++; } while (g < 500 && (a + b < 86 || a + b > 99 || (a % 10) + (b % 10) < 10));
      return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Add tens: ${Math.floor(a / 10) * 10} + ${Math.floor(b / 10) * 10} = ${(Math.floor(a / 10) + Math.floor(b / 10)) * 10}. Add ones: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}. Total ${a + b}.`), misAdd(a, b));
    }
    let a, b, g = 0;
    do { a = rl([11, 55], [11, 88]); b = rl([11, 55], [11, 88]); g++; } while (g < 500 && (a + b > 99 || ((a % 10) + (b % 10) >= 10) !== regroup));
    return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Add tens: ${Math.floor(a / 10) * 10} + ${Math.floor(b / 10) * 10} = ${(Math.floor(a / 10) + Math.floor(b / 10)) * 10}. Add ones: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}. Total ${a + b}.`), misAdd(a, b));
  };
  const gSub2d = regroup => () => {
    /* Hard (MPA-44, 2.NBT.B.5): subtract across a zero (60 − 27) or from a number near 100 with regrouping */
    if (_lv === 3 && !regroup) { let a, b, g = 0; do { a = riU(60, 99); b = riU(21, a - 11); g++; } while (g < 500 && ((a % 10) < (b % 10) || b % 10 === 0)); return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Subtract tens and ones: ${a} ${MINUS} ${b} = ${a - b}.`), misSub(a, b)); }
    if (_lv === 3 && regroup) {
      let a, b, g = 0;
      if (rnd() < .5) { a = 10 * riU(3, 9); do { b = riU(11, a - 1); g++; } while (g < 200 && b % 10 === 0); }
      else do { a = riU(81, 99); b = riU(12, 79); g++; } while (g < 500 && (a % 10) >= (b % 10));
      return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Not enough ones, so trade 1 ten for 10 ones. ${a} ${MINUS} ${b} = ${a - b}.`), misSub(a, b));
    }
    let a, b, g = 0;
    do { a = rl([21, 65], [21, 99]); b = riU(11, a - 1); g++; } while (g < 500 && ((a % 10) < (b % 10)) !== regroup);
    return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, regroup ? `Not enough ones, so trade 1 ten for 10 ones. ${a} ${MINUS} ${b} = ${a - b}.` : `Subtract tens and ones: ${a} ${MINUS} ${b} = ${a - b}.`), misSub(a, b));
  };
  /* Hard (MPA-47, 2.NBT.B.7): regroup in both the ones and the tens (367 + 285, 532 − 276) most of the time */
  const both3 = sub => { let a, b, g = 0; do { a = riU(sub ? 300 : 150, sub ? 999 : 699); b = riU(111, sub ? a - 100 : 999 - a); g++; } while (g < 500 && (sub ? !(a % 10 < b % 10 && Math.floor(a / 10) % 10 <= Math.floor(b / 10) % 10) : !(a % 10 + b % 10 >= 10 && Math.floor(a / 10) % 10 + Math.floor(b / 10) % 10 >= 9))); return [a, b]; };
  const gAdd3 = () => {
    if (_lv === 3 && rnd() < .6) { const [a, b] = both3(false); return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Ones: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}, regroup 1 ten. Tens: regroup again into hundreds. ${a} + ${b} = ${a + b}.`), misAdd(a, b)); }
    const m = ri(0, 2); let a, b;
    if (m === 0) { a = rl([1, 4], [1, 8], [3, 8]) * 100; b = riU(1, 9 - a / 100) * 100; }
    else if (m === 1) { a = rl([1, 40], [1, 80], [30, 80]) * 10; b = riU(1, Math.min(90, Math.floor((999 - a) / 10))) * 10; }
    else { a = rl([101, 499], [101, 899], [350, 899]); b = riU(11, Math.min(99, 999 - a)); }
    return mis(Q(`${a} + ${b} = {_}`, '', a + b, null, `Add by place value: ${a} + ${b} = ${a + b}.`), misAdd(a, b));
  };
  const gSub3 = () => {
    if (_lv === 3 && rnd() < .6) { const [a, b] = both3(true); return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Not enough ones: trade 1 ten for 10 ones. Then not enough tens: trade 1 hundred for 10 tens. ${a} ${MINUS} ${b} = ${a - b}.`), misSub(a, b)); }
    const m = ri(0, 2); let a, b;
    if (m === 0) { a = rl([2, 6], [2, 9], [5, 9]) * 100; b = riU(1, a / 100 - 1) * 100; }
    else if (m === 1) { a = rl([20, 59], [20, 99], [50, 99]) * 10; b = riU(1, a / 10 - 1) * 10; }
    else { a = rl([150, 499], [150, 999], [400, 999]); b = rl([11, 49], [11, 99], [40, 99]); }
    return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `Subtract by place value: ${a} ${MINUS} ${b} = ${a - b}.`), misSub(a, b));
  };
  const gShapes2 = () => {
    const s = pick(['triangle', 'quadrilateral', 'pentagon', 'hexagon']), draw = s === 'quadrilateral' ? pick(['square', 'rectangle', 'rhombus', 'trapezoid']) : s;
    const n = { triangle: 3, quadrilateral: 4, pentagon: 5, hexagon: 6 }[s];
    if (rnd() < .5) return Q('How many vertices (corners) does this shape have? {_}', shape(draw), n, null, `A shape with ${n} sides has ${n} vertices.`);
    return Q('What is the name of this shape?', shape(draw), s, ['triangle', 'quadrilateral', 'pentagon', 'hexagon'], `A shape with ${n} sides is a ${s}.`);
  };


  /* ---------- MPA-50: standards gaps (1.OA.C.5, 1.OA.D.7, 1.OA.A.2, 2.MD.B.5–6, 2.MD.D.9) ---------- */
  /* number line from lo to hi with a tick every `step` (labels every `lab`), optional jumps [{from, to}] drawn as arcs and
     an optional point. Works for counting on (+1 jumps), counting back, and open-number-line jumps by tens and ones. */
  function numLine(lo, hi, step, lab, o) {
    o = o || {};
    const x0 = 16, x1 = 324, X = v => (x0 + (x1 - x0) * (v - lo) / (hi - lo)).toFixed(1), y = 62;
    let s = `<line x1="${x0 - 6}" y1="${y}" x2="${x1 + 6}" y2="${y}" stroke="#334" stroke-width="2.5"/>`;
    for (let v = lo; v <= hi; v += step) {
      const big = (v - lo) % lab === 0;
      s += `<line x1="${X(v)}" y1="${y - (big ? 8 : 5)}" x2="${X(v)}" y2="${y + (big ? 8 : 5)}" stroke="#334" stroke-width="${big ? 2 : 1.2}"/>`;
      if (big && !(o.hide || []).includes(v)) s += `<text x="${X(v)}" y="${y + 24}" text-anchor="middle" font-size="12" font-weight="700" fill="#334">${v}</text>`;
    }
    (o.jumps || []).forEach(j => {
      const a = +X(j.from), b = +X(j.to), m = (a + b) / 2, h = Math.min(22, 8 + Math.abs(b - a) / 4);
      s += `<path d="M${a} ${y - 3} Q${m} ${y - 3 - h * 2} ${b} ${y - 3}" fill="none" stroke="#d6336c" stroke-width="2"/><polygon points="${b},${y - 3} ${b + (b > a ? -6 : 6)},${y - 10} ${b + (b > a ? -1 : 1)},${y - 12}" fill="#d6336c"/>`;
      if (j.label) s += `<text x="${m}" y="${y - 8 - h}" text-anchor="middle" font-size="11" font-weight="800" fill="#d6336c">${j.label}</text>`;
    });
    (o.marks || []).forEach(v => { s += `<circle cx="${X(v)}" cy="${y}" r="6" fill="#1c7ed6" stroke="#fff" stroke-width="2"/>`; });
    if (o.point !== undefined) s += `<circle cx="${X(o.point)}" cy="${y}" r="8" fill="#e5484d" stroke="#fff" stroke-width="2"/>`;
    /* text alternative: positions are told the way they are read, as ticks after the nearest printed number */
    const shown = v => (v - lo) % lab === 0 && !(o.hide || []).includes(v);
    const where = v => { let b = v; while (b > lo && !shown(b)) b -= step; const k = Math.round((v - b) / step); return shown(b) ? (k ? `${plural(k, 'tick')} after ${b}` : `at ${b}`) : `${plural(Math.round((v - lo) / step), 'tick')} from the start`; };
    const nums = []; for (let v = lo; v <= hi; v += lab) if (shown(v)) nums.push(v);
    const al = [`Number line from ${lo} to ${hi} with a tick every ${step}${nums.length < (hi - lo) / lab + 1 ? `; printed numbers: ${nums.join(', ')}` : ''}`];
    (o.jumps || []).forEach(j => al.push(`a jump${j.label ? ' of ' + String(j.label).replace(/<[^>]+>/g, '') : ''} from ${where(j.from)} to ${where(j.to)}`));
    (o.marks || []).forEach(v => al.push(`a blue dot ${where(v)}`));
    if (o.point !== undefined) al.push(`a red dot ${where(o.point)}`);
    return S(340, 96, s, 'nl', al.join('; '));
  }
  /* 1.OA.C.5: relate counting on / counting back to adding and subtracting.
     Easy: within 10, jumps of 1–3 shown. Medium: within 20, jumps of 1–4. Hard: count on to subtract (13 − 9: count on from 9),
     or jumps of 4–6 that cross ten. */
  const gCountOn = sub => () => {
    const M = L(10, 20, 20);
    if (_lv === 3 && rnd() < .5) {
      const b = riU(5, 9), c = riU(11, Math.min(18, b + 6)), a = c - b, jumps = Array.from({ length: a }, (_, i) => ({ from: b + i, to: b + i + 1 }));
      return mis(Q(`${c} ${MINUS} ${b} = {_}. Count on from ${b} to ${c}. How many jumps?`, numLine(0, 20, 1, 5, { marks: [b, c] }), a, null, `Start at ${b} and count on to ${c}: ${jumps.map(j => j.to).join(', ')}. That is ${a} jumps, so ${c} ${MINUS} ${b} = ${a}.`), [[c, 'added-both', `Count the jumps from ${b} to ${c}, not the number you land on.`]]);
    }
    const b = L(riU(1, 3), riU(1, 4), riU(4, 6));
    let a;
    if (_lv === 3) a = sub ? riU(11, 16) : riU(5, 9); else a = sub ? riU(b + 1, M) : riU(0, M - b);
    if (sub && _lv === 3 && a % 10 >= b) a = 10 + riU(0, b - 1);   /* cross back over ten: 13 − 5 */
    if (!sub && _lv === 3 && a + b <= 10) a = 11 - b + riU(0, Math.min(3, 9 - (11 - b)));
    const end = sub ? a - b : a + b, jumps = Array.from({ length: b }, (_, i) => sub ? { from: a - i, to: a - i - 1 } : { from: a + i, to: a + i + 1 });
    const t = sub ? `Start at ${a}. Count back ${b}. ${a} ${MINUS} ${b} = {_}` : `Start at ${a}. Count on ${b}. ${a} + ${b} = {_}`;
    return mis(Q(t, numLine(0, M, 1, 5, { jumps, marks: [a] }), end, null, `${sub ? 'Count back' : 'Count on'} ${b} from ${a}: ${jumps.map(j => j.to).join(', ')}. You land on ${end}.`),
      [[sub ? a + b : a - b, 'op-swap', sub ? `Counting back means the number gets smaller.` : `Counting on means the number gets bigger.`], [sub ? end + 1 : end - 1, 'count-start', `Don't count the number you start on. The first jump lands on ${sub ? a - 1 : a + 1}.`]]);
  };
  /* 1.OA.D.7: is the equation true? Easy: a + b = c. Medium: also c = a + b (answer on the left) and n = n.
     Hard: operations on both sides (4 + 5 = 3 + 6), subtraction, and turn-around facts. */
  const gTrueFalse = (max, hmax) => () => {
    const [a, b] = pair(1, max, hmax), s = a + b, near = () => s + pick([-2, -1, 1, 2]) || s + 1, k = L(0, ri(0, 2), riU(0, 3)), tr = rnd() < .5;
    let eq, ok, why;
    if (k === 0) { const c = tr ? s : near(); eq = `${a} + ${b} = ${c}`; ok = c === s; why = `${a} + ${b} = ${s}, so it is ${ok ? 'true' : 'false'}.`; }
    else if (k === 1) { const c = tr ? s : near(); eq = `${c} = ${a} + ${b}`; ok = c === s; why = `The = sign can come first. ${a} + ${b} is ${s}, so ${c} = ${a} + ${b} is ${ok ? 'true' : 'false'}.`; }
    else if (k === 2) { const c = riU(1, s - 1), d = tr ? s - c : s - c + pick([-1, 1]) || s - c + 1; eq = `${a} + ${b} = ${c} + ${d}`; ok = c + d === s; why = `Both sides must be worth the same. ${a} + ${b} = ${s} and ${c} + ${d} = ${c + d}, so it is ${ok ? 'true' : 'false'}.`; }
    else { const c = tr ? a : a + pick([-1, 1]) || a + 1; eq = `${s} ${MINUS} ${b} = ${c}`; ok = c === a; why = `${s} ${MINUS} ${b} = ${a}, so it is ${ok ? 'true' : 'false'}.`; }
    const q = Q(`Is this true or false?<div class="big2">${eq}</div>`, '', ok ? 'true' : 'false', ['true', 'false'], why);
    /* a false "answer first" equation such as 8 = 5 + 3 → children who read = as "the answer comes next" call it false */
    if (k === 1 && ok) return mis(q, [['false', 'equals-answer', 'The = sign means “is the same as”. The total can be on either side.']]);
    return q;
  };
  /* 1.OA.D.7–8 equal sign as balance: a + b = c + ?. Easy: totals to 10, the blank is a plain partner. Medium: totals to 18.
     Hard: totals 11–20 and the blank can be on either side (? + 6 = 7 + 8). */
  const gEqSides = () => {
    const Tt = L(riU(4, 10), riU(6, 18), riU(11, 20)), a = riU(1, Tt - 1), c = riU(1, Tt - 1), left = _lv === 3 && rnd() < .5;
    const why = `The = sign means both sides are worth the same. ${a} + ${Tt - a} = ${Tt}, so the other side must also make ${Tt}.`;
    const t = left ? `{_} + ${c} = ${a} + ${Tt - a}` : `${a} + ${Tt - a} = ${c} + {_}`;
    return mis(Q(t, '', Tt - c, null, `${a} + ${Tt - a} = ${Tt}. ${c} + ${Tt - c} = ${Tt}.`), [[Tt, 'equals-answer', why], [Tt + c, 'equals-answer', why]]);
  };
  /* 1.OA.A.2 three addends in a story. Easy: total to 10. Medium/Hard: total to 20; Hard puts a make-ten pair first and last. */
  const gWord3 = () => {
    const n1 = pick(NAMES), th = pick(THINGS)[0], M = L(10, 20, 20);
    let a, b, c;
    if (_lv === 3) { a = riU(2, 8); c = 10 - a; b = riU(2, Math.min(9, M - 10)); }
    else { a = riU(2, Math.floor(M / 3) + 1); b = riU(2, Math.floor(M / 3) + 1); c = riU(2, Math.max(2, Math.min(9, M - a - b))); }
    const places = shuf(['in a box', 'in a bag', 'on the table', 'on a shelf']);
    return Q(`${n1} has ${a} ${th} ${places[0]}, ${b} ${th} ${places[1]} and ${c} ${th} ${places[2]}. How many ${th} does ${n1} have in all? {_}`, '', a + b + c, null,
      a + c === 10 ? `Look for a ten: ${a} + ${c} = 10. Then 10 + ${b} = ${a + b + c}.` : `Add two numbers first: ${a} + ${b} = ${a + b}. Then ${a + b} + ${c} = ${a + b + c}.`);
  };
  /* 2.MD.B.6: whole numbers as points on a number line, and sums/differences as jumps (open number line).
     Easy: 0–100 by tens, points on tens. Medium: points on fives, jumps of one ten and some ones.
     Hard: ticks every 2 between labels (read 46), or two-digit ± two-digit as jumps of tens then ones. */
  const gNumLine2 = () => {
    if (rnd() < .5) {
      const lo = L(0, 10 * riU(0, 5), 10 * riU(1, 6)), hi = lo + L(100, 50, 20), step = L(10, 5, 2), lab = L(20, 10, 10), p = lo + step * riU(1, (hi - lo) / step - 1);
      return Q('What number is at the red point? {_}', numLine(lo, hi, step, lab, { point: p }), p, null, `The ticks count by ${step}s. Count on from ${lo}: the point is at ${p}.`);
    }
    const sub = rnd() < .5, tens = L(riU(1, 3), riU(1, 3), riU(2, 4)) * 10, ones = L(0, riU(1, 9), riU(2, 9)), b = tens + ones;
    const a = sub ? riU(b + 10, 99) : riU(10, 99 - b), mid = sub ? a - tens : a + tens, end = sub ? a - b : a + b;
    const lo = Math.max(0, Math.floor(Math.min(a, end) / 10) * 10 - 10), hi = Math.min(lo + 100, Math.ceil(Math.max(a, end) / 10) * 10 + 10);
    const jumps = [{ from: a, to: mid, label: `${sub ? MINUS : '+'}${tens}` }]; if (ones) jumps.push({ from: mid, to: end, label: `${sub ? MINUS : '+'}${ones}` });
    return mis(Q(`The jumps show ${a} ${sub ? MINUS : '+'} ${b}. Where do they land? {_}`, numLine(lo, hi, 10, 10, { jumps, marks: [a] }), end, null, `${sub ? 'Jump back' : 'Jump'} ${tens} to ${mid}${ones ? `, then ${ones} more to ${end}` : ''}.`), sub ? misSub(a, b) : misAdd(a, b));
  };
  /* 2.MD.B.5 measurement word problems within 100 (same units). Hard adds "how much longer" and two-step. */
  const gMeasureWord = () => {
    const o = pick([['ribbon', 'cm'], ['rope', 'feet'], ['string', 'inches'], ['path', 'meters'], ['scarf', 'inches']]), n = pick(NAMES), M = L(30, 70, 99), k = L(ri(0, 1), ri(0, 2), riU(1, 3));
    if (k === 0) { const [a, b] = pair(4, M); return mis(Q(`${n} has a ${o[0]} ${a} ${o[1]} long and another ${b} ${o[1]} long. How long are they put end to end? {_} ${o[1]}`, '', a + b, null, `${a} + ${b} = ${a + b} ${o[1]}.`), misAdd(a, b)); }
    if (k === 1) { const [a, b] = diff(4, M); return mis(Q(`A ${o[0]} is ${a} ${o[1]} long. ${n} cuts off ${b} ${o[1]}. How long is it now? {_} ${o[1]}`, '', a - b, null, `${a} ${MINUS} ${b} = ${a - b} ${o[1]}.`), misSub(a, b)); }
    if (k === 2) { const [a, b] = diff(4, M); return mis(Q(`${n}'s ${o[0]} is ${a} ${o[1]} long. A friend's ${o[0]} is ${b} ${o[1]} long. How much longer is ${n}'s ${o[0]}? {_} ${o[1]}`, '', a - b, null, `Compare by subtracting: ${a} ${MINUS} ${b} = ${a - b} ${o[1]}.`), [[a + b, 'op-swap', '“How much longer” asks for the difference, so subtract.']].concat(misSub(a, b))); }
    const a = riU(40, 90), b = riU(10, 30), c = riU(5, Math.min(30, a - b - 1));
    return Q(`A ${o[0]} is ${a} ${o[1]} long. ${n} cuts off ${b} ${o[1]}, then another ${c} ${o[1]}. How long is it now? {_} ${o[1]}`, '', a - b - c, null, `${a} ${MINUS} ${b} = ${a - b}. ${a - b} ${MINUS} ${c} = ${a - b - c} ${o[1]}.`);
  };
  /* whole-number line plot (2.MD.D.9) */
  function linePlotW(lo, counts, unit) {
    const n = counts.length, gap = Math.min(44, 300 / n), W = gap * n + 24, ym = Math.max(...counts, 1), base = 18 + ym * 18;
    let s = `<line x1="6" y1="${base}" x2="${W - 6}" y2="${base}" stroke="#334" stroke-width="2.5"/>`;
    counts.forEach((c, i) => {
      const x = 12 + gap * i + gap / 2;
      s += `<line x1="${x}" y1="${base - 6}" x2="${x}" y2="${base + 6}" stroke="#334" stroke-width="2"/><text x="${x}" y="${base + 22}" text-anchor="middle" font-size="12" font-weight="700" fill="#334">${lo + i}</text>`;
      for (let j = 0; j < c; j++) s += `<text x="${x}" y="${base - 6 - j * 18}" text-anchor="middle" font-size="16" font-weight="800" fill="#e5484d">✕</text>`;
    });
    s += `<text x="${W / 2}" y="${base + 40}" text-anchor="middle" font-size="11" fill="#666">length (${unit})</text>`;
    return S(W, base + 46, s, 'lplot', `Line plot of lengths in ${unit}: ` + counts.map((c, i) => `${lo + i}: ${plural(c, 'X', 'Xs')}`).join(', '));
  }
  /* 2.MD.D.9: measure several objects, show the lengths on a line plot, answer questions.
     Easy: read one column. Medium: how many in all, or most common length. Hard: how many longer/shorter than, or the
     difference between the longest and shortest. */
  const gLinePlotM = () => {
    const it = pick([['pencils', 'inches'], ['crayons', 'centimeters'], ['leaves', 'inches'], ['shoes', 'inches'], ['sticks', 'inches']]), lo = riU(2, 6), w = L(4, 5, riU(5, 7));
    let counts; do { counts = Array.from({ length: w }, () => riU(0, 4)); } while (counts.reduce((x, y) => x + y, 0) < 5 || counts[0] === 0 || new Set(counts).size < 3);
    const last = counts.length - 1 - [...counts].reverse().findIndex(c => c > 0);
    const v = linePlotW(lo, counts, it[1]), n = pick(NAMES), intro = `${n} measured some ${it[0]} and made this line plot.`, k = L(0, ri(0, 2), riU(1, 3));
    if (k === 0) { const i = riU(0, w - 1); return Q(`${intro} How many ${it[0]} are ${lo + i} ${it[1]} long? {_}`, v, counts[i], null, `Count the ✕ marks above ${lo + i}: ${counts[i]}.`); }
    if (k === 1) { const t = counts.reduce((x, y) => x + y, 0); return Q(`${intro} How many ${it[0]} did ${n} measure? {_}`, v, t, null, `Each ✕ is one ${it[0].replace(/s$/, '')}: ${counts.join(' + ')} = ${t}.`); }
    if (k === 2) { const i = riU(1, w - 2), longer = rnd() < .5, c = longer ? counts.slice(i + 1).reduce((x, y) => x + y, 0) : counts.slice(0, i).reduce((x, y) => x + y, 0); return Q(`${intro} How many ${it[0]} are ${longer ? 'longer' : 'shorter'} than ${lo + i} ${it[1]}? {_}`, v, c, null, `Count the ✕ marks ${longer ? 'to the right' : 'to the left'} of ${lo + i}: ${c}.`); }
    return Q(`${intro} How much longer is the longest one than the shortest one? {_} ${it[1]}`, v, last, null, `The longest is ${lo + last} ${it[1]} and the shortest is ${lo} ${it[1]}: ${lo + last} ${MINUS} ${lo} = ${last}.`);
  };

  /* ---------- MPA-47: two-digit addition and subtraction, Grades 1–2 ---------- */
  /* 1.NBT.C.4: 2-digit + 1-digit shown with blocks. Easy: no new ten (23 + 4). Medium: half make a new ten.
     Hard: always make a new ten, with the ones close to a ten (47 + 6, 58 + 7). */
  const gAddOnes2d = () => {
    const newTen = L(false, rnd() < .5, true); let a, b, g = 0;
    do { a = L(riU(11, 49), riU(11, 79), riU(15, 89)); b = L(riU(1, 6), riU(1, 9), riU(4, 9)); g++; } while (g < 300 && (a + b > 99 || ((a % 10 + b % 10 >= 10) !== newTen) || (_lv === 3 && a % 10 < 5)));
    const t = Math.floor(a / 10), o = a % 10;
    return mis(Q(`${a} + ${b} = {_}`, `<div class="eqv">${baseTen(0, t, o)}<span class="op">+</span>${baseTen(0, 0, b)}</div>`, a + b, null,
      newTen ? `${o} ones + ${b} ones = ${o + b} ones. Make a new ten: ${t} tens + 1 ten = ${t + 1} tens, and ${o + b - 10} ones left. ${a + b}.` : `Add the ones: ${o} + ${b} = ${o + b}. The tens stay ${t}. ${a + b}.`), misAdd(a, b));
  };
  /* 2-digit − 1-digit shown with blocks (the last ones are crossed out). Easy: enough ones (37 − 4). Medium: half need a
     ten broken into ones. Hard: always break a ten (52 − 7). */
  const gSubOnes2d = () => {
    const regroup = L(false, rnd() < .5, true); let a, b, g = 0;
    do { a = L(riU(15, 49), riU(21, 89), riU(21, 95)); b = L(riU(1, 5), riU(1, 9), riU(4, 9)); g++; } while (g < 300 && ((a % 10 < b) !== regroup || a - b < 10));
    const t = Math.floor(a / 10), o = a % 10;
    return mis(Q(`${a} ${MINUS} ${b} = {_}`, baseTen(0, t, o), a - b, null,
      regroup ? `Only ${o} ones, so break 1 ten into 10 ones: ${t - 1} tens and ${o + 10} ones. Take away ${b}: ${o + 10 - b} ones left. ${a - b}.` : `Take ${b} from the ${o} ones: ${o - b} left. The tens stay ${t}. ${a - b}.`), misSub(a, b));
  };
  /* 1.NBT.C.4 model question: which blocks show the sum? Choices are pictures A/B/C; the distractors show typical mistakes
     (the tens added as ones, or the ones not regrouped / tens not changed). Easy: tens + tens. Medium: 2-digit + tens.
     Hard: 2-digit + tens or 2-digit + 1-digit across a ten. Subtraction mirrors it (76 − 30). */
  const gTensModel = sub => () => {
    const k = L(0, 1, rnd() < .5 ? 1 : 2); let a, b;
    if (k === 0) { a = 10 * riU(2, 6); b = 10 * riU(1, sub ? a / 10 - 1 : 9 - a / 10); }
    else if (k === 1) { a = riU(sub ? 31 : 11, sub ? 99 : 69); b = 10 * riU(1, sub ? Math.floor(a / 10) - 1 : Math.floor((99 - a) / 10)); }
    else { if (sub) { a = riU(21, 98); if (a % 10 > 7) a -= 2; b = riU(a % 10 + 1, 9); } else { a = riU(13, 88); if (a % 10 === 0) a += 3; b = riU(10 - a % 10, 9); if (a + b > 99) a -= 10; } }
    const r = sub ? a - b : a + b, bt = n => baseTen(0, Math.floor(n / 10), n % 10);
    const wrong = new Set([sub ? (k === 2 ? r + 10 : a - b / 10) : (k === 2 ? r - 10 : a + b / 10), r + (rnd() < .5 ? 10 : -10), r + (rnd() < .5 ? 1 : -1)].filter(v => v > 0 && v < 100 && v !== r));
    const opts = shuf([r, ...shuf([...wrong]).slice(0, 2)]), L3 = ['A', 'B', 'C'].slice(0, opts.length), ans = L3[opts.indexOf(r)];
    const q = Q(`Which blocks show ${a} ${sub ? MINUS : '+'} ${b}?`, `<div class="two">${opts.map((n, i) => `<div class="grp"><b>${L3[i]}</b>${bt(n)}</div>`).join('')}</div>`, ans, L3,
      `${a} ${sub ? MINUS : '+'} ${b} = ${r}: ${Math.floor(r / 10)} tens and ${r % 10} ones. That is picture ${ans}.`);
    const tw = sub ? a - b / 10 : a + b / 10, ti = opts.indexOf(tw);
    if (k <= 1 && ti >= 0) mis(q, [[L3[ti], 'tens-as-ones', `${b} is ${b / 10} tens. Only the tens change; the ones stay ${a % 10}.`]]);
    if (k === 2) { const ni = opts.indexOf(sub ? r + 10 : r - 10); if (ni >= 0) mis(q, [[L3[ni], sub ? 'regroup-no-reduce' : 'no-carry', sub ? 'After you trade a ten for 10 ones, there is one ten less.' : `The ones make ${a % 10 + b}. That is a new ten, so the tens go up by 1.`]]); }
    return q;
  };
  /* 2.NBT.B.6: add up to four two-digit numbers. Easy: three numbers, one pair makes a ten in the ones. Medium: three numbers.
     Hard: four numbers with a sum up to 200. */
  const gAddMany = () => {
    const n = L(3, 3, 4), hi = L(30, 45, 60); let v, s, g = 0;
    do { v = Array.from({ length: n }, () => riU(11, hi)); if (_lv === 1) v[2] = 10 * riU(1, 2) + (10 - v[0] % 10) % 10; s = v.reduce((x, y) => x + y, 0); g++; } while (g < 300 && (s > L(99, 120, 200) || v.some(x => x < 10)));
    const tip = n === 4 ? `Add two at a time: ${v[0]} + ${v[1]} = ${v[0] + v[1]}, ${v[2]} + ${v[3]} = ${v[2] + v[3]}, then ${v[0] + v[1]} + ${v[2] + v[3]} = ${s}.` : `Add the tens: ${v.map(x => Math.floor(x / 10) * 10).join(' + ')} = ${v.reduce((x, y) => x + Math.floor(y / 10) * 10, 0)}. Add the ones: ${v.map(x => x % 10).join(' + ')} = ${v.reduce((x, y) => x + y % 10, 0)}. Total ${s}.`;
    const ones = v.reduce((x, y) => x + y % 10, 0), tens = v.reduce((x, y) => x + Math.floor(y / 10), 0);
    return mis(Q(`${v.join(' + ')} = {_}`, '', s, null, tip), [[tens * 10 + ones % 10, 'no-carry', `The ones add up to ${ones}. Regroup ${Math.floor(ones / 10)} ten${ones >= 20 ? 's' : ''} into the tens place.`]]);
  };
  /* 2.NBT.B.5 missing addend / count up to subtract: 45 + _ = 72. Easy: no regrouping. Medium: either. Hard: always across a ten,
     total near 100 (or within 1,000 at g2_11 via max). */
  const gMissAdd2d = (max) => () => {
    max = max || 99; const regroup = L(false, rnd() < .5, true); let a, b, g = 0;
    do { a = riU(11, Math.round(max * .7)); b = riU(11, max - a); g++; } while (g < 400 && ((a % 10 + b % 10 >= 10) !== regroup || (_lv === 3 && a + b < max * .6)));
    const c = a + b, first = rnd() < .5;
    return mis(Q(first ? `${a} + {_} = ${c}` : `{_} + ${a} = ${c}`, '', b, null, `Count up from ${a} to ${c}${max <= 99 ? `: ${a} → ${Math.ceil(a / 10) * 10 === a ? a + 10 : Math.ceil(a / 10) * 10} → … → ${c}` : ''}. Or subtract: ${c} ${MINUS} ${a} = ${b}.`),
      [[c + a, 'added-both', `${c} is the total. Find the missing part: ${c} ${MINUS} ${a}.`]].concat(misSub(c, a)));
  };
  /* subtract across zero: 70 − 26 (2-digit) or 300 − 145 / 405 − 168 (3-digit). Easy: 2-digit from a ten. Medium: from tens or
     hundreds. Hard: 3-digit with a zero in the tens (or both zeros), so you regroup twice. */
  const gSubZero = d => () => {
    let a, b;
    if (d === 2) { a = 10 * L(riU(3, 6), riU(3, 9), riU(5, 9)); do { b = riU(11, a - 2); } while (b % 10 === 0); }
    else if (_lv === 3) { a = rnd() < .5 ? 100 * riU(3, 9) : 100 * riU(3, 9) + riU(1, 5); do { b = riU(101, a - 11); } while (b % 10 <= a % 10 || Math.floor(b / 10) % 10 === 0); }
    else { a = L(100 * riU(2, 5), rnd() < .5 ? 100 * riU(2, 9) : 10 * riU(11, 99), 0); do { b = riU(11, Math.min(a - 2, L(99, 499, 0))); } while (b % 10 === 0); }
    return mis(Q(`${a} ${MINUS} ${b} = {_}`, '', a - b, null, `There are no ones to take from, so regroup${a % 100 === 0 && a >= 100 ? ': 1 hundred → 10 tens, then 1 ten → 10 ones' : ''}. ${a} ${MINUS} ${b} = ${a - b}. Check: ${a - b} + ${b} = ${a}.`), misSub(a, b));
  };
  /* check subtraction with addition (2.NBT.B.9), and estimate to see if an answer is reasonable */
  const gCheckSub = max => () => {
    max = max || 99; let a, b, g = 0;
    do { a = riU(Math.round(max * .3), max); b = riU(11, a - 5); g++; } while (g < 300 && (_lv === 3 ? a % 10 >= b % 10 : _lv === 1 && a % 10 < b % 10));
    const r = a - b, k = L(0, ri(0, 1), riU(1, 2));
    if (k === 0) return mis(Q(`${a} ${MINUS} ${b} = ${r}. Check with addition: ${r} + ${b} = {_}`, '', a, null, `If ${a} ${MINUS} ${b} = ${r}, then ${r} + ${b} must be ${a}.`), misAdd(r, b));
    if (k === 1) { const wr = placeWise(a, b, true), shown = rnd() < .5 ? r : wr, ok = shown === r; return Q(`${pick(NAMES)} says ${a} ${MINUS} ${b} = ${shown}. Add to check: is it right?`, '', ok ? 'yes' : 'no', ['yes', 'no'], `${shown} + ${b} = ${shown + b}${ok ? `, which is ${a}. It checks!` : `, not ${a}. The answer is ${r}.`}`); }
    const ro = x => Math.round(x / 10) * 10, est = ro(a) - ro(b), shown = rnd() < .5 || r < 45 ? r : r + pick([-40, -30, 30, 40]), ok = Math.abs(shown - est) <= 10 && shown === r;
    return Q(`${a} ${MINUS} ${b}: is ${shown} a reasonable answer? Estimate: ${ro(a)} ${MINUS} ${ro(b)} = ${est}.`, '', ok ? 'yes' : 'no', ['yes', 'no'], `${shown} is ${Math.abs(shown - est) <= 10 ? 'close to' : 'far from'} ${est}. The exact answer is ${r}.`);
  };
  /* ---------- staged hints (MPA-39) ----------
     A generator can attach q.h = [concrete, drawn, abstract]: up to three HTML stages that move from objects (counters,
     ten frames, base-ten blocks, fraction strips) to a drawn model (bar model, open number line) to the number sentence.
     The app shows one stage per 💡 press (Easy only) and reveals the next stage after a wrong try. Stages never give
     the answer away: the unknown is always shown as “?”. Generators without q.h fall back to the topic's Learn card. */
  const hint = (q, stages) => { const h = (stages || []).filter(Boolean); if (h.length) q.h = h; return q; };
  const hp = (pic, txt) => `${pic ? `<div class="hvis">${pic}</div>` : ''}<p>${txt}</p>`;
  /* two-colour ten frames for a + b (within 20): the first part red, the second blue */
  function tenFrame2(a, b) {
    const one = (start) => { let s = ''; for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) { const x = 4 + c * 34, y = 4 + r * 34, i = start + r * 5 + c; s += `<rect x="${x}" y="${y}" width="32" height="32" fill="#fff" stroke="#334" stroke-width="2"/>`; if (i < a + b) s += `<circle cx="${x + 16}" cy="${y + 16}" r="11" fill="${i < a ? '#ef5350' : '#1c7ed6'}"/>`; } return S(178, 74, s, 'tf', `Ten frame: ${plural(Math.max(0, Math.min(10, a - start)), 'red dot')} and ${plural(Math.max(0, Math.min(10, a + b - start) - Math.max(0, Math.min(10, a - start))), 'blue dot')}, ${10 - Math.max(0, Math.min(10, a + b - start))} empty`); };
    return a + b > 10 ? `<div class="two">${one(0)}${one(10)}</div>` : one(0);
  }
  /* bar model. Part-part-whole: barModel(whole, [p1, p2]) with any label '?'. Compare: barModel(null, null, {big, small, diff}) */
  function barModel(whole, parts, cmp) {
    const W = 300, x0 = 8, txt = (x, y, l) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="15" font-weight="800" fill="${l === '?' ? '#d6336c' : '#223'}">${l}</text>`;
    const box = (x, y, w, l, f) => `<rect x="${x}" y="${y}" width="${w}" height="30" rx="4" fill="${f}" stroke="#334" stroke-width="2"/>` + txt(x + w / 2, y + 20, l);
    const num = v => typeof v === 'number' ? v : NaN;
    if (cmp) {
      const B = num(cmp.big), Sm = num(cmp.small), D = num(cmp.diff), big = isNaN(B) ? Sm + D : B, small = isNaN(Sm) ? big - D : Sm;
      const ws = Math.max(40, Math.round(W * small / big));
      let s = box(x0, 6, W, cmp.big, '#cfe8ff') + box(x0, 46, ws, cmp.small, '#ffe3b3');
      s += `<rect x="${x0 + ws}" y="46" width="${W - ws}" height="30" rx="4" fill="#fff" stroke="#d6336c" stroke-width="2" stroke-dasharray="5 4"/>` + txt(x0 + ws + (W - ws) / 2, 66, cmp.diff);
      return S(W + 2 * x0, 82, s, 'bm', `Bar model comparing two amounts: the long bar is ${cmp.big}, the short bar is ${cmp.small}, and the difference is ${cmp.diff}`);
    }
    const p = parts.map(num), tot = isNaN(num(whole)) ? p[0] + p[1] : num(whole), a = isNaN(p[0]) ? (isNaN(p[1]) ? tot / 2 : tot - p[1]) : p[0];
    const w1 = Math.min(W - 40, Math.max(40, Math.round(W * a / tot)));
    const s = box(x0, 6, W, whole, '#cfe8ff') + box(x0, 46, w1, parts[0], '#ffe3b3') + box(x0 + w1, 46, W - w1, parts[1], '#d3f9d8');
    return S(W + 2 * x0, 82, s, 'bm', `Bar model: the whole bar is ${whole}, split into parts ${parts[0]} and ${parts[1]}`);
  }
  /* open number line: start at a, jumps labelled +30, +7 (or −), the end marked “?” */
  function openLine(a, jumps, sub) {
    const W = 320, x0 = 14, y = 58, tot = jumps.reduce((x, j) => x + j, 0) || 1;
    let s = `<line x1="${x0 - 6}" y1="${y}" x2="${W - x0 + 6}" y2="${y}" stroke="#334" stroke-width="2.5"/>`, x = sub ? W - x0 : x0;
    s += `<line x1="${x}" y1="${y - 8}" x2="${x}" y2="${y + 8}" stroke="#334" stroke-width="2"/><text x="${x}" y="${y + 24}" text-anchor="middle" font-size="13" font-weight="800" fill="#223">${a}</text>`;
    jumps.forEach((j, i) => {
      const w = Math.max(40, (W - 2 * x0) * j / tot) * (sub ? -1 : 1), nx = i === jumps.length - 1 ? (sub ? x0 : W - x0) : x + w, m = (x + nx) / 2, h = Math.min(30, 10 + Math.abs(nx - x) / 6);
      s += `<path d="M${x.toFixed(1)} ${y - 3} Q${m.toFixed(1)} ${(y - 3 - h * 2).toFixed(1)} ${nx.toFixed(1)} ${y - 3}" fill="none" stroke="#d6336c" stroke-width="2"/>`;
      s += `<text x="${m.toFixed(1)}" y="${(y - 8 - h).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" fill="#d6336c">${sub ? MINUS : '+'}${j}</text>`;
      s += `<line x1="${nx.toFixed(1)}" y1="${y - 6}" x2="${nx.toFixed(1)}" y2="${y + 6}" stroke="#334" stroke-width="1.5"/>`;
      x = nx;
    });
    s += `<text x="${x.toFixed(1)}" y="${y + 24}" text-anchor="middle" font-size="14" font-weight="800" fill="#d6336c">?</text>`;
    return S(W, 90, s, 'nl', `Open number line: start at ${a}, then jumps of ${jumps.map(j => (sub ? 'minus ' : 'plus ') + j).join(', then ')}, ending at a question mark`);
  }
  const tensOf = n => Math.floor(n / 10) * 10;
  /* a + b = ? hints. Within 20: counters / ten frames, bar model, count on or make ten. Two-digit: blocks, open number line, place value. */
  function hAdd(a, b) {
    const s = a + b;
    if (s <= 20) return [
      hp(tenFrame2(a, b), `Put ${a} red counters and ${b} blue counters in ten frames. Count them all.`),
      hp(barModel('?', [a, b]), `Draw a bar for each part. The whole is both parts together.`),
      a < 10 && b < 10 && s > 10 ? hp('', `Make a ten: ${Math.max(a, b)} + ${10 - Math.max(a, b)} = 10. ${Math.min(a, b)} ${MINUS} ${10 - Math.max(a, b)} = ${Math.min(a, b) - (10 - Math.max(a, b))} more. 10 + ${Math.min(a, b) - (10 - Math.max(a, b))} = ?`)
        : hp('', `Start at ${Math.max(a, b)} and count on ${Math.min(a, b)}: ${a} + ${b} = ?`)];
    const big = s > 99;
    return [
      big ? null : hp(`<div class="two">${baseTen(0, Math.floor(a / 10), a % 10)}${baseTen(0, Math.floor(b / 10), b % 10)}</div>`, `Show ${a} and ${b} with blocks. Put the tens together, then the ones.${a % 10 + b % 10 >= 10 ? ' 10 ones make a new ten.' : ''}`),
      tensOf(b) && b % 10 ? hp(openLine(a, [tensOf(b), b % 10]), `Start at ${a}. Jump ${tensOf(b)}, then jump ${b % 10}.`) : hp(barModel('?', [a, b]), 'Draw a bar for each part.'),
      hp('', `Tens: ${tensOf(a)} + ${tensOf(b)} = ${tensOf(a) + tensOf(b)}. Ones: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}. ${tensOf(a) + tensOf(b)} + ${a % 10 + b % 10} = ?`)];
  }
  /* a − b = ? hints */
  function hSub(a, b) {
    if (a <= 20) return [
      hp(objs('🔴', a, 5, b), `Make ${a} counters. Take away ${b} (the faded ones). Count what is left.`),
      hp(barModel(a, [b, '?']), `The whole is ${a}. One part is ${b}. Find the other part.`),
      hp('', `Think addition: ${b} + ? = ${a}.`)];
    return [
      a <= 99 ? hp(baseTen(0, Math.floor(a / 10), a % 10), `Show ${a} with blocks.${a % 10 < b % 10 ? ' Not enough ones? Trade 1 ten for 10 ones.' : ''} Take away ${b}.`) : null,
      tensOf(b) && b % 10 ? hp(openLine(a, [tensOf(b), b % 10], true), `Start at ${a}. Jump back ${tensOf(b)}, then back ${b % 10}.`) : hp(barModel(a, [b, '?']), `The whole is ${a}. One part is ${b}.`),
      hp('', `Think addition: ${b} + ? = ${a}.`)];
  }
  /* a + ? = c (missing part) */
  const hMiss = (a, c) => [
    c <= 20 ? hp(tenFrame(Math.min(a, 10)) + (a > 10 ? tenFrame(a - 10) : ''), `Show ${a} counters. Add counters one at a time until you have ${c}. How many did you add?`)
      : c <= 99 ? hp(baseTen(0, Math.floor(a / 10), a % 10), `Show ${a} with blocks. Add tens and ones until you reach ${c}.`) : null,
    hp(barModel(c, [a, '?']), `The whole is ${c}. One part is ${a}. Find the other part.`),
    hp('', `${a} + ? = ${c} is the same as ${c} ${MINUS} ${a} = ?`)];

  /* several addends: a + b + c (+ d) */
  function hMany(v) {
    const s = v.reduce((x, y) => x + y, 0);
    if (s <= 20) return [hp(`<div class="eqv">${v.map((n, i) => objs(['🔴', '🔵', '🟢', '🟡'][i], n)).join('<span class="op">+</span>')}</div>`, 'Make a group of counters for each number, then count them all.'),
      null, hp('', `Look for a ten or a double first. Add two numbers, then add the next: ${v.join(' + ')} = ?`)];
    const tt = v.reduce((x, y) => x + tensOf(y), 0), oo = v.reduce((x, y) => x + y % 10, 0);
    return [v.length <= 3 && s <= 99 ? hp(`<div class="two">${v.map(n => baseTen(0, Math.floor(n / 10), n % 10)).join('')}</div>`, 'Show each number with blocks. Put all the tens together, then all the ones.') : null,
      null, hp('', `Tens: ${v.map(tensOf).join(' + ')} = ${tt}. Ones: ${v.map(n => n % 10).join(' + ')} = ${oo}. ${tt} + ${oo} = ?`)];
  }
  /* MPA-39 rollout: a question whose whole prompt is a bare equation within 100 (a + b = _, a − b = _, a + _ = c, _ + a = c,
     a + b + c = _) gets staged hints automatically, unless its generator already set q.h */
  function autoHint(q) {
    if (q.h) return q;
    const t = String(q.t).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    let m;
    if ((m = t.match(/^(\d+) \+ (\d+) = \{_\}$/)) && +m[1] + +m[2] <= 99) return hint(q, hAdd(+m[1], +m[2]));
    if ((m = t.match(/^(\d+) − (\d+) = \{_\}$/)) && +m[1] <= 99) return hint(q, hSub(+m[1], +m[2]));
    if ((m = t.match(/^(\d+) \+ \{_\} = (\d+)$/) || t.match(/^\{_\} \+ (\d+) = (\d+)$/)) && +m[2] <= 99) return hint(q, hMiss(+m[1], +m[2]));
    if ((m = t.match(/^(\d+(?: \+ \d+){2,3}) = \{_\}$/))) { const v = m[1].split(' + ').map(Number); if (v.reduce((x, y) => x + y, 0) <= 200) return hint(q, hMany(v)); }
    return q;
  }

  /* ---------- word problems (MPA-48) ----------
     One engine for the Common Core addition and subtraction situations (CCSS Table 1):
       add to          result / change / start unknown         addR addC addS
       take from       result / change / start unknown         takeR takeC takeS
       put together    total / one addend / both addends       ptT ptA ptB
       compare         difference (“more” / “fewer” wording)  cmpD cmpDf
                       bigger unknown (“more” / “fewer”)       cmpBm cmpBf
                       smaller unknown (“fewer” / “more”)      cmpSf cmpSm
     Contexts give short read-aloud sentences with singular/plural handled. Level profiles:
       Easy    result unknown, total, one addend, difference; a bar-model picture
       Medium  + change unknown, “fewer” wording, bigger/smaller unknown with the helpful keyword; text only
       Hard    start unknown, both addends unknown, and compare problems whose keyword points the wrong way
               (“Mia has 4 more than Leo” → subtract to find Leo), tagged op-swap when the keyword misleads. */
  /* story generators are tagged so makeSet can reserve word-problem slots (topic.w) */
  const W = f => { f.word = true; return f; };
  const n1 = n => n === 1;
  /* thing: [plural, singular, emoji] */
  const CTX = [
    { id: 'pond', th: [['ducks', 'duck', '🦆'], ['frogs', 'frog', '🐸'], ['fish', 'fish', '🐟']], scene: true,
      has: (n, t) => `There ${n1(n) ? 'is' : 'are'} ${n} ${t} in the pond.`, join: (n, t) => `${n} more ${t} ${n1(n) ? 'swims' : 'swim'} over.`, joinS: t => `Some more ${t} swim over.`,
      leave: (n, t) => `${n} ${t} ${n1(n) ? 'swims' : 'swim'} away.`, leaveS: t => `Some ${t} swim away.`, now: (n, t) => `Now there ${n1(n) ? 'is' : 'are'} ${n} ${t} in the pond.`,
      had: t => `There were some ${t} in the pond.`, qNow: t => `How many ${t} are in the pond now?`, qLeft: t => `How many ${t} are still in the pond?`, qStart: t => `How many ${t} were in the pond at first?`, qJoin: t => `How many ${t} swam over?`, qLeave: t => `How many ${t} swam away?` },
    { id: 'bus', th: [['kids', 'kid', '🧒']], scene: true,
      has: (n, t) => `There ${n1(n) ? 'is' : 'are'} ${n} ${t} on the bus.`, join: (n, t) => `At the next stop, ${n} more ${n1(n) ? 'gets' : 'get'} on.`, joinS: () => 'At the next stop, some more get on.',
      leave: (n, t) => `At the next stop, ${n} ${n1(n) ? 'gets' : 'get'} off.`, leaveS: () => 'At the next stop, some get off.', now: (n, t) => `Now there ${n1(n) ? 'is' : 'are'} ${n} ${t} on the bus.`,
      had: t => `There were some ${t} on the bus.`, qNow: t => `How many ${t} are on the bus now?`, qLeft: t => `How many ${t} are still on the bus?`, qStart: t => `How many ${t} were on the bus at first?`, qJoin: t => `How many ${t} got on?`, qLeave: t => `How many ${t} got off?` },
    { id: 'tree', th: [['birds', 'bird', '🐦'], ['squirrels', 'squirrel', '🐿️']], scene: true,
      has: (n, t) => `There ${n1(n) ? 'is' : 'are'} ${n} ${t} in a tree.`, join: (n, t) => `${n} more ${t} ${n1(n) ? 'comes' : 'come'} to the tree.`, joinS: t => `Some more ${t} come to the tree.`,
      leave: (n, t) => `${n} ${t} ${n1(n) ? 'leaves' : 'leave'} the tree.`, leaveS: t => `Some ${t} leave the tree.`, now: (n, t) => `Now there ${n1(n) ? 'is' : 'are'} ${n} ${t} in the tree.`,
      had: t => `There were some ${t} in a tree.`, qNow: t => `How many ${t} are in the tree now?`, qLeft: t => `How many ${t} are still in the tree?`, qStart: t => `How many ${t} were in the tree at first?`, qJoin: t => `How many ${t} came?`, qLeave: t => `How many ${t} left?` },
    { id: 'park', th: [['dogs', 'dog', '🐶']], scene: true,
      has: (n, t) => `There ${n1(n) ? 'is' : 'are'} ${n} ${t} at the park.`, join: (n, t) => `${n} more ${t} ${n1(n) ? 'comes' : 'come'} to play.`, joinS: t => `Some more ${t} come to play.`,
      leave: (n, t) => `${n} ${t} ${n1(n) ? 'goes' : 'go'} home.`, leaveS: t => `Some ${t} go home.`, now: (n, t) => `Now there ${n1(n) ? 'is' : 'are'} ${n} ${t} at the park.`,
      had: t => `There were some ${t} at the park.`, qNow: t => `How many ${t} are at the park now?`, qLeft: t => `How many ${t} are still at the park?`, qStart: t => `How many ${t} were at the park at first?`, qJoin: t => `How many ${t} came?`, qLeave: t => `How many ${t} went home?` },
    { id: 'garden', th: [['flowers', 'flower', '🌷'], ['carrots', 'carrot', '🥕'], ['tomatoes', 'tomato', '🍅']],
      has: (n, t, p) => `${p} picks ${n} ${t} in the garden.`, join: (n, t, p) => `Then ${p} picks ${n} more.`, joinS: (t, p) => `Then ${p} picks some more.`,
      leave: (n, t, p, q) => `${p} gives ${n} to ${q}.`, leaveS: (t, p, q) => `${p} gives some to ${q}.`, now: (n, t, p) => `Now ${p} has ${n} ${t}.`,
      had: (t, p) => `${p} had some ${t} from the garden.`, qNow: (t, p) => `How many ${t} does ${p} have now?`, qLeft: (t, p) => `How many ${t} does ${p} have left?`, qStart: (t, p) => `How many ${t} did ${p} have at first?`, qJoin: (t, p) => `How many more did ${p} pick?`, qLeave: (t, p, q) => `How many did ${p} give to ${q}?` },
    { id: 'class', th: [['crayons', 'crayon', '🖍️'], ['stickers', 'sticker', '⭐'], ['books', 'book', '📘']],
      has: (n, t, p) => `${p} has ${n} ${t} at school.`, join: (n, t, p) => `The teacher gives ${p} ${n} more.`, joinS: (t, p) => `The teacher gives ${p} some more.`,
      leave: (n, t, p, q) => `${p} shares ${n} with ${q}.`, leaveS: (t, p, q) => `${p} shares some with ${q}.`, now: (n, t, p) => `Now ${p} has ${n} ${t}.`,
      had: (t, p) => `${p} had some ${t} at school.`, qNow: (t, p) => `How many ${t} does ${p} have now?`, qLeft: (t, p) => `How many ${t} does ${p} have left?`, qStart: (t, p) => `How many ${t} did ${p} have at first?`, qJoin: (t, p) => `How many did the teacher give ${p}?`, qLeave: (t, p, q) => `How many did ${p} share with ${q}?` },
    { id: 'store', th: [['toy cars', 'toy car', '🚗'], ['apples', 'apple', '🍎'], ['balloons', 'balloon', '🎈']],
      has: (n, t) => `A store has ${n} ${t}.`, join: (n, t) => `A truck brings ${n} more.`, joinS: () => 'A truck brings some more.',
      leave: (n, t) => `The store sells ${n}.`, leaveS: () => 'The store sells some.', now: (n, t) => `Now the store has ${n} ${t}.`,
      had: t => `A store had some ${t}.`, qNow: t => `How many ${t} does the store have now?`, qLeft: t => `How many ${t} does the store have left?`, qStart: t => `How many ${t} did the store have at first?`, qJoin: () => 'How many did the truck bring?', qLeave: () => 'How many did the store sell?' },
    { id: 'sports', th: [['balls', 'ball', '⚽'], ['cones', 'cone', '🔶']],
      has: (n, t, p) => `The team has ${n} ${t}.`, join: (n, t, p) => `${p} brings ${n} more.`, joinS: (t, p) => `${p} brings some more.`,
      leave: (n, t) => `${n} ${t} ${n1(n) ? 'gets' : 'get'} lost.`, leaveS: t => `Some ${t} get lost.`, now: (n, t) => `Now the team has ${n} ${t}.`,
      had: t => `The team had some ${t}.`, qNow: t => `How many ${t} does the team have now?`, qLeft: t => `How many ${t} does the team have left?`, qStart: t => `How many ${t} did the team have at first?`, qJoin: (t, p) => `How many did ${p} bring?`, qLeave: t => `How many ${t} got lost?` }
  ];
  /* put together / compare frames: two kinds of one thing, or two people */
  const KINDS = [['red', 'blue'], ['big', 'small'], ['green', 'yellow'], ['striped', 'spotted']];
  const PT_THINGS = [['balloons', 'balloon', '🎈'], ['fish', 'fish', '🐟'], ['marbles', 'marble', '🔵'], ['blocks', 'block', '🧱'], ['buttons', 'button', '🔘'], ['beads', 'bead', '📿'], ['shells', 'shell', '🐚'], ['cars', 'car', '🚗']];
  const nn = (n, th) => `${n} ${n1(n) ? th[1] : th[0]}`;
  const STORY_LV = {
    1: ['addR', 'takeR', 'ptT', 'ptA', 'cmpD'],
    2: ['addR', 'takeR', 'ptT', 'addC', 'takeC', 'ptA', 'cmpD', 'cmpDf', 'cmpBm', 'cmpSf'],
    3: ['addS', 'takeS', 'addC', 'takeC', 'ptB', 'cmpBf', 'cmpSm', 'cmpDf', 'ptA']
  };
  /* Kindergarten (K.OA.A.2–4): within 10, result unknown and put together at Easy/Medium; Hard adds missing parts and both addends */
  const STORY_K = { 1: ['addR', 'takeR', 'ptT'], 2: ['addR', 'takeR', 'ptT', 'ptA'], 3: ['ptA', 'ptB', 'addC', 'takeC', 'addR', 'takeR'] };
  const FAM = { add: ['addR', 'addC', 'addS', 'ptT', 'ptA', 'ptB', 'cmpBm', 'cmpBf'], sub: ['takeR', 'takeC', 'takeS', 'ptA', 'cmpD', 'cmpDf', 'cmpSf', 'cmpSm'] };
  const STORY_TYPES = ['addR', 'addC', 'addS', 'takeR', 'takeC', 'takeS', 'ptT', 'ptA', 'ptB', 'cmpD', 'cmpDf', 'cmpBm', 'cmpBf', 'cmpSf', 'cmpSm'];
  /* o: { lo, max, hmax, fam: 'add' | 'sub', k: true for Kindergarten, types: force a list } */
  const gStory = o => W(() => {
    o = o || {};
    let types = o.types || (o.k ? STORY_K : STORY_LV)[_lv];
    if (o.fam) { const f = types.filter(x => FAM[o.fam].includes(x)); if (f.length) types = f; }
    const ty = pick(types), [p1, p2] = pair(o.lo || 1, _lv === 2 && o.mmax ? o.mmax : o.max || 10, o.hmax), s = p1 + p2, [P, R] = shuf(NAMES);
    let txt, ans, eq, model, tags = [], cx, th;
    const say = x => x.replace(/\s*\{_\}\s*$/, '');
    if (/^(add|take)/.test(ty)) {
      cx = pick(CTX); th = pick(cx.th); const T0 = th[0], N = n => n1(n) ? th[1] : th[0];
      const h = n => cx.has(n, N(n), P, R), jn = n => cx.join(n, N(n), P, R), lv_ = n => cx.leave(n, N(n), P, R), nw = n => cx.now(n, N(n), P, R);
      if (ty === 'addR') { txt = `${h(p1)} ${jn(p2)} ${cx.qNow(T0, P, R)}`; ans = s; eq = `${p1} + ${p2} = ?`; model = barModel('?', [p1, p2]); tags = [[Math.abs(p1 - p2), 'op-swap', 'More are coming, so the number goes up. Add.']]; }
      else if (ty === 'addC') { txt = `${h(p1)} ${cx.joinS(T0, P, R)} ${nw(s)} ${cx.qJoin(T0, P, R)}`; ans = p2; eq = `${p1} + ? = ${s}`; model = barModel(s, [p1, '?']); tags = [[s + p1, 'added-both', `${s} is how many there are at the end. Find the part that came: ${p1} + ? = ${s}.`]]; }
      else if (ty === 'addS') { txt = `${cx.had(T0, P, R)} ${jn(p2)} ${nw(s)} ${cx.qStart(T0, P, R)}`; ans = p1; eq = `? + ${p2} = ${s}`; model = barModel(s, ['?', p2]); tags = [[s + p2, 'op-swap', `“More” came, but you are finding how many there were before they came. Before is fewer: ${s} ${MINUS} ${p2}.`]]; }
      else if (ty === 'takeR') { txt = `${h(s)} ${lv_(p2)} ${cx.qLeft(T0, P, R)}`; ans = p1; eq = `${s} ${MINUS} ${p2} = ?`; model = barModel(s, ['?', p2]); tags = [[s + p2, 'op-swap', 'Some go away, so there are fewer. Subtract.']]; }
      else if (ty === 'takeC') { txt = `${h(s)} ${cx.leaveS(T0, P, R)} ${nw(p1)} ${cx.qLeave(T0, P, R)}`; ans = p2; eq = `${s} ${MINUS} ? = ${p1}`; model = barModel(s, [p1, '?']); tags = [[s + p1, 'added-both', `Start with ${s}. ${p1} are left. How many went away? ${s} ${MINUS} ${p1}.`]]; }
      else { txt = `${cx.had(T0, P, R)} ${lv_(p2)} ${nw(p1)} ${cx.qStart(T0, P, R)}`; ans = s; eq = `? ${MINUS} ${p2} = ${p1}`; model = barModel('?', [p1, p2]); tags = [[Math.abs(p1 - p2), 'op-swap', `Some went away, but you are finding how many there were before. Before is more: ${p1} + ${p2}.`]]; }
    } else if (/^pt/.test(ty)) {
      th = pick(PT_THINGS); const [k1, k2] = pick(KINDS);
      if (ty === 'ptT') { txt = `${P} has ${p1} ${k1} ${n1(p1) ? th[1] : th[0]} and ${p2} ${k2} ${n1(p2) ? th[1] : th[0]}. How many ${th[0]} does ${P} have in all?`; ans = s; eq = `${p1} + ${p2} = ?`; model = barModel('?', [p1, p2]); }
      else if (ty === 'ptA') { txt = `${P} has ${nn(s, th)}. ${p1} ${n1(p1) ? 'is' : 'are'} ${k1}. The rest are ${k2}. How many ${th[0]} are ${k2}?`; ans = p2; eq = `${p1} + ? = ${s}`; model = barModel(s, [p1, '?']); tags = [[s + p1, 'added-both', `${s} is all of them. Find the part that is ${k2}: ${s} ${MINUS} ${p1}.`]]; }
      else {
        const opt = (a, b) => `${a} ${k1} and ${b} ${k2}`, ok = opt(p1, p2), wrong = new Set();
        [[p1, p2 + 1], [p1 + 1, p2 + 1], [Math.max(0, p1 - 1), p2], [p1 + 1, p2], [p1, Math.max(0, p2 - 2)], [p2 + 1, p1 + 1]].forEach(([a, b]) => { if (a + b !== s && wrong.size < 3) wrong.add(opt(a, b)); });
        const q = Q(`${P} has ${nn(s, th)}. Some are ${k1} and some are ${k2}. Which one could be true?`, _lv === 1 ? barModel(s, ['?', '?']) : '', ok, shuf([ok, ...wrong]), `${p1} + ${p2} = ${s}. Other pairs work too, like ${s - 1} and 1 or ${Math.floor(s / 2)} and ${s - Math.floor(s / 2)}: the two parts must make ${s}.`, { say: `${P} has ${nn(s, th)}. Some are ${k1} and some are ${k2}. Which one could be true?`, sty: ty });
        return hint(q, [s <= 20 ? hp(objs(th[2], s), `Make ${s} counters. Split them into two groups. Count each group.`) : null, hp(barModel(s, ['?', '?']), `The two parts must make ${s} together.`), hp('', `Check each choice: do the two numbers add up to ${s}?`)]);
      }
    } else {
      th = pick(PT_THINGS.concat(THINGS.map(x => [x[0], x[1], '🔴']))); const big = s, small = p1, d = p2;
      if (ty === 'cmpD') { txt = `${P} has ${nn(big, th)}. ${R} has ${nn(small, th)}. How many more ${th[0]} does ${P} have than ${R}?`; ans = d; eq = `${small} + ? = ${big}`; model = barModel(null, null, { big, small, diff: '?' }); tags = [[big + small, 'op-swap', '“How many more” asks for the difference between the two amounts, so subtract.']]; }
      else if (ty === 'cmpDf') { txt = `${P} has ${nn(big, th)}. ${R} has ${nn(small, th)}. How many fewer ${th[0]} does ${R} have than ${P}?`; ans = d; eq = `${big} ${MINUS} ${small} = ?`; model = barModel(null, null, { big, small, diff: '?' }); tags = [[big + small, 'op-swap', '“How many fewer” asks for the difference, so subtract.']]; }
      else if (ty === 'cmpBm') { txt = `${R} has ${nn(small, th)}. ${P} has ${d} more than ${R}. How many ${th[0]} does ${P} have?`; ans = big; eq = `${small} + ${d} = ?`; model = barModel(null, null, { big: '?', small, diff: d }); tags = [[Math.abs(small - d), 'op-swap', `${P} has more than ${R}, so ${P}'s number is bigger. Add.`]]; }
      else if (ty === 'cmpBf') { txt = `${R} has ${nn(small, th)}. ${R} has ${d} fewer than ${P}. How many ${th[0]} does ${P} have?`; ans = big; eq = `${small} + ${d} = ?`; model = barModel(null, null, { big: '?', small, diff: d }); tags = [[Math.abs(small - d), 'op-swap', `“Fewer” is about ${R}. ${R} has fewer, so ${P} has more: add ${small} + ${d}.`]]; }
      else if (ty === 'cmpSf') { txt = `${P} has ${nn(big, th)}. ${R} has ${d} fewer than ${P}. How many ${th[0]} does ${R} have?`; ans = small; eq = `${big} ${MINUS} ${d} = ?`; model = barModel(null, null, { big, small: '?', diff: d }); tags = [[big + d, 'op-swap', `${R} has fewer, so ${R}'s number is smaller. Subtract.`]]; }
      else { txt = `${P} has ${nn(big, th)}. ${P} has ${d} more than ${R}. How many ${th[0]} does ${R} have?`; ans = small; eq = `${big} ${MINUS} ${d} = ?`; model = barModel(null, null, { big, small: '?', diff: d }); tags = [[big + d, 'op-swap', `The word “more” is about ${P}, not ${R}. ${P} has more, so ${R} has fewer: ${big} ${MINUS} ${d}.`]]; }
    }
    const q = mis(Q(`${txt} {_}`, _lv === 1 ? model : '', ans, null, `${eq.replace('?', ans)}.`, { say: say(txt), sty: ty }), tags);
    /* the concrete stage shows only what the story tells you: two known groups, or the whole with a known part faded */
    const e = th[2], two = (x, y) => [`<div class="eqv">${objs(e, x)}<span class="op">+</span>${objs(e, y)}</div>`, `Make a group of ${x} and a group of ${y} with counters.`], fade = (x, y) => [objs(e, x, 5, y), `Make ${x} counters. The ${y} faded ones are the part you know. What about the rest?`];
    const conc = { addR: () => two(p1, p2), ptT: () => two(p1, p2), takeS: () => two(p1, p2), cmpBm: () => two(p1, p2), cmpBf: () => two(p1, p2), takeR: () => fade(s, p2),
      addC: () => fade(s, p1), ptA: () => fade(s, p1), takeC: () => fade(s, p1), addS: () => fade(s, p2), cmpSf: () => fade(s, p2), cmpSm: () => fade(s, p2),
      cmpD: () => [`<div class="two"><div class="grp"><b>${P}</b>${objs(e, s)}</div><div class="grp"><b>${R}</b>${objs(e, p1)}</div></div>`, 'Line up the two groups, one under the other. How many extra are in the longer row?'], cmpDf: () => conc.cmpD() };
    const pic = s <= 20 ? conc[ty]() : s <= 99 && /^(addR|ptT|takeS|cmpB)/.test(ty) ? [`<div class="two">${baseTen(0, Math.floor(p1 / 10), p1 % 10)}${baseTen(0, Math.floor(p2 / 10), p2 % 10)}</div>`, `Show ${p1} and ${p2} with blocks.`] : s <= 99 ? [baseTen(0, Math.floor(s / 10), s % 10), `Show ${s} with blocks.`] : null;
    return hint(q, [pic ? hp(pic[0], pic[1]) : null,
      hp(model, 'Draw a bar model. The “?” is what you need to find.'), hp('', `Write a number sentence: ${eq}`)]);
  });
  /* 2.OA.A.1 two-step stories within 100: join then separate (or two separations), and compare-then-join. Tag one-step answers. */
  const gStory2 = (max) => W(() => {
    max = max || 99; const P = pick(NAMES), th = pick(THINGS)[0], k = L(0, ri(0, 1), riU(1, 2));
    if (k === 2) { const a = riU(12, Math.round(max * .4)), d = riU(5, 20); return mis(Q(`${P} has ${a} ${th}. ${pick(NAMES.filter(x => x !== P))} has ${d} more ${th} than ${P}. How many ${th} do they have in all? {_}`, '', a + a + d, null, `First: ${a} + ${d} = ${a + d}. Then: ${a} + ${a + d} = ${2 * a + d}.`, { say: `${P} has ${a} ${th}. A friend has ${d} more than ${P}. How many do they have in all?`, sty: '2step' }), [[a + d, 'one-step', `${a + d} is how many the friend has. Now add ${P}'s ${a} too.`]]); }
    let a, b, c, g = 0; do { a = riU(L(10, 20, 40), Math.round(max * .7)); b = riU(5, L(20, 30, 45)); c = riU(5, L(20, 30, 45)); g++; } while (g < 200 && (a + b > max || a + b - c < 1 || (k === 1 && a - b - c < 1)));
    if (k === 0) return mis(hint(Q(`${P} has ${a} ${th}. ${P} gets ${b} more, then gives ${c} away. How many ${th} does ${P} have now? {_}`, _lv === 1 ? openLine(a, [b]) : '', a + b - c, null, `${a} + ${b} = ${a + b}. ${a + b} ${MINUS} ${c} = ${a + b - c}.`, { say: `${P} has ${a} ${th}. ${P} gets ${b} more, then gives ${c} away. How many does ${P} have now?`, sty: '2step' }),
      [null, hp(barModel('?', [a, b]), 'Step 1: how many after getting more?'), hp('', `${a} + ${b} = ?, then take away ${c}.`)]), [[a + b, 'one-step', `${a + b} is after the first step. ${P} also gives ${c} away.`], [a - b - c, 'op-swap', `${P} gets ${b} more first, so add ${b}, then subtract ${c}.`]]);
    return mis(hint(Q(`There are ${a} kids on the bus. At one stop ${b} get off. At the next stop ${c} more get off. How many kids are on the bus now? {_}`, '', a - b - c, null, `${a} ${MINUS} ${b} = ${a - b}. ${a - b} ${MINUS} ${c} = ${a - b - c}.`, { say: `There are ${a} kids on the bus. At one stop ${b} get off. At the next stop ${c} more get off. How many kids are on the bus now?`, sty: '2step' }),
      [null, hp(openLine(a, [b, c], true), 'Two jumps back.'), hp('', `${a} ${MINUS} ${b} ${MINUS} ${c} = ?`)]), [[a - b, 'one-step', `${a - b} is after the first stop. ${c} more kids get off after that.`], [a - b + c, 'op-swap', `At both stops kids get off, so subtract both times.`]]);
  });
  /* place-value stories (1.NBT.B.2, 2.NBT.A.1, K.NBT.A.1): packs of 10 (or 100) and some loose ones */
  const gStoryPV = big => W(() => {
    const P = pick(NAMES), c = pick([['crayons', 'box'], ['pencils', 'pack'], ['stickers', 'sheet'], ['marbles', 'bag'], ['beads', 'bag']]), u = big === 100 ? 100 : 10;
    if (big === 'teen') { const e = riU(1, 9); if (_lv === 3 || (_lv === 2 && rnd() < .5)) return mis(Q(`${P} has ${10 + e} ${c[0]}. 10 of them fit in a ${c[1]}. How many ${c[0]} are not in the ${c[1]}? {_}`, '', e, null, `${10 + e} is 10 and ${e} more.`, { say: `${P} has ${10 + e} ${c[0]}. 10 fit in a ${c[1]}. How many are not in the ${c[1]}?` }), [[10 + e + 10, 'op-swap', `The ${c[1]} holds 10 of the ${10 + e}. Find the rest: ${10 + e} is 10 and how many more?`]]); return Q(`${P} has a ${c[1]} of 10 ${c[0]} and ${e} more ${c[0]}. How many ${c[0]} does ${P} have? {_}`, _lv === 1 ? `<div class="two">${tenFrame(10)}${tenFrame(e)}</div>` : '', 10 + e, null, `10 and ${e} make ${10 + e}.`, { say: `${P} has a ${c[1]} of 10 ${c[0]} and ${e} more. How many does ${P} have?` }); }
    const t = riU(1, u === 100 ? 9 : 9), o = riU(0, u === 100 ? 99 : 9), n = t * u + o, k = L(0, ri(0, 1), 1);
    if (k === 0) return mis(Q(`${P} has ${t} ${c[1]}${t > 1 ? (c[1] === 'box' ? 'es' : 's') : ''} of ${u} ${c[0]} and ${o} loose ${c[0]}. How many ${c[0]} is that in all? {_}`, _lv === 1 && u === 10 ? baseTen(0, t, o) : '', n, null, `${t} ${u === 100 ? 'hundreds' : 'tens'} and ${o} ones: ${t * u} + ${o} = ${n}.`, { say: `${P} has ${t} ${c[1]}s of ${u} ${c[0]} and ${o} loose ${c[0]}. How many in all?` }), [[t + o, 'tens-as-ones', `Each ${c[1]} holds ${u}, not 1. Count the ${c[1]}s by ${u}s.`]]);
    const m = u === 10 ? riU(L(12, 12, 40), 99) : riU(L(120, 120, 400), 999);
    return mis(Q(`${P} has ${m} ${c[0]}. ${P} puts them in ${c[1]}${c[1] === 'box' ? 'es' : 's'} of ${u}. How many full ${c[1]}${c[1] === 'box' ? 'es' : 's'} can ${P} make? {_}`, '', Math.floor(m / u), null, `${m} has ${Math.floor(m / u)} ${u === 10 ? 'tens' : 'hundreds'}, so ${Math.floor(m / u)} full ${c[1]}${c[1] === 'box' ? 'es' : 's'} and ${m % u} left over.`, { say: `${P} has ${m} ${c[0]} and puts them in groups of ${u}. How many full groups?` }), [[m % 10, 'tens-ones-mixup', `${m % 10} is the ones digit, the left-over ${c[0]}. Count the ${u === 10 ? 'tens' : 'hundreds'}.`]]);
  });
  /* compare numbers in a story (1.NBT.B.3, 2.NBT.A.4) */
  const gStoryCmp = (lo, hi) => W(() => {
    const [P, R] = shuf(NAMES), th = pick(THINGS)[0], a = band(lo, hi); let b = rival(a, lo, hi); while (b === a) b = rival(a, lo, hi);
    const more = rnd() < .5, ans = (more ? a > b : a < b) ? P : R;
    return mis(Q(`${P} has ${a} ${th}. ${R} has ${b} ${th}. Who has <b>${more ? 'more' : 'fewer'}</b> ${th}?`, '', ans, [P, R], `${Math.max(a, b)} is greater than ${Math.min(a, b)}${hi > 99 ? ': compare the hundreds, then the tens' : ': compare the tens first'}.`, { say: `${P} has ${a} ${th}. ${R} has ${b} ${th}. Who has ${more ? 'more' : 'fewer'}?` }), []);
  });
  /* tens stories for mental math (1.NBT.C.5, 2.NBT.B.8): 10 more / 10 less, add or take away tens */
  const gStoryTens = (sub, hi, hardHi) => W(() => {
    const P = pick(NAMES), hiN = _lv === 3 && hardHi ? hardHi : hi || 99;
    if (_lv === 3 && hardHi && rnd() < .7) { const t = pick([10, 100]), b = riU(sub ? 100 + t : 110, sub ? hardHi : hardHi - t); return mis(Q(sub ? `${P} has ${b} points in a game. ${P} loses ${t} points. How many points does ${P} have now? {_}` : `${P} has ${b} points in a game. ${P} wins ${t} more points. How many points does ${P} have now? {_}`, '', sub ? b - t : b + t, null, `${t} ${sub ? 'less' : 'more'} changes the ${t === 10 ? 'tens' : 'hundreds'} digit by 1.`, { say: `${P} has ${b} points and ${sub ? 'loses' : 'wins'} ${t}. How many points now?` }), [[sub ? b - t / 10 : b + t / 10, 'wrong-place', `${t} is 1 ${t === 10 ? 'ten' : 'hundred'}, so change the ${t === 10 ? 'tens' : 'hundreds'} digit.`]]); }
    if (rnd() < .5) { const pg = band(11, hiN - 10 * L(1, 1, 3)), t = 10 * L(1, ri(1, 2), riU(2, 3)), b = sub ? pg + t : pg; return mis(Q(sub ? `${P} is on page ${b} of a book. ${P} goes back ${t} pages. What page is ${P} on now? {_}` : `${P} is on page ${b} of a book. ${P} reads ${t} more pages. What page is ${P} on now? {_}`, '', sub ? b - t : b + t, null, `${t / 10} ten${t > 10 ? 's' : ''} ${sub ? 'less' : 'more'}: the tens digit changes by ${t / 10}.`, { say: `${P} is on page ${b}. ${P} ${sub ? 'goes back' : 'reads'} ${t} ${sub ? '' : 'more '}pages. What page now?` }), [[sub ? b - t / 10 : b + t / 10, 'wrong-place', `${t} pages is ${t / 10} ten${t > 10 ? 's' : ''}, so change the tens digit.`]]); }
    const a = 10 * rl([2, 5], [2, 9], [4, 9]), b = 10 * riU(1, sub ? a / 10 - 1 : Math.max(1, Math.min(9, 10 - a / 10))), th = pick(THINGS)[0];
    if (!sub && a + b > 100) return gStoryTens(true, hi, hardHi)();
    return Q(sub ? `${P} has ${a} ${th}. ${P} gives ${b} ${th} to a friend. How many ${th} are left? {_}` : `${P} has ${a} ${th}. ${P} gets ${b} more ${th}. How many ${th} does ${P} have now? {_}`, '', sub ? a - b : a + b, null, `${a / 10} tens ${sub ? MINUS : '+'} ${b / 10} tens = ${(sub ? a - b : a + b) / 10} tens.`, { say: `${P} has ${a} ${th} and ${sub ? 'gives away' : 'gets'} ${b}. How many now?` });
  });
  /* equal groups and even/odd stories (2.OA.C.3–4) */
  const gStoryGroups = () => {
    const P = pick(NAMES);
    if (rnd() < .4) { const n = riU(L(4, 6, 11), L(10, 20, 20)); return Q(`${P} has ${n} socks. Can ${P} put all of them in pairs with none left over?`, '', n % 2 ? 'no' : 'yes', ['yes', 'no'], n % 2 ? `${n} is odd: ${Math.floor(n / 2)} pairs and 1 left over.` : `${n} is even: ${n / 2} pairs, none left over.`, { say: `${P} has ${n} socks. Can ${P} put them all in pairs with none left over?` }); }
    const r = ri(2, L(3, 4, 5)), c = ri(2, 5), th = pick([['chairs', 'rows'], ['plants', 'rows'], ['cupcakes', 'rows'], ['stamps', 'rows']]);
    return mis(Q(`${P} puts ${th[0]} in ${r} ${th[1]}. There are ${c} ${th[0]} in each row. How many ${th[0]} are there in all? {_}`, _lv === 1 ? array(r, c) : '', r * c, null, `Add the rows: ${Array(r).fill(c).join(' + ')} = ${r * c}.`, { say: `${P} puts ${th[0]} in ${r} rows with ${c} in each row. How many in all?` }), [[r + c, 'mul-as-add', `There are ${r} rows with ${c} in each. Add ${c} ${r} times.`]]);
  };
  /* money stories (2.MD.C.8): spend, save, how much more, coins in a story */
  const gStoryMoney = () => {
    const P = pick(NAMES), it = pick(['a pencil', 'a sticker', 'a toy car', 'a ball', 'a book', 'a yo-yo']), k = L(ri(0, 1), ri(0, 3), riU(1, 3));
    if (k === 0) { const q = ri(0, 2), d = ri(1, 3), n = ri(0, 2), tot = 25 * q + 10 * d + 5 * n; return mis(Q(`${P} has ${q ? q + ' quarter' + (q > 1 ? 's, ' : ', ') : ''}${d} dime${d > 1 ? 's' : ''}${n ? ' and ' + n + ' nickel' + (n > 1 ? 's' : '') : ''}. How many cents does ${P} have? {_}¢`, _lv === 1 ? coins([...Array(q).fill('Q'), ...Array(d).fill('D'), ...Array(n).fill('N')]) : '', tot, null, `Count the biggest coins first: ${tot}¢.`, { say: `${P} has ${q} quarters, ${d} dimes and ${n} nickels. How many cents?` }), [[q + d + n, 'coins-counted', 'Add the value of each coin, not the number of coins.']]); }
    const have = 5 * riU(L(4, 8, 10), L(12, 19, 19)), cost = 5 * riU(2, have / 5 - 1);
    if (k === 1) return mis(Q(`${P} has ${have}¢. ${P} buys ${it} for ${cost}¢. How much money does ${P} have left? {_}¢`, '', have - cost, null, `${have} ${MINUS} ${cost} = ${have - cost}¢.`, { say: `${P} has ${have} cents and buys ${it} for ${cost} cents. How much is left?` }), [[have + cost, 'op-swap', 'Spending money leaves less, so subtract.']].concat(misSub(have, cost)));
    if (k === 2) return mis(Q(`${it[0].toUpperCase() + it.slice(1)} costs ${have}¢. ${P} has ${cost}¢. How much more money does ${P} need? {_}¢`, '', have - cost, null, `Count up from ${cost}¢ to ${have}¢: ${have - cost}¢.`, { say: `${it} costs ${have} cents. ${P} has ${cost} cents. How much more does ${P} need?` }), [[have + cost, 'op-swap', '“How much more” asks for the difference, so subtract.']]);
    const d1 = riU(1, 5), d5 = riU(1, 3); return Q(`${P} has ${d5} five-dollar bill${d5 > 1 ? 's' : ''} and ${d1} one-dollar bill${d1 > 1 ? 's' : ''}. How many dollars does ${P} have? \${_}`, '', 5 * d5 + d1, null, `${d5} × $5 = $${5 * d5}, plus $${d1} = $${5 * d5 + d1}.`, { say: `${P} has ${d5} five-dollar bills and ${d1} one-dollar bills. How many dollars?` });
  };
  /* three-digit stories (2.NBT.B.7) */
  const gStory3 = () => {
    const P = pick(NAMES), sub = rnd() < .5, [th, gets, uses] = pick([['points', 'wins', 'loses'], ['stickers', 'gets', 'uses'], ['beads', 'gets', 'uses'], ['pennies', 'saves', 'spends']]);
    let a, b; if (sub) { a = riU(L(200, 300, 500), L(700, 800, 999)); b = riU(L(100, 110, 150), a - 50); if (_lv === 1) b = 100 * Math.floor(b / 100) + Math.min(b % 10, a % 10); } else { a = riU(L(100, 150, 300), L(500, 600, 700)); b = riU(100, L(800, 850, 999) - a); if (_lv === 1) b = 100 * Math.floor(b / 100); }
    return mis(Q(sub ? `${P} has ${a} ${th}. ${P} ${uses} ${b} ${th}. How many ${th} does ${P} have left? {_}` : `${P} has ${a} ${th}. ${P} ${gets} ${b} more ${th}. How many ${th} does ${P} have now? {_}`, '', sub ? a - b : a + b, null, `${sub ? `${a} ${MINUS} ${b}` : `${a} + ${b}`} = ${sub ? a - b : a + b}. Work hundreds, tens, then ones.`, { say: `${P} has ${a} ${th} and ${sub ? uses : gets} ${b}. How many now?` }), sub ? misSub(a, b) : misAdd(a, b));
  };
  /* count-on story (K.CC.A.2, 1.NBT.A.1) */
  const gStoryCount = hi => W(() => {
    const P = pick(NAMES), a = band(Math.round(hi * .3), hi - 10), b = L(ri(2, 3), ri(2, 5), riU(5, 9));
    return mis(Q(`${P} counts ${a} jumps with a jump rope. Then ${P} does ${b} more jumps. What number does ${P} count to? {_}`, '', a + b, null, `Count on ${b} from ${a}: ${Array.from({ length: b }, (_, i) => a + i + 1).join(', ')}.`, { say: `${P} counts ${a} jumps, then ${b} more. What number does ${P} count to?` }), [[a + b - 1, 'count-start', `Start at ${a} and count ${b} more numbers after it.`]]);
  });
  /* ---------- named addition and subtraction strategies (MPA-46) ----------
     enVision teaches +/− through named strategies and asks children to USE one. STRATS holds one short Learn card per
     strategy (name, how it works, a worked example); topics list theirs in topic.st and the lesson page shows the cards.
     Strategy generators are tagged SG (f.strat) and tag their questions with q.st = strategy id. They are appended to
     the topic and listed in topic.s; makeSet keeps slots 3 and 8 of every 10 of a topic for them, so each round has
     at least one strategy question. Level profiles: Easy shows the model (ten frames, blocks, number line, chart) and
     asks for one step; Medium asks for a later step or the result with text only; Hard asks for the step that needs
     the most thought, the result with no help, or which strategy someone used (“show it two ways” at Hard). */
  const STRATS = {
    countOn: { name: 'Count on', how: 'Start at the bigger number and count on the smaller one.', ex: '3 + 8: start at 8 and count 9, 10, 11. So 3 + 8 = 11.' },
    order: { name: 'Add in any order', how: 'Switching the order does not change the sum. Start with the number that makes it easier.', ex: '2 + 9 = 9 + 2 = 11.' },
    doubles: { name: 'Doubles', how: 'Add a number to itself.', ex: '7 + 7 = 14.' },
    nearDbl: { name: 'Near doubles', how: 'When the numbers are 1 apart, use the double you know, then 1 more.', ex: '6 + 7 is 6 + 6 and 1 more: 12 + 1 = 13.' },
    make10: { name: 'Make a ten', how: 'Break the smaller number apart to fill a ten, then add what is left.', ex: '8 + 5 → 8 + 2 = 10, then 10 + 3 = 13.' },
    three: { name: 'Add three numbers', how: 'Look for a ten or a double first, then add the third number.', ex: '4 + 7 + 6: 4 + 6 = 10, then 10 + 7 = 17.' },
    thinkAdd: { name: 'Think addition to subtract', how: 'Find the missing part with an addition fact you know.', ex: '13 − 5: think 5 + 8 = 13, so 13 − 5 = 8.' },
    sub10: { name: 'Subtract to make ten', how: 'Take away just enough to get to 10, then take away the rest.', ex: '14 − 6 → 14 − 4 = 10, then 10 − 2 = 8.' },
    chart: { name: 'Hundred chart', how: 'One step right is 1 more. One row down is 10 more. Left and up are 1 less and 10 less.', ex: '47 + 10: one row down from 47 is 57.' },
    numLine: { name: 'Open number line', how: 'Start at one number. Jump by tens, then by ones.', ex: '46 + 27: 46 → 66 (jump 20) → 73 (jump 7).' },
    breakApart: { name: 'Break apart by place value', how: 'Add the tens, add the ones, then put them together.', ex: '36 + 27 = 30 + 20 + 6 + 7 = 50 + 13 = 63.' },
    comp: { name: 'Make a friendly number', how: 'Move a little from one number to the other so one of them ends in 0. For subtraction, add the same amount to both numbers.', ex: '39 + 24 → 40 + 23 = 63. 52 − 29 → 53 − 30 = 23.' },
    countUp: { name: 'Count up to subtract', how: 'Start at the smaller number and jump up to the bigger one. Add up the jumps.', ex: '52 − 38: 38 → 40 is 2, 40 → 50 is 10, 50 → 52 is 2. 2 + 10 + 2 = 14.' }
  };
  const SG = f => { f.strat = true; return f; };
  /* hint stages for a strategy question: the model, how the strategy works, the steps with “?” */
  const ST = (q, id, pic, steps) => { q.st = id; return hint(q, [pic ? hp(pic, 'Use the picture to follow the strategy.') : null, hp('', `<b>${STRATS[id].name}:</b> ${STRATS[id].how}`), steps ? hp('', steps) : null]); };
  /* open number line drawn from the points you land on (left to right for +, right to left for −).
     ptL[i]: label under point i (a number or '?'); jl[i]: label over jump i. Jumps are roughly to scale with a minimum width. */
  function jumpLine(pts, ptL, jl, sub) {
    const W = 330, x0 = 22, y = 64, d = pts.slice(1).map((v, i) => Math.abs(v - pts[i])), tot = d.reduce((a, b) => a + b, 0) || 1;
    const w = d.map(x => Math.max(.16, x / tot)), sw = w.reduce((a, b) => a + b, 0), xs = [sub ? W - x0 : x0];
    w.forEach(f => xs.push(xs[xs.length - 1] + (sub ? -1 : 1) * (W - 2 * x0) * f / sw));
    const lab = (x, l) => `<text x="${x.toFixed(1)}" y="${y + 24}" text-anchor="middle" font-size="14" font-weight="800" fill="${l === '?' ? '#d6336c' : '#223'}">${l}</text>`;
    let s = `<line x1="${x0 - 12}" y1="${y}" x2="${W - x0 + 12}" y2="${y}" stroke="#334" stroke-width="2.5"/>`;
    xs.forEach((x, i) => { s += `<line x1="${x.toFixed(1)}" y1="${y - 7}" x2="${x.toFixed(1)}" y2="${y + 7}" stroke="#334" stroke-width="2"/>`; if (ptL[i] !== '' && ptL[i] !== undefined) s += lab(x, ptL[i]); });
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1], m = (a + b) / 2, h = Math.min(26, 10 + Math.abs(b - a) / 6);
      s += `<path d="M${a.toFixed(1)} ${y - 3} Q${m.toFixed(1)} ${(y - 3 - h * 2).toFixed(1)} ${b.toFixed(1)} ${y - 3}" fill="none" stroke="#d6336c" stroke-width="2"/>`;
      s += `<text x="${m.toFixed(1)}" y="${(y - 8 - h).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="800" fill="#d6336c">${jl[i]}</text>`;
    }
    return S(W, 96, s, 'nl', 'Open number line: ' + pts.map((_, i) => (ptL[i] !== '' && ptL[i] !== undefined ? `point ${ptL[i] === '?' ? 'question mark' : ptL[i]}` : 'an unlabelled point') + (i < jl.length ? `, then a jump ${String(jl[i]).replace(/<[^>]+>/g, '').replace('?', 'question mark')}` : '')).join(', '));
  }
  /* 3 × 3 piece of a hundred chart around n (rows of ten: 1–10, 11–20 …). show: 'all' | 'cross' (n's row and column) | 'one' (only n) */
  function chartBit(n, target, show) {
    const c = 48; let s = '';
    for (let r = -1; r <= 1; r++) for (let k = -1; k <= 1; k++) {
      const v = n + 10 * r + k, x = 3 + (k + 1) * c, y = 3 + (r + 1) * c, isT = v === target, vis = isT || v === n || show === 'all' || (show === 'cross' && (r === 0 || k === 0));
      s += `<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${isT ? '#ffe3ec' : v === n ? '#e7f5ff' : '#fff'}" stroke="#334" stroke-width="2"/>`;
      if (vis) s += `<text x="${x + c / 2}" y="${y + c / 2 + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="${isT ? '#d6336c' : '#223'}">${isT ? '?' : v}</text>`;
    }
    const cell = (r, k) => { const v = n + 10 * r + k, isT = v === target, vis = isT || v === n || show === 'all' || (show === 'cross' && (r === 0 || k === 0)); return isT ? 'question mark' : vis ? String(v) : 'blank'; };
    return S(3 * c + 6, 3 * c + 6, s, 'hc', 'Part of a hundred chart, 3 rows of 3 squares. ' + [-1, 0, 1].map((r, i) => `${['Top', 'Middle', 'Bottom'][i]} row: ${[-1, 0, 1].map(k => cell(r, k)).join(', ')}`).join('. '));
  }

  /* 1.OA.C.5 count on from the bigger number. Easy: + 1 to 3 within 10 with a number line. Medium: within 20.
     Hard: which number to start at (the smaller one is written first), or counting on 3 or 4. */
  const gSCountOn = SG(() => {
    const s = L(riU(1, 3), riU(1, 3), riU(2, 4)), b = L(riU(4, 10 - s), riU(5, 20 - s), riU(9, 20 - s)), e = `${s} + ${b}`;
    if (_lv === 3 && rnd() < .5) return ST(mis(Q(`To find ${e} by counting on, start at {_} and count on the other number.`, '', b, [s, b], `Start at the bigger number, ${b}, and count on ${s}: it is quicker than counting on ${b}.`), [[s, 'start-small', `Starting at ${s} means counting on ${b} times. Start at the bigger number, ${b}, and count on ${s}.`]]), 'countOn', null, `Which is bigger, ${s} or ${b}? Start there.`);
    const jumps = Array.from({ length: s }, (_, i) => ({ from: b + i, to: b + i + 1 }));
    return ST(mis(Q(`${e} = {_}. Start at ${b} and count on ${s}.`, _lv === 1 ? numLine(0, 10, 1, 5, { jumps, marks: [b] }) : '', b + s, null, `Start at ${b}, count on ${s}: ${jumps.map(j => j.to).join(', ')}. ${e} = ${b + s}.`),
      [[b + s - 1, 'count-start', `Don't count the ${b} you start on. The first number you say is ${b + 1}.`]]), 'countOn', null, `Say ${b}, then count ${s} more: ${b + 1}${s > 1 ? ', …' : ''} = ?`);
  });
  /* 1.OA.B.3 add in any order */
  const gSOrder = SG(() => {
    const [a, b] = pair(1, 10, 20), x = a === b ? a + 1 : a;
    return ST(mis(Q(`${x} + ${b} = ${b} + {_}`, '', x, null, `Adding in any order gives the same sum: ${x} + ${b} = ${b} + ${x} = ${x + b}.`), [[x + b, 'equals-answer', 'Both sides must be worth the same. The same two numbers, switched around: what goes with ' + b + '?']]), 'order', null, `${x} + ${b} = ${b} + ?`);
  });
  /* 1.OA.C.6 near doubles. Easy: up to 5 + 6 with ten frames, the double is named. Medium: up to 8 + 9, “think” the double.
     Hard: no help, or pick the near-doubles fact. */
  const gSNearDbl = SG(() => {
    const a = L(riU(1, 5), riU(2, 8), riU(5, 9)), up = rnd() < .5, x = up ? a : a + 1, y = up ? a + 1 : a, s = 2 * a + 1;
    const tags = [[2 * a, 'near-double', `${2 * a} is ${a} + ${a}. ${x} + ${y} is 1 more than that.`], [2 * a + 2, 'near-double', `${2 * a + 2} is ${a + 1} + ${a + 1}. ${x} + ${y} is 1 less than that.`]];
    const steps = `${a} + ${a} = ${2 * a}. Then 1 more: ${x} + ${y} = ?`;
    if (_lv === 3 && rnd() < .45) {
      const ok = `${x} + ${y}`, c = [ok, `${a} + ${a + 2}`, `${a + 1} + ${a + 1}`, `${a} + ${a + 3}`];
      return ST(Q('Which is a near-doubles fact (the two numbers are 1 apart)?', '', ok, shuf(c), `${ok}: ${x} and ${y} are 1 apart, so it is ${a} + ${a} and 1 more. ${a + 1} + ${a + 1} is a double.`), 'nearDbl', null, 'Look for two numbers that are 1 apart.');
    }
    const t = L(`${x} + ${y} is ${a} + ${a} and 1 more. ${x} + ${y} = {_}`, `${x} + ${y} = {_}. Think: ${a} + ${a} = ${2 * a}.`, `${x} + ${y} = {_}. Use near doubles.`);
    return ST(mis(Q(t, _lv === 1 ? tenFrame2(x, y) : '', s, null, `Near doubles: ${a} + ${a} = ${2 * a}, and 1 more is ${s}.`), tags), 'nearDbl', _lv === 1 ? null : tenFrame2(x, y), steps);
  });
  /* 1.OA.C.6 make ten, one step at a time. Easy: 8 or 9 + a small number, ten frames, how many fill the ten / what is left.
     Medium: any step. Hard: the smaller number first (5 + 8), what is left, or a + b = 10 + ? */
  const gSMake10 = SG(() => {
    const a = riU(L(8, 7, 6), 9), b = riU(11 - a, L(Math.min(9, 13 - a), 9, 9)), need = 10 - a, rest = b - need, s = a + b, sh = _lv === 3 && rnd() < .5 ? `${b} + ${a}` : `${a} + ${b}`;
    const st = L(pick([0, 1]), pick([0, 1, 2]), pick([1, 3, 3]));
    const left = [[b, 'make10-rest', `${need} of the ${b} went into the ten. Only ${rest} ${rest === 1 ? 'is' : 'are'} left to add.`]];
    const T_ = [`${sh}: make a ten. ${a} + {_} = 10`, `${sh}: ${a} + ${need} = 10. ${b} is ${need} and {_} more.`, `${sh}: ${a} + ${need} = 10, then 10 + ${rest} = {_}`, `${sh} = 10 + {_}`][st], ans = [need, rest, s, rest][st];
    const q = mis(Q(T_, _lv === 1 ? tenFrame2(a, b) : '', ans, null, `Make a ten: ${a} + ${need} = 10. ${b} is ${need} and ${rest}, so ${sh} = 10 + ${rest} = ${s}.`), st === 1 || st === 3 ? left : st === 2 ? [[s - 1, 'count-start', `10 and ${rest} more is ${s}.`]] : []);
    return ST(q, 'make10', _lv === 1 ? null : tenFrame2(a, b), `${a} + ? = 10. Break ${b} into that number and the rest.`);
  });
  /* 1.OA.B.3, 1.OA.A.2 three addends: look for a ten (or, at Hard, a double) first. Easy: which two make 10, or add in any order.
     Medium: which two make 10, or a + b + c = 10 + ?. Hard: the sum with no help. */
  const gSThree = SG(() => {
    if (_lv === 1 && rnd() < .4) return gSOrder();
    if (_lv === 3 && rnd() < .4) {
      const d = riU(3, 6); let z; do { z = riU(2, 8); } while (z === d || z + d === 10); const o = shuf([d, d, z]);
      return ST(Q(`${o.join(' + ')} = {_}`, '', 2 * d + z, null, `Find the double first: ${d} + ${d} = ${2 * d}. Then ${2 * d} + ${z} = ${2 * d + z}.`), 'three', null, `Is there a double? ${d} + ${d} = ?, then add ${z}.`);
    }
    const x = pick([1, 2, 3, 4, 6, 7, 8, 9]), y = 10 - x; let z; do { z = riU(2, L(5, 9, 9)); } while (z === x || z === y); const o = shuf([x, y, z]);
    const k = L(pick([0, 0, 1]), pick([0, 1]), pick([1, 2, 2]));
    if (k === 0) {
      const pairs = [[o[0], o[1]], [o[0], o[2]], [o[1], o[2]]].map(p => `${p[0]} + ${p[1]}`), ok = pairs.find(p => /^(\d+) \+ (\d+)$/.test(p) && p.split(' + ').reduce((u, v) => u + +v, 0) === 10);
      return ST(Q(`${o.join(' + ')}: which two numbers make 10?`, '', ok, pairs, `${x} + ${y} = 10. Then 10 + ${z} = ${10 + z}.`), 'three', null, 'Which two numbers are partners of 10?');
    }
    const t = k === 1 ? `${o.join(' + ')} = 10 + {_}` : `${o.join(' + ')} = {_}`;
    return ST(mis(Q(t, '', k === 1 ? z : 10 + z, null, `Make a ten first: ${x} + ${y} = 10. Then 10 + ${z} = ${10 + z}.`), k === 1 ? [[10 + z, 'equals-answer', `The 10 is already there. What is left to add after ${x} + ${y} = 10?`]] : []), 'three', null, `${x} + ${y} = 10. Then 10 + ${z} = ?`);
  });
  /* 1.OA.B.4, 1.OA.C.6 think addition to subtract. Easy: within 10. Medium: within 18. Hard: facts that bridge ten. */
  const gSThinkAdd = SG(() => {
    let c, b; if (_lv === 3) [c, b] = diff(2, 18, 18); else if (_lv === 1) { c = riU(5, 10); b = riU(1, c - 1); } else { c = riU(8, 18); b = riU(2, Math.min(9, c - 1)); }
    const a = c - b;
    return ST(mis(Q(`${c} ${MINUS} ${b} = ? Think: ${b} + {_} = ${c}`, '', a, null, `${b} + ${a} = ${c}, so ${c} ${MINUS} ${b} = ${a}.`), [[c + b, 'added-both', `${c} is the total. What do you add to ${b} to make ${c}?`]]), 'thinkAdd', c <= 20 ? barModel(c, [b, '?']) : null, `${b} + ? = ${c}`);
  });
  /* 1.OA.C.6 subtract to make ten (14 − 6 → 14 − 4 − 2). Easy: the first step with ten frames. Medium: any step. Hard: 10 − ? or the result. */
  const gSSub10 = SG(() => {
    const c = riU(11, L(15, 18, 18)), o = c % 10, b = riU(o + 1, 9), rest = b - o, st = L(pick([0, 1]), pick([0, 1, 2]), pick([2, 3]));
    const T_ = [`${c} ${MINUS} ${b}: first take away {_} to get to 10.`, `${c} ${MINUS} ${o} = 10. ${b} is ${o} and {_} more to take away.`, `${c} ${MINUS} ${b} = 10 ${MINUS} {_}`, `${c} ${MINUS} ${b} = {_}. Subtract to make ten first.`][st], ans = [o, rest, rest, c - b][st];
    const q = mis(Q(T_, _lv === 1 ? `<div class="two">${tenFrame(10)}${tenFrame(o)}</div>` : '', ans, null, `${c} ${MINUS} ${o} = 10, then 10 ${MINUS} ${rest} = ${c - b}.`), st === 1 || st === 2 ? [[b, 'make10-rest', `You already took away ${o} to get to 10. Only ${rest} more to take away.`]] : st === 3 ? [[c - b + 1, 'count-start', `10 ${MINUS} ${rest} = ${c - b}.`]] : []);
    return ST(q, 'sub10', _lv === 1 ? null : `<div class="two">${tenFrame(10)}${tenFrame(o)}</div>`, `${c} ${MINUS} ? = 10. Then take away the rest of ${b}.`);
  });
  /* 1.NBT.C.5 hundred chart: 1 more is one step right, 10 more is one row down. Easy: right, left or down, the whole piece shown.
     Medium: up or down (10 more / less) and left or right, only the row and column of n shown. Hard: diagonal (11 or 9 more or less), only n shown. */
  const gSChart = SG(() => {
    let n; do { n = riU(12, 89); } while (n % 10 < 2);
    const off = pick(L([1, -1, 10], [10, -10, 10, -10, 1, -1], [11, 9, -9, -11])), v = n + off;
    const say = { 1: 'one step right is 1 more', '-1': 'one step left is 1 less', 10: 'one row down is 10 more', '-10': 'one row up is 10 less', 11: 'down a row is 10 more, then right is 1 more: 11 more', 9: 'down a row is 10 more, then left is 1 less: 9 more', '-9': 'up a row is 10 less, then right is 1 more: 9 less', '-11': 'up a row is 10 less, then left is 1 less: 11 less' }[off];
    const wrong = Math.abs(off) === 1 ? n + 10 * off : Math.abs(off) === 10 ? n + off / 10 : n - off;
    return ST(mis(Q('This is part of a hundred chart. Which number goes in the <b>?</b> square? {_}', chartBit(n, v, L('all', 'cross', 'one')), v, null, `From ${n}, ${say}: ${v}.`), [[wrong, 'wrong-place', `Across the chart the ones change by 1. Down or up a row the tens change by 1 (10 more or less).`]]), 'chart', null, `Start at ${n}. Which way is the ? square: across (1), up or down (10), or both?`);
  });

  /* ---------- Grade 2 and 3 strategies (2.NBT.B.5–9, 3.NBT.A.2). p = 1 (within 100) or 2 (within 1,000) ---------- */
  const tensP = (n, p) => p === 2 ? Math.floor(n / 100) * 100 : Math.floor(n / 10) * 10;
  /* open number line: Easy where the first (tens) jump lands; Medium that, or the size of a missing jump; Hard which equation the jumps show */
  const gSOpenLine = sub => SG(() => {
    const tn = L(riU(1, 3), riU(1, 4), riU(2, 5)) * 10, on = riU(L(1, 2, 3), 9), b = tn + on, a = sub ? riU(b + 11, 99) : riU(11, 99 - b), mid = sub ? a - tn : a + tn, end = sub ? a - b : a + b, op = sub ? MINUS : '+';
    const pts = [a, mid, end], k = L(0, pick([0, 1]), pick([1, 2, 2]));
    if (k === 2) {
      const ok = `${a} ${op} ${b} = ${end}`, w1 = `${a} ${op} ${tn / 10 + on} = ${sub ? a - tn / 10 - on : a + tn / 10 + on}`, w2 = sub ? `${a} + ${b} = ${a + b}` : `${end} ${MINUS} ${b} = ${a}`, w3 = `${a} ${op} ${b} = ${sub ? end - 10 : end + 10}`;
      return ST(mis(Q('Which equation do the jumps show?', jumpLine(pts, [a, '', end], [`${op}${tn}`, `${op}${on}`], sub), ok, shuf([ok, w1, w2, w3]), `Start at ${a}. Jump ${sub ? 'back ' : ''}${tn}, then ${on}: that is ${op} ${b} in all, landing on ${end}.`), [[w1, 'tens-as-ones', `The first jump is ${tn}, not ${tn / 10}.`], [w2, 'op-swap', sub ? 'The jumps go back (to the left), so it is subtraction.' : `The jumps start at ${a} and go forward, so it is ${a} + ${b}.`]]), 'numLine', null, `${a} ${op} ${tn} ${op} ${on} = ?`);
    }
    if (k === 1) return ST(Q(`${a} ${op} ${b}: jump ${sub ? 'back ' : ''}${tn} to ${mid}, then jump ${sub ? 'back ' : ''}{_} to ${end}.`, jumpLine(pts, [a, mid, end], [`${op}${tn}`, `${op}?`], sub), on, null, `${b} is ${tn} and ${on}. ${mid} ${op} ${on} = ${end}.`), 'numLine', null, `${b} = ${tn} + ?`);
    return ST(mis(Q(`${a} ${op} ${b} on an open number line. Jump ${sub ? 'back ' : ''}${tn} first. Where do you land? {_}`, jumpLine(pts, [a, '?', ''], [`${op}${tn}`, `${op}${on}`], sub), mid, null, `${a} ${op} ${tn} = ${mid}. Then ${mid} ${op} ${on} = ${end}.`), [[sub ? a - tn / 10 : a + tn / 10, 'tens-as-ones', `${tn} is ${tn / 10} tens: the tens digit changes by ${tn / 10}.`]]), 'numLine', null, `${a} ${op} ${tn} = ?`);
  });
  /* break apart by place value: 36 + 27 = 30 + 20 + 6 + 7. Easy: no regrouping, blocks, add the tens. Medium: the ones or the total.
     Hard: ones that regroup, the total. p = 2: hundreds, tens and ones within 1,000 (3.NBT.A.2). */
  const gSBreak = p => SG(() => {
    const big = p === 2; let a, b, g = 0;
    do { a = big ? riU(110, 699) : riU(11, 78); b = big ? riU(110, 999 - a) : riU(11, 99 - a); g++; }
    while (g < 200 && ((_lv === 1 && (a % 10) + (b % 10) >= 10) || (_lv === 3 && (a % 10) + (b % 10) < 10) || (big && (a % 10 === 0 || b % 10 === 0))));
    const parts = n => big ? [Math.floor(n / 100) * 100, Math.floor(n / 10) % 10 * 10, n % 10] : [Math.floor(n / 10) * 10, n % 10];
    const A = parts(a), B = parts(b), sums = A.map((x, i) => x + B[i]), s = a + b, split = A.map((x, i) => `${x} + ${B[i]}`).join(' + ');
    const k = L(0, pick([1, 2]), pick([1, 2, 2])), lastIdx = sums.length - 1;
    const T_ = k === 0 ? `${a} + ${b} = ${split}. Add the ${big ? 'hundreds' : 'tens'}: ${A[0]} + ${B[0]} = {_}` : k === 1 ? `${a} + ${b} = ${sums.slice(0, lastIdx).join(' + ')} + {_}` : big ? `${a} + ${b} = ${sums.join(' + ')} = {_}` : `${a} + ${b} = ${sums[0]} + ${sums[1]} = {_}`;
    const ans = k === 0 ? sums[0] : k === 1 ? sums[lastIdx] : s;
    const tags = k === 2 ? misAdd(a, b) : k === 0 ? [[A[0] / (big ? 100 : 10) + B[0] / (big ? 100 : 10), 'tens-as-ones', `${A[0]} and ${B[0]} are ${big ? 'hundreds' : 'tens'}: ${A[0]} + ${B[0]} = ${sums[0]}.`]] : [];
    return ST(mis(Q(T_, _lv === 1 && !big ? `<div class="two">${baseTen(0, Math.floor(a / 10), a % 10)}${baseTen(0, Math.floor(b / 10), b % 10)}</div>` : '', ans, null, `${split} = ${sums.join(' + ')} = ${s}.`), tags), 'breakApart', null, `${big ? 'Hundreds, tens, ones' : 'Tens, then ones'}: ${A.map((x, i) => `${x} + ${B[i]} = ?`).join('. ')}.`);
  });
  /* make a friendly number (compensation). Add: 39 + 24 → 40 + 23. Subtract: 52 − 29 → 53 − 30 (add the same to both).
     Easy: a number ending in 9, how much moves. Medium: the new other number. Hard: subtraction, or ending in 7 or 8 and the result. */
  const gSComp = (sub, p) => SG(() => {
    const big = p === 2, U = big ? 100 : 10, ends = L([U - 1], [U - 1, U - 2], [U - 1, U - 2, U - 3, ...(big ? [U - 5] : [])]), e = pick(ends), k = U - e;
    if (sub) {
      const b = (big ? riU(1, 6) : riU(1, 7)) * U + e, a = riU(b + k + 1, big ? 999 - k : 99 - k), st = L(0, pick([0, 1]), pick([1, 2]));
      const T_ = [`${a} ${MINUS} ${b} → ${a + k} ${MINUS} ${b + k}. Add ${k} to both. What is ${a + k} ${MINUS} ${b + k}? {_}`, `${a} ${MINUS} ${b} → {_} ${MINUS} ${b + k}`, `${a} ${MINUS} ${b} = {_}. Make ${b} a friendly number first.`][st], ans = [a - b, a + k, a - b][st];
      return ST(mis(Q(T_, '', ans, null, `Add ${k} to both numbers: ${a + k} ${MINUS} ${b + k} = ${a - b}. The difference stays the same.`), st === 1 ? [[a - k, 'comp-both', `For subtraction, add the same amount to BOTH numbers. ${b} + ${k} = ${b + k}, so ${a} + ${k} = ?`]] : [[a - b - 2 * k, 'comp-both', `If you add ${k} to ${b}, add ${k} to ${a} too, so the difference stays the same.`]].concat(misSub(a, b))), 'comp', null, `${b} + ${k} = ${b + k}. ${a} + ${k} = ?. Then subtract.`);
    }
    const a = (big ? riU(1, 6) : riU(1, 7)) * U + e, b = riU(k + (big ? 11 : 2), big ? 999 - a : 99 - a), st = L(pick([0, 1]), pick([1, 2]), pick([1, 3]));
    const T_ = [`${a} + ${b}: ${a} needs {_} more to make ${a + k}.`, `${a} + ${b} → ${a + k} + {_}`, `${a} + ${b} → ${a + k} + ${b - k} = {_}`, `${a} + ${b} = {_}. Make a friendly number first.`][st], ans = [k, b - k, a + b, a + b][st];
    return ST(mis(Q(T_, '', ans, null, `Move ${k} from ${b} to ${a}: ${a + k} + ${b - k} = ${a + b}.`), st === 1 ? [[b + k, 'comp-both', `You gave ${k} to ${a}, so take ${k} away from ${b}: ${b} ${MINUS} ${k}.`], [b, 'comp-both', `${a} became ${a + k}, so ${b} must give up ${k}.`]] : st >= 2 ? [[a + b + k, 'comp-both', `When ${a} gets ${k} more, ${b} gets ${k} less. The total stays the same.`]] : []), 'comp', null, `${a} + ${k} = ${a + k}. ${b} ${MINUS} ${k} = ?`);
  });
  /* count up to subtract (52 − 38: 38 → 40 → 50 → 52). p = 0: within 20 (15 − 8: 8 → 10 → 15). Easy: the first jump. Medium: add the jumps
     shown on a line. Hard: the difference with no line. */
  const gSCountUp = p => SG(() => {
    let a, b, pts;
    if (p === 0) { b = riU(L(7, 6, 5), 9); a = riU(11, L(14, 17, 18)); pts = [b, 10, a]; }
    else if (p === 1) { do { b = riU(L(12, 14, 15), L(48, 68, 79)); } while (b % 10 === 0); a = riU(Math.ceil(b / 10) * 10 + L(1, 5, 11), 99); pts = [b, Math.ceil(b / 10) * 10, tensP(a, 1), a]; }
    else { do { b = riU(L(120, 150, 180), L(450, 650, 780)); } while (b % 100 === 0); a = riU(Math.ceil(b / 100) * 100 + L(1, 11, 101), 999); pts = [b, Math.ceil(b / 100) * 100, tensP(a, 2), a]; }
    pts = pts.filter((v, i) => i === 0 || v !== pts[i - 1]);
    const js = pts.slice(1).map((v, i) => v - pts[i]), k = L(0, 1, pick([1, 2, 2]));
    const line = lbl => jumpLine(pts, pts, lbl);
    if (k === 0) return ST(mis(Q(`${a} ${MINUS} ${b}: count up from ${b}. ${b} → ${pts[1]} is a jump of {_}.`, line(['?', ...js.slice(1).map(j => '+' + j)]), js[0], null, `${b} + ${js[0]} = ${pts[1]}. Then ${js.slice(1).join(' + ')} more to reach ${a}: ${a} ${MINUS} ${b} = ${a - b}.`), [[pts[1], 'added-both', `How far is it from ${b} to ${pts[1]}? Count the jump, not where you land.`]]), 'countUp', null, `${b} + ? = ${pts[1]}`);
    if (k === 1) return ST(mis(Q(`${a} ${MINUS} ${b}: add up the jumps. ${js.join(' + ')} = {_}`, line(js.map(j => '+' + j)), a - b, null, `${js.join(' + ')} = ${a - b}, so ${a} ${MINUS} ${b} = ${a - b}.`), [[a, 'added-both', `${a} is where you land. The answer is how far you jumped.`]]), 'countUp', null, `Add the jumps: ${js.join(' + ')} = ?`);
    return ST(mis(Q(`${a} ${MINUS} ${b} = {_}. Count up from ${b}.`, '', a - b, null, `${pts.join(' → ')}: ${js.join(' + ')} = ${a - b}.`), [[a, 'added-both', 'Count how far you jump from the smaller number to the bigger one.']].concat(misSub(a, b))), 'countUp', null, `${b} → ${pts[1]} → … → ${a}. How far in all?`);
  });
  /* “Which strategy did Mia use?” A worked example built for one strategy; the choices are strategy names.
     Hard (Grade 2 set): “show it two ways”, two children solve the same sum with different strategies. */
  const WHICH = {
    countOn: () => { const s = riU(2, 3), b = riU(6, 9); return [`${s} + ${b}`, `${b} … ${Array.from({ length: s }, (_, i) => b + i + 1).join(', ')}`]; },
    doubles: () => { const a = riU(3, 9); return [`${a} + ${a}`, `${a} + ${a} = ${2 * a}`]; },
    nearDbl: () => { const a = riU(3, 8); return [`${a} + ${a + 1}`, `${a} + ${a} = ${2 * a}, ${2 * a} + 1 = ${2 * a + 1}`]; },
    make10: () => { const a = riU(7, 9), b = riU(11 - a + 1, 9), n = 10 - a; return [`${a} + ${b}`, `${a} + ${n} = 10, 10 + ${b - n} = ${a + b}`]; },
    thinkAdd: () => { const c = riU(11, 17), b = riU(c - 9, 9); return [`${c} ${MINUS} ${b}`, `${b} + ${c - b} = ${c}, so ${c} ${MINUS} ${b} = ${c - b}`]; },
    sub10: () => { const c = riU(12, 17), o = c % 10, b = riU(o + 1, 9); return [`${c} ${MINUS} ${b}`, `${c} ${MINUS} ${o} = 10, 10 ${MINUS} ${b - o} = ${c - b}`]; },
    breakApart: (a, b) => { a = a || riU(2, 6) * 10 + riU(1, 8); if (!b) do { b = riU(12, 99 - a); } while (b % 10 === 0); return [`${a} + ${b}`, `${tensP(a, 1)} + ${tensP(b, 1)} = ${tensP(a, 1) + tensP(b, 1)}, ${a % 10} + ${b % 10} = ${a % 10 + b % 10}, ${tensP(a, 1) + tensP(b, 1)} + ${a % 10 + b % 10} = ${a + b}`]; },
    comp: (a, b) => { a = a || riU(2, 6) * 10 + pick([8, 9]); b = b || riU(13, 99 - a); const k = 10 - a % 10; return [`${a} + ${b}`, `${a + k} + ${b - k} = ${a + b}`]; },
    numLine: (a, b) => { a = a || riU(2, 6) * 10 + riU(1, 8); if (!b) do { b = riU(12, 99 - a); } while (b % 10 === 0); return [`${a} + ${b}`, `${a} → ${a + tensP(b, 1)} → ${a + b} (jump ${tensP(b, 1)}, then ${b % 10})`]; },
    countUp: () => { let b; do { b = riU(14, 68); } while (b % 10 === 0); const a = riU(Math.ceil(b / 10) * 10 + 11, 99), p = [b, Math.ceil(b / 10) * 10, tensP(a, 1), a].filter((v, i, r) => i === 0 || v !== r[i - 1]); return [`${a} ${MINUS} ${b}`, `${p.join(' → ')}: ${p.slice(1).map((v, i) => v - p[i]).join(' + ')} = ${a - b}`]; }
  };
  const gSWhich = set => SG(() => {
    const [P, R] = shuf(NAMES), name = id => STRATS[id].name;
    if (_lv === 3 && set.includes('comp') && rnd() < .5) {
      const a = riU(2, 6) * 10 + pick([8, 9]), b = riU(13, 99 - a), [s1, s2] = shuf(['comp', 'breakApart', 'numLine']).slice(0, 2), e = WHICH[s1](a, b)[0];
      return ST(Q(`${P} and ${R} both found ${e}.<br>${P}: ${WHICH[s1](a, b)[1]}<br>${R}: ${WHICH[s2](a, b)[1]}<br>Which strategy did <b>${R}</b> use?`, '', name(s2), shuf(['comp', 'breakApart', 'numLine', 'countUp'].map(name)), `${R} used ${name(s2)}: ${STRATS[s2].how} ${P} used ${name(s1)}. Both get ${a + b}: there is more than one good way.`), s2, null, `Look at ${R}'s first step. Did ${R} split by tens and ones, jump on a number line, or change a number to end in 0?`);
    }
    const id = pick(set), [e, how] = WHICH[id](), others = shuf(set.filter(x => x !== id)).slice(0, 3);
    return ST(Q(`${P} found ${e} like this:<div class="big2" style="font-size:1.25rem">${how}</div>Which strategy did ${P} use?`, '', name(id), shuf([id, ...others].map(name)), `${name(id)}: ${STRATS[id].how}`), id, null, 'Look at the first step. What did it change or count?');
  });
  /* ---------- topic map ----------
     Grade 1 and Grade 2 follow the Topic titles/order of enVisionMath Common Core (Pearson, 2012),
     as listed in the Internet Archive catalog records. Kindergarten follows the 14-topic list used by the
     enVisionmath Common Core K edition (2.0 titles); the 2012 K record was not available to verify. */
  const T = [];
  const add = (g, id, name, icon, std, learn, demo, gens) => T.push({ g, id, name, icon, std, learn, demo, gens });
  const S2 = ['circle', 'square', 'triangle', 'rectangle', 'hexagon'];

  /* Kindergarten */
  add('K', 'k1', 'Numbers 0 to 5', '🖐️', 'K.CC.A.3, K.CC.B.4–5', ['Count each object one time. The last number you say tells how many.', 'Zero means none.'], () => objs('🍎', 3) + '<div class="big">3</div>', [gCount(0, 5), gFrame(0, 5), gNeighbor(0, 5)]);
  add('K', 'k2', 'Compare Numbers 0 to 5', '⚖️', 'K.CC.C.6–7', ['Match one-to-one to see which group has more or fewer.', 'The bigger number is greater.'], () => `<div class="two"><div class="grp"><b>A</b>${objs('⭐', 5)}</div><div class="grp"><b>B</b>${objs('⭐', 3)}</div></div><p>A has <b>more</b>. B has <b>fewer</b>.</p>`, [gMoreFewer(0, 5), gGreater(5)]);
  add('K', 'k3', 'Numbers 6 to 10', '🔟', 'K.CC.B.4–5', ['Fill a ten frame to count to 10.', '7 is 5 and 2 more.'], () => tenFrame(7) + '<div class="big">7</div>', [gCount(6, 10), gFrame(6, 10), gNeighbor(5, 10)]);
  add('K', 'k4', 'Compare Numbers 0 to 10', '🔍', 'K.CC.C.6–7', ['Compare two groups by matching or counting.', 'The number that comes later when you count is greater.'], () => `<div class="two"><div class="grp"><b>A</b>${objs('🍎', 8)}</div><div class="grp"><b>B</b>${objs('🍎', 6)}</div></div><p>8 is greater than 6.</p>`, [gMoreFewer(0, 10), gGreater(10)]);
  add('K', 'k5', 'Classify and Count Data', '🧺', 'K.MD.B.3', ['Sort objects into groups that are alike.', 'Count how many are in each group.'], () => '<div class="objs mix"><span class="o">🍎</span><span class="o">⭐</span><span class="o">🍎</span><span class="o">⭐</span><span class="o">🍎</span></div><p>3 🍎 and 2 ⭐</p>', [gSort, gSortMost]);
  add('K', 'k6', 'Understand Addition', '➕', 'K.OA.A.1–2', ['Adding means putting groups together.', '2 and 3 more make 5.'], () => `<div class="eqv">${objs('🐥', 2)}<span class="op">+</span>${objs('🐥', 3)}</div><div class="big">2 + 3 = 5</div>`, [gAddPic(5, true), gAddPic(10, true), gStory({ max: 5, k: true, fam: 'add' }), gStory({ max: 10, k: true, fam: 'add' })]);
  add('K', 'k7', 'Understand Subtraction', '➖', 'K.OA.A.1–2', ['Subtracting means taking away.', 'Start with 5. Take away 2. 3 are left.'], () => objs('🍪', 5, 5, 2) + `<div class="big">5 ${MINUS} 2 = 3</div>`, [gSubPic(5, true), gSubPic(10, true), gSubMissing(10), gSubTF(10), gStory({ max: 10, k: true, fam: 'sub' })]);
  add('K', 'k8', 'More Addition and Subtraction', '🤝', 'K.OA.A.3–5', ['Numbers can be broken into parts.', '10 can be 6 and 4. Use a ten frame to see it.'], () => tenFrame(6) + '<div class="big">6 + 4 = 10</div>', [gPartner10(true), gDecompose, gAddPic(10, true), gSubPic(10, true)]);
  add('K', 'k9', 'Count Numbers to 20', '🔢', 'K.CC.A.1, K.CC.B.5', ['After 10 keep counting: 11, 12, 13 …', 'Count on from any number.'], () => objs('🍎', 14, 5) + '<div class="big">14</div>', [gCount(11, 20), gNeighbor(10, 20), gSkip([1], 20, true)]);
  add('K', 'k10', 'Compose and Decompose Numbers 11 to 19', '🧩', 'K.NBT.A.1', ['A teen number is 10 and some more.', '10 and 4 is 14.'], () => `<div class="two">${tenFrame(10)}${tenFrame(4)}</div><div class="big">10 + 4 = 14</div>`, [gTeen, gTeenDecomp, gCount(11, 19), gTeenEq, gTeenTens]);
  add('K', 'k11', 'Count Numbers to 100', '💯', 'K.CC.A.1–2', ['Count by ones, then count by tens: 10, 20, 30…', 'Count on from any number.'], () => '<div class="seq big">10, 20, 30, 40, 50 …</div>', [gSkip([10], 100, true), gSkip([1], 100, true), gNeighbor(10, 99)]);
  add('K', 'k12', 'Identify and Describe Shapes', '🔷', 'K.G.A.1–3', ['Flat shapes: circle, square, triangle, rectangle, hexagon.', 'Solid shapes: cube, sphere, cone, cylinder.'], () => shape('triangle') + shape('cube') + '<p>A triangle has 3 sides.</p>', [gName2D(S2), gName3D, gFlatSolid(S2), gFindShape(S2)]);
  add('K', 'k13', 'Analyze, Compare, and Create Shapes', '🧱', 'K.G.B.4–6', ['Shapes have sides and corners. Count them to tell shapes apart.', 'You can put shapes together to make new shapes.'], () => shape('square') + shape('hexagon') + '<p>A square has 4 sides. A hexagon has 6.</p>', [gSides(['triangle', 'square', 'rectangle', 'hexagon']), gName2D(S2), gName3D]);
  add('K', 'k14', 'Describe and Compare Measurable Attributes', '📏', 'K.MD.A.1–2', ['Line things up at one end to see which is longer.', 'Compare height and weight: taller, shorter, heavier, lighter.'], () => bars2(9, 5) + '<p>A is longer than B.</p>', [gLonger, gAttr]);

  /* Grade 1 — enVisionMath Common Core (2012), Topics 1–16 */
  add('1', 'g1_1', 'Understanding Addition', '➕', '1.OA.A.1, 1.OA.C.5–6', ['Add to join two parts into a whole.', 'Use pictures or count on: 4 + 3 → 5, 6, 7.'], () => `<div class="eqv">${objs('🌸', 4)}<span class="op">+</span>${objs('🌸', 3)}</div><div class="big">4 + 3 = 7</div>`, [gAddPic(10, false, 20), gAddEq(1, 10, 20), gStory({ lo: 2, max: 10, hmax: 20, fam: 'add' }), gCountOn(false)]);
  add('1', 'g1_2', 'Understanding Subtraction', '➖', '1.OA.A.1, 1.OA.C.5–6', ['Subtract to take apart or compare.', 'Count back, or think “what plus ___ makes the total?”'], () => objs('🍓', 8, 5, 3) + `<div class="big">8 ${MINUS} 3 = 5</div>`, [gSubPic(10, false, 20), gSubEq(1, 10, 20), gStory({ lo: 2, max: 10, hmax: 20, fam: 'sub' }), gCountOn(true)]);
  add('1', 'g1_3', 'Five and Ten Relationships', '🖐️', '1.OA.C.6', ['Use five and ten frames to see number partners.', '3 and 2 make 5. 6 and 4 make 10.'], () => tenFrame(6) + '<div class="big">6 + 4 = 10</div>', [gPartner5, gPartner10(false), gFrame(0, 10), gDecompose]);
  add('1', 'g1_4', 'Addition and Subtraction', '👨‍👩‍👧', '1.OA.A.1, 1.OA.B.3–4', ['Addition and subtraction are partners.', '5 + 3 = 8, so 8 − 3 = 5.'], () => '<div class="big">5 + 3 = 8<br>8 ' + MINUS + ' 3 = 5</div>', [gFactFamily(10, 20), gStory({ lo: 2, max: 10, hmax: 20 }), gMissing(10, 20)]);
  add('1', 'g1_5', 'Addition Facts to 20', '🧮', '1.OA.A.2, 1.OA.C.6', ['Doubles: 6 + 6 = 12. Near doubles: 6 + 7 is one more.', 'Make a ten: 9 + 4 → 9 + 1 = 10, then 10 + 3 = 13. With three numbers, look for a ten first.'], () => '<div class="big">8 + 5 → 8 + 2 = 10<br>10 + 3 = 13</div>', [gDoubles, gMake10, gAddEq(2, 20), gStory({ lo: 3, max: 20, fam: 'add' }), gWord3]);
  add('1', 'g1_6', 'Subtraction Facts to 20', '🔻', '1.OA.C.6, 1.OA.D.7–8', ['Think addition: for 13 − 6, think 6 + ? = 13.', 'The equal sign (=) means both sides are the same amount.'], () => '<div class="big">13 ' + MINUS + ' 6 = 7<br>because 6 + 7 = 13</div>', [gSubEq(2, 20), gThinkAdd, gFactFamily(20), gStory({ lo: 3, max: 20, fam: 'sub' }), gTrueFalse(10, 20), gEqSides]);
  add('1', 'g1_7', 'Counting and Number Patterns to 120', '🔢', '1.NBT.A.1', ['Count forward to 120 from any number.', 'Count by 2s, 5s and 10s. 10 more is the next row down on a hundred chart.'], () => '<div class="seq big">5, 10, 15, 20, 25 …</div>', [gSkip([1], 120, true), gSkip([2, 5, 10], 100, true), gNeighbor(90, 119), gMoreLess(10, 100, [1, 10])]);
  add('1', 'g1_8', 'Tens and Ones', '🧱', '1.NBT.B.2', ['A ten is a group of 10 ones.', '3 tens and 4 ones is 34.'], () => baseTen(0, 3, 4) + '<div class="big">34</div>', [gTensOnes]);
  add('1', 'g1_9', 'Comparing and Ordering Numbers to 100', '🐊', '1.NBT.B.3', ['Compare the tens first. If tens match, compare the ones.', 'The symbols < and > open toward the bigger number.'], () => '<div class="big">47 &lt; 52</div><p>4 tens is less than 5 tens.</p>', [gCompareNum(10, 99), gOrder3(10, 99), gCompareNum(10, 99)]);
  add('1', 'g1_10', 'Adding with Tens and Ones', '🔟', '1.NBT.C.4–5', ['Add tens to tens and ones to ones.', '10 more changes only the tens digit.'], () => '<div class="big">30 + 20 = 50<br>34 + 10 = 44</div>', [gAddTens1, gAddOnes2d, gTensModel(false), gMoreLess(10, 80, [10], 'more')]);
  add('1', 'g1_11', 'Subtracting with Tens and Ones', '🔻', '1.NBT.C.5–6', ['Subtract tens like ones: 5 tens − 2 tens = 3 tens.', '10 less changes only the tens digit.'], () => '<div class="big">50 ' + MINUS + ' 20 = 30<br>56 ' + MINUS + ' 20 = 36</div>', [gSubTens, gTensModel(true), gSubOnes2d, gMoreLess(20, 90, [10], 'less')]);
  add('1', 'g1_12', 'Length', '📐', '1.MD.A.1–2', ['Line up units end to end with no gaps.', 'Count how many units long an object is.'], () => unitBar(5, '📎') + '<p>5 paper clips long</p>', [gUnits, gLonger]);
  add('1', 'g1_13', 'Time', '🕒', '1.MD.B.3', ['The short hand shows the hour. The long hand shows the minutes.', 'Long hand on 12 = o’clock. On 6 = half past.'], () => clock(3, 0) + clock(3, 30), [gClock('hour'), gClock('half')]);
  add('1', 'g1_14', 'Using Data to Answer Questions', '📊', '1.MD.C.4', ['Tally marks count by fives.', 'Read a picture graph or bar graph to answer questions.'], () => tally(7) + '<p>7</p>', [gTally, gGraph('pic'), gGraph('bar')]);
  add('1', 'g1_15', 'Geometry', '🔷', '1.G.A.1–2', ['Shapes have sides (straight edges) and corners.', 'Flat shapes: circle, square, rectangle, triangle, hexagon. Solid shapes: cube, cone, cylinder, sphere.'], () => shape('hexagon') + shape('cylinder') + '<p>A hexagon has 6 sides.</p>', [gName2D(S2.concat(['trapezoid'])), gName3D, gSides(['triangle', 'square', 'rectangle', 'hexagon', 'trapezoid'])]);
  add('1', 'g1_16', 'Fractions of Shapes', '🍕', '1.G.A.3', ['Halves are 2 equal parts. Fourths are 4 equal parts.', 'Equal parts are the same size.'], () => fraction(2, 1, 'circle') + fraction(4, 1, 'circle') + '<p>one half &nbsp; one fourth</p>', [gFracName([2, 4]), gFracName([2]), gFracName([4])]);

  /* Grade 2 — enVisionMath Common Core (2012), Topics 1–16 */
  add('2', 'g2_1', 'Understanding Addition and Subtraction', '🔄', '2.OA.A.1, 2.OA.B.2', ['Read the story. Ask: am I joining, taking away, or comparing?', 'Addition and subtraction are partners: 7 + 8 = 15, so 15 − 8 = 7. The = sign means both sides are worth the same.'], () => '<div class="big">Mia has 24. Leo has 15.<br>24 ' + MINUS + ' 15 = 9</div>', [gStory({ lo: 3, max: 20 }), gStory({ lo: 11, max: 99, hmax: 99 }), gStory2(99), gMissing(20), gFactFamily(20), gTrueFalse(20), gEqSides]);
  add('2', 'g2_2', 'Addition Strategies', '⚡', '2.OA.B.2', ['Doubles: 7 + 7 = 14. Near doubles: 7 + 8 is one more.', 'Make a ten: 8 + 5 → 8 + 2 = 10, then 10 + 3 = 13.'], () => '<div class="big">8 + 5 → 8 + 2 = 10<br>10 + 3 = 13</div>', [gDoubles, gMake10, gAddEq(2, 20)]);
  add('2', 'g2_3', 'Subtraction Strategies', '🧠', '2.OA.B.2', ['Think addition: for 15 − 8, think 8 + ? = 15.', 'Count up or back to find the difference.'], () => '<div class="big">15 ' + MINUS + ' 8 = 7<br>because 8 + 7 = 15</div>', [gThinkAdd, gSubEq(2, 20), gFactFamily(20)]);
  add('2', 'g2_4', 'Working with Equal Groups', '🔲', '2.OA.C.3–4', ['Even numbers make pairs with none left over.', 'An array has equal rows. Add each row: 3 + 3 + 3 = 9.'], () => array(3, 3) + '<div class="big">3 + 3 + 3 = 9</div>', [gEvenOdd(20), gArray, gEvenOdd(98)]);
  add('2', 'g2_5', 'Place Value to 100', '🧱', '2.NBT.A.1–2', ['10 ones make 1 ten.', 'Count by 5s and 10s to 100.'], () => baseTen(0, 4, 7) + '<div class="big">47</div>', [gTensOnes, gSkip([5, 10], 100, true), gMoreLess(10, 89, [10])]);
  add('2', 'g2_6', 'Mental Addition', '💭', '2.NBT.B.5, 2.NBT.B.8', ['Add tens in your head: 30 + 20 = 50.', '10 more changes only the tens digit.'], () => '<div class="big">34 + 10 = 44<br>34 + 20 = 54</div>', [gAddTens1, gMoreLess(10, 89, [10], 'more'), gAddEq(10, 60)]);
  add('2', 'g2_7', 'Mental Subtraction', '💭', '2.NBT.B.5, 2.NBT.B.8', ['Subtract tens in your head: 70 − 30 = 40.', '10 less changes only the tens digit.'], () => '<div class="big">56 ' + MINUS + ' 10 = 46<br>56 ' + MINUS + ' 20 = 36</div>', [gSubTens, gMoreLess(20, 99, [10], 'less'), gSubEq(10, 60)]);
  add('2', 'g2_8', 'Adding Two-Digit Numbers', '➕', '2.NBT.B.5–6', ['Add tens, add ones. If ones make 10 or more, regroup.', '38 + 27: 8 + 7 = 15 → 1 ten and 5 ones. Adding 3 or 4 numbers? Add two at a time, or look for tens.'], () => '<div class="big">38 + 27 = 65</div>', [gAdd2d(true), gAddMany, gMissAdd2d(), gAdd2d(false), gStory({ lo: 11, max: 99, mmax: 80, fam: 'add' }), gStory2(99)]);
  add('2', 'g2_9', 'Subtracting Two-Digit Numbers', '➖', '2.NBT.B.5, 2.NBT.B.9', ['Subtract tens, subtract ones.', 'Not enough ones? Trade 1 ten for 10 ones. Check by adding: 34 + 28 = 62.'], () => '<div class="big">62 ' + MINUS + ' 28 = 34</div>', [gSub2d(true), gSubZero(2), gCheckSub(), gMissAdd2d(), gSub2d(false), gStory({ lo: 11, max: 99, mmax: 80, fam: 'sub' }), gStory2(99)]);
  add('2', 'g2_10', 'Place Value to 1,000', '🏗️', '2.NBT.A.1–4, 2.NBT.B.8', ['100 ones = 1 hundred. 10 tens = 1 hundred.', '3 hundreds, 4 tens, 2 ones is 342. Compare hundreds first.'], () => baseTen(3, 4, 2) + '<div class="big">342</div>', [gPV3, gCompareNum(100, 999), gOrder3(), gSkip([5, 10, 100], 1000, true), gMoreLess(100, 800, [10, 100])]);
  add('2', 'g2_11', 'Three-Digit Addition and Subtraction', '🏔️', '2.NBT.B.7, 2.NBT.B.9', ['Add and subtract by place value: hundreds with hundreds, tens with tens.', 'Use mental math and drawings.'], () => '<div class="big">300 + 400 = 700</div>', [gAdd3, gSub3, gSubZero(3), gMissAdd2d(999)]);
  add('2', 'g2_12', 'Geometry', '🔺', '2.G.A.1–3', ['A quadrilateral has 4 sides. A pentagon has 5. A hexagon has 6.', 'Halves, thirds and fourths are equal shares.'], () => fraction(3, 1, 'circle') + shape('pentagon'), [gShapes2, gSides(['triangle', 'square', 'pentagon', 'hexagon']), gFracName([2, 3, 4])]);
  add('2', 'g2_13', 'Counting Money', '🪙', '2.MD.C.8', ['Penny 1¢, nickel 5¢, dime 10¢, quarter 25¢.', 'Count the biggest coins first.'], () => coins(['Q', 'D', 'N', 'P']) + '<p>25, 35, 40, 41 → 41¢</p>', [gCoins]);
  add('2', 'g2_14', 'Money', '💵', '2.MD.C.8', ['100 cents make 1 dollar.', 'Count by 5s, 10s and 25s to find the value of coins.'], () => coins(['D', 'D', 'D', 'N']) + '<p>10, 20, 30, 35 → 35¢</p>', [gMoney2, gCoins]);
  add('2', 'g2_15', 'Measuring Length', '📏', '2.MD.A.1–4, 2.MD.B.5–6', ['Line the object up with 0. Read the number at its end.', 'Inches, feet, centimeters and meters are units of length. A number line is like a ruler: equal jumps for equal amounts.'], () => ruler(6, 'in') + '<p>6 inches</p>', [gRuler, gUnitPick, gMeasureDiff, gMeasureWord, gNumLine2]);
  add('2', 'g2_16', 'Time, Graphs, and Data', '⏰', '2.MD.C.7, 2.MD.D.9–10', ['Count by 5s around the clock for minutes. a.m. is morning; p.m. is afternoon and night.', 'Read each bar or picture row. To compare, subtract. A line plot puts one ✕ above the number line for each thing measured.'], () => clock(4, 25) + '<p>4:25</p>', [gClock('five'), gAmPm, gGraph('bar'), gGraph('pic'), gLinePlotM]);

  /* MPA-44: topics whose standard caps the numbers (K.OA within 10, K.CC to 20 and 100, 1.OA.C.6 make ten, 1.NBT.C within 100) cannot reach further at Hard;
     their Hard is harder by structure instead (both parts big, missing parts, no counters). The audit reads cap. */
  Object.entries({ k6: 10, k7: 10, k8: 10, k9: 20, k11: 100, g1_3: 10, g1_10: 100, g1_11: 100 }).forEach(([id, c]) => { const t = T.find(x => x.id === id); if (t) t.cap = c; });

  /* MPA-48: word problems in every K-2 operations topic and the G2 money and measurement topics. Story generators are
     appended to the topic and listed in topic.w; makeSet reserves 3 of every 10 slots of a topic for them (slots 2, 5, 8). */
  gWord3.word = gMeasureWord.word = gMeasureDiff.word = gStoryGroups.word = gStoryMoney.word = gStory3.word = true;
  Object.entries({
    k8: [gStory({ max: 10, mmax: 8, k: true })], k10: [gStoryPV('teen')],
    g1_3: [gStory({ max: 10, types: ['ptA', 'ptT', 'addC', 'takeC'] })], g1_7: [gStoryCount(120)], g1_8: [gStoryPV(10)], g1_9: [gStoryCmp(10, 99)],
    g1_10: [gStoryTens(false)], g1_11: [gStoryTens(true)],
    g2_2: [gStory({ lo: 3, max: 20, fam: 'add' })], g2_3: [gStory({ lo: 3, max: 20, fam: 'sub' })], g2_4: [gStoryGroups], g2_5: [gStoryPV(10)],
    g2_6: [gStoryTens(false, 99, 899)], g2_7: [gStoryTens(true, 99, 999)], g2_10: [gStoryPV(100), gStoryCmp(100, 999)], g2_11: [gStory3],
    g2_13: [gStoryMoney], g2_14: [gStoryMoney]
  }).forEach(([id, gs]) => { const t = T.find(x => x.id === id); if (t) t.gens = t.gens.concat(gs); });
  /* MPA-46: named strategies. topic.st lists the strategy Learn cards shown on the lesson page; the strategy generators are
     appended to the topic and listed in topic.s, and makeSet keeps slots 3 and 8 of every 10 of a topic for them. */
  const G1ADD = ['countOn', 'doubles', 'nearDbl', 'make10'], G1SUB = ['thinkAdd', 'sub10', 'make10', 'nearDbl'], G2SET = ['breakApart', 'comp', 'countUp', 'numLine', 'make10'];
  Object.entries({
    g1_1: [['countOn', 'order'], [gSCountOn, gSOrder]],
    g1_5: [['doubles', 'nearDbl', 'make10', 'three', 'order'], [gSNearDbl, gSMake10, gSThree, gSWhich(G1ADD)]],
    g1_6: [['thinkAdd', 'sub10'], [gSThinkAdd, gSSub10, gSWhich(G1SUB)]],
    g1_7: [['chart'], [gSChart]], g1_10: [['chart', 'numLine'], [gSChart]], g1_11: [['chart'], [gSChart]],
    g2_2: [['doubles', 'nearDbl', 'make10', 'three'], [gSNearDbl, gSMake10, gSThree, gSWhich(G1ADD)]],
    g2_3: [['thinkAdd', 'sub10', 'countUp'], [gSThinkAdd, gSSub10, gSCountUp(0)]],
    g2_6: [['numLine', 'breakApart', 'comp'], [gSOpenLine(false), gSBreak(1), gSComp(false, 1)]],
    g2_7: [['numLine', 'countUp', 'comp'], [gSOpenLine(true), gSCountUp(1), gSComp(true, 1)]],
    g2_8: [['breakApart', 'comp', 'numLine'], [gSBreak(1), gSComp(false, 1), gSOpenLine(false), gSWhich(G2SET)]],
    g2_9: [['countUp', 'comp', 'numLine'], [gSCountUp(1), gSComp(true, 1), gSOpenLine(true), gSWhich(G2SET)]]
  }).forEach(([id, [st, gs]]) => { const t = T.find(x => x.id === id); if (t) { t.st = st; t.gens = t.gens.concat(gs); } });
  /* word (topic.w) and strategy (topic.s) generator lists; curriculum35.js calls this again for Grades 3-5 */
  const tagTopics = () => T.forEach(t => { const w = t.gens.filter(f => f.word), s = t.gens.filter(f => f.strat); if (w.length) t.w = w; if (s.length) t.s = s; });
  tagTopics();

  const GRADES = [
    { id: 'K', name: 'Kindergarten', short: 'K', color: '#b94d4d', emoji: '🌱' },
    { id: '1', name: 'Grade 1', short: '1', color: '#0c7b71', emoji: '🚀' },
    { id: '2', name: 'Grade 2', short: '2', color: '#7255eb', emoji: '🌟' }
  ];

  /* ---------- question set builders ---------- */
  /* MPA-45: questions are de-duplicated by the math behind them, not by their HTML.
     factKeys(q) gives short hashed keys; two questions that share any key count as the same fact:
       shape  prompt text (HTML stripped) + answer + picture, where each distinct emoji is renamed a, b, c… in order of
              first appearance and a + b / a × b are written smallest first. So 9 + 1 drawn with apples or stars is one
              fact, and so are 3 + 7 and 7 + 3; two different rectangles under "Find the area." are not.
       nums   the numbers in the prompt (sorted) + the answer, when the prompt has 2 or more numbers. So the same fact as an
              equation, a missing-part question or a story ("Mia has 9 … gets 1 more") also counts once.
     makeSet then also caps repeated answers (at most 2 in 10) and, given a learner's recent keys, prefers facts they have
     not just seen. Each rule is relaxed only when the topic cannot satisfy it (tiny answer space or fact pool). */
  const EMO = /\p{Extended_Pictographic}(\u{FE0F}|\u{200D}\p{Extended_Pictographic})*/gu;
  const plainText = s => String(s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  function factKeys(q) {
    const t = plainText(q.t).replace(/(\d[\d,]*) ([+×]) (\d[\d,]*)/g, (m, a, op, b) => {
      const x = +a.replace(/,/g, ''), y = +b.replace(/,/g, ''); return x <= y ? m : `${b} ${op} ${a}`; });
    const ids = new Map(), ren = e => { if (!ids.has(e)) ids.set(e, String.fromCharCode(97 + ids.size)); return ids.get(e); };
    /* picture-choice questions (MPA-40, q.cv): the answer is a shuffled label, so the same question with the pictures in
       another order must still count as the same fact */
    const pic = String(q.v || '').replace(EMO, ren), ans = q.cv ? '#pic' : String(q.a).replace(EMO, e => ids.get(e) || e);
    const keys = ['s' + hash(t + '=>' + ans + '|' + pic)];
    const ns = (plainText(q.t).match(/\d[\d,]*\.?\d*/g) || []).map(x => x.replace(/,/g, ''));
    if (ns.length >= 2) keys.push('n' + hash(ns.sort().join(',') + '=>' + (q.cv ? ans : mkey(q.a))));
    return keys;
  }
  const ansCap = n => Math.max(2, Math.ceil(n / 5));
  /* Easy: drop one distractor from 4+ choices (the numerically closest one when choices are numbers). */
  function easier(q) {
    if (_lv !== 1 || !q.c || q.c.length < 4) return q;
    const val = c => Number(String(c).replace(/,/g, '')), numeric = q.c.every(c => String(c).trim() !== '' && !isNaN(val(c)));
    let drop;
    if (numeric) { const a = val(q.a); drop = q.c.filter(c => c !== q.a).sort((x, y) => Math.abs(val(x) - a) - Math.abs(val(y) - a))[0]; }
    else drop = pickSkew(q.c.filter(c => c !== q.a));
    /* keep misconception distractors (MPA-43) when a plain one can go instead */
    if (q.m && q.m[mkey(drop)]) { const plain = q.c.filter(c => c !== q.a && !q.m[mkey(c)]); if (plain.length) drop = numeric ? plain.sort((x, y) => Math.abs(val(x) - val(q.a)) - Math.abs(val(y) - val(q.a)))[0] : plain[0]; }
    q.c = q.c.filter(c => c !== drop);
    return q;
  }

  /* level: 1 easy, 2 medium (default), 3 hard, 4 = ramp from easy to hard across the set.
     avoid (optional): a Set of fact keys the learner saw recently; those facts are skipped while fresh ones are easy to find.
     Per slot the rules relax in steps: first everything (new fact, answer cap, not recently seen), then without the recent
     list, then without the answer cap, and only as a last resort a repeated fact (a topic with fewer facts than questions). */
  function makeSet(topicIds, n, sd, level, avoid) {
    seed(sd);
    const ts = topicIds.map(id => T.find(t => t.id === id)).filter(Boolean);
    const out = [], seen = new Set(), ansN = {}, cap = ansCap(n);
    try {
      for (let tries = 0, total = 0; out.length < n && total < n * 400; tries++, total++) {
        _lv = level === 4 ? (out.length < n / 3 ? 1 : out.length < 2 * n / 3 ? 2 : 3) : (level || 2);
        const t = ts[out.length % ts.length], gens = t.gens, k = Math.floor(out.length / ts.length), gi = k % gens.length;
        /* MPA-48: slots 2, 5, 8 … of each topic are word problems when the topic has story generators (≥ 25% of a round) */
        /* MPA-46: slots 3, 8 … are strategy questions when the topic has strategy generators (topic.s) */
        /* MPA-40: slot 6 of every 10 is an activity-style question (match the model, spot the mistake, two ways) when the topic has them (topic.a) */
        /* MPA-21: slot 5 of every 10 is a hands-on question (drag to order or sort, number-line placement, build a number) when the topic has them (topic.i) */
        const plain = gens.filter(f => !(t.w && f.word) && !(t.s && f.strat) && !(t.a && f.act) && !(t.i && f.ia)), pg = plain.length ? plain : gens;
        const fn = t.w && k % 3 === 1 && tries < 160 ? pickSkew(t.w) : t.s && k % 5 === 3 && tries < 160 ? pickSkew(t.s) : t.a && k % 10 === 6 && tries < 160 ? pickSkew(t.a) : t.i && k % 10 === 5 && tries < 160 ? pickSkew(t.i) : rnd() < .6 ? pg[k % pg.length] : pickSkew(pg), q = autoHint(easier(fn()));
        const ks = factKeys(q), a = mkey(q.a);
        const fresh = !ks.some(k => seen.has(k)), okAns = (ansN[a] || 0) < cap, notRecent = !avoid || !ks.some(k => avoid.has(k));
        const ok = tries < 60 ? fresh && okAns && notRecent : tries < 120 ? fresh && okAns : tries < 200 ? fresh : true;
        if (!ok) continue;
        ks.forEach(k => seen.add(k)); ansN[a] = (ansN[a] || 0) + 1;
        /* gen = which generator (question type) of the topic made it; used by spaced review. fk = fact keys (history, adaptive pools) */
        q.topic = t.id; q.lv = _lv; q.gen = gens.indexOf(fn); q.fk = ks; if (fn.word) q.w = true; out.push(q); tries = -1;
      }
    } finally { _lv = 2; }
    return out;
  }
  /* one fresh question of a given topic and question type (generator index) at a level; used by spaced review.
     avoid (optional): fact keys already used in this review round, so two items of the same type do not show the same fact */
  function makeOne(topicId, gen, sd, level, avoid) {
    seed(sd);
    const t = T.find(x => x.id === topicId); if (!t) return null;
    const gi = gen >= 0 && gen < t.gens.length ? gen : 0;
    _lv = level || 2;
    try {
      let q; for (let i = 0; i < 30; i++) { q = autoHint(easier(t.gens[gi]())); q.fk = factKeys(q); if (!avoid || !q.fk.some(k => avoid.has(k))) break; }
      q.topic = t.id; q.lv = _lv; q.gen = gi; if (t.gens[gi].word) q.w = true; return q;
    } finally { _lv = 2; }
  }

  /* helpers exported for curriculum35.js (Grades 3-5) */
  const _h = { numLine, tenFrame2, alt, plural, hint, hp, hMany, autoHint, barModel, openLine, hAdd, hSub, hMiss, L, rl, band, lpick, rival, pair, diff, riU, mis, misAdd, misSub, symWhy, mkey, ri, pick, pickSkew, shuf, rnd, nChoices, wChoices, Q, S, MINUS, EM, NAMES, THINGS, objs, bars2, fraction, shape, clock, array, tenFrame, baseTen, coins, tally, barGraph, pictureGraph, ruler };
  const _g = { gStory, W, SG, gSBreak, gSComp, gSCountUp, tagTopics, gPV3, gAdd3, gSub3, gArray, gCompareNum, gOrder3, gClock, gShapes2, gGraph, gSides, gWord, gSkip, gMoreLess, gName2D, gFracName, gAddEq, gSubEq };
  root.MP = { T, GRADES, MIS, STORY_TYPES, STRATS, mkey, factKeys, makeSet, makeOne, seed, rnd, ri, riU, pick, shuf, lv, skews: () => _skews, MINUS, _h, _g };
  if (typeof module !== 'undefined') module.exports = root.MP;
})(typeof window !== 'undefined' ? window : globalThis);
