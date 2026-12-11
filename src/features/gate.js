/* Grown-up check (MPA-16). The Grown-ups area (dashboard, settings, reset) sits behind a 4-digit PIN chosen by the grown-up.
   The PIN is stored as a salted hash on this device only. It stays unlocked for 15 minutes. Forgot the PIN: answer a
   two-digit multiplication (easy for an adult with a phone calculator, hard for a 5–9-year-old) to clear it and choose a
   new one. Each action returns an error message for the gate screen, or '' when it worked. */
import * as DASH from '../core/dashboard.js';
import { save, store } from '../state/store.js';

const UNLOCK_MS = 15 * 60 * 1000;
let adultUntil = 0, gateMode = '', gateQ = null;
const adultOk = () => Date.now() < adultUntil;
const okPin = v => /^\d{4}$/.test(v);
const unlock = () => { adultUntil = Date.now() + UNLOCK_MS; gateMode = ''; };
const lockGate = () => { adultUntil = 0; };

/* which form the gate shows: 'set' (no PIN yet), 'enter' or 'forgot' (with its question) */
function gateState() {
  const mode = !store.pin ? 'set' : gateMode === 'forgot' ? 'forgot' : 'enter';
  if (mode === 'forgot' && !gateQ) { const a = 12 + Math.floor(Math.random() * 38), b = 12 + Math.floor(Math.random() * 18); gateQ = { t: `${a} × ${b}`, a: a * b }; }
  return { mode, q: gateQ };
}
function setPin(p1, p2) {
  if (!okPin(p1)) return 'Use exactly 4 digits.';
  if (p1 !== p2) return 'The two PINs do not match. Try again.';
  store.pinSalt = Math.random().toString(36).slice(2, 10); store.pin = DASH.pinHash(p1, store.pinSalt); save();
  unlock(); return '';
}
function enterPin(p) {
  if (DASH.pinHash(p, store.pinSalt || '') !== store.pin) return 'That PIN is not right.';
  unlock(); return '';
}
const forgotPin = () => { gateMode = 'forgot'; gateQ = null; };
const gateBack = () => { gateMode = ''; };
function resetPin(answer) {
  if (Number(answer) !== gateQ.a) { gateQ = null; return 'Not quite. Here is a new one.'; }
  delete store.pin; delete store.pinSalt; save(); gateMode = ''; gateQ = null; return '';
}
function changePin() { delete store.pin; delete store.pinSalt; save(); adultUntil = 0; }

export { adultOk, changePin, enterPin, forgotPin, gateBack, gateState, lockGate, resetPin, setPin };
