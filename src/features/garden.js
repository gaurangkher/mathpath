
/* ---------- growing garden (MPA-13) ----------
   Effort, not speed or perfect scores, grows the garden: finishing any round (practice, review or mock), fixing a
   mistake on a later try, and coming back on a new day each add growth points. Points only ever go up, so a missed
   day never costs anything. No leaderboards, timers or purchases. Stored in profile.garden = { pts, day }. */
import { today } from './time.js';
import { me, save } from '../state/store.js';

const GROW = { round: 3, fix: 1, day: 2 };
const GARDEN = [[0, '🌱', 'Sprout'], [4, '🌷', 'Tulip'], [10, '🌻', 'Sunflower'], [18, '🐞', 'Ladybug'], [28, '🌳', 'Tree'], [40, '🦋', 'Butterfly'],
  [54, '🐝', 'Bee'], [70, '🍄', 'Mushroom'], [88, '🐌', 'Snail'], [108, '🌼', 'Daisy'], [130, '🐿️', 'Squirrel'], [155, '🍓', 'Strawberry'],
  [182, '🐦', 'Bird'], [212, '🌵', 'Cactus'], [245, '🐢', 'Turtle'], [280, '🌸', 'Blossom'], [320, '🦔', 'Hedgehog'], [365, '🍎', 'Apple tree'],
  [415, '🦉', 'Owl'], [470, '🌈', 'Rainbow']];
const EXTRA = [['🌺', 'Hibiscus'], ['🌹', 'Rose'], ['🪻', 'Hyacinth'], ['🌾', 'Wheat'], ['🍀', 'Clover'], ['🐇', 'Bunny']], EXTRA_EVERY = 60;
const gardenOf = p => (p.garden = p.garden || { pts: 0, day: 0 });
/* everything unlocked at a points total; past the list, a bonus plant every EXTRA_EVERY points so the garden keeps growing */
function gardenItems(pts) {
  const out = GARDEN.filter(g => pts >= g[0]).map(g => ({ at: g[0], em: g[1], name: g[2] })), last = GARDEN[GARDEN.length - 1][0];
  for (let i = 0, at = last + EXTRA_EVERY; at <= pts; i++, at += EXTRA_EVERY) out.push({ at, em: EXTRA[i % EXTRA.length][0], name: EXTRA[i % EXTRA.length][1] });
  return out;
}
function gardenNext(pts) {
  const g = GARDEN.find(x => x[0] > pts); if (g) return { at: g[0], em: g[1], name: g[2] };
  const last = GARDEN[GARDEN.length - 1][0], i = Math.floor((pts - last) / EXTRA_EVERY), e = EXTRA[i % EXTRA.length];
  return { at: last + (i + 1) * EXTRA_EVERY, em: e[0], name: e[1] };
}
/* award growth for a finished round; returns what grew so the result screen can show it */
function growRound(fixes) {
  const p = me(); if (!p) return null;
  const g = gardenOf(p), before = gardenItems(g.pts).length, parts = [['Finished a round', GROW.round]];
  if (fixes) parts.push([`Fixed ${fixes} mistake${fixes > 1 ? 's' : ''}`, fixes * GROW.fix]);
  if (g.day !== today()) parts.push([g.day ? 'Came back on a new day' : 'First day in the garden', GROW.day]);
  const gain = parts.reduce((s, x) => s + x[1], 0);
  g.pts += gain; g.day = today(); save();
  return { gain, parts, fresh: gardenItems(g.pts).slice(before) };
}

export { GROW, gardenItems, gardenNext, gardenOf, growRound };
