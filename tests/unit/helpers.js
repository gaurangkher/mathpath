/* Assertion helpers shared by the unit tests. eq compares JSON, as the original single-file test runner did, so key order
   and undefined-vs-missing behave the same. */
import assert from 'node:assert/strict';

export const ok = (c, m) => assert.ok(c, m);
export const eq = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m);
