// Misst die mittlere Stimmlage (Grundfrequenz) einer Sprachaufnahme. Aufruf: node pitch.mjs datei [von bis] …
import { spawnSync } from 'node:child_process';
export function pitch(file, from = 0, to = 1e9) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  const x = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length >> 2), SR = 16000, W = 640, H = 160, f0 = [];
  for (let s = Math.round(from * SR); s + W + 270 < Math.min(x.length, to * SR); s += H) {
    let e = 0; for (let i = 0; i < W; i++) e += x[s + i] * x[s + i];
    if (e / W < 1e-4) continue;
    let best = 0, lag = 0;
    for (let l = 46; l <= 267; l++) { let c = 0, n = 0; for (let i = 0; i < W; i++) { c += x[s + i] * x[s + i + l]; n += x[s + i + l] * x[s + i + l]; } const v = c / Math.sqrt(e * n + 1e-12); if (v > best) { best = v; lag = l; } }
    if (best > 0.6) f0.push(SR / lag);
  }
  f0.sort((a, b) => a - b);
  return { median: f0[f0.length >> 1], p20: f0[Math.floor(f0.length * 0.2)], p80: f0[Math.floor(f0.length * 0.8)], n: f0.length };
}
if (process.argv[1].endsWith('pitch.mjs')) for (const f of process.argv.slice(2)) { const p = pitch(f); console.log(f, 'Median', p.median.toFixed(0), 'Hz, Spanne', p.p20.toFixed(0), '–', p.p80.toFixed(0)); }
