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
`curriculum.js` (see the comment there). Medium is unchanged. Practice rounds de-duplicate by `factKeys()`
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

## Tests

```sh
node scripts/unit_test.js               # pure helpers: daily goal/streak, quiet hours, contest skills map (no browser)
npm i --no-save playwright && npx playwright install chromium
node scripts/ui_test.js                 # every topic × Easy/Medium/Hard through the real UI (about 10 minutes)
node scripts/ui_test.js --grade 2       # one grade; also --topics g2_8,g3_9, --levels 1,3, --quiet
```

The browser test (MPA-31) plays a full practice round per topic and level in headless Chromium: it checks each question renders
without broken text, multiple-choice questions have no duplicate choices and include the answer, keypad answers can be typed, the
right answer is accepted (one question per round is first answered wrong), and the round ends on the results card. It also plays a
mini mock per contest grade (all right must give full marks), renders a worksheet per topic (answer key matches), and opens the
grown-up PIN and dashboard. Any JavaScript or console error fails it. CI runs it as the `ui-test` job, one shard per grade, next to
`content-audit`; the Netlify deploy on `main` now waits for both.

## Notes

- `research/` holds copyrighted reference books and is git-ignored; only `research/standards-map/` is tracked.
- Regenerate the standards coverage map with `python3 research/standards-map/build_standards_map.py` (needs the books locally). Every K–5 standard in the books is now claimed by at least one topic (0 gaps, MPA-50); when adding a generator for a
  new standard, add it to the topic's `std` field and re-run the script.
