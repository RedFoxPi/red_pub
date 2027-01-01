'use strict';
// Hoppels Futterküche: the rule of three ("Dreisatz"), always by way of one. No libraries, no files.
{
const GUESTS = 6, SECONDS = 180, COINS = 10, BONUS = 5;
const LEVELS = [
  { name: 'Gerecht verteilen', about: 'Mit den Pfoten: Futter in die Näpfe' },
  { name: 'Die Tabelle', about: 'Schritt für Schritt, ohne Uhr' },
  { name: 'Bestellungen', about: 'Textaufgaben, 3 Minuten' },
];
// l and r are the heads of the two columns. All numbers in the texts are at least 2, so the plural always fits.
const STORIES = [
  { l: 'Kaninchen', r: 'Karotten', text: (a, A, b) => `${a} Kaninchen fressen ${A} Karotten. Wie viele Karotten fressen ${b} Kaninchen?` },
  { l: 'Portionen', r: 'Radieschen', text: (a, A, b) => `Für ${a} Portionen Salat braucht Hoppel ${A} Radieschen. Wie viele braucht er für ${b} Portionen?` },
  { l: 'Säcke', r: 'Euro', text: (a, A, b) => `${a} Säcke Heu kosten ${A} Euro. Wie viel kosten ${b} Säcke?` },
  { l: 'Stunden', r: 'Kilometer', text: (a, A, b) => `Der Futterwagen fährt in ${a} Stunden ${A} Kilometer. Wie weit kommt er in ${b} Stunden?` },
  { l: 'Kisten', r: 'Kilo', text: (a, A, b) => `${a} Kisten Äpfel wiegen ${A} Kilo. Wie viel wiegen ${b} Kisten?` },
  { l: 'Beete', r: 'Salatköpfe', text: (a, A, b) => `In ${a} Beeten wachsen ${A} Salatköpfe. Wie viele wachsen in ${b} Beeten?` },
  { l: 'Tage', r: 'Knabberstangen', text: (a, A, b) => `Ein Vorrat von ${A} Knabberstangen reicht ${a} Tage. Wie viele Stangen braucht Hoppel für ${b} Tage?` },
  { l: 'Bleche', r: 'Kekse', text: (a, A, b) => `Auf ${a} Bleche passen ${A} Möhrenkekse. Wie viele passen auf ${b} Bleche?` },
  { l: 'Gläser', r: 'Löffel', text: (a, A, b) => `Für ${a} Gläser Möhrensaft nimmt Hoppel ${A} Löffel Honig. Wie viele Löffel nimmt er für ${b} Gläser?` },
];
const FOODS = [['Karotten', 'carrot'], ['Radieschen', 'radish'], ['Salatblätter', 'leaf'], ['Knabberstangen', 'stick']];

// ---------------------------------------------------------------- Tasks

const pick = n => Math.floor(Math.random() * n), from = (low, high) => low + pick(high - low + 1);
/** a things belong to A = a * one; asked for b. Level 1 is small enough to hand out. */
function makeTask(level, max) {
  const ten = Math.min(10, max);
  for (;;) {
    const a = level === 1 ? from(2, 4) : from(2, ten), one = level === 1 ? from(2, 5) : from(2, ten), b = level === 1 ? from(2, 6) : from(2, max);
    // If b is a multiple of a, the way by one is not needed: only now and then.
    if (a === b || level > 1 && b % a === 0 && Math.random() < .8) continue;
    const food = FOODS[pick(FOODS.length)], story = level === 1 ? { l: 'Kaninchen', r: food[0] } : STORIES[pick(STORIES.length)];
    return { a, A: a * one, one, b, B: b * one, story, food: food[1] };
  }
}
/** Which fields are open. In level 2 the arrows are given at first, then asked for, then gone. */
function stepsFor(level, guest) {
  if (level === 1) return ['share', 'B'];
  if (level === 3) return ['B'];
  return guest >= 2 && guest < 4 ? ['down', 'one', 'up', 'B'] : ['one', 'B'];
}
const wanted = (t, step) => ({ down: t.a, one: t.one, up: t.b, B: t.B })[step];
function hintFor(t, step) {
  const { l, r } = t.story;
  return { down: `Von ${t.a} zur 1: Durch welche Zahl musst du teilen?`, one: `${t.A} ${r} gerecht auf ${t.a} ${l} verteilen: ${t.A} : ${t.a}`,
    up: `Von 1 zu ${t.b}: Mal welche Zahl?`, B: `Zu 1 gehören ${t.one} ${r}. Du brauchst das ${t.b}-Fache: ${t.b} · ${t.one}` }[step];
}
/** What probably went wrong in the head, and in which line of the table. */
function diagnose(t, value) {
  if (value === t.one) return ['B', `${t.one} ist das Ergebnis für 1. Es fehlt noch: ${t.b} · ${t.one}.`];
  if (value === t.A + t.b - t.a) return ['one', `Plus hilft hier nicht. Erst auf die 1, dann auf ${t.b}!`];
  if (value === t.A * t.b) return ['one', `Da fehlt ein Schritt: Erst ${t.A} durch ${t.a} teilen.`];
  if (value === t.A) return ['B', `${t.A} gehört zu ${t.a}. Gefragt ist ${t.b}.`];
  if (value % t.b === 0 && value) return ['one', `Schau auf den Schritt zur 1: ${t.A} : ${t.a} = ${t.one}.`];
  return ['B', `Erst auf die 1: Das sind ${t.one}. Dann ${t.b} · ${t.one} = ${t.B}.`];
}

// ---------------------------------------------------------------- Pictures

const COATS = [['#a9794f', '#855a37', '#f3e3cd'], ['#f1ebe3', '#cfc3b5', '#fff'], ['#6e5a50', '#524139', '#d9c9bd'], ['#d99a55', '#b3763a', '#fff3df'], ['#8f8b93', '#6d6972', '#e4e1e8'], ['#4b4249', '#332c32', '#b9aeb8']];
function bunny(coat, { chef = false, sad = false } = {}) {
  const [fur, dark, belly] = COATS[coat % COATS.length], lean = sad ? 62 : chef ? 34 : 9, off = chef ? 20 : 13, top = chef ? 30 : 24;
  const ear = s => `<g transform="rotate(${s * lean} ${50 + s * off} 45)"><ellipse cx="${50 + s * off}" cy="${top}" rx="7.5" ry="23" fill="${s < 0 ? dark : fur}"/><ellipse cx="${50 + s * off}" cy="${top + 1}" rx="3.6" ry="16" fill="#e7a9a0"/></g>`;
  const hat = '<path fill="#fff" d="M31 36c-13-2-14-19-1-20 2-12 17-15 21-7 7-7 20-2 19 8 12 2 11 18-1 19z"/><path fill="#e6ddd2" d="M31 32h38v8q-19 6-38 0z"/>';
  return `<svg viewBox="0 0 100 128" aria-hidden="true"><ellipse cx="50" cy="104" rx="29" ry="30" fill="${fur}"/><ellipse cx="50" cy="108" rx="18" ry="22" fill="${chef ? '#e8671a' : belly}"/>${chef ? '<path stroke="#fff" stroke-width="3" fill="none" d="M36 92q14 8 28 0"/>' : ''}
  ${ear(-1)}${ear(1)}<ellipse cx="50" cy="59" rx="27" ry="23" fill="${fur}"/>${chef ? hat : ''}<ellipse cx="42" cy="68" rx="10" ry="8" fill="${belly}"/><ellipse cx="58" cy="68" rx="10" ry="8" fill="${belly}"/>
  <ellipse cx="38" cy="55" rx="4.6" ry="5.4" fill="#21130b"/><ellipse cx="62" cy="55" rx="4.6" ry="5.4" fill="#21130b"/><circle cx="39.6" cy="53" r="1.6" fill="#fff"/><circle cx="63.6" cy="53" r="1.6" fill="#fff"/>
  <ellipse cx="50" cy="63" rx="3.6" ry="2.6" fill="#e07f7f"/><path stroke="#21130b" stroke-width="1.8" stroke-linecap="round" fill="none" d="${sad ? 'M44 74q6-5 12 0' : 'M43 69q3.500 4 7 0 3.500 4 7 0'}"/>
  <ellipse cx="31" cy="95" rx="7" ry="11" fill="${dark}" transform="rotate(24 31 95)"/><ellipse cx="69" cy="95" rx="7" ry="11" fill="${dark}" transform="rotate(-24 69 95)"/></svg>`.replace(/(\.\d)00/g, '$1');
}
const FOOD = {
  carrot: '<path fill="#4f9d3a" d="M24 13c-1-5 0-8 3-11 1 4 1 6 0 9 3-4 6-5 10-4-2 5-5 7-10 8z"/><path fill="#f57f17" d="M13 15c5-5 14-2 15 4-3 10-13 17-24 19C5 28 7 20 13 15z"/><path stroke="#c95f08" stroke-width="1.6" stroke-linecap="round" d="M14 19l4 3M10 26l4 2"/>',
  radish: '<path fill="#4f9d3a" d="M20 15C12 12 11 6 14 2c5 2 6 6 6 10 1-5 4-9 9-9 1 6-3 11-8 13z"/><circle cx="20" cy="23" r="10" fill="#d8315b"/><path fill="#fff" d="M14 30q6 4 12 0l-6 9z"/><circle cx="16" cy="20" r="2.6" fill="#f08aa5"/>',
  leaf: '<path fill="#6dbb3c" d="M20 3c6 1 7 5 10 7s5 6 3 11-2 11-11 12c-10 1-13-5-15-11S8 12 11 9s4-6 9-6z"/><path stroke="#d9f2b0" stroke-width="2.4" stroke-linecap="round" fill="none" d="M20 10v28M20 18l-7-4M20 24l8-6"/>',
  stick: '<g transform="rotate(35 20 20)"><path stroke="#d9b98a" stroke-width="4" d="M20 28v11"/><rect x="13" y="1" width="14" height="29" rx="7" fill="#b9762f"/><g fill="#ffe9a8"><circle cx="17" cy="8" r="1.8"/><circle cx="23" cy="18" r="1.8"/><circle cx="17" cy="24" r="1.8"/></g><g fill="#8bc34a"><circle cx="23" cy="11" r="1.8"/><circle cx="17" cy="16" r="1.8"/></g></g>',
};
const food = kind => `<svg viewBox="0 0 40 40" aria-hidden="true">${FOOD[kind]}</svg>`;
const star = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="${on ? '#ffb81f' : '#e9ddcb'}" d="M12 1.500l3.200 6.800 7.300.9-5.400 5.100 1.400 7.400L12 18.100l-6.500 3.600 1.400-7.400L1.500 9.200l7.300-.9z"/></svg>`.replace('1.500l', '1.5l');

// ---------------------------------------------------------------- Saved things and sound

const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem('futter.' + key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem('futter.' + key, JSON.stringify(value)); } catch { /* plays without it */ } };
const records = load('records', {});
let level = Math.max(1, Math.min(3, load('level', 1))), max = Math.max(5, Math.min(25, load('max', 10))), sound = load('sound', true), audio = null;
const recordKey = (l = level) => l === 1 ? '1' : `${l}-${max}`;
const number = n => n.toLocaleString('de-DE');

function wakeAudio() {
  if (!audio) { const A = self.AudioContext || self.webkitAudioContext; if (A) try { audio = new A(); } catch { return; } }
  if (audio && audio.state !== 'running') audio.resume().catch(() => {});
}
function tone(f, to, length, volume = .11, type = 'triangle', delay = 0) {
  if (!audio || !sound) return;
  const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(volume, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + length);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length + .02);
}
const chime = (notes, gap = .09) => notes.forEach((f, i) => tone(f, f, .2, .11, 'triangle', i * gap));
const sfx = { key: () => tone(640, 600, .04, .05), drop: () => tone(300, 190, .09, .12, 'sine'), right: () => chime([587, 880], .07), wrong: () => tone(250, 160, .28, .1, 'square'), served: () => chime([523, 659, 784]), tick: () => tone(990, 990, .05, .06, 'square'), win: () => chime([523, 659, 784, 1047, 784, 1047, 1319], .11) };

// ---------------------------------------------------------------- Game

const $ = id => document.getElementById(id);
let game = null, view = 'home', howStep = 0, pace = 1, appeared = 0;
const show = next => { if (next === 'end') appeared = performance.now(); view = next; document.body.dataset.view = next; $('clock').hidden = !(next === 'play' && game?.level === 3); };
/** Runs later, unless the round has been left. */
const later = (ms, run) => { const g = game; setTimeout(() => { if (g === game) run(); }, ms * pace); };
const say = (text, kind = '') => { $('say').textContent = text; $('say').className = 'say ' + kind; };

function drawHome() {
  $('levels').innerHTML = LEVELS.map((l, i) => { const r = records[recordKey(i + 1)]; return `<button id="level${i + 1}" aria-pressed="${level === i + 1}"><i>${i + 1}</i><span>${l.name}<small>${l.about}</small></span><em>${r ? i === 2 ? number(r) + ' Taler' : r + ' von ' + possible(i + 1) + ' ★' : ''}</em></button>`; }).join('');
  LEVELS.forEach((l, i) => $('level' + (i + 1)).onclick = () => { level = i + 1; save('level', level); drawHome(); $('level' + level).focus({ preventScroll: true }); });
  $('range').value = max; $('range').disabled = level === 1; $('range').style.setProperty('--at', `calc(17px + (100% - 34px) * ${(max - 5) / 20})`);
  $('rangeText').textContent = level === 1 ? 'Hier gibt es nur kleine Zahlen' : 'Zahlen bis'; $('max').textContent = level === 1 ? '' : max;
  $('scene').className = 'chef'; $('scene').innerHTML = `<div class="who">${bunny(0, { chef: true })}</div>`;
}
const possible = l => Array.from({ length: GUESTS }, (_, g) => stepsFor(l, g).length).reduce((a, b) => a + b, 0);

function startGame() {
  wakeAudio();
  game = { level, guest: -1, stars: [], coins: 0, streak: 0, served: 0, left: SECONDS, paused: false, last: '' };
  nextGuest(); show('play');
}
function nextGuest() {
  const g = game; g.guest++;
  if (g.level < 3 ? g.guest >= GUESTS : g.left <= 0) { endGame(); return; }
  do g.task = makeTask(g.level, max); while (g.task.story.l + g.task.story.r + g.task.a === g.last || g.level > 1 && g.task.story === g.story);
  g.last = g.task.story.l + g.task.story.r + g.task.a; g.story = g.task.story;
  Object.assign(g, { steps: stepsFor(g.level, g.guest), at: 0, filled: {}, typed: '', misses: 0, done: false, paused: false, explain: null, coat: 1 + g.guest % 5 });
  if (g.level === 1) { const t = g.task; g.bowls = Array(t.a).fill(0); g.tray = t.A; say(`${t.a} Kaninchen bekommen ${t.A} ${t.story.r}. Verteile sie gerecht!`); }
  else say(g.level === 3 ? '' : g.guest === 0 ? 'Erst auf die 1, dann auf das Ziel!' : g.guest === 2 ? 'Jetzt füllst du auch die Pfeile aus.' : g.guest === 4 ? 'Jetzt ohne Pfeile. Du kannst das!' : 'Wie kommst du auf die 1?');
  drawPlay();
}

function tableHtml(t, { filled = {}, now = null, typed = '', arrows = 'shown', rows = 3 }) {
  const out = [`<div class="head" style="grid-area:1/2">${t.story.l}</div><div class="head" style="grid-area:1/3">${t.story.r}</div>`];
  const cell = (row, col, step, value, extra = '') => {
    const open = step && !(step in filled), text = open ? now === step ? typed || '?' : '' : value;
    out.push(`<div class="cell ${extra} ${open ? 'gap' : ''} ${now === step && step ? 'now' : ''} ${filled[step] || ''}" style="grid-area:${row * 2}/${col}/span 2">${text}</div>`);
  };
  cell(1, 2, null, t.a); cell(1, 3, null, t.A);
  if (rows > 1) { cell(2, 2, null, 1, 'one'); cell(2, 3, 'one', t.one, 'one'); } if (rows > 2) { cell(3, 2, null, t.b); cell(3, 3, 'B', t.B); }
  if (arrows !== 'none') for (const [step, row, sign, n] of [['down', 3, ':', t.a], ['up', 5, '·', t.b]]) for (const side of ['l', 'r']) {
    if (row / 2 + .5 > rows) continue;
    const ask = arrows === 'asked', open = ask && !(step in filled); if (ask && side === 'r' && open) continue; // the right arrow follows from the left one
    out.push(`<div class="op ${side} ${open ? 'gap' : ''} ${now === step ? 'now' : ''}" style="grid-area:${row}/${side === 'l' ? 1 : 4}/span 2"><svg viewBox="0 0 16 40"><path d="M14 2C0 8 0 32 13 37M6 37.5l8 0-3-8"/></svg><span>${sign} ${open ? now === step ? typed || '?' : '' : n}</span></div>`);
  }
  return out.join('');
}

function drawPlay() {
  const g = game, t = g.task, step = g.done ? null : g.steps[g.at], sharing = step === 'share', story = g.level > 1;
  $('score').textContent = g.level === 3 ? `${number(g.coins)} Taler` : `${g.stars.filter(Boolean).length} ★`;
  $('sub').textContent = g.level === 3 ? (records[recordKey()] ? `Rekord ${number(records[recordKey()])}` : 'Deine erste Schicht') : `Gast ${g.guest + 1} von ${GUESTS}`;
  const scene = $('scene'); scene.className = story ? 'order' : 'seats';
  if (story) { if (scene.dataset.guest !== g.guest + '|' + t.B || !scene.querySelector('.bubble')) { scene.dataset.guest = g.guest + '|' + t.B; scene.innerHTML = '<div class="bubble"></div><div class="who"></div>'; scene.querySelector('.bubble').textContent = t.story.text(t.a, t.A, t.b); }
    scene.querySelector('.who').innerHTML = bunny(g.coat, { sad: !!g.explain }); scene.querySelector('.who').classList.toggle('happy', g.done && !g.explain);
  } else {
    const bowls = sharing ? g.bowls : Array(t.b).fill(t.one), n = bowls.length;
    scene.innerHTML = `<div id="seats" style="--cols:${n <= 3 ? n : n === 4 && $('stage').clientWidth < 500 ? 2 : Math.min(n, $('stage').clientWidth < 620 ? 3 : 6)}">${bowls.map((k, i) => `<button class="seat ${g.done ? 'happy' : ''}" data-i="${i}" aria-label="Kaninchen ${i + 1}: ${k} ${t.story.r}">${bunny(i + 1)}<span class="bowl">${`<span class="food">${food(t.food)}</span>`.repeat(k)}</span></button>`).join('')}</div>`;
  }
  const table = g.level < 3 || g.explain; $('table').hidden = !table;
  if (table) $('table').innerHTML = tableHtml(t, g.explain ? { filled: { down: '', up: '', one: g.explain === 'one' ? 'shown' : '', B: g.explain === 'B' ? 'shown' : '' } }
    : { filled: g.filled, now: step, typed: g.typed, arrows: g.level === 1 ? 'shown' : g.guest < 2 ? 'shown' : g.guest < 4 ? 'asked' : 'none' });
  $('answer').hidden = !!table; $('answer').className = g.done ? 'good' : ''; $('answer').firstElementChild.textContent = g.done ? t.B : g.typed || '?'; $('answer').lastElementChild.textContent = t.story.r;
  $('tray').hidden = !sharing; if (sharing) $('tray').innerHTML = `<span class="food">${food(t.food)}</span>`.repeat(g.tray);
  $('keys').hidden = sharing || !!g.explain; $('next').hidden = !g.explain;
  $('say').hidden = g.level === 3 && !g.explain;
}

/** One field is right (star if it was right at once). */
function solved(step, first) {
  const g = game, t = g.task;
  g.filled[step] = first ? 'ok' : 'shown'; g.typed = ''; g.misses = 0; if (g.level < 3) g.stars.push(first); g.at++;
  if (g.at < g.steps.length) {
    const next = g.steps[g.at]; sfx.right();
    say(next === 'B' ? g.level === 1 ? `Jedes bekommt ${t.one}! Und wie viele brauchen ${t.b} Kaninchen?` : `Zu 1 gehören ${t.one}. Und zu ${t.b}?` : next === 'one' ? `${t.A} : ${t.a} = ?` : `Und wie kommst du von 1 zu ${t.b}?`, first ? 'good' : '');
  } else {
    g.done = true; g.served++; sfx.served();
    if (g.level === 3) { g.streak++; g.coins += COINS + Math.min(BONUS, g.streak - 1); }
    say(`${t.B} ${t.story.r} für ${t.b}. ${['Lecker!', 'Danke, Hoppel!', 'Genau richtig!', 'Mampf!'][pick(4)]}`, 'good'); later(g.level === 3 ? 1000 : 1900, nextGuest);
  }
  drawPlay();
}
function check() {
  const g = game, t = g.task, step = g.steps[g.at], value = +g.typed;
  if (!g.typed) return;
  if (value === wanted(t, step)) { solved(step, g.misses === 0); return; }
  sfx.wrong(); g.typed = ''; g.misses++;
  if (g.level === 3) { const [line, text] = diagnose(t, value); g.explain = line; appeared = performance.now(); g.streak = 0; g.paused = true; g.done = true; say(text, 'bad'); drawPlay(); return; }
  if (g.misses === 1) { const extra = step === 'B' && value === t.A + t.b - t.a ? 'Plus hilft hier nicht. ' : ''; say(extra + hintFor(t, step), 'bad'); drawPlay(); return; }
  const text = `${hintFor(t, step).split(': ').at(-1).replace('Mal welche Zahl?', 'mal').replace('Durch welche Zahl musst du teilen?', 'durch')} ${step === 'one' || step === 'B' ? '= ' : ''}${wanted(t, step)}.`;
  solved(step, false); say((step === 'one' || step === 'B' ? '' : 'Von ' + (step === 'down' ? t.a + ' zur 1: ' : '1 zu ' + t.b + ': ')) + text + (g.done ? '' : ' Weiter geht’s!'));
}
function key(k) {
  const g = game; if (view !== 'play' || g.done || g.steps[g.at] === 'share') return;
  if (k === 'ok') { check(); return; }
  if (k === 'del') g.typed = g.typed.slice(0, -1); else if (g.typed.length < 3 && (g.typed || k !== '0')) g.typed += k;
  sfx.key(); drawPlay();
}

// ------------------------------------------------ Handing out: drag the food, or tap on a rabbit

function move(source, target) { // a bowl number, or -1 for the tray
  const g = game; if (source === target) return;
  if (source < 0) { if (!g.tray) return; g.tray--; } else { if (!g.bowls[source]) return; g.bowls[source]--; }
  if (target < 0) g.tray++; else g.bowls[target]++;
  sfx.drop();
  if (!g.tray) {
    if (new Set(g.bowls).size === 1) { solved('share', g.misses === 0); g.filled.one = 'ok'; drawPlay(); return; }
    g.misses++; say('Alles verteilt, aber noch nicht gerecht. Tippe auf ein Kaninchen, das zu viel hat.', 'bad');
  }
  drawPlay();
}
const sharing = () => view === 'play' && game && !game.done && game.steps[game.at] === 'share';
let drag = null, dragged = false;
addEventListener('pointerdown', e => {
  const f = e.target.closest?.('.food'); dragged = false; if (!f || !sharing() || drag) return;
  const seat = f.closest('.seat'); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: seat ? +seat.dataset.i : -1, node: f, ghost: null };
});
const targetAt = (x, y) => { const e = document.elementFromPoint(x, y), s = e?.closest('.seat') || document.elementFromPoint(x, y - 30)?.closest('.seat'); return s ? +s.dataset.i : e?.closest('#panel') ? -1 : null; };
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.ghost) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return; drag.ghost = document.createElement('div'); drag.ghost.className = 'ghost'; drag.ghost.innerHTML = food(game.task.food); document.body.append(drag.ghost); drag.node.style.opacity = .25; }
  drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
  const over = targetAt(e.clientX, e.clientY); document.querySelectorAll('.seat').forEach((s, i) => s.classList.toggle('over', i === over));
});
const drop = e => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
  if (!d.ghost) { if (d.from < 0 && sharing()) say('Zieh das Futter zu einem Kaninchen oder tippe auf ein Kaninchen.'); return; }
  d.ghost.remove(); dragged = true; if (!sharing()) return;
  const to = e.type === 'pointerup' ? targetAt(e.clientX, e.clientY) : null; if (to === null || to === d.from) drawPlay(); else move(d.from, to);
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
$('scene').addEventListener('click', e => {
  const s = e.target.closest('.seat'); if (!s || !sharing() || dragged) return;
  const i = +s.dataset.i; if (game.tray) move(-1, i); else move(i, -1);
  document.querySelector(`.seat[data-i="${i}"]`)?.focus({ preventScroll: true });
});

// ---------------------------------------------------------------- End, explanation, buttons

function endGame() {
  const g = game, old = records[recordKey()] || 0, stars = g.stars.filter(Boolean).length, result = g.level === 3 ? g.coins : stars, won = result > old, all = g.level < 3 && stars === g.stars.length;
  if (won) { records[recordKey()] = result; save('records', records); } if (won || all) sfx.win(); else sfx.served();
  $('stars').innerHTML = g.level < 3 ? g.stars.map(star).join('') : '';
  if (g.level < 3) {
    $('etitle').textContent = all ? 'Alles richtig!' : won && old ? 'Neuer Rekord!' : 'Alle Gäste sind satt!';
    $('etext').textContent = `${stars} von ${g.stars.length} Schritten gleich richtig. ` + (all ? `Du bist bereit für Stufe ${g.level + 1}.` : won || !old ? 'Erst auf die 1, dann auf das Ziel: So klappt es immer.' : `Dein Rekord sind ${old}.`);
  } else {
    $('etitle').textContent = won && old ? `Neuer Rekord: ${number(result)} Taler!` : `${number(result)} Taler verdient`;
    $('etext').textContent = `${g.served} ${g.served === 1 ? 'Bestellung' : 'Bestellungen'} richtig ausgerechnet. ` + (old ? won ? `Das sind ${number(result - old)} Taler mehr als vorher.` : result === old ? 'Genau so viel wie dein Rekord!' : `Bis zu deinem Rekord fehlen ${number(old - result)}.` : '');
  }
  $('again').textContent = all ? `Stufe ${g.level + 1}` : 'Nochmal!'; $('again').onclick = () => { if (all) { level = g.level + 1; save('level', level); } startGame(); };
  $('scene').className = 'chef'; $('scene').innerHTML = `<div class="who ${won || all ? 'happy' : ''}">${bunny(0, { chef: true })}</div>`; show('end');
}

const HOW = { a: 4, A: 12, one: 3, b: 7, B: 21, story: STORIES[0], food: 'carrot' };
function drawHow() {
  const n = howStep, [count, each] = [[4, 3], [1, 3], [7, 3]][n];
  $('howText').textContent = ['4 Kaninchen fressen 12 Karotten. Wie viele fressen 7 Kaninchen?', 'Erst auf die 1: Wir teilen beide Seiten durch 4. Ein Kaninchen frisst 3 Karotten.', 'Dann auf das Ziel: Wir nehmen beide Seiten mal 7. 7 Kaninchen fressen 21 Karotten.'][n];
  $('howTable').innerHTML = tableHtml(HOW, { filled: { one: '', B: n === 2 ? 'ok' : '' }, rows: n + 1 });
  $('howNext').textContent = n < 2 ? 'Weiter' : 'Los geht’s'; $('score').textContent = 'So geht’s'; $('sub').textContent = `Schritt ${n + 1} von 3`;
  const cols = count <= 4 ? (count === 4 && $('stage').clientWidth < 500 ? 2 : count) : $('stage').clientWidth < 620 ? 4 : 7;
  $('scene').className = 'seats'; $('scene').innerHTML = `<div id="seats" style="--cols:${cols}">${Array.from({ length: count }, (_, i) => `<div class="seat">${bunny(i + 1)}<span class="bowl">${`<span class="food">${food('carrot')}</span>`.repeat(each)}</span></div>`).join('')}</div>`;
}
$('showHow').onclick = () => { howStep = 0; game = null; show('how'); drawHow(); };
$('howNext').onclick = () => { if (howStep < 2) { howStep++; drawHow(); } else startGame(); };

$('keys').innerHTML = ['1', '2', '3', '4', '5', 'del', '6', '7', '8', '9', '0', 'ok'].map(k => `<button data-k="${k}"${k === 'del' ? ' aria-label="Löschen">⌫' : k === 'ok' ? ' aria-label="Fertig">✓' : '>' + k}</button>`).join('');
$('keys').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); wakeAudio(); key(b.dataset.k); } });
$('keys').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) key(b.dataset.k); }); // keyboard and screen readers
addEventListener('touchend', wakeAudio);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || view !== 'play') return;
  if (e.key === 'Escape') { goHome(); return; }
  if (game.explain) return;
  if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('del'); else if (e.key === 'Enter' && !e.target.closest?.('button')) key('ok');
});
const goHome = () => { game = null; drawHome(); show('home'); };
$('start').onclick = startGame; $('next').onclick = () => { if (game?.explain) nextGuest(); };
/** A button that appears under the finger must not take the tap that made it appear. */
$('panel').addEventListener('click', e => { if (e.detail && performance.now() - appeared < 400 && e.target.closest('#next, #end')) e.stopPropagation(); }, true);
$('quit').onclick = $('back').onclick = $('howBack').onclick = goHome;
$('range').oninput = e => { max = +e.target.value; save('max', max); drawHome(); };
const showSound = () => { $('waves').style.display = sound ? '' : 'none'; $('sound').ariaLabel = sound ? 'Ton ausschalten' : 'Ton einschalten'; };
$('sound').onclick = () => { sound = !sound; save('sound', sound); wakeAudio(); showSound(); };
addEventListener('resize', () => { if (view === 'how') drawHow(); else if (view === 'play') drawPlay(); });

let last = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (view !== 'play' || game.level !== 3) return;
  if (!game.paused && !game.done && game.left > 0) { // stands still while a solution is shown
    const before = Math.ceil(game.left); game.left -= dt; if (game.left <= 5 && Math.ceil(game.left) !== before && game.left > 0) sfx.tick();
    if (game.left <= 0) { endGame(); return; }
  }
  $('clock').firstElementChild.style.width = Math.max(0, game.left / SECONDS * 100) + '%'; $('clock').classList.toggle('low', game.left <= 20);
}
/** For checking the game with a program. */
self.kueche = { makeTask, stepsFor, diagnose, wanted, state: () => ({ view, game, records, level, max }), fast: () => { pace = .02; } };
showSound(); drawHome(); requestAnimationFrame(frame);
}
