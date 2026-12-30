// Runs after `astro build`:
// 1. Generates AI-native /llms.txt and per-platform /llms-{ios,android,macos}.txt
// 2. Generates platform root redirects (/nacre/{ios,android,macos}/ -> guides/)
// 3. Generates legacy iOS URL redirects (/nacre/api/* -> /nacre/ios/api/*) preserving #hash
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOCS_ROOT, PLATFORMS, getAllDocEntries, readDocSource } from '../lib/docs.mjs';

const DIST = fileURLToPath(new URL('../../dist', import.meta.url));
const ROOT = '/nacre/';
const SITE_ORIGIN = 'https://nacrejs.github.io';

function writeRedirect(file, to) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const target = JSON.stringify(to);
  fs.writeFileSync(
    file,
    `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="robots" content="noindex">
<link rel="canonical" href="${to}">
<title>Nacre</title>
<script>location.replace(${target} + location.hash)</script>
<meta http-equiv="refresh" content="0; url=${to}">
<p><a href="${to}">${to}</a></p>
</html>
`,
  );
}

// 0. Ensure /nacre/zh/ resolves cleanly on GitHub Pages (Astro build.format:'file' emits zh.html)
const zhHtml = path.join(DIST, 'zh.html');
if (fs.existsSync(zhHtml)) {
  fs.mkdirSync(path.join(DIST, 'zh'), { recursive: true });
  fs.copyFileSync(zhHtml, path.join(DIST, 'zh', 'index.html'));
}

// 1. Platform root redirects
for (const platform of PLATFORMS) {
  writeRedirect(path.join(DIST, platform, 'index.html'), `${ROOT}${platform}/guides/`);
  writeRedirect(path.join(DIST, platform, 'zh/index.html'), `${ROOT}${platform}/zh/guides/`);
}

// 2. Legacy iOS redirects (/nacre/api/x -> /nacre/ios/api/x, /nacre/zh/api/x -> /nacre/ios/zh/api/x)
function walkMd(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkMd(p, out);
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}

let redirectCount = 0;
for (const [src, prefix] of [['en/ios', ''], ['ios', 'zh/']]) {
  const base = path.join(DOCS_ROOT, src);
  for (const file of walkMd(base)) {
    const rel = path.relative(base, file).replace(/\\/g, '/').replace(/\.md$/, '');
    const isIndex = rel.endsWith('README');
    const clean = isIndex ? rel.slice(0, -'README'.length) : rel;
    const to = `${ROOT}ios/${prefix}${clean}${isIndex ? '' : '.html'}`;
    const outFile = path.join(DIST, prefix, isIndex ? `${clean}index.html` : `${clean}.html`);
    writeRedirect(outFile, to);
    redirectCount++;
  }
}

// 3. AI-native llms.txt index files (English canonical, concise & structured for coding agents)
const entries = getAllDocEntries().filter((e) => e.lang === 'en');
const rootLines = [
  '# Nacre',
  '',
  '> Node.js for servers, browsers for the web, Nacre for apps.',
  '> A JavaScript runtime for native iOS, Android, and macOS apps. Native APIs are exposed directly to JS through V8 with zero wrapper UI layer.',
  '',
  '## Platform Indexes',
  '',
  `- [iOS Documentation](${SITE_ORIGIN}${ROOT}llms-ios.txt): UIKit, Core Animation, Auto Layout, WebKit, and optional capability packages.`,
  `- [Android Documentation](${SITE_ORIGIN}${ROOT}llms-android.txt): Android View, LinearLayout, ConstraintLayout, RecyclerView, WebView, and system APIs.`,
  `- [macOS Documentation](${SITE_ORIGIN}${ROOT}llms-macos.txt): AppKit NSWindow, NSView, NSTableView, NSMenu, WKWebView, and native modules.`,
  '',
];
fs.writeFileSync(path.join(DIST, 'llms.txt'), rootLines.join('\n'));

for (const platform of PLATFORMS) {
  const list = entries.filter((e) => e.platform === platform);
  const guides = list.filter((e) => e.section === 'guides');
  const classes = list.filter((e) => e.isClassPage || e.rel === 'api/README');
  const lines = [
    `# Nacre ${platform === 'ios' ? 'iOS' : platform === 'android' ? 'Android' : 'macOS'} Documentation`,
    '',
    '## Guides',
    '',
  ];
  for (const g of guides) {
    const doc = readDocSource(g.file);
    const url = `${SITE_ORIGIN}${g.urlPath}${g.urlPath.endsWith('/') ? '' : '.html'}`;
    lines.push(`- [${doc.title}](${url})${doc.description ? `: ${doc.description}` : ''}`);
  }
  lines.push('', '## API Reference (Classes & Globals)', '');
  for (const c of classes) {
    const doc = readDocSource(c.file);
    const url = `${SITE_ORIGIN}${c.urlPath}${c.urlPath.endsWith('/') ? '' : '.html'}`;
    const nativeTag = doc.frontmatter.native ? ` (Native: \`${doc.frontmatter.native}\`)` : '';
    lines.push(`- [${doc.title}](${url})${nativeTag}`);
  }
  fs.writeFileSync(path.join(DIST, `llms-${platform}.txt`), lines.join('\n') + '\n');
}

console.log(`postbuild: wrote ${redirectCount} legacy redirects + llms.txt + per-platform llms indexes`);
