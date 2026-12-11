
/* whether the browser agreed to keep our data (MPA-32), filled in after the page is drawn */
import { backupState, restorePreview } from '../../../features/backup.js';
import { canShareFiles, persisted } from '../../../platform/device.js';
import { store } from '../../../state/store.js';
import { esc } from '../../dom.js';

function persistState() {
  const el = document.getElementById('persistState'); if (!el) return;
  const p = persisted();
  if (!p) { el.textContent = 'This browser does not say whether it keeps site data, so back up now and then.'; return; }
  p.then(on => { el.textContent = on ? '✅ The browser has agreed to keep MathPath’s data (it will not clear it to save space).' : 'The browser may clear MathPath’s data if the device runs low on space, or after a long time unused (Safari). A backup file keeps it safe.'; }, () => { });
}
function bkHtml() {
  const { pending: bkPend, message: bkMsg } = backupState();
  const when = store.bkAt ? new Date(store.bkAt).toLocaleDateString() : 'never';
  const prev = restorePreview();
  const ACT = { add: 'New learner: added', merge: 'Combined (higher stars kept)', skip: 'Not changed: reset here after this backup' };
  const pv = prev ? `<div class="bkprev" role="region" aria-label="Restore preview"><p style="margin:0"><b>Backup from ${new Date(bkPend.at).toLocaleString()}</b>. Restoring adds to what is on this device. It never lowers stars or deletes anything.</p>
    <table class="prog"><tr><th>Learner</th><th>Stars in the file</th><th>On this device</th><th>After restoring</th><th></th></tr>${prev.map(r => `<tr><td>${esc(r.av)} ${esc(r.name)}</td><td>★ ${r.inFile}</td><td>${r.onDevice == null ? '–' : '★ ' + r.onDevice}</td><td>★ ${r.after}</td><td class="muted">${ACT[r.act]}</td></tr>`).join('')}</table>
    <div class="row"><button class="btn go sm" data-act="bkrestore">📥 Restore</button><button class="btn alt sm" data-act="bkcancel">Cancel</button></div></div>` : '';
  return `<div class="card stack bkcard"><h3 style="margin:0">💾 Back up and restore</h3>
    <p style="margin:0">Progress, stars, review lists and mock results are stored <b>only in this browser on this device</b>. Clearing browsing data, a private window or a new device starts empty. A backup file brings everything back on any device.</p>
    <p class="muted" style="margin:0">Last backup: <b>${when}</b>. <span id="persistState"></span></p>
    ${bkMsg ? `<div class="fb ${/^❌/.test(bkMsg) ? 'no' : 'ok'}" role="status" style="margin:0">${esc(bkMsg)}</div>` : ''}
    <div class="row"><button class="btn go sm" data-act="bkdown">⬇️ Back up progress</button>${canShareFiles() ? '<button class="btn alt sm" data-act="bkshare">📤 Share a backup</button>' : ''}
      <label class="btn alt sm bkpick">📥 Restore from backup<input type="file" id="bkFile" accept=".json,application/json" class="sr"></label></div>
    ${pv}
    <p class="muted" style="margin:0;font-size:.85rem">The backup holds every learner’s progress on this device. It does not hold the grown-up PIN or device settings. Cloud sync across devices will come with parent accounts.</p>
    <details class="bkdel"><summary>🗑️ Delete all MathPath data on this device</summary>
      <p style="margin:6px 0">This removes every learner, all stars and settings from this browser. It cannot be undone, so back up first if you might want them again. Type <b>DELETE</b> to confirm.</p>
      <div class="row"><input class="txt" id="delConfirm" autocomplete="off" aria-label="Type DELETE to confirm" style="max-width:180px"><button class="btn warn sm" data-act="bkwipe">Delete everything</button></div></details></div>`;
}

export { bkHtml, persistState };
