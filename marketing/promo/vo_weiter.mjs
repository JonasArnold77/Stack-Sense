// Spricht Lösung und Schluss in EINEM Zug neu ein, als Fortsetzung der Story (die letzten Story-Sätze laufen als
// Anlauf mit und werden später weggeschnitten). Mehrere Versuche; gemessen wird, welcher in Stimmlage zur Story passt
// und in die Zeitfenster des Videos passt. Aufruf: node vo_weiter.mjs <seed> …
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pitch } from './pitch.mjs';
const VOICE = 'Seca2SXp7hIZ3wdrjhWc', DIR = 'vo/v3', key = process.env.ELEVENLABS_API_KEY;
const parts = JSON.parse(readFileSync('vo.json', 'utf8'));
const lead = parts[0].lines.slice(-2), lines = [...parts[1].lines, ...parts[2].lines], text = [...lead, ...lines].join('\n\n');
const SLOT = [2.9, 11.4, 6.1, 8.1, 7.6, 9.3, 4.9, 4.4, 4.5];   // längste Dauer je Zeile, die ins Video passt
const ref = pitch(`${DIR}/1-problem.mp3`).median;
for (const seed of process.argv.slice(2).map(Number)) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: 'eleven_v3', language_code: 'de', seed, voice_settings: { stability: +(process.env.STAB || 0.5), similarity_boost: 0.8, style: 0, use_speaker_boost: true } }) });
  if (!r.ok) { console.error(seed, r.status, (await r.text()).slice(0, 300)); continue; }
  const j = await r.json(), al = j.alignment, dir = `${DIR}/k${seed}`; mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/take.mp3`, Buffer.from(j.audio_base64, 'base64'));
  let pos = text.indexOf(lines[0]); const marks = lines.map((line) => { const a = text.indexOf(line, pos), b = a + line.length - 1; pos = b;
    return { start: al.character_start_times_seconds[a], end: al.character_end_times_seconds[b], text: line }; });
  writeFileSync(`${dir}/marks.json`, JSON.stringify(marks, null, 1));
  const p = pitch(`${dir}/take.mp3`, marks[0].start, marks.at(-1).end), over = marks.map((m, i) => Math.max(0, m.end - m.start - SLOT[i]));
  console.log(`k${seed}: Stimmlage ${p.median.toFixed(0)} Hz (Story ${ref.toFixed(0)}), Abstand ${(1200 * Math.log2(p.median / ref)).toFixed(0)} Cent, ` +
    `Dauern ${marks.map((m) => (m.end - m.start).toFixed(1)).join(' ')}, zu lang um ${over.reduce((a, b) => a + b, 0).toFixed(1)} s`);
}
