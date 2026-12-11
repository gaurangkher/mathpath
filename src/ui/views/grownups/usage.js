
/* ---------- usage counts card (MPA-33) ---------- */
import * as AN from '../../../core/analytics.js';
import { today } from '../../../features/time.js';
import { usageSummary } from '../../../features/usage.js';
import { store } from '../../../state/store.js';
import { esc } from '../../dom.js';

/* the last result of a switch or copy, shown on the card */
let anMsg = '';
const setAnMsg = m => { anMsg = m; };
function anHtml() {
  const a = store.an, onNow = AN.on(a), sum = onNow ? usageSummary() : null;
  const nW = sum ? Object.keys(sum.weeks).length : 0;
  return `<div class="card stack ancard"><h3 style="margin:0">📊 Help improve MathPath (optional)</h3>
    <p style="margin:0">If you turn this on, MathPath counts how it is used on this device (rounds started and finished, levels chosen, topics completed, where rounds are left early, and whether accuracy improves when a topic is practised again). The counts help decide what to build next. It is off unless you turn it on.</p>
    <label class="row"><input type="checkbox" id="anToggle" ${onNow ? 'checked' : ''} style="width:22px;height:22px"> Count usage on this device</label>
    <details><summary><b>What is counted, and what is not</b></summary><ul style="margin:6px 0">
      <li>Only weekly totals for this whole device. No list of what happened when, no times of day.</li>
      <li>No names, no typed text, no answers, no device or learner ID.</li>
      <li><b>Nothing is sent anywhere.</b> MathPath has no server. You can look at the exact summary below and, if you want, download it and share it with the MathPath team yourself.</li>
      <li>Turning this off deletes the counts. “Delete all MathPath data” also deletes them.</li></ul></details>
    ${anMsg ? `<div class="fb ok" role="status" style="margin:0">${anMsg}</div>` : ''}
    ${onNow ? `<p class="muted" style="margin:0">Counting since ${new Date((a.since || today()) * 864e5).toLocaleDateString(undefined, { timeZone: 'UTC' })} · ${nW} week${nW === 1 ? '' : 's'} so far (the last ${AN.KEEP_WEEKS} weeks are kept).</p>
    <details><summary><b>See the exact summary</b></summary><pre class="ansum" tabindex="0" aria-label="Usage summary">${esc(JSON.stringify(sum, null, 1))}</pre></details>
    <div class="row"><button class="btn alt sm" data-act="andown">⬇️ Download the summary</button><button class="btn alt sm" data-act="ancopy">📋 Copy it</button></div>` : ''}</div>`;
}

export { anHtml, setAnMsg };
