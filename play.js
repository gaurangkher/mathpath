/* MathPath play modes (MPA-15): a short story adventure and a "beat your own best" fact game.
   Both reuse the practice engine (the topic's question generators, Easy/Medium/Hard, tries, hints, read-aloud, "Show me how",
   the review list and the round log), so they are a different wrapper around the same questions, not new content.

   Story adventure (#/s/<topic>?l=<level>): STORY_N questions from one topic carry a short original story. Each chapter sets a
   scene; a right answer moves the hero on, and a miss moves the story on too, in a gentler way, so effort is never punished.
   No stars change; missed questions go to the review list like in practice.

   Beat your own best (#/f/<set>?l=<level>): FACT_N bare facts (7 + 5 = ?) from a fact set. There is no clock on screen and no
   countdown. The score is how many were right on the first try; the best score per set and level is kept per learner
   (profile.fbest). A tie with the best counts as a new best only when it was faster (time is shown only then).

   Measurement: profile.modes = { s: { start, done, last }, f: { … } } counts how often each mode is started and finished, so the
   team can see which mode children use and finish (shown on the Grown-ups page). Pure functions; tested in scripts/unit_test.js. */
(function (root) {
  'use strict';
  const MP = root.MP;
  const STORY_N = 5, FACT_N = 10;

  /* original stories: intro, five chapters { em, say, win, miss } and an ending */
  const STORIES = [
    { id: 'kite', hero: '🦊', title: 'Fox and the Runaway Kite', intro: 'A gust of wind grabs Fox’s red kite! Help Fox follow it.',
      ch: [
        { em: '🌼', say: 'The kite flies over the flower meadow. Answer to help Fox run after it.', win: 'Fox dashes through the flowers!', miss: 'Fox stops to sniff a flower, then keeps going.' },
        { em: '🪨', say: 'A river! Fox needs to hop across the stepping stones.', win: 'Hop, hop, hop! Fox is across.', miss: 'Splash! One wet paw, but Fox makes it across.' },
        { em: '⛰️', say: 'The kite is stuck above a big hill.', win: 'Fox climbs to the top!', miss: 'Fox takes the long path around the hill. Still climbing!' },
        { em: '🌳', say: 'Now the kite is caught in a tall tree.', win: 'A friendly owl helps pull the string!', miss: 'Fox waits for the wind, and the string wiggles loose.' },
        { em: '🪁', say: 'The kite is almost free. One more!', win: 'Fox catches the kite!', miss: 'The kite floats down right into Fox’s paws!' }],
      end: { em: '🎉', say: 'Fox flies the kite all the way home. You did it together!' } },
    { id: 'moon', hero: '🚀', title: 'Rocket to the Moon Garden', intro: 'Captain Pip wants to plant a garden on the moon.',
      ch: [
        { em: '⛽', say: 'First, fill the rocket with fuel.', win: 'The tank is full. 3, 2, 1… lift off!', miss: 'The fuel takes a little longer. 3, 2, 1… lift off!' },
        { em: '☄️', say: 'Space rocks ahead! Steer around them.', win: 'Swoosh! Pip zooms past the rocks.', miss: 'Bump! A little wobble, but the rocket is fine.' },
        { em: '🌙', say: 'Time to land softly on the moon.', win: 'A perfect landing in a puff of moon dust!', miss: 'Bounce, bounce… and the rocket settles down.' },
        { em: '🌱', say: 'Plant the seeds in the moon soil.', win: 'Tiny green sprouts pop up!', miss: 'Pip waters the seeds a bit more. Sprouts!' },
        { em: '🌻', say: 'The garden needs light. Switch on the sun lamps.', win: 'Sunflowers bloom on the moon!', miss: 'Click! The lamps flicker on and the flowers open.' }],
      end: { em: '🌍', say: 'Pip waves at Earth from the moon garden. Great teamwork!' } },
    { id: 'map', hero: '🐢', title: 'Turtle’s Treasure Map', intro: 'Turtle found an old map with a big X on it.',
      ch: [
        { em: '🏖️', say: 'Walk along the beach to find the first clue.', win: 'Turtle finds a shell with a clue inside!', miss: 'Turtle walks slowly, and finds the shell anyway.' },
        { em: '🦀', say: 'Crab guards the path. Answer Crab’s question.', win: 'Crab claps and lets Turtle pass.', miss: 'Crab smiles kindly and lets Turtle pass.' },
        { em: '🌉', say: 'Cross the wobbly rope bridge.', win: 'Step by step, Turtle crosses.', miss: 'Turtle holds on tight and gets across.' },
        { em: '⛏️', say: 'Dig where the map shows the X.', win: 'Clunk! Something hard!', miss: 'Turtle digs a little deeper. Clunk!' },
        { em: '🔒', say: 'Open the treasure chest’s number lock.', win: 'Click! The lock opens!', miss: 'Turtle tries one more time. Click!' }],
      end: { em: '💎', say: 'Inside are shiny shells to share with friends. Treasure found!' } }
  ];
  /* a story for this round; `last` (the previous story id) is skipped so two rounds in a row differ */
  function story(sd, last) {
    const pool = STORIES.filter(s => s.id !== last);
    return pool[(sd >>> 0) % pool.length];
  }

  /* fact sets: topics the facts come from, the operations kept, a grade label and (cap) the largest number allowed in the fact */
  const FACTS = {
    kadd: { name: 'Add within 10', ic: '🍎', grade: 'Kindergarten', topics: ['k6', 'k8'], ops: ['+'], cap: 10 },
    ksub: { name: 'Subtract within 10', ic: '🍂', grade: 'Kindergarten', topics: ['k7', 'k8'], ops: ['−'], cap: 10 },
    add20: { name: 'Addition facts to 20', ic: '➕', grade: 'Grades 1–2', topics: ['g1_5', 'g2_2'], ops: ['+'], cap: 20 },
    sub20: { name: 'Subtraction facts to 20', ic: '➖', grade: 'Grades 1–2', topics: ['g1_6', 'g1_2', 'g2_3'], ops: ['−'], cap: 20 },
    tens: { name: 'Add and subtract tens', ic: '🔟', grade: 'Grade 2', topics: ['g2_6', 'g2_7'], ops: ['+', '−'] },
    mul: { name: 'Multiplication facts', ic: '✖️', grade: 'Grade 3', topics: ['g3_5', 'g3_6'], ops: ['×'] },
    div: { name: 'Division facts', ic: '➗', grade: 'Grade 3', topics: ['g3_7', 'g3_8'], ops: ['÷'] }
  };
  const plain = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const BARE = /^\d+ ([+−×÷]) \d+ = \{_\}$/;
  const isFact = (q, ops, cap) => { const t = plain(q.t), m = BARE.exec(t); return !!m && !q.ia && ops.includes(m[1]) && (!cap || (t.match(/\d+/g) || []).concat(q.a).every(n => +n <= cap)); };
  /* FACT_N different bare facts from the set at a level (same generators and level profiles as practice) */
  function factRound(id, level, sd, avoid) {
    const fs = FACTS[id]; if (!fs) return [];
    const out = [], seen = new Set();
    for (let k = 0; k < 8 && out.length < FACT_N; k++) {
      MP.makeSet(fs.topics, 120, (sd + k * 104729) >>> 0, level, avoid).forEach(q => {
        if (out.length >= FACT_N || !isFact(q, fs.ops, fs.cap) || (q.fk || []).some(f => seen.has(f))) return;
        (q.fk || []).forEach(f => seen.add(f)); out.push(q);
      });
    }
    MP.seed(sd); return MP.shuf(out);
  }
  const topicFacts = tid => Object.keys(FACTS).filter(id => FACTS[id].topics.includes(tid));

  /* personal best per fact set and level. p.fbest[set:level] = { ok, n, sec, d } */
  const bkey = (id, l) => `${id}:${l}`;
  const best = (p, id, l) => ((p && p.fbest) || {})[bkey(id, l)] || null;
  function record(p, id, l, ok, sec, now) {
    const prev = best(p, id, l), cur = { ok, n: FACT_N, sec: Math.round(sec), d: now };
    const isNew = !prev || ok > prev.ok || (ok === prev.ok && cur.sec < prev.sec);
    if (isNew) (p.fbest = p.fbest || {})[bkey(id, l)] = cur;
    return { prev, best: isNew ? cur : prev, isNew, first: !prev, faster: !!prev && ok === prev.ok && cur.sec < prev.sec, tie: !!prev && ok === prev.ok, sec: cur.sec };
  }
  /* the line on the result screen (positive wording; time only when it breaks a tie) */
  function factMsg(r, ok) {
    if (r.first) return ok === FACT_N ? `A perfect first score: ${ok} out of ${FACT_N}! Try the next level, or play again for fun.` : `Your first score: ${ok} out of ${FACT_N}. Next time, try to beat it!`;
    if (r.faster) return `Same score as your best, and ${r.prev.sec - r.sec} second${r.prev.sec - r.sec === 1 ? '' : 's'} quicker. New best! 🎉`;
    if (r.isNew) return `New personal best: ${ok} out of ${FACT_N}! 🎉 (Before: ${r.prev.ok}.)`;
    if (r.tie) return `You matched your best: ${ok} out of ${FACT_N}!`;
    const gap = r.best.ok - ok;
    return `Your best is ${r.best.ok}. Just ${gap} more right to beat it next time. Every round makes your brain faster!`;
  }

  /* mode usage counters (profile.modes) and the rows the Grown-ups page shows */
  function count(p, k, what, now) {
    const m = (p.modes = p.modes || {}), r = (m[k] = m[k] || { start: 0, done: 0 });
    r[what] = (r[what] || 0) + 1; r.last = now; return r;
  }
  const MODES = { s: '📖 Story adventure', f: '⚡ Beat your own best' };
  function stats(p) {
    const m = (p && p.modes) || {};
    return Object.keys(MODES).map(k => { const r = m[k] || { start: 0, done: 0 }; return { k, name: MODES[k], start: r.start || 0, done: r.done || 0, rate: r.start ? Math.round(100 * Math.min(r.done, r.start) / r.start) : null, last: r.last || null }; });
  }

  MP.PLAY = { STORIES, FACTS, STORY_N, FACT_N, story, factRound, topicFacts, isFact, best, record, factMsg, count, stats, MODES };
  if (typeof module !== 'undefined') module.exports = MP.PLAY;
})(typeof window !== 'undefined' ? window : globalThis);
