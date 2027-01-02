'use strict';
// The rules of the Reithalle, without any picture. Lengths in metres, time in seconds. A horse looks along
// (sin a, cos a) on the ground, which is x and z. It rides along its path and then straight on.
const Hall = (() => {
  const SHORT = 9, LONG = 17, AHEAD = 10, MAX = 6; // half the sides of the hall; seconds that can be drawn; horses
  const GAITS = [{ id: 'schritt', name: 'Schritt', speed: 1.7 }, { id: 'trab', name: 'Trab', speed: 2.8 }, { id: 'galopp', name: 'Galopp', speed: 3.9 }];
  const ROUND = .56, ENDS = [1.3, .32, -.68]; // a horse is three circles in a row: head, chest, back
  const KEEP = 1.95, RAW = .7; // paths stay this far from the walls; distance of the points taken from the finger
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, m) => Math.max(-m, Math.min(m, v));
  /** The horses get a little faster: by a fifth each minute, at most by three fifths. */
  const speedOf = g => g.speed * Math.min(1.6, 1 + g.t / 300);

  function create(count, gait, wide = false, random = Math.random) {
    const g = { t: 0, count, gait, speed: GAITS[gait].speed, hx: wide ? LONG : SHORT, hz: wide ? SHORT : LONG, horses: [], crash: null };
    // Nobody may run into something in the first seconds, even if nothing is drawn.
    for (let tries = 0, calm = 5; ; tries++) {
      if (tries > 3000) { tries = 0; calm -= .25; }
      g.horses = [];
      for (let i = 0, more = 0; i < count && more < 900; more++) {
        const a = random() * 2 * Math.PI, h = { x: (random() * 2 - 1) * (g.hx - 2.5), z: (random() * 2 - 1) * (g.hz - 2.5), a, dir: a, path: [], raw: null, full: false, phase: random() * 6 }, way = g.speed * calm + 1.6;
        const free = Math.abs(h.x + Math.sin(a) * way) < g.hx && Math.abs(h.z + Math.cos(a) * way) < g.hz; if (calm > 1 && (!free || g.horses.some(o => dist(h, o) < 4))) continue; g.horses.push(h); i++;
      }
      if (g.horses.length === count && foresee(g, calm, .3).every(t => t === Infinity)) return g;
    }
  }
  function move(h, way, dt) {
    while (way > 0 && h.path.length) {
      const p = h.path[0], d = dist(h, p); if (d > 1e-4) h.dir = Math.atan2(p.x - h.x, p.z - h.z);
      if (d > way) { h.x += Math.sin(h.dir) * way; h.z += Math.cos(h.dir) * way; way = 0; } else { h.x = p.x; h.z = p.z; way -= d; h.path.shift(); }
    }
    h.x += Math.sin(h.dir) * way; h.z += Math.cos(h.dir) * way;
    const turn = Math.atan2(Math.sin(h.dir - h.a), Math.cos(h.dir - h.a)); h.a += Math.max(-7 * dt, Math.min(7 * dt, turn)); // the body follows a little later
  }
  /** Who touches what: { horses: [i] or [i, k], x, z } or null. */
  function touch(g, horses = g.horses, spare = 0) {
    const spots = horses.map(h => ENDS.map(e => ({ x: h.x + Math.sin(h.a) * e, z: h.z + Math.cos(h.a) * e })));
    for (let i = 0; i < horses.length; i++) {
      for (const p of spots[i]) if (Math.abs(p.x) > g.hx - ROUND - spare || Math.abs(p.z) > g.hz - ROUND - spare) return { horses: [i], x: clamp(p.x, g.hx), z: clamp(p.z, g.hz) };
      for (let k = 0; k < i; k++) if (dist(horses[i], horses[k]) < 4) for (const p of spots[i]) for (const q of spots[k]) if (dist(p, q) < 2 * ROUND + spare) return { horses: [k, i], x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
    }
    return null;
  }
  /** For each horse the seconds until it touches something if nobody draws, or Infinity. */
  function foresee(g, seconds, spare = .08) { // the spare room covers what happens between two steps
    const out = g.horses.map(() => Infinity), v = speedOf(g), all = g.horses.map(h => ({ x: h.x, z: h.z, a: h.a, dir: h.dir, path: h.path.slice() })), dt = .1;
    for (let t = dt; t <= seconds; t += dt) { for (const h of all) move(h, v * dt, dt); const c = touch(g, all, spare); if (c) { for (const i of c.horses) out[i] = t; break; } }
    return out;
  }
  /** Moves on; returns the crash if there is one. */
  function step(g, dt) {
    if (g.crash) return g.crash; g.t += dt; const v = speedOf(g);
    for (const h of g.horses) { move(h, v * dt, dt); h.phase += v * dt; }
    return g.crash = touch(g);
  }

  // Drawing: a new path replaces the old one as soon as the finger has left the horse.
  const begin = h => { h.raw = []; h.full = false; }, end = h => { h.raw = null; };
  const length = h => { let l = 0, a = h; for (const p of h.path) { l += dist(a, p); a = p; } return l; };
  /** The finger is at a point. Returns false when the path has reached its ten seconds. */
  function draw(g, h, x, z) {
    if (!h.raw || h.full) return !h.full; const p = { x: clamp(x, g.hx - KEEP), z: clamp(z, g.hz - KEEP) }, { raw } = h;
    if (!raw.length) { if (dist(h, p) < 1.3) return true; raw.push({ x: h.x, z: h.z }); h.path = []; }
    const before = raw.at(-1); if (dist(before, p) < RAW) return true; raw.push(p);
    // Rounded: from the middle of one piece to the middle of the next
    const from = raw.length > 2 ? mid(raw.at(-3), before) : before, to = mid(before, p), n = Math.max(2, Math.ceil(dist(from, to) / .4));
    for (let i = 1; i <= n; i++) { const k = i / n, a = (1 - k) ** 2, b = 2 * k * (1 - k), c = k * k; h.path.push({ x: a * from.x + b * before.x + c * to.x, z: a * from.z + b * before.z + c * to.z }); }
    let over = length(h) - speedOf(g) * AHEAD; if (over < 0) return true;
    while (h.path.length > 1) { const e = h.path.at(-1), d = h.path.at(-2), l = dist(d, e); if (l > over) { e.x += (d.x - e.x) * over / l; e.z += (d.z - e.z) * over / l; break; } over -= l; h.path.pop(); }
    h.full = true; return false;
  }
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
  return { GAITS, MAX, AHEAD, KEEP, create, step, foresee, touch, begin, draw, end, length, speedOf };
})();
if (typeof module !== 'undefined') module.exports = Hall;
