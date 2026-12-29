// Typography layers drawn on a 1080 x 1920 canvas: city names, HUD, vignette + arrival glints.
import * as J from './journey.js';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), out = t => 1 - (1 - cl(t)) ** 4, inn = t => cl(t) ** 3, lerp = (a, b, t) => a + (b - a) * t;
const SAFF = '#ff7a1f';
export const STATE = { Mangalore: 'KARNATAKA', Bengaluru: 'KARNATAKA', Chennai: 'TAMIL NADU', 'Port Blair': 'ANDAMAN ISLANDS', 'Havelock Island': 'ANDAMAN ISLANDS', 'Neil Island': 'ANDAMAN ISLANDS', 'Barren Island': 'ANDAMAN SEA', Delhi: 'THE CAPITAL', Patna: 'BIHAR', Mumbai: 'MAHARASHTRA', Gokarna: 'KARNATAKA', Murdeshwar: 'KARNATAKA', Lucknow: 'UTTAR PRADESH', Prayagraj: 'UTTAR PRADESH', Varanasi: 'UTTAR PRADESH', Hyderabad: 'TELANGANA', Thekkady: 'KERALA', Rohtas: 'BIHAR', Sasaram: 'BIHAR', Bhubaneswar: 'ODISHA', Lepakshi: 'ANDHRA PRADESH', Kodaikanal: 'TAMIL NADU', Pune: 'MAHARASHTRA', Mahabaleshwar: 'MAHARASHTRA', Aurangabad: 'MAHARASHTRA', Ellora: 'MAHARASHTRA', 'Ghrishneshwar Mandir': 'MAHARASHTRA', Ajanta: 'MAHARASHTRA' };
export const PRE = 34, POST = 26;                       // label clip = [arrival-34, arrival+26)
function font(c, w, px, st = 'condensed', ls = 0) { c.font = `${w} ${px}px Bahn`; c.fontStretch = st; c.letterSpacing = ls + 'px'; c.textBaseline = 'alphabetic'; c.fontKerning = 'normal'; }
function shadow(c, on, b = 26, a = .55) { c.shadowColor = on ? `rgba(3,8,18,${a})` : 'transparent'; c.shadowBlur = on ? b : 0; c.shadowOffsetY = on ? 4 : 0; }
function letters(c, txt, x, y, px, tIn, tOut, stag = 1.5) {     // each letter rises out of a clean mask line
  const n = txt.length; c.save(); c.beginPath(); c.rect(x - 60, y - px * 1.02, 1080, px * 1.30); c.clip(); shadow(c, true); let X = x;
  for (let i = 0; i < n; i++) {
    const a = out((tIn - i * stag) / 20), o = inn((tOut - i * stag * .5) / 11), ch = txt[i], w = c.measureText(ch).width;
    if (a > 0 && o < 1) { c.globalAlpha = Math.min(1, a * 1.6) * (1 - o); c.fillText(ch, X, y + (1 - a) * px * 1.05 - o * px * .75); } X += w;
  }
  c.restore(); return X - x;
}
const icons = {
  flight: c => { c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(3.4, -17, 3.4, -9); c.lineTo(3.4, -5); c.lineTo(19, 6); c.lineTo(19, 10); c.lineTo(3.4, 5); c.lineTo(2.6, 14); c.lineTo(7.5, 18); c.lineTo(7.5, 21); c.lineTo(0, 19); c.lineTo(-7.5, 21); c.lineTo(-7.5, 18); c.lineTo(-2.6, 14); c.lineTo(-3.4, 5); c.lineTo(-19, 10); c.lineTo(-19, 6); c.lineTo(-3.4, -5); c.lineTo(-3.4, -9); c.quadraticCurveTo(-3.4, -17, 0, -20); c.fill(); },
  bus: c => { c.beginPath(); c.roundRect(-19, -13, 38, 23, 5); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; for (const x of [-15, -4.5, 6]) { c.beginPath(); c.roundRect(x, -9, 8.5, 8, 1.5); c.fill(); } c.restore(); for (const x of [-10, 10]) { c.beginPath(); c.arc(x, 11, 4.4, 0, 7); c.fill(); } },
  train: c => { c.beginPath(); c.moveTo(-20, -11); c.lineTo(4, -11); c.quadraticCurveTo(16, -10, 20, 5); c.quadraticCurveTo(20, 9, 16, 9); c.lineTo(-20, 9); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; for (const x of [-16, -7]) { c.beginPath(); c.roundRect(x, -6.5, 6.5, 6.5, 1.2); c.fill(); } c.beginPath(); c.moveTo(3, -6.5); c.lineTo(8, -6); c.lineTo(13, 0); c.lineTo(3, 0); c.fill(); c.restore(); c.fillRect(-20, 12, 40, 2.6); },
  ship: c => { c.beginPath(); c.moveTo(-20, 3); c.lineTo(20, 3); c.lineTo(14, 14); c.lineTo(-14, 14); c.fill(); c.beginPath(); c.roundRect(-13, -6, 25, 7, 1.5); c.fill(); c.beginPath(); c.roundRect(-8, -13, 14, 5, 1.5); c.fill(); c.fillRect(-2, -19, 5, 5); },
  car: c => { c.beginPath(); c.moveTo(-20, 7); c.lineTo(-19, -1); c.lineTo(-11, -3); c.lineTo(-6, -11); c.lineTo(7, -11); c.lineTo(13, -3); c.lineTo(20, 0); c.lineTo(20, 7); c.fill(); for (const x of [-11, 11]) { c.beginPath(); c.arc(x, 8, 5, 0, 7); c.fill(); } },
  bike: c => { c.lineWidth = 3; for (const x of [-12, 12]) { c.beginPath(); c.arc(x, 6, 7, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(-12, 6); c.lineTo(-3, -4); c.lineTo(7, -4); c.lineTo(12, 6); c.moveTo(7, -4); c.lineTo(4, -12); c.lineTo(9, -12); c.stroke(); c.beginPath(); c.roundRect(-9, -8, 13, 5, 2.5); c.fill(); },
};
export function icon(c, m, x, y, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); icons[m](c); c.restore(); }
const iconCv = {}; function iconImg(m, colr) { const id = m + colr; if (!iconCv[id]) { const v = document.createElement('canvas'); v.width = v.height = 192; const g = v.getContext('2d'); g.fillStyle = g.strokeStyle = colr; icon(g, m, 96, 96, 3.6); iconCv[id] = v; } return iconCv[id]; }

export function drawLabels(c, f, s) {
  c.textAlign = 'left';
  // hook title
  if (f < 100) {
    const o = f - 74; c.fillStyle = '#fff';
    font(c, 700, 208, 'condensed', -2); letters(c, '45 JOURNEYS', 74, 1330, 208, f + 16, o, 1.1);
    font(c, 700, 208, 'condensed', -2); c.fillStyle = SAFF; letters(c, 'ONE INDIA', 74, 1530, 208, f + 4, o - 3, 1.1);
  }
  // starting city
  if (f >= 92 && f < J.INTRO + POST) city(c, J.START, f - J.INTRO, 'START', null, 28);
  for (const l of J.legs) if (f >= l.f1 - PRE && f < l.f1 + (l.i === 44 ? 60 : POST)) city(c, l.to, f - l.f1, null, l, PRE, l.i === 44 ? 34 : 0);
  // finale: every place, then the totals
  const e = f - J.END; if (e > 150) {
    const used = []; font(c, 600, 25, 'semi-condensed', .6); const seen = new Set([J.START, ...J.legs.map(l => l.to)]); let i = 0;
    for (const n of ['Delhi', 'Mumbai', 'Bengaluru', 'Chennai', 'Port Blair', 'Patna', 'Hyderabad', 'Bhubaneswar', 'Lucknow', 'Aurangabad', 'Pune', 'Kodaikanal', 'Gokarna', 'Mangalore', 'Varanasi', 'Barren Island', ...seen]) {
      if (!seen.has(n)) continue; seen.delete(n); const [x, y] = s.toScreen(n), w = c.measureText(n).width; if (x < 20 || x > 1060 || y > 1255) continue;
      const west = ['Mumbai', 'Pune', 'Gokarna', 'Mangalore', 'Murdeshwar', 'Mahabaleshwar', 'Aurangabad', 'Delhi', 'Lucknow'].includes(n), bx = west || x + 20 + w > 1050 ? x - 17 - w : x + 17, r = [bx - 4, y - 15, w + 8, 30];
      if (used.some(k => r[0] < k[0] + k[2] && r[0] + r[2] > k[0] && r[1] < k[1] + k[3] && r[1] + r[3] > k[1])) continue; used.push(r);
      const a = out((e - 155 - i * 4) / 20); i++; c.globalAlpha = a; c.fillStyle = '#fff'; shadow(c, true, 8, .95); c.fillText(n, bx + (1 - a) * (west ? 12 : -12), y + 9); shadow(c, false);
    } c.globalAlpha = 1;
  }
  if (e > 184) {
    const k = Math.round(21628 * out((e - 184) / 80)).toLocaleString('en-US'); font(c, 700, 226, 'condensed', -3); c.fillStyle = '#fff'; const a = out((e - 184) / 22);
    c.save(); c.globalAlpha = a; shadow(c, true, 34, .7); const w = c.measureText(k).width; c.fillText(k, 74, 1480 + (1 - a) * 60); font(c, 700, 84, 'condensed', 0); c.fillStyle = SAFF; c.fillText('KM', 74 + w + 22, 1480 + (1 - a) * 60); c.restore();
    [['45', 'JOURNEYS'], ['28', 'PLACES'], ['1', 'INDIA']].reduce((x, [n, t], i) => { const b = out((e - 214 - i * 15) / 24); c.save(); c.globalAlpha = b; shadow(c, true, 18, .7); c.fillStyle = SAFF; font(c, 700, 62, 'condensed'); const y = 1575 + (1 - b) * 30; c.fillText(n, x, y); const nw = c.measureText(n).width; c.fillStyle = '#fff'; font(c, 500, 40, 'condensed', 2); c.fillText(t, x + nw + 12, y); const tw = c.measureText(t).width; c.restore(); return x + nw + tw + 58; }, 76);
  }
}
function city(c, name, t, eyebrow, l, pre, hold = 0) {
  const txt = name.toUpperCase(); let px = 176; font(c, 700, px, 'condensed', -1); const w0 = c.measureText(txt).width; if (w0 > 925) { px = px * 925 / w0; font(c, 700, px, 'condensed', -1); }
  const y = 1462, tin = t + pre, tout = t - 11 - hold, stag = Math.min(1.5, 16 / txt.length), hit = t >= 0 ? Math.exp(-t / 9) : 0;
  c.fillStyle = '#fff'; c.save(); const k = 1 + .035 * hit; c.translate(78, y); c.scale(k, k); c.translate(-78, -y); const w = letters(c, txt, 76, y, px, tin, tout, stag); c.restore();
  const a = out((tin - 7) / 18) * (1 - inn(tout / 11)); if (a <= 0) return; c.save(); c.globalAlpha = a; shadow(c, true, 14, .6);
  // accent bar completes exactly on the beat of arrival
  const bar = J.smoother(cl((tin - 4) / (pre - 4))) * Math.min(w, 925); c.fillStyle = SAFF; c.fillRect(80, y + 27, bar * (1 - inn(tout / 11)), 7 + 5 * hit);
  const ex = 80, ey = y - px * .80 - 30; let tx = ex;
  if (l) { shadow(c, true, 14, .6); c.drawImage(iconImg(l.mode, SAFF), ex - 10, ey - 41, 58, 58); tx += 60; }
  c.fillStyle = '#fff'; font(c, 600, 36, 'condensed', 3); c.fillText(eyebrow ? eyebrow : `${String(l.i + 1).padStart(2, '0')} / 45`, tx, ey); tx += c.measureText(eyebrow || '00 / 45').width + 16;
  c.globalAlpha = a * .86; font(c, 400, 36, 'condensed', 3); c.fillText(STATE[name], tx, ey); c.restore();
}

export function drawHud(c, f, s) {
  const a = out((f - J.INTRO + 6) / 24) * (1 - inn((f - J.END - 40) / 24)); if (a <= 0) return; c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * -30);
  const y = 262, km = J.kmAt(f), px = 92; shadow(c, true, 18, .55); font(c, 700, px, 'condensed', 0); c.textAlign = 'center'; const dw = c.measureText('0').width + 1;
  // rolling odometer: a carry (…49 -> …50) rolls every digit that changes together, in the last part of the km
  let x = 80 + dw / 2; const dg = 5; c.save(); c.beginPath(); c.rect(40, y - px * .84, 700, px * 1.02); c.clip();
  for (let i = dg - 1; i >= 0; i--) {
    const p = 10 ** i, v = km / p; let d = Math.floor(v) % 10, fr = (i ? km % p >= p - 1 : d === 9) ? out(cl((km % 1 - .6) / .4)) : 0; if (km < p && i > 0) continue;
    c.fillStyle = '#fff'; c.fillText(d, x, y - fr * px); if (fr > 0) c.fillText((d + 1) % 10, x, y + (1 - fr) * px); x += dw; if (i === 3) { c.fillText(',', x - dw * .18, y); x += dw * .42; }
  } c.restore();
  c.textAlign = 'left'; c.fillStyle = SAFF; font(c, 700, 42, 'condensed', 1); c.fillText('KM', x - dw / 2 + 12, y);
  // leg icon + from > to progress
  const l = s.leg, X0 = 80, X1 = 1000, Y = y + 48; c.fillStyle = 'rgba(255,255,255,.34)'; c.beginPath(); c.roundRect(X0, Y, X1 - X0, 5, 2.5); c.fill();
  const pr = (f - J.INTRO) / (J.END - J.INTRO), xp = lerp(X0, X1, cl((l.i + s.s) / 45)); shadow(c, false); c.fillStyle = SAFF; c.beginPath(); c.roundRect(X0, Y, Math.max(5, xp - X0), 5, 2.5); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(xp, Y + 2.5, 9, 0, 7); c.fill(); c.fillStyle = SAFF; c.beginPath(); c.arc(xp, Y + 2.5, 5, 0, 7); c.fill();
  shadow(c, true, 14, .6); c.drawImage(iconImg(l.mode, '#fff'), X1 - 62, y - 66, 72, 72); c.textAlign = 'right'; c.fillStyle = '#fff'; font(c, 600, 40, 'condensed', 3); c.fillText(J.NAME[l.mode], X1 - 74, y - 15); c.restore();
}

export function drawFx(c, f, s) {
  // soft lens vignette, a little stronger at night
  const g = c.createRadialGradient(540, 930, 560, 540, 960, 1240), k = .40 + .14 * s.night; g.addColorStop(0, 'rgba(4,8,18,0)'); g.addColorStop(.55, `rgba(4,8,18,${k * .28})`); g.addColorStop(1, `rgba(4,8,18,${k})`); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
  const b = c.createLinearGradient(0, 1180, 0, 1920), t = c.createLinearGradient(0, 0, 0, 420), kk = .30 * (1 - .4 * s.night); b.addColorStop(0, 'rgba(4,8,18,0)'); b.addColorStop(.45, `rgba(4,8,18,${kk})`); b.addColorStop(1, `rgba(4,8,18,${kk * 1.2})`); c.fillStyle = b; c.fillRect(0, 1180, 1080, 740); t.addColorStop(0, `rgba(4,8,18,${kk * 1.2})`); t.addColorStop(1, 'rgba(4,8,18,0)'); c.fillStyle = t; c.fillRect(0, 0, 1080, 420);
}
