// Builds the docs: the home page, the iOS site, the Android site, and the macOS site, one after
// another, into .vitepress/dist/ (the home page at the root, the platform sites in ios/, android/,
// and macos/). Then writes the redirect pages:
//
// - ios/, android/, and macos/ have no page of their own at the root: it goes to the site's guides
// - the iOS pages used to be at /nacre/api/…, /nacre/guides/… (and /nacre/zh/…). Those addresses
//   are in published package READMEs and in bookmarks, so each one sends the reader to the same
//   page under /nacre/ios/, keeping the #anchor
//
// Usage: node build.mjs   (npm run build). NACRE_ORIGIN changes the address the sites link to each
// other with, for previewing the merged build locally.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const docs = dirname(fileURLToPath(import.meta.url));
const dist = join(docs, '.vitepress/dist');
const ROOT = '/nacre/';

for (const site of ['home', 'ios', 'android', 'macos']) {
  console.log(`\n== Building the ${site} site`);
  const r = spawnSync('npx', ['vitepress', 'build'], {
    cwd: docs,
    stdio: 'inherit',
    env: {
      ...process.env,
      NACRE_SITE: site,
      // A full site needs a large heap. A heap size already given in NODE_OPTIONS wins, for machines
      // with less memory
      NODE_OPTIONS: /--max-old-space-size/.test(process.env.NODE_OPTIONS ?? '')
        ? process.env.NODE_OPTIONS
        : [process.env.NODE_OPTIONS, '--max-old-space-size=6144'].filter(Boolean).join(' '),
    },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function redirect(file, to) {
  mkdirSync(dirname(file), { recursive: true });
  const target = JSON.stringify(to);
  writeFileSync(file, `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="robots" content="noindex">
<link rel="canonical" href="${to}">
<title>Nacre</title>
<script>location.replace(${target} + location.hash)</script>
<meta http-equiv="refresh" content="0; url=${to}">
<p><a href="${to}">${to}</a></p>
</html>
`);
}

function pages(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...pages(p));
    else if (name.endsWith('.md')) out.push(p);
  }
  return out;
}

// The root of each platform site goes to its guides
for (const site of ['ios', 'android', 'macos']) {
  redirect(join(dist, site, 'index.html'), `${ROOT}${site}/guides/`);
  redirect(join(dist, site, 'zh/index.html'), `${ROOT}${site}/zh/guides/`);
}

// The old iOS addresses. English: /nacre/api/x → /nacre/ios/api/x; Chinese: /nacre/zh/api/x →
// /nacre/ios/zh/api/x. A directory's README.md was its index page
let count = 0;
for (const [src, prefix] of [['en/ios', ''], ['ios', 'zh/']]) {
  for (const file of pages(join(docs, src))) {
    const rel = relative(join(docs, src), file).replace(/\.md$/, '');
    const isIndex = rel.endsWith('README');
    const path = isIndex ? rel.slice(0, -'README'.length) : rel;
    const to = `${ROOT}ios/${prefix}${path}${isIndex ? '' : '.html'}`;
    redirect(join(dist, prefix, isIndex ? `${path}index.html` : `${path}.html`), to);
    count++;
  }
}
console.log(`\nRedirects: ${count} old iOS addresses → ${ROOT}ios/, and the platform roots → their guides`);
