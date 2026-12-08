/* MathPath worked examples (MPA-12): "Show me how" after a missed question.

   After a question is missed (or only fixed on a later try) the learner can open a worked example of the SAME question type
   with DIFFERENT numbers. The example does less of the work as the level goes up (fading):
     Easy    🧸 objects: the concrete picture (counters, blocks, fraction strips) and every step at once
     Medium  ✏️ drawing: the drawn model (bar model, number line) and every step except the last, which the child
             works out ("Your turn") before revealing it
     Hard    🔢 numbers only: no picture; the steps appear one at a time when the child asks for the next one

   Where an example comes from:
     1. Authored examples in WORKED below (checked first). Written by the content team in plain data.
     2. Otherwise a generated one: a fresh question from the same generator (MP.makeOne, avoiding the missed question's facts),
        its staged hints (q.h, MPA-39) for the pictures and its explanation (q.e) split into steps.

   ---------- Authoring format (WORKED) ----------
   WORKED[topicId] = [ example, … ]. An example applies to a missed question of that topic when
       gens   [generator indices]  the question's type (q.gen) is one of these, and/or
       match  'regular expression'  tested against the question's text (tags removed).
   Leave both out to use the example for every question of the topic. The first example that applies is used.
       q      the example question, '?' marks what is found (plain text; 3/4 is read as "3 fourths")
       a      its answer
       pic    the concrete picture for Easy     ┐ a list of picture parts drawn side by side (see PARTS); Medium falls back
       draw   the drawn model for Medium       ┘ to pic when there is no draw, Easy to draw when there is no pic
       steps  2–6 short sentences, in order. The last step should state the answer.
   Picture parts (PARTS), all numbers:
       { objs: [emoji, n, crossedOut] }   a group of objects (crossedOut: how many of the last ones are taken away)
       { tf: [a, b] }                     two-colour ten frames for a + b (within 20)
       { bar: [whole, part1, part2] }     part-part-whole bar model (numbers); use '?' for the unknown
       { cmp: [big, small, difference] }  compare bar model
       { hop: [lo, hi, from, to] }        number line from lo to hi with hops of 1 from `from` to `to`
       { open: [start, jump1, jump2, …], back: true }   open number line (back: jumps go left)
       { blocks: [n, …] }                 base-ten blocks for each number (under 1,000)
       { frac: [parts, shaded] }          fraction strip
       { arr: [rows, columns] }           array of dots
       { cols: ['3.45', '+ 2.70'] }       numbers lined up in columns (right-aligned)
       '+', '−', '=' …                    a plain string is drawn as a large symbol between parts
   Worked examples are original; numbers are chosen so the example is never the missed question itself. */
(function (root) {
  'use strict';
  const MP = root.MP, H = MP._h;
  const MINUS = '−';

  const WORKED = {
    k6: [{ gens: [0, 1], q: '3 + 2 = ?', a: '5', pic: [{ objs: ['🍎', 3] }, '+', { objs: ['🍎', 2] }], draw: [{ bar: ['?', 3, 2] }],
      steps: ['Show 3. Then show 2 more.', 'Put them together.', 'Count them all: 1, 2, 3, 4, 5.', '3 + 2 = 5.'] }],
    k7: [{ gens: [0, 1], q: `6 ${MINUS} 2 = ?`, a: '4', pic: [{ objs: ['🔴', 6, 2] }], draw: [{ bar: [6, 2, '?'] }],
      steps: ['Start with 6.', 'Take away 2. Cross them out.', 'Count the ones that are left: 1, 2, 3, 4.', `6 ${MINUS} 2 = 4.`] }],
    g1_6: [{ gens: [1, 6], q: `13 ${MINUS} 5 = ?`, a: '8', pic: [{ objs: ['🔴', 13, 5] }], draw: [{ bar: [13, 5, '?'] }],
      steps: ['Think addition: 5 + ? = 13.', '5 + 5 = 10. 3 more makes 13.', 'So 5 + 8 = 13.', `That means 13 ${MINUS} 5 = 8.`] }],
    g2_7: [{ gens: [2], q: `74 ${MINUS} 31 = ?`, a: '43', pic: [{ blocks: [74] }], draw: [{ open: [74, 30, 1], back: true }],
      steps: ['Break 31 into 3 tens and 1 one.', `Take away the tens: 74 ${MINUS} 30 = 44.`, `Take away the ones: 44 ${MINUS} 1 = 43.`, `74 ${MINUS} 31 = 43.`] }],
    g3_4: [{ gens: [1], q: '3 + 3 + 3 + 3 = ?', a: '12', pic: [{ arr: [4, 3] }], draw: [{ open: [0, 3, 3, 3, 3] }],
      steps: ['There are 4 threes. That is 4 rows of 3, or 4 × 3.', 'Skip count by 3s: 3, 6, 9, 12.', '3 + 3 + 3 + 3 = 4 × 3 = 12.'] }],
    g4_5: [{ gens: [0, 1], q: '156 ÷ 6 = ?', a: '26', pic: [{ blocks: [156] }], draw: [{ bar: [156, 120, 36] }],
      steps: ['Break 156 into parts that are easy to share by 6: 120 + 36.', '120 ÷ 6 = 20.', '36 ÷ 6 = 6.', '20 + 6 = 26, so 156 ÷ 6 = 26.', 'Check: 6 × 26 = 156. ✔'] }],
    g4_9: [
      { gens: [0], q: '2/8 + 3/8 = ?', a: '5/8', pic: [{ frac: [8, 2] }, '+', { frac: [8, 3] }], draw: [{ frac: [8, 5] }],
        steps: ['Both fractions are eighths, so the parts are the same size.', 'Add the numerators (top numbers): 2 + 3 = 5.', 'Keep the denominator: the parts are still eighths.', '2/8 + 3/8 = 5/8.'] },
      { gens: [1], q: `7/10 ${MINUS} 4/10 = ?`, a: '3/10', pic: [{ frac: [10, 7] }], draw: [{ frac: [10, 7] }, '→', { frac: [10, 3] }],
        steps: ['Both fractions are tenths.', `Subtract the numerators: 7 ${MINUS} 4 = 3.`, 'Keep the denominator: tenths.', `7/10 ${MINUS} 4/10 = 3/10.`] }],
    g5_2: [
      { gens: [0, 2], q: '3.45 + 2.7 = ?', a: '6.15', pic: [{ cols: ['3.45', '+ 2.70'] }],
        steps: ['Line up the decimal points. Write 2.7 as 2.70 so both have hundredths.', 'Hundredths: 5 + 0 = 5.', 'Tenths: 4 + 7 = 11 tenths. Write 1 and regroup 10 tenths as 1 one.', 'Ones: 3 + 2 + 1 = 6.', '3.45 + 2.7 = 6.15.'] },
      { gens: [1, 3], q: `8.2 ${MINUS} 3.45 = ?`, a: '4.75', pic: [{ cols: ['8.20', `${MINUS} 3.45`] }],
        steps: ['Line up the decimal points. Write 8.2 as 8.20.', 'Hundredths: 0 is less than 5, so trade 1 tenth for 10 hundredths. 10 − 5 = 5.', `Tenths: 1 ${MINUS} 4? Trade 1 one for 10 tenths: 11 ${MINUS} 4 = 7.`, `Ones: 7 ${MINUS} 3 = 4.`, `8.2 ${MINUS} 3.45 = 4.75.`] }],
    g5_9: [
      { gens: [0, 2], q: '1/3 + 1/2 = ?', a: '5/6', pic: [{ frac: [3, 1] }, '+', { frac: [2, 1] }], draw: [{ frac: [6, 2] }, '+', { frac: [6, 3] }],
        steps: ['Thirds and halves are different sizes, so find a common denominator: 3 × 2 = 6.', 'Rename: 1/3 = 2/6 and 1/2 = 3/6.', 'Add the numerators: 2 + 3 = 5.', '1/3 + 1/2 = 5/6.'] },
      { gens: [1], q: `3/4 ${MINUS} 1/3 = ?`, a: '5/12', pic: [{ frac: [4, 3] }], draw: [{ frac: [12, 9] }],
        steps: ['Fourths and thirds are different sizes. A common denominator is 4 × 3 = 12.', 'Rename: 3/4 = 9/12 and 1/3 = 4/12.', `Subtract the numerators: 9 ${MINUS} 4 = 5.`, `3/4 ${MINUS} 1/3 = 5/12.`] }]
  };

  /* ---------- picture parts ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PARTS = {
    objs: ([em, n, cut]) => H.objs(em, n, 5, cut || 0),
    tf: ([a, b]) => H.tenFrame2(a, b),
    bar: ([w, p1, p2]) => H.barModel(w, [p1, p2]),
    cmp: ([big, small, d]) => H.barModel(null, null, { big, small, diff: d }),
    hop: ([lo, hi, from, to]) => { const j = [], d = to > from ? 1 : -1; for (let v = from; v !== to; v += d) j.push({ from: v, to: v + d }); return H.numLine(lo, hi, 1, hi - lo > 10 ? 5 : 1, { jumps: j, marks: [from] }); },
    open: (js, p) => H.openLine(js[0], js.slice(1), !!p.back),
    blocks: ns => `<div class="two">${ns.map(n => H.baseTen(Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10)).join('')}</div>`,
    frac: ([d, k]) => H.fraction(d, k, 'rect'),
    arr: ([r, c]) => H.array(r, c),
    cols: rows => `<div class="wk-cols" role="img" aria-label="${esc(rows.join(', '))}">${rows.map(r => `<div>${esc(r)}</div>`).join('')}</div>`
  };
  function part(p) {
    if (typeof p === 'string') return `<span class="wk-op" aria-hidden="true">${esc(p)}</span>`;
    const k = Object.keys(p).find(x => PARTS[x]);
    return k ? PARTS[k](p[k], p) : '';
  }
  const pics = list => list && list.length ? `<div class="wk-pics">${list.map(part).join('')}</div>` : '';

  /* ---------- generated examples ---------- */
  const plain = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  /* a staged hint is hp(pic, text): '<div class="hvis">…</div><p>…</p>' */
  const stPic = h => { const m = /^<div class="hvis">([\s\S]*)<\/div><p>/.exec(h || ''); return m ? m[1] : ''; };
  const stTxt = h => { const m = /<p>([\s\S]*)<\/p>$/.exec(h || ''); return m ? m[1] : plain(h); };
  /* the unknown in a hint is a lone "?" (never "How many?"); in a worked example it is the answer */
  const fillQ = (txt, a) => txt.replace(/(^|[\s(=+−×÷:])\?(?=[\s.,)]|$)/g, (m, pre) => `${pre}<b class="wk-ans">${esc(a)}</b>`);
  /* sentences of an explanation, without splitting decimals (0.5) or "a.m." */
  const sentences = e => String(e || '').split(/(?<=[.!])\s+(?=[A-Z0-9(<])/).map(s => s.trim()).filter(s => plain(s).length > 1);
  /* which stage is objects / drawing / number sentence (same labels as the 💡 hint: 3 stages = all three, 2 = drawing + numbers) */
  function stages(h) {
    h = h || [];
    if (h.length >= 3) return { obj: h[0], draw: h[1], num: h[2] };
    if (h.length === 2) return { draw: h[0], num: h[1] };
    return { num: h[0] };
  }
  function generated(q, sd) {
    if (!(q.gen >= 0) || !q.topic) return null;
    const avoid = new Set(q.fk || []);
    let ex = null;
    for (let k = 0; k < 12; k++) {
      const x = MP.makeOne(q.topic, q.gen, (sd + k * 7919) >>> 0, q.lv || 2, avoid);
      if (!x) return null;
      ex = x;
      if (x.a !== q.a && !(x.fk || []).some(f => avoid.has(f))) break;
    }
    const st = stages(ex.h), base = ex.ia ? ex.v : ex.v || '';
    const pick = (...xs) => xs.find(Boolean) || '';
    const picL = { 1: pick(stPic(st.obj), base, stPic(st.draw)), 2: pick(stPic(st.draw), stPic(st.obj), base), 3: '' };
    const say = { 1: st.obj || st.draw, 2: st.draw || st.obj, 3: st.num };
    const ans = ex.cv && ex.cv[ex.a] ? `${esc(ex.a)}<div class="wk-pics">${ex.cv[ex.a]}</div>` : `<b class="wk-ans">${esc(ex.a)}</b>${ex.u ? ' ' + esc(ex.u) : ''}`;
    const body = sentences(ex.e);
    const steps = l => {
      const lead = say[l] ? [fillQ(stTxt(say[l]), ex.a)] : [];
      const out = lead.concat(body).filter((s, i, a) => a.findIndex(x => plain(x) === plain(s)) === i);
      out.push(`So the answer is ${ans}.`);
      return out;
    };
    const prompt = ex.t.includes('{_}') ? ex.t.replace('{_}', '<span class="blank">?</span>') : ex.t;
    return { src: 'generated', q: prompt, choices: ex.c && !ex.cv ? ex.c : null, a: ex.a, pic: picL, steps: { 1: steps(1), 2: steps(2), 3: steps(3) }, say: ex.say || null, ex };
  }

  /* ---------- authored examples ---------- */
  function applies(w, q) {
    const g = !w.gens || w.gens.includes(q.gen), m = !w.match || new RegExp(w.match).test(plain(q.t));
    return g && m;
  }
  function authored(q) {
    const w = (WORKED[q.topic] || []).find(x => applies(x, q));
    if (!w) return null;
    /* never show the missed question itself */
    if (plain(w.q).replace(/\s/g, '') === plain(q.t).replace('{_}', '?').replace(/\s/g, '')) return null;
    const P = { 1: pics(w.pic || w.draw), 2: pics(w.draw || w.pic), 3: '' };
    const steps = w.steps.map(s => esc(s));
    return { src: 'authored', q: esc(w.q).replace(/(^|\s)\?(?=\s|$)/, '$1<span class="blank">?</span>'), choices: null, a: String(w.a), pic: P, steps: { 1: steps, 2: steps, 3: steps }, say: w.q };
  }

  /* the worked example for a missed question; level 1–3 decides the fading (see the top of the file) */
  const MODE = { 1: { name: 'objects', ic: '🧸', show: 'all' }, 2: { name: 'drawing', ic: '✏️', show: 'last' }, 3: { name: 'numbers', ic: '🔢', show: 'step' } };
  function build(q, sd, level) {
    if (!q || q.cl) return null;   /* contest questions have their own hint ladder with a full solution (MPA-27) */
    const l = MODE[level] ? level : (MODE[q.lv] ? q.lv : 2);
    const w = authored(q) || generated(q, sd || 1);
    if (!w) return null;
    return { src: w.src, q: w.q, choices: w.choices, a: w.a, pic: w.pic[l], steps: w.steps[l], mode: MODE[l].show, rep: MODE[l], level: l, say: w.say };
  }

  MP.WORKED = WORKED;
  MP.WK = { build, pics, part, PARTS, MODE, applies, sentences, fillQ };
  if (typeof module !== 'undefined') module.exports = MP.WK;
})(typeof window !== 'undefined' ? window : globalThis);
