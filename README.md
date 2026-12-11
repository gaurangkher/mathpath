# MathPath

Interactive K–5 math practice and printable worksheets (static site, no build tooling needed to run).
Open `index.html` through any local web server, e.g. `npm start` (or `python3 -m http.server`), then visit http://localhost:8000.
The app is plain ES modules: no bundler, no npm packages to run it. Tests need Node 22+.

## Project structure

```
index.html              page shell; loads src/main.js as an ES module (no build step needed to run)
sw.js                   service worker (cache-first; scripts/build.py stamps the version and the precache list)
manifest.webmanifest    web app manifest            icons/   app icons and store screenshots
styles/                 CSS, one file per area, linked from index.html in cascade order (a11y.css last: it overrides)
src/
  main.js               start-up: load the store, attach listeners, draw the first screen
  content/              WHAT is practised: question generators and data (no DOM, runs in Node)
    engine/             seeded random numbers and levels, question objects, misconceptions, staged hints, set builders
    visuals/            question pictures (SVG/HTML string builders) for questions, worked examples and lessons
    k2/                 the K–2 pack: generators, word problems, strategies, topic map
    packs/              more content packs: grades35, activity-types, level-variety, hands-on, contest
    registry.js         T (topics) and GRADES, which packs add to
    index.js            installs every pack in order and re-exports the content API
    worked.js lessons.js notes.js activities.js     worked examples, short lessons, grown-up notes, home activities
  core/                 pure rules over learner data (no DOM, runs in Node): habit, mockstats, dashboard, plan, backup,
                        analytics, install, play, speech-text
  state/store.js        the persisted store (localStorage), migration, save errors, restore and wipe
  features/             app logic: sessions and actions over the store (no DOM, no HTML; runs in Node with a memory store)
                        practice (the question engine), placement, play-modes, mock, review, misconceptions, garden, goals,
                        contest-plan, worksheet, gate, backup, install, lesson-player, reports, learner, settings, usage, voice
  platform/             thin adapters for browser APIs: storage, speech, notifications, files, device checks
  ui/                   rendering and interaction only
    views/              one module per screen (grownups/ holds the Grown-ups page cards)
    components/         HTML pieces shared by screens (stars, choices and keypad, result cards, formats)
    widgets/hands-on.js the drag / number-line / blocks widget
    router.js events.js routes → screens; data-act buttons and form controls → feature calls
    dom.js effects.js test-hooks.js
tests/unit/             node:test unit tests            tests/e2e/   Playwright browser tests (UI, accessibility, offline)
scripts/                build.py (Netlify zip), content_audit.js
```

Dependencies only point down: `ui → features → state / core / content / platform`. Features never draw and views never decide:
a view calls a feature (`startQuiz`, `answer`, `gradeMock`, `setPin` …) and draws what it returns. Content and core never touch the
DOM or the store, which is why they (and the features, with `memoryStorage()`) are tested in plain Node.

Extending it:

- **New questions for an existing topic**: add a generator to the topic's pack and append it to the topic in that pack's `install()`.
- **A new content pack** (a grade, a contest, a question style): create `src/content/packs/<name>.js` exporting `install()` that
  pushes topics to `T` / grades to `GRADES` or extends existing topics, then add it to `PACKS` in `src/content/index.js`. The app,
  worksheets, the content audit and the tests all read the registry, so nothing else needs to know about it.
- **A new screen**: add `src/ui/views/<screen>.js`, a route in `src/ui/router.js`, and any buttons as `data-act` entries in
  `ACTIONS` in `src/ui/events.js`. Put the state and rules it needs in `src/features/` and test them in `tests/unit/`.
- **A new browser API**: wrap it in `src/platform/` so features stay testable.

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
`src/content/engine/random.js` (see the comment there). Medium is unchanged. Practice rounds de-duplicate by `factKeys()`
(the math, not the HTML), cap repeated answers at 2 per 10, and skip facts the learner saw in their last
~3 rounds of the topic (`profile.seen`).

Word problems (MPA-48): `gStory` in `src/content/k2/stories.js` covers the CCSS Table 1 situations (add to, take from, put together /
take apart, compare; result, change, start, total, addend and both-addends unknown; "more" and "fewer" wording) in short,
read-aloud sentences (`q.say`). Easy shows a bar model; Hard uses start-unknown, both-addends and compare problems whose keyword
points the wrong way (tagged `op-swap`). Two-step, place-value, money, 3-digit and count-on stories have their own generators.
Story generators are listed in `topic.w`; practice rounds reserve slots 2, 5 and 8 of each topic for them.

Staged hints (MPA-39): a question can carry `q.h = [objects, drawing, number sentence]`. On Easy the 💡 button shows one stage
per press and a wrong try reveals the next one; Medium and Hard have no hint button. Bare equations within 100 get hints
automatically (`autoHint`); stories and the fraction generators (g3_9, g4_8 and the topics that share them) build their own.
Stages show the unknown as “?”, never the answer. Questions without `q.h` fall back to the topic's Learn card.

Named strategies (MPA-46): `STRATS` in `src/content/k2/strategies.js` holds one Learn card per strategy (count on, add in any order, doubles,
near doubles, make a ten, three addends, think addition, subtract to make ten, hundred chart, open number line, break apart,
make a friendly number, count up). Topics list theirs in `topic.st` (shown under **Strategies** on the lesson page). Strategy
generators (`gS…`, tagged `SG`) set `q.st`, carry staged hints and misconception tags, and are listed in `topic.s`; practice
rounds reserve slots 3 and 8 of each topic for them, so G1 Topics 1, 5–7, 10–11, G2 Topics 2, 3, 6–9 and G3 Topics 2–3 have at least one strategy
question per round. Questions include fill-the-step (8 + 5 → 8 + _ = 10), number-line jumps (read the jumps → equation,
equation → missing jump), hundred-chart moves and “Which strategy did Mia use?” (at Hard: two children, two strategies).

Word problems Grades 3–5 (MPA-49): `src/content/packs/grades35.js` adds story generators for every G3–5 operations topic (`MP.OPS35`) plus
fractions, time intervals, money/decimals and measurement: add/sub to 1,000 and multi-digit, equal groups and sharing, two-step
problems with a letter for the unknown (3.OA.D.8), remainder interpretation (vans needed / full boxes / left over), like- and
unlike-denominator fraction stories, fraction × whole and fraction × fraction, decimal stories and multi-step unit conversions.
They reuse the K–2 engine (`W` tag, read-aloud `q.say`, misconception tags); Hard adds two-step problems (`q.sty = '2step'`).
The audit fails if an OPS35 topic has a round under 20% word problems, a grade 3–5 never shows two-step problems at Hard, G4/G5
have no remainder stories, or a strategy topic has a round without a strategy question.

Activity-style questions (MPA-40): `src/content/packs/activity-types.js` adds three question types modelled on the reasoning in the Common Core hands-on
activities, tagged `q.ty`: **match the model** (`model`: equation → picture, or at Hard picture → number sentence / expression),
**spot the mistake** (`mistake`: a child's worked solution with one wrong step; Medium sometimes has no mistake; Hard asks for the
right answer) and **show it two ways** (`twoWays`: another decomposition of a number; Hard asks which one does not work).
Picture choices extend the question format with `q.cv` (label → picture HTML; `q.c` holds the labels A–D, the answer key prints the
label) and work in practice, review and printed worksheets. Pilot topics (`MP.ACT_TOPICS`): K Topic 8, G1 Topic 1, G2 Topics 8–9,
G3 Topics 4 and 9, G5 Topic 9. Their generators are appended to the topic (so saved question-type numbers do not move) and listed
in `topic.a`; practice rounds keep slot 6 of each 10 for one. The audit fails (`no-activity`) if a pilot topic has a round without one.
Wrong picks are tagged with misconceptions (unequal parts, a + b for a × b, forgetting the regrouped ten, …).

Try it at home (MPA-41): `src/content/activities.js` holds one short hands-on activity per topic (materials, steps, one talk-about question,
easier/harder), written in our own words. It folds open at the bottom of the lesson page and prints as its own page after the
worksheet (worksheet maker option “Try it at home card”, on by default; `#/w?t=<topic>&home=1`). Pilot: one topic per grade from
the standards the coverage map marks as thin: K Topic 8, G1 Topic 12, G2 Topic 15, G3 Topic 14, G4 Topic 12, G5 Topic 12.

Level variety (MPA-22): `src/content/packs/level-variety.js` replaces the generators of ten small-pool topics (K Topics 12–13, G1 Topics 13, 15, 16,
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
at 20 minutes, first-try results per topic and level; at most 400 rounds). `src/core/dashboard.js` turns it into the weekly summary at the top
of the Grown-ups page: minutes practised (vs the week before), rounds and active days, first-try accuracy, topics by level, the top 3
strengths (80%+ right, 5+ questions in the last 4 weeks) and gaps (under 70%, with the most common mix-up), and one suggested next
step with a link. The Grown-ups area is behind a 4-digit PIN chosen on first visit (stored as a salted hash; unlocked for 15
minutes; “Forgot the PIN?” asks a two-digit multiplication before letting you choose a new one).

Read-aloud (MPA-23): `src/core/speech-text.js` reads each question and its choices with the best English voice on the device (natural/enhanced
and on-device voices first, so it also works offline) and turns maths into words (3/4 → “3 fourths”, − → “minus”, × → “times”,
&lt; → “is less than”, a trailing blank → “equals?”). Grown-ups choose when it reads automatically (default: Kindergarten and
Grade 1; or every grade; or only on the 🔊 button) and the speed. When reading is on, each choice has its own 🔊 button and short
feedback is spoken too.

Daily goal and streak (MPA-14): `src/core/habit.js`. A grown-up sets 1–3 short rounds a day (default 1) on the Grown-ups page; any finished
practice, review or mock round counts (from `profile.log`). Days the goal is met go into `profile.goal.met`. The streak counts goal days;
one missed day in a row is a rest (grace) day and keeps the streak, two in a row start a fresh one. Wording is always positive (no
"lost" or "broken"). Home shows today's goal with progress dots, the streak and a “Start a round” link (today's review, else the last
topic). Reminders are opt-in and per device (`store.remind`: time and quiet hours, default 19:30–07:30): a daily calendar event
(`.ics` download, no child's name in it) and an on-device notification at the reminder time while MathPath is open or installed, only
when the goal is not done and never in quiet hours. Push and email reminders need parent accounts and a server (MPA-37).

Contest skills map and trends (MPA-26): `src/core/mockstats.js`. Each handed-in mock adds an entry to `profile.mocks` (at most 60): per question
the skill (contest topic), point tier, right/blank and seconds on screen. The mock result screen shows accuracy and points missed per
skill and per point tier (not for MOEMS, which has one tier), three skills to practise next (most points missed over the last 5 mocks,
then skills that have not come up), and “Where the time went” (time per question against the time limit, the longest questions, quick
answers that missed, slowest skill), framed as planning, not speed. The contest page has a score trend chart (last 12 mocks, full and
mini) and the skills map over the last 5 mocks with time per question. Only mocks handed in after this update are included.

Contest plan (MPA-28): `src/core/plan.js`. On the Grown-ups page a grown-up picks the contest (Math Kangaroo, MOEMS or another one by name),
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

Hands-on questions (MPA-21): `src/content/packs/hands-on.js` (widget: `src/ui/widgets/hands-on.js`) adds four answer types that use the same levels, tries, stars, review list and
misconception feedback as every other question: **drag to order** (cards from least to greatest or greatest to least), **drag to sort**
(cards into two labelled boxes), **number-line placement** (tap the line or drag the marker; snaps to ticks) and **build a number**
(drag place-value blocks onto a mat or use + / −). Each works with touch, mouse and keyboard (arrow keys move the marker or a card;
1 / 2 / 0 send a card to a box or back; + / − buttons are ordinary buttons) and has screen-reader labels and a live region. A question
carries `q.ia` (see the file header); `q.v` is the print version, so worksheets show the number line, cards and boxes or a blank
place-value chart, and the answer key prints the answer. Build accepts any blocks that make the number unless the question asks for an
exact count ("Build 43 using exactly 3 tens"). Levels: Easy has more labels on the number line, fewer cards and the running total of
blocks; Hard has only the end labels, numbers made from the same digits to order (or greatest first), uneven sorts with a trickier rule and a trade in build.
Pilot topics (`MP.IA_TOPICS`): K Topics 5, 9 and 10, G1 Topics 8–9, G2 Topics 4, 10 and 15, G3 Topic 9, G4 Topics 7 and 12, G5 Topics 1 and 10.
Their generators are appended to the topic and listed in `topic.i`; question 6 of each practice round (slot 5 of each 10 in worksheets)
is a hands-on one. The audit fails (`no-hands-on`) if a pilot round has none or a hands-on answer key does not score as right; the unit
tests generate every type at every level, and the browser test plays each kind once with real keyboard and pointer input.

Contest hints and new problem families (MPA-27): every Contest Prep practice question has a three-step hint ladder on the 💡
button at every level: a **nudge**, then the **strategy** to use, then (after a warning) the **full solution**. Opening the full solution
before answering means the question does not count toward stars. A wrong try opens the next hint, never the solution. Mocks have no
hints. Each solution starts with the strategy it uses (`STRAT` in `src/content/packs/contest.js`: look for a pattern, draw a picture, make a list, make
a table, work backwards, guess and check, write a number sentence, solve a simpler problem, try each case, act it out), and lesson pages
list the strategies of their topic (`topic.cs`). Generators set `q.cl` (the ladder) and `q.sn` (strategy key); defaults per generator
are in `META`, and one problem can override them with `r.s` / `r.n`. New families, appended to the existing topics so saved question
types do not move: “who did it?” puzzles where exactly one child tells the truth or lies (`gCulprit`) and knights and knaves
(`gKnights`) in the logic topics; cryptarithms / letter sums (`gCrypt`) in the number-puzzle topics; paper folding (punched holes,
creases, cutting a folded strip, `gFold`) and counting triangles in a figure (`gTriCount`) in the shape topics; two-step word problems
(`gTwoStep`) in the algebra topics. All are original and re-solved a second way when `MP.debug` is on (brute force over every case or
every digit assignment, unfolding the paper point by point, column addition with carries, counting one at a time).

Worked examples (MPA-12): after a missed question (or one fixed on a later try) the feedback has a **📖 Show me how** button that opens
a worked example of the same question type with different numbers (`src/content/worked.js`). It fades with the level: Easy shows the objects
picture (counters, blocks, fraction strips) and every step; Medium shows the drawn model (bar model, number line) and leaves the last
step for the child (“Your turn”, then **Check my thinking**); Hard shows numbers only, one step at a time. Examples come from
`MP.WORKED` when the content team has written one for that topic and question type (plain data: question, answer, picture parts such
as `{ objs: ['🍎', 3] }`, `{ bar: ['?', 3, 2] }`, `{ frac: [8, 3] }`, and 2–6 steps; the format is documented at the top of
`src/content/worked.js`; authored so far for K Topics 6–7, G1 Topic 6, G2 Topic 7, G3 Topic 4, G4 Topics 5 and 9, G5 Topics 2 and 9). Every other
question type gets a generated example: a fresh question from the same generator, its staged hints (`q.h`) for the pictures and its
explanation (`q.e`) as the steps. Not shown in the placement check or for contest questions (they have the full-solution ladder). Uses
are counted per learner (`profile.wk`) and shown on the Grown-ups page. Number lines now appear in every grade: number-line placement
was added to K Topic 9 (0–20), G5 Topic 1 (thousandths) and G5 Topic 10 (mixed numbers), next to the existing G1–G4 ones.

Play modes (MPA-15, an experiment): **🎮 Play** on Home (`#/play`) and buttons on each lesson page. **📖 Story adventure**
(`#/s/<topic>?l=<level>`): five questions from the topic carry a short original story (`STORIES` in `src/core/play.js`: a fox chasing a kite, a
rocket to a moon garden, a turtle's treasure map); a right answer moves the hero on and a miss moves the story on too, more gently.
**⚡ Beat your own best** (`#/f/<set>?l=<level>`): ten bare facts from a fact set (`FACTS`: add/subtract within 10, facts to 20, tens,
multiplication, division), with no clock on screen; the score is first-try answers and the best per set and level is kept
(`profile.fbest`; a tie counts as a new best only when it was quicker). Both use the normal question engine, levels, tries, hints,
read-aloud and “Show me how”; neither changes stars, and misses go to the review list. Rounds are logged for the dashboard and the daily
goal (kinds `s` and `f`), and `profile.modes` counts starts and finishes per mode for the Grown-ups page (“Play modes (trial)”), so the
team can see which mode children choose and finish. The open question in the ticket (which mode 5–8 year olds prefer) still needs a
small moderated test with families.

Short lessons (MPA-20): `src/content/lessons.js` holds a 30–90 second illustrated, animated walkthrough for 20 topics (one to four per grade:
K Topics 1, 6, 7, 10; G1 Topics 3, 8, 10, 13; G2 Topics 4, 8, 9; G3 Topics 4, 7, 9, 14; G4 Topics 3, 8, 12; G5 Topics 9, 12). There is no
usage data yet, so these are the foundational topics of each grade rather than the "most used". **🎬 Watch the lesson** on the lesson
page opens `#/lesson/<topic>`: 4–8 scenes, each a picture whose parts pop in one after another and one short caption. Captions are always
on screen and are read aloud when read-aloud is on for the topic (or with the 🔊 button); the next scene starts when the voice finishes,
or after a time based on the caption's length. Back / Pause / Next buttons and ← / → keys; reduced motion turns the animation off. The
end screen links to practice. Views and finishes are counted per learner (`profile.lessons`) and the Grown-ups page lists every lesson so a
parent can replay one. Lessons are plain data (format at the top of `src/content/lessons.js`, reusing the worked-example picture parts plus clocks,
equal groups, unit-square and hundredths grids, a 0–1 fraction number line, an area model and unit-cube layers), original, and cached
with the app, so they work offline. The unit tests check every lesson's topic, scene count, length (30–90 s), picture text alternatives
and read-aloud text; the browser test opens every lesson and steps through it.

Back up and restore (MPA-32): progress lives only in this browser (localStorage). Home shows a one-time notice that progress is on this
device only, then a reminder 14 days after the last backup (or first use; "Later" snoozes it for 3 days). Grown-ups → **💾 Back up and
restore**: **Back up progress** downloads `mathpath-backup-<date>.json` (every learner's progress and the reported questions; not the PIN
or device settings), **Share a backup** where the browser can share files, and **Restore from backup** shows a preview (stars in the file,
on the device and after restoring, per learner) before a merge that never lowers or deletes anything (`src/core/backup.js`: higher stars and level
stars, joined logs, mocks, review items and goal days, higher garden and counters; a learner reset on this device after the backup was
made is left alone). Damaged, too large, too deep, newer-version and hostile files (`__proto__` keys, bad names) are refused. The page also
asks the browser for persistent storage and shows whether it was granted, and **Delete all MathPath data on this device** needs DELETE
typed. Saved data from before v2 is copied aside (`mathpath:v1:before-v2`) before its stars are cleared, data from a newer version is no
longer cleared, unreadable data is copied aside (`mathpath:v1:unreadable`) with a warning instead of being overwritten, and a banner says
when the browser is not saving (private window, full or blocked storage). Cloud sync is MPA-29 / MPA-37.

Accessibility (MPA-24): see `docs/accessibility-audit.md`. Every picture in a question has a text alternative (`S(w, h, inner, cls,
label)` in `src/content/visuals/pictures.js` renders `role="img"` + `aria-label`; only unlabelled, decorative pictures stay `aria-hidden`), colours meet
4.5 : 1, focus is always visible, and the **Aa** button opens Display options (text size, easy-read font, reduced motion, high
contrast; `store.a11y`, applied as `a11y-*` classes on `<html>`).

Install the app (MPA-36): `src/core/install.js` picks how this browser installs a web app (Chrome/Edge prompt, iPhone/iPad Share → Add to
Home Screen, Mac Safari File → Add to Dock, Android menu, or not possible in Firefox on a computer). `#/install` shows those steps,
with a one-tap button where the browser offers its prompt. Home shows a small install card after the first finished round ("Not
now" hides it for 14 days, "Don't show again" for good; `store.inst`), and the first launch from the home screen shows a welcome
card. On iPhone/iPad the installed app has its own storage, so both explain backing up in Safari and restoring in the app. Store
wrappers add `MathPathApp` to the user agent so the install card never shows inside them. The manifest has an `id`, shortcuts and
five screenshots (`icons/screen-*.png`). Store packaging (Google Play TWA, App Store via Capacitor), kids-category requirements and
the publishing steps are in `docs/store-distribution.md`; listing text in `store/listing.md`; templates in `store/twa/` and
`store/ios/`. `node tests/e2e/store_screenshots.js [--manifest]` makes the App Store and Google Play screenshot sets and the Play
feature graphic in `dist/store/` (and refreshes the manifest screenshots).

Usage counts (MPA-33): `src/core/analytics.js`. Off by default; a grown-up opts in on the Grown-ups page ("Help improve MathPath"). Weekly
counts only, on the device (`store.an`): rounds started/finished and left early (by question) per kind, level chosen, first rounds,
weekly active and returning learners, topics completed, accuracy by attempt number per level, time to 3★, install steps. No names,
free text or identifiers, and nothing is sent: the grown-up can view, download or copy the summary to share it by hand. The team
reviews shared files in `tools/analytics-dashboard.html` (serve the repo with `npm start` and open
http://localhost:8000/tools/analytics-dashboard.html; each file is checked by `AN.validate()` from `src/core/analytics.js`).
Event plan and privacy notes: `docs/analytics.md`.

## Tests

```sh
npm test                                  # unit tests (node:test, no browser, no packages): tests/unit/*.test.js
node --test tests/unit/practice.test.js   # one file
npm i --no-save playwright && npx playwright install chromium
node tests/e2e/ui_test.js                 # every topic × Easy/Medium/Hard through the real UI (about 10 minutes)
node tests/e2e/ui_test.js --grade 2       # one grade; also --topics g2_8,g3_9, --levels 1,3, --quiet
npm i --no-save axe-core
node tests/e2e/a11y_audit.js              # WCAG 2.2 AA audit: axe-core rules, picture text alternatives, keyboard, target size, display options
node tests/e2e/offline_test.js            # builds the site; offline after a first visit, no service worker + no other sites (store wrapper), manifest icons and screenshots
node tests/e2e/store_screenshots.js       # store screenshot sets and feature graphic in dist/store/ (--manifest also refreshes icons/screen-*.png)
```

Unit tests, one file per area: the pure rules in `src/core` (daily goal and streak, quiet hours, contest skills map, contest plan,
backup/restore merge, usage counts, install help, play modes), the content packs (hands-on questions, contest hint ladder and problem
families each re-solved a second way, worked examples, short lessons), and the app layer without a browser (`store.test.js`: loading,
migration, save failures, restore, delete everything; `practice.test.js`: a round from start to stars, adaptive levels, tries,
misconceptions, review list, hints; `features.test.js`: worksheet codes, PIN gate, garden, placement staircase, reports, contest plan
form, mock grading, learners, settings). App-layer tests run against an in-memory store (`tests/unit/fixtures.js`).

The browser test (MPA-31) plays a full practice round per topic and level in headless Chromium: it checks each question renders
without broken text, multiple-choice questions have no duplicate choices and include the answer, keypad answers can be typed, the
right answer is accepted (one question per round is first answered wrong), and the round ends on the results card. It also plays a
mini mock per contest grade (all right must give full marks), renders a worksheet per topic (answer key matches), and opens the
grown-up PIN and dashboard. It also opens “Show me how” after a missed question at each level in one topic per grade (MPA-12) and plays
the play page, a story adventure and a fact game (MPA-15). It opens every short lesson and steps through it (MPA-20), and backs up,
restores (with a lowered-stars file and a hostile file), deletes all data and reloads with unreadable saved data (MPA-32). Any JavaScript or console error fails it. CI runs it as the `ui-test` job, one shard per grade, next to
`content-audit`; the Netlify deploy on `main` now waits for both.

## Notes

- `research/` holds copyrighted reference books and is git-ignored; only `research/standards-map/` is tracked.
- Regenerate the standards coverage map with `python3 research/standards-map/build_standards_map.py` (needs the books locally). Every K–5 standard in the books is now claimed by at least one topic (0 gaps, MPA-50); when adding a generator for a
  new standard, add it to the topic's `std` field and re-run the script.
