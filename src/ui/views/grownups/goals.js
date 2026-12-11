/* Grown-ups: daily goal and reminder settings (MPA-14). */
import * as HABIT from '../../../core/habit.js';
import { goalState, remind } from '../../../features/goals.js';
import { permission } from '../../../platform/notify.js';
import { me } from '../../../state/store.js';
import { esc } from '../../dom.js';

function goalSettings() {
  if (!me()) return '';
  const g = goalState(), r = remind(), quiet = HABIT.inQuiet(r.at, r.qs, r.qe), perm = permission();
  const tm = (id, v, label) => `<label>${label} <input class="txt tm" type="time" id="${id}" value="${esc(v)}"></label>`;
  return `<div class="card stack"><h3 style="margin:0">🎯 Daily goal and reminders</h3>
    <div class="row"><label>Daily goal for ${esc(me().name)} <select id="goalN">${[1, 2, 3].map(n => `<option value="${n}" ${n === g.n ? 'selected' : ''}>${n} short round${n > 1 ? 's' : ''} (about ${n * 5} min)</option>`).join('')}</select></label></div>
    <p class="muted" style="margin:0">Today: ${g.done} of ${g.n} rounds. Current streak: ${g.s.n} goal day${g.s.n === 1 ? '' : 's'}${g.s.grace ? ` (including ${g.s.grace} rest day${g.s.grace > 1 ? 's' : ''})` : ''}; best: ${g.best}. One missed day in a row is a rest day and never resets the streak, and nothing is ever taken away.</p>
    <label class="row"><input type="checkbox" id="remindOn" ${r.on ? 'checked' : ''} style="width:22px;height:22px"> Remind us to practise</label>
    ${r.on ? `<div class="row">${tm('remindAt', r.at, 'Reminder time')}${tm('remindQs', r.qs, 'Quiet hours from')}${tm('remindQe', r.qe, 'to')}</div>
      ${quiet ? '<div class="fb no" role="alert">That reminder time is inside the quiet hours, so no reminder will be sent. Pick an earlier time or change the quiet hours.</div>' : ''}
      <div class="row"><button class="btn alt sm" data-act="remindics" ${quiet ? 'disabled' : ''}>📅 Add a daily reminder to my calendar</button>
      <label class="row" style="gap:8px"><input type="checkbox" id="remindNotify" ${r.notify && perm === 'granted' ? 'checked' : ''} ${perm === 'none' || perm === 'denied' ? 'disabled' : ''} style="width:22px;height:22px"> 🔔 Notify on this device</label></div>
      <p class="muted" style="margin:0;font-size:.9rem">The calendar reminder works on any phone or computer: open the downloaded file and your calendar adds a daily 10-minute event at that time. Device notifications are sent at the reminder time while MathPath is open or installed, only on days the goal is not done yet, and never in quiet hours.${perm === 'denied' ? ' <b>Notifications are blocked for MathPath in this browser’s settings.</b>' : perm === 'none' ? ' This browser does not support notifications.' : ''} Nothing is sent to a server; push and email reminders need parent accounts (coming with cloud sync).</p>` : ''}</div>`;
}

export { goalSettings };
