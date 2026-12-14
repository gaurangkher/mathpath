/* MathPath grown-up notes (MPA-42): adult-facing background for a topic's lesson page.
   Shown only when a parent or teacher turns on "Show teacher/parent notes" on the Grown-ups page.
   Pilot: one topic per grade. Roll-out 1 (2026-12-14): every Kindergarten, Grade 1 and Grade 2 topic. Grades 3–5 are next.
   All text is original to MathPath (written in our own words).
   The text is inserted as HTML, so write “less than” / “greater than” in words and never use the characters < > &.
   scripts/unit_test.js checks every entry: a real topic id, 2–4 misconceptions with a fix, 2–3 questions, no < > &.

   Format, one entry per topic id:
     why:  one or two sentences on why the skill matters and what it leads to
     mis:  common misconceptions, each { m: what children often do or think, fix: a quick way to help }
     ask:  2–3 closing / discussion questions to ask after practice                                   */
(function (root) {
  'use strict';
  const NOTES = {
    k1: {
      why: 'Counting is more than saying numbers in order. Children need to match one number word to each object and understand that the last number said tells how many. This idea, called cardinality, is the base for every later number skill.',
      mis: [
        { m: 'Says the numbers in order but skips or double-counts objects.', fix: 'Move each object to a new pile as it is counted, or touch and slide.' },
        { m: 'Counts again from 1 when asked “How many?” after counting.', fix: 'Ask “How many?” right after counting and praise “You said 4, so there are 4.”' },
        { m: 'Thinks zero is not a number.', fix: 'Count snacks on two plates, then eat them all. How many now? Zero.' }
      ],
      ask: ['How do you know there are 5?', 'If we move them around, how many are there now?', 'Show me 3 in a different way.']
    },
    k2: {
      why: 'Comparing groups is the first step toward comparing numbers. Matching objects one to one shows which group has more without needing to count, and later children compare the numbers themselves.',
      mis: [
        { m: 'Judges “more” by which row is longer, not by how many.', fix: 'Spread a group of 3 out and squeeze a group of 4 together, then match them one to one.' },
        { m: 'Thinks bigger objects mean a bigger number.', fix: 'Compare 3 large balls with 5 small beads by counting and matching.' }
      ],
      ask: ['Which group has more? How do you know?', 'What could you do to make the groups equal?', 'Is 4 more or less than 2?']
    },
    k3: {
      why: 'Numbers 6 to 10 are where children start to see numbers as made of smaller parts, especially 5 and some more. A ten frame makes these parts easy to see and prepares children for making ten later.',
      mis: [
        { m: 'Writes 6 and 9 the wrong way round or mixes them up.', fix: 'Trace the numbers in sand or with a finger on the table, saying the stroke out loud.' },
        { m: 'Loses track when counting more than 5 scattered objects.', fix: 'Put objects in a ten frame or in rows of 5 before counting.' }
      ],
      ask: ['How many more do you need to make 10?', 'Can you show 8 as 5 and some more?', 'Which number comes just after 7?']
    },
    k4: {
      why: 'Children learn to compare numbers up to 10 by matching, by counting and by knowing the order of the numbers. Knowing that a number later in the counting order is greater is a big step toward number sense.',
      mis: [
        { m: 'Says the group that takes up more space has more.', fix: 'Match objects one to one so the extra ones stand out.' },
        { m: 'Mixes up “more” and “fewer”.', fix: 'Use both words in daily talk: “You have fewer peas than me.”' }
      ],
      ask: ['Which number is greater, 7 or 9? How do you know?', 'If I have 6 and you have 6, who has more?', 'How could you check with your fingers?']
    },
    k5: {
      why: 'Sorting objects into groups and counting each group is the start of data work. Children learn that how you sort decides the groups, and that counting each group lets you compare them.',
      mis: [
        { m: 'Changes the sorting rule halfway through.', fix: 'Say the rule out loud before each object: “Is it red? Then it goes here.”' },
        { m: 'Thinks there is only one right way to sort.', fix: 'Sort the same toys by color, then again by size.' }
      ],
      ask: ['What rule did you use to sort?', 'Which group has the most? The fewest?', 'Can you sort these a different way?']
    },
    k7: {
      why: 'Subtraction starts as taking away from a group, but also means comparing and finding a missing part. Acting out stories helps children see what is happening before they use the minus sign.',
      mis: [
        { m: 'Counts the ones taken away instead of the ones left.', fix: 'Physically move the removed objects out of sight, then count what is left.' },
        { m: 'Thinks you can always subtract in either order, like addition.', fix: 'Act out 5 − 2 and then try 2 − 5 with real objects.' }
      ],
      ask: ['How many were there at the start? How many are left?', 'What story goes with 6 − 2 = 4?', 'Did the group get bigger or smaller? Why?']
    },
    k8: {
      why: 'Breaking numbers to 10 into parts (5 is 4 and 1, or 3 and 2) and finding the partner that makes 10 are key to later mental math. Children who know these partners can add and subtract much faster.',
      mis: [
        { m: 'Finds one way to make a number and stops.', fix: 'Shake 5 counters in a cup, spill, and record the red and yellow parts each time.' },
        { m: 'Has to count all 10 to find a missing partner.', fix: 'Use a ten frame: look at the empty spaces, not the full ones.' }
      ],
      ask: ['How many ways can you make 6?', 'If you have 7, how many more make 10?', 'Which partners of 10 do you just know?']
    },
    k9: {
      why: 'Counting to 20 and counting on from a number other than 1 prepare children for adding by counting on. The teen numbers are tricky because their names do not follow the pattern of the later decades.',
      mis: [
        { m: 'Says “ten-one, ten-two” or skips 15.', fix: 'Count objects in a ten frame and a second frame so the teens show 10 and some more.' },
        { m: 'Has to start at 1 every time.', fix: 'Play “I start, you continue”: you say 8, 9, and your child continues.' }
      ],
      ask: ['What number comes after 14? Before 14?', 'Can you count on from 11?', 'How many in all, if you count these 13 and 2 more?']
    },
    k10: {
      why: 'Seeing 11 to 19 as ten ones and some more ones is the start of place value. It helps children understand why “14” is written with a 1 and a 4.',
      mis: [
        { m: 'Writes 14 as 41, because you hear “four” first.', fix: 'Build 14 as a full ten frame and 4 more, then write the 1 for the ten first.' },
        { m: 'Thinks the 1 in 14 means one thing.', fix: 'Point to the full ten frame and ask “How many is this 1 worth?”' }
      ],
      ask: ['How many ones are in 16, besides the ten?', 'Show me 13 as ten and some more.', 'Why do teen numbers start with a 1?']
    },
    k11: {
      why: 'Counting to 100 by ones and by tens shows the repeating pattern of our number system. Knowing that each decade repeats the 1–9 pattern makes large numbers manageable.',
      mis: [
        { m: 'Stops or gets stuck at the decade change (29 → ?).', fix: 'Practise only the change points: 29, 30; 39, 40; 49, 50.' },
        { m: 'Says “twenty-ten” after 29.', fix: 'Count 10 more objects into a new cup: a new ten means a new decade name.' }
      ],
      ask: ['What comes after 59? After 69?', 'Count by tens to 100. How many tens did you say?', 'Start at 46 and count to 55.']
    },
    k12: {
      why: 'Naming shapes and describing where things are builds the vocabulary for geometry and for following directions. Children also learn that a shape keeps its name when it is turned or resized.',
      mis: [
        { m: 'Says a triangle upside down is not a triangle.', fix: 'Turn a paper triangle slowly and ask after each turn: still a triangle?' },
        { m: 'Calls every round solid a circle.', fix: 'Compare a ball and a paper circle: one is flat, one is solid.' }
      ],
      ask: ['How do you know this is a rectangle?', 'Is a ball flat or solid?', 'Where is the clock? Use a position word.']
    },
    k13: {
      why: 'Comparing shapes by sides, corners and faces moves children from “it looks like a door” to describing what makes a shape. Building and combining shapes prepares for area and fractions.',
      mis: [
        { m: 'Thinks a square is not a rectangle.', fix: 'Count sides and check corners: a square has everything a rectangle has.' },
        { m: 'Counts the same corner twice when counting around a shape.', fix: 'Put a small sticker or mark on each corner as it is counted.' }
      ],
      ask: ['How are a square and a triangle alike? Different?', 'What shapes can you make from two triangles?', 'How many faces does a box have?']
    },
    k14: {
      why: 'Comparing length, weight and capacity directly (side by side, in the hands, by pouring) gives meaning to measuring words before children use units and rulers.',
      mis: [
        { m: 'Compares lengths without lining up the ends.', fix: 'Stand both objects on the table so the ends are even.' },
        { m: 'Thinks bigger always means heavier.', fix: 'Compare a big pillow and a small can of beans.' }
      ],
      ask: ['Which is longer? How did you check?', 'Which holds more water? How can we find out?', 'Find something heavier than this book.']
    },
    g1_1: {
      why: 'Grade 1 addition covers many situations: adding to, putting together, and both parts unknown. Counting on from the larger number is the bridge from counting all to using facts.',
      mis: [
        { m: 'Counts all objects from 1 every time.', fix: 'Cover the first group with a hand and say its number, then count on.' },
        { m: 'Counts the starting number twice when counting on (5 + 3: “5, 6, 7”).', fix: 'Say the first number and then count jumps: “5… 6, 7, 8. Three jumps.”' },
        { m: 'Adds every number in a story, even when the story asks for a part.', fix: 'Act the story out before writing anything.' }
      ],
      ask: ['Which number did you start counting from? Why?', 'Is 3 + 6 the same as 6 + 3?', 'Make up a story for 4 + 5.']
    },
    g1_2: {
      why: 'Subtraction can mean taking away, finding a missing part, or comparing. Children who connect subtraction to addition (“think addition”) find subtraction facts much easier.',
      mis: [
        { m: 'Subtracts the smaller number from the larger, whatever the order (3 − 7 = 4).', fix: 'Act out the story with real objects: can you take 7 from 3?' },
        { m: 'Counts back and includes the starting number (9 − 3: “9, 8, 7”).', fix: 'Count jumps on a number line, not the numbers.' },
        { m: 'Thinks “how many more” means add.', fix: 'Line up two rows and look at the extra ones.' }
      ],
      ask: ['What addition fact helps with 10 − 4?', 'How many more is 8 than 5?', 'Show 9 − 3 on a number line.']
    },
    g1_3: {
      why: 'Seeing numbers in relation to 5 and 10 (7 is 5 and 2, and 3 away from 10) is the base for make-ten strategies and mental math with bigger numbers.',
      mis: [
        { m: 'Counts every dot in a ten frame instead of seeing groups.', fix: 'Flash the frame briefly so counting by ones is not possible.' },
        { m: 'Does not know the partners of 10 quickly.', fix: 'Play “show me fingers”: you show 6, your child shows the rest to 10.' }
      ],
      ask: ['How did you see 8 so fast?', 'How many more make 10?', 'Show 9 as 5 and something.']
    },
    g1_4: {
      why: 'Finding an unknown number in an equation (8 + ? = 13) builds algebraic thinking. Children also learn that adding numbers in any order or grouping gives the same total.',
      mis: [
        { m: 'Writes the total as the answer to 8 + ? = 13.', fix: 'Read it as a story: “8 and how many more make 13?” and model with objects.' },
        { m: 'Thinks the = sign means “write the answer next”.', fix: 'Mix up the layout: 13 = 8 + ?, and read = as “is the same as”.' }
      ],
      ask: ['What number makes this true?', 'How can subtraction help find the missing part?', 'Does 3 + 5 + 7 give the same total in any order?']
    },
    g1_6: {
      why: 'Subtraction facts to 20 become easy when children think of the related addition fact or make a ten. The equal sign is also a big idea here: it means both sides have the same value.',
      mis: [
        { m: 'Says 7 = 15 − 8 is false because “the answer must come last”.', fix: 'Build both sides with blocks and compare them.' },
        { m: 'Counts back by ones for every fact, like 15 − 9.', fix: 'Think addition: 9 plus what makes 15? Or go back to 10 first: 15 − 5 − 4.' },
        { m: 'Says 5 + 2 = 7 + 3 when doing several steps.', fix: 'Write each step as its own number sentence.' }
      ],
      ask: ['Is 6 + 4 = 5 + 5 true? Why?', 'How does 8 + 7 = 15 help with 15 − 8?', 'Which subtraction facts are still tricky?']
    },
    g1_7: {
      why: 'Counting to 120, starting at any number, shows that the pattern of tens continues past 100. Reading and writing these numbers prepares children for place value.',
      mis: [
        { m: 'Writes 103 as 1003 or 10003.', fix: 'Count objects past 100 and write each one, comparing to how 3 and 13 are written.' },
        { m: 'Gets stuck at 109 or 119.', fix: 'Practise counting through just those change points with a number chart.' }
      ],
      ask: ['What number comes after 109?', 'Start at 96 and count to 104.', 'Where is the pattern of 1 to 9 on the chart?']
    },
    g1_8: {
      why: 'Understanding that a two-digit number is tens and ones is the most important idea in Grade 1 number work. It makes adding, subtracting and comparing bigger numbers possible.',
      mis: [
        { m: 'Thinks the 3 in 34 means 3, not 30.', fix: 'Build 34 with bundles and ones, and ask how many sticks the 3 stands for.' },
        { m: 'Can count bundles but does not trust that a bundle is 10.', fix: 'Unbundle one and count it together, then bundle it again.' }
      ],
      ask: ['How many tens and ones are in 58?', 'Which is worth more, the 5 or the 8?', 'Show 40 with bundles. How many ones are left over?']
    },
    g1_9: {
      why: 'Comparing two-digit numbers uses place value: the tens decide first. The symbols greater than, less than and equal give children a short way to record what they find.',
      mis: [
        { m: 'Says 29 is bigger than 41 because 9 is bigger than 1.', fix: 'Build both numbers with bundles and compare the tens first.' },
        { m: 'Mixes up the greater-than and less-than signs.', fix: 'Read from left to right: the open side faces the bigger number.' }
      ],
      ask: ['Which number is greater, 63 or 36? How do you know?', 'When do you need to look at the ones?', 'Read this sign out loud.']
    },
    g1_10: {
      why: 'Adding within 100 using tens and ones, and finding 10 more, help children see that tens are added to tens and ones to ones. Regrouping 10 ones as a ten is a key idea.',
      mis: [
        { m: 'Adds 10 more by changing the ones digit (23 + 10 = 24).', fix: 'Add a ten bundle and recount, or move down one row on a hundred chart.' },
        { m: 'Adds a one-digit number to the tens (34 + 5 = 84).', fix: 'Build both numbers with tens and ones and combine the same kinds.' }
      ],
      ask: ['What is 10 more than 47? How do you know?', 'Did you make a new ten? Where?', 'Show 36 + 20 two ways.']
    },
    g1_11: {
      why: 'Subtracting tens (70 − 30) and finding 10 less use the same place-value thinking as adding. Children see that 7 tens take away 3 tens is like 7 − 3.',
      mis: [
        { m: 'Subtracts 10 by taking 1 from the ones (45 − 10 = 44).', fix: 'Take away a ten bundle and recount.' },
        { m: 'Writes 70 − 30 = 4.', fix: 'Say it in tens: 7 tens take away 3 tens is 4 tens. What number is 4 tens?' }
      ],
      ask: ['How does 8 − 5 help with 80 − 50?', 'What is 10 less than 62?', 'Show 90 − 40 with dimes.']
    },
    g1_12: {
      why: 'Measuring with same-size units (paper clips, cubes) teaches what a length measurement means: how many units fit end to end. This is the base for using rulers in Grade 2.',
      mis: [
        { m: 'Leaves gaps or overlaps between units.', fix: 'Line units up against a strip of tape so they must touch.' },
        { m: 'Mixes unit sizes and still trusts the number.', fix: 'Measure the same object with big and small clips and compare.' },
        { m: 'Does not start at one end of the object.', fix: 'Line the first unit up with the edge of the table and the object.' }
      ],
      ask: ['Why must the clips touch end to end?', 'Which is longer, and by how many clips?', 'Would it take more paper clips or more pencils to measure the table?']
    },
    g1_13: {
      why: 'Telling time to the hour and half hour links the clock to daily routines. Children learn what each hand shows and that the hour hand moves between numbers.',
      mis: [
        { m: 'Mixes up the hour and minute hands.', fix: 'Call them the short hour hand and the long minute hand, and say the hour hand first.' },
        { m: 'At half past, reads the hour as the next number.', fix: 'Show on a model clock that the hour hand is halfway between, not on the next number.' }
      ],
      ask: ['Where is the hour hand at half past 4?', 'What do we do at 7:00 in the morning?', 'What time will it be in one hour?']
    },
    g1_14: {
      why: 'Collecting answers, organizing them and asking questions about them is the start of statistics. Children learn to answer “how many more” and “how many in all” from data.',
      mis: [
        { m: 'Reads only the biggest category and stops.', fix: 'Ask comparison questions: how many more, how many fewer, how many in all.' },
        { m: 'Makes tally marks without grouping by 5.', fix: 'Show the fifth mark crossing four, then count tallies by fives.' }
      ],
      ask: ['What does this graph tell us?', 'How many more chose cats than dogs?', 'What question could we ask next?']
    },
    g1_15: {
      why: 'Children learn to describe shapes by what defines them (closed, number of sides and corners) instead of by color, size or how they are turned. Combining shapes prepares for fractions and area.',
      mis: [
        { m: 'Thinks a shape must look like the textbook picture to count.', fix: 'Show long, thin, tilted and upside-down triangles and test each one.' },
        { m: 'Counts an open figure as a shape.', fix: 'Build one with a gap and ask if a toy could escape from inside.' }
      ],
      ask: ['What makes a triangle a triangle?', 'Does color matter? Size?', 'What new shape do two triangles make?']
    },
    g1_16: {
      why: 'Splitting shapes into two or four equal shares is the start of fractions. The key idea is that the parts must be equal, and more shares means smaller shares.',
      mis: [
        { m: 'Calls any two pieces halves.', fix: 'Stack the pieces on top of each other to check that they match.' },
        { m: 'Thinks a fourth is bigger than a half because 4 is bigger than 2.', fix: 'Cut two equal sandwiches, one into halves and one into fourths, and compare a piece of each.' }
      ],
      ask: ['Are these halves? How can you check?', 'Which is bigger, a half or a fourth of the same pizza?', 'How many fourths make the whole?']
    },
    g2_1: {
      why: 'Grade 2 word problems include one-step and two-step stories with unknowns in every position. Drawing a bar model or writing an equation with a symbol for the unknown helps children see the structure, not just the numbers.',
      mis: [
        { m: 'Picks the operation from a keyword (“more” means add) without reading the whole story.', fix: 'Retell the story in your own words and draw it before choosing an operation.' },
        { m: 'Solves only the first step of a two-step problem.', fix: 'Ask “What does the question want?” and check that the answer matches it.' }
      ],
      ask: ['What do you know, and what do you need to find?', 'Draw a picture or a bar for the story.', 'Does your answer make sense? Why?']
    },
    g2_2: {
      why: 'By the end of Grade 2 children should add within 20 fluently. Strategies such as doubles, near doubles and making ten turn hard facts into easy ones and lead to quick recall.',
      mis: [
        { m: 'Still counts on by ones for facts like 8 + 7.', fix: 'Ask which known fact is close: 7 + 7 or 8 + 8.' },
        { m: 'Makes ten but forgets the rest of the second number (8 + 5 → 10 + 5).', fix: 'Write the split: 5 is 2 and 3, so 8 + 2 = 10 and 3 more.' }
      ],
      ask: ['Which facts do you know right away?', 'How can 9 + 6 become a ten fact?', 'Which strategy did you use for 7 + 8?']
    },
    g2_3: {
      why: 'Subtracting within 20 fluently depends on knowing that subtraction is the opposite of addition. Thinking addition and going back through 10 are the strategies to build.',
      mis: [
        { m: 'Counts back by ones and loses track for facts like 16 − 9.', fix: 'Think addition: 9 plus what makes 16? Count up on a number line.' },
        { m: 'Does not see that 14 − 6 and 6 + 8 = 14 are related.', fix: 'Write fact families together: two additions and two subtractions.' }
      ],
      ask: ['What addition fact helps with 15 − 7?', 'How would you go back through 10 for 13 − 5?', 'Which subtraction facts are still tricky?']
    },
    g2_4: {
      why: 'Equal groups and arrays prepare children for multiplication in Grade 3. Even and odd numbers come from whether things can be put in pairs.',
      mis: [
        { m: 'Counts every object in an array by ones.', fix: 'Count one row, then skip count by rows.' },
        { m: 'Thinks a number is even if it is big, or odd if it is small.', fix: 'Pair objects up: a leftover one means odd.' }
      ],
      ask: ['How many rows? How many in each row?', 'Write an addition sentence for this array.', 'Is 15 even or odd? How do you know?']
    },
    g2_5: {
      why: 'Understanding numbers to 100 as tens and ones, and counting by 5s and 10s, supports mental math and money. The same number can be shown in more than one way.',
      mis: [
        { m: 'Thinks 47 can only be 4 tens and 7 ones.', fix: 'Unbundle a ten: 3 tens and 17 ones is still 47.' },
        { m: 'Writes forty-seven as 407.', fix: 'Use place-value cards: 40 with 7 placed over the zero.' }
      ],
      ask: ['Show 63 two different ways.', 'Count by fives from 35 to 70.', 'What does the 6 in 63 mean?']
    },
    g2_6: {
      why: 'Mental addition with tens and ones (34 + 25 = 50 + 9) uses place value and builds number sense that pencil methods alone do not give.',
      mis: [
        { m: 'Adds the tens digit of one number to the ones of the other.', fix: 'Say the values out loud: 30 and 20, 4 and 5.' },
        { m: 'Forgets to add the ones after adding the tens.', fix: 'Write the partial sums: 50, then 9, then 59.' }
      ],
      ask: ['How did you add 38 + 20 in your head?', 'Is it easier to add tens first or ones first?', 'What is 10 more than 76? 100 more?']
    },
    g2_7: {
      why: 'Mental subtraction strategies such as subtracting tens first, counting up, or taking away a friendly number and adjusting help children subtract within 100 flexibly.',
      mis: [
        { m: 'Subtracts 28 as 30 and then subtracts 2 more instead of adding 2 back.', fix: 'Use coins: you took away 30 but only needed to take 28, so give 2 back.' },
        { m: 'Subtracts the smaller digit from the larger in each place (52 − 17 = 45).', fix: 'Estimate first: about 50 − 20 = 30, so 45 is too big.' }
      ],
      ask: ['How did you work out 65 − 30?', 'Why did you add 2 back?', 'Could you count up instead?']
    },
    g2_9: {
      why: 'Subtracting two-digit numbers with regrouping means breaking a ten into ten ones. Children who model this with blocks or money understand why the written steps work.',
      mis: [
        { m: 'Subtracts the smaller digit from the larger in each column (42 − 17 = 35).', fix: 'Build 42 and try to take 7 ones: there are only 2, so break a ten.' },
        { m: 'Breaks a ten but forgets to reduce the tens.', fix: 'Cross out and rewrite the tens digit each time you trade.' }
      ],
      ask: ['When did you need to break a ten?', 'How can you check the answer with addition?', 'Is your answer about right? Estimate first.']
    },
    g2_10: {
      why: 'Numbers to 1,000 extend place value to hundreds. Children read, write, compare and skip count, and see that 10 tens make a hundred just as 10 ones make a ten.',
      mis: [
        { m: 'Writes three hundred forty as 30040.', fix: 'Use place-value cards that overlap: 300, then 40 over the zeros.' },
        { m: 'Forgets the zero in numbers like 507.', fix: 'Build it with blocks: no tens, so the tens place shows 0.' }
      ],
      ask: ['What is the value of the 4 in 348?', 'Which is greater, 409 or 490? Why?', 'Count by tens from 380 to 450.']
    },
    g2_11: {
      why: 'Adding and subtracting within 1,000 uses the same ideas as two-digit work: add or subtract like places and regroup when needed. Models make sense of the steps.',
      mis: [
        { m: 'Lines digits up from the left.', fix: 'Write numbers in a place-value chart with H, T and O columns.' },
        { m: 'Regroups across a zero incorrectly (400 − 123).', fix: 'Model with blocks: break a hundred into tens, then a ten into ones.' }
      ],
      ask: ['Did you regroup? Where?', 'Estimate before you calculate. Is your answer close?', 'Solve 503 − 198 in a different way.']
    },
    g2_12: {
      why: 'Children recognize and draw shapes by their number of sides and angles, split rectangles into rows and columns of squares, and divide shapes into halves, thirds and fourths.',
      mis: [
        { m: 'Thinks equal shares must look the same shape.', fix: 'Cut a square into halves two ways and lay the pieces on top of each other.' },
        { m: 'Counts angles inside and outside, or misses corners.', fix: 'Mark each corner with a dot as you count.' }
      ],
      ask: ['How many sides and angles does a pentagon have?', 'How many squares cover this rectangle? How did you count?', 'Are these thirds? How do you know?']
    },
    g2_13: {
      why: 'Counting coins combines skip counting with place value. Starting with the coins worth the most and counting on is the strategy to build.',
      mis: [
        { m: 'Counts coins as ones, so 3 dimes is 3 cents.', fix: 'Say the value as you touch each coin: 10, 20, 30.' },
        { m: 'Thinks a nickel is worth more than a dime because it is bigger.', fix: 'Compare 1 dime with 2 nickels.' }
      ],
      ask: ['Which coin did you count first? Why?', 'Show 40 cents two different ways.', 'How much more do you need to make a dollar?']
    },
    g2_14: {
      why: 'Money word problems use addition and subtraction in a real setting. Making change by counting up is a useful mental strategy.',
      mis: [
        { m: 'Mixes up dollars and cents notation ($75 for 75¢).', fix: 'Show 75¢ with coins and $75 with paper money and compare.' },
        { m: 'Subtracts to find change and makes regrouping mistakes.', fix: 'Count up from the price to the amount paid, using coins.' }
      ],
      ask: ['How much change from 50¢ if it costs 34¢?', 'How did you count up?', 'Write the amount two ways.']
    },
    g2_15: {
      why: 'Measuring with rulers in inches, feet, centimeters and meters gives meaning to standard units. Estimating first builds a sense of how long a unit is.',
      mis: [
        { m: 'Starts measuring at 1 instead of 0 on the ruler.', fix: 'Measure the same object starting at 0 and then at 1 and compare.' },
        { m: 'Thinks a larger number means a longer object, whatever the unit.', fix: 'Measure one object in inches and in centimeters and compare.' }
      ],
      ask: ['Where do you start on the ruler?', 'Why is the number of centimeters bigger than inches?', 'How much longer is the book than the pencil?']
    },
    g2_16: {
      why: 'Telling time to five minutes, using a.m. and p.m., and making and reading bar graphs and picture graphs connect counting and comparing to everyday life.',
      mis: [
        { m: 'Reads the minute hand by the number it points to (on the 3 means 3 minutes).', fix: 'Count by fives around the clock and label the minutes outside the numbers.' },
        { m: 'Reads a bar graph by counting the squares instead of using the scale.', fix: 'Line a ruler from the top of the bar to the scale.' }
      ],
      ask: ['What time is it when the minute hand is on the 9?', 'Is dinner a.m. or p.m.?', 'How many more chose soccer than tennis on our graph?']
    },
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
        { m: 'Compares by looking at one number only (3/8 is greater than 2/3 because 8 is greater than 3).', fix: 'Compare each fraction to 1/2 first, or rewrite with a common denominator.' },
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
