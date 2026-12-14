// Rendert clip.html Bild für Bild zu einem MP4 (1920×1080, 30 fps).
// Aufruf: node voice.mjs && node music.mjs && node render.mjs → vitashift-b2b.mp4 (mit Stimme und Musik)
//         node render.mjs stills 12 30.5  → nur Standbilder dieser Sekunden in stills/
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, existsSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const FPS = 30;
const stillsOnly = process.argv[2] === 'stills';

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(pathToFileURL('clip.html').href);
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
});
const duration = await page.evaluate(() => window.DURATION);

if (stillsOnly) {
  mkdirSync('stills', { recursive: true });
  for (const t of process.argv.slice(3).map(Number)) {
    await page.evaluate((t) => window.renderAt(t), t);
    await page.screenshot({ path: `stills/t${t.toFixed(1).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 82 });
  }
} else {
  const ff = spawn('ffmpeg', [
    '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    '_video.mp4',
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.round(duration * FPS);
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.renderAt(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 97 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 150 === 0) console.log(`${f}/${frames}`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  // Ton: Stimme (node voice.mjs → voice.wav) über der Musik (node music.mjs → music.wav); die Musik weicht der Stimme aus
  const out = ['-map', '0:v', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', 'vitashift-b2b.mp4'];
  const hasV = existsSync('voice.wav'), hasM = existsSync('music.wav');
  const mux = hasV && hasM
    ? ['-y', '-v', 'error', '-i', '_video.mp4', '-i', 'music.wav', '-i', 'voice.wav', '-filter_complex',
      '[2:a]asplit[v1][v2];[1:a]volume=0.75[m];[m][v1]sidechaincompress=threshold=0.02:ratio=5:attack=120:release=900[md];[md][v2]amix=inputs=2:normalize=0,alimiter=limit=0.89[a]',
      '-map', '[a]', ...out]
    : hasM ? ['-y', '-v', 'error', '-i', '_video.mp4', '-i', 'music.wav', '-map', '1:a', ...out]
    : ['-y', '-v', 'error', '-i', '_video.mp4', '-c', 'copy', '-movflags', '+faststart', 'vitashift-b2b.mp4'];
  const m = spawn('ffmpeg', mux, { stdio: 'inherit' });
  await new Promise((r) => m.on('close', r));
  rmSync('_video.mp4', { force: true });
  console.log('fertig: vitashift-b2b.mp4');
}
await browser.close();
