/* MathPath read-aloud (MPA-23): turns question HTML into words a speech voice reads correctly, and picks a good voice.
   Pure text functions (MP.SAY.text, MP.SAY.choices) can be tested in Node; MP.SAY.speak needs a browser with speechSynthesis.

   Maths read out:  3/4 → "3 fourths", 1/2 → "1 half", 2 1/3 → "2 and 1 third", the fraction widget (<span class="fr">) too
                    − / minus between numbers → "minus", × → "times", ÷ → "divided by", = → "equals",
                    < / > between numbers → "is less than" / "is greater than", 10<sup>3</sup> → "10 to the power of 3",
                    ¢ → "cents", % → "percent", ° → "degrees", the blank ({_} or ?) → "blank"
   Voices: prefers a natural / enhanced English voice, and one stored on the device (localService), which also works
   offline. Speed: 0.7 (slow), 0.9 (normal) or 1.1 (fast), set on the Grown-ups page.                                 */
(function (root) {
  'use strict';
  const ORD = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 7: ['seventh', 'sevenths'],
    8: ['eighth', 'eighths'], 9: ['ninth', 'ninths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'], 100: ['hundredth', 'hundredths'], 1000: ['thousandth', 'thousandths'] };
  const ordinal = d => ORD[d] || [d + 'th', d + 'ths'];
  const fracWords = (n, d) => { const w = ordinal(+d); return `${n} ${+n === 1 ? w[0] : w[1]}`; };

  function text(html) {
    let s = String(html || '');
    s = s.replace(/<span class="fr"><b>([^<]*)<\/b><i>([^<]*)<\/i><\/span>/g, ' $1/$2 ')
      .replace(/<sup>(\d+)<\/sup>/g, ' to the power of $1 ')
      .replace(/<br\s*\/?>|<\/(p|div|li|ol|ul)>/gi, '. ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
    /* a blank at the very end is the question itself ("2 + 5 = ?"); anywhere else it is read as "blank" */
    s = s.replace(/\s*\{_\}\s*$/, m => /[?.!:]\s*$/.test(s.slice(0, s.length - m.length)) ? '' : '\u0001').replace(/\{_\}/g, ' blank ');
    /* mixed numbers, then fractions (not dates or times: only digits/digits) */
    s = s.replace(/\b(\d+) (\d+)\/(\d+)\b/g, (m, w, n, d) => `${w} and ${fracWords(n, d)}`)
      .replace(/(^|[^\d/])(\d+)\/(\d+)(?![\d/])/g, (m, pre, n, d) => `${pre}${fracWords(n, d)}`);
    s = s.replace(/\s*[−–]\s*/g, ' minus ')
      .replace(/(\d|\))\s*-\s*(?=\d|\()/g, '$1 minus ')
      .replace(/\s*×\s*/g, ' times ').replace(/\s*÷\s*/g, ' divided by ')
      .replace(/\s*=\s*/g, ' equals ')
      .replace(/\s*\+\s*/g, ' plus ')
      .replace(/\s*<\s*/g, ' is less than ').replace(/\s*>\s*/g, ' is greater than ')
      .replace(/(\d)\s*¢/g, '$1 cents').replace(/¢/g, ' cents')
      .replace(/(\d)\s*%/g, '$1 percent').replace(/(\d)\s*°/g, '$1 degrees')
      .replace(/(^|\s)\?(?=\s|$|[.,])/g, '$1 blank ');
    return s.replace(/\s*\u0001/g, '?').replace(/\s+([.,!?])/g, '$1').replace(/(\.\s*){2,}/g, '. ').replace(/\s+/g, ' ').trim();
  }
  /* the choices as one sentence: "Is it 5, 6, or 7?"; picture choices read their labels */
  function choices(q) {
    if (!q || !q.c || !q.c.length) return '';
    const SYM = { '<': 'less than', '>': 'greater than', '=': 'equal' };
    const cs = q.c.map(c => q.cv ? `picture ${c}` : SYM[String(c).trim()] || text(c));
    return cs.length === 1 ? cs[0] : `Is it ${cs.slice(0, -1).join(', ')}, or ${cs[cs.length - 1]}?`;
  }

  /* ---------- browser speech ---------- */
  let voice = null;
  function pickVoice() {
    const ss = root.speechSynthesis; if (!ss) return null;
    const vs = ss.getVoices().filter(v => /^en(-|_|$)/i.test(v.lang));
    if (!vs.length) return null;
    const score = v => (/natural|neural|enhanced|premium/i.test(v.name) ? 8 : 0) + (/samantha|ava|allison|zoe|google us english|aria|jenny/i.test(v.name) ? 4 : 0)
      + (v.localService ? 3 : 0) + (/en[-_]US/i.test(v.lang) ? 2 : 0) + (v.default ? 1 : 0) - (/compact|novelty|whisper|bad news|bells|zarvox|trinoids|albert|cellos/i.test(v.name) ? 20 : 0);
    return vs.sort((a, b) => score(b) - score(a))[0];
  }
  if (root.speechSynthesis && root.speechSynthesis.addEventListener) root.speechSynthesis.addEventListener('voiceschanged', () => { voice = pickVoice(); });
  /* parts: array of strings (already words) spoken in order; rate 0.5–1.5; done (optional): called once after the last part
     has been spoken (or failed), used by the lesson player (MPA-20) to move on when the caption has been read */
  function speak(parts, rate, done) {
    const ss = root.speechSynthesis; if (!ss || !root.SpeechSynthesisUtterance) return false;
    if (!voice) voice = pickVoice();
    ss.cancel();
    const list = [].concat(parts).filter(Boolean);
    list.forEach((t, i) => {
      const u = new root.SpeechSynthesisUtterance(t);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
      u.rate = Math.max(.5, Math.min(1.5, rate || .9));
      if (done && i === list.length - 1) { let once = false; u.onend = u.onerror = () => { if (!once) { once = true; done(); } }; }
      ss.speak(u);
    });
    return true;
  }
  root.MP = root.MP || {};
  root.MP.SAY = { text, choices, speak, pickVoice, fracWords };
})(typeof window !== 'undefined' ? window : globalThis);
