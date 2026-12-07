/* MathPath activity-inspired question types (MPA-40), modelled on the reasoning the Common Core hands-on activities aim for.
   All questions use the normal question object ({ t, v, a, c, e } plus hints and misconception tags), with one extension:

     q.cv   picture choices. q.c holds short labels ('A', 'B', 'C', 'D') and q.cv maps each label to an HTML picture.
            Practice, review and printed worksheets draw the picture under the label; the answer key prints the label.
     q.ty   the question type, for the content audit and later analytics:
              'model'    Which model shows this? (equation → picture, or picture → equation)
              'mistake'  Spot the mistake in a worked solution (Hard: fix it and give the right answer)
              'twoWays'  Show it two ways: another decomposition of the same number (Hard: which one does NOT work)

   Generators are tagged ACT (f.act) and appended to the end of each pilot topic's generator list, so the question-type
   numbers already saved in review lists and worksheet codes keep pointing at the same generators.
   Pilot topics: K Topic 8, G1 Topic 1, G2 Topics 8–9, G3 Topics 4 and 9, G5 Topic 9 (MP.ACT_TOPICS).
   Level profiles: Easy has 3 choices and the picture side is the question; Medium has 4 choices (and for spot-the-mistake
   a correct solution is sometimes offered: “No mistake”); Hard uses bigger numbers and asks for the reverse or the fix. */
(function (root) {
  'use strict';
  const MP = root.MP, H = MP._h, T = MP.T;
  const { hint, hp, L, riU, pick, shuf, rnd, Q, S, MINUS, EM, NAMES, objs, fraction, array, mis, pair, diff } = H;
  const X = '×', LET = ['A', 'B', 'C', 'D'];
  const ACT = (ty, f) => { f.act = ty; return f; };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const fs = (n, d) => { const g = gcd(n, d); return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`; };

  Object.assign(MP.MIS, {
    'unequal-parts': 'Counts parts that are not the same size as fractions of the whole',
    'groups-as-addends': 'Shows a × b as a group of a and a group of b (adding instead of equal groups)',
    'model-off-by-one': 'Picks a model that is one away from the number sentence without checking each part',
    'not-checked': 'Accepts a worked solution without checking each step'
  });

  /* picture choices: pics = [[html, misconception or null], …] with the right one first. Returns labels in a shuffled order.
     mtag: [[index in pics, misconception id, message], …] tags a wrong picture by its label after shuffling. */
  function picQ(t, v, pics, e, mtag, extra) {
    const order = shuf(pics.map((_, i) => i)), c = order.map((_, k) => LET[k]), cv = {};
    order.forEach((pi, k) => { cv[LET[k]] = `<div class="cpic">${pics[pi]}</div>`; });
    const q = Q(t, v, LET[order.indexOf(0)], c, e, Object.assign({ cv, ty: 'model' }, extra || {}));
    return mis(q, (mtag || []).map(([pi, id, msg]) => [LET[order.indexOf(pi)], id, msg]));
  }
  /* two coloured groups side by side (a + b) */
  const groups2 = (a, b, e1, e2) => `<div class="eqv">${objs(e1, a)}<span class="op">+</span>${objs(e2, b)}</div>`;
  const emo2 = () => { const e1 = pick(EM); let e2 = pick(EM); while (e2 === e1) e2 = pick(EM); return [e1, e2]; };
  /* equal groups drawn as circles holding dots */
  function eqGroups(g, n) {
    const per = Math.min(5, n), rows = Math.ceil(n / per), w = per * 13 + 14, h = rows * 13 + 14, gap = 8, cols = Math.min(g, 5);
    let s = '';
    for (let i = 0; i < g; i++) {
      const gx = (i % cols) * (w + gap), gy = Math.floor(i / cols) * (h + gap);
      s += `<rect x="${gx + 2}" y="${gy + 2}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" fill="#fff4d6" stroke="#b7791f" stroke-width="2"/>`;
      for (let k = 0; k < n; k++) s += `<circle cx="${gx + 15 + (k % per) * 13}" cy="${gy + 15 + Math.floor(k / per) * 13}" r="5" fill="#d6336c"/>`;
    }
    return S(cols * (w + gap), Math.ceil(g / cols) * (h + gap), s, 'eqg', `${g} circle${g === 1 ? '' : 's'} with ${n} dot${n === 1 ? '' : 's'} in each`);
  }
  /* a bar cut into parts of the given relative widths, the first `shaded` parts shaded (for unequal-parts distractors) */
  function bar(widths, shaded) {
    const tot = widths.reduce((a, b) => a + b, 0); let x = 5, s = '';
    widths.forEach((w, i) => { const pw = 90 * w / tot; s += `<rect x="${x.toFixed(1)}" y="22" width="${pw.toFixed(1)}" height="56" fill="${i < shaded ? '#ff8fa3' : '#fff'}" stroke="#333" stroke-width="3"/>`; x += pw; });
    const eq = widths.every(w => w === widths[0]);
    return S(100, 100, s, 'frac', `A rectangle cut into ${widths.length} ${eq ? 'equal parts' : 'parts that are not the same size'}, ${shaded} shaded`);
  }
  const steps = (list, who) => `<div class="wsteps"><b>${who}’s work</b><ol>${list.map((s, i) => `<li><span class="sn">Step ${i + 1}:</span> ${s}</li>`).join('')}</ol></div>`;

  /* ---------- Show it two ways (K.OA.A.3, K Topic 8) ----------
     Easy: within 6, 3 choices. Medium: within 10. Hard: 7–10, which one does NOT make the number. */
  const gTwoWays = ACT('twoWays', () => {
    const n = L(riU(4, 6), riU(5, 10), riU(7, 10)), P = pick(NAMES), [e1, e2] = emo2();
    const a = riU(1, n - 1), b = n - a, splits = [];
    for (let x = 0; x <= n; x++) if (x !== a && x !== b) splits.push(`${x} + ${n - x}`);
    if (_lvOf() === 3) {
      const good = shuf(splits).slice(0, 3), off = pick([-1, 1]), x = riU(1, n - 2), bad = `${x} + ${n - x + off}`;
      return Q(`${P} says all of these make ${n}. Which one does <b>not</b> make ${n}?`, groups2(a, b, e1, e2), bad, shuf(good.concat(bad)),
        `${bad} makes ${n + off}, not ${n}. The others are all ways to make ${n}.`, { ty: 'twoWays' });
    }
    const right = pick(splits), nc = L(3, 4, 4), wrong = [];
    for (let k = 0; k < 40 && wrong.length < nc - 1; k++) { const y = riU(1, n), z = Math.max(0, n - y + pick([-2, -1, 1, 2])), s = `${y} + ${z}`; if (y + z !== n && !wrong.includes(s)) wrong.push(s); }
    const q = Q(`${P} showed ${n} as ${a} + ${b}. Which is <b>another way</b> to make ${n}?`, groups2(a, b, e1, e2), right, shuf([right].concat(wrong.slice(0, nc - 1))),
      `${right} also makes ${n}. A number can be broken apart in more than one way.`, { ty: 'twoWays' });
    return hint(q, [hp(objs(e1, n), `Take ${n} counters. Move some to one side. How many on each side?`), hp('', `Each choice must add up to ${n}.`)]);
  });
  /* which level made this question; L() reads the level set by makeSet, so compare against a level-only draw */
  function _lvOf() { return L(1, 2, 3); }

  /* ---------- Which model shows this? Addition (1.OA.A.1, G1 Topic 1; K Topic 8 within 10) ----------
     Easy and Medium: equation → picture (3 or 4 pictures). Hard: picture → number sentence, within 20. */
  const gModelAdd = max => ACT('model', () => {
    const lv = _lvOf(), [a, b] = pair(1, max, max === 10 ? 10 : 20), [e1, e2] = emo2(), P = pick(NAMES);
    if (lv === 3) {
      const s = a + b, right = `${a} + ${b} = ${s}`;
      const opts = [right, `${a} + ${b + 1} = ${s + 1}`, `${a} ${MINUS} ${b} = ${a - b}`, `${a + 1} + ${b} = ${s + 1}`].filter((x, i, arr) => arr.indexOf(x) === i && !(i === 2 && a - b < 0));
      const q = Q(`${P} drew this picture. Which number sentence matches it?`, groups2(a, b, e1, e2), right, shuf(opts.slice(0, 4)), `There are ${a} and ${b}. Put together, ${a} + ${b} = ${s}.`, { ty: 'model' });
      return mis(q, [[`${a} ${MINUS} ${b} = ${a - b}`, 'op-swap', 'The picture puts two groups together. That is adding, not taking away.'],
        [`${a} + ${b + 1} = ${s + 1}`, 'model-off-by-one', `Count each group again. The second group has ${b}.`]]);
    }
    const pics = [groups2(a, b, e1, e2), groups2(a, b + 1, e1, e2), groups2(Math.max(1, a - 1), b, e1, e2), objs(e1, a, 5, Math.min(b, a))];
    if (a - 1 < 1) pics[2] = groups2(a + 2, b, e1, e2);
    return hint(picQ(`Which picture shows <b>${a} + ${b}</b>?`, '', pics.slice(0, L(3, 4, 4)), `The right picture has a group of ${a} and a group of ${b}.`,
      [[1, 'model-off-by-one', `Count each group. ${a} + ${b} needs exactly ${b} in the second group.`], [3, 'op-swap', 'That picture takes some away. Adding puts groups together.']], { say: `Which picture shows ${a} plus ${b}?` }),
      [hp('', `Find a picture with ${a} in one group.`), hp('', `Now check the other group: does it have ${b}?`)]);
  });

  /* ---------- Which model shows this? Multiplication (3.OA.A.1, G3 Topic 4) ----------
     Easy: 2–5 groups, 3 pictures. Medium: up to 6, 4 pictures. Hard: 4–9, array → expression. */
  const gModelMul = ACT('model', () => {
    const lv = _lvOf(), g = L(riU(2, 4), riU(2, 6), riU(4, 9)), n = L(riU(2, 5), riU(3, 6), riU(4, 9)), [e1, e2] = emo2();
    if (lv === 3) {
      const right = `${g} ${X} ${n}`, opts = shuf([right, `${g} + ${n}`, `${g} ${X} ${n + 1}`, `${g + 1} ${X} ${n + 1}`]);
      return mis(Q(`Which expression tells how many dots are in this array?`, array(g, n), right, opts, `${g} rows with ${n} in each row: ${g} ${X} ${n} = ${g * n}.`, { ty: 'model' }),
        [[`${g} + ${n}`, 'groups-as-addends', 'Adding gives just one row and one column. Every row has the same number, so multiply.']]);
    }
    const pics = [eqGroups(g, n), groups2(g, n, e1, e2), eqGroups(g, n + 1), array(g + 1, n)];
    return hint(picQ(`Which picture shows <b>${g} ${X} ${n}</b>?`, '', pics.slice(0, L(3, 4, 4)), `${g} ${X} ${n} means ${g} equal groups with ${n} in each group.`,
      [[1, 'groups-as-addends', `That picture shows ${g} + ${n}. ${g} ${X} ${n} means ${g} groups of ${n}.`], [2, 'model-off-by-one', `Count the dots in one group. Each group needs ${n}.`]],
      { say: `Which picture shows ${g} times ${n}?` }), [hp('', `${g} ${X} ${n}: find ${g} groups that are all the same size.`), hp('', `Now check one group: does it hold ${n}?`)]);
  });

  /* ---------- Which model shows this fraction? (3.NF.A.1, 3.G.A.2; G3 Topic 9) ----------
     Distractors: unequal parts, the unshaded part, and a different number of parts. Easy: halves to fourths.
     Medium: up to sixths. Hard: up to eighths, and the right picture may be a circle while a wrong one is unequal. */
  const gModelFrac = ACT('model', () => {
    const d = L(pick([2, 3, 4]), pick([3, 4, 6]), pick([5, 6, 8])), n = riU(1, d - 1), kind = pick(['rect', 'circle']);
    const unequal = Array.from({ length: d }, (_, i) => i === 0 ? 2 : 1);
    const other = n === d - n ? (d > 2 ? d - 1 : d + 1) : d - n, wrongParts = d === 2 ? 3 : d + 1;
    const pics = [fraction(d, n, kind), bar(unequal, n), fraction(d, other, kind), fraction(wrongParts, n, kind)];
    const q = picQ(`Which picture shows <b>${n}/${d}</b> shaded?`, '', pics.slice(0, L(3, 4, 4)),
      `${n}/${d} means the whole is cut into ${d} <b>equal</b> parts and ${n} of them ${n === 1 ? 'is' : 'are'} shaded.`,
      [[1, 'unequal-parts', `The parts in that picture are not the same size, so they are not ${d === 2 ? 'halves' : 'equal parts'}.`],
        [2, n === d - n ? 'model-off-by-one' : 'unshaded-parts', n === d - n ? `Count the shaded parts: you need ${n}.` : `That picture has ${d - n} shaded. ${n}/${d} needs ${n} shaded parts.`],
        [3, 'model-off-by-one', `Count all the parts. ${n}/${d} needs ${d} equal parts.`]], { say: `Which picture shows ${n} out of ${d} equal parts shaded?` });
    return hint(q, [hp('', `The bottom number, ${d}, tells how many equal parts. Find pictures with ${d} parts the same size.`), hp('', `Now count the shaded parts. You need ${n}.`)]);
  });

  /* ---------- Spot the mistake: two-digit addition and subtraction (2.NBT.B.5, 2.NBT.B.9; G2 Topics 8–9) ----------
     Addition: break apart by place value (tens, ones, combine). Subtraction: take the tens, then make a ten with the ones.
     Easy: 3 steps, which one is wrong. Medium: or “No mistake”. Hard: the work has a mistake; give the right answer (keypad). */
  const gSpot2 = sub => ACT('mistake', () => {
    const lv = _lvOf(), P = pick(NAMES), op = sub ? MINUS : '+';
    let a, b, ans, rows, errs;
    if (!sub) {
      const ao = riU(L(5, 3, 5), 9), bo = riU(Math.max(11 - ao, 1), 9), at = riU(1, L(4, 6, 7)), bt = riU(1, L(3, 3, 8 - at));
      a = at * 10 + ao; b = bt * 10 + bo; ans = a + b;
      /* work(t, o): the three steps when the tens step gives t and the ones step gives o; slip: the last step drops the ten */
      const work = (t, o, slip) => [`${at * 10} + ${bt * 10} = ${t}`, `${ao} + ${bo} = ${o}`, `${t} + ${o} = ${t + o - (slip ? 10 : 0)}`], T1 = (at + bt) * 10, O = ao + bo;
      rows = work(T1, O);
      errs = [[0, work(T1 + 10, O), ans + 10, 'tens-as-ones', 'Check the tens step again.'],
        [1, work(T1, O - 1), ans - 1, 'not-checked', 'Check the ones step again.'],
        [2, work(T1, O, true), ans - 10, 'no-carry', `The ones made ${O}, which is 1 ten and ${O - 10} ones. That ten has to be added on.`]];
    } else {
      const bo = riU(L(3, 3, 6), 9), ao = riU(1, bo - 1), at = riU(L(3, 4, 6), 9), bt = riU(1, at - 2);
      a = at * 10 + ao; b = bt * 10 + bo; ans = a - b;
      const rest = bo - ao;
      /* take the tens, take the ones down to a ten, take the rest */
      const work = (m1, last) => [`${a} ${MINUS} ${bt * 10} = ${m1}`, `${m1} ${MINUS} ${ao} = ${m1 - ao}`, last ? last(m1 - ao) : `${m1 - ao} ${MINUS} ${rest} = ${m1 - ao - rest}`], M1 = a - bt * 10;
      rows = work(M1);
      errs = [[0, work(M1 + 10), ans + 10, 'tens-as-ones', 'Check the tens step again.'],
        [2, work(M1, x => `${x} ${MINUS} ${bo} = ${x - bo}`), ans - ao, 'make10-rest', `${ao} of the ${bo} was already taken away to make a ten, so only ${rest} is left to take away.`],
        [2, work(M1, x => `${x} ${MINUS} ${rest} = ${x - rest + 2}`), ans + 2, 'not-checked', 'Check the last step again.']];
    }
    const none = lv === 2 && rnd() < .25, [si, bad, wrongAns, id, why] = pick(errs), fixed = `${a} ${op} ${b} = ${ans}`;
    if (lv === 3) {
      const q = Q(`${P} solved ${a} ${op} ${b} and made one mistake. What is the right answer?`, steps(bad, P), ans, null,
        `Step ${si + 1} should be ${rows[si]}. So ${fixed}.`, { ty: 'mistake' });
      return mis(hint(q, [hp('', 'Check each step one at a time.'), hp('', `Find the step that is wrong and fix it. Then finish ${a} ${op} ${b} = ?`)]), [[wrongAns, id, `That is ${P}’s answer. ${why}`]]);
    }
    const c = ['Step 1', 'Step 2', 'Step 3'].concat(lv === 2 ? ['No mistake'] : []), a2 = none ? 'No mistake' : `Step ${si + 1}`;
    const q = Q(`${P} solved <b>${a} ${op} ${b}</b>. Which step has a mistake?`, steps(none ? rows : bad, P), a2, c,
      none ? `Every step is right: ${fixed}.` : `Step ${si + 1} should be ${rows[si]}. ${why} The answer is ${ans}.`, { ty: 'mistake', say: `${P} solved ${a} ${sub ? 'minus' : 'plus'} ${b}. Which step has a mistake?` });
    if (!none) mis(q, [['No mistake', 'not-checked', 'Look again. Do the math for each step yourself and compare.']]);
    return hint(q, [hp('', 'Do each step yourself. Does your number match?'), hp('', `The answer should be about ${Math.round(ans / 10) * 10}.`)]);
  });

  /* ---------- Spot the mistake: adding and subtracting fractions with unlike denominators (5.NF.A.1; G5 Topic 9) ----------
     Step 1 renames both fractions, step 2 adds or subtracts. Mistakes: renaming only the bottom of the first fraction, or
     adding the denominators too. Easy: one denominator is a multiple of the other. Medium: coprime denominators.
     Hard: neither (4 and 6, 6 and 8), and the child gives the right answer instead of the wrong step. */
  const gSpotFrac = ACT('mistake', () => {
    const lv = _lvOf(), P = pick(NAMES);
    let d1, d2, n1, n2, D, N1, N2, sub, g = 0;
    do {
      [d1, d2] = L(pick([[2, 4], [3, 6], [2, 6], [4, 8]]), pick([[2, 3], [3, 4], [2, 5], [3, 5]]), pick([[4, 6], [6, 8], [4, 10], [6, 9]]));
      D = d1 * d2 / gcd(d1, d2); n1 = riU(1, d1 - 1); n2 = riU(1, d2 - 1); N1 = n1 * D / d1; N2 = n2 * D / d2; sub = rnd() < .35;
    } while (sub && (N1 <= N2 || n1 <= N2) && g++ < 20);
    if (sub && (N1 <= N2 || n1 <= N2)) sub = false;
    const op = sub ? MINUS : '+', R = sub ? N1 - N2 : N1 + N2, ans = fs(R, D), m1 = D / d1;
    const fin = r => `${r}/${D}${fs(r, D) !== `${r}/${D}` ? ` = ${fs(r, D)}` : ''}`;
    const good = [`${n1}/${d1} = ${N1}/${D} and ${n2}/${d2} = ${N2}/${D}`, `${N1}/${D} ${op} ${N2}/${D} = ${fin(R)}`];
    const r2 = sub ? n1 - N2 : n1 + N2, badRename = [`${n1}/${d1} = ${n1}/${D} and ${n2}/${d2} = ${N2}/${D}`, `${n1}/${D} ${op} ${N2}/${D} = ${fin(r2)}`];
    const badAdd = [good[0], `${N1}/${D} + ${N2}/${D} = ${R}/${2 * D}`];
    /* subtracting the denominators would give 0: subtraction only uses the renaming mistake */
    const kind = sub ? 'rename' : pick(['rename', 'add']), none = lv === 2 && rnd() < .25;
    const shown = none ? good : kind === 'rename' ? badRename : badAdd, si = kind === 'rename' ? 0 : 1, wrong = kind === 'rename' ? fs(r2, D) : `${R}/${2 * D}`;
    const why = kind === 'rename' ? `To rename ${n1}/${d1} in ${D}ths, multiply the top <b>and</b> the bottom by ${m1}: ${N1}/${D}.` : `Once the parts are the same size (${D}ths), the denominator stays ${D}. Only the numerators are added.`;
    if (lv === 3) {
      const opts = [ans];
      [wrong, `${sub ? n1 - n2 : n1 + n2}/${sub ? d2 : d1 + d2}`, fs(R + 1, D), fs(R, D + 1), fs(R + 2, D)].forEach(x => { if (opts.length < 4 && !opts.includes(x)) opts.push(x); });
      const q = Q(`${P} found ${n1}/${d1} ${op} ${n2}/${d2} and made one mistake. What is the right answer?`, steps(shown, P), ans, shuf(opts),
        `Step ${si + 1}: ${why} So ${n1}/${d1} ${op} ${n2}/${d2} = ${ans}.`, { ty: 'mistake' });
      return mis(hint(q, [hp('', 'Check step 1: is each new fraction equal to the old one?'), hp('', 'Check step 2: once the parts are the same size, only the tops change.')]),
        [[wrong, kind === 'rename' ? 'not-checked' : 'add-denominators', `That is ${P}’s answer. ${why}`]]);
    }
    const c = ['Step 1', 'Step 2'].concat(lv === 2 ? ['No mistake'] : ['Both steps']), a2 = none ? 'No mistake' : `Step ${si + 1}`;
    const q = Q(`${P} found <b>${n1}/${d1} ${op} ${n2}/${d2}</b>. Which step has a mistake?`, steps(shown, P), a2, c,
      none ? `Both steps are right: ${n1}/${d1} ${op} ${n2}/${d2} = ${ans}.` : `${why} The right answer is ${ans}.`, { ty: 'mistake' });
    if (!none) mis(q, [['No mistake', 'not-checked', 'Look again. Check each step yourself.']]);
    return hint(q, [hp('', 'Step 1: multiply the top and the bottom of each fraction by the same number. Did both change?'), hp('', `Step 2: the denominator stays ${D}.`)]);
  });

  /* pilot topics: id → generators to append (after strategy and story generators, so existing type numbers stay the same) */
  const ACTS = { k8: [gTwoWays, gModelAdd(10)], g1_1: [gModelAdd(10)], g2_8: [gSpot2(false)], g2_9: [gSpot2(true)], g3_4: [gModelMul], g3_9: [gModelFrac], g5_9: [gSpotFrac] };
  Object.entries(ACTS).forEach(([id, gs]) => { const t = T.find(x => x.id === id); if (t) t.gens = t.gens.concat(gs); });
  MP.ACT_TOPICS = Object.keys(ACTS);
  /* topic.a: activity generators; makeSet keeps slot 6 of every 10 of a topic for one of them */
  MP.ACT_TOPICS.forEach(id => { const t = T.find(x => x.id === id); const a = t && t.gens.filter(f => f.act); if (a && a.length) t.a = a; });
  MP._a = { gTwoWays, gModelAdd, gModelMul, gModelFrac, gSpot2, gSpotFrac, picQ, eqGroups, bar };
})(typeof window !== 'undefined' ? window : globalThis);
