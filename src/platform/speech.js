/* Browser speech (MPA-23): picks a good English voice and speaks a list of plain-text parts. Needs speechSynthesis. */
/* ---------- browser speech ---------- */
let voice = null;
function pickVoice() {
  const ss = globalThis.speechSynthesis; if (!ss) return null;
  const vs = ss.getVoices().filter(v => /^en(-|_|$)/i.test(v.lang));
  if (!vs.length) return null;
  const score = v => (/natural|neural|enhanced|premium/i.test(v.name) ? 8 : 0) + (/samantha|ava|allison|zoe|google us english|aria|jenny/i.test(v.name) ? 4 : 0)
    + (v.localService ? 3 : 0) + (/en[-_]US/i.test(v.lang) ? 2 : 0) + (v.default ? 1 : 0) - (/compact|novelty|whisper|bad news|bells|zarvox|trinoids|albert|cellos/i.test(v.name) ? 20 : 0);
  return vs.sort((a, b) => score(b) - score(a))[0];
}
if (globalThis.speechSynthesis && globalThis.speechSynthesis.addEventListener) globalThis.speechSynthesis.addEventListener('voiceschanged', () => { voice = pickVoice(); });
/* parts: array of strings (already words) spoken in order; rate 0.5–1.5; done (optional): called once after the last part
   has been spoken (or failed), used by the lesson player (MPA-20) to move on when the caption has been read */
function speakText(parts, rate, done) {
  const ss = globalThis.speechSynthesis; if (!ss || !globalThis.SpeechSynthesisUtterance) return false;
  if (!voice) voice = pickVoice();
  ss.cancel();
  const list = [].concat(parts).filter(Boolean);
  list.forEach((t, i) => {
    const u = new globalThis.SpeechSynthesisUtterance(t);
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
    u.rate = Math.max(.5, Math.min(1.5, rate || .9));
    if (done && i === list.length - 1) { let once = false; u.onend = u.onerror = () => { if (!once) { once = true; done(); } }; }
    ss.speak(u);
  });
  return true;
}

/* stops anything being read */
const stopSpeech = () => { if (globalThis.speechSynthesis) globalThis.speechSynthesis.cancel(); };

export { speakText, stopSpeech };
