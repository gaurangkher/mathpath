/* MathPath hands-on question types (MPA-21): drag-and-drop ordering and sorting, number-line placement, and build-a-number with
   place-value blocks, and (MPA-40) build it with counters or fraction pieces. Every type works with touch, mouse and keyboard, and is scored like any other question (same levels,
   tries, stars, review list and misconception feedback).

   Question format: the normal question object ({ t, v, a, e, h, m }, with c = null) plus
     q.ia = { k, … }    the interaction. q.v is the print version (worksheets); q.a is the answer as the answer key prints it.
       k 'nline'   ticks: labels left to right, show: indices with a visible label, ans: index of the right tick
       k 'order'   items: cards in the starting order, ans: the cards in the right order, dir: 'up' | 'down'
       k 'group'   items: cards, bins: [name A, name B], ans: 'A' or 'B' per card ('ABBA')
       k 'build'   places: ['h','t','o'] or ['t','o'], target, need: { p, n } (use exactly n blocks of place p) or null,
                   total: show the running total (Easy), std: one right set of counts
       k 'make'    (MPA-40, "build it") put counters or fraction pieces on a mat until they make the target.
                   look: 'colors' (counters, one column per color), 'plates' (counters, one column per plate) or 'bars' (fraction
                   pieces on strips of one whole). cols: [{ n, v, i }] (name, worth, picture), target, whole and bars ('bars': the worth of
                   one strip and how many strips), rule: null | { both } (use every color) | { diff } (first color has diff more)
                   | { g, e } (g plates with e on each), total: show the running total (Easy), std: one right set of counts
   Answer values (what the widget hands to submit, and what misconception tags q.m are keyed by):
       nline 'index' · order 'card|card|…' · group 'ABBA' · build 'h,t,o' (blocks per place)
       make 'n,n,…' (pieces per column; for plates the fullest plate first). check(q, v) scores one.
       build accepts any blocks that make the number (3 tens 13 ones is 43) unless need asks for an exact count; make accepts
       any pieces that make the target and follow the rule (2/4 and 1/4 and 1/4 for 1 whole).

   Generators are tagged IA (f.ia) and appended to each pilot topic's generator list (after the activity generators), so saved
   question-type numbers keep pointing at the same generators. topic.i lists them; makeSet keeps slot 5 of each 10 for one.
   Pilot topics (MP.IA_TOPICS): K Topics 5, 9 and 10, G1 Topics 8–9, G2 Topics 4, 10 and 15, G3 Topic 9, G4 Topics 7 and 12, G5 Topics 1 and 10.
   Second wave (MPA-21 roll-out): K Topic 4, G1 Topics 3 and 7, G2 Topic 5, G3 Topics 1, 5 and 10, G4 Topics 1, 8, 13 and 15, G5 Topics 11
   and 13, with questions written for each topic's own standard (see "second wave" below).
   MPA-12 added number-line placement to K Topic 9 (0–20) and G5 Topics 1 (thousandths) and 10 (mixed numbers), so every grade has one.

   Widget (browser only): MP.IA.html(q) draws it, mount(el, q) wires it up, value() reads it (null = not finished yet; needMsg()
   says what is missing), lock(ok) freezes it and, after a miss, shows the right answer. solve(wrong) is a hook for the browser test. */
(function (root) {
  'use strict';
  const MP = root.MP, H = MP._h, T = MP.T;
  const { hint, hp, L, riU, pick, shuf, rnd, Q, mis } = H;
  const IA = (k, f) => { f.ia = k; return f; };
  const lvOf = () => L(1, 2, 3);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PV = { h: 100, t: 10, o: 1 }, PN = { h: ['hundred', 'hundreds'], t: ['ten', 'tens'], o: ['one', 'ones'] }, CAP = 19;
  const pw = (n, p) => `${n} ${PN[p][n === 1 ? 0 : 1]}`;
  const cap1 = s => s[0].toUpperCase() + s.slice(1);

  Object.assign(MP.MIS, {
    'nl-count-ticks': 'Counts the tick marks instead of the jumps (spaces) on a number line, so lands one tick short',
    'nl-whole-line': 'Treats a number line from 0 to 2 as one whole when placing a fraction',
    'longer-decimal': 'Thinks a decimal with more digits is bigger (0.45 > 0.5)',
    'pv-zero': 'Skips a zero place when building a number with blocks (507 built as 5 hundreds 7 tens)',
    'pv-reversed': 'Swaps the tens and ones when building a number',
    'ignore-trade': 'Builds the number the usual way instead of trading a ten (or a hundred) for smaller blocks',
    'even-tens': 'Looks at the tens digit instead of the ones digit to decide even or odd',
    'odd-is-prime': 'Thinks every odd number is prime',
    'round-wrong-digit': 'Looks at the wrong digit when rounding (the ones digit when rounding to the nearest 100)',
    'odd-factor-odd': 'Thinks a product is odd when only one of the factors is odd',
    'first-digit-only': 'Compares the first digits without checking how many digits each number has',
    'ignore-units': 'Compares the numbers in measurements and ignores the units',
    'angle-parts': 'Judges each part of an angle instead of the whole angle',
    'swap-groups': 'Mixes up the number of groups and how many are in each group',
    'all-in-each': 'Puts the whole amount in every group instead of sharing it',
    'no-rename': 'Adds the top numbers without changing both fractions to the same size pieces',
    'mul-makes-bigger': 'Thinks multiplying always makes a number bigger (and dividing always makes it smaller)'
  });

  /* ---------- print pictures (also what fact keys are made from) ---------- */
  const NW = 560, NP = 28, NY = 52;
  const nx = (i, n) => NP + i * (NW - 2 * NP) / (n - 1);
  function nlSvg(ia, extra, attrs) {
    const n = ia.ticks.length;
    let s = `<line x1="${NP - 14}" y1="${NY}" x2="${NW - NP + 14}" y2="${NY}" stroke="#334" stroke-width="3"/><path d="M${NP - 20} ${NY}l9 -6v12z M${NW - NP + 20} ${NY}l-9 -6v12z" fill="#334"/>`;
    ia.ticks.forEach((lab, i) => {
      const on = ia.show.includes(i), x = nx(i, n).toFixed(1);
      s += `<line x1="${x}" y1="${NY - (on ? 12 : 8)}" x2="${x}" y2="${NY + (on ? 12 : 8)}" stroke="#334" stroke-width="${on ? 3 : 2}"/>`;
      if (on) s += `<text x="${x}" y="${NY + 34}" text-anchor="middle" font-size="17" font-weight="700" fill="#1f2544">${esc(lab)}</text>`;
    });
    return `<svg class="vis nl" viewBox="0 0 ${NW} 96" width="${NW}" height="96"${attrs || ' aria-hidden="true"'}>${s}${extra || ''}</svg>`;
  }
  const cards = items => `<div class="iacards">${items.map(x => `<span class="iacard">${esc(x)}</span>`).join('')}</div>`;
  const boxes = bins => `<div class="iabox2">${bins.map(b => `<div class="iabox"><b>${esc(b)}</b></div>`).join('')}</div>`;
  const chart = places => `<table class="pvchart"><tr>${places.map(p => `<th>${cap1(PN[p][1])}</th>`).join('')}</tr><tr>${places.map(() => '<td></td>').join('')}</tr></table>`;
  const plain = s => String(s).replace(/<[^>]*>/g, '');

  /* ---------- number line placement ---------- */
  /* explanations count from the nearest tick with a visible label */
  const near = (show, i) => show.slice().sort((a, b) => Math.abs(a - i) - Math.abs(b - i) || a - b)[0];
  function nlQ(t, ticks, show, ans, e, h) {
    const ia = { k: 'nline', ticks, show, ans };
    const q = Q(t, nlSvg(ia), ticks[ans], null, e, { ia });
    q.say = `${plain(t)} The number line goes from ${ticks[0]} to ${ticks[ticks.length - 1]}.`;
    return hint(q, h);
  }
  /* whole numbers (1.NBT, 2.MD.B.6): Easy 0–20 or 10–30 labelled every 5; Medium a stretch of 20 labelled at the ends and the
     middle; Hard 0–100 in 5s with only the ends labelled */
  const gNlWhole = IA('nline', () => {
    const lv = lvOf(), lo = L(pick([0, 10]), 10 * riU(0, 7), 0), step = L(1, 1, 5), n = 21, show = L([0, 5, 10, 15, 20], [0, 10, 20], [0, 20]);
    const ticks = Array.from({ length: n }, (_, i) => String(lo + i * step));
    let ans; do ans = riU(1, n - 2); while (show.includes(ans));
    const s = near(show, ans), k = Math.abs(ans - s), dir = ans > s ? 'right' : 'left', val = ticks[ans];
    const q = nlQ(`Mark <b>${val}</b> on the number line.`, ticks, show, ans,
      `Each tick is ${step} more than the one before. Start at ${ticks[s]} and count ${k} tick${k > 1 ? 's' : ''} to the ${dir}${step > 1 ? ' by 5s' : ''} to reach ${val}.`,
      [hp('', `Find the numbers that are written. How much does each tick add?${lv === 3 ? ' (There are 20 jumps from 0 to 100.)' : ''}`),
        hp('', `Start at the nearest written number and count ${step === 1 ? 'by 1s' : 'by ' + step + 's'} to ${val}.`)]);
    if (k >= 2) mis(q, [[String(ans + (dir === 'right' ? -1 : 1)), 'nl-count-ticks', `Count the jumps, not the tick marks: from ${ticks[s]} to ${val} is ${k} jumps of ${step}.`]]);
    return q;
  });
  /* fractions (3.NF.A.2): Easy 0–1 in halves, thirds or fourths; Medium sixths and eighths too; Hard 0–2, mostly fractions past 1 */
  const gNlFrac = IA('nline', () => {
    const lv = lvOf(), d = L(pick([2, 3, 4]), pick([3, 4, 6, 8]), pick([2, 3, 4])), w = lv === 3 ? 2 : 1, n = d * w + 1;
    const ticks = Array.from({ length: n }, (_, i) => i % d === 0 ? String(i / d) : `${i}/${d}`), show = w === 2 ? [0, d, 2 * d] : [0, d];
    let ans; do ans = lv === 3 && rnd() < .7 ? riU(d + 1, 2 * d - 1) : riU(1, n - 2); while (show.includes(ans));
    const f = ticks[ans];
    const q = nlQ(`Mark <b>${f}</b> on the number line.`, ticks, show, ans,
      `${w === 2 ? 'Each whole' : 'The whole from 0 to 1'} is cut into ${d} equal parts, so each jump is 1/${d}. ${f} is ${ans} jump${ans > 1 ? 's' : ''} of 1/${d} from 0.`,
      [hp('', 'How many equal jumps are there from 0 to 1? Each jump is one part of the whole.'), hp('', `Start at 0 and count jumps (spaces, not tick marks) to ${f}.`)]);
    if (ans > 1) mis(q, [[String(ans - 1), 'nl-count-ticks', `Count the jumps from 0, not the tick marks: ${f} is ${ans} jumps of 1/${d}.`]]);
    /* reading the whole 0–2 line as one whole puts n/d at the n-th of d parts of the whole line */
    const half = Math.round(ans / 2);
    if (w === 2 && ans % 2 === 0 && half !== ans - 1 && !show.includes(half)) mis(q, [[String(half), 'nl-whole-line', `This line goes from 0 to 2. Only the part from 0 to 1 is one whole, cut into ${d} parts.`]]);
    return q;
  });
  /* decimals (4.NF.C.6): Easy tenths with 0, 0.5 and 1 labelled; Medium tenths with the ends only; Hard hundredths between two tenths */
  const gNlDec = IA('nline', () => {
    const lv = lvOf(), lo = lv === 3 ? riU(1, 8) : 0, dp = lv === 3 ? 2 : 1, show = L([0, 5, 10], [0, 10], [0, 10]);
    /* whole hundredths, so 0.1 + 0.2 rounding never shows */
    const lab = i => lv === 3 ? ((lo * 10 + i) / 100).toFixed(2) : i === 0 ? '0' : i === 10 ? '1' : (i / 10).toFixed(1);
    const ticks = Array.from({ length: 11 }, (_, i) => lab(i));
    let ans; do ans = riU(1, 9); while (show.includes(ans));
    const v = ticks[ans];
    const q = nlQ(`Mark <b>${v}</b> on the number line.`, ticks, show, ans,
      `There are 10 equal jumps from ${ticks[0]} to ${ticks[10]}, so each jump is ${lv === 3 ? '0.01 (one hundredth)' : '0.1 (one tenth)'}. ${v} is ${ans} jump${ans > 1 ? 's' : ''} from ${ticks[0]}.`,
      [hp('', `Count the jumps from ${ticks[0]} to ${ticks[10]}. What is each jump worth?`), hp('', `${v} is ${ans} ${lv === 3 ? 'hundredth' : 'tenth'}${ans > 1 ? 's' : ''} more than ${ticks[0]}.`)]);
    if (ans > 1) mis(q, [[String(ans - 1), 'nl-count-ticks', `Count the jumps, not the tick marks: ${v} is ${ans} jumps from ${ticks[0]}.`]]);
    return q;
  });

  /* MPA-12: number lines in every grade. Kindergarten counting to 20 (K.CC.A.1–2, K.CC.B.4): Easy 0–10 with every tick
     labelled except a few; Medium 0–20 labelled every 5; Hard 0–20 with only 0, 10 and 20 written */
  const gNlK = IA('nline', () => {
    const lv = lvOf(), n = L(11, 21, 21), ticks = Array.from({ length: n }, (_, i) => String(i));
    let ans; do ans = lv === 1 ? riU(1, 9) : riU(1, 19); while ([0, 5, 10, 15, 20].includes(ans) && lv > 1 && (lv === 2 || ans % 10 === 0));
    const show = lv === 1 ? ticks.map((_, i) => i).filter(i => i !== ans && (i % 5 === 0 || Math.abs(i - ans) > 2)) : L(null, [0, 5, 10, 15, 20], [0, 10, 20]);
    const s = near(show, ans), k = Math.abs(ans - s), dir = ans > s ? 'right' : 'left';
    const q = nlQ(`Where does <b>${ans}</b> go on the number line?`, ticks, show, ans,
      `The numbers go up by 1 from left to right. Start at ${s} and count ${k} jump${k > 1 ? 's' : ''} to the ${dir} to reach ${ans}.`,
      [hp('', 'The numbers get bigger as you go to the right. Point to each tick and count.'), hp('', `Find ${s}. Count ${k} more jump${k > 1 ? 's' : ''} to the ${dir}.`)]);
    if (k >= 2) mis(q, [[String(ans + (dir === 'right' ? -1 : 1)), 'nl-count-ticks', `Count the jumps, not the tick marks: from ${s} to ${ans} is ${k} jumps.`]]);
    return q;
  });
  /* Grade 5 decimals to thousandths (5.NBT.A.3–4): Easy hundredths from 0 to 0.1; Medium thousandths between two hundredths;
     Hard thousandths between two hundredths past 1, with only the ends written */
  const gNlDec3 = IA('nline', () => {
    const lv = lvOf(), base = lv === 1 ? 0 : lv === 2 ? riU(1, 98) : riU(101, 998), unit = lv === 1 ? 100 : 1000, show = L([0, 5, 10], [0, 5, 10], [0, 10]);
    const dp = lv === 1 ? 2 : 3, lab = i => (lv === 1 ? i / 100 : (base * 10 + i) / 1000).toFixed(dp).replace(/^0\.00$/, '0');
    const ticks = Array.from({ length: 11 }, (_, i) => lab(i));
    let ans; do ans = riU(1, 9); while (show.includes(ans));
    const v = ticks[ans], w = lv === 1 ? 'hundredth' : 'thousandth';
    const q = nlQ(`Mark <b>${v}</b> on the number line.`, ticks, show, ans,
      `There are 10 equal jumps from ${ticks[0]} to ${ticks[10]}, so each jump is one ${w} (${(1 / unit).toFixed(dp)}). ${v} is ${ans} ${w}${ans > 1 ? 's' : ''} more than ${ticks[0]}.`,
      [hp('', `How much bigger is ${ticks[10]} than ${ticks[0]}? Split that into 10 equal jumps.`), hp('', `Look at the ${w}s digit of ${v}: count that many jumps from ${ticks[0]}.`)]);
    if (ans > 1) mis(q, [[String(ans - 1), 'nl-count-ticks', `Count the jumps, not the tick marks: ${v} is ${ans} jumps from ${ticks[0]}.`]]);
    return q;
  });
  /* Grade 5 mixed numbers (5.NF.A, number line model for fractions greater than 1): Easy 0 to 2 in halves or fourths;
     Medium 1 to 3 in thirds, fourths or sixths; Hard 2 to 4 in sixths or eighths with only the whole numbers written */
  const gNlMixed = IA('nline', () => {
    const lv = lvOf(), d = L(pick([2, 4]), pick([3, 4, 6]), pick([6, 8])), lo = L(0, 1, 2), n = 2 * d + 1;
    const tk = i => { const w = lo + Math.floor(i / d), r = i % d; return r === 0 ? String(w) : w ? `${w} ${r}/${d}` : `${r}/${d}`; };
    const ticks = Array.from({ length: n }, (_, i) => tk(i)), show = lv === 1 ? [0, d, 2 * d, ...(d === 4 ? [2, 6] : [])] : [0, d, 2 * d];
    let ans; do ans = riU(1, n - 2); while (show.includes(ans) || (lv > 1 && ans < d && rnd() < .5));
    const f = ticks[ans], w = lo + Math.floor(ans / d), r = ans % d;
    const q = nlQ(`Mark <b>${f}</b> on the number line.`, ticks, show, ans,
      `Each whole is cut into ${d} equal jumps of 1/${d}. ${f} is ${w ? `${w} and ` : ''}${r}/${d}: go to ${w}, then ${r} jump${r > 1 ? 's' : ''} of 1/${d} to the right.`,
      [hp('', `How many equal jumps are there from one whole number to the next? Each one is 1/${d}.`), hp('', `Find ${w} first, then count ${r} jump${r > 1 ? 's' : ''} of 1/${d}.`)]);
    if (r > 1) mis(q, [[String(ans - 1), 'nl-count-ticks', `Count the jumps, not the tick marks: ${f} is ${r} jumps of 1/${d} past ${w}.`]]);
    return q;
  });

  /* ---------- drag the cards into order ---------- */
  /* noun: what the cards are (default "numbers"); why: a sentence added to the explanation */
  function orderQ(nums, fmt, dir, h, noun, why) {
    const v = nums.map(fmt), ans = nums.slice().sort((a, b) => dir === 'up' ? a - b : b - a).map(fmt);
    let items, g = 0; do items = shuf(v); while (items.join('|') === ans.join('|') && g++ < 50);
    if (items.join('|') === ans.join('|')) items = ans.slice().reverse();
    const word = dir === 'up' ? 'least to greatest' : 'greatest to least';
    const q = Q(`Put the ${noun || 'numbers'} in order from <b>${word}</b>.`, cards(items), ans.join(', '), null,
      `In order from ${word}: ${ans.join(dir === 'up' ? ' &lt; ' : ' &gt; ')}.${why ? ' ' + why : ''}`, { ia: { k: 'order', items, ans, dir } });
    q.say = `Put the ${noun || 'numbers'} in order from ${word}: ${items.join(', ')}.`;
    return hint(q, h || [hp('', 'Compare the biggest place first. If it is the same, compare the next place.'), hp('', `Find the ${dir === 'up' ? 'least' : 'greatest'} number first and move it to the start.`)]);
  }
  const distinct = (k, f) => { const s = new Set(); let g = 0; while (s.size < k && g++ < 400) s.add(f()); return [...s]; };
  /* numbers to 100 (1.NBT.B.3): Easy 3 numbers from different tens; Medium 4; Hard 4 sharing digits or tens, sometimes greatest first */
  const gOrder100 = IA('order', () => {
    const lv = lvOf();
    let nums;
    if (lv === 1) nums = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).map(t => t * 10 + riU(0, 9));
    else if (lv === 2) nums = distinct(4, () => riU(10, 99));
    else {
      const [a, b] = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      nums = [...new Set([10 * a + b, 10 * b + a])];
      let g = 0; while (nums.length < 4 && g++ < 100) nums = [...new Set(nums.concat(10 * pick([a, b]) + riU(0, 9)))];
    }
    return orderQ(nums, String, lv === 3 && rnd() < .5 ? 'down' : 'up');
  });
  /* numbers to 1,000 (2.NBT.A.4): Easy 3 from different hundreds; Medium 4; Hard 4 made from the same three digits */
  const gOrder1000 = IA('order', () => {
    const lv = lvOf();
    let nums;
    if (lv === 1) nums = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).map(h => h * 100 + riU(0, 99));
    else if (lv === 2) nums = distinct(4, () => riU(100, 999));
    else {
      const d = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
      nums = shuf([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(p => 100 * d[p[0]] + 10 * d[p[1]] + d[p[2]])).slice(0, 4);
    }
    return orderQ(nums, String, lv === 3 && rnd() < .5 ? 'down' : 'up');
  });
  /* decimals (5.NBT.A.3b): Easy 3 numbers in tenths; Medium 4 mixing tenths and hundredths; Hard 4 to thousandths where the
     number with more digits is not the bigger one (0.5, 0.47, 0.432, 0.056) */
  const gOrderDec = IA('order', () => {
    const lv = lvOf();
    let nums;
    if (lv === 1) { const w = riU(0, 3); nums = distinct(3, () => w * 10 + riU(1, 19)).map(x => x / 10); }
    else if (lv === 2) nums = distinct(4, () => rnd() < .5 ? riU(1, 9) * 10 : riU(1, 99)).map(x => x / 100);
    else { const a = riU(2, 8); nums = [100 * a, 100 * a - 10 * riU(1, 4), 100 * a - riU(41, 95), 10 * a + riU(1, 9)].map(x => x / 1000); }
    const fmt = x => String(+x.toFixed(3));
    const q = orderQ(nums, fmt, 'up', [hp('', 'Line up the decimal points. Compare tenths first, then hundredths, then thousandths.'), hp('', 'Writing zeros at the end can help: 0.5 = 0.500.')]);
    /* longer-is-bigger: ordered as if the digits after the point were a whole number */
    const dec = s => +(s.split('.')[1] || '0');
    const wrong = nums.map(fmt).sort((x, y) => Math.floor(+x) - Math.floor(+y) || dec(x) - dec(y));
    if (wrong.join('|') !== q.ia.ans.join('|')) mis(q, [[wrong.join('|'), 'longer-decimal', 'A decimal with more digits is not always bigger. Compare tenths first: 0.5 has 5 tenths, 0.45 has only 4.']]);
    return q;
  });

  /* ---------- drag the cards into two boxes ---------- */
  function groupQ(t, items, bins, side, e, h, sayItems) {
    const ans = items.map(x => side(x) ? 'A' : 'B').join('');
    const list = k => items.filter((x, i) => ans[i] === k).join(', ') || '(none)';
    const q = Q(t, cards(items) + boxes(bins), `${bins[0]}: ${list('A')}; ${bins[1]}: ${list('B')}`, null, e, { ia: { k: 'group', items, bins, ans } });
    q.say = `${plain(t)}${sayItems === false ? '' : ' ' + items.join(', ') + '.'}`;
    return hint(q, h);
  }
  const SORTS = [
    { bins: ['Animals', 'Food'], a: ['🐶', '🐱', '🐟', '🐥', '🐸', '🐰', '🐻'], b: ['🍎', '🍌', '🍪', '🍓', '🥕', '🧀', '🍇'] },
    { bins: ['Can fly', 'Cannot fly'], a: ['🦋', '🐝', '✈️', '🎈', '🚁', '🦅'], b: ['🚗', '🐶', '🐟', '🌳', '🏠', '🐢'] },
    { bins: ['Has wheels', 'No wheels'], a: ['🚗', '🚲', '🚌', '🚂', '🛒', '🚜'], b: ['⛵', '🐴', '🛶', '🎈', '👟', '🌂'] }
  ];
  /* classify objects (K.MD.B.3): Easy 4 pictures, animals or food; Medium 6; Hard 6, split unevenly, with a less obvious rule */
  const gSortK = IA('group', () => {
    const lv = lvOf(), S = L(SORTS[0], pick(SORTS.slice(0, 2)), pick(SORTS.slice(1))), na = L(2, 3, pick([2, 4])), nb = L(2, 3, 6 - na);
    const A = shuf(S.a).slice(0, na), B = shuf(S.b).slice(0, nb), items = shuf(A.concat(B));
    return groupQ(`Sort the pictures: <b>${S.bins[0]}</b> or <b>${S.bins[1]}</b>?`, items, S.bins, x => A.includes(x),
      `${S.bins[0]}: ${A.join(' ')} (${A.length}). ${S.bins[1]}: ${B.join(' ')} (${B.length}).${A.length !== B.length ? ` There are more ${(A.length > B.length ? S.bins[0] : S.bins[1]).toLowerCase()}.` : ''}`,
      [hp('', `Look at one picture at a time. Ask: ${S.bins[0].toLowerCase()}, yes or no?`), hp('', 'Yes: put it in the first box. No: put it in the other box.')], false);
  });
  /* even and odd (2.OA.C.3): Easy 4 numbers to 10; Medium 6 to 20; Hard 6 two-digit numbers whose tens digit points the other way */
  const gSortEO = IA('group', () => {
    const lv = lvOf(); let items, g = 0;
    do {
      items = lv === 3 ? distinct(6, () => { const t = riU(1, 9); let o = riU(0, 9); if ((t + o) % 2 === 0) o = (o + 1) % 10; return 10 * t + o; })
        : distinct(L(4, 6, 6), () => riU(1, L(10, 20, 99)));
    } while ((items.every(x => x % 2) || items.every(x => !(x % 2))) && g++ < 50);
    const q = groupQ('Sort the numbers: <b>Even</b> or <b>Odd</b>?', items.map(String), ['Even', 'Odd'], x => +x % 2 === 0,
      'A number is even when it splits into pairs with none left over. Only the ones digit decides: 0, 2, 4, 6 or 8 means even.',
      [hp('', 'Make pairs. Is one left over? Then the number is odd.'), hp('', 'Look at the ones digit: 0, 2, 4, 6, 8 means even.')]);
    if (lv === 3) { const wrong = q.ia.items.map(x => Math.floor(+x / 10) % 2 === 0 ? 'A' : 'B').join(''); if (wrong !== q.ia.ans) mis(q, [[wrong, 'even-tens', 'Look at the ones digit, not the tens digit: 34 is even because 4 is even.']]); }
    return q;
  });
  const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  /* factors and multiples (4.OA.B.4): Easy multiples of 2, 5 or 10; Medium multiples of 3, 4 or 6; Hard prime or composite, with odd composites */
  const gSortMult = IA('group', () => {
    const lv = lvOf();
    if (lv === 3) {
      const P = shuf([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]).slice(0, 3);
      const odd = shuf([9, 15, 21, 25, 27, 33, 35, 39, 49, 51, 57, 63, 77, 81, 87, 91, 93]).slice(0, 2), C = odd.concat(pick([12, 18, 24, 32, 44, 56, 62]));
      const items = shuf(P.concat(C)).map(String), sf = x => { let f = 3; while (x % f) f += 2; return f; };
      const q = groupQ('Sort the numbers: <b>Prime</b> or <b>Composite</b>?', items, ['Prime', 'Composite'], x => isPrime(+x),
        `A prime number has exactly two factors: 1 and itself. ${odd.map(x => `${x} = ${sf(x)} × ${x / sf(x)}`).join(' and ')}, so these odd numbers are composite.`,
        [hp('', 'Try dividing by 2, 3, 5 and 7. If one of them works (and is not the number itself), the number is composite.'), hp('', 'Odd numbers can be composite too: 21 = 3 × 7.')]);
      const wrong = items.map(x => +x % 2 || +x === 2 ? 'A' : 'B').join('');
      if (wrong !== q.ia.ans) mis(q, [[wrong, 'odd-is-prime', 'Not every odd number is prime. Check for factors like 3, 5 and 7: 21 = 3 × 7.']]);
      return q;
    }
    const m = lv === 1 ? pick([2, 5, 10]) : pick([3, 4, 6]), k = L(4, 6, 6);
    let items, g = 0;
    do items = distinct(k, () => rnd() < .5 ? m * riU(1, lv === 1 ? 10 : 12) : riU(2, m * (lv === 1 ? 10 : 12))); while ((items.every(x => x % m === 0) || items.every(x => x % m)) && g++ < 50);
    return groupQ(`Sort the numbers: <b>Multiple of ${m}</b> or <b>Not a multiple of ${m}</b>?`, items.map(String), [`Multiple of ${m}`, `Not a multiple of ${m}`], x => +x % m === 0,
      `Multiples of ${m} are the numbers you say when you skip-count by ${m}: ${Array.from({ length: 8 }, (_, i) => m * (i + 1)).join(', ')}, … A number is a multiple of ${m} when it divides by ${m} with nothing left over.`,
      [hp('', `Skip-count by ${m}. Do you say the number?`), hp('', `Or divide by ${m}: is anything left over?`)]);
  });

  /* ---------- build a number with place-value blocks ---------- */
  function buildQ(t, places, target, need, total, e, h) {
    const std = places.map((p, k) => k === 0 ? Math.floor(target / PV[p]) : Math.floor(target / PV[p]) % 10);
    if (need) { const k = places.indexOf(need.p); std[k + 1] += (std[k] - need.n) * 10; std[k] = need.n; }
    const q = Q(t, chart(places), places.map((p, k) => pw(std[k], p)).join(' '), null, e, { ia: { k: 'build', places, target, need, total, std } });
    q.say = plain(t);
    return hint(q, h);
  }
  /* teen numbers (K.NBT.A.1): Easy 11–15 with the total shown; Medium 11–19; Hard one more or one less than a teen number */
  const gBuildK = IA('build', () => {
    const lv = lvOf(), n = L(riU(11, 15), riU(11, 19), riU(12, 18)), mo = lv === 3 ? pick([1, -1]) : 0, base = n - mo;
    const t = lv === 3 ? `Build the number that is <b>1 ${mo > 0 ? 'more' : 'less'} than ${base}</b>.` : `Build <b>${n}</b> with tens and ones.`;
    return buildQ(t, ['t', 'o'], n, null, lv === 1, `${lv === 3 ? `1 ${mo > 0 ? 'more' : 'less'} than ${base} is ${n}. ` : ''}${n} is 1 ten and ${pw(n - 10, 'o')}.`,
      [hp('', 'A ten is a stick of 10 ones.'), hp('', lv === 3 ? `Build ${base} first, then ${mo > 0 ? 'add' : 'take away'} 1 one.` : `${n} is 10 and ${n - 10} more.`)]);
  });
  /* tens and ones (1.NBT.B.2): Easy to 50 with the total shown; Medium to 99; Hard: use exactly one ten fewer (trade a ten for 10 ones) */
  const gBuild1 = IA('build', () => {
    const lv = lvOf(), n = L(riU(11, 50), riU(10, 99), riU(21, 99)), tens = Math.floor(n / 10), o = n % 10, need = lv === 3 ? { p: 't', n: tens - 1 } : null;
    const q = buildQ(need ? `Build <b>${n}</b> using exactly <b>${pw(need.n, 't')}</b>.` : `Build <b>${n}</b> with tens and ones.`, ['t', 'o'], n, need, lv === 1,
      need ? `${n} is ${pw(tens, 't')} ${pw(o, 'o')}. Trade 1 ten for 10 ones: ${pw(need.n, 't')} ${pw(o + 10, 'o')} is still ${n}.` : `${n} is ${pw(tens, 't')} and ${pw(o, 'o')}.`,
      [hp('', 'The tens digit says how many tens. The ones digit says how many ones.'), hp('', need ? '1 ten is the same as 10 ones.' : `In ${n}, the ${String(n)[0]} is in the tens place.`)]);
    if (need) mis(q, [[`${tens},${o}`, 'ignore-trade', `That makes ${n}, but with ${pw(tens, 't')}. Use ${pw(need.n, 't')}: trade 1 ten for 10 ones.`]]);
    else if (o && o !== tens) mis(q, [[`${o},${tens}`, 'pv-reversed', `That makes ${10 * o + tens}. The first digit of ${n} is the tens.`]]);
    return q;
  });
  /* hundreds, tens and ones (2.NBT.A.1): Easy 100–499 with the total shown; Medium to 999, often with a zero; Hard: one hundred fewer */
  const gBuild2 = IA('build', () => {
    const lv = lvOf(); let h, t, o;
    if (lv === 1) { h = riU(1, 4); t = riU(1, 9); o = riU(1, 9); }
    else if (lv === 2) { h = riU(1, 9); t = riU(0, 9); o = riU(0, 9); if (rnd() < .5) { if (rnd() < .5) t = 0; else o = 0; } }
    else { h = riU(2, 9); t = riU(0, 9); o = riU(0, 9); }
    const n = 100 * h + 10 * t + o, need = lv === 3 ? { p: 'h', n: h - 1 } : null;
    const q = buildQ(need ? `Build <b>${n}</b> using exactly <b>${pw(need.n, 'h')}</b>.` : `Build <b>${n}</b> with hundreds, tens and ones.`, ['h', 't', 'o'], n, need, lv === 1,
      need ? `${n} is ${pw(h, 'h')} ${pw(t, 't')} ${pw(o, 'o')}. Trade 1 hundred for 10 tens: ${pw(h - 1, 'h')} ${pw(t + 10, 't')} ${pw(o, 'o')} is still ${n}.`
        : `${n} is ${pw(h, 'h')}, ${pw(t, 't')} and ${pw(o, 'o')}.${t === 0 || o === 0 ? ' A zero means no blocks in that place.' : ''}`,
      [hp('', 'Read the number one digit at a time: hundreds, tens, ones.'), hp('', need ? '1 hundred is the same as 10 tens.' : 'A 0 digit means no blocks of that kind.')]);
    if (need) mis(q, [[`${h},${t},${o}`, 'ignore-trade', `That makes ${n}, but with ${pw(h, 'h')}. Use ${pw(h - 1, 'h')}: trade 1 hundred for 10 tens.`]]);
    else if (t === 0 && o) mis(q, [[`${h},${o},0`, 'pv-zero', `That makes ${100 * h + 10 * o}. ${n} has 0 tens, so the ${o} goes in the ones.`]]);
    return q;
  });

  /* ================= second wave (MPA-21 roll-out) =================
     Same four kinds of widget, with questions for the standard of each new topic. */
  const commas = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
  /* na cards that belong in box A and nb for box B, all different, mixed up. side[x] tells groupQ where each one goes. */
  function twoSides(na, nb, fa, fb) {
    const A = distinct(na, fa), B = distinct(nb, fb), items = shuf(A.concat(B));
    return { items, inA: x => A.includes(x) };
  }
  /* how many cards per box: Easy 2 + 2, Medium 3 + 3, Hard 6 split unevenly or evenly */
  const split = () => L([2, 2], [3, 3], pick([[2, 4], [3, 3], [4, 2]]));

  /* K.CC.C.7, numbers 0–10: Easy 3 numbers that are not neighbours; Medium 4; Hard 5, sometimes greatest first */
  const gOrderK = IA('order', () => {
    const lv = lvOf();
    let nums; do nums = distinct(L(3, 4, 5), () => riU(0, 10)); while (lv === 1 && nums.some((a, i) => nums.some((b, j) => i !== j && Math.abs(a - b) < 2)));
    return orderQ(nums, String, lv === 3 && rnd() < .5 ? 'down' : 'up', [hp('', 'Count from 0 to 10. Which number do you say first?'), hp('', 'Put that card first. Then keep counting to find the next one.')]);
  });
  /* 1.OA.C.6, partners of 10: Easy sums that miss 10 by 2 or more; Medium sums of 8, 9, 11 or 12; Hard only 9 and 11 */
  const gSortTen = IA('group', () => {
    const lv = lvOf(), [na, nb] = split(), key = s => s.split(' + ').sort().join('+');
    let S, g = 0;
    do S = twoSides(na, nb, () => { const a = riU(1, 9); return `${a} + ${10 - a}`; },
      () => { const sum = L(pick([5, 6, 7, 8]), pick([8, 9, 11, 12]), pick([9, 11])), a = riU(Math.max(1, sum - 9), Math.min(9, sum - 1)); return `${a} + ${sum - a}`; });
    while (new Set(S.items.map(key)).size < S.items.length && g++ < 200);
    return groupQ('Does it make 10? Sort the cards: <b>Makes 10</b> or <b>Does not make 10</b>?', S.items, ['Makes 10', 'Does not make 10'], S.inA,
      'Partners of 10 are 1 and 9, 2 and 8, 3 and 7, 4 and 6, 5 and 5.',
      [hp('', 'Think of a ten frame. Do the two numbers fill all 10 boxes with none left over?'), hp('', 'Start at the bigger number and count on. Do you stop at 10?')]);
  });
  /* 1.NBT.A.1, numbers to 120: Easy a stretch of 20 below 100 labelled every 5; Medium 90–110 or 100–120 labelled at the ends and
     the middle; Hard the same stretches with only the ends labelled */
  const gNl120 = IA('nline', () => {
    const lv = lvOf(), lo = L(10 * riU(2, 8), pick([90, 100]), pick([90, 100])), show = L([0, 5, 10, 15, 20], [0, 10, 20], [0, 20]);
    const ticks = Array.from({ length: 21 }, (_, i) => String(lo + i));
    let ans; do ans = riU(1, 19); while (show.includes(ans));
    const s = near(show, ans), k = Math.abs(ans - s), right = ans > s, val = ticks[ans];
    const q = nlQ(`Mark <b>${val}</b> on the number line.`, ticks, show, ans,
      `Start at ${ticks[s]} and count ${right ? 'on' : 'back'} ${k} jump${k > 1 ? 's' : ''} to reach ${val}.${lo + 20 > 100 && ans > 100 - lo ? ' After 100 the counting starts again: 101, 102, 103.' : ''}`,
      [hp('', 'Find the numbers that are written. Each tick is 1 more.'), hp('', `Start at ${ticks[s]} and count ${right ? 'on' : 'back'} to ${val}.`)]);
    if (k >= 2) mis(q, [[String(ans + (right ? -1 : 1)), 'nl-count-ticks', `Count the jumps, not the tick marks: from ${ticks[s]} to ${val} is ${k} jumps.`]]);
    return q;
  });
  /* 2.NBT.A.1 and A.3, forms of a two-digit number: Easy expanded form (40 + 7) with the total shown; Medium number names;
     Hard more than 9 ones (3 tens 14 ones), built with the fewest blocks, so ten ones must be traded for a ten */
  const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const gBuildForm = IA('build', () => {
    const lv = lvOf(), t = L(riU(1, 6), riU(2, 9), riU(3, 9)), o = L(riU(1, 9), riU(1, 9), riU(0, 8)), n = 10 * t + o;
    if (lv === 3) {
      const q = buildQ(`Build the same number as <b>${pw(t - 1, 't')} ${pw(o + 10, 'o')}</b>. Use as few blocks as you can.`, ['t', 'o'], n, { p: 't', n: t }, false,
        `10 ones make 1 ten, so ${pw(t - 1, 't')} ${pw(o + 10, 'o')} is the same as ${pw(t, 't')} ${pw(o, 'o')}. That is ${n}.`,
        [hp('', '10 ones can be traded for 1 ten.'), hp('', `How many tens are in ${o + 10}? How many ones are left?`)]);
      return mis(q, [[`${t - 1},${o + 10}`, 'ignore-trade', `That makes ${n}, but fewer blocks will do it: trade 10 ones for 1 ten.`]]);
    }
    const q = buildQ(`Build <b>${lv === 1 ? `${10 * t} + ${o}` : `${TENS[t]}-${ONES[o]}`}</b> with tens and ones.`, ['t', 'o'], n, null, lv === 1,
      `${lv === 1 ? `${10 * t} + ${o}` : `${cap1(TENS[t])}-${ONES[o]}`} is ${n}: ${pw(t, 't')} and ${pw(o, 'o')}.`,
      [hp('', lv === 1 ? `How many tens make ${10 * t}?` : 'Say the number slowly. The first part tells the tens.'), hp('', `${10 * t} is ${pw(t, 't')}.`)]);
    if (o !== t) mis(q, [[`${o},${t}`, 'pv-reversed', `That makes ${10 * o + t}. Check which part tells the tens.`]]);
    return q;
  });
  /* 3.NBT.A.1, rounding: Easy to the nearest 10 (never a 5); Medium to the nearest 100, clearly on one side; Hard to the nearest
     100 close to the middle, with the exact middle (…50 rounds up) and ones digits that point the other way */
  const gSortRound = IA('group', () => {
    const lv = lvOf(), p = L(10, 100, 100), k = L(riU(1, 8), riU(1, 8), riU(1, 8)), lo = k * p, hi = lo + p, [na, nb] = split();
    const S = twoSides(na, nb, () => lo + L(riU(1, 4), riU(3, 39), 10 * riU(3, 4) + pick([5, 6, 7, 8, 9])), () => lo + L(riU(6, 9), riU(61, 97), 10 * riU(5, 6) + riU(0, 4)));
    if (lv === 3) { const i = S.items.findIndex(x => !S.inA(x)); if (!S.items.includes(lo + 50)) S.items[i] = lo + 50; }
    const q = groupQ(`Round each number to the nearest <b>${p}</b>. Sort the cards: <b>${lo}</b> or <b>${hi}</b>?`, S.items.map(String), [`Rounds to ${lo}`, `Rounds to ${hi}`], x => +x - lo < p / 2,
      `The middle of ${lo} and ${hi} is ${lo + p / 2}. Numbers below the middle round to ${lo}. Numbers at the middle or above round to ${hi}.`,
      [hp('', `Which number is halfway between ${lo} and ${hi}?`), hp('', `Is the number below ${lo + p / 2}? Then it is closer to ${lo}.`)]);
    if (lv === 3) { const w = q.ia.items.map(x => +x % 10 >= 5 ? 'B' : 'A').join(''); if (w !== q.ia.ans) mis(q, [[w, 'round-wrong-digit', 'To round to the nearest 100, look at the tens digit, not the ones digit.']]); }
    return q;
  });
  /* 3.OA.D.9, patterns in the multiplication table: is the product even or odd? Easy facts of 2 and 5; Medium 2, 5 and 9;
     Hard any factors 3–9, where most even products have one odd factor */
  const gSortProd = IA('group', () => {
    const [na, nb] = split(), key = s => s.split(' × ').sort().join('×');
    const fact = even => () => { let a, b; do { a = L(pick([2, 5]), pick([2, 5, 9]), riU(3, 9)); b = L(riU(1, 9), riU(2, 9), riU(3, 9)); } while ((a * b % 2 === 0) !== even || (lvOf() === 3 && even && a % 2 === 0 && b % 2 === 0)); return rnd() < .5 ? `${a} × ${b}` : `${b} × ${a}`; };
    let S, g = 0; do S = twoSides(na, nb, fact(true), fact(false)); while (new Set(S.items.map(key)).size < S.items.length && g++ < 200);
    const q = groupQ('Is the product even or odd? Sort the facts: <b>Even product</b> or <b>Odd product</b>?', S.items, ['Even product', 'Odd product'], S.inA,
      'If a factor is even, the product makes pairs, so it is even. The product is odd only when both factors are odd.',
      [hp('', 'Work out each product and look at its ones digit: 0, 2, 4, 6 or 8 means even.'), hp('', 'Look for a pattern: what happens when one factor is even?')]);
    const w = q.ia.items.map(x => x.split(' × ').some(f => +f % 2) ? 'B' : 'A').join('');
    if (w !== q.ia.ans) mis(q, [[w, 'odd-factor-odd', 'One odd factor is not enough. The product is odd only when both factors are odd: 3 × 4 = 12 is even.']]);
    return q;
  });
  /* 3.NF.A.3d, comparing fractions: Easy the same denominator; Medium 3 and Hard 4 with the same numerator (Hard sometimes greatest first) */
  const gOrderFrac3 = IA('order', () => {
    const lv = lvOf();
    if (lv === 1) {
      const d = pick([4, 6, 8]);
      return orderQ(distinct(3, () => riU(1, d - 1)), n => `${n}/${d}`, 'up', [hp('', `All the pieces are the same size: ${d === 4 ? 'fourths' : d === 6 ? 'sixths' : 'eighths'}.`), hp('', 'More pieces of the same size make a bigger fraction.')], 'fractions', 'The pieces are the same size, so more pieces make a bigger fraction.');
    }
    const n = L(1, pick([1, 2, 3]), pick([1, 2])), ds = shuf([2, 3, 4, 6, 8].filter(d => d > n)).slice(0, L(3, 3, 4)), dir = lv === 3 && rnd() < .5 ? 'down' : 'up';
    const lab = new Map(ds.map(d => [n / d, `${n}/${d}`]));
    const q = orderQ(ds.map(d => n / d), v => lab.get(v), dir, [hp('', 'The top numbers are the same, so compare the size of the pieces.'), hp('', 'Cutting a whole into more pieces makes each piece smaller.')], 'fractions', 'The number of pieces is the same. The more parts the whole is cut into, the smaller each piece is.');
    return mis(q, [[q.ia.ans.slice().reverse().join('|'), 'bigger-denominator', 'A bigger bottom number means more pieces in the whole, so each piece is smaller: 1/8 is less than 1/2.']]);
  });
  /* 4.NBT.A.2, multi-digit numbers: Easy 3 five-digit numbers with different first digits; Medium 4 six-digit numbers with the same
     first digit; Hard 4, where the number with the biggest first digit has fewer digits */
  const gOrderBig = IA('order', () => {
    const lv = lvOf(); let nums;
    if (lv === 1) nums = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).map(d => d * 10000 + riU(0, 9999));
    else if (lv === 2) { const d = riU(1, 9); nums = shuf([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).map(t => d * 100000 + t * 10000 + riU(0, 9999)); }
    else { const d = riU(1, 5), t = riU(0, 9); nums = [riU(60000, 99999), riU(6, 9) * 1000 + riU(0, 999), d * 100000 + t * 10000 + 1000 * riU(0, 4) + riU(0, 999), d * 100000 + t * 10000 + 1000 * riU(5, 9) + riU(0, 999)]; }
    const q = orderQ(nums, commas, lv === 3 && rnd() < .5 ? 'down' : 'up', [hp('', 'First count the digits. A whole number with more digits is bigger.'), hp('', 'Same number of digits? Compare the first place where they are different.')]);
    const w = nums.map(commas).sort((x, y) => (x < y ? -1 : 1) * (q.ia.dir === 'up' ? 1 : -1));
    if (lv === 3 && w.join('|') !== q.ia.ans.join('|')) mis(q, [[w.join('|'), 'first-digit-only', 'Count the digits first: 102,000 has 6 digits, so it is bigger than 98,000, even though 9 is bigger than 1.']]);
    return q;
  });
  /* 4.NF.A.2, the benchmark 1/2: Easy fractions far from 1/2; Medium any; Hard fractions just below or just above 1/2 */
  const HALF = { 1: [['1/4', '1/6', '1/8', '1/10', '2/10', '1/5'], ['3/4', '5/6', '7/8', '9/10', '8/10', '4/5']],
    2: [['1/3', '2/5', '2/6', '3/8', '2/8', '3/10', '4/10', '4/12', '5/12'], ['2/3', '3/5', '4/6', '5/8', '6/8', '7/10', '6/10', '8/12', '7/12']],
    3: [['2/5', '3/8', '4/10', '5/12', '45/100', '48/100', '49/100'], ['3/5', '5/8', '6/10', '7/12', '55/100', '52/100', '51/100']] };
  const gSortHalf = IA('group', () => {
    const H2 = HALF[lvOf()], [na, nb] = split(), S = twoSides(na, nb, () => H2[0][riU(0, H2[0].length - 1)], () => H2[1][riU(0, H2[1].length - 1)]), [n, d] = (S.items.find(x => x.split('/')[1] % 2 === 0) || S.items[0]).split('/').map(Number);   /* explain one with an even bottom number when there is one */
    return groupQ('Compare each fraction to 1/2. Sort the fractions: <b>Less than 1/2</b> or <b>Greater than 1/2</b>?', S.items, ['Less than 1/2', 'Greater than 1/2'], S.inA,
      `A fraction equals 1/2 when the top is half of the bottom. Half of ${d} is ${d / 2}, and ${n} is ${2 * n < d ? 'less' : 'more'} than that, so ${n}/${d} is ${2 * n < d ? 'less' : 'greater'} than 1/2.`,
      [hp('', 'Find half of the bottom number.'), hp('', 'Is the top number less than half of the bottom number, or more?')]);
  });
  /* 4.MD.A.1 and 5.MD.A.1, measurements in two units: Easy 3 cards; Medium 4; Hard 4 that are close together. Grade 4 uses whole
     numbers only; Grade 5 Hard has a decimal (1.5 km). dec: the decimal version */
  const UNITS = [['m', 'cm', 100], ['km', 'm', 1000], ['kg', 'g', 1000], ['L', 'mL', 1000], ['ft', 'in', 12], ['hr', 'min', 60]];
  const gOrderUnits = dec => IA('order', () => {
    const lv = lvOf(), hardDec = dec && lv === 3, [U, u, f] = pick(hardDec ? UNITS.slice(0, 4) : UNITS), k = riU(2, 6), step = f === 12 ? 1 : f === 60 ? 5 : f / 20;
    const big = v => [v, `${+(v / f).toFixed(2)} ${U}`], small = v => [v, `${commas(v)} ${u}`];
    let cs;
    if (lv === 1) cs = [big(k * f), big((k + 2) * f), small((k + 1) * f - step * riU(1, 4))];
    else if (lv === 2) cs = [big(k * f), big((k + 1) * f), small(k * f + step * riU(2, 8)), small(k * f - step * riU(2, 8))];
    else cs = [big(k * f), hardDec ? big(k * f + f / 2) : big((k + 1) * f), small(k * f + step * riU(1, 4)), small(k * f - step * riU(1, 4))];
    const lab = new Map(cs), num = s => +s.split(' ')[0].replace(/,/g, ''), dir = lv === 3 && rnd() < .5 ? 'down' : 'up';
    const q = orderQ(cs.map(c => c[0]), v => lab.get(v), dir, [hp('', `Change every card to the same unit: 1 ${U} = ${commas(f)} ${u}`), hp('', `${cs[0][1]} = ${commas(cs[0][0])} ${u}`)], 'measurements',
      `1 ${U} = ${commas(f)} ${u}, so ${cs[0][1]} = ${commas(cs[0][0])} ${u}${hardDec ? ` and ${cs[1][1]} = ${commas(cs[1][0])} ${u}` : ''}.`);
    /* read-aloud says the whole word: "385 centimeters", not "385 cm" */
    const SAY = { m: 'meter', cm: 'centimeter', km: 'kilometer', kg: 'kilogram', g: 'gram', L: 'liter', mL: 'milliliter', ft: 'foot', in: 'inch', hr: 'hour', min: 'minute' }, many = { ft: 'feet', in: 'inches' };
    q.say = `Put the measurements in order from ${dir === 'up' ? 'least to greatest' : 'greatest to least'}: ${q.ia.items.map(x => { const [v, un] = x.split(' '); return `${v} ${many[un] || SAY[un] + 's'}`; }).join(', ')}.`;
    const w = cs.map(c => c[1]).sort((x, y) => (num(x) - num(y)) * (dir === 'up' ? 1 : -1));
    if (w.join('|') !== q.ia.ans.join('|')) mis(q, [[w.join('|'), 'ignore-units', `Look at the units too. Change ${U} to ${u} first: 1 ${U} = ${commas(f)} ${u}.`]]);
    return q;
  });
  /* 4.MD.C.5–7, 4.G.A.1, acute or obtuse: Easy tens far from 90°; Medium any size; Hard an angle given as two parts to add */
  const gSortAngle = IA('group', () => {
    const lv = lvOf(), [na, nb] = split();
    const two = s => { const a = riU(25, 65); return `${a}° + ${s - a}°`; };
    const S = twoSides(na, nb, () => L(`${10 * riU(1, 6)}°`, `${riU(15, 85)}°`, two(riU(75, 88))), () => L(`${10 * riU(12, 17)}°`, `${riU(95, 170)}°`, two(riU(92, 110))));
    const q = groupQ(`${lv === 3 ? 'Each card shows the two parts of one angle. ' : ''}Sort the angles: <b>Acute</b> or <b>Obtuse</b>?`, S.items, ['Acute', 'Obtuse'], S.inA,
      `An acute angle is less than 90°. An obtuse angle is more than 90° and less than 180°.${lv === 3 ? ' Add the two parts to find the whole angle.' : ''}`,
      [hp('', lv === 3 ? 'Add the two parts first.' : 'A square corner is 90°.'), hp('', 'Less than 90° is acute. More than 90° is obtuse.')]);
    if (lv === 3) mis(q, [[q.ia.ans.replace(/B/g, 'A'), 'angle-parts', 'Each part is less than 90°, but the whole angle is both parts together. Add them first.']]);
    return q;
  });
  /* 5.NF.B.5 and B.7, multiplication as scaling: does the answer come out less or greater than the number you start with? Decide without working it
     out. Easy unit fractions and whole numbers; Medium proper and improper fractions; Hard factors close to 1, mixed numbers and
     dividing by a whole number or a unit fraction */
  const gSortScale = IA('group', () => {
    const n = L(pick([6, 8, 10, 12]), pick([12, 20, 24]), pick([12, 24, 36, 48])), [na, nb] = split(), d = () => pick([3, 4, 5, 6, 8]);
    const S = twoSides(na, nb,
      () => { const x = d(); return L(`${n} × 1/${x}`, `${n} × ${riU(1, x - 1)}/${x}`, rnd() < .35 ? `${n} ÷ ${pick([2, 3, 4])}` : `${n} × ${x - 1}/${x}`); },
      () => { const x = d(); return L(`${n} × ${riU(2, 9)}`, `${n} × ${x + riU(1, x - 1)}/${x}`, rnd() < .35 ? `${n} ÷ 1/${pick([2, 3, 4])}` : rnd() < .5 ? `${n} × ${x + 1}/${x}` : `${n} × 1 1/${x}`); });
    const q = groupQ(`Do not work it out. Will the answer be <b>less than ${n}</b> or <b>greater than ${n}</b>?`, S.items, [`Less than ${n}`, `Greater than ${n}`], S.inA,
      `Multiplying ${n} by a number less than 1 gives less than ${n}. Multiplying by a number greater than 1 gives more than ${n}.${lvOf() === 3 ? ' Dividing by a fraction less than 1 gives more, because you count how many small parts fit.' : ''}`,
      [hp('', 'Look at the second number. Is it less than 1 or greater than 1?'), hp('', `${n} × 1 = ${n}. Taking only part of ${n} gives less.`)]);
    const w = q.ia.items.map(x => x.includes('×') ? 'B' : 'A').join('');
    if (w !== q.ia.ans) mis(q, [[w, 'mul-makes-bigger', `Multiplying does not always make a number bigger: ${n} × 1/2 is only half of ${n}.`]]);
    return q;
  });

  /* ================= build it with counters and fraction pieces (MPA-40) ================= */
  const MAKECAP = 12, PIECE = { 1: '#ffd8a8', 2: '#a5d8ff', 3: '#b2f2bb', 4: '#ffc9c9', 5: '#d0bfff', 6: '#ffec99', 8: '#99e9f2', 10: '#fcc2d7', 12: '#d8f5a2' };
  const one = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, gcd2 = (a, b) => b ? gcd2(b, a % b) : a;
  /* print versions: empty boxes for counters (draw them), empty strips for fraction pieces (shade them) */
  const strips = (n, parts) => `<div class="iastrips">${Array.from({ length: n }, () => `<div class="iastrip">${Array.from({ length: parts }, () => '<span></span>').join('')}</div>`).join('')}</div>`;
  const plates = n => `<div class="iaplates">${Array.from({ length: n }, () => '<span></span>').join('')}</div>`;
  function makeQ(t, v, a, e, ia, h) { const q = Q(t, v, a, null, e, { ia: Object.assign({ k: 'make', rule: null, total: false }, ia) }); q.say = plain(t.replace(/<br>/g, ' ')); return hint(q, h); }
  /* K.OA.A.3, two parts of a number: Easy 4 to 6 with the total shown; Medium 6 to 10; Hard 6 to 10 with a rule about the parts, so
     only one pair works */
  const gMakeTwo = IA('make', () => {
    const lv = lvOf(), n = L(riU(4, 6), riU(6, 10), riU(6, 10)), d = lv === 3 ? (n % 2 ? 1 : pick([0, 2])) : null, rd = lv === 3 ? (n + d) / 2 : Math.ceil(n / 2), yl = n - rd;
    const ask = d === null ? 'Use both colors.' : d === 0 ? 'Use the same number of red and yellow.' : `Use ${d} more red than yellow.`;
    const q = makeQ(`Build <b>${n}</b> with red and yellow counters. ${ask}`, boxes(['Red', 'Yellow']), `${rd} red, ${yl} yellow`,
      `${rd} red and ${yl} yellow make ${n}: ${rd} + ${yl} = ${n}.${d === null ? ' Other pairs work too.' : ''}`,
      { look: 'colors', cols: [{ n: 'red counter', v: 1, i: 'r' }, { n: 'yellow counter', v: 1, i: 'y' }], target: n, rule: d === null ? { both: true } : { diff: d }, total: lv === 1, std: [rd, yl] },
      [hp('', d === null ? 'Put some red counters on the mat. Then add yellow counters until you have enough.' : d === 0 ? 'Add one red and one yellow each time, like partners.' : `Start with ${d} red. Then add one red and one yellow each time.`), hp('', `Count all the counters. Stop when you get to ${n}.`)]);
    return d ? mis(q, [[`${d},${n - d}`, 'added-both', `That uses ${d} red. The question asks for ${d} more red than yellow.`]].filter(x => n - d !== yl && n > d)) : q;
  });
  const groupsIa = (g, e, shown, total) => ({ look: 'plates', cols: Array.from({ length: shown }, (_, i) => ({ n: `counter on plate ${i + 1}`, v: 1, i: 'b' })), target: g * e, rule: { g, e }, total, std: Array.from({ length: shown }, (_, i) => i < g ? e : 0) });
  const plateKey = (g, e) => Array(g).fill(e).join(',');
  /* 3.OA.A.1, equal groups: Easy 2 or 3 plates, only those on the mat; Medium g × e with 5 plates to choose from; Hard the total and
     the number of groups, so the child works out how many go in each */
  const gMakeGroups = IA('make', () => {
    const lv = lvOf(), g = L(riU(2, 3), riU(2, 4), riU(3, 5)), e = L(riU(2, 4), riU(2, 5), riU(3, 6)), n = g * e, shown = lv === 1 ? g : 5;
    const q = makeQ(lv === 1 ? `Build <b>${g} × ${e}</b>. Put ${e} counters on each plate.` : lv === 2 ? `Build <b>${g} × ${e}</b> with plates and counters.` : `Build <b>${n}</b> as <b>${g} equal groups</b>. Use one plate for each group.`,
      plates(shown), `${one(g, 'plate')} with ${e} on each`, `${g} × ${e} means ${g} groups of ${e}. ${Array(g).fill(e).join(' + ')} = ${n}.`, groupsIa(g, e, shown, lv === 1),
      [hp('', lv === 3 ? `Use ${g} plates. Put 1 counter on each plate, then go around again until you have used ${n}.` : `The first number tells how many plates. The second number tells how many on each plate.`), hp('', lv === 3 ? `${g} × ? = ${n}` : `Fill ${g} plates. Put ${e} counters on every plate.`)]);
    if (lv === 2 && g !== e) mis(q, [[[...Array(e).fill(g), ...Array(shown - e).fill(0)].join(','), 'swap-groups', `That is ${e} groups of ${g}. ${g} × ${e} means ${g} groups with ${e} in each.`]]);
    if (lv === 3) mis(q, [[[...Array(g).fill(Math.min(MAKECAP, n)), ...Array(shown - g).fill(0)].join(','), 'all-in-each', `There are ${n} counters in all, not ${n} on each plate. Share them.`]].filter(() => n <= MAKECAP));
    return q;
  });
  /* 3.OA.A.2, meanings of division: Easy share up to 12 on the plates shown; Medium share up to 20 with 5 plates to choose from;
     Hard the size of each group is given and the child finds how many plates it takes */
  const gMakeShare = IA('make', () => {
    const lv = lvOf(), g = L(riU(2, 3), riU(2, 5), riU(2, 6)), e = L(riU(2, 4), riU(2, 4), riU(3, 5)), n = g * e, shown = L(g, 5, 6);
    const q = makeQ(lv === 3 ? `Put <b>${n}</b> counters in groups of <b>${e}</b>. Use one plate for each group.` : `Share <b>${n}</b> counters equally on <b>${g} plates</b>.`,
      plates(shown), `${one(g, 'plate')} with ${e} on each`, `${n} ÷ ${lv === 3 ? e : g} = ${lv === 3 ? g : e}. ${one(g, 'plate')} with ${e} on each is ${g} × ${e} = ${n}.`, groupsIa(g, e, shown, lv === 1),
      [hp('', lv === 3 ? `Put ${e} counters on one plate. Then fill the next plate.` : 'Put 1 counter on each plate. Then go around again.'), hp('', `Stop when you have used ${n} counters in all.`)]);
    if (lv === 3 && g !== e && e <= shown) mis(q, [[[...Array(e).fill(g), ...Array(shown - e).fill(0)].join(','), 'swap-groups', `That is ${e} plates with ${g} on each. Groups of ${e} means ${e} on every plate.`]]);
    return q;
  });
  /* fraction pieces: sizes is a list of denominators, biggest piece first. The worth of a piece is counted in 1/D of a whole. */
  function bars(t, num, den, sizes, o, e, h) {
    const D = sizes.concat(den).reduce((a, b) => a * b / gcd2(a, b), 1), nb = Math.ceil(num / den), col = sizes.indexOf(den);
    return makeQ(t, strips(nb, den), `${one(num, 'piece')} of 1/${den}`, e, Object.assign({ look: 'bars', cols: sizes.map(d => ({ n: `1/${d} piece`, v: D / d, i: d })), whole: D, bars: nb, target: num * D / den, std: sizes.map((_, i) => i === col ? num : 0) }, o), h);
  }
  const colsVal = (sizes, d, n) => sizes.map(x => x === d ? n : 0).join(',');
  /* 3.NF.A.1 and A.3: Easy only the pieces needed; Medium two sizes to choose from; Hard more than 1 whole */
  const gMakeFrac = IA('make', () => {
    const lv = lvOf(), d = L(pick([3, 4, 6]), pick([3, 4, 6, 8]), pick([2, 3, 4])), n = lv === 3 ? riU(d + 1, 2 * d - 1) : riU(2, d - 1);
    const other = lv === 1 ? null : d === 2 ? 3 : pick([2, 3, 4, 6, 8].filter(x => x !== d && (x % d && d % x))) || 5, sizes = other ? [d, other].sort((a, b) => a - b) : [d];
    const q = bars(`Build <b>${n}/${d}</b> with fraction pieces.`, n, d, sizes, {}, `${d} equal pieces make 1 whole, so each piece is 1/${d}. ${n}/${d} is ${n} pieces of 1/${d}.${lv === 3 ? ` That is more than 1 whole.` : ''}`,
      [hp('', `The bottom number tells the size of the piece. Find the 1/${d} pieces.`), hp('', `The top number tells how many pieces: ${n}.`)]);
    if (lv < 3 && n !== d - n) mis(q, [[colsVal(sizes, d, d - n), 'unshaded-parts', `That is ${d - n}/${d}, the part that should be empty. Build ${n} pieces.`]]);
    if (lv === 3) mis(q, [[colsVal(sizes, d, n - d), 'nl-whole-line', `That is ${n - d}/${d}. ${n}/${d} is more than 1 whole: fill the first strip, then keep going.`]]);
    return q;
  });
  /* 4.NF.B.3, adding fractions with the same denominator: Easy to eighths; Medium to twelfths; Hard past 1 whole */
  const gMakeLike = IA('make', () => {
    const lv = lvOf(), d = L(pick([4, 5, 6, 8]), pick([6, 8, 10, 12]), pick([4, 5, 6, 8])), s = lv === 3 ? riU(d + 1, 2 * d - 2) : riU(3, d - 1), a = lv === 3 ? riU(s - d + 1, d - 1) : riU(1, s - 1), b = s - a;
    return bars(`Build <b>${a}/${d} + ${b}/${d}</b> with fraction pieces.`, s, d, [d], {}, `${one(a, 'piece')} and ${one(b, 'piece')} make ${s} pieces, and each piece is still 1/${d}: ${a}/${d} + ${b}/${d} = ${s}/${d}.`,
      [hp('', `Put down ${a} of the 1/${d} pieces. Then add ${b} more.`), hp('', `The pieces stay the same size, so only the number of pieces changes: ${a} + ${b}.`)]);
  });
  /* 5.NF.A.1, unlike denominators with one size of piece: Easy one fraction already has that size; Medium both change; Hard both
     change and the sum can pass 1 whole */
  const gMakeUnlike = IA('make', () => {
    const lv = lvOf(), [b, d] = pick(L([[2, 4], [3, 6], [2, 6], [4, 8], [2, 8], [5, 10]], [[2, 3], [2, 5]], [[3, 4], [2, 3], [4, 6]])), D = b * d / gcd2(b, d);
    const a = lv === 3 ? riU(1, b - 1) : 1, c = lv === 1 ? riU(1, d / b) : riU(1, d - 1), x = a * D / b, y = c * D / d, s = x + y;
    const q = bars(`Build <b>${a}/${b} + ${c}/${d}</b> using only 1/${D} pieces.`, s, D, [D], {}, `${a}/${b} = ${x}/${D}${d === D ? '' : ` and ${c}/${d} = ${y}/${D}`}. ${x}/${D} + ${y}/${D} = ${s}/${D}, so use ${s} pieces.`,
      [hp('', `How many 1/${D} pieces are as long as ${a}/${b}?`), hp('', `${a}/${b} = ?/${D} and ${c}/${d} = ?/${D}. Add the two numbers of pieces.`)]);
    return s === a + c ? q : mis(q, [[String(a + c), 'no-rename', `${a} + ${c} counts pieces of different sizes. First change both fractions to ${D}ths: ${a}/${b} = ${x}/${D}.`]]);
  });

  /* ---------- scoring ---------- */
  /* put the pieces on the strips, biggest first, each on the first strip with room; null when one does not fit */
  function lay(ia, n) {
    const out = Array.from({ length: ia.bars }, () => []), room = out.map(() => ia.whole);
    for (const k of ia.cols.map((_, i) => i).sort((a, b) => ia.cols[b].v - ia.cols[a].v)) for (let j = 0; j < n[k]; j++) {
      const r = room.findIndex(x => x >= ia.cols[k].v); if (r < 0) return null;
      room[r] -= ia.cols[k].v; out[r].push(k);
    }
    return out;
  }
  function check(q, v) {
    const ia = q && q.ia; if (!ia || v == null) return false;
    v = String(v);
    if (ia.k === 'nline') return v === String(ia.ans);
    if (ia.k === 'order') return v === ia.ans.join('|');
    if (ia.k === 'group') return v === ia.ans;
    if (ia.k === 'build') {
      const n = v.split(',').map(Number); if (n.length !== ia.places.length || n.some(x => !(x >= 0 && x <= CAP))) return false;
      const sum = ia.places.reduce((s, p, k) => s + n[k] * PV[p], 0);
      return sum === ia.target && (!ia.need || n[ia.places.indexOf(ia.need.p)] === ia.need.n);
    }
    if (ia.k === 'make') {
      const n = v.split(',').map(Number), R = ia.rule; if (n.length !== ia.cols.length || n.some(x => !(x >= 0 && Number.isInteger(x)))) return false;
      if (n.reduce((s, x, k) => s + x * ia.cols[k].v, 0) !== ia.target) return false;
      if (!R) return true;
      if (R.both) return n.every(x => x > 0);
      if (R.diff != null) return n[0] - n[1] === R.diff;
      return n.filter(Boolean).length === R.g && n.every(x => !x || x === R.e);
    }
    return false;
  }

  /* the answer as a widget value (for the content audit and tests) */
  function ansValue(q) { const ia = q.ia; return ia.k === 'nline' ? String(ia.ans) : ia.k === 'order' ? ia.ans.join('|') : ia.k === 'group' ? ia.ans : ia.std.join(','); }

  /* ---------- topics ---------- */
  const IAS = { k5: [gSortK], k10: [gBuildK], g1_8: [gBuild1], g1_9: [gNlWhole, gOrder100], g2_4: [gSortEO], g2_10: [gBuild2, gOrder1000], g2_15: [gNlWhole], g3_9: [gNlFrac, gMakeFrac], g4_7: [gSortMult], g4_12: [gNlDec], g5_1: [gOrderDec, gNlDec3], g5_10: [gNlMixed], k9: [gNlK],
    k4: [gOrderK], g1_3: [gSortTen], g1_7: [gNl120], g2_5: [gBuildForm], g3_1: [gSortRound], g3_5: [gSortProd], g3_10: [gOrderFrac3], g4_1: [gOrderBig], g4_8: [gSortHalf],
    /* MPA-40: build it with counters and fraction pieces */
    k8: [gMakeTwo], g3_4: [gMakeGroups], g3_7: [gMakeShare], g4_9: [gMakeLike], g5_9: [gMakeUnlike],
    g4_13: [gOrderUnits(false)], g4_15: [gSortAngle], g5_11: [gSortScale], g5_13: [gOrderUnits(true)] };
  Object.entries(IAS).forEach(([id, gs]) => { const t = T.find(x => x.id === id); if (t) { t.gens = t.gens.concat(gs); t.i = gs; } });
  MP.IA_TOPICS = Object.keys(IAS).filter(id => T.some(t => t.id === id));

  /* ================= widget (browser only) ================= */
  let C = null; /* { q, el, st, locked, reveal, live, dragged } */
  const BLK = {
    h: '<svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true"><rect x="1" y="1" width="32" height="32" fill="#cfe8ff" stroke="#2b6cb0" stroke-width="2"/><path d="M7.4 1V33M13.8 1V33M20.2 1V33M26.6 1V33M1 7.4H33M1 13.8H33M1 20.2H33M1 26.6H33" stroke="#2b6cb0" stroke-width=".7" opacity=".6"/></svg>',
    t: '<svg viewBox="0 0 10 34" width="10" height="34" aria-hidden="true"><rect x="1" y="1" width="8" height="32" fill="#bfe5c8" stroke="#2f855a" stroke-width="1.6"/><path d="M1 7.4H9M1 13.8H9M1 20.2H9M1 26.6H9" stroke="#2f855a" stroke-width=".7"/></svg>',
    o: '<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><rect x="1" y="1" width="8" height="8" fill="#ffd9a0" stroke="#c05621" stroke-width="1.4"/></svg>'
  };
  function init(q) {
    const ia = q.ia;
    if (ia.k === 'nline') return { v: null };
    if (ia.k === 'order') return { o: ia.items.slice(), sel: null };
    if (ia.k === 'group') return { b: ia.items.map(() => '?'), sel: null };
    return { n: (ia.places || ia.cols).map(() => 0) };
  }
  function value() {
    if (!C) return null;
    const ia = C.q.ia, st = C.st;
    if (ia.k === 'nline') return st.v == null ? null : String(st.v);
    if (ia.k === 'order') return st.o.join('|');
    if (ia.k === 'group') return st.b.includes('?') ? null : st.b.join('');
    if (st.n.every(x => !x)) return null;
    return (ia.look === 'plates' ? st.n.slice().sort((a, b) => b - a) : st.n).join(',');
  }
  function needMsg() {
    const k = C && C.q.ia.k;
    return k === 'nline' ? 'Put the marker on the number line first: tap the line or drag the marker.' : k === 'group' ? 'Put every card in a box first.' : k === 'make' ? (C.q.ia.look === 'bars' ? 'Add some pieces first.' : 'Add some counters first.') : 'Add some blocks first.';
  }
  const tip = s => `<p class="iatip">${s}</p>`;
  const live = () => `<p class="sr" aria-live="polite" id="iaLive">${esc(C.live || '')}</p>`;
  function bodyNline() {
    const ia = C.q.ia, n = ia.ticks.length, v = C.st.v;
    const pin = (i, cls) => `<g class="nlm${cls ? ' ' + cls : ''}" transform="translate(${nx(i, n).toFixed(1)} 0)"><path d="M0 ${NY - 4} L-10 ${NY - 26} A12 12 0 1 1 10 ${NY - 26} Z"/></g>`;
    const attrs = ` role="slider" tabindex="${C.locked ? -1 : 0}" data-f="nl" aria-label="${esc(`Number line marker. The line has ${n} ticks from ${ia.ticks[0]} to ${ia.ticks[n - 1]}; the numbers printed under it are ${ia.show.map(i => ia.ticks[i]).join(', ')}`)}" aria-valuemin="0" aria-valuemax="${n - 1}" aria-valuenow="${v == null ? 0 : v}" aria-valuetext="${v == null ? 'not placed yet' : `tick ${v} of ${n - 1}, counting from ${esc(ia.ticks[0])}`}"${C.locked ? ' aria-disabled="true"' : ''}`;
    return `<div class="ianl">${nlSvg(ia, (C.reveal ? pin(ia.ans, 'ok') : '') + (v == null ? '' : pin(v, C.reveal ? 'no' : '')), attrs)}</div>${C.locked ? '' : tip('Tap the line or drag the marker. With a keyboard, use the arrow keys.')}`;
  }
  function cardBtn(i, label, extra, aria) {
    const sel = C.st.sel === i;
    return `<button type="button" class="iac${sel ? ' sel' : ''}${extra || ''}" data-i="${i}" data-f="c${i}" aria-pressed="${sel}" aria-label="${esc(aria || label)}" ${C.locked ? 'disabled' : ''}>${esc(label)}</button>`;
  }
  function bodyOrder() {
    const ia = C.q.ia, o = C.st.o;
    return `<div class="iaord">${o.map((x, i) => cardBtn(i, x, C.reveal ? (x === ia.ans[i] ? ' ok' : ' no') : '', `${x}, place ${i + 1} of ${o.length}`)).join('')}</div>
      <div class="iaends" aria-hidden="true"><span>◀ ${ia.dir === 'up' ? 'least' : 'greatest'}</span><span>${ia.dir === 'up' ? 'greatest' : 'least'} ▶</span></div>
      ${C.reveal ? `<div class="iaord ans" aria-label="The right order">${ia.ans.map(x => `<span class="iacard ok">${esc(x)}</span>`).join('')}</div>` : ''}
      ${C.locked ? '' : tip('Drag a card to its place, or tap two cards to swap them. With a keyboard: Tab to a card and press ← or →.')}${live()}`;
  }
  function bodyGroup() {
    const ia = C.q.ia, b = C.st.b, sel = C.st.sel, nm = k => k === '?' ? 'cards to sort' : ia.bins[k === 'A' ? 0 : 1];
    const cardsIn = k => ia.items.map((x, i) => b[i] === k ? cardBtn(i, x, C.reveal && k !== '?' ? (ia.ans[i] === k ? ' ok' : ' no') : '', `${x}${k === '?' ? '' : ', in ' + nm(k)}`) : '').join('');
    const area = (k, label) => `<div class="iabin${k === '?' ? ' pool' : ''}${sel != null && b[sel] !== k ? ' target' : ''}" data-bin="${k}"><button type="button" class="iabtn" data-bin="${k}" data-f="bin${k}" ${C.locked ? 'disabled' : ''} aria-label="${esc(k === '?' ? 'Cards to sort (put the chosen card back here)' : 'Box: ' + label + (sel != null ? '. Put the chosen card here' : ''))}">${esc(label)}</button><div class="iabody">${cardsIn(k) || (k === '?' ? '<span class="muted iadone">All sorted! Press ✔ Check.</span>' : '')}</div></div>`;
    return `<div class="iagrp">${area('?', 'Cards to sort')}<div class="iabins">${area('A', ia.bins[0])}${area('B', ia.bins[1])}</div></div>
      ${C.locked ? '' : tip('Drag each card into a box, or tap a card and then a box. With a keyboard: Tab to a card and press 1 or 2 (0 sends it back).')}${live()}`;
  }
  function bodyBuild() {
    const ia = C.q.ia, n = C.st.n, sum = ia.places.reduce((s, p, k) => s + n[k] * PV[p], 0);
    const col = (p, k) => `<div class="iacol p${p}" data-col="${k}"><div class="iahd">${cap1(PN[p][1])}</div>
      <div class="iablocks">${Array.from({ length: n[k] }, () => `<span class="blk" data-rm="${k}">${BLK[p]}</span>`).join('')}</div>
      <div class="iacnt" aria-hidden="true">${n[k]}</div>
      <div class="iapm"><button type="button" data-pm="-1" data-k="${k}" data-f="m${k}" aria-label="Take away one ${PN[p][0]} (now ${n[k]})" ${C.locked || !n[k] ? 'disabled' : ''}>−</button><button type="button" data-pm="1" data-k="${k}" data-f="p${k}" aria-label="Add one ${PN[p][0]} (now ${n[k]})" ${C.locked || n[k] >= CAP ? 'disabled' : ''}>+</button></div></div>`;
    return `<div class="iabuild">${C.locked ? '' : `<div class="iatray">${ia.places.map((p, k) => `<span class="blk src p${p}" data-add="${k}" title="Drag a ${PN[p][0]} onto the mat" aria-hidden="true">${BLK[p]}</span>`).join('')}<span class="muted">Drag blocks onto the mat, or use + and −.</span></div>`}
      <div class="iamat" data-mat="1">${ia.places.map(col).join('')}</div>
      ${ia.total ? `<div class="iatot">You made <b>${sum}</b></div>` : ''}
      ${C.reveal ? `<div class="fb hint" style="margin-top:8px">One way: ${esc(C.q.a)}</div>` : ''}
      <p class="sr" aria-live="polite" id="iaLive">${esc(ia.places.map((p, k) => pw(n[k], p)).join(', '))}</p></div>`;
  }
  /* counters and fraction pieces (MPA-40): the same tray, mat and + / − buttons as bodyBuild */
  const CTR = { r: ['#ef5350', '#b71c1c'], y: ['#ffd43b', '#946200'], b: ['#4dabf7', '#1864ab'] };
  const bit = c => /^[ryb]$/.test(c.i) ? `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="${CTR[c.i][0]}" stroke="${CTR[c.i][1]}" stroke-width="2"/></svg>` : `<span class="fpc" style="background:${PIECE[c.i]}">1/${c.i}</span>`;
  const room = (ia, n, k) => ia.look === 'bars' ? (m => { m[k]++; return !!lay(ia, m); })(n.slice()) : n[k] < MAKECAP;
  function bodyMake() {
    const ia = C.q.ia, n = C.st.n, sum = n.reduce((s, x, k) => s + x * ia.cols[k].v, 0), bar = ia.look === 'bars', plate = ia.look === 'plates';
    const pm = (c, k) => `<div class="iapm"><button type="button" data-pm="-1" data-k="${k}" data-f="m${k}" aria-label="Take away one ${c.n} (now ${n[k]})" ${C.locked || !n[k] ? 'disabled' : ''}>−</button><button type="button" data-pm="1" data-k="${k}" data-f="p${k}" aria-label="Add one ${c.n} (now ${n[k]})" ${C.locked || !room(ia, n, k) ? 'disabled' : ''}>+</button></div>`;
    const name = (c, k) => plate ? `Plate ${k + 1}` : bar ? `1/${c.i}` : c.i === 'r' ? 'Red' : 'Yellow';
    const blocks = k => `<div class="iablocks">${Array.from({ length: n[k] }, () => `<span class="blk" data-rm="${k}">${bit(ia.cols[k])}</span>`).join('')}</div>`;
    const src = plate ? [0] : ia.cols.map((_, k) => k);
    const mat = bar ? `<div class="iafmat" data-mat="1">${lay(ia, n).map(r => `<div class="iafbar">${r.map(k => `<span class="blk fp" data-rm="${k}" style="width:${100 * ia.cols[k].v / ia.whole}%;background:${PIECE[ia.cols[k].i]}">1/${ia.cols[k].i}</span>`).join('')}</div>`).join('')}<div class="iaends" aria-hidden="true"><span>0</span><span>1 whole</span></div></div>
        <div class="iafpm">${ia.cols.map((c, k) => `<div class="iafp1"><b>${name(c, k)}</b>${pm(c, k)}</div>`).join('')}</div>`
      : `<div class="iamat${plate ? ' iaplt' : ''}" data-mat="1">${ia.cols.map((c, k) => `<div class="iacol" data-col="${k}"><div class="iahd">${name(c, k)}</div>${blocks(k)}<div class="iacnt" aria-hidden="true">${n[k]}</div>${pm(c, k)}</div>`).join('')}</div>`;
    return `<div class="iabuild">${C.locked ? '' : `<div class="iatray">${src.map(k => `<span class="blk src" data-add="${k}" aria-hidden="true">${bit(ia.cols[k])}</span>`).join('')}<span class="muted">${plate ? 'Drag counters onto the plates, or use + and −.' : bar ? 'Drag pieces onto the strip, or use + and −.' : 'Drag counters onto the mat, or use + and −.'}</span></div>`}
      ${mat}${ia.total ? `<div class="iatot">You used <b>${sum}</b></div>` : ''}
      ${C.reveal ? `<div class="fb hint" style="margin-top:8px">One way: ${esc(C.q.a)}</div>` : ''}
      <p class="sr" aria-live="polite" id="iaLive">${esc(ia.cols.map((c, k) => plate ? `${name(c, k)}: ${n[k]}` : one(n[k], c.n)).join(', '))}</p></div>`;
  }
  const BODY = { nline: bodyNline, order: bodyOrder, group: bodyGroup, build: bodyBuild, make: bodyMake };
  function html(q) {
    if (!C || C.q !== q) C = { q, el: null, st: init(q), locked: false, reveal: false, live: '' };
    return `<div class="iaw ia-${q.ia.k}">${BODY[q.ia.k]()}</div>`;
  }
  function draw(focusKey) {
    if (!C || !C.el) return;
    const ae = document.activeElement, f = focusKey || (ae && C.el.contains(ae) && ae.getAttribute('data-f'));
    C.el.innerHTML = html(C.q);
    if (f) { const x = C.el.querySelector(`[data-f="${f}"]`); if (x && !x.disabled) x.focus({ preventScroll: true }); }
  }
  function nlSet(i) {
    const n = C.q.ia.ticks.length; i = Math.max(0, Math.min(n - 1, i));
    if (C.st.v === i) return;
    C.st.v = i; draw('nl');
  }
  function nlFromX(svg, x) { const r = svg.getBoundingClientRect(), vx = (x - r.left) * NW / r.width, n = C.q.ia.ticks.length; return Math.round((vx - NP) / ((NW - 2 * NP) / (n - 1))); }
  function moveCard(from, to) { const o = C.st.o, [x] = o.splice(from, 1); o.splice(to, 0, x); C.live = `${x} moved to place ${to + 1}. Order: ${o.join(', ')}.`; }
  function putCard(i, k) { C.st.b[i] = k; C.st.sel = null; const ia = C.q.ia; C.live = `${ia.items[i]} ${k === '?' ? 'is back with the cards to sort' : 'is in ' + ia.bins[k === 'A' ? 0 : 1]}.`; }
  function addBlock(k, d) { const n = C.st.n, ia = C.q.ia; if (ia.k === 'make') { if (d < 0 ? n[k] : room(ia, n, k)) n[k] += d; return; } n[k] = Math.max(0, Math.min(CAP, n[k] + d)); }
  const nextUnsorted = () => { const i = C.st.b.indexOf('?'); return i >= 0 ? 'c' + i : null; };

  function onClick(e) {
    if (!C || C.locked) return;
    if (C.dragged) { C.dragged = false; e.preventDefault(); return; }
    const ia = C.q.ia, card = e.target.closest('.iac');
    if (ia.k === 'order' && card) {
      const i = +card.dataset.i, s = C.st.sel;
      if (s == null) C.st.sel = i; else if (s === i) C.st.sel = null;
      else { const o = C.st.o; [o[s], o[i]] = [o[i], o[s]]; C.st.sel = null; C.live = `Swapped. Order: ${o.join(', ')}.`; }
      return draw('c' + i);
    }
    if (ia.k === 'group') {
      if (card) { const i = +card.dataset.i; C.st.sel = C.st.sel === i ? null : i; return draw('c' + i); }
      const bin = e.target.closest('[data-bin]');
      if (bin && C.st.sel != null) { putCard(C.st.sel, bin.dataset.bin); return draw(nextUnsorted() || 'bin' + bin.dataset.bin); }
      return;
    }
    if (ia.k === 'build' || ia.k === 'make') {
      const pm = e.target.closest('[data-pm]'), src = e.target.closest('[data-add]');
      if (pm) { addBlock(+pm.dataset.k, +pm.dataset.pm); return draw(pm.dataset.f); }
      /* tapping a plate puts a counter on it; a tap on the tray cannot say which plate */
      if (ia.look === 'plates') { const p = e.target.closest('[data-col]'); if (p) { addBlock(+p.dataset.col, 1); draw(); } return; }
      if (src) { addBlock(+src.dataset.add, 1); return draw(); }
    }
  }
  function onKey(e) {
    if (!C || C.locked) return;
    const ia = C.q.ia, k = e.key, f = e.target.getAttribute && e.target.getAttribute('data-f');
    if (ia.k === 'nline' && f === 'nl') {
      const n = ia.ticks.length, v = C.st.v;
      const to = k === 'ArrowRight' || k === 'ArrowUp' ? (v == null ? 0 : v + 1) : k === 'ArrowLeft' || k === 'ArrowDown' ? (v == null ? 0 : v - 1)
        : k === 'Home' ? 0 : k === 'End' ? n - 1 : k === 'PageUp' ? (v || 0) + 5 : k === 'PageDown' ? (v || 0) - 5 : null;
      if (to != null) { e.preventDefault(); e.stopPropagation(); nlSet(to); }
      return;
    }
    const card = e.target.closest && e.target.closest('.iac'); if (!card) return;
    const i = +card.dataset.i;
    if (ia.k === 'order' && (k === 'ArrowLeft' || k === 'ArrowRight')) {
      e.preventDefault(); e.stopPropagation();
      const j = i + (k === 'ArrowLeft' ? -1 : 1); if (j < 0 || j >= C.st.o.length) return;
      moveCard(i, j); C.st.sel = null; return draw('c' + j);
    }
    if (ia.k === 'group' && /^[012]$/.test(k)) { e.preventDefault(); e.stopPropagation(); putCard(i, k === '0' ? '?' : k === '1' ? 'A' : 'B'); return draw(nextUnsorted() || 'c' + i); }
  }
  /* pointer drags (mouse, pen and touch): a press that moves more than 6px becomes a drag; the drop target is what is under the pointer */
  function onDown(e) {
    if (!C || C.locked || (e.button != null && e.button > 0)) return;
    const ia = C.q.ia;
    if (ia.k === 'nline') {
      const svg = e.target.closest('svg.nl'); if (!svg) return;
      e.preventDefault(); nlSet(nlFromX(svg, e.clientX)); draw('nl');
      const mv = ev => { const s = C && C.el && C.el.querySelector('svg.nl'); if (s) nlSet(nlFromX(s, ev.clientX)); };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      return;
    }
    const el = e.target.closest(ia.k === 'build' || ia.k === 'make' ? '[data-add],[data-rm]' : '.iac'); if (!el) return;
    const x0 = e.clientX, y0 = e.clientY; let ghost = null;
    const mv = ev => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!ghost && Math.hypot(dx, dy) < 6) return;
      if (!ghost) {
        ghost = el.cloneNode(true); ghost.classList.add('iaghost'); ghost.removeAttribute('data-f');
        const r = el.getBoundingClientRect(); Object.assign(ghost.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
        document.body.appendChild(ghost); el.classList.add('lift');
      }
      ghost.style.transform = `translate(${dx}px, ${dy}px)`; if (ev.cancelable) ev.preventDefault();
    };
    const up = ev => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (!ghost || !C) return;
      ghost.remove(); el.classList.remove('lift'); C.dragged = true; setTimeout(() => { if (C) C.dragged = false; }, 0);
      const at = ev.type === 'pointercancel' ? null : document.elementFromPoint(ev.clientX, ev.clientY);
      if (!at || !C.el.contains(at)) { if ((ia.k === 'build' || ia.k === 'make') && el.dataset.rm != null) { addBlock(+el.dataset.rm, -1); draw(); } return; }
      if (ia.k === 'order') { const t = at.closest('.iac'); if (t) { moveCard(+el.dataset.i, +t.dataset.i); C.st.sel = null; draw('c' + t.dataset.i); } return; }
      if (ia.k === 'group') { const b = at.closest('[data-bin]'); if (b) { putCard(+el.dataset.i, b.dataset.bin); draw(nextUnsorted()); } return; }
      const onMat = at.closest('[data-mat]');
      if (ia.look === 'plates') {   /* onto a plate, or from one plate to another */
        const p = at.closest('[data-col]'), from = el.dataset.rm, n = C.st.n;
        if (p && +p.dataset.col !== +from && room(ia, n, +p.dataset.col)) { if (from != null) addBlock(+from, -1); addBlock(+p.dataset.col, 1); draw(); }
        else if (!onMat && from != null) { addBlock(+from, -1); draw(); }
        return;
      }
      if (el.dataset.add != null && onMat) { addBlock(+el.dataset.add, 1); draw(); }
      else if (el.dataset.rm != null && !onMat) { addBlock(+el.dataset.rm, -1); draw(); }
    };
    window.addEventListener('pointermove', mv, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  function mount(el, q) {
    if (!C || C.q !== q) C = { q, el, st: init(q), locked: false, reveal: false, live: '' }; else C.el = el;
    el.addEventListener('click', onClick); el.addEventListener('keydown', onKey); el.addEventListener('pointerdown', onDown);
  }
  /* after the question locks: freeze; after a miss, show the right answer */
  function lock(ok) { if (!C) return; C.locked = true; C.reveal = !ok; C.st.sel = null; draw(); }
  /* hook for the browser test: put the widget in the right state, or a wrong one */
  function solve(wrong) {
    if (!C) return false;
    const ia = C.q.ia, st = C.st;
    if (ia.k === 'nline') st.v = wrong ? (ia.ans + 1) % ia.ticks.length : ia.ans;
    else if (ia.k === 'order') st.o = wrong ? ia.ans.slice().reverse() : ia.ans.slice();
    else if (ia.k === 'group') st.b = (wrong ? ia.ans.replace(/./g, c => c === 'A' ? 'B' : 'A') : ia.ans).split('');
    else if (ia.k === 'make') { st.n = ia.std.slice(); if (wrong) { const k = st.n.findIndex(Boolean), tot = st.n.reduce((a, b) => a + b, 0); st.n[k] += tot > 1 ? -1 : 1; } }
    else st.n = wrong ? ia.std.map((x, k) => k === ia.std.length - 1 ? (x + 1) % (CAP + 1) : x) : ia.std.slice();
    draw(); return true;
  }
  MP.IA = { check, lay, ansValue, html, mount, value, needMsg, lock, solve, isPrime, CAP, gens: { gNlWhole, gNlFrac, gNlDec, gOrder100, gOrder1000, gOrderDec, gSortK, gSortEO, gSortMult, gBuildK, gBuild1, gBuild2, gMakeTwo, gMakeGroups, gMakeShare, gMakeFrac, gMakeLike, gMakeUnlike } };
})(typeof window !== 'undefined' ? window : globalThis);
