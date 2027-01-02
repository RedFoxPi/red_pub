'use strict';
// Everything in 3D: the horses, the hall and the cameras. Plain WebGL, no library; the small engine at the beginning
// is the one of the Rechenrakete. Each picture is drawn from the values it is given.
const Scene = (() => {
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

  // -------------------------------------------------------------- Horses: made of eggs, looking along z
  const COATS = [
    { name: 'Karamell', fur: '#c98a4b', pale: '#f0d3a8', mane: '#fff1cf', cloth: '#e63b4a' }, { name: 'Schneeflocke', fur: '#f6f3ee', pale: '#ffdfd6', mane: '#cfd6e2', cloth: '#2f7fe6' },
    { name: 'Lakritz', fur: '#4a4450', pale: '#8d8394', mane: '#26222c', cloth: '#ffc42e' }, { name: 'Kastanie', fur: '#8a4b2a', pale: '#d9a77c', mane: '#3d2013', cloth: '#35b36a' },
    { name: 'Fleckchen', fur: '#fbf7f0', pale: '#f6cfc0', mane: '#7a4a2c', cloth: '#9a5be0', spots: '#a5673c' }, { name: 'Goldstern', fur: '#e9b64f', pale: '#fff0c8', mane: '#ffffff', cloth: '#ff7f2a' },
  ];
  const coat = ({ fur, spots }, shift = 0) => spots ? d => rgb(Math.sin(d[0] * 4 + 1 + shift) * Math.sin(d[1] * 3.1 + .6) + Math.sin(d[2] * 4.4 + 2 + shift) * .7 > .25 ? spots : fur) : fur;
  const turned = (mesh, ...m) => moved(mesh, all(...m));
  const body = k => join(ball(0, 1.24, -.1, .58, .56, .98, coat(k), 20), ball(0, 1.3, -.72, .55, .55, .5, coat(k, 2), 14), ball(0, 1.02, -.05, .42, .42, .74, k.pale, 12),
    ball(0, 1.3, .02, .68, .6, .6, k.cloth, 22), ball(0, 1.68, 0, .36, .3, .36, '#7c4422', 14), ball(0, 1.82, -.26, .29, .16, .1, '#5d3015', 10), ball(0, 1.86, .23, .12, .15, .09, '#5d3015', 8));
  const head = k => join( // turns around the foot of the neck
    turned(ball(0, .42, 0, .36, .68, .42, coat(k, 1), 16), RX(.62)), ball(0, 1.05, .66, .43, .42, .5, coat(k, 3), 20), ball(0, .9, 1.12, .33, .28, .32, k.pale, 16), ball(0, 1.27, .9, .1, .12, .2, k.spots || k.fur === '#f6f3ee' ? k.pale : '#ffffff', 10),
    ...[-1, 1].flatMap(s => [ball(s * .36, 1.14, .88, .12, .17, .12, '#ffffff', 12), ball(s * .405, 1.14, .93, .095, .14, .1, '#2a1712', 12), ball(s * .455, 1.2, .985, .035, .045, .035, '#ffffff', 8), ball(s * .36, .93, .96, .09, .06, .1, '#ff9d9d', 8), ball(s * .14, .97, 1.41, .045, .055, .04, '#8c5a50', 8),
      turned(join(ball(0, .2, 0, .12, .25, .08, coat(k, 3), 10), ball(0, .19, .04, .065, .17, .06, '#f3b3a6', 8)), T(s * .25, 1.38, .5), RZ(-s * .28))]),
    ball(0, .8, 1.38, .13, .025, .05, '#9c5f54', 8), ...[0, 1, 2, 3, 4, 5].map(i => ball(0, .22 + i * .23, -.33 + i * .13 - (i === 5 ? .05 : 0), .15, .23, .2, k.mane, 10)), ball(0, 1.45, .72, .17, .14, .24, k.mane, 10), ball(.05, 1.38, .93, .1, .1, .15, k.mane, 8));
  const tail = k => join(ball(0, -.1, -.12, .13, .2, .18, k.mane, 10), ball(0, -.42, -.24, .17, .38, .17, k.mane, 12), ball(0, -.78, -.2, .1, .2, .1, k.mane, 8));
  const leg = k => join(ball(0, -.2, 0, .2, .32, .22, coat(k, 2), 12), ball(0, -.55, 0, .135, .3, .14, coat(k), 10), ball(0, -.78, .01, .15, .13, .16, k.spots || k.fur === '#f6f3ee' ? k.fur : '#ffffff', 10), lathe([[0, -.98], [.17, -.98], [.14, -.82], [0, -.8]], k.fur === '#4a4450' ? '#8d8394' : '#5a3a28', 12));
  // Where the legs are: x, z, and when they swing in Schritt, Trab and Galopp
  const LEGS = [[-.3, .58, [0, 0, 0]], [.3, .58, [Math.PI, Math.PI, .7]], [-.3, -.72, [Math.PI * 1.5, Math.PI, Math.PI]], [.3, -.72, [Math.PI / 2, 0, Math.PI + .7]]];

  // -------------------------------------------------------------- The hall, built for a size
  const bunny = () => join(ball(0, .5, 0, .36, .5, .34, '#b07d50', 12), ball(0, .45, .14, .26, .36, .24, '#f4e4cf', 10), ball(0, 1.15, .04, .34, .31, .33, '#b07d50', 14), ...[-1, 1].flatMap(s => [turned(join(ball(0, .36, 0, .1, .38, .07, '#b07d50', 10), ball(0, .36, .04, .055, .29, .05, '#e9a9a0', 8)), T(s * .14, 1.4, 0), RZ(-s * .18)), ball(s * .09, 1.07, .31, .12, .1, .1, '#f4e4cf', 8), ball(s * .16, 1.22, .31, .055, .075, .05, '#21130b', 8), ball(s * .3, .68, .2, .1, .22, .1, '#b07d50', 8)]), ball(0, 1.13, .4, .04, .035, .03, '#d97a7a', 6));
  const bale = () => join(box(0, .45, 0, 1.7, .9, .95, '#e9c25a'), ...[-.42, .42].map(x => box(x, .45, 0, .07, .93, .98, '#b9852e')));
  const flower = (x, z, color) => join(box(x, .28, z, 1.5, .5, .5, '#b5713c'), ...[-.5, -.17, .17, .5].map((d, i) => join(ball(x + d, .62, z, .17, .15, .17, '#4fae4a', 6), ball(x + d, .78 + .05 * (i % 2), z, .13, .1, .13, i % 2 ? '#ffffff' : color, 8))));
  function hall(hx, hz) {
    const o = [], h = .95, flat = (x0, z0, x1, z1, y, color) => quad(o, ...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x, y, z, 0, 1, 0, ...rgb(color)]));
    flat(-70, -70, 70, 70, -.03, '#b99a78'); flat(-hx - 1.6, -hz - 1.6, hx + 1.6, hz + 1.6, -.015, '#a98661'); flat(-hx, -hz, hx, hz, 0, '#f0d9ae');
    for (let x = -hx + .5; x < hx; x += 1) flat(x, -hz, x + .5, hz, .004, '#ecd2a2'); // raked sand
    const ring = (a, color) => { for (let i = 0; i < 4; i++) { const sx = i < 2 ? 1 : -1, sz = i % 2 ? 1 : -1; flat(sx * (hx - a) - .06, -(hz - a), sx * (hx - a) + .06, hz - a, .008, color); flat(-(hx - a), sz * (hz - a) - .06, hx - a, sz * (hz - a) + .06, .008, color); } }; ring(1.5, '#e2c48f');
    const wall = (x, z, w, d) => join(box(x, h / 2, z, w, h, d, '#fff6e6'), box(x, h * .32, z, w + .03, .2, d + .03, '#d8583f'), box(x, h + .05, z, w + .1, .14, d + .1, '#a8643a'));
    const parts = [o, wall(0, -hz - .15, 2 * hx + .6, .3), wall(0, hz + .15, 2 * hx + .6, .3), wall(-hx - .15, 0, .3, 2 * hz), wall(hx + .15, 0, .3, 2 * hz)];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box(sx * (hx + .15), .7, sz * (hz + .15), .6, 1.4, .6, '#a8643a'), ball(sx * (hx + .15), 1.6, sz * (hz + .15), .32, .32, .32, '#ffc42e', 12));
    for (let x = -hx + 2.5; x <= hx - 2; x += 5) { parts.push(flower(x, -hz - 1, '#ff6f91'), turned(flower(0, 0, '#ffb02e'), T(x, 0, hz + 1))); } for (let z = -hz + 4; z <= hz - 3; z += 7) for (const s of [-1, 1]) parts.push(turned(flower(0, 0, s > 0 ? '#ff6f91' : '#8a7bff'), T(s * (hx + 1), 0, z), RY(Math.PI / 2)));
    for (let i = 0; i < 9; i++) { const x = -hx - 3 + (2 * hx + 6) * i / 8; parts.push(turned(bale(), T(x, 0, -hz - 3.2), RY((i % 3 - 1) * .12))); if (i % 2) parts.push(turned(bale(), T(x + .3, .9, -hz - 3.3), RY(.1))); else parts.push(turned(bunny(), T(x, .9, -hz - 3.1), S(1.1), RY(.1 * (i - 4)))); }
    return join(...parts);
  }
  const star = () => plate(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, r = i % 2 ? .27 : .6; return [r * Math.sin(a), r * Math.cos(a)]; }), .18, '#ffce3a');
  const disc = (inner = 0) => { const o = []; for (let i = 0; i < 36; i++) { const a = i / 18 * Math.PI, b = (i + 1) / 18 * Math.PI, v = (r, t) => [r * Math.sin(t), 0, r * Math.cos(t), 0, 1, 0, 1, 1, 1]; quad(o, v(inner, a), v(1, a), v(1, b), v(inner, b)); } return o; };
  const SHAPES = { star, disc, ring: () => disc(.8), puff: () => ball(0, 0, 0, 1, 1, 1, '#f7e8c8', 8) };

  // -------------------------------------------------------------- Drawing
  const VERTEX = 'attribute vec3 p,n,k;uniform mat4 V,M;varying vec3 P,N,K;void main(){vec4 w=M*vec4(p,1.);P=w.xyz;N=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n;K=k;gl_Position=V*w;}';
  const PIXEL = 'precision mediump float;varying vec3 P,N,K;uniform vec3 E;uniform vec4 C;uniform vec2 G;void main(){vec3 e=normalize(E-P),n=normalize(N);if(dot(n,e)<0.)n=-n;vec3 l=normalize(vec3(-.45,.8,.55));float d=max(dot(n,l),0.),s=pow(max(dot(n,normalize(l+e)),0.),40.),r=pow(1.-max(dot(n,e),0.),3.);vec3 k=mix(K,C.rgb,C.a);k=mix(k*(.56+.52*d)+.2*s+.1*r,k,G.y);gl_FragColor=vec4(k*G.x,G.x);}';
  function create(canvas) {
    let gl = null, at = {}, un = {}, buffers = {}, size = { w: 1, h: 1 }, view = null, lost = false;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: false }); } catch { /* no 3D */ }
    if (!gl) return null;
    function prepare() {
      const program = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PIXEL]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
      gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false; gl.useProgram(program); buffers = {};
      for (const a of 'pnk') { at[a] = gl.getAttribLocation(program, a); gl.enableVertexAttribArray(at[a]); } for (const u of 'VMECG') un[u] = gl.getUniformLocation(program, u);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(.73, .6, .47, 1); return true;
    }
    if (!prepare()) return null;
    // Phones take the 3D memory away from pages in the background; it is filled again afterwards.
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = !prepare(); });
    /** options: alpha, glow (1 = not shaded), tint; mesh for a shape that is made when first needed, data for one that changes all the time */
    function paint(name, m, { alpha = 1, glow = 0, tint = null, mesh = null, data = null } = {}) {
      let b = buffers[name]; if (!b) b = buffers[name] = { id: gl.createBuffer(), n: 0 }; gl.bindBuffer(gl.ARRAY_BUFFER, b.id);
      if (data || !b.n) { const d = new Float32Array(data || (mesh || SHAPES[name])()); b.n = d.length / 9; gl.bufferData(gl.ARRAY_BUFFER, d, data ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); }
      gl.vertexAttribPointer(at.p, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(at.n, 3, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(at.k, 3, gl.FLOAT, false, 36, 24);
      gl.uniformMatrix4fv(un.M, false, m); gl.uniform4f(un.C, ...(tint ? rgb(tint) : [0, 0, 0]), tint ? 1 : 0); gl.uniform2f(un.G, alpha, glow);
      if (alpha < 1) { gl.enable(gl.BLEND); gl.depthMask(false); } gl.drawArrays(gl.TRIANGLES, 0, b.n); if (alpha < 1) { gl.disable(gl.BLEND); gl.depthMask(true); }
    }

    // A camera: { eye, to, tan (half the height of the picture at distance 1), up (how far the picture is shifted) }
    const blend = (a, b, t) => ({ eye: a.eye.map((v, i) => lerp(v, b.eye[i], t)), to: a.to.map((v, i) => lerp(v, b.to[i], t)), tan: lerp(a.tan, b.tan, t), up: lerp(a.up, b.up, t) });
    const matrix = c => mul([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, c.up, 0, 1], mul(lens(c.tan, size.w / size.h), look(c.eye, c.to)));
    const onScreen = (m, x, y, z) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w]; };
    /** From above and a little from the front, so that the whole hall fits under the line with the time. */
    function above(hx, hz, top) {
      const tilt = .36, room = 2 - 2 * top / size.h - .05; let c;
      for (let d = 18; d < 220; d *= 1.02) {
        c = { eye: [0, Math.cos(tilt) * d, Math.sin(tilt) * d], to: [0, 0, 0], tan: .3, up: 0 }; const m = matrix(c), p = [-1, 1].flatMap(x => [-1, 1].flatMap(z => [0, 1].map(y => onScreen(m, x * (hx + .5), y, z * (hz + .5))))), ys = p.map(q => q[1]), low = Math.min(...ys), high = Math.max(...ys);
        if (high - low <= room && Math.max(...p.map(q => Math.abs(q[0]))) <= .985) { c.up = -.975 + room / 2 - (low + high) / 2; return c; }
      }
      return c;
    }
    /** Beside the head of a horse. The side is chosen so that the camera does not have to turn over on its way up. */
    function portrait(h) {
      let sx = Math.cos(h.a), sz = -Math.sin(h.a); if (sz < 0) { sx = -sx; sz = -sz; } const f = [Math.sin(h.a), Math.cos(h.a)], a = size.w / size.h, far = 3.3 * Math.max(1, .8 / a);
      return { eye: [h.x + f[0] * 2.1 + sx * far, 2.75, h.z + f[1] * 2.1 + sz * far], to: [h.x + f[0] * 1.15, 2.4, h.z + f[1] * 1.15], tan: .36, up: 0 };
    }
    const closer = (c, x, z, t) => blend(c, { eye: [x + (c.eye[0] - x) * .42, c.eye[1] * .42, z + c.eye[2] * .42], to: [x, .5, z], tan: c.tan, up: 0 }, t);
    /** The point of the ground (or at a height) under a point of the picture, in parts from -1 to 1. */
    function under(c, nx, ny, height = 0) {
      const z = unit(sub(c.eye, c.to)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), a = nx * c.tan * size.w / size.h, b = (ny - c.up) * c.tan, d = [0, 1, 2].map(i => x[i] * a + y[i] * b - z[i]), k = (height - c.eye[1]) / d[1]; return { x: c.eye[0] + d[0] * k, z: c.eye[2] + d[2] * k };
    }

    /** pose: x, z, a, phase (way in metres), gait or null for standing; ring: color or null; dizzy: seconds since the crash or null */
    function horse(i, { x, z, a, phase = 0, gait = null, ring = null, dizzy = null, bow = 0, big = 1 }, now) {
      const k = COATS[i], id = n => `horse${i}-${n}`, ride = gait !== null, q = phase * [2.1, 1.75, 1.35][gait ?? 0] * 1.15, swing = ride ? [.42, .6, .8][gait] : 0, hop = ride ? Math.abs(Math.sin(q)) * [.03, .1, .16][gait] : .012 * Math.sin(now * 2.2 + i), rock = gait === 2 ? .1 * Math.sin(q) : 0;
      paint('disc', all(T(x, .02, z), RY(a), T(0, 0, .12), S(.85, 1, 1.65)), { tint: '#4b2c10', alpha: .24, glow: 1 });
      if (ring) paint('ring', all(T(x, .03, z), S(2.15 + .15 * Math.sin(now * 14))), { tint: ring, alpha: .9, glow: 1 });
      const m = all(T(x, hop, z), RY(a), S(big), T(0, 1.1, -.2), RX(rock), T(0, -1.1, 0), dizzy !== null ? RZ(.05 * Math.sin(now * 5)) : S(1));
      paint(id('body'), m, { mesh: () => body(k) });
      paint(id('head'), all(m, T(0, 1.42, .62), RX(bow + (ride ? .08 * Math.sin(q * 2 + 1) : .04 * Math.sin(now * 1.3 + i * 2))), RY(ride ? 0 : .16 * Math.sin(now * .8 + i * 1.7)), RZ(dizzy !== null ? .22 * Math.sin(now * 4) : 0)), { mesh: () => head(k) });
      paint(id('tail'), all(m, T(0, 1.5, -1.12), RX(ride ? .35 + .15 * Math.sin(q * 2) : .1), RZ(.28 * Math.sin(now * 2.4 + i))), { mesh: () => tail(k) });
      for (const [lx, lz, when] of LEGS) paint(id('leg'), all(m, T(lx, .98, lz), RX(swing * Math.sin(q + when[gait ?? 0]))), { mesh: () => leg(k) });
      if (dizzy !== null) for (let s = 0; s < 4; s++) { const t = now * 3.2 + s * Math.PI / 2; paint('star', all(m, T(Math.cos(t) * .85, 3.1 + .1 * Math.sin(t * 2), 1.1 + Math.sin(t) * .85), RY(now * 4), S(.42)), { glow: .5 }); }
    }
    /** The path as dashes in the colour of the saddle cloth, with an arrow at its end. */
    function path(h, i, color) {
      if (!h.path.length) return; const o = [], k = rgb(color), v = (x, z, c = k) => [x, .05, z, 0, 1, 0, ...c], pts = [h, ...h.path]; let total = 0; const at = [0]; for (let n = 1; n < pts.length; n++) at.push(total += Math.hypot(pts[n].x - pts[n - 1].x, pts[n].z - pts[n - 1].z));
      if (total < .3) return; const where = s => { let n = 1; while (n < at.length - 1 && at[n] < s) n++; const t = clamp((s - at[n - 1]) / (at[n] - at[n - 1] || 1)); return [lerp(pts[n - 1].x, pts[n].x, t), lerp(pts[n - 1].z, pts[n].z, t)]; };
      const strip = (from, to, w, c, y) => { const a = where(from), b = where(to), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l * w, nz = -(b[0] - a[0]) / l * w, q = (x, z) => { const p = v(x, z, c); p[1] = y; return p; }; quad(o, q(a[0] - nx, a[1] - nz), q(a[0] + nx, a[1] + nz), q(b[0] + nx, b[1] + nz), q(b[0] - nx, b[1] - nz)); };
      for (let s = total - .5; s > .9; s -= .95) { const from = Math.max(.9, s - .6); strip(from, s, .25, [1, 1, 1], .04); strip(from + .05, s - .05, .16, k, .05); } // counted from the end, so that the dashes lie still
      const e = where(total), d = where(Math.max(0, total - .5)), l = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1, f = [(e[0] - d[0]) / l, (e[1] - d[1]) / l]; for (const [r, c, y] of [[1, [1, 1, 1], .06], [.72, k, .07]]) for (const p of [[.8 * r, 0], [-.45 * r, .62 * r], [-.45 * r, -.62 * r]]) o.push(e[0] + f[0] * p[0] - f[1] * p[1], y, e[1] + f[1] * p[0] + f[0] * p[1], 0, 1, 0, ...c);
      paint('path' + i, T(0, 0, 0), { data: o, glow: 1 });
    }
    function begin(c, hx, hz) {
      view = c; gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(un.V, false, matrix(c)); gl.uniform3fv(un.E, c.eye); paint(`hall${hx}`, T(0, 0, 0), { mesh: () => hall(hx, hz) });
    }
    /** The game: g from the rules; camera; rings: color for each horse; crash: seconds since the crash or null */
    function play(g, camera, { now, rings = [], crash = null, standing = false }) {
      if (lost) return; begin(camera, g.hx, g.hz); g.horses.forEach((h, i) => path(h, i, COATS[i].cloth));
      g.horses.forEach((h, i) => horse(i, { ...h, gait: standing || crash !== null ? null : g.gait, ring: rings[i], dizzy: crash !== null && g.crash.horses.includes(i) ? crash : null }, now));
      if (crash !== null && crash < .9) for (let i = 0; i < 12; i++) { const a = i * .52, r = .4 + crash * 2.4; paint('puff', all(T(g.crash.x + Math.cos(a) * r, .4 + crash * .9, g.crash.z + Math.sin(a) * r), S(.5 * (1 - crash / .9) + .1)), { glow: .6, alpha: .9 - crash }); }
    }
    /** The start screen: as many horses as are chosen, looking at us. */
    function stable(count, now, top, hops) {
      if (lost) return; const a = size.w / size.h, rows = count > 3 ? [count - 3, 3] : [count], wide = Math.max(...rows) * 2.35 + .5, tall = rows.length > 1 ? 5.4 : 4, tan = .3, free = 1 - top / size.h, d = Math.max(wide / 2 / (tan * a), tall / 2 / (tan * free)) + 1.5;
      begin({ eye: [0, 2 + d * .2, 9 + d], to: [0, rows.length > 1 ? 1.9 : 1.5, 9], tan, up: -top / size.h * .75 }, 9, 17); let n = 0;
      rows.forEach((c, r) => { for (let i = 0; i < c; i++, n++) { const back = rows.length > 1 && r === 0, t = now - (hops[n] ?? -9); horse(n, { x: (i - (c - 1) / 2) * 2.35 + (back && c === 3 ? 0 : 0), z: back ? 6 : 9.4, a: .5 - .25 * (i - (c - 1) / 2), big: t < .35 ? .6 + t / .35 * .5 : t < .5 ? 1.1 - (t - .35) / .15 * .1 : 1 }, now); } });
    }
    return { play, stable, above, portrait, blend, closer, under, screen: (c, x, y, z) => onScreen(matrix(c), x, y, z), resize(w, h, dpr) { size = { w, h }; const a = Math.round(w * dpr), b = Math.round(h * dpr); if (canvas.width !== a || canvas.height !== b) { canvas.width = a; canvas.height = b; } } };
  }
  return { create, COATS, smooth };
})();
