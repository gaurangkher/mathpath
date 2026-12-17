# MathPath

Interactive K–5 math practice and printable worksheets (static site, no build tooling needed to run).
Open `index.html` through any local web server, e.g. `python3 -m http.server`, then visit http://localhost:8000.

## Build the Netlify zip

```sh
python3 scripts/build.py
```

Output in `dist/` (git-ignored):

- `site/` – the deployable site
- `mathpath-netlify-<version>.zip` – same files, `index.html` at the zip root

Then go to https://app.netlify.com/drop (or your site's **Deploys** tab) and drag the zip in.

Only an allowlist of files (see `scripts/build.py`) is shipped, and the service-worker cache name is stamped
with the build version so returning users pick up new releases.

### Build in GitHub

- Every push and pull request runs `.github/workflows/build.yml`; download the zip from the run's **Artifacts**.
- Push a tag like `v1.0.0` and the zip is also attached to a GitHub Release.

### Auto-deploy to Netlify on every push to `main`

The `deploy` job in the workflow uploads the built zip to your Netlify site after a successful build.
One-time setup:

1. In Netlify create the site (drag a first zip onto https://app.netlify.com/drop) and copy its **Site ID**
   (Site configuration → General → Site details).
2. Create a personal access token at https://app.netlify.com/user/applications.
3. In the GitHub repo: Settings → Secrets and variables → Actions → add `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID`.

Without the secrets the job logs a warning and skips. Use this **or** the Git-connected option below, not both.

### Let Netlify build from GitHub instead

Connect the repo in Netlify; `netlify.toml` already sets the build command and publish directory.

## Content audit

```sh
node scripts/content_audit.js            # table + issues in the terminal
node scripts/content_audit.js --md       # Markdown report
node scripts/content_audit.js --check    # exit 1 if any ERROR (used in CI)
node scripts/content_audit.js --grade 1  # one grade only; also --rounds N, --json FILE
```

Generates practice rounds for every topic at Easy, Medium and Hard and reports number size per level,
distinct questions, repeated answers, repeated facts within a round, and word-problem share. It checks
that Hard is harder than Medium (MPA-44: larger numbers, or for facts within 20 at least 60% that bridge ten;
topics with a `cap` from their standard, like K within 10, only need a higher median), that Grade 1 Hard facts
within 20 bridge ten at least 60% of the time, that no round repeats a fact or has 3+ questions with the same
answer (MPA-45), that every round of a K–2 operations topic or a G2 money/measurement topic is at least 25% word problems, and
that all 15 Common Core add/subtract problem types appear in Grades 1–2, with start-unknown and compare bigger/smaller-unknown
problems at Hard (MPA-48). Needs only Node.js.
CI runs it as the `content-audit` job and fails the build on any ERROR; the report is on the workflow run's Summary page.

Level profiles: generators say what Easy / Medium / Hard mean with `L(e, m, h)`, `pair()` and `diff()` in
`curriculum.js` (see the comment there), or give each level its own range with `rl([lo, hi], [lo, hi], [lo, hi])`; `band(lo, hi)` and
`lpick(list)` are for ranges and lists fixed by the topic. Every K–5 generator does this now; the old lean toward one end of a shared
range is left only in the contest generators, and the audit fails (`implicit-level`) if a K–5 one uses it. Medium is unchanged. Practice rounds de-duplicate by `factKeys()`
(the math, not the HTML), cap repeated answers at 2 per 10, and skip facts the learner saw in their last
~3 rounds of the topic (`profile.seen`).

Word problems (MPA-48): `gStory` in `curriculum.js` covers the CCSS Table 1 situations (add to, take from, put together /
take apart, compare; result, change, start, total, addend and both-addends unknown; "more" and "fewer" wording) in short,
read-aloud sentences (`q.say`). Easy shows a bar model; Hard uses start-unknown, both-addends and compare problems whose keyword
points the wrong way (tagged `op-swap`). Two-step, place-value, money, 3-digit and count-on stories have their own generators.
Story generators are listed in `topic.w`; practice rounds reserve slots 2, 5 and 8 of each topic for them.

Staged hints (MPA-39): a question can carry `q.h = [objects, drawing, number sentence]`. On Easy the 💡 button shows one stage
per press and a wrong try reveals the next one; Medium and Hard have no hint button. Bare equations within 100 get hints
automatically (`autoHint`); stories and the fraction generators (g3_9, g4_8 and the topics that share them) build their own.
Stages show the unknown as “?”, never the answer. Questions without `q.h` fall back to the topic's Learn card.

Named strategies (MPA-46): `STRATS` in `curriculum.js` holds one Learn card per strategy (count on, add in any order, doubles,
near doubles, make a ten, three addends, think addition, subtract to make ten, hundred chart, open number line, break apart,
make a friendly number, count up). Topics list theirs in `topic.st` (shown under **Strategies** on the lesson page). Strategy
generators (`gS…`, tagged `SG`) set `q.st`, carry staged hints and misconception tags, and are listed in `topic.s`; practice
rounds reserve slots 3 and 8 of each topic for them, so G1 Topics 1, 5–7, 10–11, G2 Topics 2, 3, 6–9 and G3 Topics 2–3 have at least one strategy
question per round. Questions include fill-the-step (8 + 5 → 8 + _ = 10), number-line jumps (read the jumps → equation,
equation → missing jump), hundred-chart moves and “Which strategy did Mia use?” (at Hard: two children, two strategies).

Word problems Grades 3–5 (MPA-49): `curriculum35.js` adds story generators for every G3–5 operations topic (`MP.OPS35`) plus
fractions, time intervals, money/decimals and measurement: add/sub to 1,000 and multi-digit, equal groups and sharing, two-step
problems with a letter for the unknown (3.OA.D.8), remainder interpretation (vans needed / full boxes / left over), like- and
unlike-denominator fraction stories, fraction × whole and fraction × fraction, decimal stories and multi-step unit conversions.
They reuse the K–2 engine (`W` tag, read-aloud `q.say`, misconception tags); Hard adds two-step problems (`q.sty = '2step'`).
The audit fails if an OPS35 topic has a round under 20% word problems, a grade 3–5 never shows two-step problems at Hard, G4/G5
have no remainder stories, or a strategy topic has a round without a strategy question.

Activity-style questions (MPA-40): `qtypes.js` adds three question types modelled on the reasoning in the Common Core hands-on
activities, tagged `q.ty`: **match the model** (`model`: equation → picture, or at Hard picture → number sentence / expression),
**spot the mistake** (`mistake`: a child's worked solution with one wrong step; Medium sometimes has no mistake; Hard asks for the
right answer) and **show it two ways** (`twoWays`: another decomposition of a number; Hard asks which one does not work).
Picture choices extend the question format with `q.cv` (label → picture HTML; `q.c` holds the labels A–D, the answer key prints the
label) and work in practice, review and printed worksheets. Pilot topics (`MP.ACT_TOPICS`): K Topic 8, G1 Topic 1, G2 Topics 8–9,
G3 Topics 4 and 9, G5 Topic 9. Their generators are appended to the topic (so saved question-type numbers do not move) and listed
in `topic.a`; practice rounds keep slot 6 of each 10 for one. The audit fails (`no-activity`) if a pilot topic has a round without one.
Wrong picks are tagged with misconceptions (unequal parts, a + b for a × b, forgetting the regrouped ten, …).

Try it at home (MPA-41): `activities.js` holds one short hands-on activity per topic (materials, steps, one talk-about question,
easier/harder), written in our own words. It folds open at the bottom of the lesson page and prints as its own page after the
worksheet (worksheet maker option “Try it at home card”, on by default; `#/w?t=<topic>&home=1`). Pilot: one topic per grade from
the standards the coverage map marks as thin: K Topic 8, G1 Topic 12, G2 Topic 15, G3 Topic 14, G4 Topic 12, G5 Topic 12.
After two roll-outs every K–5 topic has a card (94 cards: 46 for K–2, 48 for Grades 3–5).

Grown-up notes (MPA-42): `notes.js` holds, per topic, why the skill matters, common misconceptions with a “Try:” fix, and 2–3
talk-about-it questions, in our own words. They are hidden until a grown-up turns on “Show teacher/parent notes” on the Grown-ups
page, then fold open at the bottom of the lesson. Every K–5 topic has notes. The text is
inserted as HTML, so it must not contain `<`, `>` or `&`. `scripts/unit_test.js` checks the shape of every card and note and that
all K–5 topics have both, so a new topic needs a card and a note.

Level variety (MPA-22): `variety.js` replaces the generators of ten small-pool topics (K Topics 12–13, G1 Topics 13, 15, 16,
G2 Topics 12–14, G3 Topic 11, G5 Topic 15: shapes, clocks, money and fractions of shapes) with level-aware ones. Easy is the
textbook picture (upright shapes, o'clock times, sorted coins, 2–3 choices); Hard uses turned or stretched shapes (with right-angle
and equal-side marks so they stay unambiguous), "Which one is NOT…", near distractors, coins in a mixed-up order, fourths cut on
the diagonals and two-step versions (time half an hour later, how much more to make $1, how many triangles make the hexagon).
Hard-variant questions carry `q.x`. The audit's `level-split` check (topics in `MP.LEVEL_TOPICS`) fails if more than 20% of Hard
questions also appear at Easy, under 50% of Hard questions use a harder variant, or any Easy question does; these topics are
checked this way instead of by number size. Before the change Easy and Hard shared 41–100% of their questions in these topics;
now 0–2%.

Report a question (MPA-22): the 🚩 button on practice, review and placement questions saves a report on the device
(`store.reports`: topic, question type, level, question text, choices, answer, reason, optional note; nothing about the learner).
The Grown-ups page lists reports and copies them as text to send to the team. There is no server yet, so reports are not sent
automatically.

Placement check (MPA-11): `#/place` (offered on Home until taken or skipped with "I'll choose myself"). A staircase of 3-question
blocks from three strands of one grade, starting at Grade 2 (or the highest grade with stars): up after a pass, down after a miss,
a second block for a borderline grade at the boundary, and it stops once a firm pass sits right below a firm miss. That takes 6–15
questions. The result (start grade, 3 topics, plain-language reason) is saved in `profile.place`, shown on Home and Grown-ups,
and can be retaken. It never changes stars, review lists, mix-up counts or the garden.

Parent dashboard (MPA-16): every finished round (practice, review, mock) adds a small entry to `profile.log` (day, seconds capped
at 20 minutes, first-try results per topic and level; at most 400 rounds). `dashboard.js` turns it into the weekly summary at the top
of the Grown-ups page: minutes practised (vs the week before), rounds and active days, first-try accuracy, topics by level, the top 3
strengths (80%+ right, 5+ questions in the last 4 weeks) and gaps (under 70%, with the most common mix-up), and one suggested next
step with a link. The Grown-ups area is behind a 4-digit PIN chosen on first visit (stored as a salted hash; unlocked for 15
minutes; “Forgot the PIN?” asks a two-digit multiplication before letting you choose a new one).

Read-aloud (MPA-23): `speech.js` reads each question and its choices with the best English voice on the device (natural/enhanced
and on-device voices first, so it also works offline) and turns maths into words (3/4 → “3 fourths”, − → “minus”, × → “times”,
&lt; → “is less than”, a trailing blank → “equals?”). Grown-ups choose when it reads automatically (default: Kindergarten and
Grade 1; or every grade; or only on the 🔊 button) and the speed. When reading is on, each choice has its own 🔊 button and short
feedback is spoken too.

Daily goal and streak (MPA-14): `habit.js`. A grown-up sets 1–3 short rounds a day (default 1) on the Grown-ups page; any finished
practice, review or mock round counts (from `profile.log`). Days the goal is met go into `profile.goal.met`. The streak counts goal days;
one missed day in a row is a rest (grace) day and keeps the streak, two in a row start a fresh one. Wording is always positive (no
"lost" or "broken"). Home shows today's goal with progress dots, the streak and a “Start a round” link (today's review, else the last
topic). Reminders are opt-in and per device (`store.remind`: time and quiet hours, default 19:30–07:30): a daily calendar event
(`.ics` download, no child's name in it) and an on-device notification at the reminder time while MathPath is open or installed, only
when the goal is not done and never in quiet hours. Push and email reminders need parent accounts and a server (MPA-37).

Contest skills map and trends (MPA-26): `mockstats.js`. Each handed-in mock adds an entry to `profile.mocks` (at most 60): per question
the skill (contest topic), point tier, right/blank and seconds on screen. The mock result screen shows accuracy and points missed per
skill and per point tier (not for MOEMS, which has one tier), three skills to practise next (most points missed over the last 5 mocks,
then skills that have not come up), and “Where the time went” (time per question against the time limit, the longest questions, quick
answers that missed, slowest skill), framed as planning, not speed. The contest page has a score trend chart (last 12 mocks, full and
mini) and the skills map over the last 5 mocks with time per question. Only mocks handed in after this update are included.

Contest plan (MPA-28): `plan.js`. On the Grown-ups page a grown-up picks the contest (Math Kangaroo, MOEMS or another one by name),
the Contest Prep level to practise with, the contest date, and a weekday and time for mock sessions. Dates are never built in: the
form links to the official site and the plan can only be made after ticking "I checked this date on the official site". The plan
(`profile.cplan`) covers the weeks up to contest day (at most the last 16): two contest topics a week, weakest skills from recent
mocks first (MPA-26), then every other topic; a mini mock each week (the first one as a baseline), a full mock every third week and in
the two weeks before contest week, and in contest week a light review and a mini mock, never the day before. MOEMS plans use the
5-problem contest mock every week. Weeks are frozen when the plan is made; "Refresh this week and later" re-plans from the current
week with the latest mock results. Home shows the countdown, plan progress (topics count when practised that week, a mock when one
of that contest level was handed in that week), this week's steps with links, and "Mock day today!". Reminders: a calendar file with
one event per mock session (with an alert) plus the contest day as an all-day event that says to check the official site, and an
optional on-device notification on mock days at the session time (quiet hours from the daily-goal reminders apply). No child's name
goes into the calendar file.

Hands-on questions (MPA-21): `interact.js` adds four answer types that use the same levels, tries, stars, review list and
misconception feedback as every other question: **drag to order** (cards from least to greatest or greatest to least), **drag to sort**
(cards into two labelled boxes), **number-line placement** (tap the line or drag the marker; snaps to ticks) and **build a number**
(drag place-value blocks onto a mat or use + / −). Each works with touch, mouse and keyboard (arrow keys move the marker or a card;
1 / 2 / 0 send a card to a box or back; + / − buttons are ordinary buttons) and has screen-reader labels and a live region. A question
carries `q.ia` (see the file header); `q.v` is the print version, so worksheets show the number line, cards and boxes or a blank
place-value chart, and the answer key prints the answer. Build accepts any blocks that make the number unless the question asks for an
exact count ("Build 43 using exactly 3 tens"). Levels: Easy has more labels on the number line, fewer cards and the running total of
blocks; Hard has only the end labels, numbers made from the same digits to order (or greatest first), uneven sorts with a trickier rule and a trade in build.
The second wave adds 13 topics, each with a question type written for its own standard: ordering numbers to 10 (K Topic 4), partners of 10
(G1 Topic 3), the number line to 120 (G1 Topic 7), building a number from its expanded form, its name or more than 9 ones (G2 Topic 5), rounding
to a box (G3 Topic 1), even and odd products (G3 Topic 5), ordering fractions (G3 Topic 10), ordering multi-digit numbers (G4 Topic 1), comparing
to 1/2 (G4 Topic 8), ordering measurements in two units (G4 Topic 13, G5 Topic 13), acute or obtuse (G4 Topic 15) and multiplying as scaling
(G5 Topic 11). New mix-ups tracked: looking at the wrong digit when rounding, ignoring units, comparing only first digits, “one odd factor
makes an odd product”, judging the parts of an angle, and “multiplying always makes bigger”.
Build it (MPA-40): the fifth kind, `make`, puts **counters** or **fraction pieces** on a mat (drag, + / − buttons or keyboard) until they
make a target. Two colors of counters show two parts of a number (K Topic 8), counters on plates show equal groups (G3 Topic 4) and
sharing or grouping (G3 Topic 7), and fraction pieces on one-whole strips build a fraction (G3 Topic 9), a sum with the same denominator (G4
Topic 9) and a sum with unlike denominators using one size of piece (G5 Topic 9). Any pieces that make the target count, unless the question
sets a rule (3 × 4 is 3 plates of 4, not 4 plates of 3). Easy shows only what is needed and a running total for counters; Hard adds a rule, gives only
the total, or goes past 1 whole. Worksheets print empty boxes, plates or strips to draw on. New mix-ups tracked: swapping the number of
groups and the group size, putting the whole amount in every group, and adding tops without same-size pieces.
First topics (all 31 are in `MP.IA_TOPICS`): K Topics 5, 9 and 10, G1 Topics 8–9, G2 Topics 4, 10 and 15, G3 Topic 9, G4 Topics 7 and 12, G5 Topics 1 and 10.
Their generators are appended to the topic and listed in `topic.i`; question 6 of each practice round (slot 5 of each 10 in worksheets)
is a hands-on one. The audit fails (`no-hands-on`) if a pilot round has none or a hands-on answer key does not score as right; the unit
tests generate every type at every level, and the browser test plays each kind once with real keyboard and pointer input.

Contest mistakes and review (MPA-43, MPA-10): Contest Prep problems tag their typical wrong answers the same way as the grade
topics. A generator returns `m: [[wrongValue, id, message], …]`: counting the gaps instead of the posts (or pieces instead of cuts,
floors instead of flights), doing the steps forward when working backwards, halving when the parts are not equal, answering for the other
person, counting only the smallest squares or triangles, counting an overlap twice, giving the total instead of the average, stopping
after step 1, and more (ids in `MIS`, `curriculum.js`). `finish()` keeps up to 3 tagged values among the multiple-choice options, and
`tagMis()` puts them on `q.m`, so practice feedback, the mock-contest review and the Grown-ups "Common mix-ups" table name the mistake.
Mock contests now also put each wrongly answered problem type on the spaced-review list (blanks are not logged, since skipping is part of
contest strategy), and the result says those puzzles come back in Review.

Contest hints and new problem families (MPA-27): every Contest Prep practice question has a three-step hint ladder on the 💡
button at every level: a **nudge**, then the **strategy** to use, then (after a warning) the **full solution**. Opening the full solution
before answering means the question does not count toward stars. A wrong try opens the next hint, never the solution. Mocks have no
hints. Each solution starts with the strategy it uses (`STRAT` in `contest.js`: look for a pattern, draw a picture, make a list, make
a table, work backwards, guess and check, write a number sentence, solve a simpler problem, try each case, act it out), and lesson pages
list the strategies of their topic (`topic.cs`). Generators set `q.cl` (the ladder) and `q.sn` (strategy key); defaults per generator
are in `META`, and one problem can override them with `r.s` / `r.n`. New families, appended to the existing topics so saved question
types do not move: “who did it?” puzzles where exactly one child tells the truth or lies (`gCulprit`) and knights and knaves
(`gKnights`) in the logic topics; cryptarithms / letter sums (`gCrypt`) in the number-puzzle topics; paper folding (punched holes,
creases, cutting a folded strip, `gFold`) and counting triangles in a figure (`gTriCount`) in the shape topics; two-step word problems
(`gTwoStep`) in the algebra topics. All are original and re-solved a second way when `MP.debug` is on (brute force over every case or
every digit assignment, unfolding the paper point by point, column addition with carries, counting one at a time).

Worked examples (MPA-12): after a missed question (or one fixed on a later try) the feedback has a **📖 Show me how** button that opens
a worked example of the same question type with different numbers (`worked.js`). It fades with the level: Easy shows the objects
picture (counters, blocks, fraction strips) and every step; Medium shows the drawn model (bar model, number line) and leaves the last
step for the child (“Your turn”, then **Check my thinking**); Hard shows numbers only, one step at a time. Examples come from
`MP.WORKED` when the content team has written one for that topic and question type (plain data: question, answer, picture parts such
as `{ objs: ['🍎', 3] }`, `{ bar: ['?', 3, 2] }`, `{ frac: [8, 3] }`, and 2–6 steps; the format is documented at the top of
`worked.js`). Authored examples cover 51 topics in every grade (115 of the 448 K–5 question types), first the ones without staged
hints such as counting, 10 more / 10 less, place value, 3- and 5-digit regrouping, multiplication and division facts, area, perimeter,
elapsed time, multi-digit multiplication and division, decimals, mixed numbers, unit conversion and volume. Every other
question type gets a generated example: a fresh question from the same generator, its staged hints (`q.h`) for the pictures and its
explanation (`q.e`) as the steps. Not shown in the placement check or for contest questions (they have the full-solution ladder). Uses
are counted per learner (`profile.wk`) and shown on the Grown-ups page. Number lines now appear in every grade: number-line placement
was added to K Topic 9 (0–20), G5 Topic 1 (thousandths) and G5 Topic 10 (mixed numbers), next to the existing G1–G4 ones.

Play modes (MPA-15, an experiment): **🎮 Play** on Home (`#/play`) and buttons on each lesson page. **📖 Story adventure**
(`#/s/<topic>?l=<level>`): five questions from the topic carry a short original story (`STORIES` in `play.js`: a fox chasing a kite, a
rocket to a moon garden, a turtle's treasure map); a right answer moves the hero on and a miss moves the story on too, more gently.
**⚡ Beat your own best** (`#/f/<set>?l=<level>`): ten bare facts from a fact set (`FACTS`: add/subtract within 10, facts to 20, tens,
multiplication, division), with no clock on screen; the score is first-try answers and the best per set and level is kept
(`profile.fbest`; a tie counts as a new best only when it was quicker). Both use the normal question engine, levels, tries, hints,
read-aloud and “Show me how”; neither changes stars, and misses go to the review list. Rounds are logged for the dashboard and the daily
goal (kinds `s` and `f`), and `profile.modes` counts starts and finishes per mode for the Grown-ups page (“Play modes (trial)”), so the
team can see which mode children choose and finish. The open question in the ticket (which mode 5–8 year olds prefer) still needs a
small moderated test with families.

Short lessons (MPA-20): `lessons.js` holds a 30–90 second illustrated, animated walkthrough for 20 topics (one to four per grade:
K Topics 1, 6, 7, 10; G1 Topics 3, 8, 10, 13; G2 Topics 4, 8, 9; G3 Topics 4, 7, 9, 14; G4 Topics 3, 8, 12; G5 Topics 9, 12). There is no
usage data yet, so these are the foundational topics of each grade rather than the "most used". **🎬 Watch the lesson** on the lesson
page opens `#/lesson/<topic>`: 4–8 scenes, each a picture whose parts pop in one after another and one short caption. Captions are always
on screen and are read aloud when read-aloud is on for the topic (or with the 🔊 button); the next scene starts when the voice finishes,
or after a time based on the caption's length. Back / Pause / Next buttons and ← / → keys; reduced motion turns the animation off. The
end screen links to practice. Views and finishes are counted per learner (`profile.lessons`) and the Grown-ups page lists every lesson so a
parent can replay one. Lessons are plain data (format at the top of `lessons.js`, reusing the worked-example picture parts plus clocks,
equal groups, unit-square and hundredths grids, a 0–1 fraction number line, an area model and unit-cube layers), original, and cached
with the app, so they work offline. The unit tests check every lesson's topic, scene count, length (30–90 s), picture text alternatives
and read-aloud text; the browser test opens every lesson and steps through it.

Back up and restore (MPA-32): progress lives only in this browser (localStorage). Home shows a one-time notice that progress is on this
device only, then a reminder 14 days after the last backup (or first use; "Later" snoozes it for 3 days). Grown-ups → **💾 Back up and
restore**: **Back up progress** downloads `mathpath-backup-<date>.json` (every learner's progress and the reported questions; not the PIN
or device settings), **Share a backup** where the browser can share files, and **Restore from backup** shows a preview (stars in the file,
on the device and after restoring, per learner) before a merge that never lowers or deletes anything (`backup.js`: higher stars and level
stars, joined logs, mocks, review items and goal days, higher garden and counters; a learner reset on this device after the backup was
made is left alone). Damaged, too large, too deep, newer-version and hostile files (`__proto__` keys, bad names) are refused. The page also
asks the browser for persistent storage and shows whether it was granted, and **Delete all MathPath data on this device** needs DELETE
typed. Saved data from before v2 is copied aside (`mathpath:v1:before-v2`) before its stars are cleared, data from a newer version is no
longer cleared, unreadable data is copied aside (`mathpath:v1:unreadable`) with a warning instead of being overwritten, and a banner says
when the browser is not saving (private window, full or blocked storage). Cloud sync is MPA-29 / MPA-37.

Accessibility (MPA-24): see `docs/accessibility-audit.md`. Every picture in a question has a text alternative (`S(w, h, inner, cls,
label)` in `curriculum.js` renders `role="img"` + `aria-label`; only unlabelled, decorative pictures stay `aria-hidden`), colours meet
4.5 : 1, focus is always visible, and the **Aa** button opens Display options (text size, easy-read font, reduced motion, high
contrast; `store.a11y`, applied as `a11y-*` classes on `<html>`).

Install the app (MPA-36): `install.js` picks how this browser installs a web app (Chrome/Edge prompt, iPhone/iPad Share → Add to
Home Screen, Mac Safari File → Add to Dock, Android menu, or not possible in Firefox on a computer). `#/install` shows those steps,
with a one-tap button where the browser offers its prompt. Home shows a small install card after the first finished round ("Not
now" hides it for 14 days, "Don't show again" for good; `store.inst`), and the first launch from the home screen shows a welcome
card. On iPhone/iPad the installed app has its own storage, so both explain backing up in Safari and restoring in the app. Store
wrappers add `MathPathApp` to the user agent so the install card never shows inside them. The manifest has an `id`, shortcuts and
five screenshots (`icons/screen-*.png`). Store packaging (Google Play TWA, App Store via Capacitor), kids-category requirements and
the publishing steps are in `docs/store-distribution.md`; listing text in `store/listing.md`; templates in `store/twa/` and
`store/ios/`. `node scripts/store_screenshots.js [--manifest]` makes the App Store and Google Play screenshot sets and the Play
feature graphic in `dist/store/` (and refreshes the manifest screenshots).

Usage counts (MPA-33): `analytics.js`. Off by default; a grown-up opts in on the Grown-ups page ("Help improve MathPath"). Weekly
counts only, on the device (`store.an`): rounds started/finished and left early (by question) per kind, level chosen, first rounds,
weekly active and returning learners, topics completed, accuracy by attempt number per level, time to 3★, install steps. No names,
free text or identifiers, and nothing is sent: the grown-up can view, download or copy the summary to share it by hand. The team
reviews shared files in `tools/analytics-dashboard.html` (open the file in a browser; each file is checked by `MP.AN.validate()`).
Event plan and privacy notes: `docs/analytics.md`.

Problem log (MPA-31): `errlog.js`, loaded first. Uncaught errors, unhandled promise rejections and app files that did not load are kept on this
device (`mathpath:v1:errors`, at most 20, the same problem counted once) with the message, file and line, screen, build version, and browser family.
Learner names, quoted text, addresses, the time of day and the full user agent are left out, and nothing is sent: Grown-ups → **App
problems** lists them, and a grown-up can copy the list for the team or clear it. If the app cannot open at all, the page says so and offers
“Try again”.

Languages (MPA-25): `i18n.js` translates each screen as it is drawn from tables such as `i18n_es.js` (Spanish, US), so the app
and the question generators stay in English and answers, progress and worksheet codes never depend on the language. Each learner
has a language (Grown-ups → Settings, or the picker on "Who's learning today?"), and the Grown-ups pages can use their own. Text
the table cannot translate yet stays in English as a whole and is read aloud with an English voice; Spanish text is read with a
Spanish voice. Spanish is labelled beta until a native speaker has reviewed it; a version tag fails the release check until then.
`node scripts/i18n_audit.js` shows coverage per grade band and the most common missing text (CI fails below 85% of K–2 prompts).
Details, numbers per locale and the review steps: `docs/i18n.md`.

## Tests

```sh
node scripts/i18n_audit.js              # translated share per grade band and the most common untranslated text (--check, --release, --band G35)
node scripts/unit_test.js               # pure helpers: translation engine and Spanish read-aloud, daily goal/streak, quiet hours, contest skills map, contest plan, hands-on questions, worked examples, play modes, contest hint ladder, new families and misconception tags, backup/restore merge, short lessons (no browser)
npm i --no-save playwright && npx playwright install chromium
node scripts/ui_test.js                 # every topic × Easy/Medium/Hard through the real UI (about 10 minutes)
node scripts/ui_test.js --grade 2       # one grade; also --topics g2_8,g3_9, --levels 1,3, --quiet
npm i --no-save axe-core
node scripts/a11y_audit.js              # WCAG 2.2 AA audit: axe-core rules, picture text alternatives, keyboard, target size, display options
node scripts/offline_test.js            # builds the site; offline after a first visit, no service worker + no other sites (store wrapper), manifest icons and screenshots
node scripts/perf_test.js --check       # performance budget on a simulated low-end tablet (limits in scripts/perf_budget.json; --runs N, --md FILE, --json FILE)
node scripts/store_screenshots.js       # store screenshot sets and feature graphic in dist/store/ (--manifest also refreshes icons/screen-*.png)
```

The browser test (MPA-31) plays a full practice round per topic and level in headless Chromium: it checks each question renders
without broken text, multiple-choice questions have no duplicate choices and include the answer, keypad answers can be typed, the
right answer is accepted (one question per round is first answered wrong), and the round ends on the results card. It also plays a
mini mock per contest grade (all right must give full marks), renders a worksheet per topic (answer key matches), and opens the
grown-up PIN and dashboard. It also opens “Show me how” after a missed question at each level in one topic per grade (MPA-12) and plays
the play page, a story adventure and a fact game (MPA-15). It opens every short lesson and steps through it (MPA-20), and backs up,
restores (with a lowered-stars file and a hostile file), deletes all data and reloads with unreadable saved data (MPA-32). It plays a Kindergarten round with a Spanish learner (MPA-25). Any JavaScript or console error fails it. CI runs it as the `ui-test` job, one shard per grade, next to
`content-audit`; the Netlify deploy on `main` now waits for both.

Performance budget (MPA-31): `scripts/perf_test.js` builds the site and opens it in Chromium with a 6× slower CPU and a 1.6 Mbit/s, 150 ms
connection. It checks the download size, time to the first screen, the next visit offline, starting a round, the next question and
opening a worksheet against `scripts/perf_budget.json`; it is not in CI yet: `git apply docs/ci-perf-budget.patch`
adds the `perf-budget` job and makes the deploy wait for it. The contest
brute-force checks run in `scripts/unit_test.js` (it turns on `MP.debug`, so a contest generator solves its problem a second way; the six families
without a built-in check are solved again from the printed question). Still open
in MPA-31: a staging site.

## Notes

- `research/` holds copyrighted reference books and is git-ignored; only `research/standards-map/` is tracked.
- Regenerate the standards coverage map with `python3 research/standards-map/build_standards_map.py` (needs the books locally). Every K–5 standard in the books is now claimed by at least one topic (0 gaps, MPA-50); when adding a generator for a
  new standard, add it to the topic's `std` field and re-run the script.
