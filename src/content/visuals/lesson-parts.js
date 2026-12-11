/* Picture parts for the short lessons (MPA-20): each scene's pictures, built from the shared question pictures and a few
   lesson-only parts (grids, cubes, area models). */
import { S, baseTen, clock, tenFrame } from './pictures.js';
import { part as wkPart } from './worked-parts.js';

/* ---------- extra picture parts ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function grid(r, c, k, u) {
  u = u || 26; let s = '';
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) s += `<rect x="${4 + j * u}" y="${4 + i * u}" width="${u}" height="${u}" fill="${i * c + j < k ? '#8ecae6' : '#fff'}" stroke="#334" stroke-width="1.5"/>`;
  return s;
}
function cubeSvg(x, y, a) {
  const d = a * .45;
  return `<polygon points="${x},${y + d} ${x + d},${y} ${x + a + d},${y} ${x + a},${y + d}" fill="#bde0fe" stroke="#334" stroke-width="1.4"/>`
    + `<polygon points="${x + a},${y + d} ${x + a + d},${y} ${x + a + d},${y + a} ${x + a},${y + a + d}" fill="#7aa9d6" stroke="#334" stroke-width="1.4"/>`
    + `<rect x="${x}" y="${y + d}" width="${a}" height="${a}" fill="#a2d2ff" stroke="#334" stroke-width="1.4"/>`;
}
const XP = {
  eq: v => `<div class="ls-eq" role="img" aria-label="${esc(v)}">${esc(v)}</div>`,
  tfr: n => tenFrame(n),
  tf2: ([a, b]) => `<div class="two">${tenFrame(a)}${tenFrame(b)}</div>`,
  cubes: n => baseTen(0, 0, n),
  bt: ([h, t, o]) => baseTen(h, t, o),
  clock: ([h, m]) => clock(h, m),
  groups: ([g, k, em]) => `<div class="ls-groups" role="img" aria-label="${g} groups of ${k} ${esc(em)}">${Array.from({ length: g }, () => `<span class="ls-grp" aria-hidden="true">${esc(em).repeat(k)}</span>`).join('')}</div>`,
  grid: ([r, c, k]) => S(8 + c * 26, 8 + r * 26, grid(r, c, k), 'ls-grid', `A ${r} by ${c} grid of unit squares${k ? `, ${k} shaded` : ''}`),
  g100: n => S(208, 208, grid(10, 10, n, 20), 'ls-grid', `A hundredths grid: 100 small squares, ${n} shaded`),
  fnl: ([d, k]) => {
    const x0 = 20, x1 = 300, X = i => (x0 + (x1 - x0) * i / d).toFixed(1); let s = `<line x1="${x0}" y1="40" x2="${x1}" y2="40" stroke="#334" stroke-width="2.5"/>`;
    for (let i = 0; i <= d; i++) s += `<line x1="${X(i)}" y1="32" x2="${X(i)}" y2="48" stroke="#334" stroke-width="2"/><text x="${X(i)}" y="68" text-anchor="middle" font-size="13" font-weight="700" fill="#334">${i === 0 ? 0 : i === d ? 1 : `${i}/${d}`}</text>`;
    for (let i = 0; i < k; i++) { const a = +X(i), b = +X(i + 1); s += `<path d="M${a} 37 Q${(a + b) / 2} 10 ${b} 37" fill="none" stroke="#d6336c" stroke-width="2"/>`; }
    s += `<circle cx="${X(k)}" cy="40" r="6" fill="#d6336c"/>`;
    return S(320, 78, s, 'ls-fnl', `Number line from 0 to 1 in ${d} equal parts, with ${k} jumps to ${k}/${d}`);
  },
  amodel: ([n, [a, b]]) => {
    const u = 9, wa = Math.max(70, a * u), wb = Math.max(52, b * u), h = 70;
    const s = `<rect x="4" y="22" width="${wa}" height="${h}" fill="#ffd6a5" stroke="#334" stroke-width="2"/><rect x="${4 + wa}" y="22" width="${wb}" height="${h}" fill="#caffbf" stroke="#334" stroke-width="2"/>`
      + `<text x="${4 + wa / 2}" y="16" text-anchor="middle" font-size="14" font-weight="800" fill="#334">${a}</text><text x="${4 + wa + wb / 2}" y="16" text-anchor="middle" font-size="14" font-weight="800" fill="#334">${b}</text>`
      + `<text x="${wa + wb + 12}" y="${22 + h / 2 + 5}" font-size="14" font-weight="800" fill="#334">${n}</text>`
      + `<text x="${4 + wa / 2}" y="${22 + h / 2 + 5}" text-anchor="middle" font-size="13" fill="#334">${n} × ${a}</text><text x="${4 + wa + wb / 2}" y="${22 + h / 2 + 5}" text-anchor="middle" font-size="13" fill="#334">${n} × ${b}</text>`;
    return S(wa + wb + 34, 100, s, 'ls-am', `Area model: a rectangle ${n} tall split into a ${a} part and a ${b} part`);
  },
  cube: () => S(80, 80, cubeSvg(14, 14, 44), 'ls-cube', 'One unit cube'),
  layers: ([l, w, h]) => {
    const a = 22, d = a * .45; let s = '';
    for (let z = 0; z < h; z++) for (let j = w - 1; j >= 0; j--) for (let i = 0; i < l; i++) s += cubeSvg(4 + i * a + j * d, 4 + (h - 1 - z) * a + (w - 1 - j) * d, a);
    return S(Math.ceil(8 + l * a + w * d + d), Math.ceil(8 + h * a + w * d + d), s, 'ls-layers', `A box of unit cubes: ${h} layer${h > 1 ? 's' : ''} of ${l} rows of ${w}, ${l * w * h} cubes`);
  }
};
function part(p) {
  if (p && typeof p === 'object') { const k = Object.keys(p).find(x => XP[x]); if (k) return XP[k](p[k], p); }
  return wkPart(p);
}
/* a scene's picture: each part pops in after the one before (CSS .ls-part, delay from --i) */
const pic = sc => `<div class="ls-pics">${sc.pic.map((p, i) => `<div class="ls-part" style="--i:${i}">${part(p)}</div>`).join('')}</div>`;

export { XP, part, pic };
