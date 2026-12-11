/* The content registry every pack adds to: T (all topics, in order) and GRADES. Packs register in src/content/index.js. */
/* ---------- topic map ----------
   Grade 1 and Grade 2 follow the Topic titles/order of enVisionMath Common Core (Pearson, 2012),
   as listed in the Internet Archive catalog records. Kindergarten follows the 14-topic list used by the
   enVisionmath Common Core K edition (2.0 titles); the 2012 K record was not available to verify. */
const T = [];
/* word (topic.w) and strategy (topic.s) generator lists; curriculum35.js calls this again for Grades 3-5 */
const tagTopics = () => T.forEach(t => { const w = t.gens.filter(f => f.word), s = t.gens.filter(f => f.strat); if (w.length) t.w = w; if (s.length) t.s = s; });
const GRADES = [
  { id: 'K', name: 'Kindergarten', short: 'K', color: '#b94d4d', emoji: '🌱' },
  { id: '1', name: 'Grade 1', short: '1', color: '#0c7b71', emoji: '🚀' },
  { id: '2', name: 'Grade 2', short: '2', color: '#7255eb', emoji: '🌟' }
];

export { T, tagTopics, GRADES };
