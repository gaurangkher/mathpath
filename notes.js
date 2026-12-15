/* MathPath grown-up notes (MPA-42): adult-facing background for a topic's lesson page.
   Shown only when a parent or teacher turns on "Show teacher/parent notes" on the Grown-ups page.
   Pilot: one topic per grade. Roll-out 1 (2026-12-14): every Kindergarten, Grade 1 and Grade 2 topic.
   Roll-out 2 (2026-12-14): every Grade 3, 4 and 5 topic, so all K–5 topics have notes.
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
    },
    g3_1: {
      why: 'Reading, writing and rounding numbers to 1,000 and beyond rests on one idea: a digit’s place decides its value. Rounding gives children a quick way to check whether an answer makes sense.',
      mis: [
        { m: 'Writes numbers just as they sound, so three hundred five becomes 3005.', fix: 'Build it on a chart with hundreds, tens and ones, and ask what goes in the empty tens place.' },
        { m: 'Rounds down by lowering the digit, so 342 to the nearest ten becomes 330.', fix: 'Mark 340 and 350 on a number line and ask which one 342 is closer to.' },
        { m: 'Compares numbers by their last or biggest digit, saying 389 is greater than 412.', fix: 'Compare the hundreds first. Move to the tens only if the hundreds match.' }
      ],
      ask: ['What is the 7 worth in 472? In 742?', 'Which two tens is 268 between? Which is closer?', 'When would a rounded number be good enough?']
    },
    g3_2: {
      why: 'Estimating and mental math show whether a child understands numbers, not just the written steps. A child who expects an answer near 600 will notice when a slip gives 6,000.',
      mis: [
        { m: 'Works out the exact answer first and then rounds it.', fix: 'Ask for the estimate in five seconds, before anyone picks up a pencil.' },
        { m: 'After adding a friendly number, adjusts the wrong way: 56 + 29 as 56 + 30 + 1.', fix: 'Ask “Did we add too much or too little?” We added 1 too many, so take 1 away.' }
      ],
      ask: ['About how much is 298 + 405? How did you get it?', 'How could you find 400 − 198 in your head?', 'Is your estimate more or less than the exact answer? Why?']
    },
    g3_3: {
      why: 'Adding and subtracting three-digit numbers uses the same trades children learned with tens and ones. Two-step stories add a new skill: deciding what to find first.',
      mis: [
        { m: 'Subtracts the smaller digit from the larger one in each place, so 432 − 178 becomes 346.', fix: 'Build 432 with drawings of hundreds, tens and ones and try to take away 8 ones. A trade is needed.' },
        { m: 'Gets stuck regrouping across a zero, as in 503 − 267.', fix: 'Trade one hundred for 10 tens first, then one of those tens for 10 ones. 503 is 4 hundreds, 9 tens and 13 ones.' },
        { m: 'Stops after the first step of a two-step story.', fix: 'Read the question again at the end and ask “Did we answer this?”' }
      ],
      ask: ['Where did you have to trade? How did you know?', 'How can you use adding to check a subtraction?', 'What did you have to find out first in this story?']
    },
    g3_4: {
      why: 'Multiplication is a new way of seeing numbers: counting equal groups instead of single things. Understanding groups and arrays first makes the facts easier to learn and helps later with area and division.',
      mis: [
        { m: 'Adds the two numbers, so 4 × 3 becomes 7.', fix: 'Say “4 groups of 3” and draw 4 circles with 3 dots in each.' },
        { m: 'Draws groups that are not equal.', fix: 'Count each group out loud. If they do not match, multiplication does not fit yet.' },
        { m: 'Counts an array one by one every time.', fix: 'Cover all but one row, then uncover a row at a time and skip count.' }
      ],
      ask: ['What does the 4 mean in 4 × 3? What does the 3 mean?', 'What story could go with 5 × 2?', 'Why do 3 × 6 and 6 × 3 have the same total?']
    },
    g3_5: {
      why: 'Facts with 2, 5, 9 and 10 have clear patterns, so children can learn them with understanding. These facts become anchors for working out the harder ones.',
      mis: [
        { m: 'Skip counts but starts at zero as the first group, so 4 × 5 becomes 15.', fix: 'Put up one finger for each group while counting: 5, 10, 15, 20.' },
        { m: 'Mixes up times 1 and times 0, saying 6 × 0 = 6.', fix: 'Ask “If I have 6 plates with 0 cookies on each, how many cookies are there?”' },
        { m: 'Knows a nines fact is close to a tens fact but takes away the wrong amount: 9 × 7 as 70 − 9.', fix: 'Say it in groups: 10 sevens, take away 1 seven, is 63.' }
      ],
      ask: ['What do you notice about the last digit when you count by 5s?', 'How can 10 × 6 help you find 9 × 6?', 'Can a number in the 2s pattern ever be odd? Why not?']
    },
    g3_6: {
      why: 'Breaking a hard fact into two easy ones uses the distributive property, one of the most useful ideas in math. It means a child is never stuck on a forgotten fact, and it leads to multiplying larger numbers.',
      mis: [
        { m: 'Breaks apart both numbers and multiplies only the matching parts: 6 × 7 as 5 × 5 + 1 × 2.', fix: 'Draw the array and split it with one line. Only one of the two numbers gets broken apart.' },
        { m: 'Adds one instead of one more group: 6 × 8 as 5 × 8 + 1.', fix: 'Say it in words: 5 eights and 1 more eight.' },
        { m: 'For 4 × 60, adds a zero without knowing why.', fix: 'Say “4 times 6 tens is 24 tens” and then ask what 24 tens is worth.' }
      ],
      ask: ['Which facts that you know could help with 7 × 8?', 'Show two different ways to break apart 6 × 9.', 'How are 3 × 7 and 3 × 70 alike?']
    },
    g3_7: {
      why: 'Division answers two kinds of questions: how many in each group, and how many groups. Children who meet both can make sense of stories instead of guessing which operation to use.',
      mis: [
        { m: 'Thinks the order does not matter, so 3 ÷ 12 is the same as 12 ÷ 3.', fix: 'Act it out: 12 crackers for 3 people, then 3 crackers for 12 people.' },
        { m: 'Shares things out unequally.', fix: 'Deal one at a time, like cards, and check that every group matches.' },
        { m: 'Mixes up the number of groups with the number in each group.', fix: 'Label the answer with words: “4 crackers each” or “4 bags”.' }
      ],
      ask: ['Does this story ask how many groups or how many in each?', 'What multiplication fact goes with 15 ÷ 3?', 'Can you make up a sharing story for 18 ÷ 6?']
    },
    g3_8: {
      why: 'Division facts come fastest when a child thinks of the multiplication fact that matches. Seeing facts as families means there is much less to memorize.',
      mis: [
        { m: 'Treats division facts as a separate list to memorize.', fix: 'Read 54 ÷ 6 as “6 times what is 54?” every time.' },
        { m: 'Writes fact families with the numbers in any order, like 6 ÷ 54 = 9.', fix: 'Point out that the family starts division with the total, the biggest number here.' },
        { m: 'Says 7 ÷ 1 = 1, or that 0 ÷ 5 cannot be done.', fix: 'Tell stories: 7 cookies for 1 person, and 0 cookies shared by 5 people.' }
      ],
      ask: ['What multiplication fact helps with 42 ÷ 7?', 'What are the four facts in the family of 8, 9 and 72?', 'What do you get when you divide a number by itself? Why?']
    },
    g3_10: {
      why: 'Comparing fractions and finding equal ones pushes children to think about the size of the parts, not just the digits. This is the groundwork for adding fractions in Grades 4 and 5.',
      mis: [
        { m: 'Says 1/6 is greater than 1/4 because 6 is greater than 4.', fix: 'Fold two equal strips, one in fourths and one in sixths, and lay one part on top of the other.' },
        { m: 'Thinks 2/4 is more than 1/2 because the numbers are bigger.', fix: 'Shade both on strips of the same length. The shaded parts end at the same place.' },
        { m: 'Compares pieces from wholes of different sizes.', fix: 'Ask “Half of what?” Compare half a small cookie with half a large one.' }
      ],
      ask: ['Which is greater, 3/8 or 5/8? How do you know?', 'Which is greater, 3/4 or 3/6? What did you look at?', 'What is another name for 1/2? Show it.']
    },
    g3_11: {
      why: 'Children move from naming a shape by its look to describing its sides and angles. Learning that one shape can belong to several groups is an early step in logical reasoning.',
      mis: [
        { m: 'Says a tilted square is a diamond and no longer a square.', fix: 'Turn the paper, or your head. The sides and corners have not changed.' },
        { m: 'Says a square is not a rectangle.', fix: 'List what a rectangle needs: 4 sides and 4 square corners. Does a square have them?' },
        { m: 'Thinks “quadrilateral” is the name of one particular shape.', fix: 'Draw five very different shapes with 4 straight sides. All of them are quadrilaterals.' }
      ],
      ask: ['How are a rhombus and a square alike? How are they different?', 'Can you draw a quadrilateral that is not a rectangle, rhombus or square?', 'What stays the same when you turn a shape?']
    },
    g3_12: {
      why: 'Telling time to the minute and finding how long things take are everyday skills. They also use counting by 5s and number lines in a system built on 60 instead of 100.',
      mis: [
        { m: 'Reads the hour ahead when the hour hand is close to the next number, like 3:50 read as 4:50.', fix: 'Ask “Has the hour hand reached the 4 yet?” If not, the hour is still 3.' },
        { m: 'Subtracts times like ordinary numbers: from 2:45 to 3:10 as 310 − 245 = 65 minutes.', fix: 'Draw a time line and jump: 15 minutes to 3:00, then 10 more.' },
        { m: 'Mixes up the hour hand and the minute hand.', fix: 'Say the short hand first, every time. Short hand: hour. Long hand: minutes.' }
      ],
      ask: ['Where is the hour hand at 6:30? Why is it not on the 6?', 'How long is it from 9:40 to 10:15? How did you jump?', 'If a movie starts at 2:20 and lasts 45 minutes, when does it end?']
    },
    g3_13: {
      why: 'Perimeter is the distance around a shape. Working with it in real settings, like fences and frames, helps children keep it apart from area, which they meet next.',
      mis: [
        { m: 'Adds only the sides that are labeled, such as 6 + 4 for a rectangle.', fix: 'Trace all the way around with a finger and say each length as you pass it.' },
        { m: 'Multiplies length by width and calls it the perimeter.', fix: 'Ask “Is this walking around it or covering it?”' }
      ],
      ask: ['How can you find the perimeter of a square if you know one side?', 'Can two different rectangles have the same perimeter? Show me.', 'When would someone need to know a perimeter?']
    },
    g3_14: {
      why: 'Area counts the squares that cover a flat shape. Seeing the squares in rows links area to multiplication and gives children a picture for breaking apart larger products later.',
      mis: [
        { m: 'Mixes up area and perimeter.', fix: 'Use one shape for both: string around the edge for perimeter, sticky notes inside for area.' },
        { m: 'Leaves gaps or overlaps when covering a shape.', fix: 'Start in a corner and line up each row with the one above.' },
        { m: 'Gives the answer in inches instead of square inches.', fix: 'Draw one square inch and ask “How many of these?”' }
      ],
      ask: ['How many squares are in one row? How many rows?', 'How could you find the area of an L shape?', 'Can two shapes have the same area but look different?']
    },
    g3_15: {
      why: 'Liters, milliliters, grams and kilograms make sense only when children have a feel for their size. Handling real things helps them choose a sensible unit and spot an unlikely answer.',
      mis: [
        { m: 'Thinks a bigger object always has more mass.', fix: 'Hold a balloon or a pillow in one hand and a can of food in the other.' },
        { m: 'Thinks a tall, thin glass always holds more than a short, wide one.', fix: 'Fill one and pour it into the other.' },
        { m: 'Chooses a unit that does not fit, like 5 kilograms for an apple.', fix: 'Keep a helper for each unit: a paper clip is about 1 gram, and a liter bottle of water is about 1 kilogram.' }
      ],
      ask: ['Would you measure a bathtub in liters or milliliters? Why?', 'What is something that is about 1 kilogram?', 'How could you find out which of two bowls holds more?']
    },
    g3_16: {
      why: 'Graphs turn a pile of facts into something a child can read and question. In Grade 3 each picture or step on a scale can stand for more than one thing, which brings multiplication into reading data.',
      mis: [
        { m: 'Counts each picture as 1 and ignores the key.', fix: 'Read the key out loud first and skip count along the row.' },
        { m: 'Reads a bar that ends between two lines as the line below it.', fix: 'Ask what number is halfway between the two lines.' },
        { m: 'For “How many more?”, gives the larger number instead of the difference.', fix: 'Cover the part where the two bars match. What is left is how many more.' }
      ],
      ask: ['What does half a picture stand for on this graph?', 'What question could you ask about this graph?', 'Why might someone choose a scale of 5 instead of 1?']
    },
    g4_1: {
      why: 'Large numbers follow one simple pattern: each place is worth 10 times the place to its right. Children who see this can read, compare and round numbers up to a million, and later extend the pattern to decimals.',
      mis: [
        { m: 'Leaves out zeros that hold a place, so forty thousand, sixty-two becomes 4,062.', fix: 'Write the number under place names and fill every empty place with 0.' },
        { m: 'Looks at the wrong digit when rounding to a given place.', fix: 'Underline the place you are rounding to, then look only at the digit just to its right.' },
        { m: 'Rounds one place at a time from the right, so 3,449 to the nearest thousand becomes 4,000.', fix: 'Place 3,449 on a line between 3,000 and 4,000. It is before the halfway point, 3,500.' }
      ],
      ask: ['How many times as much is the 6 worth in 6,000 as in 600?', 'What number is halfway between 40,000 and 50,000?', 'How do you read 305,020 out loud?']
    },
    g4_2: {
      why: 'By the end of Grade 4 children are expected to add and subtract large numbers with the standard written method. Place-value understanding and a quick estimate keep the method from becoming a set of steps without meaning.',
      mis: [
        { m: 'Lines up numbers of different lengths on the left.', fix: 'Use grid paper, or turn lined paper sideways, and line up the ones first.' },
        { m: 'Regroups across zeros incorrectly, as in 5,003 − 1,467.', fix: 'Think of 5,003 as 500 tens and 3 ones. Trade one ten: 499 tens and 13 ones.' },
        { m: 'Forgets to lower a digit after trading from it.', fix: 'Cross out and rewrite the digit the moment you trade, then check by adding.' }
      ],
      ask: ['About what should the answer be?', 'How could you check this subtraction?', 'Would 4,000 − 1,998 be easier in your head or on paper? Why?']
    },
    g4_3: {
      why: 'Multiplying 6 × 47 as 6 × 40 and 6 × 7 shows why the written method works. Comparing with “times as many” also gives multiplication a new meaning beyond equal groups.',
      mis: [
        { m: 'Reads “4 times as many” as “4 more”.', fix: 'Draw one bar for the first amount and 4 bars the same size for the second.' },
        { m: 'Multiplies only the ones or only the tens.', fix: 'Draw a rectangle with two parts and fill in both.' },
        { m: 'Adds the regrouped ten before multiplying, so 6 × 47 becomes 6 × 8 tens.', fix: 'Multiply first, then add: 24 tens and 4 more tens is 28 tens.' }
      ],
      ask: ['How does 4 × 3 help you find 4 × 300?', 'What are the two parts of 7 × 56?', 'What is the difference between 5 more and 5 times as many?']
    },
    g4_4: {
      why: 'Two-digit by two-digit multiplication has four parts, and a rectangle makes all of them visible. This picture returns in algebra, so time spent on it pays off for years.',
      mis: [
        { m: 'Multiplies tens by tens and ones by ones only, so 23 × 14 becomes 200 + 12.', fix: 'Draw the rectangle. Two parts are still empty: 20 × 4 and 3 × 10.' },
        { m: 'Multiplies by the tens digit as if it were ones, so 23 × 14 uses 23 × 1 instead of 23 × 10.', fix: 'Say the value out loud: “23 times 10”.' },
        { m: 'Does not notice an answer that is far too small or too large.', fix: 'Write an estimate in the corner before starting: 23 × 14 is near 20 × 15 = 300.' }
      ],
      ask: ['Where is each part of your rectangle in the written answer?', 'Is 38 × 21 more or less than 800? How do you know?', 'Which parts were easiest? Why?']
    },
    g4_5: {
      why: 'Dividing larger numbers builds on sharing hundreds, tens and ones. Making sense of the remainder matters as much as finding the quotient.',
      mis: [
        { m: 'Leaves out a zero in the quotient, so 618 ÷ 3 becomes 26.', fix: 'Estimate first: 600 ÷ 3 = 200. Then write a digit for every place, even when it is 0.' },
        { m: 'Leaves a remainder bigger than the divisor.', fix: 'Ask “Can everyone get one more?” If yes, keep sharing.' },
        { m: 'Writes a remainder as a decimal, so 9 R 2 becomes 9.2.', fix: 'Share 38 coins among 4 people. The 2 left over are 2 coins, not 2 tenths.' }
      ],
      ask: ['How many digits will the answer have? How can you tell?', 'How do you check a division with a remainder?', 'What is the largest remainder you can have when you divide by 6?']
    },
    g4_6: {
      why: 'Real problems rarely say which operation to use, and many take more than one step. Planning, estimating and checking the answer against the story are habits that help in every later grade.',
      mis: [
        { m: 'Looks for a keyword like “more” and adds without reading the whole story.', fix: 'Retell the story without any numbers first, then draw a bar for each amount.' },
        { m: 'Ignores what the remainder means, giving 4 R 4 as the number of packs to buy.', fix: 'Ask “What happens to the ones left over in this story?”' },
        { m: 'Stops after the first step.', fix: 'Write the answer as a full sentence and check that it answers the question.' }
      ],
      ask: ['What do you know, and what do you need to find?', 'Does your answer make sense? How do you know?', 'When would you round the answer up, and when would you drop the remainder?']
    },
    g4_7: {
      why: 'Factors and multiples show how numbers are built by multiplying. They are used all the time for fractions, such as finding common denominators and simplifying.',
      mis: [
        { m: 'Mixes up factors and multiples.', fix: 'Factors of 12 fit into 12. Multiples of 12 are what you say when you count by 12s.' },
        { m: 'Thinks 1 is a prime number.', fix: 'A prime has exactly two factors. 1 has only one.' },
        { m: 'Thinks every odd number is prime.', fix: 'Try to make rectangles with 9 and with 15 coins.' }
      ],
      ask: ['How do you know you have found all the factors of 18?', 'Is 21 prime or composite? Show why.', 'Which number is both a factor and a multiple of 6?']
    },
    g4_9: {
      why: 'Adding fractions with the same denominator is like adding any other unit: 2 eighths and 3 eighths are 5 eighths. Taking fractions apart in different ways prepares children for mixed numbers.',
      mis: [
        { m: 'Adds the denominators too, so 2/8 + 3/8 becomes 5/16.', fix: 'Say it in words: 2 eighths plus 3 eighths, just like 2 apples plus 3 apples.' },
        { m: 'Is not sure a fraction can be greater than 1.', fix: 'Cut two circles into eighths and count on past 8/8: 9/8, 10/8, 11/8.' },
        { m: 'Subtracts the smaller fraction from the larger in a mixed number, so 3 and 1/4 minus 1 and 3/4 becomes 2 and 2/4.', fix: 'Trade 1 whole for 4 fourths: 2 and 5/4 minus 1 and 3/4 is 1 and 2/4.' }
      ],
      ask: ['What are three ways to break apart 5/6?', 'Why does the denominator stay the same when you add?', 'How many fourths are in 2 and 1/4?']
    },
    g4_10: {
      why: 'Multiplying a whole number by a fraction is repeated adding of equal parts. Seeing 5 × 2/3 as ten thirds links what children know about equal groups to fractions.',
      mis: [
        { m: 'Multiplies both the top and the bottom, so 3 × 2/5 becomes 6/15.', fix: 'Add it out: 2/5 + 2/5 + 2/5 = 6/5. The parts are still fifths.' },
        { m: 'Believes multiplying always makes a number bigger.', fix: 'Compare 4 × 1/2 with 4. Four halves make only 2 wholes.' },
        { m: 'Reads 10/3 as a mistake because the top is bigger.', fix: 'Draw thirds and circle each group of 3. There are 3 wholes and 1/3 more.' }
      ],
      ask: ['How is 3/4 made from fourths?', 'Between which two whole numbers is 5 × 2/3?', 'What story could go with 6 × 1/2?']
    },
    g4_11: {
      why: 'Line plots show how measurements are spread out and make fractions of an inch useful. Children read the plot, then use fraction adding and subtracting to answer questions about it.',
      mis: [
        { m: 'Counts the numbers on the line instead of the X marks to find how many things were measured.', fix: 'Ask what one X stands for, then count every X.' },
        { m: 'Leaves out a mark on the number line when no data falls there.', fix: 'Draw an evenly spaced line first and add the data after.' },
        { m: 'Mixes up the tallest stack with the longest measurement.', fix: 'Point to the stack: “This many pencils are this long.” Then point to the far right of the plot.' }
      ],
      ask: ['Which length came up the most?', 'What is the difference between the longest and the shortest?', 'What can you see on a line plot that is hard to see in a list?']
    },
    g4_12: {
      why: 'Decimals are another way to write fractions with denominators of 10 and 100. Linking 0.3 with 3/10 and 30/100 helps children trust the size of a decimal instead of counting digits.',
      mis: [
        { m: 'Thinks 0.45 is greater than 0.5 because 45 is greater than 5.', fix: 'Write 0.5 as 0.50, or compare 5 dimes with 4 dimes and 5 pennies.' },
        { m: 'Writes 7 hundredths as 0.7.', fix: 'Shade 7 small squares on a 10 by 10 grid, then 7 full rows, and compare.' },
        { m: 'Treats the decimal point as a wall between two whole numbers, so 0.9 and 1 tenth more becomes 0.10.', fix: 'Count on with dimes: 9 dimes and 1 more dime make a whole dollar, 1.0.' }
      ],
      ask: ['Why are 0.3 and 0.30 equal?', 'How do you write 6/100 as a decimal?', 'Can you name a number between 0.4 and 0.5?']
    },
    g4_13: {
      why: 'Changing units shows multiplication at work: 1 foot is 12 times as long as 1 inch. Area and perimeter formulas save counting, as long as children remember what each one measures.',
      mis: [
        { m: 'Divides when going from a bigger unit to a smaller one, so 3 feet becomes 1/4 inch.', fix: 'Ask “Will we need more inches or fewer inches than feet to cover this?”' },
        { m: 'Uses 100 for every change, so 2 hours becomes 200 minutes.', fix: 'Make a small table for each pair of units and keep it on the wall.' },
        { m: 'Mixes up the formulas for area and perimeter.', fix: 'Sketch the rectangle. Run a finger around it for perimeter, then shade it in for area.' }
      ],
      ask: ['Which is longer, 4 feet or 50 inches?', 'A rectangle has an area of 24 square feet and is 4 feet wide. How long is it?', 'Why do you need more of a smaller unit?']
    },
    g4_14: {
      why: 'Making a pattern from a rule and noticing things the rule does not mention are early algebra. Children learn to look for structure and to explain why it happens.',
      mis: [
        { m: 'Finds the rule from only the first two numbers: 2, 4, 8 read as “add 2”.', fix: 'Test the rule on every step before trusting it.' },
        { m: 'Counts the starting number as the first jump, so the pattern is off by one.', fix: 'Number the terms. Term 1 is the start, before any jump.' }
      ],
      ask: ['What is the rule? Does it work for every step?', 'What else do you notice about the numbers?', 'Will 50 be in the pattern “start at 5, add 5”? How do you know?']
    },
    g4_15: {
      why: 'An angle measures a turn, not a length. Understanding degrees as parts of a full turn of 360 helps children use a protractor sensibly and add angles together.',
      mis: [
        { m: 'Thinks longer sides make a bigger angle.', fix: 'Draw an angle, make its sides longer and measure again. Nothing changed.' },
        { m: 'Reads the wrong scale on the protractor, such as 120 degrees for a narrow angle.', fix: 'Decide first if the angle is smaller or bigger than a square corner, then choose the number that fits.' },
        { m: 'Does not line up the point of the angle with the center of the protractor.', fix: 'Put the center mark on the point first, then turn the tool to line up one side with 0.' }
      ],
      ask: ['Is this angle acute, right or obtuse? How can you tell without measuring?', 'Two angles make a right angle together. One is 35 degrees. What is the other?', 'How many degrees do you turn to face backward?']
    },
    g4_16: {
      why: 'Parallel and perpendicular lines, angle types and symmetry give children exact words for describing shapes. These words are the tools of geometry from here on.',
      mis: [
        { m: 'Says lines are not parallel because one is longer or they are not level with each other.', fix: 'Use a ruler to check that the gap between them stays the same, and make both lines longer.' },
        { m: 'Thinks any line that cuts a shape into two equal halves is a line of symmetry.', fix: 'Fold a rectangle along its diagonal. The halves are equal but do not match up.' },
        { m: 'Thinks a right triangle must have its square corner at the bottom left.', fix: 'Cut one out and turn it around. It is a right triangle every time.' }
      ],
      ask: ['Where can you see parallel lines in this room?', 'Can a triangle have two right angles? Try to draw one.', 'How many lines of symmetry does a square have?']
    },
    g5_1: {
      why: 'The place-value pattern keeps going to the right of the decimal point: each place is one tenth of the place to its left. This makes sense of decimals, powers of 10 and metric units all at once.',
      mis: [
        { m: 'Thinks a longer decimal is greater, so 0.309 is more than 0.35.', fix: 'Write zeros to make the lengths match: 0.309 and 0.350.' },
        { m: 'Adds a zero to multiply a decimal by 10, so 4.5 × 10 becomes 4.50.', fix: 'Slide the digits one place left on a chart. 4 ones become 4 tens.' },
        { m: 'Mixes up tenths and tens, or hundredths and hundreds.', fix: 'Use money: tens are $10 bills, and tenths are dimes.' }
      ],
      ask: ['What is the 6 worth in 0.06? How does that compare with 0.6?', 'What happens to the digits when you divide by 100?', 'What number is between 0.4 and 0.41?']
    },
    g5_2: {
      why: 'Adding and subtracting decimals follows the same rule as whole numbers: combine places that match. Money and measuring give children plenty of real chances to use it.',
      mis: [
        { m: 'Lines up the last digits instead of the decimal points, so 2.5 + 0.13 becomes 0.38.', fix: 'Estimate first: the answer must be more than 2.5. Then line up the points.' },
        { m: 'Ignores the empty place when subtracting, so 5 − 1.36 becomes 4.36.', fix: 'Write 5 as 5.00 and trade as usual.' }
      ],
      ask: ['About how much should the answer be?', 'Why can you write 3.4 as 3.40?', 'How would you find 10 − 3.75 in your head?']
    },
    g5_3: {
      why: 'Grade 5 is when the standard way of multiplying larger numbers should become smooth. Knowing that each row is a partial product helps children find and fix their own slips.',
      mis: [
        { m: 'Forgets the zero when multiplying by the tens digit.', fix: 'Say the full value: “times 40”, not “times 4”. The row must end in 0.' },
        { m: 'Mixes up regrouped digits from different rows.', fix: 'Cross out the small digits after each row before starting the next.' },
        { m: 'Skips a 0 inside a number, so 304 × 6 becomes 204.', fix: 'Break it apart: 300 × 6 and 4 × 6. Estimate: the answer is near 1,800.' }
      ],
      ask: ['What does each row in your work stand for?', 'What is a good estimate for 48 × 312?', 'How could you find 25 × 99 in your head?']
    },
    g5_4: {
      why: 'Long division is sharing one place at a time and trading what is left for the next place. Children who can explain the trades make fewer mistakes and are ready for decimals.',
      mis: [
        { m: 'Skips a place when the divisor does not fit, so 824 ÷ 4 becomes 26.', fix: 'Write a 0 in the quotient when a place gives nothing to share. Check: 26 × 4 is only 104.' },
        { m: 'Stops before bringing down the last digit.', fix: 'Estimate how many digits the quotient will have and mark a place for each.' },
        { m: 'Leaves a remainder as large as or larger than the divisor.', fix: 'Compare after every subtraction. If it is too large, the quotient digit can go up.' }
      ],
      ask: ['Will the quotient have two digits or three? Why?', 'How do you check your answer?', 'What does the remainder mean in this story?']
    },
    g5_5: {
      why: 'Dividing by a two-digit number depends on good estimates. Trying a number, checking it and adjusting it is real mathematical thinking, not a sign of doing it wrong.',
      mis: [
        { m: 'Thinks a wrong first guess means starting all over.', fix: 'Show how to adjust: if the product is too big, go down by 1. If the remainder is too big, go up by 1.' },
        { m: 'Writes the first digit of the quotient in the wrong place.', fix: 'Ask “Does 24 go into 5? Into 50?” The first digit goes above the last digit you used.' },
        { m: 'Estimates with numbers that are hard to divide.', fix: 'Use numbers that fit together: for 276 ÷ 34, think 270 ÷ 30 or 280 ÷ 35.' }
      ],
      ask: ['Which easy numbers are close to these?', 'How can you tell the quotient digit is too big? Too small?', 'How many groups of 25 are in 200? How does that help with 210 ÷ 24?']
    },
    g5_6: {
      why: 'Multiplying decimals uses whole-number facts plus good sense about size. Children also meet a surprising idea: multiplying by a number less than 1 gives a smaller answer.',
      mis: [
        { m: 'Lines up the decimal points and brings the point straight down, so 0.3 × 0.6 becomes 1.8.', fix: 'Shade it on a 10 by 10 grid, or think “a bit more than half of 0.3”.' },
        { m: 'Expects the product to be bigger than both numbers.', fix: 'Ask for half of 8, then write it as 0.5 × 8 = 4.' },
        { m: 'Loses a decimal place when the product ends in 0, so 0.5 × 0.4 becomes 0.02.', fix: 'Write 5 × 4 = 20 first, count two places to get 0.20, then simplify to 0.2.' }
      ],
      ask: ['Is 0.9 × 12 more or less than 12? Why?', 'How does 4 × 7 help with 0.4 × 0.7?', 'Where would you put the decimal point in 2.1 × 3.2 = 672?']
    },
    g5_7: {
      why: 'Dividing by a decimal asks how many small parts fit into an amount. Multiplying both numbers by 10 or 100 keeps the answer the same and turns it into a division children already know.',
      mis: [
        { m: 'Moves the decimal point in only one of the two numbers.', fix: 'Use money: $2 ÷ $0.50 is the same as 200 cents ÷ 50 cents. Both changed.' },
        { m: 'Expects division always to give a smaller number.', fix: 'Count how many half sandwiches are in 3 sandwiches: 3 ÷ 0.5 = 6.' },
        { m: 'Puts the decimal point in the wrong place in the quotient.', fix: 'Estimate first: 7.8 ÷ 3 is near 8 ÷ 3, so it is between 2 and 3.' }
      ],
      ask: ['How many tenths are in 3?', 'Why does 4.8 ÷ 0.6 have the same answer as 48 ÷ 6?', 'Is 5 ÷ 0.25 more or less than 5?']
    },
    g5_8: {
      why: 'Parentheses and the order of operations are the grammar of math: they let everyone read an expression the same way. Comparing two patterns is a first look at how one quantity depends on another.',
      mis: [
        { m: 'Works strictly from left to right, so 2 + 3 × 4 becomes 20.', fix: 'Tell a story: 2 apples and 3 bags of 4 apples. How many apples?' },
        { m: 'Thinks multiplication always comes before division, or addition before subtraction.', fix: 'Each pair has equal rank, so go left to right: 12 ÷ 3 × 2 is 8, not 2.' },
        { m: 'Writes “subtract 4 from 10” as 4 − 10.', fix: 'Act it out: start with 10, then take 4 away.' }
      ],
      ask: ['Where could you put parentheses in 3 + 5 × 2 to make 16?', 'Without working it out, how does 3 × (45 + 12) compare with 45 + 12?', 'How do the numbers in these two patterns match up?']
    },
    g5_10: {
      why: 'Mixed numbers appear in recipes, building and sewing. Adding and subtracting them brings together equal fractions, trading a whole for parts, and estimating.',
      mis: [
        { m: 'Subtracts the smaller fraction from the larger one whatever the order, so 4 and 1/4 minus 1 and 3/4 becomes 3 and 2/4.', fix: 'Trade 1 whole: 4 and 1/4 is 3 and 5/4. Then the answer is 2 and 2/4.' },
        { m: 'When trading 1 whole, adds 10 to the numerator as with whole numbers.', fix: 'Ask how many parts are in 1 whole: 4 fourths, 6 sixths, 8 eighths.' },
        { m: 'Leaves an answer like 3 and 7/4.', fix: 'Pull out the whole: 7/4 is 1 and 3/4, so the total is 4 and 3/4.' }
      ],
      ask: ['Between which two whole numbers will the answer be?', 'How can you rename 5 so you can subtract 2 and 1/3?', 'How could you check your answer by adding?']
    },
    g5_11: {
      why: 'Multiplying by a fraction means taking part of an amount, and dividing can mean counting how many parts fit. Pictures matter here, because the rules are easy to mix up without them.',
      mis: [
        { m: 'Finds a common denominator before multiplying, as if adding.', fix: 'Fold paper to show 1/2 of 1/3. No matching parts are needed at the start.' },
        { m: 'Thinks 1/2 ÷ 4 and 4 ÷ 1/2 are the same.', fix: 'Tell both stories: half a pizza shared by 4 people, and 4 pizzas cut into halves.' },
        { m: 'Does not see a fraction as division.', fix: 'Share 3 sandwiches among 4 people. Each person gets 3/4, so 3 ÷ 4 = 3/4.' }
      ],
      ask: ['Will 3/4 × 20 be more or less than 20? Why?', 'How many 1/3 cups are in 2 cups?', 'What story could go with 1/4 ÷ 2?']
    },
    g5_12: {
      why: 'Volume measures the space a solid fills, counted in cubes. Building in layers shows why length × width × height works, so the formula has a meaning.',
      mis: [
        { m: 'Counts only the cubes that can be seen in a picture.', fix: 'Build the solid and take it apart layer by layer.' },
        { m: 'Adds the three measurements instead of multiplying.', fix: 'Find the cubes in one layer first, then ask how many layers there are.' },
        { m: 'Uses square units for volume.', fix: 'Compare a square of paper with a cube. Which one can fill a box?' }
      ],
      ask: ['How many cubes are in one layer? How many layers are there?', 'What happens to the volume if the height is doubled?', 'How could you find the volume of an L-shaped solid?']
    },
    g5_13: {
      why: 'Changing units brings together multiplying, dividing and decimals in practical settings. Metric units use powers of 10, so they also strengthen place value.',
      mis: [
        { m: 'Multiplies when dividing is needed, so 300 centimeters becomes 30,000 meters.', fix: 'Ask first “Should there be more or fewer of the new unit?”' },
        { m: 'Treats customary units like metric ones, so 1 foot 6 inches becomes 1.6 feet.', fix: 'Remember that 12 inches make a foot. 6 inches is half a foot: 1.5 feet.' },
        { m: 'Forgets a step when a problem mixes units.', fix: 'Change everything to the same unit before adding or comparing.' }
      ],
      ask: ['Which is more, 2.5 kilograms or 2,050 grams?', 'How many cups are in 3 quarts? What steps did you use?', 'Why are metric units easier to change in your head?']
    },
    g5_14: {
      why: 'Line plots with fractions let children use fraction operations to answer a real question, such as how much each container would hold if a liquid were shared equally.',
      mis: [
        { m: 'Adds the numbers on the line once each and ignores how many X marks are above them.', fix: 'Multiply: three X marks above 1/4 means 3 × 1/4.' },
        { m: 'Spaces fractions on the line unevenly, or orders them by denominator.', fix: 'Rename them with one denominator first: 1/8, 2/8, 4/8.' },
        { m: 'Divides by the number of different values instead of the number of X marks when sharing equally.', fix: 'Count the containers. Each X is one container.' }
      ],
      ask: ['What does each X stand for?', 'How would you find the total of all the measurements?', 'If it were shared equally, would each get more or less than 1/2? Why?']
    },
    g5_15: {
      why: 'Sorting shapes into groups inside groups is about logic as much as geometry. If something is true for every parallelogram, it must be true for rectangles, rhombuses and squares too.',
      mis: [
        { m: 'Believes each shape has only one correct name.', fix: 'Compare with animals: a poodle is also a dog and an animal. A square is also a rectangle and a rhombus.' },
        { m: 'Turns the rule around: since every square is a rectangle, every rectangle is a square.', fix: 'Look for one rectangle that is not a square. One is enough to show the rule is false.' },
        { m: 'Judges by how a drawing looks instead of the marks and facts given.', fix: 'Ask “What do we know for sure about the sides and the angles?”' }
      ],
      ask: ['What is true for every parallelogram?', 'Is a rhombus always, sometimes or never a square?', 'Can a triangle be both right and isosceles? Draw one.']
    },
    g5_16: {
      why: 'The coordinate plane joins numbers and geometry: two numbers name one exact spot. Children will use it to graph patterns, read data and, later, draw lines and equations.',
      mis: [
        { m: 'Swaps the two numbers, so (3, 5) is marked at (5, 3).', fix: 'Say “walk along the hall, then go up the stairs” for every point.' },
        { m: 'Starts counting from 1 instead of from the origin.', fix: 'Put a finger on (0, 0) and count the moves, not the lines.' },
        { m: 'Marks points in the spaces instead of where the lines cross.', fix: 'Think of street corners. A point sits where two streets meet.' }
      ],
      ask: ['Where is a point with an x of 0?', 'How far apart are (2, 3) and (2, 8)?', 'How are (4, 1) and (1, 4) different?']
    }
  };
  root.MP = root.MP || {};
  root.MP.NOTES = NOTES;
})(typeof window !== 'undefined' ? window : globalThis);
