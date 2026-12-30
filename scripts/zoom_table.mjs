// width of the view (km) in the middle of every trip, and how fast the camera zooms: ZOOM=6 node zoom_table.mjs
import * as J from '../web/journey.js'; const w = J.cam.w, at = f => Math.round(Math.exp(w[Math.round(f)]));
console.log(J.legs.map(l => `${l.to.slice(0, 9)} ${l.mode} ${Math.round(l.d)}km:${at((l.f0 + l.f1) / 2)}>${at(l.f1)}`).join(' | '));
let v = [0, 0], a = [0, 0]; for (let f = 150; f < 4180; f++) { const d = Math.abs(w[f + 1] - w[f]), e = Math.abs(w[f + 1] - 2 * w[f] + w[f - 1]); if (d > v[0]) v = [d, f]; if (e > a[0]) a = [e, f]; }
console.log('fastest zoom', (v[0] * 100).toFixed(1) + '%/frame at', v[1], ' sharpest change', (a[0] * 1000).toFixed(2), 'at', a[1]);
