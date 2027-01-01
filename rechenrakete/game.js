'use strict';
// Rechenrakete: each right answer lifts the rocket, and each round brings parts for a rocket in 3D that Hoppel
// builds and flies. No libraries. tasks.js makes the tasks, ride.js has the rules of the ride, space.js the 3D pictures.
{
const SECONDS = 60, BASE = 10, FRACTION = 20, BONUS = 10; // km for a right answer, for one with fractions, and the most extra km for a row of right answers
const pretty = text => text.replace(/(\d+)\/(\d+)/g, '<span class="fr" role="img" aria-label="$1/$2"><i>$1</i><i>$2</i></span>'); // 3/4 as a real fraction
// Real heights, rounded.
const PLACES = [
  { km: 10, name: 'bei den Flugzeugen', next: 'die Flugzeuge', many: true }, { km: 30, name: 'bei den Wetterballons', next: 'die Wetterballons', many: true },
  { km: 80, name: 'bei den Sternschnuppen', next: 'die Sternschnuppen', many: true }, { km: 100, name: 'im Weltraum', next: 'der Weltraum' },
  { km: 200, name: 'bei den Polarlichtern', next: 'die Polarlichter', many: true }, { km: 400, name: 'bei der Raumstation ISS', next: 'die Raumstation ISS' },
  { km: 500, name: 'beim Weltraumteleskop Hubble', next: 'das Weltraumteleskop Hubble' }, { km: 800, name: 'bei den Wettersatelliten', next: 'die Wettersatelliten', many: true },
];

// ---------------------------------------------------------------- Tasks

/** Missed tasks come back after three others; none of the last tasks is repeated otherwise. */
function nextTask() {
  const due = game.again.findIndex(t => t.at <= game.asked);
  let task = due >= 0 ? game.again.splice(due, 1)[0].task : null;
  for (let i = 0; !task || due < 0 && i < 30 && game.recent.includes(task.text); i++) task = Tasks.make(choice);
  game.recent = [task.text, ...game.recent].slice(0, 6); game.asked++;
  return task;
}

// ---------------------------------------------------------------- Saved things and sound

const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem('rakete.' + key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem('rakete.' + key, JSON.stringify(value)); } catch { /* plays without it */ } };
const records = load('records', {}); // Tasks.key(choice): km
const choice = { ops: ['mal'], frac: false, max: 10 }; // every launch begins with this; only the records are kept
let sound = load('sound', true), audio = null;
const recordOf = () => records[Tasks.key(choice)] || 0;

function wakeAudio() {
  if (!audio) { const A = self.AudioContext || self.webkitAudioContext; if (A) try { audio = new A(); } catch { return; } }
  if (audio && audio.state !== 'running') audio.resume().catch(() => {});
}
function tone(from, to, length, volume = .12, type = 'triangle', delay = 0) {
  if (!audio || !sound) return;
  const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(volume, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + length);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length + .02);
}
const chime = (notes, gap = .09) => notes.forEach((f, i) => tone(f, f, .2, .12, 'triangle', i * gap));
let band = null; // the melody that is being played: { name, gain, until }
function silence() { if (band) { band.gain.gain.setTargetAtTime(0, audio.currentTime, .04); const { gain } = band; setTimeout(() => gain.disconnect(), 300); } band = null; }
function melody(name) {
  silence(); if (!audio || !sound) return;
  const gain = audio.createGain(); gain.connect(audio.destination); band = { name, gain, until: audio.currentTime + .05 + Music.play(audio, gain, name) };
}
/** The music of the ride; also when the sound is switched on in the middle of it. */
function rideMusic() {
  silence(); if (!audio || !sound || !trip?.ride || trip.ride.t >= Ride.SECONDS) return;
  const gain = audio.createGain(); gain.connect(audio.destination); band = { name: 'ride', gain, groove: Music.groove(audio, gain) };
}
const sfx = {
  key: () => tone(640, 600, .04, .05), count: () => tone(440, 440, .12, .12), lift: () => { tone(90, 420, .9, .12, 'sawtooth'); tone(880, 880, .3, .1); },
  right: n => { const f = 520 * 2 ** (Math.min(n, 12) / 12); tone(f, f, .1, .11); tone(f * 1.5, f * 1.5, .16, .11, 'triangle', .07); },
  wrong: () => tone(260, 150, .3, .12, 'square'), tick: () => tone(990, 990, .05, .06, 'square'),
  clank: () => { tone(1250, 900, .12, .1, 'square'); tone(420, 260, .2, .12); }, whoosh: () => tone(180, 700, .8, .05, 'sine'), star: n => { const f = 620 * 2 ** ([0, 2, 4, 7, 9, 12][n % 6] / 12); tone(f, f, .12, .08); },
  rumble: () => { for (let i = 0; i < 34; i++) tone(55 + 40 * Math.random(), 45 + 30 * Math.random(), .28, .07, 'sawtooth', i * .15); },
  record: () => chime([523, 659, 784, 1047, 1319]), end: () => chime([660, 520, 440], .14), win: () => chime([523, 659, 784, 1047, 784, 1047, 1319, 1568], .11),
};

// ---------------------------------------------------------------- Hoppel's rocket

const enough = () => choice.frac ? 3 : 5, HARD = 15, NEED = Space.PARTS; // right answers needed for the extra parts; "Zahlen bis" that counts as hard
const STORY = [
  'Hoppel schraubt die Düse an. Da kommt später das Feuer raus!', 'Der Tank ist dran. Hoppel tankt Möhrensaft.', 'Die erste Flosse sitzt. Fast wie bei einem Fisch!', 'Die zweite Flosse! Jetzt fliegt die Rakete schön gerade.',
  'Die Heckflosse ist fest. Damit kann Hoppel lenken.', 'Das Mittelteil ist da: viel Platz für Salat.', 'Das Cockpit! Durch die Glaskuppel sieht Hoppel die Sterne.', 'Zwei Zusatzraketen! Jetzt wird es richtig schnell.', 'Die Spitze ist drauf. Fast fertig!', 'Die Möhrenantenne sitzt. Die Rakete ist fertig!',
];
// parts: all that were not flown yet, also more than one rocket needs; rides: finished rides; best: most stars
let parts = Math.max(0, Math.floor(load('parts', 0)) || 0), rides = Math.max(0, Math.floor(load('rides', 0)) || 0), rideBest = Math.max(0, load('ride', 0) || 0);
let show3d = null, build = null, hop = null, party = null, spin = -.35, trip = null;
const model = () => rides % Space.MODELS.length, pieces = n => n === 1 ? '1 Teil' : n + ' Teile', starsText = n => n === 1 ? '1 Stern' : number(n) + ' Sterne';
/** Every round brings a part; several kinds of tasks, high numbers and fractions bring one more each. */
const worth = () => 1 + (choice.ops.length > 1) + (choice.max >= HARD) + choice.frac;

function earn(right) {
  const full = worth(), got = right >= enough() ? full : right ? 1 : 0, from = parts; parts += got; save('parts', parts);
  build = { from, to: parts, at: Math.min(from, NEED), t: -.7 }; hop = party = null; // the new parts fly in one after another
  if (!right) return ' Für ein Bauteil brauchst du eine richtige Antwort.';
  return got < full ? ` Ab ${enough()} richtigen gibt es hier ${full} Bauteile.` : '';
}
function drawYard() {
  const done = build ? build.at : Math.min(NEED, parts), ready = done >= NEED, spare = parts - NEED, { name } = Space.MODELS[model()];
  $('yard').classList.toggle('ready', ready); $('parts').hidden = ready; $('fly').hidden = !ready; $('parts').innerHTML = Array.from({ length: NEED }, (_, i) => `<i class="${i < done ? build && i >= build.from ? 'new' : 'on' : ''}"></i>`).join('');
  $('count').textContent = ready ? spare > 0 ? `+ ${pieces(spare)} übrig` : `Rakete ${rides + 1}` : `${done} von ${NEED} Teilen`;
  $('ridebest').textContent = rideBest ? `Flug-Rekord ${number(rideBest)} ★` : 'Noch kein Flug';
  $('story').textContent = ready ? `Die Rakete „${name}“ ist fertig. Steig ein!` : build && done > build.from ? STORY[done - 1] : build && build.to > build.from ? 'Hoppel holt das neue Teil …' : done ? `Hoppel baut die Rakete „${name}“. ${done === NEED - 1 ? 'Noch 1 Teil fehlt!' : `Noch ${NEED - done} Teile fehlen.`}` : rides ? `Jetzt baut Hoppel die Rakete „${name}“. Hilf ihm!` : 'Hoppel will zum Möhrenmond! Nach jeder Runde baut er ein Teil an.';
  if (view !== 'play') resize(); // the box may be higher now
  $('worth').textContent = show3d ? `für ${pieces(worth())}` : '';
}
/** One part after the other: 1 second on its way, half a second to look at it. */
function updateBuild(dt) {
  if (hop !== null) hop += dt; if (party !== null) party += dt; if (!build) return;
  const before = build.t, top = Math.min(NEED, build.to); if (build.at >= top && build.t < 1) return;
  build.t += dt; if (before < 0 && build.t >= 0) sfx.whoosh();
  if (before < 1 && build.t >= 1) { build.at++; sfx.clank(); drawYard(); if (build.at >= NEED) { hop = party = 0; if (!(band?.until > audio?.currentTime)) sfx.win(); } else hop = 2.2; }
  if (build.t >= 2 && build.at < top) build.t = 0;
}

// The trip: countdown and launch, then the ride. A rocket is used up when its ride ends.
function startTrip() {
  if (!show3d || parts < NEED) return; wakeAudio();
  trip = { t: 0, ride: null, target: 0, keys: 0, model: model() }; build = hop = party = null; document.body.classList.add('launch'); $('quit').ariaLabel = 'Flug beenden'; say('3', true); sfx.count(); show('ride');
}
function startRide() { trip.ride = Ride.create(); trip.t = 0; rideMusic(); document.body.classList.remove('launch'); say('Sammle Sterne!\nWeich den Planeten aus!'); readTrip(); }
let sayTimer = 0;
function say(text, count) { const b = $('big'); b.innerText = text; b.className = (count ? 'count ' : '') + 'on'; sayTimer = count ? .8 : 2.2; }
function readTrip() { const { stars } = trip.ride; $('height').textContent = '★ ' + number(stars); $('record').textContent = rideBest ? stars > rideBest ? 'Neuer Rekord!' : `Rekord ${number(rideBest)}` : 'Dein erster Flug'; }
function updateTrip(dt) {
  trip.t += dt; if (sayTimer > 0 && (sayTimer -= dt) <= 0) $('big').className = $('big').className.replace('on', '');
  if (!trip.ride) {
    const { lift, drop, end } = show3d.LAUNCH, was = trip.t - dt, passed = x => was < x && trip.t >= x;
    if (passed(1)) { say('2', true); sfx.count(); } if (passed(2)) { say('1', true); sfx.count(); sfx.rumble(); } if (passed(lift)) { say('Start!'); sfx.lift(); } if (passed(drop)) sfx.clank();
    if (trip.t >= end) startRide(); return;
  }
  if (trip.keys) trip.target = Math.max(-Ride.EDGE, Math.min(Ride.EDGE, trip.target + trip.keys * 11 * dt));
  const before = trip.ride.stars; band?.groove?.tick(trip.ride.t / Ride.SECONDS);
  for (const e of Ride.step(trip.ride, dt, trip.target)) {
    if (e === 'star') sfx.star(trip.ride.stars); else if (e === 'carrot') { sfx.record(); say(`+${Ride.CARROT}`); sayTimer = .7; } else if (e === 'bump') { sfx.wrong(); band?.groove?.bump(); say(before ? `Rumms! −${before - trip.ride.stars} ★` : 'Rumms!'); sayTimer = 1; } else if (e === 'finale') { say('Der Möhrenmond!'); band?.groove?.finish(); } else if (e === 'done') { endTrip(); return; }
  }
  readTrip();
}
function endTrip() {
  const { stars, hits } = trip.ride, old = rideBest, won = stars > old; parts = Math.max(0, parts - NEED); rides++; if (won) rideBest = stars;
  save('parts', parts); save('rides', rides); save('ride', rideBest); $('big').className = ''; document.body.classList.remove('launch'); $('quit').ariaLabel = 'Zurück zur Auswahl';
  $('ltitle').textContent = won && old ? `Neuer Rekord: ${starsText(stars)}!` : 'Gelandet!';
  $('ltext').textContent = [won && old ? `Das sind ${number(stars - old)} mehr als vorher.` : `Du hast ${starsText(stars)} gesammelt.`, hits || trip.ride.t < Ride.SECONDS ? '' : 'Und das ohne einen einzigen Zusammenstoß!', !won && old > stars ? `Dein Rekord: ${number(old)}.` : '', 'Hoppel isst sich auf dem Möhrenmond satt. Danach baut er die nächste Rakete!'].filter(Boolean).join(' ');
  hop = party = 0; readTrip(); show('landed'); melody(won ? 'glory' : 'fanfare');
}

// ---------------------------------------------------------------- Game

const $ = id => document.getElementById(id);
const number = n => n.toLocaleString('de-DE');
let appeared = 0, game = null, view = 'home', shown = 0, clock = 0, boost = 0, shake = 0, sparks = [], toast = null;

function show(next) { silence(); view = next; document.body.dataset.view = next; appeared = performance.now(); resize(); }

/** The choice as it is, with the texts that depend on it. warn: somebody wanted to switch off the last kind of task. */
function drawHome(warn) {
  for (const o of Tasks.OPS) $('op-' + o.id).setAttribute('aria-pressed', choice.ops.includes(o.id)); $('frac').setAttribute('aria-pressed', choice.frac);
  const { max } = choice; $('range').value = max; $('range').style.setProperty('--at', `calc(18px + (100% - 36px) * ${(max - 5) / 20})`); $('max').textContent = max;
  $('hint').className = warn ? 'warn' : ''; $('hint').innerHTML = warn ? 'Eine Rechenart muss an bleiben.' : `<span>Zum Beispiel ${Tasks.make(choice).text}</span><b>${recordOf() ? 'Rekord ' + number(recordOf()) + ' km' : 'Noch kein Rekord'}</b>`;
  drawYard();
}
function choose(change) { Object.assign(choice, change); drawHome(); }
function toggle(id) {
  const ops = Tasks.OPS.map(o => o.id).filter(o => choice.ops.includes(o) !== (o === id)); if (ops.length) choose({ ops }); else drawHome(true);
}
$('ops').innerHTML = Tasks.OPS.map(o => `<button class="tog" id="op-${o.id}"><b>${o.sign}</b>${o.name}</button>`).join('');
for (const o of Tasks.OPS) $('op-' + o.id).onclick = () => toggle(o.id);
$('frac').onclick = () => choose({ frac: !choice.frac });

/** All records: one heading for each choice of kinds, one field for each number range. A field starts that choice. */
function drawScores() {
  const groups = new Map(), now = Tasks.key(choice);
  for (const [key, km] of Object.entries(records)) { const p = Tasks.parse(key); if (!p || !(km > 0)) continue; const id = key.replace(/-\d+$/, ''); if (!groups.has(id)) groups.set(id, { ...p, list: [] }); groups.get(id).list.push({ key, km, max: p.max }); }
  const order = g => g.frac * 1000 + g.ops.length * 100 + Tasks.OPS.findIndex(o => o.id === g.ops[0]) * 10 + Tasks.OPS.findIndex(o => o.id === g.ops.at(-1)), names = g => { const n = Tasks.OPS.filter(o => g.ops.includes(o.id)); return { signs: n.map(o => o.sign).join(' '), name: n.length === 4 ? 'Alles gemischt' : n.map(o => o.name).join(', ').replace(/, ([^,]*)$/, ' und $1') }; };
  $('table').innerHTML = (show3d ? `<div id="flight"><span>Raketenflug<small>${rides ? rides === 1 ? '1 Flug zum Möhrenmond' : number(rides) + ' Flüge zum Möhrenmond' : 'Baue zuerst die Rakete fertig'}</small></span><b>${rideBest ? number(rideBest) + ' ★' : '–'}</b></div>` : '') +
    (groups.size ? [...groups.values()].sort((a, b) => order(a) - order(b)).map(g => { const n = names(g); return `<h3><b>${n.signs}</b>${g.frac ? 'Brüche: ' : ''}${n.name}</h3><div class="list">${g.list.sort((a, b) => a.max - b.max).map(r => `<button data-key="${r.key}"${r.key === now ? ' class="now"' : ''}><b>${number(r.km)} km</b><small>Zahlen bis ${r.max}</small></button>`).join('')}</div>`; }).join('') + '<p style="margin-top:16px">Tippe auf einen Rekord, um ihn zu schlagen.</p>' : '<p style="margin-top:16px">Hier stehen bald deine Rekorde. Flieg los!</p>');
}
$('toScores').onclick = () => { wakeAudio(); drawScores(); show('scores'); $('panel').scrollTop = 0; melody('glory'); };
$('table').onclick = e => { const b = e.target.closest('[data-key]'); if (b) { choose(Tasks.parse(b.dataset.key)); goHome(); } };

function startGame() {
  wakeAudio(); build = hop = party = null;
  game = { km: 0, left: SECONDS, count: 3, streak: 0, best: 0, right: 0, asked: 0, recent: [], again: [], missed: new Map(), task: null, typed: '', hold: 0, record: recordOf(), beaten: false, over: false };
  shown = 0; sparks = []; toast = null; $('question').textContent = '3'; setAnswer(''); $('task').style.visibility = 'hidden'; readout(); show('play'); sfx.count();
}
function ask(task = nextTask()) { game.task = task; game.typed = game.below = ''; game.low = false; game.wait = 0; $('question').innerHTML = pretty(game.task.text); setAnswer(''); }
/** For fractions, text is 'top/bottom' and the field that takes the digits is marked. */
function setAnswer(text, state = '') {
  const a = $('answer'), frac = !!game?.task?.den; a.className = state + (frac ? ' frac' : '');
  if (frac) { const [n, d = ''] = text.split('/'); a.innerHTML = `<i${!state && !game.low ? ' class="now"' : ''}>${n}</i><hr><i${!state && game.low ? ' class="now"' : ''}>${d}</i>`; } else a.textContent = text;
  const down = frac && !state && !game.low, k = $('keys').querySelector('[data-k=clear]'); k.textContent = down ? 'Nenner ↓' : 'Leeren'; k.className = down && game.typed ? 'next' : '';
}
function readout() {
  $('height').textContent = number(game.km) + ' km';
  $('record').textContent = game.beaten ? 'Neuer Rekord!' : game.record ? `Rekord ${number(game.record)} km` : 'Dein erster Flug';
}

function key(k) {
  if (view !== 'play' || !game.task || game.hold > 0 || game.over) return;
  if (game.task.den) { fractionKey(k); return; }
  if (k === 'del') game.typed = game.typed.slice(0, -1);
  else if (k === 'clear') game.typed = '';
  else if (!(game.typed === '' && k === '0')) game.typed += k;
  sfx.key(); setAnswer(game.typed);
  // The answer counts as soon as it has as many digits as the result; there is no enter key.
  if (game.typed.length >= String(game.task.result).length) check();
}
/** First the numerator, then the key "Nenner" (or two digits), then the denominator. */
function fractionKey(k) {
  if (k === 'del') { if (!game.low) game.typed = game.typed.slice(0, -1); else if (game.below) game.below = game.below.slice(0, -1); else game.low = false; }
  else if (k === 'clear') { if (game.low) { game.typed = game.below = ''; game.low = false; } else if (game.typed) game.low = true; }
  else { const part = game.low ? 'below' : 'typed'; if (!(game[part] === '' && k === '0') && game[part].length < 3) game[part] += k; if (!game.low && game.typed.length === 2) game.low = true; }
  game.wait = 0; sfx.key(); setAnswer(`${game.typed}/${game.below}`);
  if (Tasks.judge(game.task, game.typed, game.below) !== 'open') check();
}
function check() {
  const { task } = game, typed = task.den ? `${game.typed}/${game.below}` : game.typed, other = task.den && typed !== task.result;
  if (task.den ? Tasks.judge(task, game.typed, game.below) === 'right' : +typed === task.result) {
    game.streak++; game.right++; game.best = Math.max(game.best, game.streak);
    const gain = (choice.frac ? FRACTION : BASE) + Math.min(BONUS, game.streak - 1);
    game.km += gain; boost = 1; game.hold = .22; setAnswer(task.result, 'right'); sfx.right(game.streak);
    toast = { text: `+${gain} km`, age: 0 };
    if (other) { game.hold = 1.1; setAnswer(typed, 'right'); toast = { text: `${typed} = ${task.result}`, age: -.5 }; } // right, but not in lowest terms
    if (!game.beaten && game.record && game.km > game.record) { game.beaten = true; toast = { text: 'Neuer Rekord!', age: -.6, big: true }; sfx.record(); burst(40); }
  } else {
    game.streak = 0; game.hold = task.den ? 2.4 : 1.7; shake = .5; sfx.wrong(); setAnswer(task.result, 'wrong');
    toast = { text: `${task.text} = ${task.result}`, age: -.7 };
    game.missed.set(task.text, task.result); game.again.push({ task, at: game.asked + 3 });
  }
  readout();
}

function update(dt) {
  clock += dt; boost = Math.max(0, boost - dt * 1.6); shake = Math.max(0, shake - dt);
  if (toast && (toast.age += dt) > 1) toast = null;
  for (const s of sparks) { s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 160 * dt; }
  sparks = sparks.filter(s => s.age < 1.3);
  if (view === 'ride') { updateTrip(dt); return; }
  if (view !== 'play') updateBuild(dt);
  if (!game || view === 'home' || view === 'landed') { shown += (0 - shown) * Math.min(1, dt * 5); return; }
  shown += (game.km - shown) * Math.min(1, dt * 3.4);
  if (view !== 'play') return;
  if (game.count > 0) {
    const before = Math.ceil(game.count); game.count -= dt * 1.5;
    if (game.count <= 0) { sfx.lift(); boost = 1; $('task').style.visibility = ''; ask(); } else if (Math.ceil(game.count) !== before) sfx.count();
    return;
  }
  // The time stands still while a right solution is shown.
  if (game.hold > 0) { game.hold -= dt; if (game.hold > 0) return; if (game.left > 0) ask(); return; }
  // A fraction that is not finished for a while counts as it is, so that nobody gets stuck.
  if (game.task?.den && game.typed && game.below && (game.wait += dt) > 2.5) { check(); return; }
  const before = Math.ceil(game.left); game.left -= dt;
  if (game.left <= 5 && Math.ceil(game.left) !== before && game.left > 0) sfx.tick();
  if (game.left <= 0) endGame();
}

function endGame() {
  game.over = true; game.task = null;
  const old = game.record, won = game.km > old, here = PLACES.filter(p => p.km <= game.km).at(-1), next = PLACES.find(p => p.km > game.km);
  if (won) { records[Tasks.key(choice)] = game.km; save('records', records); burst(70); }
  $('etitle').textContent = won ? (old ? `Neuer Rekord: ${number(game.km)} km!` : `${number(game.km)} km hoch!`) : `${number(game.km)} km hoch`;
  const row = game.best === game.right ? 'alle' : game.best, lines = [`${game.right} ${game.right === 1 ? 'Aufgabe' : 'Aufgaben'} richtig` + (game.best > 2 ? `, ${row} in einer Reihe!` : '.')];
  if (old) lines.push(won ? `Das sind ${number(game.km - old)} km mehr als vorher.` : game.km === old ? 'Genau so hoch wie dein Rekord!' : `Bis zu deinem Rekord fehlen ${number(old - game.km)} km.`);
  if (here) lines.push(`Du warst ${here.name}.`);
  if (next && !(old && !won)) lines.push(`In ${next.km} km Höhe ${next.many ? 'warten' : 'wartet'} ${next.next}.`);
  $('etext').textContent = lines.join(' ') + (show3d ? earn(game.right) : '');
  $('ehead').style.display = game.missed.size ? '' : 'none';
  $('miss').innerHTML = [...game.missed].map(([t, r]) => `<li>${pretty(`${t} = ${r}`)}</li>`).join('');
  readout(); drawYard(); show('end');
  if (!game.right) sfx.end(); else melody(won ? 'glory' : 'fanfare');
}

$('keys').innerHTML = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'del'].map(k => `<button data-k="${k}"${k === 'clear' ? '>Leeren' : k === 'del' ? ' aria-label="Letzte Ziffer löschen">⌫' : '>' + k}</button>`).join('');
$('keys').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); wakeAudio(); key(b.dataset.k); } });
$('keys').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) key(b.dataset.k); }); // keyboard and screen readers
addEventListener('touchend', wakeAudio);
addEventListener('keydown', e => {
  if (view === 'ride') { if (e.key === 'ArrowLeft') trip.keys = -1; else if (e.key === 'ArrowRight') trip.keys = 1; else if (e.key === 'Escape') quit(); return; }
  if (view !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^[0-9]$/.test(e.key)) key(e.key); else if (game.task?.den && !game.low && /^([/]|Enter|ArrowDown)$/.test(e.key)) { e.preventDefault(); key('clear'); } else if (e.key === 'Backspace') key('del'); else if (e.key === 'Escape') goHome();
});
addEventListener('keyup', e => { if (trip && /^Arrow(Left|Right)$/.test(e.key)) trip.keys = 0; });
const goHome = () => { game = trip = build = null; toast = null; $('big').className = ''; document.body.classList.remove('launch'); drawHome(); show('home'); };
$('start').onclick = $('again').onclick = startGame;
// Leaving during the countdown keeps the rocket; during the ride it counts as the end of the ride.
const quit = () => view === 'ride' && trip.ride ? endTrip() : goHome();
$('quit').onclick = quit; $('back').onclick = $('onward').onclick = $('fromScores').onclick = goHome; $('fly').onclick = startTrip; $('skip').onclick = startRide;
// A finger that was still busy with the game must not press a button that has just appeared under it.
$('panel').addEventListener('click', e => { if ((view === 'end' || view === 'landed') && performance.now() - appeared < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
// A finger on the picture: steers the ride, or turns the rocket on the building site.
let finger = null;
const steer = e => { const r = $('stage').getBoundingClientRect(); trip.target = Math.max(-Ride.EDGE, Math.min(Ride.EDGE, ((e.clientX - r.left) / r.width * 2 - 1) * show3d.rideHalf())); };
$('stage').addEventListener('pointerdown', e => { if (!show3d || view === 'play' || e.target.closest('button')) return; wakeAudio(); finger = { id: e.pointerId, x: e.clientX }; if (trip?.ride && view === 'ride') steer(e); });
addEventListener('pointermove', e => { if (finger?.id !== e.pointerId) return; if (view === 'ride') { if (trip.ride) steer(e); } else { spin += (e.clientX - finger.x) * .012; finger.x = e.clientX; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (finger?.id === e.pointerId) finger = null; });
$('range').oninput = e => choose({ max: +e.target.value });
const showSound = () => { $('waves').style.display = sound ? '' : 'none'; $('sound').ariaLabel = sound ? 'Ton ausschalten' : 'Ton einschalten'; };
$('sound').onclick = () => { sound = !sound; save('sound', sound); wakeAudio(); if (!sound) silence(); else if (trip?.ride && view === 'ride') rideMusic(); showSound(); };

// ---------------------------------------------------------------- Drawing

const canvas = $('sky'), c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = 390, H = 400;
const hash = n => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
const oval = (x, y, rx, ry, turn = 0) => { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), turn, 0, 2 * Math.PI); c.fill(); };
const poly = (color, ...p) => { c.fillStyle = color; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
const line = (w, color, ...p) => { c.lineWidth = w; c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const box = (color, x, y, w, h, r) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const font = size => `800 ${size}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;

const SKY = [[0, '#4aa8e8', '#c9ebfb'], [40, '#2f86d6', '#8fd0f3'], [90, '#1c3f8f', '#4f8fd6'], [160, '#141a4d', '#33357f'], [400, '#0d1034', '#231f58'], [900, '#120a2c', '#3a1750']];
function mix(a, b, t) { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join()})`; }
function skyAt(km, which) { let i = SKY.findLastIndex(s => s[0] <= km); i = Math.max(0, Math.min(SKY.length - 2, i)); const t = Math.max(0, Math.min(1, (km - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]))); return mix(SKY[i][which], SKY[i + 1][which], t); }

function burst(n) { for (let i = 0; i < n; i++) { const a = hash(i + clock) * 6.28, v = 60 + 170 * hash(i * 3 + clock); sparks.push({ x: W / 2, y: H * .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, age: 0, color: ['#ffc83d', '#ff6b5e', '#7de0ff', '#fff', '#a6e37a'][i % 5] }); } }

/** The 3D pictures, with sky and stars from the flat canvas behind them. */
function draw3d(dpr) {
  const now = clock; let km = view === 'landed' ? 620 : 0;
  if (view === 'ride') { if (trip.ride) { km = 900; show3d.ride({ ride: trip.ride, model: trip.model, now, calm }); } else km = show3d.launch({ t: trip.t, model: trip.model, now, calm }); } else if (view === 'landed') show3d.yard({ model: trip.model, count: NEED, flying: null, spin: spin + now * .25, now, hop, moon: true, party, calm });
  else show3d.yard({ model: model(), count: build ? build.at - (build.t >= 1 && build.at > build.from) : Math.min(NEED, parts), flying: build && build.t >= 0 && build.to > build.from && build.from < NEED ? { part: build.t >= 1 ? build.at - 1 : build.at, k: build.t } : null, spin: spin + (calm ? 0 : .35 * Math.sin(now * .4)), now, hop, party, calm });
  c.setTransform(dpr, 0, 0, dpr, 0, 0); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, skyAt(km, 1)); g.addColorStop(1, skyAt(km, 2)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const dark = Math.max(0, Math.min(1, (km - 90) / 200)); if (dark) { c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.globalAlpha = dark * (.25 + .5 * hash(i + 3)); oval(hash(i + 50) * W, hash(i) * H, .7 + hash(i), .7 + hash(i)); } c.globalAlpha = 1; }
  if (view === 'ride' && trip.ride) { const f = $('fuel'), left = Math.max(0, 1 - trip.ride.t / Ride.SECONDS); f.firstElementChild.style.height = left * 100 + '%'; f.classList.toggle('low', left < .15); }
}

function draw() {
  if (view === 'scores') return;
  const dpr = canvas.width / W, scale = 5; // points for a kilometre
  if (show3d && view !== 'play') { draw3d(dpr); return; }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, skyAt(shown, 1)); g.addColorStop(1, skyAt(shown, 2)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const base = view === 'home' ? H - 46 : H * .74, size = Math.min(1.25, H / 290) * (view === 'home' ? 1.08 : 1), yOf = km => base + (shown - km) * scale;
  const dark = Math.max(0, Math.min(1, (shown - 60) / 60));
  if (dark) for (let i = 0; i < 90; i++) { const y = ((hash(i) * H * 1.2 + shown * (.5 + hash(i + 7))) % (H * 1.05)); c.globalAlpha = dark * (.35 + .6 * hash(i + 3)); c.fillStyle = '#fff'; oval(hash(i + 50) * W, y, .7 + hash(i) * 1.1, .7 + hash(i) * 1.1); } c.globalAlpha = 1;
  if (shown < 70) { c.fillStyle = '#fff6c4'; const y = H * .2 + shown * 1.2; c.globalAlpha = .35; oval(W * .2, y + 40, 42, 42); c.globalAlpha = 1; oval(W * .2, y + 40, 28, 28); }
  for (let i = 0; i < 26; i++) { // clouds, all below 45 km
    const km = 7 + i * 1.7, y = yOf(km) + 30 * hash(i), x = ((hash(i + 9) * (W + 160) + clock * (3 + 4 * hash(i))) % (W + 160)) - 80; if (y < -40 || y > H + 40) continue;
    c.globalAlpha = .8 - i * .02; c.fillStyle = '#fff'; const s = .7 + hash(i + 4) * .7; oval(x, y, 38 * s, 11 * s); oval(x - 13 * s, y - 8 * s, 17 * s, 13 * s); oval(x + 11 * s, y - 11 * s, 20 * s, 16 * s);
  } c.globalAlpha = 1;
  drawPlaces(yOf);
  if (shown < H / scale + 10) drawGround(yOf(0) + 34 * size);
  if (game?.record && view !== 'home') { // the line to beat
    const y = yOf(game.record) - 50 * size, won = game.km > game.record;
    if (y > -30 && y < H + 30) { c.setLineDash([12, 9]); line(3.5, won ? '#a6e37a' : '#ffc83d', [0, y], [W, y]); c.setLineDash([]); box(won ? '#a6e37a' : '#ffc83d', 10, y - 26, 112, 22, 8); c.fillStyle = '#17304f'; c.font = font(14); c.textAlign = 'left'; c.fillText(won ? 'Geschafft!' : 'Dein Rekord', 18, y - 10); }
  }
  const rx = W * (view === 'home' ? .5 : .5), wob = shake > 0 && !calm ? Math.sin(clock * 60) * shake * 14 : 0, float = view === 'home' || game?.count > 0 || calm ? 0 : Math.sin(clock * 2.2) * 4;
  c.save(); c.translate(rx + wob, base + float); c.rotate(wob * .012 + (view === 'home' ? 0 : Math.sin(clock * 1.6) * .03)); c.scale(size, size); drawRocket(); c.restore();
  if (view === 'play' && game.count > 0) { c.fillStyle = '#fff'; c.font = font(84); c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = '#17304f'; c.lineJoin = 'round'; const n = String(Math.ceil(game.count)); c.strokeText(n, W * .2, H * .62); c.fillText(n, W * .2, H * .62); }
  if (toast && view === 'play') { const t = Math.max(0, toast.age); c.globalAlpha = 1 - t; c.font = font(toast.big ? 32 : 24); c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = '#17304f'; c.fillStyle = toast.big ? '#ffc83d' : '#fff'; const y = Math.max(96, base - 118 * size - t * 26); c.strokeText(toast.text, W / 2, y); c.fillText(toast.text, W / 2, y); c.globalAlpha = 1; }
  for (const s of sparks) { c.globalAlpha = 1 - s.age / 1.3; c.fillStyle = s.color; oval(s.x, s.y, 4.5, 4.5); } c.globalAlpha = 1;
  if (view === 'play') { const f = $('fuel'); f.firstElementChild.style.height = Math.max(0, game.left / SECONDS * 100) + '%'; f.classList.toggle('low', game.left <= 10); }
}

function drawGround(y) {
  c.fillStyle = '#7cc85a'; oval(W * .15, y + 34, W * .55, 58); c.fillStyle = '#5fb045'; oval(W * .85, y + 40, W * .6, 60); c.fillStyle = '#4b9a38'; c.fillRect(0, y + 14, W, 600);
  box('#8b98a8', W / 2 - 62, y + 4, 124, 16, 6); box('#a9b6c5', W / 2 - 62, y + 4, 124, 6, 4);
  line(6, '#c2413a', [W / 2 + 56, y + 6], [W / 2 + 56, y - 112]); line(6, '#c2413a', [W / 2 + 74, y + 6], [W / 2 + 74, y - 112]); for (let i = 0; i < 6; i++) line(3, '#e8776f', [W / 2 + 56, y - 4 - i * 18], [W / 2 + 74, y - 20 - i * 18]);
}
/** The ground of the drawing is the end of the engine, the tip is about 118 above. */
function drawRocket() {
  const fire = view === 'home' || view === 'end' || game?.count > 0 ? 0 : .55 + boost * .9 + Math.min(10, game.streak) * .05;
  if (fire) { const f = fire * (1 + .16 * Math.sin(clock * 47)); poly('#ff7a2e', [-15, 4], [15, 4], [6, 26 + 30 * f], [0, 34 + 44 * f], [-6, 26 + 30 * f]); poly('#ffc83d', [-10, 4], [10, 4], [0, 14 + 34 * f]); poly('#fff6d8', [-5, 4], [5, 4], [0, 8 + 17 * f]); }
  c.fillStyle = '#b8232b'; c.beginPath(); c.moveTo(-20, -44); c.quadraticCurveTo(-44, -20, -40, 14); c.quadraticCurveTo(-28, -4, -16, -4); c.fill();
  c.fillStyle = '#e0353a'; c.beginPath(); c.moveTo(20, -44); c.quadraticCurveTo(44, -20, 40, 14); c.quadraticCurveTo(28, -4, 16, -4); c.fill();
  box('#5b6a7c', -14, -6, 28, 11, 4);
  const body = new Path2D('M0-118C22-100 29-70 27-42 26-24 21-10 17-3H-17C-21-10-26-24-27-42-29-70-22-100 0-118z');
  c.fillStyle = '#f7fafd'; c.fill(body); c.save(); c.clip(body);
  c.fillStyle = '#d3deea'; c.fillRect(-32, -120, 15, 120); c.fillStyle = '#e0353a'; c.fillRect(-32, -122, 64, 33); c.fillStyle = '#b8232b'; c.fillRect(-32, -122, 15, 33); c.fillStyle = '#e0353a'; c.fillRect(-32, -21, 64, 8); c.restore();
  // The pilot: a rabbit behind the window
  c.fillStyle = '#17304f'; oval(0, -58, 19.5, 19.5); c.save(); c.beginPath(); c.arc(0, -58, 15.5, 0, 7); c.clip(); c.fillStyle = '#9fdcf7'; c.fillRect(-20, -80, 40, 44);
  const sad = shake > 0; for (const s of [-1, 1]) { c.save(); c.translate(s * 4.5, -60); c.rotate(s * (sad ? 1.1 : .16 + .05 * Math.sin(clock * 5))); c.fillStyle = '#a9794f'; oval(0, -7, 3, 8.5); c.fillStyle = '#e7a9a0'; oval(0, -7, 1.4, 6); c.restore(); }
  c.fillStyle = '#a9794f'; oval(0, -51, 10, 8.5); c.fillStyle = '#f3e3cd'; oval(-2.4, -47.5, 3.6, 3); oval(2.4, -47.5, 3.6, 3); c.fillStyle = '#21130b';
  if (clock % 3.3 < .12) { line(1.3, '#21130b', [-6, -53], [-3, -53]); line(1.3, '#21130b', [3, -53], [6, -53]); } else { oval(-4.4, -53, 1.7, 2); oval(4.4, -53, 1.7, 2); c.fillStyle = '#fff'; oval(-3.8, -53.7, .6, .6); oval(5, -53.7, .6, .6); }
  c.fillStyle = '#e58b8b'; oval(0, -49.5, 1.4, 1.1); c.restore(); c.fillStyle = '#ffffff70'; oval(-7, -66, 4.5, 2.4, -.7);
}

function drawPlaces(yOf) {
  const label = (text, x, y) => { // two lines, name and height, with a dark edge so that they can be read on clouds too
    if (view === 'home') return;
    c.font = font(13); c.textAlign = 'center'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#17304fcc'; c.fillStyle = '#fff';
    text.split('|').forEach((t, i) => { c.strokeText(t, x, y + i * 15); c.fillText(t, x, y + i * 15); });
  };
  const at = (km, x, paint, text) => { const y = yOf(km) - 60; if (y < -90 || y > H + 60) return; c.save(); c.globalAlpha = Math.max(0, Math.min(1, (y - 70) / 40)); c.translate(x, y); paint(); label(text, 0, 38); c.restore(); c.globalAlpha = 1; };
  const left = Math.max(54, W * .18), right = W - Math.max(96, W * .2);
  at(10, right, () => { poly('#dfe8f1', [-6, 0], [-22, 18], [-12, 18], [12, 2]); box('#fff', -34, -7, 66, 14, 7); poly('#e0353a', [-34, -4], [-42, -20], [-30, -20], [-20, -4]); c.fillStyle = '#4aa8e8'; for (let i = 0; i < 6; i++) oval(-18 + i * 8, -1, 2, 2); poly('#c4d2e0', [-4, 2], [-20, 22], [-9, 22], [12, 4]); }, 'Flugzeug|10 km');
  at(30, left, () => { c.fillStyle = '#ff8a5c'; oval(0, -18, 19, 22); c.fillStyle = '#ffb08c'; oval(-6, -25, 6, 8); line(1.5, '#fff', [0, 4], [0, 16]); box('#8b5a33', -6, 15, 12, 9, 2); }, 'Wetterballon|30 km');
  at(80, right, () => { for (const [x, y] of [[0, 0], [-34, -22], [18, -34]]) { line(3, '#ffffff55', [x, y], [x + 34, y - 26]); c.fillStyle = '#fff3a8'; oval(x, y, 4, 4); } }, 'Sternschnuppen|80 km');
  const edge = yOf(100) - 60; if (view !== 'home' && edge > 70 && edge < H + 20) { line(1.5, '#ffffff80', [0, edge], [W * .3, edge]); label('Weltraum|ab 100 km', left, edge + 18); }
  const aur = yOf(200) - 40; if (aur > -160 && aur < H + 120) { for (let i = 0; i < 26; i++) { const x = i * W / 25, y = aur + Math.sin(i * .5 + clock * .7) * 16, h = 70 + 34 * Math.sin(i * 1.3 + clock); const l = c.createLinearGradient(0, y - h, 0, y); l.addColorStop(0, '#7a5cff00'); l.addColorStop(1, '#5dffb099'); c.fillStyle = l; c.fillRect(x - W / 50, y - h, W / 25 + 1, h); } label('Polarlichter|200 km', left, aur + 20); }
  at(400, right, () => { box('#dfe6ee', -26, -5, 52, 10, 5); box('#b9c5d2', -7, -15, 14, 30, 5); for (const x of [-46, 34]) for (const y of [-22, 4]) { box('#3f63c9', x, y, 13, 19, 2); line(1, '#8fa9f0', [x + 6.5, y], [x + 6.5, y + 19]); } line(3, '#dfe6ee', [-40, 0], [40, 0]); }, 'ISS|400 km');
  at(500, left + 6, () => { c.rotate(-.35); box('#cfd8e2', -26, -10, 46, 20, 5); box('#8c9aab', 16, -10, 9, 20, 3); box('#d6a93a', -12, -31, 22, 14, 2); box('#d6a93a', -12, 17, 22, 14, 2); c.rotate(.35); }, 'Hubble|500 km');
  at(650, right, () => { c.fillStyle = '#e8e2cf'; oval(0, -12, 26, 26); c.fillStyle = '#cfc6ab'; oval(-9, -18, 6, 5); oval(8, -4, 7, 6); oval(6, -24, 4, 3); }, 'Der Mond|ist noch weit!');
  at(800, left + 6, () => { box('#ffc83d', -10, -14, 20, 24, 4); box('#3f63c9', -40, -9, 26, 14, 2); box('#3f63c9', 14, -9, 26, 14, 2); line(2, '#fff', [0, -14], [0, -24]); c.fillStyle = '#fff'; oval(0, -25, 7, 3); }, 'Wettersatellit|800 km');
}

function resize() {
  const r = $('stage').getBoundingClientRect(), dpr = Math.min(2.5, devicePixelRatio || 1); W = Math.max(1, r.width); H = Math.max(1, r.height);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  if (!show3d || view === 'play' || view === 'scores') return;
  $('yard').classList.toggle('tight', H < 345); const stage = r.top, top = view === 'ride' ? 0 : Math.max(8, (view === 'home' ? $('sound') : $('record')).getBoundingClientRect().bottom - stage - (H < 330 ? 40 : 6)), yard = $('yard').offsetHeight;
  show3d.resize(W, H, Math.min(2, dpr), top, yard && view !== 'ride' ? yard + 14 : 14);
}
new ResizeObserver(() => { resize(); draw(); }).observe($('stage'));
let last = 0;
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); draw(); }

/** For checking the game with a program. */
self.rakete = { ask, melody: () => band && band.name, steps: () => band?.groove?.steps(), update, key, draw, state: () => ({ view, game, records, choice, shown, parts, rides, rideBest, trip, build, worth: worth(), has3d: !!show3d }), setParts: n => { parts = n; save('parts', n); build = null; drawYard(); }, jump: km => { game.km = shown = km; } };
show3d = Space.create($('space')); if (!show3d) document.body.classList.add('flat'); // without 3D it stays the game it was
showSound(); drawHome(); resize(); requestAnimationFrame(frame);
}
