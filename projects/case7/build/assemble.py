#!/usr/bin/env python3
"""يقسم output/case-file.pdf لملفات التسليم. عدّل الثوابت (أرقام صفحات PDF، تبدأ من 1).
play = 1..LAST_PLAY | hints = HINT_PAGES | SOLUTION = SOLUTION_PAGES
play-with-cutouts-x2 = play + نسخة ثانية من CUT_PAGES مباشرة بعد الأصل (لكل صفحة قص)."""
import os, sys
from pypdf import PdfReader, PdfWriter

LAST_PLAY = 44
HINT_PAGES = [45, 46]
SOLUTION_PAGES = [47, 48, 49]
CUT_PAGES = []          # مثال: [20, 33]

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'output')

def write(name, idxs, r):
    w = PdfWriter()
    for i in idxs:
        w.add_page(r.pages[i - 1])
    p = os.path.join(OUT, name)
    with open(p, 'wb') as f:
        w.write(f)
    print(f'{name}: {len(idxs)} صفحة')

def main():
    r = PdfReader(os.path.join(OUT, 'case-file.pdf'))
    n = len(r.pages)
    last = min(LAST_PLAY, n)
    play = list(range(1, last + 1))
    bad = [p for p in HINT_PAGES + SOLUTION_PAGES + CUT_PAGES if p > n]
    if bad:
        print(f'تحذير: صفحات خارج المدى (الملف {n} صفحة): {bad}', file=sys.stderr)
    write('play.pdf', play, r)
    write('hints.pdf', [p for p in HINT_PAGES if p <= n], r)
    write('SOLUTION.pdf', [p for p in SOLUTION_PAGES if p <= n], r)
    x2 = []
    for p in play:
        x2.append(p)
        if p in CUT_PAGES:
            x2.append(p)   # نسخة ثانية مباشرة بعد الأصل
    write('play-with-cutouts-x2.pdf', x2, r)

if __name__ == '__main__':
    main()
