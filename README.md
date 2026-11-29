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
answer (MPA-45), and that K–2 operations topics have enough word problems (MPA-48, warning only). Needs only Node.js.
CI runs it as the `content-audit` job and fails the build on any ERROR; the report is on the workflow run's Summary page.

Level profiles: generators say what Easy / Medium / Hard mean with `L(e, m, h)`, `pair()` and `diff()` in
`curriculum.js` (see the comment there). Medium is unchanged. Practice rounds de-duplicate by `factKeys()`
(the math, not the HTML), cap repeated answers at 2 per 10, and skip facts the learner saw in their last
~3 rounds of the topic (`profile.seen`).

## Notes

- `research/` holds copyrighted reference books and is git-ignored; only `research/standards-map/` is tracked.
- Regenerate the standards coverage map with `python3 research/standards-map/build_standards_map.py` (needs the books locally). Every K–5 standard in the books is now claimed by at least one topic (0 gaps, MPA-50); when adding a generator for a
  new standard, add it to the topic's `std` field and re-run the script.
