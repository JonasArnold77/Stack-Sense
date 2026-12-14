// Erzeugt die Musik zum Clip selbst (keine fremden Aufnahmen, keine Lizenzfragen):
// ruhig, C-Dur, Takte von 2,5 s auf die Schnitte des Videos abgestimmt. Aufruf: node music.mjs → music.wav
import { writeFileSync } from 'node:fs';

const SR = 44100, DUR = 104.8, N = Math.round(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N), S = new Float32Array(N); // links, rechts, Hall-Anteil
const BEAT = 60 / 96, BAR = 4 * BEAT, T0 = 0.1;
const bar = (b, beat = 0) => T0 + b * BAR + beat * BEAT;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

function put(i, v, pan, send) {
  if (i < 0 || i >= N) return;
  L[i] += v * Math.min(1, 1 - pan); R[i] += v * Math.min(1, 1 + pan); S[i] += v * send;
}

// Gezupfte Saite (Karplus-Strong) – für Pizzicato und Arpeggien
function pluck(t, m, dur, amp, pan = 0, bright = 0.5, send = 0.25, damp = 0.996) {
  const n = Math.max(2, Math.round(SR / hz(m) - 0.5)), buf = new Float32Array(n);
  let p = 0;
  for (let i = 0; i < n; i++) { p += bright * (rnd() - p); buf[i] = p; }
  let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(buf[i]));
  for (let i = 0; i < n; i++) buf[i] /= mx || 1;
  const start = Math.round(t * SR), len = Math.round(dur * SR), rel = 0.03 * SR;
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const cur = buf[idx], nxt = buf[(idx + 1) % n];
    buf[idx] = (cur + nxt) * 0.5 * damp; idx = (idx + 1) % n;
    put(start + i, cur * amp * Math.min(1, (len - i) / rel), pan, send);
  }
}
// Weiches E-Piano (FM) – für die Melodie
function keys(t, m, dur, amp, pan = 0, send = 0.3) {
  const f = hz(m), start = Math.round(t * SR), len = Math.round((dur + 0.6) * SR);
  for (let i = 0; i < len; i++) {
    const x = i / SR, rel = x > dur ? Math.exp(-(x - dur) * 7) : 1;
    const env = Math.min(1, x / 0.006) * Math.exp(-x * 1.7) * rel;
    const v = Math.sin(2 * Math.PI * f * x + 1.4 * Math.exp(-x * 5) * Math.sin(2 * Math.PI * f * x)) +
      0.25 * Math.exp(-x * 9) * Math.sin(2 * Math.PI * f * 4 * x);
    put(start + i, v * env * amp, pan, send);
  }
}
// Fläche
function pad(t, notes, dur, amp) {
  const start = Math.round(t * SR), len = Math.round((dur + 1.2) * SR);
  for (const m of notes) {
    const f = hz(m);
    for (const [det, pan] of [[-0.004, -0.5], [0.004, 0.5]]) {
      const ff = f * (1 + det);
      for (let i = 0; i < len; i++) {
        const x = i / SR, env = Math.min(1, x / 0.6) * (x > dur ? Math.max(0, 1 - (x - dur) / 1.2) : 1);
        const w = 2 * Math.PI * ff * x;
        const v = Math.sin(w) + 0.45 * Math.sin(2 * w) + 0.22 * Math.sin(3 * w) + 0.1 * Math.sin(4 * w);
        put(start + i, v * env * amp * (0.85 + 0.15 * Math.sin(x * 1.3 + m)), pan, 0.35);
      }
    }
  }
}
function bass(t, m, dur, amp) {
  const f = hz(m), start = Math.round(t * SR), len = Math.round(dur * SR);
  for (let i = 0; i < len; i++) {
    const x = i / SR, env = Math.min(1, x / 0.01) * Math.min(1, (dur - x) / 0.06) * (0.6 + 0.4 * Math.exp(-x * 4));
    put(start + i, (Math.sin(2 * Math.PI * f * x) + 0.3 * Math.sin(4 * Math.PI * f * x)) * env * amp * 0.6, 0, 0.02);
  }
}
function kick(t, amp = 0.55) {
  const start = Math.round(t * SR), len = Math.round(0.35 * SR); let ph = 0;
  for (let i = 0; i < len; i++) {
    const x = i / SR; ph += 2 * Math.PI * (46 + 95 * Math.exp(-x * 32)) / SR;
    put(start + i, Math.sin(ph) * Math.exp(-x * 10) * amp * 0.7, 0, 0.02);
  }
}
function hat(t, amp = 0.05, pan = 0.2, decay = 90) {
  const start = Math.round(t * SR), len = Math.round(0.08 * SR); let prev = 0;
  for (let i = 0; i < len; i++) { const n = rnd(), v = n - prev; prev = n; put(start + i, v * Math.exp(-i / SR * decay) * amp, pan, 0.1); }
}
function clap(t, amp = 0.12) {
  const start = Math.round(t * SR), len = Math.round(0.22 * SR); let lp = 0, prev = 0;
  for (let i = 0; i < len; i++) {
    const x = i / SR, n = rnd(); lp += 0.35 * (n - lp); const v = lp - prev * 0.7; prev = lp;
    const env = (x < 0.03 ? 0.6 + 0.4 * Math.abs(Math.sin(x * 330)) : 1) * Math.exp(-x * 26);
    put(start + i, v * env * amp, 0, 0.35);
  }
}
// Anschwellen (Rauschen) bis zum Zeitpunkt t1, dann Einsatz
function riser(t0, t1, amp) {
  const start = Math.round(t0 * SR), len = Math.round((t1 - t0) * SR); let lp = 0, prev = 0;
  for (let i = 0; i < len; i++) {
    const p = i / len, n = rnd(); lp += (0.02 + 0.5 * p * p) * (n - lp); const v = lp - prev * 0.5; prev = lp;
    put(start + i, v * p * p * amp, Math.sin(p * 9) * 0.3, 0.3);
  }
}
function impact(t, amp) {
  const start = Math.round(t * SR), len = Math.round(1.6 * SR); let ph = 0, lp = 0;
  for (let i = 0; i < len; i++) {
    const x = i / SR; ph += 2 * Math.PI * (48 + 40 * Math.exp(-x * 14)) / SR; lp += 0.25 * (rnd() - lp);
    put(start + i, (Math.sin(ph) * Math.exp(-x * 3.2) + lp * 0.5 * Math.exp(-x * 5)) * amp * 0.7, 0, 0.4);
  }
}

// ------------------------------------------------------------ Harmonien
const CH = {
  Am: [45, 52, 57, 60, 64], F: [41, 53, 57, 60, 65], Dm: [38, 50, 53, 57, 62], E: [40, 52, 56, 59, 64],
  Gs: [43, 55, 60, 62, 67], C: [36, 55, 60, 64, 67], G: [43, 55, 59, 62, 67], Em: [40, 52, 55, 59, 64],
};
const pads = (b, name, amp, bars = 1) => pad(bar(b), CH[name].slice(1), BAR * bars - 0.1, amp);
const arp = (b, name, amp, o = {}) => {
  const c = CH[name], pat = o.pat || [1, 2, 3, 2, 4, 2, 3, 2];
  pat.forEach((k, i) => { if (k) pluck(bar(b, i * 0.5), c[k] + (o.up || 12), 0.9, amp * (i % 2 ? 0.8 : 1), i % 2 ? 0.35 : -0.35, 0.55, 0.28); });
};
const bassBar = (b, name, amp = 0.3) => {
  const m = CH[name][0] < 40 ? CH[name][0] + 12 : CH[name][0];
  bass(bar(b), m, BEAT * 1.4, amp); bass(bar(b, 2.5), m, BEAT * 0.45, amp * 0.8); bass(bar(b, 3), m, BEAT * 0.9, amp * 0.9);
};
const drums = (b, o = {}) => {
  (o.kick || [0, 2]).forEach((x) => kick(bar(b, x), o.kickAmp || 0.5));
  if (o.clap) [1, 3].forEach((x) => clap(bar(b, x), o.clap));
  for (let i = 0; i < 8; i++) hat(bar(b, i * 0.5), (i % 2 ? 0.055 : 0.03) * (o.hat ?? 1), i % 2 ? 0.25 : -0.15);
  if (o.sh) for (let i = 0; i < 16; i++) if (i % 2) hat(bar(b, i * 0.25), 0.018 * o.sh, -0.3, 140);
};
const mel = (b, notes, amp = 0.2) => notes.forEach(([beat, m, len]) => keys(bar(b, beat), m, len * BEAT, amp, 0.1));

// ------------------------------------------------------------ Ablauf
// Ruhige, zurückhaltende Fassung: Fläche, weiches E-Piano, lange Basstöne.
// Kein Schlagzeug, keine Effekte – die Musik trägt, ohne sich vorzudrängen.
function soft(t, m, dur, amp, pan = 0, send = 0.5) {
  const f = hz(m), start = Math.round(t * SR), len = Math.round((dur + 1.6) * SR);
  for (let i = 0; i < len; i++) {
    const x = i / SR, rel = x > dur ? Math.exp(-(x - dur) * 3) : 1;
    const env = Math.min(1, x / 0.02) * Math.exp(-x * 0.9) * rel;
    const v = Math.sin(2 * Math.PI * f * x + 0.55 * Math.exp(-x * 3) * Math.sin(2 * Math.PI * f * x)) + 0.12 * Math.sin(4 * Math.PI * f * x) * Math.exp(-x * 4);
    const tr = Math.sin(2 * Math.PI * 3.1 * (t + x));
    put(start + i, v * env * amp * (1 - 0.14 + 0.14 * tr), Math.max(-0.9, Math.min(0.9, pan + 0.3 * tr)), send);
  }
}
function warm(t, notes, dur, amp) { // Fläche, die wabert: verstimmte Stimmen schweben, Lautstärke, Klangfarbe und Position atmen
  const start = Math.round(t * SR), len = Math.round((dur + 2.2) * SR);
  notes.forEach((m, ni) => {
    [[-0.0055, -0.7], [-0.0018, -0.25], [0.0021, 0.3], [0.006, 0.7]].forEach(([det, pan0], vi) => {
      const ff = hz(m) * (1 + det), k = ni * 4 + vi;
      const r1 = 0.33 + 0.11 * (k % 5), r2 = 0.21 + 0.07 * (k % 7), r3 = 0.13 + 0.05 * (k % 4), ph = k * 1.7;
      for (let i = 0; i < len; i++) {
        const x = i / SR, tt = t + x, env = Math.min(1, x / 1.3) ** 2 * (x > dur ? Math.max(0, 1 - (x - dur) / 2.2) ** 2 : 1);
        const w = 2 * Math.PI * ff * x + 2.2 * Math.sin(2 * Math.PI * 0.45 * tt + ph);          // leichtes Schwanken der Tonhöhe
        const swell = 0.55 + 0.45 * Math.sin(2 * Math.PI * r1 * tt + ph);                        // jede Stimme atmet für sich
        const br = 0.5 + 0.5 * Math.sin(2 * Math.PI * r2 * tt + ph * 0.6);                       // Klangfarbe öffnet und schließt sich
        const pan = Math.max(-0.9, Math.min(0.9, pan0 + 0.35 * Math.sin(2 * Math.PI * r3 * tt + ph)));
        const v = Math.sin(w) + (0.12 + 0.4 * br) * Math.sin(2 * w) + (0.03 + 0.22 * br) * Math.sin(3 * w) + 0.1 * br * br * Math.sin(4 * w);
        put(start + i, v * env * swell * amp * 0.62, pan, 0.5);
      }
    });
  });
}
function sub(t, m, dur, amp) {
  const f = hz(m), start = Math.round(t * SR), len = Math.round(dur * SR);
  for (let i = 0; i < len; i++) {
    const x = i / SR, env = Math.min(1, x / 0.08) * Math.min(1, (dur - x) / 0.5);
    put(start + i, (Math.sin(2 * Math.PI * f * x) + 0.15 * Math.sin(4 * Math.PI * f * x)) * env * amp * (0.8 + 0.2 * Math.sin(2 * Math.PI * 0.8 * (t + x))), 0, 0.05);
  }
}
const V = { // [Bass, vier Akkordtöne]
  Am7: [45, 57, 60, 64, 67], Fmaj7: [41, 57, 60, 64, 65], Dm7: [38, 57, 60, 62, 65], Gsus: [43, 55, 60, 62, 67],
  G: [43, 55, 59, 62, 67], C: [48, 55, 60, 64, 67], Cadd9: [48, 55, 60, 62, 64], Em7: [40, 55, 59, 62, 64],
};
// Ein Takt: Fläche, ein langer Basston, vier ruhige Viertel als gebrochener Akkord
const calm = (b, name, o = {}) => {
  const c = V[name], lvl = o.lvl ?? 1;
  warm(bar(b), c.slice(1), BAR - 0.2, 0.03 * lvl);
  if (o.bass !== false) sub(bar(b), c[0] < 41 ? c[0] + 12 : c[0], BAR - 0.1, 0.10 * lvl);
  (o.pat || [1, 3, 2, 4]).forEach((k, i) => { if (k) soft(bar(b, i), c[k] + 12, 1.2, (i ? 0.055 : 0.075) * lvl, i % 2 ? 0.3 : -0.3); });
};
const tune = (b, notes, amp = 0.1) => notes.forEach(([beat, m, len]) => soft(bar(b, beat), m, len * BEAT, amp, 0.08));

// Problemteil (0 – 37,6 s): offen und fragend, sehr sparsam – die Stimme erzählt
for (let b = 0; b < 15; b++) calm(b, ['Am7', 'Fmaj7', 'Dm7', 'Gsus'][b % 4], { lvl: 0.8, pat: b % 2 ? [0, 0, 3, 0] : [1, 0, 3, 0], bass: b > 0 });
// Die Kollegin zeigt die App: die Fläche öffnet sich, zum Logo (40,1 s) löst sie sich nach C
warm(bar(15), [55, 60, 62, 67, 72], 1.9, 0.034); sub(bar(15), 43, 1.8, 0.09);
warm(bar(16), [55, 60, 64, 67, 72], 2.4, 0.036); sub(bar(16), 48, 2.4, 0.11);
[60, 64, 67, 72, 76].forEach((m, i) => soft(bar(16) + i * 0.09, m, 2.4, 0.075, (i - 2) * 0.22));
// Lösung (42,6 – 87,6 s): warm und zuversichtlich, eine ruhige Melodie zieht sich durch
const PHR = [[[0, 76, 2], [2, 79, 2]], [[0, 74, 3]], [[0, 72, 2], [2, 76, 2]], [[0, 77, 3]],
  [[0, 79, 3]], [[0, 74, 2], [2, 79, 2]], [[0, 76, 3]], [[0, 72, 2], [2, 77, 2]]];
for (let b = 17; b < 35; b++) {
  const i = b - 17, quiet = b >= 25 && b <= 27;            // Kapitel „Vertrauen": am stillsten
  calm(b, ['C', 'G', 'Am7', 'Fmaj7'][i % 4], { lvl: quiet ? 0.88 : 1 + Math.min(0.1, i * 0.008), pat: quiet ? [1, 0, 3, 0] : [1, 3, 2, 4] });
  if (i >= 2) tune(b, PHR[i % 8], quiet ? 0.08 : 0.1);
}
// Schluss (87,6 s): zurück ans Regal, Auflösung nach C, lang ausklingen
calm(35, 'Fmaj7', { lvl: 0.95, pat: [1, 0, 3, 0] }); calm(36, 'Gsus', { lvl: 0.95, pat: [1, 0, 3, 0] });
calm(37, 'C', { lvl: 1.05 }); calm(38, 'Fmaj7', { lvl: 1.05 }); tune(37, [[0, 79, 2], [2, 84, 2]], 0.1); tune(38, [[0, 81, 3]], 0.1);
warm(bar(39), [48, 55, 60, 64, 67, 72], 5.0, 0.034); sub(bar(39), 48, 4.4, 0.11);
[60, 64, 67, 72, 76, 79].forEach((m, i) => soft(bar(39) + 1.15 + i * 0.11, m, 4.0, 0.075, (i - 2.5) * 0.2));
tune(39, [[3, 84, 4]], 0.06);

// ------------------------------------------------------------ Hall und Ausgabe
function reverb(input, combMs, apMs) {
  const out = new Float32Array(N);
  for (const ms of combMs) {
    const d = Math.round(ms * SR / 1000), buf = new Float32Array(d); let k = 0, lp = 0;
    for (let i = 0; i < N; i++) { const y = buf[k]; lp += 0.45 * (y - lp); buf[k] = input[i] + lp * 0.87; k = (k + 1) % d; out[i] += y * 0.25; }
  }
  for (const ms of apMs) {
    const d = Math.round(ms * SR / 1000), buf = new Float32Array(d); let k = 0;
    for (let i = 0; i < N; i++) { const b = buf[k], x = out[i]; const y = -0.6 * x + b; buf[k] = x + 0.6 * y; out[i] = y; k = (k + 1) % d; }
  }
  return out;
}
const wl = reverb(S, [29.7, 37.1, 41.1, 43.7], [5.0, 1.7]), wr = reverb(S, [30.9, 36.3, 42.3, 44.9], [5.3, 1.9]);
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR, fade = Math.min(1, t / 1.2) * Math.min(1, Math.max(0, (DUR - 0.25 - t) / 3.6));
  L[i] = Math.tanh((L[i] + wl[i] * 0.9) * 1.0) * fade; R[i] = Math.tanh((R[i] + wr[i] * 0.9) * 1.0) * fade;
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const g = 0.5 / peak, pcm = Buffer.alloc(44 + N * 4);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + N * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28);
pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  pcm.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); pcm.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4);
}
writeFileSync('music.wav', pcm);
console.log('fertig: music.wav, Spitze vor Normalisierung', peak.toFixed(3));
