/* MathPath content: the question engine plus every content pack, installed in order.

   A content pack is a module with an install() function that adds grades, topics, generators or misconception tags to the
   shared registry (src/content/registry.js). Packs run in the order listed in PACKS, because later packs extend topics that
   earlier ones created (hands-on questions are appended to K–5 topics, contest tracks are added last, and so on).

   To add a pack: write src/content/packs/<name>.js exporting install(), then add it to PACKS below. Everything that reads
   the topic list (the app, worksheets, the content audit, the unit tests) imports this module, so it sees the new content. */
import * as k2 from './k2/topics.js';
import * as grades35 from './packs/grades35.js';
import * as activityTypes from './packs/activity-types.js';
import * as levelVariety from './packs/level-variety.js';
import * as handsOn from './packs/hands-on.js';
import * as contest from './packs/contest.js';

export const PACKS = [
  ['k2', k2],                       // Kindergarten–Grade 2 topics, word problems and strategies
  ['grades35', grades35],           // Grades 3–5 (MPA-49 word problems, MPA-50 standards gaps)
  ['activityTypes', activityTypes], // activity-style questions: match the model, spot the mistake (MPA-40)
  ['levelVariety', levelVariety],   // level-aware shape, clock, money and fraction generators (MPA-22)
  ['handsOn', handsOn],             // drag, number-line and place-value questions (MPA-21)
  ['contest', contest],             // Math Kangaroo / MOEMS-style contest tracks (MPA-27)
];

let installed = false;
/* idempotent: importing this module installs everything once */
export function installAll() {
  if (installed) return;
  installed = true;
  for (const [, pack] of PACKS) pack.install();
}
installAll();

export { T, GRADES, tagTopics } from './registry.js';
export { MIS } from './engine/misconceptions.js';
export { mkey, MINUS } from './engine/question.js';
export { seed, rnd, ri, riU, pick, shuf, lv } from './engine/random.js';
export { factKeys, makeSet, makeOne } from './engine/sets.js';
export { DEBUG } from './engine/debug.js';
export { STRATS } from './k2/strategies.js';
export { STORY_TYPES } from './k2/stories.js';
export { OPS35 } from './packs/grades35.js';
export { ACT_TOPICS } from './packs/activity-types.js';
export { LEVEL_TOPICS } from './packs/level-variety.js';
export { IA_TOPICS } from './packs/hands-on.js';
export { CSTRAT } from './packs/contest.js';

/* lookups used across the app */
import { T as _T, GRADES as _G } from './registry.js';
export const topic = id => _T.find(t => t.id === id);
export const gradeOf = id => _G.find(g => g.id === id);
export const topicsOf = g => _T.filter(t => t.g === g);
