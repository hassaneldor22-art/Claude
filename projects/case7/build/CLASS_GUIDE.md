# دليل الأصناف (style.css)
كل صفحة ملف `docs/pNN.html`: `<section class="page" data-n="NN" data-head="عنوان الرأس"><div class="body"> ... </div></section>` (رقم الصفحة والرأس أوتوماتيك). مثال كامل: `build/example.html` (للتجربة انسخه لـ docs/p00_x.html وابنِ `node build.js 0`).

- `.title` عنوان الصفحة. `.box` (`.dbl` `.dash`) صندوق. `.note` ملاحظة. `.stamp` (`.solid`) ختم. `.answer-line` (`.long`) سطر جواب.
- `.chat` > `.who` + `.msg.you` (يمين) / `.msg.me` (يسار) + `<span class="t">الاسم</span>`.
- `.screen` > `.bar` `.row` `.qr` لقطة شاشة. `.letter` (`.greet` `.sign`) رسالة. `.card` (`.name`) بطاقة.
- `<figure class="photo"><div class="cap-t">..</div><div class="photo-wrap"><img src="../images/NN.jpg" class="wide|sq|tall"><div class="overlay">..</div></div><figcaption class="cap">..</figcaption></figure>`
  الصورة رمادي تلقائياً؛ إذا الملف مو موجود بيطلع `.photo-ph` «صورة NN». `.photo-ph` مباشرة بتنفع كمان.
- `.overlay` فوق الصورة، المواضع بالنسبة من اليمين/الأعلى: `.mk` علامة رقم دائرية (`.sq` مربعة)، `.tx` نص، `.plate` لوحة سيارة (تُركَّب بالكود).
- `.cut` (`.grid` + `.piece`) ورق قص؛ `COPY2=1` بيطبع نسخة «نسخة 2». `.cols2` `.cols3` أعمدة.
- قاعدة: ممنوع أقل من 14pt لأي نص؛ الأساس 15pt (build.js بيفحص ويبلّغ). الصفحة ثابتة (ما في تمدد) فـ build.js بيبلّغ عن أي overflow.
