/* MathPath read-aloud (MPA-23): turns question HTML into words a speech voice reads correctly, and picks a good voice.
   Pure text functions (MP.SAY.text, MP.SAY.choices) can be tested in Node; MP.SAY.speak needs a browser with speechSynthesis.

   Maths read out:  3/4 → "3 fourths", 1/2 → "1 half", 2 1/3 → "2 and 1 third", the fraction widget (<span class="fr">) too
                    − / minus between numbers → "minus", × → "times", ÷ → "divided by", = → "equals",
                    < / > between numbers → "is less than" / "is greater than", 10<sup>3</sup> → "10 to the power of 3",
                    ¢ → "cents", % → "percent", ° → "degrees", the blank ({_} or ?) → "blank"
   Voices: prefers a natural / enhanced voice in the text's language, and one stored on the device (localService), which also
   works offline. Speed: 0.7 (slow), 0.9 (normal) or 1.1 (fast), set on the Grown-ups page.
   Spanish (MPA-25): text(html, 'es') and choices(q, 'es') read the maths in Spanish (3/4 → "3 cuartos", − → "menos", the blank →
   "cuánto"); the words around it are translated before (MP.I18N.html in app.js). speak() takes parts as strings (English) or
   { text, lang } and picks a voice per language (es-US, then es-MX, then any Spanish voice).                          */
(function (root) {
  'use strict';
  const ORD = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 7: ['seventh', 'sevenths'],
    8: ['eighth', 'eighths'], 9: ['ninth', 'ninths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'], 100: ['hundredth', 'hundredths'], 1000: ['thousandth', 'thousandths'] };
  const ordinal = d => ORD[d] || [d + 'th', d + 'ths'];
  const fracWords = (n, d) => { const w = ordinal(+d); return `${n} ${+n === 1 ? w[0] : w[1]}`; };
  const ORD_ES = { 2: ['medio', 'medios'], 3: ['tercio', 'tercios'], 4: ['cuarto', 'cuartos'], 5: ['quinto', 'quintos'], 6: ['sexto', 'sextos'], 7: ['séptimo', 'séptimos'],
    8: ['octavo', 'octavos'], 9: ['noveno', 'novenos'], 10: ['décimo', 'décimos'], 12: ['doceavo', 'doceavos'], 100: ['centésimo', 'centésimos'], 1000: ['milésimo', 'milésimos'] };
  const fracEs = (n, d) => { const w = ORD_ES[+d] || [d + 'avo', d + 'avos']; return `${n} ${+n === 1 ? w[0] : w[1]}`; };

  function text(html, lang) {
    if (lang === 'es') return textEs(html);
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
  function textEs(html) {
    let s = String(html || '');
    s = s.replace(/<span class="fr"><b>([^<]*)<\/b><i>([^<]*)<\/i><\/span>/g, ' $1/$2 ')
      .replace(/<sup>(\d+)<\/sup>/g, ' elevado a $1 ')
      .replace(/<br\s*\/?>|<\/(p|div|li|ol|ul)>/gi, '. ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
    s = s.replace(/\s*\{_\}\s*$/, m => /[?.!:]\s*$/.test(s.slice(0, s.length - m.length)) ? '' : '\u0001').replace(/\{_\}/g, ' cuánto ');
    s = s.replace(/\b(\d+) (\d+)\/(\d+)\b/g, (m, w, n, d) => `${w} y ${fracEs(n, d)}`)
      .replace(/(^|[^\d/])(\d+)\/(\d+)(?![\d/])/g, (m, pre, n, d) => `${pre}${fracEs(n, d)}`);
    s = s.replace(/\s*[−–]\s*/g, ' menos ')
      .replace(/(\d|\))\s*-\s*(?=\d|\()/g, '$1 menos ')
      .replace(/\s*×\s*/g, ' por ').replace(/\s*÷\s*/g, ' dividido entre ')
      .replace(/\s*=\s*/g, ' es igual a ')
      .replace(/\s*\+\s*/g, ' más ')
      .replace(/\s*<\s*/g, ' es menor que ').replace(/\s*>\s*/g, ' es mayor que ')
      .replace(/(\d)\s*¢/g, '$1 centavos').replace(/¢/g, ' centavos')
      .replace(/(\d)\s*%/g, '$1 por ciento').replace(/(\d)\s*°/g, '$1 grados')
      .replace(/(^|\s)\?(?=\s|$|[.,])/g, '$1 cuánto ');
    return s.replace(/\s*\u0001/g, ' cuánto?').replace(/\s+([.,!?])/g, '$1').replace(/(\.\s*){2,}/g, '. ').replace(/\s+/g, ' ').trim();
  }
  /* the choices as one sentence: "Is it 5, 6, or 7?"; picture choices read their labels. lang 'es': "¿Es 5, 6 o 7?",
     tr: translates a word choice (MP.I18N.t) */
  function choices(q, lang, tr) {
    if (!q || !q.c || !q.c.length) return '';
    if (lang === 'es') {
      const SYM = { '<': 'menor que', '>': 'mayor que', '=': 'igual' };
      const cs = q.c.map(c => q.cv ? `dibujo ${c}` : SYM[String(c).trim()] || textEs(tr ? tr(String(c)) : c));
      return cs.length === 1 ? cs[0] : `¿Es ${cs.slice(0, -1).join(', ')} o ${cs[cs.length - 1]}?`;
    }
    const SYM = { '<': 'less than', '>': 'greater than', '=': 'equal' };
    const cs = q.c.map(c => q.cv ? `picture ${c}` : SYM[String(c).trim()] || text(c));
    return cs.length === 1 ? cs[0] : `Is it ${cs.slice(0, -1).join(', ')}, or ${cs[cs.length - 1]}?`;
  }

  /* ---------- browser speech ---------- */
  const voices = {};
  function pickVoice(lang) {
    lang = lang || 'en';
    const ss = root.speechSynthesis; if (!ss) return null;
    const vs = ss.getVoices().filter(v => new RegExp('^' + lang + '(-|_|$)', 'i').test(v.lang));
    if (!vs.length) return null;
    const pref = lang === 'es' ? /paulina|monica|mónica|juan|google español de estados unidos|sabina|dalia|jorge/i : /samantha|ava|allison|zoe|google us english|aria|jenny/i;
    const home = lang === 'es' ? /es[-_]US/i : /en[-_]US/i, near = lang === 'es' ? /es[-_](MX|419)/i : /^$/;
    const score = v => (/natural|neural|enhanced|premium/i.test(v.name) ? 8 : 0) + (pref.test(v.name) ? 4 : 0)
      + (v.localService ? 3 : 0) + (home.test(v.lang) ? 2 : near.test(v.lang) ? 1.5 : 0) + (v.default ? 1 : 0) - (/compact|novelty|whisper|bad news|bells|zarvox|trinoids|albert|cellos/i.test(v.name) ? 20 : 0);
    return vs.sort((a, b) => score(b) - score(a))[0];
  }
  if (root.speechSynthesis && root.speechSynthesis.addEventListener) root.speechSynthesis.addEventListener('voiceschanged', () => { Object.keys(voices).forEach(k => delete voices[k]); });
  /* parts: array of strings (already words) spoken in order; rate 0.5–1.5; done (optional): called once after the last part
     has been spoken (or failed), used by the lesson player (MPA-20) to move on when the caption has been read */
  function speak(parts, rate, done) {
    const ss = root.speechSynthesis; if (!ss || !root.SpeechSynthesisUtterance) return false;
    ss.cancel();
    const list = [].concat(parts).filter(p => p && (typeof p === 'string' || p.text));
    list.forEach((p, i) => {
      const t = typeof p === 'string' ? p : p.text, lang = (typeof p === 'string' ? 'en' : p.lang) || 'en';
      if (!(lang in voices)) voices[lang] = pickVoice(lang);
      const voice = voices[lang], u = new root.SpeechSynthesisUtterance(t);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = lang === 'es' ? 'es-US' : 'en-US';
      u.rate = Math.max(.5, Math.min(1.5, rate || .9));
      if (done && i === list.length - 1) { let once = false; u.onend = u.onerror = () => { if (!once) { once = true; done(); } }; }
      ss.speak(u);
    });
    return true;
  }
  root.MP = root.MP || {};
  root.MP.SAY = { text, choices, speak, pickVoice, fracWords, fracEs };
})(typeof window !== 'undefined' ? window : globalThis);
