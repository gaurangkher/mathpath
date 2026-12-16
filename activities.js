/* MathPath "Try it at home" activity cards (MPA-41): one short offline activity per topic that a parent or teacher can run
   with everyday objects. Shown on the lesson page and printable from the worksheet maker (next to the worksheet).
   Pilot: one topic per grade, chosen from standards the coverage map marks as thin (one app topic only):
     K Topic 8 (K.OA.A.3–5), G1 Topic 12 (1.MD.A.1–2), G2 Topic 15 (2.MD.A.1–4), G3 Topic 14 (3.MD.C.5–7),
     G4 Topic 12 (4.NF.C.5–7), G5 Topic 12 (5.MD.C.3–5).
   Roll-out 1 (2026-12-14): every Kindergarten, Grade 1 and Grade 2 topic (46 cards). In the standards map every K–2 standard is
     either thin (one app topic) or covered only by practice screens, so K–2 came first.
   Roll-out 2 (2026-12-14): every Grade 3, 4 and 5 topic (45 more cards), so all K–5 topics (94 cards) have one.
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
    },
    g3_1: {
      name: 'Three-card numbers', time: '10–15 minutes',
      mat: ['Playing cards from ace to 9 (ace means 1)', 'Paper and a pencil'],
      steps: ['Each player turns over 3 cards and puts them in any order to make the greatest three-digit number they can.', 'Read both numbers out loud. Decide which is greater by looking at the hundreds first, then the tens, then the ones.',
        'Write your number in expanded form: 742 = 700 + 40 + 2.', 'Round your number to the nearest ten and to the nearest hundred. The player with the greater number wins a point.'],
      talk: 'How did you decide where to put the biggest card?',
      more: 'Easier: use 2 cards. Harder: turn over 4 cards and make a number in the thousands.'
    },
    g3_2: {
      name: 'About how much?', time: '15 minutes',
      mat: ['A grocery flyer, a receipt or books with page numbers', 'Paper and a pencil', 'A calculator to check'],
      steps: ['Find two numbers with 3 digits, like the page counts of two books: 218 and 391.', 'Round each one to the nearest hundred and add in your head: 200 + 400 = 600.',
        'Work out the exact total or check it with the calculator: 609. How close was the estimate?', 'Try rounding to the nearest ten: 220 + 390 = 610. Which estimate was closer?'],
      talk: 'When is an estimate good enough, and when do you need the exact number?',
      more: 'Harder: estimate the difference between the two numbers too.'
    },
    g3_3: {
      name: 'Race to 1,000', time: '15 minutes',
      mat: ['A die', 'Paper and a pencil for each player'],
      steps: ['Each player rolls the die 3 times and uses the digits to make a three-digit number.', 'Roll 3 more times, make another number and add it to the first. Show any regrouping.',
        'Keep adding a new number each turn. Choose the order of your digits carefully.', 'The player closest to 1,000 without going over wins. Subtract to find out how far away you are.'],
      talk: 'When did you have to regroup? How could you tell before you started adding?',
      more: 'Easier: make two-digit numbers and race to 200. Harder: start at 1,000 and subtract down toward 0.'
    },
    g3_4: {
      name: 'Array hunt', time: '15 minutes',
      mat: ['Things around the house in rows: egg cartons, muffin tins, window panes, tiles', '24 small things, like beans or buttons', 'Paper and a pencil'],
      steps: ['Walk around and find things set out in equal rows.', 'For each one, say the rows and how many are in each row, then write it: 2 rows of 6 is 2 × 6 = 12.',
        'Turn your drawing sideways. Now it is 6 rows of 2. Is the total the same?', 'Use 12 beans to build as many different arrays as you can.'],
      talk: 'How is 3 rows of 4 different from 4 rows of 3? How is it the same?',
      more: 'Harder: build every array you can with all 24 beans.'
    },
    g3_5: {
      name: 'Finger nines and number patterns', time: '10 minutes',
      mat: ['Your ten fingers', 'A calendar page or a hundred chart', 'A crayon'],
      steps: ['Hold up ten fingers. For 4 × 9, fold down the fourth finger from the left. There are 3 fingers before it and 6 after it: 36.', 'Try it for other nines facts up to 10 × 9.',
        'On the chart, color the numbers you say when you count by 5s. What do you notice about the last digits?', 'Count by 2s and by 10s and look for patterns there too.'],
      talk: 'Add the two digits of 18, 27, 36 and 45. What do you notice?',
      more: 'Harder: which numbers are in both the 2s pattern and the 5s pattern? Why?'
    },
    g3_6: {
      name: 'Break-apart arrays', time: '15 minutes',
      mat: ['Grid paper (or paper with squares drawn on it)', 'Scissors', 'A pencil'],
      steps: ['Draw a rectangle 6 squares tall and 7 squares wide and cut it out. This is 6 × 7.', 'Cut it into two smaller rectangles: 6 × 5 and 6 × 2.',
        'Write the number of squares on each piece: 30 and 12. Add them: 42.', 'Put the pieces back together and cut a new 6 × 7 in a different place. Do you still get 42?'],
      talk: 'Which place to cut makes the facts easiest for you? Why?',
      more: 'Harder: use the same idea for 7 × 8, then for 8 × 9.'
    },
    g3_7: {
      name: 'Fair shares and full bags', time: '15 minutes',
      mat: ['24 small things: beans, cereal pieces or coins', '6 cups or small bowls'],
      steps: ['Share 12 beans equally among 3 cups, one at a time. How many are in each cup? Write 12 ÷ 3 = 4.', 'Now put 12 beans into groups of 3. How many groups do you get? Write 12 ÷ 3 = 4.',
        'Talk about how the two stories are different even though the number sentence is the same.', 'Try 24 beans both ways, with 4 and with 6.'],
      talk: 'Tell a story for 20 ÷ 5 about sharing, then one about making groups of 5.',
      more: 'Easier: start with 6 or 8 beans. Harder: try 13 beans in 3 cups. What happens to the extra one?'
    },
    g3_8: {
      name: 'Fact triangles', time: '15 minutes',
      mat: ['Paper cut into 10 triangles', 'A pencil'],
      steps: ['On each triangle write a product in the top corner and its two factors in the bottom corners, like 54, 6 and 9.', 'One player covers one corner with a thumb and shows the card.',
        'The other says the hidden number and a fact that proves it: “6 × 9 = 54, so 54 ÷ 6 = 9.”', 'Swap jobs. Put tricky cards back in the pile to try again.'],
      talk: 'How does knowing 7 × 8 help you with 56 ÷ 7?',
      more: 'Easier: use only 2s, 5s and 10s. Harder: say all four facts in the family each time.'
    },
    g3_9: {
      name: 'Paper-strip fractions', time: '15 minutes',
      mat: ['5 strips of paper cut to the same length', 'A pencil or crayon'],
      steps: ['Keep one strip whole. Fold the others into 2, 4 and 8 equal parts, and one into 3 equal parts.', 'Open them up and label each part: 1/2, 1/4, 1/8 and 1/3.',
        'Color 3 of the 4 parts on the fourths strip and say it: three fourths.', 'Draw a line as long as the strip. Write 0 at one end and 1 at the other, then use the folds to mark 1/4, 2/4 and 3/4.'],
      talk: 'Why is one eighth smaller than one fourth, even though 8 is more than 4?',
      more: 'Harder: add a second strip end to end and mark 5/4 on a longer line.'
    },
    g3_10: {
      name: 'Measuring-cup match', time: '15 minutes',
      mat: ['Measuring cups: 1 cup, 1/2 cup, 1/3 cup and 1/4 cup', 'Rice, dry beans or water', 'A tray to catch spills'],
      steps: ['Guess how many 1/4 cups fill the 1/2 cup. Pour and check: 2/4 = 1/2.', 'Find how many 1/4 cups and how many 1/3 cups fill 1 whole cup.',
        'Fill the 1/3 cup and pour it into the 1/2 cup. Is there room left? Which is greater?', 'Draw two bars the same length and shade them to show one thing you found.'],
      talk: 'Which is more, 2/3 of a cup or 2/4 of a cup? How can you tell without pouring?',
      more: 'Harder: put 1/4, 1/3, 1/2, 2/3 and 3/4 in order and check by pouring.'
    },
    g3_11: {
      name: 'Four-sided shape hunt', time: '15 minutes',
      mat: ['Paper, a pencil and a ruler', 'Drinking straws, craft sticks or pencils: some the same length, some not'],
      steps: ['Find 5 things around you with four straight sides. Draw each one.', 'Use the corner of a sheet of paper to check which corners are square corners.',
        'Build a square with 4 straws the same length. Push gently on one corner so it leans. The sides are still equal, so it is a rhombus.', 'Build a rectangle that is not a square, then a four-sided shape that is not a rectangle.'],
      talk: 'A square is a special kind of rectangle. What makes it special?',
      more: 'Harder: give clues about a hidden shape, like “4 equal sides and no square corners”, and let the other person name it.'
    },
    g3_12: {
      name: 'How long did it take?', time: '10 minutes, spread over a day',
      mat: ['A clock or watch with hands', 'Paper and a pencil'],
      steps: ['Pick 3 activities, like a meal, a walk and a bath. Write the start time of each to the minute.', 'Guess how many minutes each one will take.',
        'Write the end time when you finish.', 'Draw a line with the start and end times. Jump to the next hour or the next 5 minutes and add your jumps to find how long it took.'],
      talk: 'An activity starts at 4:45 and ends at 5:10. How do you work out how long it lasted?',
      more: 'Harder: you need 35 minutes to get ready and must leave at 8:15. When should you start?'
    },
    g3_13: {
      name: 'Walk the edge', time: '15 minutes',
      mat: ['String or yarn', 'A ruler or tape measure', 'Books, a placemat, a picture frame'],
      steps: ['Wrap string once around the edge of a book and cut it to fit. Measure the string in inches.', 'Now measure the 4 sides of the book and add them. Is the total close to the string?',
        'Do the same for a placemat or a frame, measuring only one long side and one short side.', 'Make a loop of string 24 inches long. Shape it into two different rectangles.'],
      talk: 'Why do you need to measure only two sides of a rectangle to find its perimeter?',
      more: 'Harder: a rectangle has a perimeter of 24 inches and one side is 7 inches. How long are the other sides?'
    },
    g3_15: {
      name: 'Kitchen liters and grams', time: '15–20 minutes',
      mat: ['A 1-liter bottle or a measuring jug with milliliters', 'A few cups and bowls', 'Food packets with grams or kilograms on the label'],
      steps: ['Fill a cup with water and guess how many milliliters it holds. Pour it into the jug to check.', 'Find out how many of those cups fill 1 liter.',
        'Read the mass on 5 food packets. Line them up from lightest to heaviest.', 'Find two packets that together have a mass of about 1 kilogram (1,000 grams).'],
      talk: 'Would you use grams or kilograms for a feather? For a dog? Why?',
      more: 'Harder: a jug holds 2 liters. How many 250-milliliter cups can you pour from it?'
    },
    g3_16: {
      name: 'Kitchen drawer graph', time: '20 minutes',
      mat: ['A kitchen drawer with forks, spoons and other tools, or a box of toys', 'Paper, a ruler and crayons'],
      steps: ['Sort the things into 4 kinds and count each kind.', 'Choose a key: one picture stands for 2 things. Draw a picture graph. Use half a picture for 1 thing.',
        'Draw a bar graph of the same counts with a scale that goes up by 2s.', 'Ask each other questions: How many more spoons than forks? How many in all?'],
      talk: 'What would change on the graph if each picture stood for 5 things?',
      more: 'Harder: measure 8 pencils or crayons to the nearest 1/4 inch and show the lengths on a line plot.'
    },
    g4_1: {
      name: 'Big number builder', time: '15 minutes',
      mat: ['Playing cards from ace to 9 (ace means 1)', 'Paper with 6 boxes drawn in a row for each player, and a comma after the third box'],
      steps: ['Take turns drawing a card. Write its digit in any empty box before you draw the next one. You cannot move it later.', 'When all 6 boxes are full, read your number out loud.',
        'Compare the numbers from the left, place by place. The greater number wins.', 'Round both numbers to the nearest thousand and to the nearest hundred thousand.'],
      talk: 'What is the value of the digit 5 in 52,000? In 5,200? How many times as great is the first one?',
      more: 'Easier: use 4 boxes. Harder: play for the number closest to 500,000.'
    },
    g4_2: {
      name: 'Road trip totals', time: '15–20 minutes',
      mat: ['A map or a phone to look up distances between cities', 'Paper and a pencil'],
      steps: ['Choose 3 faraway places to visit. Look up the distance for each part of the trip.', 'Round each distance and estimate the total first.',
        'Line up the places and add to find the exact total.', 'Subtract to find how much longer the longest part is than the shortest part. Add back to check.'],
      talk: 'How did your estimate help you know your answer made sense?',
      more: 'Harder: a traveler has 10,000 miles to use. How many are left after your trip?'
    },
    g4_3: {
      name: 'Times-as-many towers', time: '15 minutes',
      mat: ['Building blocks or coins to stack', 'A die', 'Paper and a pencil'],
      steps: ['Build a tower 3 blocks tall. Roll the die. Build a second tower that many times as tall, and write it: 4 times as many as 3 is 12.', 'Now think bigger: roll the die for a one-digit number and choose a two-digit number, like 6 × 47.',
        'Draw a rectangle and split it into tens and ones: 6 × 40 and 6 × 7.', 'Work out each part and add: 240 + 42 = 282.'],
      talk: 'Why can you break 47 into 40 and 7 and still get the right answer?',
      more: 'Harder: try 6 × 49 as 6 × 50 minus one group of 6.'
    },
    g4_4: {
      name: 'Four-part rectangle', time: '20 minutes',
      mat: ['Grid paper (or plain paper for a sketch)', 'Two colors of pencil', 'A calculator to check'],
      steps: ['Outline a rectangle 14 squares by 23 squares on the grid paper.', 'Draw one line to split 14 into 10 and 4, and another to split 23 into 20 and 3. Now there are 4 parts.',
        'Find the squares in each part: 200, 30, 80 and 12.', 'Add them: 322. Check with the calculator, then try your own two-digit numbers with a sketch.'],
      talk: 'What goes wrong if you only do 10 × 20 and 4 × 3?',
      more: 'Easier: use 12 × 13. Harder: estimate 38 × 52 first, then draw the 4 parts.'
    },
    g4_5: {
      name: 'Leftover detectives', time: '15 minutes',
      mat: ['About 50 small things: dry pasta, beans or coins', 'A die', 'Paper and a pencil'],
      steps: ['Grab a big handful and count it. Roll the die for the number of groups. Roll again if you get a 1.', 'Share the pasta equally into that many groups. Write the division with any remainder, like 38 ÷ 4 = 9 R 2.',
        'Check with multiplication: 9 × 4 + 2 = 38.', 'The player with the bigger remainder scores that many points. Play 5 rounds.'],
      talk: 'When you divide by 4, what remainders are possible? Why can’t the remainder be 4?',
      more: 'Harder: do not count out the groups. Work out the answer first, then check with the pasta.'
    },
    g4_6: {
      name: 'Plan a party', time: '20 minutes',
      mat: ['A store flyer, or made-up prices', 'Paper and a pencil'],
      steps: ['Choose how many guests will come, like 14. Each gets 2 drinks. Drinks come in packs of 6. How many packs do you need?', 'Work out the step that comes first (14 × 2 = 28), then the next (28 ÷ 6 = 4 R 4). Decide what to do with the leftover.',
        'Write an equation with a letter for the number you do not know.', 'Make up two more party problems that need two steps and trade.'],
      talk: 'Why do you need 5 packs when 28 ÷ 6 is 4 with 4 left over?',
      more: 'Harder: set a budget, work out the total cost and find out how much money is left.'
    },
    g4_7: {
      name: 'Rectangle numbers', time: '15 minutes',
      mat: ['24 small square things or coins', 'Paper and a pencil'],
      steps: ['Take 12 coins. Make every full rectangle you can: 1 row of 12, 2 rows of 6, 3 rows of 4.', 'List the factors of 12 from your rectangles: 1, 2, 3, 4, 6, 12.',
        'Try 7 coins. You can make only one rectangle: 1 row of 7. That makes 7 a prime number.', 'Test each number from 2 to 20 and sort them into prime and composite.'],
      talk: 'Why is 2 the only even prime number?',
      more: 'Harder: which number up to 24 makes the most rectangles?'
    },
    g4_8: {
      name: 'Fraction card war', time: '15 minutes',
      mat: ['Playing cards from ace to 10 (ace means 1)', 'A pencil for each player to use as the fraction line', 'Paper'],
      steps: ['Each player turns over 2 cards and puts the smaller number above the pencil and the bigger one below it. If they match, the fraction is 1.', 'Compare each fraction with 1/2: is it less, equal or greater?',
        'If you still cannot tell, draw two bars the same length or find a common denominator.', 'The greater fraction wins all 4 cards.'],
      talk: 'How can you tell that 3/7 is less than 5/9 without drawing?',
      more: 'Harder: write two more fractions that are equal to yours before you take the cards.'
    },
    g4_9: {
      name: 'Pizza eighths', time: '15 minutes',
      mat: ['2 paper circles or paper plates', 'Scissors and a pencil'],
      steps: ['Fold each circle in half three times and cut it into 8 equal slices. Label each slice 1/8.', 'Put 5 slices on a plate. Split them into two groups and write it: 5/8 = 2/8 + 3/8. Find another way.',
        'Add: 3/8 + 4/8. Count the slices. The slices are still eighths.', 'Make 1 and 3/8 pizzas, then take away 5/8. How much is left?'],
      talk: 'When you add 3/8 and 4/8, why does the 8 stay the same?',
      more: 'Harder: write 11/8 as a mixed number and show it with the slices.'
    },
    g4_10: {
      name: 'Scoop it again', time: '15 minutes',
      mat: ['A 1/4 cup and a 1/3 cup measure', 'A 1-cup measure', 'Rice, dry beans or water'],
      steps: ['Pour 3 scoops of 1/4 cup into the big cup. Write it as adding and as multiplying: 1/4 + 1/4 + 1/4 = 3 × 1/4 = 3/4.', 'A recipe needs 2/3 cup of rice for one batch. Measure out 4 batches with the 1/3 cup. How many scoops did you use?',
        'Write 4 × 2/3 = 8/3. Count how many full cups that is and what is left: 2 and 2/3.', 'Pick a recipe from your kitchen and triple one of its fractions.'],
      talk: 'Why is 4 × 2/3 the same as 8 × 1/3?',
      more: 'Harder: before you scoop, say which two whole numbers the answer is between.'
    },
    g4_11: {
      name: 'Pencil line plot', time: '20 minutes',
      mat: ['8 to 12 pencils, crayons or markers of different lengths', 'A ruler marked in eighths of an inch', 'Paper and a pencil'],
      steps: ['Measure each one to the nearest 1/8 inch and write the length.', 'Draw a number line that fits your data and mark every 1/8 inch.',
        'Put one X above the line for each length. Stack the X marks when lengths match.', 'Use the plot to find the longest, the shortest and the difference between them.'],
      talk: 'What does a tall stack of X marks tell you? What does a gap tell you?',
      more: 'Easier: measure to the nearest 1/4 inch. Harder: add up the lengths of all the pencils in one stack.'
    },
    g4_13: {
      name: 'Same size, new units', time: '20 minutes',
      mat: ['A tape measure with feet, inches and centimeters', 'Paper and a pencil', 'A room to measure'],
      steps: ['Measure a door’s height in feet and inches. Write it all in inches. Remember 1 foot = 12 inches.', 'Measure a table’s length in meters and centimeters. Write it all in centimeters.',
        'Measure the length and width of a rug or a table in whole feet. Find the perimeter and the area.', 'Make a small table that shows 1, 2, 3 and 4 feet in inches.'],
      talk: 'When you change feet to inches, why does the number get bigger if the door stays the same?',
      more: 'Harder: how many minutes are in 2 hours 45 minutes? How many ounces are in 3 pounds?'
    },
    g4_14: {
      name: 'Secret rule', time: '15 minutes',
      mat: ['Paper and a pencil', 'Toothpicks or craft sticks'],
      steps: ['One player thinks of a starting number and a rule, like “start at 3, add 4”, and writes the first 4 numbers.', 'The other player says the next 2 numbers and the rule. Swap jobs.',
        'Build a row of squares from toothpicks that share sides. 1 square uses 4, 2 squares use 7. How many do 3 squares use?', 'Write the toothpick pattern and find the rule. Predict 6 squares, then build it to check.'],
      talk: 'Look at “start at 3, add 4”. All the numbers are odd. Why does that happen?',
      more: 'Harder: use a rule that multiplies, like “start at 2, multiply by 3”.'
    },
    g4_15: {
      name: 'Angle hunt', time: '15–20 minutes',
      mat: ['A sheet of paper with square corners', 'Scissors', 'A protractor, if you have one'],
      steps: ['The corner of the paper is a right angle: 90 degrees. Cut it off and fold it in half to make 45 degrees.', 'Use the corner to find 3 right angles, 3 angles that are smaller and 3 that are bigger. Try scissors, doors, chairs and clock hands.',
        'Guess how many degrees each one is, using 45 and 90 to help. Measure with the protractor if you have one.', 'Put the 90 and the 45 pieces side by side with their corners touching. Together they make 135 degrees.'],
      talk: 'If you draw the sides of an angle longer, does the angle get bigger? Why or why not?',
      more: 'Harder: a straight line is 180 degrees. If one part is 65 degrees, how big is the other part?'
    },
    g4_16: {
      name: 'Alphabet geometry', time: '15 minutes',
      mat: ['Paper and a pencil', 'Scissors', 'A ruler'],
      steps: ['Write big capital letters with straight lines: A, E, F, H, L, M, N, T, X, Z.', 'Find letters with parallel lines, and letters with perpendicular lines.',
        'Cut out A, H and M. Fold each one so both sides match. The fold is a line of symmetry.', 'Draw triangles with a ruler and name each one by its angles: right, acute or obtuse.'],
      talk: 'H has two lines of symmetry. Where are they?',
      more: 'Harder: how many lines of symmetry does a square have? Fold one to check. What about a rectangle that is not a square?'
    },
    g5_1: {
      name: 'Slide the digits', time: '15 minutes',
      mat: ['A strip of paper with place names: thousands, hundreds, tens, ones, tenths, hundredths, thousandths', 'Sticky notes or paper scraps with digits 0 to 9', 'A coin for the decimal point'],
      steps: ['Put the coin between ones and tenths. Build 4.07 under the place names.', 'Multiply by 10: slide every digit one place to the left. Read the new number: 40.7.',
        'Divide 4.07 by 10: slide each digit one place to the right. Read it: 0.407.', 'Build two decimals, like 0.35 and 0.309, one under the other. Compare them place by place from the left.'],
      talk: 'The 4 in 40.7 and the 4 in 4.07 look the same. How are their values different?',
      more: 'Harder: multiply by 100 and by 1,000, and round your number to the nearest tenth.'
    },
    g5_2: {
      name: 'Receipt math', time: '15 minutes',
      mat: ['A store receipt', 'Paper and a pencil', 'A calculator to check'],
      steps: ['Cover the total on the receipt. Pick 3 or 4 items and estimate their cost to the nearest dollar.', 'Line up the decimal points and add the exact prices.',
        'Pretend you paid with a $20 or $50 bill. Subtract to find the change.', 'Make one of the prices 1.5 and another 0.75. Add them by writing 1.5 as 1.50.'],
      talk: 'Why do we line up the decimal points and not the last digits?',
      more: 'Harder: find 3 items on the receipt that add up as close to $10 as you can.'
    },
    g5_3: {
      name: 'Every day for a year', time: '15 minutes',
      mat: ['Paper and a pencil', 'A calculator to check'],
      steps: ['Count something you do each day, like stairs climbed or glasses of water. Say you climb 48 stairs.', 'Estimate how many that is in a year: about 50 × 400 = 20,000.',
        'Work out 365 × 48 in parts: 365 × 8 = 2,920 and 365 × 40 = 14,600. Add them: 17,520.', 'Compare with the estimate and check with the calculator. Try another daily number.'],
      talk: 'Why do we multiply 365 by 40 and not by 4?',
      more: 'Easier: find the total for one month of 31 days. Harder: find the total for the whole family.'
    },
    g5_4: {
      name: 'Share the jackpot', time: '15 minutes',
      mat: ['Play money, or paper slips marked $100, $10 and $1', 'Paper and a pencil'],
      steps: ['Make $437 with 4 hundreds, 3 tens and 7 ones. Share it equally among 3 people.', 'Give out the hundreds first. Trade the leftover hundred for 10 tens, then share the tens.',
        'Trade leftover tens for ones and share the ones. Each person gets $145, with $2 left over.', 'Write the long division next to it and match each step to a trade you made.'],
      talk: 'Where can you see the trades in the written division?',
      more: 'Harder: choose 4 people and $618. Is the answer about $150? How do you know before you start?'
    },
    g5_5: {
      name: 'Months, days and hours', time: '15 minutes',
      mat: ['Paper and a pencil', 'A calculator to check'],
      steps: ['Work out how many months old you are: your age in years × 12, plus any extra months.', 'Now go backward: choose a number of months, like 175, and divide by 12 to find the years. How many months are left over?',
        'Find how many full days are in 500 hours. Use 24 hours in a day and estimate first: 500 ÷ 25 = 20.', 'Adjust if needed: 24 × 20 = 480, with 20 hours left over. So it is 20 days and 20 hours.'],
      talk: 'How can you tell if your first guess for the quotient was too big?',
      more: 'Harder: how many full 16-ounce bottles can you fill from 400 ounces of juice? From 900 ounces?'
    },
    g5_6: {
      name: 'Tenths of a tenth', time: '15 minutes',
      mat: ['Grid paper with a 10 by 10 square outlined', 'Two colors of crayon'],
      steps: ['The whole square is 1. Each row is one tenth and each small square is one hundredth.', 'To show 0.3 × 0.6, color 3 rows in one color. Then color 6 columns in the other color.',
        'Count the squares with both colors: 18 hundredths. So 0.3 × 0.6 = 0.18.', 'Try 0.5 × 0.5 and 0.2 × 0.4. Say if the answer will be more or less than 1/2 before you count.'],
      talk: 'Why is 0.3 × 0.6 smaller than both 0.3 and 0.6?',
      more: 'Harder: 1.2 pounds of apples cost $2.50 a pound. Estimate the cost, then work it out.'
    },
    g5_7: {
      name: 'Dimes in a dollar', time: '15 minutes',
      mat: ['Coins or paper coins: dimes, nickels and pennies', 'Paper and a pencil'],
      steps: ['How many dimes are in $2? Count them out. Write 2 ÷ 0.1 = 20.', 'How many nickels are in $0.60? Count them out: 0.60 ÷ 0.05 = 12.',
        'Write both amounts in cents: 60 ÷ 5 = 12. The answer stays the same.', 'Now share $4.80 equally among 4 people: 4.80 ÷ 4 = 1.20.'],
      talk: 'How can dividing 2 by a number give an answer bigger than 2?',
      more: 'Harder: find the price for one item in a pack, like $5.94 for 6. Which pack in the store is the better deal?'
    },
    g5_8: {
      name: 'Make the target', time: '15 minutes',
      mat: ['Playing cards from ace to 10 (ace means 1)', 'Paper and a pencil'],
      steps: ['Turn over 1 card for the tens and 1 for the ones to make a target number. Count a 10 as 0.', 'Turn over 4 more cards. Use each one once, with +, −, ×, ÷ and parentheses, to get as close to the target as you can.',
        'Write your expression and have the other player work it out in the right order: parentheses first, then × and ÷, then + and −.', 'The closest answer wins. Move the parentheses and see how the answer changes.'],
      talk: 'What is 2 + 3 × 4? What is (2 + 3) × 4? Why are they different?',
      more: 'Harder: write one pattern that adds 2 and one that adds 6, both starting at 0. How do the matching numbers compare?'
    },
    g5_9: {
      name: 'Fraction strip sums', time: '20 minutes',
      mat: ['6 strips of paper, each 12 inches (or 12 grid squares) long', 'A ruler, scissors and a pencil'],
      steps: ['Leave one strip whole. Mark and cut the others into halves, thirds, fourths, sixths and twelfths. Label the parts.', 'Lay 1/2 and 1/3 end to end. Which strip has the biggest parts that fit exactly along the same length? Sixths: 5/6.',
        'Write what you did: 1/2 = 3/6 and 1/3 = 2/6, so the sum is 5/6.', 'Find 3/4 − 1/3 the same way, using twelfths.'],
      talk: 'Why did sixths work for halves and thirds, but fourths did not?',
      more: 'Harder: choose two parts, say if the sum is more or less than 1, then check with the strips.'
    },
    g5_10: {
      name: 'Double batch', time: '15–20 minutes',
      mat: ['A recipe with mixed numbers, like 2 and 1/4 cups', 'Measuring cups', 'Paper and a pencil'],
      steps: ['Pick two dry ingredients, like 2 and 1/4 cups of flour and 1 and 1/2 cups of oats.', 'Estimate the total to the nearest whole cup or half cup.',
        'Add the whole cups, then the fractions: 1/4 + 2/4 = 3/4. The total is 3 and 3/4 cups.', 'You have 4 and 1/4 cups of flour and use 1 and 3/4. Trade 1 whole for 4 fourths to find how much is left.'],
      talk: 'When do you have to trade 1 whole for fraction parts?',
      more: 'Harder: use thirds and fourths together, like 1 and 2/3 plus 2 and 3/4.'
    },
    g5_11: {
      name: 'Fold a fraction of a fraction', time: '15 minutes',
      mat: ['Several sheets of paper', 'Two colors of crayon'],
      steps: ['Fold a sheet into 3 equal columns and color 2 of them: 2/3.', 'Fold it the other way into 4 equal rows. Use the other color on 3 of the rows: 3/4.',
        'Count the parts with both colors, and all the parts: 6 out of 12. So 3/4 × 2/3 = 6/12 = 1/2.', 'Now divide: cut a half sheet into 3 equal parts. Each is 1/6 of the sheet, so 1/2 ÷ 3 = 1/6.'],
      talk: 'How many 1/4 sheets are in 3 whole sheets? What division is that?',
      more: 'Harder: without calculating, say if 5/4 × 8 is more or less than 8, and why.'
    },
    g5_13: {
      name: 'Water-bottle conversions', time: '15–20 minutes',
      mat: ['A measuring jug with milliliters and cups', 'A water bottle and a few containers', 'Paper and a pencil'],
      steps: ['Look at a bottle’s label and write its size in milliliters, then in liters: 500 mL = 0.5 L.', 'Estimate how many bottles fill a big pot. Pour to check. Write the total in mL and in L.',
        'Measure 8 cups of water. Work out how many pints, quarts and gallons that is: 4 pints, 2 quarts, 1/2 gallon.', 'Guess which is longer, 1.2 meters or 95 centimeters. Change them to the same unit to check.'],
      talk: 'When you go from a small unit to a big unit, do you multiply or divide? Why?',
      more: 'Harder: if you drink 6 bottles of 750 mL in a week, how many liters is that?'
    },
    g5_14: {
      name: 'Fraction cups line plot', time: '20 minutes',
      mat: ['8 cups or glasses that are alike', 'Water and a 1-cup measure with fraction marks', 'Paper and a pencil'],
      steps: ['Pour a different amount of water into each glass: 1/4, 1/2 or 3/4 of a cup. Use some amounts more than once.', 'Draw a number line from 0 to 1, marked in fourths. Put an X for each glass.',
        'Use the plot to find the total amount of water.', 'If you shared the water equally among the 8 glasses, how much would each get? Work it out, then pour to check.'],
      talk: 'How does the line plot help you add up the fractions faster?',
      more: 'Harder: use eighths too.'
    },
    g5_15: {
      name: 'Shape family tree', time: '20 minutes',
      mat: ['Paper, scissors and a ruler', 'Slips of paper with the names: quadrilateral, trapezoid, parallelogram, rectangle, rhombus, square'],
      steps: ['Draw and cut out one or two examples of each shape on the slips.', 'Check each shape for parallel sides, equal sides and right angles. Fold it or use a paper corner.',
        'Lay the names out like a family tree: quadrilateral at the top, square at the bottom. Link each name to the bigger group it belongs to.', 'Take turns saying “always”, “sometimes” or “never”: A rectangle is a square. A square is a rhombus.'],
      talk: 'Why does the square belong to both the rectangle family and the rhombus family?',
      more: 'Harder: make a tree for triangles too, sorted by sides and by angles.'
    },
    g5_16: {
      name: 'Treasure map', time: '15–20 minutes',
      mat: ['Grid paper (or a hand-drawn grid) for each player', 'A pencil', 'Something to stand up as a screen, like a book'],
      steps: ['Each player draws an x-axis and a y-axis, numbered from 0 to 8.', 'Hide 3 treasures on points where lines cross. Write their ordered pairs in secret.',
        'Take turns calling out a point, like (3, 5): go 3 across, then 5 up. Mark hits and misses on your grid.', 'The first to find all 3 treasures wins.'],
      talk: 'Are (3, 5) and (5, 3) the same place? How can you remember which number comes first?',
      more: 'Harder: give a clue after each miss, like “2 units up and 1 unit right from your point”.'
    }
  };
  root.MP = root.MP || {};
  root.MP.ACTS = ACTS;
})(typeof window !== 'undefined' ? window : globalThis);
