/* Question pictures as print-friendly inline SVG or emoji HTML (objects, ten frames, base-ten blocks, clocks, coins, shapes,
   fractions, arrays, rulers, bar models, number lines, graphs). Pure string builders: generators put them in q.v, hints and
   worked examples; the styles are in styles/pictures.css. Every picture carries a text alternative (role="img" + aria-label). */
import { MINUS } from '../engine/question.js';
import { plural } from '../engine/vocab.js';

/* ---------- visual helpers (inline SVG / emoji, print-friendly) ---------- */
/* MPA-24: a picture that carries information gets a text alternative (label → role="img" + aria-label) that describes what
   it shows the way a sighted child would read it (hands, marks, parts), so screen-reader users get the same question.
   Only purely decorative pictures (no label) stay hidden from assistive technology. */
const alt = l => String(l).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const S = (w, h, inner, cls, label) => `<svg class="vis ${cls || ''}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${label ? `role="img" aria-label="${alt(label)}"` : 'aria-hidden="true"'}>${inner}</svg>`;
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

export { alt, S, objs, tenFrame, baseTen, clock, COIN, coins, SHAPE_ALT, shape, wedge, fraction, array, ruler, bars2, unitBar, tally, pictureGraph, barGraph, numLine, linePlotW, tenFrame2, barModel, openLine, jumpLine, chartBit };
