// Writes data/timing.json (used by make_audio.py) and data/segments.json (used by assemble.py)
import fs from 'fs'; import path from 'path'; import * as J from './journey.js'; import { DATA } from './env.mjs';
const nm = x => x.replace(/ /g, ''), nn = i => String(i + 1).padStart(2, '0'), last = J.legs.length - 1; fs.mkdirSync(DATA, { recursive: true });
fs.writeFileSync(path.join(DATA, 'timing.json'), JSON.stringify({ fps: 60, frames: J.FRAMES, intro: J.INTRO, end: J.END, legs: J.legs.map(l => ({ i: l.i, from: l.from, to: l.to, mode: l.mode, name: J.NAME[l.mode], f0: l.f0, f1: l.f1, d: l.d })) }));
fs.writeFileSync(path.join(DATA, 'segments.json'), JSON.stringify({
  S: [['00_Space_Dive', 0, J.INTRO], ...J.legs.map(l => [`${nn(l.i)}_${nm(l.from)}_to_${nm(l.to)}_${J.NAME[l.mode]}`, l.f0, l.f1]), ['46_Finale', J.END, J.FRAMES]],
  SL: [['00_Title_and_Mangalore', 0, 146], ...J.legs.map(l => [`${nn(l.i)}_${nm(l.to)}`, l.f1 - 34, l.f1 + (l.i === last ? 60 : 26)]), ['46_Finale_Totals', J.END + 150, J.FRAMES]] }));
console.log('legs', J.legs.length, 'frames', J.FRAMES, 'seconds', J.FRAMES / J.FPS);
