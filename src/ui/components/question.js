/* Parts of a question card shared by practice, mock contests and printed worksheets. */
import { esc } from '../dom.js';

/* MPA-40: a choice is a label with a picture when the question has picture choices (q.cv), otherwise plain text */
const chBody = (q, c) => q.cv && q.cv[c] ? `<span class="cl">${esc(c)}</span>${q.cv[c]}` : esc(c);
const chCls = q => q.cv ? ' pics' : q.c.some(c => String(c).length > 6) ? ' long' : '';
/* the number keypad for typed answers (with a decimal point when q.k is 'dec') */
const keypad = q => `<div class="pad${q.k === 'dec' ? ' dec' : ''}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="k" data-v="${n}">${n}</button>`).join('')}${q.k === 'dec' ? '<button data-act="k" data-v="." aria-label="Decimal point">.</button>' : '<button class="del" data-act="k" data-v="del" aria-label="Delete">⌫</button>'}<button data-act="k" data-v="0">0</button>${q.k === 'dec' ? '<button class="del" data-act="k" data-v="del" aria-label="Delete">⌫</button>' : ''}<button class="enter${q.k === 'dec' ? ' wide' : ''}" data-act="k" data-v="enter" aria-label="Check">✔</button></div>`;
/* how a practice question is answered: a Check button for hands-on questions, choice buttons (each with its own 🔊 when
   reading aloud), or the answer box and keypad. hasTok: the blank is inside the prompt ({_}) */
function answerArea(q, sayEach, hasTok) {
  if (q.ia) return `<div class="iabar"><button class="btn go" data-act="iacheck" id="iaCheck">✔ Check</button></div>`;
  if (q.c) return `<div class="choices${chCls(q)}${sayEach ? ' say' : ''}">${q.c.map(c => { const b = `<button class="choice" data-act="ch" data-v="${esc(c)}"${q.cv ? ` aria-label="Picture ${esc(c)}"` : ''}>${chBody(q, c)}</button>`;
    return sayEach ? `<div class="chw">${b}<button class="chsay" data-act="saych" data-v="${esc(c)}" aria-label="Read answer ${esc(c)} aloud">🔊</button></div>` : b; }).join('')}</div>`;
  return `${hasTok ? '' : `<div class="ansbox" id="blank"></div>${q.u ? ' ' + q.u : ''}`}
       ${keypad(q)}`;
}
/* misconceptions met in a round, on the result screen */
const misList = list => list.length ? `<div class="fb hint misbox"><b>🤔 Tricky spots this round</b><ul>${list.map(h => `<li>${h.msg}</li>`).join('')}</ul></div>` : '';

export { answerArea, chBody, chCls, misList };
