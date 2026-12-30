import MarkdownIt from 'markdown-it';
import { createHighlighter } from 'shiki';
import { codeLight, codeDark } from './code-themes.mjs';

// Exact same heading-to-anchor rule as docs/check-links.sh so all internal #anchors match.
export function slugify(title) {
  return title
    .replace(/`|\*\*|\*|\[|\]|\(.*?\)/g, '')
    .replace(/[^\p{L}\p{N}_\s-]/gu, '')
    .trim()
    .toLowerCase()
    .replace(/ /g, '-');
}

const LANG_ALIASES = {
  js: 'javascript',
  ts: 'typescript',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  objc: 'objective-c',
  'objective-c': 'objective-c',
  kt: 'kotlin',
  yml: 'yaml',
  md: 'markdown',
  text: 'text',
  plaintext: 'text',
  txt: 'text',
};

let highlighterPromise = null;
function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: [codeLight, codeDark],
      langs: [
        'javascript',
        'typescript',
        'json',
        'bash',
        'swift',
        'kotlin',
        'java',
        'objective-c',
        'cpp',
        'c',
        'html',
        'css',
        'xml',
        'yaml',
        'markdown',
        'groovy',
        'diff',
      ],
    });
  }
  return highlighterPromise;
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function rewriteHref(href) {
  if (!href || /^[a-z]+:/i.test(href) || href.startsWith('#') || href.startsWith('/')) {
    return href;
  }
  const hashIdx = href.indexOf('#');
  const pathPart = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  const hashPart = hashIdx >= 0 ? href.slice(hashIdx) : '';
  if (!pathPart.endsWith('.md')) return href;
  if (pathPart === 'README.md') return `./${hashPart}`;
  if (pathPart.endsWith('/README.md')) {
    return `${pathPart.slice(0, -'README.md'.length)}${hashPart}`;
  }
  return `${pathPart.slice(0, -3)}.html${hashPart}`;
}

export async function renderMarkdown(rawMd) {
  const highlighter = await getHighlighter();
  const headings = [];
  const slugCounts = new Map();

  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: false,
    highlight(code, rawLang) {
      const displayLang = (rawLang || '').trim().split(/\s+/)[0].toLowerCase();
      const lang = LANG_ALIASES[displayLang] || displayLang || 'text';
      const loaded = highlighter.getLoadedLanguages();
      let highlighted;
      if (lang !== 'text' && loaded.includes(lang)) {
        highlighted = highlighter.codeToHtml(code, {
          lang,
          themes: { light: 'nacre-light', dark: 'nacre-dark' },
          defaultColor: false,
        });
      } else {
        highlighted = `<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`;
      }
      const badge = displayLang ? `<span class="code-lang">${escapeHtml(displayLang)}</span>` : '';
      return `<div class="code-wrap">${badge}<button type="button" class="code-copy" aria-label="Copy code">Copy</button>${highlighted}</div>`;
    },
  });

  // Rewrite relative .md and README.md links + assign deterministic heading slugs
  md.core.ruler.push('nacre_post', (state) => {
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.type === 'heading_open') {
        const level = Number(tok.tag.slice(1));
        const inline = tokens[i + 1];
        const text = inline ? inline.content : '';
        let slug = slugify(text);
        if (slug) {
          const prev = slugCounts.get(slug) || 0;
          slugCounts.set(slug, prev + 1);
          if (prev > 0) slug = `${slug}-${prev}`;
          tok.attrSet('id', slug);
          if (level === 2 || level === 3) {
            headings.push({
              level,
              text: text.replace(/`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim(),
              slug,
            });
          }
        }
      }
      if (tok.children) {
        for (const child of tok.children) {
          if (child.type === 'link_open') {
            const href = child.attrGet('href');
            if (href) {
              const next = rewriteHref(href);
              child.attrSet('href', next);
              if (/^https?:\/\//i.test(next)) {
                child.attrSet('target', '_blank');
                child.attrSet('rel', 'noopener noreferrer');
              }
            }
          }
        }
      }
    }
  });

  // Don't double-wrap <pre> since highlight() already emits .code-wrap
  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    const info = token.info ? md.utils.unescapeAll(token.info).trim() : '';
    return md.options.highlight(token.content, info, '');
  };

  const html = md.render(rawMd);
  return { html, headings };
}
