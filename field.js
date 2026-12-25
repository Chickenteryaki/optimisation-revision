/* The surface on the home page. Real functions, real algorithms: nothing here is a recorded path. */
(function () {
'use strict';
const F = {
  rosen: { name: 'Rosenbrock valley', box: [-1.7, 1.7, -0.9, 2.5], start: [-1.34, 0.74], k: 9,
    f: (x, y) => (1 - x) ** 2 + 100 * (y - x * x) ** 2,
    g: (x, y) => [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)],
    h: (x, y) => [2 - 400 * (y - 3 * x * x), -400 * x, 200] },
  himmel: { name: 'Four minima', box: [-5.2, 5.2, -5.2, 5.2], start: [-3.26, 0.32], k: 0.12,
    f: (x, y) => (x * x + y - 11) ** 2 + (x + y * y - 7) ** 2,
    g: (x, y) => [4 * x * (x * x + y - 11) + 2 * (x + y * y - 7), 2 * (x * x + y - 11) + 4 * y * (x + y * y - 7)],
    h: (x, y) => [12 * x * x + 4 * y - 42, 4 * (x + y), 12 * y * y + 4 * x - 26] },
  quad: { name: 'Long quadratic valley', box: [-2, 2, -2, 2], start: [1.35, -0.95], k: 0.9,
    f: (x, y) => 0.5 * (13 * x * x + 24 * x * y + 13 * y * y),
    g: (x, y) => [13 * x + 12 * y, 12 * x + 13 * y], h: () => [13, 12, 13] }
};
const M = { grad: 'Gradient', newton: 'Newton', bfgs: 'BFGS' };
const TOL = 1e-6, CAP = 20000;

function lineMin(p) { // first minimum along the line: bracket, then golden section
  let a = 0, fa = p(0), b = 1e-4, fb = p(b);
  while (fb >= fa && b > 1e-14) { b /= 4; fb = p(b); }
  if (fb >= fa) return 0;
  let c = b * 2, fc = p(c), n = 0;
  while (fc < fb && n++ < 60) { a = b; b = c; fb = fc; c *= 2; fc = p(c); }
  const r = 0.6180339887; let u = c - r * (c - a), v = a + r * (c - a), fu = p(u), fv = p(v);
  for (let i = 0; i < 46; i++) { if (fu < fv) { c = v; v = u; fv = fu; u = c - r * (c - a); fu = p(u); } else { a = u; u = v; fu = fv; v = a + r * (c - a); fv = p(v); } }
  return (a + c) / 2;
}
function run(fn, method, x0) {
  let [x, y] = x0, P = [[x, y]], H = [1, 0, 1], n = 0, g = fn.g(x, y);
  while (n < CAP && Math.hypot(...g) > TOL) {
    let dx = -g[0], dy = -g[1], a;
    if (method === 'newton') {
      let [p, q, r] = fn.h(x, y); const lo = (p + r) / 2 - Math.hypot((p - r) / 2, q);
      if (lo < 1e-3) { const s = 1e-2 * (Math.abs(p) + Math.abs(r)) + 1 - lo; p += s; r += s; } // shifted Hessian
      const D = p * r - q * q; dx = -(r * g[0] - q * g[1]) / D; dy = -(p * g[1] - q * g[0]) / D;
    } else if (method === 'bfgs') { dx = -(H[0] * g[0] + H[1] * g[1]); dy = -(H[1] * g[0] + H[2] * g[1]); if (dx * g[0] + dy * g[1] >= 0) { H = [1, 0, 1]; dx = -g[0]; dy = -g[1]; } }
    const phi = t => fn.f(x + t * dx, y + t * dy);
    if (method === 'newton') { a = 1; const f0 = phi(0), s = 1e-4 * (g[0] * dx + g[1] * dy); while (phi(a) > f0 + a * s && a > 1e-12) a /= 2; } else a = lineMin(phi);
    if (!a) break;
    const nx = x + a * dx, ny = y + a * dy, ng = fn.g(nx, ny), d0 = nx - x, d1 = ny - y, y0 = ng[0] - g[0], y1 = ng[1] - g[1], sy = d0 * y0 + d1 * y1;
    if (method === 'bfgs' && sy > 1e-14) {
      const hy0 = H[0] * y0 + H[1] * y1, hy1 = H[1] * y0 + H[2] * y1, c = (1 + (y0 * hy0 + y1 * hy1) / sy) / sy;
      H = [H[0] + c * d0 * d0 - 2 * d0 * hy0 / sy, H[1] + c * d0 * d1 - (d0 * hy1 + d1 * hy0) / sy, H[2] + c * d1 * d1 - 2 * d1 * hy1 / sy];
    }
    x = nx; y = ny; g = ng; n++; P.push([x, y]);
  }
  return { path: P, steps: n, end: [x, y], f: fn.f(x, y), ok: Math.hypot(...g) <= TOL };
}

const VS = 'attribute vec2 p;attribute float h;uniform mat4 m;uniform float lift;varying float v;varying vec2 q;void main(){v=h;q=p;gl_Position=m*vec4(p.x,h*lift,p.y,1.);}';
const FS = `#extension GL_OES_standard_derivatives : enable
precision highp float;varying float v;varying vec2 q;uniform vec3 c0,c1,c2,c3,c4,bg,ln;uniform float n,la;
vec3 ramp(float t){t=clamp(t,0.,1.)*4.;return t<1.?mix(c0,c1,t):t<2.?mix(c1,c2,t-1.):t<3.?mix(c2,c3,t-2.):mix(c3,c4,t-3.);}
void main(){float e=length(q);if(e>1.)discard;vec3 dx=dFdx(vec3(q.x,v*.9,q.y)),dy=dFdy(vec3(q.x,v*.9,q.y));
float s=v*n,w=fwidth(s),l=1.-smoothstep(.55*w,1.55*w,abs(fract(s-.5)-.5));l*=1.-smoothstep(.35,.8,w);
vec3 c=ramp(v);c=mix(c,ln,l*la);float ed=smoothstep(1.,.985,e);gl_FragColor=vec4(mix(bg,c,ed),1.);}`;

function mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; }
const rgb = s => { const m = s.trim().match(/^#(..)(..)(..)$/); return m ? [1, 2, 3].map(i => parseInt(m[i], 16) / 255) : [0, 0, 0]; };

window.Field = function (host, opt) {
  const N = 254, cv = document.createElement('canvas'), ov = document.createElement('canvas'); host.append(cv, ov); cv.className = 'gl'; ov.className = 'ov';
  const gl = cv.getContext('webgl', { antialias: true, alpha: false }), cx = ov.getContext('2d');
  if (!gl || !gl.getExtension('OES_standard_derivatives')) { host.classList.add('nogl'); cv.remove(); ov.remove(); return null; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let st = { fn: 'rosen', m: 'grad' }, yaw = -0.62, tilt = 0.92, lift = 1, prog = 1, res = {}, W = 0, Hh = 0, mat, raf = 0, anim = null, lo = 0, hi = 1, dead = false;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const U = n => gl.getUniformLocation(pr, n), pos = new Float32Array(N * N * 2), hh = new Float32Array(N * N), idx = new Uint16Array((N - 1) * (N - 1) * 6);
  let k = 0; for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) { const a = i * N + j; idx.set([a, a + 1, a + N, a + 1, a + N + 1, a + N], k); k += 6; }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { pos[2 * (i * N + j)] = j / (N - 1) * 2 - 1; pos[2 * (i * N + j) + 1] = i / (N - 1) * 2 - 1; }
  const B = (d, l, s, t) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); const b = gl.getParameter(gl.ARRAY_BUFFER_BINDING); gl.bufferData(gl.ARRAY_BUFFER, d, t); const a = gl.getAttribLocation(pr, l); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, s, gl.FLOAT, false, 0, 0); return b; };
  B(pos, 'p', 2, gl.STATIC_DRAW); const hb = B(hh, 'h', 1, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.enable(gl.DEPTH_TEST);

  const fn = () => F[st.fn], raw = (x, y) => Math.log1p(fn().k * fn().f(x, y));
  const toW = (u, v) => { const b = fn().box; return [b[0] + (u + 1) / 2 * (b[1] - b[0]), b[2] + (1 - v) / 2 * (b[3] - b[2])]; };
  const toU = (x, y) => { const b = fn().box; return [(x - b[0]) / (b[1] - b[0]) * 2 - 1, 1 - (y - b[2]) / (b[3] - b[2]) * 2]; };
  const ht = (u, v) => { const [x, y] = toW(u, v); return Math.min(1.15, (raw(x, y) - lo) / (hi - lo)) ** 1.25; };
  function surface() {
    lo = 0; hi = 0; for (let a = 0; a < 360; a += 3) for (const r of [.5, .8, 1]) hi = Math.max(hi, raw(...toW(r * Math.cos(a / 57.3), r * Math.sin(a / 57.3))));
    for (let i = 0; i < N * N; i++) hh[i] = ht(pos[2 * i], pos[2 * i + 1]);
    gl.bindBuffer(gl.ARRAY_BUFFER, hb); gl.bufferData(gl.ARRAY_BUFFER, hh, gl.DYNAMIC_DRAW);
  }
  const SC = 0.78;
  function camera() {
    const a = W / Hh, wide = W > 760, f = 1 / Math.tan(0.36);
    // beside the text: the surface spans about -1.02 to 1.4 units, so scale and shift it into the space right of the headline
    const L = Math.max(24, W / 2 - 556) + 516, px = Math.min(Hh * f / 7.5, (W - 14 - L) / 2.42), d = wide ? Hh * f / 2 / px : Math.max(3.4, 3.1 / a), sh = 1.02 + (L - W / 2) / px;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), T = tilt, ct = Math.cos(T), s = Math.sin(T);
    // rotate about the vertical axis, then tilt towards the viewer
    const RY = new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]), RX = new Float32Array([1, 0, 0, 0, 0, ct, s, 0, 0, -s, ct, 0, 0, 0, 0, 1]);
    const TR = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, wide ? sh : 0, wide ? -.22 * lift : -.2 * lift, -d, 1]), zn = .5, zf = 40;
    const PM = new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]);
    mat = mul(PM, mul(TR, mul(RX, RY)));
  }
  const proj = (u, v, h) => { const p = [u, h * lift * SC, v, 1], o = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[i] += mat[j * 4 + i] * p[j]; return [(o[0] / o[3] + 1) / 2 * W, (1 - o[1] / o[3]) / 2 * Hh]; };
  function draw() {
    raf = 0; if (dead || !W) return; camera(); const c = getComputedStyle(document.documentElement), g = n => rgb(c.getPropertyValue(n));
    const bg = g('--bg'); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(...bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(U('m'), false, mat); gl.uniform1f(U('lift'), lift * SC); gl.uniform1f(U('n'), 22); gl.uniform1f(U('la'), .62);
    ['--E', '--M', '--X', '--H', '--V'].forEach((n, i) => gl.uniform3fv(U('c' + i), g(n))); gl.uniform3fv(U('bg'), bg); gl.uniform3fv(U('ln'), g('--iso'));
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); overlay(c);
  }
  function overlay(c) {
    const dp = ov.width / W; cx.setTransform(dp, 0, 0, dp, 0, 0); cx.clearRect(0, 0, W, Hh); const r = res[st.m]; if (!r) return;
    const P = r.path, last = Math.max(1, Math.round((P.length - 1) * prog ** 2.2)), pts = []; // early steps shown slowly, the long tail quickly
    const stride = Math.max(1, Math.floor(last / 1500));
    for (let i = 0; i < Math.min(last, P.length - 1); i += stride) {
      const A = toU(...P[i]), Z = toU(...P[Math.min(i + stride, last)]), n = Math.max(1, Math.min(40, Math.ceil(Math.hypot(Z[0] - A[0], Z[1] - A[1]) * 40)));
      for (let q = i ? 1 : 0; q <= n; q++) { const u = A[0] + (Z[0] - A[0]) * q / n, v = A[1] + (Z[1] - A[1]) * q / n; pts.push(Math.hypot(u, v) > 1.02 ? null : proj(u, v, ht(u, v) + .012)); }
    }
    const trace = () => { cx.beginPath(); let on = false; for (const p of pts) { if (!p) { on = false; continue; } on ? cx.lineTo(...p) : cx.moveTo(...p); on = true; } };
    cx.lineJoin = cx.lineCap = 'round'; trace(); cx.lineWidth = 6; cx.strokeStyle = '#0c1024'; cx.globalAlpha = .55; cx.stroke(); cx.globalAlpha = 1; trace(); cx.lineWidth = 2.6; cx.strokeStyle = '#fff'; cx.stroke();
    const mark = (q, rad, fill) => { const [u, v] = toU(...q); if (Math.hypot(u, v) > 1.02) return; const p = proj(u, v, ht(u, v) + .012); cx.beginPath(); cx.arc(...p, rad, 0, 7); cx.fillStyle = fill; cx.fill(); cx.lineWidth = 2.5; cx.strokeStyle = fill === '#fff' ? '#0c1024' : '#fff'; cx.stroke(); };
    for (let i = 1; i < Math.min(last, 14); i++) mark(P[i], 2.6, '#fff');
    mark(P[0], 6, '#0c1024'); mark(P[Math.min(last, P.length - 1)], 7, '#fff');
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
  function animate(ms, step) {
    cancelAnimationFrame(anim); if (calm.matches || document.hidden) { step(1); draw(); return; }
    const t0 = performance.now(), tick = t => { if (dead) return; const u = Math.min(1, Math.max(0, (t - t0) / ms)); step(u); draw(); if (u < 1) anim = requestAnimationFrame(tick); }; anim = requestAnimationFrame(tick);
  }
  function solve(x0, show = true) {
    st.x0 = x0; for (const m in M) res[m] = run(fn(), m, x0);
    opt.onresult && opt.onresult(st, res, fn()); if (show) replay();
  }
  const replay = () => animate(Math.min(2600, 700 + 260 * Math.log1p(res[st.m].steps) * 1.6), u => { prog = u; });
  function size() {
    const r = host.getBoundingClientRect(); if (!r.width) return; W = r.width; Hh = r.height; const d = Math.min(2, devicePixelRatio || 1);
    for (const c of [cv, ov]) { c.width = Math.round(W * d); c.height = Math.round(Hh * d); } draw();
  }
  function pick(px, py) { // nearest visible surface point under the pointer
    let best = null, bd = 1e9; const n = 72;
    const near = (u0, v0, s, m) => { for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) { const u = u0 + i * s, v = v0 + j * s; if (Math.hypot(u, v) > .985) continue; const h = ht(u, v), p = proj(u, v, h), d = Math.hypot(p[0] - px, p[1] - py), z = -(Math.cos(yaw) * v - Math.sin(yaw) * -u) * 1.5; if (d + z < bd) { bd = d + z; best = [u, v, d]; } } };
    near(0, 0, 2 / n, n / 2); if (!best || best[2] > 26) return null; const b = best; bd = 1e9; near(b[0], b[1], .004, 8); return best;
  }
  let down = null;
  ov.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, yaw, tilt, false]; if (e.pointerType !== 'touch') ov.setPointerCapture(e.pointerId); });
  ov.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down[0], dy = e.clientY - down[1]; if (Math.hypot(dx, dy) > 6) down[4] = true; if (!down[4]) return; yaw = down[2] + dx * .006; if (e.pointerType !== 'touch') tilt = Math.max(.35, Math.min(1.5, down[3] + dy * .005)); ask(); });
  ov.addEventListener('pointerup', e => { const d = down; down = null; if (!d || d[4]) return; const r = ov.getBoundingClientRect(), p = pick(e.clientX - r.left, e.clientY - r.top); if (p) solve(toW(p[0], p[1])); });
  ov.addEventListener('pointercancel', () => { down = null; });
  const ro = new ResizeObserver(size); ro.observe(host);
  surface(); solve(fn().start, false); size();
  // opening: the flat contour plot rises into the surface, then the method runs
  if (!calm.matches && !document.hidden) { const T = tilt, Y = yaw; prog = 0; animate(1500, u => { const e = 1 - (1 - u) ** 3; lift = e; tilt = 1.5 + (T - 1.5) * e; yaw = Y - .5 * (1 - e); if (u === 1) setTimeout(() => !dead && replay(), 60); }); }
  return {
    method(m) { st.m = m; opt.onresult(st, res, fn()); replay(); }, surface(f) { st.fn = f; surface(); solve(fn().start); },
    draw: ask, stop() { dead = true; ro.disconnect(); cancelAnimationFrame(anim); const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); },
    test: { run, F, M, pick, proj, toU, ht }
  };
};
Field.F = F; Field.M = M; Field.run = run;
})();
