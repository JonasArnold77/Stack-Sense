// Setzt die Sprecherstimme (vo/v3, mit Zeitmarken je Zeile) nach dem Zeitplan des Videos zusammen → voice.wav
// Aufruf: node voice.mjs
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const DIR = 'vo/v3', DUR = 104.8;
// Das ganze Transkript ist EINE Aufnahme (vo_ganz.mjs), damit die Stimme von der Story bis zum Schluss dieselbe bleibt.
// Sie wird nur in Zeilen geschnitten und nach dem Zeitplan gesetzt, klanglich aber nicht verändert.
const TAKE = 'g41';
const SRC = [
  { file: `${DIR}/${TAKE}/take.mp3`, marks: JSON.parse(readFileSync(`${DIR}/${TAKE}/marks.json`, 'utf8')), pitch: 1,
    at: [0.4, 4.8, 8.0, 13.7, 20.5, 25.5, 31.8, 37.2, 43.6, 55.4, 62.4, 70.4, 78.8, 88.8, 93.9, 99.8] },
];
const args = ['-y', '-v', 'error'], fc = [], outs = [];
let n = 0;
for (const { file, marks, at, pitch } of SRC) {
  marks.forEach((m, i) => {
    const a = i ? Math.max((marks[i - 1].end + m.start) / 2, m.start - 0.12) : Math.max(0, m.start - 0.12);
    const b = i < marks.length - 1 ? Math.min((m.end + marks[i + 1].start) / 2, m.end + 0.3) : m.end + 0.5;
    const delay = Math.round((at[i] - (m.start - a)) * 1000);
    args.push('-i', file);
    fc.push(`[${n}:a]atrim=${a.toFixed(3)}:${b.toFixed(3)},asetpts=PTS-STARTPTS,` + (pitch === 1 ? '' : `rubberband=pitch=${pitch.toFixed(4)}:formant=preserved:pitchq=quality,`) +
      `afade=t=in:d=0.02,afade=t=out:st=${(b - a - 0.05).toFixed(3)}:d=0.05,adelay=${delay}:all=1[v${n}]`);
    outs.push(`[v${n}]`); n++;
    console.log(at[i].toFixed(1).padStart(5), '–', (at[i] + m.end - m.start).toFixed(1).padStart(5), m.text.slice(0, 60));
  });
}
fc.push(`${outs.join('')}amix=inputs=${n}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,apad,atrim=0:${DUR}[out]`);
const r = spawnSync('ffmpeg', [...args, '-filter_complex', fc.join(';'), '-map', '[out]', '-ar', '44100', '-ac', '2', 'voice.wav'], { stdio: 'inherit' });
console.log(r.status === 0 ? 'fertig: voice.wav' : 'Fehler');
