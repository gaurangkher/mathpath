/* The persisted store: every learner profile and the device settings, saved as one JSON value (KEY) in browser storage.

   MPA-32: progress lives only in this browser. Nothing on the device is ever thrown away silently:
     - before an upgrade changes saved data, the raw original is copied aside (mathpath:v1:before-v2);
     - data that cannot be read is copied aside (mathpath:v1:unreadable) and a warning is shown, instead of being overwritten;
     - only data older than v2 is migrated (a newer version's data is kept as it is, never cleared);
     - when the browser refuses to save (private window, storage full or blocked) a banner says so.
   Back up / restore and the "progress lives on this device" notices are in src/core/backup.js and on the Grown-ups page.

   Other modules read `store` (a live binding: it always points at the current store) and call save() after changing it.
   Only this module replaces the whole store (replaceStore after a restore, wipe). Status changes (saving failed or recovered,
   unreadable data) are reported to onStatus listeners; the UI shows them as a banner. */
import { browserStorage } from '../platform/storage.js';

const KEY = 'mathpath:v1';
let backend = null;
let store = null;
let loadWarn = '', saveErr = false;
const listeners = new Set();
const emit = () => listeners.forEach(f => f({ saveErr, loadWarn }));
const onStatus = f => { listeners.add(f); return () => listeners.delete(f); };
const storeStatus = () => ({ saveErr, loadWarn });

const emptyStore = () => ({ profiles: {}, current: null, read: false, v: 2 });

function keepAside(k, raw) { try { if (backend.getItem(k) == null) backend.setItem(k, raw); } catch (e) { } }

/* v2: the topic list was realigned to enVisionMath Common Core (2012); ids from before v2 no longer match, so their stars
   are cleared. The caller keeps the original aside first so nothing is lost for good. */
function migrate(s) {
  if (s.v >= 2) return false;
  Object.values(s.profiles).forEach(p => { if (p && typeof p === 'object') p.prog = {}; });
  s.v = 2;
  return true;
}

function load() {
  let raw = null;
  try { raw = backend.getItem(KEY); } catch (e) { saveErr = true; }
  if (raw) {
    try {
      const s = JSON.parse(raw);
      if (s && typeof s === 'object' && s.profiles && typeof s.profiles === 'object') {
        if (!(s.v >= 2)) keepAside(KEY + ':before-v2', raw);
        migrate(s);
        return s;
      }
    } catch (e) { }
    keepAside(KEY + ':unreadable', raw); loadWarn = 'unreadable';
  }
  return emptyStore();
}

/* called once at start-up (src/main.js); tests pass a memoryStorage() */
function initStore(be = browserStorage()) {
  backend = be; loadWarn = ''; saveErr = false;
  store = load();
  if (!store.since) store.since = Date.now();
  return store;
}

function save() {
  try { backend.setItem(KEY, JSON.stringify(store)); if (saveErr) { saveErr = false; emit(); } }
  catch (e) { if (!saveErr) { saveErr = true; emit(); } }
}

/* after a restore: the merged store replaces the current one */
function replaceStore(next) { store = next; save(); }

/* "Delete all MathPath data on this device": every key of ours, including the copies kept aside */
function wipe() {
  try { backend.keys().filter(k => k === KEY || k.indexOf(KEY + ':') === 0).forEach(k => backend.removeItem(k)); } catch (e) { }
  store = { ...emptyStore(), since: Date.now() };
  save();
}

function dismissLoadWarn() { loadWarn = ''; emit(); }

/* the current learner's profile (undefined until someone is picked) */
const me = () => store.profiles[store.current];

export { KEY, dismissLoadWarn, initStore, me, migrate, onStatus, replaceStore, save, store, storeStatus, wipe };
