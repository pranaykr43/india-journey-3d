// Where the external tools live. Override any of these with environment variables.
//   FFMPEG_PATH   ffmpeg executable            (default: ffmpeg on PATH)
//   CHROME_PATH   Chrome or chrome-headless-shell (default: the usual install folders)
//   FONT_PATH     a .ttf used for all titles    (default: Bahnschrift on Windows, else a common system font)
//   DATA_DIR      folder with the built textures (default: ../data)
import fs from 'fs'; import path from 'path';
const E = process.env, first = a => a.find(p => p && fs.existsSync(p)), need = (v, n) => { if (!v) { console.error(`Set ${n} (see web/env.mjs)`); process.exit(1); } return v; };
export const FFMPEG = E.FFMPEG_PATH || 'ffmpeg';
export const CHROME = need(E.CHROME_PATH || first([
  `${E.PROGRAMFILES}/Google/Chrome/Application/chrome.exe`, `${E['PROGRAMFILES(X86)']}/Google/Chrome/Application/chrome.exe`, `${E.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']), 'CHROME_PATH');
export const FONT = need(E.FONT_PATH || first(['C:/Windows/Fonts/bahnschrift.ttf', '/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf']), 'FONT_PATH');
export const DATA = path.resolve(E.DATA_DIR || path.join(import.meta.dirname, '../data'));
