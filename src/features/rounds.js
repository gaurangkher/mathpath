
/* MPA-16: one entry per finished round for the parent dashboard (time, topics, first-try results by level) */
import * as DASH from '../core/dashboard.js';
import * as HABIT from '../core/habit.js';
import { today } from './time.js';
import { anFinish } from './usage.js';
import { me } from '../state/store.js';

function logRound(kind, qs, res, sec) {
  const p = me(); if (!p) return false;
  anFinish(kind);
  p.log = DASH.push(p.log || [], DASH.entry(kind, qs, res, sec, today()));
  /* MPA-14: true when this round finished today's goal */
  return HABIT.mark(p, today());
}

export { logRound };
