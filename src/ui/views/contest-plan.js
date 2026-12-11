/* Contest plan views (MPA-28): the countdown card on Home and the plan form and table on the Grown-ups page. */
import { gradeOf, topic } from '../../content/index.js';
import * as PLAN from '../../core/plan.js';
import { cplan, planDraft, planProg } from '../../features/contest-plan.js';
import { today } from '../../features/time.js';
import { permission } from '../../platform/notify.js';
import { me } from '../../state/store.js';
import { esc } from '../dom.js';

const planName = c => esc(PLAN.nameOf(c));
function planStepRow(w, links) {
  const tick = d => `<span class="pstep${d ? ' on' : ''}" aria-hidden="true">${d ? '✓' : ''}</span>`;
  const ts = w.t.map(x => { const t = topic(x.id); return t ? `<li>${tick(x.done)}${links && !x.done ? `<a href="#/t/${t.id}">${t.icon} ${esc(t.name)}</a>` : `${t.icon} ${esc(t.name)}`}<span class="sr">${x.done ? ' (done)' : ''}</span></li>` : ''; });
  const m = w.m ? `<li>${tick(w.m.done)}${links && !w.m.done ? `<a href="#/m/${cplan().g}?k=${w.m.k}">⏱️ ${w.m.k === 'full' ? 'Full' : 'Mini'} mock</a>` : `⏱️ ${w.m.k === 'full' ? 'Full' : 'Mini'} mock`} <span class="muted">· ${w.m.d === today() ? 'today' : PLAN.nice(w.m.d)}</span><span class="sr">${w.m.done ? ' (done)' : ''}</span></li>` : '';
  return `<ul class="psteps">${ts.join('')}${m}</ul>`;
}
function planCard() {
  const c = cplan(); if (!c) return '';
  const cd = PLAN.countdown(c, today()), g = gradeOf(c.g);
  if (!g) return '';
  if (cd.over) return `<div class="card planc"><div class="row"><span class="goalic" aria-hidden="true">🏁</span><div><b>${planName(c)} is done. Well done for preparing! 🎉</b><div class="muted">A grown-up can set the next contest on the Grown-ups page.</div></div></div></div>`;
  const pr = planProg(c), w = pr.cur, mockDay = PLAN.mockToday(c, pr, today());
  return `<div class="card planc${mockDay ? ' due' : ''}"><div class="row"><span class="goalic" aria-hidden="true">🏁</span>
    <div style="flex:1;min-width:190px"><b>${planName(c)}</b> <span class="muted">· ${PLAN.nice(c.date)}</span>
      <div class="meter pmeter" role="img" aria-label="Plan progress: ${pr.all} of ${pr.total} steps done"><i style="width:${pr.pct}%"></i></div>
      <div class="muted" style="font-size:.9rem">${pr.all} of ${pr.total} plan steps done${pr.open ? ` · ${pr.open} from earlier weeks still open` : ''}</div></div>
    <div class="streak cdown"><b>${cd.n > 1 ? cd.n : cd.today ? '🎉' : '1'}</b><small>${cd.n > 1 ? 'days to go' : cd.today ? 'contest day' : 'day to go'}</small></div></div>
    ${cd.today ? '<p style="margin:8px 0 0">Good luck today! Take your time, read every question twice, and have fun. 🍀</p>' : w ? `<div class="pweek"><b>${mockDay ? '⏰ Mock day today!' : w.last ? 'Contest week: light review, and rest the day before.' : 'This week'}</b>${planStepRow(w, true)}</div>` : '<p class="muted" style="margin:8px 0 0">The plan starts soon. Free practice until then!</p>'}
    <p class="muted" style="margin:6px 0 0;font-size:.8rem">Date entered by a grown-up. Always check the official ${planName(c)} site for changes.</p></div>`;
}
function planSettings() {
  if (!me()) return '';
  const c = cplan(), d = planDraft(), con = PLAN.contestOf(d.c), gs = con.grades.map(gradeOf).filter(Boolean);
  if (!con.grades.includes(d.g)) d.g = con.grades[0];
  const dd = PLAN.dayOf(d.date), prob = d.date ? PLAN.dateProblem(dd, today()) : null;
  const form = `<div class="pform stack">
    <div class="row"><label>Contest <select id="planC">${PLAN.CONTESTS.map(x => `<option value="${x.id}" ${x.id === d.c ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      ${d.c === 'other' ? `<label>Name <input class="txt" id="planOther" maxlength="40" value="${esc(d.other)}" placeholder="Contest name" style="width:200px"></label>` : ''}
      <label>Practise with <select id="planG">${gs.map(g => `<option value="${g.id}" ${g.id === d.g ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label></div>
    <div class="row"><label>Contest date <input class="txt" type="date" id="planDate" value="${esc(d.date)}" min="${PLAN.ymd(today() + 1)}" max="${PLAN.ymd(today() + 400)}"></label>
      <label>Mock day <select id="planWd">${PLAN.WD.map((n, i) => `<option value="${i}" ${i === d.wd ? 'selected' : ''}>${n}s</option>`).join('')}</select></label>
      <label>at <input class="txt tm" type="time" id="planAt" value="${esc(d.at)}"></label></div>
    ${prob ? `<div class="fb no" role="alert">${esc(prob)}</div>` : ''}
    <label class="row" style="gap:8px;align-items:flex-start"><input type="checkbox" id="planOk" ${d.ok ? 'checked' : ''} style="width:22px;height:22px;flex:none"> <span>I checked this date on the official ${con.url ? `<a href="${con.url}" target="_blank" rel="noopener">${esc(con.name)} site</a>` : 'contest site'}. <span class="muted">MathPath never fills in contest dates: they change every year and differ by region.</span></span></label>
    ${d.err ? `<div class="fb no" role="alert">${esc(d.err)}</div>` : ''}
    <div class="row"><button class="btn go sm" data-act="planmake" ${d.ok && dd != null && !prob && (d.c !== 'other' || d.other.trim()) ? '' : 'disabled'}>${c ? '↻ Update the plan' : '🏁 Make the plan'}</button>${c ? '<button class="btn alt sm" data-act="plancancel">Remove the plan</button>' : ''}</div></div>`;
  if (!c) return `<div class="card stack"><h3 style="margin:0">🏁 Contest plan</h3><p class="muted" style="margin:0">Preparing for a real contest? Enter its date and MathPath builds a steady weekly plan of contest topics and practice mocks up to the day (at most the last ${PLAN.MAX_WEEKS} weeks), with a countdown on the Home screen and reminders for each mock.</p>${form}</div>`;
  const pr = planProg(c), cd = PLAN.countdown(c, today());
  const rows = pr.weeks.map((w, i) => `<tr class="${w.now ? 'now' : ''}"><td class="nowrap">${w.last ? '🏁' : 'Week ' + (i + 1)}<br><small class="muted">${PLAN.nice(w.s)}–${PLAN.nice(w.e)}</small></td><td>${planStepRow(w, false)}</td><td class="nowrap">${w.past || w.now ? `${w.done}/${w.steps}` : ''}</td></tr>`).join('');
  return `<div class="card stack"><h3 style="margin:0">🏁 Contest plan: ${planName(c)} · ${esc(PLAN.nice(c.date))}</h3>
    <p style="margin:0">${esc(cd.label)}. ${pr.all} of ${pr.total} steps done (${pr.done} of ${pr.due} due so far). Practising with ${esc(gradeOf(c.g).name)}; mocks on ${PLAN.WD[c.wd]}s at ${esc(c.at)}. Weekly topics start with the skills that lost the most points in recent mocks.</p>
    <div class="row"><button class="btn alt sm" data-act="planics">📅 Add mock sessions to my calendar</button>
      <label class="row" style="gap:8px"><input type="checkbox" id="planNotify" ${c.notify && permission() === 'granted' ? 'checked' : ''} ${['none', 'denied'].includes(permission()) ? 'disabled' : ''} style="width:22px;height:22px"> 🔔 Notify on this device on mock days</label>
      <button class="btn alt sm" data-act="planrebuild">↻ Refresh this week and later</button></div>
    <p class="muted" style="margin:0;font-size:.9rem">The calendar file has one event per mock session (with an alert) and the contest day; open it and your calendar adds them. Device notifications use the quiet hours from the daily-goal reminders. Refresh re-plans from this week using the latest mock results; past weeks stay as they were.</p>
    <details><summary><b>Whole plan (${pr.weeks.length} week${pr.weeks.length === 1 ? '' : 's'})</b></summary><table class="prog ptable"><tr><th>Week</th><th>Topics and mock</th><th>Done</th></tr>${rows}</table></details>
    <details><summary><b>Change the contest or date</b></summary>${form}</details></div>`;
}

export { planCard, planSettings };
