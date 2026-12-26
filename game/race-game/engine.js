'use strict';
// قوانين السباق (بلا شبكة، حتى نقدر نختبرها).
const RULES = {
  track: 1000,      // طول المسار بالمتر
  boost: 4,         // كل جواب صح بيزيد السرعة (م/ث)
  maxSpeed: 20,
  drag: 0.8,        // السرعة بتخف كل ثانية
  freeze: 2000,     // تجميد الأسئلة بعد الغلط (مل)
  streak: 3,        // كل 3 صح ورا بعض = نيترو
  nitro: 8,         // سرعة إضافية
  nitroMs: 3000,
  catchUp: 1.15,    // الأخير بياخد دفعة صغيرة
};

function newCar() {
  return { dist: 0, speed: 0, qi: 0, streak: 0, nitroUntil: 0, frozenUntil: 0, finished: 0, right: 0, wrong: 0 };
}

function answer(car, correct, now) {
  if (car.finished || now < car.frozenUntil) return false;
  car.qi++;
  if (correct) {
    car.right++;
    car.speed = Math.min(RULES.maxSpeed, car.speed + RULES.boost);
    if (++car.streak % RULES.streak === 0) car.nitroUntil = now + RULES.nitroMs;
  } else {
    car.wrong++;
    car.streak = 0;
    car.speed /= 2;
    car.nitroUntil = 0;
    car.frozenUntil = now + RULES.freeze;
  }
  return true;
}

// بتحرّك كل السيارات dt ثانية. now = الوقت بآخر الخطوة.
function step(cars, dt, now) {
  const running = cars.filter((c) => !c.finished);
  const min = Math.min(...running.map((c) => c.dist));
  const max = Math.max(...cars.map((c) => c.dist));
  for (const car of running) {
    let v = car.speed + (now < car.nitroUntil ? RULES.nitro : 0);
    if (cars.length > 1 && car.dist === min && max - min > 100) v *= RULES.catchUp;
    car.dist += v * dt;
    car.speed = Math.max(0, car.speed - RULES.drag * dt);
    if (car.dist >= RULES.track) {
      car.finished = now - ((car.dist - RULES.track) / v) * 1000;
      car.dist = RULES.track;
    }
  }
}

module.exports = { RULES, newCar, answer, step };
