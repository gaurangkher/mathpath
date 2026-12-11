
/* ---------- usage counts (MPA-33) ----------
   Off unless a grown-up opts in (Grown-ups → Help improve MathPath). Weekly counts only, on this device (store.an); nothing
   is sent. RUN is the round in progress, so leaving it before the end counts as a drop-off at that question. */
import * as AN from '../core/analytics.js';
import { mock } from './mock.js';
import { session } from './practice.js';
import { today } from './time.js';
import { download } from '../platform/files.js';
import { me, save, store } from '../state/store.js';

let RUN = null;
function anEv(name, d) { if (AN.on(store.an) && AN.ev(store.an, today(), name, d)) save(); }
function anStart(k, l) { RUN = { k }; anEv('start', { k, l }); }
function anQuit() {
  if (!RUN) return;
  const r = RUN; RUN = null;
  anEv('quit', { k: r.k, i: r.k === 'm' ? (mock() ? mock().i : 0) : (session() ? session().i : 0) });
}
/* a finished round: also the learner's first round ever, and first of the week / returning from last week */
function anFinish(kind) {
  RUN = null;
  const p = me(); if (!p) return;
  const first = !p.anFirst && !(p.log && p.log.length) && !Object.keys(p.prog || {}).length;
  p.anFirst = 1;
  const s = AN.seen(p, today());
  anEv('finish', { k: kind, first, act: s.act, ret: s.ret });
}

/* Grown-ups switch: on starts fresh counts; off deletes them */
function setCounting(on) { if (on) store.an = AN.start(true, today()); else delete store.an; save(); }
const hasCounts = () => !!(store.an && Object.keys(store.an.wk || {}).length);
const usageSummary = () => AN.summary(store.an, today(), Object.keys(store.profiles).length);
const usageDownload = () => { const sum = usageSummary(); download(`mathpath-usage-${sum.week}.json`, JSON.stringify(sum, null, 1), 'application/json'); };

export { anEv, anFinish, anQuit, anStart, hasCounts, setCounting, usageDownload, usageSummary };
