'use strict';
// Solitär: table, touch control and drawings. The rules and the solver are in rules.js, the games in deals.js.
{
const R = Rules, NAMES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'];
const SPOKEN = ['Pik', 'Herz', 'Karo', 'Kreuz'];
const $ = id => document.getElementById(id);

// ---------------------------------------------------------------- Pictures

const SUITS = [
  '<path d="M12 2C8 7 3 10 3 14.5a4.500 4.500 0 0 0 7.800 3L9 22h6l-1.800-4.500a4.500 4.500 0 0 0 7.800-3C21 10 16 7 12 2z"/>',
  '<path d="M12 21.500C3 14.500 2 10.500 2 7.800a5.200 5.200 0 0 1 10-1.800 5.200 5.200 0 0 1 10 1.800c0 2.700-1 6.700-10 13.700z"/>',
  '<path d="M12 1.500l8 10.500-8 10.500L4 12z"/>',
  '<path d="M12 2a4.700 4.700 0 0 0-4 7.200 4.700 4.700 0 1 0 2.900 7L9 22h6l-1.900-5.800a4.700 4.700 0 1 0 2.900-7A4.700 4.700 0 0 0 12 2z"/>',
].map(s => s.replace(/(\.\d)00/g, '$1'));
const ink = c => R.red(c) ? '#d01f2e' : '#1c2230';
const symbol = (c, x, y, size) => `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="${ink(c)}">${SUITS[R.suit(c)]}</g>`;
/** Jack, queen and king are rabbits. */
function court(c) {
  const r = R.rank(c), fur = R.red(c) ? '#b9824f' : '#77737e', dark = R.red(c) ? '#94622f' : '#57535f', robe = ink(c), gold = '#ffc02e';
  const ear = s => `<ellipse cx="${50 + s * 12}" cy="70" rx="6.5" ry="18" fill="${s < 0 ? dark : fur}" transform="rotate(${s * 13} ${50 + s * 12} 86)"/><ellipse cx="${50 + s * 12}" cy="71" rx="3" ry="13" fill="#eab0a8" transform="rotate(${s * 13} ${50 + s * 12} 86)"/>`;
  const hat = r === 12 ? `<path fill="${gold}" d="M32 84l-3-20 12 9 9-14 9 14 12-9-3 20z"/><circle cx="50" cy="76" r="3" fill="${robe}"/>` : r === 11 ? `<path fill="${gold}" d="M37 83l-3-13 9 6 7-9 7 9 9-6-3 13z"/><circle cx="72" cy="91" r="5" fill="#ff8fb0"/><circle cx="72" cy="91" r="2" fill="#fff"/>` : `<path fill="${robe}" d="M30 86q2-16 22-15 17 1 18 15z"/><path fill="${gold}" d="M66 78q16-10 15-22-14 3-19 18z"/>`;
  return `${ear(-1)}${ear(1)}<path fill="${robe}" d="M22 138q2-24 28-24t28 24z"/><path fill="#fff" d="M43 115l7 12 7-12z"/><ellipse cx="50" cy="98" rx="21" ry="18" fill="${fur}"/>${hat}
  <ellipse cx="44" cy="105" rx="8" ry="6" fill="#fbeedd"/><ellipse cx="56" cy="105" rx="8" ry="6" fill="#fbeedd"/><ellipse cx="41" cy="95" rx="3.2" ry="3.8" fill="#1c130d"/><ellipse cx="59" cy="95" rx="3.2" ry="3.8" fill="#1c130d"/><circle cx="42" cy="93.6" r="1.1" fill="#fff"/><circle cx="60" cy="93.6" r="1.1" fill="#fff"/><ellipse cx="50" cy="101" rx="2.8" ry="2" fill="#e07f7f"/>${r === 12 ? `<path d="M38 110q6 8 12 1 6 7 12-1-2 14-12 14t-12-14z" fill="#fbeedd"/>` : ''}`;
}
const face = c => { const r = R.rank(c); return `<svg viewBox="0 0 100 142" aria-hidden="true"><text x="${r === 9 ? 4 : 8}" y="41" font-size="43" font-weight="900" letter-spacing="${r === 9 ? -5 : 0}" fill="${ink(c)}" font-family="ui-rounded,'SF Pro Rounded','Arial Rounded MT Bold',system-ui,sans-serif">${NAMES[r]}</text>${symbol(c, 58, 7, 36)}${r > 9 ? court(c) : symbol(c, r ? 19 : 12, r ? 64 : 56, r ? 62 : 76)}</svg>`; };
const BACK = `<svg viewBox="0 0 100 142" aria-hidden="true"><rect x="7" y="7" width="86" height="128" rx="8" fill="#f58a3d" stroke="#fff" stroke-width="3"/><g fill="#ffd9b8"><ellipse cx="40" cy="47" rx="7" ry="22" transform="rotate(-10 40 60)"/><ellipse cx="60" cy="47" rx="7" ry="22" transform="rotate(10 60 60)"/><ellipse cx="50" cy="80" rx="24" ry="21"/></g><g fill="#e8671a"><circle cx="42" cy="77" r="3.5"/><circle cx="58" cy="77" r="3.5"/><ellipse cx="50" cy="86" rx="4" ry="3"/></g></svg>`;

// ---------------------------------------------------------------- Saved things and sound

const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem('solitaer.' + key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem('solitaer.' + key, JSON.stringify(value)); } catch { /* plays without it */ } };
let draw = load('draw', 1) === 3 ? 3 : 1, sound = load('sound', true), audio = null;
const best = load('best', {}); // draw: { won, moves, time }

function wakeAudio() {
  if (!audio) { const A = self.AudioContext || self.webkitAudioContext; if (A) try { audio = new A(); } catch { return; } }
  if (audio && audio.state !== 'running') audio.resume().catch(() => {});
}
function tone(f, to, length, volume = .1, type = 'triangle', delay = 0) {
  if (!audio || !sound) return;
  const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(volume, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + length);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length + .02);
}
const sfx = { card: () => tone(520, 260, .05, .08), home: n => { const f = 440 * 2 ** (n / 12); tone(f, f, .13, .11); tone(f * 1.5, f * 1.5, .16, .08, 'triangle', .06); }, no: () => tone(190, 130, .14, .09, 'square'), win: () => [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, f, .22, .12, 'triangle', i * .11)) };

// ---------------------------------------------------------------- Game

let game = null, plan = null, busy = false; // game: { s, draw, moves, time, undo, won }; plan: the way the solver found
const cards = [], slots = {}, table = $('table');
for (const id of ['f0', 'f1', 'f2', 'f3', 'w', 's', 't0', 't1', 't2', 't3', 't4', 't5', 't6']) { const e = document.createElement('div'); e.className = 'slot'; e.dataset.pile = id; if (id[0] === 'f') e.textContent = 'A'; if (id === 'w') e.style.visibility = 'hidden'; if (id === 's') e.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5"/></svg>'.replace('.500', '.5'); table.append(e); slots[id] = e; }
for (let c = 0; c < 52; c++) { const e = document.createElement('div'); e.className = 'card down'; e.dataset.card = c; e.innerHTML = BACK; e.up = false; table.append(e); cards.push(e); }

// Is there still a way to the end? Found out after each move, in small portions so that nothing stutters.
let lost = false, search = null, searchTimer = 0;
function showLost() { $('hint').classList.toggle('lost', lost); $('hint').ariaLabel = lost ? 'Tipp: Dieses Spiel geht nicht mehr auf' : 'Tipp'; }
function examine() {
  clearTimeout(searchTimer); search = null; showLost();
  if (lost || !game || game.won || busy || plan?.length) return; // what is lost stays lost until a move is taken back
  searchTimer = setTimeout(() => {
    plan = R.solve(game.s, game.draw, 3000); if (plan) return; // a way was found, the next hint is ready
    search = R.judge(R.copy(game.s), game.draw, 100000); searchOn();
  }, 260);
}
function searchOn() {
  const end = performance.now() + 7; let r; do r = search.next(); while (!r.done && performance.now() < end);
  if (!r.done) { searchTimer = setTimeout(searchOn, 5); return; }
  search = null; lost = r.value === 'lost'; showLost();
}
const snapshot = () => JSON.stringify(game.s);
function keep() { save('game', game && !game.won ? { s: game.s, draw: game.draw, moves: game.moves, time: Math.round(game.time), undo: game.undo.slice(-40) } : null); }

function newGame() {
  const old = load('recent', []), list = DEALS[draw].filter(n => !old.includes(n)), seed = list[Math.floor(Math.random() * list.length)];
  save('recent', [seed, ...old].slice(0, 60)); save('draw', draw);
  game = { s: R.deal(seed), draw, moves: 0, time: 0, undo: [], won: false }; plan = null; busy = false; lost = false; stopRain(); keep(); examine();
}
/** Every move of the player, the hint and the automatic end comes through here. */
function play(move, quiet) {
  const before = snapshot(), f = move.to?.[0] === 'f';
  if (!R.apply(game.s, move, game.draw)) return false;
  game.undo.push(before); game.moves++;
  if (plan && JSON.stringify(plan[0]) === JSON.stringify(norm(move))) plan.shift(); else plan = null;
  if (!quiet) f ? sfx.home(game.s.f[move.to[1]].length) : sfx.card();
  clearHint(); render(); keep();
  if (R.won(game.s)) win();
  examine();
  return true;
}
const norm = m => m.draw ? { draw: true } : { from: m.from, to: m.to, n: m.n || 1 };

function win() {
  game.won = true; busy = false; const b = best[game.draw] ||= { won: 0, moves: 0, time: 0 }, time = Math.round(game.time), records = [];
  if (b.won && game.moves < b.moves) records.push('so wenige Züge wie noch nie'); if (b.won && time < b.time) records.push('so schnell wie noch nie');
  b.won++; b.moves = Math.min(b.moves || Infinity, game.moves); b.time = Math.min(b.time || Infinity, time); save('best', best); keep(); render(); sfx.win(); startRain();
  const g = game; setTimeout(() => { if (g === game) panel('Gewonnen!', `${game.moves} Züge in ${clock(time)} Minuten${records.length ? ': ' + records.join(' und ') + '!' : '.'}`); }, 2600);
}

// ---------------------------------------------------------------- Places of the cards

let size = { w: 48, h: 68 }, place = {};
function layout() {
  const W = table.clientWidth, H = table.clientHeight, side = W > H * 1.35 && H < 520, gap = Math.max(4, Math.min(16, W * .013)), pad = Math.max(6, gap);
  let w, x, y;
  if (side) { // phone held sideways: the places for the aces on the left, the stock on the right
    w = Math.min((W - 2 * pad - 12 * gap) / 11, (H - 3 * gap) / 3 / 1.42); const h = w * 1.42, all = 11 * w + 12 * gap, x0 = (W - all) / 2; x = i => x0 + i * (w + gap) + (i > 1 ? gap : 0) + (i > 8 ? gap : 0);
    place = { f: [0, 1, 2, 3].map(i => [x(i % 2), pad + Math.floor(i / 2) * (h + gap)]), s: [x(10), pad], w: [x(10), pad + h + gap * 1.5], t: [0, 1, 2, 3, 4, 5, 6].map(i => [x(i + 2), pad]) };
  } else {
    w = Math.min((W - 2 * pad - 6 * gap) / 7, H * .17, 128); const h = w * 1.42, x0 = (W - 7 * w - 6 * gap) / 2; x = i => x0 + i * (w + gap); y = pad + h + Math.max(12, h * .2);
    place = { f: [0, 1, 2, 3].map(i => [x(i), pad]), s: [x(6), pad], w: [x(5), pad], t: [0, 1, 2, 3, 4, 5, 6].map(i => [x(i), y]) };
  }
  size = { w, h: w * 1.42, H }; table.style.setProperty('--w', w + 'px'); table.style.setProperty('--h', size.h + 'px');
  for (const id in slots) { const [a, b] = id.length > 1 ? place[id[0]][id[1]] : place[id]; slots[id].style.transform = `translate(${a}px,${b}px)`; }
}
function put(c, x, y, z, up) {
  const e = cards[c]; e.x = x; e.y = y; if (e.z !== z || e.style.zIndex === '') { e.z = z; }
  const to = `translate(${x}px,${y}px)`; if (e.style.transform !== to) { e.style.transform = to; e.style.zIndex = 200 + z; clearTimeout(e.later); e.later = setTimeout(() => { e.style.zIndex = e.z; }, 230); } else if (!e.later || e.style.zIndex < 200) e.style.zIndex = z;
  if (e.up !== up) { e.up = up; e.innerHTML = up ? face(c) : BACK; e.classList.toggle('down', !up); e.classList.remove('turn'); if (up) { void e.offsetWidth; e.classList.add('turn'); } e.setAttribute('role', 'img'); e.ariaLabel = up ? SPOKEN[R.suit(c)] + ' ' + NAMES[R.rank(c)] : 'Verdeckte Karte'; }
}
function render() {
  const { s } = game;
  s.stock.forEach((c, i) => put(c, place.s[0], place.s[1] - Math.min(3, i / 8), i, false));
  const shown = game.draw === 3 ? 3 : 1, n = s.waste.length;
  s.waste.forEach((c, i) => { const back = Math.max(0, Math.min(shown, n) - 1 - Math.max(0, i - (n - Math.min(shown, n)))); put(c, place.w[0] - back * size.w * .46, place.w[1], i, true); });
  s.f.forEach((p, k) => p.forEach((c, i) => put(c, place.f[k][0], place.f[k][1], i, true)));
  s.t.forEach((p, k) => {
    const [x, y] = place.t[k], low = size.h * .15, high = size.h * .37, need = p.down.length * low + Math.max(0, p.up.length - 1) * high, fit = Math.min(1, (size.H - y - size.h - 6) / (need || 1));
    p.down.forEach((c, i) => put(c, x, y + i * low * fit, i, false));
    p.up.forEach((c, i) => put(c, x, y + (p.down.length * low + i * high) * fit, p.down.length + i, true));
  });
  $('moves').textContent = game.moves === 1 ? '1 Zug' : game.moves + ' Züge'; $('undo').disabled = !game.undo.length || game.won;
  $('finish').hidden = busy || game.won || !s.t.every(p => !p.down.length) || !(game.moves > 0);
}
const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

/** Where a card lies: pile and how many cards would be lifted with it. */
function find(c) {
  const { s } = game; if (s.stock.includes(c)) return { from: 's' };
  if (s.waste.includes(c)) return { from: 'w', n: R.last(s.waste) === c ? 1 : 0 };
  for (let k = 0; k < 4; k++) if (s.f[k].includes(c)) return { from: 'f' + k, n: R.last(s.f[k]) === c ? 1 : 0 };
  for (let k = 0; k < 7; k++) { const i = s.t[k].up.indexOf(c); if (i >= 0) return { from: 't' + k, n: s.t[k].up.length - i }; }
  return { from: 't', n: 0 };
}

// ---------------------------------------------------------------- Touch: drag, or tap to let the card find its place

/** A tap first tries the aces, then another column. A king at the bottom of a column stays there. */
function target(from, n) {
  const c = R.lifted(game.s, from, n)[0]; if (c === undefined) return null;
  if (n === 1 && from[0] !== 'f') { const to = R.homeFor(game.s, c); if (R.legal(game.s, from, to, 1)) return to; }
  const columns = [0, 1, 2, 3, 4, 5, 6].filter(k => R.legal(game.s, from, 't' + k, n)), full = columns.find(k => game.s.t[k].up.length);
  if (full !== undefined) return 't' + full;
  if (from[0] === 't' && !game.s.t[from[1]].down.length && game.s.t[from[1]].up.length === n) return null;
  return columns.length ? 't' + columns[0] : null;
}
let drag = null;
/** What lies at a point. Goes by the final places, as a card may still be on its way when the next tap comes. */
function hit(e) {
  const b = table.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, inside = (a, c) => x >= a && x <= a + size.w && y >= c && y <= c + size.h;
  if (inside(...place.s)) return 's';
  const on = cards.filter(k => inside(k.x, k.y)); return on.length ? cards.indexOf(on.reduce((a, k) => k.z > a.z ? k : a)) : null;
}
const ready = () => game && !game.won && !busy && $('shade').hidden;
table.addEventListener('pointerdown', e => {
  wakeAudio(); if (!ready() || drag) return; if (e.target.closest('button')) return; e.preventDefault(); clearHint(); const c = hit(e);
  if (c === 's') { if (!play({ draw: true })) sfx.no(); return; } if (c === null) return;
  const at = find(c);
  if (!at.n) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ...at, list: R.lifted(game.s, at.from, at.n), moved: false };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 8) return;
  if (!drag.moved) { drag.moved = true; drag.list.forEach((c, i) => { cards[c].classList.add('held'); clearTimeout(cards[c].later); cards[c].style.zIndex = 500 + i; }); }
  for (const c of drag.list) cards[c].style.transform = `translate(${cards[c].x + dx}px,${cards[c].y + dy}px)`;
  drag.to = over(cards[drag.list[0]].x + dx, cards[drag.list[0]].y + dy); aim(drag.to);
});
/** The allowed pile that the dragged card covers most. */
function over(x, y) {
  let top = null, most = size.w * size.h * .06;
  for (const id in slots) {
    if (id === 'w' || id === 's' || !R.legal(game.s, drag.from, id, drag.n)) continue;
    const [px, py] = place[id[0]][id[1]], p = id[0] === 't' ? game.s.t[id[1]].up : [], low = p.length ? cards[R.last(p)].y : py;
    const a = Math.max(0, Math.min(x, px) + size.w - Math.max(x, px)) * Math.max(0, Math.min(y + size.h, low + size.h * (id[0] === 't' ? 1.5 : 1)) - Math.max(y, py)); if (a > most) { most = a; top = id; }
  }
  return top;
}
function aim(id) { table.querySelectorAll('.aim').forEach(e => e.classList.remove('aim')); if (!id) return; const p = id[0] === 't' ? game.s.t[id[1]].up : game.s.f[id[1]]; (p.length ? cards[R.last(p)] : slots[id]).classList.add('aim'); }
function drop(e) {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; aim(null); for (const c of d.list) cards[c].classList.remove('held');
  if (d.moved) { if (e.type !== 'pointerup' || !d.to || !play({ from: d.from, to: d.to, n: d.n })) { for (const c of d.list) { const k = cards[c]; clearTimeout(k.later); k.style.zIndex = 400 + k.z; k.style.transform = `translate(${k.x}px,${k.y}px)`; k.later = setTimeout(() => { k.style.zIndex = k.z; }, 230); } } return; }
  const to = target(d.from, d.n); if (to) play({ from: d.from, to, n: d.n }); else { sfx.no(); for (const c of d.list) { const k = cards[c]; k.classList.remove('turn', 'no'); void k.offsetWidth; k.classList.add('no'); } }
}
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

// ---------------------------------------------------------------- Hint, back, automatic end

let toastTimer = 0;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3200); }
function clearHint() { table.querySelectorAll('.hint').forEach(e => e.classList.remove('hint')); aim(null); $('toast').classList.remove('on'); }
function hint() {
  if (!ready()) return; clearHint(); if (lost) { toast('Dieses Spiel geht nicht mehr auf. Geh zurück, bis das Kreuz verschwindet!'); return; }
  if (!plan?.length) plan = R.solve(game.s, game.draw, 25000);
  if (!plan) { toast(game.undo.length ? 'Von hier finde ich keinen Weg zum Ziel. Geh ein paar Züge zurück!' : 'Hier finde ich gerade keinen Weg.'); return; }
  const m = plan[0]; if (!m) return;
  if (m.draw) { if (game.s.stock.length) cards[R.last(game.s.stock)].classList.add('hint'); else slots.s.classList.add('aim'); toast(game.s.stock.length ? 'Zieh eine neue Karte.' : 'Dreh den Stapel um.'); return; }
  for (const c of R.lifted(game.s, m.from, m.n)) cards[c].classList.add('hint'); aim(m.to);
}
function undo() {
  if (!ready() || !game.undo.length) return; game.s = JSON.parse(game.undo.pop()); game.moves++; plan = null; lost = false; clearHint(); sfx.card(); render(); keep(); examine();
}
function finish() {
  if (!ready()) return; if (!plan?.length) plan = R.solve(game.s, game.draw, 60000);
  if (!plan) { toast('Ein bisschen musst du noch selbst spielen.'); return; }
  busy = true; const g = game, step = () => { if (g !== game || game.won || !plan?.length) { busy = false; return; } play(plan[0]); if (!game.won) setTimeout(step, 95); }; step();
}
$('hint').onclick = hint; $('undo').onclick = undo; $('finish').onclick = finish;

// ---------------------------------------------------------------- Window for a new game

function panel(title, text, fresh) {
  $('title').textContent = title; $('text').textContent = text; const open = game && !game.won && !fresh;
  $('mode').innerHTML = [1, 3].map(n => `<button id="draw${n}" aria-pressed="${draw === n}"><b>${n === 1 ? '1 Karte' : '3 Karten'}</b><small>ziehen, ${n === 1 ? 'leichter' : 'kniffliger'}</small></button>`).join('');
  for (const n of [1, 3]) $('draw' + n).onclick = () => { draw = n; panel(title, text, fresh); };
  const b = best[draw]; $('best').textContent = b ? `${b.won}-mal gewonnen. Rekord: ${b.moves} Züge, ${clock(b.time)} Minuten` : 'Noch nicht gewonnen. Jedes Spiel ist lösbar!';
  $('resume').hidden = !open; $('start').textContent = game?.won ? 'Nochmal!' : 'Neues Spiel'; $('shade').hidden = false;
}
const RULES = 'Lege in den Spalten abwechselnd Rot und Schwarz ab, immer um eins kleiner. Oben wächst jede Farbe vom Ass bis zum König.';
$('new').onclick = () => { if (!busy) panel('Solitär', RULES); };
$('resume').onclick = () => { wakeAudio(); $('shade').hidden = true; };
$('start').onclick = () => { wakeAudio(); newGame(); $('shade').hidden = true; render(); };
const showSound = () => { $('waves').style.display = sound ? '' : 'none'; $('sound').ariaLabel = sound ? 'Ton ausschalten' : 'Ton einschalten'; };
$('sound').onclick = () => { sound = !sound; save('sound', sound); wakeAudio(); showSound(); };
addEventListener('touchend', wakeAudio);
addEventListener('keydown', e => {
  if (e.altKey) return; const k = e.key.toLowerCase();
  if (k === 'z' && ready()) { e.preventDefault(); undo(); } else if (e.metaKey || e.ctrlKey || e.target.closest?.('button')) return;
  else if (k === 'h') hint(); else if (k === ' ' && ready()) { e.preventDefault(); play({ draw: true }); }
});

// ---------------------------------------------------------------- The cards jump off the table after a win

let rain = null;
function startRain() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const v = $('rain'), c = v.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), box = table.getBoundingClientRect(); v.hidden = false; v.width = innerWidth * dpr; v.height = innerHeight * dpr; c.scale(dpr, dpr);
  const list = []; for (let r = 12; r >= 0; r--) for (let k = 0; k < 4; k++) { const card = game.s.f[k][r]; list.push({ card, x: box.left + place.f[k][0], y: box.top + place.f[k][1], vx: (Math.random() < .5 ? -1 : 1) * (60 + 190 * Math.random()), vy: -160 * Math.random(), at: (12 - r) * .2 + k * .05 }); }
  rain = { c, list, t: 0, paths: SUITS.map(s => new Path2D(s.match(/ d="([^"]+)"/)[1])) };
}
function stopRain() { rain = null; $('rain').hidden = true; for (const e of cards) e.style.visibility = ''; }
function drawRain(dt) {
  const { c, list, paths } = rain, { w, h } = size; rain.t += dt; let flying = false;
  for (const k of list) {
    if (rain.t < k.at || k.x < -w || k.x > innerWidth) { if (rain.t < k.at) flying = true; else if (cards[k.card].style.visibility !== 'hidden') cards[k.card].style.visibility = 'hidden'; continue; }
    flying = true; cards[k.card].style.visibility = 'hidden'; k.vy += 900 * dt; k.x += k.vx * dt; k.y += k.vy * dt; if (k.y > innerHeight - h) { k.y = innerHeight - h; k.vy *= -.78; }
    c.fillStyle = '#fff'; c.strokeStyle = '#0004'; c.lineWidth = 1; c.beginPath(); c.roundRect(k.x, k.y, w, h, w * .11); c.fill(); c.stroke();
    c.fillStyle = ink(k.card); c.font = `900 ${w * .42}px ui-rounded, system-ui, sans-serif`; c.fillText(NAMES[R.rank(k.card)], k.x + w * .07, k.y + w * .42); c.save(); c.translate(k.x + w * .2, k.y + h * .45); c.scale(w * .6 / 24, w * .6 / 24); c.fill(paths[R.suit(k.card)]); c.restore();
  }
  if (!flying) rain.done = true;
}

// ---------------------------------------------------------------- Start

let lastTime = 0, shownTime = '';
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.25, (now - lastTime) / 1000); lastTime = now;
  if (game && !game.won && game.moves && $('shade').hidden) game.time += dt; // the clock starts with the first move
  const t = clock(game?.time || 0); if (t !== shownTime) $('time').textContent = shownTime = t;
  if (rain && !rain.done) drawRain(Math.min(.04, dt));
}
addEventListener('pagehide', () => { if (game) keep(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && game) keep(); });
new ResizeObserver(() => { layout(); if (game) { if (drag) { drag.list.forEach(c => cards[c].classList.remove('held')); drag = null; } render(); } }).observe(table);

const old = load('game', null), count = s => [...s.stock, ...s.waste, ...s.f.flat(), ...s.t.flatMap(p => [...p.down, ...p.up])];
let sane = false; try { sane = !!old && new Set(count(old.s)).size === 52 && count(old.s).length === 52; } catch { /* unusable */ }
layout(); showSound();
if (sane) { game = { ...old, won: false }; draw = game.draw; render(); examine(); panel('Solitär', 'Dein letztes Spiel liegt noch auf dem Tisch.'); }
else { newGame(); render(); panel('Solitär', RULES, true); }
/** For checking the game with a program. */
self.solitaer = { R, play, state: () => ({ game, size, place, best, busy, lost, searching: !!search }), set: s => { game.s = s; game.undo = []; plan = null; lost = false; render(); examine(); }, render };
requestAnimationFrame(frame);
}
