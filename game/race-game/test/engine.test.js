const test = require('node:test');
const assert = require('node:assert');
const { RULES, newCar, answer, step } = require('../engine');
const { STATIC, buildDeck } = require('../questions');

test('بلا جواب السيارة واقفة', () => {
  const c = newCar();
  step([c], 1, 1000);
  assert.equal(c.dist, 0);
});

test('الصح بيسرّع، والغلط بينصّف وبيجمّد', () => {
  const c = newCar();
  answer(c, true, 0);
  answer(c, true, 0);
  assert.equal(c.speed, 2 * RULES.boost);
  answer(c, false, 0);
  assert.equal(c.speed, RULES.boost);
  assert.equal(answer(c, true, 100), false);
});

test('3 صح ورا بعض = نيترو', () => {
  const c = newCar();
  for (let i = 0; i < 3; i++) answer(c, true, 0);
  assert.equal(c.nitroUntil, RULES.nitroMs);
});

test('سباق بجواب كل 3.5 ثواني بياخد بين دقيقة ودقيقتين', () => {
  const c = newCar();
  let t = 0;
  for (; !c.finished && t < 600000; t += 100) {
    if (t % 3500 === 0) answer(c, true, t);
    step([c], 0.1, t + 100);
  }
  assert.ok(t > 55000 && t < 120000, `${t / 1000}s`);
});

test('كل سؤال إلو 4 خيارات مختلفة', () => {
  for (const q of [...STATIC, ...buildDeck()]) assert.equal(new Set(q.opts).size, 4, q.q);
});
