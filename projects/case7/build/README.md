# القضية 7 — البناء

`cd build && npm i` (للخطوط فقط؛ الخطوط المضمّنة محلياً بـ fonts/)، ثم: `TOTAL=48 node build.js [3-5,9]` → output/case-file.pdf + output/png/pNN.png؛ `COPY2=1 TOTAL=48 node build.js` → output/copy2.pdf.
بعدها `python3 assemble.py` (عدّل الثوابت بأعلاه) يطلّع play/hints/SOLUTION/play-with-cutouts-x2 بـ output/. الأصناف: CLASS_GUIDE.md.
