import { MINUS } from './question.js';
import { barModel, baseTen, objs, openLine, tenFrame, tenFrame2 } from '../visuals/pictures.js';

/* ---------- staged hints (MPA-39) ----------
   A generator can attach q.h = [concrete, drawn, abstract]: up to three HTML stages that move from objects (counters,
   ten frames, base-ten blocks, fraction strips) to a drawn model (bar model, open number line) to the number sentence.
   The app shows one stage per 💡 press (Easy only) and reveals the next stage after a wrong try. Stages never give
   the answer away: the unknown is always shown as “?”. Generators without q.h fall back to the topic's Learn card. */
const hint = (q, stages) => { const h = (stages || []).filter(Boolean); if (h.length) q.h = h; return q; };
const hp = (pic, txt) => `${pic ? `<div class="hvis">${pic}</div>` : ''}<p>${txt}</p>`;
const tensOf = n => Math.floor(n / 10) * 10;
/* a + b = ? hints. Within 20: counters / ten frames, bar model, count on or make ten. Two-digit: blocks, open number line, place value. */
function hAdd(a, b) {
  const s = a + b;
  if (s <= 20) return [
    hp(tenFrame2(a, b), `Put ${a} red counters and ${b} blue counters in ten frames. Count them all.`),
    hp(barModel('?', [a, b]), `Draw a bar for each part. The whole is both parts together.`),
    a < 10 && b < 10 && s > 10 ? hp('', `Make a ten: ${Math.max(a, b)} + ${10 - Math.max(a, b)} = 10. ${Math.min(a, b)} ${MINUS} ${10 - Math.max(a, b)} = ${Math.min(a, b) - (10 - Math.max(a, b))} more. 10 + ${Math.min(a, b) - (10 - Math.max(a, b))} = ?`)
      : hp('', `Start at ${Math.max(a, b)} and count on ${Math.min(a, b)}: ${a} + ${b} = ?`)];
  const big = s > 99;
  return [
    big ? null : hp(`<div class="two">${baseTen(0, Math.floor(a / 10), a % 10)}${baseTen(0, Math.floor(b / 10), b % 10)}</div>`, `Show ${a} and ${b} with blocks. Put the tens together, then the ones.${a % 10 + b % 10 >= 10 ? ' 10 ones make a new ten.' : ''}`),
    tensOf(b) && b % 10 ? hp(openLine(a, [tensOf(b), b % 10]), `Start at ${a}. Jump ${tensOf(b)}, then jump ${b % 10}.`) : hp(barModel('?', [a, b]), 'Draw a bar for each part.'),
    hp('', `Tens: ${tensOf(a)} + ${tensOf(b)} = ${tensOf(a) + tensOf(b)}. Ones: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}. ${tensOf(a) + tensOf(b)} + ${a % 10 + b % 10} = ?`)];
}
/* a − b = ? hints */
function hSub(a, b) {
  if (a <= 20) return [
    hp(objs('🔴', a, 5, b), `Make ${a} counters. Take away ${b} (the faded ones). Count what is left.`),
    hp(barModel(a, [b, '?']), `The whole is ${a}. One part is ${b}. Find the other part.`),
    hp('', `Think addition: ${b} + ? = ${a}.`)];
  return [
    a <= 99 ? hp(baseTen(0, Math.floor(a / 10), a % 10), `Show ${a} with blocks.${a % 10 < b % 10 ? ' Not enough ones? Trade 1 ten for 10 ones.' : ''} Take away ${b}.`) : null,
    tensOf(b) && b % 10 ? hp(openLine(a, [tensOf(b), b % 10], true), `Start at ${a}. Jump back ${tensOf(b)}, then back ${b % 10}.`) : hp(barModel(a, [b, '?']), `The whole is ${a}. One part is ${b}.`),
    hp('', `Think addition: ${b} + ? = ${a}.`)];
}
/* a + ? = c (missing part) */
const hMiss = (a, c) => [
  c <= 20 ? hp(tenFrame(Math.min(a, 10)) + (a > 10 ? tenFrame(a - 10) : ''), `Show ${a} counters. Add counters one at a time until you have ${c}. How many did you add?`)
    : c <= 99 ? hp(baseTen(0, Math.floor(a / 10), a % 10), `Show ${a} with blocks. Add tens and ones until you reach ${c}.`) : null,
  hp(barModel(c, [a, '?']), `The whole is ${c}. One part is ${a}. Find the other part.`),
  hp('', `${a} + ? = ${c} is the same as ${c} ${MINUS} ${a} = ?`)];
/* several addends: a + b + c (+ d) */
function hMany(v) {
  const s = v.reduce((x, y) => x + y, 0);
  if (s <= 20) return [hp(`<div class="eqv">${v.map((n, i) => objs(['🔴', '🔵', '🟢', '🟡'][i], n)).join('<span class="op">+</span>')}</div>`, 'Make a group of counters for each number, then count them all.'),
    null, hp('', `Look for a ten or a double first. Add two numbers, then add the next: ${v.join(' + ')} = ?`)];
  const tt = v.reduce((x, y) => x + tensOf(y), 0), oo = v.reduce((x, y) => x + y % 10, 0);
  return [v.length <= 3 && s <= 99 ? hp(`<div class="two">${v.map(n => baseTen(0, Math.floor(n / 10), n % 10)).join('')}</div>`, 'Show each number with blocks. Put all the tens together, then all the ones.') : null,
    null, hp('', `Tens: ${v.map(tensOf).join(' + ')} = ${tt}. Ones: ${v.map(n => n % 10).join(' + ')} = ${oo}. ${tt} + ${oo} = ?`)];
}
/* MPA-39 rollout: a question whose whole prompt is a bare equation within 100 (a + b = _, a − b = _, a + _ = c, _ + a = c,
   a + b + c = _) gets staged hints automatically, unless its generator already set q.h */
function autoHint(q) {
  if (q.h) return q;
  const t = String(q.t).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  let m;
  if ((m = t.match(/^(\d+) \+ (\d+) = \{_\}$/)) && +m[1] + +m[2] <= 99) return hint(q, hAdd(+m[1], +m[2]));
  if ((m = t.match(/^(\d+) − (\d+) = \{_\}$/)) && +m[1] <= 99) return hint(q, hSub(+m[1], +m[2]));
  if ((m = t.match(/^(\d+) \+ \{_\} = (\d+)$/) || t.match(/^\{_\} \+ (\d+) = (\d+)$/)) && +m[2] <= 99) return hint(q, hMiss(+m[1], +m[2]));
  if ((m = t.match(/^(\d+(?: \+ \d+){2,3}) = \{_\}$/))) { const v = m[1].split(' + ').map(Number); if (v.reduce((x, y) => x + y, 0) <= 200) return hint(q, hMany(v)); }
  return q;
}

export { hint, hp, tensOf, hAdd, hSub, hMiss, hMany, autoHint };
