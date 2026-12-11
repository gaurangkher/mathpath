/* back up / restore: a backup round-trips, restore never lowers stars or deletes, is idempotent, respects a later reset, and rejects damaged or hostile files (MPA-32) */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import * as BK from '../../src/core/backup.js';

test('backup', () => {
  const NOW = new Date(2026, 11, 8, 12).getTime();
  const prof = (name, prog, extra) => Object.assign({ name, av: '🦊', prog }, extra || {});
  const local = { v: 2, current: 'Ana', pin: 'h', pinSalt: 's', profiles: {
    Ana: prof('Ana', { k1: { best: 3, att: 4, lvs: { 1: 3, 2: 2 }, date: 10 }, k2: { best: 1, att: 1, lvs: { 2: 1 }, date: 20 } },
      { rev: { 'k2#0': { topic: 'k2', gen: 0, step: 1, due: 5 } }, mis: { 'no-carry': { n: 2, topics: { k2: 2 } } }, log: [{ d: 1, k: 'q' }, { d: 3, k: 'q' }],
        goal: { n: 2, met: [1, 3] }, garden: { pts: 40, day: 3 }, fbest: { 'add20:2': { ok: 8, n: 10, sec: 90, d: 3 } }, modes: { s: { start: 2, done: 1 }, story: 'fox' } }) } };
  const fileStore = { v: 2, profiles: {
    Ana: prof('Ana', { k1: { best: 2, att: 6, lvs: { 1: 2, 3: 1 }, date: 30 }, k3: { best: 2, att: 2, lvs: { 2: 2 }, date: 25 } },
      { rev: { 'k2#0': { topic: 'k2', gen: 0, step: 0, due: 2 }, 'k3#1': { topic: 'k3', gen: 1, step: 0, due: 9 } }, mis: { 'no-carry': { n: 5, topics: { k2: 1, k3: 4 } } },
        log: [{ d: 1, k: 'q' }, { d: 2, k: 'r' }], goal: { n: 1, met: [2] }, garden: { pts: 25, day: 9 }, fbest: { 'add20:2': { ok: 8, n: 10, sec: 70, d: 2 }, 'kadd:1': { ok: 5, n: 10, sec: 50, d: 1 } }, modes: { s: { start: 1, done: 1 }, f: { start: 3, done: 3 } } }),
    Ben: prof('Ben', { g1_1: { best: 3, att: 1, date: 5 } }, { av: '🐼' }) }, pin: 'other' };
  const file = JSON.stringify(BK.pack(fileStore, NOW - 864e5));
  ok(!/"pin"/.test(file) && /mathpath-backup/.test(file), 'backup file has the kind and no PIN');
  eq(BK.fileName(NOW), 'mathpath-backup-2026-12-08.json', 'backup file name has the date');
  const pf = BK.parse(file);
  ok(pf.ok && Object.keys(pf.profiles).length === 2, 'backup file parses: ' + pf.err);
  const before = JSON.stringify(local);
  const m1 = BK.merge(local, pf);
  eq(JSON.stringify(local), before, 'merge does not change the store passed in');
  const A = m1.store.profiles.Ana;
  eq([A.prog.k1.best, A.prog.k1.att, A.prog.k1.lvs], [3, 6, { 1: 3, 2: 2, 3: 1 }], 'stars and level stars take the higher value');
  eq(A.prog.k2.best, 1, 'a topic only on the device is kept');
  eq(A.prog.k3.best, 2, 'a topic only in the backup is added');
  eq(A.rev['k2#0'].step, 1, 'the device\'s review schedule wins for an item on both');
  ok(!!A.rev['k3#1'], 'review items from the backup are added');
  eq(A.mis['no-carry'].n, 5, 'mix-up counts take the higher value');
  eq(A.mis['no-carry'].topics, { k2: 2, k3: 4 }, 'mix-up topic counts merge per topic');
  eq(A.log.map(e => e.d), [1, 2, 3], 'round logs are joined without duplicates, oldest first');
  eq([A.goal.n, A.goal.met], [2, [1, 2, 3]], 'goal days joined; the device\'s goal setting stays');
  eq(A.garden, { pts: 40, day: 9 }, 'garden points never go down');
  eq([A.fbest['add20:2'].sec, !!A.fbest['kadd:1']], [70, true], 'the better fact-game best wins (same score, quicker)');
  eq([A.modes.s.start, A.modes.f.done, A.modes.story], [2, 3, 'fox'], 'play-mode counters take the higher value');
  eq(m1.store.pin, 'h', 'restore never changes the PIN');
  eq([m1.res.added, m1.res.merged], [['Ben'], ['Ana']], 'new learner added, existing learner merged');
  eq(m1.store.profiles.Ben.av, '🐼', 'added learner keeps its avatar');
  const m2 = BK.merge(m1.store, pf);
  eq(JSON.stringify(m2.store.profiles), JSON.stringify(m1.store.profiles), 'restoring the same file twice changes nothing (idempotent)');
  /* never lowers: random stores, every topic's best after the merge is at least the device's and the file's */
  let lowered = 0;
  for (let k = 0; k < 200; k++) {
    const rnd = () => { const pr = {}; ['k1', 'k2', 'k3', 'g1_1'].forEach(id => { if (Math.random() < .7) pr[id] = { best: Math.floor(Math.random() * 4), att: Math.floor(Math.random() * 5), lvs: { 1: Math.floor(Math.random() * 4), 3: Math.floor(Math.random() * 4) }, date: Math.random() * 100 }; }); return { v: 2, profiles: { Kim: prof('Kim', pr) } }; };
    const a = rnd(), b = rnd(), r1 = BK.merge(a, BK.parse(JSON.stringify(BK.pack(b, NOW)))).store, r2 = BK.merge(b, BK.parse(JSON.stringify(BK.pack(a, NOW)))).store;
    ['k1', 'k2', 'k3', 'g1_1'].forEach(id => {
      const got = (r1.profiles.Kim.prog[id] || { best: 0 }).best, want = Math.max((a.profiles.Kim.prog[id] || { best: 0 }).best, (b.profiles.Kim.prog[id] || { best: 0 }).best);
      if (got !== want || (r2.profiles.Kim.prog[id] || { best: 0 }).best !== want) lowered++;
      [1, 3].forEach(l => { const lv = x => ((x.profiles.Kim.prog[id] || {}).lvs || {})[l] || 0; if (lv(r1) < Math.max(lv(a), lv(b))) lowered++; });
    });
    if (BK.stars(r1.profiles.Kim) !== BK.stars(r2.profiles.Kim)) lowered++;
  }
  eq(lowered, 0, 'restore never lowers stars and gives the same stars in either order (200 random pairs)');
  /* reset after the backup: the backup does not bring the stars back */
  const resetStore = { v: 2, profiles: { Ana: prof('Ana', {}, { resetAt: NOW }) } };
  const pv = BK.preview(resetStore, pf);
  eq(pv.map(r => [r.name, r.act]), [['Ana', 'skip'], ['Ben', 'add']], 'preview: a learner reset after the backup is skipped');
  const m3 = BK.merge(resetStore, pf);
  eq([BK.stars(m3.store.profiles.Ana), m3.res.skipped], [0, ['Ana']], 'reset after the backup sticks');
  const oldReset = BK.merge({ v: 2, profiles: { Ana: prof('Ana', {}, { resetAt: NOW - 3 * 864e5 }) } }, pf);
  eq(BK.stars(oldReset.store.profiles.Ana), 4, 'a backup made after the reset is restored');
  eq(BK.preview(local, pf).find(r => r.name === 'Ana'), { name: 'Ana', av: '🦊', inFile: 4, onDevice: 4, after: 6, act: 'merge' }, 'preview shows stars before and after');
  /* damaged and hostile files */
  const bad = t => BK.parse(t);
  ok(!bad('').ok && !bad('not json').ok && !bad('[]').ok && !bad('{"kind":"other","data":{}}').ok, 'non-backups are rejected');
  ok(/newer/.test(bad(JSON.stringify({ kind: 'mathpath-backup', v: 9, at: 1, data: { profiles: { A: { prog: {} } } } })).err), 'a backup from a newer app version is refused with a clear message');
  ok(!bad(JSON.stringify({ kind: 'mathpath-backup', v: 1, at: 1, data: { profiles: {} } })).ok, 'a backup with no learners is rejected');
  ok(!bad(JSON.stringify({ kind: 'mathpath-backup', v: 1, at: 1, data: { profiles: { 'A name that is far too long': { prog: {} } } } })).ok, 'a learner name over 16 characters is rejected');
  ok(!bad('{"kind":"mathpath-backup","v":1,"at":1,"data":{"profiles":{"__proto__":{"prog":{}}}}}').ok, 'a learner called __proto__ is rejected');
  const hostile = bad('{"kind":"mathpath-backup","v":1,"at":1,"data":{"profiles":{"Eve":{"prog":{"__proto__":{"polluted":1},"k1":{"best":3}},"constructor":{"x":1}}}}}');
  ok(hostile.ok && !('polluted' in {}) && !Object.prototype.hasOwnProperty.call(hostile.profiles.Eve.prog, '__proto__') && !Object.prototype.hasOwnProperty.call(hostile.profiles.Eve, 'constructor'), 'prototype keys are dropped');
  let deep = '1'; for (let i = 0; i < 40; i++) deep = `{"a":${deep}}`;
  ok(!bad(`{"kind":"mathpath-backup","v":1,"at":1,"data":{"profiles":{"A":{"prog":{},"x":${deep}}}}}`).ok, 'very deeply nested files are rejected');
  ok(!bad('x'.repeat(BK.MAX_BYTES + 1)).ok, 'files over the size limit are rejected');
  eq(bad(JSON.stringify({ kind: 'mathpath-backup', v: 1, at: 1, data: { profiles: { Zed: { prog: [], av: '<img src=x onerror=alert(1)>' } } } })).profiles.Zed, { prog: {}, av: '🦊', name: 'Zed' }, 'bad avatar and progress are replaced with safe defaults');
  /* notices on Home */
  eq(BK.notice({ profiles: { A: prof('A', {}) } }, NOW), null, 'no notice before any progress');
  eq(BK.notice({ profiles: { A: prof('A', { k1: { best: 1 } }) } }, NOW), 'first', 'first notice once there are stars');
  eq(BK.notice({ bkSeen: 1, since: NOW - 5 * 864e5, profiles: { A: prof('A', { k1: { best: 1 } }) } }, NOW), null, 'no reminder in the first 14 days');
  eq(BK.notice({ bkSeen: 1, since: NOW - 15 * 864e5, profiles: { A: prof('A', { k1: { best: 1 } }) } }, NOW), 'remind', 'reminder after 14 days without a backup');
  eq(BK.notice({ bkSeen: 1, since: NOW - 30 * 864e5, bkAt: NOW - 2 * 864e5, profiles: { A: prof('A', { k1: { best: 1 } }) } }, NOW), null, 'a recent backup stops the reminder');
  eq(BK.notice({ bkSeen: 1, since: NOW - 30 * 864e5, bkSnooze: NOW + 864e5, profiles: { A: prof('A', { k1: { best: 1 } }) } }, NOW), null, '"Later" snoozes the reminder');
});
