'use strict';
// Reithalle: horses ride straight on; a finger draws the way they shall take. rules.js has the rules, scene.js the 3D pictures.
{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem('reithalle.' + key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem('reithalle.' + key, JSON.stringify(value)); } catch { /* plays without it */ } };
const records = load('records', {}); // "horses-gait": seconds
let count = Math.max(1, Math.min(Hall.MAX, load('count', 2) | 0)), gait = Math.max(0, Math.min(2, load('gait', 0) | 0)), sound = load('sound', true), audio = null;
const key = (n = count, g = gait) => `${n}-${Hall.GAITS[g].id}`;
const clock = t => { const tenths = Math.floor(t * 10 + 1e-6), m = Math.floor(tenths / 600), s = tenths % 600; return m ? `${m}:${String(Math.floor(s / 10)).padStart(2, '0')},${s % 10}` : `${Math.floor(s / 10)},${s % 10}`; }, words = t => clock(t) + (t < 60 ? ' Sekunden' : ' Minuten');

// ---------------------------------------------------------------- Sound

function wakeAudio() {
  if (!audio) { const A = self.AudioContext || self.webkitAudioContext; if (A) try { audio = new A(); } catch { return; } }
  if (audio && audio.state !== 'running') audio.resume().catch(() => {});
}
function tone(from, to, length, volume = .1, type = 'triangle', delay = 0) {
  if (!audio || !sound) return; const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(volume, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + length); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length + .02);
}
/** A whinny: a high trembling tone that falls. */
function whinny(high = 1) {
  if (!audio || !sound) return; const t = audio.currentTime, o = audio.createOscillator(), v = audio.createOscillator(), d = audio.createGain(), f = audio.createBiquadFilter(), g = audio.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(620 * high, t); o.frequency.linearRampToValueAtTime(1050 * high, t + .16); o.frequency.exponentialRampToValueAtTime(420 * high, t + 1.05); v.frequency.setValueAtTime(15, t); v.frequency.linearRampToValueAtTime(9, t + 1); d.gain.value = 95 * high; v.connect(d).connect(o.frequency);
  f.type = 'bandpass'; f.frequency.value = 1300 * high; f.Q.value = 1.1; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.17, t + .07); g.gain.setValueAtTime(.15, t + .5); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1); o.connect(f).connect(g).connect(audio.destination); for (const x of [o, v]) { x.start(t); x.stop(t + 1.15); }
}
const chime = (notes, gap = .1) => notes.forEach((f, i) => tone(f, f, .24, .11, 'triangle', i * gap));
const sfx = { hoof: n => tone(n % 2 ? 330 : 260, 120, .055, .05, 'sine'), pick: i => tone(520 + 60 * i, 660 + 60 * i, .09, .09), full: () => tone(700, 500, .08, .06), count: () => tone(440, 440, .14, .11), go: () => chime([660, 880], .12), crash: () => tone(150, 60, .3, .2), win: () => chime([523, 659, 784, 1047, 784, 1047, 1319], .12) };

// ---------------------------------------------------------------- Game

const INTRO = 4.2, LOOK = 1.1; // seconds from the first picture to the start, and how long the camera stays with the head
let view = 'home', g = null, intro = 0, crash = null, now = 0, appeared = 0, hint = false, rings = [], ringAt = 0, hoof = 0, sayTimer = 0, W = 390, H = 400, top = 60;
const fingers = new Map(), hops = []; // pointer: horse that it draws for; when a horse joined on the start screen
const scene = Scene.create($('hall'));

function show(next) { view = next; document.body.dataset.view = next; appeared = performance.now(); resize(); }
function say(text, length = 2.4, big = false) { $('big').textContent = text; $('big').className = (big ? 'count ' : '') + 'on'; sayTimer = length; }

function drawHome() {
  $('counts').innerHTML = Array.from({ length: Hall.MAX }, (_, i) => `<button data-n="${i + 1}" aria-pressed="${i + 1 === count}" aria-label="${i ? i + 1 + ' Pferde' : '1 Pferd'}">${i + 1}</button>`).join('');
  $('gaits').innerHTML = Hall.GAITS.map((s, i) => `<button data-g="${i}" aria-pressed="${i === gait}">${s.name}<small>${['langsam', 'flott', 'schnell'][i]}</small></button>`).join('');
  $('record').textContent = records[key()] ? 'Rekord: ' + words(records[key()]) : 'Noch kein Rekord';
}
function choose(n, s) { for (let i = count; i < n; i++) hops[i] = now + (i - count) * .08; count = n; gait = s; save('count', n); save('gait', s); drawHome(); }
$('counts').onclick = e => { const b = e.target.closest('button'); if (!b) return; wakeAudio(); choose(+b.dataset.n, gait); sfx.pick(count); $('counts').children[count - 1].focus({ preventScroll: true }); };
$('gaits').onclick = e => { const b = e.target.closest('button'); if (!b) return; wakeAudio(); choose(count, +b.dataset.g); for (let i = 0; i < 4; i++) setTimeout(() => sfx.hoof(i), i * [260, 170, 110][gait]); $('gaits').children[gait].focus({ preventScroll: true }); };
function drawScores() {
  $('table').innerHTML = `<tr><th scope="col">Pferde</th>${Hall.GAITS.map(s => `<th scope="col">${s.name}</th>`).join('')}</tr>` + Array.from({ length: Hall.MAX }, (_, i) => `<tr><th scope="row">${i + 1}</th>${Hall.GAITS.map((s, k) => { const t = records[key(i + 1, k)]; return `<td><button data-n="${i + 1}" data-g="${k}" class="${t ? '' : 'none'}${i + 1 === count && k === gait ? ' now' : ''}" aria-label="${i + 1} ${i ? 'Pferde' : 'Pferd'}, ${s.name}: ${t ? words(t) : 'noch kein Rekord'}">${t ? clock(t) : '–'}</button></td>`; }).join('')}</tr>`).join('');
}
$('table').onclick = e => { const b = e.target.closest('button'); if (b) { choose(+b.dataset.n, +b.dataset.g); goHome(); } };

function start() {
  if (!scene) return; wakeAudio(); const r = document.body.getBoundingClientRect();
  g = Hall.create(count, gait, r.width > r.height); intro = calm ? INTRO - 1.2 : 0; crash = null; rings = []; fingers.clear(); hint = true; $('big').className = ''; $('time').textContent = '0,0'; $('goal').textContent = records[key()] ? 'Rekord ' + clock(records[key()]) : ''; show('play'); whinny(1.05);
}
function goHome() { g = null; fingers.clear(); $('big').className = ''; drawHome(); show('home'); }
function finish() {
  const old = records[key()] || 0, t = Math.floor(g.t * 10) / 10, won = t > old, names = g.crash.horses.map(i => Scene.COATS[i].name); if (won) { records[key()] = t; save('records', records); sfx.win(); }
  $('etitle').textContent = won && old ? `Neuer Rekord: ${words(t)}!` : words(t) + (won ? '!' : ''); $('goal').textContent = `Rekord ${clock(records[key()])}`;
  $('etext').textContent = [names.length > 1 ? `${names[0]} und ${names[1]} sind zusammengestoßen.` : `${names[0]} ist an die Wand gekommen.`, 'Zum Glück ist nichts passiert!', won && old ? `Das sind ${clock(t - old)} Sekunden mehr als vorher.` : !won ? `Dein Rekord: ${words(old)}.` : ''].filter(Boolean).join(' '); show('end');
}

function update(dt) {
  now += dt; if (sayTimer > 0 && (sayTimer -= dt) <= 0) $('big').classList.remove('on');
  if (!g || view !== 'play') { if (crash !== null) crash += dt; return; }
  if (intro < INTRO) {
    const before = intro; intro += dt; for (const [i, n] of [[1.9, '3'], [2.65, '2'], [3.4, '1']]) if (before < i && intro >= i) { say(n, .6, true); sfx.count(); }
    if (intro >= INTRO) { sfx.go(); say(count > 1 ? 'Tippe auf ein Pferd und zeichne seinen Weg!' : 'Tippe auf das Pferd und zeichne seinen Weg!', 3.2); } return;
  }
  if (crash !== null) { crash += dt; if (crash > 1.9) finish(); return; }
  for (let left = dt; left > 1e-6; left -= 1 / 60) if (Hall.step(g, Math.min(left, 1 / 60))) { crash = 0; $('time').textContent = clock(g.t); fingers.clear(); rings = []; for (const h of g.horses) { h.raw = null; h.path = []; } sfx.crash(); whinny(1.25); say('Hoppla!', 1.7); return; }
  $('time').textContent = clock(g.t); if (Math.floor(g.horses[0].phase / [.75, 1.1, 1.5][gait]) !== hoof) { hoof = Math.floor(g.horses[0].phase / [.75, 1.1, 1.5][gait]); sfx.hoof(hoof); }
  if ((ringAt -= dt) <= 0) { ringAt = .1; const danger = Hall.foresee(g, 2.4); rings = g.horses.map((h, i) => danger[i] < Infinity ? '#ff2d2d' : [...fingers.values()].includes(i) ? '#ffffff' : null); }
}

// ---------------------------------------------------------------- Fingers: several may draw at the same time

const spot = e => { const r = $('stage').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
$('stage').addEventListener('pointerdown', e => {
  wakeAudio(); if (view !== 'play' || e.target.closest('button')) return; e.preventDefault(); if (intro < INTRO || crash !== null) { if (intro > .4 && intro < INTRO - 1.2) intro = INTRO - 1.2; return; }
  const p = scene.under(scene.above(g.hx, g.hz, top), ...spot(e), 1), reach = Math.max(2.3, 2 * g.hx / W * 34); let best = -1, near = reach;
  g.horses.forEach((h, i) => { const d = Math.hypot(h.x - p.x, h.z - p.z); if (d < near && ![...fingers.values()].includes(i)) { near = d; best = i; } });
  if (best >= 0) { fingers.set(e.pointerId, best); Hall.begin(g.horses[best]); ringAt = 0; sfx.pick(best); }
});
addEventListener('pointermove', e => {
  const i = fingers.get(e.pointerId); if (i === undefined || view !== 'play' || crash !== null) return; const c = scene.above(g.hx, g.hz, top), h = g.horses[i];
  for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = scene.under(c, ...spot(q)), full = h.full; Hall.draw(g, h, p.x, p.z); if (h.full && !full) sfx.full(); }
  if (hint && h.path.length > 4) { hint = false; $('big').classList.remove('on'); }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const i = fingers.get(e.pointerId); if (i !== undefined) { if (g) Hall.end(g.horses[i]); fingers.delete(e.pointerId); } });

$('start').onclick = $('again').onclick = start; $('back').onclick = $('quit').onclick = $('fromScores').onclick = goHome;
$('toScores').onclick = () => { drawScores(); show('scores'); };
// A finger that was still drawing must not press a button that has just appeared under it.
$('panel').addEventListener('click', e => { if (view === 'end' && performance.now() - appeared < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('touchend', wakeAudio); addEventListener('keydown', e => { if (e.key === 'Escape' && view !== 'home') goHome(); });
const showSound = () => { $('waves').style.display = sound ? '' : 'none'; $('sound').ariaLabel = sound ? 'Ton ausschalten' : 'Ton einschalten'; };
$('sound').onclick = () => { sound = !sound; save('sound', sound); wakeAudio(); showSound(); };

// ---------------------------------------------------------------- Pictures

/** From the head of the first horse up to the view from above; after a crash a little closer to it. */
function camera() {
  const up = scene.above(g.hx, g.hz, top); if (crash !== null) return scene.closer(up, g.crash.x, g.crash.z, calm ? 0 : .75 * Scene.smooth(crash / .8));
  const t = Scene.smooth((intro - LOOK) / (INTRO - LOOK - .5)); return t >= 1 || calm ? up : scene.blend(scene.portrait(g.horses[0]), up, t);
}
function draw() {
  if (!scene) return; if (view === 'home' || view === 'scores') scene.stable(count, now, top, hops); else if (g) scene.play(g, camera(), { now, rings, crash, standing: intro < INTRO });
}
function resize() {
  const r = $('stage').getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); top = Math.max(0, $('sound').getBoundingClientRect().bottom - r.top + 6); scene?.resize(W, H, Math.min(2, devicePixelRatio || 1));
}
new ResizeObserver(() => { resize(); draw(); }).observe($('stage'));
let last = 0; function frame(t) { requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; update(dt); draw(); }
/** For checking the game with a program. */
self.reithalle = { update, draw, state: () => ({ view, g, intro, crash, records, count, gait, rings }), at: (x, z, y = 0) => { const [a, b] = scene.screen(scene.above(g.hx, g.hz, top), x, y, z), r = $('stage').getBoundingClientRect(); return [r.left + (a + 1) / 2 * r.width, r.top + (1 - b) / 2 * r.height]; } };
if (!scene) { $('start').disabled = true; $('record').textContent = 'Dieses Gerät kann leider keine 3D-Bilder zeigen.'; }
showSound(); drawHome(); resize(); if (!scene) $('record').textContent = 'Dieses Gerät kann leider keine 3D-Bilder zeigen.'; requestAnimationFrame(frame);
}
