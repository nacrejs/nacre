#!/usr/bin/env python3
"""Check that the English docs line up with the Chinese originals.

usage: python3 docs/check-translation.py docs [Chinese file...]
  No files: checks every Chinese page under docs/ios, docs/android, and docs/macos.
  Files given (paths relative to docs/, for example ios/api/ui-button.md): checks only those.

Each Chinese page docs/X.md has an English page docs/en/X.md. Checks:
  1. The English page exists
  2. Headings (# to ####) match in count, level and order
  3. Same number of code blocks
  4. Identical frontmatter
  5. No Chinese characters in the prose (outside code blocks and inline code)
Prints each problem; prints ok when everything passes.
"""
import pathlib, re, sys

CJK = re.compile(r'[㐀-鿿　-〿＀-￯]')

def parts(text):
    fm = re.match(r'^---\n.*?\n---\n', text, re.S)
    front = fm.group(0) if fm else ''
    body = text[len(front):]
    blocks = re.findall(r'^```.*?^```', body, re.S | re.M)
    prose = re.sub(r'^```.*?^```', '', body, flags=re.S | re.M)
    heads = [len(m.group(1)) for m in re.finditer(r'^(#{1,4}) ', prose, re.M)]
    prose_no_code = re.sub(r'`[^`\n]*`', '', prose)
    # Chinese anchors in link targets don't count (they are replaced together when compiled)
    prose_no_code = re.sub(r'\]\([^)]*\)', ']()', prose_no_code)
    return front, heads, len(blocks), prose_no_code

def main():
    docs = pathlib.Path(sys.argv[1]).resolve()
    if len(sys.argv) > 2:
        files = [docs / f for f in sys.argv[2:]]
    else:
        files = sorted([f for d in ('ios', 'android', 'macos') for f in (docs / d).rglob('*.md')])
    bad = 0
    for zh in files:
        rel = zh.relative_to(docs)
        en = docs / 'en' / rel
        if not en.exists():
            print(f'missing English version: {rel}'); bad += 1; continue
        zf, zh_heads, zb, _ = parts(zh.read_text())
        ef, en_heads, eb, prose = parts(en.read_text())
        if zf != ef:
            print(f'frontmatter differs: {rel}'); bad += 1
        if zh_heads != en_heads:
            print(f'heading structure differs: {rel} (Chinese {len(zh_heads)}, English {len(en_heads)})'); bad += 1
        if zb != eb:
            print(f'code block count differs: {rel} (Chinese {zb}, English {eb})'); bad += 1
        for i, line in enumerate(prose.split('\n'), 1):
            if CJK.search(line):
                print(f'Chinese left in the prose: en/{rel}: {line.strip()[:60]}'); bad += 1
                break
    print('ok' if bad == 0 else f'{bad} problem(s)')
    sys.exit(1 if bad else 0)

main()
