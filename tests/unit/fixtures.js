/* A fresh in-memory store with one learner, for tests of the app features (src/features). */
import '../../src/content/index.js';
import { memoryStorage } from '../../src/platform/storage.js';
import { initStore, store } from '../../src/state/store.js';
import { addLearner } from '../../src/features/learner.js';

export function freshStore(init) {
  const backend = memoryStorage(init);
  initStore(backend);
  return backend;
}
export function withLearner(name = 'Mia') {
  const backend = freshStore();
  addLearner(name, '🦊');
  return { backend, store };
}
