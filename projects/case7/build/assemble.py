#!/usr/bin/env python3
"""يقسم output/case-file.pdf لملفات التسليم. عدّل الثوابت (أرقام صفحات PDF، تبدأ من 1).
play = 1..LAST_PLAY | hints = HINT_PAGES | SOLUTION = SOLUTION_PAGES
play-with-cutouts-x2 = play + نسخة ثانية من CUT_PAGES مباشرة بعد الأصل (لكل صفحة قص)."""
import os, sys
from pypdf import PdfReader, PdfWriter

LAST_PLAY = 44
HINT_PAGES = [45]
SOLUTION_PAGES = [46, 47, 48]
CUT_PAGES = [40]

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
    c2p = os.path.join(OUT, 'copy2.pdf')
    c2 = PdfReader(c2p) if os.path.exists(c2p) else r
    w = PdfWriter()
    for p in play:
        w.add_page(r.pages[p - 1])
        if p in CUT_PAGES:
            w.add_page(c2.pages[p - 1])   # نسخة COPY2 لصفحة القص
    with open(os.path.join(OUT, 'play-with-cutouts-x2.pdf'), 'wb') as fh:
        w.write(fh)
    print(f'play-with-cutouts-x2.pdf: {len(w.pages)} صفحة')

if __name__ == '__main__':
    main()
