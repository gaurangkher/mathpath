/* Worksheet maker (MPA-17): the controls, the printable sheet, answer key and "Try it at home" cards. */
import { ACTS } from '../../content/activities.js';
import { GRADES, gradeOf, topic, topicsOf } from '../../content/index.js';
import { LV } from '../../features/learner.js';
import { PAPER, W, WS_N, hasSheet, paper, sheetQuestions, uniqItems, wsCode, wsFromQuery } from '../../features/worksheet.js';
import { chBody } from '../components/question.js';
import { app, esc } from '../dom.js';
import { homeCard } from './topic.js';

function setPage() {
  let el = document.getElementById('pageSize');
  if (!el) { el = document.createElement('style'); el.id = 'pageSize'; document.head.appendChild(el); }
  el.textContent = `@page{size:${PAPER[paper()].css};margin:.45in}`;
}
function sheetQ(q, i) {
  const hasTok = q.t.includes('{_}');
  const t = q.t.replace('{_}', '<span class="blank w"></span>');
  /* MPA-21: hands-on questions print their picture (number line, cards, boxes or place-value chart); only ordering needs an answer line */
  const ans = q.ia ? (q.ia.k === 'order' ? `<div class="ansline">Answer: <span class="blank w"></span></div>` : '') : q.c ? `<div class="opts${q.cv ? ' pics' : ''}">${q.c.map(c => `<span class="opt"><i>○</i> ${chBody(q, c)}</span>`).join('')}</div>` : (hasTok ? '' : `<div class="ansline">Answer: <span class="blank w"></span> ${q.u || ''}</div>`);
  return `<div class="sq"><span class="num">${i + 1}</span><div class="sqb"><div class="sqt">${t}</div>${q.v}${ans}</div></div>`;
}
function sheetsHtml() {
  if (!hasSheet()) return '<div class="card"><p>Choose at least one topic to build a worksheet.</p></div>';
  const qs = sheetQuestions(), lvName = W.l === 4 ? 'Easy → Hard' : LV[W.l].name;
  const mixTs = W.mix ? uniqItems(W.mix.map(m => ({ topic: m.topic, gen: 0 }))).map(m => topic(m.topic)) : [];
  const gNames = W.mix ? GRADES.filter(x => mixTs.some(t => t.g === x.id)) : [gradeOf(W.g)], g = gNames[0];
  const gLabel = gNames.map(x => x.contest ? x.name : x.name + ' Math').join(' · ');
  const title = W.mix ? 'Practice from Mistakes' : W.ids.length === 1 ? topic(W.ids[0]).name : 'Mixed Math Practice';
  const tsShown = W.mix ? mixTs : W.ids.length > 1 ? W.ids.map(topic) : [];
  const sub = tsShown.length ? `<div class="footer-note" style="font-size:12px;margin-top:4px">Topics: ${tsShown.map(t => esc(t.name)).join(' · ')}</div>` : '';
  const code = wsCode(), a4 = paper() === 'a4' ? ' a4' : '';
  const meta = W.head ? `<div class="meta"><div>Name: <span class="ln" style="width:200px"></span></div><div>Date: <span class="ln" style="width:110px"></span></div><div>Score: ____ / ${qs.length}</div></div>` : '';
  const sheet = `<section class="sheet${['K', '1', '2'].includes(g.id) ? '' : ' up'}${a4}"><header><h2>${esc(title)}</h2><div>${gLabel} · ${lvName}</div>${sub}${meta}</header><div class="sgrid">${qs.map(sheetQ).join('')}</div><div class="footer-note">MathPath practice sheet · code ${esc(code)}</div></section>`;
  const key = W.key ? `<section class="sheet key${a4}"><header><h2>Answer Key</h2><div>${esc(title)} · ${gNames.map(x => x.name).join(' · ')} · ${lvName} · code ${esc(code)}</div></header><div class="keygrid">${qs.map((q, i) => `<div><b>${i + 1}.</b> ${esc(q.a)}${q.u ? ' ' + q.u : ''}</div>`).join('')}</div></section>` : '';
  /* MPA-41: activity cards for the sheet's topics, each on its own page after the worksheet and key */
  const homeTs = (W.mix ? mixTs : W.ids.map(topic)).filter(t => t && ACTS[t.id]);
  return sheet + key + (W.home ? homeTs.map(homeCard).join('') : '');
}
function viewWS(qp) {
  wsFromQuery(qp);
  drawWS();
}
function drawWS() {
  const ts = topicsOf(W.g);
  setPage();
  const pick = W.mix
    ? `<div class="mixbox"><b>🎯 Practice from mistakes</b><p class="muted" style="margin:4px 0">Built from ${W.mix.length} question type${W.mix.length > 1 ? 's' : ''} your learner missed:</p>
      <ul class="mixlist">${W.mix.map(m => { const t = topic(m.topic); return `<li>${t.icon} ${esc(t.name)} <small class="muted">(${gradeOf(t.g).name}, type ${m.gen + 1})</small></li>`; }).join('')}</ul>
      <button class="btn alt sm" data-act="wsplain">Make a topic worksheet instead</button></div>`
    : `<label>Grade<select data-ws="g">${GRADES.map(g => `<option value="${g.id}" ${g.id === W.g ? 'selected' : ''}>${g.name}</option>`).join('')}</select></label>
    <div><b>Topics</b> <button class="btn alt sm" data-act="wsall">All</button> <button class="btn alt sm" data-act="wsnone">None</button>
    <div class="tlist">${ts.map(t => `<label><input type="checkbox" data-ws="t" value="${t.id}" ${W.ids.includes(t.id) ? 'checked' : ''}> ${t.icon} ${esc(t.name)}</label>`).join('')}</div></div>`;
  app.innerHTML = `<a class="crumb noprint" href="#/">← Home</a><div class="wsgrid"><div class="card controls noprint stack">
    <h2>🖨️ Worksheet maker</h2>
    ${W.err ? `<div class="fb no" role="alert">${esc(W.err)}</div>` : ''}
    ${pick}
    <label>Level<select data-ws="l">${[[1, '🟢 Easy'], [2, '🟡 Medium'], [3, '🔴 Hard'], [4, '📈 Easy → Hard']].map(o => `<option value="${o[0]}" ${o[0] === W.l ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
    <label>Questions<select data-ws="n">${WS_N.map(n => `<option ${n === W.n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>Paper<select data-ws="paper">${Object.keys(PAPER).map(k => `<option value="${k}" ${k === paper() ? 'selected' : ''}>${PAPER[k].name}</option>`).join('')}</select></label>
    <label><input type="checkbox" data-ws="head" ${W.head ? 'checked' : ''}> Name / date / score line</label>
    <label><input type="checkbox" data-ws="key" ${W.key ? 'checked' : ''}> Answer key on a separate page</label>
    <label title="Available for: ${Object.keys(ACTS).filter(topic).map(id => esc(topic(id).name)).join(', ')}"><input type="checkbox" data-ws="home" ${W.home ? 'checked' : ''}> 🏠 “Try it at home” card when a topic has one</label>
    <button class="btn alt" data-act="wsnew">🔀 New questions</button>
    <button class="btn warn" data-act="print">🖨️ Print worksheet</button>
    <p class="muted" style="font-size:.85rem;margin:0">Tip: choose “Save as PDF” in the print dialog to keep a copy. Print answer key pages only for grown-ups.</p>
    <div class="wscode"><div>Worksheet code: <b id="wsCode">${hasSheet() ? esc(wsCode()) : '–'}</b></div>
      <p class="muted" style="font-size:.85rem;margin:2px 0 6px">Enter a code to print exactly the same sheet and answer key again.</p>
      <div class="row"><input class="txt sm" id="codeIn" placeholder="e.g. 2-c-1a2b3c-g1_5" autocomplete="off" spellcheck="false" aria-label="Worksheet code"><button class="btn alt sm" data-act="wscode">Open</button></div></div></div>
    <div class="preview" id="sheets" tabindex="0" role="region" aria-label="Worksheet preview">${sheetsHtml()}</div></div>`;
}
const refreshSheets = () => {
  const el = document.getElementById('sheets'); if (el) el.innerHTML = sheetsHtml();
  const c = document.getElementById('wsCode'); if (c) c.textContent = hasSheet() ? wsCode() : '–';
};

export { drawWS, refreshSheets, viewWS };
