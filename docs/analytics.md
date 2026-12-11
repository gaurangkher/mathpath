# Privacy-safe usage counts and learning outcomes (MPA-33)

## Principles

- **Opt-in, off by default.** A grown-up turns it on in Grown-ups → "Help improve MathPath". Turning it off deletes the counts;
  "Delete all MathPath data" deletes them too. They are not part of backup files.
- **Counts only, on the device.** `src/core/analytics.js` keeps weekly totals in `store.an` (the same localStorage entry as progress):
  no event log, no times of day, no names, no typed text, no answers, no device or learner identifier. The only strings in a
  summary are the app name, the kind, week dates and curriculum topic ids.
- **Nothing is sent.** This matches the MPA-30 privacy approval ("nothing is collected or stored remotely"). A grown-up can see
  the exact summary and download or copy it to share it with the team by hand. **Sending counts automatically would collect data
  remotely and needs the MPA-30 review to be revisited first** (and the store privacy labels in `store/listing.md` updated).
- **The team dashboard checks every file.** `tools/analytics-dashboard.html` reads shared summaries in the browser and passes each
  through `MP.AN.validate()`, which keeps only known counts (bounded, non-negative, Monday weeks, topic ids matching
  `[a-z0-9_]`) and drops anything else, so a hand-edited file cannot add free text.
- Small numbers: a summary covers one device (often one or two children). The dashboard only shows sums over all loaded files.
  Do not publish per-file numbers.

## Event plan

Per week (Monday to Sunday, the learner's local days), across all learners on the device:

| Field | Counted when | Answers |
|---|---|---|
| `st[k]`, `fin[k]` | a round starts / finishes; `k` = `p` practice, `r` review, `m` mock, `s` story, `f` fact game, `pl` placement | rounds per week, finish rate by kind |
| `quit[k][i]` | a round is left before the end (another screen, or the app closed); `i` = question 1–10 (10 = tenth or later) | drop-off points |
| `lv[l]` | a practice round starts at Easy (1), Medium (2) or Hard (3) | level chosen |
| `first` | a learner finishes their first round ever | first round completed |
| `act`, `ret` | a learner's first finished round of the week; `ret` if they also finished one the week before | weekly active and returning learners |
| `done[topic]` | a topic reaches 3★ for the first time | topic completion |
| `inst.ask/ok/app` | install page opened / installed from the prompt / first home-screen launch of the week per learner (MPA-36) | install funnel |

Learning outcomes:

| Field | Counted when | Answers |
|---|---|---|
| `oc[l][n] = [right, asked]` | a practice round finishes: first-try right answers, by starting level `l` and how many times the learner has now played the topic (`n` = 1–5, 6 = sixth or later) | accuracy change over repeated rounds on the same topic |
| `t3r[b]`, `t3d[b]` | a topic reaches 3★ for the first time: rounds it took (1, 2, 3, 4–5, 6–10, 11+) and days since the first round on the topic (same day, 1–3, 4–7, 8–14, 15–30, 31+) | time to 3★ |

The last 26 weeks are kept. Days since the first round use a new `prog[topic].d0` field (set from now on; topics first played
before this update count rounds but not days).

## Weekly review

1. Collect the `mathpath-usage-YYYY-MM-DD.json` files families chose to send.
2. Serve the repo (`npm start`), open http://localhost:8000/tools/analytics-dashboard.html (it loads `src/core/analytics.js` as an ES module, which browsers do not allow from a `file://` page) and drop the files in. "Load made-up
   sample data" shows the layout without real files; the page says clearly when sample data is shown.
3. Pick the weeks. The page shows devices and learners, rounds finished per week, weekly active and returning learners, finish
   rate per kind of round, the question where practice rounds are left, level mix, accuracy by attempt number per level, time to
   3★, the most completed topics and the install funnel. Every chart has a table view.
