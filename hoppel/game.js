'use strict';
// Hoppels Futtersuche. All lengths are in units; a tile is 32 units wide. No libraries, no files.
{
const T = 32, ROWS = 14, HEIGHT = T * ROWS;

// ---------------------------------------------------------------- Levels

/** Builds a level from left to right. Item positions: tiles from the start of the piece, and tiles above its ground. */
class Builder {
  constructor() { this.cols = []; this.items = []; this.areas = []; this.base = 3; }
  tile(x, up, kind) { if (this.cols[x] && up >= 0 && up < ROWS) this.cols[x][ROWS - 1 - up] = kind; }
  column(height, kind = '#') {
    const col = Array(ROWS).fill(' ');
    for (let i = 0; i < height; i++) col[ROWS - 1 - i] = kind;
    this.cols.push(col);
  }
  put(start, list) {
    for (const [kind, dx, dy = 0, a, b, c, d] of list) {
      const x = start + dx, up = this.base + (typeof dy === 'number' ? dy : 0);
      const add = (type, px, height, more) =>
        this.items.push({ type, x: px * T + T / 2, y: HEIGHT - height * T, ...more });
      if (kind === 'row') for (let i = 0; i < a; i++) add('carrot', x + i, up);
      else if (kind === 'arc') for (let i = 0; i < a; i++) add('carrot', x + i, up + 1.3 * Math.sin(Math.PI * (i + .5) / a));
      else if (kind === 'plat') for (let i = 0; i < a; i++) this.tile(x + i, up - 1, '=');
      else if (kind === 'rock') for (let i = 0; i < a; i++) for (let j = 0; j < (b || 1); j++) this.tile(x + i, up - 1 + j, '#');
      else if (kind === 'soft') for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) this.tile(x + i, up + j, 'o');
      else if (kind === 'thorn') for (let i = 0; i < dy; i++) this.tile(x + i, this.base, '^');
      else if (kind === 'move') this.items.push({ type: 'move', x: x * T, y: HEIGHT - up * T, w: a * T, rx: b * T, ry: c * T, period: d });
      else if (kind === 'sign') add('sign', x, this.base, { text: dy });
      else if (kind === 'bau') add('bau', x, this.base, { id: dy });
      else add(kind, x, up);
    }
  }
  ground(length, height, list = []) {
    const start = this.cols.length;
    for (let i = 0; i < length; i++) this.column(height);
    this.base = height; this.put(start, list); return this;
  }
  gap(length, list = []) {
    const start = this.cols.length;
    for (let i = 0; i < length; i++) this.column(1, '~');
    this.put(start, list); return this;
  }
  end() { this.areas.push({ x0: 0, x1: this.cols.length * T }); return this; }
  /** A room under the ground. It lies behind the end of the level and is reached through burrows. */
  cave(length, list) {
    const start = this.cols.length;
    for (let i = 0; i < length; i++) {
      this.column(ROWS);
      if (i > 0 && i < length - 1) for (let up = 3; up < 9; up++) this.tile(start + i, up, ' ');
    }
    this.base = 3; this.put(start, list);
    this.areas.push({ x0: start * T, x1: this.cols.length * T, cave: true }); return this;
  }
}

const LEVELS = [
  { name: 'Blumenwiese', color: '#5fa83a', theme: 'meadow', build: b => b
    .ground(13, 3, [['sign', 4, 'Lauf mit ◀ ▶ und spring mit dem Pfeil nach oben'], ['row', 7, 0, 4]])
    .ground(7, 4, [['row', 2, 0, 3]])
    .ground(10, 3, [['sign', 1, 'Igel sind stachelig: spring drüber!'], ['igel', 6], ['arc', 4, 1.6, 5]])
    .gap(3, [['arc', 0, 1.5, 3]])
    .ground(14, 3, [['sign', 1, 'Füchsen und Krähen kannst du auf den Kopf springen'], ['plat', 4, 3, 4], ['row', 4, 3, 4], ['fuchs', 10]])
    .ground(5, 5, [['row', 1, 0, 3]])
    .gap(4, [['arc', 0, 1.5, 4]])
    .ground(10, 4, [['kraehe', 5, 2.5], ['salat', 8]])
    .ground(10, 3, [['pilz', 2], ['plat', 4, 6, 4], ['row', 4, 6, 1], ['stange', 6, 6], ['row', 7, 0, 3]])
    .ground(6, 3, [['fahne', 2]])
    .gap(9, [['move', .5, 0, 3, 5, 0, 5], ['row', 3, 1, 3]])
    .ground(10, 4, [['sign', 2, 'Haken schlagen mit ▶▶: So brichst du durch lockere Erde'], ['soft', 6, 0, 2, 6]])
    .ground(13, 4, [['igel', 3], ['igel', 9], ['plat', 4, 3, 5], ['row', 4, 3, 2], ['stange', 7, 3]])
    .gap(4, [['arc', 0, 1.5, 4]])
    .ground(10, 3, [['sign', 1, 'Stell dich vor den Bau und drück ▶▶'], ['bau', 5, 1]])
    .ground(9, 5, [['fuchs', 5], ['arc', 2, 1.6, 4]])
    .gap(3)
    .ground(8, 4, [['maulwurf', 4], ['row', 1, 0, 2]])
    .ground(7, 3, [['bau', 3, 2], ['row', 5, 0, 2]])
    .ground(16, 3, [['row', 1, 0, 4], ['ziel', 9]]).end()
    .cave(22, [['bau', 3, 1], ['row', 6, 0, 4], ['row', 6, 1, 4], ['stange', 11, 0], ['row', 13, 0, 4], ['row', 13, 1, 4], ['bau', 18, 2]]) },

  { name: 'Herbstwald', color: '#c4631c', theme: 'autumn', build: b => b
    .ground(10, 3, [['row', 5, 0, 4]])
    .ground(4, 5, [['row', 1, 0, 2]])
    .ground(9, 3, [['fuchs', 5], ['thorn', 7, 1]])
    .gap(4, [['arc', 0, 1.5, 4]])
    .ground(3, 4).gap(4, [['arc', 0, 1.5, 4]]).ground(3, 5, [['salat', 1]])
    .gap(6, [['sign', -3, 'Weiter Graben? Spring und schlag dann einen Haken ▶▶'], ['row', 1, 2, 4]])
    .ground(12, 3, [['igel', 4], ['kraehe', 7, 3], ['plat', 3, 3, 3], ['plat', 7, 5.5, 3], ['stange', 8, 5.5], ['row', 3, 3, 3]])
    .ground(6, 3, [['fahne', 2]])
    .gap(12, [['move', .5, 0, 3, 3.5, 0, 4], ['move', 8, 1, 3, 0, 3, 4.5], ['row', 3, 1, 2], ['row', 8, 5, 3]])
    .ground(8, 6, [['maulwurf', 4], ['row', 1, 0, 2]])
    .ground(8, 3, [['bau', 3, 1], ['igel', 6]])
    .ground(12, 3, [['thorn', 2, 7], ['plat', 2, 2, 2], ['plat', 6, 3, 2], ['row', 6, 3, 2], ['pilz', 10], ['plat', 9, 7, 3], ['stange', 10, 7]])
    .ground(9, 5, [['fuchs', 5], ['soft', 7, 0, 1, 6]])
    .ground(6, 5, [['fahne', 2], ['bau', 4, 2]])
    .gap(5, [['arc', 0, 2, 5]])
    .ground(4, 4, [['loewenzahn', 2]])
    .ground(18, 4, [['igel', 4], ['igel', 8], ['fuchs', 12], ['row', 3, 0, 12]])
    .gap(3)
    .ground(15, 3, [['kraehe', 4, 2], ['row', 1, 0, 4], ['ziel', 9]]).end()
    .cave(24, [['bau', 2, 1], ['row', 5, 0, 5], ['thorn', 11, 2], ['arc', 10, 1.5, 4], ['row', 14, 0, 3], ['plat', 15, 3, 3], ['stange', 16, 3], ['bau', 20, 2]]) },

  { name: 'Mondgarten', color: '#3b5b9a', theme: 'night', build: b => b
    .ground(10, 3, [['row', 5, 0, 4]])
    .ground(8, 3, [['maulwurf', 2], ['maulwurf', 5], ['plat', 2, 3, 4], ['row', 2, 3, 4]])
    .ground(4, 5, [['kraehe', 2, 2.5]])
    .gap(5, [['plat', 2, 0, 1], ['arc', 0, 1.5, 5]])
    .ground(9, 4, [['thorn', 2, 1], ['fuchs', 5], ['row', 3, 0, 4]])
    .gap(10, [['move', .5, 0, 2, 3, 0, 3.6], ['move', 6, 1, 2, 2, 0, 3], ['row', 4, 2, 3]])
    .ground(6, 5, [['fahne', 2], ['salat', 4]])
    .ground(8, 3, [['soft', 2, 0, 3, 2], ['stange', 3, 2], ['igel', 6]])
    .ground(8, 5, [['soft', 3, 0, 2, 6], ['row', 5, 0, 3]])
    .gap(7, [['row', 1, 2.5, 5]])
    .ground(8, 4, [['fuchs', 3], ['bau', 6, 1]])
    .ground(12, 4, [['thorn', 1, 9], ['plat', 1, 2, 1], ['plat', 4, 3, 1], ['plat', 7, 4, 1], ['row', 4, 3, 1], ['stange', 7, 4]])
    .ground(6, 3, [['pilz', 3]])
    .ground(5, 9, [['row', 1, 0, 3], ['kraehe', 2, 2]])
    .ground(6, 4, [['fahne', 2], ['bau', 4, 2]])
    .gap(13, [['move', .5, 0, 2, 0, 3, 3.6], ['move', 5, 2, 2, 2.5, 0, 3.4], ['move', 10.5, 0, 2, 0, 3, 3.8], ['arc', 5, 4, 4]])
    .ground(9, 4, [['igel', 3], ['igel', 6], ['arc', 2, 1.6, 6]])
    .gap(3).ground(3, 5, [['loewenzahn', 1]]).gap(3)
    .ground(14, 3, [['fuchs', 4], ['maulwurf', 8], ['fuchs', 11], ['row', 2, 0, 11]])
    .ground(16, 3, [['row', 1, 0, 5], ['ziel', 9]]).end()
    .cave(26, [['bau', 2, 1], ['row', 5, 0, 3], ['maulwurf', 9], ['soft', 11, 0, 2, 6], ['row', 14, 0, 6], ['row', 14, 1, 6], ['stange', 21, 3], ['bau', 23, 2]]) },
];

function makeWorld(index) {
  const b = new Builder();
  LEVELS[index].build(b);
  const world = { index, theme: LEVELS[index].theme, cols: b.cols, areas: b.areas, width: b.cols.length,
    items: [], platforms: [], enemies: [], flag: null };
  for (const item of b.items) {
    if (item.type === 'move') world.platforms.push(item);
    else if (['igel', 'fuchs', 'kraehe', 'maulwurf'].includes(item.type)) {
      world.enemies.push({ ...item, x0: item.x, y0: item.y, dir: -1, dizzy: 0, age: item.x % 7, gone: false });
    } else world.items.push(item);
  }
  world.total = world.items.filter(i => i.type === 'carrot').length;
  return world;
}

const tileAt = (w, tx, ty) => tx < 0 || tx >= w.width ? '#' : ty < 0 ? ' ' : ty >= ROWS ? '~' : w.cols[tx][ty];
function platformAt(p, t) {
  const s = .5 - .5 * Math.cos(2 * Math.PI * t / p.period);
  return { x: p.x + p.rx * s, y: p.y - p.ry * s };
}

// ---------------------------------------------------------------- Movement of the rabbit

const HALF = 13, TALL = 22, RUN = 170, GRAVITY = 1150, JUMP = 495, DASH = 400, DASH_TIME = .2;

const newRabbit = (x, y) => ({ x, y, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, buffer: 0,
  dash: 0, rest: 0, airDash: true, bounced: false, ride: null, power: 0 });

/** One step of the movement. Only depends on its arguments, so that levels can be checked by a program. */
function moveRabbit(w, p, input, t, dt, events) {
  if (p.ride) { // carried by a moving platform
    const now = platformAt(p.ride, t), before = platformAt(p.ride, t - dt);
    p.x += now.x - before.x; p.y = now.y;
  }
  const top = p.power > 0 ? RUN * 1.35 : RUN;
  p.buffer = input.jumpPressed ? .13 : p.buffer - dt;
  p.coyote = p.ground ? .1 : p.coyote - dt;
  p.rest -= dt;
  if (input.dashPressed && p.rest <= 0 && (p.ground || p.airDash)) {
    p.dash = DASH_TIME; p.rest = .45; p.airDash = p.ground;
    if (input.x) p.face = Math.sign(input.x);
    events.push('dash');
  }
  if (p.dash > 0) {
    p.dash -= dt; p.vx = p.face * DASH; p.vy = 0;
    if (p.dash <= 0) p.vx = p.face * top;
  } else {
    const wish = input.x * top, rate = (input.x ? (p.ground ? 1100 : 850) : (p.ground ? 1300 : 500)) * dt;
    p.vx += Math.max(-rate, Math.min(rate, wish - p.vx));
    if (input.x) p.face = Math.sign(input.x);
    p.vy = Math.min(430, p.vy + GRAVITY * (p.vy < 0 && !input.jump && !p.bounced ? 2.3 : 1) * dt);
  }
  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = -JUMP; p.buffer = p.coyote = 0; p.dash = Math.min(p.dash, 0); p.ground = false; p.bounced = false; p.ride = null;
    events.push('jump');
  }
  // Sideways
  p.x += p.vx * dt;
  const y0 = Math.floor((p.y - TALL) / T), y1 = Math.floor((p.y - .01) / T);
  const side = Math.floor((p.x + Math.sign(p.vx) * HALF) / T);
  if (p.vx) for (let ty = y0; ty <= y1; ty++) {
    const kind = tileAt(w, side, ty);
    if (kind === 'o' && p.dash > 0) { events.push(['break', side]); continue; }
    if (kind === '#' || kind === 'o') {
      p.x = p.vx > 0 ? side * T - HALF - .01 : (side + 1) * T + HALF + .01;
      p.vx = 0; p.dash = 0; break;
    }
  }
  // Up and down
  const before = p.y;
  p.y += p.vy * dt;
  const wasGround = p.ground;
  p.ground = false;
  const x0 = Math.floor((p.x - HALF + 1) / T), x1 = Math.floor((p.x + HALF - 1) / T);
  if (p.vy < 0) {
    p.ride = null;
    const ty = Math.floor((p.y - TALL) / T);
    for (let tx = x0; tx <= x1; tx++) if ('#o'.includes(tileAt(w, tx, ty))) { p.y = (ty + 1) * T + TALL + .01; p.vy = 0; break; }
  } else {
    let ride = null;
    for (const m of w.platforms) {
      const now = platformAt(m, t), last = platformAt(m, t - dt);
      if (p.x + HALF > now.x && p.x - HALF < now.x + m.w && (p.ride === m || before <= last.y + 2) && p.y >= now.y - .5 && p.y < now.y + 14) {
        p.y = now.y; ride = m;
      }
    }
    p.ride = ride;
    if (ride) { p.ground = true; }
    const ty = Math.floor(p.y / T);
    for (let tx = x0; tx <= x1; tx++) {
      const kind = tileAt(w, tx, ty);
      if (kind === '#' || kind === 'o' || kind === '=' && before <= ty * T + .5) { p.y = ty * T; p.ground = true; p.ride = null; break; }
    }
    if (p.ground) { if (!wasGround) events.push('land'); p.vy = 0; p.airDash = true; p.bounced = false; }
  }
  for (const i of w.items) {
    if (i.type === 'pilz' && p.vy >= 0 && before <= i.y - 8 && p.y >= i.y - 18 && Math.abs(p.x - i.x) < 24) {
      p.vy = -790; p.ground = false; p.bounced = true; p.airDash = true; i.squash = .3; events.push('spring');
    }
  }
  const mid = tileAt(w, Math.floor(p.x / T), Math.floor((p.y - 8) / T));
  if (mid === '~') events.push('water');
  if (mid === '^' && p.power <= 0 && p.dash <= 0) events.push('thorn');
}

// ---------------------------------------------------------------- Sound

let audio = null, sound = load('sound', true), nextNote = 0, noteIndex = 0;
function load(key, fallback) { try { return JSON.parse(localStorage.getItem('hoppel.' + key)) ?? fallback; } catch { return fallback; } }
function save(key, value) { try { localStorage.setItem('hoppel.' + key, JSON.stringify(value)); } catch { /* only a convenience */ } }

function wakeAudio() {
  if (!audio) { const A = self.AudioContext || self.webkitAudioContext; if (A) try { audio = new A(); } catch { return; } }
  if (audio && audio.state !== 'running') audio.resume().catch(() => {});
}
function tone(from, to, length, volume = .12, type = 'triangle', delay = 0) {
  if (!audio || !sound || audio.state !== 'running') return;
  const start = Math.max(audio.currentTime, audio.currentTime + delay), o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(from, start); o.frequency.exponentialRampToValueAtTime(to, start + length);
  g.gain.setValueAtTime(.0001, start); g.gain.linearRampToValueAtTime(volume, start + .008);
  g.gain.exponentialRampToValueAtTime(.0001, start + length);
  o.connect(g).connect(audio.destination); o.start(start); o.stop(start + length + .02);
}
const sfx = {
  jump: () => tone(300, 620, .16, .12), dash: () => tone(700, 220, .18, .09, 'sawtooth'), spring: () => tone(220, 980, .3, .14),
  land: () => tone(130, 80, .07, .08), carrot: () => { tone(880, 900, .07, .1); tone(1320, 1340, .1, .1, 'triangle', .06); },
  stange: () => [660, 880, 1100, 1320].forEach((f, i) => tone(f, f, .16, .12, 'triangle', i * .07)),
  salat: () => [520, 660, 780].forEach((f, i) => tone(f, f, .15, .12, 'sine', i * .08)),
  loewenzahn: () => [440, 550, 660, 880, 1100].forEach((f, i) => tone(f, f, .14, .12, 'square', i * .06)),
  stomp: () => tone(420, 120, .16, .15, 'square'), hurt: () => tone(380, 110, .3, .14, 'sawtooth'),
  break: () => { tone(170, 60, .16, .16, 'square'); tone(110, 50, .2, .14); }, water: () => tone(600, 90, .35, .12, 'sine'),
  flag: () => [523, 784].forEach((f, i) => tone(f, f, .2, .12, 'triangle', i * .12)), bau: () => tone(400, 90, .4, .12, 'sine'),
  sweep: n => tone(300 + 90 * n, 700 + 120 * n, .13, .12, 'square'), straw: () => tone(1500, 900, .04, .035, 'triangle'),
  pump: n => { tone(180, 420, .16, .14, 'sine'); tone(500 + n * 150, 800 + n * 150, .14, .1, 'sine', .12); }, plop: () => tone(520, 170, .11, .13, 'sine'), tick: () => tone(990, 990, .05, .07, 'square'),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, f, .22, .13, 'triangle', i * .12)),
};
// Eight bars per place, in eighths: steps of a scale, or . for a rest.
const TUNES = {
  meadow: { root: 392, beat: .19, scale: [0, 2, 4, 7, 9], tune: '0.2.4.2. 3.2.1... 0.2.4.5. 4...3... 5.4.3.2. 4.3.2.1. 0.1.2.1. 0.......', bass: [0, 7, 0, 5, 9, 5, 7, 0] },
  autumn: { root: 330, beat: .21, scale: [0, 3, 5, 7, 10], tune: '0..12.3. 2.1.0... 3..43.2. 3....... 4..54.3. 2..32.1. 0.2.1.0. 0.......', bass: [0, 5, 0, 7, 3, 5, 7, 0] },
  stall: { root: 392, beat: .14, scale: [0, 2, 4, 7, 9], tune: '0.0.2.3. 4.3.2... 1.1.3.4. 5.4.3... 5.5.4.3. 4.4.3.2. 3.2.1.2. 0...0...', bass: [0, 0, 5, 5, 0, 9, 7, 0] },
  night: { root: 294, beat: .24, scale: [0, 2, 3, 7, 9], tune: '4...3... 2...3... 1...2... 0....... 5...4... 3...2... 1.2.1... 0.......', bass: [0, 5, 7, 0, 3, 5, 7, 0] },
};
function playTune(theme) {
  if (!audio || !sound || audio.state !== 'running') return;
  const { root, beat, scale, tune, bass } = TUNES[theme], steps = tune.replaceAll(' ', '');
  if (nextNote < audio.currentTime) nextNote = audio.currentTime + .05;
  while (nextNote < audio.currentTime + .2) {
    const i = noteIndex++ % steps.length, delay = nextNote - audio.currentTime, note = steps[i];
    const pitch = n => root * 2 ** ((scale[n % 5] + 12 * Math.floor(n / 5)) / 12);
    if (note !== '.') tone(pitch(+note), pitch(+note), .28, .035, 'triangle', delay);
    if (i % 4 === 0) { const f = root / 4 * 2 ** ((bass[i >> 3] + (i % 8 ? 7 : 0)) / 12); tone(f, f, .3, .06, 'triangle', delay); }
    nextNote += beat;
  }
}

// ---------------------------------------------------------------- Game

const $ = id => document.getElementById(id);
const canvas = $('view'), c = canvas.getContext('2d');
let view = { w: 640, h: 300, scale: 1 }, mode = 'title', world, rabbit, time = 0, level = 0;
let hearts, carrots, sticks, safe, start, hurtTime, bubble, travel, ending, particles, camera, gait, idle, shake;
const best = load('best', {}); // sticks found per level
const brooms = load('brooms', {}); // golden brooms per level
const input = { x: 0, jump: false, jumpPressed: false, dashPressed: false };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function begin(index, from) {
  level = index; world = makeWorld(index); time = 0;
  hearts = 3; carrots = 0; sticks = 0; hurtTime = 0; bubble = null; travel = null; ending = 0; particles = []; gait = 0; idle = 0; shake = 0;
  start = from || { x: 2.5 * T, y: HEIGHT - 3 * T };
  safe = { ...start }; rabbit = newRabbit(start.x, start.y); camera = null; noteIndex = 0;
  for (const i of world.items) if (i.type === 'fahne' && from && i.x <= from.x + 1) i.done = true;
  showHud();
}

function puff(x, y, color, count = 8, speed = 70, size = 4) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 2 * Math.PI, s = speed * (.4 + Math.random() * .8);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * .5, life: .6, age: 0, size: size * (.6 + Math.random() * .8), color });
  }
}

function lose(kind) {
  if (hurtTime > 0 || rabbit.power > 0 && kind !== 'water') return;
  hearts--; hurtTime = 1.6; shake = .25; sfx[kind === 'water' ? 'water' : 'hurt'](); showHud();
  puff(rabbit.x, rabbit.y - 12, '#fff', 8);
  if (hearts <= 0) { // sleeps a little and goes on from the last flag
    hearts = 3; rabbit = newRabbit(start.x, start.y); safe = { ...start }; camera = null;
    bubble = { text: 'Kurz ausgeruht. Weiter geht’s!', time: 2.5 }; showHud(); return;
  }
  if (kind === 'thorn') { rabbit.vy = -300; rabbit.vx = -rabbit.face * 160; }
  else if (kind !== 'water') { rabbit.vy = -260; rabbit.vx = kind * 200; rabbit.dash = 0; rabbit.ground = false; rabbit.ride = null; }
}

function collect(item) {
  item.taken = true;
  if (item.type === 'carrot') { carrots++; sfx.carrot(); puff(item.x, item.y - 12, '#ff9b3d', 5, 50, 3); }
  if (item.type === 'stange') { sticks++; sfx.stange(); puff(item.x, item.y - 14, '#ffd76a', 14, 90); }
  if (item.type === 'salat') { hearts = Math.min(3, hearts + 1); sfx.salat(); puff(item.x, item.y - 12, '#9ccc65', 10); }
  if (item.type === 'loewenzahn') { rabbit.power = 8; sfx.loewenzahn(); puff(item.x, item.y - 14, '#ffe03b', 16, 100); }
  showHud();
}

function update(dt) {
  time += dt;
  for (const q of particles) { q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (!q.text) q.vy += 260 * dt; }
  particles = particles.filter(q => q.age < q.life);
  hurtTime -= dt; shake -= dt; rabbit.power -= dt;
  if (bubble && (bubble.time -= dt) <= 0) bubble = null;
  for (const i of world.items) if (i.squash > 0) i.squash -= dt;
  if (world.stall) { updateStall(dt); return; }
  updateEnemies(dt);

  if (travel) { // through a burrow
    travel.time += dt;
    if (!travel.moved && travel.time > .35) {
      travel.moved = true; rabbit = { ...newRabbit(travel.to.x, travel.to.y), power: rabbit.power, face: rabbit.face }; safe = { x: travel.to.x, y: travel.to.y }; camera = null;
    }
    if (travel.time > .7) travel = null;
    input.jumpPressed = input.dashPressed = false; return;
  }
  if (ending) {
    ending += dt;
    if (rabbit.ground && ending < 1.6) { rabbit.vy = -260; rabbit.ground = false; }
    moveRabbit(world, rabbit, { x: 0, jump: true }, time, dt, []);
    if (Math.random() < .12) puff(rabbit.x + (Math.random() - .5) * 120, rabbit.y - 60 - Math.random() * 60, ['#ff9b3d', '#ffe03b', '#9ccc65', '#ff7aa2'][Math.random() * 4 | 0], 3, 60);
    if (ending > 2) finish();
    return;
  }

  const hole = rabbit.ground && Math.abs(rabbit.vx) < 90 && world.items.find(i => i.type === 'bau' && Math.abs(i.x - rabbit.x) < 22 && Math.abs(i.y - rabbit.y) < 6);
  if (hole && input.dashPressed) {
    travel = { time: 0, from: hole, to: world.items.find(i => i.type === 'bau' && i.id === hole.id && i !== hole) };
    rabbit.x = hole.x; rabbit.vx = 0; sfx.bau(); input.dashPressed = false; return;
  }
  const events = [];
  moveRabbit(world, rabbit, input, time, dt, events);
  input.jumpPressed = input.dashPressed = false;
  for (const e of events) {
    if (Array.isArray(e)) breakSoil(e[1]);
    else if (e === 'thorn') lose('thorn');
    else if (e === 'water') {
      if (rabbit.y < HEIGHT - T + 16) continue;
      puff(rabbit.x, HEIGHT - T, '#bfe6ff', 14, 130); hurtTime = 0; lose('water');
      if (hearts > 0) { const power = rabbit.power; rabbit = newRabbit(safe.x, safe.y); rabbit.power = power; }
      break;
    } else { sfx[e](); if (e === 'land' || e === 'jump') puff(rabbit.x, rabbit.y, '#ffffff88', 3, 30, 3); }
  }
  // Remember a place to return to that is not right at an edge.
  if (rabbit.ground && !rabbit.ride && Math.random() < .2) {
    const ty = Math.round(rabbit.y / T), tx = Math.floor(rabbit.x / T);
    if ([-1, 0, 1].every(d => tileAt(world, tx + d, ty) === '#' && tileAt(world, tx + d, ty - 1) !== '^')) safe = { x: rabbit.x, y: rabbit.y };
  }
  pose(dt);


  for (const i of world.items) {
    if (i.taken) continue;
    const dx = Math.abs(i.x - rabbit.x), dy = Math.abs(i.y - 12 - (rabbit.y - 12));
    if (['carrot', 'stange', 'salat', 'loewenzahn'].includes(i.type) && dx < 26 && dy < 26) collect(i);
    if (i.type === 'fahne' && !i.done && dx < 20 && dy < 60) { i.done = true; start = { x: i.x, y: i.y }; sfx.flag(); puff(i.x, i.y - 40, '#ffe03b', 12); }
    if (i.type === 'sign' && dx < 70 && dy < 60) bubble = { text: i.text, time: .15, x: i.x, y: i.y - 40 };
    if (i.type === 'ziel' && dx < 24 && dy < 50 && rabbit.ground) { ending = .01; sfx.win(); }
  }
}

/** Which part of a hop to show, and for how long the rabbit has been sitting. */
function pose(dt) {
  const moving = Math.abs(rabbit.vx) > 12;
  gait = rabbit.ground && moving ? gait + dt * (3.2 + Math.abs(rabbit.vx) / 60) : rabbit.ground ? 0 : gait;
  idle = rabbit.ground && !moving && !input.x ? idle + dt : 0;
}

function breakSoil(tx) {
  let any = false;
  for (let ty = 0; ty < ROWS; ty++) if (world.cols[tx][ty] === 'o') { world.cols[tx][ty] = ' '; any = true; puff((tx + .5) * T, (ty + .5) * T, '#8a5a34', 5, 110, 6); }
  if (any) { sfx.break(); shake = .15; }
}

function updateEnemies(dt) {
  for (const e of world.enemies) {
    e.age += dt;
    if (e.dizzy > 0) { e.dizzy -= dt; if (e.dizzy <= 0) { e.gone = true; puff(e.x, e.y - 12, '#ffffffcc', 10); } continue; }
    if (e.gone || Math.abs(e.x - rabbit.x) > 700) continue;
    const near = Math.abs(e.x - rabbit.x) < 170 && Math.abs(e.y - rabbit.y) < 50 && !ending;
    if (e.type === 'kraehe') {
      const x = e.x0 + 60 * Math.sin(e.age * 1.1); e.dir = x > e.x ? 1 : -1; e.x = x; e.y = e.y0 + 16 * Math.sin(e.age * 2.3);
    } else if (e.type === 'maulwurf') e.up = Math.max(0, Math.min(1, 3 * Math.sin(e.age * 1.9) - .4));
    else {
      let speed = 24;
      if (e.type === 'fuchs') { speed = near && rabbit.power <= 0 ? 88 : 38; if (near && Math.abs(e.x - rabbit.x) > 12) e.dir = Math.sign(rabbit.x - e.x) * (rabbit.power > 0 ? -1 : 1); }
      const next = e.x + e.dir * speed * dt, tx = Math.floor((next + e.dir * 18) / T), ty = Math.round(e.y / T);
      if (!'#='.includes(tileAt(world, tx, ty)) || tileAt(world, tx, ty - 1) !== ' ') { if (e.type === 'igel' || !near) e.dir *= -1; e.still = true; } else { e.x = next; e.still = false; }
    }
    if (e.type === 'maulwurf' && e.up < .5 || ending || travel) continue;
    const high = e.type === 'fuchs' ? 24 : 18;
    if (Math.abs(e.x - rabbit.x) < 24 && rabbit.y > e.y - high && rabbit.y - TALL < e.y) {
      const above = rabbit.vy > 40 && rabbit.y < e.y - high + 14;
      if (rabbit.power > 0 || above && e.type !== 'igel') {
        e.dizzy = 1.1; sfx.stomp(); puff(e.x, e.y - 20, '#ffe03b', 8);
        if (above) { rabbit.vy = input.jump ? -470 : -300; rabbit.airDash = true; rabbit.bounced = !input.jump; }
      } else if (rabbit.dash <= 0) lose(Math.sign(rabbit.x - e.x) || 1);
    }
  }
}

// ---------------------------------------------------------------- Stallputz: cleaning the hutch after a level

const FLOOR = HEIGHT - 3 * T, SHELF = FLOOR - 3 * T, CEILING = HEIGHT - 9 * T, STALL = 18, PUMP = 15.7 * T;

function beginStall(index) {
  const carrotShare = world && !world.stall && world.total ? carrots / world.total : .5; // well-fed friends drop more
  begin(index);
  const b = new Builder(); b.ground(STALL, 3);
  for (let up = 0; up < ROWS; up++) { b.tile(0, up, '#'); b.tile(STALL - 1, up, '#'); }
  for (let x = 0; x < STALL; x++) for (let up = 9; up < ROWS; up++) b.tile(x, up, '#');
  for (const x of [5, 6, 7, 10, 11, 12]) b.tile(x, 5, '=');
  const piles = [[2.2], [3.4], [6, 1], [7.2], [9], [10.4], [11.6, 1], [13.2], [5], [12], [7.4, 1], [8.2]].slice(0, 8 + 2 * index);
  const mate = (coat, x, shelf, from, to, wait) => ({ coat, x: x * T, y: shelf ? SHELF : FLOOR, from: from * T, to: to * T, goal: x * T, dir: -1, wait, hop: 0, plop: wait + 4, stretch: 0 });
  world = { index, theme: LEVELS[index].theme, cols: b.cols, width: STALL, items: [], platforms: [], enemies: [], areas: [{ x0: -56, x1: STALL * T + 16 }],
    stall: { left: 45 + 5 * index, limit: 45 + 5 * index, started: false, over: 0, water: 0, combo: 0, swept: 0, last: -9, first: piles.length,
      pause: 8 - 2 * index * .5 - 3 * carrotShare, pumped: 0,
      piles: piles.map(([x, shelf]) => ({ x: x * T, y: shelf ? SHELF : FLOOR, fly: 0 })),
      bales: [[3.5, 1, 5], [9, 6, 11], [14, 12, 16]].map(([x, from, to]) => ({ x: x * T, y: FLOOR - 77, from, to, done: false })),
      straw: Array(STALL).fill(0), // for each piece of the floor: 0 bare, 1 loose straw, 2 spread
      mates: [mate(1, 10.8, false, 2, 14, 1), mate(2, 6.4, true, 5.5, 7.6, 2.5), mate(3, 11.5, true, 10.5, 12.6, 4)].slice(0, index ? 3 : 2) } };
  rabbit = newRabbit(1.9 * T, FLOOR); safe = start = { x: rabbit.x, y: FLOOR }; camera = null; noteIndex = 0;
  bubble = { text: 'Stallputz! ▶▶ fegt Häufchen raus, Strohballen anspringen, auf die Pumpe hüpfen!', time: 6 }; showHud();
}

const strawDone = s => s.straw.filter(v => v === 2).length / (STALL - 2);
const dirt = s => s.piles.filter(p => !p.fly).length;
function countBrooms(s) {
  if (dirt(s) <= 1 && s.water >= 3 && strawDone(s) === 1) return 3;
  const share = .4 * Math.max(0, 1 - dirt(s) / s.first) + .2 * s.water / 3 + .4 * strawDone(s);
  return share >= .7 ? 2 : share >= .35 ? 1 : 0;
}
const say = (text, x, y, color = '#fff8e7') => particles.push({ text, x, y, vx: 0, vy: -38, life: 1, age: 0, size: 15, color });

function updateStall(dt) {
  const s = world.stall, p = rabbit;
  if (s.over) {
    s.over += dt;
    if (p.ground && s.over < 2) { p.vy = -330; p.ground = false; }
    moveRabbit(world, p, { x: 0, jump: true }, time, dt, []);
    if (s.brooms && Math.random() < .12) puff(p.x + (Math.random() - .5) * 200, p.y - 50 - Math.random() * 60, ['#ffd76a', '#ff9b3d', '#9ccc65', '#ff7aa2'][Math.random() * 4 | 0], 3, 60);
    for (const m of s.mates) m.stretch = 0;
    if (s.over > 2.6) finishStall();
    return;
  }
  if (input.x || input.jumpPressed || input.dashPressed) s.started = true;
  const events = [];
  moveRabbit(world, p, input, time, dt, events);
  input.jumpPressed = input.dashPressed = false;
  for (const e of events) { sfx[e]?.(); if (e === 'land' || e === 'jump') puff(p.x, p.y, '#ffffff88', 3, 30, 3); }
  pose(dt);
  let changed = false;

  for (const q of s.piles) {
    if (q.fly) { q.fly += dt / .7; continue; }
    if (p.dash > 0 && Math.abs(q.x - p.x) < 30 && Math.abs(q.y - p.y) < 18) { // kicked out of the door with the hind legs
      q.fly = .001; s.combo = time - s.last < 1.1 ? s.combo + 1 : 1; s.last = time; s.swept++; changed = true;
      sfx.sweep(Math.min(6, s.combo)); puff(q.x, q.y - 6, '#c9a27a', 7, 80);
      if (s.combo > 1) say(s.combo + 'er-Schwung!', p.x, p.y - 44, '#ffe03b');
    }
  }
  s.piles = s.piles.filter(q => q.fly < 1);
  for (const b of s.bales) if (!b.done && Math.abs(b.x - p.x) < 38 && p.y - TALL < b.y && p.y > b.y - 36) {
    b.done = true; for (let x = b.from; x <= b.to; x++) s.straw[x] = 1;
    p.vy = Math.max(p.vy, 0); sfx.break(); puff(b.x, b.y - 16, '#f2cf5b', 34, 170, 5); changed = true; shake = .1;
  }
  const cell = Math.floor(p.x / T);
  if (p.ground && p.y > SHELF + 40) for (const x of [Math.floor((p.x - HALF) / T), cell, Math.floor((p.x + HALF) / T)]) if (s.straw[x] === 1) { s.straw[x] = 2; sfx.straw(); puff((x + .5) * T, FLOOR - 3, '#f2cf5b', 4, 60, 3); changed = true; }
  s.pumped -= dt;
  if (p.vy > 40 && Math.abs(p.x - PUMP) < 24 && p.y > FLOOR - 32 && p.y < FLOOR - 14) {
    p.vy = -400; p.bounced = true; p.airDash = true; s.pumped = .3;
    if (s.water < 3) { s.water++; changed = true; sfx.pump(s.water); puff(PUMP - 16, FLOOR - 12, '#8fd6f5', 10, 80, 3); if (s.water === 3) say('Voll!', PUMP - 10, FLOOR - 70, '#bfe6ff'); } else sfx.spring();
  }
  for (const m of s.mates) updateMate(s, m, dt);

  if (s.started) { const before = Math.ceil(s.left); s.left -= dt; if (Math.ceil(s.left) !== before) { changed = true; if (before <= 6 && before > 1) sfx.tick(); } }
  if (changed || s.plopped) { s.plopped = false; showHud(); }
  if (s.left <= 0 || !dirt(s) && s.water >= 3 && strawDone(s) === 1) {
    s.over = .01; s.brooms = countBrooms(s); s.full = s.left > 0; bubble = { text: s.brooms === 3 ? 'Blitzblank! Alle machen Freudensprünge!' : s.brooms ? 'Schon viel gemütlicher!' : 'Hoppla, keine Zeit mehr!', time: 3 };
    sfx.win(); showHud();
  }
}
function updateMate(s, m, dt) {
  m.wait -= dt;
  if (Math.abs(m.goal - m.x) > 3) { m.dir = Math.sign(m.goal - m.x); m.hop += dt * 8; m.stretch = .5 - .5 * Math.cos(m.hop); m.x += m.dir * 95 * m.stretch * dt; }
  else { m.stretch = 0; m.hop = 0; if (m.wait <= 0) { m.goal = m.from + Math.random() * (m.to - m.from); m.wait = 2.5 + Math.random() * 3; } }
  if (!s.started || (m.plop -= dt) > 0) return;
  m.plop = s.pause * (.8 + .5 * Math.random()) * s.mates.length / 2;
  if (dirt(s) >= 12) return;
  s.piles.push({ x: Math.max(1.6 * T, Math.min(14.4 * T, m.x - m.dir * 16)), y: m.y, fly: 0 }); say('Plopp!', m.x, m.y - 36); sfx.plop(); s.plopped = true;
}

// ---------------------------------------------------------------- Drawing

const THEMES = {
  meadow: { sky: ['#7fd0f5', '#e6f7e4'], orb: '#fff6c9', hills: ['#b9e0c4', '#93cf94', '#69b45f'], grass: '#7cc33f', dark: '#549a2b', earth: ['#a8703f', '#8a5830', '#6d4324'], leaf: ['#4f9d3a', '#69b445'], water: '#4db6e2' },
  autumn: { sky: ['#f7a65a', '#fdeec4'], orb: '#fff3b8', hills: ['#f3cd92', '#dd9a57', '#a9622f'], grass: '#c9a336', dark: '#9a7420', earth: ['#8f5f3c', '#754a2d', '#583620'], leaf: ['#d9691e', '#e8a02c'], water: '#5aa7b8' },
  night: { sky: ['#17244f', '#54639c'], orb: '#fdf7dc', hills: ['#3f4f86', '#30406f', '#243257'], grass: '#4f9a6b', dark: '#33704d', earth: ['#5b4a58', '#493a49', '#362a38'], leaf: ['#2f5a57', '#3d6f63'], water: '#3a6fb0' },
};
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const oval = (x, y, rx, ry, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 2 * Math.PI); c.fill(); };
const line = (width, color, ...points) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const shape = (color, d) => { c.fillStyle = color; c.fill(cache[d] ||= new Path2D(d)); };
const cache = {};

function drawSky(th, cx) {
  const g = c.createLinearGradient(0, 0, 0, view.h); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  c.fillStyle = g; c.fillRect(0, 0, view.w, view.h);
  const night = th === THEMES.night;
  if (night) { c.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { c.globalAlpha = .3 + .6 * hash(i + 5); oval(hash(i) * view.w, hash(i + 99) * view.h * .7, .9, .9); } c.globalAlpha = 1; }
  const ox = view.w * .76, oy = view.h * .27;
  c.fillStyle = th.orb; c.globalAlpha = .25; oval(ox, oy, 42, 42); c.globalAlpha = 1; oval(ox, oy, 27, 27);
  if (night) { c.fillStyle = '#e4dcb4'; oval(ox - 9, oy - 6, 5, 4); oval(ox + 8, oy + 7, 6, 5); oval(ox + 4, oy - 11, 3, 2.5); }
  c.fillStyle = night ? '#6c7ab055' : '#ffffffcc';
  for (let i = 0; i < 6; i++) {
    const span = view.w + 200, x = ((hash(i + 40) * span + i * 170 - cx * .06 - time * 3) % span + span) % span - 100, y = 24 + hash(i + 70) * view.h * .35;
    oval(x, y, 34, 10); oval(x - 12, y - 7, 15, 11); oval(x + 10, y - 9, 18, 13);
  }
  th.hills.forEach((color, i) => {
    const speed = .12 + i * .13, off = cx * speed, y0 = view.h * (.56 + i * .12);
    if (i > 0) drawTrees(th, off, y0, i, color);
    c.fillStyle = color; c.beginPath(); c.moveTo(0, view.h);
    for (let x = 0; x <= view.w + 12; x += 12) c.lineTo(x, hill(x + off, y0, i));
    c.lineTo(view.w + 12, view.h); c.fill();
  });
  c.globalAlpha = night ? .3 : .34; c.fillStyle = th.sky[night ? 0 : 1]; c.fillRect(0, 0, view.w, view.h); c.globalAlpha = 1; // haze: keeps the distance apart from the paths
}
const hill = (x, y0, i) => y0 + Math.sin(x / (95 - i * 13) + i * 2) * 15 + Math.sin(x / 41 + i) * 5;

function drawTrees(th, off, y0, i, color) {
  const gap = 105 - i * 12, first = Math.floor(off / gap) - 1;
  for (let k = first; k * gap - off < view.w + 80; k++) {
    if (hash(k * 3 + i) < .35) continue;
    const x = k * gap - off + hash(k + i * 50) * 40, y = hill(x + off, y0, i) + 6, s = (.7 + hash(k * 7) * .5) * (.75 + i * .3);
    line(7 * s, th.earth[2], [x, y], [x, y - 40 * s]);
    c.fillStyle = color; oval(x, y - 60 * s, 27 * s, 29 * s);
    c.fillStyle = th.leaf[i - 1]; oval(x - 5 * s, y - 57 * s, 24 * s, 25 * s); oval(x + 11 * s, y - 45 * s, 17 * s, 15 * s);
    c.fillStyle = '#ffffff1c'; oval(x + 5 * s, y - 72 * s, 12 * s, 9 * s);
  }
}

function drawTiles(th, area) {
  const x0 = Math.max(area.x0 / T, Math.floor(camera.x / T)), x1 = Math.min(area.x1 / T - 1, Math.floor((camera.x + view.w) / T));
  const solid = (x, y) => tileAt(world, x, y) === '#';
  // One path for all the earth, so that no seams show between the tiles.
  c.fillStyle = th.earth[1]; c.beginPath();
  for (let x = x0; x <= x1; x++) for (let y = 0; y < ROWS; y++) if (solid(x, y)) c.rect(x * T - .5, y * T, T + 1, T + (y === ROWS - 1 ? 400 : .5));
  c.fill();
  for (let x = x0; x <= x1; x++) for (let y = 0; y < ROWS; y++) {
    const kind = world.cols[x][y], px = x * T, py = y * T, r = hash(x * 31 + y * 17);
    if (kind === '#') {
      c.fillStyle = r < .5 ? th.earth[0] : th.earth[2];
      if (r < .28 || r > .75) oval(px + 6 + r * 20, py + 17 + hash(x + y * 9) * 9, 3 + r * 4, 2 + r * 2);
      if (tileAt(world, x, y - 1) !== '#') {
        const cave = area.cave;
        c.fillStyle = cave ? th.earth[2] : th.dark; c.fillRect(px - .5, py, T + 1, 12);
        for (let k = 0; k < 4; k++) oval(px + 4 + k * 8, py + 11, 5, 4 + hash(x * 5 + k) * 4);
        c.fillStyle = cave ? th.earth[0] : th.grass; c.fillRect(px - .5, py - 1, T + 1, 8);
        for (let k = 0; k < 4; k++) oval(px + 4 + k * 8, py + 6, 5, 3 + hash(x * 5 + k) * 3);
        if (!cave) decorate(th, x, px, py);
      }
    } else if (kind === '=') {
      const first = tileAt(world, x - 1, y) !== '=', last = tileAt(world, x + 1, y) !== '=';
      c.fillStyle = '#8b5a33'; c.beginPath(); c.roundRect(px - .5, py, T + 1, 13, [first ? 6 : 0, last ? 6 : 0, last ? 6 : 0, first ? 6 : 0]); c.fill();
      c.fillStyle = '#b98251'; c.fillRect(px + (first ? 4 : -.5), py + 1.5, T + 1 - (first ? 4 : 0) - (last ? 4 : 0), 4);
      if (last) { c.fillStyle = '#e8c08d'; oval(px + T - 3, py + 6.5, 4, 6.5); c.fillStyle = '#b98251'; oval(px + T - 3, py + 6.5, 2, 3.5); }
    } else if (kind === 'o') {
      c.fillStyle = '#9a6a40'; c.beginPath(); c.roundRect(px + .5, py + .5, T - 1, T - 1, 7); c.fill();
      c.fillStyle = '#b98658'; oval(px + 10, py + 9, 5, 3); oval(px + 22, py + 21, 5, 3); c.fillStyle = '#734a29'; oval(px + 21, py + 9, 3, 2); oval(px + 9, py + 22, 4, 2.5);
    } else if (kind === '^') {
      for (let k = 0; k < 3; k++) { const h = 15 + hash(x + k) * 9, bx = px + 6 + k * 10; line(3, '#4a6b2f', [bx, py + T], [bx + 5 - k * 5, py + T - h]); line(2, '#6d8f3e', [bx - 5, py + T - h * .4], [bx + 6, py + T - h * .62]); }
      c.fillStyle = '#6a2150'; oval(px + 8, py + 13, 3.5, 3.5); oval(px + 23, py + 17, 3.5, 3.5);
    } else if (kind === '~') {
      const wave = i => Math.sin(time * 2.4 + i / 13) * 2;
      c.fillStyle = th.water; c.beginPath(); c.moveTo(px - .5, py + 9 + wave(px)); c.lineTo(px + 16, py + 9 + wave(px + 16)); c.lineTo(px + T + .5, py + 9 + wave(px + T)); c.lineTo(px + T + .5, py + 460); c.lineTo(px - .5, py + 460); c.fill();
      line(2, '#ffffff77', [px + 6, py + 16 + wave(px)], [px + 18, py + 16 + wave(px + 12)]);
    }
  }
}

function decorate(th, x, px, py) {
  const r = hash(x * 13.7);
  line(1.8, th.dark, [px + 6, py], [px + 3, py - 7]); line(1.8, th.grass, [px + 8, py], [px + 9, py - 9]); line(1.8, th.dark, [px + 24, py], [px + 28, py - 6]);
  if (th === THEMES.meadow && r < .45) {
    const color = ['#ff7aa2', '#fff', '#ffd23b', '#b47cf0'][x % 4 & 3], h = 11 + r * 16;
    line(1.8, th.dark, [px + 16, py], [px + 17, py - h]); c.fillStyle = color;
    for (let k = 0; k < 5; k++) oval(px + 17 + 3.4 * Math.cos(k * 1.257), py - h + 3.4 * Math.sin(k * 1.257), 2.6, 2.6);
    c.fillStyle = '#f0a020'; oval(px + 17, py - h, 2.2, 2.2);
  } else if (th === THEMES.autumn && r < .4) {
    c.fillStyle = th.leaf[x & 1]; oval(px + 15, py - 1.5, 5, 2.4, .3); oval(px + 25, py - 1, 4, 2, -.4);
  } else if (th === THEMES.night && r < .5) {
    if (x % 3) { c.fillStyle = '#3d7d52'; oval(px + 16, py - 6, 11, 8); c.fillStyle = '#5fa56e'; oval(px + 16, py - 7, 7, 6); c.fillStyle = '#86c489'; oval(px + 15, py - 8, 3.5, 3); }
    else { c.fillStyle = '#d9731f'; oval(px + 12, py - 7, 6, 8); oval(px + 20, py - 7, 6, 8); c.fillStyle = '#f08e34'; oval(px + 16, py - 7, 5, 8.5); line(2.5, '#4d7a3a', [px + 16, py - 15], [px + 18, py - 19]); }
  }
}

function drawCarrot(x, y) {
  c.save(); c.translate(x, y); c.rotate(.5);
  shape('#58a83a', 'M-1-9q-6-8-5-13 4 3 5 8 1-7 4-10 2 6 0 11 4-5 7-5-1 6-7 10z');
  shape('#f57f17', 'M-6-7q6-4 12 0 1 6-6 20-7-13-6-20z');
  shape('#ffa64d', 'M-4-7q3-1 4-1 0 8-1 14-4-8-3-13z');
  line(1.2, '#c95f08', [-5, -1], [-1, 0]); line(1.2, '#c95f08', [4.5, 2], [1, 3]); c.restore();
}
function drawStick(x, y) {
  c.save(); c.translate(x, y); c.rotate(-.6);
  line(3, '#d9b98a', [0, 10], [0, 21]);
  c.fillStyle = '#b9762f'; c.beginPath(); c.roundRect(-7, -19, 14, 30, 7); c.fill();
  c.fillStyle = '#d99a4a'; c.beginPath(); c.roundRect(-5, -17, 5, 26, 3); c.fill();
  [['#ffe9a8', -3, -12], ['#7cb342', 3, -8], ['#fff3cf', 0, -2], ['#e8751a', -3, 4], ['#ffe9a8', 4, 3], ['#7cb342', 1, 8], ['#fff3cf', 3, -14]].forEach(([k, a, b]) => { c.fillStyle = k; oval(a, b, 2.2, 1.5, a); });
  c.restore();
}
function drawLettuce(x, y) {
  c.fillStyle = '#4c9a2f'; for (const [dx, dy, r] of [[-9, 1, 8], [9, 1, 8], [-6, -7, 8], [6, -7, 8]]) oval(x + dx, y + dy, r, r * .9);
  c.fillStyle = '#7ccb48'; for (const [dx, dy, r] of [[-5, 2, 7], [6, 1, 7], [0, -7, 7]]) oval(x + dx, y + dy, r, r * .9);
  c.fillStyle = '#c6ee8e'; oval(x, y, 5.5, 6); line(1.3, '#eefbd2', [x, y + 5], [x, y - 5]);
}
function drawDandelion(x, y) {
  line(2.5, '#5b9a35', [x, y + 12], [x, y - 3]); shape2('#5b9a35', x, y + 11);
  c.fillStyle = '#f5b800'; for (let k = 0; k < 11; k++) { const a = k * .571 + time; oval(x + 7 * Math.cos(a), y - 6 + 7 * Math.sin(a), 3.6, 3.6); }
  c.fillStyle = '#ffe03b'; oval(x, y - 6, 7, 7);
}
const shape2 = (color, x, y) => { c.fillStyle = color; oval(x - 6, y - 2, 6, 2.4, .4); oval(x + 6, y - 2, 6, 2.4, -.4); };

function drawItems(front) {
  for (const i of world.items) {
    if (i.taken || i.x < camera.x - 90 || i.x > camera.x + view.w + 90) continue;
    const float = calm ? 0 : Math.sin(time * 3 + i.x / 40) * 2.5, { x, y } = i;
    if (i.type === 'bau' ? front : front !== ['carrot', 'stange', 'salat', 'loewenzahn'].includes(i.type)) continue;
    if (i.type === 'carrot') drawCarrot(x, y - 13 + float);
    if (i.type === 'stange') { c.fillStyle = '#ffe98a55'; oval(x, y - 16 + float, 25, 25); drawStick(x, y - 15 + float); }
    if (i.type === 'salat') drawLettuce(x, y - 11 + float);
    if (i.type === 'loewenzahn') drawDandelion(x, y - 13);
    if (i.type === 'sign') {
      line(5, '#7a4d2a', [x, y], [x, y - 24]); c.fillStyle = '#a86f3f'; c.beginPath(); c.roundRect(x - 17, y - 40, 34, 20, 4); c.fill();
      c.fillStyle = '#c98f58'; c.beginPath(); c.roundRect(x - 15, y - 38, 30, 7, 3); c.fill(); c.fillStyle = '#fff3d6'; oval(x - 6, y - 29, 2, 2); oval(x, y - 29, 2, 2); oval(x + 6, y - 29, 2, 2);
    }
    if (i.type === 'fahne') {
      line(4, '#8a5a34', [x, y], [x, y - 58]); const w = Math.sin(time * 5) * 3, h = i.done ? 55 : 26;
      c.fillStyle = i.done ? '#f57f17' : '#cfc3ad'; c.beginPath(); c.moveTo(x + 2, y - h); c.quadraticCurveTo(x + 16, y - h - 3 + w, x + 32, y - h + 8 + w); c.quadraticCurveTo(x + 15, y - h + 13, x + 2, y - h + 19); c.fill();
    }
    if (i.type === 'pilz') {
      const s = i.squash > 0 ? .55 + .45 * Math.abs(Math.cos(i.squash * 14)) : 1;
      c.fillStyle = '#f6e7cd'; c.beginPath(); c.roundRect(x - 8, y - 16 * s, 16, 16 * s, 5); c.fill();
      c.fillStyle = '#d63a34'; c.beginPath(); c.ellipse(x, y - 12 * s, 24, 17 * s, 0, Math.PI, 0); c.quadraticCurveTo(x, y - 5 * s, x - 24, y - 12 * s); c.fill();
      c.fillStyle = '#fff'; oval(x - 11, y - 18 * s, 4, 3 * s); oval(x + 3, y - 23 * s, 4.5, 3.4 * s); oval(x + 14, y - 16 * s, 3, 2.5 * s);
    }
    if (i.type === 'bau') {
      const th = THEMES[world.theme];
      c.fillStyle = th.earth[0]; c.beginPath(); c.ellipse(x, y + 2, 34, 33, 0, Math.PI, 0); c.fill();
      c.fillStyle = th.earth[2]; c.beginPath(); c.ellipse(x, y + 2, 23, 25, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#1d120b'; c.beginPath(); c.ellipse(x, y + 1, 19, 21, 0, Math.PI, 0); c.fill();
      if (Math.abs(rabbit.x - x) < 22 && rabbit.ground) { c.fillStyle = '#fff8e7'; const b = y - 48 + float; c.beginPath(); c.moveTo(x - 7, b); c.lineTo(x + 7, b); c.lineTo(x, b + 9); c.fill(); }
    }
    if (i.type === 'ziel') drawHome(x, y);
  }
}
function drawHome(x, y) {
  const hx = x + 62;
  c.fillStyle = '#8a5a34'; c.fillRect(hx - 38, y - 48, 76, 48); c.fillStyle = '#a8713f'; for (let k = 0; k < 4; k++) c.fillRect(hx - 38, y - 47 + k * 12, 76, 9);
  shape3('#c94f33', [hx - 50, y - 45], [hx, y - 86], [hx + 50, y - 45]); shape3('#e0694a', [hx - 50, y - 45], [hx, y - 86], [hx + 2, y - 78], [hx - 36, y - 45]);
  c.fillStyle = '#2c1a0f'; c.beginPath(); c.roundRect(hx - 18, y - 33, 36, 33, [18, 18, 0, 0]); c.fill();
  c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(hx, y - 58, 7, 0, 7); c.fill();
  c.fillStyle = '#e8c65a'; oval(hx - 58, y - 7, 18, 8); line(1.5, '#c9a23c', [hx - 72, y - 8], [hx - 48, y - 12]); line(1.5, '#c9a23c', [hx - 66, y - 3], [hx - 44, y - 6]);
  const hop = ending ? Math.abs(Math.sin(time * 9)) * 10 : 0;
  c.save(); c.translate(hx - 6, y - hop); c.scale(-.5, .5); drawRabbit({ stretch: 0, ears: .2, coat: 1 }); c.restore();
  c.save(); c.translate(hx + 28, y - (ending ? Math.abs(Math.cos(time * 9)) * 10 : 0)); c.scale(-.42, .42); drawRabbit({ stretch: 0, ears: 0, coat: 2 }); c.restore();
}
const shape3 = (color, ...points) => { c.fillStyle = color; c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill(); };

const COATS = [
  { fur: '#a9794f', dark: '#855a37', light: '#caa07a', belly: '#f3e3cd' },
  { fur: '#e8e0d6', dark: '#c2b6a8', light: '#fff', belly: '#fff' },
  { fur: '#6e5a50', dark: '#524139', light: '#8d776b', belly: '#d9c9bd' },
  { fur: '#d99a55', dark: '#b3763a', light: '#efc08a', belly: '#fff3df' },
];
/**
 * A rabbit on all fours, looking to the right, with the ground at y 0. While it runs, "stretch" goes
 * from 0 (hind feet next to the front feet, back arched) to 1 (front and hind legs stretched out).
 */
function drawRabbit({ stretch: s = 0, ears = 0, coat = 0, sit = false, blink = false, nose = 0, tilt = 0 }) {
  const { fur, dark, light, belly } = COATS[coat];
  c.save(); c.rotate(tilt);
  const rump = [-10 - 3 * s, -13 + s], chest = [8 + 5 * s, -12 - s], head = [18 + 7 * s, -23 + 4 * s];
  // Far legs
  line(4.5, dark, [chest[0] - 1, -9], [6 + 15 * s, -1 - 5 * s]);
  line(6, dark, [rump[0] + 2, -7], [-4 - 14 * s, -2 - 3 * s], [2 - 20 * s, -1.5 - 2 * s]);
  c.fillStyle = '#fffdf7'; oval(rump[0] - 11, -16 + 2 * s, 5.5, 5); c.fillStyle = dark; oval(rump[0] - 8.5, -18 + 2 * s, 3.5, 3);
  // Far ear
  ear(head[0] - 5, head[1] - 4, -1.75 - .95 * ears, dark, dark);
  // Body: round rump, arched back, chest
  c.fillStyle = fur; c.beginPath(); c.moveTo(rump[0] - 11, -11 + s);
  c.bezierCurveTo(rump[0] - 11, -27 + 4 * s, rump[0] + 4, -31 + 8 * s, chest[0] - 3, -24 + 3 * s);
  c.quadraticCurveTo(chest[0] + 9, -22 + 2 * s, chest[0] + 8, -12);
  c.quadraticCurveTo(chest[0] + 4, -3 - 3 * s, chest[0] - 6, -4 - 3 * s); c.lineTo(rump[0] + 2, -3 - 2 * s);
  c.quadraticCurveTo(rump[0] - 10, -2 - s, rump[0] - 11, -11 + s); c.fill();
  c.fillStyle = belly; oval(chest[0] - 2, -6.5 - 2.5 * s, 9, 3.5, -.1); c.fillStyle = light; oval(rump[0] + 5, -22 + 5 * s, 9, 3, -.12);
  // Near legs: the big thigh with the long hind foot, and the front leg
  c.fillStyle = dark; oval(rump[0] + 1.5, -10, 9.5, 8.5, .3 - .5 * s); c.fillStyle = fur; oval(rump[0] + .5, -11, 9, 8.2, .3 - .5 * s);
  line(6, fur, [rump[0] + 4, -6], [rump[0] + 5 - 14 * s, -3 - 2 * s], [2 - 27 * s, -2.5 - 2 * s]);
  line(3, belly, [rump[0] + 7 - 15 * s, -1.3 - 2 * s], [1 - 26 * s, -1.3 - 2 * s]);
  line(5, fur, [chest[0] + 2, -10], [9 + 17 * s, -2 - 5 * s]); line(3.5, belly, [9 + 17 * s, -1.8 - 5 * s], [11 + 17 * s, -1.8 - 5 * s]);
  // Head
  c.fillStyle = fur; oval(head[0] - 5, head[1] + 7, 8, 7, .5); oval(head[0], head[1], 9.5, 8, .25);
  c.fillStyle = light; oval(head[0] + 6, head[1] + 2.5, 5, 4.5); c.fillStyle = belly; oval(head[0] + 5, head[1] + 5.5, 4.5, 2.5);
  c.fillStyle = '#e58b8b'; oval(head[0] + 10.5, head[1] + 1 + nose, 1.8, 1.4);
  if (blink) line(1.6, '#2b1a10', [head[0] - .5, head[1] - 1], [head[0] + 4, head[1] - 1]);
  else { c.fillStyle = belly; oval(head[0] + 2, head[1] - 1.5, 3.8, 3.8); c.fillStyle = '#21130b'; oval(head[0] + 2.3, head[1] - 1.5, 2.9, 3.1); c.fillStyle = '#fff'; oval(head[0] + 3.3, head[1] - 2.7, 1.1, 1.1); }
  line(.7, '#ffffffb0', [head[0] + 8, head[1] + 4], [head[0] + 16, head[1] + 3]); line(.7, '#ffffffb0', [head[0] + 8, head[1] + 5], [head[0] + 15, head[1] + 7]);
  ear(head[0] - 2, head[1] - 5, -1.45 - 1.15 * ears, fur, '#e7a9a0');
  c.restore();
}
/** Turn: -PI/2 is upright, more negative lies back. */
function ear(x, y, turn, color, inner) {
  c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = color; oval(11, 0, 13, 4.3); c.fillStyle = inner; oval(12, .5, 9, 2); c.restore();
}
/** Sits up on its hind legs to look around, as rabbits do. */
function drawUpright() {
  const { fur, dark, light, belly } = COATS[0], sway = Math.sin(time * 2) * .05;
  c.fillStyle = '#fffdf7'; oval(-13, -7, 5.5, 5); c.fillStyle = fur; oval(-3, -10, 12, 10.5);
  c.save(); c.rotate(sway); oval(1, -21, 9, 14, .1); c.fillStyle = belly; oval(5, -19, 5, 11, .1);
  line(4, dark, [6, -25], [12, -20 + Math.sin(time * 9)]); line(4, fur, [4, -24], [11, -18 - Math.sin(time * 9)]);
  ear(1, -43, -1.9, dark, dark); c.fillStyle = fur; oval(5, -38, 9, 8); c.fillStyle = light; oval(11, -36, 5, 4.5);
  c.fillStyle = '#e58b8b'; oval(15.5, -37 + Math.sin(time * 16) * .5, 1.8, 1.4); c.fillStyle = belly; oval(7, -40, 3.8, 3.8); c.fillStyle = '#21130b'; oval(7.3, -40, 2.9, 3.1); c.fillStyle = '#fff'; oval(8.3, -41, 1.1, 1.1);
  ear(3, -44, -1.5 + Math.sin(time * 3) * .08, fur, '#e7a9a0'); c.restore();
  c.fillStyle = dark; oval(-3, -8, 8, 7, .3); c.fillStyle = fur; oval(-4, -8.5, 7.5, 6.5, .3); line(6, fur, [-4, -3], [8, -2.5]);
}

function drawHero() {
  const p = rabbit;
  if (hurtTime > 0 && Math.floor(hurtTime * 12) % 2) return;
  let sink = 0; if (travel) { const k = Math.min(1, travel.time < .35 ? travel.time / .35 : (.7 - travel.time) / .35); sink = Math.max(0, k); }
  c.save(); c.translate(p.x, p.y);
  if (p.power > 0) { c.fillStyle = '#ffe03b' + (p.power < 2 && Math.floor(p.power * 8) % 2 ? '22' : '66'); oval(0, -14, 34, 27); }
  if (!travel) { c.fillStyle = '#0002'; if (p.ground) oval(0, 1, 22, 3); }
  c.scale(p.face * (1 - .75 * sink), 1 - .75 * sink);
  if (p.dash > 0) { c.globalAlpha = .3; c.save(); c.translate(-26, 0); drawRabbit({ stretch: 1, ears: 1 }); c.restore(); c.globalAlpha = 1; }
  const blink = time % 3.1 < .12, nose = Math.sin(time * 18) * .5;
  if (p.dash > 0) drawRabbit({ stretch: 1, ears: 1 });
  else if (!p.ground) { // stretched in the leap, gathers for the landing
    const up = Math.max(-1, Math.min(1, -p.vy / 420)); drawRabbit({ stretch: .55 + .45 * up, ears: up > 0 ? 1 : .35, tilt: -.32 * up });
  } else if (Math.abs(p.vx) > 12) { // hopping: push off, stretch, land with the front feet first
    const a = gait * 2, s = .5 - .5 * Math.cos(a), air = Math.max(0, Math.sin(a - .35));
    c.translate(0, -7 * air); drawRabbit({ stretch: s, ears: .75 + .2 * Math.sin(a), tilt: -.13 * Math.cos(a - .35) * (s > .02 ? 1 : 0), blink });
  } else if (idle > 3.5 && idle % 9 > 3.5) drawUpright();
  else drawRabbit({ stretch: 0, ears: .06 * Math.sin(time * 2.2) + (time % 5 < .2 ? .2 : 0), blink, nose });
  c.restore();
}

function drawEnemy(e) {
  if (e.gone || e.x < camera.x - 60 || e.x > camera.x + view.w + 60) return;
  c.save(); c.translate(e.x, e.y); c.scale(e.dir, 1);
  const walk = e.still ? 0 : Math.sin(e.age * 12) * 4, dizzy = e.dizzy > 0;
  if (dizzy) c.scale(1.1, .62);
  const eye = (x, y) => { if (dizzy) { line(1.6, '#21130b', [x - 2, y - 2], [x + 2, y + 2]); line(1.6, '#21130b', [x + 2, y - 2], [x - 2, y + 2]); } else { c.fillStyle = '#21130b'; oval(x, y, 1.9, 2.1); c.fillStyle = '#fff'; oval(x + .7, y - .7, .7, .7); } };
  if (e.type === 'igel') {
    line(3.5, '#5a4030', [-6, -3], [-6 + walk / 2, 0]); line(3.5, '#5a4030', [6, -3], [6 - walk / 2, 0]);
    c.fillStyle = '#5a4330'; c.beginPath();
    for (let k = 0; k <= 12; k++) { const a = Math.PI + k * Math.PI / 12 * 1.02, r = 17; c.lineTo(-2 + r * Math.cos(a), -4 + r * Math.sin(a)); c.lineTo(-2 + 22 * Math.cos(a + .13), -4 + 22 * Math.sin(a + .13)); }
    c.lineTo(12, -2); c.lineTo(-16, -2); c.fill();
    c.fillStyle = '#7d6148'; for (let k = 0; k < 7; k++) line(1.4, '#a58a6c', [-13 + k * 3.5, -8 - (k % 3) * 3], [-15 + k * 3.5, -12 - (k % 3) * 3]);
    c.fillStyle = '#d9b38c'; oval(13, -7, 7, 5.5, .3); c.fillStyle = '#21130b'; oval(20, -5, 2, 1.8); eye(13, -9);
  }
  if (e.type === 'fuchs') {
    line(4, '#4a2a1a', [-10, -8], [-10 + walk, 0]); line(4, '#4a2a1a', [9, -8], [9 - walk, 0]);
    c.save(); c.translate(-15, -13); c.rotate(.25 + Math.sin(e.age * 5) * .12); c.fillStyle = '#e2711d'; oval(-11, 0, 14, 6); c.fillStyle = '#fff5e6'; oval(-21, 0, 5, 4); c.restore();
    line(4.5, '#6b3a1e', [-6, -8], [-6 - walk, 0]); line(4.5, '#6b3a1e', [12, -8], [12 + walk, 0]);
    c.fillStyle = '#e2711d'; oval(0, -13, 17, 8); c.fillStyle = '#fff5e6'; oval(6, -8, 9, 3.5);
    shape3('#4a2a1a', [11, -26], [13, -36], [18, -27]); shape3('#e2711d', [16, -27], [21, -37], [24, -26]);
    c.fillStyle = '#e2711d'; oval(18, -21, 9, 8); shape3('#fff5e6', [16, -17], [33, -17], [20, -13]); shape3('#e2711d', [20, -26], [33, -18], [18, -17]);
    c.fillStyle = '#21130b'; oval(33, -18, 2.2, 2); eye(21, -22);
  }
  if (e.type === 'kraehe') {
    const flap = dizzy ? .4 : Math.sin(e.age * 11);
    shape3('#1d2233', [-12, -10], [-28, -15], [-26, -5]); c.fillStyle = '#2b3147'; oval(0, -10, 15, 9, -.1); c.fillStyle = '#2b3147'; oval(13, -16, 8, 7);
    shape3('#f2a93b', [19, -19], [30, -14], [18, -12]); eye(15, -17);
    c.save(); c.translate(-1, -13); c.scale(1, -flap); shape3('#3d4663', [9, 0], [-4, 25], [-14, 22], [-11, 0]); c.restore();
  }
  if (e.type === 'maulwurf') {
    c.fillStyle = '#5b3a24'; oval(0, 0, 25, 7);
    const up = dizzy ? .6 : e.up || 0;
    c.save(); c.beginPath(); c.rect(-40, -60, 80, 60); c.clip(); c.translate(0, 28 * (1 - up));
    c.fillStyle = '#4b4652'; oval(0, -10, 13, 17); c.fillStyle = '#6a6473'; oval(-3, -17, 7, 7); c.fillStyle = '#f0a5a0'; oval(4, -17, 4.5, 3.5); oval(-13, -8, 5, 4); oval(13, -8, 5, 4);
    eye(-3, -21); eye(8, -22); c.restore(); c.fillStyle = '#7a5233'; oval(-13, 1, 9, 4.5); oval(12, 1, 11, 5); oval(0, 2, 9, 4);
  }
  c.restore();
  if (dizzy) for (let k = 0; k < 3; k++) { const a = e.age * 7 + k * 2.1; c.fillStyle = '#ffe03b'; oval(e.x + 15 * Math.cos(a), e.y - 27 + 4 * Math.sin(a), 2.6, 2.6); }
}

function drawPlatforms() {
  for (const m of world.platforms) {
    const { x, y } = platformAt(m, time);
    line(1.5, '#ffffff40', [m.x + m.w / 2, m.y + 7], [m.x + m.rx + m.w / 2, m.y - m.ry + 7]);
    c.fillStyle = '#4f8f36'; c.beginPath(); c.roundRect(x, y, m.w, 15, 8); c.fill(); c.fillStyle = '#86c34b'; c.beginPath(); c.roundRect(x + 2, y, m.w - 4, 8, 5); c.fill();
    line(1.4, '#4f8f36', [x + 8, y + 4], [x + m.w - 8, y + 4]);
  }
}

function drawTuft(x, y, n, high) {
  for (let i = 0; i < n; i++) { const a = hash(x + i * 7) * 2 - 1, u = hash(x * 3 + i); line(2, ['#d9a92e', '#f2cf5b', '#ffe28a'][i % 3], [x + (u - .5) * 28, y], [x + (u - .5) * 28 + a * 13, y - high * (.4 + .6 * hash(i + x))]); }
}
function drawPile(x, y) {
  c.fillStyle = '#5a3a22'; oval(x - 6, y - 4, 5, 4.4); oval(x + 6, y - 4, 5, 4.4); oval(x, y - 9, 5, 4.4);
  c.fillStyle = '#7d5433'; oval(x - 7, y - 5.4, 2, 1.5); oval(x + 5, y - 5.4, 2, 1.5); oval(x - 1, y - 10.4, 2, 1.5);
}
/** The hutch, cut open: behind it the landscape of the level. */
function drawStall(th) {
  const s = world.stall, W = STALL * T;
  c.fillStyle = th.earth[1]; c.fillRect(-400, FLOOR + 6, W + 800, 500); c.fillStyle = th.grass; c.fillRect(-400, FLOOR + 2, W + 800, 9); c.fillStyle = th.dark; c.fillRect(-400, FLOOR + 11, W + 800, 4);
  // Outside the door the heap grows
  const heap = Math.min(16, 3 + s.swept * .9); c.fillStyle = '#5a3a22'; oval(-28, FLOOR + 5 - heap * .5, 12 + heap, heap); c.fillStyle = '#7d5433'; oval(-32, FLOOR + 2 - heap, 9 + heap * .4, heap * .4);
  // Roof and back wall
  shape3('#a83c27', [-34, CEILING + 6], [W / 2, CEILING - 128], [W + 34, CEILING + 6]); shape3('#c94f33', [-18, CEILING - 4], [W / 2, CEILING - 122], [W + 18, CEILING - 4]);
  for (let y = CEILING, i = 0; y < FLOOR; y += 24, i++) { c.fillStyle = i % 2 ? '#c08a56' : '#c9945f'; c.fillRect(0, y, W, 24); c.fillStyle = '#00000014'; c.fillRect(0, y + 22, W, 2); c.fillRect(((i * 197) % 480) + 40, y, 2, 24); }
  // Window with the sky of the level
  const wx = 9 * T, wy = CEILING + 62; c.fillStyle = '#7a4d2a'; c.beginPath(); c.roundRect(wx - 34, wy - 26, 68, 52, 6); c.fill(); c.fillStyle = th.sky[0]; c.fillRect(wx - 28, wy - 20, 56, 40);
  c.fillStyle = th.orb; oval(wx + 13, wy - 7, 7, 7); c.fillStyle = th.hills[1]; oval(wx - 8, wy + 20, 24, 10); c.fillStyle = '#7a4d2a'; c.fillRect(wx - 2, wy - 22, 4, 44); c.fillRect(wx - 30, wy - 2, 60, 4); c.fillRect(wx - 28, wy + 20, 56, 12);
  // Walls and beam, door on the left
  c.fillStyle = '#8b5a33'; c.fillRect(0, CEILING, T, FLOOR - CEILING); c.fillRect(W - T, CEILING, T, FLOOR - CEILING); c.fillRect(-10, CEILING - 6, W + 20, 16);
  c.fillStyle = '#a8713f'; c.fillRect(3, CEILING + 10, 7, FLOOR - CEILING - 10); c.fillRect(W - T + 3, CEILING + 10, 7, FLOOR - CEILING - 10); c.fillRect(-10, CEILING - 6, W + 20, 5);
  c.save(); c.beginPath(); c.roundRect(-1, FLOOR - 46, T + 2, 46, [14, 14, 0, 0]); c.clip(); c.fillStyle = th.sky[1]; c.fillRect(-1, FLOOR - 46, T + 2, 46); c.fillStyle = th.hills[1]; oval(26, FLOOR - 4, 24, 22); c.fillStyle = th.hills[2]; oval(4, FLOOR, 22, 16); c.fillStyle = th.grass; c.fillRect(-1, FLOOR - 6, T + 2, 6); c.restore();
  // Water bottle and pump
  const bx = 14.9 * T, by = FLOOR - 118; line(4, '#8a949c', [bx, by + 46], [bx, by + 58], [bx - 9, by + 66]);
  c.fillStyle = '#e8f6fb99'; c.beginPath(); c.roundRect(bx - 13, by - 6, 26, 52, 8); c.fill(); const h = 44 * s.water / 3; if (h) { c.fillStyle = '#4db6e2'; c.beginPath(); c.roundRect(bx - 11, by + 44 - h, 22, h, 5); c.fill(); }
  line(2, '#ffffffb0', [bx - 7, by + 2], [bx - 7, by + 34]); c.fillStyle = '#3d7bb0'; c.fillRect(bx - 9, by - 12, 18, 8);
  const down = s.pumped > 0 ? 9 : 0; line(6, '#5f6d78', [PUMP, FLOOR], [PUMP, FLOOR - 16 + down]); c.fillStyle = '#7b8a96'; c.beginPath(); c.roundRect(PUMP - 13, FLOOR - 11, 26, 11, 4); c.fill(); line(5, '#7b8a96', [PUMP - 10, FLOOR - 7], [PUMP - 21, FLOOR - 7], [PUMP - 21, FLOOR - 2]);
  c.fillStyle = s.water < 3 ? '#e5484d' : '#7cb342'; c.beginPath(); c.roundRect(PUMP - 17, FLOOR - 24 + down, 34, 9, 4.5); c.fill(); c.fillStyle = '#ffffff55'; c.fillRect(PUMP - 12, FLOOR - 22.5 + down, 20, 2.5);
  // Floor, straw and shelves
  c.fillStyle = '#7a4d2a'; c.fillRect(0, FLOOR, W, 13); c.fillStyle = '#99663b'; c.fillRect(0, FLOOR, W, 5);
  for (let x = 1; x < STALL - 1; x++) {
    if (s.straw[x] === 2) { c.fillStyle = '#e3b63c'; c.fillRect(x * T - .5, FLOOR - 4, T + 1, 9); drawTuft(x * T + 16, FLOOR + 1, 9, 13); }
    else if (s.straw[x] === 1) { c.fillStyle = '#e3b63c'; oval(x * T + 16, FLOOR - 4, 11, 7); drawTuft(x * T + 16, FLOOR, 12, 24); }
    else { c.fillStyle = '#5c3a2055'; oval(x * T + 8 + 16 * hash(x), FLOOR + 3, 9, 2); }
  }
  for (const x of [5, 10]) { c.fillStyle = '#7a4d2a'; c.beginPath(); c.roundRect(x * T, SHELF, 3 * T, 12, 5); c.fill(); c.fillStyle = '#b98251'; c.fillRect(x * T + 3, SHELF + 1, 3 * T - 6, 4); line(4, '#7a4d2a', [x * T + 12, SHELF + 24], [x * T + 12, SHELF + 8], [x * T + 26, SHELF + 11]); line(4, '#7a4d2a', [x * T + 84, SHELF + 24], [x * T + 84, SHELF + 8], [x * T + 70, SHELF + 11]); }
  for (const b of s.bales) {
    line(2.5, '#8a6a3a', [b.x, CEILING + 8], [b.x, b.done ? CEILING + 34 : b.y - 34]); if (b.done) continue;
    c.save(); c.translate(b.x, CEILING + 8); c.rotate(calm ? 0 : Math.sin(time * 1.7 + b.x) * .05); const y = b.y - CEILING - 8;
    c.fillStyle = '#d9a92e'; c.beginPath(); c.roundRect(-27, y - 34, 54, 34, 6); c.fill(); c.fillStyle = '#f2cf5b'; c.beginPath(); c.roundRect(-25, y - 33, 50, 14, 5); c.fill();
    for (let i = 0; i < 12; i++) line(1.4, i % 2 ? '#b98a1e' : '#ffe28a', [-22 + i * 3.7, y - 28 + 20 * hash(i)], [-17 + i * 3.7, y - 26 + 20 * hash(i)]);
    line(2.5, '#a3472f', [-13, y - 34], [-13, y]); line(2.5, '#a3472f', [13, y - 34], [13, y]); c.restore();
  }
  for (const m of s.mates) {
    c.save(); c.translate(m.x, m.y); let up = 7 * Math.max(0, Math.sin(m.hop - .35)), turn = 0;
    if (s.over && s.brooms) { const q = (s.over * 1.5 + m.coat * .3) % 1; up = 34 * 4 * q * (1 - q); turn = Math.sin(q * 2 * Math.PI) * .7; } // a leap of joy
    c.fillStyle = '#0002'; oval(0, 1, 17, 2.5); c.translate(0, -up); c.scale(m.dir * .8, .8); drawRabbit({ stretch: s.over && s.brooms ? .8 : m.stretch, coat: m.coat, tilt: turn, ears: m.stretch * .6, nose: Math.sin(time * 18 + m.coat) * .6, blink: (time + m.coat) % 3.4 < .12 }); c.restore();
  }
  for (const q of s.piles) { if (!q.fly) drawPile(q.x, q.y); else { const k = q.fly; drawPile(q.x + (-24 - q.x) * k, q.y + (FLOOR - q.y) * k - 120 * k * (1 - k) * (.5 + q.x / 400)); } }
}

function drawBubble() {
  if (!bubble) return;
  c.font = '700 13px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; c.textAlign = 'center';
  const lines = [''], limit = Math.min(230, view.w - 40);
  for (const word of bubble.text.split(' ')) { const next = (lines.at(-1) + ' ' + word).trim(); if (c.measureText(next).width > limit) lines.push(word); else lines[lines.length - 1] = next; }
  const w = Math.max(...lines.map(l => c.measureText(l).width)) + 22, h = lines.length * 17 + 12;
  const bx = (bubble.x ?? rabbit.x) - camera.x, by = (bubble.y ?? rabbit.y - 44) - camera.y, x = Math.max(w / 2 + 8, Math.min(view.w - w / 2 - 8, bx)), y = Math.max(56, by - h - 10);
  c.fillStyle = '#fff8e7'; c.beginPath(); c.roundRect(x - w / 2, y, w, h, 11); c.fill(); shape3('#fff8e7', [bx - 6, y + h - 1], [bx + 6, y + h - 1], [bx, y + h + 8]);
  c.fillStyle = '#3a2415'; lines.forEach((l, i) => c.fillText(l, x, y + 20 + i * 17));
}

function draw() {
  const area = world.areas.find(a => rabbit.x >= a.x0 && rabbit.x < a.x1), th = THEMES[world.theme];
  const wantX = rabbit.x + rabbit.face * 34 - view.w / 2, wantY = rabbit.y - view.h * .6;
  if (!camera) camera = { x: wantX, y: wantY };
  camera.x += (wantX - camera.x) * .09; camera.y += (wantY - camera.y) * .09;
  camera.x = area.x1 - area.x0 < view.w ? (area.x0 + area.x1 - view.w) / 2 : Math.max(area.x0, Math.min(area.x1 - view.w, camera.x));
  camera.y = Math.min(HEIGHT - view.h, camera.y); // the sky may go on forever
  c.setTransform(view.scale, 0, 0, view.scale, 0, 0);
  if (area.cave) { c.fillStyle = '#2b1a10'; c.fillRect(0, 0, view.w, view.h); } else drawSky(th, camera.x);
  const k = view.scale, jolt = shake > 0 && !calm ? Math.sin(time * 70) * shake * 14 : 0;
  c.setTransform(k, 0, 0, k, -Math.round(camera.x * k + jolt), -Math.round(camera.y * k));
  if (area.cave) { c.fillStyle = '#4a2f1d'; c.fillRect(area.x0 + T, HEIGHT - 9 * T, area.x1 - area.x0 - 2 * T, 6 * T); c.fillStyle = '#5d3d27'; for (let i = 0; i < 26; i++) oval(area.x0 + T + 20 + hash(i) * (area.x1 - area.x0 - 2 * T - 40), HEIGHT - 8.7 * T + hash(i + 9) * 5.3 * T, 7, 4); }
  if (world.stall) drawStall(th); else drawTiles(th, area);
  drawItems(false); drawPlatforms();
  world.enemies.forEach(drawEnemy); drawItems(true); drawHero();
  for (const q of particles) { c.globalAlpha = 1 - q.age / q.life; c.fillStyle = q.color; if (q.text) { c.font = `800 ${q.size}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#3a2415'; c.strokeText(q.text, q.x, q.y); c.fillText(q.text, q.x, q.y); } else oval(q.x, q.y, q.size, q.size); } c.globalAlpha = 1;
  c.setTransform(k, 0, 0, k, 0, 0);
  if (world.theme === 'autumn' && !area.cave && !world.stall && !calm) for (let i = 0; i < 12; i++) { const x = ((hash(i) * 900 - camera.x * .8 + Math.sin(time + i) * 20) % (view.w + 40) + view.w + 40) % (view.w + 40) - 20, y = (hash(i + 20) * 600 + time * (22 + i * 2)) % (view.h + 20) - 10; c.fillStyle = th.leaf[i & 1]; oval(x, y, 4, 2, time * 2 + i); }
  if (world.theme === 'night' && !area.cave && !world.stall) for (let i = 0; i < 9; i++) { const x = ((hash(i) * 900 - camera.x * .9 + Math.sin(time * .7 + i) * 26) % view.w + view.w) % view.w, y = view.h * (.3 + .45 * hash(i + 3)) + Math.sin(time + i * 2) * 14; c.fillStyle = '#f7ff9a33'; oval(x, y, 6, 6); c.fillStyle = '#fbffcf'; oval(x, y, 1.7, 1.7); }
  drawBubble();
  if (travel) { const dark = 1 - Math.abs(travel.time - .35) / .35; c.fillStyle = `rgba(20,11,5,${Math.max(0, Math.min(1, dark * 1.4))})`; c.fillRect(0, 0, view.w, view.h); }
}

// ---------------------------------------------------------------- Screens

const icon = (paint, color) => `<svg viewBox="0 0 24 24">${paint}</svg>`;
const HEART = icon('<path fill="#e5484d" d="M12 21C3 14 2 10 2 7.5a5 5 0 0 1 10-1.5 5 5 0 0 1 10 1.5C22 10 21 14 12 21z"/>');
const CARROT = icon('<path fill="#58a83a" d="M14 8l1-7 2 4 5-3-3 5 4 2-7 1z"/><path fill="#f57f17" d="M10 6c4-1 8 3 8 7-2 5-10 8-16 9 1-6 3-14 8-16z"/>');
const STICK = icon('<g transform="rotate(35 12 12)"><path stroke="#d9b98a" stroke-width="2.6" d="M12 16v7"/><rect x="7.5" y="0" width="9" height="18" rx="4.5" fill="#b9762f"/><g fill="#ffe9a8"><circle cx="10.5" cy="4" r="1.2"/><circle cx="13.5" cy="11" r="1.2"/><circle cx="10.5" cy="14" r="1.2"/></g><g fill="#8bc34a"><circle cx="13.7" cy="6.5" r="1.2"/><circle cx="10.4" cy="9" r="1.2"/></g></g>');
const BROOM = icon('<g transform="rotate(35 12 12)"><path stroke="#a86f3f" stroke-width="2.6" stroke-linecap="round" d="M12 1v11"/><path fill="#ffc52e" d="M8 12h8l3 11H5z"/><path fill="#e5484d" d="M7.6 13h8.8l.6 2.5H7z"/><path stroke="#d99a10" stroke-width="1.2" d="M9.5 17l-1 5M12 17v5M14.5 17l1 5"/></g>');
const CLOCK = icon('<circle cx="12" cy="13" r="9" fill="#e8751a"/><circle cx="12" cy="13" r="6.5" fill="#fff"/><path stroke="#3a2415" stroke-width="2" stroke-linecap="round" fill="none" d="M12 9v4l3 2"/>');
const PILE = icon('<g fill="#5a3a22"><ellipse cx="7" cy="16.5" rx="5" ry="4.5"/><ellipse cx="17" cy="16.5" rx="5" ry="4.5"/><ellipse cx="12" cy="9" rx="5" ry="4.5"/></g>');
const STRAW = icon('<path stroke="#d9a92e" stroke-width="2.6" stroke-linecap="round" d="M12 21V4M9 21 4 7M15 21l5-14M10 21 8 5M14 21l2-16"/><path stroke="#a3472f" stroke-width="3" d="M8 16h8"/>');
const DROP = icon('<path fill="#4db6e2" d="M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z"/>');
const some = (svg, count) => [0, 1, 2].map(i => i < count ? svg : svg.replace('<svg', '<svg class="off"')).join('');

function showHud() {
  const s = world.stall; document.body.classList.toggle('stall', !!s);
  if (s) {
    $('clock').innerHTML = CLOCK + `<span>${Math.max(0, Math.ceil(s.left))}</span>`; $('clock').classList.toggle('hurry', s.left <= 10);
    const task = (svg, text, done) => `<span class="${done ? 'done' : ''}">${svg}${done ? '✓' : text}</span>`;
    $('tasks').innerHTML = task(PILE, dirt(s), !dirt(s)) + task(STRAW, Math.round(strawDone(s) * 100) + '%', strawDone(s) === 1) + task(DROP, s.water + '/3', s.water >= 3); return;
  }
  $('hearts').innerHTML = some(HEART, hearts); $('hearts').ariaLabel = hearts + ' von 3 Herzen';
  $('found').innerHTML = some(STICK, sticks); $('found').ariaLabel = sticks + ' von 3 Knabberstangen'; $('count').textContent = carrots;
}
function setMode(next) {
  mode = next;
  $('title').classList.toggle('show', mode === 'title'); $('panel').classList.toggle('show', mode === 'pause' || mode === 'done');
  $('hud').style.display = $('pads').style.display = mode === 'title' ? 'none' : '';
  releaseAll(); resize();
}
function showTitle() {
  begin(Math.min(2, Object.keys(best).length ? level : 0)); setMode('title');
  $('levels').innerHTML = LEVELS.map((l, i) => { const open = i === 0 || best[i - 1] !== undefined; return `<button id="level${i}" style="background:${l.color}" ${open ? '' : 'disabled'}><b>${l.name}</b>${open ? `<span class="sticks">${some(STICK, best[i] || 0)}</span>${best[i] === undefined ? '' : `<span class="sticks">${some(BROOM, brooms[i] || 0)}</span>`}` : '<small>noch zu</small>'}</button>`; }).join('');
  LEVELS.forEach((l, i) => $('level' + i).onclick = () => { wakeAudio(); begin(i); setMode('play'); });
  const done = Object.keys(best).map(Number); $('clean').style.display = done.length ? '' : 'none';
  $('clean').onclick = () => { wakeAudio(); beginStall(Math.max(...done)); setMode('play'); };
}
function showPanel(title, text, go, done) {
  $('ptitle').textContent = title; $('ptext').textContent = text; $('pgo').textContent = go; $('psticks').innerHTML = done ? some(world.stall ? BROOM : STICK, world.stall ? world.stall.brooms : sticks) : '';
  $('psound').textContent = sound ? 'Ton aus' : 'Ton an'; setMode(done ? 'done' : 'pause');
}
function pause() { if (mode === 'play') showPanel('Pause', 'Hoppel macht kurz ein Nickerchen.', 'Weiter', false); }
function finish() {
  best[level] = Math.max(best[level] || 0, sticks); save('best', best);
  const last = level === LEVELS.length - 1;
  showPanel(last && sticks === 3 ? 'Meisterhase!' : last ? 'Alle Wege geschafft!' : 'Zu Hause!',
    `${carrots} von ${world.total} Karotten und ${sticks} von 3 Knabberstangen gesammelt. Aber wie sieht es hier aus?!`, 'Stall putzen', true);
}
function finishStall() {
  const s = world.stall, last = level === LEVELS.length - 1;
  brooms[level] = Math.max(brooms[level] || 0, s.brooms); save('brooms', brooms);
  showPanel(['Noch etwas wuschelig', 'Schon besser!', 'Schön sauber!', 'Blitzblank!'][s.brooms],
    s.full ? `Alles sauber, und noch ${Math.ceil(s.left)} Sekunden übrig!` : `${s.swept} Häufchen gefegt, ${Math.round(strawDone(s) * 100)} % Stroh verteilt, Wasser ${s.water} von 3.`, last ? 'Übersicht' : 'Nächster Weg', true);
}
$('pause').onclick = pause;
$('pmenu').onclick = showTitle;
$('pagain').onclick = () => { if (world.stall) beginStall(level); else begin(level); setMode('play'); };
$('pgo').onclick = () => { wakeAudio(); if (mode === 'pause') setMode('play'); else if (!world.stall) { beginStall(level); setMode('play'); } else if (level === LEVELS.length - 1) showTitle(); else { begin(level + 1); setMode('play'); } };
$('psound').onclick = () => { sound = !sound; save('sound', sound); wakeAudio(); $('psound').textContent = sound ? 'Ton aus' : 'Ton an'; };

// ---------------------------------------------------------------- Input

const touches = new Map(), keys = new Set();
let pads = {};
function press(name) { if (name === 'jump') input.jumpPressed = true; if (name === 'dash') input.dashPressed = true; }
/** The areas are much larger than the buttons, and a thumb may slide from one to the other. */
function zone(x, y) {
  if (x < innerWidth * .46) return x < pads.middle ? 'left' : 'right';
  const near = b => Math.hypot(x - b.x, y - b.y) / b.r;
  return near(pads.jump) < near(pads.dash) ? 'jump' : 'dash';
}
function readInput() {
  const on = new Set(touches.values());
  const left = on.has('left') || keys.has('ArrowLeft') || keys.has('KeyA'), right = on.has('right') || keys.has('ArrowRight') || keys.has('KeyD');
  input.x = right - left;
  input.jump = on.has('jump') || keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW');
  for (const [id, name] of [['pl', 'left'], ['pr', 'right'], ['pj', 'jump'], ['pa', 'dash']]) $(id).classList.toggle('on', on.has(name));
}
function releaseAll() { touches.clear(); keys.clear(); input.jumpPressed = input.dashPressed = false; readInput(); }
function touch(event) {
  if (event.target.closest('button, .screen')) return;
  if (event.type === 'pointerdown') wakeAudio();
  if (mode !== 'play') return;
  event.preventDefault();
  const old = touches.get(event.pointerId);
  if (event.type === 'pointermove' && !old) return;
  const now = zone(event.clientX, event.clientY);
  // Only the direction may change while sliding, otherwise a jump could turn into a dash.
  if (old && (old === 'jump' || old === 'dash' || now === 'jump' || now === 'dash')) return;
  touches.set(event.pointerId, now); if (!old) press(now); readInput();
}
const lift = event => { if (touches.delete(event.pointerId)) readInput(); };
addEventListener('pointerdown', touch); addEventListener('pointermove', touch);
addEventListener('pointerup', lift); addEventListener('touchend', wakeAudio); addEventListener('pointercancel', lift);
// Keeps iPhones from scrolling, zooming or showing the magnifier.
document.addEventListener('touchstart', e => { if (!e.target.closest('button, .screen')) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if (!e.target.closest('.screen')) e.preventDefault(); }, { passive: false });
for (const name of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(name, e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.repeat) { if (mode === 'play') e.preventDefault(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'pause') setMode('play'); return; }
  if (mode !== 'play' || e.metaKey || e.ctrlKey) return;
  wakeAudio(); keys.add(e.code);
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) press('jump');
  if (['ShiftLeft', 'ShiftRight', 'KeyX', 'ArrowDown', 'KeyS'].includes(e.code)) press('dash');
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  readInput();
});
addEventListener('keyup', e => { keys.delete(e.code); readInput(); });
addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); audio?.suspend().catch(() => {}); } });

// ---------------------------------------------------------------- Size and loop

function resize() {
  const W = innerWidth, H = innerHeight, portrait = H > W && mode !== 'title', high = portrait ? Math.round(H * .6) : H, dpr = Math.min(devicePixelRatio || 1, 2.5);
  document.body.classList.toggle('portrait', portrait);
  $('soil').style.height = H - high + 'px';
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(high * dpr); canvas.style.width = W + 'px'; canvas.style.height = high + 'px';
  const scale = Math.min(W / 340, high / 290); view = { w: W / scale, h: high / scale, scale: scale * dpr }; camera = null;
  const r = Math.min(46, W * .105, H * .125), css = getComputedStyle($('hud')), edgeL = Math.max(18, parseFloat(css.paddingLeft)), edgeR = Math.max(18, parseFloat(css.paddingRight));
  const y = portrait ? high + (H - high) * .46 : H - r - 24;
  const set = (id, x, py, radius) => Object.assign($(id).style, { left: x - radius + 'px', top: py - radius + 'px', width: 2 * radius + 'px', height: 2 * radius + 'px' });
  const lx = edgeL + r, rx = lx + 2 * r + 12, big = r * 1.18, jx = W - edgeR - big, dx = jx - (portrait ? big * 1.15 : big + r + 14), dy = y + (portrait ? big * 1.9 : 4);
  set('pl', lx, y, r); set('pr', rx, y, r); set('pj', jx, y - (portrait ? 14 : 12), big); set('pa', dx, dy, r * .92);
  pads = { middle: (lx + rx) / 2, jump: { x: jx, y: y - 12, r: big }, dash: { x: dx, y: dy, r } };
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));

const STEP = 1 / 120;
let last = 0, rest = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const seconds = Math.min(.05, (now - last) / 1000); last = now;
  if (mode === 'play') { playTune(world.stall ? 'stall' : world.theme); for (rest += seconds; rest >= STEP && mode === 'play'; rest -= STEP) update(STEP); }
  else if (mode === 'title') { // the rabbit hops through the meadow behind the title
    time += seconds; idle += seconds; const lap = time % 14; rabbit.vx = lap < 5 ? 95 : 0; gait += rabbit.vx ? seconds * 4.6 : 0; if (lap < 5) { rabbit.x = 2.5 * T + lap * 62; idle = 0; }
  }
  draw();
}

$('carrotIcon').innerHTML = CARROT;
/** For checking the game with a program. */
self.hoppel = { LEVELS, makeWorld, moveRabbit, newRabbit, platformAt, begin, beginStall, setMode, update, draw, input, T, HEIGHT,
  state: () => ({ mode, rabbit, world, hearts, carrots, sticks, level, time, start, ending }) };

function boot(saved) {
  showTitle();
  if (saved && saved.mode !== 'title' && LEVELS[saved.level]) { if (saved.stall) beginStall(saved.level); else begin(saved.level, saved.start); setMode('play'); pause(); }
  requestAnimationFrame(frame);
}
const hot = self.claude?.hot;
hot?.snapshot?.(() => ({ mode, level, start, stall: !!world.stall }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
