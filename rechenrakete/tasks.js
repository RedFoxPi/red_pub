'use strict';
// The tasks, without any page. A choice is { ops: some of plus, minus, mal, geteilt; frac: with fractions; max: "Zahlen bis" }.
// A task is { text, result } for a whole number, or { text, num, den, result: 'num/den' } for a fraction in lowest terms.
const Tasks = (() => {
  const OPS = [{ id: 'plus', sign: '+', name: 'Plus' }, { id: 'minus', sign: '−', name: 'Minus' }, { id: 'mal', sign: '·', name: 'Mal' }, { id: 'geteilt', sign: ':', name: 'Geteilt' }];
  const SIGN = Object.fromEntries(OPS.map(o => [o.id, o.sign]));
  const pick = n => Math.floor(Math.random() * n), gcd = (a, b) => b ? gcd(b, a % b) : a;

  // Whole numbers: the numbers that are put together go up to max; for mal and geteilt one of them never beyond 10. 1 is rare.
  function whole(op, max) {
    const number = top => Math.random() < .06 ? 1 : 2 + pick(top - 1), big = number(max), small = number(op === 'plus' || op === 'minus' ? max : Math.min(10, max)), [a, b] = pick(2) ? [big, small] : [small, big];
    return op === 'plus' ? { text: `${a} + ${b}`, result: a + b } : op === 'minus' ? { text: `${a + b} − ${a}`, result: b } : op === 'mal' ? { text: `${a} · ${b}`, result: a * b } : { text: `${a * b} : ${a}`, result: b };
  }

  /** A fraction below 1 in lowest terms, with a denominator up to top. */
  function part(top) { for (;;) { const d = 2 + pick(top - 1), n = 1 + pick(d - 1); if (gcd(n, d) === 1) return [n, d]; } }
  /** Makes the task if the result is a whole number or a fraction below 1, and no number in it is beyond max. */
  function finish(text, n, d, max) {
    const g = gcd(n, d), num = n / g, den = d / g; if (n <= 0 || num > max || den > max || den > 1 && num > den) return null;
    return den === 1 ? { text, result: num } : { text, num, den, result: `${num}/${den}` };
  }
  // The common denominator stays up to max, and nothing beyond 2 · max comes up on the way, so that it can be done in the head.
  function tryFraction(op, max) {
    if (op === 'plus' || op === 'minus') {
      let [a, b] = part(max), [c, d] = part(max); if (Math.random() < .45) { b = d = 3 + pick(max - 2); a = 1 + pick(b - 1); c = 1 + pick(b - 1); } else if (b === d) return null;
      const all = b * d / gcd(b, d); if (all > max) return null;
      const n = a * all / b + (op === 'plus' ? 1 : -1) * c * all / d; return n < all ? finish(`${a}/${b} ${SIGN[op]} ${c}/${d}`, n, all, max) : null;
    }
    const top = Math.min(12, max), [a, b] = part(top), [c, d] = part(top), low = 2 * max;
    if (op === 'mal') {
      if (pick(2)) { const k = b * (1 + pick(Math.floor(max / b))); return finish(pick(3) ? `${a}/${b} · ${k}` : `${k} · ${a}/${b}`, a * k / b, 1, max); }
      return b * d <= low ? finish(`${a}/${b} · ${c}/${d}`, a * c, b * d, max) : null;
    }
    const kind = pick(3);
    if (kind === 0) { const k = 2 + pick(Math.min(10, max) - 1); return b * k <= low ? finish(`${a}/${b} : ${k}`, a, b * k, max) : null; }
    if (kind === 1) { const k = 1 + pick(Math.floor(max / b)); return finish(`${k} : 1/${b}`, k * b, 1, max); }
    return a * d <= low && b * c <= low && a * d !== b * c ? finish(`${a}/${b} : ${c}/${d}`, a * d, b * c, max) : null;
  }
  function make({ ops, frac, max }) {
    const op = ops[pick(ops.length)]; if (!frac) return whole(op, max);
    for (;;) { const t = tryFraction(op, max); if (t) return t; }
  }

  /** What a typed fraction is worth: 'right' (also when it is not in lowest terms), 'wrong', or 'open' while digits may follow. */
  function judge(task, n, d) {
    if (!n || !d) return 'open'; if (+n * task.den === +d * task.num) return 'right';
    const full = +n * task.den / task.num, length = String(Number.isInteger(full) ? full : task.den).length; return d.length >= length ? 'wrong' : 'open';
  }

  // Names of the choices under which records are kept. "mix" is mal and geteilt, as in the first version of the game.
  const key = ({ ops, frac, max }) => { const name = OPS.filter(o => ops.includes(o.id)).map(o => o.id).join('_'); return `${frac ? 'bruch_' : ''}${name === 'mal_geteilt' ? 'mix' : name}-${max}`; };
  function parse(text) {
    const m = /^(bruch_)?([a-z_]+)-(\d+)$/.exec(text); if (!m) return null; const names = m[2] === 'mix' ? ['mal', 'geteilt'] : m[2].split('_'), ops = OPS.filter(o => names.includes(o.id)).map(o => o.id);
    return ops.length === names.length && m[3] >= 5 && m[3] <= 25 ? { ops, frac: !!m[1], max: +m[3] } : null;
  }
  return { OPS, SIGN, make, judge, key, parse };
})();
if (typeof module !== 'undefined') module.exports = Tasks;
