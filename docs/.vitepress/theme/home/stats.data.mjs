// The numbers in the home page's stats bar are counted from the repository at build time, not
// written by hand.
// The English version matches the Chinese page for page (checked by check-translation.py), so
// counting the Chinese one is enough.
import fs from 'node:fs';
import path from 'node:path';

function walk(dir, depth, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, depth + 1, out);
    else if (e.name.endsWith('.md') && depth > 0) out.push(p);
  }
  return out;
}

// A class page's frontmatter says native: <ObjC class name>. The Web standard ones (URL, Blob,
// fetch…) and concept pages don't have this line and don't count as native classes
function isNativeClassPage(file) {
  const head = /^---\n([\s\S]*?)\n---/.exec(fs.readFileSync(file, 'utf8'));
  return head !== null && /^native:/m.test(head[1]);
}

// Capability packages: packages under packages/ whose manifest has capability; the example
// module (private) doesn't count
function capabilityPackages(packages) {
  return fs.readdirSync(packages, { withFileTypes: true }).filter((e) => {
    if (!e.isDirectory()) return false;
    const manifest = path.join(packages, e.name, 'nacre-ios.json');
    const pkg = path.join(packages, e.name, 'package.json');
    if (!fs.existsSync(manifest) || !fs.existsSync(pkg)) return false;
    return 'capability' in JSON.parse(fs.readFileSync(manifest, 'utf8')) &&
      JSON.parse(fs.readFileSync(pkg, 'utf8')).private !== true;
  }).length;
}

export default {
  // Only watch the docs directories: a change in the number of capability packages shows up only
  // after restarting the dev server (the build counts as usual)
  watch: ['ios/api/**/*.md', 'ios/guides/*.md', 'android/api/**/*.md', 'android/guides/*.md', 'macos/api/**/*.md', 'macos/guides/*.md'],
  load() {
    const src = globalThis.VITEPRESS_CONFIG?.srcDir ?? process.cwd();
    // The iOS, Android, and macOS docs together (docs/ios, docs/android, docs/macos)
    let classes = 0, members = 0, guides = 0;
    for (const platform of ['ios', 'android', 'macos']) {
      const api = path.join(src, platform, 'api');
      classes += fs.readdirSync(api).filter((f) => f.endsWith('.md'))
        .filter((f) => isNativeClassPage(path.join(api, f))).length;
      members += walk(api, 0, []).length;
      guides += fs.readdirSync(path.join(src, platform, 'guides')).filter((f) => f.endsWith('.md') && f !== 'README.md').length;
    }
    const capabilities = capabilityPackages(path.join(src, '..', 'packages'));
    return { classes, members, guides, capabilities };
  },
};
