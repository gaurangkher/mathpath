/* MathPath "Try it at home" activity cards (MPA-41): one short offline activity per topic that a parent or teacher can run
   with everyday objects. Shown on the lesson page and printable from the worksheet maker (next to the worksheet).
   Pilot: one topic per grade, chosen from standards the coverage map marks as thin (one app topic only):
     K Topic 8 (K.OA.A.3–5), G1 Topic 12 (1.MD.A.1–2), G2 Topic 15 (2.MD.A.1–4), G3 Topic 14 (3.MD.C.5–7),
     G4 Topic 12 (4.NF.C.5–7), G5 Topic 12 (5.MD.C.3–5).
   Roll-out 1 (2026-12-14): every Kindergarten, Grade 1 and Grade 2 topic (46 cards). In the standards map every K–2 standard is
     either thin (one app topic) or covered only by practice screens, so K–2 came first. Grades 3–5 are next.
   scripts/unit_test.js checks every card: a real topic id, 3–5 steps, at least one material, a talk question.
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
    k1: {
      name: 'Snack count', time: '10 minutes',
      mat: ['A few small snacks: crackers, grapes or cereal pieces', 'A plate', 'Six scraps of paper with 0, 1, 2, 3, 4 and 5 written on them'],
      steps: ['Mix up the number papers and lay them face down.', 'Your child turns one over and puts that many snacks on the plate, touching each one as they count.',
        'Ask “How many?” again. The last number they said is the answer, so they should not need to count again.', 'Spread the snacks out, then bunch them up. Ask if there are more now. Turn over 0: an empty plate!'],
      talk: 'When we spread the crackers out, did we get more? How do you know?',
      more: 'Easier: use only 1, 2 and 3. Harder: roll a die and make a plate with that many without counting the dots one by one.'
    },
    k2: {
      name: 'Pair them up', time: '10 minutes',
      mat: ['Up to 5 toy cars (or spoons)', 'Up to 5 blocks (or forks)'],
      steps: ['Make a row of cars and a row of blocks, with a different number in each row.', 'Your child matches each car with one block, side by side.',
        'The row with some left over has more. Say it together: “4 is more than 3.”', 'Make the rows equal and match them again. Now neither row has any left over: they are the same.'],
      talk: 'How can you tell which row has more without counting?',
      more: 'Harder: write the two numbers and say which is greater before matching, then match to check.'
    },
    k3: {
      name: 'Egg carton ten', time: '10 minutes',
      mat: ['An egg carton cut down to 10 cups (or 2 rows of 5 boxes drawn on paper)', '10 small things: beans, buttons or pom-poms'],
      steps: ['Say a number from 6 to 10. Your child fills that many cups, the top row first, left to right.', 'Count the empty cups together. Say: “7 and 3 more make 10.”',
        'Take everything out and try a new number.', 'Fill a number while your child looks away. They look for a moment and say how many without counting one by one.'],
      talk: 'When the top row is full, how many is that? How does that help you count 8?',
      more: 'Easier: start with 6 and 7. Harder: say how many more you need to make 10 before counting the empty cups.'
    },
    k4: {
      name: 'Higher card wins', time: '10–15 minutes',
      mat: ['Playing cards from ace to 10 (ace means 1), or 11 paper cards with 0 to 10'],
      steps: ['Shuffle the cards and deal them into two face-down piles, one for each player.', 'Both players turn over their top card at the same time.',
        'The greater number wins both cards. Count the pictures on the cards or use fingers to check.', 'If the numbers are the same, say “equal” and turn over the next card.'],
      talk: 'How did you know 9 is more than 6? Did you need to count?',
      more: 'Harder: the winner says how many more their card shows. Smaller number wins for a change.'
    },
    k5: {
      name: 'Laundry sort', time: '10 minutes',
      mat: ['A pile of clean socks, or a box of toys'],
      steps: ['Choose a sorting rule together: by color, by size or by kind.', 'Your child sorts everything into groups by that rule.',
        'Count each group and put a scrap of paper with its number next to it.', 'Which group has the most? The fewest? Mix everything up and sort by a different rule.'],
      talk: 'The same socks made different groups the second time. Why?',
      more: 'Harder: line the groups up in rows side by side, like a graph, and compare without counting.'
    },
    k6: {
      name: 'Toy bus stories', time: '10 minutes',
      mat: ['A shoebox (the bus)', 'Up to 10 small toys or figures (the riders)'],
      steps: ['Tell a story: “3 riders are on the bus. 2 more get on.” Your child acts it out.', 'Ask: “How many riders are on the bus now?”',
        'Write the number sentence together: 3 + 2 = 5. Point to each part of the story.', 'Your child makes up a bus story for you to act out and solve.'],
      talk: 'What does the plus sign mean in our bus story?',
      more: 'Harder: tell a story where your child has to find how many got on: “3 were on, now there are 5.”'
    },
    k7: {
      name: 'Cookies on the plate', time: '10 minutes',
      mat: ['Up to 10 crackers, or paper circles for cookies', 'A plate'],
      steps: ['Put 6 cookies on the plate. Tell a story: “2 cookies get eaten.” Your child takes 2 away (or eats them!).',
        'Ask: “How many are left?”', 'Write the number sentence together: 6 − 2 = 4.', 'Your child makes up a cookie story for you, and you act it out.'],
      talk: 'Are there more cookies before or after the story? Why?',
      more: 'Harder: start with 9 or 10. Or take away 0 and talk about what happens.'
    },
    k9: {
      name: 'Hop and count', time: '10 minutes',
      mat: ['20 scraps of paper with 1 to 20 written on them', 'Tape, or a clear stretch of floor'],
      steps: ['Lay the papers in order along the floor like a path.', 'Your child hops along, saying each number as they land on it.',
        'Start somewhere in the middle, like 8, and count on from there.', 'Turn some papers over. Your child hops and says the hidden numbers.'],
      talk: 'What number comes after 13? How do you know?',
      more: 'Harder: hop backwards and count back from 20 to 1.'
    },
    k10: {
      name: 'Ten and some more', time: '10–15 minutes',
      mat: ['About 20 small things: pasta, beans or buttons', 'A cup with “10” written on it'],
      steps: ['Your child grabs a handful and counts it. If it is not between 11 and 19, add or take some away.', 'Count exactly 10 into the cup.',
        'Count the ones left outside. Say: “14 is ten and four.”', 'Write it together: 10 + 4 = 14. Try three more handfuls.'],
      talk: 'Why do all the teen numbers have a 1 at the front?',
      more: 'Harder: say a teen number and your child builds it quickly with the cup and some ones.'
    },
    k11: {
      name: 'Cereal hundred', time: '15–20 minutes',
      mat: ['A bag of cereal or dry pasta', '10 cups, or a muffin tin'],
      steps: ['Count 10 pieces into each cup, saying the numbers out loud.', 'Count the full cups by tens: 10, 20, 30… up to 100.',
        'Take away some cups. Count the rest by tens.', 'Leave 4 cups and add 3 loose pieces. Count by tens, then on by ones: 10, 20, 30, 40, 41, 42, 43.'],
      talk: 'How many tens make 100? What number comes after 39?',
      more: 'Easier: count to 50. Harder: start counting by ones from a number like 67 and go to 100.'
    },
    k12: {
      name: 'Shape hunt', time: '15 minutes',
      mat: ['Paper and a pencil', 'Things around the house: a ball, a can, a box, a clock, a book'],
      steps: ['Pick a flat shape: circle, square, triangle or rectangle. Find three things in the house with that shape.',
        'Say where each one is using place words: above, below, beside, in front of, behind.', 'Find solid shapes: a ball (sphere), a can (cylinder), a box (cube or not?).',
        'Sort what you found into flat and solid.'],
      talk: 'How do you know it is a triangle and not a rectangle?',
      more: 'Harder: find a shape that is turned or tilted. Is it still the same shape?'
    },
    k13: {
      name: 'Toothpick shapes', time: '15 minutes',
      mat: ['Toothpicks or straws', 'Play dough or mini marshmallows for the corners'],
      steps: ['Build a triangle and a square. Count the sides and the corners of each.', 'Talk about how they are the same and how they are different.',
        'Put two triangles together. What new shape can you make?', 'Build a cube or a pyramid with the marshmallows as corners.'],
      talk: 'How is a square different from a triangle? How are they alike?',
      more: 'Harder: build a big triangle and a small one. Are they both triangles? Why?'
    },
    k14: {
      name: 'Longer, heavier, holds more', time: '10–15 minutes',
      mat: ['Two pencils or spoons', 'Two pieces of fruit', 'Two cups of different sizes, and water'],
      steps: ['Stand two pencils up on the table, ends even. Which is longer? Which is shorter?', 'Hold one fruit in each hand. Which is heavier?',
        'Fill one cup with water and pour it into the other. Which cup holds more?', 'Find something longer than your hand and something shorter than your hand.'],
      talk: 'Can something long be light? Can something small be heavy? Find an example.',
      more: 'Harder: put three things in order from lightest to heaviest.'
    },
    g1_1: {
      name: 'Domino sums', time: '10 minutes',
      mat: ['A set of dominoes, or two dice'],
      steps: ['Pick a domino. Count the dots on each side, then find how many in all.', 'Start with the bigger side and count on: “5… 6, 7.”',
        'Turn the domino around. Is the total the same? Write both: 5 + 2 = 7 and 2 + 5 = 7.', 'Find all the dominoes that add up to 6.'],
      talk: 'When you turn the domino around, why does the total stay the same?',
      more: 'Harder: find the dominoes for a total, like 9, without counting dots one by one.'
    },
    g1_2: {
      name: 'Bottle bowling', time: '15 minutes',
      mat: ['10 empty plastic bottles (the pins)', 'A soft ball or rolled-up socks', 'Paper and a pencil'],
      steps: ['Set up the 10 pins and take turns rolling the ball.', 'Count how many pins fell down. Work out how many are still standing before counting them.',
        'Write a number sentence for each turn: 10 − 4 = 6.', 'Set up fewer pins, like 7, and play again.'],
      talk: 'How could you know how many are standing without counting them?',
      more: 'Harder: use 15 or 20 pins (two rows of bottles and cups).'
    },
    g1_3: {
      name: 'Flash a ten frame', time: '10 minutes',
      mat: ['An egg carton cut to 10 cups (or 2 rows of 5 boxes on paper)', '10 coins or buttons'],
      steps: ['Fill some cups while your child looks away. Show the carton for two seconds, then cover it.',
        'Your child says how many they saw, and how many more make 10.', 'Talk about what helped: “A full row is 5, and 2 more is 7.”',
        'Show numbers on your fingers too. Your child says how many more fingers make 10.'],
      talk: 'Why is it easier to see 7 when the top row of 5 is full?',
      more: 'Harder: use two cartons for numbers to 20.'
    },
    g1_4: {
      name: 'Mystery bag', time: '10 minutes',
      mat: ['A paper bag', 'About 15 small things: blocks or coins'],
      steps: ['Count 9 things into the bag while your child watches.', 'Secretly add a few more. Tip out and count: now there are 12.',
        'Ask: “How many did I add?” Write 9 + ? = 12 together and solve it.', 'Check by taking the extra ones away. Then swap jobs.'],
      talk: 'What subtraction fact helps you find the missing number?',
      more: 'Easier: keep totals under 10. Harder: secretly take some out instead of adding.'
    },
    g1_5: {
      name: 'Three-dice total', time: '10–15 minutes',
      mat: ['Three dice', 'Paper and a pencil'],
      steps: ['Roll all three dice.', 'Before adding, look for two dice that make 10 or a double. Add those first.',
        'Add the third die and say the total. Write it: 4 + 6 + 3 = 13.', 'Take turns. The highest total each round gets a point.'],
      talk: 'Which two numbers did you add first? Why did that make it easier?',
      more: 'Easier: two dice. Harder: two dice and one card from 1 to 9.'
    },
    g1_6: {
      name: 'True or false?', time: '10 minutes',
      mat: ['Paper strips and a pencil', 'Up to 20 small things to check with'],
      steps: ['Write a few number sentences. Some are true and some are false: 13 − 5 = 8, 7 = 15 − 9, 6 + 4 = 12 − 2.',
        'Your child decides if each one is true or false. They can use objects to check.', 'Fix each false one so that it becomes true.',
        'Your child writes a tricky one for you to check.'],
      talk: 'What does the equal sign mean? Can the answer come first, like 7 = 15 − 8?',
      more: 'Harder: write sentences with a box to fill: 8 + ☐ = 15 − 2.'
    },
    g1_7: {
      name: 'Count to 120', time: '15–20 minutes',
      mat: ['A bag of cereal or pasta', '12 cups', 'A strip of paper and a pencil'],
      steps: ['Count 10 pieces into each cup until all 12 cups are full.', 'Count the cups by tens: 10, 20… 100, 110, 120.',
        'Write the tens on a paper strip and say them together.', 'Start at 97 and count by ones to 112, pointing to the cups as you pass each ten.'],
      talk: 'What comes after 109? After 119? How do you know?',
      more: 'Harder: write the numbers from 98 to 120 without looking at a chart.'
    },
    g1_8: {
      name: 'Bundle the sticks', time: '15 minutes',
      mat: ['About 60 straws, craft sticks or long pasta', 'Rubber bands or hair ties'],
      steps: ['Your child grabs a big handful.', 'Make bundles of 10 with a rubber band around each.',
        'Count the bundles and the loose ones. Say it: “3 tens and 4 ones is 34.”', 'Write the number. Grab another handful and compare.'],
      talk: 'Why is it faster to count bundles than to count every stick?',
      more: 'Harder: you say a number, like 47, and your child builds it with bundles and ones.'
    },
    g1_9: {
      name: 'Two-digit war', time: '10–15 minutes',
      mat: ['Number cards from 0 to 9 (or playing cards with the face cards taken out and ace as 1)'],
      steps: ['Each player turns over two cards.', 'Each player makes the biggest two-digit number they can: 7 and 3 make 73.',
        'Compare. Say it with words: “73 is greater than 58.” Write it with the > or < sign.', 'The greater number wins the cards.'],
      talk: 'Which digit decides who wins: the tens or the ones? When do the ones matter?',
      more: 'Harder: play so the smallest number wins.'
    },
    g1_10: {
      name: 'Dimes and pennies', time: '15 minutes',
      mat: ['About 10 dimes and 20 pennies (or paper ones)', 'Paper and a pencil'],
      steps: ['Make 23 cents with 2 dimes and 3 pennies.', 'Add 10 more: put in one dime. How much now?',
        'Add 6 pennies. How much now?', 'Add pennies until there are 10 of them, then trade 10 pennies for a dime. Count again.'],
      talk: 'Why do we trade 10 pennies for 1 dime? What changes in the number?',
      more: 'Harder: add 2 dimes and 8 pennies to 37 cents and predict the total before counting.'
    },
    g1_11: {
      name: 'Spend the dimes', time: '10 minutes',
      mat: ['9 dimes (or paper ones)', 'Some toys with paper price tags: 10¢, 20¢, 30¢, 40¢'],
      steps: ['Your child starts with 9 dimes. How much is that?', 'They buy a toy for 30¢ and pay with dimes. How much is left?',
        'Write the number sentence: 90 − 30 = 60.', 'Keep shopping until the money runs out.'],
      talk: 'How does 9 − 3 help you with 90 − 30?',
      more: 'Harder: start with 7 dimes and 5 pennies, and buy toys that cost tens of cents.'
    },
    g1_13: {
      name: 'Paper-plate clock', time: '15 minutes',
      mat: ['A paper plate, a pencil, and two paper strips (a short one and a long one)', 'A brass paper fastener, or a pin with tape behind'],
      steps: ['Write 12, 3, 6 and 9 on the plate first, then fill in the other numbers.', 'Attach the hands. The short hand shows the hour.',
        'Set the clock for things you do each day: breakfast at 7:00, park at 3:30.', 'Check the real clock at a few times today. Read it to the hour and half hour.'],
      talk: 'At half past 3, where is the short hand? Why is it not right on the 3?',
      more: 'Harder: set a time and ask what time it will be in one hour.'
    },
    g1_14: {
      name: 'Favorite fruit survey', time: '15 minutes',
      mat: ['Paper and a pencil'],
      steps: ['Pick three choices, like apple, banana and orange. Write them across the top of the paper.', 'Ask family, friends or stuffed animals which they like best. Make a tally mark for each answer.',
        'Count each tally. Which fruit got the most? The fewest?', 'Ask: “How many more chose apples than bananas?” “How many answered in all?”'],
      talk: 'What does our survey tell us? What would you ask next time?',
      more: 'Harder: show the results as a picture graph with one picture for each answer.'
    },
    g1_15: {
      name: 'Straw shapes', time: '15 minutes',
      mat: ['Straws or toothpicks, some cut shorter', 'Play dough for corners'],
      steps: ['Build a triangle. Build a bigger one, and one that is tilted. Are they all triangles?', 'Build a shape with a gap so it is not closed. Is it still a triangle?',
        'Build a rectangle and a square. Count sides and corners.', 'Put two triangles together to make a new shape.'],
      talk: 'What makes a triangle a triangle? Do color and size matter?',
      more: 'Harder: build a hexagon, then make it from smaller shapes.'
    },
    g1_16: {
      name: 'Fair shares', time: '10 minutes',
      mat: ['Slices of bread, tortillas, or squares and circles of paper', 'A table knife or scissors'],
      steps: ['Cut a slice into two equal parts. Stack them to check that they match. These are halves.',
        'Cut another slice into four equal parts: fourths, or quarters.', 'Cut a slice into two parts that are not equal. Is it fair? Are these halves?',
        'Compare: which is bigger, one half or one fourth of the same slice?'],
      talk: 'Why does cutting into more pieces make each piece smaller?',
      more: 'Harder: find two different ways to cut a square into fourths.'
    },
    g2_1: {
      name: 'Kitchen story problems', time: '15 minutes',
      mat: ['Real kitchen things: eggs in a carton, apples, spoons', 'Paper and a pencil'],
      steps: ['Tell a story with the real things: “We had 12 eggs. We used 5 for pancakes and bought 6 more. How many now?”',
        'Your child draws a bar or acts it out, then writes the number sentences with a ? for the unknown.', 'Check the answer with the real things.',
        'Your child makes up a two-step story for you to solve.'],
      talk: 'Which part of the story did you solve first? Could you do it in another order?',
      more: 'Easier: one-step stories. Harder: stories where the start is unknown: “Some eggs, then we used 5, and 7 are left.”'
    },
    g2_2: {
      name: 'Make it ten first', time: '10 minutes',
      mat: ['Cards from 1 to 9 (playing cards with ace as 1, without face cards)'],
      steps: ['Spread the cards face up. Find all the pairs that make 10.', 'Shuffle and deal two cards. Add them out loud.',
        'If the total is more than 10, say the make-ten steps: 8 + 6 → 8 + 2 = 10, then 4 more is 14.', 'Keep score: one point for each fact said in under 3 seconds.'],
      talk: 'Which facts do you just know? Which do you still work out?',
      more: 'Harder: deal three cards and add them.'
    },
    g2_3: {
      name: 'Ruler number line', time: '10 minutes',
      mat: ['A ruler or tape measure with numbers to 20', 'Paper and a pencil'],
      steps: ['Use the ruler as a number line. Write a subtraction fact: 14 − 8.', 'Put a finger on 8 and count up to 14. How many jumps?',
        'Say the matching addition fact: 8 + 6 = 14, so 14 − 8 = 6.', 'Try 15 − 9, 13 − 7 and 16 − 8.'],
      talk: 'Why does counting up from 8 to 14 give the answer to 14 − 8?',
      more: 'Harder: try 11 − 7 by jumping back to 10 first, then the rest.'
    },
    g2_4: {
      name: 'Muffin-tin arrays', time: '15 minutes',
      mat: ['A muffin tin or an egg carton', 'Up to 20 small things: buttons, beans or grapes', 'A pile of socks'],
      steps: ['Fill 3 rows of 4 cups with one thing each. How many in each row? How many rows?', 'Add the rows: 4 + 4 + 4 = 12.',
        'Make other arrays: 2 rows of 5, 4 rows of 3.', 'Pair up the socks. If every sock has a partner, the number is even. If one is left over, it is odd.'],
      talk: 'Can you make 12 in a different array? Is 12 even or odd?',
      more: 'Harder: make arrays for 16 and write the repeated addition for each.'
    },
    g2_5: {
      name: 'Coin counting by fives and tens', time: '15 minutes',
      mat: ['About 10 nickels, 10 dimes and 20 pennies (or paper ones)'],
      steps: ['Count a row of nickels by fives: 5, 10, 15, 20…', 'Count a row of dimes by tens: 10, 20, 30…',
        'Show 47 cents with 4 dimes and 7 pennies. Write it as 40 + 7.', 'Show 47 cents another way: 3 dimes and 17 pennies. Is it still 47?'],
      talk: 'Both ways make 47. How can 3 tens and 17 ones be the same as 4 tens and 7 ones?',
      more: 'Harder: show a number like 85 in three different ways.'
    },
    g2_6: {
      name: 'Price-tag adding', time: '15 minutes',
      mat: ['Paper price tags on a few toys: 34¢, 20¢, 45¢, 18¢, 25¢', 'Dimes and pennies to check'],
      steps: ['Pick two toys. Add the prices in your head: tens first, then ones.', 'Say the steps out loud: 34 + 25 → 30 + 20 = 50, 4 + 5 = 9, total 59.',
        'Check with dimes and pennies.', 'Take turns finding two toys that cost close to 50¢.'],
      talk: 'Why is it easier to add the tens first?',
      more: 'Harder: add three toys, or use prices that make a new ten (37 + 28).'
    },
    g2_7: {
      name: 'Spend and see', time: '15 minutes',
      mat: ['Paper price tags on a few toys', 'Paper and a pencil'],
      steps: ['Your child starts with 75¢ to spend (write it down).', 'They buy a toy for 40¢. Subtract the tens in their head: 75 − 40 = 35.',
        'Start again and buy a toy for 28¢. Take away 30, then add back 2: 75 − 30 = 45, 45 + 2 = 47.', 'Take turns buying and saying the steps out loud.'],
      talk: 'Why does taking away 30 and adding 2 back give the same answer as taking away 28?',
      more: 'Harder: count up from the price to the money you have: 28 → 30 → 75.'
    },
    g2_8: {
      name: 'Get close to 100', time: '15 minutes',
      mat: ['Four dice, or number cards from 1 to 9', 'Paper and a pencil'],
      steps: ['Roll four dice. Use them to make two two-digit numbers.', 'Add the two numbers. Try to get as close to 100 as you can without going over.',
        'Show your work: add tens, add ones, then put them together.', 'Each player tries. Closest to 100 wins the round.'],
      talk: 'How did you decide where each number goes? Did you make a new ten?',
      more: 'Easier: aim for 50 with two dice per number. Harder: each player must add with a written method and an estimate first.'
    },
    g2_9: {
      name: 'Count down from 99', time: '15 minutes',
      mat: ['Two dice', 'Paper and a pencil', 'Dimes and pennies, to check'],
      steps: ['Each player starts at 99.', 'Roll two dice and make a two-digit number (a 3 and a 5 make 35 or 53).',
        'Subtract it from your score. If you need to, break a ten into ones.', 'Keep going. The first player to get below 10 wins, but you cannot go below 0.'],
      talk: 'When did you need to break a ten? How did you know?',
      more: 'Harder: check each subtraction by adding the answer back.'
    },
    g2_10: {
      name: 'Dollars, dimes and pennies', time: '15 minutes',
      mat: ['Paper dollar bills, dimes and pennies (about 9 of each)'],
      steps: ['Agree that a dollar is 100 cents, a dime is 10 and a penny is 1.', 'Make 347 cents with 3 dollars, 4 dimes and 7 pennies. Write it as 300 + 40 + 7.',
        'Count by hundreds and tens: 100, 200, 300, 310, 320, 330, 340, then the pennies.', 'Each player makes a three-digit amount. Compare them with >, < or =.'],
      talk: 'In 347, what does the 4 stand for? How do the coins show it?',
      more: 'Harder: add 10 more or 100 more and say the new number before counting.'
    },
    g2_11: {
      name: 'Page-number math', time: '15 minutes',
      mat: ['A thick book with numbered pages', 'Paper and a pencil'],
      steps: ['Open the book to any page. Write the page number.', 'Open to a page farther on. How many pages are between them? Subtract.',
        'Add the two page numbers together. Show your steps with hundreds, tens and ones.', 'Check the subtraction by adding the answer to the first page.'],
      talk: 'Did you need to regroup? How did you know?',
      more: 'Harder: guess how many pages a book chapter has, then work it out from the first and last pages.'
    },
    g2_12: {
      name: 'Fold and share', time: '15 minutes',
      mat: ['Sheets of paper', 'Square sticky notes or square crackers'],
      steps: ['Fold a rectangle into 2 equal parts, then a new one into 3, then one into 4. Name the parts: halves, thirds, fourths.',
        'Cover a small rectangle with sticky notes in rows and columns. Count them.', 'Draw a triangle, a square, a pentagon and a hexagon. Count the sides and the corners of each.',
        'Fold the same size paper into halves in two different ways. Are the halves the same size?'],
      talk: 'Equal parts can look different. How do you know they are still halves?',
      more: 'Harder: find how many squares cover a book cover, row by row.'
    },
    g2_13: {
      name: 'Piggy bank count', time: '15 minutes',
      mat: ['A handful of coins: quarters, dimes, nickels and pennies'],
      steps: ['Sort the coins into kinds.', 'Count, starting with the coins worth the most: 25, 50, 60, 70, 75, 76, 77.',
        'Write the total with the cent sign (77¢) and, if it is a dollar or more, with a dollar sign ($1.12).', 'Make the same amount with fewer coins.'],
      talk: 'Why is it easier to start counting with the biggest coins?',
      more: 'Easier: only dimes and pennies. Harder: make exactly one dollar in three different ways.'
    },
    g2_14: {
      name: 'Pretend shop', time: '20 minutes',
      mat: ['Toys or snacks with paper price tags under $1', 'Coins (or paper coins)'],
      steps: ['Your child is the shopkeeper. You buy something for 63¢ and pay with 3 quarters.', 'The shopkeeper works out the change by counting up: 63… 65, 70, 75. The change is 12¢.',
        'Write a story problem for each sale.', 'Swap jobs. Buy two things and find the total cost first.'],
      talk: 'Why does counting up from the price help to find the change?',
      more: 'Harder: pay with a dollar bill.'
    },
    g2_16: {
      name: 'Time diary and sticky-note graph', time: '20 minutes over a day',
      mat: ['A clock with hands (or a watch)', 'Paper, a pencil and sticky notes'],
      steps: ['During the day, write the time of 4 things you do, to the nearest five minutes, with a.m. or p.m.',
        'Ask family members a question, like their favorite pet, with up to 4 choices.', 'Make a bar graph: one sticky note per answer, stacked in columns.',
        'Ask questions about the graph: how many more chose dogs than fish?'],
      talk: 'Is lunch at 12:15 a.m. or p.m.? How do you know?',
      more: 'Harder: measure everyone’s hand to the nearest inch and make a line plot.'
    },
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
