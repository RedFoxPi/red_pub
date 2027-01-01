'use strict';
// The rules of the rocket ride, without any drawing. The rocket flies along a track and can move sideways.
// A hidden path through the planets is laid first; planets never touch it, and most stars lie on it.
const Ride = (() => {
  const SECONDS = 60, FINALE = 3, EDGE = 4.2, STEP = 10, SIGHT = 95, LOST = 10, CARROT = 5;
  const speed = t => 12 + 12 * Math.min(1, t / SECONDS), END = 18 * SECONDS;

  const create = (random = Math.random) => ({ t: 0, x: 0, vx: 0, dist: 0, stars: 0, hits: 0, hurt: 0, things: [], path: [0, 0, 0, 0], row: 0, carrot: 3, done: false, random });
  /** Where the hidden path is at a distance. */
  function pathAt(r, at) {
    const i = Math.max(0, Math.min(r.path.length - 2, Math.floor(at / STEP))), k = Math.max(0, Math.min(1, at / STEP - i));
    return r.path[i] + (r.path[i + 1] - r.path[i]) * (1 - Math.cos(Math.PI * k)) / 2;
  }
  function addRow(r) {
    const { random } = r, row = r.row++, from = row * STEP, old = r.path.at(-1);
    let next; do next = (random() * 2 - 1) * 3.6; while (Math.abs(next - old) > 3.8); r.path.push(next);
    if (row < 3 || from > END - 25) return;
    const planets = [], wish = 1 + (random() < .3 + from / END) + (random() < from / END - .35);
    for (let tries = 0; planets.length < wish && tries < 40; tries++) {
      const p = { kind: 'planet', at: from + random() * STEP, x: (random() * 2 - 1) * 4.6, r: .85 + random() * .75, look: Math.floor(random() * 6), turn: random() * 6 };
      let free = true; for (let a = p.at - 5; a <= p.at + 5; a += .5) if (Math.hypot(pathAt(r, a) - p.x, a - p.at) < p.r + 1.05) free = false;
      if (free && r.things.every(o => o.kind !== 'planet' || Math.hypot(o.x - p.x, o.at - p.at) > o.r + p.r + .4)) { planets.push(p); r.things.push(p); }
    }
    if (random() < .78) for (let i = 0; i < 3; i++) { const at = from + (i + .5) * STEP / 3; r.things.push({ kind: 'star', at, x: pathAt(r, at) }); }
    if (--r.carrot <= 0) for (let tries = 0; tries < 30; tries++) { // worth a detour
      const at = from + random() * STEP, x = (random() * 2 - 1) * 3.9;
      if (Math.abs(x - pathAt(r, at)) > 1.6 && r.things.every(o => o.kind !== 'planet' || Math.hypot(o.x - x, o.at - at) > o.r + .9)) { r.things.push({ kind: 'carrot', at, x }); r.carrot = 4; break; }
    }
  }
  /** Moves on by dt seconds towards the sideways target; returns what happened: 'star', 'carrot', 'bump', 'finale', 'done'. */
  function step(r, dt, target) {
    const events = []; if (r.done) return events;
    const before = r.t; r.t += dt; r.dist += speed(r.t) * dt; r.hurt = Math.max(0, r.hurt - dt);
    r.vx = Math.max(-15, Math.min(15, (Math.max(-EDGE, Math.min(EDGE, target)) - r.x) * 11)); r.x += r.vx * dt;
    while (r.row * STEP < r.dist + SIGHT) addRow(r);
    for (const o of r.things) {
      const ahead = o.at - r.dist; if (o.gone || ahead > 3) continue;
      if (o.kind === 'planet') { if (!r.hurt && Math.hypot(o.x - r.x, ahead) < o.r + .42) { r.hurt = 1.6; r.hits++; r.stars = Math.max(0, r.stars - LOST); events.push('bump'); } }
      else if (Math.abs(ahead) < 1 && Math.abs(o.x - r.x) < 1.05) { o.gone = true; r.stars += o.kind === 'carrot' ? CARROT : 1; events.push(o.kind); }
    }
    r.things = r.things.filter(o => !o.gone && o.at > r.dist - 14);
    if (before < SECONDS && r.t >= SECONDS) events.push('finale');
    if (r.t >= SECONDS + FINALE) { r.done = true; events.push('done'); }
    return events;
  }
  return { SECONDS, FINALE, EDGE, LOST, CARROT, create, step, pathAt };
})();
if (typeof module !== 'undefined') module.exports = Ride;
