// India Journey: the single source of truth for route order, transport, timing and camera.
// Runs in the browser renderer and in Node (timing export for sound + Resolve assembly).
export const FPS = 60, BEAT = 30;               // 120 BPM -> one beat is exactly 30 frames
export const INTRO = 4 * BEAT, OUTRO = 16 * BEAT;

export const P = {
  Mangalore: [74.856, 12.914], Bengaluru: [77.594, 12.972], Chennai: [80.270, 13.083],
  'Port Blair': [92.736, 11.645], 'Havelock Island': [92.905, 11.985], 'Neil Island': [92.985, 11.815],
  'Barren Island': [93.775, 12.225], Delhi: [77.209, 28.614], Patna: [85.137, 25.594], Mumbai: [72.877, 19.060],
  Gokarna: [74.320, 14.545], Murdeshwar: [74.487, 14.094], Lucknow: [80.946, 26.847], Prayagraj: [81.846, 25.436],
  Varanasi: [82.990, 25.318], Hyderabad: [78.470, 17.400], Thekkady: [77.160, 9.600], Rohtas: [83.917, 24.623],
  Sasaram: [84.030, 24.950], Bhubaneswar: [85.820, 20.296], Lepakshi: [77.607, 13.804], Kodaikanal: [77.489, 10.238],
  Pune: [73.856, 18.520], Mahabaleshwar: [73.658, 17.924], Aurangabad: [75.343, 19.876], Ellora: [75.1780, 20.0268],
  'Ghrishneshwar Mandir': [75.1698, 20.0249], Ajanta: [75.703, 20.552],
};

// [destination, mode, road/rail/sea waypoints, cumulative km read from the original video (when legible)]
const HASSAN = [[75.25, 12.84], [75.79, 12.94], [76.10, 13.00], [77.03, 13.02]];
const NH48 = [[77.10, 13.34], [76.40, 14.23]];
const SALEM = [[77.83, 12.74], [78.21, 12.53], [78.15, 11.66], [78.17, 11.22], [78.08, 10.96], [77.97, 10.36]];
const RAILMAS = [[78.18, 12.99], [78.57, 12.56], [79.13, 12.97], [79.67, 13.08]];
const LEP = [[77.54, 13.29], [77.52, 13.61]];
const ELL = [[75.22, 19.94], [75.19, 20.005]];
const AJ = [[75.42, 20.10], [75.65, 20.30]];
const rev = a => [...a].reverse();
export const START = 'Mangalore';
export const RAW = [
  ['Bengaluru', 'bus', HASSAN], ['Chennai', 'train', RAILMAS, 631], ['Port Blair', 'flight', null],
  ['Havelock Island', 'ship', [[92.80, 11.68], [92.875, 11.84]]], ['Neil Island', 'ship', [[92.925, 11.895]], 2051],
  ['Barren Island', 'ship', [[93.06, 11.765], [93.35, 11.93]], 2153], ['Port Blair', 'ship', [[93.30, 11.76], [92.84, 11.655]], 2291],
  ['Chennai', 'flight', null], ['Bengaluru', 'train', rev(RAILMAS), 3956], ['Delhi', 'flight', null],
  ['Patna', 'flight', null], ['Mumbai', 'flight', null], ['Bengaluru', 'flight', null],
  ['Gokarna', 'bus', [...NH48, [75.92, 14.46], [75.40, 14.79], [74.84, 14.62]]],
  ['Murdeshwar', 'bus', [[74.42, 14.43], [74.45, 14.28]], 9377],
  ['Bengaluru', 'train', [[74.56, 13.98], [74.69, 13.63], [74.76, 13.34], [74.90, 12.90], ...HASSAN]],
  ['Lucknow', 'flight', null], ['Prayagraj', 'train', [[81.24, 26.22]], 11505],
  ['Varanasi', 'bus', [[82.18, 25.36], [82.44, 25.28]]], ['Patna', 'train', [[83.12, 25.28], [83.98, 25.56], [84.66, 25.56]], 11858],
  ['Hyderabad', 'flight', null], ['Bengaluru', 'flight', null],
  ['Thekkady', 'bus', [...SALEM, [77.48, 10.01], [77.28, 9.74]]],
  ['Bengaluru', 'bus', rev([...SALEM, [77.48, 10.01], [77.28, 9.74]])],
  ['Hyderabad', 'flight', null], ['Patna', 'flight', null, 16076],
  ['Rohtas', 'car', [[84.68, 25.25], [84.40, 25.03], [84.18, 24.91]]], ['Sasaram', 'car', [[84.08, 24.80]]],
  ['Patna', 'car', [[84.25, 25.21], [84.66, 25.56]], 16355], ['Bhubaneswar', 'flight', null], ['Bengaluru', 'flight', null],
  ['Lepakshi', 'train', LEP, 18282], ['Bengaluru', 'train', rev(LEP), 18379],
  ['Kodaikanal', 'bus', [...SALEM, [77.76, 10.16]]], ['Bengaluru', 'bus', rev([...SALEM, [77.76, 10.16]])],
  ['Pune', 'bus', [...NH48, [75.92, 14.46], [75.12, 15.36], [74.50, 15.85], [74.24, 16.70], [74.00, 17.68]]],
  ['Mahabaleshwar', 'car', [[73.98, 18.15], [73.89, 17.95]]],
  ['Mumbai', 'bus', [[73.47, 17.98], [73.42, 18.08], [73.28, 18.24], [73.10, 18.74], [73.11, 18.99]]],
  ['Aurangabad', 'bus', [[72.98, 19.20], [73.48, 19.64], [73.79, 20.00], [74.49, 20.04], [74.73, 19.92]]],
  ['Ellora', 'bike', ELL, 20563], ['Ghrishneshwar Mandir', 'bike', null, 20564], ['Aurangabad', 'bike', rev(ELL)],
  ['Ajanta', 'bus', AJ], ['Aurangabad', 'bus', rev(AJ)],
  ['Bengaluru', 'bus', [[75.76, 18.99], [75.91, 17.66], [75.72, 16.83], [76.39, 15.27], ...rev(NH48)], 21628],
];

// ---- projection: mercator km relative to central India ----
export const KM = 40075;
const mx = lon => (lon + 180) / 360, my = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2;
export const O = [mx(80), my(20)];
export const proj = ([lon, lat]) => [(mx(lon) - O[0]) * KM, -(my(lat) - O[1]) * KM];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smoother = t => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };

function hav(a, b) {
  const r = Math.PI / 180, d1 = (b[1] - a[1]) * r, d2 = (b[0] - a[0]) * r;
  const h = Math.sin(d1 / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(d2 / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
function catmull(pts, n) {
  const ext = [[2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]], ...pts,
    [2 * pts.at(-1)[0] - pts.at(-2)[0], 2 * pts.at(-1)[1] - pts.at(-2)[1]]];
  const out = [];
  for (let i = 1; i < ext.length - 2; i++) {
    const [p0, p1, p2, p3] = [ext[i - 1], ext[i], ext[i + 1], ext[i + 2]];
    const d = (a, b) => Math.max(1e-6, Math.hypot(a[0] - b[0], a[1] - b[1]) ** 0.5);  // centripetal: no loops
    const t0 = 0, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    for (let k = 0; k < n; k++) {
      const t = lerp(t1, t2, k / n), L = (a, b, ta, tb) => [0, 1].map(j => (a[j] * (tb - t) + b[j] * (t - ta)) / (tb - ta));
      const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
      out.push(L(L(A1, A2, t0, t2), L(A2, A3, t1, t3), t1, t2));
    }
  }
  out.push(pts.at(-1)); return out;
}
function resample(pts, N) {
  const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = c.at(-1), out = []; let j = 0;
  for (let k = 0; k <= N; k++) {
    const s = L * k / N; while (j < c.length - 2 && c[j + 1] < s) j++;
    const u = (s - c[j]) / Math.max(1e-9, c[j + 1] - c[j]); out.push([lerp(pts[j][0], pts[j + 1][0], u), lerp(pts[j][1], pts[j + 1][1], u)]);
  }
  return { pts: out, len: L };
}

// ---- legs ----
export const N = 240;
export const legs = []; {
  let from = START, f = INTRO, seen = {};
  RAW.forEach(([to, mode, wp, cum], i) => {
    const a = proj(P[from]), b = proj(P[to]); let pts;
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (mode === 'flight') {
      // gentle arc; repeated city pairs bow to the other side so lines never stack
      const key = [from, to].sort().join(), n = seen[key] = (seen[key] || 0) + 1;
      const side = (from < to ? 1 : -1) * (n % 2 ? 1 : -1) * (0.10 + 0.03 * n), c = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * side, (a[1] + b[1]) / 2 + (b[0] - a[0]) * side];
      pts = []; for (let k = 0; k <= 200; k++) { const t = k / 200; pts.push([0, 1].map(j => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * c[j] + t * t * b[j])); }
    } else pts = catmull([P[from], ...(wp || []), P[to]].map(proj), 24);
    const r = resample(pts, N), km0 = hav(P[from], P[to]) * (mode === 'flight' ? 1 : 1);
    const beats = d < 130 ? 2 : d < 520 ? 3 : 4;
    legs.push({ i, from, to, mode, pts: r.pts, len: r.len, d, beats, f0: f, f1: f + beats * BEAT, raw: mode === 'flight' ? km0 : r.len * Math.cos(P[to][1] * Math.PI / 180), cum });
    f += beats * BEAT; from = to;
  });
  // scale each stretch between legible counter readings so totals match the original video
  let s = 0, base = 0; legs.forEach((l, i) => {
    if (l.cum) { const sum = legs.slice(s, i + 1).reduce((q, x) => q + x.raw, 0), k = (l.cum - base) / sum; let c = base; for (let j = s; j <= i; j++) { legs[j].km0 = c; c += legs[j].raw * k; legs[j].km1 = c; } s = i + 1; base = l.cum; }
  });
}
export const END = legs.at(-1).f1, FRAMES = END + OUTRO;
export const legAt = f => { if (f < INTRO) return 0; if (f >= END) return legs.length - 1; let i = 0; while (f >= legs[i].f1) i++; return i; };
// flowing progress: never a dead stop, eases through each city
export const prog = t => 0.10 * t + 0.90 * smoother(t) ;
export function along(l, s) {
  const x = s * N, i = clamp(Math.floor(x), 0, N - 1), u = x - i, a = l.pts[i], b = l.pts[i + 1];
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];               // extrapolates past the ends (train coaches)
}
export const arcH = (l, s) => l.mode === 'flight' ? l.d * 0.075 * Math.pow(Math.max(0, Math.sin(Math.PI * clamp(s, 0, 1))), 0.8) : 0;
export const legS = (l, f) => prog(clamp((f - l.f0) / (l.f1 - l.f0), 0, 1));
export const kmAt = f => { if (f < INTRO) return 0; const l = legs[legAt(f)]; return lerp(l.km0, l.km1, f >= END ? 1 : legS(l, f)); };

// ---- camera: raw keys -> gaussian smoothing = one continuous move ----
function gauss(a, sig) {
  const r = Math.ceil(sig * 3), k = []; let s = 0; for (let i = -r; i <= r; i++) { const w = Math.exp(-i * i / (2 * sig * sig)); k.push(w); s += w; }
  const n = a.length, o = new Float64Array(n);
  for (let i = 0; i < n; i++) { let v = 0; for (let j = -r; j <= r; j++) v += k[j + r] * a[clamp(i + j, 0, n - 1)]; o[i] = v / s; } return o;
}
// zoom-out while travelling: [gain, evening-out]. Level 0 = first film, 1-5 = the same widening for every trip,
// 6 = dynamic: short trips stay close like level 0, long trips open up to the wide map of level 5, in between by distance
export const ZOOMS = [[1, 0], [1.25, .12], [1.45, .22], [1.7, .32], [2, .45], [2.2, .6], [2.2, .6]];
const ZL = +((globalThis.location ? new URLSearchParams(location.search).get('zoom') : globalThis.process?.env.ZOOM) ?? 6), [ZG, ZQ] = ZOOMS[ZL];
const wideK = l => ZL === 6 ? smooth(100, 500, l.d) : 1;                    // 0 = close, 1 = wide map
const cityK = i => { const a = wideK(legs[i]), b = wideK(legs[Math.min(i + 1, legs.length - 1)]); return Math.min(a, b) + .3 * Math.abs(a - b); };
const widen = (w, k) => w * (ZG * (1000 / w) ** ZQ) ** k;
const VS = [1, 1, 1, 1, .8, .7, .7][ZL];                                    // smaller vehicles in the widest views
const n1 = FRAMES + 2, raw = () => new Float64Array(n1);
const wl = l => l.d < 3 ? 7 : clamp(0.62 * l.d, 46, 980);
const wc = i => {                                                    // width at city after leg i
  const a = wl(legs[i]), b = wl(legs[Math.min(i + 1, legs.length - 1)]);
  return Math.min(a, b) < 10 ? 12 : clamp(0.55 * Math.sqrt(a * b), 44, 250);
};
export const cam = (() => {
  const X = raw(), Y = raw(), W = raw(), B = raw(), Pt = raw(), HX = raw(), HY = raw(), Vs = raw();
  const fin = proj([82.3, 14.9]);
  for (let f = 0; f < n1; f++) {
    const i = legAt(f), l = legs[i], t = clamp((f - l.f0) / (l.f1 - l.f0), 0, 1), s = f < INTRO ? 0 : prog(t), p = along(l, s);
    const q = along(l, clamp(s + 0.01, 0.01, 1)), q0 = along(l, clamp(s + 0.01, 0.01, 1) - 0.01), hd = Math.atan2(q[0] - q0[0], q[1] - q0[1]);
    X[f] = p[0]; Y[f] = p[1]; HX[f] = Math.sin(hd); HY[f] = Math.cos(hd);
    const w0 = i ? wc(i - 1) : 120, w1 = wc(i), wm = Math.max(wl(l), w0, w1 * 0.9), b = Math.sin(Math.PI * t) ** 1.2;
    const k = wideK(l), z0 = widen(w0, i ? cityK(i - 1) : k), z1 = widen(w1, cityK(i)), zm = Math.max(widen(wl(l), k), z0, z1 * 0.9);
    W[f] = Math.log(lerp(lerp(z0, z1, smoother(t)), zm, b)); Vs[f] = lerp(1, VS, lerp(lerp(i ? cityK(i - 1) : k, cityK(i), smoother(t)), k, b));
    const lat = 20 + p[1] / 105, north = smooth(23, 27.5, lat);
    Pt[f] = lerp(54, 47, smooth(150, 900, wm) * b) + 9 * north + (l.d < 130 ? 3 : 0);
    B[f] = 26 * Math.sin(hd) * (1 - 0.55 * north) + 5 * Math.sin(f / 190);
  }
  for (let f = END; f < n1; f++) { const u = smoother((f - END) / 190); X[f] = lerp(X[f], fin[0], u); Y[f] = lerp(Y[f], fin[1], u); W[f] = lerp(W[f], Math.log(3150), u) - 0.03 * smooth(150, 480, f - END); Pt[f] = lerp(Pt[f], 24, u); B[f] = lerp(B[f], -7 + 9 * (f - END) / OUTRO, u); }
  const o = { x: gauss(X, 9), y: gauss(Y, 9), w: gauss(W, ZL === 6 ? 18 : 13), b: gauss(B, 30), p: gauss(Pt, 26), hx: gauss(HX, 5), hy: gauss(HY, 5), v: gauss(Vs, 13) };
  // hook: dive from space on to Mangalore, blended into the smoothed path
  const c0 = proj([79.5, 21]);
  for (let f = 0; f < INTRO + 20; f++) {
    const u = f / (INTRO + 20), e = u < 0.5 ? 8 * u ** 4 : 1 - 8 * (1 - u) ** 4, z = lerp(0.06 * u, 1, e);
    const wS = Math.exp(lerp(Math.log(5200), o.w[f], z)), pan = Math.pow(e, 0.55);
    o.x[f] = lerp(c0[0], o.x[f], pan); o.y[f] = lerp(c0[1], o.y[f], pan); o.w[f] = Math.log(wS);
    o.b[f] = lerp(-34, o.b[f], smoother(u)); o.p[f] = lerp(33, o.p[f], smoother(u * 1.05));
  }
  const bb = gauss(o.b, 8), r = raw(); for (let f = 1; f < n1 - 1; f++) r[f] = clamp((bb[f + 1] - bb[f - 1]) * 3.2, -7, 7); o.roll = gauss(r, 10);
  return o;
})();
export function at(arr, f) { const i = clamp(Math.floor(f), 0, arr.length - 2); return lerp(arr[i], arr[i + 1], f - i); }

// ---- time of day over the journey ----
//            frame-fraction, sun azimuth(deg, 90=E 270=W), sun elevation, night
const T = [[0, 82, 13, 0], [0.10, 92, 24, 0], [0.24, 128, 41, 0], [0.40, 222, 42, 0], [0.52, 255, 27, 0], [0.62, 268, 13, 0.0], [0.70, 276, 6, 0.18], [0.765, 283, 2, 0.72], [0.82, 290, 24, 1], [1, 330, 34, 1]];
export function tod(f) {
  const u = clamp(f / FRAMES, 0, 1); let i = 0; while (i < T.length - 2 && u > T[i + 1][0]) i++;
  const k = smooth(T[i][0], T[i + 1][0], u), v = [1, 2, 3].map(j => lerp(T[i][j], T[i + 1][j], k));
  return { az: v[0], el: v[1], night: v[2], gold: 1 - smooth(9, 30, v[1]) };
}
export const NAME = { bus: 'BUS', train: 'TRAIN', flight: 'FLIGHT', ship: 'SHIP', car: 'CAR', bike: 'BIKE' };
export const PLACES = new Set([START, ...RAW.map(r => r[0])]).size;
