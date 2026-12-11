/* Back up and restore (MPA-32). Home shows a one-time notice that progress lives in this browser only, then a reminder 14
   days after the last backup (or first use). The Grown-ups page downloads a backup file (or shares it where the browser can
   share files), restores one with a preview first (a merge that never lowers or deletes, see src/core/backup.js), asks the
   browser to keep the data (persistent storage), and deletes everything on the device only after typing DELETE.

   pending: a backup file that was read and is waiting for "Restore"; message: the last result, shown on the Grown-ups page.
   Functions that finish later take a done() callback so the page can redraw. */
import * as BK from '../core/backup.js';
import { lockGate } from './gate.js';
import { canPersist, requestPersist } from '../platform/device.js';
import { download, readText, shareFile } from '../platform/files.js';
import { replaceStore, save, store, wipe } from '../state/store.js';

let bkPend = null, bkMsg = '';
const backupState = () => ({ pending: bkPend, message: bkMsg });
const cancelRestore = () => { bkPend = null; bkMsg = ''; };

/* asks once, after the first learner is created */
function askPersist(done) {
  if (store.persistAsked || !canPersist()) return;
  store.persistAsked = Date.now(); save();
  requestPersist().then(done, () => { });
}
function bkBlob() { const now = Date.now(); return { now, name: BK.fileName(now), text: JSON.stringify(BK.pack(store, now)) }; }
function bkDone(now) { store.bkAt = now; store.bkSeen = 1; delete store.bkSnooze; save(); bkMsg = '✅ Backup saved. Keep the file somewhere safe (for example email it to yourself or save it to cloud storage).'; }
function backupDownload() { const b = bkBlob(); download(b.name, b.text, 'application/json'); bkDone(b.now); }
function backupShare(done) {
  const b = bkBlob();
  shareFile(b.name, b.text, 'application/json', 'MathPath backup').then(() => { bkDone(b.now); done(); }, e => { if (e && e.name !== 'AbortError') { bkMsg = 'Sharing did not work here. Use “Back up progress” to download the file instead.'; done(); } });
}
/* a picked file: checked and parsed, then waits for "Restore" with a preview */
function backupRead(file, done) {
  bkMsg = '';
  if (!file) return;
  if (file.size > BK.MAX_BYTES) { bkPend = null; bkMsg = '❌ That file is too big to be a MathPath backup.'; return done(); }
  readText(file, (err, text) => {
    if (err) { bkPend = null; bkMsg = '❌ The file could not be read.'; return done(); }
    const res = BK.parse(text); bkPend = res.ok ? res : null; bkMsg = res.ok ? '' : '❌ ' + res.err; done();
  });
}
const restorePreview = () => (bkPend ? BK.preview(store, bkPend) : null);
/* merges the pending backup into this device; returns the merge result (added, merged, skipped learner names) */
function backupRestore() {
  if (!bkPend) return null;
  const { store: next, res } = BK.merge(store, bkPend);
  replaceStore(next); bkPend = null;
  bkMsg = `✅ Restored. ${res.added.length ? `Added: ${res.added.join(', ')}. ` : ''}${res.merged.length ? `Combined with this device: ${res.merged.join(', ')}. ` : ''}${res.skipped.length ? `Not changed (reset on this device after the backup was made): ${res.skipped.join(', ')}. ` : ''}Nothing on this device was lowered or deleted.`;
  return res;
}
/* Home notice buttons */
const backupSeen = () => { store.bkSeen = 1; save(); };
const backupLater = () => { store.bkSnooze = Date.now() + 3 * 864e5; save(); };
/* deletes every MathPath key on this device; returns false (with a message) unless the confirmation says DELETE */
function wipeAll(confirmText) {
  if (confirmText.trim() !== 'DELETE') { bkMsg = '❌ Type DELETE (in capital letters) to delete everything.'; return false; }
  wipe(); bkPend = null; bkMsg = ''; lockGate();
  return true;
}

export { askPersist, backupDownload, backupLater, backupRead, backupRestore, backupSeen, backupShare, backupState, cancelRestore, restorePreview, wipeAll };
