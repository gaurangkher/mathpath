/* The persisted store (src/state/store.js): loading, the v1 → v2 migration, nothing thrown away silently, save failures,
   restore and delete-everything. */
import { test } from 'node:test';
import { ok, eq } from './helpers.js';
import { memoryStorage } from '../../src/platform/storage.js';
import { KEY, initStore, save, store, me, migrate, onStatus, storeStatus, replaceStore, wipe, dismissLoadWarn } from '../../src/state/store.js';

test('a new device starts with an empty store and a start date', () => {
  const be = memoryStorage();
  initStore(be);
  eq([Object.keys(store.profiles), store.current, store.v], [[], null, 2], 'empty store');
  ok(store.since > 0, 'since is set');
  save();
  ok(JSON.parse(be.getItem(KEY)).since === store.since, 'saved as JSON under the key');
});

test('saved data is loaded; data from before v2 is migrated and the original kept aside', () => {
  const v1 = JSON.stringify({ profiles: { Mia: { name: 'Mia', prog: { old_id: { best: 3 } } } }, current: 'Mia' });
  const be = memoryStorage({ [KEY]: v1 });
  initStore(be);
  eq([store.v, me().name, me().prog], [2, 'Mia', {}], 'stars from old topic ids are cleared');
  eq(be.getItem(KEY + ':before-v2'), v1, 'the original is kept aside');
  const v2 = { profiles: { Ben: { name: 'Ben', prog: { k1: { best: 2 } } } }, current: 'Ben', v: 2, since: 5 };
  initStore(memoryStorage({ [KEY]: JSON.stringify(v2) }));
  eq([me().prog.k1.best, store.since], [2, 5], 'v2 data is used as it is');
  const s = { v: 1, profiles: { A: { prog: { x: 1 } } } };
  ok(migrate(s) && s.v === 2 && !migrate(s), 'migrate() runs once');
});

test('unreadable data is kept aside with a warning, never overwritten', () => {
  const be = memoryStorage({ [KEY]: '{not json' });
  initStore(be);
  eq(storeStatus(), { saveErr: false, loadWarn: 'unreadable' }, 'warning');
  eq(be.getItem(KEY + ':unreadable'), '{not json', 'kept aside');
  let seen = null; const off = onStatus(s => { seen = s; });
  dismissLoadWarn(); off();
  eq(seen, { saveErr: false, loadWarn: '' }, 'dismissing the warning notifies the banner');
});

test('a browser that refuses to save is reported once, and recovery too', () => {
  const be = memoryStorage({}, { full: true }), events = [];
  initStore(be);
  const off = onStatus(s => events.push(s.saveErr));
  save(); save();
  be.setItem = (k, v) => {}; save(); off();
  eq(events, [true, false], 'one event when saving fails, one when it works again');
});

test('restore replaces the store; delete everything removes every key of ours only', () => {
  const be = memoryStorage({ [KEY]: JSON.stringify({ v: 2, profiles: { A: { name: 'A', prog: {} } }, current: 'A' }), [KEY + ':unreadable']: 'x', other: 'keep' });
  initStore(be);
  replaceStore({ v: 2, profiles: { B: { name: 'B', prog: {} } }, current: 'B' });
  eq([me().name, JSON.parse(be.getItem(KEY)).current], ['B', 'B'], 'replaced and saved');
  wipe();
  eq([Object.keys(store.profiles), be.getItem(KEY + ':unreadable'), be.getItem('other')], [[], null, 'keep'], 'only MathPath keys are deleted');
  ok(JSON.parse(be.getItem(KEY)).since > 0, 'a fresh store is saved');
});
