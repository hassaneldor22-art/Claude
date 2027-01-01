#!/usr/bin/env node
// استعمال:  TOTAL=<n> node build.js [3-5,9]      COPY2=1 → output/copy2.pdf
// بدون TOTAL: يبني كل docs/pNN.html الموجودة ما عدا p00 (المثال). مع مدى يشمل 0 بيبني المثال.
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs'), OUT = path.join(ROOT, 'output'), PNG = path.join(OUT, 'png');
const COPY2 = !!process.env.COPY2;
const pad = n => String(n).padStart(2, '0');

function parseRange(s, max) {
  const set = new Set();
  for (const part of s.split(',').map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) throw new Error('مدى غير صالح: ' + part);
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let i = a; i <= b; i++) set.add(i);
  }
  return [...set].sort((x, y) => x - y);
}
function findChrome() {
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  for (const d of fs.readdirSync(base).filter(x => /^chromium-\d+$/.test(x)).sort().reverse()) {
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = path.join(base, d, sub); if (fs.existsSync(p)) return p;
    }
  }
  throw new Error('chromium غير موجود بـ ' + base);
}

(async () => {
  const total = process.env.TOTAL ? +process.env.TOTAL : null;
  const arg = process.argv[2];
  let nums;
  if (arg) nums = parseRange(arg);
  else if (total) nums = Array.from({ length: total }, (_, i) => i + 1);
  else nums = fs.readdirSync(DOCS).map(f => (f.match(/^p(\d+)(?:_.*)?\.html$/) || [])[1]).filter(Boolean).map(Number).filter(n => n > 0).sort((a, b) => a - b);
  if (!nums.length) { console.error('ما في صفحات للبناء.'); process.exit(2); }

  const missing = [], parts = [];
  for (const n of nums) {
    const hit = fs.readdirSync(DOCS).find(x => new RegExp('^p' + pad(n) + '(_.*)?\\.html$').test(x));
    const f = hit && path.join(DOCS, hit);
    if (!hit) { missing.push(n); continue; }
    let h = fs.readFileSync(f, 'utf8');
    const m = h.match(/<body[^>]*>([\s\S]*)<\/body>/i);
    h = m ? m[1] : h;
    parts.push(h.replace(/<script[\s\S]*?<\/script>/gi, ''));
  }
  if (missing.length) console.warn('تحذير: صفحات ناقصة: ' + missing.join(', '));

  const book = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="style.css"></head>
<body class="${COPY2 ? 'copy2' : ''}">${parts.join('\n')}</body></html>`;
  const bookFile = path.join(__dirname, '_book.html');
  fs.writeFileSync(bookFile, book);
  fs.mkdirSync(PNG, { recursive: true });

  const browser = await pw.chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  await page.goto('file://' + bookFile, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);

  // صور: رمادي بالطباعة (CSS)، والمفقود → مربع مؤقت
  const phCount = await page.evaluate(async () => {
    let c = 0;
    const imgs = [...document.querySelectorAll('img')];
    await Promise.all(imgs.map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    for (const im of imgs) {
      if (im.complete && im.naturalWidth > 0) continue;
      const m = (im.getAttribute('src') || '').match(/(\d+)\.(?:jpe?g|png|webp)/i);
      const nn = m ? m[1].padStart(2, '0') : '??';
      const d = document.createElement('div');
      d.className = 'photo-ph ' + (im.className || '');
      d.innerHTML = '<span>صورة ' + nn + '</span>';
      im.replaceWith(d); c++;
    }
    return c;
  });

  if (!(await page.$('section.page'))) { console.error('لا صفحات.'); process.exit(2); }
  // فحص overflow
  const res = await page.evaluate(() => {
    const mm = v => v * 96 / 25.4;
    return [...document.querySelectorAll('section.page')].map(s => {
      const r = s.getBoundingClientRect(), cs = getComputedStyle(s);
      const limB = r.bottom - parseFloat(cs.paddingBottom), limT = r.top, tol = 1.5;
      let maxB = 0, minL = 1e9, maxR = 0, offender = '';
      for (const e of s.querySelectorAll('*')) {
        if (e.closest('svg') && e.tagName !== 'svg') continue;
        const b = e.getBoundingClientRect(); if (!b.width && !b.height) continue;
        if (b.bottom > maxB) { maxB = b.bottom; if (b.bottom > limB + tol) offender = e.tagName.toLowerCase() + (e.className && e.className.baseVal === undefined ? '.' + String(e.className).split(' ')[0] : ''); }
        minL = Math.min(minL, b.left); maxR = Math.max(maxR, b.right);
      }
      const bodyEl = s.querySelector('.body');
      const bodyOver = bodyEl ? bodyEl.scrollHeight - bodyEl.clientHeight : 0;
      const vOver = Math.max(0, Math.round((maxB - limB) * 10) / 10, bodyOver > tol ? bodyOver : 0);
      const hOver = (s.scrollWidth > s.clientWidth + tol) || minL < r.left - tol || maxR > r.right + tol;
      const fill = Math.round(100 * (maxB - (r.top + parseFloat(cs.paddingTop))) / (limB - r.top - parseFloat(cs.paddingTop)));
      let minFs = 99;
      for (const e of s.querySelectorAll('*')) {
        if (e.closest('svg')) continue;
        const has = [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim());
        if (!has) continue;
        const f = parseFloat(getComputedStyle(e).fontSize) * 0.75; // px → pt
        if (f < minFs) minFs = f;
      }
      return { n: s.dataset.n || '?', vOver, hOver, fill, offender, minFs: Math.round(minFs * 10) / 10 };
    });
  });

  console.log('\n صفحة | ارتفاع  | أفقي | امتلاء');
  console.log('------+---------+------+-------');
  const bad = [];
  for (const x of res) {
    const okV = x.vOver <= 0, okF = x.minFs >= 13.95, ok = okV && !x.hOver && okF;
    if (!ok) bad.push(x);
    console.log(` ${String(x.n).padStart(4)} | ${(okV ? 'OK' : '+' + x.vOver + 'px').padEnd(7)} | ${(x.hOver ? 'X' : 'OK').padEnd(4)} | ${String(x.fill).padStart(4)}%${okF ? '' : '  خط صغير ' + x.minFs + 'pt'}${ok ? '' : '   ← ' + x.offender}`);
  }
  console.log(phCount ? `\nصور مؤقتة: ${phCount}` : '\nكل الصور موجودة.');
  if (!bad.length) console.log('\nNo overflow.');
  else console.log('\nOverflow بالصفحات: ' + bad.map(b => b.n).join(', '));

  if (COPY2) {
    await page.pdf({ path: path.join(OUT, 'copy2.pdf'), preferCSSPageSize: true, printBackground: true });
    console.log('output/copy2.pdf');
  } else {
    await page.pdf({ path: path.join(OUT, 'case-file.pdf'), preferCSSPageSize: true, printBackground: true });
    const els = await page.$$('section.page');
    for (const el of els) {
      const n = await el.getAttribute('data-n');
      await el.screenshot({ path: path.join(PNG, `p${String(n).padStart(2, '0')}.png`) });
    }
    console.log(`output/case-file.pdf + ${els.length} PNG بـ output/png/`);
  }
  await browser.close();
  try { fs.unlinkSync(bookFile); } catch {}
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
