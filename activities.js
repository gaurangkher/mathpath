/* MathPath "Try it at home" activity cards (MPA-41): one short offline activity per topic that a parent or teacher can run
   with everyday objects. Shown on the lesson page and printable from the worksheet maker (next to the worksheet).
   Pilot: one topic per grade, chosen from standards the coverage map marks as thin (one app topic only):
     K Topic 8 (K.OA.A.3–5), G1 Topic 12 (1.MD.A.1–2), G2 Topic 15 (2.MD.A.1–4), G3 Topic 14 (3.MD.C.5–7),
     G4 Topic 12 (4.NF.C.5–7), G5 Topic 12 (5.MD.C.3–5).
   All text is original to MathPath, written in our own words. It is not copied or adapted from the research books (see MPA-35).

   Format, one entry per topic id:
     name   short activity title
     time   rough duration
     mat    materials (household items)
     steps  what to do, in order (3–5 short steps)
     talk   one question to talk about at the end
     more   optional: how to make it easier or harder                                                                    */
(function (root) {
  'use strict';
  const ACTS = {
    k8: {
      name: 'Hide and seek ten', time: '10 minutes',
      mat: ['10 small things that are all alike (dry pasta, buttons or coins)', 'A cup or a bowl to hide them under'],
      steps: ['Count the 10 things together, touching each one.', 'While your child closes their eyes, hide some under the cup and leave the rest out.',
        'Your child counts the ones left out and works out how many are hiding. Lift the cup to check.', 'Swap jobs: now your child hides and you work it out. Try 5 or 6 rounds.'],
      talk: 'When 7 were outside, how did you know 3 were hiding? Can 10 be made another way?',
      more: 'Easier: start with 5 things. Harder: use 8 or 9 and say the number sentence, like “6 and 4 make 10.”'
    },
    g1_12: {
      name: 'Paper-clip measuring', time: '15 minutes',
      mat: ['A box of paper clips (or Lego bricks, all the same size)', '4 or 5 things to measure: a spoon, a shoe, a book, a crayon, a remote'],
      steps: ['Line up the things from shortest to longest by guessing first, then by laying them side by side with one end even.',
        'Make a chain of paper clips along one thing, end to end with no gaps or overlaps.', 'Count the clips. Say it as a length: “The spoon is 6 paper clips long.”',
        'Measure two more things and check that the order matches your line-up.'],
      talk: 'Why is it important that the clips touch and do not overlap? What would happen if we used big and small clips together?',
      more: 'Harder: measure the same thing with clips and then with Lego bricks. Which number is bigger, and why?'
    },
    g2_15: {
      name: 'Guess, then measure', time: '15–20 minutes',
      mat: ['A ruler or a tape measure with inches and centimeters', 'Paper and a pencil', 'Things around the house: a fork, a book, a door handle, a pillow'],
      steps: ['Show how long 1 inch and 1 centimeter are on the ruler. Find something that is about 1 inch long.',
        'Pick a thing, and each of you writes an estimate in inches before measuring.', 'Measure it, starting at the 0 mark, and write the real length next to the guesses. Whose guess was closer?',
        'Measure one thing in inches and again in centimeters. Write both numbers.', 'Measure two things and find how much longer one is than the other.'],
      talk: 'The book is about 11 inches but about 28 centimeters. Why is the number of centimeters bigger?',
      more: 'Harder: estimate a long distance, like the length of a hallway, in feet, then check with the tape measure.'
    },
    g3_14: {
      name: 'Cover it up', time: '15 minutes',
      mat: ['Square sticky notes, square crackers or square paper tiles (all the same size)', 'Two or three flat rectangles: a placemat, a book cover, a tray'],
      steps: ['Guess how many squares will cover the book cover with no gaps and no overlaps.', 'Cover it and count. That number is the area in square units.',
        'Look at the rows: how many squares in one row, and how many rows? Check that rows × squares in a row gives the same total.',
        'Cover a second shape only along one long edge and one short edge. Use multiplication to work out the area without filling it in, then fill it to check.'],
      talk: 'Why does multiplying the number of rows by the number in each row give the area?',
      more: 'Harder: make an L-shaped area out of two rectangles and find the total by adding the two areas.'
    },
    g4_12: {
      name: 'Pocket-change decimals', time: '15 minutes',
      mat: ['A handful of coins: pennies, dimes, and a few quarters', 'Paper and a pencil'],
      steps: ['Agree that one dollar is the whole. A dime is one tenth of it (0.1) and a penny is one hundredth (0.01).',
        'Make an amount, like 3 dimes and 4 pennies. Write it as a decimal of a dollar: 0.34.', 'Show that 0.3 and 0.30 are the same amount: 3 dimes or 30 pennies.',
        'Each of you grabs a small handful of dimes and pennies. Write both amounts as decimals and decide which is greater. Count the coins to check.'],
      talk: 'Is 0.5 or 0.45 more money? How do the coins help you decide?',
      more: 'Easier: use only dimes. Harder: write each amount as a fraction too (34/100) and put three amounts in order.'
    },
    g5_12: {
      name: 'Box builders', time: '20 minutes',
      mat: ['About 30 to 60 small cubes: sugar cubes, dice or building blocks that are cubes', 'A small box, like a tea or jewelry box'],
      steps: ['Build a box shape (a rectangular prism) 3 cubes long and 2 cubes wide. That is one layer. How many cubes is it?',
        'Add a second and a third layer. Count the cubes, then check with length × width × height.', 'Build a different box with the same number of cubes. Is the volume the same?',
        'Guess how many cubes would fill the real box. Fill one layer, count it, then work out how many layers fit.'],
      talk: 'Why can we multiply the cubes in one layer by the number of layers instead of counting every cube?',
      more: 'Harder: find every box you can build with exactly 24 cubes.'
    }
  };
  root.MP = root.MP || {};
  root.MP.ACTS = ACTS;
})(typeof window !== 'undefined' ? window : globalThis);
