import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

export const DOCS_ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const PLATFORMS = ['ios', 'android', 'macos'];

function walkMd(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkMd(p, out);
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}

// Returns every doc route across all 3 platforms × 2 languages.
// Route slug format (for Astro build.format: 'file'):
//   docs/en/ios/guides/README.md       -> 'ios/guides/index'
//   docs/en/ios/guides/views.md        -> 'ios/guides/views'
//   docs/ios/guides/README.md          -> 'ios/zh/guides/index'
//   docs/ios/api/ui-view/frame.md      -> 'ios/zh/api/ui-view/frame'
export function getAllDocEntries() {
  const entries = [];
  for (const platform of PLATFORMS) {
    for (const [lang, srcSub, urlPrefix] of [
      ['en', path.join('en', platform), platform],
      ['zh', platform, `${platform}/zh`],
    ]) {
      const baseDir = path.join(DOCS_ROOT, srcSub);
      for (const file of walkMd(baseDir)) {
        const rel = path.relative(baseDir, file).replace(/\\/g, '/').replace(/\.md$/, '');
        if (!rel.startsWith('guides/') && !rel.startsWith('api/')) continue;
        const isReadme = rel === 'guides/README' || rel === 'api/README' || rel.endsWith('/README');
        const slug = isReadme
          ? `${urlPrefix}/${rel.slice(0, -'README'.length)}index`
          : `${urlPrefix}/${rel}`;
        const urlPath = isReadme
          ? `/nacre/${urlPrefix}/${rel.slice(0, -'README'.length)}`
          : `/nacre/${urlPrefix}/${rel}`;
        const section = rel.startsWith('api/') ? 'api' : 'guides';
        const parts = rel.split('/');
        const isClassPage = section === 'api' && parts.length === 2 && !isReadme;
        const isMemberPage = section === 'api' && parts.length === 3;
        entries.push({
          slug,
          urlPath,
          file,
          platform,
          lang,
          section,
          rel,
          isClassPage,
          isMemberPage,
        });
      }
    }
  }
  return entries;
}

export function readDocSource(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = matter(raw);
  const h1Match = parsed.content.match(/^#\s+(.+)$/m);
  const title = h1Match ? h1Match[1].replace(/`/g, '').trim() : path.basename(file, '.md');
  // First non-heading, non-empty paragraph as meta description
  const lines = parsed.content.split('\n');
  let desc = '';
  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith('#') || t.startsWith('>') || t.startsWith('|') || t.startsWith('```') || t.startsWith('- ')) continue;
    desc = t.replace(/`|\*\*|\*|\[([^\]]+)\]\([^)]+\)/g, '$1').slice(0, 180);
    break;
  }
  return {
    frontmatter: parsed.data || {},
    content: parsed.content,
    raw,
    title,
    description: desc,
  };
}

// Compute live repository stats for the homepage (matches previous stats.data.mjs)
let statsCache = null;
export function getRepoStats() {
  if (statsCache) return statsCache;
  let classes = 0;
  let members = 0;
  let guides = 0;
  for (const platform of PLATFORMS) {
    const apiDir = path.join(DOCS_ROOT, platform, 'api');
    if (fs.existsSync(apiDir)) {
      for (const e of fs.readdirSync(apiDir, { withFileTypes: true })) {
        const p = path.join(apiDir, e.name);
        if (e.isDirectory()) {
          members += walkMd(p).length;
        } else if (e.name.endsWith('.md')) {
          const head = /^---\n([\s\S]*?)\n---/.exec(fs.readFileSync(p, 'utf8'));
          if (head && /^native:/m.test(head[1])) classes++;
        }
      }
    }
    const guidesDir = path.join(DOCS_ROOT, platform, 'guides');
    if (fs.existsSync(guidesDir)) {
      guides += fs.readdirSync(guidesDir).filter((f) => f.endsWith('.md') && f !== 'README.md').length;
    }
  }
  const packagesDir = path.join(DOCS_ROOT, '..', 'packages');
  let capabilities = 0;
  if (fs.existsSync(packagesDir)) {
    capabilities = fs.readdirSync(packagesDir, { withFileTypes: true }).filter((e) => {
      if (!e.isDirectory()) return false;
      const manifest = path.join(packagesDir, e.name, 'nacre-ios.json');
      const pkg = path.join(packagesDir, e.name, 'package.json');
      if (!fs.existsSync(manifest) || !fs.existsSync(pkg)) return false;
      return 'capability' in JSON.parse(fs.readFileSync(manifest, 'utf8')) &&
        JSON.parse(fs.readFileSync(pkg, 'utf8')).private !== true;
    }).length;
  }
  statsCache = { classes, members, guides, capabilities };
  return statsCache;
}
