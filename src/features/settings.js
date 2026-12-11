/* Device settings (not per learner): display options and read-aloud.

   Display options (MPA-24), store.a11y: size 'lg' | 'xl', font 'easy' (dyslexia-friendly spacing and a plain sans-serif),
   motion 'calm' (no confetti, no animations) and contrast 'high'. Applied as classes on <html> (src/ui/effects.js); the
   device's reduce-motion setting is always respected as well. Reached from the "Aa" button, without the grown-up PIN.

   Read-aloud (MPA-23): store.readMode 'auto' (default: on for Kindergarten and Grade 1 topics), 'on' (every grade) or 'off';
   store.rate 'slow' | 'normal' | 'fast'. */
import { prefersReducedMotion } from '../platform/device.js';
import { save, store } from '../state/store.js';

const A11Y = {
  size: { label: 'Text size', opts: [['', 'Normal'], ['lg', 'Large'], ['xl', 'Extra large']] },
  font: { label: 'Font', opts: [['', 'Standard'], ['easy', 'Easy-read (dyslexia-friendly spacing)']] },
  motion: { label: 'Motion', opts: [['', 'Normal'], ['calm', 'Reduced: no confetti or moving effects']] },
  contrast: { label: 'Colors', opts: [['', 'Standard'], ['high', 'High contrast']] }
};
const a11y = () => store.a11y || {};
function setA11y(key, value) { const o = Object.assign({}, a11y()); o[key] = value; Object.keys(o).forEach(k => { if (!o[k]) delete o[k]; }); store.a11y = o; save(); }
const calm = () => a11y().motion === 'calm' || prefersReducedMotion();

const RATES = { slow: .7, normal: .9, fast: 1.1 };
const rate = () => RATES[store.rate] || .9;
const readMode = () => store.readMode || (store.read ? 'on' : 'auto');
const readOn = t => { const m = readMode(); return m === 'on' || (m === 'auto' && !!t && (t.g === 'K' || t.g === '1')); };
function setReadMode(m) { store.readMode = m; delete store.read; save(); }
function setRate(r) { store.rate = r; save(); }
/* MPA-42: grown-up notes on lesson pages */
function setNotes(on) { store.notes = on; save(); }
const paperSize = v => { store.paper = v; save(); };

export { A11Y, a11y, calm, paperSize, rate, readMode, readOn, setA11y, setNotes, setRate, setReadMode };
