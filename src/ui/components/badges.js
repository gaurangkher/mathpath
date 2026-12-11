/* Stars, level pips, meters and dots. */
import { LV, lvStars } from '../../features/learner.js';

const starsHtml = n => `<span class="stars" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<span class="${i <= n ? '' : 'off'}">★</span>`).join('')}</span>`;
/* one pip per level the learner has stars on */
const pips = id => `<span class="pips" aria-label="levels played">${[1, 2, 3].map(l => `<i class="pip l${l}${lvStars(id, l) ? ' on' : ''}" title="${LV[l].name}"></i>`).join('')}</span>`;
const accBar = (ok, n, col) => `<span class="sbar" aria-hidden="true"><i style="width:${n ? Math.round(100 * ok / n) : 0}%;background:${col}"></i></span>`;
/* daily goal: one dot per round, filled when done */
const goalDots = g => `<span class="gdots" aria-hidden="true">${Array.from({ length: g.n }, (_, i) => `<i class="${i < g.done ? 'on' : ''}"></i>`).join('')}</span>`;

export { accBar, goalDots, pips, starsHtml };
