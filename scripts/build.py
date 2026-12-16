#!/usr/bin/env python3
"""Build MathPath for Netlify.

Produces, in ./dist:
  site/                         the deployable static site (what Netlify serves)
  mathpath-netlify-<version>.zip   the same files zipped with index.html at the zip root,
                                   ready for drag-and-drop at app.netlify.com

Only an explicit allowlist of files is shipped, so research books, scripts, docs and
dotfiles can never end up in the public site by accident.

The service worker cache name is stamped with the build version so returning visitors
get new code instead of the old cached app shell.

Usage:  python3 scripts/build.py [--version X] [--out DIR]   (default out: ./dist)
Needs only the Python 3 standard library.
"""
import argparse, datetime, os, re, shutil, subprocess, sys, zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

# Top-level files shipped to the site.
FILES = ['index.html', 'styles.css', 'app.js', 'errlog.js', 'curriculum.js', 'curriculum35.js',
         'qtypes.js', 'variety.js', 'interact.js', 'contest.js', 'notes.js', 'activities.js', 'dashboard.js', 'mockstats.js', 'habit.js', 'plan.js', 'speech.js', 'worked.js', 'play.js', 'lessons.js', 'backup.js', 'analytics.js', 'install.js', 'i18n.js', 'i18n_es.js', 'sw.js', 'manifest.webmanifest']
# Directories copied recursively (png only).
DIRS = {'icons': ('.png',)}
# Netlify config that must sit at the site root for drag-and-drop deploys.
EXTRA = {'netlify/_headers': '_headers'}
# Shipped only when present.
OPTIONAL = {'store/twa/assetlinks.json': '.well-known/assetlinks.json'}


def version():
    try:
        sha = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT,
                                      stderr=subprocess.DEVNULL, text=True).strip()
        dirty = subprocess.call(['git', 'diff', '--quiet', 'HEAD'], cwd=ROOT,
                                stderr=subprocess.DEVNULL) != 0
        stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d')
        return f'{stamp}-{sha}' + ('-dirty' if dirty else '')
    except Exception:
        return datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d-%H%M%S')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--version', help='override the version string (e.g. a tag name)')
    ap.add_argument('--out', default=os.path.join(ROOT, 'dist'), help='output directory (default: ./dist)')
    args = ap.parse_args()
    ver = re.sub(r'[^A-Za-z0-9._-]', '-', args.version or version())
    DIST = os.path.abspath(args.out)
    SITE = os.path.join(DIST, 'site')

    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(SITE)

    # 1. copy allowlisted files
    for f in FILES:
        src = os.path.join(ROOT, f)
        if not os.path.isfile(src):
            sys.exit(f'build: missing required file {f}')
        shutil.copy2(src, os.path.join(SITE, f))
    for d, exts in DIRS.items():
        for name in sorted(os.listdir(os.path.join(ROOT, d))):
            if name.lower().endswith(exts):
                os.makedirs(os.path.join(SITE, d), exist_ok=True)
                shutil.copy2(os.path.join(ROOT, d, name), os.path.join(SITE, d, name))
    for src, dst in EXTRA.items():
        shutil.copy2(os.path.join(ROOT, src), os.path.join(SITE, dst))
    # MPA-36: Google Play (Trusted Web Activity) needs Digital Asset Links at /.well-known/assetlinks.json. It holds the app's
    # signing-key fingerprint, so it is shipped only once the owner has made it (see docs/store-distribution.md).
    for src, dst in OPTIONAL.items():
        if os.path.isfile(os.path.join(ROOT, src)):
            os.makedirs(os.path.dirname(os.path.join(SITE, dst)), exist_ok=True)
            shutil.copy2(os.path.join(ROOT, src), os.path.join(SITE, dst))

    # 2. stamp the service-worker cache name
    sw = os.path.join(SITE, 'sw.js')
    text = open(sw, encoding='utf-8').read()
    text, n = re.subn(r"const CACHE = 'mathpath-[^']*';", f"const CACHE = 'mathpath-{ver}';", text)
    if n != 1:
        sys.exit("build: could not find `const CACHE = 'mathpath-...';` in sw.js")
    open(sw, 'w', encoding='utf-8').write(text)

    # 2b. stamp the version that problem reports show (errlog.js, MPA-31)
    el = os.path.join(SITE, 'errlog.js')
    text2, n = re.subn(r"const VERSION = 'dev';", f"const VERSION = '{ver}';", open(el, encoding='utf-8').read())
    if n != 1:
        sys.exit("build: could not find `const VERSION = 'dev';` in errlog.js")
    open(el, 'w', encoding='utf-8').write(text2)

    # 3. every file the service worker precaches must exist in the site
    assets = re.search(r'const ASSETS = \[(.*?)\];', text, re.S).group(1)
    for a in re.findall(r"'\./([^']+)'", assets):
        if not os.path.exists(os.path.join(SITE, a)):
            sys.exit(f'build: sw.js precaches ./{a} but it is not in the site')

    # 4. zip (index.html at the root; fixed timestamps so identical input = identical zip)
    zpath = os.path.join(DIST, f'mathpath-netlify-{ver}.zip')
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        for base, _, names in os.walk(SITE):
            for name in sorted(names):
                full = os.path.join(base, name)
                rel = os.path.relpath(full, SITE).replace(os.sep, '/')
                info = zipfile.ZipInfo(rel, date_time=(2020, 1, 1, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o644 << 16
                z.writestr(info, open(full, 'rb').read())

    print(f'version  {ver}')
    print(f'site     {os.path.relpath(SITE)}/')
    print(f'zip      {os.path.relpath(zpath)}  ({os.path.getsize(zpath) // 1024} KB)')


if __name__ == '__main__':
    main()
