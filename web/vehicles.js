// Original procedural vehicles. Local axes: +Y forward, +Z up, body length about 1.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const M = (c, r = .35, m = 0, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, clearcoat: r < .5 ? .7 : 0, clearcoatRoughness: .18, ...o });
const white = M('#f6f4ee', .32), saff = M('#ff6a13', .30), navy = M('#12213f', .32), red = M('#d3161f', .26), steel = M('#a9b1ba', .3, .85),
  dark = M('#15181d', .6), glass = M('#0d1a28', .08, .1), tyre = M('#17181a', .85), rim = M('#c7ccd2', .3, .9), cream = M('#efe3c8', .5), wood = M('#9a6a3c', .6), blue = M('#1767c7', .3), aqua = M('#37c3d6', .15);
export const lamp = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffe2a8', emissiveIntensity: 1 });
export const tail = new THREE.MeshStandardMaterial({ color: '#7a0b0b', emissive: '#ff1c12', emissiveIntensity: 1 });
export const cabin = new THREE.MeshStandardMaterial({ color: '#0d1a28', roughness: .12, emissive: '#ffc77a', emissiveIntensity: 0 });
export const navR = new THREE.MeshBasicMaterial({ color: '#ff3020' }), navG = new THREE.MeshBasicMaterial({ color: '#30ff70' }), strobe = new THREE.MeshBasicMaterial({ color: '#ffffff' });

const add = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
const box = (w, l, h, r = .03) => new RoundedBoxGeometry(w, l, h, 5, Math.min(r, w / 2.01, l / 2.01, h / 2.01));
const cyl = (r, h, r2 = r, s = 28) => new THREE.CylinderGeometry(r2, r, h, s);
function wheel(g, x, y, r, w) { const a = add(g, cyl(r, w), tyre, x, y, r, 0, 0, Math.PI / 2); add(g, cyl(r * .6, w * 1.06), rim, x, y, r, 0, 0, Math.PI / 2); return a; }
// side profile (y,z) extruded across x with a soft bevel
function profile(pts, width, bevel = .02) {
  const s = new THREE.Shape(); pts.forEach((p, i) => i ? (p.length === 4 ? s.quadraticCurveTo(p[0], p[1], p[2], p[3]) : s.lineTo(p[0], p[1])) : s.moveTo(p[0], p[1])); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 });
  g.translate(0, 0, -(width - 2 * bevel) / 2); g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); return g;
}
function plan(pts, h, bevel = .01) {                                       // top view (x,y) extruded up
  const s = new THREE.Shape(); pts.forEach((p, i) => i ? (p.length === 4 ? s.quadraticCurveTo(p[0], p[1], p[2], p[3]) : s.lineTo(p[0], p[1])) : s.moveTo(p[0], p[1])); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 });
}

function bus() {
  const g = new THREE.Group();
  add(g, box(.32, 1.0, .30, .055), white, 0, 0, .235); add(g, box(.326, 1.004, .085, .03), saff, 0, 0, .135); add(g, box(.328, .97, .022, .008), navy, 0, 0, .192);
  add(g, box(.330, .86, .105, .02), cabin, 0, -.03, .285); add(g, box(.27, .02, .17, .02), glass, 0, .497, .275); add(g, box(.25, .02, .10, .02), glass, 0, -.497, .30);
  for (let i = -3; i <= 3; i++) add(g, box(.334, .014, .11, .004), white, 0, i * .125 - .03, .285);
  add(g, box(.20, .30, .045, .02), steel, 0, -.12, .40); add(g, box(.16, .16, .03, .012), cream, 0, .24, .395);
  for (const x of [-.145, .145]) for (const y of [.31, -.24, -.36]) wheel(g, x, y, .066, .05);
  for (const x of [-.11, .11]) { add(g, box(.05, .015, .03, .008), lamp, x, .502, .135); add(g, box(.05, .015, .03, .008), tail, x, -.503, .15); }
  return g;
}
function loco() {
  const g = new THREE.Group();
  add(g, profile([[-.5, .06], [.36, .06], [.52, .08, .50, .15], [.44, .25, .27, .355], [.22, .375, .14, .375], [-.5, .375]], .27, .03), white);
  add(g, profile([[-.5, .055], [.37, .055], [.525, .075, .505, .15], [.49, .175, .47, .185], [-.5, .185]], .276, .02), saff);
  add(g, profile([[.235, .372], [.455, .222], [.462, .235], [.262, .392]], .20, .008), glass); add(g, box(.283, .60, .075, .015), cabin, 0, -.16, .275);
  add(g, box(.18, .34, .03, .012), steel, 0, -.18, .39); add(g, box(.22, .8, .06, .02), dark, 0, -.05, .045);
  for (const x of [-.09, .09]) add(g, box(.05, .03, .022, .008), lamp, x, .488, .165); return g;
}
function coach() {
  const g = new THREE.Group();
  add(g, box(.27, .97, .315, .05), white, 0, 0, .218); add(g, box(.275, .972, .10, .03), saff, 0, 0, .125); add(g, box(.283, .86, .08, .015), cabin, 0, 0, .27);
  for (let i = -3; i <= 3; i++) add(g, box(.287, .018, .085, .004), white, 0, i * .13, .27);
  add(g, box(.17, .5, .03, .012), steel, 0, 0, .385); add(g, box(.22, .8, .06, .02), dark, 0, 0, .045); add(g, box(.15, .10, .2, .02), dark, 0, -.52, .2); return g;
}
function plane() {
  const g = new THREE.Group(), pts = [[0, -.52], [.012, -.50], [.030, -.40], [.052, -.24], [.060, -.08], [.060, .28], [.055, .38], [.042, .45], [.022, .492], [0, .505]].map(p => new THREE.Vector2(...p));
  add(g, new THREE.LatheGeometry(pts, 40), white, 0, 0, 0);
  const wing = s => plan([[0, .13], [s * .10, .10], [s * .50, -.115], [s * .515, -.15, s * .50, -.165], [s * .20, -.065], [0, -.07]], .010, .006);
  for (const s of [-1, 1]) {
    const w = add(g, wing(s), white, 0, .02, -.025); w.rotation.y = -s * .085;
    add(g, box(.008, .06, .07, .004), saff, s * .508, -.13, .045, 0, s * .25, 0);
    add(g, plan([[0, -.36], [s * .17, -.455], [s * .175, -.49], [0, -.455]], .007, .004), white, 0, 0, .02);
    const e = add(g, cyl(.030, .13, .034), navy, s * .185, .085, -.062); add(g, cyl(.026, .02, .027), steel, s * .185, .152, -.062); add(g, cyl(.012, .05, .022), steel, s * .185, .0, -.062);
    add(g, box(.012, .09, .035, .004), white, s * .185, .06, -.032);
    add(g, box(.004, .66, .014, .002), cabin, s * .0605, .06, .012);
    add(g, new THREE.SphereGeometry(.009, 10, 8), s < 0 ? navR : navG, s * .512, -.135, .0);
  }
  add(g, profile([[-.34, .04], [-.43, .21], [-.445, .222, -.475, .222], [-.505, .215], [-.475, .02]], .016, .006), saff);
  add(g, box(.055, .035, .022, .010), glass, 0, .437, .030, -.5); add(g, new THREE.SphereGeometry(.009, 10, 8), strobe, 0, -.1, .066);
  for (const [y, m] of [[-.265, saff], [-.295, navy]]) add(g, new THREE.TorusGeometry(.0495, .0075, 8, 32), m, 0, y, 0, Math.PI / 2);
  return g;
}
function ship() {
  const g = new THREE.Group(), H = (k, l) => [[-k, -.46], [-k, .14], [-k, .36, 0, l], [k, .36, k, .14], [k, -.46], [k * .8, -.50, 0, -.50], [-k * .8, -.50, -k, -.46]];
  add(g, plan(H(.112, .50), .075, .018), navy, 0, 0, .0); add(g, plan(H(.125, .52), .018, .006), saff, 0, 0, .083); add(g, plan(H(.120, .51), .012, .004), wood, 0, 0, .107);
  [[.19, .70, .045, .118], [.175, .60, .042, .163], [.155, .50, .040, .205], [.125, .36, .036, .245]].forEach(([w, l, h, z], i) => { add(g, box(w, l, h, .018), white, 0, -.05 - i * .02, z + h / 2); add(g, box(w + .004, l * .92, h * .42, .006), cabin, 0, -.05 - i * .02, z + h * .55); });
  add(g, box(.17, .07, .035, .01), glass, 0, .185, .262); add(g, box(.075, .13, .008, .003), aqua, 0, -.27, .249);
  for (const y of [.02, -.13]) { add(g, cyl(.034, .10, .028), saff, 0, y, .325, Math.PI / 2 - .18); add(g, cyl(.0355, .022, .0335), navy, 0, y - .006, .350, Math.PI / 2 - .18); }
  add(g, cyl(.005, .12), steel, 0, .17, .33, Math.PI / 2); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(g, box(.022, .07, .022, .009), saff, s * .108, -.26 + i * .11, .14);
  add(g, new THREE.SphereGeometry(.010, 10, 8), lamp, 0, .17, .395);
  // white wake
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512; const c = cv.getContext('2d'), im = c.createImageData(128, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 128; x++) { const v = y / 511, u = (x - 63.5) / 63.5, k = .16 + .80 * v, e = Math.exp(-(((Math.abs(u) - k) / .085) ** 2)), m = Math.exp(-((u / (.16 + .25 * v)) ** 2)) * .75; const a = Math.min(1, (e * .85 + m) * (1 - v) ** 1.5 * (.75 + .25 * Math.sin(y * .5 + x * .35))); im.data.set([255, 255, 255, a * 235], (y * 128 + x) * 4); }
  c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv);
  const w = new THREE.Mesh(new THREE.PlaneGeometry(.75, 1.7), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); w.position.set(0, -1.02, .004); w.name = 'wake'; g.add(w);
  return g;
}
function car() {
  const g = new THREE.Group();
  add(g, profile([[-.47, .10], [.46, .10], [.50, .12, .495, .20], [.49, .255, .40, .275], [.20, .305], [-.46, .315], [-.50, .30, -.495, .20], [-.495, .11, -.47, .10]], .42, .035), red);
  add(g, profile([[-.44, .30], [.20, .295], [.06, .435, -.02, .445], [-.34, .450], [-.41, .445, -.44, .38]], .36, .035), glass);
  add(g, profile([[-.36, .435], [.02, .43], [-.02, .462, -.06, .463], [-.32, .466]], .33, .02), red);
  for (const x of [-.185, .185]) { for (const y of [.30, -.30]) wheel(g, x, y, .092, .07); add(g, box(.09, .02, .038, .012), lamp, x * .8, .497, .215); add(g, box(.08, .02, .035, .012), tail, x * .8, -.497, .235); add(g, box(.03, .05, .03, .012), red, x * 1.23, .15, .33); add(g, box(.014, .56, .014, .005), steel, x * .82, -.17, .475); }
  add(g, box(.24, .02, .05, .01), dark, 0, .497, .165); return g;
}
function bike() {
  const g = new THREE.Group(), tube = (a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = add(g, cyl(r, d.length(), r, 14), m); q.position.copy(A).addScaledVector(d, .5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  for (const y of [.33, -.33]) { add(g, new THREE.TorusGeometry(.135, .040, 14, 40), tyre, 0, y, .175, 0, Math.PI / 2); add(g, cyl(.10, .018), rim, 0, y, .175, 0, 0, Math.PI / 2); add(g, box(.075, .22, .012, .005), red, 0, y - .01, .362); }
  for (const s of [-1, 1]) { tube([s * .055, .33, .175], [s * .05, .20, .52], .016, steel); tube([s * .05, -.33, .175], [s * .05, -.08, .22], .014, dark); tube([s * .10, .02, .16], [s * .075, -.52, .20], .024, steel); }
  add(g, box(.15, .24, .17, .04), steel, 0, .0, .22); add(g, box(.16, .28, .14, .065), red, 0, .10, .435, .12); add(g, box(.15, .36, .07, .03), dark, 0, -.20, .425); tube([-.19, .16, .56], [.19, .16, .56], .014, dark);
  add(g, new THREE.SphereGeometry(.052, 20, 14), dark, 0, .255, .50); add(g, cyl(.040, .02), lamp, 0, .302, .50); add(g, box(.07, .015, .03, .006), tail, 0, -.40, .43);
  // rider
  add(g, box(.21, .15, .30, .07), navy, 0, -.12, .62, -.18); add(g, new THREE.SphereGeometry(.088, 28, 20), saff, 0, -.06, .86); add(g, new THREE.SphereGeometry(.080, 24, 16), glass, 0, -.036, .853);
  for (const s of [-1, 1]) { tube([s * .10, -.10, .72], [s * .18, .14, .575], .030, navy); tube([s * .07, -.14, .48], [s * .13, .07, .40], .042, dark); tube([s * .13, .07, .40], [s * .115, -.03, .17], .034, dark); }
  add(g, box(.18, .10, .22, .035), wood, 0, -.27, .62); return g;
}
export function build() {
  const v = { bus: [bus()], flight: [plane()], ship: [ship()], car: [car()], bike: [bike()], train: [loco(), coach(), coach(), coach()] };
  const size = { bus: .20, flight: .29, ship: .26, car: .175, bike: .17, train: .140 };
  // warm headlight pool on the road
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), im = c.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v2 = 1 - y / 127, u = (x - 63.5) / 63.5, w = .10 + .85 * v2; im.data.set([255, 214, 140, 255 * Math.exp(-((u / w) ** 2) * 2.6) * (1 - v2) ** 1.6 * Math.min(1, v2 * 12)], (y * 128 + x) * 4); }
  c.putImageData(im, 0, 0); const beam = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, opacity: 0 });
  for (const k of ['bus', 'car', 'bike', 'train']) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), beam); m.position.set(0, 1.25, .006); m.name = 'beam'; v[k][0].add(m); }
  return { v, size, beam };
}
