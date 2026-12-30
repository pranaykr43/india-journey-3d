import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as J from './journey.js';
import * as S from './shaders.js';
import * as V from './vehicles.js';
import { drawLabels, drawHud, drawFx } from './type.js';

const q = new URLSearchParams(location.search), SC = +(q.get('scale') || 1), SUB = +(q.get('sub') || 4);
const RW = Math.round(1080 * SC), RH = Math.round(1920 * SC), FOV = 46;
const { clamp, lerp } = THREE.MathUtils, smooth = J.smooth;
const R = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
R.setSize(RW, RH, false); R.autoClear = false; R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
window.gpu = R.getContext().getParameter(R.getContext().getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || 7937);
const half = THREE.HalfFloatType;
const rtMs = new THREE.WebGLRenderTarget(RW, RH, { type: half, samples: 4 }), rt1 = new THREE.WebGLRenderTarget(RW, RH, { type: half });
const rtAcc = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.FloatType, depthBuffer: false }), rtOut = new THREE.WebGLRenderTarget(RW, RH, { depthBuffer: false });

// ---------- textures ----------
const idx = await (await fetch('/tex/index.json')).json(), an = R.capabilities.getMaxAnisotropy();
const bnd = e => new THREE.Vector4((e[0] - J.O[0]) * J.KM, -(e[1] - J.O[1]) * J.KM, 1 / ((e[2] - e[0]) * J.KM), 1 / ((e[3] - e[1]) * J.KM));
async function jpg(n) {
  const b = await createImageBitmap(await (await fetch('/tex/' + n + '.jpg')).blob(), { colorSpaceConversion: 'none' }), t = new THREE.Texture(b);
  t.flipY = false; t.anisotropy = Math.min(8, an); t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
async function hgt(n) {
  const a = new Uint16Array(await (await fetch('/tex/' + n + '.h16')).arrayBuffer()), [w, h] = idx[n].hSize, t = new THREE.DataTexture(a, w, h, THREE.RGFormat, half);
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return { t, a, w, h, b: bnd(idx[n].h), km: (idx[n].h[2] - idx[n].h[0]) * J.KM / w };
}
const names = Object.keys(idx), tex = {};
await Promise.all(names.map(async n => { const [i, h] = await Promise.all([jpg(n), hgt(n)]); tex[n] = { i, h, bi: bnd(idx[n].img) }; }));
const tN = await jpg('main_night'), tNW = await jpg('wide_night');
const patches = names.filter(n => n !== 'main' && n !== 'wide').map(n => ({ n, ...tex[n], res: (idx[n].img[2] - idx[n].img[0]) * J.KM / idx[n].imgSize[0] }));
// tiling noise
const NZ = 512, na = new Uint16Array(NZ * NZ); {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, acc = new Float32Array(NZ * NZ);
  for (const [fr, amp] of [[5, 1], [11, .42], [23, .18]]) {
    const g = Array.from({ length: fr * fr }, () => rnd() * 6.2832), G = (x, y) => g[((y + fr) % fr) * fr + (x + fr) % fr];
    for (let y = 0; y < NZ; y++) for (let x = 0; x < NZ; x++) {
      const X = x / NZ * fr, Y = y / NZ * fr, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, d = (a, b) => { const t = G(i + a, j + b); return Math.cos(t) * (u - a) + Math.sin(t) * (v - b); }, s = J.smoother;
      acc[y * NZ + x] += amp * lerp(lerp(d(0, 0), d(1, 0), s(u)), lerp(d(0, 1), d(1, 1), s(u)), s(v));
    }
  }
  for (let i = 0; i < na.length; i++) na[i] = THREE.DataUtils.toHalfFloat(clamp(.5 + acc[i] * .72, 0, 1));
}
const tNoise = new THREE.DataTexture(na, NZ, NZ, THREE.RedFormat, half); tNoise.wrapS = tNoise.wrapT = THREE.RepeatWrapping; tNoise.magFilter = tNoise.minFilter = THREE.LinearFilter; tNoise.needsUpdate = true;

// CPU height (km) for vehicles
const fh = THREE.DataUtils.fromHalfFloat;
function hAt(x, y) {
  let best = tex.main.h; for (const p of patches) { const u = (x - p.h.b.x) * p.h.b.z, v = (p.h.b.y - y) * p.h.b.w; if (u > .05 && u < .95 && v > .05 && v < .95 && p.h.km < best.km) best = p.h; }
  const X = clamp((x - best.b.x) * best.b.z * best.w - .5, 0, best.w - 2), Y = clamp((best.b.y - y) * best.b.w * best.h - .5, 0, best.h - 2), i = Math.floor(X), j = Math.floor(Y), g = (a, b) => Math.max(0, fh(best.a[((j + b) * best.w + i + a) * 2]));
  return lerp(lerp(g(0, 0), g(1, 0), X - i), lerp(g(0, 1), g(1, 1), X - i), Y - j) * .001;
}

// ---------- shared uniforms ----------
const U = {}; const u = (k, v) => (U[k] = { value: v });
u('uC', new THREE.Vector2()); u('uCam', new THREE.Vector3()); u('uVP', new THREE.Matrix4()); u('uIVP', new THREE.Matrix4());
for (const k of ['uEx', 'uW', 'uTime', 'uNight', 'uGold', 'uFar']) u(k, 0); u('uRad', 6900);
for (const k of ['uSun', 'uSunCol', 'uAmb', 'uHor', 'uZen']) u(k, new THREE.Vector3());
u('tMain', tex.main.i); u('tMainH', tex.main.h.t); u('tWide', tex.wide.i); u('tWideH', tex.wide.h.t); u('tNoise', tNoise);
u('bMain', tex.main.bi); u('bMainH', tex.main.h.b); u('bWide', tex.wide.bi); u('bWideH', tex.wide.h.b);
for (const i of [0, 1, 2]) { u('tP' + i, patches[i].i); u('tH' + i, patches[i].h.t); u('bP' + i, patches[i].bi); u('bH' + i, patches[i].h.b); }
u('uPW', new THREE.Vector3()); u('uTx', new THREE.Vector4(tex.main.h.km, 1, 1, 1)); u('uRes', new THREE.Vector2(RW, RH));
const mat = (v, f, un = {}, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.COMMON + v, fragmentShader: S.COMMON + f, uniforms: { ...U, ...un }, ...o });
const PM = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide };
const mesh = (g, m, order = 0) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; return x; };
const quad = new THREE.PlaneGeometry(2, 2), dummy = new THREE.Camera();
const gx = Math.round(420 * Math.sqrt(SC)), gy = Math.round(760 * Math.sqrt(SC)), grid = new THREE.PlaneGeometry(2, 2, gx, gy);

const sEarth = new THREE.Scene(); sEarth.add(mesh(quad, mat(S.SKY_VERT, S.SKY_FRAG, {}, { depthWrite: false, depthTest: false }), -1));
const earthU = { tNight: { value: tN }, tNightW: { value: tNW }, bNight: { value: bnd(idx.main.night) }, bNightW: { value: bnd(idx.wide.night) }, uCloud: { value: 1 }, uOutline: { value: 0 } };
sEarth.add(mesh(grid, mat(S.GRID_VERT, S.EARTH_FRAG, earthU, { side: THREE.DoubleSide })));
const depthMat = mat(S.GRID_VERT, S.DEPTH_FRAG, {}, { colorWrite: false, side: THREE.DoubleSide });

// ---------- clouds ----------
const sCloud = new THREE.Scene(); sCloud.add(mesh(grid, depthMat, -5));
const slices = [.085, .110, .135].map((a, i) => { const un = { uAlt: { value: 0 }, uAmt: { value: 0 }, uCov: { value: .5 }, uHole: { value: 1 }, uVeil: { value: 0 }, uHoleP: { value: new THREE.Vector2() } }, m = mesh(new THREE.PlaneGeometry(2, 2, 60, 60), mat(S.CLOUD_VERT, S.CLOUD_FRAG, un, PM), i); m.userData = { a, un }; sCloud.add(m); return m; });
const veil = (() => { const un = { uAlt: { value: 0 }, uAmt: { value: 0 }, uCov: { value: .38 }, uHole: { value: 0 }, uVeil: { value: 1 }, uHoleP: { value: new THREE.Vector2() } }, m = mesh(new THREE.PlaneGeometry(2, 2, 60, 60), mat(S.CLOUD_VERT, S.CLOUD_FRAG, un, { ...PM, depthTest: false }), 9); m.userData = { un }; sCloud.add(m); return m; })();

// ---------- route ----------
const sRoute = new THREE.Scene(); sRoute.add(mesh(grid, depthMat, -5));
const SAFF = new THREE.Vector3(1.0, .165, .012), HOT = new THREE.Vector3(2.6, 1.9, 1.15), BLACK = new THREE.Vector3(0, 0, 0);
function ribbon(pts, arcs) {
  const n = pts.length, a = new Float32Array(n * 8), b = new Float32Array(n * 8), ix = [];
  for (let i = 0; i < n; i++) { const last = i === n - 1, nb = last ? pts[i - 1] : pts[i + 1], na_ = arcs[last ? i - 1 : i + 1]; for (const [k, s] of [[0, -1], [1, 1]]) { a.set([pts[i][0], pts[i][1], s, i / (n - 1)], (i * 2 + k) * 4); b.set([nb[0], nb[1], arcs[i], na_], (i * 2 + k) * 4); } if (!last) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('aPos', new THREE.BufferAttribute(a, 4)); g.setAttribute('aNext', new THREE.BufferAttribute(b, 4)); g.setIndex(ix); return g;
}
const lineU = () => ({ uPx: { value: 20 }, uArc: { value: 1 }, uLift: { value: .0015 }, uSgn: { value: 1 }, uHead: { value: 1 }, uTail: { value: 0 }, uCore: { value: 2 }, uGlow: { value: .5 }, uAlpha: { value: 1 }, uPulse: { value: -1 }, uCol: { value: SAFF }, uHot: { value: HOT } });
const routes = J.legs.map(l => {
  const arcs = l.pts.map((_, i) => J.arcH(l, i / J.N)), g = ribbon(l.pts, arcs), un = lineU(), m = mesh(g, mat(S.LINE_VERT, S.LINE_FRAG, un, PM), 2 + l.i * .01); sRoute.add(m);
  let sh = null, sun = null; if (l.mode === 'flight') { sun = lineU(); sun.uArc.value = 0; sun.uCol.value = sun.uHot.value = BLACK; sh = mesh(g, mat(S.LINE_VERT, S.LINE_FRAG, sun, PM), 1); sRoute.add(sh); }
  return { l, m, un, sh, sun };
});
const india = await (await fetch('/tex/india.json')).json();
const borders = india.map(r => { const p = r.filter((_, i) => i % 3 === 0 || i === r.length - 1).map(J.proj), un = lineU(), m = mesh(ribbon(p, p.map(() => 0)), mat(S.LINE_VERT, S.LINE_FRAG, un, PM), 1.5); un.uCol.value = new THREE.Vector3(1.25, 1.05, .85); un.uCore.value = 1.3 * SC; un.uPx.value = 9 * SC; un.uGlow.value = .22; sRoute.add(m); return { m, un }; });
const first = {}; first[J.START] = 0; J.legs.forEach(l => { if (!(l.to in first)) first[l.to] = l.f1; });
const dots = Object.keys(first).map(n => { const un = { uP: { value: new THREE.Vector2(...J.proj(J.P[n])) }, uSize: { value: 20 }, uAlpha: { value: 1 }, uCol: { value: SAFF } }, m = mesh(quad, mat(S.DOT_VERT, S.DOT_FRAG, un, PM), 4); sRoute.add(m); return { n, m, un, f: first[n] }; });
const rings = [0, 1].map(() => { const un = { uP: { value: new THREE.Vector2() }, uR: { value: 1 }, uK: { value: 0 }, uCol: { value: SAFF } }, m = mesh(new THREE.PlaneGeometry(2, 2, 24, 24), mat(S.RING_VERT, S.RING_FRAG, un, { ...PM, depthTest: false }), 3); sRoute.add(m); return { m, un }; });

// ---------- vehicles ----------
const sVeh = new THREE.Scene(), pm = new THREE.PMREMGenerator(R); sVeh.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#cfe4ff', '#4a4030', 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .01; sVeh.add(sun, sun.target, hemi);
const { v: vehicles, size: vsize, beam } = V.build(); for (const k in vehicles) vehicles[k].forEach(g => { g.visible = false; sVeh.add(g); });
const catcher = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: .5, depthWrite: false, depthTest: false })); catcher.receiveShadow = true; catcher.renderOrder = -10; sVeh.add(catcher);
const vcam = new THREE.PerspectiveCamera(FOV, RW / RH, .01, 100); vcam.matrixAutoUpdate = false;
const n1 = J.FRAMES + 2, gz = new Float64Array(n1); {
  const r = new Float64Array(n1); for (let f = 0; f < n1; f++) { const l = J.legs[J.legAt(f)], p = J.along(l, f < J.INTRO ? 0 : J.legS(l, f)); r[f] = hAt(p[0], p[1]); }
  for (let f = 0; f < n1; f++) { let s = 0, w = 0; for (let j = -14; j <= 14; j++) { const g = Math.exp(-j * j / 50); s += g * r[clamp(f + j, 0, n1 - 1)]; w += g; } gz[f] = s / w; }
}
const hdg = new Float64Array(n1); { let p = null; for (let f = 0; f < n1; f++) { let h = Math.atan2(J.cam.hx[f], J.cam.hy[f]); if (p !== null) while (h - p > Math.PI) h -= 2 * Math.PI; if (p !== null) while (h - p < -Math.PI) h += 2 * Math.PI; hdg[f] = p = h; } }
const back = t => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

// ---------- per-frame state ----------
const col = (h, k = 1) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r * k, c.g * k, c.b * k); }, mix3 = (a, b, t) => a.clone().lerp(b, t);
const L = { sunDay: col('#fff0d8', 2.12), sunGold: col('#ffa868', 2.55), moon: col('#9dbbff', .74), ambDay: col('#a9c6ea', .40), ambGold: col('#8c9ccc', .48), ambNight: col('#4a6cc0', .36), horDay: col('#b9d8ef', .92), horGold: col('#f7b48c', .86), horNight: col('#1b2f5e', .42), zenDay: col('#2d73c8', .75), zenGold: col('#4b5d9c', .55), zenNight: col('#040a1c', .5) };
const view = new THREE.Matrix4(), projM = new THREE.Matrix4(), up = new THREE.Vector3(), eye = new THREE.Vector3(), rollM = new THREE.Matrix4();
export const st = {};
function setup(f, jx = 0, jy = 0) {
  const c = J.cam, W = Math.exp(J.at(c.w, f)), D = W / 2 / Math.tan(FOV * Math.PI / 360) / (RW / RH), pi = J.at(c.p, f) * Math.PI / 180, be = J.at(c.b, f) * Math.PI / 180;
  const ex = clamp(2.3 * Math.sqrt(W / 100), 1.35, 13), fi = clamp(Math.floor(f), 0, n1 - 2), g = lerp(gz[fi], gz[fi + 1], f - fi) * ex;
  // aim slightly past the vehicle so it sits just below centre
  const ax = J.at(c.x, f), ay = J.at(c.y, f), fw = .16 * W * Math.sin(pi) * (f > J.END ? 1 - smooth(J.END, J.END + 190, f) : 1);
  const cx = ax + Math.sin(be) * fw, cy = ay + Math.cos(be) * fw;
  eye.set(-Math.sin(be) * Math.sin(pi) * D, -Math.cos(be) * Math.sin(pi) * D, Math.cos(pi) * D + g); up.set(Math.sin(be), Math.cos(be), 0).multiplyScalar(Math.cos(pi)).add(new THREE.Vector3(0, 0, Math.sin(pi)));
  const tgt = new THREE.Vector3(0, 0, g); view.lookAt(eye, tgt, up); view.setPosition(eye);
  rollM.makeRotationZ(-J.at(c.roll, f) * Math.PI / 180); view.multiply(rollM); vcam.matrixWorld.copy(view); vcam.matrixWorldInverse.copy(view).invert();
  vcam.near = D * .03; vcam.far = D * 14 + 1500; vcam.updateProjectionMatrix(); projM.copy(vcam.projectionMatrix); projM.elements[8] += jx * 2 / RW; projM.elements[9] += jy * 2 / RH; vcam.projectionMatrix.copy(projM); vcam.projectionMatrixInverse.copy(projM).invert();
  U.uVP.value.multiplyMatrices(projM, vcam.matrixWorldInverse); U.uIVP.value.copy(U.uVP.value).invert();
  U.uC.value.set(cx, cy); U.uCam.value.copy(eye); U.uEx.value = ex; U.uW.value = W; U.uTime.value = f / 60; U.uFar.value = D * 12 + 1500;
  // patches: three most relevant, smoothly weighted
  const ps = patches.map(p => { const b = p.bi, x0 = b.x, x1 = b.x + 1 / b.z, y1 = b.y, y0 = b.y - 1 / b.w, d = Math.hypot(Math.max(x0 - ax, 0, ax - x1), Math.max(y0 - ay, 0, ay - y1)); const lim = p.res < .02 ? 60 : 420; return { p, w: (1 - smooth(.7 * W, 1.7 * W, d)) * (1 - smooth(lim * .55, lim, W)) }; }).filter(x => x.w > 0).sort((a, b) => b.w - a.w || a.p.res - b.p.res).slice(0, 3).sort((a, b) => a.p.res - b.p.res);
  const pw = [0, 0, 0], tx = [1, 1, 1]; ps.forEach((x, i) => { U['tP' + i].value = x.p.i; U['tH' + i].value = x.p.h.t; U['bP' + i].value = x.p.bi; U['bH' + i].value = x.p.h.b; pw[i] = x.w; tx[i] = x.p.h.km; }); U.uPW.value.set(...pw); U.uTx.value.set(tex.main.h.km, ...tx);
  // light
  const t = J.tod(f), az = t.az * Math.PI / 180, el = Math.max(t.el, 3) * Math.PI / 180, go = t.gold * (1 - t.night), sd = U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el));
  const M = (a, b, n) => mix3(mix3(L[a], L[b], go), L[n], t.night);
  U.uSunCol.value.copy(M('sunDay', 'sunGold', 'moon')); U.uAmb.value.copy(M('ambDay', 'ambGold', 'ambNight')); U.uHor.value.copy(M('horDay', 'horGold', 'horNight')); U.uZen.value.copy(M('zenDay', 'zenGold', 'zenNight')); U.uNight.value = t.night; U.uGold.value = go;
  Object.assign(st, { f, W, D, ex, g, cx, cy, ax, ay, be, pi, night: t.night, go, el: t.el });
  const li = J.legAt(f), l = J.legs[li]; st.leg = l; st.s = f < J.INTRO ? 0 : J.legS(l, f);
  // ---- route ----
  const fin = smooth(J.END + 60, J.END + 190, f), px = SC * lerp(1, .8, fin);
  for (const r of routes) {
    const cur = r.l.i === li && f < J.END, done = f >= r.l.f1, vis = f >= r.l.f0; r.m.visible = vis; if (r.sh) r.sh.visible = vis; if (!vis) continue;
    const age = done ? smooth(0, 70, f - r.l.f1) : 0, k = 1 - age;
    r.un.uHead.value = done ? 2 : st.s; r.un.uTail.value = done ? 0 : .32 * W / r.l.len + .04; r.un.uPx.value = lerp(15, 34, Math.max(k, .0)) * px + 3 * SC * fin; r.un.uCore.value = lerp(2.1, 4.6, k) * px; r.un.uGlow.value = lerp(.16 + .22 * t.night + .22 * fin, .62, k); r.un.uAlpha.value = lerp(lerp(.80, .95, t.night), 1, k);
    r.un.uPulse.value = fin > 0 ? ((f - J.END) / 110 + r.l.i * .137) % 1 : -1;
    if (r.sh) { r.sun.uHead.value = r.un.uHead.value; r.sun.uPx.value = 15 * px; r.sun.uCore.value = 0; r.sun.uGlow.value = .75; r.sun.uAlpha.value = lerp(.12, .40, k) * (1 - fin) * (1 - .4 * t.night); }
  }
  const ba = Math.max((1 - smooth(60, 104, f)) * smooth(4, 26, f), fin) * .85; borders.forEach(b => { b.m.visible = ba > 0; b.un.uAlpha.value = ba; b.un.uHead.value = f < J.INTRO ? 1.02 * J.smoother(f / 46) + .001 : 1.1; b.un.uTail.value = f < J.INTRO ? .05 : 0; });
  for (const d of dots) { const a = f - d.f; d.m.visible = a > -3 && f > 84; d.un.uSize.value = 17 * SC * back((a + 3) / 16) * lerp(1, .82, fin); d.un.uAlpha.value = d.f ? 1 : smooth(84, 100, f); }
  rings.forEach((r, i) => { const last = f < J.INTRO ? -1 : li - 1, k0 = last - i, F = k0 >= 0 ? J.legs[k0].f1 : (k0 === -1 ? J.INTRO - 6 : 1e9), a = (f - (f >= J.END && i === 0 ? J.END : F)) / 46; const at = f >= J.END && i === 0 ? J.legs.at(-1).to : k0 >= 0 ? J.legs[k0].to : J.START; r.m.visible = a >= 0 && a < 1; if (r.m.visible) { r.un.uK.value = a; r.un.uP.value.set(...J.proj(J.P[at])); r.un.uR.value = W * (.05 + .36 * (1 - (1 - a) ** 3)); } });
  // ---- vehicle ----
  for (const k in vehicles) vehicles[k].forEach(g_ => { g_.visible = false; });
  const mode = f >= J.END ? J.legs.at(-1).mode : l.mode, prev = J.legs[li - 1]?.mode, next = J.legs[li + 1]?.mode;
  let sc = 1; if (f < J.INTRO) sc = back((f - 96) / 20); else if (f >= J.END) sc = 1 - smooth(J.END + 8, J.END + 40, f); else { if (prev && prev !== mode) sc = back((f - l.f0) / 15); if (next && next !== mode) sc *= 1 - smooth(l.f1 - 7, l.f1, f); }
  if (l.mode === 'flight' && f >= J.INTRO && f < J.END) sc *= .62 + .38 * Math.min(1, Math.sin(Math.PI * st.s) * 1.9);
  const arc = J.arcH(l, st.s), size = vsize[mode] * W * sc * J.at(J.cam.v, f), gv = vehicles[mode], h = lerp(hdg[fi], hdg[fi + 1], f - fi), hr = (hdg[Math.min(fi + 3, n1 - 1)] - hdg[Math.max(fi - 3, 0)]) / 6;
  st.vp = null;
  if (size > W * .003) gv.forEach((o, i) => {
    let p = J.along(l, st.s), hh = h, z = g + arc; if (mode === 'train') { const ds = (i + .5) * size * 1.045 / l.len, w = size / l.len, sm = q => { let X = 0, Y = 0, k = 0; for (let j = -4; j <= 4; j++) { const g = Math.exp(-j * j / 6), v = J.along(l, q + j * w * .5); X += v[0] * g; Y += v[1] * g; k += g; } return [X / k, Y / k]; }; p = sm(st.s - ds); const a = sm(st.s - ds + w * .4), b = sm(st.s - ds - w * .4); hh = Math.atan2(a[0] - b[0], a[1] - b[1]); if (st.s - ds < -size * .5 / l.len) return; }
    const rx = p[0] - cx, ry = p[1] - cy; o.visible = true; o.position.set(rx, ry, z - (rx * rx + ry * ry) / (2 * U.uRad.value) + .001 * W); o.scale.setScalar(size); o.rotation.set(0, 0, 0); o.rotation.order = 'ZXY'; o.rotation.z = -hh;
    if (mode === 'flight') { const e = .004, dz = (J.arcH(l, clamp(st.s + e, 0, 1)) - J.arcH(l, clamp(st.s - e, 0, 1))) / (2 * e * l.len); o.rotation.x = Math.atan(dz) * .55; o.rotation.y = clamp(hr * 9, -.55, .55); o.position.z += size * .10; }
    if (mode === 'ship') { o.rotation.y = .035 * Math.sin(f / 17); o.rotation.x = .02 * Math.sin(f / 23 + 1); o.getObjectByName('wake').material.opacity = .9 * Math.sin(Math.PI * clamp(st.s, .02, .98)) ** .6; }
    if (mode === 'bike') o.rotation.y = clamp(hr * 5, -.4, .4); if (!i) st.vp = o.position.clone();
  });
  // lights for the models
  const cen = st.vp || new THREE.Vector3(), R0 = Math.max(size * 3.2, W * .3) + arc * 1.2, sdir = sd.clone(); if (sdir.z < .5) { sdir.z = .5; sdir.normalize(); }
  sun.position.copy(cen).addScaledVector(sdir, R0 * 3); sun.target.position.copy(cen); sun.target.updateMatrixWorld(); const sc_ = sun.shadow.camera; sc_.left = sc_.bottom = -R0; sc_.right = sc_.top = R0; sc_.near = R0 * .1; sc_.far = R0 * 8; sc_.updateProjectionMatrix(); sun.shadow.normalBias = R0 * .0012;
  sun.color.setRGB(...M('sunDay', 'sunGold', 'moon').toArray()); sun.intensity = lerp(1.25, 1.9, t.night); hemi.color.setRGB(...M('ambDay', 'ambGold', 'ambNight').toArray()); hemi.intensity = lerp(1.7, 2.8, t.night); sVeh.environmentIntensity = lerp(.55, .22, t.night);
  catcher.scale.setScalar(R0 * 2.6); catcher.position.set(cen.x, cen.y, g - (cen.x ** 2 + cen.y ** 2) / (2 * U.uRad.value)); catcher.material.opacity = .50 / (1 + 2.2 * arc / W) * (1 - .35 * t.night) * clamp(sc, 0, 1); catcher.visible = !!st.vp;
  V.lamp.emissiveIntensity = lerp(.6, 9, t.night); V.tail.emissiveIntensity = lerp(.5, 5, t.night); V.cabin.emissiveIntensity = lerp(0, 1.15, t.night); beam.opacity = .85 * t.night; V.strobe.color.setScalar((f % 60) < 5 ? 6 : .4);
  // ---- clouds ----
  const intro = 1 - smooth(70, 150, f), amt = lerp(lerp(.62, .34, t.night), .8, intro) * lerp(1, .35, smooth(60, 14, W) ) * lerp(1, .55, fin); earthU.uCloud.value = amt * 1.1;
  slices.forEach((m, i) => { const x = m.userData.un; x.uAlt.value = m.userData.a * W + g; x.uAmt.value = amt * (.62 - .10 * i); x.uCov.value = lerp(.535, .515, intro) + i * .028 + .02 * fin; x.uHole.value = lerp(1, .25, intro); x.uHoleP.value.set(ax - cx, ay - cy); });
  const vx = veil.userData.un, va = Math.exp(-(((f - 74) / 13) ** 2)); vx.uAlt.value = eye.z * .72; vx.uAmt.value = va * .85; vx.uCov.value = lerp(.56, .34, va); veil.visible = va > .01;
}

// ---------- accumulate (motion blur + AA) and read back ----------
const qs = new THREE.Scene(), qm = mesh(quad, null); qs.add(qm);
const VN = `precision highp float; in vec3 position; out vec2 vN; void main(){ vN=position.xy; gl_Position=vec4(position.xy,0.,1.); }`;
const addM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VN, fragmentShader: `precision highp float; in vec2 vN; out vec4 o; uniform sampler2D t; uniform float k; void main(){ vec4 c=texture(t,vN*.5+.5); o=min(max(c,0.),vec4(24.))*k; }`, uniforms: { t: { value: null }, k: { value: 1 } }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });
const resM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VN, fragmentShader: S.RESOLVE_FRAG, uniforms: { tA: { value: rtAcc.texture }, uOpaque: { value: 1 }, uSeed: { value: 0 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const HAL = [[0, 0], [.5, .333], [.25, .667], [.75, .111], [.125, .444], [.625, .778], [.375, .222], [.875, .556]];
const LAY = { earth: [sEarth, 1, rt1], route: [sRoute, 0, rtMs], clouds: [sCloud, 0, rt1], vehicle: [sVeh, 0, rtMs] };
const clear0 = new THREE.Color(0, 0, 0);
const subs = (f, base) => { if (base < 4) return base; const c = J.cam, W = Math.exp(J.at(c.w, f)), d = (a, k) => Math.abs(J.at(a, Math.min(f + .5, n1 - 1)) - J.at(a, Math.max(f - .5, 0))) * k; const px = Math.hypot(d(c.x, 1080 / W), d(c.y, 1080 / W)) + d(c.w, 900) + d(c.b, 17); return clamp(Math.ceil(px * .5 / 1.4), base, 14); };
async function layer(name, f, sub) {
  sub = subs(f, sub);
  const [sc, op, rt] = LAY[name]; R.setRenderTarget(rtAcc); R.setClearColor(clear0, 0); R.clear();
  for (let k = 0; k < sub; k++) {
    setup(f + (sub > 1 ? (k + .5) / sub * .5 - .25 : 0), HAL[(k * 5) % 8][0] - .5, HAL[(k * 5) % 8][1] - .5);
    R.setRenderTarget(rt); R.setClearColor(clear0, 0); R.clear(); R.render(sc, name === 'vehicle' ? vcam : dummy);
    qm.material = addM; addM.uniforms.t.value = rt.texture; addM.uniforms.k.value = 1 / sub; R.setRenderTarget(rtAcc); R.render(qs, dummy);
  }
  qm.material = resM; resM.uniforms.uOpaque.value = op; resM.uniforms.uSeed.value = f % 97; R.setRenderTarget(rtOut); R.render(qs, dummy);
  const b = new Uint8Array(RW * RH * 4); await R.readRenderTargetPixelsAsync(rtOut, 0, 0, RW, RH, b); R.setRenderTarget(null); return b;
}
await document.fonts.load('700 80px Bahn'); await document.fonts.load('400 80px Bahn');
const mk = () => { const c = document.createElement('canvas'); c.width = RW; c.height = RH; return c.getContext('2d', { willReadFrequently: true }); };
const c2 = mk(), comp = mk(), D2 = { labels: drawLabels, hud: drawHud, fx: drawFx };
const toScreen = n => { const w = J.proj(J.P[n]), x = w[0] - st.cx, y = w[1] - st.cy, v = new THREE.Vector4(x, y, hAt(w[0], w[1]) * st.ex - (x * x + y * y) / (2 * U.uRad.value), 1).applyMatrix4(U.uVP.value); return [(v.x / v.w * .5 + .5) * 1080, (.5 - v.y / v.w * .5) * 1920]; };
function flat(name, f) { setup(f); c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, RW, RH); c2.setTransform(SC, 0, 0, SC, 0, 0); D2[name](c2, f, { ...st, toScreen, vehicles }); return c2.getImageData(0, 0, RW, RH).data; }
const ws = new WebSocket(`ws://${location.host}/`); ws.binaryType = 'arraybuffer'; await new Promise((k, j) => { ws.onopen = k; ws.onerror = j; }); const wait = []; let fail = null; ws.onmessage = e => { if (e.data !== 'ok') fail = e.data; wait.shift()(); }; ws.onclose = () => { fail = 'socket closed'; wait.splice(0).forEach(k => k()); };
const flush = async (left = 0) => { while (wait.length > left && !fail) await wait[wait.length - 1 - left].p; if (fail) throw new Error('frame sink: ' + fail); };
const post = async (l, f, b) => { const q = new Uint32Array(b.buffer, b.byteOffset, b.length >> 2); let i0 = 0, i1 = q.length; while (i0 < i1 && !q[i0]) i0++; while (i1 > i0 && !q[i1 - 1]) i1--; const y0 = Math.min(RH - 1, Math.floor(i0 / RW)), y1 = Math.max(y0 + 1, Math.ceil(i1 / RW)); b = b.subarray(y0 * RW * 4, y1 * RW * 4);
  const h = new Uint8Array(32 + b.length), v = new DataView(h.buffer); v.setUint32(28, y0, true); v.setUint32(0, l.length, true); v.setUint32(4, f, true); for (let i = 0; i < l.length; i++) h[8 + i] = l.charCodeAt(i); h.set(b, 32); let k; const p = new Promise(r => k = r), e = () => k(); e.p = p; wait.push(e); ws.send(h); await flush(8); };   // at most 8 layers in flight
window.flush = () => flush(0);
export const ORDER = ['earth', 'route', 'clouds', 'vehicle', 'fx', 'labels', 'hud'];
window.renderFrame = async (f, layers, sub = SUB) => { for (const l of layers) { const b = LAY[l] ? await layer(l, f, sub) : flat(l, f); await post(l, f, b); } return true; };
window.renderComp = async (f, sub = SUB, layers = ORDER) => {
  comp.clearRect(0, 0, RW, RH); for (const l of layers) { const b = LAY[l] ? await layer(l, f, sub) : flat(l, f); const im = new ImageData(new Uint8ClampedArray(b.buffer, b.byteOffset, b.length), RW, RH); if (l === 'earth') comp.putImageData(im, 0, 0); else comp.drawImage(await createImageBitmap(im), 0, 0); }
  await post('comp', f, comp.getImageData(0, 0, RW, RH).data); return true;
};
R.debug.onShaderError = (gl, p, vs, fs) => { window.shaderErr = (gl.getShaderInfoLog(vs) || '') + (gl.getShaderInfoLog(fs) || '') + gl.getProgramInfoLog(p); console.error('SHADER ' + window.shaderErr); };
window.bench = { layer, flat, post, subs }; window.J = J; window.ready = true;
