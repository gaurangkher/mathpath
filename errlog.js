/* MathPath problem log (MPA-31): crash reporting that collects no personal data and sends nothing.

   Loaded first, so it also sees a script that fails to load or parse. Every uncaught error, unhandled promise rejection and
   script that did not load is kept on this device under its own key (mathpath:v1:errors), not in the learner data or in
   backup files. The Grown-ups page lists the problems; a grown-up can copy the list and send it to the team, or clear it.
   "Delete all MathPath data" clears it too. Nothing is sent automatically, the same rule as usage counts (docs/analytics.md).

   One entry:  { m: message, w: 'app.js:120:8', p: 'q/g2_8' (screen), v: build version, b: 'Chrome 128 / Android', n: times, d: last day }
   The same problem is one entry with a count. At most MAX entries, newest kept.
   What is left out on purpose: time of day, learner names (replaced by "(name)"), quoted text unless it is a plain code word,
   e-mail addresses, web addresses, anything typed into a screen's address after "?", and the full browser user agent. */
(function (root) {
  'use strict';
  const KEY = 'mathpath:v1:errors', MAX = 20, LEN = 160;
  const VERSION = 'dev';   /* stamped by scripts/build.py */
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);

  /* names: learner names on this device. A JSON or type error can quote saved data, so quoted text goes unless it looks like code. */
  function clean(msg, names) {
    let s = String(msg == null ? '' : msg).slice(0, 1000).replace(/\s+/g, ' ').trim();
    (names || []).map(n => String(n || '').trim()).filter(Boolean).sort((a, b) => b.length - a.length)
      .forEach(n => { s = s.replace(new RegExp('(^|[^\\p{L}\\p{N}_$])' + reEsc(n) + '(?![\\p{L}\\p{N}_$])', 'giu'), '$1(name)'); });
    s = s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(email)').replace(/\b(?:https?|file|blob|data|chrome-extension|capacitor):[^\s"')]+/gi, u => '(' + (file(u) || 'link') + ')');
    /* a JSON error quotes the saved data itself, quotes and all: drop everything between the first and the last quote */
    if (/JSON/.test(s)) s = s.replace(/["'“].*["'”]/, '"…"');
    s = s.replace(/"([^"]*)"|'([^']*)'|`([^`]*)`|“([^”]*)”/g, (m, a, b, c, d) => { const t = a != null ? a : b != null ? b : c != null ? c : d; return /^([A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*|.)$/.test(t) && t.length <= 40 ? m : '"…"'; });
    /* an opening quote with no end (the browser cut the message): drop the rest */
    s = s.replace(/(^|[\s(,:])["“`][^"”`]*$/, (m, a) => /["”`]$/.test(m) ? m : a + '"…"');
    return s.slice(0, LEN) || 'Unknown error';
  }
  /* the file name only: no address, folder or query */
  function file(src) { const m = String(src || '').split(/[?#]/)[0].match(/([\w.-]+\.(?:js|css|html|webmanifest))$/i); return m ? m[1] : ''; }
  /* the screen, as its route name and topic id: '#/q/g2_8?l=1' → 'q/g2_8'. Anything that is not a short code word is left out. */
  function screen(hash) { const p = String(hash || '').replace(/^#/, '').split('?')[0].split('/').filter(Boolean); return p.slice(0, 2).filter(x => /^[A-Za-z0-9_]{1,12}$/.test(x)).join('/') || 'home'; }
  /* browser family with its main version, and the kind of device: enough to repeat the problem, too coarse to tell devices apart */
  function browser(ua) {
    ua = String(ua || '');
    const f = [['Edge', /Edg\w*\/(\d+)/], ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/(\d+).*Safari/]].find(x => x[1].test(ua));
    const os = /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /CrOS/.test(ua) ? 'ChromeOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'other';
    return `${f ? `${f[0]} ${ua.match(f[1])[1]}` : 'other browser'} / ${os}`;
  }
  /* pure: the list with one more problem (same message, place and build = one entry with a count) */
  function push(list, e) {
    const same = x => x.m === e.m && x.w === e.w && x.v === e.v, old = list.find(same);
    return list.filter(x => !same(x)).concat(Object.assign({}, e, { n: Math.min(9999, ((old && old.n) || 0) + 1) })).slice(-MAX);
  }
  /* pure: only well-formed entries, whatever is in storage */
  function valid(x) {
    if (!Array.isArray(x)) return [];
    const str = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';
    return x.filter(e => isObj(e) && typeof e.m === 'string' && e.n >= 1).slice(-MAX).map(e => ({ m: str(e.m, LEN), w: str(e.w, 60), p: str(e.p, 30), v: str(e.v, 40), b: str(e.b, 60), n: Math.floor(+e.n) || 1, d: /^\d{4}-\d\d-\d\d$/.test(e.d) ? e.d : '' }));
  }
  const text = list => `MathPath problem report (${list.length})\n\n` + list.slice().reverse().map(e => `${e.d} · ${e.n}× · ${e.m}\n  at ${e.w || '?'} · screen ${e.p} · version ${e.v} · ${e.b}`).join('\n\n');

  /* ---------- browser part ---------- */
  function read() { try { return valid(JSON.parse(root.localStorage.getItem(KEY))); } catch (e) { return []; } }
  function names() { try { const s = JSON.parse(root.localStorage.getItem('mathpath:v1')); return Object.entries(s.profiles || {}).flatMap(([k, p]) => [k, p && p.name]); } catch (e) { return []; } }
  let seen = 0;
  function log(msg, src, line, col) {
    if (++seen > 200) return;   /* a problem that repeats in a loop must not keep the device busy */
    try {
      const d = new Date(), f = file(src), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const e = { m: clean(msg, names()), w: f ? f + (line ? `:${line}:${col || 0}` : '') : '', p: screen(root.location && root.location.hash), v: VERSION, b: browser(root.navigator && root.navigator.userAgent), d: day };
      root.localStorage.setItem(KEY, JSON.stringify(push(read(), e)));
    } catch (x) { }
    rescue();
  }
  /* a problem that left the page empty (a script that did not load, or an error before the first screen): say so and offer a way out */
  function rescue() {
    const doc = root.document; if (!doc) return;
    const look = () => setTimeout(() => {
      const a = doc.getElementById('app'); if (!a || a.innerHTML.trim()) return;
      a.innerHTML = '<div class="card stack" id="rescue"><h1 style="margin:0">Something went wrong</h1><p style="margin:0">MathPath could not open. Stars and progress are still saved on this device.</p><div class="row"><button class="btn" id="rescueBtn">Try again</button></div></div>';
      doc.getElementById('rescueBtn').addEventListener('click', () => { root.location.hash = ''; root.location.reload(); });
    }, 300);
    if (doc.readyState === 'complete') look(); else root.addEventListener('load', look, { once: true });
  }
  function clear() { try { root.localStorage.removeItem(KEY); } catch (e) { } }
  /* first file:line:col in a stack (Chrome, Firefox and Safari formats) */
  function place(err) { const m = String((err && err.stack) || '').match(/((?:https?|file|capacitor):[^\s()]+?):(\d+):(\d+)/); return m ? [m[1], +m[2], +m[3]] : ['', 0, 0]; }
  if (root.document && root.addEventListener) {
    root.addEventListener('error', e => {
      const el = e.target;
      if (el && el !== root && el.tagName) {   /* a file of the app that did not load (capture phase; these do not bubble) */
        if (el.tagName === 'SCRIPT' || el.tagName === 'LINK') log('File did not load', el.src || el.href);
        return;
      }
      /* "ResizeObserver loop" is a harmless browser notice; "Script error." with no file comes from a browser extension */
      if (/^ResizeObserver loop/.test(e.message) || (!e.filename && /^Script error\.?$/.test(e.message))) return;
      if (/-extension:/.test(e.filename || '')) return;
      log(e.message || (e.error && e.error.message), e.filename, e.lineno, e.colno);
    }, true);
    root.addEventListener('unhandledrejection', e => { const r = e.reason; if (r && r.name === 'AbortError') return; log(isObj(r) || r instanceof Error ? `${r.name || 'Error'}: ${r.message || ''}` : r, ...place(r)); });
  }
  root.MPERR = { KEY, MAX, VERSION, clean, file, screen, browser, push, valid, text, read, log, clear };
})(typeof window !== 'undefined' ? window : globalThis);
