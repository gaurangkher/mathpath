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

## Notes

- `research/` holds copyrighted reference books and is git-ignored; only `research/standards-map/` is tracked.
- Regenerate the standards coverage map with `python3 research/standards-map/build_standards_map.py` (needs the books locally).
