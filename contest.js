/* MathPath Contest Prep: original practice problems in the style of Math Kangaroo (multiple choice, 3/4/5-point tiers)
   and MOEMS-style Olympiad contests (5 numeric-answer problems). Nothing here is copied from any contest.
   Every generator builds the problem from a known solution, then re-solves it a second way (brute force) and
   checks that the two agree when MP.debug is on (the test suite turns it on).
   MPA-27: every question has a three-step hint ladder (nudge, strategy, full solution) and its solution names the strategy
   it uses (draw a picture, work backwards, make a list, …). New families: truth-tellers and liars, knights and knaves,
   cryptarithms (letter sums), paper folding, counting triangles in a figure, and two-step word problems. */
(function (root) {
  'use strict';
  const MP = root.MP, H = MP._h, T = MP.T;
  const { ri, pickSkew: pick, shuf, rnd, Q, S, MINUS, NAMES } = H;
  const riU = MP.riU, L = () => MP.lv();
  const X = '×';
  const chk = (a, b, m) => { if (a !== b && MP.debug) throw new Error('CHECK ' + m + ': ' + a + ' vs ' + b); };
  const add = (g, id, name, icon, std, learn, demo, gens) => T.push({ g, id, name, icon, std, learn, demo, gens });
  const by = (p, a, b, c, d) => [a, b, c, d === undefined ? c : d][p - 1];       /* value by profile 1..4 */
  const NM = n => shuf(NAMES).slice(0, n);
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  /* ---------- answer formatting: the same problem can be multiple choice (Kangaroo) or typed (Olympiad) ---------- */
  let FMT = 'mc';
  const isNum = () => FMT === 'num';
  function finish(r) {
    const isText = typeof r.a === 'string' && isNaN(Number(r.a));
    const e = r.e || '';
    if (isText) {
      let ch = r.ch.slice(); if (!ch.includes(r.a)) ch.push(r.a);
      return Q(r.t, r.v, r.a, shuf(ch), e);
    }
    const a = Number(r.a);
    if (FMT === 'num') return Q(r.t, r.v, a, null, e);
    /* r.max (optional): no choice above it, e.g. 9 for "What digit is A?" (fewer than 5 choices if the range is small) */
    const ok = x => x >= 0 && (r.max === undefined || x <= r.max), set = [a];
    /* MPA-43: the typical wrong answers (r.m) are offered first, so the mistake a child is likely to make is one of the choices */
    const tags = [...new Set(tagVals(r).filter(x => ok(x) && x !== a))]; tags.forEach(x => set.push(x));
    (r.w || []).forEach(x => { x = Math.round(x); if (ok(x) && !set.includes(x)) set.push(x); });
    let g = 0;
    while (set.length < 5 && g++ < 200) { const c = a + (rnd() < .5 ? -1 : 1) * riU(1, Math.max(3, Math.min(12, Math.round(a / 4)))); if (ok(c) && !set.includes(c)) set.push(c); }
    for (let k = 1; set.length < 5 && k < 60; k++) if (ok(a + k) && !set.includes(a + k)) set.push(a + k);
    for (let k = 1; set.length < 5 && k < 60; k++) if (ok(a - k) && !set.includes(a - k)) set.push(a - k);
    const keep = [a, ...tags, ...shuf(set.filter(x => x !== a && !tags.includes(x))).slice(0, 4 - tags.length)].sort((x, y) => x - y);
    return Q(r.t, r.v, a, keep, e);
  }
  /* ---------- MPA-27: named problem-solving strategies and the three-step hint ladder ----------
     Every practice question carries q.cl = [nudge, strategy, full solution] and q.sn (the key of the strategy its solution
     uses). Each generator has a default strategy and nudge in META (set after the generators); one problem can override them
     with r.s / r.n. The solution text (q.e) starts with the strategy name, so feedback, mock review and printed keys show it. */
  const STRAT = {
    pattern: { n: 'Look for a pattern', ic: '🔁', how: 'Write the first few numbers or figures in a row and look at what changes each time.' },
    picture: { n: 'Draw a picture', ic: '✏️', how: 'Make a quick sketch with every fact on it, then read the answer from your drawing.' },
    list: { n: 'Make a list', ic: '📋', how: 'List or count the possibilities in a fixed order, so you miss none and count none twice.' },
    table: { n: 'Make a table', ic: '🔲', how: 'Put the names down the side and the choices across the top, then cross out every box a clue rules out.' },
    back: { n: 'Work backwards', ic: '↩️', how: 'Start from the end and undo each step in the opposite order.' },
    guess: { n: 'Guess and check', ic: '🎯', how: 'Try a value, check it against every fact, then change your guess in the right direction.' },
    sentence: { n: 'Write a number sentence', ic: '🔢', how: 'Turn the words into a number sentence, one step at a time, then work it out.' },
    simpler: { n: 'Solve a simpler problem', ic: '🔍', how: 'Try the same problem with small numbers first, find the rule, then use it for the big numbers.' },
    cases: { n: 'Try each case', ic: '🧪', how: 'Suppose one possibility is true, follow what it means, and throw it out if something does not fit.' },
    act: { n: 'Act it out', ic: '✋', how: 'Do it for real (fold the paper, move the pieces), or picture each move one at a time.' }
  };
  const META = new Map();
  function ladder(q, r, m) {
    const k = STRAT[r.s] ? r.s : STRAT[m.s] ? m.s : 'sentence', s = STRAT[k];
    q.sn = k;
    q.e = `<b>${s.ic} Strategy: ${s.n}.</b> ${q.e}`;
    q.cl = [r.n || m.n || s.how, `<b>${s.ic} ${s.n}.</b> ${s.how}`, q.e];
    return q;
  }
  /* ---------- MPA-43: misconception-aware distractors ----------
     A generator may return m: [[wrongValue, id, message], …] for the typical mistakes on that problem (counting posts as gaps,
     doing the steps forward when working backwards, halving when the parts are not equal, …). finish() keeps those values
     among the choices, and tagMis() tags them on the question (q.m, as MP.mis does for the grade-level topics), so practice
     feedback, the mock-contest review and the Grown-ups "Common mix-ups" table name the mistake. Ids are in MP.MIS.
     Only whole-number answers are tagged, at most 3 per problem. */
  const tagVals = r => (typeof r.a === 'string' && isNaN(Number(r.a))) || !r.m ? [] : r.m.map(x => x[0]).filter(Number.isInteger).slice(0, 3);
  function tagMis(q, r) {
    const v = tagVals(r); if (!v.length) return q;
    return H.mis(q, r.m.filter(x => v.includes(x[0])));
  }
  const mk = (fmt, core, m) => () => { FMT = fmt; const r = core(); return ladder(tagMis(finish(r), r), r, m || {}); };

  /* ---------- visuals ---------- */
  const COL = '#4f5bd5';
  const ln = (x1, y1, x2, y2, c, w) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c || COL}" stroke-width="${w || 4}" stroke-linecap="round"/>`;
  const tx = (x, y, t, s, f) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s || 14}" font-weight="800" fill="${f || '#1f2544'}">${t}</text>`;

  /* chains of matchstick squares or triangles; returns {svg, count} where count comes from counting distinct sticks */
  function chain(kind, figs) {
    let x0 = 6, inner = '', counts = [];
    const u = 22, half = 16, hh = 26;
    figs.forEach(n => {
      const edges = new Set(); let w;
      if (kind === 'sq') {
        for (let j = 0; j < n; j++) { edges.add(`h${j},0`); edges.add(`h${j},1`); }
        for (let j = 0; j <= n; j++) edges.add(`v${j}`);
        edges.forEach(k => {
          if (k[0] === 'h') { const [j, y] = k.slice(1).split(',').map(Number); inner += ln(x0 + j * u, 18 + y * u, x0 + (j + 1) * u, 18 + y * u); }
          else { const j = +k.slice(1); inner += ln(x0 + j * u, 18, x0 + j * u, 18 + u); }
        });
        w = n * u;
      } else {
        const pt = k => [x0 + k * half, 18 + (k % 2 ? hh : 0)];
        for (let j = 0; j < n; j++) { edges.add(`${j}-${j + 1}`); edges.add(`${j + 1}-${j + 2}`); edges.add(`${j}-${j + 2}`); }
        edges.forEach(k => { const [a, b] = k.split('-').map(Number), p = pt(a), q = pt(b); inner += ln(p[0], p[1], q[0], q[1]); });
        w = (n + 1) * half;
      }
      counts.push(edges.size);
      inner += tx(x0 + w / 2, 12, 'Figure ' + (counts.length), 12, '#5d6590');
      x0 += w + 26;
    });
    return { svg: S(Math.max(x0, 120), 70, inner, '', 'Matchstick figures: ' + figs.map((n, i) => `Figure ${i + 1} is a row of ${n} ${kind === 'sq' ? 'square' : 'triangle'}${n > 1 ? 's' : ''} made of ${counts[i]} sticks`).join('; ')), counts };
  }

  /* ---------- generators ---------- */

  /* number sequences */
  const gSeq = p => () => {
    const kinds = by(p, ['add', 'add', 'sub', 'dbl'], ['add', 'sub', 'mul', 'grow', 'alt'], ['add', 'mul', 'grow', 'alt', 'sq'], ['grow', 'alt', 'sq', 'mul', 'add']);
    const kind = pick(kinds); let t = [], rule = '';
    const N = 12;
    if (kind === 'add') { const d = ri(2, by(p, 5, 9, 15, 25)), a = ri(1, by(p, 10, 30, 60, 100)); for (let i = 0; i < N; i++) t.push(a + i * d); rule = `add ${d} each time`; }
    else if (kind === 'sub') { const d = ri(2, by(p, 4, 8, 12, 20)), a = d * (N + 1) + ri(0, 15); for (let i = 0; i < N; i++) t.push(a - i * d); rule = `subtract ${d} each time`; }
    else if (kind === 'dbl' || kind === 'mul') { const r = kind === 'dbl' ? 2 : ri(2, p >= 3 ? 3 : 2), a = ri(1, 4); for (let i = 0; i < N; i++) t.push(a * Math.pow(r, i)); rule = `multiply by ${r} each time`; }
    else if (kind === 'grow') { const d = ri(1, 3), e = ri(1, 3), a = ri(0, 6); t = [a]; for (let i = 0; i < N - 1; i++) t.push(t[i] + d + i * e); rule = `the gaps grow: +${d}, +${d + e}, +${d + 2 * e}, …`; }
    else if (kind === 'alt') { const a = ri(1, by(p, 5, 10, 20, 30)), b = ri(2, 9), c = ri(1, b - 1); t = [a]; for (let i = 0; i < N - 1; i++) t.push(t[i] + (i % 2 ? -c : b)); rule = `add ${b}, then subtract ${c}, again and again`; }
    else { const c = ri(0, 5); for (let i = 1; i <= N; i++) t.push(i * i + c); rule = `square numbers${c ? ' plus ' + c : ''}`; }
    const shown = kind === 'dbl' || kind === 'mul' ? 4 : 5;
    const far = !(p === 1 && L() < 3) && (p > 1 || L() === 3) && kind !== 'mul' && kind !== 'dbl';
    let idx = shown + 1;
    if (far) idx = shown + ri(2, by(p, 3, 4, 6, 7));
    if (kind === 'mul' || kind === 'dbl') idx = shown + ri(1, 3);
    const a = t[idx - 1];
    const seq = t.slice(0, shown).join(', ');
    const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
    const prompt = idx === shown + 1 ? `What number comes next?<div class="seq">${seq}, …</div>` : `A pattern starts like this:<div class="seq">${seq}, …</div>What is the ${ord(idx)} number in the pattern?`;
    return { t: prompt, a, w: [t[idx - 2], t[idx], a + 1, a - 1, t[idx - 1] + (t[1] - t[0])], m: idx > shown + 1 ? [[t[shown], 'next-not-nth', `${t[shown]} is the next number. The question asks for the ${ord(idx)} number, so keep going along the pattern.`]] : [], e: `The rule is: ${rule}. Keep going: ${t.slice(0, idx).join(', ')}. So the ${ord(idx)} number is ${a}.` };
  };

  /* repeating patterns of symbols */
  const gRepeat = p => () => {
    const pool = shuf(['🔴', '🔵', '🟢', '🟡', '⭐', '🔺', '🟣', '🟠']).slice(0, 5);
    const len = ri(2, by(p, 3, 4, 5, 5)), k = Math.min(len, ri(2, 3)), pat = []; for (let i = 0; i < len; i++) pat.push(pool[i < k ? i : ri(0, k - 1)]);
    pat[0] = pool[0]; pat[len - 1] = pool[1];
    const show = len * 2 + ri(0, len - 1), shownArr = []; for (let i = 0; i < show; i++) shownArr.push(pat[i % len]);
    const vis = `<div class="seq" style="font-size:1.7rem;letter-spacing:3px">${shownArr.join(' ')} …</div>`;
    if (!isNum() && rnd() < .55) {
      const n = show + ri(by(p, 3, 8, 20, 30), by(p, 9, 30, 70, 90)), a = pat[(n - 1) % len], used = [...new Set(pat)];
      const ch = used.slice(); for (const x of pool) if (ch.length < 4 && !ch.includes(x)) ch.push(x);
      return { t: `The pattern repeats forever. Which shape is number ${n}?`, v: vis, a, ch, e: `The pattern repeats every ${len} shapes. ${n} ÷ ${len} leaves a remainder of ${n % len}${n % len ? '' : ' (so it is the last shape of the group)'}, so shape ${n} matches shape ${n % len || len} of the group: ${a}.` };
    }
    const sym = pat[ri(0, len - 1)], N = len * ri(2, by(p, 3, 6, 9, 12)) + ri(0, len - 1);
    let a = 0; for (let i = 0; i < N; i++) if (pat[i % len] === sym) a++;
    const per = pat.filter(x => x === sym).length;
    return { t: `The pattern repeats forever. How many ${sym} are there in the first ${N} shapes?`, v: vis, a, w: [a + per, a - per, a + 1, a - 1, Math.round(N / len)], e: `Each group of ${len} has ${per} ${sym}. ${Math.floor(N / len)} full groups give ${per * Math.floor(N / len)}${N % len ? `, and the last ${N % len} shape${N % len > 1 ? 's' : ''} add ${a - per * Math.floor(N / len)}` : ''}: ${a} in all.` };
  };

  /* growing matchstick figures */
  const gGrow = p => () => {
    const kind = pick(['sq', 'tri']), f = kind === 'sq' ? 3 : 2, name = kind === 'sq' ? 'squares' : 'triangles';
    const ch = chain(kind, [1, 2, 3]);
    chk(ch.counts.join(), [1, 2, 3].map(n => f * n + 1).join(), 'chain counts');
    const word = kind === 'sq' ? 'a row of squares' : 'a row of triangles';
    const inv = p >= 3 && (isNum() ? rnd() < .5 : rnd() < .3);
    if (inv) {
      const n = ri(by(p, 5, 8, 12, 20), by(p, 9, 15, 30, 60)), S0 = f * n + 1; let found = 0; for (let m = 1; m < 500; m++) if (f * m + 1 === S0) found = m;
      chk(found, n, 'grow inverse');
      return { t: `Matchsticks make ${word}. Figure 1 has ${f + 1} sticks. How many ${name} are in the figure that uses ${S0} sticks?`, v: ch.svg, a: n, w: [n + 1, n - 1, S0 - f, Math.round(S0 / f)], e: `Each new ${kind === 'sq' ? 'square' : 'triangle'} adds ${f} sticks, and there is 1 extra at the start. (${S0} − 1) ÷ ${f} = ${n}.` };
    }
    const n = p === 1 ? 4 + (L() === 3 ? ri(0, 2) : 0) : ri(by(p, 4, 6, 10, 15), by(p, 6, 10, 25, 50));
    const total = f * n + 1; chk(chain(kind, [n]).counts[0], total, 'chain n');
    return { t: `Matchsticks make ${word}. How many sticks are needed for Figure ${n}?`, v: ch.svg, a: total, w: [f * n, f * (n + 1), f * (n - 1) + 1, total + f, total - 1], m: [[f * n, 'fence-post', `${n} × ${f} = ${f * n} forgets the 1 extra stick that starts Figure 1.`]], e: `Figure 1 has ${f + 1} sticks, and each new figure adds ${f} more. For Figure ${n}: ${f + 1} + ${f} × ${n - 1} = ${total}.` };
  };

  /* ordering clues */
  const gOrder = p => () => {
    const n = Math.max(3, Math.min(6, by(p, 3, 4, 5, 5) + (L() - 2))), ppl = NM(n);
    const attr = pick([['taller', 'shorter', 'tallest', 'shortest'], ['older', 'younger', 'oldest', 'youngest'], ['faster', 'slower', 'fastest', 'slowest'], ['heavier', 'lighter', 'heaviest', 'lightest']]);
    const rank = ppl.slice(); /* rank[0] is the greatest */
    const clues = []; for (let i = 0; i < n - 1; i++) clues.push(rnd() < .5 ? `${rank[i]} is ${attr[0]} than ${rank[i + 1]}.` : `${rank[i + 1]} is ${attr[1]} than ${rank[i]}.`);
    const cl = shuf(clues);
    /* brute force: how many orderings satisfy every clue? */
    let ok = 0; const perm = (a, k) => { if (k === a.length) { const pos = {}; a.forEach((x, i) => pos[x] = i); if (ppl.slice(0, n - 1).every((_, i) => pos[rank[i]] < pos[rank[i + 1]])) ok++; return; } for (let i = k; i < a.length; i++) { [a[k], a[i]] = [a[i], a[k]]; perm(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; } };
    perm(ppl.slice(), 0); chk(ok, 1, 'order unique');
    const intro = `${list(ppl.slice().sort())} are in a line-up.`;
    if (isNum()) {
      const who = pick(ppl), pos = rank.indexOf(who);
      return { t: `${list(shuf(ppl))} are being compared. ${cl.join(' ')} How many of them are ${attr[1]} than ${who}?`, a: n - 1 - pos, e: `Put them in order from ${attr[2]} to ${attr[3]}: ${rank.join(', ')}. ${n - 1 - pos} ${n - 1 - pos === 1 ? 'is' : 'are'} ${attr[1]} than ${who}.` };
    }
    const k = ri(0, n - 1), ordw = ['', 'second', 'third', 'fourth', 'fifth', 'sixth'];
    const q = k === 0 ? `Who is the ${attr[2]}?` : k === n - 1 ? `Who is the ${attr[3]}?` : `Who is the ${ordw[k]} ${attr[2]}?`;
    return { t: `${cl.join(' ')} ${q}`, a: rank[k], ch: shuf(ppl), e: `Line them up from ${attr[2]} to ${attr[3]}: ${rank.join(', ')}. ${rank[k]} is the answer.` };
  };

  /* who-has-what elimination puzzles */
  const gLogic = p => () => {
    const n = p >= 3 || L() === 3 ? 4 : 3, ppl = NM(n);
    const sets = [['cat', 'dog', 'fish', 'bird', 'pet'], ['apple', 'banana', 'pear', 'plum', 'fruit'], ['red', 'blue', 'green', 'yellow', 'hat'], ['soccer', 'tennis', 'chess', 'swimming', 'sport']];
    const s = pick(sets), items = s.slice(0, n), noun = s[4];
    const truth = shuf(items); /* truth[i] belongs to ppl[i] */
    const perms = []; const gen = (a, k) => { if (k === a.length) { perms.push(a.slice()); return; } for (let i = k; i < a.length; i++) { [a[k], a[i]] = [a[i], a[k]]; gen(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; } }; gen(items.slice(), 0);
    const facts = []; ppl.forEach((pp, i) => items.forEach(it => facts.push({ i, it, pos: truth[i] === it })));
    const word = (f) => { const nounPhrase = noun === 'pet' ? `the ${f.it}` : noun === 'hat' ? `the ${f.it} hat` : noun === 'sport' ? `${f.it}` : `the ${f.it === 'apple' || f.it === 'banana' || f.it === 'pear' || f.it === 'plum' ? f.it : f.it}`; return f.pos ? (noun === 'sport' ? `${ppl[f.i]} plays ${nounPhrase}.` : `${ppl[f.i]} has ${nounPhrase}.`) : (noun === 'sport' ? `${ppl[f.i]} does not play ${nounPhrase}.` : `${ppl[f.i]} does not have ${nounPhrase}.`); };
    let chosen = null;
    for (let tries = 0; tries < 400 && !chosen; tries++) {
      const k = ri(n - 1, n + 1), pool = shuf(facts).slice(0, k);
      const cnt = perms.filter(pm => pool.every(f => (pm[f.i] === f.it) === f.pos)).length;
      if (cnt === 1 && pool.some(f => !f.pos) && (n === 3 || pool.length >= 3)) chosen = pool;
    }
    if (!chosen) { chosen = facts.filter(f => f.pos).slice(0, n - 1); }
    const stated = new Set(chosen.filter(f => f.pos).map(f => f.i)), open = ppl.map((_, i) => i).filter(i => !stated.has(i));
    if (!open.length) return gLogic(p)();
    const asks = rnd() < .5;
    const intro = noun === 'pet' ? `${list(ppl)} each have a different pet: ${list(items.map(x => 'a ' + x))}.` : noun === 'fruit' ? `${list(ppl)} each eat a different fruit: ${list(items.map(x => 'a ' + x))}.` : noun === 'hat' ? `${list(ppl)} each wear a different color hat: ${list(items)}.` : `${list(ppl)} each play a different sport: ${list(items)}.`;
    const body = chosen.map(word).join(' ');
    if (asks) { const i = pick(open); return { t: `${intro} ${body} Which ${noun === 'hat' ? 'color' : noun === 'sport' ? 'sport' : noun === 'fruit' ? 'fruit' : 'pet'} goes with ${ppl[i]}?`, a: truth[i], ch: items, e: `Use the clues to cross out what cannot be true. The only choice left for ${ppl[i]} is ${truth[i]}.` }; }
    const i = pick(open), it = truth[i];
    return { t: `${intro} ${body} Who goes with ${noun === 'pet' ? 'the ' + it : noun === 'hat' ? 'the ' + it + ' hat' : noun === 'sport' ? it : 'the ' + it}?`, a: ppl[i], ch: ppl, e: `Use the clues to cross out what cannot be true. The only person left for ${it} is ${ppl[i]}.` };
  };

  /* outfits and combinations */
  const gOutfit = p => () => {
    const w = by(p, 3, 4, 5, 6), a = ri(2, w), b = ri(2, w);
    const kinds = [['shirts', 'shorts', 'outfits', 'Each outfit is one shirt and one pair of shorts.'], ['kinds of bread', 'kinds of filling', 'different sandwiches', 'A sandwich has one bread and one filling.'], ['ice cream flavors', 'cone types', 'different ice cream treats', 'Each treat has one flavor on one cone.']];
    const k = pick(kinds), nm = pick(NAMES);
    if (p === 1 || (p === 2 && L() === 1)) {
      return { t: `${nm} has ${a} ${k[0]} and ${b} ${k[1]}. ${k[3]} How many ${k[2]} can ${nm} make?`, a: a * b, w: [a + b, a * b + a, a * b - 1], m: [[a + b, 'mul-as-add', `Each of the ${a} ${k[0]} goes with each of the ${b} ${k[1]}, so multiply: ${a} × ${b}.`]], e: `Match each of the ${a} ${k[0]} with each of the ${b} ${k[1]}: ${a} × ${b} = ${a * b}.` };
    }
    const c = ri(2, by(p, 3, 3, 4, 5));
    if (p >= 3 && rnd() < .55) {
      let tot = 0; for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) if (!(x === 0 && y === 0)) tot++;
      chk(tot, a * b * c - c, 'outfit restricted');
      return { t: `${nm} has ${a} shirts, ${b} pairs of pants and ${c} hats. The red shirt does not look good with the blue pants, so ${nm} never wears those two together. How many different outfits (one shirt, one pair of pants and one hat) can ${nm} wear?`, a: tot, w: [a * b * c, a * b * c - 1, a * b * c - a, a * b * c - b], e: `Without the rule there are ${a} × ${b} × ${c} = ${a * b * c} outfits. The red shirt with the blue pants can go with any of ${c} hats, so take away ${c}: ${tot}.` };
    }
    let tot = 0; for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) tot++;
    return { t: `${nm} has ${a} shirts, ${b} pairs of pants and ${c} hats. How many different outfits (one shirt, one pair of pants and one hat) can ${nm} wear?`, a: tot, w: [a + b + c, a * b + c, a * b * c - c, a * b * c + a], m: [[a + b + c, 'mul-as-add', `Every shirt goes with every pair of pants and every hat, so multiply the choices instead of adding them.`]], e: `Multiply the choices: ${a} × ${b} × ${c} = ${tot}.` };
  };

  /* handshakes and round-robin */
  const gShake = p => () => {
    const n = ri(by(p, 3, 4, 6, 8), by(p, 5, 8, 15, 20));
    let pairs = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs++;
    chk(pairs, n * (n - 1) / 2, 'pairs');
    const kind = pick(['hand', 'team', 'card']);
    if (kind === 'hand') return { t: `${n} friends meet at a party. Each person shakes hands once with every other person. How many handshakes are there in all?`, a: pairs, w: [n * (n - 1), n, n * n, pairs + n, pairs - 1], m: [[n * (n - 1), 'pairs-twice', `${n} × ${n - 1} counts every handshake twice (once for each person). Halve it.`]], e: `Each of the ${n} people shakes hands with ${n - 1} others, which counts every handshake twice: ${n} × ${n - 1} ÷ 2 = ${pairs}.` };
    if (kind === 'team') return { t: `${n} teams play in a tournament. Every team plays every other team exactly once. How many games are played?`, a: pairs, w: [n * (n - 1), n, pairs + n, pairs - 1, n * n / 2], m: [[n * (n - 1), 'pairs-twice', `${n} × ${n - 1} counts every game twice (once for each team). Halve it.`]], e: `Count the pairs of teams: ${n} × ${n - 1} ÷ 2 = ${pairs}.` };
    return { t: `${n} friends each send one card to every other friend. How many cards are sent in all?`, a: n * (n - 1), w: [pairs, n * n, n, n * (n - 1) + n], e: `Each friend sends ${n - 1} cards, so ${n} × ${n - 1} = ${n * (n - 1)}.` };
  };

  /* shortest routes on a grid (right and up only) */
  const gPaths = p => () => {
    const r = ri(by(p, 1, 2, 2, 3), by(p, 2, 3, 3, 4)), c = ri(by(p, 1, 2, 2, 3), by(p, 2, 3, 4, 4));
    let blocked = null;
    if (p >= 3 && r >= 2 && c >= 2 && rnd() < .6) { blocked = [ri(1, c - 1), ri(1, r - 1)]; }
    const rec = (x, y) => (blocked && x === blocked[0] && y === blocked[1]) ? 0 : (x === c && y === r) ? 1 : (x < c ? rec(x + 1, y) : 0) + (y < r ? rec(x, y + 1) : 0);
    const dp = []; for (let y = 0; y <= r; y++) { dp[y] = []; for (let x = 0; x <= c; x++) dp[y][x] = (blocked && x === blocked[0] && y === blocked[1]) ? 0 : (x === 0 && y === 0) ? 1 : (x ? dp[y][x - 1] : 0) + (y ? dp[y - 1][x] : 0); }
    const a = rec(0, 0); chk(a, dp[r][c], 'paths');
    const sp = 36, W = c * sp + 44, Hh = r * sp + 40; let inner = '';
    for (let y = 0; y <= r; y++) inner += ln(20, 20 + y * sp, 20 + c * sp, 20 + y * sp, '#9aa3d6', 3);
    for (let x = 0; x <= c; x++) inner += ln(20 + x * sp, 20, 20 + x * sp, 20 + r * sp, '#9aa3d6', 3);
    for (let y = 0; y <= r; y++) for (let x = 0; x <= c; x++) inner += `<circle cx="${20 + x * sp}" cy="${20 + (r - y) * sp}" r="4" fill="#5d6590"/>`;
    inner += tx(10, 20 + r * sp + 18, 'A', 15, '#d9480f') + tx(20 + c * sp + 12, 16, 'B', 15, '#d9480f');
    if (blocked) inner += tx(20 + blocked[0] * sp, 20 + (r - blocked[1]) * sp + 6, '✖', 18, '#e03131');
    return { t: `Start at A and walk to B. You may only move right or up along the lines${blocked ? ', and you must not step on the ✖' : ''}. How many different shortest routes are there?`, v: S(W + 14, Hh + 14, inner, '', `A grid of lines ${c} squares wide and ${r} squares tall. A is the bottom-left corner and B is the top-right corner.${blocked ? ` The crossing ${blocked[0]} across and ${blocked[1]} up from A is blocked with an ✖.` : ''}`), a, w: [r + c, r * c, a + 1, a - 1, (r + 1) * (c + 1)], e: blocked ? `Count the routes to each point, adding the routes from the left and from below. The ✖ has 0 routes. B gets ${a}.` : `Count the routes to each point by adding the routes from the left and from below. B gets ${a}.` };
  };

  /* counting numbers with a property */
  const gDigits = p => () => {
    const kinds = by(p,
      ['two', 'two', 'has'],
      ['three', 'has', 'sum', 'oddodd'],
      ['sum', 'mult', 'seven', 'oddodd', 'three'],
      ['mult', 'seven', 'sum', 'oddodd', 'zero']);
    const kind = pick(kinds);
    if (kind === 'two') { const d = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, ri(3, 4)), rep = rnd() < .5; let c = 0; for (const a of d) for (const b of d) if (rep || a !== b) c++; return { t: `Using the digits ${list(d.sort())}, how many different 2-digit numbers can you make if ${rep ? 'a digit may be used twice' : 'each digit is used at most once'}?`, a: c, w: [d.length * 2, d.length + d.length, c + d.length, c - 1], e: rep ? `${d.length} choices for the tens digit and ${d.length} for the ones digit: ${d.length} × ${d.length} = ${c}.` : `${d.length} choices for the tens digit, then ${d.length - 1} for the ones digit: ${d.length} × ${d.length - 1} = ${c}.` }; }
    if (kind === 'has') { const dg = ri(1, 9), lo = ri(1, 3) * 10, hi = lo + ri(2, p === 1 ? 3 : 6) * 10 + 9 + (p > 2 ? 40 : 0); let c = 0; for (let n = lo; n <= hi; n++) if (String(n).includes(String(dg))) c++; return { t: `How many whole numbers from ${lo} to ${hi} have the digit ${dg} in them?`, a: c, w: [c + 1, c - 1, c + 2, Math.floor((hi - lo + 1) / 10)], e: `List them: ${Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter(n => String(n).includes(String(dg))).slice(0, 14).join(', ')}${c > 14 ? ', …' : ''}. There are ${c}.` }; }
    if (kind === 'three') { const d = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3); let c = 0; for (const a of d) for (const b of d) for (const e of d) if (a !== b && b !== e && a !== e) c++; chk(c, 6, 'perm3'); return { t: `How many different 3-digit numbers can you make by using each of the digits ${list(d.sort())} exactly once?`, a: 6, w: [3, 9, 12, 8, 27], e: `3 choices for the first digit, 2 for the second, 1 for the last: 3 × 2 × 1 = 6.` }; }
    if (kind === 'sum') { const s = ri(by(p, 4, 4, 5, 6), by(p, 6, 7, 9, 10)), digits = ri(2, 3); let c = 0; const lo = digits === 2 ? 10 : 100, hi = digits === 2 ? 99 : 999; for (let n = lo; n <= hi; n++) if (String(n).split('').reduce((x, y) => x + +y, 0) === s) c++; return { t: `How many ${digits}-digit numbers have digits that add up to ${s}?`, a: c, w: [c + 1, c - 1, c + 2, s, c + 3], e: `List them in order and count. For example the first is ${(() => { for (let n = lo; n <= hi; n++) if (String(n).split('').reduce((x, y) => x + +y, 0) === s) return n; })()}. There are ${c} in all.` }; }
    if (kind === 'oddodd') { let c = 0; for (let n = 10; n <= 99; n++) if (n % 2 === 1 && Math.floor(n / 10) % 2 === 1) c++; const dd = ri(3, 8); let c2 = 0; for (let n = 10; n <= 99; n++) if (Math.floor(n / 10) > n % 10 && Math.floor(n / 10) === dd) c2++; if (rnd() < .5) { chk(c, 25, 'oddodd'); return { t: `How many 2-digit numbers have two odd digits (like 35 or 91)?`, a: 25, w: [20, 45, 50, 30, 24], e: `The tens digit can be 1, 3, 5, 7 or 9 (5 ways) and so can the ones digit (5 ways): 5 × 5 = 25.` }; } return { t: `How many 2-digit numbers have a tens digit of ${dd} and a ones digit that is smaller than the tens digit?`, a: c2, w: [c2 + 1, c2 - 1, dd, c2 + 2], e: `The ones digit can be any of 0 to ${dd - 1}, which is ${dd} choices.` }; }
    if (kind === 'seven') { let c = 0; for (let n = 1; n <= 100; n++) String(n).split('').forEach(ch => { if (ch === '7') c++; }); chk(c, 20, 'sevens'); return { t: `Mia writes all the whole numbers from 1 to 100. How many times does she write the digit 7?`, a: 20, w: [19, 10, 11, 21, 18], e: `In the ones place: 7, 17, …, 97 is 10 times. In the tens place: 70 to 79 is 10 times. 10 + 10 = 20.` }; }
    if (kind === 'zero') { let c = 0; for (let n = 1; n <= 100; n++) String(n).split('').forEach(ch => { if (ch === '0') c++; }); chk(c, 11, 'zeros'); return { t: `Mia writes all the whole numbers from 1 to 100. How many times does she write the digit 0?`, a: 11, w: [10, 12, 9, 20, 21], e: `The ones place: 10, 20, …, 100 is 10 zeros, and 100 has one more zero: 11.` }; }
    const a = ri(3, 7), b = ri(a + 1, 9), hi = ri(4, 12) * 10; let c = 0; for (let n = 1; n <= hi; n++) if (n % a === 0 || n % b === 0) c++;
    let fa = Math.floor(hi / a), fb = Math.floor(hi / b), lc = 1; for (let k = 1; k <= a * b; k++) if (k % a === 0 && k % b === 0) { lc = k; break; }
    chk(c, fa + fb - Math.floor(hi / lc), 'multiples');
    return { t: `How many whole numbers from 1 to ${hi} are multiples of ${a} or multiples of ${b} (or both)?`, a: c, w: [fa + fb, c + 1, c - 1, c + Math.floor(hi / lc)], m: [[fa + fb, 'overlap-twice', `Numbers that are multiples of both ${a} and ${b} (like ${lc}) were counted twice. Take them away once.`]], e: `Multiples of ${a}: ${fa}. Multiples of ${b}: ${fb}. Numbers that are both (multiples of ${lc}) were counted twice: ${Math.floor(hi / lc)}. ${fa} + ${fb} − ${Math.floor(hi / lc)} = ${c}.` };
  };

  /* squares and rectangles in a grid */
  const gSquares = p => () => {
    const n = ri(2, by(p, 3, 4, 5, 5)), rect = p >= 3 && rnd() < .5;
    const cc = ri(2, 4), rr = ri(2, 3);
    let inner = '', cell = 28;
    const cols = rect ? cc : n, rows = rect ? rr : n;
    for (let y = 0; y <= rows; y++) inner += ln(8, 8 + y * cell, 8 + cols * cell, 8 + y * cell, COL, 3);
    for (let x = 0; x <= cols; x++) inner += ln(8 + x * cell, 8, 8 + x * cell, 8 + rows * cell, COL, 3);
    const vis = S(cols * cell + 16, rows * cell + 16, inner, '', `A grid of ${cols} by ${rows} small squares`);
    if (rect) {
      let c = 0; for (let x1 = 0; x1 < cc; x1++) for (let x2 = x1 + 1; x2 <= cc; x2++) for (let y1 = 0; y1 < rr; y1++) for (let y2 = y1 + 1; y2 <= rr; y2++) c++;
      chk(c, (cc * (cc + 1) / 2) * (rr * (rr + 1) / 2), 'rect count');
      return { t: `How many rectangles of any size (squares count too) can you find in this ${cc} by ${rr} grid?`, v: vis, a: c, w: [cc * rr, c - 1, c + 1, cc * rr + cc + rr, c - 2], m: [[cc * rr, 'smallest-only', `${cc * rr} counts only the small squares. Rectangles made of 2 or more small squares count too.`]], e: `Pick 2 of the ${cc + 1} vertical lines (${cc * (cc + 1) / 2} ways) and 2 of the ${rr + 1} horizontal lines (${rr * (rr + 1) / 2} ways): ${cc * (cc + 1) / 2} × ${rr * (rr + 1) / 2} = ${c}.` };
    }
    let c = 0; for (let k = 1; k <= n; k++) c += (n - k + 1) * (n - k + 1);
    return { t: `How many squares of any size can you find in this ${n} by ${n} grid?`, v: vis, a: c, w: [n * n, c - 1, c + 1, 2 * n * n - n, c - 2], m: [[n * n, 'smallest-only', `${n * n} counts only the smallest squares. Bigger squares made of 4, 9, … small squares count too.`]], e: `Count by size: ${Array.from({ length: n }, (_, i) => `${(n - i) * (n - i)} square${(n - i) * (n - i) > 1 ? 's' : ''} of size ${i + 1}`).join(', ')}. Total ${c}.` };
  };

  /* work backwards */
  const gBack = p => () => {
    const steps = by(p, ri(1, 2), 2, 2 + (L() === 3 ? 1 : 0), 3);
    let x = ri(by(p, 2, 3, 4, 5), by(p, 9, 25, 40, 60)); const x0 = x; const ops = [];
    for (let i = 0; i < steps; i++) {
      const kind = pick(p === 1 ? ['add', 'sub', 'dbl'] : ['add', 'sub', 'mul', 'mul']);
      if (kind === 'add') { const a = ri(2, by(p, 9, 15, 30, 40)); ops.push({ k: 'add', a, txt: `add ${a}`, f: v => v + a }); x += a; }
      else if (kind === 'sub') { const a = ri(1, Math.max(1, Math.min(x - 1, by(p, 5, 12, 20, 30)))); ops.push({ k: 'sub', a, txt: `subtract ${a}`, f: v => v - a }); x -= a; }
      else if (kind === 'dbl') { ops.push({ k: 'mul', a: 2, txt: 'double it', f: v => v * 2 }); x *= 2; }
      else { const a = ri(2, by(p, 3, 4, 6, 9)); ops.push({ k: 'mul', a, txt: `multiply by ${a}`, f: v => v * a }); x *= a; }
    }
    let found = -1; for (let v = 0; v <= 2000; v++) { let y = v; ops.forEach(o => y = o.f(y)); if (y === x) { found = v; break; } }
    chk(found, x0, 'back');
    const sentence = ops.map((o, i) => (i ? 'then ' : '') + o.txt).join(', ');
    /* typical mistakes: doing the steps again (forward), or undoing them first step first */
    let fwd = x; ops.forEach(o => fwd = o.f(fwd));
    let early = x; ops.forEach(o => early = o.k === 'add' ? early - o.a : o.k === 'sub' ? early + o.a : early / o.a);
    const back = []; let y = x; for (let i = ops.length - 1; i >= 0; i--) { const o = ops[i]; const before = y; y = o.k === 'add' ? y - o.a : o.k === 'sub' ? y + o.a : y / o.a; back.push(`${o.k === 'add' ? before + ' − ' + o.a : o.k === 'sub' ? before + ' + ' + o.a : before + ' ÷ ' + o.a} = ${y}`); }
    return { t: `Think of a number. ${cap(sentence)}. The answer is ${x}. What number did you start with?`, a: x0, m: [[fwd, 'undo-forward', `That does the steps again. Undo them instead: add ↔ subtract, multiply ↔ divide.`], ...(ops.length > 1 ? [[early, 'undo-forward', `Undo the steps in the opposite order: start with the last step, ${ops[ops.length - 1].txt}.`]] : [])], w: [x0 + 1, x0 - 1, x - ops.reduce((s, o) => s + (o.k === 'add' ? o.a : 0), 0), x + 1, Math.round(x / 2)], e: `Work backwards and undo each step in the opposite order: ${back.join('; ')}. The number was ${x0}.` };
  };

  /* sums and differences, consecutive numbers */
  const gSumDiff = p => () => {
    const kind = pick(by(p, ['two', 'two', 'more'], ['two', 'more', 'cons3'], ['more', 'cons3', 'cons5', 'two'], ['cons5', 'cons3', 'more', 'consodd']));
    const nm = NM(2);
    if (kind === 'two' || kind === 'more') {
      const small = ri(by(p, 3, 8, 15, 30), by(p, 12, 40, 80, 200)), d = ri(2, by(p, 8, 20, 40, 60)), big = small + d, s = big + small, askBig = rnd() < .5;
      let found = -1; for (let b = 0; b <= s; b++) if (b + (b - d) === s && b - d >= 0) found = b; chk(found, big, 'sumdiff');
      const things = pick(['stickers', 'marbles', 'cards', 'coins']);
      return { t: `${nm[0]} and ${nm[1]} have ${s} ${things} together. ${nm[0]} has ${d} more than ${nm[1]}. How many does ${nm[askBig ? 0 : 1]} have?`, a: askBig ? big : small, m: [[s / 2, 'equal-share', `They don't have the same number: ${nm[0]} has ${d} more. Take away the extra ${d} first, then share.`], [askBig ? small : big, 'other-part', `That is how many ${nm[askBig ? 1 : 0]} has. The question asks about ${nm[askBig ? 0 : 1]}.`], [s - d, 'one-step', `${s} − ${d} = ${s - d} is only the first step. Now share it equally${askBig ? ` and give ${nm[0]} the extra ${d}` : ''}.`]], w: [s / 2, askBig ? small : big, s - d, (askBig ? big : small) + 1, (askBig ? big : small) - 1], e: `Take away the extra ${d}: ${s} − ${d} = ${s - d}, shared equally is ${(s - d) / 2} each. So ${nm[1]} has ${small} and ${nm[0]} has ${small} + ${d} = ${big}.` };
    }
    const n = kind === 'cons3' ? 3 : 5, step = kind === 'consodd' ? 2 : 1, a0 = ri(by(p, 2, 5, 10, 20), by(p, 9, 30, 60, 120)) * (kind === 'consodd' ? 1 : 1);
    const start = kind === 'consodd' ? (a0 % 2 ? a0 : a0 + 1) : a0, nums = Array.from({ length: n }, (_, i) => start + i * step), s = nums.reduce((x, y) => x + y, 0), askLast = rnd() < .5;
    let found = -1; for (let v = 0; v <= s; v++) { let t = 0; for (let i = 0; i < n; i++) t += v + i * step; if (t === s) found = v; } chk(found, start, 'consec');
    const word = kind === 'consodd' ? 'consecutive odd numbers' : 'consecutive whole numbers';
    return { t: `The sum of ${n} ${word} is ${s}. What is the ${askLast ? 'largest' : 'smallest'} of them?`, a: askLast ? nums[n - 1] : nums[0], m: [[s / n, 'other-part', `${s / n} is the middle number. The question asks for the ${askLast ? 'largest' : 'smallest'}.`], [askLast ? nums[0] : nums[n - 1], 'other-part', `That is the ${askLast ? 'smallest' : 'largest'} number. The question asks for the ${askLast ? 'largest' : 'smallest'}.`]], w: [Math.round(s / n), askLast ? nums[0] : nums[n - 1], nums[n - 1] + 1, nums[0] - 1, nums[Math.floor(n / 2)] + step], e: `The middle number is the average: ${s} ÷ ${n} = ${s / n}. The numbers are ${nums.join(', ')}. The ${askLast ? 'largest' : 'smallest'} is ${askLast ? nums[n - 1] : nums[0]}.` };
  };

  /* heads and legs / two kinds of item */
  const gLegs = p => () => {
    const kind = pick(['animal', 'cycle', 'hoop']), x = ri(by(p, 1, 2, 3, 5), by(p, 4, 8, 14, 25)), y = ri(by(p, 1, 2, 3, 5), by(p, 4, 8, 14, 25)), nm = pick(NAMES);
    let t, ans, e, w;
    if (kind === 'animal') { t = `A farm has chickens (2 legs) and rabbits (4 legs). There are ${x + y} animals and ${2 * x + 4 * y} legs in all. How many rabbits are there?`; ans = y; e = `If all ${x + y} were chickens there would be ${2 * (x + y)} legs. That is ${2 * x + 4 * y - 2 * (x + y)} too few. Each rabbit adds 2 legs, so ${(2 * x + 4 * y - 2 * (x + y)) / 2} rabbits.`; }
    else if (kind === 'cycle') { t = `A shop has bicycles (2 wheels) and tricycles (3 wheels). There are ${x + y} cycles with ${2 * x + 3 * y} wheels in all. How many tricycles are there?`; ans = y; e = `If all ${x + y} were bicycles there would be ${2 * (x + y)} wheels. There are ${y} extra wheels, one for each tricycle: ${y} tricycles.`; }
    else { t = `${nm} scored ${x + y} baskets in a game. Some were worth 2 points and some were worth 3 points. ${nm} scored ${2 * x + 3 * y} points. How many 3-point baskets did ${nm} make?`; ans = y; e = `If all ${x + y} baskets were worth 2 points that would be ${2 * (x + y)} points. The ${y} extra points come from the 3-point baskets, one each: ${y}.`; }
    const a = kind === 'animal' ? 2 : kind === 'cycle' ? 2 : 2, b = kind === 'animal' ? 4 : 3; let found = -1, cnt = 0; for (let k = 0; k <= x + y; k++) if (a * (x + y - k) + b * k === a * x + b * y) { found = k; cnt++; }
    chk(found, y, 'legs'); chk(cnt, 1, 'legs unique');
    const other = { animal: ['chickens', 'rabbits'], cycle: ['bicycles', 'tricycles'], hoop: ['2-point baskets', '3-point baskets'] }[kind];
    return { t, a: ans, w: [x, x + y, y + 1, y - 1, (x + y) / 2], m: [[x, 'other-part', `${x} is the number of ${other[0]}. The question asks how many ${other[1]}.`], [(x + y) / 2, 'equal-share', `There don't have to be the same number of each. Pretend they are all ${other[0]} and see how far off the total is.`]], e };
  };

  /* balance puzzles */
  const gBalance = p => () => {
    const a = ri(2, by(p, 4, 4, 5, 6)), b = ri(2, by(p, 4, 6, 6, 8)), k1 = ri(1, 3), k2 = ri(1, 3);
    const gc = (x, y) => y ? gc(y, x % y) : x;
    const g = gc(a, b), nPears = b / g, N = nPears * ri(1, by(p, 2, 3, 4, 5));
    const ans = N * a / b; chk(Number.isInteger(ans), true, 'balance int');
    const names = pick([['apples', 'plums', 'pears'], ['blocks', 'marbles', 'cubes']]);
    return { t: `${k1 === 1 ? '1 ' + names[0].slice(0, -1) : k1 + ' ' + names[0]} ${k1 === 1 ? 'balances' : 'balance'} ${a * k1} ${names[1]}. ${k2 === 1 ? '1 ' + names[2].slice(0, -1) : k2 + ' ' + names[2]} ${k2 === 1 ? 'balances' : 'balance'} ${b * k2} ${names[1]}. How many ${names[2]} balance ${N} ${names[0]}?`, a: ans, w: [N, N * b / a, ans + 1, ans - 1, N * a], e: `1 ${names[0].slice(0, -1)} = ${a} ${names[1]} and 1 ${names[2].slice(0, -1)} = ${b} ${names[1]}. ${N} ${names[0]} = ${N * a} ${names[1]}. ${N * a} ÷ ${b} = ${ans} ${names[2]}.` };
  };

  /* magic squares */
  const gMagic = p => () => {
    const base = [[2, 7, 6], [9, 5, 1], [4, 3, 8]];
    let g = base.map(r => r.slice());
    const rot = ri(0, 3); for (let i = 0; i < rot; i++) g = g[0].map((_, c) => g.map(r => r[c]).reverse());
    if (rnd() < .5) g = g.map(r => r.reverse());
    const st = ri(1, by(p, 2, 3, 5, 8)), a0 = ri(0, by(p, 4, 10, 30, 50));
    g = g.map(r => r.map(v => a0 + st * (v - 1) + st));
    const Smag = 3 * (a0 + st * 5);
    for (let i = 0; i < 3; i++) { chk(g[i].reduce((x, y) => x + y, 0), Smag, 'magic row'); chk(g[0][i] + g[1][i] + g[2][i], Smag, 'magic col'); }
    const xr = ri(0, 2), xc = ri(0, 2); const two = L() === 3 || p >= 3;
    let br, bc; do { br = ri(0, 2); bc = ri(0, 2); } while (br === xr || bc === xc);
    const rowFree = [0, 1, 2].find(r => r !== xr && !(two && r === br));
    const S0 = g[rowFree].reduce((x, y) => x + y, 0), ans = S0 - g[xr].reduce((s, v, c) => s + (c === xc ? 0 : (two && xr === br && c === bc ? 0 : v)), 0);
    chk(ans, g[xr][xc], 'magic cell');
    let tbl = '<table class="mgrid">'; for (let r = 0; r < 3; r++) { tbl += '<tr>'; for (let c = 0; c < 3; c++) tbl += (r === xr && c === xc) ? '<td class="q">?</td>' : (two && r === br && c === bc) ? '<td class="q2"></td>' : `<td>${g[r][c]}</td>`; tbl += '</tr>'; } tbl += '</table>';
    return { t: `In this magic square every row, every column and both diagonals add up to the same number. ${two ? 'One more square is hidden too, but you do not need it. ' : ''}What number belongs in the square with the ?`, v: tbl, a: ans, w: [ans + st, ans - st, S0 / 3, ans + 1, ans - 1], e: `A complete row shows the magic sum: ${g[rowFree].join(' + ')} = ${S0}. In the row or column with the ?, the other numbers add up to ${S0 - ans}, so ? = ${S0} − ${S0 - ans} = ${ans}.` };
  };

  /* symbol equations */
  const gSymbols = p => () => {
    const n = by(p, 2, 2 + (L() === 3 ? 1 : 0), 3, 3), V = by(p, 6, 9, 12, 15), em = shuf(['🍎', '🍌', '🍇', '🍓']).slice(0, n);
    let sol = null; const target = ri(0, n - 1);
    for (let tries = 0; tries < 600 && !sol; tries++) {
      const vals = em.map(() => ri(1, V)), eqs = [];
      for (let e = 0; e < n; e++) { const co = em.map(() => ri(e === 0 && n === 2 ? 1 : 0, 3)); if (co.every(c => c === 0)) co[ri(0, n - 1)] = 1; eqs.push(co); }
      /* one answer only: the equations must fix every fruit (determinant not 0), not just within the sizes drawn here, because the
         question only says "a whole number" (MPA-31 found two equal equations whose other answer was above the limit) */
      const det = n === 2 ? eqs[0][0] * eqs[1][1] - eqs[0][1] * eqs[1][0]
        : eqs[0][0] * (eqs[1][1] * eqs[2][2] - eqs[1][2] * eqs[2][1]) - eqs[0][1] * (eqs[1][0] * eqs[2][2] - eqs[1][2] * eqs[2][0]) + eqs[0][2] * (eqs[1][0] * eqs[2][1] - eqs[1][1] * eqs[2][0]);
      if (det !== 0 && new Set(vals).size === n && eqs.every(co => co.reduce((a, b) => a + b, 0) <= 5) && !eqs.some(co => co[target] > 0 && co.every((c, j) => j === target || c === 0)) && eqs.every(co => co.filter(c => c > 0).length >= 2 || n === 3)) sol = { vals, eqs };
    }
    if (!sol) sol = n === 2 ? { vals: [3, 2], eqs: [[2, 1], [1, 1]] } : { vals: [2, 3, 4], eqs: [[1, 1, 0], [0, 1, 1], [1, 0, 1]] };
    const line = co => co.map((c, j) => c ? Array(c).fill(em[j]).join(' + ') : '').filter(Boolean).join(' + ') + ' = ' + co.reduce((s, c, j) => s + c * sol.vals[j], 0);
    return { t: `Each fruit stands for a whole number, and the same fruit always stands for the same number.`, v: `<div class="seq" style="line-height:1.9">${sol.eqs.map(line).join('<br>')}<br><b>${em[target]} = ?</b></div>`, a: sol.vals[target], w: [sol.vals[target] + 1, sol.vals[target] - 1, sol.vals[(target + 1) % n], sol.vals[target] * 2], e: `Compare the equations to find what one fruit is worth. ${em[target]} = ${sol.vals[target]}. Check: ${line(sol.eqs[0])}.` };
  };

  /* days of the week and calendars */
  const gCalendar = p => () => {
    const kinds = isNum() ? ['count', 'date'] : by(p, ['shift', 'shift', 'date'], ['shift', 'count', 'date'], ['shift', 'count', 'date'], ['shift', 'count', 'date']);
    const kind = pick(kinds), d0 = ri(0, 6);
    if (kind === 'shift') {
      const D = ri(by(p, 2, 8, 30, 50), by(p, 9, 30, 150, 300)), a = WEEK[(d0 + D) % 7];
      return { t: `Today is ${WEEK[d0]}. What day of the week will it be in ${D} days?`, a, ch: shuf(WEEK).slice(0, 5), e: `Every 7 days brings the same weekday. ${D} ÷ 7 leaves a remainder of ${D % 7}, so count ${D % 7} day${D % 7 === 1 ? '' : 's'} on from ${WEEK[d0]}: ${a}.` };
    }
    if (kind === 'date') {
      const s = ri(1, 7), wd = ri(0, 6), k = ri(2, 4), date = s + 7 * (k - 1), a = date;
      return { t: `The ${s === 1 ? '1st' : s === 2 ? '2nd' : s === 3 ? '3rd' : s + 'th'} of a month is a ${WEEK[wd]}. What is the date of the ${['', '', 'second', 'third', 'fourth'][k]} ${WEEK[wd]} of that month?`, a, w: [a - 7, a + 7, a + 1, s + 7 * k], m: [[s + 7 * k, 'fence-post', `The first ${WEEK[wd]} is the ${s === 1 ? '1st' : s === 2 ? '2nd' : s === 3 ? '3rd' : s + 'th'}, so the ${['', '', 'second', 'third', 'fourth'][k]} one is ${k - 1} week${k > 2 ? 's' : ''} later, not ${k}.`]], e: `The same weekday comes every 7 days: ${Array.from({ length: k }, (_, i) => s + 7 * i).join(', ')}. The ${['', '', 'second', 'third', 'fourth'][k]} one is the ${a}th.` };
    }
    const days = pick([28, 29, 30, 31]), target = ri(0, 6); let c = 0; for (let i = 0; i < days; i++) if ((d0 + i) % 7 === target) c++;
    chk(c, Math.floor(days / 7) + (((target - d0 + 7) % 7) < days % 7 ? 1 : 0), 'weekday count');
    return { t: `A month has ${days} days and starts on a ${WEEK[d0]}. How many ${WEEK[target]}s does the month have?`, a: c, w: [4, 5, c + 1, c - 1, Math.floor(days / 7)], m: [[Math.floor(days / 7), 'leftover-days', `${days} days is ${Math.floor(days / 7)} full weeks and ${days % 7} extra day${days % 7 === 1 ? '' : 's'}. Check if a ${WEEK[target]} is one of the extra days.`]], e: `${days} days is ${Math.floor(days / 7)} full weeks plus ${days % 7} extra day${days % 7 === 1 ? '' : 's'}. The extra days are ${Array.from({ length: days % 7 }, (_, i) => WEEK[(d0 + i) % 7]).join(', ') || 'none'}. So there ${c === 1 ? 'is' : 'are'} ${c} ${WEEK[target]}${c === 1 ? '' : 's'}.` };
  };

  /* last digits and trailing zeros */
  const gUnits = p => () => {
    if (rnd() < .6) {
      const b = ri(2, 9), n = ri(by(p, 5, 8, 12, 20), by(p, 20, 30, 60, 200)); const a = Number(BigInt(b) ** BigInt(n) % 10n);
      let cyc = [], v = 1; for (let i = 1; i <= 4; i++) { v = (v * b) % 10; cyc.push(v); } chk(a, cyc[(n - 1) % 4], 'units cycle');
      return { t: `What is the last digit (the ones digit) of ${b}<sup>${n}</sup>, which is ${b} multiplied by itself ${n} times?`, a, w: [(a + 1) % 10, (a + 2) % 10, b % 10, (a + 9) % 10, (a + 3) % 10], e: `The last digits repeat in a cycle: ${cyc.join(', ')}, … Position ${n} in the cycle of 4 is position ${((n - 1) % 4) + 1}, which is ${a}.` };
    }
    const n = ri(by(p, 10, 10, 15, 20), by(p, 24, 24, 30, 60)); let f = 1n; for (let i = 2n; i <= BigInt(n); i++) f *= i; let z = 0; const s = String(f); for (let i = s.length - 1; i >= 0 && s[i] === '0'; i--) z++;
    chk(z, Math.floor(n / 5) + Math.floor(n / 25) + Math.floor(n / 125), 'trailing zeros');
    return { t: `How many zeros are at the end of the product 1 × 2 × 3 × … × ${n}?`, a: z, w: [z + 1, z - 1, Math.floor(n / 10), Math.floor(n / 5) + 1, z + 2], e: `Each 0 at the end comes from a factor of 10 = 2 × 5, and there are plenty of 2s. Count the 5s: ${Math.floor(n / 5)} multiples of 5${n >= 25 ? ` and ${Math.floor(n / 25)} extra from multiples of 25` : ''}. So there are ${z} zeros.` };
  };

  /* polyomino perimeter */
  const gPoly = p => () => {
    const k = ri(by(p, 3, 5, 6, 8), by(p, 5, 7, 9, 11)); let cells = [[0, 0]];
    const has = (x, y) => cells.some(c => c[0] === x && c[1] === y);
    let g = 0; while (cells.length < k && g++ < 500) { const b = pick(cells), d = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), x = b[0] + d[0], y = b[1] + d[1]; if (!has(x, y) && Math.abs(x) < 4 && Math.abs(y) < 3) cells.push([x, y]); }
    const mnx = Math.min(...cells.map(c => c[0])), mny = Math.min(...cells.map(c => c[1])); cells = cells.map(c => [c[0] - mnx, c[1] - mny]);
    const W = Math.max(...cells.map(c => c[0])) + 1, Hh = Math.max(...cells.map(c => c[1])) + 1, u = 26;
    let per = 0; cells.forEach(c => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { if (!cells.some(o => o[0] === c[0] + d[0] && o[1] === c[1] + d[1])) per++; }));
    let adj = 0; for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) if (Math.abs(cells[i][0] - cells[j][0]) + Math.abs(cells[i][1] - cells[j][1]) === 1) adj++;
    chk(per, 4 * cells.length - 2 * adj, 'poly perimeter');
    let inner = ''; cells.forEach(c => inner += `<rect x="${6 + c[0] * u}" y="${6 + c[1] * u}" width="${u}" height="${u}" fill="#ffd8a8" stroke="#d9480f" stroke-width="2"/>`);
    const asksPer = p === 1 ? rnd() < .5 : true;
    const pAlt = `A shape made of small squares joined along their sides. ` + Array.from({ length: Hh }, (_, y) => `Row ${y + 1}: squares in column${cells.filter(c => c[1] === y).length > 1 ? 's' : ''} ${cells.filter(c => c[1] === y).map(c => c[0] + 1).sort((a, b) => a - b).join(', ')}`).join('. ');
    if (asksPer) return { t: `Each small square has sides 1 unit long. What is the perimeter (the distance around the outside) of this shape in units?`, v: S(W * u + 12, Hh * u + 12, inner, '', pAlt), a: per, w: [cells.length * 4, cells.length, per + 2, per - 2, 2 * (W + Hh)], m: [[cells.length * 4, 'shared-edges', `That counts every side of every square. Where two squares touch, the side is inside the shape, so it is not part of the perimeter.`], [cells.length, 'area-perimeter', `${cells.length} is the number of squares (the area). The perimeter is the distance around the outside.`]], e: `Count every outside edge of the squares. ${cells.length} squares have ${cells.length * 4} edges, but ${adj} shared pair${adj === 1 ? '' : 's'} hide ${2 * adj} edges: ${cells.length * 4} − ${2 * adj} = ${per}.` };
    return { t: `How many small squares make up this shape?`, v: S(W * u + 12, Hh * u + 12, inner, '', pAlt), a: cells.length, w: [cells.length + 1, cells.length - 1, per], e: `Count the squares one by one: ${cells.length}.` };
  };

  /* posts, cuts and stairs */
  const gFence = p => () => {
    const kind = pick(['posts', 'cuts', 'stairs', 'around']);
    if (kind === 'posts') { const s = ri(2, by(p, 4, 6, 9, 12)), n = ri(by(p, 3, 4, 8, 12), by(p, 6, 10, 25, 40)), len = s * n; let c = 0; for (let x = 0; x <= len; x += s) c++; chk(c, n + 1, 'posts'); return { t: `A straight fence is ${len} meters long. A post is put at both ends and then one every ${s} meters. How many posts are needed?`, a: n + 1, w: [n, n + 2, len, n * 2], m: [[n, 'fence-post', `${len} ÷ ${s} = ${n} gaps. There is one more post than gaps, because both ends have a post.`]], e: `${len} ÷ ${s} = ${n} gaps, and there is one more post than gaps: ${n + 1}.` }; }
    if (kind === 'cuts') { const pcs = ri(by(p, 3, 4, 5, 6), by(p, 5, 8, 12, 15)), m = ri(2, by(p, 3, 5, 8, 10)); return { t: `A ribbon is cut into ${pcs} equal pieces. Each cut takes ${m} minute${m > 1 ? 's' : ''}. How many minutes do all the cuts take?`, a: (pcs - 1) * m, w: [pcs * m, (pcs + 1) * m, pcs - 1, (pcs - 1) * m + m], m: [[pcs * m, 'fence-post', `${pcs} pieces need only ${pcs - 1} cuts: one cut makes 2 pieces.`]], e: `To make ${pcs} pieces you need ${pcs - 1} cuts. ${pcs - 1} × ${m} = ${(pcs - 1) * m}.` }; }
    if (kind === 'stairs') { const f = ri(by(p, 3, 4, 5, 6), by(p, 5, 8, 10, 12)), s = ri(by(p, 5, 8, 10, 12), by(p, 10, 14, 20, 24)); return { t: `Each floor of a building has ${s} stairs between it and the next floor. How many stairs are there from floor 1 up to floor ${f}?`, a: (f - 1) * s, w: [f * s, (f + 1) * s, (f - 2) * s, f - 1], m: [[f * s, 'fence-post', `From floor 1 up to floor ${f} is ${f - 1} flights of stairs, not ${f}.`]], e: `From floor 1 to floor ${f} you climb ${f - 1} flights. ${f - 1} × ${s} = ${(f - 1) * s}.` }; }
    const side = ri(by(p, 2, 3, 4, 5), by(p, 5, 8, 12, 15)), s = ri(1, 3), len = side * s * 4 / 4; const sd = side * s; const posts = 4 * sd / s; chk(posts, 4 * side, 'around');
    return { t: `A square garden has sides ${sd} meters long. A post is placed at each corner and then every ${s} meter${s > 1 ? 's' : ''} all the way around. How many posts are there?`, a: posts, w: [posts + 4, posts - 4, 4 * side + 1, sd, posts + 1], m: [[posts + 4, 'fence-post', `The corner posts are already counted when you go every ${s} meter${s > 1 ? 's' : ''}. Around a closed shape there are as many posts as gaps.`], [posts + 1, 'fence-post', `Around a closed shape the last gap ends at the first post, so there are as many posts as gaps.`]], e: `The distance around is 4 × ${sd} = ${4 * sd} meters. ${4 * sd} ÷ ${s} = ${posts} posts. (Around a closed shape, the number of posts equals the number of gaps.)` };
  };

  /* L-shaped figure perimeter */
  const gLshape = p => () => {
    const Wd = ri(by(p, 4, 5, 6, 8), by(p, 8, 10, 14, 18)), Ht = ri(by(p, 4, 5, 6, 8), by(p, 8, 10, 14, 18)), w = ri(1, Wd - 2), h = ri(1, Ht - 2);
    const V = [[0, 0], [Wd, 0], [Wd, Ht - h], [Wd - w, Ht - h], [Wd - w, Ht], [0, Ht]];
    let per = 0; for (let i = 0; i < 6; i++) { const a = V[i], b = V[(i + 1) % 6]; per += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); }
    chk(per, 2 * (Wd + Ht), 'L perimeter');
    const sc = Math.min(12, 150 / Math.max(Wd, Ht)), pad = 26, W2 = Wd * sc + pad * 2, H2 = Ht * sc + pad * 2, P = V.map(v => [pad + v[0] * sc, pad + (Ht - v[1]) * sc]);
    let inner = `<polygon points="${P.map(q => q.join(',')).join(' ')}" fill="#d0ebff" stroke="${COL}" stroke-width="3"/>`;
    inner += tx((P[0][0] + P[1][0]) / 2, P[0][1] + 18, Wd) + tx(P[1][0] + 14, (P[1][1] + P[2][1]) / 2 + 5, Ht - h) + tx((P[2][0] + P[3][0]) / 2, P[2][1] + 17, w) + tx(P[3][0] - 14, (P[3][1] + P[4][1]) / 2 + 5, h) + tx((P[4][0] + P[5][0]) / 2, P[4][1] - 7, Wd - w) + tx(P[5][0] - 14, (P[5][1] + P[0][1]) / 2 + 5, Ht);
    return { t: `All the corners of this shape are right angles and the sides are in centimeters. What is the perimeter of the shape?`, v: S(W2 + 10, H2 + 10, inner, '', `An L-shaped figure. Going around from the bottom-left corner: bottom side ${Wd}, right side ${Ht - h}, a step in of ${w}, up ${h}, top side ${Wd - w}, left side ${Ht}.`), a: per, w: [Wd + Ht, per - 2 * w, per + w + h, Wd * Ht, per - h], m: [[Wd * Ht, 'area-perimeter', `Multiplying the sides is for area. The perimeter adds the lengths all the way around.`], [Wd + Ht, 'half-perimeter', `${Wd} + ${Ht} is only half the way around. Add all six sides.`]], e: `Slide the notched sides over: the outline is as long as the big rectangle around it. The perimeter is 2 × (${Wd} + ${Ht}) = ${per} cm. (Adding all six sides gives the same: ${Wd} + ${Ht - h} + ${w} + ${h} + ${Wd - w} + ${Ht} = ${per}.)` };
  };

  /* angle puzzles */
  const gTriAngle = p => () => {
    const kind = pick(['iso', 'ratio', 'line', 'clock']);
    if (kind === 'iso') { const apex = 2 * ri(10, 70), base = (180 - apex) / 2; return { t: `An isosceles triangle has two equal angles. The angle between the two equal sides is ${apex}°. How many degrees is each of the two equal angles?`, a: base, w: [180 - apex, apex, base + 10, base - 10, 90 - base], m: [[180 - apex, 'one-step', `${180 - apex}° is for the two equal angles together. Share it between them.`]], e: `The three angles add up to 180°. 180 − ${apex} = ${180 - apex}, shared by the two equal angles: ${base}° each.` }; }
    if (kind === 'ratio') { const opts = [[1, 2, 3], [1, 1, 2], [1, 2, 6], [2, 3, 4], [1, 3, 5], [1, 4, 5], [2, 3, 5]]; const r = pick(opts.filter(o => 180 % (o[0] + o[1] + o[2]) === 0)), u = 180 / (r[0] + r[1] + r[2]); return { t: `The three angles of a triangle are in the ratio ${r.join(' : ')}. How many degrees is the largest angle?`, a: u * r[2], w: [u * r[0], u * r[1], u, 180 - u * r[2], u * r[2] + u], e: `${r.join(' + ')} = ${r[0] + r[1] + r[2]} equal parts. 180° ÷ ${r[0] + r[1] + r[2]} = ${u}° each. The largest is ${r[2]} × ${u} = ${u * r[2]}°.` }; }
    if (kind === 'line') { const a = ri(20, 80), b = ri(20, 80); return { t: `Three angles sit side by side along a straight line and fill it exactly. Two of them are ${a}° and ${b}°. How many degrees is the third angle?`, a: 180 - a - b, w: [a + b, 90 - a, 180 - a, 360 - a - b, 180 - a - b + 10], m: [[a + b, 'one-step', `${a + b}° is the two angles you know. Take that away from the 180° of the straight line.`], [360 - a - b, 'other-part', `A straight line is 180°, not 360° (that is a full turn).`]], e: `A straight line is 180°. 180 − ${a} − ${b} = ${180 - a - b}.` }; }
    const h = ri(1, 5), a = h * 30; return { t: `What is the angle, in degrees, between the hour hand and the minute hand of a clock at ${h} o'clock? (Use the smaller angle.)`, a, w: [a + 30, a - 30, 360 - a, h * 5, 60], e: `Each hour mark is 30° apart (360 ÷ 12). At ${h} o'clock the hands are ${h} marks apart: ${h} × 30 = ${a}°.` };
  };

  /* Venn / set counting */
  const gVenn = p => () => {
    const T0 = ri(by(p, 8, 12, 20, 30), by(p, 14, 30, 50, 90)), both = ri(1, Math.max(1, Math.floor(T0 / 5))), a1 = ri(both + 1, Math.floor(T0 / 2) + both), b1 = ri(both + 1, Math.floor(T0 / 2) + both);
    const ids = []; for (let i = 0; i < T0; i++) ids.push({ A: false, B: false });
    let idx = 0; for (let i = 0; i < both; i++) { ids[idx].A = ids[idx].B = true; idx++; } for (let i = 0; i < a1 - both && idx < T0; i++) { ids[idx++].A = true; } for (let i = 0; i < b1 - both && idx < T0; i++) { ids[idx++].B = true; }
    if (idx >= T0) return gVenn(p)();
    const cntA = ids.filter(x => x.A).length, cntB = ids.filter(x => x.B).length, none = ids.filter(x => !x.A && !x.B).length, onlyA = ids.filter(x => x.A && !x.B).length;
    const a = pick([['soccer', 'swimming'], ['dogs', 'cats'], ['pizza', 'pasta'], ['art', 'music']]), sc = pick(['A class', 'A camp', 'A club']);
    if (rnd() < .6) return { t: `${sc} has ${T0} children. ${cntA} like ${a[0]}, ${cntB} like ${a[1]}, and ${both} like both. How many like neither?`, a: none, m: [[T0 - cntA - cntB, 'overlap-twice', `The ${both} who like both were taken away twice (they are in both groups). Add them back once.`], [cntA + cntB - both, 'other-part', `${cntA + cntB - both} children like at least one. Take that away from ${T0}.`]], w: [T0 - cntA - cntB, T0 - cntA - cntB + 2 * both, cntA + cntB - both, none + 1, none - 1], e: `Children who like at least one: ${cntA} + ${cntB} − ${both} = ${cntA + cntB - both} (the ${both} who like both were counted twice). ${T0} − ${cntA + cntB - both} = ${none}.` };
    return { t: `In a group of ${T0} children, ${cntA} like ${a[0]}, ${cntB} like ${a[1]}, and ${none} like neither. How many like ${a[0]} but not ${a[1]}?`, a: onlyA, m: [[cntA, 'overlap-twice', `${cntA} includes the children who like both. Take those away.`]], w: [cntA, cntA - none, onlyA + 1, both, onlyA - 1], e: `Children who like at least one: ${T0} − ${none} = ${T0 - none}. Those who like both: ${cntA} + ${cntB} − ${T0 - none} = ${both}. Only ${a[0]}: ${cntA} − ${both} = ${onlyA}.` };
  };

  /* averages */
  const gAvg = p => () => {
    const kind = pick(by(p, ['mean'], ['mean', 'missing'], ['missing', 'raise', 'mean'], ['raise', 'missing', 'median']));
    if (kind === 'mean') { const n = ri(3, 5), m = ri(by(p, 3, 4, 8, 10), by(p, 9, 15, 40, 50)), xs = []; let sum = m * n; for (let i = 0; i < n - 1; i++) { const x = Math.max(1, m + ri(-4, 4)); xs.push(x); } const last = m * n - xs.reduce((a, b) => a + b, 0); if (last < 1) return gAvg(p)(); xs.push(last); const arr = shuf(xs); chk(arr.reduce((a, b) => a + b, 0) / n, m, 'mean'); return { t: `Find the average (mean) of these numbers: ${arr.join(', ')}.`, a: m, w: [m + 1, m - 1, Math.max(...arr), Math.min(...arr), sum], m: [[sum, 'total-not-average', `${sum} is the total. Divide it by ${n} to share it out evenly.`]], e: `Add them: ${arr.join(' + ')} = ${sum}. Divide by ${n}: ${sum} ÷ ${n} = ${m}.` }; }
    if (kind === 'missing') { const n = ri(4, 6), m = ri(by(p, 5, 8, 10, 12), by(p, 12, 20, 40, 60)), xs = []; for (let i = 0; i < n - 1; i++) xs.push(Math.max(1, m + ri(-5, 5))); const last = m * n - xs.reduce((a, b) => a + b, 0); if (last < 1) return gAvg(p)(); return { t: `${NM(1)[0]} scored ${xs.join(', ')} on ${n - 1} quizzes. What must the score on the ${n}th quiz be for the average of all ${n} quizzes to be ${m}?`, a: last, w: [m, last + n, last - 1, last + 1, m * n], m: [[m * n, 'one-step', `${m * n} is the total all ${n} scores need. Take away the scores you already have.`], [m, 'other-part', `${m} is the average wanted, not the score needed. Find the total first.`]], e: `${n} quizzes with an average of ${m} need a total of ${n} × ${m} = ${m * n}. ${xs.join(' + ')} = ${xs.reduce((a, b) => a + b, 0)}, so the last score is ${m * n} − ${xs.reduce((a, b) => a + b, 0)} = ${last}.` }; }
    if (kind === 'raise') { const n = ri(3, 6), m = ri(by(p, 5, 8, 10, 12), by(p, 12, 20, 40, 60)), up = ri(1, 4), fifth = (m + up) * (n + 1) - m * n; return { t: `The average of ${n} numbers is ${m}. When a new number is added, the average of all ${n + 1} numbers becomes ${m + up}. What is the new number?`, a: fifth, w: [m + up, fifth - up, fifth + 1, up * (n + 1), m * n], m: [[m + up, 'other-part', `${m + up} is the new average, not the new number. Compare the totals before and after.`]], e: `The first ${n} numbers add to ${n} × ${m} = ${m * n}. All ${n + 1} numbers add to ${n + 1} × ${m + up} = ${(n + 1) * (m + up)}. The new number is ${(n + 1) * (m + up)} − ${m * n} = ${fifth}.` }; }
    const n = pick([5, 7]), xs = shuf(Array.from({ length: n }, () => ri(by(p, 1, 3, 5, 8), by(p, 20, 40, 60, 90)))), sorted = xs.slice().sort((a, b) => a - b), med = sorted[(n - 1) / 2];
    return { t: `What is the median (the middle number when they are put in order) of: ${xs.join(', ')}?`, a: med, m: [[xs[(n - 1) / 2], 'median-unsorted', `That is the middle of the list as it is written. Put the numbers in order first.`]], w: [sorted[0], sorted[n - 1], xs[(n - 1) / 2], Math.round(xs.reduce((a, b) => a + b, 0) / n), sorted[(n - 1) / 2 + 1]], e: `In order: ${sorted.join(', ')}. The middle one is ${med}.` };
  };

  /* time arithmetic */
  const gTime = p => () => {
    const fm = (m) => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mi = m % 60, ap = h >= 12 ? 'PM' : 'AM'; return `${(h % 12) || 12}:${String(mi).padStart(2, '0')} ${ap}`; };
    const step = by(p, 30, 15, 5, 5), s = (ri(7, 15) * 60) + ri(0, 59 / step | 0) * step;
    const dur = ri(by(p, 1, 2, 3, 3), by(p, 4, 8, 12, 15)) * step + (p >= 3 ? ri(0, 2) * 10 : 0), end = s + dur;
    const h = Math.floor(dur / 60), m = dur % 60, durTxt = (h ? h + ' hour' + (h > 1 ? 's' : '') : '') + (h && m ? ' ' : '') + (m ? m + ' minutes' : '');
    if (isNum() || rnd() < .5) { chk(((end - s) + 1440) % 1440, dur, 'time diff'); return { t: `A show begins at ${fm(s)} and ends at ${fm(end)}. How many minutes long is the show?`, a: dur, w: [dur + 10, dur - 10, dur + 30, Math.abs(end % 60 - s % 60), dur + 5, dur + 60], m: [[Math.abs(end % 60 - s % 60), 'minutes-only', `That only compares the minutes. Count the hours in between too (1 hour = 60 minutes).`]], e: `From ${fm(s)} to ${fm(end)} is ${durTxt}, which is ${dur} minutes.` }; }
    const wrong = [end + step, end - step, end + 60, end - 60, end + 2 * step, end + 30].map(fm);
    return { t: `A movie starts at ${fm(s)} and lasts ${durTxt}. At what time does it end?`, a: fm(end), ch: [fm(end), ...[...new Set(wrong)].filter(x => x !== fm(end)).slice(0, 4)], e: `${fm(s)} plus ${durTxt} is ${fm(end)}.` };
  };

  /* which expression is largest? */
  const gLargest = p => () => {
    const hi = by(p, 6, 9, 12, 15), mk2 = () => { const k = ri(0, by(p, 1, 3, 4, 4)); const a = ri(2, hi), b = ri(2, hi), c = ri(1, hi); return k === 0 ? [`${a} + ${b}`, a + b] : k === 1 ? [`${a} + ${b} + ${c}`, a + b + c] : k === 2 ? [`${a} ${X} ${b}`, a * b] : k === 3 ? [`${a} ${X} ${b} ${MINUS} ${Math.min(c, a * b - 1)}`, a * b - Math.min(c, a * b - 1)] : [`(${a} + ${b}) ${X} ${c}`, (a + b) * c]; };
    let ex = [], g = 0; while (ex.length < 5 && g++ < 200) { const e = mk2(); if (!ex.some(x => x[1] === e[1])) ex.push(e); }
    if (ex.length < 5) return gLargest(p)();
    ex.forEach(e => chk(Function('return ' + e[0].replace(/×/g, '*').replace(/−/g, '-'))(), e[1], 'expr'));
    const big = rnd() < .6, best = ex.reduce((a, b) => (big ? b[1] > a[1] : b[1] < a[1]) ? b : a);
    if (isNum()) return { t: `Look at these: ${ex.map(e => e[0]).join(' ; ')}. What is the ${big ? 'greatest' : 'smallest'} value among them?`, a: best[1], e: `Work each one out: ${ex.map(e => e[0] + ' = ' + e[1]).join('; ')}.` };
    return { t: `Which of these has the ${big ? 'greatest' : 'smallest'} value?`, a: best[0], ch: ex.map(e => e[0]), e: `Work each one out: ${ex.map(e => e[0] + ' = ' + e[1]).join('; ')}.` };
  };

  /* arranging digits */
  const gArrange = p => () => {
    const ds = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, p === 1 ? 3 : 4).sort((a, b) => a - b);
    const perms = []; const gen = (a, k) => { if (k === a.length) { perms.push(a.slice()); return; } for (let i = k; i < a.length; i++) { [a[k], a[i]] = [a[i], a[k]]; gen(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; } }; gen(ds.slice(), 0);
    const kinds = by(p, ['big', 'small'], ['big', 'small', 'sum'], ['sum', 'even', 'diff', 'small'], ['sum', 'even', 'diff', 'multi4']);
    const kind = pick(kinds), num = a => +a.join('');
    if (kind === 'big' || kind === 'small') { const vals = perms.map(num), a = kind === 'big' ? Math.max(...vals) : Math.min(...vals); chk(a, num(ds.slice().sort((x, y) => kind === 'big' ? y - x : x - y)), 'arr'); return { t: `Use each of the digits ${list(ds)} exactly once. What is the ${kind === 'big' ? 'largest' : 'smallest'} number you can make?`, a, w: shuf(vals.filter(v => v !== a)).slice(0, 4), e: `Put the ${kind === 'big' ? 'biggest' : 'smallest'} digit in the highest place and so on: ${a}.` }; }
    if (kind === 'sum') { let best = 0; perms.forEach(pm => { const s = pm[0] * 10 + pm[1] + pm[2] * 10 + pm[3]; if (s > best) best = s; }); const srt = ds.slice().sort((x, y) => y - x), f = 10 * (srt[0] + srt[1]) + srt[2] + srt[3]; chk(best, f, 'sum arr'); return { t: `Use each of the digits ${list(ds)} exactly once to make two 2-digit numbers. What is the largest sum you can get?`, a: best, w: [best - 9, best - 18, best + 9, 10 * (srt[0] + srt[3]) + srt[1] + srt[2]], e: `The two biggest digits, ${srt[0]} and ${srt[1]}, go in the tens places. The other two, ${srt[2]} and ${srt[3]}, go in the ones places. The sum is 10 × (${srt[0]} + ${srt[1]}) + ${srt[2]} + ${srt[3]} = ${best}.` }; }
    if (kind === 'diff') { let best = 0; perms.forEach(pm => { const d = Math.abs((pm[0] * 10 + pm[1]) - (pm[2] * 10 + pm[3])); if (d > best) best = d; }); return { t: `Use each of the digits ${list(ds)} exactly once to make two 2-digit numbers. What is the largest difference you can get by subtracting one from the other?`, a: best, w: [best - 9, best + 9, best - 18, best - 1], e: `Make one number as big as possible and the other as small as possible, then subtract. The best difference is ${best}.` }; }
    if (kind === 'even') { const ev = perms.map(num).filter(v => v % 2 === 0); if (!ev.length) return gArrange(p)(); const a = Math.max(...ev); return { t: `Use each of the digits ${list(ds)} exactly once. What is the largest even number you can make?`, a, w: shuf(perms.map(num).filter(v => v !== a)).slice(0, 4), e: `The last digit must be even. Try each even digit last and put the other digits in the largest order. The best is ${a}.` }; }
    const m = perms.map(num).filter(v => v % 4 === 0); if (!m.length) return gArrange(p)(); const a = Math.min(...m);
    return { t: `Use each of the digits ${list(ds)} exactly once. What is the smallest number you can make that is a multiple of 4?`, a, w: shuf(perms.map(num).filter(v => v !== a)).slice(0, 4), e: `A number is a multiple of 4 when its last two digits make a multiple of 4. Checking the arrangements, the smallest is ${a}.` };
  };

  /* sums of sequences */
  const gGauss = p => () => {
    const kind = pick(['all', 'even', 'odd', 'alt']), n = ri(by(p, 5, 8, 10, 20), by(p, 10, 20, 100, 100));
    if (kind === 'all') { let s = 0; for (let i = 1; i <= n; i++) s += i; chk(s, n * (n + 1) / 2, 'gauss'); return { t: `What is 1 + 2 + 3 + … + ${n}?`, a: s, w: [s - n, s + n, n * n, s + 1, n * (n + 1)], m: [[n * (n + 1), 'pairs-twice', `${n} × ${n + 1} is two copies of the sum. Halve it.`]], e: `Pair the first and last: 1 + ${n} = ${n + 1}, 2 + ${n - 1} = ${n + 1}, and so on. There are ${n / 2} pairs${n % 2 ? ' (half-pairs for odd counts)' : ''}: ${n} × ${n + 1} ÷ 2 = ${s}.` }; }
    if (kind === 'even') { let s = 0; for (let i = 1; i <= n; i++) s += 2 * i; chk(s, n * (n + 1), 'even sum'); return { t: `What is the sum of the first ${n} even numbers: 2 + 4 + 6 + … + ${2 * n}?`, a: s, w: [n * n, s - n, s + 2, n * (n + 1) / 2, s + n], e: `It is double 1 + 2 + … + ${n}, which is ${n * (n + 1) / 2}. Double: ${s}.` }; }
    if (kind === 'odd') { let s = 0; for (let i = 1; i <= n; i++) s += 2 * i - 1; chk(s, n * n, 'odd sum'); return { t: `What is the sum of the first ${n} odd numbers: 1 + 3 + 5 + … + ${2 * n - 1}?`, a: s, w: [n * (n + 1), s - n, s + n, 2 * n - 1, s + 1], e: `The sum of the first ${n} odd numbers is ${n} × ${n} = ${s}. (1 + 3 = 4, 1 + 3 + 5 = 9, …)` }; }
    const m = 2 * ri(by(p, 3, 5, 10, 20), by(p, 8, 15, 50, 60)); let s = 0; for (let i = 1; i <= m; i++) s += i % 2 ? i : -i; chk(s, -m / 2, 'alt');
    const m2 = m; return { t: `What is 1 ${MINUS} 2 + 3 ${MINUS} 4 + … + ${m2 - 1} ${MINUS} ${m2}? Give the size of the answer (ignore the minus sign).`, a: m2 / 2, w: [m2, m2 / 2 + 1, m2 / 2 - 1, 1, 0], e: `Group in pairs: (1 − 2) + (3 − 4) + … Each pair is −1. There are ${m2 / 2} pairs, so the total is −${m2 / 2}; its size is ${m2 / 2}.` };
  };

  /* fractions, ratios, percents */
  const gFrac = p => () => {
    const kind = pick(by(p, ['half'], ['half', 'whole'], ['whole', 'pct', 'ratio', 'part'], ['whole', 'pct', 'ratio', 'part', 'sale']));
    if (kind === 'half') { const k = pick([2, 3, 4, 5, 6]), n = ri(2, by(p, 8, 10, 12, 12)), tot = k * n, j = pick([2, 3, 4, 5, 6].filter(v => v !== k && tot % v === 0)) || 2; return { t: `One ${['', '', 'half', 'third', 'fourth', 'fifth', 'sixth'][k]} of a number is ${n}. What is one ${['', '', 'half', 'third', 'fourth', 'fifth', 'sixth'][j]} of the number?`, a: tot / j, w: [n, tot, tot / j + 1, n * j, tot / j - 1], m: [[tot, 'part-for-whole', `${tot} is the whole number. The question asks for one part of it.`]], e: `The number is ${k} × ${n} = ${tot}. One ${['', '', 'half', 'third', 'fourth', 'fifth', 'sixth'][j]} of ${tot} is ${tot / j}.` }; }
    if (kind === 'whole') { const d = ri(3, by(p, 5, 6, 8, 10)), nu = ri(2, d - 1), u = ri(2, by(p, 6, 8, 12, 14)), part = nu * u; return { t: `${nu}/${d} of a number is ${part}. What is the number?`, a: d * u, w: [part, d * u + u, part * d, part + d - nu, (d - nu) * u], m: [[part, 'part-for-whole', `${part} is only ${nu}/${d} of the number. Find one part, then all ${d} parts.`], [part * d, 'one-step', `${part} is ${nu} parts, not 1 part. Divide by ${nu} first.`]], e: `${nu} parts equal ${part}, so 1 part is ${part} ÷ ${nu} = ${u}. All ${d} parts: ${d} × ${u} = ${d * u}.` }; }
    if (kind === 'pct') { const pc = pick([10, 20, 25, 50, 75, 5, 30, 40]), base = pick([20, 40, 60, 80, 100, 120, 200, 240, 400]), a = base * pc / 100; if (!Number.isInteger(a)) return gFrac(p)(); chk(Math.round(base * pc / 100), a, 'pct'); return { t: `What is ${pc}% of ${base}?`, a, w: [base - a, a + 10, base / pc, a * 2, a - 5 > 0 ? a - 5 : a + 5], m: [[base - a, 'other-part', `${base - a} is what is left after taking away ${pc}%. The question asks for ${pc}% of ${base}.`]], e: `${pc}% means ${pc} out of 100. ${base} × ${pc} ÷ 100 = ${a}.` }; }
    if (kind === 'ratio') { const a1 = ri(1, 5), b1 = ri(2, 6), u = ri(2, 9), tot = (a1 + b1) * u, askA = rnd() < .5; return { t: `In a class the ratio of boys to girls is ${a1} : ${b1}. There are ${tot} children in all. How many ${askA ? 'boys' : 'girls'} are there?`, a: askA ? a1 * u : b1 * u, m: [[askA ? b1 * u : a1 * u, 'other-part', `That is the number of ${askA ? 'girls' : 'boys'}. The question asks for the ${askA ? 'boys' : 'girls'}.`], [tot / 2, 'equal-share', `The ratio is ${a1} : ${b1}, not 1 : 1, so don't split the class in half.`]], w: [askA ? b1 * u : a1 * u, tot / 2, u, tot - u, (askA ? a1 : b1) * u + u], e: `${a1} + ${b1} = ${a1 + b1} equal parts. ${tot} ÷ ${a1 + b1} = ${u} per part. ${askA ? 'Boys' : 'Girls'}: ${askA ? a1 : b1} × ${u} = ${askA ? a1 * u : b1 * u}.` }; }
    if (kind === 'part') { const tot = ri(3, 10) * 12, f1 = pick([[1, 2], [1, 3], [1, 4], [1, 6]]), f2 = pick([[1, 3], [1, 4], [1, 6], [1, 12]].filter(f => f[1] !== f1[1])); const x = tot / f1[1], y = tot / f2[1], rest = tot - x - y; return { t: `A bookshelf holds ${tot} books. ${f1[0]}/${f1[1]} are mysteries and ${f2[0]}/${f2[1]} are comics. The rest are storybooks. How many storybooks are there?`, a: rest, w: [x + y, x, y, rest + 1, rest - 1], m: [[x + y, 'one-step', `${x + y} is the mysteries and comics together. Take them away from ${tot}.`]], e: `Mysteries: ${tot} ÷ ${f1[1]} = ${x}. Comics: ${tot} ÷ ${f2[1]} = ${y}. ${tot} − ${x} − ${y} = ${rest}.` }; }
    const pr = pick([20, 25, 40, 50]), pc = pick([10, 20, 25, 50]), price = pick([20, 40, 60, 80, 100, 120, 200]), off = price * pc / 100; if (!Number.isInteger(off)) return gFrac(p)();
    return { t: `A jacket costs $${price}. It is on sale for ${pc}% off. What is the sale price in dollars?`, a: price - off, w: [off, price + off, price - off + 5, price - pc, price - off - 5], m: [[off, 'one-step', `$${off} is the discount. Take it off the price.`], [price + off, 'op-swap', `On sale means cheaper: take the ${pc}% off.`]], e: `${pc}% of ${price} is ${off}. ${price} − ${off} = ${price - off}.` };
  };

  /* ages */
  const gAges = p => () => {
    const kind = pick(by(p, ['older'], ['older', 'times'], ['times', 'future', 'older'], ['future', 'times', 'sum']));
    const nm = NM(2);
    if (kind === 'older') { const b = ri(3, 9), d = ri(2, by(p, 4, 6, 8, 10)), tgt = b + ri(2, by(p, 5, 9, 12, 15)); return { t: `${nm[0]} is ${b} years old. ${nm[1]} is ${d} years older than ${nm[0]}. How old will ${nm[1]} be when ${nm[0]} is ${tgt}?`, a: tgt + d, w: [tgt, tgt - d, b + d, tgt + d + 1, tgt + d - 1], m: [[tgt, 'other-part', `${tgt} is ${nm[0]}'s age then. ${nm[1]} is always ${d} years older.`], [b + d, 'one-step', `${b + d} is ${nm[1]}'s age now. Both of them get older.`]], e: `${nm[1]} is always ${d} years older. When ${nm[0]} is ${tgt}, ${nm[1]} is ${tgt} + ${d} = ${tgt + d}.` }; }
    if (kind === 'times') { const y = ri(2, by(p, 8, 12, 15, 20)), m = ri(2, by(p, 3, 4, 5, 6)), s = y * (m + 1); let found = -1; for (let v = 1; v <= s; v++) if (v + m * v === s) found = v; chk(found, y, 'ages times'); return { t: `${nm[0]} is ${m} times as old as ${nm[1]}. Together their ages add up to ${s}. How old is ${nm[1]}?`, a: y, w: [s - y, m * y, s / 2, y + 1, y - 1], m: [[s - y, 'other-part', `${s - y} is ${nm[0]}'s age. The question asks for ${nm[1]}.`], [s / 2, 'equal-share', `They are not the same age: ${nm[0]} is ${m} times as old. Think of ${m + 1} equal parts.`]], e: `${nm[1]} is 1 part and ${nm[0]} is ${m} parts, so there are ${m + 1} parts in all. ${s} ÷ ${m + 1} = ${y}.` }; }
    if (kind === 'future') { const s0 = ri(by(p, 3, 5, 6, 8), by(p, 8, 10, 14, 16)), t0 = ri(2, 6), k = ri(2, 4), diff = (k - 1) * (s0 + t0); let found = -1; for (let v = 1; v < 100; v++) if (v + diff + t0 === k * (v + t0)) found = v; chk(found, s0, 'ages future');
      return { t: `${nm[0]} is ${diff} years older than ${nm[1]}. In ${t0} years, ${nm[0]} will be ${k} times as old as ${nm[1]}. How old is ${nm[1]} now?`, a: s0, w: [s0 + t0, diff / (k - 1), s0 + 1, s0 - 1, diff - s0], e: `In ${t0} years the age gap is still ${diff}. Then ${nm[1]} is ${diff} ÷ ${k - 1} = ${diff / (k - 1)} and ${nm[0]} is ${k} times that. ${nm[1]} is ${diff / (k - 1)} − ${t0} = ${s0} now.` }; }
    const y = ri(5, 15), d = ri(20, 35), n = ri(2, 8); return { t: `A parent is ${d} years older than a child. The child is ${y} now. How old will the parent be when the child is ${y + n}?`, a: y + d + n, w: [y + n, d + n, y + d, y + d + n + 1], e: `The parent is always ${d} years older: ${y + n} + ${d} = ${y + d + n}.` };
  };

  /* ---------- MPA-27: new problem families (truth-tellers, cryptarithms, folding and figures, two-step stories) ---------- */
  const says = lines => `<div class="says">${lines.join('')}</div>`;
  const quote = (nm, s) => `<div><b>${nm}:</b> “${s}”</div>`;

  /* "Who did it?": each child says one thing, and exactly one tells the truth (or exactly one lies). Try each suspect. */
  const gCulprit = p => () => {
    const n = by(p, 3, 3, 4, 4), P = NM(n), deed = pick(['ate the last cookie', 'broke the vase', 'hid the TV remote', 'let the dog out', 'spilled the paint']);
    const mode = p === 1 ? 'lie1' : pick(['truth1', 'lie1']), want = mode === 'truth1' ? 1 : n - 1;
    const say = st => st.k === 'me' ? 'I did not do it.' : st.k === 'is' ? `${P[st.j]} did it.` : st.k === 'not' ? `${P[st.j]} did not do it.` : `It was ${P[st.j]} or ${P[st.j2]}.`;
    const val = (st, i, c) => st.k === 'me' ? c !== i : st.k === 'is' ? c === st.j : st.k === 'not' ? c !== st.j : (c === st.j || c === st.j2);
    for (let tries = 0; tries < 400; tries++) {
      const sts = P.map((_, i) => { const o = P.map((_, j) => j).filter(j => j !== i), j = pick(o), k = pick(p >= 3 ? ['me', 'is', 'not', 'or'] : ['me', 'is', 'not']); return k === 'or' ? { k, j, j2: pick(o.filter(x => x !== j)) } : { k, j }; });
      /* method 1: suppose each child did it and count the true statements */
      const fits = P.map((_, c) => sts.filter((st, i) => val(st, i, c)).length === want);
      if (fits.filter(Boolean).length !== 1) continue;
      const c = fits.indexOf(true);
      /* method 2: for each statement, mark every suspect that makes it true, then tally per suspect */
      const tally = P.map(() => 0); sts.forEach((st, i) => P.forEach((_, s) => { if (val(st, i, s)) tally[s]++; }));
      chk(tally.filter(x => x === want).length === 1 && tally.indexOf(want) === c, true, 'culprit');
      const rule = mode === 'truth1' ? 'Only one of them is telling the truth.' : 'Only one of them is lying. The others tell the truth.';
      const cases = P.map((nm, s) => { const tr = sts.filter((st, i) => val(st, i, s)).length; return `if ${nm} did it, ${tr} statement${tr === 1 ? ' is' : 's are'} true${s === c ? ' ✔' : ''}`; }).join('; ');
      const ask = isNum() ? `The children are numbered 1 to ${n} in the order they speak. What is the number of the child who ${deed}?` : `Who ${deed}?`;
      return { t: `One of ${list(P)} ${deed}. ${rule}${says(P.map((nm, i) => quote(nm, say(sts[i]))))}${ask}`, a: isNum() ? c + 1 : P[c], ch: P, s: 'cases',
        e: `Suppose each child did it and count the true statements: ${cases}. We need exactly ${want} true statement${want > 1 ? 's' : ''}, and that only happens when ${P[c]} did it.` };
    }
    return gCulprit(p)();
  };

  /* knights (always tell the truth) and knaves (always lie) */
  const gKnights = p => () => {
    const n = p === 2 && L() < 3 ? 2 : 3, P = NM(n), kind = x => x ? 'knight' : 'knave';
    const TY = [
      { f: (a, i, j) => !a[j], s: j => `${P[j]} is a knave.`, o: 1 },
      { f: (a, i, j) => a[j], s: j => `${P[j]} is a knight.`, o: 1 },
      { f: (a, i, j) => a[i] === a[j], s: j => `${P[j]} and I are the same kind.`, o: 1 },
      { f: (a, i, j) => a[i] !== a[j], s: j => `${P[j]} and I are different kinds.`, o: 1 },
      { f: a => a.every(x => !x), s: () => n === 2 ? 'We are both knaves.' : 'We are all knaves.' },
      { f: a => a.filter(Boolean).length === 1, s: () => 'Exactly one of us is a knight.' },
      { f: a => a.some(x => !x), s: () => 'At least one of us is a knave.' }
    ];
    const all = []; for (let m = 0; m < 1 << n; m++) all.push(P.map((_, i) => !!(m >> i & 1)));
    for (let tries = 0; tries < 400; tries++) {
      const truth = pick(all);
      const sts = P.map((_, i) => { const opts = []; TY.forEach((tp, ti) => { if (tp.o) P.forEach((_, j) => { if (j !== i && tp.f(truth, i, j) === truth[i]) opts.push({ ti, j }); }); else if (tp.f(truth, i) === truth[i]) opts.push({ ti, j: -1 }); }); return pick(opts); });
      const holds = a => sts.every((st, i) => TY[st.ti].f(a, i, st.j) === a[i]);
      const sols = all.filter(holds);           /* method 1: try all 2^n ways */
      if (sols.length !== 1) continue;
      chk(sols[0].join(), truth.join(), 'knights');  /* method 2: the one way left is the one the puzzle was built from */
      const text = st => TY[st.ti].s(st.j), kn = truth.filter(Boolean).length;
      const alt = truth.slice(); alt[0] = !alt[0];
      const bad = sts.findIndex((st, i) => TY[st.ti].f(alt, i, st.j) !== alt[i]);
      const why = bad < 0 ? '' : ` Any other way breaks a rule. For example, if ${P[0]} were a ${kind(alt[0])}, ${P[bad]}'s words “${text(sts[bad])}” would be ${TY[sts[bad].ti].f(alt, bad, sts[bad].j) ? 'true' : 'false'}, but ${P[bad]} would be a ${kind(alt[bad])}.`;
      const check = P.map((nm, i) => `${nm} is a ${kind(truth[i])}, and “${text(sts[i])}” is ${truth[i] ? 'true' : 'false'} ✔`).join('; ');
      const intro = `On an island, knights always tell the truth and knaves always lie. You meet ${list(P)}.${says(P.map((nm, i) => quote(nm, text(sts[i]))))}`;
      const e = `Suppose each person is a knight or a knave and check every statement. Only one way works: ${check}.${why}`;
      const one = !isNum() && (kn === 1 || n - kn === 1) && rnd() < .6;
      if (one) { const k1 = kn === 1, idx = truth.indexOf(k1); return { t: `${intro}Which one of them is the only ${k1 ? 'knight' : 'knave'}?`, a: P[idx], ch: P, s: 'cases', e }; }
      return { t: `${intro}How many of them are knights?`, a: kn, w: P.map((_, i) => i).concat([n]).filter(x => x !== kn), max: n, s: 'cases', e };
    }
    return gKnights(p)();
  };

  /* cryptarithms: letters stand for digits in an addition; built from digits, then solved again by trying every digit */
  const gCrypt = p => () => {
    const TPL = by(p, [['A', 'A', 'A'], ['AB', 'B'], ['AB', 'A'], ['A', 'B', 'B'], ['AA', 'A']],
      [['AB', 'B'], ['AB', 'BA'], ['AB', 'AB'], ['AA', 'B'], ['AB', 'AB', 'AB'], ['AB', 'CB']],
      [['AB', 'BA'], ['ABC', 'BC'], ['AB', 'AB', 'AB'], ['ABC', 'CBA'], ['AB', 'CD'], ['ABB', 'AB']],
      [['AB', 'BA'], ['ABC', 'ABC'], ['ABC', 'CBA'], ['AB', 'BA', 'AB'], ['ABB', 'AB'], ['ABC', 'BC']]);
    const newP = by(p, .3, .5, .7, .8), maxL = p === 4 ? 5 : 4;
    const num = (w, vv) => w.split('').reduce((s, ch) => s * 10 + (/\d/.test(ch) ? +ch : vv[ch]), 0);
    for (let tries = 0; tries < 300; tries++) {
      const add = pick(TPL), letters = [...new Set(add.join(''))], v = {};
      shuf([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, letters.length).forEach((d, i) => v[letters[i]] = d);
      if (add.some(w => w.length > 1 && v[w[0]] === 0)) continue;
      const sum = add.reduce((s, w) => s + num(w, v), 0), back = {}, lets = letters.slice(), extra = ['C', 'D', 'E', 'F', 'G'].filter(x => !letters.includes(x));
      letters.forEach(x => back[v[x]] = x);
      let pat = '';
      String(sum).split('').map(Number).forEach(d => { if (back[d] !== undefined) pat += back[d]; else if (rnd() < newP && extra.length) { const x = extra.shift(); back[d] = x; v[x] = d; lets.push(x); pat += x; } else pat += d; });
      if (!/[A-Z]/.test(pat) || lets.length > maxL) continue;
      /* method 1: try every assignment of different digits to the letters */
      const lead = new Set(add.concat([pat]).filter(w => w.length > 1).map(w => w[0]).filter(x => /[A-Z]/.test(x)));
      const sols = [], cur = {}, used = new Set();
      const rec = k => {
        if (sols.length > 1) return;
        if (k === lets.length) { if (add.reduce((s, w) => s + num(w, cur), 0) === num(pat, cur)) sols.push(Object.assign({}, cur)); return; }
        for (let d = lead.has(lets[k]) ? 1 : 0; d <= 9; d++) if (!used.has(d)) { used.add(d); cur[lets[k]] = d; rec(k + 1); used.delete(d); }
      };
      rec(0);
      if (sols.length !== 1) continue;
      /* method 2: column addition with carries, right to left, must rebuild the answer digit by digit */
      const width = Math.max(pat.length, ...add.map(w => w.length)); let carry = 0, col = '';
      for (let i = 1; i <= width; i++) { let s = carry; add.forEach(w => { const ch = w[w.length - i]; if (ch) s += /\d/.test(ch) ? +ch : v[ch]; }); col = (s % 10) + col; carry = Math.floor(s / 10); }
      if (carry) col = carry + col;
      chk(String(Number(col)), String(num(pat, v)), 'crypt columns');
      chk(lets.map(x => sols[0][x]).join(), lets.map(x => v[x]).join(), 'crypt unique');
      const sp = w => w.split('').join(' ');
      const rows = add.map((w, i) => `<tr><td>${i === add.length - 1 ? '+' : ''}</td><td>${sp(w)}</td></tr>`).join('') + `<tr class="sum"><td></td><td>${sp(pat)}</td></tr>`;
      const vis = `<table class="crypt" role="img" aria-label="${add.join(' plus ')} equals ${pat}">${rows}</table>`;
      const askNum = rnd() < .35 && add[0].length > 1, target = askNum ? add[0] : pick(lets), a = askNum ? num(add[0], v) : v[target];
      const digits = /\d/.test(pat) ? ' The digits already shown are ordinary digits.' : '';
      return { t: `In this addition, each letter stands for a digit. The same letter is always the same digit, and different letters are different digits. A number never starts with 0.${digits} ${askNum ? `What number is ${target}?` : `What digit is ${target}?`}`, v: vis, a, s: 'guess',
        w: askNum ? [a + 1, a - 1, Number(String(a).split('').reverse().join('')), a + 10] : [a + 1, a - 1, (a + 5) % 10, 9 - a], max: askNum ? undefined : 9,
        n: `Start with the column that tells you the most. When ${add.length} numbers are added, the carry into the next column is at most ${add.length - 1}.`,
        e: `Try digits column by column and check each guess. Only one way works: ${lets.map(x => `${x} = ${v[x]}`).join(', ')}. Check: ${add.map(w => num(w, v)).join(' + ')} = ${sum}.` };
    }
    return { t: 'In this addition, each letter stands for a digit. What digit is A?', v: '<table class="crypt" role="img" aria-label="A plus A plus A equals 1 A"><tr><td></td><td>A</td></tr><tr><td></td><td>A</td></tr><tr><td>+</td><td>A</td></tr><tr class="sum"><td></td><td>1 A</td></tr></table>', a: 5, w: [4, 6, 1, 3], s: 'guess', e: 'A + A + A = 10 + A, so A + A = 10 and A = 5. Check: 5 + 5 + 5 = 15.' };
  };

  /* paper folding: punch holes through folded paper, count creases, cut a folded strip; checked by unfolding step by step */
  const gFold = p => () => {
    const kind = pick(by(p, ['holes', 'holes', 'strip'], ['holes', 'strip', 'cut'], ['holes', 'cut', 'strip'], ['cut', 'holes', 'strip']));
    const ord = ['', 'once', 'twice', '3 times', '4 times', '5 times', '6 times'];
    if (kind === 'holes') {
      const k = ri(by(p, 1, 2, 2, 3), by(p, 2, 3, 3, 4)), h = p >= 3 && rnd() < .5 ? 2 : 1, a = h * Math.pow(2, k);
      /* act it out: fold the unit square (left onto right, then bottom onto top, …), punch, then unfold by reflecting */
      let x0 = 0, x1 = 1, y0 = 0, y1 = 1; const folds = [];
      for (let i = 0; i < k; i++) { if (i % 2 === 0) { const m = (x0 + x1) / 2; folds.push(['x', m]); x0 = m; } else { const m = (y0 + y1) / 2; folds.push(['y', m]); y0 = m; } }
      const hole = i => [x0 + (x1 - x0) * (i ? .7 : .3), y0 + (y1 - y0) * (i ? .65 : .35)];
      let pts = []; for (let i = 0; i < h; i++) pts.push(hole(i));
      for (let i = folds.length - 1; i >= 0; i--) { const [ax, m] = folds[i]; pts = pts.concat(pts.map(([x, y]) => ax === 'x' ? [2 * m - x, y] : [x, 2 * m - y])); }
      chk(new Set(pts.map(q => q.map(z => z.toFixed(4)).join())).size, a, 'fold holes');
      const S0 = 96, X = x => 6 + x * S0, Y = y => 6 + (1 - y) * S0;
      let inner = `<rect x="6" y="6" width="${S0}" height="${S0}" fill="#fff" stroke="${COL}" stroke-width="3"/>`, fx0 = 0, fy0 = 0;
      folds.forEach(([ax, m]) => { inner += ax === 'x' ? `<line x1="${X(m)}" y1="${Y(1)}" x2="${X(m)}" y2="${Y(fy0)}" stroke="#9aa3d6" stroke-width="2" stroke-dasharray="5 4"/>` : `<line x1="${X(fx0)}" y1="${Y(m)}" x2="${X(1)}" y2="${Y(m)}" stroke="#9aa3d6" stroke-width="2" stroke-dasharray="5 4"/>`; if (ax === 'x') fx0 = m; else fy0 = m; });
      const fw = (x1 - x0) * S0, fh = (y1 - y0) * S0, ox = S0 + 44;
      inner += tx(54, S0 + 26, 'fold lines', 12, '#5d6590') + tx(ox + fw / 2, S0 + 26, 'folded, then punched', 12, '#5d6590') + `<rect x="${ox}" y="${6 + S0 - fh}" width="${fw}" height="${fh}" fill="#eef0ff" stroke="${COL}" stroke-width="3"/>`;
      for (let i = 0; i < h; i++) inner += `<circle cx="${ox + fw * (i ? .7 : .3)}" cy="${6 + S0 - fh * (i ? .65 : .35)}" r="4" fill="#1f2544"/>`;
      const how = k === 1 ? 'in half once, left side onto right side' : `in half ${ord[k]}: left onto right, then bottom onto top${k > 2 ? ', and so on, taking turns' : ''}`;
      return { t: `A square sheet of paper is folded ${how}. Then ${h === 1 ? 'one hole is' : 'two holes are'} punched through all the layers. How many holes are there when the paper is unfolded?`, v: S(ox + Math.max(fw, 70) + 50, S0 + 34, inner, '', `Left: the square sheet with dashed fold lines. Right: the folded paper with ${h === 1 ? 'one hole' : 'two holes'} punched in it.`), a, s: 'act',
        n: 'How many layers of paper are there after each fold? The punch goes through every layer.',
        w: [a / 2, h * k, a + h, a * 2, h * 2 * k], e: `Each fold doubles the layers: ${Array.from({ length: k }, (_, i) => Math.pow(2, i + 1)).join(', ')} layer${k > 1 ? 's' : ''}. ${h === 1 ? 'The punch goes' : 'Each punch goes'} through all ${Math.pow(2, k)} layers, so there are ${h > 1 ? `2 × ${Math.pow(2, k)} = ` : ''}${a} holes.` };
    }
    const n = ri(by(p, 2, 2, 3, 3), by(p, 2, 3, 4, 5)), parts = Math.pow(2, n);
    const strip = cut => { const fw = 24; let inner = `<rect x="6" y="14" width="200" height="22" fill="#fff" stroke="${COL}" stroke-width="3"/><line x1="106" y1="8" x2="106" y2="42" stroke="#9aa3d6" stroke-width="2" stroke-dasharray="5 4"/>` + tx(106, 58, 'fold in half, again and again', 12, '#5d6590');
      if (cut) inner += `<rect x="240" y="14" width="${fw}" height="22" fill="#eef0ff" stroke="${COL}" stroke-width="3"/><line x1="${240 + fw * .4}" y1="6" x2="${240 + fw * .4}" y2="44" stroke="#e03131" stroke-width="2"/>` + tx(252, 58, 'cut', 12, '#e03131');
      return S(cut ? 290 : 214, 64, inner, '', cut ? 'A long paper strip with a dashed fold line in the middle, and the small folded strip with a red cut line across it' : 'A long paper strip with a dashed fold line in the middle'); };
    if (kind === 'strip') {
      let c = 0; for (let i = 0; i < n; i++) c = 2 * c + 1;   /* each fold doubles the creases already there and adds one new crease */
      chk(c, parts - 1, 'creases');
      const askParts = rnd() < .5, a = askParts ? parts : c;
      return { t: `A long strip of paper is folded in half ${ord[n]}, always bringing the ends together. Then it is unfolded. ${askParts ? 'The fold lines split the strip into equal parts. How many parts are there?' : 'How many fold lines (creases) are on the strip?'}`, v: strip(false), a, s: 'act',
        n: 'Fold a strip of paper and count after each fold. How does the number of layers change?',
        w: askParts ? [2 * n, parts - 1, parts + 1, n + 1] : [n, parts, 2 * n, c - 1], e: `After ${n} folds the strip has ${parts} layers, so the creases split it into ${parts} equal parts. There are ${parts} − 1 = ${parts - 1} creases between them.` };
    }
    /* one cut across a folded strip: unfold by following where every point of the strip lands after the folds */
    const fold = x => { for (let i = 0; i < n; i++) x = 2 * Math.min(x, 1 - x); return x; };
    const N0 = parts * 64; let cuts = 0, prev = fold(0) - .3;
    for (let i = 1; i <= N0; i++) { const y = fold(i / N0) - .3; if ((y > 0) !== (prev > 0)) cuts++; prev = y; }
    chk(cuts + 1, parts + 1, 'strip cut');
    return { t: `A long strip of paper is folded in half ${ord[n]}, always bringing the ends together. Then one straight cut is made across the folded strip (not on a fold). How many pieces of paper are there?`, v: strip(true), a: parts + 1, s: 'act',
      n: 'How many layers does the scissors go through? Try it with a strip folded just once first.',
      w: [parts, 2 * n + 1, n + 1, parts + 2, 2 * parts], e: `After ${n} folds there are ${parts} layers, so the scissors cuts the long strip in ${parts} places. ${parts} cuts in a strip make ${parts} + 1 = ${parts + 1} pieces. (Folded once: 2 cuts, 3 pieces.)` };
  };

  /* count the triangles in a figure: lines from the top corner, plus sometimes one line across */
  const gTriCount = p => () => {
    const s = ri(by(p, 2, 2, 3, 4), by(p, 3, 4, 5, 6)), b = p >= 2 && (p >= 3 || L() === 3) && rnd() < .5 ? 2 : 1;
    /* method 1: brute force over every 3 corner points; each pair must share a drawn line and the 3 must not be on one line */
    const pts = [{ r: -1, h: -1 }]; for (let h = 0; h < b; h++) for (let r = 0; r <= s; r++) pts.push({ r, h });
    const on = (A, B) => A.r === -1 || B.r === -1 || A.r === B.r || A.h === B.h;   /* the top corner is on every line from it */
    const line3 = (A, B, C) => (A.h !== -1 && A.h === B.h && B.h === C.h) || new Set([A, B, C].filter(X => X.r !== -1).map(X => X.r)).size === 1;
    let c = 0; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) { const A = pts[i], B = pts[j], C = pts[k]; if (on(A, B) && on(B, C) && on(A, C) && !line3(A, B, C)) c++; }
    const pairs = s * (s + 1) / 2; chk(c, b * pairs, 'triangles');  /* method 2: pairs of lines from the top, times the lines across */
    const W = 180, H = 130, ax = W / 2, ay = 8, by0 = H - 8, bx = i => 10 + i * (W - 20) / s;
    let inner = ''; for (let i = 0; i <= s; i++) inner += ln(ax, ay, bx(i), by0, COL, 3);
    inner += ln(bx(0), by0, bx(s), by0, COL, 3);
    if (b === 2) { const t = .55, my = ay + (by0 - ay) * t; inner += ln(ax + (bx(0) - ax) * t, my, ax + (bx(s) - ax) * t, my, COL, 3); }
    const sizes = Array.from({ length: s }, (_, i) => s - i);
    return { t: 'How many triangles of any size are in this figure?', v: S(W, H, inner, '', `A big triangle with ${s + 1} straight lines going down from its top corner to its bottom side${b === 2 ? ', and one line across the middle from side to side' : ''}`), a: c, s: 'list',
      w: [s, s + 1, c - 1, c + 1, b * s + 1], m: b === 1 ? [[s, 'smallest-only', `${s} counts only the smallest triangles. Triangles made of 2 or more small ones count too.`]] : [], e: `Count by size along ${b === 2 ? 'each line across' : 'the bottom'}: ${sizes.join(' + ')} = ${pairs}${b === 2 ? `. The line across makes another ${pairs}, so 2 × ${pairs} = ${c}` : ''}. Another way: every triangle uses the top corner and 2 of the ${s + 1} lines from it, and ${s + 1} × ${s} ÷ 2 = ${pairs}.` };
  };

  /* two-step word problems; each answer is checked a second way (counting one at a time or repeated adding) */
  const gTwoStep = p => () => {
    const nm = NM(2), kind = pick(by(p, ['gotate', 'fewer', 'compare'], ['packs', 'compare', 'share', 'gotate'], ['packs', 'share', 'price', 'rows'], ['price', 'share', 'rows', 'packs']));
    const times = (f, a) => { let x = 0; for (let i = 0; i < a; i++) x += f; return x; };
    if (kind === 'gotate') {
      const a = ri(by(p, 5, 12, 20, 30), by(p, 12, 40, 80, 120)), b = ri(3, by(p, 9, 25, 40, 60)), c = ri(2, a + b - 2), ans = a + b - c;
      let x = a; for (let i = 0; i < b; i++) x++; for (let i = 0; i < c; i++) x--; chk(x, ans, 'gotate');
      return { t: `${nm[0]} has ${a} shells. ${nm[0]} finds ${b} more at the beach, then gives ${c} to ${nm[1]}. How many shells does ${nm[0]} have now?`, a: ans, w: [a + b, a - c, a + b + c, ans + 1], m: [[a + b, 'one-step', `${a + b} is after step 1. Then ${nm[0]} gives ${c} away.`]], e: `Step 1: ${a} + ${b} = ${a + b}. Step 2: ${a + b} − ${c} = ${ans}.` };
    }
    if (kind === 'fewer') {
      const a = ri(6, 15), d = ri(2, a - 2), ans = 2 * a - d; chk(a + (a - d), ans, 'fewer');
      return { t: `${nm[0]} has ${a} stickers. ${nm[1]} has ${d} fewer stickers than ${nm[0]}. How many stickers do they have together?`, a: ans, w: [a - d, a + d, 2 * a + d, a], m: [[a - d, 'one-step', `${a - d} is how many ${nm[1]} has. Now put both together.`], [2 * a + d, 'op-swap', `${nm[1]} has fewer, so ${nm[1]} has ${a} − ${d}, not ${a} + ${d}.`]], s: 'picture', n: `Draw a bar for ${nm[0]} and a shorter bar for ${nm[1]}. How many does ${nm[1]} have?`, e: `Step 1: ${nm[1]} has ${a} − ${d} = ${a - d}. Step 2: together ${a} + ${a - d} = ${ans}.` };
    }
    if (kind === 'compare') {
      const a = ri(by(p, 5, 15, 30, 40), by(p, 12, 40, 90, 150)), d = ri(2, by(p, 8, 20, 40, 60)), ans = 2 * a + d; chk(a + (a + d), ans, 'compare');
      return { t: `${nm[0]} read ${a} pages on Monday. On Tuesday ${nm[0]} read ${d} more pages than on Monday. How many pages did ${nm[0]} read on the two days?`, a: ans, w: [a + d, 2 * a, a + 2 * d, ans + 1], m: [[a + d, 'one-step', `${a + d} is Tuesday only. Add Monday's ${a} pages too.`]], s: 'picture', n: 'Draw a bar for Monday and a longer bar for Tuesday. How many pages is Tuesday?', e: `Step 1: Tuesday is ${a} + ${d} = ${a + d} pages. Step 2: ${a} + ${a + d} = ${ans} pages.` };
    }
    if (kind === 'packs') {
      const a = ri(3, by(p, 4, 6, 9, 12)), b = ri(by(p, 2, 4, 6, 8), by(p, 5, 8, 12, 15)), c = ri(2, a * b - 2), ans = a * b - c;
      chk(times(b, a) - c, ans, 'packs');
      return { t: `${nm[0]} buys ${a} packs of stickers. Each pack has ${b} stickers. ${nm[0]} gives ${c} stickers to ${nm[1]}. How many stickers does ${nm[0]} have left?`, a: ans, w: [a * b, a + b, a * b + c, ans + 1], m: [[a * b, 'one-step', `${a * b} is all the stickers. Then ${nm[0]} gives ${c} away.`], [a + b, 'mul-as-add', `${a} packs of ${b} is ${a} × ${b}, not ${a} + ${b}.`]], e: `Step 1: ${a} × ${b} = ${a * b} stickers. Step 2: ${a * b} − ${c} = ${ans}.` };
    }
    if (kind === 'share') {
      const k = ri(2, by(p, 3, 5, 8, 9)), q = ri(by(p, 2, 3, 5, 8), by(p, 5, 9, 12, 25)), g = ri(2, by(p, 6, 9, 15, 25)), t = k * q + g;
      let left = t - g, each = 0; while (left >= k) { left -= k; each++; } chk(each, q, 'share');
      return { t: `${nm[0]} has ${t} marbles. ${nm[0]} gives ${g} to ${nm[1]} and puts the rest into ${k} bags, with the same number in each bag. How many marbles go in each bag?`, a: q, w: [Math.round(t / k), q + g, t - g, q + 1], m: [[t - g, 'one-step', `${t - g} marbles are left after step 1. Now share them into ${k} bags.`]], e: `Step 1: ${t} − ${g} = ${t - g} marbles are left. Step 2: ${t - g} ÷ ${k} = ${q} in each bag.` };
    }
    if (kind === 'price') {
      const x = ri(by(p, 2, 3, 4, 5), by(p, 8, 12, 15, 25)), y = ri(2, by(p, 6, 9, 12, 20)), m = ri(2, by(p, 3, 3, 4, 5)), ans = (x + y) + m * x;
      chk(x + y + times(x, m), ans, 'price');
      return { t: `A ball costs $${x}. A bat costs $${y} more than the ball. ${nm[0]} buys one bat and ${m} balls. How many dollars does ${nm[0]} pay?`, a: ans, w: [y + m * x, 2 * x + y, (m + 1) * x, ans + y], m: [[y + m * x, 'one-step', `The bat costs $${y} more than the ball, so the bat is ${x} + ${y} = $${x + y}.`]], n: 'What does the bat cost? Find that first.', e: `Step 1: the bat costs ${x} + ${y} = $${x + y}. Step 2: ${m} balls cost ${m} × ${x} = $${m * x}, so ${x + y} + ${m * x} = $${ans}.` };
    }
    const r = ri(3, by(p, 5, 6, 9, 12)), c = ri(4, by(p, 6, 8, 12, 15)), e0 = ri(2, Math.min(r * c - 2, by(p, 6, 9, 15, 25))), ans = r * c - e0;
    chk(times(c, r) - e0, ans, 'rows');
    return { t: `A hall has ${r} rows of chairs with ${c} chairs in each row. ${e0} chairs are empty, and one person sits on each of the other chairs. How many people are sitting?`, a: ans, w: [r * c, r + c, r * c + e0, ans - 1], m: [[r * c, 'one-step', `${r * c} is all the chairs. ${e0} of them are empty.`], [r + c, 'mul-as-add', `${r} rows of ${c} chairs is ${r} × ${c}, not ${r} + ${c}.`]], s: 'picture', n: 'Picture the rows of chairs. How many chairs are there in all?', e: `Step 1: ${r} × ${c} = ${r * c} chairs. Step 2: ${r * c} − ${e0} = ${ans} people.` };
  };

  /* default strategy and nudge (first hint) for every generator */
  [[gSeq, 'pattern', 'How does each number change from the one before it? Write the changes between the numbers.'],
   [gRepeat, 'pattern', 'Circle one full repeating group. How many shapes are in it?'],
   [gGrow, 'pattern', 'Count the sticks in Figures 1, 2 and 3. How many sticks does each new figure add?'],
   [gOrder, 'picture', 'Draw a line and put the names on it, one clue at a time.'],
   [gLogic, 'table', 'Make a small grid of names and choices. Every “not” clue crosses out one box.'],
   [gOutfit, 'list', 'Pick one choice from the first group. How many ways can you finish from there?'],
   [gShake, 'simpler', 'Try it with just 3 first. Is each pair counted once, or twice?'],
   [gPaths, 'picture', 'Write at each dot how many ways there are to reach it. Start with the dots next to A.'],
   [gDigits, 'list', 'List the numbers in order, for example by their first digit, so none are missed.'],
   [gSquares, 'list', 'Count the smallest ones first, then the next size up, and so on.'],
   [gBack, 'back', 'What was the number just before the last step?'],
   [gSumDiff, 'picture', 'Draw the amounts as bars. Take away the extra part first, then share the rest equally.'],
   [gLegs, 'guess', 'Pretend they are all the same kind. How far off is the total, and what does one swap change?'],
   [gBalance, 'picture', 'Compare the two sides. What can you take off both sides and keep them balanced?'],
   [gMagic, 'guess', 'What must every line add up to? Find a line with only one empty box.'],
   [gSymbols, 'guess', 'Look for two lines that are almost the same. What is different between them?'],
   [gCalendar, 'pattern', 'The days of the week repeat every 7 days. How many whole weeks fit?'],
   [gUnits, 'pattern', 'Write the last digits of the first few answers. When do they start to repeat?'],
   [gPoly, 'picture', 'Trace around the outside of the shape and count each edge as you go.'],
   [gFence, 'picture', 'Draw a small version and count the posts, cuts or steps one by one.'],
   [gLshape, 'picture', 'Fill in the missing side lengths: opposite sides add up to the same total.'],
   [gTriAngle, 'sentence', 'Which angles add up to 180° (a triangle or a straight line) or 360° (a full turn)?'],
   [gVenn, 'picture', 'Draw two overlapping circles. Fill in the middle part first.'],
   [gAvg, 'sentence', 'The average times how many numbers there are gives the total. What is the total?'],
   [gTime, 'picture', 'Draw a time line and jump to the next whole hour first.'],
   [gLargest, 'guess', 'Work out each choice, or compare them without working all of them out.'],
   [gArrange, 'guess', 'Where should the biggest digit go? Try a few arrangements and compare.'],
   [gGauss, 'pattern', 'Pair the first number with the last one. What does each pair add up to?'],
   [gFrac, 'picture', 'Draw a bar split into equal parts. What is one part worth?'],
   [gAges, 'sentence', 'The difference between two ages never changes. What is the difference?'],
   [gCulprit, 'cases', 'Suppose the first child did it. How many statements would be true? Then try the next child.'],
   [gKnights, 'cases', 'Suppose the first speaker is a knight. Do all the statements still fit? Then try them as a knave.'],
   [gCrypt, 'guess', 'Start with the column that tells you the most. A carry into the next column is always small.'],
   [gFold, 'act', 'Fold a real sheet of paper, or picture each fold. How many layers are there?'],
   [gTriCount, 'list', 'Count the smallest triangles first, then the ones made of 2 pieces, then 3, and so on.'],
   [gTwoStep, 'sentence', 'What do you need to find first, before you can answer the question?']
  ].forEach(([f, s, n]) => META.set(f, { s, n }));


  /* ---------- topic map ---------- */
  const TRACKS = [
    { id: 'KA12', contest: true, fmt: 'mc', name: 'Kangaroo Prep · Grades 1–2', short: 'KA12', color: '#be490a', emoji: '🦘', p: 1, sheetNote: 'Math Kangaroo style', about: 'Multiple-choice puzzles in the style of Math Kangaroo for Grades 1–2 (Kindergarten students can take Grade 1 questions). The real contest has 24 questions in 75 minutes for grades 1–4, worth 3, 4 or 5 points each, with no penalty for wrong answers.', mock: { full: { n: 24, min: 75, label: 'Full mock · 24 questions · 75 min' }, mini: { n: 12, min: 35, label: 'Mini mock · 12 questions · 35 min' }, pts: [3, 4, 5] } },
    { id: 'KA34', contest: true, fmt: 'mc', name: 'Kangaroo Prep · Grades 3–4', short: 'KA34', color: '#c4410e', emoji: '🦘', p: 2, sheetNote: 'Math Kangaroo style', about: 'Multiple-choice puzzles in the style of Math Kangaroo for Grades 3–4. The real contest has 24 questions in 75 minutes, worth 3, 4 or 5 points each (easy, medium, hard thirds), with no penalty for wrong answers.', mock: { full: { n: 24, min: 75, label: 'Full mock · 24 questions · 75 min' }, mini: { n: 12, min: 35, label: 'Mini mock · 12 questions · 35 min' }, pts: [3, 4, 5] } },
    { id: 'KA56', contest: true, fmt: 'mc', name: 'Kangaroo Prep · Grades 5–6', short: 'KA56', color: '#c2255c', emoji: '🦘', p: 3, sheetNote: 'Math Kangaroo style', about: 'Multiple-choice puzzles in the style of Math Kangaroo for Grades 5–6. The real contest for grades 5–12 has 30 questions in 75 minutes, worth 3, 4 or 5 points each, with no penalty for wrong answers.', mock: { full: { n: 30, min: 75, label: 'Full mock · 30 questions · 75 min' }, mini: { n: 12, min: 35, label: 'Mini mock · 12 questions · 35 min' }, pts: [3, 4, 5] } },
    { id: 'MO', contest: true, fmt: 'num', name: 'Olympiad Prep · MOEMS style (Grades 4–6)', short: 'MOEMS', color: '#364fc7', emoji: '🏅', p: 4, sheetNote: 'MOEMS style', about: 'Typed-answer problems in the style of the MOEMS Division E contests (Grades 4–6). Each real monthly contest has 5 problems in 30 minutes. The questions here are original; answers are whole numbers.', mock: { full: { n: 5, min: 30, label: 'Contest mock · 5 problems · 30 min' }, mini: { n: 10, min: 60, label: 'Double mock · 10 problems · 60 min' }, pts: [1] } }
  ];
  TRACKS.forEach(tr => MP.GRADES.push(tr));

  const st = (...a) => `<div class="big" style="font-size:1.15rem;text-align:left">${a.join('<br>')}</div>`;
  const D = {
    seq: st('3, 7, 11, 15, ?', 'The numbers go up by 4. Next: 19.'),
    rep: st('🔴🔵🔵 🔴🔵🔵 🔴🔵🔵 …', 'The pattern is 3 long. Shape 10 is the 1st of a group: 🔴.'),
    grow: st('Figure 1: 4 sticks. Figure 2: 7. Figure 3: 10.', 'Each figure adds 3, so Figure 6 has 4 + 3 × 5 = 19.'),
    logic: st('Ann is taller than Bo. Bo is taller than Cy.', 'Line up: Ann, Bo, Cy. The shortest is Cy.'),
    count: st('3 shirts and 2 shorts make 3 × 2 = 6 outfits.', 'Handshakes among 4 people: 4 × 3 ÷ 2 = 6.'),
    back: st('I add 5, then double it. I get 24.', 'Undo: 24 ÷ 2 = 12, then 12 − 5 = 7.'),
    puzzle: st('🍎 + 🍎 + 🍌 = 11 and 🍎 + 🍌 = 8', 'Compare: one extra 🍎 is 3. Then 🍌 = 5.'),
    shape: st('A shape made of 5 squares can have a perimeter of 10 or 12 — count the outside edges.', 'Posts along a 12 m fence, every 3 m: 4 gaps, so 5 posts.'),
    money: st('Chickens (2 legs) and rabbits (4 legs): 5 animals, 14 legs.', 'If all were chickens: 10 legs. 4 extra legs ÷ 2 = 2 rabbits.'),
    theory: st('The last digit of 3, 9, 27, 81, 243 … goes 3, 9, 7, 1, 3, 9, 7, 1 …', 'It repeats every 4. So 3<sup>10</sup> ends in 9.'),
    sums: st('1 + 2 + 3 + … + 10: pair them 1 + 10, 2 + 9, … five pairs of 11 = 55.'),
    frac: st('3/5 of a number is 24. 1/5 is 8, so the number is 40.', '25% of 80 = 20.'),
    angles: st('Triangle angles add to 180°.', 'Isosceles with a 40° top: (180 − 40) ÷ 2 = 70° each.'),
    sets: st('20 kids: 12 like pizza, 9 like pasta, 3 like both.', '12 + 9 − 3 = 18 like at least one, so 2 like neither.')
  };

  const LEARN = {
    seq: ['Find how the numbers change: add, subtract, multiply, or a growing gap.', 'Write the next few terms down; do not try to skip ahead in your head.'],
    rep: ['Find the length of the repeating group.', 'Divide: the remainder tells you where you are in the group (remainder 0 means the last one).'],
    grow: ['Draw or list Figures 1, 2, 3 and see what each new figure adds.', 'Then: first figure + (what is added) × (how many steps).'],
    logic: ['Write the clues as short notes. Cross out what cannot be true.', 'Put people in order along a line, or fill in a small table.', 'Truth-tellers and liars: suppose one person tells the truth, follow what that means, and drop the idea if something does not fit.'],
    count: ['Multiply the choices when you pick one from each group.', 'For pairs, count each pair once: n × (n − 1) ÷ 2.'],
    back: ['Start at the end and undo each step in reverse order.', 'Undo + with −, × with ÷.'],
    puzzle: ['Compare two equations and see what is different.', 'Try a number, check it, adjust (guess and check).', 'Letter sums: each letter is one digit. Start with the column that tells you the most; a carry is only 0 or 1 when two numbers are added.'],
    shape: ['Count edges on the outside. Shared edges do not count for perimeter.', 'Fence problems: the number of posts is one more than the number of gaps (for a straight fence).', 'Folding: every fold doubles the layers of paper. Counting shapes in a figure: start with the smallest ones.'],
    money: ['Pretend all the items are one kind, then fix the total.', 'Each swap changes the total by the same amount.'],
    theory: ['Look for a repeating cycle in the last digits.', 'Use remainders to jump far ahead in a cycle.', 'Letter sums: each letter is one digit. Start with the column that tells you the most.'],
    sums: ['Pair the first and last numbers to make equal sums.', 'The sum of the first n odd numbers is n × n.'],
    frac: ['Find one equal part first, then use it.', 'Percent means out of 100: 25% is a quarter, 50% is a half, 10% is a tenth.'],
    angles: ['A triangle has 180° and a straight line has 180°; a full turn is 360°.', 'Equal sides mean equal angles opposite them.', 'Folding: every fold doubles the layers. Counting shapes: start with the smallest ones.'],
    sets: ['People in both groups get counted twice, so subtract them once.', 'Draw two overlapping circles and write the counts in.', 'Truth-tellers and liars: try each case and keep the one where every statement fits.']
  };
  MP.CSTRAT = STRAT;
  /* t.cs: the problem-solving strategies (STRAT keys) this topic's questions use, listed on the lesson page (MPA-27) */
  const tid = (k, i, name, icon, key, gens) => { add(k, `${k.toLowerCase()}_${i}`, name, icon, 'Problem-solving skill', LEARN[key], () => D[key], gens); T[T.length - 1].cs = [...new Set(gens.map(g => g.cs).filter(Boolean))]; };
  const wrap = (fmt, p, f) => { const m = META.get(f) || {}, g = mk(fmt, f(p), m); g.cs = m.s; return g; };
  const K = (p, f) => wrap('mc', p, f), N = (p, f) => wrap('num', p, f);

  [['KA12', 1], ['KA34', 2], ['KA56', 3]].forEach(([k, p]) => {
    const m = f => K(p, f);
    tid(k, 1, 'Patterns and Sequences', '🔁', 'seq', [m(gSeq), m(gRepeat), m(gSeq)]);
    tid(k, 2, 'Growing Patterns', '🌱', 'grow', p === 3 ? [m(gGrow), m(gGauss), m(gGrow)] : [m(gGrow), m(gSeq)]);
    tid(k, 3, 'Logic: Who Is Who?', '🕵️', 'logic', p === 1 ? [m(gOrder), m(gLogic), m(gLogic), m(gCulprit)] : [m(gOrder), m(gLogic), m(gLogic), m(gCulprit), m(gKnights)]);
    tid(k, 4, 'Counting Ways', '🧮', 'count', p === 1 ? [m(gOutfit), m(gShake), m(gDigits), m(gPaths)] : [m(gOutfit), m(gShake), m(gDigits), m(gSquares), m(gPaths)]);
    tid(k, 5, p === 3 ? 'Algebraic Thinking' : 'Think Backwards', '↩️', 'back', p === 1 ? [m(gBack), m(gSumDiff), m(gLegs), m(gTwoStep)] : p === 2 ? [m(gBack), m(gSumDiff), m(gLegs), m(gBalance), m(gAges), m(gTwoStep)] : [m(gBack), m(gSumDiff), m(gLegs), m(gBalance), m(gAges), m(gSymbols), m(gTwoStep)]);
    tid(k, 6, p === 3 ? 'Number Theory and Digits' : 'Number Puzzles', '🧩', 'puzzle', p === 1 ? [m(gSymbols), m(gArrange), m(gMagic), m(gLargest), m(gCrypt)] : p === 2 ? [m(gSymbols), m(gMagic), m(gArrange), m(gLargest), m(gCrypt)] : [m(gArrange), m(gUnits), m(gDigits), m(gMagic), m(gLargest), m(gCrypt)]);
    tid(k, 7, 'Shapes, Grids and Measure', '📐', 'shape', p === 1 ? [m(gPoly), m(gFence), m(gPaths), m(gFold), m(gTriCount)] : p === 2 ? [m(gPoly), m(gLshape), m(gFence), m(gFold), m(gTriCount)] : [m(gPoly), m(gLshape), m(gTriAngle), m(gFence), m(gFold), m(gTriCount)]);
    tid(k, 8, p === 3 ? 'Fractions, Percent and Data' : 'Time, Data and Calendars', '🗓️', p === 3 ? 'frac' : 'sets', p === 1 ? [m(gTime), m(gCalendar), m(gVenn)] : p === 2 ? [m(gAvg), m(gVenn), m(gTime), m(gCalendar)] : [m(gFrac), m(gAvg), m(gVenn), m(gTime), m(gCalendar)]);
  });
  (() => {
    const p = 4, m = f => N(p, f);
    tid('MO', 1, 'Number Theory and Digits', '🔢', 'theory', [m(gArrange), m(gUnits), m(gDigits), m(gArrange), m(gCrypt)]);
    tid('MO', 2, 'Counting and Combinations', '🧮', 'count', [m(gOutfit), m(gShake), m(gPaths), m(gSquares), m(gDigits)]);
    tid('MO', 3, 'Patterns and Sums', '➕', 'sums', [m(gSeq), m(gGrow), m(gGauss)]);
    tid('MO', 4, 'Algebraic Reasoning', '↩️', 'back', [m(gBack), m(gSumDiff), m(gLegs), m(gBalance), m(gAges), m(gSymbols), m(gTwoStep)]);
    tid('MO', 5, 'Fractions, Ratio and Percent', '🥧', 'frac', [m(gFrac), m(gAvg), m(gFrac)]);
    tid('MO', 6, 'Geometry and Measurement', '📐', 'angles', [m(gPoly), m(gLshape), m(gTriAngle), m(gFence), m(gFold), m(gTriCount)]);
    tid('MO', 7, 'Logic, Sets and Time', '🕒', 'sets', [m(gVenn), m(gOrder), m(gCalendar), m(gTime), m(gLargest), m(gKnights), m(gCulprit)]);
  })();
})(typeof window !== 'undefined' ? window : globalThis);
