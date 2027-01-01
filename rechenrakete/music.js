'use strict';
// Two short heroic melodies, made for this game and played by a small brass band out of oscillators.
// tune and chords: [MIDI note or notes, beats]; drums: beats with a kettledrum.
const Music = (() => {
  const C = [48, 55, 60, 64], F = [53, 57, 60, 65], G = [43, 55, 59, 62], A = [45, 57, 60, 64];
  const PIECES = {
    fanfare: { bpm: 138, drums: [0, 1, 3, 5, 6, 6.5, 7], tune: [[67, .33], [67, .33], [67, .34], [72, 1], [67, .5], [72, .5], [76, 1], [74, .5], [76, .5], [79, 2.6]], chords: [[[48, 55], 1], [C, 2], [F, 1], [G, 1], [[48, 55, 64, 72], 2.6]] },
    glory: { bpm: 126, drums: [.5, 2.5, 4.5, 6.5, 8.5, 9.5, 10.5, 11, 11.5, 12, 12.5], tune: [[67, .5], [72, 1], [74, .5], [76, 1.5], [74, .25], [76, .25], [77, 1], [76, .5], [74, .5], [79, 2], [81, .75], [79, .25], [77, .5], [76, .5], [74, 1], [71, .5], [74, .5], [72, 3.2]], chords: [[[55], .5], [C, 2], [A, 1.5], [F, 1.5], [G, 2.5], [F, 1.5], [G, 2.5], [[48, 55, 64, 67, 72], 3.2]] },
  };
  /** Plays a piece into the node out from the time at on; returns its length in seconds. */
  function play(ctx, out, name, at = ctx.currentTime + .05) {
    const { bpm, tune, chords, drums } = PIECES[name], beat = 60 / bpm, hertz = n => 440 * 2 ** ((n - 69) / 12);
    const horn = (note, from, length, volume, bright) => {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(), end = from + length; f.type = 'lowpass'; f.frequency.setValueAtTime(500, from); f.frequency.linearRampToValueAtTime(bright, from + .06); f.frequency.linearRampToValueAtTime(bright * .6, end);
      g.gain.setValueAtTime(.0001, from); g.gain.linearRampToValueAtTime(volume, from + .03); g.gain.setValueAtTime(volume, from + length * .6); g.gain.linearRampToValueAtTime(.0001, end + .05); f.connect(g).connect(out);
      for (const d of [-5, 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hertz(note); o.detune.value = d; o.connect(f); o.start(from); o.stop(end + .08); }
    };
    let t = at; for (const [n, b] of tune) { horn(n, t, b * beat * .93, .1, 3200); t += b * beat; }
    let u = at; for (const [notes, b] of chords) { for (const n of notes) horn(n, u, b * beat * .9, .09 / notes.length, 1400); u += b * beat; }
    for (const b of drums) { const s = at + b * beat, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, s); o.frequency.exponentialRampToValueAtTime(65, s + .18); g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(.16, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + .35); o.connect(g).connect(out); o.start(s); o.stop(s + .37); }
    return Math.max(t, u) - at;
  }
  return { PIECES, play };
})();
