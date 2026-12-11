/* Hands-on question widget (MPA-21): drag-and-drop ordering and sorting, number-line placement and build-a-number with
   place-value blocks, with touch, mouse and keyboard. The questions and their scoring are in src/content/packs/hands-on.js;
   this module only draws the widget, follows the pointer and keys, and reads back the answer. */
import { CAP, NP, NW, NY, PN, PV, cap1, esc, nlSvg, nx, pw } from '../../content/packs/hands-on.js';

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
  return { n: ia.places.map(() => 0) };
}
function value() {
  if (!C) return null;
  const ia = C.q.ia, st = C.st;
  if (ia.k === 'nline') return st.v == null ? null : String(st.v);
  if (ia.k === 'order') return st.o.join('|');
  if (ia.k === 'group') return st.b.includes('?') ? null : st.b.join('');
  return st.n.every(x => !x) ? null : st.n.join(',');
}
function needMsg() {
  const k = C && C.q.ia.k;
  return k === 'nline' ? 'Put the marker on the number line first: tap the line or drag the marker.' : k === 'group' ? 'Put every card in a box first.' : 'Add some blocks first.';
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
const BODY = { nline: bodyNline, order: bodyOrder, group: bodyGroup, build: bodyBuild };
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
function addBlock(k, d) { const n = C.st.n; n[k] = Math.max(0, Math.min(CAP, n[k] + d)); }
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
  if (ia.k === 'build') {
    const pm = e.target.closest('[data-pm]'), src = e.target.closest('[data-add]');
    if (pm) { addBlock(+pm.dataset.k, +pm.dataset.pm); return draw(pm.dataset.f); }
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
  const el = e.target.closest(ia.k === 'build' ? '[data-add],[data-rm]' : '.iac'); if (!el) return;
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
    if (!at || !C.el.contains(at)) { if (ia.k === 'build' && el.dataset.rm != null) { addBlock(+el.dataset.rm, -1); draw(); } return; }
    if (ia.k === 'order') { const t = at.closest('.iac'); if (t) { moveCard(+el.dataset.i, +t.dataset.i); C.st.sel = null; draw('c' + t.dataset.i); } return; }
    if (ia.k === 'group') { const b = at.closest('[data-bin]'); if (b) { putCard(+el.dataset.i, b.dataset.bin); draw(nextUnsorted()); } return; }
    const onMat = at.closest('[data-mat]');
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
  else st.n = wrong ? ia.std.map((x, k) => k === ia.std.length - 1 ? (x + 1) % (CAP + 1) : x) : ia.std.slice();
  draw(); return true;
}
export { html, mount, value, needMsg, lock, solve };
