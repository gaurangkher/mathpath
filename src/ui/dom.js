/* The screen root and tiny DOM helpers used by every view. */
const app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* navigate (the router draws the screen on hashchange) */
const go = h => { location.hash = h; };
/* value of an input by id, trimmed ('' when missing) */
const val = id => ((document.getElementById(id) || {}).value || '').trim();

export { app, esc, go, val };
