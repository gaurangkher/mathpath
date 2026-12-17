/* MathPath Grades 3-5: generators, visuals and topic map.
   Grade 3 and Grade 5 topic titles/order: enVisionMath Common Core (Pearson, 2012-2015), from Internet Archive catalog records.
   Grade 4: 16-topic Common Core list from a secondary source (enVision Math Common Core Grade 4); not verified against the 2012 record. */
(function (root) {
  'use strict';
  const MP = root.MP, H = MP._h, G = MP._g, T = MP.T;
  const { hint, hp } = H, plural = H.plural;
  const { L, rl, band, lpick, riU, ri, pick, shuf, rnd, nChoices, wChoices, Q, S, MINUS, EM, NAMES, THINGS, objs, bars2, fraction, shape, clock, array, mis, misAdd, misSub, symWhy } = H;
  const X = '×', DIV = '÷';
  const add = (g, id, name, icon, std, learn, demo, gens) => T.push({ g, id, name, icon, std, learn, demo, gens });
  const fmtN = n => n.toLocaleString('en-US');
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const lcm = (a, b) => a / gcd(a, b) * b;
  const fr = (n, d) => `<span class="fr"><b>${n}</b><i>${d}</i></span>`;
  /* fraction/mixed-number string, reduced */
  const fs = (n, d) => { const g = gcd(n, d); n /= g; d /= g; if (d === 1) return String(n); const w = Math.floor(n / d), r = n % d; return w ? (r ? `${w} ${r}/${d}` : String(w)) : `${n}/${d}`; };
  /* integer n at scale 10^p -> decimal string with trailing zeros trimmed */
  const dstr = (n, p) => { const s = String(Math.abs(n)).padStart(p + 1, '0'), i = s.slice(0, s.length - p), f = s.slice(s.length - p).replace(/0+$/, ''); return (n < 0 ? '-' : '') + i + (f ? '.' + f : ''); };
  const DEC = { k: 'dec' };
  const r10 = n => Math.round(n / 10) * 10;
  const evalExpr = e => Function('"use strict";return (' + e.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-') + ')')();

  function fracChoices(n, d, extra) {
    const ans = fs(n, d), vals = new Set([Math.round(n / d * 1e6)]), out = [ans];
    const primary = shuf((extra || []).concat([[n + 1, d], [n - 1, d], [n + 2, d], [n + d, d]])), secondary = shuf([[n, d + 1], [n, d > 2 ? d - 1 : d + 2], [n * 2, d + 1], [n + 1, d + 1]]);
    for (const [a, b] of primary.concat(secondary)) {
      if (a <= 0 || b <= 0) continue;
      const v = Math.round(a / b * 1e6);
      if (vals.has(v)) continue;
      vals.add(v); out.push(fs(a, b));
      if (out.length === 4) break;
    }
    let g = 0;
    while (out.length < 4 && g++ < 80) { const a = ri(1, n + 3), b = ri(2, d + 3), v = Math.round(a / b * 1e6); if (!vals.has(v)) { vals.add(v); out.push(fs(a, b)); } }
    return shuf(out);
  }

  /* ---------- extra visuals ---------- */
  const tx = (x, y, t, o) => `<text x="${x}" y="${y}" text-anchor="${(o && o.a) || 'middle'}" font-size="${(o && o.s) || 15}" font-weight="800" fill="${(o && o.f) || '#1f2544'}">${t}</text>`;
  function rectLabeled(l, w, o) {
    o = o || {};
    const sc = Math.min(180 / l, 110 / w, 26), W = l * sc, Hh = w * sc, x0 = 34, y0 = 24;
    let s = `<rect x="${x0}" y="${y0}" width="${W}" height="${Hh}" fill="#cfe8ff" stroke="#2b6cb0" stroke-width="3"/>`;
    if (o.top !== false) s += tx(x0 + W / 2, y0 - 7, o.topLabel !== undefined ? o.topLabel : l);
    if (o.left !== false) s += tx(x0 - 8, y0 + Hh / 2 + 5, o.leftLabel !== undefined ? o.leftLabel : w, { a: 'end' });
    if (o.bottom !== undefined) s += tx(x0 + W / 2, y0 + Hh + 18, o.bottom);
    if (o.right !== undefined) s += tx(x0 + W + 8, y0 + Hh / 2 + 5, o.right, { a: 'start' });
    const sides = [o.top !== false && `top side ${o.topLabel !== undefined ? o.topLabel : l}`, o.left !== false && `left side ${o.leftLabel !== undefined ? o.leftLabel : w}`, o.bottom !== undefined && `bottom side ${o.bottom}`, o.right !== undefined && `right side ${o.right}`].filter(Boolean).map(x => String(x).replace(/<[^>]+>/g, '').replace(/\?/g, 'question mark'));
    return S(x0 + W + 44, y0 + Hh + 26, s, 'rect', `A rectangle${sides.length ? ' labelled: ' + sides.join(', ') : ''}`);
  }
  function gridRect(l, w) {
    const c = 24; let s = '';
    for (let i = 0; i < w; i++) for (let j = 0; j < l; j++) s += `<rect x="${4 + j * c}" y="${4 + i * c}" width="${c}" height="${c}" fill="#d0ebff" stroke="#1971c2" stroke-width="1.5"/>`;
    return S(l * c + 8, w * c + 8, s, 'grid', `A rectangle made of unit squares: ${plural(w, 'row')} of ${l}`);
  }
  function fnl(parts, k) {
    const x0 = 20, x1 = 280; let s = `<line x1="${x0}" y1="40" x2="${x1}" y2="40" stroke="#333" stroke-width="3"/>`;
    for (let i = 0; i <= parts; i++) { const x = x0 + (x1 - x0) * i / parts; s += `<line x1="${x}" y1="30" x2="${x}" y2="50" stroke="#333" stroke-width="2.5"/>`; }
    s += tx(x0, 70, '0') + tx(x1, 70, '1') + `<circle cx="${x0 + (x1 - x0) * k / parts}" cy="40" r="9" fill="#e5484d" stroke="#fff" stroke-width="2"/>`;
    return S(300, 80, s, 'nl', `Number line from 0 to 1 split into ${parts} equal parts. A red dot is ${k === 0 ? 'at 0' : k === parts ? 'at 1' : `at the end of part ${k} from 0`}.`);
  }
  function angleSvg(deg, o) {
    o = o || {}; const cx = 100, cy = 120, L = 82, a = deg * Math.PI / 180, f = n => n.toFixed(1);
    let s = `<line x1="${cx}" y1="${cy}" x2="${cx + L}" y2="${cy}" stroke="#1f2544" stroke-width="4" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${f(cx + L * Math.cos(a))}" y2="${f(cy - L * Math.sin(a))}" stroke="#1f2544" stroke-width="4" stroke-linecap="round"/>`;
    const r = 28;
    if (deg === 90) s += `<path d="M${cx + 16} ${cy} V${cy - 16} H${cx}" fill="none" stroke="#e5484d" stroke-width="3"/>`;
    else s += `<path d="M${cx + r} ${cy} A${r} ${r} 0 ${deg > 180 ? 1 : 0} 0 ${f(cx + r * Math.cos(a))} ${f(cy - r * Math.sin(a))}" fill="none" stroke="#e5484d" stroke-width="3"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="4" fill="#1f2544"/>`;
    if (o.label) s += tx(cx + 40 * Math.cos(a / 2) + 6, cy - 40 * Math.sin(a / 2) + 4, o.label, { f: '#e5484d' });
    const size = deg < 90 ? 'narrower than a square corner' : deg === 90 ? 'a square corner, marked with a small square' : deg < 180 ? 'wider than a square corner but less than a straight line' : deg === 180 ? 'a straight line' : 'more than a straight line';
    return S(200, 140, s, 'angle', `An angle that is ${size}${o.label ? `, labelled ${String(o.label).replace('?', 'question mark')}` : ''}`);
  }
  function angleSplit(a1, a2) {
    const cx = 100, cy = 120, L = 82, f = n => n.toFixed(1), A = a1 * Math.PI / 180, B = (a1 + a2) * Math.PI / 180;
    let s = `<line x1="${cx}" y1="${cy}" x2="${cx + L}" y2="${cy}" stroke="#1f2544" stroke-width="4" stroke-linecap="round"/>`;
    s += `<line x1="${cx}" y1="${cy}" x2="${f(cx + L * Math.cos(A))}" y2="${f(cy - L * Math.sin(A))}" stroke="#1f2544" stroke-width="4" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${f(cx + L * Math.cos(B))}" y2="${f(cy - L * Math.sin(B))}" stroke="#1f2544" stroke-width="4" stroke-linecap="round"/>`;
    s += `<path d="M${cx + 22} ${cy} A22 22 0 0 0 ${f(cx + 22 * Math.cos(A))} ${f(cy - 22 * Math.sin(A))}" fill="none" stroke="#1c7ed6" stroke-width="3"/><path d="M${f(cx + 40 * Math.cos(A))} ${f(cy - 40 * Math.sin(A))} A40 40 0 0 0 ${f(cx + 40 * Math.cos(B))} ${f(cy - 40 * Math.sin(B))}" fill="none" stroke="#e5484d" stroke-width="3"/>`;
    s += tx(cx + 52 * Math.cos(A / 2) + 6, cy - 52 * Math.sin(A / 2) + 6, a1 + '°', { f: '#1c7ed6', s: 13 }) + tx(cx + 58 * Math.cos((A + B) / 2), cy - 58 * Math.sin((A + B) / 2) + 4, a2 + '°', { f: '#e5484d', s: 13 });
    return S(200, 140, s + '<circle cx="100" cy="120" r="4" fill="#1f2544"/>', 'angle', `An angle split into two smaller angles, labelled ${a1}° and ${a2}°`);
  }
  function protractor(deg) {
    const cx = 120, cy = 110, R = 98, f = n => n.toFixed(1); let s = `<path d="M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy} Z" fill="#e7f5ff" stroke="#1971c2" stroke-width="2.5"/><line x1="${cx - R - 6}" y1="${cy}" x2="${cx + R + 6}" y2="${cy}" stroke="#1971c2" stroke-width="2"/>`;
    for (let d = 0; d <= 180; d += 10) {
      const a = d * Math.PI / 180, big = d % 30 === 0, r1 = big ? R - 14 : R - 8;
      s += `<line x1="${f(cx + r1 * Math.cos(a))}" y1="${f(cy - r1 * Math.sin(a))}" x2="${f(cx + R * Math.cos(a))}" y2="${f(cy - R * Math.sin(a))}" stroke="#1971c2" stroke-width="${big ? 2 : 1}"/>`;
      if (big) s += tx(f(cx + (R - 26) * Math.cos(a)), f(cy - (R - 26) * Math.sin(a) + 4), d, { s: 11, f: '#1971c2' });
    }
    const a = deg * Math.PI / 180;
    s += `<line x1="${cx}" y1="${cy}" x2="${f(cx + (R + 6) * Math.cos(a))}" y2="${f(cy - (R + 6) * Math.sin(a))}" stroke="#e5484d" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4" fill="#1f2544"/>`;
    return S(240, 124, s, 'protr', `A protractor marked 0 to 180 degrees, with big marks every 30. One side of the angle is on 0 and a red ray points to the ${deg} mark.`);
  }
  function linesSvg(kind) {
    const m = { parallel: '<line x1="20" y1="35" x2="180" y2="35"/><line x1="20" y1="85" x2="180" y2="85"/>', perpendicular: '<line x1="30" y1="80" x2="170" y2="80"/><line x1="100" y1="15" x2="100" y2="115"/><path d="M100 80 h12 v-12 h-12" fill="none" stroke="#e5484d" stroke-width="2.5"/>', intersecting: '<line x1="25" y1="100" x2="175" y2="30"/><line x1="40" y1="25" x2="165" y2="105"/>' };
    return S(200, 130, `<g stroke="#1f2544" stroke-width="4" stroke-linecap="round">${m[kind]}</g>`, 'lines', { parallel: 'Two straight lines side by side that stay the same distance apart and never meet', perpendicular: 'Two straight lines that cross at a square corner, marked with a small square', intersecting: 'Two straight lines that cross at a slant, not at a square corner' }[kind] || 'Two lines');
  }
  function segSvg(kind) {
    const dot = x => `<circle cx="${x}" cy="40" r="6" fill="#1f2544"/>`, ar = (x, d) => `<path d="M${x + d * 14} 28 L${x} 40 L${x + d * 14} 52" fill="none" stroke="#1f2544" stroke-width="3.5" stroke-linecap="round"/>`;
    const m = { 'line segment': dot(30) + dot(170), ray: dot(30) + ar(180, -1), line: ar(20, 1) + ar(180, -1), point: '' };
    return S(200, 80, '<line x1="30" y1="40" x2="170" y2="40" stroke="#1f2544" stroke-width="4"/>' + (kind === 'ray' ? '<line x1="170" y1="40" x2="180" y2="40" stroke="#1f2544" stroke-width="4"/>' : '') + (kind === 'line' ? '<line x1="20" y1="40" x2="30" y2="40" stroke="#1f2544" stroke-width="4"/><line x1="170" y1="40" x2="180" y2="40" stroke="#1f2544" stroke-width="4"/>' : '') + m[kind], 'seg', { 'line segment': 'A straight path with a dot at each end', ray: 'A straight path with a dot at one end and an arrow at the other end', line: 'A straight path with an arrow at each end', point: 'A straight path' }[kind]);
  }
  function prism(l, w, h) {
    const sc = Math.min(20, 150 / l, 90 / h), dx = w * sc * .6, dy = w * sc * .45, x0 = 24, y1 = 24 + dy, fW = l * sc, fH = h * sc;
    let s = `<polygon points="${x0},${y1} ${x0 + dx},${y1 - dy} ${x0 + dx + fW},${y1 - dy} ${x0 + fW},${y1}" fill="#d0ebff" stroke="#1971c2" stroke-width="2.5"/>`;
    s += `<polygon points="${x0 + fW},${y1} ${x0 + fW + dx},${y1 - dy} ${x0 + fW + dx},${y1 - dy + fH} ${x0 + fW},${y1 + fH}" fill="#a5d8ff" stroke="#1971c2" stroke-width="2.5"/>`;
    s += `<rect x="${x0}" y="${y1}" width="${fW}" height="${fH}" fill="#e7f5ff" stroke="#1971c2" stroke-width="2.5"/>`;
    s += tx(x0 + fW / 2, y1 + fH + 18, l + ' units') + tx(x0 - 6, y1 + fH / 2 + 5, h, { a: 'end' }) + tx(x0 + fW + dx / 2 + 14, y1 + fH + 4 - dy / 2 + 14, w, { a: 'start', f: '#c92a2a' });
    return S(x0 + fW + dx + 40, y1 + fH + 30, s, 'prism', `A box shape (rectangular prism) labelled ${l} units long, ${w} deep and ${h} high`);
  }
  function coordSvg(pts, max) {
    const c = 34, o = 34, W = o + max * c + 24, Hh = o + max * c + 24; let s = '';
    for (let i = 0; i <= max; i++) {
      s += `<line x1="${o + i * c}" y1="${o}" x2="${o + i * c}" y2="${o + max * c}" stroke="${i === 0 ? '#1f2544' : '#dde'}" stroke-width="${i === 0 ? 3 : 1}"/><line x1="${o}" y1="${o + i * c}" x2="${o + max * c}" y2="${o + i * c}" stroke="${i === max ? '#1f2544' : '#dde'}" stroke-width="${i === max ? 3 : 1}"/>`;
      s += tx(o + i * c, o + max * c + 18, i, { s: 12 }) + tx(o - 8, o + (max - i) * c + 4, i, { a: 'end', s: 12 });
    }
    pts.forEach(p => { s += `<circle cx="${o + p.x * c}" cy="${o + (max - p.y) * c}" r="7" fill="#e5484d" stroke="#fff" stroke-width="2"/>` + tx(o + p.x * c + 11, o + (max - p.y) * c - 9, p.n, { a: 'start', f: '#c92a2a' }); });
    return S(W, Hh, s, 'coord', `Coordinate grid with both axes numbered 0 to ${max}. ` + pts.map(p => `Point ${p.n} is ${p.x} across and ${p.y} up`).join('. '));
  }
  function linePlot(labels, counts) {
    const gap = Math.min(52, 280 / labels.length), W = gap * labels.length + 30, ymax = Math.max(...counts); let s = `<line x1="10" y1="${20 + ymax * 18}" x2="${W - 10}" y2="${20 + ymax * 18}" stroke="#1f2544" stroke-width="3"/>`;
    labels.forEach((lb, i) => {
      const x = 22 + gap * i + gap / 2 - 10; s += `<line x1="${x}" y1="${14 + ymax * 18}" x2="${x}" y2="${26 + ymax * 18}" stroke="#1f2544" stroke-width="2.5"/>` + tx(x, 46 + ymax * 18, lb, { s: 13 });
      for (let j = 0; j < counts[i]; j++) s += tx(x, 16 + ymax * 18 - j * 18, '✕', { f: '#e5484d', s: 17 });
    });
    return S(W, 56 + ymax * 18, s, 'lplot', 'Line plot: ' + labels.map((lb, i) => `${String(lb).replace(/<[^>]+>/g, '')}: ${plural(counts[i], 'X', 'Xs')}`).join(', '));
  }
  function barScaled(cats, scale) {
    const W = 290, Hh = 176, x0 = 40, y0 = 146, uh = 12, bw = 38, gap = (W - x0 - 10 - cats.length * bw) / cats.length; let s = '';
    for (let i = 0; i <= 10; i++) {
      const y = y0 - i * uh; s += `<line x1="${x0}" y1="${y}" x2="${W - 6}" y2="${y}" stroke="${i === 0 ? '#333' : '#ddd'}" stroke-width="${i === 0 ? 2 : 1}"/>`;
      if (i % 2 === 0) s += tx(x0 - 6, y + 4, i * scale, { a: 'end', s: 11 });
    }
    cats.forEach((c, i) => { const x = x0 + gap / 2 + i * (bw + gap); s += `<rect x="${x}" y="${y0 - c.k * uh}" width="${bw}" height="${c.k * uh}" fill="${['#74c0fc', '#ffa94d', '#8ce99a', '#f783ac'][i % 4]}" stroke="#333" stroke-width="2"/>` + tx(x + bw / 2, y0 + 15, c.label, { s: 11 }); });
    return S(W, Hh, s, 'bar', `Bar graph; each grid line is ${scale}: ` + cats.map(c => `${String(c.label).replace(/<[^>]+>/g, '')} ${c.k * scale}`).join(', '));
  }
  const groupsPic = (g, n, em) => '<div class="two">' + Array.from({ length: g }, () => `<div class="grp">${objs(em, n, n)}</div>`).join('') + '</div>';

  /* ================= GRADE 3 ================= */
  const gRound = pl => () => {
    const p = pick(pl), n = p === 10 ? rl([11, 299], [11, 994], [1001, 9994]) : p === 100 ? rl([101, 999], [101, 9899], [5000, 99899]) : rl([1001, 9499], [1001, 98999], [50000, 999499]), nm = { 10: 'ten', 100: 'hundred', 1000: 'thousand' }[p], ans = Math.round(n / p) * p;
    return Q(`Round ${fmtN(n)} to the nearest ${nm}. {_}`, '', ans, null, `Look at the digit to the right. 5 or more rounds up; 4 or less stays. ${fmtN(n)} → ${fmtN(ans)}.`);
  };
  const gEst = () => {
    const sub = rnd() < .4; let a, b;
    if (sub) { a = rl([40, 69], [40, 98], [65, 98]); b = riU(12, a - 10); } else { a = rl([12, 49], [12, 88], [35, 88]); b = rl([12, 49], [12, 88], [35, 88]); }
    return Q(`Estimate ${a} ${sub ? MINUS : '+'} ${b} by rounding each number to the nearest ten. {_}`, '', sub ? r10(a) - r10(b) : r10(a) + r10(b), null, `${a} → ${r10(a)} and ${b} → ${r10(b)}. ${r10(a)} ${sub ? MINUS : '+'} ${r10(b)} = ${sub ? r10(a) - r10(b) : r10(a) + r10(b)}.`);
  };
  const dig = (n, i) => Math.floor(n / 10 ** i) % 10;
  const gAddCarry = (d, cap) => () => {
    const lo = 10 ** (d - 1), hi = 10 ** d - 1; let a, b, g = 0;
    /* Easy: small hundreds, one regrouping is enough. Hard: regroup in the ones and the tens, with a total near the top of the range */
    const half = () => rl([lo, Math.round(hi * .45)], [lo, hi], [Math.round(hi * .25), Math.round(hi * .75)]);
    do { a = half(); b = half(); g++; } while (g < 400 && (a + b > (cap || 1e9) || !(MP.lv() === 3 ? dig(a, 0) + dig(b, 0) >= 10 && dig(a, 1) + dig(b, 1) >= 9 : dig(a, 0) + dig(b, 0) >= 10 || dig(a, 1) + dig(b, 1) >= 10)));
    return mis(Q(`${fmtN(a)} + ${fmtN(b)} = {_}`, '', a + b, null, `Add the ones, then tens, then hundreds. Regroup when a place makes 10 or more. ${fmtN(a)} + ${fmtN(b)} = ${fmtN(a + b)}.`), misAdd(a, b));
  };
  const gSubBorrow = d => () => {
    const lo = 10 ** (d - 1), hi = 10 ** d - 1; let a, b, g = 0;
    do { a = rl([lo, Math.round(hi * .6)], [lo, hi], [Math.round(hi * .25), hi]); b = rl([lo, Math.round(hi * .6)], [lo, hi], [Math.round(hi * .25), hi]); if (b > a) [a, b] = [b, a]; g++; } while (g < 400 && (a === b || !(MP.lv() === 3 ? dig(a, 0) < dig(b, 0) && dig(a, 1) <= dig(b, 1) : dig(a, 0) < dig(b, 0) || dig(a, 1) < dig(b, 1))));
    return mis(Q(`${fmtN(a)} ${MINUS} ${fmtN(b)} = {_}`, '', a - b, null, `Subtract each place. If the top digit is smaller, regroup 1 from the next place. ${fmtN(a)} ${MINUS} ${fmtN(b)} = ${fmtN(a - b)}.`), misSub(a, b));
  };
  const gMulGroups = () => {
    const g = rl([2, 4], [2, 6], [3, 7]), n = rl([2, 5], [2, 6], [4, 7]), em = pick(EM), k = ri(0, 2);
    if (k === 0) return Q(`There are ${g} equal groups of ${n}. How many in all? {_}`, groupsPic(g, n, em), g * n, null, `${g} groups of ${n} is ${g} ${X} ${n} = ${g * n}.`);
    if (k === 1) return Q(`${Array(g).fill(n).join(' + ')} = {_} ${X} ${n}`, '', g, null, `Adding ${n} ${g} times is ${g} ${X} ${n}.`);
    return Q(`${g} ${X} ${n} = {_}`, array(g, n), g * n, null, `${g} rows of ${n} make ${g * n}.`);
  };
  const gMulFact = (set, miss) => () => {
    const a = lpick(set), b = rl([1, 6], [1, 10], [3, 10]), p = a * b;
    if (miss && rnd() < .4) return Q(`${a} ${X} {_} = ${p}`, '', b, null, `${a} ${X} ${b} = ${p}.`);
    const sw = rnd() < .5; return mis(Q(`${sw ? b : a} ${X} ${sw ? a : b} = {_}`, '', p, null, `${a} ${X} ${b} = ${p}. Skip count by ${a}: ${Array.from({ length: b }, (_, i) => (i + 1) * a).join(', ')}.`), [[a + b, 'mul-as-add', `${X} means equal groups, not adding. ${b} groups of ${a} is ${p}.`]]);
  };
  const gDistrib = () => { const a = rl([3, 6], [3, 9], [5, 9]), b = rl([6, 8], [6, 9], [7, 9]); return Q(`${a} ${X} ${b} = (${a} ${X} 5) + (${a} ${X} ${b - 5}). {_}`, '', a * b, null, `${a} ${X} 5 = ${a * 5} and ${a} ${X} ${b - 5} = ${a * (b - 5)}. ${a * 5} + ${a * (b - 5)} = ${a * b}.`); };
  const gDivShare = () => {
    const g = rl([2, 4], [2, 6], [3, 6]), n = rl([2, 5], [2, 6], [4, 8]), em = pick(EM), t = THINGS[riU(0, THINGS.length - 1)][0];
    return Q(`${g * n} ${t} are shared equally into ${g} groups. How many in each group? {_}`, objs(em, g * n, n), n, null, `${g * n} ${DIV} ${g} = ${n}.`);
  };
  const gDivFact = () => {
    const a = rl([2, 5], [2, 9], [4, 9]), b = rl([1, 7], [1, 9], [3, 9]), p = a * b;
    if (rnd() < .3) return Q(`${p} ${DIV} {_} = ${b}`, '', a, null, `${a} ${X} ${b} = ${p}, so ${p} ${DIV} ${a} = ${b}.`);
    return Q(`${p} ${DIV} ${a} = {_}`, '', b, null, `Think: ${a} ${X} ? = ${p}. ${a} ${X} ${b} = ${p}.`);
  };
  const gFactFamMul = () => { const a = rl([2, 5], [2, 9], [4, 9]), b = rl([2, 6], [2, 9], [4, 9]); return Q(`${a} ${X} ${b} = ${a * b}, so ${a * b} ${DIV} ${b} = {_}`, '', a, null, `Multiplication and division are partners.`); };
  /* MPA-39 staged hints for fractions: fraction strip → number line → the rule */
  const ORD = { 2: 'halves', 3: 'thirds', 4: 'fourths', 5: 'fifths', 6: 'sixths', 8: 'eighths', 10: 'tenths', 12: 'twelfths' }, ordn = d => ORD[d] || d + 'ths';
  const hFracPart = (d, s, kind) => [
    hp(fraction(d, 0, kind), `Cut the shape into its ${d} equal parts. Count all the parts.`),
    hp(fnl(d, s), `Each part is 1/${d}. Count one jump on the number line for each shaded part.`),
    hp('', `Top number: how many parts are shaded. Bottom number: how many equal parts in all. ?/${d}`)];
  function hFracCmp(a, b, c, d) {
    const strips = b <= 12 && d <= 12 && a <= b && c <= d;
    const rule = b === d ? `Same bottom number: the parts are the same size, so compare the tops: ${a} and ${c}.`
      : a === c ? `Same top number: ${a} parts each. ${ordn(Math.max(b, d))} are smaller pieces than ${ordn(Math.min(b, d))}, so which fraction is smaller?`
        : `Make the bottoms the same: ${a}/${b} = ${a * lcm(b, d) / b}/${lcm(b, d)} and ${c}/${d} = ${c * lcm(b, d) / d}/${lcm(b, d)}. Now compare the tops.`;
    return [strips ? hp(`<div class="two">${fraction(b, a, 'rect')}${fraction(d, c, 'rect')}</div>`, 'Make both fractions with strips of the same size. Which strip has more shaded?') : null,
      strips ? hp(`<div class="two">${fnl(b, a)}${fnl(d, c)}</div>`, 'Put both on number lines. The one farther from 0 is greater.') : null, hp('', rule)];
  }
  const gFracVis = dens => () => {
    const d = lpick(dens), s = riU(1, d - 1), kind = pick(['circle', 'rect']), ans = `${s}/${d}`, pool = [ans]; let g = 0;
    while (pool.length < 4 && g++ < 200) { const dd = rnd() < .6 ? d : pick(dens), ss = riU(1, dd - 1), t = `${ss}/${dd}`; if (ss * d !== s * dd && !pool.includes(t) && pool.every(x => { const [xn, xd] = x.split('/').map(Number); return xn * dd !== ss * xd; })) pool.push(t); }
    return hint(Q('What fraction of the shape is shaded?', fraction(d, s, kind), ans, shuf(pool), `${d} equal parts, ${s} shaded: ${s}/${d}.`), hFracPart(d, s, kind));
  };
  const gFracNL = dens => () => {
    const d = lpick(dens), k = riU(1, d - 1), ans = `${k}/${d}`, pool = [ans]; let g = 0;
    while (pool.length < 4 && g++ < 200) { const dd = rnd() < .6 ? d : pick(dens), kk = riU(1, dd - 1), t = `${kk}/${dd}`; if (kk * d !== k * dd && !pool.includes(t) && pool.every(x => { const [xn, xd] = x.split('/').map(Number); return xn * dd !== kk * xd; })) pool.push(t); }
    return hint(Q('What fraction does the point show?', fnl(d, k), ans, shuf(pool), `The space from 0 to 1 is split into ${d} equal parts. The point is ${k} parts from 0.`), [
      hp(fraction(d, 0, 'rect'), `Fold a paper strip into ${d} equal parts. Each part is 1/${d} of the strip.`),
      hp(fraction(d, k, 'rect'), `The number line is like the strip. Shade one part for each jump from 0 to the point.`),
      hp('', `Count the jumps from 0 to the point: that number goes on top. ${d} equal parts make 1, so ${d} goes on the bottom: ?/${d}`)]);
  };
  const cmpQ = (a, b, c, d, vis) => {
    const l = a * d, r = c * b, ans = l < r ? '<' : l > r ? '>' : '=';
    const bars = vis && b <= 12 && d <= 12 ? `<div class="two">${fraction(b, a, 'rect')}${fraction(d, c, 'rect')}</div>` : '';
    const big = ans === '<' ? `${c}/${d}` : `${a}/${b}`, tags = [];
    if (ans !== '=') tags.push(a === c && b !== d ? [ans === '<' ? '>' : '<', 'bigger-denominator', `Same number of parts shaded, but ${Math.max(b, d)}ths are smaller pieces than ${Math.min(b, d) === 2 ? 'halves' : Math.min(b, d) + 'ths'}. More pieces in the whole means each piece is smaller.`]
      : [ans === '<' ? '>' : '<', 'symbol-reversed', symWhy(big, ans)]);
    return hint(mis(Q('Which symbol goes in the circle?', bars + `<div class="big2">${fr(a, b)} <span class="circ">○</span> ${fr(c, d)}</div>`, ans, ['<', '>', '='], `Compare ${a}/${b} and ${c}/${d}: ${ans === '=' ? 'they are equal.' : ans === '<' ? `${a}/${b} is less.` : `${a}/${b} is greater.`}`), tags), hFracCmp(a, b, c, d));
  };
  const gFracCmp = (dens, vis) => () => {
    const t = ri(0, 2);
    if (t === 0) { const d = lpick(dens.filter(x => x >= 3)); let a = riU(1, d - 1), c = riU(1, d - 1); if (a === c) c = a % (d - 1) + 1; return cmpQ(a, d, c, d, vis); }
    if (t === 1) { const a = ri(1, 4), cand = dens.filter(x => x > a); const b = pick(cand); let d = pick(cand); if (d === b) d = cand.find(x => x !== b) || b + 1; return cmpQ(a, b, a, d, vis); }
    const base = lpick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]]), k = pick([2, 3]); return cmpQ(base[0], base[1], base[0] * k, base[1] * k, vis);
  };
  const gFracEq = (dens, ks, vis) => () => {
    const d = lpick(dens), n = riU(1, d - 1), k = lpick(ks);
    return hint(Q(`${fr(n, d)} = ${fr('{_}', d * k)}`, vis ? `<div class="two">${fraction(d, n, 'rect')}${fraction(d * k, n * k, 'rect')}</div>` : '', n * k, null, `Multiply the top and bottom by ${k}: ${n}/${d} = ${n * k}/${d * k}.`), [
      d * k <= 24 ? hp(`<div class="two">${fraction(d, n, 'rect')}${fraction(d * k, 0, 'rect')}</div>`, `Make ${n}/${d} with a fraction strip. Next to it, a strip of the same size cut into ${d * k} parts: each ${d === 2 ? 'half' : `1/${d}`} is now ${k} smaller parts.`) : null,
      hp(fnl(d, n), `${n}/${d} on a number line. Split every part into ${k}: the point does not move, but now there are ${k} times as many parts before it.`),
      hp('', `${d} × ${k} = ${d * k} on the bottom, so multiply the top by ${k} too: ${n} × ${k} = ?`)]);
  };
  const gQuadName = () => {
    const quads = ['square', 'rectangle', 'rhombus', 'trapezoid'], others = ['triangle', 'pentagon', 'hexagon'], sh = pick(quads.concat(others));
    const wrong = quads.includes(sh) ? shuf(others).slice(0, 3) : shuf(others.filter(x => x !== sh)).concat(shuf(quads).slice(0, 2)).slice(0, 3);
    return Q('What is the name of this shape?', shape(sh), sh, shuf([sh, ...wrong]), `This shape is a ${sh}.`);
  };
  const gParallel = () => {
    const m = { rectangle: 2, square: 2, rhombus: 2, trapezoid: 1, triangle: 0, hexagon: 3 }, s = pick(Object.keys(m));
    return Q('How many pairs of parallel sides does this shape have?', shape(s), m[s], nChoices(m[s], { min: 0, max: 4, spread: 2 }), `Parallel sides stay the same distance apart and never meet. A ${s} has ${m[s]} pair${m[s] === 1 ? '' : 's'}.`);
  };
  const tstr = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
  const gTimeMin = () => {
    const h = riU(1, 12), m = rl([0, 29], [0, 59], [31, 59]), ans = tstr(h, m), pool = new Set();
    [[h, (m + 1) % 60], [h, (m + 59) % 60], [h % 12 + 1, m], [h === 1 ? 12 : h - 1, m], [h, (m + 5) % 60], [h, (m + 55) % 60]].forEach(([a, b]) => pool.add(tstr(a, b)));
    pool.delete(ans);
    return Q('What time does the clock show?', clock(h, m), ans, shuf([ans, ...shuf([...pool]).slice(0, 3)]), `The short hand is at ${h}. The long hand shows ${m} minutes past.`);
  };
  const addMin = (h, m, add) => { let t = h * 60 + m + add; let hh = Math.floor(t / 60) % 12; if (hh === 0) hh = 12; return tstr(hh, t % 60); };
  const gElapsed = () => {
    const h = riU(1, 12), m = 5 * rl([0, 5], [0, 11], [5, 11]), dm = 5 * rl([1, 6], [1, 17], [7, 23]), ans = addMin(h, m, dm), pool = new Set();
    [5, -5, 10, -10, 15, 30].forEach(d => pool.add(addMin(h, m, dm + d)));
    pool.delete(ans);
    return Q(`Start time: ${tstr(h, m)}. ${dm} minutes later, what is the time?`, '', ans, shuf([ans, ...shuf([...pool]).slice(0, 3)]), `Count on ${dm} minutes from ${tstr(h, m)}.`);
  };
  const gElapsedMin = () => {
    /* stays within the hour: the clock never shows 3:60 */
    const h = riU(1, 11), m1 = 5 * rl([0, 2], [0, 6], [3, 7]), dm = Math.min(5 * rl([1, 4], [1, 6], [3, 7]), 55 - m1), m2 = m1 + dm;
    return Q(`How many minutes pass from ${tstr(h, m1)} to ${tstr(h, m2)}? {_}`, clock(h, m1) + clock(h, m2), dm, null, `${m2} ${MINUS} ${m1} = ${dm} minutes.`);
  };
  const gPerim = () => {
    const k = ri(0, 2);
    if (k === 0) { const l = rl([3, 8], [3, 12], [8, 20]), w = rl([2, 6], [2, 9], [6, 14]); return Q('Find the perimeter. {_} units', rectLabeled(l, w), 2 * (l + w), null, `Add all four sides: ${l} + ${w} + ${l} + ${w} = ${2 * (l + w)}.`); }
    if (k === 1) { const s = rl([2, 8], [2, 12], [8, 25]); return Q('This square has sides of ' + s + ' units. What is its perimeter? {_} units', rectLabeled(s, s, { leftLabel: s }), 4 * s, null, `4 equal sides: 4 ${X} ${s} = ${4 * s}.`); }
    /* the third side is shorter than the other two together, or the triangle could not exist */
    const R = L([3, 7], [3, 9], [7, 18]), a = riU(...R), b = riU(...R), c = riU(Math.max(R[0], Math.abs(a - b) + 1), Math.min(R[1], a + b - 1));
    return Q(`A triangle has sides ${a}, ${b} and ${c} units. What is its perimeter? {_} units`, '', a + b + c, null, `${a} + ${b} + ${c} = ${a + b + c}.`);
  };
  const gPerimMissing = () => { const l = rl([4, 9], [4, 14], [9, 25]), w = rl([2, 6], [2, 10], [6, 18]); return Q(`A rectangle has a perimeter of ${2 * (l + w)} units. One side is ${l} units. How long is the next side? {_} units`, '', w, null, `Half of the perimeter is ${l + w}. ${l + w} ${MINUS} ${l} = ${w}.`); };
  const gArea = () => {
    const k = ri(0, 2);
    if (k === 0) { const l = rl([2, 6], [2, 9], [5, 9]), w = rl([2, 4], [2, 6], [3, 6]); return Q('Each square is 1 square unit. What is the area? {_} square units', gridRect(l, w), l * w, null, `${w} rows of ${l}: ${w} ${X} ${l} = ${l * w}.`); }
    if (k === 1) { const l = rl([3, 6], [3, 12], [6, 12]), w = rl([2, 5], [2, 9], [4, 9]); return Q('Find the area. {_} square units', rectLabeled(l, w), l * w, null, `Area = length ${X} width = ${l} ${X} ${w} = ${l * w}.`); }
    const l = rl([3, 6], [3, 9], [5, 12]), w = rl([2, 5], [2, 9], [4, 9]), n = pick(NAMES); return Q(`${n}'s garden is ${l} feet long and ${w} feet wide. What is the area? {_} square feet`, '', l * w, null, `${l} ${X} ${w} = ${l * w}.`);
  };
  const gAreaMissing = () => { const l = rl([3, 5], [3, 9], [5, 9]), w = rl([2, 6], [2, 9], [4, 9]); return Q(`A rectangle has an area of ${l * w} square units. Its length is ${l} units. What is its width? {_} units`, '', w, null, `${l} ${X} ? = ${l * w}, so ${l * w} ${DIV} ${l} = ${w}.`); };
  const LM = [['a bucket of water', 'liters', 'milliliters'], ['a spoonful of medicine', 'milliliters', 'liters'], ['a bag of apples', 'kilograms', 'grams'], ['a paper clip', 'grams', 'kilograms'], ['a bathtub of water', 'liters', 'milliliters'], ['a big dog', 'kilograms', 'grams'], ['a juice box', 'milliliters', 'liters'], ['an eraser', 'grams', 'kilograms']];
  const gUnitLM = () => { const it = pick(LM); return Q(`Which unit is best to measure <b>${it[0]}</b>?`, '', it[1], shuf([it[1], it[2]]), `${it[1]} is the better size of unit for ${it[0]}.`); };
  const gWordLM = () => {
    const u = pick([['liters', 'L'], ['grams', 'g'], ['kilograms', 'kg'], ['milliliters', 'mL']]), a = rl([8, 30], [8, 60], [40, 95]), b = riU(3, a - 2), n = pick(NAMES), ad = rnd() < .5;
    return Q(ad ? `${n} pours ${a} ${u[0]} into one tub and ${b} ${u[0]} into another. How many ${u[0]} in all? {_} ${u[1]}` : `A box has ${a} ${u[0]}. ${n} uses ${b} ${u[0]}. How many ${u[0]} are left? {_} ${u[1]}`, '', ad ? a + b : a - b, null, ad ? `${a} + ${b} = ${a + b}.` : `${a} ${MINUS} ${b} = ${a - b}.`);
  };
  const gScaledPic = () => {
    const sets = [[['🍎', 'Apples'], ['🍌', 'Bananas'], ['🍇', 'Grapes'], ['🍊', 'Oranges']], [['🐶', 'Dogs'], ['🐱', 'Cats'], ['🐰', 'Rabbits'], ['🐟', 'Fish']], [['⚽', 'Soccer'], ['🏒', 'Hockey'], ['⚾', 'Baseball'], ['🎾', 'Tennis']]], base = pick(sets), sc = pick([2, 5, 10]), vals = shuf([2, 3, 4, 5, 6]).slice(0, 3);
    const cats = base.slice(0, 3).map((b, i) => ({ em: b[0], label: b[1], k: vals[i] }));
    const v = `<table class="pg">${cats.map(c => `<tr><th>${c.label}</th><td>${Array(c.k).fill(c.em).join('')}</td></tr>`).join('')}</table><div class="muted" style="margin-top:6px"><b>Key:</b> each picture = ${sc}</div>`;
    const t = ri(0, 1);
    if (t === 0) { const c = pick(cats); return Q(`Each picture stands for ${sc}. How many ${c.label.toLowerCase()}? {_}`, v, c.k * sc, null, `${c.k} pictures ${X} ${sc} = ${c.k * sc}.`); }
    const [c1, c2] = shuf(cats).slice(0, 2), hi = c1.k > c2.k ? c1 : c2, lo = hi === c1 ? c2 : c1;
    return Q(`Each picture stands for ${sc}. How many more ${hi.label.toLowerCase()} than ${lo.label.toLowerCase()}? {_}`, v, (hi.k - lo.k) * sc, null, `${hi.k * sc} ${MINUS} ${lo.k * sc} = ${(hi.k - lo.k) * sc}.`);
  };
  const gScaledBar = () => {
    const sets = [['Dogs', 'Cats', 'Fish', 'Birds'], ['Red', 'Blue', 'Green', 'Pink'], ['Mon', 'Tue', 'Wed', 'Thu'], ['Soccer', 'Swim', 'Art', 'Chess']], names = pick(sets), sc = pick([2, 5, 10]), vals = shuf([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
    const cats = names.map((l, i) => ({ label: l, k: vals[i] })), v = barScaled(cats, sc), t = ri(0, 2);
    if (t === 0) { const c = pick(cats); return Q(`How many are in the ${c.label} bar? {_}`, v, c.k * sc, null, `The bar reaches ${c.k * sc}.`); }
    if (t === 1) { const [c1, c2] = shuf(cats).slice(0, 2), hi = c1.k > c2.k ? c1 : c2, lo = hi === c1 ? c2 : c1; return Q(`How many more in ${hi.label} than ${lo.label}? {_}`, v, (hi.k - lo.k) * sc, null, `${hi.k * sc} ${MINUS} ${lo.k * sc} = ${(hi.k - lo.k) * sc}.`); }
    return Q('How many are there in all? {_}', v, vals.reduce((a, b) => a + b, 0) * sc, null, `Add the bars: ${cats.map(c => c.k * sc).join(' + ')} = ${vals.reduce((a, b) => a + b, 0) * sc}.`);
  };

  /* ================= GRADE 4 ================= */
  const distinctDigits = (n, first) => { let d; do { d = shuf([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); } while (first && d[0] === 0); return d.slice(0, n); };
  const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'];
  const gPVBig = nd => () => {
    const ds = distinctDigits(nd, true), n = Number(ds.join('')), pos = rl([0, nd - 3], [0, nd - 1], [2, nd - 1]), d = ds[nd - 1 - pos];
    if (rnd() < .5) return Q(`What digit is in the ${PLACES[pos]} place of ${fmtN(n)}? {_}`, '', d, null, `Count places from the right: ones, tens, hundreds, thousands…`);
    if (d === 0) return Q(`What digit is in the ${PLACES[pos]} place of ${fmtN(n)}? {_}`, '', d, null, `The digit is 0.`);
    return Q(`What is the value of the digit ${d} in ${fmtN(n)}? {_}`, '', d * 10 ** pos, null, `The ${d} is in the ${PLACES[pos]} place, so its value is ${fmtN(d * 10 ** pos)}.`);
  };
  const gTenTimes = () => {
    const k = L(ri(1, 4), ri(1, 4), riU(3, 5)), a = riU(2, 9), base = a * 10 ** k;
    if (rnd() < .5) return Q(`${fmtN(base)} is 10 times as much as {_}.`, '', base / 10, null, `${fmtN(base / 10)} ${X} 10 = ${fmtN(base)}.`);
    return Q(`${fmtN(a * 10 ** (k - 1))} ${X} 10 = {_}`, '', base, null, `Each digit moves one place to the left.`);
  };
  const gCompareBig = () => {
    const nd = L(riU(4, 5), riU(4, 6), 6), a = riU(10 ** (nd - 1), 10 ** nd - 1); let b = riU(10 ** (nd - 1), 10 ** nd - 1); if (rnd() < L(.5, .5, .85)) b = a + pick([-1, 1]) * riU(1, 900) * 10 ** ri(0, 1); if (b < 10 ** (nd - 1) || b > 999999) b = a - 100;
    const ans = a < b ? '<' : a > b ? '>' : '=';
    return mis(Q('Which symbol goes in the circle?', `<div class="big2" style="font-size:1.7rem">${fmtN(a)} <span class="circ">○</span> ${fmtN(b)}</div>`, ans, ['<', '>', '='], `Compare from the left. The first place that is different decides.`), ans === '=' ? [] : [[ans === '<' ? '>' : '<', 'symbol-reversed', symWhy(fmtN(Math.max(a, b)), ans)]]);
  };
  const gAddBig = nd => () => { const a = band(10 ** (nd - 1), 10 ** nd - 1), b = band(10 ** (nd - 1), 10 ** nd - 1); return mis(Q(`${fmtN(a)} + ${fmtN(b)} = {_}`, '', a + b, null, `Line up the places and add from the right. ${fmtN(a)} + ${fmtN(b)} = ${fmtN(a + b)}.`), misAdd(a, b)); };
  const gSubBig = nd => () => { let a = band(10 ** (nd - 1), 10 ** nd - 1), b = band(10 ** (nd - 1), 10 ** nd - 1); if (b > a) [a, b] = [b, a]; if (a === b) a++; return mis(Q(`${fmtN(a)} ${MINUS} ${fmtN(b)} = {_}`, '', a - b, null, `Subtract from the right, regrouping when needed. ${fmtN(a)} ${MINUS} ${fmtN(b)} = ${fmtN(a - b)}.`), misSub(a, b)); };
  const gMul1 = nd => () => { const a = band(10 ** (nd - 1), 10 ** nd - 1), b = rl([2, 5], [2, 9], [4, 9]); return Q(`${fmtN(a)} ${X} ${b} = {_}`, '', a * b, null, `Multiply each place by ${b} and regroup. ${fmtN(a)} ${X} ${b} = ${fmtN(a * b)}.`); };
  const gMulMult10 = () => {
    if (rnd() < .5) { const a = rl([2, 5], [2, 9], [4, 9]), b = rl([2, 5], [2, 9], [4, 9]), z = pick([10, 100]); return Q(`${a} ${X} ${b * z} = {_}`, '', a * b * z, null, `${a} ${X} ${b} = ${a * b}, then add ${z === 10 ? 'one zero' : 'two zeros'}: ${a * b * z}.`); }
    const a = rl([2, 5], [2, 9], [4, 9]), b = rl([2, 5], [2, 9], [4, 9]); return Q(`${a * 10} ${X} ${b * 10} = {_}`, '', a * b * 100, null, `${a} ${X} ${b} = ${a * b}, then add two zeros: ${a * b * 100}.`);
  };
  const gMul2 = () => { const a = rl([11, 39], [11, 99], [35, 99]), b = rl([11, 39], [11, 99], [35, 99]); return Q(`${a} ${X} ${b} = {_}`, '', a * b, null, `Split ${b} into ${Math.floor(b / 10) * 10} + ${b % 10}. ${a} ${X} ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10} and ${a} ${X} ${b % 10} = ${a * (b % 10)}. Add: ${a * b}.`); };
  const gMulWord = () => { const n = pick(NAMES), a = rl([11, 20], [11, 40], [25, 60]), b = rl([11, 15], [11, 30], [18, 45]), th = pick(THINGS)[0]; return Q(`${n} packs ${a} ${th} in each box. ${n} fills ${b} boxes. How many ${th} in all? {_}`, '', a * b, null, `${a} ${X} ${b} = ${a * b}.`); };
  const gDivQ = (dMin, dMax, qMin, qMax, cap) => () => {
    const d = band(dMin, dMax), q = band(qMin, qMax), r = rnd() < .45 ? 0 : riU(1, d - 1), n = q * d + r;
    if (n > cap) return gDivQ(dMin, dMax, qMin, Math.max(qMin, Math.floor(cap / d) - 1), cap)();
    if (r === 0) return Q(`${fmtN(n)} ${DIV} ${d} = {_}`, '', q, null, `Think: ${d} ${X} ${q} = ${n}.`);
    if (rnd() < .5) return Q(`${fmtN(n)} ${DIV} ${d}: the quotient is {_}`, '', q, null, `${d} ${X} ${q} = ${q * d}, with ${r} left over.`);
    return Q(`${fmtN(n)} ${DIV} ${d}: the remainder is {_}`, '', r, null, `${d} ${X} ${q} = ${q * d}. ${n} ${MINUS} ${q * d} = ${r}.`);
  };
  const gDivWord = () => { const d = rl([3, 5], [3, 9], [5, 9]), q = rl([10, 25], [10, 60], [30, 90]), r = riU(1, d - 1), n = d * q + r, nm = pick(NAMES), th = pick(THINGS)[0]; return Q(`${nm} shares ${n} ${th} equally among ${d} friends. How many does each friend get? {_}`, '', q, null, `${n} ${DIV} ${d} = ${q} with ${r} left over.`); };
  const gTwoStep = () => {
    const n = pick(NAMES), th = pick(THINGS)[0], a = rl([3, 5], [3, 9], [5, 9]), b = rl([4, 8], [4, 12], [8, 15]);
    if (rnd() < .5) { const c = riU(1, a * b - 1); return Q(`${n} buys ${a} packs of ${b} ${th}, then gives away ${c}. How many ${th} are left? {_}`, '', a * b - c, null, `${a} ${X} ${b} = ${a * b}. ${a * b} ${MINUS} ${c} = ${a * b - c}.`); }
    const c = rl([2, 10], [2, 30], [15, 60]); return Q(`${n} has ${a} bags with ${b} ${th} in each, and ${c} more loose ${th}. How many ${th} in all? {_}`, '', a * b + c, null, `${a} ${X} ${b} = ${a * b}. ${a * b} + ${c} = ${a * b + c}.`);
  };
  const gTimesMore = () => { const k = rl([2, 5], [2, 9], [4, 9]), b = rl([2, 6], [2, 12], [7, 20]), n1 = pick(NAMES); let n2 = pick(NAMES); while (n2 === n1) n2 = pick(NAMES); const th = pick(THINGS)[0]; return Q(`${n1} has ${k} times as many ${th} as ${n2}. ${n2} has ${b}. How many does ${n1} have? {_}`, '', k * b, null, `${k} ${X} ${b} = ${k * b}.`); };
  const gFactor = () => {
    const n = lpick([12, 16, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 56, 60, 72]), fs2 = []; for (let i = 2; i < n; i++) if (n % i === 0 && i <= 12) fs2.push(i);
    const f = pick(fs2), non = []; for (let i = 2; i <= 12; i++) if (n % i !== 0) non.push(i);
    return Q(`Which number is a factor of ${n}?`, '', f, shuf([f, ...shuf(non).slice(0, 3)]), `${n} ${DIV} ${f} = ${n / f}, so ${f} divides ${n} evenly.`);
  };
  const gMultiple = () => {
    const k = rl([3, 5], [3, 9], [5, 9]), m = k * rl([2, 7], [2, 12], [5, 15]), non = new Set(); let g = 0; while (non.size < 3 && g++ < 200) { const v = riU(k + 1, k * L(7, 12, 15)); if (v % k !== 0) non.add(v); }
    return Q(`Which number is a multiple of ${k}?`, '', m, shuf([m, ...non]), `${m} is in the count-by-${k} list.`);
  };
  const PR = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
  const gPrime = () => { const n = rl([2, 20], [2, 50], [21, 99]), pr = PR.includes(n), fs3 = []; for (let i = 1; i <= n; i++) if (n % i === 0) fs3.push(i); return Q(`Is ${n} prime or composite?`, '', pr ? 'prime' : 'composite', ['prime', 'composite'], `The factors of ${n} are ${fs3.join(', ')}. ${pr ? 'Only 1 and itself, so it is prime.' : 'It has more than 2 factors, so it is composite.'}`); };
  const gFactorPair = () => { const a = rl([2, 5], [2, 9], [4, 9]), b = rl([2, 8], [2, 12], [5, 12]); return Q(`${a * b} = ${a} ${X} {_}`, '', b, null, `${a * b} ${DIV} ${a} = ${b}.`); };
  const gFracOrder = () => {
    const d = lpick([4, 6, 8, 10, 12]), s = new Set(); while (s.size < 3) s.add(riU(1, d - 1));
    const arr = [...s], g = rnd() < .5, v = g ? Math.max(...arr) : Math.min(...arr);
    return hint(Q(`Which fraction is the <b>${g ? 'greatest' : 'least'}</b>?`, '', `${v}/${d}`, arr.map(x => `${x}/${d}`), `The denominators match, so compare the numerators.`), [
      hp(`<div class="two">${arr.map(x => fraction(d, x, 'rect')).join('')}</div>`, `Make each fraction with a strip of ${d} equal parts.`),
      hp(`<div class="two">${arr.map(x => fnl(d, x)).join('')}</div>`, `Put each fraction on a number line. The ${g ? 'greatest is farthest from 0' : 'least is closest to 0'}.`),
      hp('', `All the parts are ${ordn(d)}, so the fraction with the ${g ? 'biggest' : 'smallest'} top number is the ${g ? 'greatest' : 'least'}.`)]);
  };
  const gFracBench = () => {
    const d = lpick([3, 4, 5, 6, 8, 10]), n = rl([1, d], [1, 2 * d - 1], [Math.max(1, Math.floor(d / 2) - 1), Math.floor(d / 2) + 2]), ans = 2 * n < d ? '<' : 2 * n > d ? '>' : '=';
    return hint(Q('Which symbol goes in the circle?', `<div class="big2">${fr(n, d)} <span class="circ">○</span> ${fr(1, 2)}</div>`, ans, ['<', '>', '='], `Half of ${d} is ${d / 2}. ${n}/${d} is ${ans === '<' ? 'less than' : ans === '>' ? 'greater than' : 'equal to'} 1/2.`), [
      n <= d ? hp(`<div class="two">${fraction(d, n, 'rect')}${fraction(2, 1, 'rect')}</div>`, `Make ${n}/${d} with a strip, and 1/2 with a strip of the same size.`) : hp(`<div class="two">${fraction(d, d, 'rect')}${fraction(d, n - d, 'rect')}</div>`, `${n}/${d} is more than one whole strip of ${d} parts.`),
      n <= d ? hp(fnl(d, n), `Find ${n}/${d} on a number line. 1/2 is exactly halfway between 0 and 1.`) : null,
      hp('', `Half of ${d} parts is ${d % 2 ? `${(d - 1) / 2} and a half` : d / 2} parts. Is ${n} more than, less than or the same as that?`)]);
  };
  const gFracAddLike = () => { const d = rl([4, 8], [4, 12], [8, 12]), a = riU(1, d - 2), b = riU(1, d - a); return Q(`${fr(a, d)} + ${fr(b, d)} = ${fr('{_}', d)}`, '', a + b, null, `Add the numerators. Keep the denominator ${d}.`); };
  const gFracSubLike = () => { const d = rl([4, 8], [4, 12], [8, 12]), a = riU(2, d), b = riU(1, a - 1); return Q(`${fr(a, d)} ${MINUS} ${fr(b, d)} = ${fr('{_}', d)}`, '', a - b, null, `Subtract the numerators. Keep the denominator ${d}.`); };
  const gFracDecomp = () => { const d = rl([4, 8], [4, 12], [8, 12]), n = riU(3, d), a = riU(1, n - 1); return Q(`${fr(n, d)} = ${fr(a, d)} + ${fr('{_}', d)}`, '', n - a, null, `${a} + ${n - a} = ${n}.`); };
  const gMixedAddLike = () => {
    const d = lpick([4, 5, 6, 8, 10]), a = riU(1, d - 2), b = riU(1, d - 1 - a), w1 = rl([1, 3], [1, 5], [4, 9]), w2 = rl([1, 2], [1, 4], [3, 8]), add = rnd() < .65;
    if (add) { const nn = a + b + 1 <= d - 1 ? a + b + 1 : a + b - 1, ans = `${w1 + w2} ${a + b}/${d}`, pool = [ans, `${w1 + w2} ${nn}/${d}`, `${w1 + w2 + 1} ${a + b}/${d}`, `${w1 + w2 - 1} ${a + b}/${d}`]; return Q(`${w1} ${fr(a, d)} + ${w2} ${fr(b, d)} = ?`, '', ans, shuf([...new Set(pool)]), `Add the wholes: ${w1 + w2}. Add the fractions: ${a}/${d} + ${b}/${d} = ${a + b}/${d}.`); }
    const c = a + b, ans = `${w1} ${c}/${d}`; const pool = [ans, `${w1 + 1} ${c}/${d}`, `${w1} ${c + 1 > d - 1 ? c - 1 : c + 1}/${d}`, `${Math.max(1, w1 - 1)} ${c}/${d}`];
    return Q(`${w1 + w2} ${fr(c, d)} ${MINUS} ${w2} = ?`, '', ans, shuf([...new Set(pool)]), `Subtract the wholes: ${w1 + w2} ${MINUS} ${w2} = ${w1}. The fraction stays ${c}/${d}.`);
  };
  const gMixedConv = () => {
    const d = lpick([2, 3, 4, 5, 6, 8]), w = rl([1, 3], [1, 5], [4, 9]), n = riU(1, d - 1);
    if (rnd() < .5) return Q(`${w} ${fr(n, d)} = ${fr('{_}', d)}`, '', w * d + n, null, `${w} ${X} ${d} = ${w * d}. ${w * d} + ${n} = ${w * d + n}.`);
    const imp = w * d + n, ans = `${w} ${n}/${d}`, pool = [ans, `${w + 1} ${n}/${d}`, `${w} ${n + 1 > d - 1 ? n - 1 || 2 : n + 1}/${d}`, `${Math.max(1, w - 1)} ${n}/${d}`];
    return Q(`${fr(imp, d)} = ?`, '', ans, shuf([...new Set(pool)]), `${imp} ${DIV} ${d} = ${w} with ${n} left over: ${ans}.`);
  };
  const gFracTimesWhole = () => { const d = pick(L([2, 3, 4, 5, 6], [2, 3, 4, 5, 6, 8, 10], [5, 6, 8, 10, 12])), n = riU(1, d - 1), k = rl([2, 5], [2, 9], [6, 12]); return Q(`${k} ${X} ${fr(n, d)} = ${fr('{_}', d)}`, '', k * n, null, `${k} groups of ${n}/${d} is ${k * n}/${d}.`); };
  const gFracWordMul = () => { const d = pick(L([2, 3, 4], [2, 3, 4, 8], [3, 4, 6, 8])), n = riU(1, d - 1), k = rl([3, 5], [3, 8], [6, 12]), nm = pick(NAMES); return Q(`${nm} uses ${fr(n, d)} cup of flour for one batch. For ${k} batches, ${nm} needs ${fr('{_}', d)} cups.`, '', k * n, null, `${k} ${X} ${n}/${d} = ${k * n}/${d}.`); };
  const LPL4 = ['1/4', '1/2', '3/4', '1', '1 1/4'], LPL5 = ['1/4', '3/8', '1/2', '5/8', '3/4'];
  const gLinePlot = labels => () => {
    let counts; do { counts = labels.map(() => rl([0, 3], [0, 4], [1, 6])); } while (counts.reduce((a, b) => a + b, 0) < 5);
    const v = linePlot(labels, counts), t = ri(0, 2);
    if (t === 0) { const i = riU(0, labels.length - 1); return Q(`The line plot shows the lengths of leaves in inches. How many leaves are ${labels[i]} inch long? {_}`, v, counts[i], null, `Count the X marks above ${labels[i]}.`); }
    if (t === 1) return Q('How many leaves are shown in all? {_}', v, counts.reduce((a, b) => a + b, 0), null, `Add the X marks: ${counts.join(' + ')}.`);
    const i = ri(1, labels.length - 2), n = counts.slice(i + 1).reduce((a, b) => a + b, 0); return Q(`How many leaves are longer than ${labels[i]} inch? {_}`, v, n, null, `Count the X marks to the right of ${labels[i]}.`);
  };
  const gDecFrac = () => {
    if (MP.lv() === 3) { const n = riU(101, 999); return Q(`${fr(n, 100)} = {_} (as a decimal)`, '', dstr(n, 2), null, `${n}/100 is ${Math.floor(n / 100)} whole${n >= 200 ? 's' : ''} and ${n % 100} hundredths: ${dstr(n, 2)}.`, DEC); }
    if (rnd() < .5) { const n = riU(1, 9); return Q(`${fr(n, 10)} = {_} (as a decimal)`, '', dstr(n, 1), null, `Tenths: ${n}/10 = 0.${n}.`, DEC); } const n = rl([11, 99], [1, 99]); return Q(`${fr(n, 100)} = {_} (as a decimal)`, '', dstr(n, 2), null, `Hundredths: ${n}/100 = ${dstr(n, 2)}.`, DEC); };
  const gDecToFrac = () => { const n = rl([11, 49], [11, 99], [101, 999]); return Q(`${dstr(n, 2)} = ${fr('{_}', 100)}`, '', n, null, `${dstr(n, 2)} means ${n} hundredths.`); };
  const gDecCompare = places => () => {
    const p = pick(places), A = riU(10 ** (p - 1), 10 ** p - 1), B = rnd() < .2 ? A : MP.lv() === 3 && p > 1 ? Math.floor(A / 10 ** (p - 1)) * 10 ** (p - 1) + riU(0, 10 ** (p - 1) - 1) /* Hard: the tenths match */ : riU(10 ** (p - 1), 10 ** p - 1), sa = dstr(A, p), sb = dstr(B, p), scale = 1000, a3 = A * 10 ** (3 - p), b3 = B * 10 ** (3 - p), ans = a3 < b3 ? '<' : a3 > b3 ? '>' : '=';
    const big = ans === '<' ? sb : sa, small = ans === '<' ? sa : sb;
    const tag = ans === '=' ? [] : [[ans === '<' ? '>' : '<', small.length > big.length ? 'longer-decimal' : 'symbol-reversed', small.length > big.length ? `More digits does not mean bigger. Compare tenths first: ${big} has more tenths than ${small}.` : symWhy(big, ans)]];
    return mis(Q('Which symbol goes in the circle?', `<div class="big2">${sa} <span class="circ">○</span> ${sb}</div>`, ans, ['<', '>', '='], `Compare place by place from the left: ${sa} and ${sb}.`), tag);
  };
  const gDecPV4 = () => { const ds = distinctDigits(3, true), whole = MP.lv() === 3 ? riU(10, 999) : ds[0], t = ds[1], h = ds[2], n = `${whole}.${t}${h}`, which = ri(0, 1); return Q(`What digit is in the ${which ? 'hundredths' : 'tenths'} place of ${n}? {_}`, '', which ? h : t, null, `After the decimal point: tenths, then hundredths.`); };
  const gDecAddFr = () => { const a = rl([1, 5], [1, 9], [11, 39]), b = rl([1, 9], [1, 9], [101, 199]); return Q(`${fr(a, 10)} + ${fr(b, 100)} = {_} (as a decimal)`, '', dstr(a * 10 + b, 2), null, `${a}/10 = ${a * 10}/100. ${a * 10}/100 + ${b}/100 = ${a * 10 + b}/100 = ${dstr(a * 10 + b, 2)}.`, DEC); };
  const CV = [['feet', 'inches', 12], ['yards', 'feet', 3], ['pounds', 'ounces', 16], ['gallons', 'quarts', 4], ['quarts', 'pints', 2], ['pints', 'cups', 2], ['meters', 'centimeters', 100], ['kilometers', 'meters', 1000], ['kilograms', 'grams', 1000], ['liters', 'milliliters', 1000], ['hours', 'minutes', 60], ['minutes', 'seconds', 60], ['days', 'hours', 24], ['weeks', 'days', 7], ['years', 'months', 12]];
  /* Hard (MPA-44): bigger amounts, and in Grade 4 mixed units like 3 feet 5 inches (4.MD.A.1–2) */
  const gConvert = (dec) => () => {
    /* Hard also leaves out the conversions by 2, 3 and 4 */
    const c = pick(L(CV, CV, CV.filter(x => x[2] > 4))), n = rl([2, 5], [2, 9], dec ? [12, 30] : [10, 20]), one = c[0] === 'feet' ? 'foot' : c[0].replace(/s$/, '');
    if (!dec) {
      if (MP.lv() === 3 && c[2] <= 60 && rnd() < .5) { const w = riU(2, 9), m = riU(1, c[2] - 1); return Q(`${w} ${c[0]} ${m} ${c[1]} = {_} ${c[1]}`, '', w * c[2] + m, null, `1 ${one} = ${c[2]} ${c[1]}, so ${w} ${X} ${c[2]} = ${w * c[2]}. Then ${w * c[2]} + ${m} = ${w * c[2] + m}.`); }
      return Q(`${n} ${c[0]} = {_} ${c[1]}`, '', n * c[2], null, `1 ${one} = ${c[2]} ${c[1]}, so ${n} ${X} ${c[2]} = ${n * c[2]}.`);
    }
    const t = ri(0, 2);
    if (t === 0) { const A = rl([11, 49], [11, 99], [101, 999]); return Q(`${dstr(A, 1)} ${c[0]} = {_} ${c[1]}`, '', dstr(A * c[2], 1), null, `${dstr(A, 1)} ${X} ${c[2]} = ${dstr(A * c[2], 1)}.`, DEC); }
    if (t === 1) return Q(`${fmtN(n * c[2])} ${c[1]} = {_} ${c[0]}`, '', n, null, `${n * c[2]} ${DIV} ${c[2]} = ${n}.`);
    return Q(`${n} ${c[0]} = {_} ${c[1]}`, '', n * c[2], null, `${n} ${X} ${c[2]} = ${n * c[2]}.`);
  };
  const gPatNext = () => {
    const t = ri(0, 2);
    if (t === 2) { const st = rl([1, 3], [1, 5], [3, 8]), m = pick([2, 3]), seq = [st, st * m, st * m * m, st * m ** 3, st * m ** 4]; return Q(`Rule: multiply by ${m}.<div class="seq">${seq.slice(0, 4).join(', ')}, {_}</div>`, '', seq[4], null, `${seq[3]} ${X} ${m} = ${seq[4]}.`); }
    const st = rl([2, 20], [2, 40], [30, 120]), step = rl([2, 5], [2, 9], [6, 15]), up = t === 0 || st < step * 4, seq = Array.from({ length: 5 }, (_, i) => up ? st + i * step : st - i * step);
    return Q(`Rule: ${up ? 'add' : 'subtract'} ${step}.<div class="seq">${seq.slice(0, 4).join(', ')}, {_}</div>`, '', seq[4], null, `${seq[3]} ${up ? '+' : MINUS} ${step} = ${seq[4]}.`);
  };
  const gPatRule = () => { const st = rl([1, 9], [1, 20], [15, 60]), step = rl([2, 5], [2, 9], [6, 15]), seq = [0, 1, 2, 3, 4].map(i => st + i * step), ans = `add ${step}`; const pool = new Set([ans]); [step + 1, step - 1, step + 2, step * 2].forEach(v => { if (v > 0 && v !== step) pool.add(`add ${v}`); }); return Q(`What is the rule?<div class="seq">${seq.join(', ')}, …</div>`, '', ans, shuf([...pool].slice(0, 4)), `${seq[1]} ${MINUS} ${seq[0]} = ${step}, so the rule is add ${step}.`); };
  const angleType = d => d < 90 ? 'acute' : d === 90 ? 'right' : d < 180 ? 'obtuse' : 'straight';
  const gAngleType = () => { const d = pick(L([20, 30, 40, 50, 60, 90, 90, 120, 130, 140, 150, 160], [20, 30, 40, 50, 60, 70, 80, 90, 90, 100, 110, 120, 130, 140, 150, 160], [60, 65, 70, 75, 80, 90, 90, 100, 105, 110, 115, 120])); return Q('Is this angle acute, right, or obtuse?', angleSvg(d), angleType(d), ['acute', 'right', 'obtuse'], `Less than 90° is acute. Exactly 90° is right. More than 90° is obtuse.`); };
  const gProtract = () => { const d = 10 * rl([1, 11], [1, 17], [7, 17]), ans = d, pool = new Set([d, 180 - d, d + 10, d - 10, d + 20]); pool.delete(0); return Q('What is the measure of the angle? (degrees)', protractor(d), ans, shuf([ans, ...shuf([...pool].filter(x => x !== ans && x > 0 && x < 180)).slice(0, 3)]), `Start at 0 on the baseline and read the number where the ray crosses the scale.`); };
  const gAngleAdd = () => { const a = L(10, 10, 1) * rl([2, 6], [2, 8], [21, 88]), b = L(10, 10, 1) * rl([2, 6], [2, 8], [21, 88]); return Q(`Two angles side by side measure ${a}° and ${b}°. The whole angle is {_}°`, angleSplit(a, b), a + b, null, `Angle measures add: ${a} + ${b} = ${a + b}.`); };
  const gAngleMissing = () => { const t = ri(0, 1), a = L(10, 10, 1) * rl([2, 8], [2, 8], [21, 88]); return t ? Q(`Two angles make a right angle (90°). One is ${a}°. The other is {_}°`, '', 90 - a, null, `90 ${MINUS} ${a} = ${90 - a}.`) : Q(`Two angles make a straight line (180°). One is ${a + 20}°. The other is {_}°`, '', 160 - a, null, `180 ${MINUS} ${a + 20} = ${160 - a}.`); };
  const gLineType = () => { const k = pick(['parallel', 'perpendicular', 'intersecting']); return Q('What kind of lines are these?', linesSvg(k), k, ['parallel', 'perpendicular', 'intersecting'], { parallel: 'Parallel lines never meet.', perpendicular: 'Perpendicular lines meet at a right angle.', intersecting: 'These lines cross, but not at a right angle.' }[k]); };
  const gSegType = () => { const k = pick(['line segment', 'ray', 'line']); return Q('What is this called?', segSvg(k), k, ['line segment', 'ray', 'line'], { 'line segment': 'A line segment has two endpoints.', ray: 'A ray has one endpoint and goes on forever one way.', line: 'A line goes on forever both ways.' }[k]); };
  const gTriSides = () => {
    const k = pick(['equilateral', 'isosceles', 'scalene']); let sd;
    if (k === 'equilateral') { const a = rl([3, 6], [3, 9], [6, 15]); sd = [a, a, a]; }
    else if (k === 'isosceles') { const a = rl([3, 6], [3, 9], [6, 15]); let b = riU(2, 2 * a - 1); if (b === a) b = a + 1; sd = shuf([a, a, b]); }
    else sd = shuf(pick([[3, 4, 5], [4, 5, 6], [5, 6, 7], [5, 7, 9], [6, 8, 10], [4, 6, 7], [7, 8, 9], [3, 5, 7]]));
    return Q(`A triangle has sides ${sd.join(' cm, ')} cm. What kind of triangle is it?`, '', k, ['equilateral', 'isosceles', 'scalene'], { equilateral: '3 equal sides.', isosceles: 'Exactly 2 equal sides.', scalene: 'No equal sides.' }[k]);
  };
  const gTriAngles = () => {
    const k = pick(['acute', 'right', 'obtuse']); let a;
    if (k === 'right') { const x = L(10, 10, 1) * rl([2, 7], [2, 7], [21, 69]); a = [90, x, 90 - x]; }
    else if (k === 'obtuse') { const x = L(10, 10, 1) * rl([12, 15], [10, 15], [95, 125]), rest = 180 - x, y = 10 * riU(1, Math.floor((rest - 10) / 10)); a = [x, y, rest - y]; }
    else { const x = 10 * ri(4, 7), y = 10 * riU(4, 8); a = [x, y, 180 - x - y]; if (a[2] >= 90 || a[2] <= 0) a = [60, 60, 60]; }
    return Q(`A triangle has angles ${shuf(a).join('°, ')}°. What kind of triangle is it?`, '', k, ['acute', 'right', 'obtuse'], { acute: 'All angles are less than 90°.', right: 'One angle is exactly 90°.', obtuse: 'One angle is more than 90°.' }[k]);
  };
  const gSym = () => { const m = { square: 4, rectangle: 2, rhombus: 2, triangle: 1, trapezoid: 1 }, s = pick(Object.keys(m)); return Q('How many lines of symmetry does this shape have?', shape(s), m[s], nChoices(m[s], { min: 0, max: 5, spread: 2 }), `A line of symmetry folds the shape into two matching halves. This ${s} has ${m[s]}.`); };

  /* ================= GRADE 5 ================= */
  const gPVDec = () => {
    const ds = distinctDigits(4, true), n = `${ds[0]}.${ds[1]}${ds[2]}${ds[3]}`, pos = ri(1, 3), d = ds[pos], nm = ['', 'tenths', 'hundredths', 'thousandths'][pos];
    if (d === 0) return gPVDec();
    return Q(`What is the value of the digit ${d} in ${n}? {_}`, '', dstr(d * 10 ** (3 - pos), 3), null, `The ${d} is in the ${nm} place, so its value is ${dstr(d * 10 ** (3 - pos), 3)}.`, DEC);
  };
  const gPow10 = () => {
    const s = ri(0, 2), z = ri(1, 3), A = rl([11, 99], [11, 999], [101, 999]), t = ri(0, 2);
    if (t === 0) return Q(`${dstr(A, s)} ${X} ${10 ** z} = {_}`, '', dstr(A * 10 ** z, s), null, `Multiplying by ${10 ** z} moves the decimal point ${z} place${z > 1 ? 's' : ''} to the right.`, DEC);
    if (t === 1) return Q(`${dstr(A, s)} ${DIV} ${10 ** z} = {_}`, '', dstr(A, s + z), null, `Dividing by ${10 ** z} moves the decimal point ${z} place${z > 1 ? 's' : ''} to the left.`, DEC);
    return Q(`10<sup>${z}</sup> = {_}`, '', 10 ** z, null, `10<sup>${z}</sup> means 10 used as a factor ${z} time${z > 1 ? 's' : ''}.`);
  };
  const gRoundDec = () => { const N = band(1001, 9999), mode = pick([['tenth', 100], ['hundredth', 10], ['whole number', 1000]]), ans = Math.round(N / mode[1]) * mode[1]; return Q(`Round ${dstr(N, 3)} to the nearest ${mode[0]}. {_}`, '', dstr(ans, 3), null, `Look at the digit to the right of the ${mode[0]} place. 5 or more rounds up.`, DEC); };
  const gOrderDec = () => { const s = new Set(); const w = MP.lv() === 3 ? 100 * riU(1, 9) : 0; /* Easy: hundredths. Hard: the tenths match */ while (s.size < 3) s.add(w ? w + riU(0, 99) : MP.lv() === 1 ? 10 * riU(10, 99) : riU(100, 999)); const arr = [...s], g = rnd() < .5, v = g ? Math.max(...arr) : Math.min(...arr); return Q(`Which number is the <b>${g ? 'greatest' : 'least'}</b>?`, '', dstr(v, 3), arr.map(x => dstr(x, 3)), `Compare tenths first, then hundredths, then thousandths.`); };
  const gAddDec = sub => () => {
    const pa = ri(1, 2), pb = ri(1, 2), P = Math.max(pa, pb), A = rl([11, 199], [11, 999], [201, 999]), B = rl([11, 199], [11, 999], [201, 999]), a = A * 10 ** (P - pa), b = B * 10 ** (P - pb);
    if (sub && a <= b) return gAddDec(sub)();
    const bad = pa === pb ? null : sub ? (A > B ? dstr(A - B, P) : null) : dstr(A + B, P);
    return mis(Q(`${dstr(A, pa)} ${sub ? MINUS : '+'} ${dstr(B, pb)} = {_}`, '', dstr(sub ? a - b : a + b, P), null, `Line up the decimal points. ${dstr(a, P)} ${sub ? MINUS : '+'} ${dstr(b, P)} = ${dstr(sub ? a - b : a + b, P)}.`, DEC),
      bad ? [[bad, 'decimal-align', `Line up the decimal points, not the last digits. Write ${dstr(A, pa)} as ${dstr(a, P)} first.`]] : []);
  };
  const gMul3x2 = () => { const a = rl([100, 399], [100, 999], [400, 999]), b = rl([11, 39], [11, 99], [35, 99]); return Q(`${fmtN(a)} ${X} ${b} = {_}`, '', a * b, null, `${a} ${X} ${b % 10} = ${a * (b % 10)} and ${a} ${X} ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}. Add: ${fmtN(a * b)}.`); };
  const gEstMul = () => { const a = rl([21, 54], [21, 98], [45, 98]), b = rl([21, 54], [21, 98], [45, 98]); return Q(`Estimate ${a} ${X} ${b} by rounding each number to the nearest ten. {_}`, '', r10(a) * r10(b), null, `${r10(a)} ${X} ${r10(b)} = ${r10(a) * r10(b)}.`); };
  const gMulDec = () => {
    const t = ri(0, 2);
    if (t === 0) { const w = rl([2, 5], [2, 9], [4, 9]), D = rl([12, 49], [12, 99], [40, 99]); return Q(`${w} ${X} ${dstr(D, 1)} = {_}`, '', dstr(w * D, 1), null, `${w} ${X} ${D} = ${w * D}. One decimal place: ${dstr(w * D, 1)}.`, DEC); }
    if (t === 1) { const A = rl([2, 6], [2, 9], [4, 9]), B = rl([2, 6], [2, 9], [4, 9]); return Q(`${dstr(A, 1)} ${X} ${dstr(B, 1)} = {_}`, '', dstr(A * B, 2), null, `${A} ${X} ${B} = ${A * B}. Two decimal places in all: ${dstr(A * B, 2)}.`, DEC); }
    const A = rl([11, 49], [11, 99], [40, 99]), B = rl([2, 5], [2, 9], [4, 9]); return Q(`${dstr(A, 1)} ${X} ${dstr(B, 1)} = {_}`, '', dstr(A * B, 2), null, `${A} ${X} ${B} = ${A * B}. Two decimal places in all: ${dstr(A * B, 2)}.`, DEC);
  };
  const gDivDec = () => {
    const t = ri(0, 2);
    if (t === 0) { const d = rl([2, 5], [2, 9], [4, 9]), q = rl([11, 49], [11, 99], [40, 99]); return Q(`${dstr(q * d, 1)} ${DIV} ${d} = {_}`, '', dstr(q, 1), null, `${q * d} ${DIV} ${d} = ${q}, so ${dstr(q * d, 1)} ${DIV} ${d} = ${dstr(q, 1)}.`, DEC); }
    if (t === 1) { const opts = []; for (let w = 2; w <= 9; w++) for (const dv of [2, 4, 5, 8]) if ((w * 10) % dv === 0) opts.push([w, dv]); const [w, dv] = lpick(opts); return Q(`${w} ${DIV} ${dstr(dv, 1)} = {_}`, '', w * 10 / dv, null, `${w} ${DIV} ${dstr(dv, 1)} is the same as ${w * 10} ${DIV} ${dv} = ${w * 10 / dv}.`); }
    const b = rl([2, 4], [2, 6], [4, 9]), q = rl([2, 6], [2, 9], [4, 12]); return Q(`${dstr(b * q, 1)} ${DIV} ${dstr(b, 1)} = {_}`, '', q, null, `${b * q} ${DIV} ${b} = ${q}.`);
  };
  const gOrderOps = () => {
    /* Hard (MPA-44): two-digit numbers in the expression */
    const t = riU(0, 6), big = () => rl([2, 6], [2, 9], [5, 19]), small = () => rl([2, 5], [2, 9], [3, 9]); let e, a = big(), b = small(), c = small(), d = big();
    if (t === 0) e = `${a} + ${b} ${X} ${c}`;
    else if (t === 1) e = `(${a} + ${b}) ${X} ${c}`;
    else if (t === 2) { c = riU(1, Math.min(9, a * b - 1)); e = `${a} ${X} ${b} ${MINUS} ${c}`; }
    else if (t === 3) e = `${a} + ${b * c} ${DIV} ${c}`;
    else if (t === 4) { c = riU(1, a + b - 1 > 9 ? 9 : a + b - 1); e = `(${a + b} ${MINUS} ${c}) ${X} ${d}`; }
    else if (t === 5) e = `${a} ${X} (${b} + ${c})`;
    else { d = riU(1, Math.min(9, a + b * c)); e = `${a} + ${b} ${X} ${c} ${MINUS} ${d}`; }
    return Q(`${e} = {_}`, '', evalExpr(e), null, `Do the parentheses first, then ${X} and ${DIV}, then + and ${MINUS} from left to right.`);
  };
  const gExprMatch = () => {
    const a = rl([3, 6], [3, 9], [8, 25]), b = rl([2, 6], [2, 9], [4, 9]), c = rl([2, 5], [2, 6], [2, 6]), t = ri(0, 2);
    if (t === 0) { const ans = `(${a} + ${b}) ${X} ${c}`; return Q(`Which expression matches: add ${a} and ${b}, then multiply by ${c}?`, '', ans, [ans, `${a} + ${b} ${X} ${c}`, `${a} ${X} ${b} + ${c}`, `(${a} ${X} ${b}) ${X} ${c}`], `Parentheses show the addition is done first.`); }
    if (t === 1) { const ans = `${a} ${X} ${b} ${MINUS} ${c}`; return Q(`Which expression matches: multiply ${a} by ${b}, then subtract ${c}?`, '', ans, [ans, `${a} ${X} (${b} ${MINUS} ${c})`, `${a} ${MINUS} ${b} ${X} ${c}`, `(${a} ${MINUS} ${b}) ${X} ${c}`], `Multiply first, then subtract.`); }
    const aa = a + c, ans = `(${aa} ${MINUS} ${c}) ${X} ${b}`; return Q(`Which expression matches: subtract ${c} from ${aa}, then multiply by ${b}?`, '', ans, [ans, `${aa} ${MINUS} ${c} ${X} ${b}`, `(${aa} + ${c}) ${X} ${b}`, `${aa} ${X} ${b} ${MINUS} ${c}`], `Parentheses show the subtraction is done first.`);
  };
  const gPatRel = () => {
    if (rnd() < .6) { const a = L(ri(2, 5), ri(2, 5), riU(4, 9)), k = L(pick([2, 3, 4]), pick([2, 3, 4]), pick([3, 4, 5, 6])), A = [0, 1, 2, 3, 4].map(i => i * a), B = A.map(x => x * k); return Q(`Pattern A: ${A.join(', ')}<br>Pattern B: ${B.join(', ')}<br>Each number in B is {_} times the matching number in A.`, '', k, null, `${B[1]} ${DIV} ${A[1]} = ${k}.`); }
    const st = rl([1, 5], [1, 9], [8, 30]), step = rl([2, 5], [2, 9], [6, 15]), n = rl([5, 6], [5, 8], [7, 12]); return Q(`Start at ${st}. Rule: add ${step}. What is term number ${n}? {_}`, '', st + (n - 1) * step, null, `Term 1 is ${st}. Add ${step} a total of ${n - 1} times: ${st} + ${(n - 1) * step} = ${st + (n - 1) * step}.`);
  };
  const DENW = L => `The denominators name the size of the pieces, so they are not added or subtracted. Rename both fractions as ${L}ths first, then work with the numerators.`;
  const gFracAddUnlike = sub => () => {
    /* Easy: one denominator is a multiple of the other. Hard: neither is, so both fractions change */
    const pairs = [[[2, 4], [3, 6], [4, 8], [2, 6], [5, 10], [2, 8], [3, 9]], [[2, 3], [2, 4], [3, 6], [3, 4], [4, 6], [2, 5], [3, 5], [4, 8], [2, 6], [5, 10], [4, 5], [6, 8]], [[3, 4], [4, 6], [3, 5], [4, 5], [6, 8], [4, 10], [6, 9]]][MP.lv() - 1], [b, d] = pick(pairs), a = riU(1, b - 1), c = riU(1, d - 1), L = lcm(b, d);
    let n1 = a * (L / b), n2 = c * (L / d), sw = false;
    if (sub) { if (n1 === n2) return gFracAddUnlike(sub)(); if (n1 < n2) { return mis(Q(`${fr(c, d)} ${MINUS} ${fr(a, b)} = ?`, '', fs(n2 - n1, L), fracChoices(n2 - n1, L, [[c - a > 0 ? c - a : 1, Math.abs(d - b) || d]]), `Use a common denominator ${L}: ${n2}/${L} ${MINUS} ${n1}/${L} = ${n2 - n1}/${L}${fs(n2 - n1, L) !== `${n2 - n1}/${L}` ? ', which simplifies to ' + fs(n2 - n1, L) : ''}.`), c - a > 0 && d !== b ? [[fs(c - a, d - b), 'add-denominators', DENW(L)]] : []); } return mis(Q(`${fr(a, b)} ${MINUS} ${fr(c, d)} = ?`, '', fs(n1 - n2, L), fracChoices(n1 - n2, L, [[Math.max(1, a - c), Math.abs(b - d) || b]]), `Use a common denominator ${L}: ${n1}/${L} ${MINUS} ${n2}/${L} = ${n1 - n2}/${L}${fs(n1 - n2, L) !== `${n1 - n2}/${L}` ? ', which simplifies to ' + fs(n1 - n2, L) : ''}.`), a - c > 0 && b !== d ? [[fs(a - c, Math.abs(b - d)), 'add-denominators', DENW(L)]] : []); }
    return mis(Q(`${fr(a, b)} + ${fr(c, d)} = ?`, '', fs(n1 + n2, L), fracChoices(n1 + n2, L, [[a + c, b + d]]), `Use a common denominator ${L}: ${n1}/${L} + ${n2}/${L} = ${n1 + n2}/${L}${fs(n1 + n2, L) !== `${n1 + n2}/${L}` ? ', which is ' + fs(n1 + n2, L) : ''}.`), [[fs(a + c, b + d), 'add-denominators', DENW(L)]], true);
  };
  const gMixedUnlike = sub => () => {
    /* Hard (MPA-44): bigger wholes and denominators whose common denominator is not just their product (4 and 6 → 12) */
    const hard = MP.lv() === 3, [b, d] = pick(hard ? [[4, 6], [6, 8], [4, 10], [6, 9], [8, 12], [6, 10], [3, 4]] : [[2, 4], [3, 6], [4, 8], [2, 3], [3, 4], [5, 10], [4, 6]]), L = lcm(b, d), w1 = rl([2, 4], [2, 6], [5, 12]), w2 = riU(1, w1 - 1), a = riU(1, b - 1), c = riU(1, d - 1);
    const t1 = (w1 * L) + a * (L / b), t2 = (w2 * L) + c * (L / d);
    if (sub) { if (t1 <= t2) return gMixedUnlike(sub)(); return Q(`${w1} ${fr(a, b)} ${MINUS} ${w2} ${fr(c, d)} = ?`, '', fs(t1 - t2, L), fracChoices(t1 - t2, L, [[t1 - t2 + L, L]]), `Rename with denominator ${L}, subtract the wholes and the fractions (regroup if needed).`); }
    return Q(`${w1} ${fr(a, b)} + ${w2} ${fr(c, d)} = ?`, '', fs(t1 + t2, L), fracChoices(t1 + t2, L, [[t1 + t2 + L, L], [t1 + t2 - L, L]]), `Rename with denominator ${L}, add the wholes and the fractions. Simplify if you can.`);
  };
  const gFracMul = () => {
    const t = ri(0, 2);
    if (t === 0) { const b = rl([2, 4], [2, 6], [3, 8]), d = rl([2, 4], [2, 6], [3, 8]), a = riU(1, b - 1), c = riU(1, d - 1); return Q(`${fr(a, b)} ${X} ${fr(c, d)} = ?`, '', fs(a * c, b * d), fracChoices(a * c, b * d, [[a + c, b + d], [a * c, b + d]]), `Multiply the numerators and the denominators: ${a * c}/${b * d}${fs(a * c, b * d) !== `${a * c}/${b * d}` ? ', which simplifies to ' + fs(a * c, b * d) : ''}.`); }
    if (t === 1) { const w = rl([2, 5], [2, 8], [4, 12]), b = rl([2, 4], [2, 6], [3, 8]), a = riU(1, b - 1); return Q(`${w} ${X} ${fr(a, b)} = ?`, '', fs(w * a, b), fracChoices(w * a, b, [[a, w * b]]), `${w} ${X} ${a}/${b} = ${w * a}/${b}${fs(w * a, b) !== `${w * a}/${b}` ? ', which is ' + fs(w * a, b) : ''}.`); }
    const b = rl([2, 4], [2, 6], [3, 8]), d = rl([2, 4], [2, 6], [3, 8]), a = riU(1, b - 1); return Q(`What is ${fr(1, d)} of ${fr(a, b)}?`, '', fs(a, b * d), fracChoices(a, b * d, [[a * d, b]]), `"of" means multiply: ${a}/${b} ${X} 1/${d} = ${a}/${b * d}.`);
  };
  const gFracDiv = () => {
    if (rnd() < .5) { const d = rl([2, 5], [2, 8], [4, 10]), w = rl([2, 4], [2, 6], [3, 8]); return Q(`${fr(1, d)} ${DIV} ${w} = ?`, '', fs(1, d * w), fracChoices(1, d * w, [[w, d], [1, d + w]]), `Splitting 1/${d} into ${w} equal parts makes pieces of 1/${d * w}.`); }
    const d = rl([2, 5], [2, 8], [4, 10]), w = rl([2, 4], [2, 6], [3, 9]); return Q(`${w} ${DIV} ${fr(1, d)} = {_}`, '', w * d, null, `There are ${d} pieces of size 1/${d} in each whole, so ${w} ${X} ${d} = ${w * d}.`);
  };
  const gVolume = () => { const l = rl([2, 5], [2, 8], [5, 10]), w = rl([2, 4], [2, 6], [3, 8]), h = rl([2, 4], [2, 6], [3, 8]); return Q('Each cube is 1 cubic unit. Find the volume. {_} cubic units', prism(l, w, h), l * w * h, null, `Volume = length ${X} width ${X} height = ${l} ${X} ${w} ${X} ${h} = ${l * w * h}.`); };
  const gVolLayers = () => { const l = rl([2, 4], [2, 6], [4, 9]), w = rl([2, 4], [2, 5], [3, 7]), n = rl([2, 4], [2, 6], [3, 8]); return Q(`A box has a base of ${l} by ${w} cubes and is filled with ${n} layers. How many cubes fit? {_}`, '', l * w * n, null, `One layer has ${l} ${X} ${w} = ${l * w} cubes. ${n} layers: ${l * w * n}.`); };
  const gVolMissing = () => { const l = rl([2, 5], [2, 8], [4, 10]), w = rl([2, 4], [2, 6], [3, 8]), h = rl([2, 5], [2, 8], [4, 12]); return Q(`A prism has volume ${l * w * h} cubic units. Its length is ${l} and its width is ${w}. What is its height? {_}`, '', h, null, `${l} ${X} ${w} = ${l * w}. ${l * w * h} ${DIV} ${l * w} = ${h}.`); };
  const gPoints = () => { const set = new Set(), pts = []; while (pts.length < 4) { const x = riU(1, 6), y = riU(1, 6); if (!set.has(x + ',' + y) && ![...pts].some(p => p.x === x || p.y === y)) { set.add(x + ',' + y); pts.push({ x, y, n: 'ABCD'[pts.length] }); } } return pts; };
  const gCoordRead = () => {
    const pts = gPoints(), p = pick(pts), ans = `(${p.x}, ${p.y})`, pool = new Set([ans, `(${p.y}, ${p.x})`, `(${p.x}, ${p.x})`, `(${p.y}, ${p.y})`, `(${p.x + 1}, ${p.y})`, `(${p.x}, ${p.y + 1})`]);
    return Q(`What ordered pair names point ${p.n}?`, coordSvg(pts, 6), ans, shuf([...pool].slice(0, 4)), `Go across to x = ${p.x}, then up to y = ${p.y}: (${p.x}, ${p.y}).`);
  };
  const gCoordPlot = () => { const pts = gPoints(), p = pick(pts); return Q(`Which point is at (${p.x}, ${p.y})?`, coordSvg(pts, 6), p.n, ['A', 'B', 'C', 'D'], `Start at 0. Move ${p.x} across and ${p.y} up.`); };
  const gCoordDist = () => {
    const horiz = rnd() < .5, c = riU(1, 6); let a = rl([1, 5], [1, 5], [1, 3]), b = riU(a + 1, 6); const pts = horiz ? [{ x: a, y: c, n: 'A' }, { x: b, y: c, n: 'B' }] : [{ x: c, y: a, n: 'A' }, { x: c, y: b, n: 'B' }];
    return Q('How many units is it from point A to point B? {_}', coordSvg(pts, 6), b - a, null, `They are on the same ${horiz ? 'row' : 'column'}. ${b} ${MINUS} ${a} = ${b - a}.`);
  };
  const gCoordMove = () => {
    const x = ri(1, 4), y = ri(1, 4), r = riU(L(1, 1, 2), 6 - x), u = riU(L(1, 1, 2), 6 - y), ans = `(${x + r}, ${y + u})`;
    const pool = [ans]; [`(${x + u}, ${y + r})`, `(${x + r}, ${y})`, `(${x}, ${y + u})`, `(${x + r + 1}, ${y + u})`, `(${x + r}, ${y + u + 1})`, `(${y + u}, ${x + r})`].forEach(c => { if (!pool.includes(c) && pool.length < 4) pool.push(c); });
    return Q(`Start at (${x}, ${y}). Move ${r} right and ${u} up. Where are you now?`, '', ans, shuf(pool), `Right changes x: ${x} + ${r} = ${x + r}. Up changes y: ${y} + ${u} = ${y + u}.`);
  };
  const CLS = [['Every square is a rectangle.', 1], ['Every rectangle is a square.', 0], ['A rhombus has 4 sides of equal length.', 1], ['Every trapezoid has 2 pairs of parallel sides.', 0], ['A parallelogram has 2 pairs of parallel sides.', 1], ['A square is a rhombus.', 1], ['Every parallelogram is a rectangle.', 0], ['A triangle can have two right angles.', 0], ['A right triangle can be isosceles.', 1], ['A quadrilateral always has 4 sides.', 1], ['A rhombus always has 4 right angles.', 0], ['An equilateral triangle is also isosceles.', 1], ['A rectangle has 4 right angles.', 1], ['A pentagon has 6 sides.', 0]];
  const gClassTF = () => { const c = pick(CLS); return Q('True or false?', `<div class="big2" style="font-size:1.35rem;text-align:center">${c[0]}</div>`, c[1] ? 'true' : 'false', ['true', 'false'], c[1] ? 'This statement is true.' : 'This statement is false.'); };
  const gQuadBest = () => {
    const L = [['4 equal sides and 4 right angles', 'square'], ['4 right angles, and opposite sides equal, but not all sides equal', 'rectangle'], ['4 equal sides, but no right angles', 'rhombus'], ['exactly 1 pair of parallel sides', 'trapezoid'], ['opposite sides parallel and equal, no right angles, and not all sides equal', 'parallelogram']], c = pick(L);
    return Q(`Which name is the most exact for a quadrilateral with ${c[0]}?`, '', c[1], wChoices(c[1], ['square', 'rectangle', 'rhombus', 'trapezoid', 'parallelogram']), `A ${c[1]} fits this description best.`);
  };
  const gTriBoth = () => { const k = pick([['all 3 sides equal', 'equilateral'], ['exactly 2 sides equal', 'isosceles'], ['no sides equal', 'scalene']]); return Q(`A triangle has ${k[0]}. What is it called?`, '', k[1], ['equilateral', 'isosceles', 'scalene'], `${k[1]} triangles have ${k[0]}.`); };
  const gLinePlot5 = gLinePlot(LPL5);

  /* ---------- topic map ---------- */
  MP.GRADES.push({ id: '3', name: 'Grade 3', short: '3', color: '#a35f00', emoji: '🎯' }, { id: '4', name: 'Grade 4', short: '4', color: '#1972c1', emoji: '🧭' }, { id: '5', name: 'Grade 5', short: '5', color: '#c93066', emoji: '🏆' });

  /* Grade 3 — enVisionMath Common Core */
  /* ---------- MPA-50: standards gaps (3.NBT.A.3, 3.G.A.2, 3.OA.D.8, 4.MD.A.3) ---------- */
  /* 3.NBT.A.3: one-digit × multiple of 10. Easy: 2–5 × 10–50. Medium: 2–9 × 10–90. Hard: also the multiple of 10 first
     (70 × 6), a missing factor (6 × _ = 420), and products like 5 × 80 where the fact itself ends in 0. */
  const gMul10 = () => {
    const a = L(riU(2, 5), riU(2, 9), riU(3, 9)), t = L(riU(1, 5), riU(1, 9), riU(4, 9)), p = a * t * 10, k = L(0, ri(0, 1), riU(1, 3));
    const tip = `${a} ${X} ${t} = ${a * t}, so ${a} ${X} ${t} tens = ${a * t} tens = ${fmtN(p)}.`, dz = [[a * t, 'drop-zero', `${t * 10} is ${t} tens, so the answer is ${a * t} tens. Write the 0 for the tens.`]];
    if (k === 3) return mis(Q(`${a} ${X} {_} = ${fmtN(p)}`, '', t * 10, null, `${a} ${X} ${t} = ${a * t}, so ${a} ${X} ${t * 10} = ${fmtN(p)}.`), [[t, 'drop-zero', `${a} ${X} ${t} is only ${a * t}. You need ${fmtN(p)}, which is ${a * t} tens.`]]);
    const first = k === 2 || (k === 1 && rnd() < .5);
    return mis(Q(first ? `${t * 10} ${X} ${a} = {_}` : `${a} ${X} ${t * 10} = {_}`, '', p, null, tip), dz.concat(String(a * t).endsWith('0') ? [[p / 10, 'drop-zero', `${a} ${X} ${t} = ${a * t} already ends in 0. ${a * t} tens is ${fmtN(p)}: keep both zeros.`]] : []));
  };
  /* 3.G.A.2: partition shapes into parts with equal area and name each part as a unit fraction of the whole.
     Easy: halves, thirds, fourths. Medium: up to eighths. Hard: the whole's area is given (find each part's area), or the
     reverse (each part's area is given, find the whole's area). */
  const gEqualArea = () => {
    const n = L(pick([2, 3, 4]), pick([2, 3, 4, 6, 8]), pick([3, 4, 6, 8])), kind = n === 3 || n === 6 ? 'rect' : pick(['circle', 'rect']), v = fraction(n, 1, kind);
    if (MP.lv() === 3 && rnd() < .7) {
      const each = riU(2, 9), whole = n * each;
      if (rnd() < .5) return Q(`This shape has an area of ${whole} square units. It is split into ${n} parts with equal area. What is the area of each part? {_} square units`, v, each, null, `Equal parts share the area equally: ${whole} ${DIV} ${n} = ${each}. Each part is 1/${n} of the area.`);
      return mis(Q(`The shaded part is 1/${n} of the shape's area. The shaded part has an area of ${each} square units. What is the area of the whole shape? {_} square units`, v, whole, null, `The whole is ${n} equal parts: ${n} ${X} ${each} = ${whole}.`), [[each + n, 'mul-as-add', `There are ${n} equal parts of ${each} square units each, so multiply: ${n} ${X} ${each}.`]]);
    }
    const ans = `1/${n}`, pool = [ans, `2/${n}`, `1/${n + 1}`, `1/${n === 2 ? 3 : n - 1}`, `${n - 1}/${n}`].filter((x, i, a) => a.indexOf(x) === i && x !== '1/1');
    return hint(mis(Q(`The shape is split into ${n} parts with equal area. What fraction of the whole area is the shaded part?`, v, ans, shuf(pool.slice(0, 4)), `${n} equal parts, so each part is 1/${n} of the area.`), [[`${n - 1}/${n}`, 'unshaded-parts', `That names the white parts. One part is shaded: 1 of ${n}.`]], true), [
      hp(fraction(n, 0, kind), 'Cut the shape out along the lines. Are all the parts the same size? Count them.'), hp(fnl(n, 1), 'One part is one jump on a number line split into the same number of parts.'), hp('', '1 shaded part out of how many equal parts? 1/?')]);
  };
  /* 3.OA.D.8: two-step word problems with addition and subtraction (and at Hard, equal groups). Answers within 1,000. */
  const gTwoStep3 = () => {
    const n1 = pick(NAMES), th = pick(THINGS)[0], k = L(ri(0, 1), ri(0, 2), riU(1, 3));
    if (k === 0) { const a = L(riU(20, 60), riU(100, 400), 0), b = riU(10, Math.round(a / 2)), c = riU(10, Math.round(a / 2)); return Q(`${n1} has ${a} ${th}. ${n1} gets ${b} more, then gives away ${c}. How many ${th} does ${n1} have now? {_}`, '', a + b - c, null, `Step 1: ${a} + ${b} = ${a + b}. Step 2: ${a + b} ${MINUS} ${c} = ${a + b - c}.`); }
    if (k === 1) { const a = L(riU(20, 50), riU(120, 450), riU(250, 480)), b = riU(Math.round(a / 4), Math.round(a * .9)), n2 = pick(NAMES.filter(x => x !== n1)); return mis(Q(`${n1} has ${a} ${th}. ${n2} has ${b} more than ${n1}. How many ${th} do they have together? {_}`, '', 2 * a + b, null, `Step 1: ${n2} has ${a} + ${b} = ${a + b}. Step 2: ${a} + ${a + b} = ${2 * a + b}.`), [[a + b, 'one-step', `That is how many ${n2} has. The question asks for both of them together.`]]); }
    if (k === 2) { const a = L(0, riU(200, 600), riU(400, 900)), b = riU(50, Math.round(a / 3)), c = riU(50, Math.round(a / 3)); return mis(Q(`A store had ${a} ${th}. It sold ${b} in the morning and ${c} in the afternoon. How many ${th} are left? {_}`, '', a - b - c, null, `Step 1: ${b} + ${c} = ${b + c} sold. Step 2: ${a} ${MINUS} ${b + c} = ${a - b - c}.`), [[a - b, 'one-step', `Don't stop after one step: the store also sold ${c} in the afternoon.`]]); }
    const g = riU(3, 9), e = riU(4, 9), c = riU(5, g * e - 5); return mis(Q(`${n1} packs ${g} boxes with ${e} ${th} in each box. Then ${n1} gives ${c} ${th} away. How many ${th} are left? {_}`, '', g * e - c, null, `Step 1: ${g} ${X} ${e} = ${g * e}. Step 2: ${g * e} ${MINUS} ${c} = ${g * e - c}.`), [[g * e, 'one-step', `${g * e} is how many were packed. Now take away the ${c} given away.`]]);
  };
  /* 4.MD.A.3: area and perimeter formulas in real-world problems, including a missing side.
     Easy: perimeter or area of a labeled rectangle. Medium: real-world rectangles. Hard: missing length from the area or
     perimeter, and lengths up to 25. */
  const gAreaPerimW = () => {
    const l0 = L(riU(3, 9), riU(5, 15), riU(8, 25)), w0 = L(riU(2, 6), riU(3, 9), riU(4, 12)), l = Math.max(l0, w0 + 1), w = Math.min(l0, w0), place = pick(['garden', 'rug', 'playground', 'poster', 'patio', 'pool']), u = pick(['feet', 'meters', 'yards']), k = L(ri(0, 1), riU(0, 3), riU(2, 5));
    if (k === 0) return mis(Q('Find the perimeter. {_} units', rectLabeled(l, w), 2 * (l + w), null, `P = 2 ${X} l + 2 ${X} w = 2 ${X} ${l} + 2 ${X} ${w} = ${2 * (l + w)}.`), [[l * w, 'area-perimeter', 'Perimeter is the distance around: add the four sides. Area is the space inside.'], [l + w, 'half-perimeter', `${l} + ${w} is only two of the four sides.`]]);
    if (k === 1) return mis(Q('Find the area. {_} square units', rectLabeled(l, w), l * w, null, `A = l ${X} w = ${l} ${X} ${w} = ${l * w}.`), [[2 * (l + w), 'area-perimeter', 'Area is the space inside: multiply length by width. Adding the sides gives the perimeter.']]);
    if (k === 2) return mis(Q(`A ${place} is ${l} ${u} long and ${w} ${u} wide. How much fence goes all the way around it? {_} ${u}`, '', 2 * (l + w), null, `Fence around = perimeter: 2 ${X} ${l} + 2 ${X} ${w} = ${2 * (l + w)} ${u}.`), [[l * w, 'area-perimeter', 'Fence goes around the edge, so find the perimeter, not the area.']]);
    if (k === 3) return mis(Q(`A ${place} is ${l} ${u} long and ${w} ${u} wide. What is its area? {_} square ${u}`, '', l * w, null, `A = l ${X} w = ${l} ${X} ${w} = ${l * w} square ${u}.`), [[2 * (l + w), 'area-perimeter', 'Area is the space inside: multiply length by width.']]);
    if (k === 4) return mis(Q(`A rectangular ${place} has an area of ${l * w} square ${u}. It is ${l} ${u} long. How wide is it? {_} ${u}`, '', w, null, `A = l ${X} w, so ${l * w} = ${l} ${X} w. w = ${l * w} ${DIV} ${l} = ${w} ${u}.`), [[l * w - l, 'area-perimeter', `Area means length ${X} width, so divide: ${l * w} ${DIV} ${l}.`]]);
    return mis(Q(`A rectangular ${place} has a perimeter of ${2 * (l + w)} ${u}. It is ${l} ${u} long. How wide is it? {_} ${u}`, '', w, null, `P = 2 ${X} l + 2 ${X} w. ${2 * (l + w)} ${MINUS} 2 ${X} ${l} = ${2 * w}, and ${2 * w} ${DIV} 2 = ${w} ${u}.`), [[2 * (l + w) - l, 'half-perimeter', `The perimeter counts the length twice and the width twice. Take away 2 ${X} ${l}, then halve what is left.`], [2 * w, 'half-perimeter', `${2 * w} is both widths together. One width is half of that.`]]);
  };

  add('3', 'g3_1', 'Numeration', '🔢', '3.NBT.A.1', ['Read, write and compare numbers to 1,000 and beyond using place value.', 'To round, look at the digit to the right: 5 or more rounds up.'], () => '<div class="big">2,468 → 2,500<br><small>(nearest hundred)</small></div>', [G.gPV3, G.gCompareNum(100, 9999), G.gOrder3(), gRound([10, 100])]);
  add('3', 'g3_2', 'Number Sense: Addition and Subtraction', '🧠', '3.NBT.A.1–2', ['Round to estimate sums and differences.', 'Use mental math with tens and hundreds.'], () => '<div class="big">38 + 54 ≈ 40 + 50 = 90</div>', [gEst, G.gAdd3, G.gSub3, gRound([10, 100])]);
  add('3', 'g3_3', 'Using Place Value to Add and Subtract', '🏗️', '3.NBT.A.2, 3.OA.D.8', ['Add and subtract one place at a time, starting with the ones.', 'Regroup when a place has 10 or more, or too few to subtract. Some stories take two steps: solve one part, then use that answer.'], () => '<div class="big">365 + 278<br>= 643</div>', [gAddCarry(3, 999), gSubBorrow(3), gTwoStep3, gAddCarry(3, 999), gSubBorrow(3)]);
  add('3', 'g3_4', 'Meanings of Multiplication', '✖️', '3.OA.A.1, 3.OA.B.5', ['Multiplication is equal groups. 4 groups of 3 is 4 × 3 = 12.', 'An array shows rows and columns: 3 rows of 5.'], () => array(3, 4) + '<div class="big">3 × 4 = 12</div>', [gMulGroups, G.gArray, gMulGroups]);
  add('3', 'g3_5', 'Multiplication Facts: Use Patterns', '🔁', '3.OA.C.7, 3.OA.D.9', ['2s are doubles. 5s end in 0 or 5. 10s end in 0.', '9s: the tens digit is one less than the number you multiply by, and the digits add to 9.'], () => '<div class="seq big">9, 18, 27, 36, 45 …</div>', [gMulFact([2, 5, 9, 10, 1], true)]);
  add('3', 'g3_6', 'Multiplication Facts: Use Known Facts', '🧩', '3.OA.B.5, 3.OA.C.7, 3.NBT.A.3', ['Break a hard fact into easier known facts.', '6 × 7 = (6 × 5) + (6 × 2) = 30 + 12 = 42. Use facts for tens: 4 × 60 is 4 × 6 tens = 24 tens = 240.'], () => '<div class="big">6 × 7<br>= 30 + 12 = 42</div>', [gMulFact([3, 4, 6, 7, 8], true), gDistrib, gMul10, gMulFact([3, 4, 6, 7, 8], true)]);
  add('3', 'g3_7', 'Meanings of Division', '➗', '3.OA.A.2–4', ['Division shares things equally or finds how many groups.', '12 shared into 3 equal groups is 12 ÷ 3 = 4.'], () => objs('🍎', 12, 4) + '<div class="big">12 ÷ 3 = 4</div>', [gDivShare, gDivFact, gDivShare]);
  add('3', 'g3_8', 'Division Facts', '🔄', '3.OA.B.6, 3.OA.C.7', ['Think multiplication: for 54 ÷ 6, think 6 × ? = 54.', 'Fact families: 6 × 9 = 54, 9 × 6 = 54, 54 ÷ 6 = 9, 54 ÷ 9 = 6.'], () => '<div class="big">6 × 9 = 54<br>54 ÷ 6 = 9</div>', [gDivFact, gFactFamMul, gDivFact]);
  add('3', 'g3_9', 'Understanding Fractions', '🍕', '3.NF.A.1–2, 3.G.A.2', ['A fraction names equal parts of a whole: 3/4 means 3 of 4 equal parts.', 'A fraction is also a point on a number line between 0 and 1. Parts with equal area are each a unit fraction of the whole: 4 equal parts → each is 1/4.'], () => fraction(4, 3, 'circle') + '<div class="big">3/4</div>', [gFracVis([2, 3, 4, 6, 8]), gFracNL([2, 3, 4, 6, 8]), gEqualArea, gFracVis([2, 3, 4, 6, 8])]);
  add('3', 'g3_10', 'Fraction Comparison and Equivalence', '⚖️', '3.NF.A.3', ['With the same denominator, the bigger numerator is bigger.', 'Equivalent fractions name the same amount: 1/2 = 2/4.'], () => `<div class="two">${fraction(2, 1, 'rect')}${fraction(4, 2, 'rect')}</div><div class="big">1/2 = 2/4</div>`, [gFracCmp([2, 3, 4, 6, 8], true), gFracEq([2, 3, 4], [2, 3], true), gFracCmp([2, 3, 4, 6, 8], true)]);
  add('3', 'g3_11', 'Two-Dimensional Shapes and Their Attributes', '🔷', '3.G.A.1', ['Shapes have sides and angles. Quadrilaterals have 4 sides.', 'Parallel sides stay the same distance apart.'], () => shape('rhombus') + shape('trapezoid') + '<p>Both are quadrilaterals.</p>', [G.gShapes2, gQuadName, gParallel]);
  add('3', 'g3_12', 'Time', '⏰', '3.MD.A.1', ['Read a clock to the minute. Count by 5s, then by 1s.', 'Elapsed time is how much time passes from start to end.'], () => clock(4, 37) + '<p>4:37</p>', [gTimeMin, gElapsed, gElapsedMin]);
  add('3', 'g3_13', 'Perimeter', '🧵', '3.MD.D.8', ['Perimeter is the distance around a shape: add all the sides.', 'A rectangle has 2 lengths and 2 widths.'], () => rectLabeled(6, 3) + '<div class="big">6 + 3 + 6 + 3 = 18</div>', [gPerim, gPerimMissing, gPerim]);
  add('3', 'g3_14', 'Area', '🟦', '3.MD.C.5–7', ['Area is the number of square units that cover a shape.', 'Area of a rectangle = length × width.'], () => gridRect(5, 3) + '<div class="big">3 × 5 = 15 square units</div>', [gArea, gAreaMissing, gArea]);
  add('3', 'g3_15', 'Liquid Volume and Mass', '⚖️', '3.MD.A.2', ['Liquid volume: liters (L) and milliliters (mL). Mass: grams (g) and kilograms (kg).', 'Pick a small unit for small things and a big unit for big things.'], () => '<div class="big">1 L is a big bottle<br>1 g is a paper clip</div>', [gUnitLM, gWordLM, gUnitLM]);
  add('3', 'g3_16', 'Data', '📊', '3.MD.B.3–4', ['In a scaled graph each picture or step stands for more than 1.', 'Read the key or the scale first.'], () => barScaled([{ label: 'A', k: 3 }, { label: 'B', k: 5 }, { label: 'C', k: 2 }, { label: 'D', k: 4 }], 2) + '<p>Each step is 2.</p>', [gScaledPic, gScaledBar, G.gGraph('bar')]);

  /* Grade 4 */
  add('4', 'g4_1', 'Generalize Place Value Understanding', '🏗️', '4.NBT.A.1–3', ['Each place is 10 times the place to its right.', 'Read, compare and round numbers up to 1,000,000.'], () => '<div class="big">700 = 10 × 70</div>', [gPVBig(6), gTenTimes, gCompareBig, gRound([1000, 100])]);
  add('4', 'g4_2', 'Fluently Add and Subtract Multi-Digit Whole Numbers', '➕', '4.NBT.B.4', ['Line up the places and add or subtract from the right.', 'Regroup when you need to.'], () => '<div class="big">52,389 + 18,764<br>= 71,153</div>', [gAddBig(5), gSubBig(5), gAddBig(6), gSubBig(6)]);
  add('4', 'g4_3', 'Use Strategies and Properties to Multiply by 1-Digit Numbers', '✖️', '4.NBT.B.5, 4.OA.A.1', ['Use place value: 4 × 300 is 4 × 3 hundreds = 12 hundreds.', 'Break numbers apart: 6 × 47 = 6 × 40 + 6 × 7.'], () => '<div class="big">6 × 47 = 240 + 42 = 282</div>', [gMul1(2), gMul1(3), gMulMult10, gMul1(4)]);
  add('4', 'g4_4', 'Use Strategies and Properties to Multiply by 2-Digit Numbers', '🧮', '4.NBT.B.5', ['Multiply by tens and by ones, then add the partial products.', 'Estimate first to check your answer.'], () => '<div class="big">23 × 14<br>= 230 + 92 = 322</div>', [gMul2, gMulMult10, gMul2, gMulWord]);
  add('4', 'g4_5', 'Use Strategies and Properties to Divide by 1-Digit Numbers', '➗', '4.NBT.B.6', ['Divide the places one at a time. A remainder is what is left over.', 'Check: quotient × divisor + remainder = dividend.'], () => '<div class="big">47 ÷ 5 = 9 R 2</div>', [gDivQ(2, 9, 10, 99, 999), gDivQ(2, 9, 10, 150, 999), gDivWord]);
  add('4', 'g4_6', 'Use Operations with Whole Numbers to Solve Problems', '📖', '4.OA.A.2–3', ['Read, plan, solve, check. Some problems take 2 steps.', '“Times as many” means multiply.'], () => '<div class="big">3 packs of 12, give away 8<br>36 − 8 = 28</div>', [gTwoStep, gTimesMore, gMulWord]);
  add('4', 'g4_7', 'Factors and Multiples', '🔟', '4.OA.B.4', ['A factor divides a number evenly. A multiple is in its count-by list.', 'A prime has only 2 factors (1 and itself). A composite has more.'], () => '<div class="big">12 = 3 × 4<br>factors: 1, 2, 3, 4, 6, 12</div>', [gFactor, gMultiple, gPrime, gFactorPair]);
  add('4', 'g4_8', 'Extend Understanding of Fraction Equivalence and Ordering', '⚖️', '4.NF.A.1–2', ['Multiply top and bottom by the same number to make an equivalent fraction.', 'Compare using benchmarks like 1/2, or a common denominator.'], () => '<div class="big">2/3 = 4/6</div>', [gFracEq([2, 3, 4, 5, 6, 8, 10, 12], [2, 3, 4, 5], false), gFracCmp([2, 3, 4, 5, 6, 8, 10, 12], false), gFracOrder, gFracBench]);
  add('4', 'g4_9', 'Understand Addition and Subtraction of Fractions', '🍰', '4.NF.B.3', ['With the same denominator, add or subtract the numerators.', 'A fraction can be split into parts: 5/8 = 2/8 + 3/8.'], () => '<div class="big">2/8 + 3/8 = 5/8</div>', [gFracAddLike, gFracSubLike, gFracDecomp, gMixedAddLike, gMixedConv]);
  add('4', 'g4_10', 'Extend Multiplication Concepts to Fractions', '🥧', '4.NF.B.4', ['A fraction is a unit fraction repeated: 3/4 is 3 × 1/4.', 'Whole number × fraction: 5 × 2/3 = 10/3.'], () => '<div class="big">3 × 1/4 = 3/4</div>', [gFracTimesWhole, gFracWordMul, gFracTimesWhole]);
  add('4', 'g4_11', 'Represent and Interpret Data on Line Plots', '📈', '4.MD.B.4', ['A line plot shows data as X marks above a number line.', 'Count the X marks to answer questions.'], () => linePlot(LPL4, [1, 3, 2, 4, 1]), [gLinePlot(LPL4)]);
  add('4', 'g4_12', 'Understand and Compare Decimals', '🔢', '4.NF.C.5–7', ['Tenths and hundredths are fractions with denominators 10 and 100.', '0.3 = 3/10 and 0.45 = 45/100.'], () => '<div class="big">3/10 = 0.3<br>45/100 = 0.45</div>', [gDecFrac, gDecToFrac, gDecCompare([1, 2]), gDecPV4, gDecAddFr]);
  add('4', 'g4_13', 'Measurement: Find Equivalence in Units of Measure', '📏', '4.MD.A.1–3', ['Know how big units are: 1 foot = 12 inches, 1 meter = 100 centimeters.', 'To go from a big unit to a small unit, multiply. Rectangles: area A = l × w, perimeter P = 2 × l + 2 × w.'], () => '<div class="big">3 feet = 3 × 12 = 36 inches</div>', [gConvert(false), gAreaPerimW, gConvert(false), gAreaPerimW]);
  add('4', 'g4_14', 'Algebra: Generate and Analyze Patterns', '🔁', '4.OA.C.5', ['A pattern follows a rule such as “add 6” or “multiply by 2”.', 'Use the rule to find the next term.'], () => '<div class="seq big">3, 9, 15, 21, 27 …<br><small>add 6</small></div>', [gPatNext, gPatRule]);
  add('4', 'g4_15', 'Geometric Measurement: Understand Concepts of Angles and Angle Measurement', '📐', '4.MD.C.5–7', ['Angles are measured in degrees. A right angle is 90°.', 'Acute < 90°. Obtuse is between 90° and 180°. Angle measures add.'], () => angleSvg(60, { label: '60°' }) + angleSvg(120, { label: '120°' }), [gAngleType, gProtract, gAngleAdd, gAngleMissing]);
  add('4', 'g4_16', 'Lines, Angles, and Shapes', '🔺', '4.G.A.1–3', ['Parallel lines never meet. Perpendicular lines make right angles.', 'Classify triangles by their sides and angles. Some shapes have lines of symmetry.'], () => linesSvg('perpendicular'), [gLineType, gSegType, gTriSides, gTriAngles, gSym]);

  /* Grade 5 — enVisionMath Common Core */
  add('5', 'g5_1', 'Place Value', '🏗️', '5.NBT.A.1–4', ['Each place is 10 times the place to its right and 1/10 the place to its left.', 'Multiplying by 10, 100, 1,000 moves the decimal point right. Dividing moves it left.'], () => '<div class="big">3.4 × 100 = 340<br>45 ÷ 10 = 4.5</div>', [gPVDec, gPow10, gRoundDec, gOrderDec, gDecCompare([2, 3])]);
  add('5', 'g5_2', 'Adding and Subtracting Decimals', '➕', '5.NBT.B.7', ['Line up the decimal points, then add or subtract place by place.', 'Write zeros to fill empty places.'], () => '<div class="big">4.6 + 2.35 = 6.95</div>', [gAddDec(false), gAddDec(true), gAddDec(false), gAddDec(true)]);
  add('5', 'g5_3', 'Multiplying Whole Numbers', '✖️', '5.NBT.B.5', ['Multiply by each place of the bottom number, then add the partial products.', 'Estimate first to check that your answer makes sense.'], () => '<div class="big">214 × 32 = 6,848<br><small>check: 200 × 30 = 6,000</small></div>', [gMul3x2, gEstMul, gMul3x2]);
  add('5', 'g5_4', 'Dividing by 1-Digit Divisors', '➗', '5.NBT.B.6', ['Divide the places one at a time, left to right.', 'Check with multiplication: quotient × divisor + remainder.'], () => '<div class="big">1,284 ÷ 6 = 214</div>', [gDivQ(2, 9, 100, 999, 9999), gDivQ(2, 9, 100, 999, 9999)]);
  add('5', 'g5_5', 'Dividing by 2-Digit Divisors', '➗', '5.NBT.B.6', ['Estimate the quotient using compatible numbers.', 'Multiply the divisor by your estimate and subtract.'], () => '<div class="big">672 ÷ 21 = 32</div>', [gDivQ(11, 49, 12, 99, 9999), gDivQ(11, 49, 12, 99, 9999)]);
  add('5', 'g5_6', 'Multiplying Decimals', '✖️', '5.NBT.B.7', ['Multiply as if there were no decimal points.', 'Then count the decimal places in both factors to place the point.'], () => '<div class="big">0.3 × 0.4 = 0.12</div>', [gMulDec]);
  add('5', 'g5_7', 'Dividing Decimals', '➗', '5.NBT.B.7', ['Divide as with whole numbers and place the decimal point.', 'To divide by a decimal, multiply both numbers by 10 or 100.'], () => '<div class="big">7.2 ÷ 3 = 2.4</div>', [gDivDec]);
  add('5', 'g5_8', 'Numerical Expressions, Patterns, and Relationships', '🔣', '5.OA.A.1–2, 5.OA.B.3', ['Order of operations: parentheses, then × and ÷, then + and −.', 'Two patterns can be related: each term in one is a multiple of the matching term in the other.'], () => '<div class="big">3 + 4 × 2 = 11<br>(3 + 4) × 2 = 14</div>', [gOrderOps, gExprMatch, gPatRel, gOrderOps]);
  add('5', 'g5_9', 'Adding and Subtracting Fractions', '🍰', '5.NF.A.1–2', ['Rename fractions with a common denominator before adding or subtracting.', 'Simplify your answer when you can.'], () => '<div class="big">1/2 + 1/3<br>= 3/6 + 2/6 = 5/6</div>', [gFracAddUnlike(false), gFracAddUnlike(true), gFracAddUnlike(false)]);
  add('5', 'g5_10', 'Adding and Subtracting Mixed Numbers', '🥧', '5.NF.A.1–2', ['Add or subtract the wholes and the fractions. Rename if the denominators differ.', 'Regroup if the fraction part is too small to subtract.'], () => '<div class="big">2 1/2 + 1 1/3<br>= 3 5/6</div>', [gMixedUnlike(false), gMixedUnlike(true), gMixedUnlike(false)]);
  add('5', 'g5_11', 'Multiplying and Dividing Fractions and Mixed Numbers', '✖️', '5.NF.B.3–7', ['Multiply numerators and multiply denominators.', 'Dividing a unit fraction by a whole number makes smaller parts. Dividing a whole by a unit fraction counts the parts.'], () => '<div class="big">2/3 × 3/4 = 6/12 = 1/2</div>', [gFracMul, gFracDiv, gFracMul]);
  add('5', 'g5_12', 'Volume of Solids', '📦', '5.MD.C.3–5', ['Volume counts the unit cubes that fill a solid.', 'Volume = length × width × height.'], () => prism(4, 3, 2) + '<div class="big">4 × 3 × 2 = 24</div>', [gVolume, gVolLayers, gVolMissing]);
  add('5', 'g5_13', 'Units of Measure', '📏', '5.MD.A.1', ['Convert units by multiplying (big to small) or dividing (small to big).', 'Metric conversions use powers of 10.'], () => '<div class="big">2.5 m = 250 cm<br>3,000 g = 3 kg</div>', [gConvert(true)]);
  add('5', 'g5_14', 'Data', '📊', '5.MD.B.2', ['Line plots can show fractions. Count the X marks at each fraction.', 'Read scaled bars and pictures carefully.'], () => linePlot(LPL5, [2, 1, 3, 2, 1]), [gLinePlot5, gScaledBar, gLinePlot5, gScaledPic]);
  add('5', 'g5_15', 'Classifying Plane Figures', '🔷', '5.G.B.3–4', ['Shapes in a group share properties: every square is a rectangle and a rhombus.', 'Classify triangles by sides (equilateral, isosceles, scalene) and angles.'], () => shape('square') + shape('rhombus'), [gClassTF, gQuadBest, gTriBoth, gClassTF]);
  add('5', 'g5_16', 'Coordinate Geometry', '🗺️', '5.G.A.1–2', ['An ordered pair (x, y) names a point: go across x, then up y.', 'The x-axis runs left to right and the y-axis runs up.'], () => coordSvg([{ x: 3, y: 4, n: 'P' }], 6) + '<p>P is at (3, 4)</p>', [gCoordRead, gCoordPlot, gCoordDist, gCoordMove]);

  /* ---------- word problems for Grades 3-5 (MPA-49) ----------
     Built on the K-2 word-problem engine (MPA-48): short sentences a child can hear read aloud (q.say), a named child or a
     familiar place, misconception tags (MPA-43) and the W tag, so makeSet keeps slots 2, 5 and 8 of every 10 of a topic for
     stories (30% of each round, AC ≥ 20%). Easy is one step with friendly numbers; Medium is one step with the topic's full
     range or a second form (change unknown, compare); Hard adds two-step problems (q.sty '2step'). Division stories ask what
     to do with the remainder (q.sty 'rem'): one more group, only full groups, or what is left over. */
  const W = G.W, _lv = MP.lv;
  const MIS = MP.MIS;
  Object.assign(MIS, { 'rem-ignore': 'Ignores the remainder when an extra group is needed, or adds a group when only full groups count', 'rem-quotient': 'Gives the quotient when the question asks for what is left over' });
  const two = () => shuf(NAMES).slice(0, 2);
  /* read-aloud text: fractions as “3/8”, no blank, no trailing unit */
  const sayOf = t => String(t).replace(/<span class="fr"><b>([^<]*)<\/b><i>([^<]*)<\/i><\/span>/g, '$1/$2').replace(/<[^>]*>/g, ' ').replace(/\s*\{_\}.*$/, '').replace(/\$\s*$/, '').replace(/\s+/g, ' ').trim();
  /* keypad stories with decimals in the numbers or the answer get the decimal keypad (k: 'dec'), so the answer can be typed
     (found by the browser test, MPA-31: money and decimal stories had no decimal point key) */
  const SQ = (t, v, a, c, e, x) => Q(t, v, a, c, e, Object.assign({ say: sayOf(t) }, !c && (/\d\.\d/.test(String(t)) || /\./.test(String(a))) ? { k: 'dec' } : {}, x || {}));
  const m$ = c => (c / 100).toFixed(2);
  /* fraction as a child would write it: proper n/d, whole, or mixed w r/d (not reduced) */
  const fmix = (n, d) => n % d === 0 ? String(n / d) : n < d ? `${n}/${d}` : `${Math.floor(n / d)} ${n % d}/${d}`;
  const uniq = a => a.filter((x, i) => a.indexOf(x) === i);

  /* place-based add/subtract stories. nd: digits (3 within 1,000 for 3.NBT.A.2; 4-6 for 4.NBT.B.4).
     Easy: total or how many left. Medium: + how many more (compare) and change unknown. Hard: two-step (three periods,
     or two take-aways), and compare problems. */
  const BIGX = [
    { th: 'apples', p1: n => `The store sold ${n} apples in May.`, p2: n => `It sold ${n} apples in June.`, p3: n => `In July it sold ${n} fewer than in June.`, when: ['in May', 'in June'], has: n => `The store has ${n} apples.`, off: n => `It sells ${n} of them.`, off2: n => `Then it sells ${n} more.`, left: 'How many apples are left at the store?' },
    { th: 'eggs', p1: n => `The farm collected ${n} eggs in the first month.`, p2: n => `It collected ${n} eggs in the second month.`, p3: n => `In the third month it collected ${n} fewer than in the second month.`, when: ['in the first month', 'in the second month'], has: n => `The farm has ${n} eggs.`, off: n => `It ships ${n} eggs to stores.`, off2: n => `Then it ships ${n} more.`, left: 'How many eggs are still at the farm?' },
    { th: 'people', p1: n => `${n} people came to the park fair on Friday.`, p2: n => `${n} people came on Saturday.`, p3: n => `On Sunday ${n} fewer people came than on Saturday.`, when: ['on Friday', 'on Saturday'], has: n => `The park fair has ${n} tickets to sell.`, off: n => `It sells ${n} tickets on Friday.`, off2: n => `It sells ${n} more on Saturday.`, left: 'How many tickets are not sold yet?' },
    { th: 'points', p1: n => `The team scored ${n} points last season.`, p2: n => `It scored ${n} points this season.`, p3: n => `Next season it scores ${n} fewer than this season.`, when: ['last season', 'this season'], has: n => `The team needs ${n} points to win the cup.`, off: n => `It has scored ${n} so far.`, off2: n => `In the next game it scores ${n} more.`, left: 'How many more points does the team need?' },
    { th: 'cans', p1: n => `The class collected ${n} cans in the fall.`, p2: n => `The class collected ${n} cans in the spring.`, p3: n => `In the summer the class collected ${n} fewer than in the spring.`, when: ['in the fall', 'in the spring'], has: n => `The class has ${n} cans to recycle.`, off: n => `They recycle ${n} cans this week.`, off2: n => `Next week they recycle ${n} more.`, left: 'How many cans are left to recycle?' }
  ];
  const gBigStory = nd => W(() => {
    const D = nd === 3 ? 3 : L(4, 5, 6), lo = 10 ** (D - 1), hi = 10 ** D - 1, x = pick(BIGX), f = fmtN, k = L(pick([0, 1]), pick([0, 1, 2, 3]), pick([2, 4, 5]));
    const cap = Math.floor(hi * L(.6, .8, .95));
    if (k === 0) { const a = riU(lo, Math.floor(cap / 2)), b = riU(lo, cap - a); return mis(SQ(`${x.p1(f(a))} ${x.p2(f(b))} How many ${x.th} is that in all? {_}`, '', a + b, null, `${f(a)} + ${f(b)} = ${f(a + b)}.`), misAdd(a, b)); }
    if (k === 1) { const a = riU(Math.ceil(cap / 2), cap), b = riU(lo, a - Math.ceil(lo / 2)); return mis(SQ(`${x.has(f(a))} ${x.off(f(b))} ${x.left} {_}`, '', a - b, null, `${f(a)} ${MINUS} ${f(b)} = ${f(a - b)}.`), [[a + b, 'op-swap', 'Some are taken away, so there are fewer. Subtract.']].concat(misSub(a, b))); }
    if (k === 2) { const a = riU(Math.ceil(cap / 2), cap), b = riU(lo, a - Math.ceil(lo / 2)); return mis(SQ(`${x.p1(f(a))} ${x.p2(f(b))} How many more ${x.th} ${x.when[0]} than ${x.when[1]}? {_}`, '', a - b, null, `Compare by subtracting: ${f(a)} ${MINUS} ${f(b)} = ${f(a - b)}.`), [[a + b, 'op-swap', '“How many more” asks for the difference, so subtract.']].concat(misSub(a, b))); }
    if (k === 3) { const a = riU(lo, Math.floor(cap / 2)), b = riU(lo, cap - a); return mis(SQ(`${x.has(f(a + b))} ${x.off(f(a))} ${x.left} {_}`, '', b, null, `${f(a + b)} ${MINUS} ${f(a)} = ${f(b)}.`), misSub(a + b, a)); }
    if (k === 4) { const a = riU(Math.ceil(hi * .3), Math.floor(hi * .45)), b = riU(Math.ceil(hi * .3), Math.floor(hi * .45)), c = riU(Math.ceil(lo / 2), Math.floor(b / 3)); return mis(SQ(`${x.p1(f(a))} ${x.p2(f(b))} ${x.p3(f(c))} How many ${x.th} in all three? {_}`, '', a + 2 * b - c, null, `Step 1: ${f(b)} ${MINUS} ${f(c)} = ${f(b - c)}. Step 2: ${f(a)} + ${f(b)} + ${f(b - c)} = ${f(a + 2 * b - c)}.`, { sty: '2step' }), [[a + b, 'one-step', `${f(a + b)} is only the first two. Add the third one too: ${f(b)} ${MINUS} ${f(c)}.`], [a + b + c, 'op-swap', `The third one is ${f(c)} FEWER than the second, so it is ${f(b)} ${MINUS} ${f(c)}.`]]); }
    const a = riU(Math.ceil(hi * .6), hi), b = riU(lo, Math.floor(a * .4)), c = riU(lo, Math.floor(a * .4));
    return mis(SQ(`${x.has(f(a))} ${x.off(f(b))} ${x.off2(f(c))} ${x.left} {_}`, '', a - b - c, null, `Step 1: ${f(b)} + ${f(c)} = ${f(b + c)}. Step 2: ${f(a)} ${MINUS} ${f(b + c)} = ${f(a - b - c)}.`, { sty: '2step' }), [[a - b, 'one-step', `That is after the first one. Take away the ${f(c)} too.`]]);
  });
  /* 3.OA.A.3 equal groups, arrays and sharing stories (within 100). kind 'mul' or 'div'. Easy: up to 5 groups.
     Medium: up to 10. Hard: unknown group size or number of groups in a multiplication setting, and bigger facts. */
  const GRP = [['bags', 'marbles', 'bag'], ['boxes', 'crayons', 'box'], ['vases', 'flowers', 'vase'], ['plates', 'cookies', 'plate'], ['packs', 'stickers', 'pack'], ['jars', 'buttons', 'jar']];
  const gMulDiv3 = kind => W(() => {
    const [P] = two(), [cn, th, c1] = pick(GRP), g = riU(L(2, 3, 6), L(5, 9, 10)), e = riU(L(2, 3, 6), L(5, 9, 10)), n = g * e, k = kind === 'mul' ? L(0, pick([0, 1]), pick([1, 2])) : L(3, pick([3, 4]), pick([4, 5]));
    if (k === 0) return mis(SQ(`${P} has ${g} ${cn}. There are ${e} ${th} in each. How many ${th} does ${P} have in all? {_}`, _lv() === 1 ? objs(pick(EM), n, e) : '', n, null, `${g} groups of ${e}: ${g} ${X} ${e} = ${n}.`), [[g + e, 'mul-as-add', `There are ${g} groups with ${e} in each. Multiply: ${g} ${X} ${e}.`]]);
    if (k === 1) return mis(SQ(`${P} sets up chairs in ${g} rows with ${e} chairs in each row. How many chairs? {_}`, _lv() === 1 ? array(g, e) : '', n, null, `${g} rows of ${e}: ${g} ${X} ${e} = ${n}.`), [[g + e, 'mul-as-add', `An array has equal rows. Multiply the rows by the number in each row.`]]);
    if (k === 2) return mis(SQ(`${P} has ${n} ${th}. ${P} puts ${e} ${th} in each ${c1}. How many ${cn} does ${P} fill? {_}`, '', g, null, `${g} ${X} ${e} = ${n}, so ${n} ${DIV} ${e} = ${g}.`), [[n - e, 'op-swap', `Find how many groups of ${e} make ${n}: ${n} ${DIV} ${e}.`]]);
    if (k === 3) return mis(SQ(`${P} shares ${n} ${th} equally into ${g} ${cn}. How many ${th} go in each? {_}`, _lv() === 1 ? objs(pick(EM), n, e) : '', e, null, `${n} ${DIV} ${g} = ${e}. Check: ${g} ${X} ${e} = ${n}.`), [[n - g, 'op-swap', `Sharing equally means dividing: ${n} ${DIV} ${g}.`]]);
    if (k === 4) return mis(SQ(`${P} packs ${n} ${th} with ${e} in each ${c1}. How many ${cn} does ${P} need? {_}`, '', g, null, `How many groups of ${e} in ${n}? ${n} ${DIV} ${e} = ${g}.`), [[n * e, 'op-swap', 'You are finding how many groups, so divide.']]);
    return mis(SQ(`${P} puts ${n} ${th} into ${cn} with the same number in each. There are ${g} ${cn}. How many ${th} are in each? {_}`, '', e, null, `${g} ${X} ? = ${n}. ${n} ${DIV} ${g} = ${e}.`), [[n - g, 'op-swap', `${g} ${X} ? = ${n}: divide ${n} by ${g}.`]]);
  });
  /* 3.OA.D.8 two-step problems with all four operations and a letter for the unknown.
     Easy: one step (equal groups). Medium: two steps (× then −/+, − then ÷, + then ÷). Hard: two steps, or which equation with a
     letter finds the answer. */
  const gTwoStepL = W(() => {
    const [P, R] = two(), [cn, th] = pick(GRP), g = riU(L(2, 3, 4), L(5, 9, 9)), e = riU(L(2, 3, 4), L(5, 9, 9)), n = g * e, k = L(0, riU(1, 4), riU(1, 5));
    if (k === 0) return mis(SQ(`${P} buys ${g} ${cn} of ${th} with ${e} in each. How many ${th} does ${P} buy? {_}`, '', n, null, `${g} ${X} ${e} = ${n}.`), [[g + e, 'mul-as-add', `${g} groups of ${e}: multiply.`]]);
    if (k === 1) { const c = riU(2, n - 2); return mis(SQ(`${P} buys ${g} ${cn} of ${th} with ${e} in each. ${P} gives ${c} ${th} to ${R}. How many ${th} does ${P} have left? {_}`, '', n - c, null, `Step 1: ${g} ${X} ${e} = ${n}. Step 2: ${n} ${MINUS} ${c} = ${n - c}.`, { sty: '2step' }), [[n, 'one-step', `${n} is how many ${P} bought. ${P} also gives ${c} away.`], [g + e - c, 'mul-as-add', `First find how many in ${g} ${cn} of ${e}: multiply.`]]); }
    if (k === 2) { const c = riU(3, 30); return mis(SQ(`${P} has ${g} ${cn} with ${e} ${th} in each, and ${c} more ${th}. How many ${th} does ${P} have? {_}`, '', n + c, null, `Step 1: ${g} ${X} ${e} = ${n}. Step 2: ${n} + ${c} = ${n + c}.`, { sty: '2step' }), [[n, 'one-step', `Add the ${c} extra ${th} too.`], [g + e + c, 'mul-as-add', `${g} ${cn} with ${e} in each is ${g} ${X} ${e}.`]]); }
    if (k === 3) { const c = riU(2, 15); return mis(SQ(`${P} has ${n + c} ${th}. ${P} keeps ${c} and shares the rest equally among ${g} friends. How many ${th} does each friend get? {_}`, '', e, null, `Step 1: ${n + c} ${MINUS} ${c} = ${n}. Step 2: ${n} ${DIV} ${g} = ${e}.`, { sty: '2step' }), [[n, 'one-step', `${n} is how many are shared. Now share them among ${g} friends.`]]); }
    if (k === 4) { const a = riU(Math.ceil(n / 4), Math.floor(3 * n / 4)); return mis(SQ(`${P} picks ${a} ${th} and ${R} picks ${n - a}. They put them equally into ${g} ${cn}. How many ${th} go in each? {_}`, '', e, null, `Step 1: ${a} + ${n - a} = ${n}. Step 2: ${n} ${DIV} ${g} = ${e}.`, { sty: '2step' }), [[n, 'one-step', `${n} is how many they picked. Now put them into ${g} equal groups.`]]); }
    const c = riU(2, n - 2), ok = `${g} ${X} ${e} ${MINUS} ${c} = s`, w1 = `${g} + ${e} ${MINUS} ${c} = s`, w2 = `${g} ${X} ${e} + ${c} = s`, w3 = `${c} ${MINUS} ${g} ${X} ${e} = s`;
    return mis(SQ(`${P} buys ${g} ${cn} with ${e} ${th} in each and gives ${c} away. Let s be the number of ${th} ${P} has left. Which equation finds s?`, '', ok, shuf([ok, w1, w2, w3]), `First multiply to find how many ${P} buys (${g} ${X} ${e} = ${n}), then subtract the ${c} given away: s = ${n - c}.`, { sty: '2step' }),
      [[w1, 'mul-as-add', `${g} ${cn} with ${e} in each is ${g} ${X} ${e}, not ${g} + ${e}.`], [w2, 'op-swap', `${P} gives ${c} away, so subtract.`]]);
  });
  /* 3.NF.A.1, 3.NF.A.3 fraction stories. Easy: what fraction is eaten. Medium: what fraction is left, or compare with the same
     denominator. Hard: compare with the same numerator, or equivalent fractions (“the same amount”). */
  const FOOD = [['pizza', 'slices'], ['pan of lasagna', 'pieces'], ['cake', 'pieces'], ['sandwich', 'parts'], ['chocolate bar', 'pieces']];
  const gFracStory3 = W(() => {
    const [P, R] = two(), [fd, pc] = pick(FOOD), d = pick(L([2, 3, 4], [3, 4, 6, 8], [4, 6, 8])), k = L(0, pick([0, 1, 2]), pick([1, 3, 4]));
    if (k <= 1) {
      let n = riU(1, d - 1); if (2 * n === d && d > 2) n = n === 1 ? 2 : n - 1; const left = k === 1, ans = left ? `${d - n}/${d}` : `${n}/${d}`, flip = left ? `${n}/${d}` : `${d - n}/${d}`;
      const c = uniq([ans, flip, `${n}/${d - n}`, `${d}/${n}`, `${n + 1}/${d}`]).slice(0, 4);
      return mis(SQ(`A ${fd} is cut into ${d} equal ${pc}. ${P} eats ${n} of them. What fraction of the ${fd} ${left ? 'is left' : `does ${P} eat`}?`, _lv() === 1 ? fraction(d, n, d === 3 ? 'rect' : 'circle') : '', ans, shuf(c), `${d} equal ${pc}; ${left ? `${d - n} are left` : `${P} eats ${n}`}: ${ans}.`), [[flip, 'unshaded-parts', left ? `${n} were eaten. How many of the ${d} ${pc} are left?` : `${d - n} is how many are left. ${P} ate ${n}.`]], true);
    }
    if (k === 2) { const a = riU(1, d - 1); let b = riU(1, d - 1); if (a === b) b = a === d - 1 ? a - 1 : a + 1; const more = a > b ? P : R; return SQ(`${P} ate ${a}/${d} of a ${fd}. ${R} ate ${b}/${d} of the same size ${fd}. Who ate more?`, '', more, [P, R], `Same size pieces (${d}ths): ${Math.max(a, b)}/${d} is more than ${Math.min(a, b)}/${d}.`); }
    if (k === 3) { const n = riU(1, 2), [d1, d2] = shuf([3, 4, 6, 8]).slice(0, 2), win = d1 < d2 ? P : R, lose = win === P ? R : P; return mis(SQ(`${P} ran ${n}/${d1} of a mile. ${R} ran ${n}/${d2} of a mile. Who ran farther?`, '', win, [P, R], `Both ran ${n} part${n > 1 ? 's' : ''}. ${Math.min(d1, d2)}ths are bigger parts than ${Math.max(d1, d2)}ths, so ${n}/${Math.min(d1, d2)} is farther.`), [[lose, 'bigger-denominator', 'A bigger bottom number means the whole is cut into MORE pieces, so each piece is smaller.']]); }
    const [a, b] = pick([[1, 2], [1, 3], [1, 4], [2, 3], [3, 4]]), m = b === 4 ? 2 : pick([2, 2, 3].filter(x => b * x <= 8)), same = 'the same amount';
    return mis(SQ(`${P} ate ${a}/${b} of a ${fd}. ${R} ate ${a * m}/${b * m} of the same size ${fd}. Who ate more?`, '', same, [P, R, same], `${a}/${b} = ${a * m}/${b * m}: they are equivalent fractions, so they ate the same amount.`), [[R, 'bigger-denominator', `${a * m}/${b * m} has more pieces, but each piece is smaller. ${a}/${b} = ${a * m}/${b * m}.`]]);
  });
  /* 3.MD.A.1 time-interval stories. Easy: start + minutes within the hour. Medium: crossing the hour. Hard: how long (find the minutes),
     or a two-step afternoon (two activities in a row). */
  const ACT = ['reads', 'plays soccer', 'practices piano', 'paints', 'swims', 'builds with blocks'];
  const gElapsedStory = W(() => {
    const [P] = two(), act = pick(ACT), h = riU(1, 11), lv = _lv(), m = lv === 1 ? 5 * riU(0, 6) : lv === 2 ? 5 * riU(3, 11) : riU(0, 59);
    const dm = lv === 1 ? 5 * riU(1, Math.max(1, Math.floor((55 - m) / 5))) : lv === 2 ? 5 * riU(Math.max(1, Math.ceil((61 - m) / 5)), 15) : riU(20, 95), k = lv === 3 ? pick([1, 2]) : 0;
    const opts = (ans, base) => { const pool = new Set(); [5, -5, 10, -10, 60, -60, 15].forEach(d => pool.add(addMin(h, m, base + d))); pool.delete(ans); return shuf([ans, ...shuf([...pool]).slice(0, 3)]); };
    if (k === 0) { const ans = addMin(h, m, dm); return mis(SQ(`${P} starts at ${tstr(h, m)} and ${act} for ${dm} minutes. What time does ${P} stop?`, lv === 1 ? clock(h, m) : '', ans, opts(ans, dm), `Count on ${dm} minutes from ${tstr(h, m)}: ${ans}.`), [[addMin(h, m, dm - 60), 'hour-hand-next', 'The minutes went past 60, so it is the next hour.']]); }
    if (k === 1) return mis(SQ(`${P} starts at ${tstr(h, m)} and ${act} until ${addMin(h, m, dm)}. How many minutes is that? {_}`, '', dm, null, `From ${tstr(h, m)} count on to ${addMin(h, m, dm)}: ${dm} minutes.`), [[dm + 40, 'hour-hand-next', 'An hour has 60 minutes, not 100. Count to the next hour first, then on.']]);
    const d2 = riU(15, 45), ans = addMin(h, m, dm + d2);
    return mis(SQ(`${P} starts at ${tstr(h, m)}. ${P} ${act} for ${dm} minutes, then reads for ${d2} minutes. What time is it then?`, '', ans, opts(ans, dm + d2), `${dm} + ${d2} = ${dm + d2} minutes. ${tstr(h, m)} + ${dm + d2} minutes = ${ans}.`, { sty: '2step' }), [[addMin(h, m, dm), 'one-step', `That is when the first part ends. Add the ${d2} minutes too.`]], true);
  });
  /* 4.OA.A.3, 5.NBT.B.6 interpreting remainders. lv: 4 (1-digit divisors), 5 (1-digit divisors, bigger dividends) or 52 (2-digit divisors).
     Easy: no remainder. Medium and Hard: how many groups are needed (round up), how many full groups, or how many are left over. */
  const REM = [
    { up: (n, d, P) => `${P}'s school takes ${n} students on a trip. Each van holds ${d} students. How many vans are needed?`, full: (n, d, P) => `${P}'s coach puts ${n} students in teams of ${d}. How many full teams are there?`, left: (n, d, P) => `${P}'s coach puts ${n} students in teams of ${d}. How many students are not on a full team?` },
    { up: (n, d, P) => `${P} puts ${n} books on shelves. Each shelf holds ${d} books. How many shelves are needed for all the books?`, full: (n, d, P) => `${P} packs ${n} books in boxes of ${d}. How many boxes are full?`, left: (n, d, P) => `${P} packs ${n} books in boxes of ${d}. How many books are left over?` },
    { up: (n, d, P) => `${P}'s class bakes ${n} muffins. Each tray holds ${d}. How many trays are needed?`, full: (n, d, P) => `${P}'s class bakes ${n} muffins and puts ${d} in each bag to sell. How many full bags can they sell?`, left: (n, d, P) => `${P}'s class bakes ${n} muffins and puts ${d} in each bag. How many muffins are left over?` },
    { up: (n, d, P) => `${n} people come to ${P}'s park picnic. Each table seats ${d}. How many tables are needed?`, full: (n, d, P) => `${P}'s store has ${n} eggs and packs them in cartons of ${d}. How many full cartons are there?`, left: (n, d, P) => `${P}'s store has ${n} eggs and packs them in cartons of ${d}. How many eggs are left over?` }
  ];
  const gRemStory = lv => W(() => {
    const big = lv === 52, d = big ? riU(L(11, 12, 15), L(15, 25, 49)) : riU(L(2, 3, 4), 9), q = big ? riU(L(3, 5, 8), L(9, 30, 60)) : lv === 5 ? riU(L(12, 40, 100), L(30, 150, 999)) : riU(L(4, 10, 25), L(12, 60, 150)), x = pick(REM), f = fmtN, [P] = two();
    if (_lv() === 1) { const n = q * d; return mis(SQ(x.full(f(n), d, P) + ' {_}', '', q, null, `${f(n)} ${DIV} ${d} = ${q}. Nothing is left over.`, { sty: 'rem' }), [[n - d, 'op-swap', 'Find how many groups: divide.']]); }
    const r = riU(1, d - 1), n = q * d + r, k = pick(['up', 'up', 'full', 'left']);
    if (k === 'up') return mis(SQ(x.up(f(n), d, P) + ' {_}', '', q + 1, null, `${f(n)} ${DIV} ${d} = ${q} R ${r}. ${q} are full and ${r} still need a place, so ${q + 1}.`, { sty: 'rem' }), [[q, 'rem-ignore', `${q} is not enough: ${r} would have no place. You need one more.`], [r, 'rem-quotient', `${r} is the remainder. The question asks how many are needed.`]]);
    if (k === 'full') return mis(SQ(x.full(f(n), d, P) + ' {_}', '', q, null, `${f(n)} ${DIV} ${d} = ${q} R ${r}. Only ${q} are full.`, { sty: 'rem' }), [[q + 1, 'rem-ignore', `The last one has only ${r}, so it is not full.`], [r, 'rem-quotient', `${r} is how many are left over, not how many are full.`]]);
    return mis(SQ(x.left(f(n), d, P) + ' {_}', '', r, null, `${f(n)} ${DIV} ${d} = ${q} R ${r}. ${r} are left over.`, { sty: 'rem' }), [[q, 'rem-quotient', `${q} is how many full groups. The question asks what is left over: the remainder.`]]);
  });
  /* 4.NF.B.3d fraction stories with like denominators. Easy: add, total under 1. Medium: add or subtract. Hard: two steps, or a total
     over 1 (as a mixed number). */
  const gFracStory4 = W(() => {
    const [P, R] = two(), d = pick(L([4, 5, 6, 8], [4, 5, 6, 8], [8, 10, 12])), k = L(0, pick([0, 1]), pick([1, 2, 3]));
    const chs = (ans, n, bad) => shuf(uniq([ans, bad, fmix(n + 1, d), fmix(Math.max(1, n - 1), d), fmix(n + 2, d)]).slice(0, 4));
    if (k === 0 || k === 3) { const over = k === 3, a = over ? riU(Math.ceil(d / 2), d - 1) : riU(1, d - 2), b = over ? riU(d - a + 1, d - 1) : riU(1, d - 1 - a), s = a + b, ans = fmix(s, d), bad = `${s}/${2 * d}`;
      return mis(SQ(`${P} walks ${fr(a, d)} mile to school and ${fr(b, d)} mile to the park. How far does ${P} walk in all?`, '', ans, chs(ans, s, bad), `${a}/${d} + ${b}/${d} = ${s}/${d}${s >= d ? ` = ${ans}` : ''} mile.`), [[bad, 'add-denominators', `Both are ${d}ths. Add the numerators and keep ${d}ths.`]], true); }
    if (k === 1) { const a = riU(3, d - 1), b = riU(1, a - 1), ans = fmix(a - b, d); return mis(SQ(`${P} has ${fr(a, d)} of a pizza. ${P} gives ${fr(b, d)} of the pizza to ${R}. How much of the pizza does ${P} have left?`, '', ans, chs(ans, a - b, fmix(a + b, d)), `${a}/${d} ${MINUS} ${b}/${d} = ${a - b}/${d}.`), [[fmix(a + b, d), 'op-swap', `${P} gives some away, so subtract.`]], true); }
    const a = riU(Math.ceil(d / 2), d - 1), b = riU(1, d - 1), c = riU(1, Math.min(d - 1, a + b - 1)), s = a + b - c, ans = fmix(s, d);
    return mis(SQ(`A jug has ${fr(a, d)} liter of juice. ${P} adds ${fr(b, d)} liter. Then ${R} drinks ${fr(c, d)} liter. How much juice is in the jug now?`, '', ans, chs(ans, s, fmix(a + b, d)), `Step 1: ${a}/${d} + ${b}/${d} = ${a + b}/${d}. Step 2: ${a + b}/${d} ${MINUS} ${c}/${d} = ${s}/${d}${s >= d ? ` = ${ans}` : ''} liter.`, { sty: '2step' }), [[fmix(a + b, d), 'one-step', `That is before ${R} drinks. Subtract ${c}/${d} too.`]], true);
  });
  /* 4.NF.B.4c whole number × fraction stories. Easy: unit fraction. Medium: non-unit. Hard: two steps (and some more). */
  const gFracMulStory = W(() => {
    const [P] = two(), d = pick(L([2, 3, 4], [3, 4, 5, 6, 8], [4, 5, 6, 8, 10])), n = _lv() === 1 ? 1 : riU(2, d - 1), k = riU(L(2, 3, 5), L(5, 8, 12));
    const ctx = pick([['Each lap around the track is', 'mile', `${P} runs ${k} laps.`, 'miles', `does ${P} run`], ['Each bow uses', 'yard of ribbon', `${P} makes ${k} bows.`, 'yards of ribbon', `does ${P} use`], ['Each glass holds', 'liter of milk', `${P} pours ${k} glasses.`, 'liters of milk', `does ${P} pour`]]);
    if (_lv() === 3 && rnd() < .5) { const e = riU(1, d - 1); return mis(SQ(`${ctx[0]} ${fr(n, d)} ${ctx[1]}. ${ctx[2]} Then ${P} needs ${fr(e, d)} more. How many ${ctx[3]} is that in all? ${fr('{_}', d)}`, '', k * n + e, null, `Step 1: ${k} ${X} ${n}/${d} = ${k * n}/${d}. Step 2: ${k * n}/${d} + ${e}/${d} = ${k * n + e}/${d}.`, { sty: '2step' }), [[k * n, 'one-step', `Add the ${e}/${d} more too.`], [k + n + e, 'mul-as-add', `${k} groups of ${n}/${d} is ${k} ${X} ${n}.`]]); }
    return mis(SQ(`${ctx[0]} ${fr(n, d)} ${ctx[1]}. ${ctx[2]} How many ${ctx[3]} ${ctx[4]}? ${fr('{_}', d)}`, '', k * n, null, `${k} ${X} ${n}/${d} = ${k * n}/${d}.`), [[k + n, 'mul-as-add', `${k} groups of ${n}/${d}: multiply ${k} ${X} ${n}.`]]);
  });
  /* 4.MD.A.2 money and decimal stories. Easy: add two prices. Medium: change, or compare decimals. Hard: two steps (several of one item and
     one more item, or change from a $20 bill). */
  const ITEMS = [['a book', 'book'], ['a toy car', 'toy car'], ['a kite', 'kite'], ['a puzzle', 'puzzle'], ['a ball', 'ball'], ['a notebook', 'notebook']];
  const gMoneyStory4 = W(() => {
    const [P, R] = two(), [i1, i2] = shuf(ITEMS).slice(0, 2), k = L(0, pick([1, 2]), pick([3, 4]));
    if (k === 0) { const a = 5 * riU(20, 99), b = 5 * riU(20, 99); return SQ(`${P} buys ${i1[0]} for $${m$(a)} and ${i2[0]} for $${m$(b)}. How much does ${P} spend? \${_}`, '', dstr(a + b, 2), null, `$${m$(a)} + $${m$(b)} = $${m$(a + b)}. Line up the decimal points.`); }
    if (k === 1) { const bill = pick([500, 1000, 2000]), c = 5 * riU(Math.ceil(bill * .04), bill / 5 - 6); return mis(SQ(`${P} buys ${i1[0]} for $${m$(c)} and pays with a $${bill / 100} bill. How much change does ${P} get? \${_}`, '', dstr(bill - c, 2), null, `$${m$(bill)} ${MINUS} $${m$(c)} = $${m$(bill - c)}.`), [[dstr(bill + c, 2), 'op-swap', 'Change is what is left after paying, so subtract.']]); }
    if (k === 2) { let t = riU(2, 9), h = riU(11, 99); if (h % 10 === 0 || h === t * 10) h += 1; const win = t * 10 > h ? P : R; return mis(SQ(`${P}'s ribbon is ${dstr(t, 1)} meter long. ${R}'s ribbon is ${dstr(h, 2)} meter long. Whose ribbon is longer?`, '', win, [P, R], `${dstr(t, 1)} = ${dstr(t * 10, 2)}. Compare ${dstr(t * 10, 2)} and ${dstr(h, 2)}: ${win}'s is longer.`), win === P ? [[R, 'longer-decimal', `${dstr(t, 1)} is ${t * 10} hundredths. More digits does not mean bigger.`]] : []); }
    const n = riU(2, 4), p = 5 * riU(30, 150), e = 5 * riU(20, 99), tot = n * p + e;
    if (k === 3) return mis(SQ(`${P} buys ${n} ${i1[1]}s for $${m$(p)} each and ${i2[0]} for $${m$(e)}. How much does ${P} spend in all? \${_}`, '', dstr(tot, 2), null, `Step 1: ${n} ${X} $${m$(p)} = $${m$(n * p)}. Step 2: $${m$(n * p)} + $${m$(e)} = $${m$(tot)}.`, { sty: '2step' }), [[dstr(p + e, 2), 'one-step', `${P} buys ${n} ${i1[1]}s, so multiply the price by ${n} first.`]]);
    const q = 5 * riU(30, Math.floor(1900 / n / 5)), tt = n * q;
    return mis(SQ(`${P} buys ${n} ${i1[1]}s for $${m$(q)} each and pays with a $20 bill. How much change does ${P} get? \${_}`, '', dstr(2000 - tt, 2), null, `Step 1: ${n} ${X} $${m$(q)} = $${m$(tt)}. Step 2: $20.00 ${MINUS} $${m$(tt)} = $${m$(2000 - tt)}.`, { sty: '2step' }), [[dstr(2000 - q, 2), 'one-step', `${P} buys ${n} of them: ${n} ${X} $${m$(q)} first.`], [dstr(tt, 2), 'one-step', `That is what ${P} spends. The change is $20 minus that.`]]);
  });
  /* measurement conversion stories. dec = false: 4.MD.A.1–2 (convert, then subtract). dec = true: 5.MD.A.1 multi-step with
     decimals (km and m, m and cm, L and mL, kg and g). Easy: one conversion. Medium: convert then subtract. Hard: convert, then two steps. */
  const CVS = [['feet', 'inches', 12, 'rope', 'foot'], ['yards', 'feet', 3, 'ribbon', 'yard'], ['meters', 'centimeters', 100, 'ribbon', 'meter'], ['liters', 'milliliters', 1000, 'water', 'liter'], ['kilograms', 'grams', 1000, 'flour', 'kilogram'], ['pounds', 'ounces', 16, 'rice', 'pound']];
  const DECCV = [['kilometers', 'meters', 1000, 'run'], ['meters', 'centimeters', 100, 'ribbon'], ['liters', 'milliliters', 1000, 'water'], ['kilograms', 'grams', 1000, 'flour']];
  const gConvStory = dec => W(() => {
    const [P] = two(), k = L(0, 1, pick([1, 2])), f = fmtN;
    if (!dec) {
      const [big, sm, r, obj, one] = pick(CVS), n = riU(L(2, 3, 4), L(5, 9, 12)), tot = n * r;
      if (k === 0) return mis(SQ(`${P} has ${n} ${big} of ${obj}. How many ${sm} of ${obj} is that? {_} ${sm}`, '', tot, null, `1 ${one} = ${r} ${sm}, so ${n} ${X} ${r} = ${f(tot)}.`), [[n + r, 'mul-as-add', `Each of the ${n} ${big} is ${r} ${sm}: multiply.`], [n * 10, 'drop-zero', `1 ${one} is ${r} ${sm}, not 10.`]]);
      const u = riU(2, Math.floor(tot * .6));
      if (k === 1) return mis(SQ(`${P} has ${n} ${big} of ${obj}. ${P} uses ${f(u)} ${sm}. How many ${sm} are left? {_} ${sm}`, '', tot - u, null, `Step 1: ${n} ${big} = ${f(tot)} ${sm}. Step 2: ${f(tot)} ${MINUS} ${f(u)} = ${f(tot - u)}.`, { sty: '2step' }), [[tot, 'one-step', `${f(tot)} is the whole amount. Take away the ${f(u)} used.`]]);
      const u2 = riU(2, Math.max(2, Math.floor(tot * .3)));
      return mis(SQ(`${P} has ${n} ${big} of ${obj}. ${P} uses ${f(u)} ${sm}, then ${f(u2)} ${sm} more. How many ${sm} are left? {_} ${sm}`, '', tot - u - u2, null, `${n} ${big} = ${f(tot)} ${sm}. ${f(tot)} ${MINUS} ${f(u)} ${MINUS} ${f(u2)} = ${f(tot - u - u2)}.`, { sty: '2step' }), [[tot - u, 'one-step', `Take away the ${f(u2)} ${sm} too.`]]);
    }
    const [big, sm, r, obj] = pick(DECCV), A = riU(L(11, 12, 21), L(49, 95, 99)), whole = A * r / 10;
    if (k === 0) return mis(SQ(obj === 'run' ? `${P} runs ${dstr(A, 1)} ${big}. How many ${sm} is that? {_} ${sm}` : `${P} has ${dstr(A, 1)} ${big} of ${obj}. How many ${sm} is that? {_} ${sm}`, '', whole, null, `${dstr(A, 1)} ${X} ${f(r)} = ${f(whole)}.`), [[A * r / 100, 'drop-zero', `Multiply by ${f(r)}: move the decimal point ${String(r).length - 1} places to the right.`]]);
    const u = riU(Math.ceil(whole * .1), Math.floor(whole * .4)), u2 = riU(Math.ceil(whole * .05), Math.floor(whole * .3));
    if (k === 1) return mis(SQ(obj === 'run' ? `${P} wants to run ${dstr(A, 1)} ${big}. ${P} has run ${f(u)} ${sm}. How many more ${sm} does ${P} need to run? {_} ${sm}` : `${P} has ${dstr(A, 1)} ${big} of ${obj}. ${P} uses ${f(u)} ${sm}. How many ${sm} are left? {_} ${sm}`, '', whole - u, null, `${dstr(A, 1)} ${big} = ${f(whole)} ${sm}. ${f(whole)} ${MINUS} ${f(u)} = ${f(whole - u)}.`, { sty: '2step' }), [[whole, 'one-step', `${f(whole)} is the whole amount. Take away the ${f(u)} ${sm}.`]]);
    return mis(SQ(obj === 'run' ? `${P} wants to run ${dstr(A, 1)} ${big} this week. ${P} runs ${f(u)} ${sm} on Monday and ${f(u2)} ${sm} on Tuesday. How many more ${sm} does ${P} need to run? {_} ${sm}` : `${P} has ${dstr(A, 1)} ${big} of ${obj}. ${P} uses ${f(u)} ${sm}, then ${f(u2)} ${sm}. How many ${sm} are left? {_} ${sm}`, '', whole - u - u2, null, `${dstr(A, 1)} ${big} = ${f(whole)} ${sm}. ${f(whole)} ${MINUS} ${f(u)} ${MINUS} ${f(u2)} = ${f(whole - u - u2)}.`, { sty: '2step' }), [[whole - u, 'one-step', 'Take away both amounts.']]);
  });
  /* whole-number multiplication stories. gr = 4: up to 4 digits × 1 digit (4.NBT.B.5). gr = 5: 3-digit × 2-digit (5.NBT.B.5).
     Hard: two steps (some are sold). */
  const gMulStory = gr => W(() => {
    const [P] = two(), x = pick([['boxes', 'pencils'], ['crates', 'apples'], ['bags', 'beads'], ['packs', 'cards'], ['cartons', 'markers']]), f = fmtN;
    const a = gr === 4 ? riU(L(12, 100, 1000), L(99, 999, 4999)) : riU(L(100, 120, 250), L(399, 699, 999)), b = gr === 4 ? riU(L(2, 3, 6), 9) : riU(L(11, 12, 21), L(29, 59, 99)), p = a * b;
    if (_lv() === 3 && rnd() < .5) { const c = riU(Math.ceil(p * .05), Math.floor(p * .3)); return mis(SQ(`A store gets ${b} ${x[0]} with ${f(a)} ${x[1]} in each. It sells ${f(c)} ${x[1]}. How many ${x[1]} are left? {_}`, '', p - c, null, `Step 1: ${b} ${X} ${f(a)} = ${f(p)}. Step 2: ${f(p)} ${MINUS} ${f(c)} = ${f(p - c)}.`, { sty: '2step' }), [[p, 'one-step', `${f(p)} is how many the store got. Take away the ${f(c)} sold.`]]); }
    return mis(SQ(`${P}'s school orders ${b} ${x[0]} with ${f(a)} ${x[1]} in each. How many ${x[1]} is that? {_}`, '', p, null, `${b} ${X} ${f(a)} = ${f(p)}.`), [[a + b, 'mul-as-add', `${b} groups of ${f(a)}: multiply.`]]);
  });
  /* 5.NBT.B.7 decimal stories. op 'as' add/subtract, 'mul', 'div'. Easy: tenths. Medium: hundredths. Hard: two steps. */
  const gDecStory = op => W(() => {
    const [P, R] = two(), k = L(0, 1, pick([1, 2]));
    if (op === 'as') {
      const pa = L(1, riU(1, 2), 2), pb = L(1, riU(1, 2), riU(1, 2)), Pm = Math.max(pa, pb), A = pa === 1 ? riU(L(11, 11, 21), L(99, 99, 199)) : riU(L(101, 101, 201), L(999, 999, 1999)), B = pb === 1 ? riU(L(11, 11, 21), L(99, 99, 199)) : riU(L(101, 101, 201), L(999, 999, 1999)), a = A * 10 ** (Pm - pa), b = B * 10 ** (Pm - pb);
      const align = pa !== pb ? [[dstr(A + B, Pm), 'decimal-align', 'Line up the decimal points, not the last digits. Write zeros to fill empty places.']] : [];
      if (k === 0 || (k === 1 && rnd() < .5)) return mis(SQ(`${P} rides a bike ${dstr(A, pa)} km on Monday and ${dstr(B, pb)} km on Tuesday. How far does ${P} ride in all? {_} km`, '', dstr(a + b, Pm), null, `${dstr(a, Pm)} + ${dstr(b, Pm)} = ${dstr(a + b, Pm)} km.`), align);
      if (k === 1) { if (a === b) return gDecStory(op)(); const [hi, lo] = a > b ? [a, b] : [b, a]; return mis(SQ(`${P}'s ribbon is ${dstr(hi, Pm)} m long. ${R}'s ribbon is ${dstr(lo, Pm)} m long. How much longer is ${P}'s ribbon? {_} m`, '', dstr(hi - lo, Pm), null, `${dstr(hi, Pm)} ${MINUS} ${dstr(lo, Pm)} = ${dstr(hi - lo, Pm)} m.`), [[dstr(hi + lo, Pm), 'op-swap', '“How much longer” asks for the difference, so subtract.']]); }
      const c = riU(Math.max(1, Math.ceil(b * .1)), Math.max(1, Math.floor(b * .6))); return mis(SQ(`${P} rides a bike ${dstr(a, Pm)} km on Monday and ${dstr(b, Pm)} km on Tuesday. On Wednesday ${P} rides ${dstr(c, Pm)} km less than on Tuesday. How far does ${P} ride in the three days? {_} km`, '', dstr(a + 2 * b - c, Pm), null, `Wednesday: ${dstr(b, Pm)} ${MINUS} ${dstr(c, Pm)} = ${dstr(b - c, Pm)}. All three: ${dstr(a, Pm)} + ${dstr(b, Pm)} + ${dstr(b - c, Pm)} = ${dstr(a + 2 * b - c, Pm)} km.`, { sty: '2step' }), [[dstr(a + b, Pm), 'one-step', 'That is only Monday and Tuesday. Add Wednesday too.']]);
    }
    if (op === 'mul') {
      if (k === 0) { const w = riU(2, 9), c = riU(11, 99); return mis(SQ(`Notebooks cost $${m$(c * 10)} each. ${P} buys ${w} notebooks. How much does ${P} pay? \${_}`, '', dstr(w * c, 1), null, `${w} ${X} $${m$(c * 10)} = $${m$(w * c * 10)}.`), [[dstr(w + c, 1), 'mul-as-add', `${w} notebooks at the same price: multiply.`]]); }
      if (k === 1) { const A = riU(11, 99), B = riU(2, 9); return mis(SQ(`A board is ${dstr(A, 1)} m long. ${P} paints ${dstr(B, 1)} of it. How many meters does ${P} paint? {_} m`, '', dstr(A * B, 2), null, `${dstr(A, 1)} ${X} ${dstr(B, 1)}: ${A} ${X} ${B} = ${A * B}, with two decimal places: ${dstr(A * B, 2)} m.`), [[dstr(A * B, 1), 'decimal-align', 'Count the decimal places in both numbers: 1 + 1 = 2.']]); }
      const n = riU(3, 6), p = 5 * riU(30, 99), e = 5 * riU(30, 99), tot = n * p + e; return mis(SQ(`${P} buys ${n} notebooks at $${m$(p)} each and a pen for $${m$(e)}. How much does ${P} spend? \${_}`, '', dstr(tot, 2), null, `Step 1: ${n} ${X} $${m$(p)} = $${m$(n * p)}. Step 2: $${m$(n * p)} + $${m$(e)} = $${m$(tot)}.`, { sty: '2step' }), [[dstr(p + e, 2), 'one-step', `Multiply the notebook price by ${n} first.`]]);
    }
    if (k === 0) { const d = riU(2, 9), q = riU(11, 99); return mis(SQ(`${P} cuts a ribbon ${dstr(q * d, 1)} m long into ${d} equal pieces. How long is each piece? {_} m`, '', dstr(q, 1), null, `${dstr(q * d, 1)} ${DIV} ${d} = ${dstr(q, 1)} m.`), [[dstr(q * d * d, 1), 'op-swap', 'Cutting into equal pieces makes each piece smaller: divide.']]); }
    if (k === 1) { const b = riU(2, 9), q = riU(3, 12); return mis(SQ(`${P} pours ${dstr(b * q, 1)} liters of juice into bottles that each hold ${dstr(b, 1)} liter. How many bottles does ${P} fill? {_}`, '', q, null, `${dstr(b * q, 1)} ${DIV} ${dstr(b, 1)} is the same as ${b * q} ${DIV} ${b} = ${q}.`), [[dstr(q, 1), 'decimal-align', `Multiply both numbers by 10: ${b * q} ${DIV} ${b}.`]]); }
    const n = riU(3, 6), each = 5 * riU(60, 400), tip = 5 * riU(20, 120), tot = n * each; return mis(SQ(`${P} and ${n - 1} friends share the cost of a lunch of $${m$(tot - tip)} and a $${m$(tip)} tip equally. How much does each person pay? \${_}`, '', dstr(each, 2), null, `Step 1: $${m$(tot - tip)} + $${m$(tip)} = $${m$(tot)}. Step 2: $${m$(tot)} ${DIV} ${n} = $${m$(each)}.`, { sty: '2step' }), [[dstr(Math.round((tot - tip) / n), 2), 'one-step', 'Add the tip first, then share.']]);
  });
  /* 5.NF.A.2 fraction stories with unlike denominators. mixed = true: mixed numbers. Easy: add, small denominators.
     Medium: add or subtract. Hard: two steps (how much is left). */
  const UNL = { 1: [[2, 4], [2, 3], [3, 6], [2, 5], [4, 8]], 2: [[2, 3], [3, 6], [2, 5], [3, 4], [2, 6], [4, 8]], 3: [[4, 6], [3, 5], [6, 8], [5, 10], [4, 10], [6, 9], [8, 12], [3, 8]] };
  const gFracStory5 = mixed => W(() => {
    const [P, R] = two(), [b, d] = pick(UNL[_lv()]), Lc = lcm(b, d), k = L(0, pick([0, 1]), pick([1, 2]));
    if (mixed) {
      const w1 = riU(2, L(4, 6, 9)), w2 = riU(1, w1 - 1), a = riU(1, b - 1), c = riU(1, d - 1), t1 = w1 * Lc + a * Lc / b, t2 = w2 * Lc + c * Lc / d;
      if (k === 0 || t1 <= t2) return mis(SQ(`${P}'s recipe needs ${w1} ${fr(a, b)} cups of flour and ${w2} ${fr(c, d)} cups of sugar. How many cups is that in all?`, '', fs(t1 + t2, Lc), fracChoices(t1 + t2, Lc, [[t1 + t2 + Lc, Lc]]), `Rename as ${Lc}ths and add the wholes and the fractions: ${fs(t1 + t2, Lc)} cups.`), [[`${w1 + w2} ${a + c}/${b + d}`, 'add-denominators', DENW(Lc)]]);
      if (k === 1) return mis(SQ(`${P} has ${w1} ${fr(a, b)} yards of ribbon and uses ${w2} ${fr(c, d)} yards. How much ribbon is left?`, '', fs(t1 - t2, Lc), fracChoices(t1 - t2, Lc, [[t1 - t2 + Lc, Lc]]), `Rename as ${Lc}ths, then subtract (regroup a whole if needed): ${fs(t1 - t2, Lc)} yards.`), [[fs(t1 + t2, Lc), 'op-swap', 'Some ribbon is used, so subtract.']], true);
      const e = riU(1, w2), t3 = t1 + t2 - e * Lc; return mis(SQ(`${R}'s trail has two parts: ${w1} ${fr(a, b)} miles and ${w2} ${fr(c, d)} miles. ${P} has walked ${e} mile${e > 1 ? 's' : ''}. How far does ${P} still have to walk?`, '', fs(t3, Lc), fracChoices(t3, Lc, [[t1 + t2, Lc]]), `Step 1: ${w1} ${a}/${b} + ${w2} ${c}/${d} = ${fs(t1 + t2, Lc)}. Step 2: ${fs(t1 + t2, Lc)} ${MINUS} ${e} = ${fs(t3, Lc)} miles.`, { sty: '2step' }), [[fs(t1 + t2, Lc), 'one-step', `That is the whole trail. Take away the ${e} miles walked.`]], true);
    }
    let a = riU(1, b - 1), c = riU(1, d - 1); while (a * Lc / b + c * Lc / d >= Lc && (a > 1 || c > 1)) { if (a > 1) a--; else c--; }
    const n1 = a * Lc / b, n2 = c * Lc / d;
    if (k === 0) return mis(SQ(`${P} eats ${fr(a, b)} of a pizza and ${R} eats ${fr(c, d)} of the pizza. How much of the pizza do they eat in all?`, '', fs(n1 + n2, Lc), fracChoices(n1 + n2, Lc, [[a + c, b + d]]), `Rename as ${Lc}ths: ${n1}/${Lc} + ${n2}/${Lc} = ${fs(n1 + n2, Lc)}.`), [[fs(a + c, b + d), 'add-denominators', DENW(Lc)]], true);
    if (k === 1) { if (n1 === n2) return gFracStory5(mixed)(); const [x, y, bx, by, nx, ny] = n1 > n2 ? [a, c, b, d, n1, n2] : [c, a, d, b, n2, n1]; return mis(SQ(`${P} has ${fr(x, bx)} cup of milk and uses ${fr(y, by)} cup in a recipe. How much milk is left?`, '', fs(nx - ny, Lc), fracChoices(nx - ny, Lc, [[Math.max(1, x - y), Math.abs(bx - by) || bx]]), `Rename as ${Lc}ths: ${nx}/${Lc} ${MINUS} ${ny}/${Lc} = ${fs(nx - ny, Lc)} cup.`), x > y && bx !== by ? [[fs(x - y, Math.abs(bx - by)), 'add-denominators', DENW(Lc)]] : [], true); }
    if (n1 + n2 >= Lc) return gFracStory5(mixed)();
    return mis(SQ(`${P} eats ${fr(a, b)} of a pizza and ${R} eats ${fr(c, d)} of it. How much of the pizza is left?`, '', fs(Lc - n1 - n2, Lc), fracChoices(Lc - n1 - n2, Lc, [[n1 + n2, Lc]]), `Step 1: ${n1}/${Lc} + ${n2}/${Lc} = ${n1 + n2}/${Lc} eaten. Step 2: 1 ${MINUS} ${n1 + n2}/${Lc} = ${fs(Lc - n1 - n2, Lc)} left.`, { sty: '2step' }), [[fs(n1 + n2, Lc), 'one-step', 'That is how much they ate. The question asks how much is left: 1 whole minus that.']], true);
  });
  /* 5.NF.B.6–7 fraction × fraction and division stories. Easy: how many unit-fraction servings in whole cups.
     Medium: a fraction of a fraction, or a unit fraction shared by a whole number. Hard: two steps (some servings already made). */
  const gFracMulDivStory = W(() => {
    const [P, R] = two(), k = L(0, pick([1, 2]), pick([1, 2, 3]));
    if (k === 0) { const d = riU(2, 4), w = riU(2, 6); return mis(SQ(`${P} has ${w} cups of rice. Each serving is ${fr(1, d)} cup. How many servings can ${P} make? {_}`, '', w * d, null, `Each cup makes ${d} servings of 1/${d} cup: ${w} ${X} ${d} = ${w * d}.`), [[w, 'op-swap', `Each serving is less than a cup, so there are more servings than cups: ${w} ${DIV} 1/${d} = ${w} ${X} ${d}.`]]); }
    if (k === 1) { const b = riU(2, 6), a = riU(1, b - 1), d = riU(2, 5), c = riU(1, d - 1); return mis(SQ(`${P} has ${fr(a, b)} of a pan of brownies. ${P} gives ${fr(c, d)} of that to ${R}. What fraction of the whole pan does ${R} get?`, '', fs(a * c, b * d), fracChoices(a * c, b * d, [[a + c, b + d]]), `“${c}/${d} of ${a}/${b}” means ${c}/${d} ${X} ${a}/${b} = ${a * c}/${b * d}${fs(a * c, b * d) !== `${a * c}/${b * d}` ? ' = ' + fs(a * c, b * d) : ''}.`), [[fs(a + c, b + d), 'add-denominators', '“Of” means multiply: multiply the numerators and the denominators.']], true); }
    if (k === 2) { const d = riU(2, 5), w = riU(2, 5); return mis(SQ(`${P} shares ${fr(1, d)} pound of fudge equally among ${w} friends. How much fudge does each friend get?`, '', fs(1, d * w), fracChoices(1, d * w, [[w, d], [1, d + w]]), `Splitting 1/${d} into ${w} equal parts: 1/${d} ${DIV} ${w} = 1/${d * w} pound.`), [[fs(w, d), 'op-swap', `Sharing makes each part smaller than 1/${d}: divide.`]], true); }
    const d = riU(2, 4), w = riU(3, 8), done = riU(1, w * d - 1); return mis(SQ(`${P} has ${w} cups of rice and makes servings of ${fr(1, d)} cup. ${P} has already made ${done} servings. How many more servings can ${P} make? {_}`, '', w * d - done, null, `Step 1: ${w} ${DIV} 1/${d} = ${w * d} servings. Step 2: ${w * d} ${MINUS} ${done} = ${w * d - done}.`, { sty: '2step' }), [[w * d, 'one-step', `${w * d} is all the servings. ${done} are already made.`]]);
  });

  /* attach stories (MPA-49) and the Grade 3 strategies (MPA-46, 3.NBT.A.2) */
  Object.entries({
    g3_2: [gBigStory(3)], g3_3: [gBigStory(3), gTwoStepL], g3_4: [gMulDiv3('mul')], g3_5: [gMulDiv3('mul')], g3_6: [gMulDiv3('mul'), gTwoStepL],
    g3_7: [gMulDiv3('div')], g3_8: [gMulDiv3('div'), gTwoStepL], g3_9: [gFracStory3], g3_10: [gFracStory3], g3_12: [gElapsedStory],
    g4_2: [gBigStory(5)], g4_3: [gMulStory(4)], g4_4: [gMulStory(4)], g4_5: [gRemStory(4)], g4_9: [gFracStory4], g4_10: [gFracMulStory],
    g4_12: [gMoneyStory4], g4_13: [gConvStory(false)],
    g5_2: [gDecStory('as')], g5_3: [gMulStory(5)], g5_4: [gRemStory(5)], g5_5: [gRemStory(52)], g5_6: [gDecStory('mul')], g5_7: [gDecStory('div')],
    g5_9: [gFracStory5(false)], g5_10: [gFracStory5(true)], g5_11: [gFracMulDivStory], g5_13: [gConvStory(true)]
  }).forEach(([id, gs]) => { const t = T.find(x => x.id === id); if (t) t.gens = t.gens.concat(gs); });
  Object.entries({
    g3_2: [['breakApart', 'comp', 'countUp'], [G.gSBreak(2), G.gSComp(false, 2), G.gSCountUp(2)]],
    g3_3: [['breakApart', 'comp', 'countUp'], [G.gSBreak(2), G.gSComp(true, 2), G.gSCountUp(2)]]
  }).forEach(([id, [st, gs]]) => { const t = T.find(x => x.id === id); if (t) { t.st = st; t.gens = t.gens.concat(gs); } });
  G.tagTopics();
  /* Grades 3-5 operations topics: every round is at least 20% word problems (checked by scripts/content_audit.js, MPA-49) */
  MP.OPS35 = ['g3_2', 'g3_3', 'g3_4', 'g3_5', 'g3_6', 'g3_7', 'g3_8', 'g4_2', 'g4_3', 'g4_4', 'g4_5', 'g4_6', 'g4_9', 'g4_10', 'g5_2', 'g5_3', 'g5_4', 'g5_5', 'g5_6', 'g5_7', 'g5_9', 'g5_10', 'g5_11'];
})(typeof window !== 'undefined' ? window : globalThis);
