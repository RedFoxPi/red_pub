'use strict';
// The rules of Klondike and a solver. Used by the game, by tools/deals.js and by tools/check.js.
// A card is a number: suit * 13 + rank; suits are spades, hearts, diamonds, clubs; rank 0 is the ace, 12 the king.
// State: stock (drawn from the end), waste (top at the end), f: four foundations, t: seven columns { down, up }.
const Rules = (() => {
  const suit = c => Math.floor(c / 13), rank = c => c % 13, red = c => suit(c) === 1 || suit(c) === 2;
  const last = a => a[a.length - 1];
  const fits = (c, on) => rank(c) === rank(on) - 1 && red(c) !== red(on); // in a column

  function deal(seed) {
    let a = seed >>> 0;
    const random = () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
    const cards = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 51; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
    const t = Array.from({ length: 7 }, (_, i) => { const down = cards.splice(0, i); return { down, up: cards.splice(0, 1) }; });
    return { stock: cards, waste: [], f: [[], [], [], []], t };
  }
  const copy = s => ({ stock: s.stock.slice(), waste: s.waste.slice(), f: s.f.map(p => p.slice()), t: s.t.map(p => ({ down: p.down.slice(), up: p.up.slice() })) });
  const won = s => s.f.every(p => p.length === 13);

  /** The cards that would move from a pile ("w", "f0".."f3", "t0".."t6"); n counts from the top. */
  function lifted(s, from, n = 1) {
    const pile = from === 'w' ? s.waste : from[0] === 'f' ? s.f[from[1]] : s.t[from[1]].up;
    return n > pile.length || n > 1 && from[0] !== 't' ? [] : pile.slice(pile.length - n);
  }
  function legal(s, from, to, n = 1) {
    const cards = lifted(s, from, n), c = cards[0];
    if (!cards.length || from === to) return false;
    if (to[0] === 'f') { const p = s.f[to[1]]; return n === 1 && from[0] !== 'f' && (p.length ? suit(last(p)) === suit(c) && rank(c) === p.length : rank(c) === 0); }
    const p = s.t[to[1]]; return p.up.length ? fits(c, last(p.up)) : rank(c) === 12;
  }
  /** Changes the state. Returns false if the move is not allowed. Uncovered cards are turned over at once. */
  function apply(s, m, draw) {
    if (m.draw) {
      if (s.stock.length) for (let i = 0; i < draw && s.stock.length; i++) s.waste.push(s.stock.pop());
      else if (s.waste.length) { s.stock = s.waste.reverse(); s.waste = []; } else return false;
      return true;
    }
    const { from, to, n = 1 } = m; if (!legal(s, from, to, n)) return false;
    const pile = from === 'w' ? s.waste : from[0] === 'f' ? s.f[from[1]] : s.t[from[1]].up, cards = pile.splice(pile.length - n);
    (to[0] === 'f' ? s.f[to[1]] : s.t[to[1]].up).push(...cards);
    if (from[0] === 't') { const p = s.t[from[1]]; if (!p.up.length && p.down.length) p.up.push(p.down.pop()); }
    return true;
  }

  // ------------------------------------------------ Solver: depth first, good moves first, no position twice.
  // It knows the covered cards. All cards of the stock that can be reached by drawing count as one move away.

  /** Returns a list of moves to the end, or null if none was found within the limit. */
  function solve(start, draw, limit = 20000) {
    const s0 = { f: [0, 0, 0, 0], t: start.t.map(p => ({ down: p.down, up: p.up })), d: [...start.waste, ...start.stock.slice().reverse()], p: start.waste.length };
    for (const p of start.f) if (p.length) s0.f[suit(p[0])] = p.length;
    const seen = new Set(); let nodes = 0;
    const key = s => s.f.join() + '|' + s.t.map(p => p.down.length + ':' + p.up.join()).sort().join('/') + '|' + s.d.length + (draw > 1 ? ',' + s.p : '');
    const reach = s => {
      if (draw === 1) return s.d.map((_, i) => i);
      const r = new Set(); if (s.p) r.add(s.p - 1);
      for (let i = s.p; i < s.d.length; i += draw) r.add(Math.min(i + draw, s.d.length) - 1);
      for (let i = 0; i < s.d.length; i += draw) r.add(Math.min(i + draw, s.d.length) - 1);
      return [...r];
    };
    const home = (s, c) => s.f[suit(c)] === rank(c);
    const safe = (s, c) => { const r = rank(c), o = red(c) ? [0, 3] : [1, 2]; return r < 2 || o.every(x => s.f[x] >= r); };
    const put = (s, i, p) => s.t.map((q, k) => k === i ? p : q);
    const without = (p, n) => { const up = p.up.slice(0, p.up.length - n); return up.length || !p.down.length ? { down: p.down, up } : { down: p.down.slice(0, -1), up: [last(p.down)] }; };
    const up1 = (s, c) => s.f.map((v, k) => k === suit(c) ? v + 1 : v);

    function next(s) {
      const out = [], empty = s.t.findIndex(p => !p.up.length);
      for (let i = 0; i < 7; i++) {
        const p = s.t[i]; if (!p.up.length) continue; const c = last(p.up);
        if (home(s, c)) { const n = { ...s, f: up1(s, c), t: put(s, i, without(p, 1)) }, m = { from: 't' + i, home: true, card: c }; if (safe(s, c)) return [[0, n, m]]; out.push([p.up.length === 1 ? 1 : 5, n, m]); }
        for (let j = 0; j < p.up.length; j++) {
          const b = p.up[j], n = p.up.length - j; if (j && !home(s, p.up[j - 1])) continue;
          for (let k = 0; k < 7; k++) {
            const q = s.t[k]; if (k === i || (q.up.length ? !fits(b, last(q.up)) : k !== empty || rank(b) !== 12 || !j && !p.down.length)) continue;
            const t = put({ t: put(s, i, without(p, n)) }, k, { down: q.down, up: [...q.up, ...p.up.slice(j)] });
            out.push([j ? 6 : p.down.length ? 2 - p.down.length * .01 : 7, { ...s, t }, { from: 't' + i, to: 't' + k, n }]);
          }
        }
      }
      for (const i of reach(s)) {
        const c = s.d[i], rest = { d: [...s.d.slice(0, i), ...s.d.slice(i + 1)], p: i };
        if (home(s, c)) { const n = { ...s, ...rest, f: up1(s, c) }, m = { card: c, home: true }; if (draw === 1 && safe(s, c)) return [[0, n, m]]; out.push([3, n, m]); }
        for (let k = 0; k < 7; k++) { const q = s.t[k]; if (q.up.length ? fits(c, last(q.up)) : k === empty && rank(c) === 12) out.push([rank(c) === 12 ? 3.5 : 4, { ...s, ...rest, t: put(s, k, { down: q.down, up: [...q.up, c] }) }, { card: c, to: 't' + k }]); }
      }
      return out.sort((a, b) => a[0] - b[0]);
    }
    const path = [], stack = [next(s0)]; seen.add(key(s0)); if (s0.f.every(v => v === 13)) return [];
    while (stack.length) {
      const list = stack[stack.length - 1], step = list.shift();
      if (!step) { stack.pop(); path.pop(); continue; }
      const k = key(step[1]); if (seen.has(k)) continue; seen.add(k);
      path.push(step[2]); if (step[1].f.every(v => v === 13)) return expand(start, path, draw);
      if (++nodes > limit) return null;
      stack.push(next(step[1]));
    }
    return null;
  }
  /** Turns the moves of the solver into single moves of the game, with all the drawing in between. */
  function expand(start, path, draw) {
    const s = copy(start), out = [], go = m => { if (!apply(s, m, draw)) throw new Error('wrong move of the solver'); out.push(m); };
    for (const m of path) {
      if (!m.from) for (let i = 0; last(s.waste) !== m.card; i++) { if (i > 60) throw new Error('card not reached'); go({ draw: true }); }
      const from = m.from || 'w';
      go({ from, to: m.home ? homeFor(s, m.card) : m.to, n: m.n || 1 });
    }
    return out;
  }
  const homeFor = (s, c) => { const i = s.f.findIndex(p => p.length ? suit(p[0]) === suit(c) : rank(c) === 0); return i < 0 ? 'f0' : 'f' + i; };

  // ------------------------------------------------ Proof that a game is lost.
  // Unlike the solver, this search leaves out a move only if that can never cost the win: it also takes cards back from
  // the foundations and splits every run. So if it runs out of positions, there really is no way to the end.

  /**
   * True if some covered cards block each other for ever. To uncover a card, the lowest open card of its column has to
   * leave: to its foundation, onto one of two cards, or, for a king, to an empty column. Cards that are in the way are
   * taken to be movable somehow, so that this never claims too much.
   */
  function jammed(f, t) {
    const hidden = new Uint8Array(52), left = t.map(p => p.down.length); let covered = 0; for (const p of t) for (const c of p.down) { hidden[c] = 1; covered++; }
    for (let found = true; found && covered;) {
      found = false;
      for (let k = 0; k < 7; k++) while (left[k]) {
        const { down, up } = t[k], b = left[k] === down.length ? up[0] : down[left[k]], r = rank(b); let free;
        if (r === 12) free = left.some(n => !n); else { const o = red(b) ? [0, 3] : [1, 2]; free = o.some(x => !hidden[x * 13 + r + 1]); }
        if (!free) { free = true; for (let i = f[suit(b)]; i < r; i++) if (hidden[suit(b) * 13 + i]) { free = false; break; } }
        if (!free) break; left[k]--; hidden[down[left[k]]] = 0; covered--; found = true;
      }
    }
    return covered > 0;
  }
  /** A generator, so that the search can be spread over time: yields now and then, returns 'won', 'lost' or 'unknown'. */
  function* judge(start, draw, limit = 100000) {
    const f0 = [0, 0, 0, 0]; for (const p of start.f) if (p.length) f0[suit(p[0])] = p.length;
    const s0 = { f: f0, t: start.t.map(p => ({ down: p.down, up: p.up })), d: [...start.waste, ...start.stock.slice().reverse()], p: start.waste.length };
    if (jammed(s0.f, s0.t)) return 'lost';
    const key = s => s.f.join() + '|' + s.t.map(p => p.down.length + ':' + p.up.join()).sort().join('/') + (draw > 1 ? '|' + s.p : ''), seen = new Set([key(s0)]), stack = [s0];
    const put = (t, i, p) => t.map((q, k) => k === i ? p : q), without = (p, n) => { const up = p.up.slice(0, p.up.length - n); return up.length || !p.down.length ? { down: p.down, up } : { down: p.down.slice(0, -1), up: [last(p.down)] }; };
    // Nothing that could ever lie on this card is still needed: all lower cards are on the foundations.
    const needless = (f, c) => { const r = rank(c); return f.every((v, x) => x === suit(c) || v >= (red(x * 13) === red(c) ? r - 1 : r)); };
    for (let nodes = 0; stack.length; nodes++) {
      if (nodes > limit) return 'unknown'; if (nodes % 50 === 49) yield nodes;
      const s = stack.pop(), { f, t, d } = s, out = [], empty = t.findIndex(p => !p.up.length); let only = null;
      const home = c => f[suit(c)] === rank(c), plus = (c, n) => f.map((v, x) => x === suit(c) ? v + n : v);
      for (let i = 0; i < 7 && !only; i++) { // last in the list is tried first
        const p = t[i]; if (!p.up.length) continue; const c = last(p.up);
        if (home(c)) { const n = { ...s, f: plus(c, 1), t: put(t, i, without(p, 1)) }; if (needless(f, c)) { only = n; break; } out.push([3, n]); }
        for (let j = 0; j < p.up.length; j++) for (let k = 0; k < 7; k++) {
          const q = t[k], b = p.up[j]; if (k === i || (q.up.length ? !fits(b, last(q.up)) : k !== empty || rank(b) !== 12 || !p.down.length)) continue;
          out.push([j ? 1 : p.down.length ? 5 + p.down.length * .01 : 2, { ...s, t: put(put(t, i, without(p, p.up.length - j)), k, { down: q.down, up: [...q.up, ...p.up.slice(j)] }) }]);
        }
      }
      if (!only) {
        let reach; if (draw === 1) reach = d.keys(); else { reach = new Set(s.p ? [s.p - 1] : []); for (const from of [s.p, 0]) for (let i = from; i < d.length; i += draw) reach.add(Math.min(i + draw, d.length) - 1); }
        for (const i of reach) {
          const c = d[i], rest = { d: [...d.slice(0, i), ...d.slice(i + 1)], p: i };
          if (home(c)) { const n = { ...s, ...rest, f: plus(c, 1) }; if (draw === 1 && needless(f, c)) { only = n; break; } out.push([4, n]); }
          for (let k = 0; k < 7; k++) { const q = t[k]; if (q.up.length ? fits(c, last(q.up)) : k === empty && rank(c) === 12) out.push([3, { ...s, ...rest, t: put(t, k, { down: q.down, up: [...q.up, c] }) }]); }
        }
        for (let x = 0; x < 4; x++) if (f[x] > 1) { const c = x * 13 + f[x] - 1; for (let k = 0; k < 7; k++) { const q = t[k]; if (q.up.length ? fits(c, last(q.up)) : k === empty && rank(c) === 12) out.push([0, { ...s, f: plus(c, -1), t: put(t, k, { down: q.down, up: [...q.up, c] }) }]); } }
      }
      for (const [, n] of only ? [[0, only]] : out.sort((a, b) => a[0] - b[0])) {
        if (n.f.every(v => v === 13)) return 'won'; const k = key(n); if (seen.has(k)) continue; seen.add(k); if (!jammed(n.f, n.t)) stack.push(n);
      }
    }
    return 'lost';
  }

  return { judge, jammed, suit, rank, red, last, deal, copy, won, lifted, legal, apply, solve, homeFor };
})();
if (typeof module !== 'undefined') module.exports = Rules;
