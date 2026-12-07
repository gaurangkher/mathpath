/* MathPath level variety for shape, clock, money and fraction topics (MPA-22).
   These ten topics had small question pools, so Easy, Medium and Hard showed almost the same questions:
     K Topics 12–13 (shapes), Grade 1 Topics 13 (time), 15 (geometry) and 16 (fractions of shapes), Grade 2 Topics 12
     (geometry), 13–14 (money), Grade 3 Topic 11 (2-D shapes) and Grade 5 Topic 15 (classifying plane figures).
   Their generator lists are replaced here with level-aware versions. What each level means:
     Easy    the textbook picture: shapes upright in their usual form, clocks on the hour, coins already sorted
             biggest first, fractions cut the usual way, 2–3 answer choices with far-apart distractors.
     Medium  grade-level: shapes may be turned a little, half hours, the usual coin mix, 3–4 choices.
     Hard    harder variants: shapes turned or stretched out of their usual form (a square standing on a corner, a
             right triangle, an L-shaped hexagon), near distractors (rhombus vs square), "Which one is NOT…", coins in a
             mixed-up order, fourths cut on the diagonals, and two-step versions (how much more to make a dollar, the time
             half an hour later, how many triangles make the hexagon).
   Every Hard-variant question carries q.x (the feature that makes it harder: 'odd', 'not', 'near', 'multi', 'half',
   'mixed', 'orient', 'reason', 'real', 'attr', 'hier', 'words'). Easy questions never carry it. The content audit uses q.x
   and the overlap of Easy and Hard facts to check that the levels stay apart (MP.LEVEL_TOPICS, `level-split`).
   Turned or stretched squares and rectangles show their right angles (little corner squares), and squares and rhombuses
   show tick marks for equal sides, so a Hard question is harder to recognise but never ambiguous.
   Shapes are drawn from vertex lists and always in the same colour, so a "new" question is a new shape, turn or form,
   never just a new colour. Loaded after curriculum.js, curriculum35.js and qtypes.js. */
(function (root) {
  'use strict';
  const MP = root.MP, H = MP._h, G = MP._g, T = MP.T;
  const { hint, hp, L, riU, shuf, rnd, nChoices, Q, S, MINUS, NAMES, shape, clock, coins, fraction, mis } = H;
  const lvl = () => MP.lv();
  /* uniform pick (the shared pick() leans toward one end of a list at Easy and Hard, which is not what we want here) */
  const pk = a => a[riU(0, a.length - 1)];
  const LET = ['A', 'B', 'C', 'D'];

  Object.assign(MP.MIS, {
    'shape-orientation': 'Thinks turning or stretching a shape changes what it is called',
    'shape-defining': 'Names a shape by how it looks (colour, size, which way it points) instead of its sides and corners',
    'unequal-parts': MP.MIS['unequal-parts'] || 'Counts parts that are not the same size as fractions of the whole',
    'clock-read-later': 'Adds the wrong amount of time on a clock (an hour for half an hour, or the other way round)'
  });

  /* ---------- shapes from vertex lists ----------
     FORMS[name].p is the usual (prototype) form; FORMS[name].o are harder forms of the same shape. 'rot' means the harder
     form is the prototype turned. Coordinates are unit-free: draw() turns, then fits the shape into a 90 × 90 box. */
  const reg = (n, r0) => Array.from({ length: n }, (_, i) => { const a = (r0 || -90) * Math.PI / 180 + i * 2 * Math.PI / n; return [Math.cos(a), Math.sin(a)]; });
  const FORMS = {
    triangle: { p: reg(3), o: [[[0, 0], [0, 1.2], [1.5, 1.2]], [[0, 0], [2.3, .55], [.55, 1.05]], [[0, -1.9], [.5, .6], [-.5, .6]], [[0, 0], [1.6, 0], [2.4, 1]]] },
    square: { p: [[0, 0], [1, 0], [1, 1], [0, 1]], o: 'rot', ra: true, eq: true },
    rectangle: { p: [[0, 0], [1.75, 0], [1.75, 1], [0, 1]], o: [[[0, 0], [.6, 0], [.6, 1.8], [0, 1.8]], [[0, 0], [2.7, 0], [2.7, .6], [0, .6]], 'rot'], ra: true },
    hexagon: { p: reg(6, 0), o: [[[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]], [[0, 0], [1.7, 0], [2.2, .55], [1.7, 1.1], [0, 1.1], [-.5, .55]], [[0, 0], [1.2, -.4], [2.2, .3], [2, 1.3], [.8, 1.6], [-.2, .9]]] },
    pentagon: { p: reg(5), o: [[[0, .8], [.9, 0], [1.8, .8], [1.8, 2], [0, 2]], [[0, 0], [1.7, .1], [2.1, 1.2], [.9, 1.9], [-.3, 1.1]], [[0, 0], [2, 0], [2, 1], [1, 1.6], [0, 1]]] },
    trapezoid: { p: [[.6, 0], [1.8, 0], [2.4, 1.2], [0, 1.2]], o: [[[0, 0], [1.2, 0], [2.2, 1.2], [0, 1.2]], [[0, 0], [2.4, 0], [1.8, 1.2], [.6, 1.2]], [[0, 0], [.9, 0], [2.6, 1], [0, 1]]] },
    rhombus: { p: [[0, -1.3], [.8, 0], [0, 1.3], [-.8, 0]], o: [[[0, 0], [1, 0], [1.5, .866], [.5, .866]], [[0, 0], [1, 0], [1.766, .643], [.766, .643]]], eq: true },
    parallelogram: { p: [[0, 0], [1.6, 0], [2.2, 1], [.6, 1]], o: [[[0, 0], [1, 0], [1.9, 1.3], [.9, 1.3]], 'rot'] },
    kite: { p: [[0, -1.1], [.7, 0], [0, 1.9], [-.7, 0]], o: 'rot' },
    quad: { p: [[0, 0], [1.6, .2], [1.9, 1.4], [.3, 1.1]], o: [[[0, 0], [2, 0], [1.4, 1.2], [.3, .9]]] }
  };
  const SIDES = { triangle: 3, square: 4, rectangle: 4, hexagon: 6, pentagon: 5, trapezoid: 4, rhombus: 4, parallelogram: 4, kite: 4, quad: 4, circle: 0 };
  const QUADS = ['square', 'rectangle', 'rhombus', 'trapezoid', 'parallelogram', 'kite', 'quad'];
  const TURN = [25, 45, 135, 200, 300];
  const ST = 'fill="#ffd166" stroke="#333" stroke-width="3" stroke-linejoin="round"';
  /* turn pts by deg, then scale into a box (keeps proportions). marks: small right-angle squares at every corner. */
  function fit(pts, deg, box) {
    box = box || 90;
    const a = (deg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const r = pts.map(([x, y]) => [x * c - y * s, x * s + y * c]);
    const xs = r.map(p => p[0]), ys = r.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
    const k = (box - 14) / Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0), w = (Math.max(...xs) - x0) * k, h = (Math.max(...ys) - y0) * k;
    const ox = (box - w) / 2, oy = (box - h) / 2;
    return r.map(([x, y]) => [ox + (x - x0) * k, oy + (y - y0) * k]);
  }
  const ptsAttr = P => P.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
  /* MPA-24 text alternative for a drawn polygon: what a child can see (sides, corners, equal sides, square corners, slant) */
  const CIRCLE_ALT = 'A flat round shape with no straight sides and no corners';
  function polyAlt(P, turned) {
    const n = P.length, len = P.map((p, i) => Math.hypot(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1]));
    const eq = Math.max(...len) - Math.min(...len) < .02 * Math.max(...len);
    const sq = P.every((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) < .03; });
    return `A flat shape with ${n} straight sides and ${n} corners${eq ? ', all sides the same length' : ''}${sq ? ', all corners square corners' : ''}${turned ? ', turned at a slant' : ''}`;
  }
  function cornerMarks(P) {
    let s = '';
    P.forEach((p, i) => {
      const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]];
      const lu = Math.hypot(...u), lv = Math.hypot(...v), m = 7, q1 = [p[0] + u[0] / lu * m, p[1] + u[1] / lu * m], q2 = [p[0] + v[0] / lv * m, p[1] + v[1] / lv * m];
      s += `<polyline points="${ptsAttr([q1, [q1[0] + v[0] / lv * m, q1[1] + v[1] / lv * m], q2])}" fill="none" stroke="#333" stroke-width="1.5"/>`;
    });
    return s;
  }
  /* a small tick across the middle of every side: the sides are all the same length */
  function sideTicks(P) {
    let s = '';
    P.forEach((p, i) => {
      const b = P[(i + 1) % P.length], m = [(p[0] + b[0]) / 2, (p[1] + b[1]) / 2], d = [b[0] - p[0], b[1] - p[1]], l = Math.hypot(...d), n = [-d[1] / l * 5, d[0] / l * 5];
      s += `<line x1="${(m[0] - n[0]).toFixed(1)}" y1="${(m[1] - n[1]).toFixed(1)}" x2="${(m[0] + n[0]).toFixed(1)}" y2="${(m[1] + n[1]).toFixed(1)}" stroke="#333" stroke-width="2"/>`;
    });
    return s;
  }
  /* mode: 'p' prototype, 't' turned a little, 'o' a harder form. Returns { svg, odd } */
  function draw(name, mode, box) {
    if (name === 'circle') return { svg: S(box || 90, box || 90, `<circle cx="${(box || 90) / 2}" cy="${(box || 90) / 2}" r="${(box || 90) / 2 - 8}" ${ST}/>`, 'shape', CIRCLE_ALT), odd: false };
    const f = FORMS[name];
    let pts = f.p, deg = 0, odd = false;
    if (mode === 't') deg = pk([15, 20, 30]) * (rnd() < .5 ? 1 : -1);
    if (mode === 'o' && f.o) {
      const o = f.o === 'rot' ? 'rot' : pk(f.o);
      if (o === 'rot') deg = pk(TURN); else { pts = o; deg = pk([0, 0, 90, 180, 270]); }
      odd = true;
    }
    const P = fit(pts, deg, box);
    return { svg: S(box || 90, box || 90, `<polygon points="${ptsAttr(P)}" ${ST}/>${f.ra && odd ? cornerMarks(P) : ''}${f.eq && odd ? sideTicks(P) : ''}`, 'shape', polyAlt(P, deg % 90 !== 0) + (f.ra && odd ? ' (marked with small squares)' : '') + (f.eq && odd ? ' (marked with ticks)' : '')), odd };
  }
  /* the usual mode for a level: Easy upright, Medium sometimes turned a little, Hard a harder form */
  const modeFor = name => lvl() === 1 ? 'p' : lvl() === 2 ? (rnd() < .5 ? 'p' : 't') : (name !== 'circle' && FORMS[name].o ? 'o' : 't');
  const hard = () => lvl() === 3;
  const X = (q, x) => { if (x && hard()) q.x = x; return q; };
  /* every wrong choice on a turned or stretched shape gets the orientation message */
  const orient = (q, name, odd) => odd ? mis(q, q.c.filter(c => c !== q.a).map(c => [c, 'shape-orientation', `It is still a ${name === 'quad' ? 'quadrilateral' : name}. Count its sides and corners: turning or stretching a shape does not change its name.`])) : q;
  const sideHint = q => hint(q, [hp('', 'Put your finger on one corner. Trace each straight side and count as you go until you are back where you started.')]);
  const word = s => s === 'quad' ? 'quadrilateral' : s;
  /* choices: the answer, the nearest names first at Hard, any others otherwise */
  const NEAR = { square: ['rectangle', 'rhombus'], rectangle: ['square', 'trapezoid', 'parallelogram'], rhombus: ['square', 'parallelogram', 'kite'], trapezoid: ['parallelogram', 'rectangle'],
    triangle: ['rectangle', 'pentagon'], hexagon: ['pentagon', 'rectangle'], pentagon: ['hexagon', 'square'], parallelogram: ['rhombus', 'rectangle', 'trapezoid'], circle: ['hexagon', 'square'] };
  function names(ans, set, n) {
    const near = (NEAR[ans] || []).filter(x => set.includes(x)), rest = shuf(set.filter(x => x !== ans && !near.includes(x)));
    const others = hard() ? near.concat(rest) : shuf(set.filter(x => x !== ans));
    return shuf([ans].concat(others.slice(0, (n || 4) - 1)));
  }

  /* K.G.A.2 / 1.G.A.1 / 2.G.A.1: name a flat shape */
  const gNameV = set => () => {
    const pool = hard() ? set.filter(s => s !== 'circle') : set, s = pk(pool), d = draw(s, modeFor(s));
    const q = Q(hard() && QUADS.includes(s) && set.includes('rhombus') ? 'What is the <b>most exact</b> name for this shape?' : 'What shape is this?', d.svg, s, names(s, set, L(3, 4, 4)),
      `This is a ${s}${SIDES[s] ? `: ${SIDES[s]} straight sides and ${SIDES[s]} corners` : ': it is round, with no sides or corners'}.${d.odd ? ` It is turned or stretched, but it is still a ${s}.` : ''}`);
    return X(orient(sideHint(q), s, d.odd), d.odd ? 'odd' : '');
  };
  /* K.G.A.1–2 solids: drawn at Easy and Medium, everyday objects at Hard */
  const REAL = [['a soup can', '🥫', 'cylinder'], ['a drum', '🥁', 'cylinder'], ['a candle', '🕯️', 'cylinder'], ['a soccer ball', '⚽', 'sphere'], ['an orange', '🍊', 'sphere'],
    ['a basketball', '🏀', 'sphere'], ['a number cube', '🎲', 'cube'], ['an ice cube', '🧊', 'cube'], ['an ice cream cone', '🍦', 'cone'], ['a globe', '🌍', 'sphere']];
  const S3 = ['cube', 'sphere', 'cone', 'cylinder'];
  const gSolidV = () => {
    if (hard()) { const r = pk(REAL); return X(Q(`What solid shape is <b>${r[0]}</b> most like?`, `<div class="big2">${r[1]}</div>`, r[2], shuf(S3), `${r[0][0].toUpperCase() + r[0].slice(1)} is shaped like a ${r[2]}.`), 'real'); }
    const s = pk(S3); return Q('What solid shape is this?', shape(s), s, lvl() === 1 ? shuf([s].concat(shuf(S3.filter(x => x !== s)).slice(0, 2))) : shuf(S3), `This is a ${s}.`);
  };
  /* K.G.A.3 flat or solid */
  const gFlatSolidV = set => () => {
    const solid = rnd() < .5;
    if (solid && hard()) { const r = pk(REAL); return X(Q(`Is <b>${r[0]}</b> flat or solid?`, `<div class="big2">${r[1]}</div>`, 'solid', ['flat', 'solid'], `${r[0][0].toUpperCase() + r[0].slice(1)} is solid: it is shaped like a ${r[2]}, and you can hold it.`), 'real'); }
    const s = solid ? pk(S3) : pk(hard() ? set.filter(x => x !== 'circle') : set), d = solid ? { svg: shape(s), odd: false } : draw(s, modeFor(s));
    return X(Q('Is this shape <b>flat</b> or <b>solid</b>?', d.svg, solid ? 'solid' : 'flat', ['flat', 'solid'], `A ${s} is ${solid ? 'solid: you can hold it like a ball or a box' : 'flat: you can draw it on paper'}.`), d.odd ? 'odd' : '');
  };
  /* K.G.A.2 / 1.G.A.1: find a named shape. Easy: 2 very different shapes. Hard: turned or stretched shapes, or which is NOT */
  const gFindV = set => () => {
    const pool = set.filter(s => s !== 'circle' || !hard()), s = pk(pool), n = L(2, 3, 3);
    if (hard() && rnd() < .5) {
      const other = pk((NEAR[s] || []).filter(x => pool.includes(x)).concat(pool.filter(x => x !== s)).slice(0, 3)), row = shuf([other, s, s]);
      const ans = LET[row.indexOf(other)], pics = row.map(x => draw(x, 'o').svg);
      return X(mis(Q(`Which one is <b>NOT</b> a ${s}?`, `<div class="two">${pics.map((p, i) => `<div class="grp"><b>${LET[i]}</b>${p}</div>`).join('')}</div>`, ans, LET.slice(0, 3),
        `${ans} is a ${other}, with ${SIDES[other] || 'no'} sides. The other two are both ${s}s, just turned or stretched.`), LET.slice(0, 3).filter(c => c !== ans).map(c => [c, 'shape-orientation', `${c} is a ${s} too: count its sides and corners. Turning or stretching a shape does not change its name.`])), 'not');
    }
    const far = pool.filter(x => x !== s && Math.abs((SIDES[x] || 0) - (SIDES[s] || 0)) >= 2), others = hard() ? (NEAR[s] || []).filter(x => pool.includes(x)).concat(shuf(pool.filter(x => x !== s))) : shuf(lvl() === 1 && far.length ? far : pool.filter(x => x !== s));
    const row = shuf([s].concat([...new Set(others)].slice(0, n - 1))), ans = LET[row.indexOf(s)];
    const pics = row.map(x => draw(x, modeFor(x)));
    return X(Q(`Which one is the <b>${s}</b>?`, `<div class="two">${pics.map((p, i) => `<div class="grp"><b>${LET[i]}</b>${p.svg}</div>`).join('')}</div>`, ans, LET.slice(0, n), `The ${s} is ${ans}${SIDES[s] ? `: it has ${SIDES[s]} sides` : ''}.`), pics.some(p => p.odd) ? 'odd' : '');
  };
  /* K.G.B.4 / 1.G.A.1 / 2.G.A.1: count sides or corners (vertices) */
  const gSidesV = (set, vert) => () => {
    const pool = set.filter(s => s !== 'circle'), s = pk(hard() ? pool.filter(x => FORMS[x].o) : lvl() === 1 ? pool.filter(x => SIDES[x] <= 4) : pool), d = draw(s, modeFor(s)), n = SIDES[s];
    const corners = rnd() < .5, w = corners ? (vert ? 'vertices (corners)' : 'corners') : 'sides';
    return X(sideHint(Q(`How many ${w} does this shape have? {_}`, d.svg, n, lvl() === 1 ? nChoices(n, { min: 3, max: 8, spread: 2, n: 3 }) : null, `This ${s} has ${n} sides and ${n} ${corners && vert ? 'vertices' : 'corners'}.`)), d.odd ? 'odd' : '');
  };
  /* K.G.B.4: compare two shapes by sides or corners */
  const gCompareV = set => () => {
    const pool = set.filter(s => s !== 'circle'); let a = pk(pool), b = pk(pool), g = 0;
    while (g++ < 50 && (a === b || Math.abs(SIDES[a] - SIDES[b]) < L(2, 1, 1) || (hard() && !(FORMS[a].o && FORMS[b].o)))) { a = pk(pool); b = pk(pool); }
    const more = !hard() || rnd() < .5, what = lvl() > 1 && rnd() < .5 ? 'corners' : 'sides', da = draw(a, modeFor(a)), db = draw(b, modeFor(b));
    const ansIsA = more ? SIDES[a] > SIDES[b] : SIDES[a] < SIDES[b], ans = ansIsA ? 'A' : 'B';
    return X(Q(`Which shape has <b>${more ? 'more' : 'fewer'}</b> ${what}?`, `<div class="two"><div class="grp"><b>A</b>${da.svg}</div><div class="grp"><b>B</b>${db.svg}</div></div>`, ans, ['A', 'B'],
      `A has ${SIDES[a]} ${what} and B has ${SIDES[b]}. ${ans} has ${more ? 'more' : 'fewer'}.`), da.odd || db.odd ? 'odd' : '');
  };
  /* K.G.B.6 / 1.G.A.2: put shapes together. Easy/Medium: name the new shape. Hard: count the pieces (or sides of the new shape) */
  const hexP = reg(6, 0);
  const COMP = {
    sq2tri: { o: [[0, 0], [1, 0], [1, 1], [0, 1]], l: [[[0, 0], [1, 1]]], n: 2, piece: 'triangle', made: 'square', lv: 1 },
    rect2sq: { o: [[0, 0], [2, 0], [2, 1], [0, 1]], l: [[[1, 0], [1, 1]]], n: 2, piece: 'square', made: 'rectangle', lv: 1 },
    rect2tri: { o: [[0, 0], [1.8, 0], [1.8, 1], [0, 1]], l: [[[0, 1], [1.8, 0]]], n: 2, piece: 'triangle', made: 'rectangle', lv: 1 },
    sq4sq: { o: [[0, 0], [2, 0], [2, 2], [0, 2]], l: [[[1, 0], [1, 2]], [[0, 1], [2, 1]]], n: 4, piece: 'square', made: 'square', lv: 2 },
    rect3sq: { o: [[0, 0], [3, 0], [3, 1], [0, 1]], l: [[[1, 0], [1, 1]], [[2, 0], [2, 1]]], n: 3, piece: 'square', made: 'rectangle', lv: 2 },
    hex6tri: { o: hexP, l: [[hexP[0], hexP[3]], [hexP[1], hexP[4]], [hexP[2], hexP[5]]], n: 6, piece: 'triangle', made: 'hexagon', lv: 2 },
    trap3tri: { o: [[.5, 0], [1.5, 0], [2, .866], [0, .866]], l: [[[.5, 0], [1, .866]], [[1.5, 0], [1, .866]]], n: 3, piece: 'triangle', made: 'trapezoid', lv: 2, g1: true },
    sq2rect: { o: [[0, 0], [2, 0], [2, 2], [0, 2]], l: [[[0, 1], [2, 1]]], n: 2, piece: 'rectangle', made: 'square', lv: 2 }
  };
  function compSvg(c, deg) {
    const all = c.o.concat(...c.l), P = fit(all, deg), o = P.slice(0, c.o.length);
    let s = `<polygon points="${ptsAttr(o)}" ${ST}/>`;
    for (let i = 0; i < c.l.length; i++) { const a = P[c.o.length + 2 * i], b = P[c.o.length + 2 * i + 1]; s += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#333" stroke-width="3" stroke-dasharray="6 4"/>`; }
    return S(90, 90, s, 'shape', `${polyAlt(o, deg % 90 !== 0)}, split by lines into ${c.n} pieces that are ${c.piece}s`);
  }
  const gComposeV = (set, g1) => () => {
    const ks = Object.keys(COMP).filter(k => (g1 || !COMP[k].g1) && set.includes(COMP[k].made) && (hard() ? COMP[k].n >= 3 : COMP[k].lv <= lvl())), k = pk(ks), c = COMP[k];
    const pl = c.n === 1 ? c.piece : c.piece + 's';
    if (hard()) {
      const deg = pk([0, 90, 180]);
      return X(Q(`How many ${pl} were put together to make this ${c.made}? {_}`, compSvg(c, deg), c.n, null, `Count the pieces between the dashed lines: ${c.n} ${pl} make the ${c.made}.`), 'multi');
    }
    return Q(`These ${c.n} ${pl} were put together. What shape did they make?`, compSvg(c, 0), c.made, names(c.made, set.filter(x => x !== 'circle'), L(3, 4, 4)), `${c.n} ${pl} together make a ${c.made}.`);
  };
  /* 1.G.A.1: defining attributes (sides, corners, closed) vs non-defining ones (colour, size, which way it points) */
  const gDefiningV = set => () => {
    const s = pk(set.filter(x => ['triangle', 'square', 'rectangle', 'hexagon'].includes(x)));
    if (hard()) {
      const LOOK = { triangle: 'kite', square: 'rectangle', rectangle: 'trapezoid', hexagon: 'pentagon' }, yes = rnd() < .5, sh = yes ? s : LOOK[s], d = draw(sh, 'o');
      if (yes) return X(mis(Q(`Is this shape a ${s}?`, d.svg, 'yes', ['yes', 'no'], `Yes. It has ${SIDES[s]} straight sides and ${SIDES[s]} corners${s === 'square' || s === 'rectangle' ? ' that are square corners' : ''}, so it is a ${s}, even when it is turned or stretched.`),
        [['no', 'shape-orientation', `Count the sides and corners: it has ${SIDES[s]} of each. Turning or stretching a shape does not change its name.`]]), 'odd');
      return X(mis(Q(`Is this shape a ${s}?`, d.svg, 'no', ['yes', 'no'], `No. ${sh === 'rectangle' ? 'Its sides are not all the same length, so it is not a square.' : sh === 'trapezoid' ? 'Its corners are not square corners, so it is not a rectangle.' : `It has ${SIDES[sh]} sides, and a ${s} has ${SIDES[s]}.`}`),
        [['yes', 'shape-defining', `Check the sides and corners, not just how the shape looks at first.`]]), 'odd');
    }
    const TRUE = { triangle: 'It has 3 sides and 3 corners.', square: 'It has 4 equal sides and 4 square corners.', rectangle: 'It has 4 sides and 4 square corners.', hexagon: 'It has 6 sides and 6 corners.' };
    const FALSE = ['It is yellow.', 'It is big.', 'It points up.', 'It is small.', 'It sits on its flat side.'];
    const ch = shuf([TRUE[s]].concat(shuf(FALSE).slice(0, L(1, 3, 3))));
    return mis(Q(`Which is true about <b>every</b> ${s}?`, draw(s, 'p').svg, TRUE[s], ch, `Every ${s} has the same number of sides and corners. Colour, size and which way it points can change.`),
      ch.filter(c => c !== TRUE[s]).map(c => [c, 'shape-defining', `Some ${s}s are like that, but not all. What makes it a ${s} is its sides and corners.`]));
  };
  /* 2.G.A.1: name by number of sides, or count vertices */
  const G2N = ['triangle', 'quadrilateral', 'pentagon', 'hexagon'], G2D = { triangle: ['triangle'], quadrilateral: ['square', 'rectangle', 'rhombus', 'trapezoid', 'parallelogram', 'kite', 'quad'], pentagon: ['pentagon'], hexagon: ['hexagon'] };
  const gPolyV = () => {
    const s = pk(lvl() === 1 ? ['triangle', 'quadrilateral', 'hexagon'] : G2N), dr = pk(lvl() === 1 && s === 'quadrilateral' ? ['square', 'rectangle'] : G2D[s]), d = draw(dr, modeFor(dr)), n = { triangle: 3, quadrilateral: 4, pentagon: 5, hexagon: 6 }[s];
    if (rnd() < .4) return X(sideHint(Q('How many vertices (corners) does this shape have? {_}', d.svg, n, null, `A shape with ${n} sides has ${n} vertices.`)), d.odd ? 'odd' : '');
    return X(orient(sideHint(Q('What is the name of this shape?', d.svg, s, lvl() === 1 ? shuf([s].concat(shuf(G2N.filter(x => x !== s)).slice(0, 2))) : shuf(G2N.slice()), `A shape with ${n} sides is a ${s}.`)), s, d.odd), d.odd ? 'odd' : '');
  };

  /* ---------- fractions of shapes (1.G.A.3, 2.G.A.3) ----------
     kinds: circle, rect (strips side by side), rectH (strips on top of each other), grid (2 × 2), diag (square cut on its diagonals) */
  function fracSvg(parts, shaded, kind) {
    if (kind === 'circle' || kind === 'rect') return fraction(parts, shaded, kind);
    const fill = i => i < shaded ? '#ff8fa3' : '#fff', st = 'stroke="#333" stroke-width="3" stroke-linejoin="round"';
    let s = '';
    if (kind === 'rectH') { const h = 80 / parts; for (let i = 0; i < parts; i++) s += `<rect x="18" y="${(10 + i * h).toFixed(1)}" width="64" height="${h.toFixed(1)}" fill="${fill(i)}" ${st}/>`; }
    else if (kind === 'grid') { for (let i = 0; i < 4; i++) s += `<rect x="${12 + (i % 2) * 38}" y="${12 + Math.floor(i / 2) * 38}" width="38" height="38" fill="${fill(i)}" ${st}/>`; }
    else if (kind === 'diag') {
      const c = [50, 50], P = [[10, 10], [90, 10], [90, 90], [10, 90]];
      if (parts === 2) { s += `<polygon points="10,10 90,10 90,90" fill="${fill(0)}" ${st}/><polygon points="10,10 90,90 10,90" fill="${fill(1)}" ${st}/>`; }
      else for (let i = 0; i < 4; i++) s += `<polygon points="${ptsAttr([P[i], P[(i + 1) % 4], c])}" fill="${fill(i)}" ${st}/>`;
    }
    const how = kind === 'rectH' ? `A rectangle cut into ${parts} equal strips, one above the other` : kind === 'grid' ? 'A square cut into 4 equal small squares' : `A square cut from corner to corner into ${parts} equal triangles`;
    return S(100, 100, s, 'frac', `${how}, ${shaded} shaded`);
  }
  /* unequal parts: a bar cut into parts of the given relative widths */
  function unequalSvg(widths, shaded) {
    const tot = widths.reduce((a, b) => a + b, 0); let x = 5, s = '';
    widths.forEach((w, i) => { const pw = 90 * w / tot; s += `<rect x="${x.toFixed(1)}" y="22" width="${pw.toFixed(1)}" height="56" fill="${i < shaded ? '#ff8fa3' : '#fff'}" stroke="#333" stroke-width="3"/>`; x += pw; });
    return S(100, 100, s, 'frac', `A rectangle cut into ${widths.length} parts that are not the same size, ${shaded} shaded`);
  }
  const KINDS = p => lvl() === 1 ? ['circle', 'rect'] : lvl() === 2 ? ['circle', 'rect', 'rectH'] : p === 4 ? ['grid', 'diag', 'rectH'] : p === 2 ? ['diag', 'rectH'] : ['rectH', 'circle'];
  const FRN = { 2: ['one half', 'two halves'], 3: ['one third', 'two thirds'], 4: ['one fourth', 'three fourths'] };
  const gFracV = set => () => {
    const ps = lvl() === 1 ? set.slice(0, Math.max(1, set.length - 1)) : set, p = pk(ps), kind = pk(KINDS(p)), odd = !['circle', 'rect'].includes(kind) && hard();
    const r = rnd();
    if (r < .25) return X(Q('How many equal parts does the shape have? {_}', fracSvg(p, 0, kind), p, null, `Count the equal parts: ${p}.`), odd ? 'orient' : '');
    if (hard() && r < .45) {
      const nm = { 2: 'halves', 3: 'thirds', 4: 'fourths' }[p];
      return X(Q(`How many ${nm} make the whole shape? {_}`, fracSvg(p, 0, kind), p, null, `The whole is cut into ${p} equal parts, so ${p} ${nm} make one whole.`), 'orient');
    }
    const sh = p === 2 || set.length === 2 && set[0] === 2 ? 1 : (hard() ? pk([1, p - 1]) : 1), name = sh === 1 ? FRN[p][0] : FRN[p][1];
    const pool = []; set.forEach(x => pool.push(FRN[x][0], ...(set.length > 2 && x > 2 ? [FRN[x][1]] : []))); pool.push('one whole');
    const other = p > 2 && set.length > 2 ? (sh === 1 ? FRN[p][1] : FRN[p][0]) : null;
    const ch = shuf([name].concat(shuf([...new Set(pool)].filter(x => x !== name)).slice(0, L(2, 3, 3))));
    return X(mis(Q('What part of the shape is shaded?', fracSvg(p, sh, kind), name, ch, `${p} equal parts. ${sh} ${sh === 1 ? 'is' : 'are'} shaded: ${name}.`),
      other ? [[other, 'unshaded-parts', `That names the white parts. Count the shaded parts: ${sh} of ${p}.`]] : [], true), odd ? 'orient' : '');
  };
  /* 1.G.A.3 / 2.G.A.3: equal or not? Easy: clearly unequal. Hard: nearly equal, or equal parts cut an unusual way */
  const gEqualV = set => () => {
    const eq = rnd() < .5, p = pk(set);
    let svg;
    if (eq) svg = fracSvg(p, 0, pk(hard() ? (p === 4 ? ['grid', 'diag'] : p === 2 ? ['diag', 'rectH'] : ['rectH']) : ['rect', 'circle']));
    else { const ws = Array(p).fill(1); ws[riU(0, p - 1)] = hard() ? pk([1.35, 1.45, .7]) : pk([2.6, 3]); svg = unequalSvg(ws, 0); }
    return X(mis(Q(`Is this shape cut into <b>equal</b> parts?`, svg, eq ? 'yes' : 'no', ['yes', 'no'], eq ? 'Yes. Every part is the same size.' : 'No. One part is a different size, so these are not equal shares.'),
      eq ? [] : [['yes', 'unequal-parts', 'Look at the size of each part. Equal parts must all be the same size, not just the same number.']]), hard() ? 'near' : '');
  };
  /* 1.G.A.3: more equal shares means smaller shares. Easy: pictures. Hard: words only */
  const gBiggerV = set => () => {
    const [a, b] = shuf(set.slice()).slice(0, 2), nm = n => FRN[n][0], big = a < b ? a : b, it = pk(['pizza', 'sandwich', 'pie', 'cracker', 'granola bar']);
    if (hard()) {
      const [P1, P2] = shuf(NAMES.slice()).slice(0, 2), who = big === a ? P1 : P2;
      return X(mis(Q(`${P1} cuts a ${it} into ${a} equal pieces. ${P2} cuts the same size ${it} into ${b} equal pieces. Whose pieces are <b>bigger</b>?`, '', who, [P1, P2],
        `${who} cut the ${it} into fewer pieces, so each piece is bigger. More equal shares means smaller shares.`), [[who === P1 ? P2 : P1, 'bigger-denominator', 'More pieces means each piece is smaller, not bigger.']]), 'reason');
    }
    const k = pk(['circle', 'rect']);
    return mis(Q(`Which shaded part is <b>bigger</b>: ${nm(a)} or ${nm(b)} of the same ${it}?`, `<div class="two"><div class="grp"><b>${nm(a)}</b>${fracSvg(a, 1, k)}</div><div class="grp"><b>${nm(b)}</b>${fracSvg(b, 1, k)}</div></div>`, nm(big), [nm(a), nm(b)],
      `${nm(big)} is bigger. Cutting the same ${it} into more equal parts makes each part smaller.`), [[nm(big === a ? b : a), 'bigger-denominator', 'More parts means each part is smaller. Compare the shaded parts.']]);
  };
  /* 2.G.A.3: equal shares of the same whole can look different */
  const gSameShareV = () => {
    const p = pk([2, 4]), same = rnd() < .5, k1 = p === 4 ? 'grid' : 'rect', p2 = same ? p : (p === 2 ? 4 : 2);
    const k2 = hard() ? (p2 === 4 ? pk(['diag', 'rectH']) : pk(['diag', 'rectH'])) : (p2 === 4 ? 'grid' : 'rect');
    return X(Q(`Each square is the same size. Is the shaded part of A the <b>same size</b> as the shaded part of B?`, `<div class="two"><div class="grp"><b>A</b>${fracSvg(p, 1, k1)}</div><div class="grp"><b>B</b>${fracSvg(p2, 1, k2)}</div></div>`, same ? 'yes' : 'no', ['yes', 'no'],
      same ? `Yes. Both show ${FRN[p][0]} of the same square. Equal shares can have different shapes.` : `No. A shows ${FRN[p][0]} and B shows ${FRN[p2][0]}.`), 'reason');
  };
  /* 2.G.A.2: rows and columns of same-size squares */
  function gridSvg(r, c, partial) {
    const u = Math.min(34, Math.floor(170 / Math.max(r, c))), w = c * u, h = r * u;
    let s = `<rect x="4" y="4" width="${w}" height="${h}" fill="#ffd166" stroke="#333" stroke-width="3"/>`;
    for (let i = 1; i < c; i++) s += `<line x1="${4 + i * u}" y1="4" x2="${4 + i * u}" y2="${partial ? 4 + u : 4 + h}" stroke="#333" stroke-width="2"/>`;
    for (let j = 1; j < r; j++) s += `<line x1="4" y1="${4 + j * u}" x2="${partial ? 4 + u : 4 + w}" y2="${4 + j * u}" stroke="#333" stroke-width="2"/>`;
    return S(w + 8, h + 8, s, 'grid', partial ? `A rectangle with only the squares along the top and the left side drawn: ${c} across the top and ${r} down the side` : `A rectangle covered by same-size squares: ${r} rows of ${c}`);
  }
  const gPartitionV = () => {
    const r = L(riU(1, 2), riU(2, 3), riU(3, 4)), c = L(riU(2, 3), riU(2, 4), riU(4, 5)), part = hard() && rnd() < .5;
    return X(mis(Q(part ? 'Only the first row and column are drawn. If the whole rectangle is cut into squares like these, how many squares are there? {_}' : 'How many same-size squares cover the rectangle? {_}', gridSvg(r, c, part), r * c, null,
      `${r} row${r > 1 ? 's' : ''} of ${c} squares: ${Array(r).fill(c).join(' + ')} = ${r * c}.`), [[r + c, 'mul-as-add', `${r} + ${c} adds the rows and the columns. There are ${r} rows with ${c} squares in each row.`]]), r * c >= 12 ? 'multi' : '');
  };

  /* ---------- time (1.MD.B.3) ---------- */
  const fmt = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
  const nxt = h => h % 12 + 1, prv = h => h === 1 ? 12 : h - 1;
  const hmLater = (h, m, add) => { const t = h * 60 + m + add; let H2 = Math.floor(t / 60) % 12; if (H2 === 0) H2 = 12; return [H2, t % 60]; };
  /* minutes for the level: Easy o'clock, Medium o'clock or half past, Hard half past */
  const minFor = () => L(0, pk([0, 30]), 30);
  const gClockV = () => {
    const h = riU(1, 12), m = minFor(), ans = fmt(h, m);
    const pool = lvl() === 1 ? [fmt(prv(prv(h)), 0), fmt(nxt(nxt(h)), 0), fmt(nxt(nxt(nxt(h))), 0)] : [fmt(h, (m + 30) % 60), fmt(nxt(h), m), fmt(prv(h), m), fmt(m / 5 || 12, (h * 5) % 60)];
    const q = Q('What time does the clock show?', clock(h, m), ans, shuf([ans].concat(shuf([...new Set(pool)].filter(x => x !== ans)).slice(0, L(2, 3, 3)))),
      m === 0 ? `The short hand points to ${h} and the long hand points to 12: ${h} o'clock.` : `The long hand points to 6: half past. The short hand is between ${h} and ${nxt(h)}, so the hour is still ${h}: ${ans}.`);
    const tags = [[fmt(m / 5 || 12, (h * 5) % 60), 'hands-swapped', 'The short hand shows the hour. The long hand shows the minutes.']];
    if (m === 30) tags.push([fmt(nxt(h), 30), 'hour-hand-next', `The short hand has gone past ${h} but has not reached ${nxt(h)} yet, so the hour is still ${h}.`]);
    return X(mis(q, tags, hard()), 'half');
  };
  /* which clock shows the time? Easy: 2 clocks far apart. Hard: 3 half-past clocks, one an hour off and one with the hands swapped */
  const gClockPickV = () => {
    const h = riU(1, 12), m = minFor(), n = L(2, 3, 3);
    const opts = (hard() ? [[nxt(h), 30], [prv(h), 30], [6, (h * 5) % 60]] : lvl() === 1 ? [[(h + 5) % 12 + 1, 0], [(h + 2) % 12 + 1, 0]] : [[nxt(h), m], [h, (m + 30) % 60]]).filter(x => !(x[0] === h && x[1] === m));
    const row = shuf([[h, m]].concat(shuf(opts).slice(0, n - 1))), ans = LET[row.findIndex(x => x[0] === h && x[1] === m)];
    const q = Q(`Which clock shows <b>${fmt(h, m)}</b>?`, `<div class="two">${row.map((x, i) => `<div class="grp"><b>${LET[i]}</b>${clock(x[0], x[1])}</div>`).join('')}</div>`, ans, LET.slice(0, n),
      m === 0 ? `At ${fmt(h, m)} the short hand points to ${h} and the long hand to 12: clock ${ans}.` : `At ${fmt(h, m)} the long hand points to 6 and the short hand is halfway between ${h} and ${nxt(h)}: clock ${ans}.`);
    if (hard()) { const j = row.findIndex(x => x[0] === nxt(h) && x[1] === 30); if (j >= 0) mis(q, [[LET[j], 'hour-hand-next', `In clock ${LET[j]} the short hand is past ${nxt(h)}, so that is ${fmt(nxt(h), 30)}. At ${fmt(h, 30)} it is between ${h} and ${nxt(h)}.`]]); }
    return X(q, 'near');
  };
  /* words and digital times: "half past 7" is 7:30 */
  const gClockWordsV = () => {
    const h = riU(1, 12), m = minFor(), w = m === 0 ? `${h} o'clock` : `half past ${h}`, ans = fmt(h, m);
    const pool = m === 0 ? [fmt(h, 30), fmt(nxt(h), 0), fmt(prv(prv(h)), 0)] : [fmt(nxt(h), 30), fmt(h, 0), fmt(prv(h), 30)];
    return X(mis(Q(`Which time is <b>${w}</b>?`, '', ans, shuf([ans].concat(shuf(pool).slice(0, L(2, 3, 3)))), m === 0 ? `${h} o'clock is ${ans}.` : `Half past ${h} means 30 minutes after ${h} o'clock: ${ans}.`),
      m === 30 ? [[fmt(nxt(h), 30), 'hour-hand-next', `Half past ${h} is after ${h} o'clock, not after ${nxt(h)} o'clock.`]] : []), 'words');
  };
  /* later: Easy an hour after o'clock, Medium half an hour after o'clock, Hard from half past (into the next hour) */
  const gClockLaterV = () => {
    const h = riU(1, 12), m = L(0, 0, 30), add = L(60, pk([30, 60]), pk([30, 60])), [H2, M2] = hmLater(h, m, add), ans = fmt(H2, M2), say = add === 60 ? '1 hour' : 'half an hour';
    const [Hw, Mw] = hmLater(h, m, add === 60 ? 30 : 60);
    const pool = [fmt(Hw, Mw), fmt(h, m === 0 ? 30 : 0), fmt(...hmLater(h, m, add + 60))];
    return X(mis(Q(`The clock shows ${fmt(h, m)}. What time will it be in <b>${say}</b>?`, clock(h, m), ans, shuf([ans].concat(shuf([...new Set(pool)].filter(x => x !== ans)).slice(0, L(2, 3, 3)))),
      add === 60 ? `1 hour later the long hand goes all the way around once: ${fmt(h, m)} → ${ans}.` : `Half an hour later the long hand goes halfway around: ${fmt(h, m)} → ${ans}.`),
      [[fmt(Hw, Mw), 'clock-read-later', add === 60 ? '1 hour is a whole turn of the long hand, not half a turn.' : 'Half an hour is half a turn of the long hand, not a whole turn.']]), 'multi');
  };

  /* ---------- money (2.MD.C.8) ---------- */
  const VAL = { Q: 25, D: 10, N: 5, P: 1 }, CNAME = { Q: 'quarter', D: 'dime', N: 'nickel', P: 'penny' };
  const SORT = l => l.slice().sort((a, b) => VAL[b] - VAL[a]);
  /* a coin list for the level. Easy: 2–4 coins of 1–2 kinds (no quarters), biggest first. Medium: up to 9 coins of any kind,
     biggest first. Hard: 5–8 coins with quarters, in a mixed-up order. */
  function coinList(maxTot) {
    let list, g = 0;
    do {
      if (lvl() === 1) { const ks = shuf(['D', 'N', 'P']).slice(0, riU(1, 2)), n = riU(2, 4); list = SORT(Array.from({ length: n }, () => pk(ks))); }
      else if (lvl() === 2) { list = SORT([...Array(riU(0, 2)).fill('Q'), ...Array(riU(0, 3)).fill('D'), ...Array(riU(0, 2)).fill('N'), ...Array(riU(0, 3)).fill('P')]); }
      else { const n = riU(5, 8); list = ['Q'].concat(Array.from({ length: n - 1 }, () => pk(['Q', 'D', 'D', 'N', 'N', 'P']))); list = shuf(list); }
    } while (g++ < 60 && (list.length < 2 || list.reduce((s, k) => s + VAL[k], 0) > (maxTot || 99) || (lvl() === 3 && list.join('') === SORT(list).join(''))));
    if (list.length < 2 || list.reduce((s, k) => s + VAL[k], 0) > (maxTot || 99)) list = lvl() === 3 ? ['P', 'N', 'Q', 'P', 'D'] : ['D', 'P'];
    return list;
  }
  const total = l => l.reduce((s, k) => s + VAL[k], 0);
  const gCoinsV = () => {
    const list = coinList(L(40, 99, 99)), tot = total(list), sorted = SORT(list); let run = 0; const steps = sorted.map(k => (run += VAL[k]));
    return X(hint(mis(Q('How many cents in all? {_}¢', coins(list), tot, null, `${hard() ? 'Sort the coins first, biggest to smallest, then count on: ' : 'Count on from the biggest coin: '}${steps.map(x => x + '¢').join(', ')}.`),
      [[list.length, 'coins-counted', `There are ${list.length} coins, but each coin is worth a different amount. Add their values, biggest coins first.`]]),
      [hp(coins(sorted), 'Put the coins in order, biggest value first.'), hp('', `Count on: start with ${VAL[sorted[0]]}¢ and add each coin's value.`)]), 'mixed');
  };
  /* two steps: find the value, then how much more to make a target (Easy 20¢ or 30¢, Medium 50¢, Hard $1) */
  const gCoinsToV = () => {
    const target = L(pk([20, 30]), 50, 100), list = coinList(target - 1), tot = total(list);
    return X(mis(Q(`How many more cents do you need to make <b>${target === 100 ? '1 dollar (100¢)' : target + '¢'}</b>? {_}¢`, coins(list), target - tot, null, `The coins make ${tot}¢. ${target} ${MINUS} ${tot} = ${target - tot}, so you need ${target - tot}¢ more.`),
      [[tot, 'one-step', `${tot}¢ is what the coins are worth. Now find how much more makes ${target}¢.`], [target, 'one-step', 'Find what the coins are worth first, then count up to the target.']]), 'multi');
  };
  /* which set of coins shows the amount? Hard: every set has the same number of coins */
  const gCoinSetV = () => {
    const n = L(2, 3, 3); let sets = [], g = 0;
    const base = coinList(99), tot = total(base);
    sets.push(base);
    while (sets.length < n && g++ < 200) {
      let s;
      if (hard()) s = shuf(base.map(k => rnd() < .4 ? pk(['Q', 'D', 'N', 'P'].filter(x => x !== k)) : k));
      else s = coinList(99);
      const v = total(s);
      if (v !== tot && (lvl() !== 1 || Math.abs(v - tot) >= 10) && !sets.some(x => total(x) === v)) sets.push(lvl() === 3 ? s : SORT(s));
    }
    const row = shuf(sets.map((s, i) => i)), ans = LET[row.indexOf(0)];
    return X(Q(`Which coins make <b>${tot}¢</b>?`, `<div class="two">${row.map((si, i) => `<div class="grp"><b>${LET[i]}</b>${coins(sets[si])}</div>`).join('')}</div>`, ans, LET.slice(0, row.length),
      `Count on, biggest coins first: ${LET.slice(0, row.length).map((l, i) => `${l} makes ${total(sets[row[i]])}¢`).join(', ')}.`), 'near');
  };
  /* money facts: coins of one kind, pennies in a coin, dollars and cents */
  const gMoney2V = () => {
    const k = riU(0, 2);
    if (k === 0) { const c = pk(lvl() === 1 ? [['dime', 10, 'D'], ['nickel', 5, 'N']] : [['dime', 10, 'D'], ['nickel', 5, 'N'], ['quarter', 25, 'Q']]), n = L(riU(2, 3), riU(2, 5), riU(4, 7)); return X(Q(`${n} ${c[0]}s are worth {_}¢.`, coins(Array(n).fill(c[2])), n * c[1], null, `Count by ${c[1]}s: ${Array.from({ length: n }, (_, i) => (i + 1) * c[1]).join(', ')}.`), n * c[1] > 100 ? 'multi' : ''); }
    if (k === 1 && !hard()) { const c = pk(lvl() === 1 ? [['dime', 10], ['nickel', 5]] : [['dime', 10], ['nickel', 5], ['quarter', 25], ['dollar', 100]]); return Q(`How many pennies make 1 ${c[0]}? {_}`, '', c[1], null, `1 ${c[0]} is worth ${c[1]}¢, the same as ${c[1]} pennies.`); }
    if (hard()) {
      const d = riU(1, 3), qn = riU(1, 3), dn = riU(0, 3), v = 100 * d + 25 * qn + 10 * dn;
      return X(mis(Q(`${d} dollar${d > 1 ? 's' : ''}, ${qn} quarter${qn > 1 ? 's' : ''}${dn ? ` and ${dn} dime${dn > 1 ? 's' : ''}` : ''} = {_}¢`, '', v, null, `${d} dollar${d > 1 ? 's' : ''} = ${100 * d}¢. ${qn} quarter${qn > 1 ? 's' : ''} = ${25 * qn}¢.${dn ? ` ${dn} dime${dn > 1 ? 's' : ''} = ${10 * dn}¢.` : ''} Together: ${v}¢.`),
        [[d + qn + dn, 'coins-counted', 'Add what each bill and coin is worth, not how many there are.']]), 'multi');
    }
    const d = L(1, riU(1, 3), 3), c = L(pk([5, 10, 25]), pk([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75]), 0); return Q(`${d} dollar${d > 1 ? 's' : ''} and ${c}¢ = {_}¢`, '', 100 * d + c, null, `1 dollar = 100¢. ${100 * d}¢ + ${c}¢ = ${100 * d + c}¢.`);
  };

  /* ---------- Grade 3: quadrilaterals (3.G.A.1) ---------- */
  const G3Q = ['square', 'rectangle', 'rhombus', 'trapezoid'], G3O = ['triangle', 'pentagon', 'hexagon'];
  const gQuadNameV = () => {
    const sh = pk(hard() ? G3Q : G3Q.concat(G3O)), d = draw(sh, modeFor(sh));
    const wrong = hard() ? G3Q.filter(x => x !== sh) : lvl() === 1 ? shuf(G3O.concat(G3Q).filter(x => x !== sh && (G3Q.includes(sh) ? !G3Q.includes(x) : true))).slice(0, 2) : shuf(G3O.concat(G3Q).filter(x => x !== sh)).slice(0, 3);
    return X(orient(Q(hard() ? 'What is the <b>most exact</b> name for this shape?' : 'What is the name of this shape?', d.svg, sh, shuf([sh].concat(wrong)),
      `This shape is a ${sh}.${sh === 'square' && hard() ? ' Every side is the same length and every corner is a right angle (the little squares), even when it stands on a corner. It is also a rectangle and a rhombus, but square is the most exact name.' : ''}${d.odd && sh !== 'square' ? ` It is turned or stretched, but it is still a ${sh}.` : ''}`), sh, d.odd), d.odd ? 'odd' : '');
  };
  const PAR = { rectangle: 2, square: 2, rhombus: 2, parallelogram: 2, trapezoid: 1, triangle: 0, hexagon: 3, kite: 0 };
  const gParallelV = () => {
    const s = pk(L(['rectangle', 'triangle', 'square'], ['rectangle', 'square', 'rhombus', 'trapezoid', 'triangle', 'hexagon'], ['trapezoid', 'parallelogram', 'rhombus', 'rectangle', 'kite', 'hexagon']));
    const d = s === 'hexagon' ? (P6 => ({ svg: S(90, 90, `<polygon points="${ptsAttr(P6)}" ${ST}/>`, 'shape', polyAlt(P6, hard())), odd: hard() }))(fit(reg(6, 0), hard() ? pk([15, 30]) : 0)) : draw(s, s === 'kite' ? 'p' : modeFor(s));
    return X(Q('How many pairs of parallel sides does this shape have? {_}', d.svg, PAR[s], lvl() === 1 ? nChoices(PAR[s], { min: 0, max: 3, spread: 2, n: 3 }) : null,
      `Parallel sides stay the same distance apart and never meet. A ${s} has ${PAR[s]} pair${PAR[s] === 1 ? '' : 's'}.`), d.odd || s === 'kite' ? 'odd' : '');
  };
  /* sort shapes into categories: Easy which IS a quadrilateral, Hard which is NOT */
  const gQuadSortV = () => {
    const not = hard(), n = 3, mode = not ? 'o' : lvl() === 1 ? 'p' : 't';
    const odd1 = not ? pk(['pentagon', 'hexagon', 'triangle']) : pk(G3Q), rest = not ? shuf(['rhombus', 'trapezoid', 'parallelogram', 'kite', 'rectangle', 'square']).slice(0, 2) : shuf(G3O).slice(0, 2);
    const row = shuf([odd1].concat(rest)), ans = LET[row.indexOf(odd1)];
    return X(Q(not ? 'Which shape is <b>NOT</b> a quadrilateral?' : 'Which shape is a <b>quadrilateral</b>?', `<div class="two">${row.map((x, i) => `<div class="grp"><b>${LET[i]}</b>${draw(x, x === 'kite' ? 'p' : mode).svg}</div>`).join('')}</div>`, ans, LET.slice(0, n),
      not ? `${ans} has ${SIDES[odd1]} sides. The others have 4 sides, so they are quadrilaterals, even when they are turned or uneven.` : `${ans} has 4 sides, so it is a quadrilateral.`), 'not');
  };
  /* guess the shape from its attributes */
  const ATTR = [
    [1, 'I have 3 sides and 3 angles.', 'triangle'], [1, 'I have 5 sides.', 'pentagon'], [1, 'I have 6 sides.', 'hexagon'], [1, 'I have 4 sides and 4 right angles. All my sides are the same length.', 'square'],
    [2, 'I have 4 sides and 4 right angles. My sides are not all the same length.', 'rectangle'], [2, 'I have exactly 1 pair of parallel sides.', 'trapezoid'], [2, 'I have 4 sides of the same length, but no right angles.', 'rhombus'],
    [3, 'I am a quadrilateral. My opposite sides are parallel, I have no right angles, and my sides are not all equal.', 'parallelogram'], [3, 'I am a rectangle and a rhombus. What is my most exact name?', 'square'],
    [3, 'I have 4 right angles, so I am a rectangle, but I am not a square. How many pairs of parallel sides do I have?', '2 pairs'], [3, 'I am a quadrilateral with only one pair of parallel sides and one right angle.', 'trapezoid']];
  const gAttrV = () => {
    const c = pk(ATTR.filter(a => a[0] === lvl() || (lvl() === 2 && a[0] === 1))), opts = c[2] === '2 pairs' ? ['0 pairs', '1 pair', '2 pairs'] : ['triangle', 'square', 'rectangle', 'rhombus', 'trapezoid', 'parallelogram', 'pentagon', 'hexagon'];
    const ch = c[2] === '2 pairs' ? opts : shuf([c[2]].concat(shuf(opts.filter(x => x !== c[2] && !c[1].includes(x) && (hard() ? QUADS.includes(x) : true))).slice(0, L(2, 3, 3))));
    return X(Q(`What am I? ${c[1]}`, '', c[2], ch, `${c[1]} → ${c[2]}.`), c[0] === 3 ? 'attr' : '');
  };

  /* ---------- Grade 5: classifying figures (5.G.B.3–4) ---------- */
  const CLS_E = [['A quadrilateral always has 4 sides.', 1], ['A rectangle has 4 right angles.', 1], ['A triangle has 4 sides.', 0], ['A pentagon has 5 sides.', 1], ['A pentagon has 6 sides.', 0],
    ['A rhombus has 4 sides of equal length.', 1], ['A trapezoid has 3 sides.', 0], ['A square has 4 right angles.', 1], ['An equilateral triangle has 3 equal sides.', 1], ['A right triangle has one 90° angle.', 1],
    ['A scalene triangle has 2 equal sides.', 0], ['A hexagon has 6 angles.', 1], ['An obtuse triangle has an angle greater than 90°.', 1], ['A parallelogram has 2 pairs of parallel sides.', 1],
    ['A square has 4 equal sides.', 1], ['A rectangle has 3 right angles.', 0], ['An octagon has 8 sides.', 1], ['A rhombus has 5 sides.', 0], ['A right angle measures 90°.', 1], ['An acute angle is greater than 90°.', 0],
    ['A trapezoid has at least one pair of parallel sides.', 1], ['A quadrilateral can have 5 angles.', 0], ['An isosceles triangle has at least 2 equal sides.', 1], ['A hexagon has 8 sides.', 0],
    ['Parallel sides never meet, however long you make them.', 1], ['A rectangle has 2 pairs of parallel sides.', 1], ['A triangle has 3 angles.', 1], ['An equilateral triangle has a 90° angle.', 0]];
  const CLS_H = [['Every square is a rectangle.', 1], ['Every rectangle is a square.', 0], ['A square is a rhombus.', 1], ['Every rhombus is a square.', 0], ['Every parallelogram is a rectangle.', 0],
    ['Every rectangle is a parallelogram.', 1], ['A triangle can have two right angles.', 0], ['A right triangle can be isosceles.', 1], ['An equilateral triangle is also isosceles.', 1], ['An obtuse triangle can be equilateral.', 0],
    ['Some rhombuses are rectangles.', 1], ['A trapezoid can have a right angle.', 1], ['Every quadrilateral is a parallelogram.', 0], ['A square is a parallelogram.', 1], ['Every trapezoid has 2 pairs of parallel sides.', 0],
    ['A rhombus always has 4 right angles.', 0], ['A right triangle can have an obtuse angle.', 0], ['Every square is a quadrilateral.', 1]];
  const WHY = {
    'Every square is a rectangle.': 'A square has 4 right angles, so it is a rectangle.', 'Every rectangle is a square.': 'A rectangle can have sides of two different lengths.',
    'Every rhombus is a square.': 'A rhombus does not need right angles.', 'Every parallelogram is a rectangle.': 'A parallelogram does not need right angles.',
    'A triangle can have two right angles.': 'Two right angles already make 180°, so there is nothing left for the third angle.', 'An obtuse triangle can be equilateral.': 'An equilateral triangle has three 60° angles, so none is obtuse.',
    'A right triangle can have an obtuse angle.': 'The right angle uses 90°, so the other two must share 90°.'
  };
  const gClassTFV = () => {
    const h = hard() || (lvl() === 2 && rnd() < .5), c = pk(h ? CLS_H : CLS_E);
    return X(Q('True or false?', `<div class="big2" style="font-size:1.35rem;text-align:center">${c[0]}</div>`, c[1] ? 'true' : 'false', ['true', 'false'], (c[1] ? 'This statement is true. ' : 'This statement is false. ') + (WHY[c[0]] || '')), h ? 'hier' : '');
  };
  const BEST = [['4 equal sides and 4 right angles', 'square', 1], ['4 right angles, and opposite sides equal, but not all sides equal', 'rectangle', 1], ['exactly 1 pair of parallel sides', 'trapezoid', 1],
    ['4 equal sides, but no right angles', 'rhombus', 2], ['opposite sides parallel and equal, no right angles, and not all sides equal', 'parallelogram', 2]];
  const GROUPS = { square: 'quadrilateral, parallelogram, rectangle, rhombus', rectangle: 'quadrilateral, parallelogram', rhombus: 'quadrilateral, parallelogram', parallelogram: 'quadrilateral', trapezoid: 'quadrilateral' };
  const gQuadBestV = () => {
    if (hard()) {
      const s = pk(['square', 'rectangle', 'rhombus', 'trapezoid']), ans = GROUPS[s];
      const ch = shuf([ans].concat(shuf(['rhombus only', 'quadrilateral, rectangle', 'quadrilateral, parallelogram', 'quadrilateral, parallelogram, rectangle, rhombus', 'parallelogram, trapezoid', 'quadrilateral', 'rectangle, trapezoid'].filter(x => x !== ans)).slice(0, 3)));
      return X(Q(`Which list names <b>every</b> group that a ${s} belongs to?`, draw(s, 'o').svg, ans, ch, `A ${s} belongs to: ${ans}.${s === 'square' ? ' It has 4 right angles (rectangle) and 4 equal sides (rhombus).' : ''}`), 'hier');
    }
    const c = pk(BEST.filter(b => b[2] <= lvl()));
    return Q(`Which name is the most exact for a quadrilateral with ${c[0]}?`, '', c[1], shuf([c[1]].concat(shuf(['square', 'rectangle', 'rhombus', 'trapezoid', 'parallelogram'].filter(x => x !== c[1] && (lvl() === 1 ? x !== 'parallelogram' && x !== 'rhombus' : true))).slice(0, L(2, 3, 3)))), `A ${c[1]} fits this description best.`);
  };
  /* triangles by sides (Easy), by angles (Medium), by both, from measures (Hard) */
  const TRI = [['5 cm, 5 cm, 5 cm', '60°, 60°, 60°', 'acute equilateral'], ['4 cm, 4 cm, 6 cm', '41°, 41°, 98°', 'obtuse isosceles'], ['5 cm, 5 cm, 6 cm', '53°, 53°, 74°', 'acute isosceles'],
    ['3 cm, 4 cm, 5 cm', '37°, 53°, 90°', 'right scalene'], ['6 cm, 8 cm, 10 cm', '37°, 53°, 90°', 'right scalene'], ['5 cm, 5 cm, about 7 cm', '45°, 45°, 90°', 'right isosceles'],
    ['4 cm, 6 cm, 8 cm', '29°, 47°, 104°', 'obtuse scalene'], ['5 cm, 6 cm, 7 cm', '44°, 57°, 79°', 'acute scalene']];
  const TRI_ALL = ['acute equilateral', 'acute isosceles', 'acute scalene', 'right isosceles', 'right scalene', 'obtuse isosceles', 'obtuse scalene'];
  const gTriBothV = () => {
    if (hard()) {
      const t = pk(TRI), [ang, sid] = t[2].split(' ');
      return X(mis(Q(`A triangle has sides ${t[0]} and angles ${t[1]}. Name it by its angles <b>and</b> its sides.`, '', t[2], shuf([t[2]].concat(shuf(TRI_ALL.filter(x => x !== t[2])).slice(0, 3))), `Angles: ${ang} (${{ acute: 'all less than 90°', right: 'one is 90°', obtuse: 'one is more than 90°' }[ang]}). Sides: ${sid} (${{ equilateral: '3 equal sides', isosceles: 'exactly 2 equal sides', scalene: 'no equal sides' }[sid]}).`),
        [[TRI_ALL.find(x => x.endsWith(sid) && x !== t[2]), 'one-step', `The sides are right. Now check the angles: ${t[1]}.`]]), 'multi');
    }
    if (lvl() === 2 && rnd() < .5) { const t = pk(TRI), ang = t[2].split(' ')[0]; return Q(`A triangle has angles ${t[1]}. Is it acute, right or obtuse?`, '', ang, ['acute', 'right', 'obtuse'], { acute: 'All angles are less than 90°.', right: 'One angle is exactly 90°.', obtuse: 'One angle is more than 90°.' }[ang]); }
    const k = pk([['all 3 sides equal', 'equilateral'], ['exactly 2 sides equal', 'isosceles'], ['no sides equal', 'scalene']]);
    return Q(`A triangle has ${k[0]}. What is it called?`, '', k[1], ['equilateral', 'isosceles', 'scalene'], `${k[1][0].toUpperCase() + k[1].slice(1)} triangles have ${k[0]}.`);
  };

  /* ---------- topic map ---------- */
  const S2 = ['circle', 'square', 'triangle', 'rectangle', 'hexagon'], S2T = S2.concat(['trapezoid']);
  const keepWord = t => t.gens.filter(f => f.word);
  const NEW = {
    k12: () => [gNameV(S2), gSolidV, gFlatSolidV(S2), gFindV(S2)],
    k13: () => [gSidesV(['triangle', 'square', 'rectangle', 'hexagon']), gCompareV(['triangle', 'square', 'rectangle', 'hexagon']), gComposeV(S2), gNameV(S2)],
    g1_13: () => [gClockV, gClockPickV, gClockWordsV, gClockLaterV],
    g1_15: () => [gNameV(S2T), gSolidV, gSidesV(['triangle', 'square', 'rectangle', 'hexagon', 'trapezoid']), gDefiningV(S2T), gComposeV(S2T, true)],
    g1_16: () => [gFracV([2, 4]), gEqualV([2, 4]), gBiggerV([2, 4]), gFracV([2, 4])],
    g2_12: () => [gPolyV, gSidesV(['triangle', 'square', 'pentagon', 'hexagon'], true), gFracV([2, 3, 4]), gPartitionV, gSameShareV, gEqualV([2, 3, 4])],
    g2_13: t => [gCoinsV, gCoinsToV, gCoinSetV].concat(keepWord(t)),
    g2_14: t => [gMoney2V, gCoinsV, gCoinsToV].concat(keepWord(t)),
    g3_11: () => [gQuadNameV, gParallelV, gQuadSortV, gAttrV],
    g5_15: () => [gClassTFV, gQuadBestV, gTriBothV, gAttrV, gClassTFV]
  };
  Object.entries(NEW).forEach(([id, mk]) => { const t = T.find(x => x.id === id); if (t) t.gens = mk(t); });
  G.tagTopics();
  MP.LEVEL_TOPICS = Object.keys(NEW);
  H.draw = draw; H.fracSvg = fracSvg;
})(typeof window !== 'undefined' ? window : globalThis);
