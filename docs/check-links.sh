#!/usr/bin/env bash
# Checks relative links in docs/ and README.md: whether the files exist and the anchors match.
# Usage: bash docs/check-links.sh
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import re, pathlib, sys, unicodedata

def anchors(path):
    out = set()
    for line in pathlib.Path(path).read_text().split('\n'):
        m = re.match(r'^#{1,6} (.+?)\s*$', line)
        if not m: continue
        t = re.sub(r'`|\*\*|\*|\[|\]|\(.*?\)', '', m.group(1))
        a = re.sub(r'[^\w一-鿿\s-]', '', t).strip().lower().replace(' ', '-')
        out.add(a)
    return out

files = [p for p in pathlib.Path('.').rglob('*.md')
         if 'node_modules' not in p.parts
         and not str(p).startswith(('ios/build', 'ios/Vendor', 'android/Vendor', 'android/build', 'macos/build', 'macos/Vendor'))]
bad = []

def site(q):
    p = q.parts
    if q.as_posix() in ('docs/index.md', 'docs/en/index.md'): return 'home'
    if p[:2] == ('docs', 'en'): p = ('docs',) + p[2:]
    if p[:2] == ('docs', 'ios'): return 'ios'
    if p[:2] == ('docs', 'android'): return 'android'
    if p[:2] == ('docs', 'macos'): return 'macos'
    return None

for f in files:
    text = f.read_text()
    for m in re.finditer(r'\[[^\]]*\]\(([^)\s]+)\)', text):
        href = m.group(1)
        if href.startswith(('http://', 'https://', 'mailto:')): continue
        path, _, frag = href.partition('#')
        target = (f.parent / path).resolve() if path else f.resolve()
        if not target.exists():
            bad.append(f'{f}: file does not exist → {href}')
            continue
        if frag and frag not in anchors(target):
            bad.append(f'{f}: anchor not found → {href}')
        # The docs are three sites built separately: the home page (docs/index.md, docs/en/index.md),
        # iOS (docs/ios, docs/en/ios) and Android (docs/android, docs/en/android). A relative link
        # only works inside one site; a link to an unpublished page or to another site is broken
        # on the site
        rel = pathlib.Path(f)
        dst = target.relative_to(pathlib.Path('.').resolve())
        if site(rel) and target.suffix == '.md':
            if not site(dst):
                bad.append(f'{f}: links to a page that is not published on the site → {href}')
            elif site(dst) != site(rel):
                bad.append(f'{f}: links to a page on another site ({site(dst)}) → {href}')
if bad:
    print(f'Link check: {len(bad)} problem(s)\n')
    for b in bad: print('  ✗', b)
    sys.exit(1)
print(f'Link check: {len(files)} documents, every link resolves')
PY
