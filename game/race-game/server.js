'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const { buildDeck } = require('./questions');
const { RULES, newCar, answer, step } = require('./engine');

const PORT = process.env.PORT || 3000;
const COUNTDOWN = Number(process.env.COUNTDOWN_MS || 3000);
const TICK = 100;
const MAX_PLAYERS = 30;
const AFTER_WINNER = 30000; // بعد أول واصل، الباقي إلهم 30 ثانية
const GONE_MS = 20000;      // المنقطع بغرفة الانتظار بينشال
const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#ec4899', '#14b8a6', '#8b5cf6', '#84cc16'];

const page = fs.readFileSync(path.join(__dirname, 'public', 'index.html'));
const server = http.createServer((req, res) => {
  if (new URL(req.url, 'http://x').pathname !== '/') { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(page);
});

const rooms = new Map(); // code -> room

function send(p, msg) {
  if (p.ws && p.ws.readyState === 1) p.ws.send(JSON.stringify(msg));
}

function host(room) {
  return room.players.find((p) => p.ws);
}

function broadcast(room) {
  const now = Date.now();
  const h = host(room);
  const players = room.players.map((p) => ({
    id: p.id, name: p.name, color: p.color, online: !!p.ws, wins: p.wins,
    racing: !!p.car,
    ...(p.car && {
      dist: Math.round(p.car.dist * 10) / 10,
      speed: Math.round(p.car.speed + (now < p.car.nitroUntil ? RULES.nitro : 0)),
      nitro: now < p.car.nitroUntil && !p.car.finished,
      finished: p.car.finished ? (p.car.finished - room.startAt) / 1000 : 0,
      right: p.car.right, wrong: p.car.wrong,
    }),
  }));
  const state = {
    t: 'state', phase: room.phase, players, host: h && h.id, track: RULES.track,
    startIn: Math.max(0, room.startAt - now),
    endIn: room.endAt ? Math.max(0, room.endAt - now) : 0,
  };
  for (const p of room.players) send(p, { ...state, you: p.id });
}

function sendQuestion(room, p) {
  if (room.phase !== 'racing' || !p.car || p.car.finished) return;
  const q = room.deck[p.car.qi % room.deck.length];
  send(p, { t: 'q', n: p.car.qi, q: q.q, opts: q.opts, wait: Math.max(0, p.car.frozenUntil - Date.now()) });
}

function start(room) {
  room.players = room.players.filter((p) => p.ws);
  room.deck = buildDeck();
  room.phase = 'countdown';
  room.startAt = Date.now() + COUNTDOWN;
  room.endAt = 0;
  for (const p of room.players) p.car = newCar();
  broadcast(room);
}

function finish(room) {
  room.phase = 'results';
  const cars = room.players.filter((p) => p.car);
  cars.sort(rank);
  if (cars[0] && cars[0].car.dist > 0) cars[0].wins++;
  broadcast(room);
}

function rank(a, b) {
  const x = a.car, y = b.car;
  if (x.finished && y.finished) return x.finished - y.finished;
  if (x.finished || y.finished) return x.finished ? -1 : 1;
  return y.dist - x.dist;
}

function tick(room) {
  const now = Date.now();
  if (room.phase === 'countdown' && now >= room.startAt) {
    room.phase = 'racing';
    room.last = now;
    room.players.forEach((p) => sendQuestion(room, p));
  }
  if (room.phase === 'racing') {
    const racers = room.players.filter((p) => p.car);
    step(racers.map((p) => p.car), Math.min(1, (now - room.last) / 1000), now);
    room.last = now;
    if (!room.endAt && racers.some((p) => p.car.finished)) room.endAt = now + AFTER_WINNER;
    const waiting = racers.filter((p) => p.ws && !p.car.finished);
    if (!waiting.length || (room.endAt && now >= room.endAt)) return finish(room);
  }
  if (room.phase !== 'lobby' && room.phase !== 'results') broadcast(room);
}

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (room.phase === 'lobby') {
      const before = room.players.length;
      room.players = room.players.filter((p) => p.ws || now - p.goneAt < GONE_MS);
      if (room.players.length !== before) broadcast(room);
    }
    if (room.players.every((p) => !p.ws && now - p.goneAt > 60000)) rooms.delete(code);
    else tick(room);
  }
}, TICK);

const wss = new WebSocketServer({ server, maxPayload: 2048 });
wss.on('connection', (ws) => {
  let room = null;
  let me = null;
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', (data) => {
    let m;
    try { m = JSON.parse(data); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !me) {
      const name = String(m.name || '').trim().slice(0, 14);
      const id = String(m.id || '').slice(0, 40);
      const code = String(m.room || 'main').slice(0, 20);
      if (!name || !id) return;
      room = rooms.get(code);
      if (!room) rooms.set(code, room = { phase: 'lobby', players: [], deck: [], startAt: 0, endAt: 0, nextColor: 0 });
      me = room.players.find((p) => p.id === id);
      if (!me) {
        if (room.players.length >= MAX_PLAYERS) {
          ws.send(JSON.stringify({ t: 'full' }));
          room = null;
          return;
        }
        me = { id, color: COLORS[room.nextColor++ % COLORS.length], wins: 0, car: null };
        room.players.push(me);
      }
      if (me.ws && me.ws !== ws) me.ws.close(4000);
      me.name = name;
      me.ws = ws;
      broadcast(room);
      sendQuestion(room, me);
      return;
    }
    if (!me || me.ws !== ws) return;
    if (m.t === 'start' && me === host(room) && (room.phase === 'lobby' || room.phase === 'results')) start(room);
    if (m.t === 'answer' && room.phase === 'racing' && me.car && m.n === me.car.qi) {
      const q = room.deck[me.car.qi % room.deck.length];
      const ok = m.i === q.correct;
      if (answer(me.car, ok, Date.now())) {
        send(me, { t: 'result', ok, pick: m.i, correct: q.correct, nitro: ok && me.car.streak % RULES.streak === 0 });
        sendQuestion(room, me);
      }
    }
  });
  ws.on('close', () => {
    if (!me || me.ws !== ws) return;
    me.ws = null;
    me.goneAt = Date.now();
    broadcast(room);
  });
});

// بيقطع الاتصالات الميتة
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 10000);

server.listen(PORT, () => console.log(`السباق شغّال على http://localhost:${PORT}`));
