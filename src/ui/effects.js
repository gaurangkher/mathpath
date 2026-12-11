/* Page-wide effects outside the #app screen: the warning bar, display-option classes, confetti and the learner chip. */
import { a11y, calm } from '../features/settings.js';
import { me, storeStatus } from '../state/store.js';

/* MPA-32: shown when the browser is not saving, or saved data could not be read */
function warnBar({ saveErr, loadWarn } = storeStatus()) {
  const w = document.getElementById('warn'); if (!w) return;
  const msg = saveErr ? '⚠️ This browser is not saving progress (a private window, full storage or blocked site data). Stars earned now will be gone when MathPath is closed. A grown-up can open MathPath in a normal window, or back up progress on the Grown-ups page.'
    : loadWarn === 'unreadable' ? '⚠️ Saved progress on this device could not be read, so MathPath started fresh. The old data was kept aside, not deleted. If you have a backup file, a grown-up can restore it on the Grown-ups page.' : '';
  w.hidden = !msg; w.innerHTML = msg ? `<span>${msg}</span>${loadWarn && !saveErr ? '<button class="btn alt sm" data-act="warnok">OK</button>' : ''}` : '';
}
/* MPA-24: display options as classes on <html> (styles in styles/a11y.css) */
function applyA11y() {
  const o = a11y(), c = document.documentElement.classList;
  c.toggle('a11y-lg', o.size === 'lg'); c.toggle('a11y-xl', o.size === 'xl'); c.toggle('a11y-easy', o.font === 'easy');
  c.toggle('a11y-calm', o.motion === 'calm'); c.toggle('a11y-hc', o.contrast === 'high');
  const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', o.contrast === 'high' ? '#000000' : '#4f5bd5');
}
/* confetti for a right answer or a good round (never with reduced motion) */
function burst() {
  if (calm()) return;
  const fx = document.getElementById('fx'), em = ['🎉', '⭐', '✨', '🌟', '🎈'];
  for (let i = 0; i < 22; i++) {
    const s = document.createElement('span'); s.className = 'conf'; s.textContent = em[i % em.length];
    s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * .5 + 's';
    fx.appendChild(s); setTimeout(() => s.remove(), 2600);
  }
}
/* the learner chip in the top bar */
function setChip() {
  const c = document.getElementById('profileChip');
  c.textContent = me() ? `${me().av} ${me().name}` : '👋 Who’s playing?';
}

export { applyA11y, burst, setChip, warnBar };
