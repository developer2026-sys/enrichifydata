#!/usr/bin/env python3
"""Adds the ™ mark across the site (attorney OK, Dec 21, 2026; ™ only, never ®).

Rule (owner decision): the first visible mention of the product on each page ("LEO by Enrichify", "LEO" or "Leo") gets ™, and every footer carries the trademark line.
Text inside <head>, <script>, <style>, <nav> menus and tag attributes is left alone. Safe to run again: pages that
already carry the mark are skipped. Run after scripts/build-legal.js.
"""
import pathlib, re, sys

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/enrichifydata')
TM = '\u2122'
LINE = f'LEO{TM} and LEO by Enrichify{TM} are trademarks of Enrichify LLC.'
SPLIT = re.compile(r'(<head\b.*?</head>|<script\b.*?</script>|<style\b.*?</style>|<nav\b.*?</nav>|<[^>]+>)', re.S | re.I)

def mark_first(html):
    """Mark the earliest visible mention, whether it reads "LEO by Enrichify" or just "LEO"."""
    parts = SPLIT.split(html)
    for i in range(0, len(parts), 2):  # even indexes are text between tags
        m = re.search(r'\b(?:LEO|Leo)\b(?: by Enrichify)?', parts[i])
        if m:
            if parts[i][m.end():m.end() + 1] != TM:
                parts[i] = parts[i][:m.end()] + TM + parts[i][m.end():]
            return ''.join(parts)
    return html

def footer(html):
    if LINE in html:
        return html
    for old in ('LEO by Enrichify is a product of Enrichify LLC.', '&copy; 2026 Enrichify LLC.'):
        j = html.rfind(old)
        if j >= 0 and html.rfind('<footer', 0, j) >= 0:
            return html[:j + len(old)] + ' ' + LINE + html[j + len(old):]
    return html

changed = []
for p in sorted(ROOT.rglob('*.html')):
    if any(x in p.parts for x in ('node_modules', '.git')):
        continue
    s = p.read_text(encoding='utf-8')
    t = footer(mark_first(s))
    if t != s:
        p.write_text(t, encoding='utf-8')
        changed.append(str(p.relative_to(ROOT)))
print('\n'.join(changed) or 'no changes')
