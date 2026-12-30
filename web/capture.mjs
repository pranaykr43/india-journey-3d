// node capture.mjs stills  <out.jpg> f1,f2,...  [scale] [sub] [layers]    contact sheet of composited frames
// node capture.mjs movie   <out.mp4> from to step [scale] [sub]            low-cost composited preview
// node capture.mjs layers  <outDir> from to layer1,layer2 [sub]            ProRes layer segments (cut at every city)
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process'; import puppeteer from 'puppeteer-core'; import { WebSocketServer } from 'ws'; import * as J from './journey.js'; import { FFMPEG as FF, CHROME as CH, FONT, DATA } from './env.mjs';
const [, , mode, out, ...a] = process.argv, root = import.meta.dirname, MT = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
let onFrame; const srv = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'); if (q.method === 'POST') { const b = []; for await (const c of q) b.push(c); try { await onFrame(u.searchParams.get('l'), +u.searchParams.get('f'), Buffer.concat(b)); r.end('ok'); } catch (e) { console.error(e); r.statusCode = 500; r.end(); } return; }
  let p = u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname), f = p === '/font.ttf' ? FONT : p.startsWith('/tex/') ? path.join(DATA, p) : path.join(root, path.normalize(p));
  fs.stat(f, (e, s) => { if (e || !s.isFile()) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', MT[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); });
}); await new Promise(k => srv.listen(0, '127.0.0.1', k));
// frames arrive over a WebSocket (HTTP POST of 8 MB took 0.6 s each): [u32 name length, u32 frame, name, .. u32 first row][rgba rows that are not empty]; in order per layer, layers in parallel, acknowledged once ffmpeg took them
new WebSocketServer({ server: srv, maxPayload: 1 << 28, perMessageDeflate: false }).on('connection', w => { const Q = {}; w.on('message', d => { const l = d.toString('latin1', 8, 8 + d.readUInt32LE(0)), f = d.readUInt32LE(4); Q[l] = (Q[l] || Promise.resolve()).then(() => { let b = d.subarray(32); if (b.length !== W * H * 4) { const z = Buffer.alloc(W * H * 4); b.copy(z, d.readUInt32LE(28) * W * 4); b = z; } return onFrame(l, f, b); }).then(() => w.send('ok'), e => { console.error(e); w.send('ERR ' + l + f); }); }); });
const t0 = Date.now(), num = (i, d) => a[i] === undefined ? d : +a[i];
const SC = mode === 'stills' ? num(1, .5) : mode === 'movie' ? num(3, .5) : 1, SUB = mode === 'stills' ? num(2, 2) : mode === 'movie' ? num(4, 1) : num(3, 4), W = Math.round(1080 * SC), H = Math.round(1920 * SC);
const br = await puppeteer.launch({ executablePath: CH, headless: 'shell', args: [...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--disable-background-timer-throttling'], protocolTimeout: 600000 });
const pg = await br.newPage(); let err = 0; pg.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) { if (err++ < 6) console.log('PAGE', m.text().slice(0, 900)); } }); pg.on('pageerror', e => { err++; console.log('PAGEERR', String(e.stack || e).slice(0, 600)); });
await pg.goto(`http://127.0.0.1:${srv.address().port}/?scale=${SC}&sub=${SUB}&zoom=${process.env.ZOOM || 6}`); await pg.waitForFunction('window.ready===true', { timeout: 90000 }).catch(e => { console.log('not ready', err); process.exit(1); });
console.log('gpu', await pg.evaluate('gpu'), 'load', ((Date.now() - t0) / 1000).toFixed(1) + 's');
const enc = (args) => { const p = spawn(FF, ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, ...args], { stdio: ['pipe', 'inherit', 'inherit'] }); p.done = new Promise((k, j) => p.on('close', c => c !== 0 ? j(new Error('ffmpeg ' + c)) : k())); return p; }, put = (p, b) => new Promise((k, j) => p.stdin.write(b, e => e ? j(e) : k()));
const T = Date.now(); let n = 0;
if (mode === 'bench') {
  onFrame = async () => {}; if (process.env.SEQ) { const g = await pg.evaluate(async () => { const o = {}; const t0 = performance.now(); for (let f = 480; f < 500; f++) for (const l of ['earth', 'route', 'clouds', 'vehicle', 'fx', 'hud']) { let t = performance.now(); const b = ['fx', 'hud'].includes(l) ? bench.flat(l, f) : await bench.layer(l, f, 4); o[l] = (o[l] || 0) + performance.now() - t; t = performance.now(); await bench.post(l, f, b); o.post = (o.post || 0) + performance.now() - t; } o.total = performance.now() - t0; for (const k in o) o[k] = Math.round(o[k] / 20); o.subs = [480, 485, 490, 495, 510, 530].map(f => bench.subs(f, 4)).join(); return JSON.stringify(o); }); console.log('ms per frame', g); }
  else console.log(await pg.evaluate(async (fr) => { const r = [], T = async (n, g) => { const t = performance.now(); const v = await g(); r.push(n + ' ' + (performance.now() - t).toFixed(0)); return v; };
    for (const f of fr) { r.push('| f' + f); let b; for (const l of ['earth', 'route', 'clouds', 'vehicle']) b = await T(l, () => bench.layer(l, f, 4)); for (const l of ['fx', 'labels', 'hud']) await T(l, async () => bench.flat(l, f)); await T('post', () => bench.post('x', f, b)); } return r.join(' '); }, a[0].split(',').map(Number)));
} else if (mode === 'stills') {
  const fs_ = a[0].split(',').map(Number), cols = Math.min(fs_.length, fs_.length > 8 ? 8 : fs_.length > 5 ? Math.ceil(fs_.length / 2) : fs_.length), L = a[3]?.split(','); const p = enc(['-r', '1', '-i', '-', '-vf', `tile=${cols}x${Math.ceil(fs_.length / cols)}:padding=6`, '-frames:v', '1', '-q:v', '3', out]); onFrame = (l, f, b) => put(p, b);
  for (const f of fs_) { await pg.evaluate((f, s, L) => renderComp(f, s, L || undefined), f, SUB, L); n++; } await pg.evaluate('flush()'); p.stdin.end(); await p.done;
} else if (mode === 'movie') {
  const [f0, f1, st] = [num(0), num(1), num(2)], p = enc(['-r', String(60 / st), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', out]); onFrame = (l, f, b) => put(p, b);
  for (let f = f0; f < f1; f += st) { await pg.evaluate((f, s) => renderComp(f, s), f, SUB); n++; } await pg.evaluate('flush()'); p.stdin.end(); await p.done;
} else {
  const [f0, f1] = [num(0), num(1)], LY = a[2].split(','), S = [['00_Space_Dive', 0, J.INTRO], ...J.legs.map(l => [`${String(l.i + 1).padStart(2, '0')}_${l.from}_to_${l.to}`.replace(/ /g, '') + `_${J.NAME[l.mode]}`, l.f0, l.f1]), ['46_Finale', J.END, J.FRAMES]], open = {}, nm = x => x.replace(/ /g, '');
  // city names get one clip each (60 frames around the arrival), so every title can be moved or switched off by itself
  const SL = [['00_Title_and_Mangalore', 0, 146], ...J.legs.map(l => [`${String(l.i + 1).padStart(2, '0')}_${nm(l.to)}`, l.f1 - 34, l.f1 + (l.i === 44 ? 60 : 26)]), ['46_Finale_Totals', J.END + 150, J.FRAMES]], seg = (l, f) => (l === 'labels' ? SL : S).find(s => f >= s[1] && f < s[2]);
  if (process.env.LIST) { fs.writeFileSync(out, JSON.stringify({ S, SL })); await br.close(); process.exit(0); }
  onFrame = async (l, f, b) => {
    const s = seg(l, f); if (f === s[1]) {
      const file = path.join(out, l, `${l.toUpperCase()}_${s[0]}.mov`); fs.mkdirSync(path.dirname(file), { recursive: true }); const op = l === 'earth';
      open[l] = enc(['-r', '60', '-i', '-', '-vf', `scale=out_color_matrix=bt709:out_range=tv,format=${op ? 'yuv422p10le' : 'yuva444p10le'}`, '-c:v', 'prores_ks', '-profile:v', op ? '3' : '4444', ...(op ? ['-qscale:v', '7'] : ['-alpha_bits', '16', '-qscale:v', l === 'fx' ? '16' : l === 'clouds' ? '12' : '9']), '-vendor', 'apl0', '-threads', '4', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+write_colr', file + '.part.mov']); open[l].file = file;
    }
    await put(open[l], b); if (f === s[2] - 1) { const p = open[l]; p.stdin.end(); await p.done; fs.renameSync(p.file + '.part.mov', p.file); }
  };
  const done = new Set(); for (const l of LY) for (const s of (l === 'labels' ? SL : S)) if (fs.existsSync(path.join(out, l, `${l.toUpperCase()}_${s[0]}.mov`))) done.add(l + s[0]);   // resume: finished clips are kept
  for (let f = f0; f < f1; f++) { await pg.evaluate((f, L, s) => renderFrame(f, L, s), f, LY.filter(l => { const s = seg(l, f); return s && s[1] >= f0 && !done.has(l + s[0]); }), SUB); if (++n % 120 === 0) console.log(f, (n / ((Date.now() - T) / 1000)).toFixed(1) + ' fps'); }
  await pg.evaluate('flush()');
}
const se = await pg.evaluate('window.shaderErr||""'); if (se) console.log('SHADERERR', se.slice(0, 1200));
console.log(mode, n, 'frames', ((Date.now() - T) / 1000).toFixed(1) + 's', 'errors', err); await br.close(); srv.close(); process.exit(err ? 1 : 0);
