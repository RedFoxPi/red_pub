'use strict';
// The music, made for this game and played with oscillators. First two short heroic melodies for a small brass band.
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

  // -------------------------------------------------------------- Music of the ride, which gets faster with it
  // Sixteen steps make a bar; eight bars with one chord each are repeated, and the melody joins in after four.
  const SLOW = 108, FAST = 172, BARS = [[45, 0], [41, 1], [48, 1], [43, 1], [45, 0], [41, 1], [43, 1], [43, 1]]; // root, and whether major
  const BASS = [0, null, 0, 12, null, 0, 12, null, 0, null, 0, 12, null, 7, 12, null], ARP = [0, 1, 2, 3, 2, 1, 2, 3];
  // The melody: step within the eight bars, note, length in steps
  const LEAD = [[0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 74, 4], [16, 77, 6], [22, 76, 2], [24, 72, 8], [32, 79, 6], [38, 77, 2], [40, 76, 4], [44, 72, 4], [48, 74, 10], [60, 74, 2], [62, 76, 2],
    [64, 81, 6], [70, 79, 2], [72, 76, 4], [76, 79, 4], [80, 77, 6], [86, 76, 2], [88, 77, 4], [92, 81, 4], [96, 83, 6], [102, 81, 2], [104, 79, 8], [112, 79, 4], [116, 77, 4], [120, 74, 4], [124, 71, 4]];
  const tempo = progress => SLOW + (FAST - SLOW) * Math.max(0, Math.min(1, progress));
  /** tick(progress from 0 to 1) has to be called all the time; it plans the next moment of the music. */
  function groove(ctx, out) {
    const bus = ctx.createBiquadFilter(), pump = ctx.createGain(), hertz = n => 440 * 2 ** ((n - 69) / 12); bus.type = 'lowpass'; bus.frequency.value = 9000; pump.connect(bus); bus.connect(out);
    const hiss = ctx.createBuffer(1, Math.round(ctx.sampleRate * .2), ctx.sampleRate), data = hiss.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    let step = 0, next = ctx.currentTime + .05, over = false;
    const note = (type, n, at, length, volume, to, cut) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hertz(n); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(volume, at + .008); g.gain.setValueAtTime(volume, at + length * .55); g.gain.linearRampToValueAtTime(.0001, at + length); if (cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f).connect(g); } else o.connect(g); g.connect(to); o.start(at); o.stop(at + length + .02); };
    const noise = (at, length, volume, type, cut) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; f.type = type; f.frequency.value = cut; g.gain.setValueAtTime(volume, at); g.gain.exponentialRampToValueAtTime(.0001, at + length); s.connect(f).connect(g).connect(bus); s.start(at); s.stop(at + length + .01); };
    const kick = at => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(160, at); o.frequency.exponentialRampToValueAtTime(48, at + .11); g.gain.setValueAtTime(.24, at); g.gain.exponentialRampToValueAtTime(.0001, at + .22); o.connect(g).connect(bus); o.start(at); o.stop(at + .24);
      pump.gain.setValueAtTime(.3, at); pump.gain.linearRampToValueAtTime(1, at + .17); // everything else makes room for the drum: that is the pumping
    };
    function plan(at, s, p) {
      const inBar = s % 16, [root, major] = BARS[Math.floor(s / 16) % 8], long = s % 128, chord = [0, major ? 4 : 3, 7, 12];
      if (inBar % 4 === 0) kick(at);
      if (BASS[inBar] !== null) note('sawtooth', root - 12 + BASS[inBar], at, 15 / tempo(p) * .95, .11, pump, 500 + 900 * p);
      if (p > .1 && inBar % 4 === 2) noise(at, .06, .06, 'highpass', 7000); if (p > .55 && inBar % 2) noise(at, .03, .03, 'highpass', 8000);
      if (p > .25 && inBar % 8 === 4) noise(at, .15, .11, 'bandpass', 1800);
      if (inBar % 2 === 0 || p > .5) note('square', root + 12 + chord[ARP[(p > .5 ? inBar : inBar / 2) % 8]] + (p > .75 ? 12 : 0), at, 15 / tempo(p) * (p > .5 ? .8 : 1.5), .026, pump, 2600);
      if (s >= 64) for (const [from, n, length] of LEAD) if (from === long) { const l = length * 15 / tempo(p) * .94; note('sawtooth', n, at, l, .045, pump, 2800); note('square', n, at, l, .025, pump, 2200); }
    }
    return {
      steps: () => step,
      tick(progress, until = ctx.currentTime + .22) { if (over) return; if (next < ctx.currentTime) next = ctx.currentTime + .02; for (; next < until; next += 15 / tempo(progress)) plan(next, step++, progress); },
      /** A planet was hit: the music sounds muffled for a moment. */
      bump() { const t = ctx.currentTime, f = bus.frequency; f.cancelScheduledValues(t); f.setValueAtTime(350, t); f.setValueAtTime(350, t + .5); f.exponentialRampToValueAtTime(9000, t + 1.4); },
      /** The last chord, while the rocket approaches its goal. */
      finish() { over = true; const at = Math.max(next, ctx.currentTime + .02); kick(at); for (const n of [36, 48, 60, 64, 67, 72, 76]) note('sawtooth', n, at, 2.4, .035, pump, 1800); },
    };
  }
  return { PIECES, play, groove, tempo };
})();
