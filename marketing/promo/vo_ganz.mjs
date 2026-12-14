// Spricht das GANZE Transkript in einem einzigen Zug ein (eine Aufnahme = eine Stimme, kein Schnitt zwischen Story und App).
// Mehrere Versuche; gemessen wird je Versuch die Stimmlage von Story und App-Teil und ob die Zeilen in die Zeitfenster passen.
// Aufruf: node vo_ganz.mjs <seed> …   → vo/v3/g<seed>/take.mp3 + marks.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pitch } from './pitch.mjs';
const VOICE = 'Seca2SXp7hIZ3wdrjhWc', key = process.env.ELEVENLABS_API_KEY;
const lines = JSON.parse(readFileSync('vo.json', 'utf8')).flatMap((p) => p.lines), text = lines.join('\n\n');
const SLOT = [4.0, 2.9, 5.4, 6.8, 4.4, 5.8, 5.9, 6.0, 11.4, 6.1, 8.1, 7.6, 9.3, 4.9, 4.6, 5.5];
for (const seed of process.argv.slice(2).map(Number)) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: 'eleven_v3', language_code: 'de', seed, voice_settings: { stability: +(process.env.STAB || 1), similarity_boost: 0.8, style: 0, use_speaker_boost: true } }) });
  if (!r.ok) { console.error(seed, r.status, (await r.text()).slice(0, 300)); continue; }
  const j = await r.json(), al = j.alignment, dir = `vo/v3/g${seed}`; mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/take.mp3`, Buffer.from(j.audio_base64, 'base64'));
  let pos = 0; const marks = lines.map((line) => { const a = text.indexOf(line, pos), b = a + line.length - 1; pos = b;
    return { start: al.character_start_times_seconds[a], end: al.character_end_times_seconds[b], text: line }; });
  writeFileSync(`${dir}/marks.json`, JSON.stringify(marks, null, 1));
  const f = `${dir}/take.mp3`, ps = pitch(f, 0, marks[6].end).median, pa = pitch(f, marks[7].start, marks[12].end).median, pe = pitch(f, marks[13].start, marks[15].end).median;
  const over = marks.map((m, i) => Math.max(0, m.end - m.start - SLOT[i]));
  console.log(`g${seed}: Story ${ps.toFixed(0)} Hz, App ${pa.toFixed(0)} Hz, Schluss ${pe.toFixed(0)} Hz, Sprung ${(1200 * Math.log2(pa / ps)).toFixed(0)} Cent | ` +
    `Dauern ${marks.map((m) => (m.end - m.start).toFixed(1)).join(' ')} | zu lang: ${over.map((o, i) => o > 0.05 ? `Z${i + 1}+${o.toFixed(1)}` : '').filter(Boolean).join(' ') || 'nichts'}`);
}
