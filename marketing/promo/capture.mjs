import { spawnSync } from 'node:child_process';
// Nimmt echte App-Screens aus der lokalen Vorschau auf (build/web_preview,
// ausgeliefert auf http://localhost:5183) — Grundlage für den Werbeclip.
// Aufruf: node capture.mjs
import { chromium } from 'playwright-core';

const BASE = 'http://localhost:5183';
// Tab-Screens (mit Bottom-Nav) und Vollbild-Screens (laden echte Empfehlungen
// vom Backend, daher längere Wartezeit).
const routes = [
  { path: 'heute' }, { path: 'stack' }, { path: 'insights' }, { path: 'profile' },
  { path: 'recommendations', wait: 12000 },
  { path: 'profile-recommendations', wait: 75000, tallOnly: true },
  { path: 'phase-goals', wait: 8000, tallOnly: true },
  { path: 'phase-goals/recommendations/exam', wait: 75000, tallOnly: true },
];
const variants = [{ name: 'vita', query: '' }];
// Optional: node capture.mjs phase-goals  → nur Routen, die den Text enthalten
const only = process.argv[2];

const profile = JSON.stringify(
  JSON.stringify({
    age: 34, gender: 'female', sportLevel: 'moderate', conditions: [],
    lifestyle: ['Mischkost', 'Selten Fisch', 'Wenig Sonne / viel drinnen', 'Viel Stress', 'Sitze viel'],
    medications: [], goals: ['Besserer Schlaf', 'Mehr Energie'], isPregnant: false,
    onboardingCompletedAt: new Date().toISOString(),
  }),
);

// Beispieldaten (lokal im Browser-Speicher, nichts geht an das Backend)
const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
const entry = (id, name, level, cat, dosage, amount, unit, time, slot, cats, goal, days) => ({
  id, name, substanceName: name, evidenceLevel: level, substanceCategory: cat,
  dosage, dosageAmount: amount, dosageUnit: unit, intakeTime: time, intakeSlot: slot,
  intakeHint: null, drugInteraction: null, interactionSeverity: 'none',
  supplementType: 'single', enthalteneWirkstoffe: [], categories: cats, goalIds: [],
  addedFromGoals: [goal], hasDuplicateWarning: false, phaseGoalId: null,
  phaseEndDate: null, addedAt: day(days),
});
const stack = [
  entry('demo-1', 'Magnesium Bisglycinat', 'green', 'mineralstoffe', '300 mg', 300, 'mg', 'Abends', 'evening', ['Müdigkeit', 'Nervensystem'], 'Besserer Schlaf', 18),
  entry('demo-2', 'Vitamin D3 + K2', 'green', 'vitamine', '800 IE', 800, 'IE', 'Morgens', 'morning', ['Immunsystem', 'Knochen'], 'Immunsystem stärken', 18),
  entry('demo-3', 'Omega-3 (EPA/DHA)', 'green', 'omegaFettsaeuren', '1000 mg', 1000, 'mg', 'Mittags zum Essen', 'noon', ['Gehirn', 'Herz'], 'Fokus & Konzentration', 14),
  entry('demo-4', 'Kreatin Monohydrat', 'green', 'aminosaeurenProtein', '3 g', 3, 'g', 'Morgens', 'morning', ['Leistung'], 'Mehr Energie', 10),
  entry('demo-5', 'Ashwagandha', 'yellow', 'pflanzlicheExtrakte', '600 mg', 600, 'mg', 'Abends', 'evening', [], 'Stimmung & Wohlbefinden', 10),
];
const curve = [2,2,3,2,3,3,2,3,3,3,4,3,3,4,4,3,4,4,4,5,4];
const checkins = curve.map((v, i) => ({
  date: day(curve.length - 1 - i),
  energy: v, sleep: Math.min(5, v + (i % 3 === 0 ? 1 : 0)), focus: Math.max(1, v - (i % 4 === 0 ? 1 : 0)), mood: v,
}));
const seed = {
  'flutter.user_profile': profile,
  'flutter.onboarding_complete': 'true',
  'flutter.user_stack': JSON.stringify(JSON.stringify(stack)),
  'flutter.checkin_history': JSON.stringify(JSON.stringify(checkins)),
  'flutter.user_xp': '340',
};

// Beispieltexte für die Empfehlungskarten im Clip: nur zugelassene gesundheitsbezogene Angaben
// (Health-Claims-Verordnung, Liste der VO (EU) Nr. 432/2012), keine Aussagen zu Stimmung, Schlaf, Stress oder Infekten.
// Die Texte ersetzen in der Aufnahme die frei formulierten Texte der Schnittstelle; alles andere bleibt die echte App.
const CLAIMS = {
  // Dosis passend zu Lena (Frau, 34, durchschnittlich groß und schwer): Schätzwert der DGE für Erwachsene ohne
  // Eigensynthese im Winter = 20 µg (800 IE) täglich; das BfR empfiehlt höchstens 20 µg je Tagesdosis in Nahrungsergänzungsmitteln.
  'Vitamin D3': { categories: ['Immunsystem', 'Knochen', 'Muskeln'], dosage: '800 IE (20 µg) täglich', dosage_amount: 800, dosage_unit: 'IE',
    pitch: 'Im Winter bildet die Haut kaum Vitamin D – bei wenig Sonne und viel Zeit in Innenräumen ist die Versorgung oft knapp. Vitamin D trägt zu einer normalen Funktion des Immunsystems, zur Erhaltung normaler Knochen und zu einer normalen Muskelfunktion bei. Diese Angaben sind von der EFSA geprüft und in der EU zugelassen.',
    intake_hint: 'Fettlöslich — Absorption mit Fett optimal' },
  'Magnesium (Bisglycinat)': { categories: ['Energie', 'Nervensystem', 'Muskeln'], intake_time: 'Abends', intake_hint: 'Mit Wasser, bei empfindlichem Magen mit leichter Mahlzeit',
    pitch: 'Wer regelmäßig trainiert und viel um die Ohren hat, sollte seine Magnesiumzufuhr im Blick haben. Magnesium trägt zur Verringerung von Müdigkeit und Ermüdung, zu einer normalen Funktion des Nervensystems und zu einer normalen Muskelfunktion bei.' },
  'Omega-3 (EPA/DHA)': { categories: ['Herz', 'Gehirn', 'Sehkraft'],
    pitch: 'Bei wenig Fisch auf dem Speiseplan ist die Zufuhr von EPA und DHA meist niedrig. EPA und DHA tragen zu einer normalen Herzfunktion bei, DHA zur Erhaltung einer normalen Gehirnfunktion und normaler Sehkraft.' },
  'B-Vitamin-Komplex (aktiviert)': { categories: ['Energie', 'Nervensystem'],
    pitch: 'Die Vitamine B6 und B12 tragen zu einem normalen Energiestoffwechsel, zur Verringerung von Müdigkeit und Ermüdung und zu einer normalen Funktion des Nervensystems bei.' },
  'Vitamin K2 (MK-7)': { categories: ['Knochen', 'Blutgerinnung'],
    pitch: 'Vitamin K trägt zur Erhaltung normaler Knochen und zu einer normalen Blutgerinnung bei.' },
};
async function exampleTexts(context) {
  await context.route('**/api/v1/recommendations', async (route) => {
    const res = await route.fetch();
    // Erst die Claim-Prüfung des Backends anwenden (wie nach dem Update), dann die Beispieltexte.
    const f = spawnSync('python', ['claims_filter.py'], { input: await res.text(), encoding: 'utf8' });
    if (f.status !== 0) throw new Error(f.stderr);
    const data = JSON.parse(f.stdout);
    for (const r of data.recommendations || []) if (CLAIMS[r.name]) Object.assign(r, CLAIMS[r.name], { evidence_reason: 'Zugelassene gesundheitsbezogene Angabe nach VO (EU) Nr. 432/2012.', secondary_benefit: null });
    await route.fulfill({ response: res, json: data });
  });
}

const browser = await chromium.launch({ channel: 'msedge' });
for (const v of variants) {
  for (const tall of [false, true]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: tall ? 1700 : 844 },
      deviceScaleFactor: 3,
      locale: 'de-DE',
    });
    await context.addInitScript((seed) => {
      if (!localStorage.getItem('flutter.user_stack')) {
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      }
    }, seed);
    await exampleTexts(context);
    const page = await context.newPage();
    for (const r of routes) {
      if (r.tallOnly && !tall) continue;
      if (only && !r.path.includes(only)) continue;
      await page.goto(`${BASE}/${v.query}#/${r.path}`);
      await page.reload();
      await page.waitForTimeout(r.wait ?? 7000);
      const file = `shots/${v.name}-${r.path.replaceAll('/', '_')}${tall ? '-tall' : ''}.png`;
      await page.screenshot({ path: file });
      console.log(file);
    }
    await context.close();
  }
}
await browser.close();
