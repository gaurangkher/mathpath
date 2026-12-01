/* MathPath grown-up notes (MPA-42): adult-facing background for a topic's lesson page.
   Shown only when a parent or teacher turns on "Show teacher/parent notes" on the Grown-ups page.
   Pilot: one topic per grade. All text is original to MathPath (written in our own words).

   Format, one entry per topic id:
     why:  one or two sentences on why the skill matters and what it leads to
     mis:  common misconceptions, each { m: what children often do or think, fix: a quick way to help }
     ask:  2–3 closing / discussion questions to ask after practice                                   */
(function (root) {
  'use strict';
  const NOTES = {
    k6: {
      why: 'Addition starts as putting groups together and counting the total. Children who can act out “3 and 2 more” with objects, fingers or drawings are ready for the plus and equal signs, and later for facts they just know.',
      mis: [
        { m: 'Counts every object again from 1 instead of counting on from the first group.', fix: 'Hide the first group under a cup, say its number, then count on: “3… 4, 5.”' },
        { m: 'Reads “+” and “=” as “and then” and writes 3 + 2 = 5 + 1 = 6 as a running story.', fix: 'Say “is the same as” for the equal sign and check that both sides really match.' },
        { m: 'Thinks the order matters: 2 + 3 and 3 + 2 are different answers.', fix: 'Turn a train of 2 red and 3 blue cubes around and ask if the total changed.' }
      ],
      ask: ['How did you find how many in all?', 'Can you show the same number a different way, like 4 and 1?', 'What story could go with 2 + 3 = 5?']
    },
    g1_5: {
      why: 'Grade 1 children move from counting to reasoning with facts they already know. Strategies such as doubles, near doubles and making ten turn hard facts into easy ones, and they are the same moves used later for bigger numbers.',
      mis: [
        { m: 'Counts on by ones for every fact, even 9 + 8, and makes off-by-one slips.', fix: 'Ask “Which fact near this one do you already know?” and point to doubles or a full ten frame.' },
        { m: 'With near doubles, adds 1 to the wrong double (6 + 7 → 7 + 7 + 1).', fix: 'Use the smaller number for the double, then add the extra one: 6 + 6, then 1 more.' },
        { m: 'When making ten, forgets to keep track of what was taken from the second number.', fix: 'Write the steps: 8 + 5 → 8 + 2 = 10, 5 − 2 = 3 left, 10 + 3 = 13.' }
      ],
      ask: ['Which facts are easy for you? Which ones are still tricky?', 'How does knowing 7 + 7 help you with 7 + 8?', 'Show me how a ten frame helps with 9 + 4.']
    },
    g2_8: {
      why: 'Two-digit addition puts place value to work: tens are added to tens and ones to ones. Understanding why we regroup 10 ones as 1 ten matters more than the written column method, which comes later and should make sense when it arrives.',
      mis: [
        { m: 'Adds digits without regard to place, e.g. 38 + 27 = 515 (8 + 7 = 15 written next to 3 + 2 = 5).', fix: 'Build both numbers with tens sticks and ones, then trade 10 ones for a ten.' },
        { m: 'Forgets the regrouped ten and gets 55 for 38 + 27.', fix: 'Ask for an estimate first (about 40 + 30 = 70) and compare it to the answer.' },
        { m: 'Lines numbers up on the left when writing them in columns.', fix: 'Label columns T and O before writing, or use grid paper.' }
      ],
      ask: ['When do you need to make a new ten?', 'How could you check your answer is about right?', 'Solve 38 + 27 another way, like adding tens first.']
    },
    g3_9: {
      why: 'Fractions are numbers, not just shaded pictures. In Grade 3 children learn that a fraction names equal parts of one whole, and that the bottom number tells the size of the parts. This is the base for all later work with fractions, decimals and ratios.',
      mis: [
        { m: 'Counts parts that are not equal, calling a shape cut into 4 unequal pieces “fourths”.', fix: 'Fold paper strips to make equal parts and compare pieces by laying them on top of each other.' },
        { m: 'Thinks 1/8 is bigger than 1/4 because 8 is bigger than 4.', fix: 'Share one pizza with 4 people and one with 8. Who gets the bigger slice?' },
        { m: 'Does not see fractions as points on a number line.', fix: 'Fold a strip into the number line from 0 to 1 and mark each fold.' }
      ],
      ask: ['What does the bottom number tell you? The top number?', 'Is 1/3 or 1/6 of the same sandwich more? How do you know?', 'Where would 3/4 go on a number line from 0 to 1?']
    },
    g4_8: {
      why: 'Equivalent fractions name the same amount in different-sized parts. Seeing that 2/3 = 4/6 (cut each part in two) is what makes comparing, adding and subtracting fractions possible in Grades 4 and 5.',
      mis: [
        { m: 'Adds the same number to top and bottom (1/2 → 2/3) and thinks it stays equal.', fix: 'Draw both on the same-sized bar. Multiplying splits every part; adding does not.' },
        { m: 'Compares by looking at one number only (3/8 > 2/3 because 3 > 2 or 8 > 3).', fix: 'Compare each fraction to 1/2 first, or rewrite with a common denominator.' },
        { m: 'Forgets the wholes must be the same size when comparing.', fix: 'Use fraction strips cut from the same length of paper.' }
      ],
      ask: ['How can two different fractions be equal?', 'Which is greater, 5/8 or 3/4? Explain two ways.', 'Why does multiplying top and bottom by the same number keep the value?']
    },
    g5_9: {
      why: 'Adding and subtracting fractions with unlike denominators needs a common unit: you can only add parts of the same size. This brings together equivalence, multiples and estimation, and prepares for algebra.',
      mis: [
        { m: 'Adds tops and bottoms: 1/2 + 1/3 = 2/5.', fix: 'Estimate first: 1/2 plus a bit more must be more than 1/2, and 2/5 is less.' },
        { m: 'Finds a common denominator but changes only the bottom numbers (1/2 → 1/6).', fix: 'Draw it: halves cut into sixths make 3 sixths, so the top changes too.' },
        { m: 'Always multiplies the denominators and then struggles with big numbers (4ths and 6ths → 24ths).', fix: 'Look for the smallest number both divide into: twelfths work for fourths and sixths.' }
      ],
      ask: ['Why can’t you just add the denominators?', 'Is 2/3 + 1/4 more or less than 1? How can you tell before calculating?', 'Which common denominator did you choose, and why?']
    }
  };
  root.MP = root.MP || {};
  root.MP.NOTES = NOTES;
})(typeof window !== 'undefined' ? window : globalThis);
