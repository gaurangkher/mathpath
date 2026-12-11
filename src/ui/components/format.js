/* Small text formats shared by several screens. */
import { gradeOf } from '../../content/index.js';
import { LV } from '../../features/learner.js';

/* half credit shown as ½ */
const fmtScore = s => s % 1 ? `${Math.floor(s)}½` : String(s);
const lvTag = l => `${LV[l].ic} ${LV[l].name}`;
const mmss = sec => { const s = Math.abs(Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const pctTxt = x => Math.round(100 * x) + '%';
/* "K · Name" / "Gr 3 · Name" for topic lists on the Grown-ups page */
const gradeShort = t => (gradeOf(t.g).short === 'K' ? 'K' : 'Gr ' + gradeOf(t.g).short);

export { fmtScore, gradeShort, lvTag, mmss, pctTxt };
