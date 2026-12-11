/* Key-value storage backends for the persisted store (src/state/store.js).
   browserStorage wraps localStorage; any of its calls may throw (private windows, blocked site data, full storage) and the
   store handles that. memoryStorage is the same interface kept in memory, for unit tests. */
const browserStorage = () => ({
  getItem: k => globalThis.localStorage.getItem(k),
  setItem: (k, v) => globalThis.localStorage.setItem(k, v),
  removeItem: k => globalThis.localStorage.removeItem(k),
  keys: () => Object.keys(globalThis.localStorage),
});

function memoryStorage(init = {}, opts = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { if (opts.full) throw new Error('QuotaExceededError'); m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
    keys: () => [...m.keys()],
    dump: () => Object.fromEntries(m),
  };
}

export { browserStorage, memoryStorage };
