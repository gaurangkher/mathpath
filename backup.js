/* MathPath back up and restore (MPA-32): progress lives only in this browser's localStorage, so clearing site data, a private
   window or a new device loses it. Until cloud sync exists (MPA-29 / MPA-37), a grown-up can download a backup file and restore
   it on any device. Pure functions (no DOM), tested in scripts/unit_test.js.

   Backup file:  { app: 'MathPath', kind: 'mathpath-backup', v: 1, at: <ms>, data: { v, profiles, reports } }
                 Learner progress only. Device settings (grown-up PIN, display options, reminders, read-aloud) are not in it,
                 so a restore never changes the PIN on the device it is restored to.
   Restore is a MERGE that never lowers or deletes anything on the device:
     - a learner that is only in the backup is added;
     - a learner on both: stars and level stars take the higher value, round counts the higher, review items and mix-ups are
       joined (the device's own review schedule wins for an item on both), round logs and mock histories are joined without
       duplicates, goal days joined, garden points and play-mode counters take the higher value, the better fact-game best wins;
     - a learner reset on this device AFTER the backup was made is left alone (p.resetAt), so an old backup cannot bring back
       stars a grown-up chose to clear.
   parse() rejects anything that is not a MathPath backup (wrong kind, too big, too deep, bad names) and drops keys such as
   __proto__ / constructor / prototype, so a hostile file cannot change the app's objects. */
(function (root) {
  'use strict';
  const KIND = 'mathpath-backup', VER = 1, MAX_BYTES = 5e6, MAX_DEPTH = 12, MAX_ARR = 5000, MAX_STR = 4000, MAX_PROFILES = 40;
  const LOG_MAX = 400, MOCK_MAX = 60, REP_MAX = 50, REMIND_DAYS = 14, DAY = 864e5;
  const BAD = new Set(['__proto__', 'constructor', 'prototype']);
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const num = v => typeof v === 'number' && isFinite(v) ? v : 0;

  /* a JSON value copied with limits; returns undefined for anything not allowed */
  function clean(v, depth) {
    if (depth > MAX_DEPTH) throw new Error('deep');
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return isFinite(v) ? v : undefined;
    if (typeof v === 'string') return v.length > MAX_STR ? v.slice(0, MAX_STR) : v;
    if (Array.isArray(v)) { if (v.length > MAX_ARR) throw new Error('big'); return v.map(x => clean(x, depth + 1)).filter(x => x !== undefined); }
    if (typeof v === 'object') {
      const o = {};
      Object.keys(v).forEach(k => { if (BAD.has(k)) return; const c = clean(v[k], depth + 1); if (c !== undefined) o[k] = c; });
      return o;
    }
    return undefined;
  }
  const okName = n => typeof n === 'string' && n.trim().length > 0 && n.length <= 16 && !BAD.has(n);
  function cleanProfile(name, p) {
    const o = clean(p, 1);
    o.name = name;
    if (typeof o.av !== 'string' || !o.av || o.av.length > 8) o.av = '🦊';
    if (!isObj(o.prog)) o.prog = {};
    return o;
  }

  /* ---------- make a backup ---------- */
  function pack(store, now) {
    const profiles = {};
    Object.keys((store && store.profiles) || {}).forEach(n => { profiles[n] = JSON.parse(JSON.stringify(store.profiles[n])); });
    return { app: 'MathPath', kind: KIND, v: VER, at: now, data: { v: (store && store.v) || 2, profiles, reports: (store && store.reports) || [] } };
  }
  const fileName = now => { const d = new Date(now); return `mathpath-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; };

  /* ---------- read a backup file ---------- */
  function parse(text) {
    const bad = err => ({ ok: false, err });
    if (typeof text !== 'string' || !text.trim()) return bad('The file is empty.');
    if (text.length > MAX_BYTES) return bad('The file is too big to be a MathPath backup.');
    let j; try { j = JSON.parse(text); } catch (e) { return bad('This is not a MathPath backup file (it could not be read).'); }
    if (!isObj(j) || j.kind !== KIND || !isObj(j.data)) return bad('This is not a MathPath backup file.');
    if (!(j.v >= 1)) return bad('This backup file is damaged (no version).');
    if (j.v > VER) return bad('This backup was made by a newer MathPath. Update the app (reload the page) and try again.');
    const at = num(j.at);
    if (!at) return bad('This backup file is damaged (no date).');
    let data; try { data = clean(j.data, 1); } catch (e) { return bad('This backup file is damaged or too large.'); }
    if (!isObj(data.profiles)) return bad('This backup file has no learners in it.');
    const names = Object.keys(data.profiles);
    if (!names.length) return bad('This backup file has no learners in it.');
    if (names.length > MAX_PROFILES) return bad('This backup file has too many learners.');
    const profiles = {};
    for (const n of names) {
      if (!okName(n) || !isObj(data.profiles[n])) return bad('This backup file has a learner with a bad name or data.');
      profiles[n] = cleanProfile(n, data.profiles[n]);
    }
    const reports = Array.isArray(data.reports) ? data.reports.filter(isObj).slice(-REP_MAX) : [];
    return { ok: true, at, profiles, reports };
  }

  /* ---------- merge (never lowers or deletes) ---------- */
  const stars = p => Object.values((p && p.prog) || {}).reduce((s, x) => s + (isObj(x) ? Math.max(0, Math.min(3, num(x.best))) : 0), 0);
  function mergeProg(a, b) {
    const out = Object.assign({}, a);
    Object.keys(b || {}).forEach(id => {
      const x = a[id], y = b[id];
      if (!isObj(y)) return;
      if (!isObj(x)) { out[id] = y; return; }
      const newer = num(y.date) > num(x.date) ? y : x, lvs = {};
      [x.lvs, y.lvs].forEach(L => { if (isObj(L)) Object.keys(L).forEach(l => { lvs[l] = Math.max(lvs[l] || 0, num(L[l])); }); });
      /* stars saved before levels existed count as Medium (see lvStars in app.js): keep that meaning when only one side has lvs */
      if ((x.lvs || y.lvs) && !(x.lvs && y.lvs)) { const old = x.lvs ? y : x; lvs[2] = Math.max(lvs[2] || 0, num(old.best)); }
      out[id] = Object.assign({}, x, { best: Math.max(num(x.best), num(y.best)), att: Math.max(num(x.att), num(y.att)), last: newer.last, lastL: newer.lastL, endL: newer.endL, date: Math.max(num(x.date), num(y.date)) });
      if (Object.keys(lvs).length) out[id].lvs = lvs;
    });
    return out;
  }
  /* numbers take the higher value, objects merge key by key, anything else keeps the device's value */
  function maxMerge(a, b) {
    if (!isObj(a)) return isObj(b) ? b : a;
    if (!isObj(b)) return a;
    const out = Object.assign({}, a);
    Object.keys(b).forEach(k => {
      if (!(k in a)) out[k] = b[k];
      else if (typeof a[k] === 'number' && typeof b[k] === 'number') out[k] = Math.max(a[k], b[k]);
      else if (isObj(a[k]) && isObj(b[k])) out[k] = maxMerge(a[k], b[k]);
    });
    return out;
  }
  /* list union without duplicates, oldest (by .d) first, keeping the newest `max` */
  function joinList(a, b, max) {
    const seen = new Set(), out = [];
    [].concat(Array.isArray(a) ? a : [], Array.isArray(b) ? b : []).forEach(e => { const k = JSON.stringify(e); if (!seen.has(k)) { seen.add(k); out.push(e); } });
    out.sort((x, y) => num(x && x.d) - num(y && y.d));
    return out.slice(-max);
  }
  const better = (x, y) => !isObj(x) ? y : !isObj(y) ? x : num(y.ok) > num(x.ok) || (num(y.ok) === num(x.ok) && num(y.sec) && num(y.sec) < num(x.sec)) ? y : x;
  function mergeProfile(a, b) {
    const o = Object.assign({}, a);
    o.prog = mergeProg(isObj(a.prog) ? a.prog : {}, b.prog);
    const any = k => a[k] != null || b[k] != null;
    if (any('rev')) o.rev = Object.assign({}, isObj(b.rev) ? b.rev : {}, isObj(a.rev) ? a.rev : {});
    ['mis', 'garden', 'wk', 'modes', 'lessons'].forEach(k => { if (any(k)) o[k] = maxMerge(a[k], b[k]); });
    if (any('log')) o.log = joinList(a.log, b.log, LOG_MAX);
    if (any('mocks')) o.mocks = joinList(a.mocks, b.mocks, MOCK_MAX);
    if (isObj(a.goal) || isObj(b.goal)) {
      const g = Object.assign({}, isObj(b.goal) ? b.goal : {}, isObj(a.goal) ? a.goal : {});
      g.met = [...new Set([].concat((a.goal && a.goal.met) || [], (b.goal && b.goal.met) || []).filter(d => typeof d === 'number'))].sort((x, y) => x - y);
      o.goal = g;
    }
    if (isObj(a.fbest) || isObj(b.fbest)) {
      const f = Object.assign({}, isObj(a.fbest) ? a.fbest : {});
      Object.keys(isObj(b.fbest) ? b.fbest : {}).forEach(k => { f[k] = better(f[k], b.fbest[k]); });
      o.fbest = f;
    }
    /* things a learner or grown-up set on this device win; the backup only fills gaps */
    ['place', 'cplan', 'lv', 'seen'].forEach(k => { if (a[k] == null && b[k] != null) o[k] = b[k]; });
    Object.keys(o).forEach(k => { if (o[k] === undefined) delete o[k]; });
    return o;
  }
  /* what restoring `parsed` into `store` would do, per learner */
  function preview(store, parsed) {
    const local = (store && store.profiles) || {};
    return Object.keys(parsed.profiles).map(n => {
      const p = parsed.profiles[n], l = local[n];
      const act = !l ? 'add' : l.resetAt && l.resetAt > parsed.at ? 'skip' : 'merge';
      return { name: n, av: p.av, inFile: stars(p), onDevice: l ? stars(l) : null, after: act === 'merge' ? stars(mergeProfile(l, p)) : act === 'add' ? stars(p) : stars(l), act };
    });
  }
  /* returns a new store; the input store is not changed */
  function merge(store, parsed) {
    const out = Object.assign({}, store, { profiles: Object.assign({}, (store && store.profiles) || {}) });
    const res = { added: [], merged: [], skipped: [] };
    Object.keys(parsed.profiles).forEach(n => {
      const l = out.profiles[n], p = parsed.profiles[n];
      if (!l) { if (Object.keys(out.profiles).length >= MAX_PROFILES) return; out.profiles[n] = p; res.added.push(n); }
      else if (l.resetAt && l.resetAt > parsed.at) res.skipped.push(n);
      else { out.profiles[n] = mergeProfile(l, p); res.merged.push(n); }
    });
    if (parsed.reports && parsed.reports.length) out.reports = joinList(store.reports, parsed.reports, REP_MAX);
    if (!out.current || !out.profiles[out.current]) out.current = Object.keys(out.profiles)[0] || null;
    return { store: out, res };
  }

  /* ---------- reminders ---------- */
  /* the one-time "progress lives on this device" notice, then a reminder 14 days after the last backup (or first use) */
  function notice(store, now) {
    if (!store || !Object.values(store.profiles || {}).some(p => stars(p) > 0 || (p.log && p.log.length))) return null;
    if (!store.bkSeen) return 'first';
    const from = num(store.bkAt) || num(store.since);
    return from && now - from >= REMIND_DAYS * DAY && !(num(store.bkSnooze) > now) ? 'remind' : null;
  }

  root.MP = root.MP || {};
  root.MP.BACKUP = { KIND, VER, pack, fileName, parse, merge, mergeProfile, preview, stars, notice, REMIND_DAYS, MAX_BYTES };
  if (typeof module !== 'undefined') module.exports = root.MP.BACKUP;
})(typeof window !== 'undefined' ? window : globalThis);
