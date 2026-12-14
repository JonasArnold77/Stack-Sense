// Sprechtexte aus vo.json mit ElevenLabs vertonen. Jeder Teil wird am Stück gesprochen (ein Abruf),
// damit Satzmelodie und Betonung über die Sätze hinweg stimmen. Aufruf: node vo.mjs <modell> <ordner>
// Ergebnis: <ordner>/<id>.mp3 und <id>.json (Zeitmarken je Zeile, für den Schnitt).
// Der Schlüssel kommt aus der Umgebungsvariable ELEVENLABS_API_KEY und wird nirgends gespeichert.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const VOICE = 'Seca2SXp7hIZ3wdrjhWc', MODEL = process.argv[2] || 'eleven_multilingual_v2', DIR = process.argv[3] || 'vo';
const key = process.env.ELEVENLABS_API_KEY;
if (!key) { console.error('ELEVENLABS_API_KEY fehlt'); process.exit(1); }
mkdirSync(DIR, { recursive: true });
const parts = JSON.parse(readFileSync('vo.json', 'utf8'));
for (let p = 0; p < parts.length; p++) {
  const text = parts[p].lines.join('\n\n');
  const body = { text, model_id: MODEL, voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0, use_speaker_boost: true } };
  if (MODEL === 'eleven_multilingual_v2') { body.previous_text = parts[p - 1]?.lines.join(' '); body.next_text = parts[p + 1]?.lines.join(' '); }
  else body.language_code = 'de';
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) { console.error(parts[p].id, r.status, (await r.text()).slice(0, 300)); process.exit(1); }
  const j = await r.json(), al = j.alignment;
  writeFileSync(`${DIR}/${parts[p].id}.mp3`, Buffer.from(j.audio_base64, 'base64'));
  let pos = 0; const marks = parts[p].lines.map((line) => {
    const a = text.indexOf(line, pos), b = a + line.length - 1; pos = b;
    return { start: al.character_start_times_seconds[a], end: al.character_end_times_seconds[b], text: line };
  });
  writeFileSync(`${DIR}/${parts[p].id}.json`, JSON.stringify(marks, null, 1));
  console.log('ok', parts[p].id, marks.at(-1).end.toFixed(1) + ' s');
}
