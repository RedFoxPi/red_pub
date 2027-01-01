'use strict';
// Everything in 3D: the building site, the launch, the ride and the Möhrenmond. Plain WebGL, no library.
// Each picture is drawn from the values it is given; nothing is remembered between two pictures.
const Space = (() => {
  // -------------------------------------------------------------- Matrices (columns first) and small helpers
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const all = (...m) => m.reduce(mul), T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], S = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const RX = a => { const s = Math.sin(a), c = Math.cos(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }, RY = a => { const s = Math.sin(a), c = Math.cos(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }, RZ = a => { const s = Math.sin(a), c = Math.cos(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const look = (eye, to) => { const z = unit(sub(eye, to)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]; };
  const lens = (tan, aspect) => { const n = .5, f = 260; return [1 / (tan * aspect), 0, 0, 0, 0, 1 / tan, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const hash = n => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  // -------------------------------------------------------------- Building meshes: lists of position, normal, colour
  const join = (...m) => m.flat();
  function moved(mesh, m) { const o = []; for (let i = 0; i < mesh.length; i += 9) { const [x, y, z, a, b, c] = mesh.slice(i, i + 6), n = unit([m[0] * a + m[4] * b + m[8] * c, m[1] * a + m[5] * b + m[9] * c, m[2] * a + m[6] * b + m[10] * c]); o.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], ...n, mesh[i + 6], mesh[i + 7], mesh[i + 8]); } return o; }
  const quad = (o, a, b, c, d) => o.push(...a, ...b, ...c, ...a, ...c, ...d);
  /** Turns a profile of [radius, height] around the y axis. color: one, or one for each section. */
  function lathe(profile, color, seg = 28) {
    const o = [], dirs = profile.slice(1).map(([r, y], i) => unit([y - profile[i][1], profile[i][0] - r, 0])), colors = Array.isArray(color) ? color : profile.map(() => color);
    dirs.forEach((d, i) => {
      const near = k => dirs[k] && dot(dirs[k], d) > .75 ? unit([d[0] + dirs[k][0], d[1] + dirs[k][1], 0]) : d, n0 = near(i - 1), n1 = near(i + 1), k = rgb(colors[i]), [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
      for (let s = 0; s < seg; s++) { const v = (r, y, n, a) => [r * Math.sin(a), y, r * Math.cos(a), n[0] * Math.sin(a), n[1], n[0] * Math.cos(a), ...k], a = s / seg * 2 * Math.PI, b = (s + 1) / seg * 2 * Math.PI; quad(o, v(r0, y0, n0, a), v(r0, y0, n0, b), v(r1, y1, n1, b), v(r1, y1, n1, a)); }
    });
    return o;
  }
  /** An egg; color may be a function of the direction. */
  function ball(x, y, z, rx, ry, rz, color, seg = 18) {
    const o = [], v = (i, j) => { const a = i / seg * 2 * Math.PI, b = (j / seg * 2 - .5 * 2) * Math.PI / 2, d = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; return [x + d[0] * rx, y + d[1] * ry, z + d[2] * rz, ...unit([d[0] / rx, d[1] / ry, d[2] / rz]), ...(typeof color === 'function' ? color(d) : rgb(color))]; };
    for (let i = 0; i < seg; i++) for (let j = 0; j < seg; j++) quad(o, v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1));
    return o;
  }
  /** A flat shape in x and y (every corner visible from the middle) with a thickness in z. */
  function plate(points, thick, color, middle) {
    const o = [], k = rgb(color), h = thick / 2, m = middle || [0, 1].map(i => points.reduce((s, p) => s + p[i], 0) / points.length);
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length], n = unit([q[1] - p[1], p[0] - q[0], 0]);
      for (const s of [1, -1]) o.push(...m, h * s, 0, 0, s, ...k, ...p, h * s, 0, 0, s, ...k, ...q, h * s, 0, 0, s, ...k);
      quad(o, [...p, h, ...n, ...k], [...q, h, ...n, ...k], [...q, -h, ...n, ...k], [...p, -h, ...n, ...k]);
    });
    return o;
  }
  const box = (x, y, z, w, h, d, color) => moved(plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, color), T(x, y, z));

  // -------------------------------------------------------------- Rockets: five models, ten parts each
  const MODELS = [
    { name: 'Möhrenblitz', main: '#e8452f', dark: '#b52a1c', trim: '#ffc83d', fin: 0, nose: 0 }, { name: 'Sternenhüpfer', main: '#2f74dc', dark: '#1c4fa3', trim: '#ffd84f', fin: 1, nose: 1 },
    { name: 'Salatkomet', main: '#3fa53a', dark: '#2a7a2a', trim: '#ff9a3d', fin: 2, nose: 0 }, { name: 'Löwenzahn', main: '#f2b01e', dark: '#c4820a', trim: '#e0353a', fin: 0, nose: 1 }, { name: 'Mondhase', main: '#8a4fd0', dark: '#63309f', trim: '#7de0e8', fin: 1, nose: 0 },
  ];
  const WHITE = '#f4f8fc', GREY = '#8392a5', DARK = '#4c5b6e', PARTS = 10;
  const FINS = [[[.85, 2.1], [1.95, .75], [2.05, -.35], [1.5, .25], [.85, .7]], [[.85, 2.2], [1.6, 1.9], [2, 1.2], [1.95, .2], [1.45, .1], [.85, .6]], [[.85, 1.7], [2.25, 1.1], [2.25, .3], [1.7, .35], [.85, .65]]];
  const carrot = () => join(lathe([[0, 0], [.1, .25], [.2, .65], [.25, 1], [.2, 1.14], [0, 1.2]], '#ff8a24', 14), ...[-.35, 0, .35].map(a => moved(ball(0, .3, 0, .07, .32, .07, '#4fae3c', 8), mul(T(0, 1.12, 0), RZ(a)))));
  const wheel = {}; // finished models
  function partsOf(model) {
    if (wheel[model]) return wheel[model]; const { main, dark, trim, fin, nose } = MODELS[model], wing = join(plate(FINS[fin], .16, main), plate(FINS[fin].map(([x, y]) => [x * .55 + .55, y * .55 + .42]), .2, dark));
    const booster = lathe([[0, .1], [.24, .1], [.18, .4], [.3, .5], [.3, 1.9], [.22, 2.2], [0, 2.5]], [DARK, DARK, GREY, WHITE, main, main], 16);
    return wheel[model] = [
      lathe([[0, .25], [.72, 0], [.6, .2], [.45, .6], [0, .62]], [DARK, GREY, GREY, DARK]),
      lathe([[0, .55], [.8, .55], [.95, .8], [1, 1.2], [1, 1.55], [1, 2.2], [0, 2.2]], [DARK, dark, main, trim, WHITE, WHITE]),
      moved(wing, RY(Math.PI)), wing, moved(wing, RY(Math.PI / 2)),
      lathe([[0, 2.2], [1, 2.2], [1, 2.36], [1, 3.9], [.97, 4.2], [0, 4.2]], [trim, trim, WHITE, WHITE, WHITE]),
      moved(lathe([[.78, -.5], [.78, .06], [.66, .12], [0, .02]], [trim, trim, '#27405f'], 24), mul(T(0, 3.25, 1), RX(Math.PI / 2))),
      join(...[-1, 1].map(s => moved(booster, T(s * .98, .25, .82)))),
      lathe(nose ? [[.97, 4.2], [.94, 4.6], [.78, 5.1], [.5, 5.5], [.2, 5.7], [0, 5.74]] : [[.97, 4.2], [.84, 4.7], [.62, 5.2], [.34, 5.65], [.12, 5.92], [0, 5.98]], [trim, main, main, main, main]),
      moved(join(lathe([[.05, 0], [.05, .5]], GREY, 8), moved(carrot(), mul(T(0, .45, 0), S(.62)))), T(0, nose ? 5.65 : 5.85, 0)),
    ];
  }
  const FUR = '#b07d50', PALE = '#f4e4cf', PINK = '#e9a9a0', EYE = '#21130b';
  const ear = s => moved(join(ball(0, .42, 0, .13, .44, .08, FUR, 12), ball(0, .42, .05, .07, .34, .05, PINK, 10)), all(T(s * .17, .3, 0), RZ(-s * .2)));
  const head = () => join(ball(0, 0, 0, .42, .38, .4, FUR), ear(-1), ear(1), ...[-1, 1].flatMap(s => [ball(s * .11, -.1, .32, .15, .12, .12, PALE, 10), ball(s * .2, .07, .33, .07, .09, .06, EYE, 10), ball(s * .18, .1, .385, .022, .026, .02, '#ffffff', 6)]), ball(0, -.02, .41, .05, .04, .04, '#d97a7a', 8));
  const rabbit = () => join(ball(0, .62, 0, .46, .6, .42, FUR), ball(0, .55, .2, .32, .44, .28, PALE), ball(0, .35, -.42, .2, .2, .2, PALE, 10), ...[-1, 1].flatMap(s => [ball(s * .26, .1, .22, .16, .11, .34, FUR, 12), ball(s * .42, .72, .2, .11, .28, .12, FUR, 10)]), moved(head(), T(0, 1.42, .05)));
  const star = () => plate(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, r = i % 2 ? .27 : .6; return [r * Math.sin(a), r * Math.cos(a)]; }), .2, '#ffce3a');
  const noise = d => Math.sin(d[0] * 5.1 + 1) * Math.sin(d[1] * 6.3) * Math.sin(d[2] * 4.7 + 2) + .5 * Math.sin(d[0] * 11 + d[1] * 9) * Math.sin(d[2] * 12), pick = (...p) => d => { const n = noise(d); return rgb(p.find(([top]) => n < top)[1]); };
  const bands = (...k) => d => rgb(k[Math.floor((d[1] * .5 + .4999) * k.length * 1.5 + .2 * Math.sin(d[0] * 6)) % k.length] || k[0]);
  const PLANETS = [
    () => ball(0, 0, 0, 1, 1, 1, pick([-.1, '#a83f22'], [.35, '#d4633a'], [9, '#e98d5c']), 26), () => ball(0, 0, 0, 1, 1, 1, d => Math.abs(d[1]) > .86 ? rgb('#ffffff') : pick([.08, '#2f7fd8'], [9, '#58b04a'])(d), 30),
    () => join(ball(0, 0, 0, .86, .86, .86, bands('#e6c98a', '#d4ab62', '#f0dcae'), 26), lathe([[1.08, 0], [1.28, .02], [1.5, 0]], ['#cdb07a', '#efd9a6'], 36)),
    () => ball(0, 0, 0, 1, 1, 1, bands('#d9a06f', '#f1d3ae', '#b9744a', '#efe0cc'), 26), () => ball(0, 0, 0, 1, 1, 1, pick([-.28, '#77798a'], [.3, '#a9acbb'], [9, '#c9ccd8']), 26), () => ball(0, 0, 0, 1, 1, 1, bands('#4a5fd6', '#6f86ee', '#5a72e4'), 24),
  ];
  const cloud = () => join(ball(0, 0, 0, 2.2, .7, .9, '#ffffff', 10), ball(-.9, .4, 0, 1, .8, .8, '#ffffff', 10), ball(.7, .55, .1, 1.2, 1, .9, '#ffffff', 10));
  const tree = () => join(lathe([[.16, 0], [.13, .9]], '#8b5a33', 8), ball(0, 1.5, 0, .75, .95, .75, '#3f9a3a', 10), ball(.35, 1.1, .2, .5, .55, .5, '#54b148', 8));
  const SHAPES = {
    head, rabbit, star, carrot, cloud, glass: () => ball(0, 0, 0, .7, .7, .62, '#bfe9ff', 20), smoke: () => ball(0, 0, 0, 1, 1, 1, '#ffffff', 9), spark: () => ball(0, 0, 0, 1, 1, 1, '#ffffff', 5),
    flame: () => lathe([[0, 0], [.4, 0], [.46, -.35], [.3, -1.1], [0, -2]], '#ff7a2e', 14), core: () => lathe([[0, 0], [.26, 0], [.28, -.3], [.16, -.75], [0, -1.25]], '#fff1a8', 12),
    wrench: () => join(box(0, .3, 0, .12, .7, .07, '#aab6c4'), moved(plate([[-.2, 0], [-.08, 0], [-.08, .14], [.08, .14], [.08, 0], [.2, 0], [.16, -.2], [-.16, -.2]], .09, '#8493a5', [0, -.06]), T(0, .82, 0))),
    site: () => join(lathe([[0, -.5], [15, -.5]], '#7cc85a', 40), lathe([[0, -.5], [0, -.46], [3.6, -.46]], '#8fd46c', 30), lathe([[2.7, -.5], [2.5, -.1], [0, -.1]], ['#8d99a8', '#b3becb'], 30),
      ...[0, 1].map(i => box(-2.15 - i * .55, 2.9, -.9, .13, 6.2, .13, '#c2413a')), ...Array.from({ length: 8 }, (_, i) => moved(box(0, 0, 0, .1, .92, .08, '#e8776f'), all(T(-2.42, .3 + i * .75, -.9), RZ(i % 2 ? .65 : -.65)))), box(-1.9, 5.3, -.9, 1.1, .1, .1, '#c2413a'),
      ...[[-6, -7, 1.3], [5.5, -8, 1.6], [8.5, -4, 1.1], [-9, -4, 1.5], [1.5, -11, 1.4], [-3, -12, 1.7]].map(([x, z, s]) => moved(tree(), all(T(x, -.5, z), S(s)))), box(3.7, -.1, -1, 1.3, .8, .8, '#b98246'), box(3.7, .34, -1, 1.45, .1, .95, '#8f6030')),
    moon: () => join(ball(0, -30.1, 0, 30, 30, 30, d => d[1] > .9 ? rgb(noise(d.map(v => v * 9)) > .25 ? '#f59a45' : '#ef8730') : rgb('#ef8730'), 90), ...Array.from({ length: 15 }, (_, i) => { const a = -2.9 + i * .42, r = 4 + 3.5 * hash(i), x = Math.sin(a) * r, z = Math.cos(a) * r - 3; return moved(carrot(), all(T(x, -.55 - (x * x + z * z) / 60, z), S(.9 + .5 * hash(i + 3)))); })),
    target: () => join(ball(0, 0, 0, 1, 1, 1, d => rgb(noise(d) > .2 ? '#ffae5c' : '#f08a30'), 30), ...[-.5, -.1, .35].map(a => moved(ball(0, .3, 0, .09, .42, .09, '#4fae3c', 10), all(RZ(a), T(0, .95, 0))))),
    stars: () => Array.from({ length: 420 }, (_, i) => { const a = hash(i) * 6.283, r = 9 + 34 * hash(i + 500), s = .035 + .07 * hash(i + 900); return moved(plate([[-s, 0], [0, -s], [s, 0], [0, s]], 0, ['#ffffff', '#ffe9b0', '#bcd9ff'][i % 3]), T(Math.cos(a) * r, Math.sin(a) * r, -120 * hash(i + 77))); }).flat(),
  };
  PLANETS.forEach((p, i) => { SHAPES['planet' + i] = p; });

  // -------------------------------------------------------------- Drawing
  const VERTEX = 'attribute vec3 p,n,k;uniform mat4 V,M;varying vec3 P,N,K;void main(){vec4 w=M*vec4(p,1.);P=w.xyz;N=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n;K=k;gl_Position=V*w;}';
  const PIXEL = 'precision mediump float;varying vec3 P,N,K;uniform vec3 E;uniform vec4 C;uniform vec2 G;void main(){vec3 e=normalize(E-P),n=normalize(N);if(dot(n,e)<0.)n=-n;vec3 l=normalize(vec3(-.45,.8,.55));float d=max(dot(n,l),0.),s=pow(max(dot(n,normalize(l+e)),0.),40.),r=pow(1.-max(dot(n,e),0.),3.);vec3 k=mix(K,C.rgb,C.a);k=mix(k*(.56+.52*d)+.2*s+.1*r,k,G.y);gl_FragColor=vec4(k*G.x,G.x);}';
  function create(canvas) {
    let gl = null, at = {}, un = {}, buffers = {}, size = { w: 1, h: 1, top: 0, bottom: 0 }, view = null, lost = false;
    try { gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }); } catch { /* no 3D */ }
    if (!gl) return null;
    function prepare() {
      const program = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PIXEL]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
      gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false; gl.useProgram(program); buffers = {};
      for (const a of 'pnk') { at[a] = gl.getAttribLocation(program, a); gl.enableVertexAttribArray(at[a]); } for (const u of 'VMECG') un[u] = gl.getUniformLocation(program, u);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); return true;
    }
    if (!prepare()) return null;
    // Phones take the 3D memory away from pages in the background; it is filled again afterwards.
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = !prepare(); });

    function begin(eye, to, tan) { const a = size.w / size.h; view = { eye, tan, m: mul(lens(tan, a), look(eye, to)) }; gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(un.V, false, view.m); gl.uniform3fv(un.E, eye); }
    /** options: alpha, glow (1 = not shaded), tint and how much of it, ghost (only the outside of something transparent) */
    function paint(name, m, { alpha = 1, glow = 0, tint = null, much = 1, ghost = false, mesh = null } = {}) {
      let b = buffers[name]; if (!b) { const data = new Float32Array(mesh || SHAPES[name]()); b = buffers[name] = { id: gl.createBuffer(), n: data.length / 9 }; gl.bindBuffer(gl.ARRAY_BUFFER, b.id); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); } else gl.bindBuffer(gl.ARRAY_BUFFER, b.id);
      gl.vertexAttribPointer(at.p, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(at.n, 3, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(at.k, 3, gl.FLOAT, false, 36, 24);
      gl.uniformMatrix4fv(un.M, false, m); gl.uniform4f(un.C, ...(tint ? rgb(tint) : [0, 0, 0]), tint ? much : 0); gl.uniform2f(un.G, alpha, glow);
      if (ghost) { gl.colorMask(false, false, false, false); gl.drawArrays(gl.TRIANGLES, 0, b.n); gl.colorMask(true, true, true, true); }
      if (alpha < 1) { gl.enable(gl.BLEND); gl.depthMask(false); } gl.drawArrays(gl.TRIANGLES, 0, b.n); if (alpha < 1) { gl.disable(gl.BLEND); gl.depthMask(true); }
    }
    const FROM = [[2, 1, 4], [4, 2, 3], [-5, 1, 2], [5, 1, 2], [3, 4, -3], [-4, 4, 3], [0, 1, 6], [0, -.2, 6], [-3, 5, 2], [3, 5, 2]];
    /** now: seconds; flying: { part, k } is on its way; pilot: 0 none, 1 upright, 2 looking forward; boosters: 0 on, above 0 falling off */
    function rocket(m, { model, count, flying = null, ghosts = false, pilot = 0, fire = 0, boosters = 0, now = 0 }) {
      const parts = partsOf(model), key = i => `rocket${model}-${i}`; let glass = count > 6 ? m : null;
      for (let i = 0; i < Math.min(PARTS, count); i++) if (i !== 7 || boosters < 3) paint(key(i), i === 7 && boosters ? all(m, T(0, -boosters * boosters * 3, boosters * 2), RX(boosters)) : m, { mesh: parts[i] });
      if (flying) { const e = 1 - Math.pow(1 - clamp(flying.k), 3), [x, y, z] = FROM[flying.part], r = all(m, T(x * (1 - e), y * (1 - e), z * (1 - e)), T(0, 3, 0), RY((1 - e) * 2.5), T(0, -3, 0)); paint(key(flying.part), r, { mesh: parts[flying.part], tint: '#ffffff', much: .5 * clamp(flying.k * 2 - 1) * (flying.k < 1 ? 1 : 0) }); if (flying.part === 6) glass = r; }
      if (pilot) paint('head', all(m, T(0, 3.2, 1.2), RX(pilot === 2 ? Math.PI / 2 : 0), RY(pilot === 2 ? Math.PI : 0), S(.95)));
      if (fire) for (const [x, y, z, s] of boosters || count < 8 ? [[0, .1, 0, 1]] : [[0, .1, 0, 1], [-.98, .4, .82, .5], [.98, .4, .82, .5]]) { const f = s * fire * (1 + .13 * Math.sin(now * 53 + x)), p = all(m, T(x, y, z), S(s * .9, f, s * .9)); paint('flame', p, { glow: 1, alpha: .85 }); paint('core', p, { glow: 1 }); }
      if (ghosts) for (let i = Math.min(PARTS, count); i < PARTS; i++) if (i !== flying?.part) paint(key(i), m, { mesh: parts[i], alpha: .42, glow: .5, tint: '#e6f4ff', much: .8, ghost: true });
      if (glass) paint('glass', all(glass, T(0, 3.25, 1.06)), { alpha: .3 });
    }
    /** Little balls flying apart from a point, k from 0 to 1. */
    function sparkle(x, y, z, k, n, far, colors) { if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = hash(i) * 6.283, b = hash(i + 40) * 2 - .7, r = far * (1 - (1 - k) ** 2) * (.4 + .6 * hash(i + 90)); paint('spark', all(T(x + Math.cos(a) * r, y + b * r - 3 * k * k, z + Math.sin(a) * r), S(.13 * (1 - k))), { glow: 1, tint: colors[i % colors.length] }); } }
    const PARTY = ['#ffc83d', '#ff6b5e', '#7de0ff', '#ffffff', '#a6e37a'];

    /** The building site or, with moon, the landing place. hop: seconds since there was a reason to be happy, or null. */
    function yard({ model, count, flying, spin, now, hop = null, moon = false, party = null, calm = false }) {
      if (lost) return; const { w, h, top, bottom } = size, tan = Math.tan(.27), free = Math.max(60, h - top - bottom), unitPx = Math.max(7.3 / free, 6.7 / w), d = unitPx * h / 2 / tan, y = 3.15 + (top - bottom) / 2 * unitPx;
      begin([0, y + d * .1, d], [0, y, 0], tan); paint(moon ? 'moon' : 'site', T(0, 0, 0));
      if (!moon) for (let i = 0; i < 4; i++) paint('cloud', all(T(((hash(i) * 44 + now * .25 * (1 + hash(i + 5))) % 44) - 22, 5 + 4 * hash(i + 9), -22), S(.9)), { glow: .7 });
      const knock = flying && flying.k > 1 ? Math.max(0, 1 - (flying.k - 1) * 4) : 0;
      rocket(all(T(-.55, 0, 0), RY(spin), S(1 + .03 * Math.sin(knock * 9) * knock)), { model, count, flying, ghosts: !moon, now });
      if (flying && flying.k > 1) sparkle(-.55, [.4, 1.4, 1, 1, 1, 3, 3.3, 1.5, 5, 6.2][flying.part], .9, (flying.k - 1) * 2.2, 22, 2.3, PARTY);
      const up = hop === null || calm ? 0 : Math.abs(Math.sin(hop * 5)) * .8 * clamp(3.5 - hop, moon ? .5 : 0, 1), busy = flying && flying.k > .7 && flying.k < 1.5;
      paint('rabbit', all(T(2.15, (moon ? -.25 : -.1) + up, 1.1), RY(busy ? -1.1 : -.35 + .12 * Math.sin(now * .9)), S(1, 1 + .015 * Math.sin(now * 2.6), 1)));
      if (!moon) paint('wrench', all(T(busy ? 1.55 : 1.72, .62 + up, 1.5), RZ(busy ? .9 + .6 * Math.sin(now * 22) : .35)));
      if (party !== null) for (let i = 0; i < 3; i++) sparkle(-1.5 + i * 1.6, 4.5 + i % 2, 1, (party - i * .35) / 1.6, 30, 3.4, PARTY);
    }

    /** What the camera of the ride sees: half the track always fits across. */
    function rideView() { const a = size.w / size.h, up = lerp(7, 10.5, clamp((1.3 - a) / .7)), d = Math.hypot(up, 9), tan = Math.max(.46, 4.95 / d / a), tilt = Math.atan(up / 9) - Math.atan(.6 * tan); return { eye: [0, up, 9], to: [0, up - Math.sin(tilt) * 20, 9 - Math.cos(tilt) * 20], tan, half: tan * a * d }; }
    const starfield = far => { for (let i = 0; i < 2; i++) paint('stars', T(0, 0, 20 - i * 120 + far % 120), { glow: 1 }); };
    const LAUNCH = { lift: 3, drop: 7, turn: 7.6, end: 10.4 };
    /** t: seconds since the countdown began. Returns the height for the colour of the sky. */
    function launch({ t, model, now, calm }) {
      const s = Math.max(0, t - LAUNCH.lift), high = 1.7 * s ** 2.25, b = smooth((t - LAUNCH.turn) / (LAUNCH.end - LAUNCH.turn)), km = Math.min(1, s / 4.6) ** 2 * 420 + 480 * b; if (lost) return km;
      const v = rideView(), narrow = Math.max(1, .8 * size.h / size.w), a = .5 + s * .14, near = (11.5 + Math.min(4, s)) * narrow, shake = calm ? 0 : (t > 2 ? .05 : 0) * (1 - b) * (1 - smooth((s - 2.5) / 2)), eye = [Math.sin(a) * near, 1.4 + 4.6 * smooth(s / 2.4), Math.cos(a) * near], to = [0, lerp(2.9, 2.2, smooth(s / 2)), 0], m = (p, q) => p.map((x, i) => lerp(x, q[i], b));
      begin(m(eye, v.eye), m(to, v.to), lerp(.4, v.tan, b));
      if (high < 110) paint('site', T(0, -high, 0));
      if (s > 2.6) starfield(s * 14 * b);
      for (let i = 0; i < 16; i++) { const y = 12 + i * 2.6 - high; if (y > -30 && y < 26) paint('cloud', all(T((i % 2 ? 1 : -1) * (4.5 + 7 * hash(i)), y, -7 + 9 * hash(i + 3)), S(.8 + .5 * hash(i + 6))), { glow: .7 }); }
      const q = Math.max(0, t - 2.1); if (q > 0 && s < 2.6) for (let i = 0; i < 46; i++) { const k = (q * 1.1 + hash(i)) % 1, born = q - k / 1.1; if (born < 0 || born > 2.3) continue; const r = .6 + k * 5, w = hash(i + 20) * 6.283; paint('smoke', all(T(Math.cos(w) * r, -high + .1 + k * 1.3, Math.sin(w) * r), S(.35 + k * .95)), { glow: .55, alpha: .8 * (1 - k) }); }
      const j = n => Math.sin(now * n) * shake;
      rocket(all(T(j(61), 3 * (1 - b) + j(73), 0), RX(-Math.PI / 2 * b), S(1 - .64 * b), T(0, -3, 0)), { model, count: PARTS, pilot: b > .5 ? 2 : 1, fire: t > 2.1 ? Math.min(1.5, .4 + (t - 2.1)) : 0, boosters: Math.max(0, t - LAUNCH.drop) * 1.6, now });
      return km;
    }
    function ride({ ride: r, model, now, calm }) {
      if (lost) return; const v = rideView(), bump = r.hurt > 1 && !calm ? (r.hurt - 1) * .5 : 0; begin([v.eye[0] + Math.sin(now * 50) * bump, v.eye[1], v.eye[2]], v.to, v.tan); starfield(r.dist);
      for (const o of r.things) {
        const z = r.dist - o.at, grow = clamp((95 + z) / 10); if (z < -95) continue;
        if (o.kind === 'planet') paint('planet' + o.look, all(T(o.x, 0, z), RZ(.35), RX(.3), RY(o.turn + now * .5), S(o.r * grow * (o.look === 2 ? 1.12 : 1))));
        else if (o.kind === 'star') paint('star', all(T(o.x, 0, z), RX(-.5), RY(now * 2.6 + o.at), S(grow * .95)), { glow: .45 }); else paint('carrot', all(T(o.x, -.3, z), RX(-.45), RY(now * 2), RZ(.5), S(1.5 * grow)), { glow: .25 });
      }
      const end = r.t - Ride.SECONDS + 9, near = clamp(end / (9 + Ride.FINALE)); if (end > 0) paint('target', all(T(0, lerp(-6, -3, near), lerp(-150, -16, near)), RY(now * .15), S(15))); // the Möhrenmond comes closer
      if (r.hurt && Math.sin(now * 30) > .35) return;
      const f = r.t > Ride.SECONDS ? 1 - .6 * clamp((r.t - Ride.SECONDS) / Ride.FINALE) : 1;
      rocket(all(T(r.x, .08 * Math.sin(now * 3), 0), RZ(r.hurt ? r.hurt * 6 : 0), RZ(-r.vx * .045), RY(-r.vx * .02), RX(-Math.PI / 2), S(.36 * f), T(0, -3, 0)), { model, count: PARTS, pilot: 2, fire: 1.1, boosters: 9, now });
    }
    return { yard, launch, ride, LAUNCH, rideHalf: () => rideView().half, resize(w, h, dpr, top, bottom) { size = { w, h, top, bottom }; const a = Math.round(w * dpr), b = Math.round(h * dpr); if (canvas.width !== a || canvas.height !== b) { canvas.width = a; canvas.height = b; } } };
  }
  return { create, MODELS, PARTS };
})();
