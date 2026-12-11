/* Display options screen (MPA-24): text size, easy-read font, reduced motion and high contrast for this device. */
import { A11Y, a11y } from '../../features/settings.js';
import { app } from '../dom.js';

function viewDisplay() {
  const o = a11y();
  app.innerHTML = `<a class="crumb" href="#/">← Home</a><div class="card stack"><h1 style="margin:0">Display options</h1>
    <p class="muted" style="margin:0">Make MathPath easier to see and read on this device. Changes apply straight away.</p>
    ${Object.keys(A11Y).map(k => `<fieldset class="a11yset"><legend>${A11Y[k].label}</legend>${A11Y[k].opts.map(([v, l]) => `<label class="opt"><input type="radio" name="a11y-${k}" value="${v}" ${(o[k] || '') === v ? 'checked' : ''}> ${l}</label>`).join('')}</fieldset>`).join('')}
    <div class="card a11yprev" aria-label="Preview"><b>Preview:</b> Mia has 8 apples. She gives 3 away. How many apples are left? <span class="blank">?</span></div>
    <p class="muted" style="margin:0;font-size:.9rem">Reduced motion is also turned on automatically when this device asks for less motion. Read-aloud settings are on the Grown-ups page.</p>
    <div class="row"><a class="btn go" href="#/">✔ Done</a></div></div>`;
}

export { viewDisplay };
