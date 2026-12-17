/* MathPath worked examples (MPA-12): "Show me how" after a missed question.

   After a question is missed (or only fixed on a later try) the learner can open a worked example of the SAME question type
   with DIFFERENT numbers. The example does less of the work as the level goes up (fading):
     Easy    🧸 objects: the concrete picture (counters, blocks, fraction strips) and every step at once
     Medium  ✏️ drawing: the drawn model (bar model, number line) and every step except the last, which the child
             works out ("Your turn") before revealing it
     Hard    🔢 numbers only: no picture; the steps appear one at a time when the child asks for the next one

   Where an example comes from:
     1. Authored examples in WORKED below (checked first). Written by the content team in plain data.
     2. Otherwise a generated one: a fresh question from the same generator (MP.makeOne, avoiding the missed question's facts),
        its staged hints (q.h, MPA-39) for the pictures and its explanation (q.e) split into steps.

   ---------- Authoring format (WORKED) ----------
   WORKED[topicId] = [ example, … ]. An example applies to a missed question of that topic when
       gens   [generator indices]  the question's type (q.gen) is one of these, and/or
       match  'regular expression'  tested against the question's text (tags removed).
   Leave both out to use the example for every question of the topic. The first example that applies is used.
       q      the example question, '?' marks what is found (plain text; 3/4 is read as "3 fourths")
       a      its answer
       pic    the concrete picture for Easy     ┐ a list of picture parts drawn side by side (see PARTS); Medium falls back
       draw   the drawn model for Medium       ┘ to pic when there is no draw, Easy to draw when there is no pic
       steps  2–6 short sentences, in order. The last step should state the answer.
   Picture parts (PARTS), all numbers:
       { objs: [emoji, n, crossedOut] }   a group of objects (crossedOut: how many of the last ones are taken away)
       { tf: [a, b] }                     two-colour ten frames for a + b (within 20)
       { bar: [whole, part1, part2] }     part-part-whole bar model (numbers); use '?' for the unknown
       { cmp: [big, small, difference] }  compare bar model
       { hop: [lo, hi, from, to] }        number line from lo to hi with hops of 1 from `from` to `to`
       { open: [start, jump1, jump2, …], back: true }   open number line (back: jumps go left)
       { blocks: [n, …] }                 base-ten blocks for each number (under 1,000)
       { frac: [parts, shaded] }          fraction strip
       { arr: [rows, columns] }           array of dots
       { cols: ['3.45', '+ 2.70'] }       numbers lined up in columns (right-aligned)
       '+', '−', '=' …                    a plain string is drawn as a large symbol between parts
   Worked examples are original; numbers are chosen so the example is never the missed question itself.
   Coverage: 51 topics in every grade, 115 of 448 K–5 question types (node scripts/unit_test.js checks the count and the format). */
(function (root) {
  'use strict';
  const MP = root.MP, H = MP._h;
  const MINUS = '−';

  const WORKED = {
    /* ---------- MPA-12 follow-up: authored examples for question types that have no staged hints ----------
       (the generated fallback for these is only the explanation sentence, so a child sees the method here instead) */
    k1: [{ gens: [0, 1], q: 'How many apples? ?', a: '4', pic: [{ objs: ['🍎', 4] }], draw: [{ hop: [0, 5, 0, 4] }],
      steps: ['Touch each apple one time.', 'Say one number for each touch: 1, 2, 3, 4.', 'The last number you say tells how many.', 'There are 4 apples.'] }],
    k10: [{ gens: [0, 1, 3, 4], q: '10 and 6 is ?', a: '16', pic: [{ tf: [10, 6] }], draw: [{ blocks: [16] }],
      steps: ['One full ten frame is 10.', 'The other frame has 6 more.', 'Count on from 10: 11, 12, 13, 14, 15, 16.', '10 and 6 is 16.'] }],
    g1_1: [{ gens: [3], q: '9 + 3 = ?', a: '12', pic: [{ hop: [8, 13, 9, 12] }],
      steps: ['Start at the bigger number, 9.', 'Count on 3 more: 10, 11, 12.', 'You land on 12.', '9 + 3 = 12.'] }],
    g1_2: [{ gens: [3], q: '13 − 3 = ?', a: '10', pic: [{ hop: [9, 14, 13, 10] }],
      steps: ['Start at 13.', 'Count back 3: 12, 11, 10.', 'You land on 10.', '13 − 3 = 10.'] }],
    g1_8: [{ gens: [0], q: '46 is ? tens and 6 ones.', a: '4', pic: [{ blocks: [46] }],
      steps: ['Show 46 with blocks.', 'Count the long blocks (tens): 10, 20, 30, 40. That is 4 tens.', 'Count the small cubes (ones): 6.', '46 is 4 tens and 6 ones.'] }],
    g1_10: [{ gens: [2, 3], q: '10 more than 36 = ?', a: '46', pic: [{ blocks: [36] }], draw: [{ open: [36, 10] }],
      steps: ['10 more means one more ten.', '36 has 3 tens. One more ten makes 4 tens.', 'The ones stay the same: 6.', '10 more than 36 is 46.'] }],
    g1_11: [{ gens: [1, 3], q: '10 less than 52 = ?', a: '42', pic: [{ blocks: [52] }], draw: [{ open: [52, 10], back: true }],
      steps: ['10 less means one ten fewer.', '52 has 5 tens. Take away one ten: 4 tens.', 'The ones stay the same: 2.', '10 less than 52 is 42.'] }],
    g2_1: [
      { gens: [4], q: '9 + 5 = 14, so 14 − 5 = ?', a: '9', pic: [{ bar: [14, 9, 5] }],
        steps: ['Addition and subtraction use the same three numbers: 9, 5 and 14.', '14 is the whole. 9 and 5 are the parts.', 'Take away the part 5 and the other part is left.', '14 − 5 = 9.'] },
      { gens: [6], q: '8 + 6 = 10 + ?', a: '4', pic: [{ tf: [8, 6] }],
        steps: ['The = sign means both sides are worth the same.', '8 + 6 = 14.', '10 + ? must also make 14.', '10 + 4 = 14, so the missing number is 4.'] }],
    g2_3: [{ gens: [2], q: '7 + 6 = 13, so 13 − 6 = ?', a: '7', pic: [{ bar: [13, 7, 6] }],
      steps: ['The same three numbers: 7, 6 and 13.', '13 is the whole and 6 is one part.', 'The other part is 7.', '13 − 6 = 7.'] }],
    g2_4: [
      { gens: [0, 2], q: 'Is 13 even or odd?', a: 'odd', pic: [{ objs: ['🔵', 13] }],
        steps: ['Put the 13 counters in pairs.', '6 pairs use 12 counters.', '1 counter is left over.', 'One left over means 13 is odd.'] },
      { gens: [3], q: '4 rows of 3 = ?', a: '12', pic: [{ arr: [4, 3] }],
        steps: ['Each row has 3.', 'Add the rows: 3 + 3 + 3 + 3.', '3 + 3 = 6, 6 + 3 = 9, 9 + 3 = 12.', '4 rows of 3 = 12.'] }],
    g2_5: [{ gens: [0, 2], q: '73 is ? tens and 3 ones.', a: '7', pic: [{ blocks: [73] }],
      steps: ['The tens digit of 73 is 7.', 'Count the tens: 10, 20, 30, 40, 50, 60, 70.', 'That is 7 tens, and 3 ones are left.', '73 is 7 tens and 3 ones.'] }],
    g2_6: [{ gens: [1], q: '10 more than 47 = ?', a: '57', pic: [{ blocks: [47] }], draw: [{ open: [47, 10] }],
      steps: ['10 more adds one ten.', '47 has 4 tens. 4 tens + 1 ten = 5 tens.', 'The ones digit stays 7.', '10 more than 47 is 57.'] }],
    g2_9: [{ gens: [2], q: 'Mia says 72 − 38 = 34. Add to check: is it right?', a: 'yes', pic: [{ cols: ['34', '+ 38'] }],
      steps: ['Add the answer and the number taken away: 34 + 38.', 'Ones: 4 + 8 = 12. Write 2 and regroup 1 ten.', 'Tens: 3 + 3 + 1 = 7. So 34 + 38 = 72.', '72 is the number Mia started with, so yes, it is right.'] }],
    g2_10: [{ gens: [4], q: '100 less than 645 = ?', a: '545', pic: [{ blocks: [645] }],
      steps: ['100 less takes away one hundred.', '645 has 6 hundreds. One fewer is 5 hundreds.', 'The tens and ones stay the same: 4 tens, 5 ones.', '100 less than 645 is 545.'] }],
    g2_11: [
      { gens: [0, 4], q: '365 + 248 = ?', a: '613', pic: [{ blocks: [365, 248] }], draw: [{ cols: ['365', '+ 248'] }],
        steps: ['Ones: 5 + 8 = 13. Write 3 and regroup 1 ten.', 'Tens: 6 + 4 + 1 = 11 tens. Write 1 and regroup 1 hundred.', 'Hundreds: 3 + 2 + 1 = 6.', '365 + 248 = 613.'] },
      { gens: [1, 2], q: '602 − 275 = ?', a: '327', pic: [{ blocks: [602] }], draw: [{ cols: ['602', '− 275'] }],
        steps: ['Ones: 2 − 5? Not enough ones, and there are no tens to trade.', 'Trade 1 hundred for 10 tens, then 1 ten for 10 ones: 5 hundreds, 9 tens, 12 ones.', 'Ones: 12 − 5 = 7. Tens: 9 − 7 = 2. Hundreds: 5 − 2 = 3.', '602 − 275 = 327.'] },
      { gens: [3], q: '? + 248 = 610', a: '362', pic: [{ bar: [610, '?', 248] }],
        steps: ['The whole is 610 and one part is 248.', 'Find the other part: 610 − 248.', 'Count up: 248 + 2 = 250, 250 + 350 = 600, 600 + 10 = 610. That is 2 + 350 + 10 = 362.', '? + 248 = 610, so ? = 362.'] }],
    g2_13: [{ gens: [1, 3], q: 'You have 35¢. How many more cents to make 50¢? ?', a: '15', pic: [{ open: [35, 5, 10] }],
      steps: ['Count up from 35¢ to 50¢.', '35¢ + 5¢ = 40¢.', '40¢ + 10¢ = 50¢.', '5¢ + 10¢ = 15¢ more.'] }],
    g2_14: [{ gens: [0], q: 'How many pennies make 1 dime?', a: '10', pic: [{ objs: ['🟤', 10] }],
      steps: ['A penny is 1¢.', 'A dime is 10¢.', 'Count pennies until you reach 10¢: 1, 2, 3 … 10.', '10 pennies make 1 dime.'] }],
    g3_3: [
      { gens: [0, 3], q: '458 + 376 = ?', a: '834', pic: [{ cols: ['458', '+ 376'] }],
        steps: ['Ones: 8 + 6 = 14. Write 4, regroup 1 ten.', 'Tens: 5 + 7 + 1 = 13. Write 3, regroup 1 hundred.', 'Hundreds: 4 + 3 + 1 = 8.', '458 + 376 = 834.', 'Check by estimating: 460 + 380 = 840, close to 834. ✔'] },
      { gens: [1, 4], q: '703 − 268 = ?', a: '435', pic: [{ cols: ['703', '− 268'] }],
        steps: ['Ones: 3 − 8? Regroup. There are no tens, so trade 1 hundred for 10 tens, then 1 ten for 10 ones.', 'Now: 6 hundreds, 9 tens, 13 ones.', 'Ones: 13 − 8 = 5. Tens: 9 − 6 = 3. Hundreds: 6 − 2 = 4.', '703 − 268 = 435.', 'Check: 435 + 268 = 703. ✔'] }],
    g3_5: [{ gens: [0], q: '7 × 6 = ?', a: '42', pic: [{ arr: [7, 6] }],
      steps: ['Break the 7 rows into 5 rows and 2 rows.', '5 × 6 = 30.', '2 × 6 = 12.', '30 + 12 = 42, so 7 × 6 = 42.'] }],
    g3_6: [
      { gens: [0, 3], q: '8 × 7 = ?', a: '56', pic: [{ arr: [8, 7] }],
        steps: ['Use a fact you know. 8 is double 4.', '4 × 7 = 28.', 'Double it: 28 + 28 = 56.', '8 × 7 = 56.'] },
      { gens: [2], q: '7 × 40 = ?', a: '280', pic: [{ blocks: [40, 40, 40, 40, 40, 40, 40] }],
        steps: ['40 is 4 tens.', '7 × 4 tens = 28 tens.', '28 tens = 280.', '7 × 40 = 280.'] }],
    g3_7: [
      { gens: [0, 2, 3], q: '18 counters are shared equally into 3 groups. How many in each group? ?', a: '6', pic: [{ objs: ['🔴', 6] }, { objs: ['🔴', 6] }, { objs: ['🔴', 6] }],
        steps: ['Give one counter to each group, again and again, until all 18 are shared.', 'Each group gets the same number.', 'Check: 3 groups of 6 is 6 + 6 + 6 = 18.', 'There are 6 in each group.'] },
      { gens: [1], q: '42 ÷ 7 = ?', a: '6', pic: [{ arr: [7, 6] }],
        steps: ['Think multiplication: 7 × ? = 42.', 'Skip count by 7s: 7, 14, 21, 28, 35, 42.', 'That is 6 sevens.', '42 ÷ 7 = 6.'] }],
    g3_8: [{ gens: [0, 1, 2, 3], q: '56 ÷ 8 = ?', a: '7', pic: [{ arr: [8, 7] }],
      steps: ['Division is the opposite of multiplication. Ask: 8 × ? = 56.', 'Use a fact you know: 8 × 5 = 40. 16 more is 2 more eights.', '5 + 2 = 7 eights, and 8 × 7 = 56.', '56 ÷ 8 = 7.'] }],
    g3_12: [{ gens: [2, 3], q: 'How many minutes pass from 7:45 to 8:20? ?', a: '35', pic: [{ cols: ['7:45 → 8:00   15 min', '8:00 → 8:20   20 min'] }],
      steps: ['Count up to the next hour first: 7:45 to 8:00 is 15 minutes.', 'Then 8:00 to 8:20 is 20 minutes.', 'Add the jumps: 15 + 20.', '35 minutes pass.'] }],
    g3_13: [
      { gens: [0, 2], q: 'A square has sides of 6 units. What is its perimeter? ?', a: '24', pic: [{ arr: [6, 6] }],
        steps: ['Perimeter is the distance around the outside.', 'A square has 4 equal sides.', 'Add the sides: 6 + 6 + 6 + 6, or 4 × 6.', 'The perimeter is 24 units.'] },
      { gens: [1], q: 'A rectangle has a perimeter of 26 units. One side is 8 units. How long is the next side? ?', a: '5', pic: [{ bar: [26, 16, 10] }],
        steps: ['A rectangle has two sides of 8: 8 + 8 = 16.', 'The other two sides share what is left: 26 − 16 = 10.', 'They are equal, so each is 10 ÷ 2.', 'The next side is 5 units.'] }],
    g3_14: [
      { gens: [0, 2], q: 'A rectangle is 5 squares tall and 7 squares wide. Find the area. ?', a: '35', pic: [{ arr: [5, 7] }],
        steps: ['Area is how many unit squares cover the shape.', 'There are 5 rows of 7 squares.', '5 × 7 = 35.', 'The area is 35 square units.'] },
      { gens: [1], q: 'A rectangle has an area of 42 square units. Its length is 7 units. What is its width? ?', a: '6', pic: [{ arr: [7, 6] }],
        steps: ['Area = length × width, so 7 × ? = 42.', 'Think: 7 × 6 = 42.', 'So 42 ÷ 7 = 6.', 'The width is 6 units.'] }],
    g4_2: [
      { gens: [0, 2, 4], q: '45,386 + 27,958 = ?', a: '73,344', pic: [{ cols: ['45,386', '+ 27,958'] }],
        steps: ['Line up the places and add from the right.', 'Ones: 6 + 8 = 14 → 4, regroup 1. Tens: 8 + 5 + 1 = 14 → 4, regroup 1.', 'Hundreds: 3 + 9 + 1 = 13 → 3, regroup 1. Thousands: 5 + 7 + 1 = 13 → 3, regroup 1.', 'Ten thousands: 4 + 2 + 1 = 7.', '45,386 + 27,958 = 73,344.'] },
      { gens: [1, 3], q: '61,204 − 38,567 = ?', a: '22,637', pic: [{ cols: ['61,204', '− 38,567'] }],
        steps: ['Ones: 4 − 7? The tens digit is 0, so trade 1 hundred for 10 tens, then 1 ten for 10 ones: 14 − 7 = 7.', 'Tens: 9 − 6 = 3. Hundreds: 1 − 5? Trade 1 thousand for 10 hundreds: 11 − 5 = 6.', 'Thousands: 0 − 8? Trade 1 ten thousand for 10 thousands: 10 − 8 = 2. Ten thousands: 5 − 3 = 2.', '61,204 − 38,567 = 22,637.', 'Check: 22,637 + 38,567 = 61,204. ✔'] }],
    g4_3: [
      { gens: [0], q: '47 × 6 = ?', a: '282', pic: [{ arr: [6, 7] }], draw: [{ bar: ['?', 240, 42] }],
        steps: ['Break 47 into 40 + 7.', '40 × 6 = 240.', '7 × 6 = 42.', '240 + 42 = 282, so 47 × 6 = 282.'] },
      { gens: [1, 2], q: '70 × 40 = ?', a: '2,800', pic: [{ cols: ['7 × 4 = 28', '7 tens × 4 tens = 28 hundreds'] }],
        steps: ['70 is 7 tens and 40 is 4 tens.', '7 × 4 = 28.', 'Tens times tens gives hundreds: 28 hundreds.', '70 × 40 = 2,800.'] },
      { gens: [3, 4], q: '3,215 × 4 = ?', a: '12,860', pic: [{ cols: ['3,215', '× 4'] }],
        steps: ['Multiply each place by 4.', '3,000 × 4 = 12,000. 200 × 4 = 800.', '10 × 4 = 40. 5 × 4 = 20.', '12,000 + 800 + 40 + 20 = 12,860.'] }],
    g4_4: [{ gens: [0, 2, 3], q: '34 × 27 = ?', a: '918', pic: [{ cols: ['30 × 20 = 600', '30 × 7 = 210', '4 × 20 = 80', '4 × 7 = 28'] }],
      steps: ['Break both numbers apart: 34 = 30 + 4 and 27 = 20 + 7.', 'Multiply each part: 30 × 20 = 600, 30 × 7 = 210, 4 × 20 = 80, 4 × 7 = 28.', 'Add the four parts: 600 + 210 + 80 + 28.', '34 × 27 = 918.'] }],
    g4_7: [{ gens: [2], q: 'Is 21 prime or composite?', a: 'composite', pic: [{ arr: [3, 7] }],
      steps: ['A prime number has exactly two factors: 1 and itself.', 'Try small factors: 21 ÷ 3 = 7.', '21 has the factors 1, 3, 7 and 21.', 'More than two factors, so 21 is composite.'] }],
    g4_12: [{ gens: [0, 4], q: '47/100 as a decimal = ?', a: '0.47', pic: [{ cols: ['4 tenths', '7 hundredths'] }],
      steps: ['47/100 means 47 hundredths.', 'Hundredths are two places after the decimal point.', '47 hundredths is 4 tenths and 7 hundredths.', '47/100 = 0.47.'] }],
    g4_13: [{ gens: [0, 2], q: '4 kilometers = ? meters', a: '4,000', pic: [{ cols: ['1 km = 1,000 m'] }],
      steps: ['1 kilometer is 1,000 meters.', 'A bigger unit to a smaller unit: multiply.', '4 × 1,000 = 4,000.', '4 kilometers = 4,000 meters.'] }],
    g4_14: [{ gens: [0], q: 'Rule: add 7. 15, 22, 29, ?', a: '36', pic: [{ open: [15, 7, 7, 7] }],
      steps: ['Each number is 7 more than the one before.', 'Check: 15 + 7 = 22, 22 + 7 = 29.', 'Next: 29 + 7.', 'The next number is 36.'] }],
    g5_3: [{ gens: [0, 2, 3], q: '340 × 26 = ?', a: '8,840', pic: [{ cols: ['340', '× 26'] }],
      steps: ['Break 26 into 20 + 6.', '340 × 6 = 2,040.', '340 × 20 = 6,800.', '2,040 + 6,800 = 8,840, so 340 × 26 = 8,840.'] }],
    g5_4: [{ gens: [0, 1], q: '2,749 ÷ 6: the remainder is ?', a: '1', pic: [{ cols: ['6 × 400 = 2,400', '6 × 50 = 300', '6 × 8 = 48'] }],
      steps: ['Take away groups of 6 that are easy to find: 6 × 400 = 2,400 leaves 349.', '6 × 50 = 300 leaves 49.', '6 × 8 = 48 leaves 1.', '2,749 ÷ 6 = 458 with 1 left over: the remainder is 1.'] }],
    g5_5: [{ gens: [0, 1], q: '1,000 ÷ 30: the remainder is ?', a: '10', pic: [{ cols: ['30 × 30 = 900', '30 × 3 = 90'] }],
      steps: ['Estimate with tens: 30 × 30 = 900, leaving 100.', '30 × 3 = 90, leaving 10.', '10 is less than 30, so stop. 30 + 3 = 33 groups.', '1,000 ÷ 30 = 33 with 10 left over: the remainder is 10.'] }],
    g5_6: [{ gens: [0], q: '0.7 × 0.4 = ?', a: '0.28', pic: [{ cols: ['7 × 4 = 28', 'tenths × tenths = hundredths'] }],
      steps: ['Multiply as if there were no decimal points: 7 × 4 = 28.', 'Tenths × tenths gives hundredths.', 'So the answer has two decimal places.', '0.7 × 0.4 = 0.28.'] }],
    g5_7: [{ gens: [0], q: '3 ÷ 0.5 = ?', a: '6', pic: [{ frac: [2, 1] }],
      steps: ['3 ÷ 0.5 asks: how many halves are in 3?', 'Each whole has 2 halves.', '3 wholes have 3 × 2 halves.', '3 ÷ 0.5 = 6.'] }],
    g5_8: [{ gens: [0, 3], q: '5 + 24 ÷ 4 = ?', a: '11', pic: [{ cols: ['5 + 24 ÷ 4', '5 + 6'] }],
      steps: ['Order of operations: multiply and divide before you add and subtract.', 'Divide first: 24 ÷ 4 = 6.', 'Then add: 5 + 6.', '5 + 24 ÷ 4 = 11.'] }],
    g5_10: [
      { gens: [0, 2, 3], q: '2 1/3 + 1 1/2 = ?', a: '3 5/6', pic: [{ frac: [6, 2] }, '+', { frac: [6, 3] }],
        steps: ['Add the whole numbers: 2 + 1 = 3.', 'Add the fractions with a common denominator: 1/3 = 2/6 and 1/2 = 3/6.', '2/6 + 3/6 = 5/6.', '2 1/3 + 1 1/2 = 3 5/6.'] },
      { gens: [1], q: '4 1/4 − 1 2/3 = ?', a: '2 7/12', pic: [{ frac: [12, 3] }],
        steps: ['Use twelfths: 1/4 = 3/12 and 2/3 = 8/12. So 4 3/12 − 1 8/12.', '3/12 is less than 8/12: rename 4 3/12 as 3 15/12.', '3 15/12 − 1 8/12: wholes 3 − 1 = 2, twelfths 15 − 8 = 7.', '4 1/4 − 1 2/3 = 2 7/12.'] }],
    g5_11: [
      { gens: [0, 2], q: '6 × 2/3 = ?', a: '4', pic: [{ frac: [3, 2] }],
        steps: ['6 × 2/3 is 6 groups of 2 thirds.', '6 × 2 = 12 thirds.', '12 thirds = 12 ÷ 3 wholes.', '6 × 2/3 = 4.'] },
      { gens: [1], q: '4 ÷ 1/3 = ?', a: '12', pic: [{ frac: [3, 3] }],
        steps: ['4 ÷ 1/3 asks: how many thirds are in 4?', 'Each whole has 3 thirds.', '4 wholes have 4 × 3 thirds.', '4 ÷ 1/3 = 12.'] }],
    g5_12: [{ gens: [0, 1, 2], q: 'A box has a base of 3 by 4 cubes and 5 layers. How many cubes fit? ?', a: '60', pic: [{ arr: [3, 4] }],
      steps: ['One layer is 3 rows of 4 cubes: 3 × 4 = 12.', 'There are 5 layers.', '12 × 5 = 60.', 'Volume = 60 cubic units.'] }],
    g5_13: [{ gens: [0], q: '7,000 meters = ? kilometers', a: '7', pic: [{ cols: ['1,000 m = 1 km'] }],
      steps: ['1,000 meters make 1 kilometer.', 'A smaller unit to a bigger unit: divide.', '7,000 ÷ 1,000 = 7.', '7,000 meters = 7 kilometers.'] }],
    k6: [{ gens: [0, 1], q: '3 + 2 = ?', a: '5', pic: [{ objs: ['🍎', 3] }, '+', { objs: ['🍎', 2] }], draw: [{ bar: ['?', 3, 2] }],
      steps: ['Show 3. Then show 2 more.', 'Put them together.', 'Count them all: 1, 2, 3, 4, 5.', '3 + 2 = 5.'] }],
    k7: [{ gens: [0, 1], q: `6 ${MINUS} 2 = ?`, a: '4', pic: [{ objs: ['🔴', 6, 2] }], draw: [{ bar: [6, 2, '?'] }],
      steps: ['Start with 6.', 'Take away 2. Cross them out.', 'Count the ones that are left: 1, 2, 3, 4.', `6 ${MINUS} 2 = 4.`] }],
    g1_6: [{ gens: [1, 6], q: `13 ${MINUS} 5 = ?`, a: '8', pic: [{ objs: ['🔴', 13, 5] }], draw: [{ bar: [13, 5, '?'] }],
      steps: ['Think addition: 5 + ? = 13.', '5 + 5 = 10. 3 more makes 13.', 'So 5 + 8 = 13.', `That means 13 ${MINUS} 5 = 8.`] }],
    g2_7: [{ gens: [2], q: `74 ${MINUS} 31 = ?`, a: '43', pic: [{ blocks: [74] }], draw: [{ open: [74, 30, 1], back: true }],
      steps: ['Break 31 into 3 tens and 1 one.', `Take away the tens: 74 ${MINUS} 30 = 44.`, `Take away the ones: 44 ${MINUS} 1 = 43.`, `74 ${MINUS} 31 = 43.`] }],
    g3_4: [{ gens: [1], q: '3 + 3 + 3 + 3 = ?', a: '12', pic: [{ arr: [4, 3] }], draw: [{ open: [0, 3, 3, 3, 3] }],
      steps: ['There are 4 threes. That is 4 rows of 3, or 4 × 3.', 'Skip count by 3s: 3, 6, 9, 12.', '3 + 3 + 3 + 3 = 4 × 3 = 12.'] }],
    g4_5: [{ gens: [0, 1], q: '156 ÷ 6 = ?', a: '26', pic: [{ blocks: [156] }], draw: [{ bar: [156, 120, 36] }],
      steps: ['Break 156 into parts that are easy to share by 6: 120 + 36.', '120 ÷ 6 = 20.', '36 ÷ 6 = 6.', '20 + 6 = 26, so 156 ÷ 6 = 26.', 'Check: 6 × 26 = 156. ✔'] }],
    g4_9: [
      { gens: [0], q: '2/8 + 3/8 = ?', a: '5/8', pic: [{ frac: [8, 2] }, '+', { frac: [8, 3] }], draw: [{ frac: [8, 5] }],
        steps: ['Both fractions are eighths, so the parts are the same size.', 'Add the numerators (top numbers): 2 + 3 = 5.', 'Keep the denominator: the parts are still eighths.', '2/8 + 3/8 = 5/8.'] },
      { gens: [1], q: `7/10 ${MINUS} 4/10 = ?`, a: '3/10', pic: [{ frac: [10, 7] }], draw: [{ frac: [10, 7] }, '→', { frac: [10, 3] }],
        steps: ['Both fractions are tenths.', `Subtract the numerators: 7 ${MINUS} 4 = 3.`, 'Keep the denominator: tenths.', `7/10 ${MINUS} 4/10 = 3/10.`] }],
    g5_2: [
      { gens: [0, 2], q: '3.45 + 2.7 = ?', a: '6.15', pic: [{ cols: ['3.45', '+ 2.70'] }],
        steps: ['Line up the decimal points. Write 2.7 as 2.70 so both have hundredths.', 'Hundredths: 5 + 0 = 5.', 'Tenths: 4 + 7 = 11 tenths. Write 1 and regroup 10 tenths as 1 one.', 'Ones: 3 + 2 + 1 = 6.', '3.45 + 2.7 = 6.15.'] },
      { gens: [1, 3], q: `8.2 ${MINUS} 3.45 = ?`, a: '4.75', pic: [{ cols: ['8.20', `${MINUS} 3.45`] }],
        steps: ['Line up the decimal points. Write 8.2 as 8.20.', 'Hundredths: 0 is less than 5, so trade 1 tenth for 10 hundredths. 10 − 5 = 5.', `Tenths: 1 ${MINUS} 4? Trade 1 one for 10 tenths: 11 ${MINUS} 4 = 7.`, `Ones: 7 ${MINUS} 3 = 4.`, `8.2 ${MINUS} 3.45 = 4.75.`] }],
    g5_9: [
      { gens: [0, 2], q: '1/3 + 1/2 = ?', a: '5/6', pic: [{ frac: [3, 1] }, '+', { frac: [2, 1] }], draw: [{ frac: [6, 2] }, '+', { frac: [6, 3] }],
        steps: ['Thirds and halves are different sizes, so find a common denominator: 3 × 2 = 6.', 'Rename: 1/3 = 2/6 and 1/2 = 3/6.', 'Add the numerators: 2 + 3 = 5.', '1/3 + 1/2 = 5/6.'] },
      { gens: [1], q: `3/4 ${MINUS} 1/3 = ?`, a: '5/12', pic: [{ frac: [4, 3] }], draw: [{ frac: [12, 9] }],
        steps: ['Fourths and thirds are different sizes. A common denominator is 4 × 3 = 12.', 'Rename: 3/4 = 9/12 and 1/3 = 4/12.', `Subtract the numerators: 9 ${MINUS} 4 = 5.`, `3/4 ${MINUS} 1/3 = 5/12.`] }]
  };

  /* ---------- picture parts ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PARTS = {
    objs: ([em, n, cut]) => H.objs(em, n, 5, cut || 0),
    tf: ([a, b]) => H.tenFrame2(a, b),
    bar: ([w, p1, p2]) => H.barModel(w, [p1, p2]),
    cmp: ([big, small, d]) => H.barModel(null, null, { big, small, diff: d }),
    hop: ([lo, hi, from, to]) => { const j = [], d = to > from ? 1 : -1; for (let v = from; v !== to; v += d) j.push({ from: v, to: v + d }); return H.numLine(lo, hi, 1, hi - lo > 10 ? 5 : 1, { jumps: j, marks: [from] }); },
    open: (js, p) => H.openLine(js[0], js.slice(1), !!p.back),
    blocks: ns => `<div class="two">${ns.map(n => H.baseTen(Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10)).join('')}</div>`,
    frac: ([d, k]) => H.fraction(d, k, 'rect'),
    arr: ([r, c]) => H.array(r, c),
    cols: rows => `<div class="wk-cols" role="img" aria-label="${esc(rows.join(', '))}">${rows.map(r => `<div>${esc(r)}</div>`).join('')}</div>`
  };
  function part(p) {
    if (typeof p === 'string') return `<span class="wk-op" aria-hidden="true">${esc(p)}</span>`;
    const k = Object.keys(p).find(x => PARTS[x]);
    return k ? PARTS[k](p[k], p) : '';
  }
  const pics = list => list && list.length ? `<div class="wk-pics">${list.map(part).join('')}</div>` : '';

  /* ---------- generated examples ---------- */
  const plain = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  /* a staged hint is hp(pic, text): '<div class="hvis">…</div><p>…</p>' */
  const stPic = h => { const m = /^<div class="hvis">([\s\S]*)<\/div><p>/.exec(h || ''); return m ? m[1] : ''; };
  const stTxt = h => { const m = /<p>([\s\S]*)<\/p>$/.exec(h || ''); return m ? m[1] : plain(h); };
  /* the unknown in a hint is a lone "?" (never "How many?"); in a worked example it is the answer */
  const fillQ = (txt, a) => txt.replace(/(^|[\s(=+−×÷:])\?(?=[\s.,)]|$)/g, (m, pre) => `${pre}<b class="wk-ans">${esc(a)}</b>`);
  /* sentences of an explanation, without splitting decimals (0.5) or "a.m." */
  const sentences = e => String(e || '').split(/(?<=[.!])\s+(?=[A-Z0-9(<])/).map(s => s.trim()).filter(s => plain(s).length > 1);
  /* which stage is objects / drawing / number sentence (same labels as the 💡 hint: 3 stages = all three, 2 = drawing + numbers) */
  function stages(h) {
    h = h || [];
    if (h.length >= 3) return { obj: h[0], draw: h[1], num: h[2] };
    if (h.length === 2) return { draw: h[0], num: h[1] };
    return { num: h[0] };
  }
  function generated(q, sd) {
    if (!(q.gen >= 0) || !q.topic) return null;
    const avoid = new Set(q.fk || []);
    let ex = null;
    for (let k = 0; k < 40; k++) {
      const x = MP.makeOne(q.topic, q.gen, (sd + k * 7919) >>> 0, q.lv || 2, avoid);
      if (!x) return null;
      ex = x;
      if (x.a !== q.a && !(x.fk || []).some(f => avoid.has(f))) break;
    }
    const st = stages(ex.h), base = ex.ia ? ex.v : ex.v || '';
    const pick = (...xs) => xs.find(Boolean) || '';
    const picL = { 1: pick(stPic(st.obj), base, stPic(st.draw)), 2: pick(stPic(st.draw), stPic(st.obj), base), 3: '' };
    const say = { 1: st.obj || st.draw, 2: st.draw || st.obj, 3: st.num };
    const ans = ex.cv && ex.cv[ex.a] ? `${esc(ex.a)}<div class="wk-pics">${ex.cv[ex.a]}</div>` : `<b class="wk-ans">${esc(ex.a)}</b>${ex.u ? ' ' + esc(ex.u) : ''}`;
    const body = sentences(ex.e);
    const steps = l => {
      const lead = say[l] ? [fillQ(stTxt(say[l]), ex.a)] : [];
      const out = lead.concat(body).filter((s, i, a) => a.findIndex(x => plain(x) === plain(s)) === i);
      out.push(`So the answer is ${ans}.`);
      return out;
    };
    const prompt = ex.t.includes('{_}') ? ex.t.replace('{_}', '<span class="blank">?</span>') : ex.t;
    return { src: 'generated', q: prompt, choices: ex.c && !ex.cv ? ex.c : null, a: ex.a, pic: picL, steps: { 1: steps(1), 2: steps(2), 3: steps(3) }, say: ex.say || null, ex };
  }

  /* ---------- authored examples ---------- */
  function applies(w, q) {
    const g = !w.gens || w.gens.includes(q.gen), m = !w.match || new RegExp(w.match).test(plain(q.t));
    return g && m;
  }
  function authored(q) {
    const w = (WORKED[q.topic] || []).find(x => applies(x, q));
    if (!w) return null;
    /* never show the missed question itself */
    if (plain(w.q).replace(/\s/g, '') === plain(q.t).replace('{_}', '?').replace(/\s/g, '')) return null;
    const P = { 1: pics(w.pic || w.draw), 2: pics(w.draw || w.pic), 3: '' };
    const steps = w.steps.map(s => esc(s));
    return { src: 'authored', q: esc(w.q).replace(/(^|\s)\?(?=\s|$)/, '$1<span class="blank">?</span>'), choices: null, a: String(w.a), pic: P, steps: { 1: steps, 2: steps, 3: steps }, say: w.q };
  }

  /* the worked example for a missed question; level 1–3 decides the fading (see the top of the file) */
  const MODE = { 1: { name: 'objects', ic: '🧸', show: 'all' }, 2: { name: 'drawing', ic: '✏️', show: 'last' }, 3: { name: 'numbers', ic: '🔢', show: 'step' } };
  function build(q, sd, level) {
    if (!q || q.cl) return null;   /* contest questions have their own hint ladder with a full solution (MPA-27) */
    const l = MODE[level] ? level : (MODE[q.lv] ? q.lv : 2);
    const w = authored(q) || generated(q, sd || 1);
    if (!w) return null;
    return { src: w.src, q: w.q, choices: w.choices, a: w.a, pic: w.pic[l], steps: w.steps[l], mode: MODE[l].show, rep: MODE[l], level: l, say: w.say };
  }

  MP.WORKED = WORKED;
  MP.WK = { build, pics, part, PARTS, MODE, applies, sentences, fillQ };
  if (typeof module !== 'undefined') module.exports = MP.WK;
})(typeof window !== 'undefined' ? window : globalThis);
