/* MathPath short lessons (MPA-20): a 30–90 second illustrated, animated walkthrough of the big idea of a topic, watched before
   practice. Each lesson is a few scenes; a scene is a picture (drawn from picture parts, which pop in one after another) and one
   short caption. Captions are always on screen and are read aloud (read-aloud setting, or the 🔊 button), so the lesson works
   without sound and without reading. Plays by itself, scene by scene, and can be paused, stepped back and forward, and replayed
   from the topic page. Everything is in this file, so a lesson works offline once the app is cached.

   ---------- Authoring format (LESSONS) ----------
   LESSONS[topicId] = { name: 'short title', scenes: [ { pic: [part, …], cap: 'caption' }, … ] }   4–8 scenes, 30–90 s in all
   Picture parts: everything worked.js understands (objs, tf, bar, cmp, hop, open, blocks, frac, arr, cols, '+' …) plus
       { eq: '3 + 2 = 5' }            a large number sentence
       { tfr: n }                     one ten frame with n counters
       { tf2: [a, b] }                two ten frames side by side, a and b counters (for 11–19)
       { cubes: n } / { bt: [h, t, o] }  loose ones cubes / base-ten blocks with any count in each place (after a trade)
       { clock: [h, m] }              analog clock
       { groups: [g, k, emoji] }      g circled groups of k objects
       { grid: [rows, cols, shaded] } unit-square grid (area); { g100: n } hundredths grid with n shaded
       { fnl: [d, k] }                number line from 0 to 1 in d equal parts, a point at k/d
       { amodel: [n, [a, b]] }        area model for n × (a + b)
       { cube: 1 } / { layers: [l, w, h] }  one unit cube / h layers of l × w cubes (volume)
   Captions are plain text, written for children; fractions as 3/4 are read "3 fourths". Original content only.
   The 20 first lessons cover a foundational topic or two per grade (the app has no usage data yet to pick "most used"). */
(function (root) {
  'use strict';
  const MP = root.MP = root.MP || {};
  const M = '−';

  const LESSONS = {
    k1: { name: 'Counting to 5', scenes: [
      { pic: [{ objs: ['🐞', 1] }], cap: 'Let’s count ladybugs! Here is one ladybug. One.' },
      { pic: [{ objs: ['🐞', 2] }], cap: 'Here comes another one. One, two. Now there are two ladybugs.' },
      { pic: [{ objs: ['🐞', 3] }], cap: 'Touch each ladybug as you count: one, two, three. Count each one only once.' },
      { pic: [{ objs: ['🐞', 5] }], cap: 'One, two, three, four, five. The last number you say tells how many. There are 5.' },
      { pic: [{ tfr: 5 }], cap: 'We can show 5 with counters in a frame. The whole top row is full.' },
      { pic: [{ objs: ['🐞', 0] }, { eq: '0' }], cap: 'If all the ladybugs fly away, none are left. None is zero: 0.' }] },
    k6: { name: 'Putting together', scenes: [
      { pic: [{ objs: ['🐶', 3] }], cap: '3 puppies are playing in the yard.' },
      { pic: [{ objs: ['🐶', 3] }, '+', { objs: ['🐶', 2] }], cap: 'Then 2 more puppies come to play.' },
      { pic: [{ objs: ['🐶', 5] }], cap: 'Put them together and count them all: 1, 2, 3, 4, 5. There are 5 puppies.' },
      { pic: [{ eq: '3 + 2 = 5' }], cap: 'We write 3 + 2 = 5. Plus means put together. Equals means is the same as.' },
      { pic: [{ tf: [3, 2] }], cap: 'In a ten frame, 3 red counters and 2 yellow counters make 5 in all.' },
      { pic: [{ eq: '2 + 3 = 5' }], cap: 'Count the yellow ones first and you still get 5. 2 + 3 = 5 too!' }] },
    k7: { name: 'Taking away', scenes: [
      { pic: [{ objs: ['🎈', 6] }], cap: 'Sam has 6 balloons.' },
      { pic: [{ objs: ['🎈', 6, 2] }], cap: 'Oh no! 2 balloons float away. We cross them out.' },
      { pic: [{ objs: ['🎈', 4] }], cap: 'Count the balloons that are left: 1, 2, 3, 4.' },
      { pic: [{ eq: `6 ${M} 2 = 4` }], cap: `We write 6 ${M} 2 = 4. Minus means take away.` },
      { pic: [{ bar: [6, 2, 4] }], cap: 'The whole is 6. The part that floated away is 2. The part that is left is 4.' },
      { pic: [{ objs: ['🍪', 5, 1] }, { eq: `5 ${M} 1 = 4` }], cap: `One more: there are 5 cookies and you eat 1. 5 ${M} 1 = 4 cookies are left.` }] },
    k10: { name: 'Ten and some more', scenes: [
      { pic: [{ objs: ['⭐', 13] }], cap: 'Here are 13 stars. That is a lot to count one by one!' },
      { pic: [{ tf2: [10, 3] }], cap: 'Put them in ten frames. The first frame is full. That is 10.' },
      { pic: [{ tf2: [10, 3] }, { eq: '10 + 3 = 13' }], cap: 'The next frame has 3 more. 10 + 3 = 13. Thirteen is ten and three more.' },
      { pic: [{ tf2: [10, 7] }, { eq: '10 + 7 = 17' }], cap: 'What about 17? One full ten and 7 more. 10 + 7 = 17.' },
      { pic: [{ blocks: [17] }], cap: 'Every number from 11 to 19 is one ten and some more ones.' }] },
    g1_3: { name: 'Make ten', scenes: [
      { pic: [{ tfr: 7 }], cap: 'Here are 7 counters in a ten frame.' },
      { pic: [{ tfr: 7 }], cap: 'How many spaces are empty? 3. So 7 needs 3 more to make 10.' },
      { pic: [{ tf: [7, 3] }, { eq: '7 + 3 = 10' }], cap: 'Fill the empty spaces: 7 + 3 = 10.' },
      { pic: [{ tfr: 6 }], cap: '6 is 5 and 1 more. The top row of 5 is full, and 1 is in the bottom row.' },
      { pic: [{ tf: [6, 4] }, { eq: '6 + 4 = 10' }], cap: '6 needs 4 more to make 10. 6 + 4 = 10.' },
      { pic: [{ eq: '1+9 · 2+8 · 3+7 · 4+6 · 5+5' }], cap: 'These pairs all make ten: 1 and 9, 2 and 8, 3 and 7, 4 and 6, 5 and 5.' }] },
    g1_8: { name: 'Tens and ones', scenes: [
      { pic: [{ cubes: 10 }], cap: 'Here are 10 ones cubes.' },
      { pic: [{ blocks: [10] }], cap: 'Snap them together. 10 ones make 1 ten.' },
      { pic: [{ blocks: [34] }], cap: 'This number has 3 tens and 4 ones.' },
      { pic: [{ blocks: [34] }, { eq: '30 + 4 = 34' }], cap: '3 tens is 30. 30 and 4 more is 34.' },
      { pic: [{ eq: '34 → 3 tens, 4 ones' }], cap: 'In 34, the 3 is in the tens place and the 4 is in the ones place.' },
      { pic: [{ blocks: [43] }], cap: 'Swap the digits and you get 43: 4 tens and 3 ones. That is a different number!' }] },
    g1_10: { name: 'Adding tens and ones', scenes: [
      { pic: [{ blocks: [24] }], cap: 'Let’s add 24 + 30. Show 24 with 2 tens and 4 ones.' },
      { pic: [{ blocks: [24, 30] }], cap: '30 is 3 tens. Add tens to tens: 2 tens and 3 tens make 5 tens.' },
      { pic: [{ blocks: [54] }, { eq: '24 + 30 = 54' }], cap: '5 tens and 4 ones is 54. So 24 + 30 = 54.' },
      { pic: [{ open: [26, 4] }], cap: 'Now try 26 + 7. Count on to the next ten first: 26 + 4 = 30.' },
      { pic: [{ open: [26, 4, 3] }], cap: 'We still have 3 more to add: 30 + 3 = 33.' },
      { pic: [{ eq: '26 + 7 = 33' }], cap: 'We broke 7 into 4 and 3 to make a ten. 26 + 7 = 33.' }] },
    g1_13: { name: 'Telling time', scenes: [
      { pic: [{ clock: [3, 0] }], cap: 'A clock has a short hand and a long hand.' },
      { pic: [{ clock: [3, 0] }], cap: 'The short hand tells the hour. Here it points to the 3.' },
      { pic: [{ clock: [3, 0] }, { eq: '3:00' }], cap: 'The long hand points to the 12. That means o’clock. It is 3 o’clock, written 3:00.' },
      { pic: [{ clock: [3, 30] }], cap: 'Half an hour later the long hand points to the 6. The short hand is halfway to the 4.' },
      { pic: [{ clock: [3, 30] }, { eq: '3:30' }], cap: 'This is half past 3, written 3:30. Half an hour is 30 minutes.' },
      { pic: [{ clock: [4, 0] }, { eq: '4:00' }], cap: 'When the long hand goes all the way around, one hour has passed. Now it is 4:00.' }] },
    g2_4: { name: 'Equal groups', scenes: [
      { pic: [{ groups: [3, 4, '🍪'] }], cap: 'Here are 3 plates with 4 cookies on each plate.' },
      { pic: [{ groups: [3, 4, '🍪'] }], cap: 'Every plate has the same number of cookies. These are equal groups.' },
      { pic: [{ arr: [3, 4] }], cap: 'Put the cookies in rows: 3 rows of 4. This is called an array.' },
      { pic: [{ arr: [3, 4] }, { eq: '4 + 4 + 4 = 12' }], cap: 'Add the rows: 4 + 4 + 4 = 12 cookies.' },
      { pic: [{ arr: [3, 4] }, { eq: '3 + 3 + 3 + 3 = 12' }], cap: 'Or add the columns: 4 columns of 3 is 3 + 3 + 3 + 3. That is 12 too.' }] },
    g2_8: { name: 'Adding with regrouping', scenes: [
      { pic: [{ blocks: [38, 25] }], cap: 'Let’s add 38 + 25. Show both numbers with blocks.' },
      { pic: [{ cubes: 13 }, { eq: '8 + 5 = 13' }], cap: 'Add the ones first: 8 ones and 5 ones make 13 ones.' },
      { pic: [{ blocks: [13] }], cap: '13 ones is too many for the ones place. Trade 10 ones for 1 ten. Now there are 3 ones left.' },
      { pic: [{ eq: '3 + 2 + 1 = 6 tens' }], cap: 'Add the tens: 3 tens and 2 tens and the 1 new ten make 6 tens.' },
      { pic: [{ cols: ['1 ', '38', '+ 25', '63'] }], cap: 'In columns, the small 1 above the tens shows the new ten.' },
      { pic: [{ blocks: [63] }, { eq: '38 + 25 = 63' }], cap: '6 tens and 3 ones. 38 + 25 = 63.' }] },
    g2_9: { name: 'Subtracting with regrouping', scenes: [
      { pic: [{ blocks: [52] }], cap: `Let’s find 52 ${M} 27. Show 52 with 5 tens and 2 ones.` },
      { pic: [{ blocks: [52] }], cap: 'We need to take away 7 ones, but there are only 2 ones.' },
      { pic: [{ bt: [0, 4, 12] }], cap: 'Trade 1 ten for 10 ones. Now there are 4 tens and 12 ones. It is still 52.' },
      { pic: [{ eq: `12 ${M} 7 = 5` }], cap: `Take away the ones: 12 ${M} 7 = 5 ones.` },
      { pic: [{ eq: `4 ${M} 2 = 2 tens` }], cap: `Take away the tens: 4 tens ${M} 2 tens = 2 tens.` },
      { pic: [{ blocks: [25] }, { eq: `52 ${M} 27 = 25` }], cap: `2 tens and 5 ones: 52 ${M} 27 = 25. Check by adding: 25 + 27 = 52.` }] },
    g3_4: { name: 'What multiplication means', scenes: [
      { pic: [{ groups: [4, 3, '🍎'] }], cap: 'Here are 4 bags with 3 apples in each bag.' },
      { pic: [{ eq: '3 + 3 + 3 + 3 = 12' }], cap: 'We could add 3 four times: 3 + 3 + 3 + 3 = 12.' },
      { pic: [{ groups: [4, 3, '🍎'] }, { eq: '4 × 3 = 12' }], cap: 'Multiplication is a quicker way: 4 groups of 3 is 4 × 3 = 12.' },
      { pic: [{ arr: [4, 3] }], cap: 'An array shows it too: 4 rows with 3 dots in each row.' },
      { pic: [{ open: [0, 3, 3, 3, 3] }], cap: 'On a number line, make 4 jumps of 3: 3, 6, 9, 12.' },
      { pic: [{ arr: [3, 4] }, { eq: '3 × 4 = 12' }], cap: 'Turn the array: 3 rows of 4 is 12 too. Changing the order does not change the product.' }] },
    g3_7: { name: 'What division means', scenes: [
      { pic: [{ objs: ['🍓', 12] }], cap: '3 friends want to share 12 strawberries fairly.' },
      { pic: [{ groups: [3, 4, '🍓'] }], cap: 'Deal them out one at a time until none are left. Each friend gets 4.' },
      { pic: [{ eq: '12 ÷ 3 = 4' }], cap: 'Sharing equally is division: 12 ÷ 3 = 4.' },
      { pic: [{ groups: [4, 3, '🍓'] }], cap: 'Another way: put 3 strawberries in each bowl. How many bowls do we fill? 4 bowls.' },
      { pic: [{ open: [12, 3, 3, 3, 3], back: true }], cap: 'On a number line, jump back by 3 from 12 to 0. It takes 4 jumps.' },
      { pic: [{ eq: '4 × 3 = 12, so 12 ÷ 3 = 4' }], cap: 'Multiplication and division are partners. 4 × 3 = 12, so 12 ÷ 3 = 4.' }] },
    g3_9: { name: 'What a fraction means', scenes: [
      { pic: [{ frac: [1, 1] }], cap: 'Here is one whole granola bar.' },
      { pic: [{ frac: [4, 0] }], cap: 'Cut it into 4 equal parts. Every part is the same size.' },
      { pic: [{ frac: [4, 1] }, { eq: '1/4' }], cap: 'One part is one fourth, written 1/4. The bottom number tells how many equal parts make the whole.' },
      { pic: [{ frac: [4, 3] }, { eq: '3/4' }], cap: 'Shade 3 parts and you have 3/4. The top number counts the parts we are talking about.' },
      { pic: [{ fnl: [4, 3] }], cap: 'On a number line, split 0 to 1 into 4 equal jumps. 3/4 is 3 jumps from 0.' },
      { pic: [{ frac: [4, 4] }, { eq: '4/4 = 1' }], cap: 'All 4 parts is 4/4. That is one whole.' }] },
    g3_14: { name: 'Area', scenes: [
      { pic: [{ grid: [3, 4, 0] }], cap: 'Area is how much flat space a shape covers.' },
      { pic: [{ grid: [1, 1, 1] }], cap: 'We measure area with unit squares. This is 1 square unit.' },
      { pic: [{ grid: [3, 4, 12] }], cap: 'Cover the rectangle with unit squares and count them. It is 12 square units.' },
      { pic: [{ grid: [3, 4, 12] }, { eq: '3 × 4 = 12' }], cap: 'There are 3 rows of 4 squares, so we can multiply: 3 × 4 = 12.' },
      { pic: [{ eq: 'Area = length × width' }], cap: 'To find the area of a rectangle, multiply its side lengths.' },
      { pic: [{ grid: [2, 6, 12] }, { eq: '2 × 6 = 12' }], cap: 'A 2 by 6 rectangle looks different, but it also covers 12 square units.' }] },
    g4_3: { name: 'Multiplying by breaking apart', scenes: [
      { pic: [{ eq: '4 × 23 = ?' }], cap: 'Let’s find 4 × 23.' },
      { pic: [{ blocks: [23, 23, 23, 23] }], cap: 'That is 4 groups of 23. Each group has 2 tens and 3 ones.' },
      { pic: [{ amodel: [4, [20, 3]] }], cap: 'Break 23 into 20 and 3. Draw a rectangle in two parts.' },
      { pic: [{ amodel: [4, [20, 3]] }, { eq: '4 × 20 = 80' }], cap: '4 × 20 = 80. Think: 4 times 2 tens is 8 tens.' },
      { pic: [{ amodel: [4, [20, 3]] }, { eq: '4 × 3 = 12' }], cap: 'The small part: 4 × 3 = 12.' },
      { pic: [{ eq: '80 + 12 = 92' }], cap: 'Add the two parts: 80 + 12 = 92. So 4 × 23 = 92.' }] },
    g4_8: { name: 'Equivalent fractions', scenes: [
      { pic: [{ frac: [2, 1] }], cap: 'This strip shows 1/2.' },
      { pic: [{ frac: [2, 1] }, '=', { frac: [4, 2] }], cap: 'Cut each half into 2 equal parts. Now there are 4 parts and 2 are shaded: 2/4.' },
      { pic: [{ frac: [8, 4] }], cap: 'Cut each part again: now 4/8 are shaded. The shaded amount never changed.' },
      { pic: [{ eq: '1/2 = 2/4 = 4/8' }], cap: 'These are equivalent fractions. They name the same amount.' },
      { pic: [{ frac: [6, 3] }, { eq: '1/2 = 3/6' }], cap: 'Multiply the top and the bottom by the same number: 1 × 3 over 2 × 3 is 3/6.' },
      { pic: [{ frac: [12, 8] }, { frac: [12, 9] }], cap: 'To compare 2/3 and 3/4, rename them as twelfths: 8/12 and 9/12. So 3/4 is greater.' }] },
    g4_12: { name: 'Tenths and hundredths', scenes: [
      { pic: [{ frac: [10, 3] }], cap: 'Split one whole into 10 equal parts. Each part is one tenth.' },
      { pic: [{ frac: [10, 3] }, { eq: '3/10 = 0.3' }], cap: '3 tenths can be written as a fraction, 3/10, or as a decimal, 0.3.' },
      { pic: [{ g100: 37 }], cap: 'Split a whole into 100 equal parts. Each part is one hundredth. Here 37 parts are shaded.' },
      { pic: [{ g100: 37 }, { eq: '37/100 = 0.37' }], cap: '37 hundredths is 37/100, or 0.37.' },
      { pic: [{ g100: 30 }, { eq: '0.3 = 0.30' }], cap: '3 tenths covers the same space as 30 hundredths. 0.3 = 0.30.' },
      { pic: [{ eq: '0.40 > 0.37' }], cap: 'Compare 0.4 and 0.37: 0.4 is 40 hundredths, which is more than 37 hundredths.' }] },
    g5_9: { name: 'Adding unlike fractions', scenes: [
      { pic: [{ frac: [2, 1] }, '+', { frac: [3, 1] }], cap: 'Let’s add 1/2 + 1/3.' },
      { pic: [{ frac: [2, 1] }, '+', { frac: [3, 1] }], cap: 'Halves and thirds are different sizes, so we cannot just add the top numbers.' },
      { pic: [{ frac: [6, 3] }, '+', { frac: [6, 2] }], cap: 'Cut both into sixths: 1/2 = 3/6 and 1/3 = 2/6.' },
      { pic: [{ frac: [6, 5] }], cap: 'Now the parts are the same size: 3/6 + 2/6 = 5/6.' },
      { pic: [{ eq: '1/2 + 1/3 = 5/6' }], cap: 'So 1/2 + 1/3 = 5/6. Find a common denominator first, then add.' },
      { pic: [{ eq: `3/4 ${M} 1/2 = 3/4 ${M} 2/4 = 1/4` }], cap: `Subtracting works the same way: 3/4 ${M} 1/2 = 3/4 ${M} 2/4 = 1/4.` }] },
    g5_12: { name: 'Volume', scenes: [
      { pic: [{ cube: 1 }], cap: 'Volume is how much space a solid takes up. We measure it with unit cubes.' },
      { pic: [{ cube: 1 }, { eq: '1 cubic unit' }], cap: 'This cube is 1 unit long, 1 unit wide and 1 unit tall. It is 1 cubic unit.' },
      { pic: [{ layers: [4, 3, 1] }], cap: 'Fill the bottom of a box: 4 rows of 3 cubes. That is 12 cubes in one layer.' },
      { pic: [{ layers: [4, 3, 2] }], cap: 'Stack a second layer on top: 12 + 12 = 24 cubes.' },
      { pic: [{ eq: 'V = 4 × 3 × 2 = 24' }], cap: 'Volume = length × width × height. 4 × 3 × 2 = 24 cubic units.' },
      { pic: [{ eq: 'V = 12 × 2 = 24' }], cap: 'Or multiply the area of the base by the height: 12 × 2 = 24 cubic units.' }] }
  };

  /* ---------- extra picture parts ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const H = () => MP._h;
  function grid(r, c, k, u) {
    u = u || 26; let s = '';
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) s += `<rect x="${4 + j * u}" y="${4 + i * u}" width="${u}" height="${u}" fill="${i * c + j < k ? '#8ecae6' : '#fff'}" stroke="#334" stroke-width="1.5"/>`;
    return s;
  }
  function cubeSvg(x, y, a) {
    const d = a * .45;
    return `<polygon points="${x},${y + d} ${x + d},${y} ${x + a + d},${y} ${x + a},${y + d}" fill="#bde0fe" stroke="#334" stroke-width="1.4"/>`
      + `<polygon points="${x + a},${y + d} ${x + a + d},${y} ${x + a + d},${y + a} ${x + a},${y + a + d}" fill="#7aa9d6" stroke="#334" stroke-width="1.4"/>`
      + `<rect x="${x}" y="${y + d}" width="${a}" height="${a}" fill="#a2d2ff" stroke="#334" stroke-width="1.4"/>`;
  }
  const XP = {
    eq: v => `<div class="ls-eq" role="img" aria-label="${esc(v)}">${esc(v)}</div>`,
    tfr: n => H().tenFrame(n),
    tf2: ([a, b]) => `<div class="two">${H().tenFrame(a)}${H().tenFrame(b)}</div>`,
    cubes: n => H().baseTen(0, 0, n),
    bt: ([h, t, o]) => H().baseTen(h, t, o),
    clock: ([h, m]) => H().clock(h, m),
    groups: ([g, k, em]) => `<div class="ls-groups" role="img" aria-label="${g} groups of ${k} ${esc(em)}">${Array.from({ length: g }, () => `<span class="ls-grp" aria-hidden="true">${esc(em).repeat(k)}</span>`).join('')}</div>`,
    grid: ([r, c, k]) => H().S(8 + c * 26, 8 + r * 26, grid(r, c, k), 'ls-grid', `A ${r} by ${c} grid of unit squares${k ? `, ${k} shaded` : ''}`),
    g100: n => H().S(208, 208, grid(10, 10, n, 20), 'ls-grid', `A hundredths grid: 100 small squares, ${n} shaded`),
    fnl: ([d, k]) => {
      const x0 = 20, x1 = 300, X = i => (x0 + (x1 - x0) * i / d).toFixed(1); let s = `<line x1="${x0}" y1="40" x2="${x1}" y2="40" stroke="#334" stroke-width="2.5"/>`;
      for (let i = 0; i <= d; i++) s += `<line x1="${X(i)}" y1="32" x2="${X(i)}" y2="48" stroke="#334" stroke-width="2"/><text x="${X(i)}" y="68" text-anchor="middle" font-size="13" font-weight="700" fill="#334">${i === 0 ? 0 : i === d ? 1 : `${i}/${d}`}</text>`;
      for (let i = 0; i < k; i++) { const a = +X(i), b = +X(i + 1); s += `<path d="M${a} 37 Q${(a + b) / 2} 10 ${b} 37" fill="none" stroke="#d6336c" stroke-width="2"/>`; }
      s += `<circle cx="${X(k)}" cy="40" r="6" fill="#d6336c"/>`;
      return H().S(320, 78, s, 'ls-fnl', `Number line from 0 to 1 in ${d} equal parts, with ${k} jumps to ${k}/${d}`);
    },
    amodel: ([n, [a, b]]) => {
      const u = 9, wa = Math.max(70, a * u), wb = Math.max(52, b * u), h = 70;
      const s = `<rect x="4" y="22" width="${wa}" height="${h}" fill="#ffd6a5" stroke="#334" stroke-width="2"/><rect x="${4 + wa}" y="22" width="${wb}" height="${h}" fill="#caffbf" stroke="#334" stroke-width="2"/>`
        + `<text x="${4 + wa / 2}" y="16" text-anchor="middle" font-size="14" font-weight="800" fill="#334">${a}</text><text x="${4 + wa + wb / 2}" y="16" text-anchor="middle" font-size="14" font-weight="800" fill="#334">${b}</text>`
        + `<text x="${wa + wb + 12}" y="${22 + h / 2 + 5}" font-size="14" font-weight="800" fill="#334">${n}</text>`
        + `<text x="${4 + wa / 2}" y="${22 + h / 2 + 5}" text-anchor="middle" font-size="13" fill="#334">${n} × ${a}</text><text x="${4 + wa + wb / 2}" y="${22 + h / 2 + 5}" text-anchor="middle" font-size="13" fill="#334">${n} × ${b}</text>`;
      return H().S(wa + wb + 34, 100, s, 'ls-am', `Area model: a rectangle ${n} tall split into a ${a} part and a ${b} part`);
    },
    cube: () => H().S(80, 80, cubeSvg(14, 14, 44), 'ls-cube', 'One unit cube'),
    layers: ([l, w, h]) => {
      const a = 22, d = a * .45; let s = '';
      for (let z = 0; z < h; z++) for (let j = w - 1; j >= 0; j--) for (let i = 0; i < l; i++) s += cubeSvg(4 + i * a + j * d, 4 + (h - 1 - z) * a + (w - 1 - j) * d, a);
      return H().S(Math.ceil(8 + l * a + w * d + d), Math.ceil(8 + h * a + w * d + d), s, 'ls-layers', `A box of unit cubes: ${h} layer${h > 1 ? 's' : ''} of ${l} rows of ${w}, ${l * w * h} cubes`);
    }
  };
  function part(p) {
    if (p && typeof p === 'object') { const k = Object.keys(p).find(x => XP[x]); if (k) return XP[k](p[k], p); }
    return MP.WK ? MP.WK.part(p) : '';
  }
  /* a scene's picture: each part pops in after the one before (CSS .ls-part, delay from --i) */
  const pic = sc => `<div class="ls-pics">${sc.pic.map((p, i) => `<div class="ls-part" style="--i:${i}">${part(p)}</div>`).join('')}</div>`;

  /* ---------- timing ---------- */
  const words = s => (MP.SAY ? MP.SAY.text(s) : String(s)).split(/\s+/).filter(Boolean).length;
  /* time on screen for a scene: a pause to look at the picture, then the caption read at about 2.6 words a second at normal speed */
  const sceneMs = (sc, rate) => Math.round(1800 + words(sc.cap) * 1000 / (2.6 * (rate || .9) / .9));
  const totalMs = (id, rate) => (LESSONS[id] ? LESSONS[id].scenes.reduce((s, sc) => s + sceneMs(sc, rate), 0) : 0);
  const has = id => !!LESSONS[id];
  const minutes = id => Math.max(1, Math.round(totalMs(id) / 60000));

  MP.LESSONS = LESSONS;
  MP.LESSON = { LESSONS, part, pic, sceneMs, totalMs, has, minutes, XP };
  if (typeof module !== 'undefined') module.exports = MP.LESSON;
})(typeof window !== 'undefined' ? window : globalThis);
