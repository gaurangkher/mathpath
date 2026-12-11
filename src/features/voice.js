/* Read-aloud (MPA-23): question HTML becomes words a voice reads correctly (src/core/speech-text.js) and is spoken at the
   device's chosen speed (src/platform/speech.js). */
import * as SAY from '../core/speech-text.js';
import { rate } from './settings.js';
import { speakText } from '../platform/speech.js';

/* parts: HTML or text strings, spoken one after another; done() after the last one. False when there is no voice. */
const speak = (parts, done) => speakText([].concat(parts).filter(Boolean).map(SAY.text), rate(), done);
const sayQ = q => speak([q.say || q.t, SAY.choices(q)]);

export { sayQ, speak };
