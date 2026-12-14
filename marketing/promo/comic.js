// Comic-Zeichnungen für den Clip: Figur, Supplement-Regal, Panels, Sprechblasen.
// Alles wird als SVG erzeugt und in die Platzhalter aus clip.html gesetzt.
(() => {
// Farben aus lib/core/theme/app_colors.dart: Marineblau, Akzentblau, Himmelblau, dazu die Ampelfarben als Akzent
const INK = '#0A1424', SKIN = '#F6C7A6', HAIR = '#141C30', TOP = '#FFFFFF', PANTS = '#162E52';
const SKS = '#E6A988', SKO = '#B4775A', HRL = '#33466F', BLS = '#D3DFF2', BLO = '#8FA6C9', LIP = '#D8545A';
const YEL = '#F59E0B', BLUE = '#1967FF', GREEN = '#10B981', LIGHT = '#7FB0FF', SKY = '#B8D4F6', NAVY = '#162E52';
const FONT = "Bahnschrift, 'Segoe UI', sans-serif";
const LOGO = '../../assets/images/logo_icon_only.png';

const mctx = document.createElement('canvas').getContext('2d');
const tw = (text, size) => { mctx.font = `700 ${size}px ${FONT}`; return mctx.measureText(text).width; };
const rng = (seed) => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
const mir = (a) => a.map((p) => [-p[0], p[1]]);
const txt = (x, y, t, size, o = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${o.anchor || 'middle'}" dominant-baseline="central" font-family="${FONT}" ` +
  `font-size="${size}" font-weight="700" fill="${o.fill || INK}">${t}</text>`;

// Element, das zu einem Zeitpunkt „aufpoppt" (wird in renderComic animiert)
const pop = (inner, cx, cy, tin, o = {}) =>
  `<g class="sv" data-cx="${cx}" data-cy="${cy}" data-in="${tin}" data-out="${o.out ?? 999}"` +
  `${o.bob ? ` data-bob="${o.bob}"` : ''}${o.ph !== undefined ? ` data-ph="${o.ph}"` : ''}>${inner}</g>`;

// ---------------------------------------------------------------- Texte
function label(x, y, text, size = 20, o = {}) {
  const padX = size * 0.75, h = size * 1.75, w = tw(text, size) + padX * 2;
  const ax = o.anchor === 'end' ? x - w : o.anchor === 'mid' ? x - w / 2 : x;
  return `<rect x="${ax}" y="${y + 3}" width="${w}" height="${h}" rx="${h / 2}" fill="${INK}" opacity=".22"/>` +
    `<rect x="${ax}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${o.fill || '#fff'}"/>` +
    txt(ax + w / 2, y + h / 2 + 1, text, size, { fill: o.color });
}
function captionBox(x, y, lines, size, o = {}) {
  const lh = size * 1.32, padX = size * 0.8, padY = size * 0.55;
  const w = Math.max(...lines.map((l) => tw(l, size))) + padX * 2, h = lines.length * lh + padY * 2;
  const ax = o.anchor === 'end' ? x - w : x;
  let s = `<rect x="${ax}" y="${y + 10}" width="${w}" height="${h}" rx="18" fill="${INK}" opacity=".3"/>` +
    `<rect x="${ax}" y="${y}" width="${w}" height="${h}" rx="18" fill="${o.fill || '#fff'}"/>`;
  lines.forEach((l, i) => { s += txt(ax + padX, y + padY + lh * (i + 0.5) + 2, l, size, { anchor: 'start', fill: o.color }); });
  return { svg: s, cx: ax + w / 2, cy: y + h / 2 };
}
function cloud(cx, cy, w, h, inner, sw = 10) {
  const parts = [[0, 0, .36, .42], [-.3, .05, .24, .34], [.3, .02, .25, .36], [-.12, -.22, .24, .3],
    [.14, -.2, .24, .3], [-.1, .2, .26, .28], [.14, .2, .24, .27]];
  const e = (st) => parts.map((p) => `<ellipse cx="${cx + p[0] * w}" cy="${cy + p[1] * h}" rx="${p[2] * w}" ry="${p[3] * h}" ${st}/>`).join('');
  return e(`fill="#fff" stroke="${INK}" stroke-width="${sw}"`) + e('fill="#fff"') + inner;
}
function speech(cx, cy, rx, ry, tail, inner, sw = 10) {
  const shapes = (st) => `<path d="M${cx - rx * .28},${cy + ry * .6} L${tail[0]},${tail[1]} L${cx + rx * .2},${cy + ry * .7}Z" ${st}/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${st}/>`;
  return shapes(`fill="#fff" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"`) + shapes('fill="#fff"') + inner;
}
const sparkle = (x, y, r, fill = '#fff') =>
  `<path d="M${x},${y - r} Q${x + r * .18},${y - r * .18} ${x + r},${y} Q${x + r * .18},${y + r * .18} ${x},${y + r} ` +
  `Q${x - r * .18},${y + r * .18} ${x - r},${y} Q${x - r * .18},${y - r * .18} ${x},${y - r}Z" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
const qmark = (x, y, size, fill = BLUE) =>
  `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-size="${size}" font-weight="700" ` +
  `fill="${fill}" stroke="${INK}" stroke-width="${size * .09}" paint-order="stroke" stroke-linejoin="round">?</text>`;
function bulb(x, y, s = 1) {
  const rays = [-150, -120, -90, -60, -30].map((a) => {
    const r = a * Math.PI / 180;
    return `M${Math.cos(r) * 44},${Math.sin(r) * 44 - 6} L${Math.cos(r) * 62},${Math.sin(r) * 62 - 6}`;
  }).join(' ');
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="${rays}" stroke="${YEL}" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="${rays}" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0"/>` +
    `<rect x="-11" y="20" width="22" height="16" rx="4" fill="#C9D3E6" stroke="${INK}" stroke-width="4"/>` +
    `<path d="M0,-34 C-34,-34 -34,6 -13,22 L13,22 C34,6 34,-34 0,-34Z" fill="${YEL}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>` +
    `<path d="M-12,-10 q6,-14 20,-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`;
}
const check = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${GREEN}" stroke="${INK}" stroke-width="${Math.max(3, r * .16)}"/>` +
  `<path d="M${x - r * .45},${y + r * .02} L${x - r * .12},${y + r * .36} L${x + r * .48},${y - r * .32}" fill="none" stroke="#fff" ` +
  `stroke-width="${r * .26}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---------------------------------------------------------------- Regal
const PAL = [
  { body: '#1967FF', cap: '#FFFFFF', label: '#E4EFFF', accent: '#1967FF' },
  { body: '#FFFFFF', cap: '#1967FF', label: '#E4EFFF', accent: '#2C5BA2' },
  { body: '#10B981', cap: '#FFFFFF', label: '#D4EEE6', accent: '#059669' },
  { body: '#2C5BA2', cap: '#E4EFFF', label: '#FFFFFF', accent: '#1967FF' },
  { body: '#F59E0B', cap: '#FFFFFF', label: '#EDE8D5', accent: '#D97706' },
  { body: '#7FB0FF', cap: '#162E52', label: '#FFFFFF', accent: '#162E52' },
  { body: '#B8D4F6', cap: '#2C5BA2', label: '#FFFFFF', accent: '#1967FF' },
  { body: '#EF4444', cap: '#FFFFFF', label: '#EDD8D8', accent: '#DC2626' },
  { body: '#4A78C2', cap: '#B8D4F6', label: '#E4EFFF', accent: '#162E52' },
];
const PALW = [0, 0, 1, 1, 3, 3, 5, 5, 6, 6, 8, 8, 2, 4, 7]; // Blautöne überwiegen, Ampelfarben als Akzent
const BW = { pill: 46, jar: 64, drop: 32, box: 48, tub: 80, tube: 26 };
function bottle(type, p, x, y, s = 1) {
  const st = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
  const lines = (lx, ly, w) => `<path d="M${lx},${ly}h${w}M${lx},${ly + 8}h${w * .65}" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".75"/>`;
  let b = '';
  if (type === 'pill') b = `<rect x="-17" y="-94" width="34" height="20" rx="4" fill="${p.cap}" ${st}/>` +
    `<rect x="-23" y="-76" width="46" height="76" rx="9" fill="${p.body}" ${st}/>` +
    `<rect x="-23" y="-56" width="46" height="36" fill="${p.label}" ${st}/><circle cx="-10" cy="-38" r="6" fill="${p.accent}"/>` + lines(1, -42, 14);
  if (type === 'jar') b = `<rect x="-34" y="-68" width="68" height="18" rx="5" fill="${p.cap}" ${st}/>` +
    `<rect x="-32" y="-52" width="64" height="52" rx="10" fill="${p.body}" ${st}/>` +
    `<rect x="-32" y="-40" width="64" height="26" fill="${p.label}" ${st}/><circle cx="-18" cy="-27" r="6" fill="${p.accent}"/>` + lines(-6, -31, 26);
  if (type === 'drop') b = `<rect x="-7" y="-102" width="14" height="24" rx="7" fill="#31425F" ${st}/>` +
    `<rect x="-11" y="-82" width="22" height="13" rx="3" fill="${p.cap}" ${st}/>` +
    `<rect x="-16" y="-70" width="32" height="70" rx="8" fill="${p.body}" ${st}/>` +
    `<rect x="-16" y="-50" width="32" height="30" fill="${p.label}" ${st}/><circle cx="0" cy="-35" r="6" fill="${p.accent}"/>`;
  if (type === 'box') b = `<rect x="-24" y="-88" width="48" height="88" rx="3" fill="${p.label}" ${st}/>` +
    `<rect x="-24" y="-88" width="48" height="26" fill="${p.body}" ${st}/><circle cx="0" cy="-40" r="11" fill="${p.accent}" ${st}/>` + lines(-13, -20, 26);
  if (type === 'tub') b = `<rect x="-44" y="-114" width="88" height="22" rx="6" fill="${p.cap}" ${st}/>` +
    `<rect x="-40" y="-94" width="80" height="94" rx="12" fill="${p.body}" ${st}/>` +
    `<rect x="-40" y="-76" width="80" height="52" fill="${p.label}" ${st}/>` +
    `<path d="M4,-70 L-12,-48 H0 L-5,-30 L14,-54 H2Z" fill="${p.accent}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  if (type === 'tube') b = `<rect x="-13" y="-106" width="26" height="18" rx="5" fill="${p.cap}" ${st}/>` +
    `<rect x="-12" y="-90" width="24" height="90" rx="5" fill="${p.body}" ${st}/><rect x="-12" y="-66" width="24" height="40" fill="${p.label}" ${st}/>` +
    `<circle cx="0" cy="-46" r="5" fill="${p.accent}"/>`;
  const [w, h] = { pill: [46, 76], jar: [64, 52], drop: [32, 70], box: [48, 88], tub: [80, 94], tube: [24, 90] }[type];
  b += `<rect x="${-w / 2 + 4}" y="${-h + 6}" width="${Math.max(4, w * .12)}" height="${h - 12}" rx="3" fill="#fff" opacity=".45"/>` +
    `<rect x="${w / 2 - w * .27}" y="${-h + 2}" width="${w * .27 - 1.5}" height="${h - 4}" rx="4" fill="${INK}" opacity=".13"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})">${b}</g>`;
}
function shelfRow(x0, x1, y, r, s) {
  const types = ['pill', 'pill', 'jar', 'drop', 'box', 'tub', 'tube', 'pill', 'box', 'jar'];
  let x = x0 + 14 * s, out = '', guard = 0;
  while (guard++ < 200) {
    const t = types[Math.floor(r() * types.length)], w = BW[t] * s, p = PAL[PALW[Math.floor(r() * PALW.length)]];
    if (x + w > x1 - 8) break;
    const n = r() < 0.5 ? 2 + Math.floor(r() * 2) : 1;
    for (let i = 0; i < n && x + w <= x1 - 8; i++) { out += bottle(t, p, x + w / 2, y, s); x += w + 5 * s; }
    x += 9 * s;
  }
  return out;
}
function shelf(x0, x1, rows, seed, s) {
  const r = rng(seed), top = rows[0] - 150 * s, bottom = rows[rows.length - 1] + 20 * s + 46 * s;
  let out = `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${bottom - top}" fill="url(#backG)" stroke="${INK}" stroke-width="5"/>`;
  for (const y of rows) {
    out += `<rect x="${x0}" y="${y - 150 * s}" width="${x1 - x0}" height="${26 * s}" fill="#000" opacity=".16"/>`;
    out += shelfRow(x0, x1, y, r, s);
    out += `<rect x="${x0 - 8}" y="${y}" width="${x1 - x0 + 16}" height="${20 * s}" fill="url(#boardG)" stroke="${INK}" stroke-width="4"/>`;
    for (let x = x0 + 40 * s + r() * 60 * s; x < x1 - 60 * s; x += (120 + r() * 70) * s) {
      out += `<rect x="${x}" y="${y + 3 * s}" width="${40 * s}" height="${22 * s}" rx="3" fill="${LIGHT}" stroke="${INK}" stroke-width="3"/>` +
        `<path d="M${x + 8 * s},${y + 14 * s}h${24 * s}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    }
  }
  out += `<rect x="${x0}" y="${bottom - 46 * s}" width="${x1 - x0}" height="${46 * s}" fill="#11233E" stroke="${INK}" stroke-width="5"/>`;
  return out;
}

// ---------------------------------------------------------------- Figur
// Eigene Figur: Geschäftsfrau mit dunklem, schulterlangem Haar, weißer Bluse und dunklem Rock.
// Feine Konturen in der jeweiligen Flächenfarbe, dazu Schattenflächen statt dicker Tuschelinien.
function limb(pts, w, color, out = BLO) {
  const d = 'M' + pts.map((p) => p[0] + ',' + p[1]).join(' L'), c = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
  return `<path d="${d}" ${c} stroke="${out}" stroke-width="${w + 3.6}"/><path d="${d}" ${c} stroke="${color}" stroke-width="${w}"/>`;
}
const hand = (p) => `<ellipse cx="${p[0]}" cy="${p[1]}" rx="10.5" ry="11.5" fill="${SKIN}" stroke="${SKO}" stroke-width="1.8"/>`;

function face(expr, lx = 0, ly = 0) {
  const dk = `stroke="${HAIR}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  const eye = (sx, k) => `<ellipse cx="${15 * sx}" cy="-460" rx="${8.5 * k}" ry="${7 * k}" fill="#fff"/>`;
  const iris = (sx, k) => { const x = 15 * sx + lx * 2.6, y = -460 + ly * 2.2;
    return `<circle cx="${x}" cy="${y}" r="${5 * k}" fill="${BLUE}"/><circle cx="${x}" cy="${y}" r="${2.4 * k}" fill="${HAIR}"/><circle cx="${x + 1.7}" cy="${y - 1.9}" r="1.4" fill="#fff"/>`; };
  const lid = (sx, k) => `<path d="M${15 * sx - 9.5 * k},-461 q${9.5 * k},${-9 * k} ${19 * k},0" ${dk} stroke-width="2.8"/>` +
    `<path d="M${15 * sx + sx * 9.5 * k},-461 l${sx * 4},-3" ${dk} stroke-width="2.4"/>`;
  const open = (k = 1) => eye(-1, k) + eye(1, k) + `<g class="pupils">${iris(-1, k)}${iris(1, k)}</g>` + lid(-1, k) + lid(1, k);
  const shut = (up) => [-1, 1].map((sx) => `<path d="M${15 * sx - 9.5},${up ? -457 : -462} q9.5,${up ? -9 : 7} 19,0" ${dk} stroke-width="2.8"/>`).join('');
  const brow = (d) => `<path d="${d}" ${dk} stroke-width="2.8"/>`;
  const lip = (d) => `<path d="${d}" fill="none" stroke="${LIP}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  const smile = `<path d="M-11,-432 Q0,-429 11,-432 Q6,-420 0,-420 Q-6,-420 -11,-432Z" fill="#fff" stroke="${LIP}" stroke-width="2.6" stroke-linejoin="round"/>`;
  const laugh = `<path d="M-12,-434 Q0,-437 12,-434 Q9,-416 0,-416 Q-9,-416 -12,-434Z" fill="#8A2432" stroke="${LIP}" stroke-width="2.6" stroke-linejoin="round"/>` +
    `<path d="M-9,-433 Q0,-435.5 9,-433 L7.5,-428 Q0,-430 -7.5,-428Z" fill="#fff"/>`;
  let s = `<ellipse cx="-22" cy="-442" rx="7.5" ry="4.5" fill="#F08A7B" opacity=".35"/><ellipse cx="22" cy="-442" rx="7.5" ry="4.5" fill="#F08A7B" opacity=".35"/>` +
    `<path d="M1,-448 q3,6 -3,7" fill="none" stroke="${SKO}" stroke-width="1.8" stroke-linecap="round"/>`;
  if (expr === 'confused') s += open() + brow('M-24,-481 q9,-5 18,1') + brow('M6,-471 L24,-477') + lip('M-8,-426 q5,-5 9,-1 q4,3 8,-2') +
    `<path d="M40,-492 q7,10 0,15 q-7,-5 0,-15Z" fill="${LIGHT}" stroke="#4A78C2" stroke-width="1.5" stroke-linejoin="round"/>`;
  else if (expr === 'wow') s += open(1.12) + brow('M-25,-480 q9,-7 18,-2') + brow('M7,-482 q9,-5 18,2') + laugh;
  else if (expr === 'happy') s += shut(true) + brow('M-24,-474 q9,-6 18,-2') + brow('M6,-476 q9,-4 18,2') + laugh;
  else if (expr === 'focus') s += open() + brow('M-24,-473 L-6,-470') + brow('M6,-470 L24,-473') + lip('M-6,-426 h12');
  else if (expr === 'sleep') s += shut(false) + brow('M-24,-474 q9,-4 18,-1') + brow('M6,-475 q9,-3 18,1') + lip('M-5,-427 q5,3 10,0');
  else s += open() + brow('M-24,-476 q9,-6 18,-2') + brow('M6,-478 q9,-4 18,2') + smile;
  return s;
}
const hairBack = (full) => `<path d="M-47,-470 C-52,-530 52,-530 47,-470 C54,-432 58,-398 50,-366 C${full ? '30,-356 -30,-356' : '36,-374 30,-384 28,-400 L-28,-400 C-30,-384 -36,-374'} -50,-366 C-58,-398 -54,-432 -47,-470Z" fill="${HAIR}" stroke="${HRL}" stroke-width="1.6" stroke-linejoin="round"/>`;
function head(o) {
  if (o.back) return hairBack(true) + `<path d="M-26,-500 q-12,50 -8,120 M4,-508 q10,60 2,136 M30,-496 q14,50 6,110" fill="none" stroke="${HRL}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
  return (o.noBackHair ? '' : hairBack(false)) +
    `<path d="M-35,-468 C-36,-506 36,-506 35,-468 C35,-440 20,-412 0,-408 C-20,-412 -35,-440 -35,-468Z" fill="${SKIN}" stroke="${SKO}" stroke-width="1.8" stroke-linejoin="round"/>` +
    face(o.expr, o.lx, o.ly) +
    `<path d="M3,-506 C-32,-514 -52,-486 -46,-434 C-44,-420 -41,-410 -38,-402 C-39,-436 -30,-470 3,-493Z" fill="${HAIR}"/>` +
    `<path d="M3,-506 C36,-514 52,-486 46,-434 C44,-420 41,-410 39,-402 C40,-438 32,-472 3,-493Z" fill="${HAIR}"/>` +
    `<path d="M-30,-494 q-11,16 -10,40" fill="none" stroke="${HRL}" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>`;
}
// Figur: Füße bei (0,0), y nach oben negativ, Höhe ≈ 510. aL = Arm links im Bild.
function person(o = {}) {
  const fix = (a, sx) => [[sx * 39, -392], ...a.slice(1)];
  const aL = o.aL ? fix(o.aL, -1) : [[-39, -392], [-49, -338], [-45, -286]], aR = o.aR ? fix(o.aR, 1) : [[39, -392], [49, -338], [45, -286]];
  const rot = `transform="rotate(${o.tilt || 0} 0 -410)"`;
  let s = '';
  if (!o.back) s += `<g ${rot}>${hairBack(false)}</g>`;
  // Beine und Schuhe
  s += `<path d="M-27,-155 L-5,-155 C-4,-110 -8,-70 -9,-30 L-19,-30 C-22,-70 -28,-110 -27,-155Z" fill="${SKIN}" stroke="${SKO}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M27,-155 L5,-155 C4,-110 8,-70 9,-30 L19,-30 C22,-70 28,-110 27,-155Z" fill="${SKIN}" stroke="${SKO}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M-9,-150 C-8,-110 -11,-70 -11,-32 L-14,-32 C-15,-70 -14,-110 -15,-150Z" fill="${SKS}" opacity=".7"/><path d="M5,-150 C5,-110 8,-70 9,-32 L12,-32 C11,-70 10,-110 11,-150Z" fill="${SKS}" opacity=".7"/>` +
    `<path d="M-21,-33 L-7,-33 L-5,-10 Q-4,0 -12,0 L-25,0 Q-30,-2 -26,-14Z" fill="${PANTS}" stroke="#3F66A8" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M21,-33 L7,-33 L5,-10 Q4,0 12,0 L25,0 Q30,-2 26,-14Z" fill="${PANTS}" stroke="#3F66A8" stroke-width="1.6" stroke-linejoin="round"/>`;
  // Rock
  s += `<path d="M-29,-292 L29,-292 C40,-262 42,-220 33,-152 L-33,-152 C-42,-220 -40,-262 -29,-292Z" fill="${PANTS}" stroke="#3F66A8" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M-22,-282 C-31,-250 -31,-210 -26,-162 L-19,-162 C-23,-210 -23,-250 -15,-282Z" fill="#27508E" opacity=".75"/>`;
  // Hals und Bluse
  if (!o.back) s += `<path d="M-9,-420 L9,-420 L11,-384 L-11,-384Z" fill="${SKIN}" stroke="${SKO}" stroke-width="1.8"/><path d="M-9,-416 Q0,-404 9,-416 L9,-409 Q0,-398 -9,-409Z" fill="${SKS}"/>`;
  s += `<path d="M-40,-398 C-28,-405 -16,-405 -10,-401 L0,-378 L10,-401 C16,-405 28,-405 40,-398 C44,-374 38,-344 31,-322 C28,-310 28,-300 29,-288 L-29,-288 C-28,-300 -28,-310 -31,-322 C-38,-344 -44,-374 -40,-398Z" fill="${TOP}" stroke="${BLO}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M26,-398 C41,-394 42,-370 34,-340 C30,-320 29,-300 29,-290 L19,-290 C19,-322 31,-360 26,-398Z" fill="${BLS}"/>`;
  if (o.back) s += `<path d="M-40,-398 C-28,-405 28,-405 40,-398 L38,-384 C20,-392 -20,-392 -38,-384Z" fill="${TOP}" stroke="${BLO}" stroke-width="2" stroke-linejoin="round"/>`;
  else s += `<path d="M-11,-404 L-25,-397 L-13,-377 L0,-380Z" fill="${TOP}" stroke="${BLO}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M11,-404 L25,-397 L13,-377 L0,-380Z" fill="${TOP}" stroke="${BLO}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M0,-378 V-296" stroke="${BLO}" stroke-width="1.6"/><circle cx="0" cy="-356" r="1.8" fill="${BLO}"/><circle cx="0" cy="-330" r="1.8" fill="${BLO}"/>`;
  s += `<g${o.headId ? ` id="${o.headId}"` : ''} ${rot}>${head({ ...o, noBackHair: true })}</g>`;
  s += limb(aL, 17, TOP) + limb(aR, 17, TOP) + (o.held || '') + hand(aL[2]) + hand(aR[2]) + (o.front || '');
  return `<g transform="translate(${o.x || 0},${o.y || 0}) scale(${o.s || 1})">${s}</g>`;
}
// Handy in Figur-Koordinaten (Rückseite oder Bildschirm zum Betrachter)
function phoneItem(x, y, o = {}) {
  const w = o.w || 46, h = o.h || 84;
  return `<g transform="rotate(${o.rot || 0} ${x} ${y})"><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="8" fill="#111B2E" stroke="${INK}" stroke-width="5"/>` +
    (o.screen ? `<rect x="${x - w / 2 + 5}" y="${y - h / 2 + 5}" width="${w - 10}" height="${h - 10}" rx="5" fill="#1A3A6E"/>` +
      `<image href="${LOGO}" x="${x - 9}" y="${y - 12}" width="18" height="22"/>`
      : `<circle cx="${x - w / 2 + 12}" cy="${y - h / 2 + 12}" r="5" fill="#3A4A66"/>`) + `</g>`;
}

// ---------------------------------------------------------------- Panels
let uid = 0;
function panel(w, h, bg, inner) {
  const id = 'cp' + (uid++);
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="overflow:visible; display:block">` +
    `<defs><clipPath id="${id}"><rect width="${w}" height="${h}" rx="10"/></clipPath></defs>` +
    `<rect x="-9" y="-9" width="${w + 18}" height="${h + 18}" rx="16" fill="#fff" stroke="${INK}" stroke-width="3"/>` +
    `<g clip-path="url(#${id})"><rect width="${w}" height="${h}" fill="${bg}"/>${inner}</g>` +
    `<rect width="${w}" height="${h}" rx="10" fill="none" stroke="${INK}" stroke-width="4"/></svg>`;
}
// Stil: aus den dicken Tuschelinien werden feine, weichere Konturen
const fine = (html) => html.replace(/stroke="#0A1424" stroke-width="([\d.]+)"/g, (m, n) => `stroke="#1B2942" stroke-width="${Math.max(1.5, n * 0.4).toFixed(2)}"`);
const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = fine(html); };

// Gemeinsame Definitionen (Raster, Weichzeichner, Sticker-Rand)
document.body.insertAdjacentHTML('afterbegin',
  `<svg width="0" height="0" style="position:absolute"><defs>` +
  `<pattern id="ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="7" cy="7" r="2.3" fill="#0A1424" opacity=".07"/></pattern>` +
  `<pattern id="htw" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="9" cy="9" r="3" fill="#fff" opacity=".07"/></pattern>` +
  `<filter id="blur6" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="7"/></filter>` +
  `<filter id="sticker" x="-25%" y="-25%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="7" result="d"/>` +
  `<feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
  `<radialGradient id="vig" cx="50%" cy="48%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".5"/></radialGradient>` +
  `<linearGradient id="boardG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C3D4EC"/></linearGradient>` +
  `<linearGradient id="backG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B3A68"/><stop offset="1" stop-color="#11233E"/></linearGradient>` +
  `<linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14294A"/><stop offset=".7" stop-color="#0A1526"/></linearGradient>` +
  `</defs></svg>`);

// ================================================================ Intro
// Einstellung A: Figur (von hinten) vor dem vollen Regal
(function shotA() {
  const rows = [330, 510, 690, 870];
  let s = `<rect x="-200" y="-200" width="2320" height="1480" fill="#2C5BA2"/>` +
    `<ellipse cx="480" cy="-60" rx="560" ry="230" fill="#fff" opacity=".10"/><ellipse cx="1480" cy="-60" rx="560" ry="230" fill="#fff" opacity=".10"/>`;
  s += shelf(-80, 2000, rows, 11, 1.2);
  // Deckenschild
  s += `<path d="M700,-10 V40 M1220,-10 V40" stroke="${INK}" stroke-width="5"/>` +
    `<rect x="600" y="36" width="720" height="92" rx="8" fill="#091322" stroke="${INK}" stroke-width="5"/>` +
    txt(960, 84, 'NAHRUNGSERGÄNZUNG', 54, { fill: '#fff' });
  // Boden
  s += `<rect x="-200" y="944" width="2320" height="340" fill="#11233E"/><path d="M-200,944 H2120" stroke="${INK}" stroke-width="5"/>`;
  for (let i = -6; i <= 6; i++) s += `<path d="M${960 + i * 190},944 L${960 + i * 330},1090" stroke="#fff" stroke-width="3" opacity=".07"/>`;
  s += `<path d="M-200,1010 H2120" stroke="#fff" stroke-width="3" opacity=".07"/>`;
  s += `<ellipse cx="1120" cy="1046" rx="160" ry="20" fill="${INK}" opacity=".4"/>`;
  s += person({ x: 1120, y: 1045, s: 1.15, back: true, headId: 'headA',
    aL: [[0, 0], [-74, -340], [-36, -296]], aR: [[0, 0], [86, -428], [40, -494]] });
  // Gedankenblasen
  const th = (cx, cy, w, h, inner, dots, tin) => pop(
    dots.map((d) => `<circle cx="${d[0]}" cy="${d[1]}" r="${d[2]}" fill="#fff" stroke="${INK}" stroke-width="5"/>`).join('') +
    cloud(cx, cy, w, h, inner), cx, cy, tin, { out: 5.6, bob: 5, ph: tin });
  // Bildzeichen statt Wörter: die Textkarte unten sagt "wie, wann und warum" bereits
  const icoHow = (x, y) => `<g transform="rotate(-28 ${x - 34} ${y})"><rect x="${x - 86}" y="${y - 24}" width="104" height="48" rx="24" fill="#fff" stroke="${INK}" stroke-width="5"/>` +
    `<path d="M${x - 34},${y - 24} h28 a24,24 0 0 1 0,48 h-28Z" fill="${BLUE}" stroke="${INK}" stroke-width="5"/></g>` +
    `<circle cx="${x + 56}" cy="${y + 20}" r="30" fill="${YEL}" stroke="${INK}" stroke-width="5"/><path d="M${x + 36},${y + 8} L${x + 76},${y + 32}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  const icoWhen = (x, y) => `<circle cx="${x}" cy="${y}" r="58" fill="#EAF2FF" stroke="${INK}" stroke-width="5"/>` +
    [0, 90, 180, 270].map((a) => `<path d="M${x},${y - 48} V${y - 38}" stroke="${INK}" stroke-width="4" stroke-linecap="round" transform="rotate(${a} ${x} ${y})"/>`).join('') +
    `<path d="M${x},${y} V${y - 34} M${x},${y} L${x + 24},${y + 14}" stroke="${BLUE}" stroke-width="7" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="6" fill="${INK}"/>`;
  s += th(770, 420, 300, 190, icoHow(770, 420), [[930, 480, 16], [972, 506, 10]], 1.65);
  s += th(1500, 400, 340, 190, icoWhen(1500, 402), [[1320, 470, 16], [1276, 500, 10]], 2.9);
  s += th(1150, 215, 380, 190, qmark(1150, 222, 120), [[1140, 330, 16], [1132, 372, 10]], 4.15);
  const cap = captionBox(70, 888, ['Nicht jeder weiß, wie, wann und warum', 'er Supplements einnehmen soll.'], 41, { rot: -1.2 });
  const over = `<rect width="1920" height="1080" fill="url(#vig)"/>` + '';
  set('shotA', `<svg id="svgA" viewBox="0 0 1920 1080" width="1920" height="1080" preserveAspectRatio="xMidYMid slice">${s}</svg>` +
    `<svg viewBox="0 0 1920 1080" width="1920" height="1080" style="position:absolute; left:0; top:0">${over}</svg>`);
})();

// Einstellung B: Nahaufnahme – zwei Produkte, keine Entscheidung. Dann das Handy.
(function shotB() {
  let s = `<rect x="-200" y="-200" width="2320" height="1480" fill="#2C5BA2"/>`;
  s += `<g filter="url(#blur6)">${shelf(-120, 2040, [300, 700, 1100], 23, 2.5)}</g>`;
  s += `<rect x="-200" y="-200" width="2320" height="1480" fill="${INK}" opacity=".34"/>`;
  const body = (o) => person({ x: 960, y: 1796, s: 3.0, ...o });
  // Pose 1: zwei Produkte abwägen
  const bl = `<g id="botL">${bottle('pill', PAL[2], -112, -382, 1.12)}</g>`, br = `<g id="botR">${bottle('jar', PAL[4], 112, -382, 1.12)}</g>`;
  s += `<g id="poseB">${body({ expr: 'confused', aL: [[0, 0], [-86, -322], [-112, -390]], aR: [[0, 0], [86, -322], [112, -390]], held: bl + br })}` +
    pop(qmark(560, 250, 150), 560, 250, 6.0, { out: 9.7, bob: 8, ph: 0 }) + pop(qmark(1370, 230, 150, LIGHT), 1370, 230, 6.6, { out: 9.7, bob: 8, ph: 2 }) + `</g>`;
  // Pose 2: Idee – das Handy
  const ph = `<rect x="1170" y="215" width="340" height="700" rx="46" fill="#111B2E" stroke="${INK}" stroke-width="11"/>` +
    `<rect x="1186" y="231" width="308" height="668" rx="32" fill="url(#scr)"/>` +
    `<image id="phLogo" href="${LOGO}" x="1286" y="415" width="108" height="130"/>` +
    `<text id="phName" x="1340" y="610" text-anchor="middle" font-family="'Segoe UI', sans-serif" font-size="46" font-weight="800" fill="#fff">VitaShift</text>` +
    `<ellipse cx="1196" cy="850" rx="30" ry="50" transform="rotate(-18 1196 850)" fill="${SKIN}" stroke="${SKO}" stroke-width="5"/>`;
  let rays = '';
  for (let i = 0; i < 9; i++) { const a = (-200 + i * 28) * Math.PI / 180; rays += `M${1340 + Math.cos(a) * 250},${565 + Math.sin(a) * 430} L${1340 + Math.cos(a) * 300},${565 + Math.sin(a) * 500} `; }
  s += `<g id="poseC" style="display:none"><g id="phRays"><path d="${rays}" stroke="${LIGHT}" stroke-width="12" stroke-linecap="round"/></g>` +
    body({ expr: 'wow', lx: 0.8, aL: [[0, 0], [-92, -350], [-100, -432]], aR: [[0, 0], [84, -330], [126, -300]] }) +
    `<g id="bulbC" opacity="0">${bulb(640, 250, 2.4)}</g>${ph}</g>`;
  const c1 = captionBox(64, 60, ['Wer unsicher ist, kauft nicht.'], 46, { rot: -1.2 });
  const c2 = captionBox(1856, 930, ['Oder das Falsche.'], 46, { rot: 1.2, anchor: 'end', fill: BLUE, color: '#fff' });
  s += `<rect id="vigB" width="1920" height="1080" fill="url(#vig)"/>`;
  set('shotB', `<svg id="svgB" viewBox="0 0 1920 1080" width="1920" height="1080" preserveAspectRatio="xMidYMid slice">${s}</svg>`);
})();

// ================================================================ Panels in den Kapiteln
// 01 · Profil
(function () {
  const badge = (x, y, inner, tin) => pop(`<circle cx="${x}" cy="${y}" r="40" fill="#fff" stroke="${INK}" stroke-width="4"/>${inner}`, x, y, tin, { bob: 3, ph: x });
  let s = person({ x: 120, y: 690, s: 1.28, expr: 'smile', ly: 0.9, aL: [[0, 0], [-58, -330], [-17, -350]], aR: [[0, 0], [58, -330], [17, -350]], held: phoneItem(0, -364, { w: 36, h: 62 }) });
  s += badge(270, 78, `<rect x="250" y="80" width="40" height="20" rx="4" fill="${BLUE}" stroke="${INK}" stroke-width="3"/><path d="M250,88 q5,5 10,0 q5,5 10,0 q5,5 10,0 q5,5 10,0" fill="none" stroke="#fff" stroke-width="2.5"/>` +
    `<path d="M270,80 V66" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M270,62 q-6,-8 0,-14 q6,6 0,14Z" fill="${YEL}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`, 17.3);
  s += badge(392, 66, `<circle cx="392" cy="56" r="13" fill="none" stroke="${BLUE}" stroke-width="6"/><path d="M392,69 V92 M381,81 H403" stroke="${BLUE}" stroke-width="6" stroke-linecap="round"/>`, 17.6);
  s += badge(300, 196, `<path d="M279,196 H321" stroke="${INK}" stroke-width="6"/><rect x="270" y="180" width="12" height="32" rx="4" fill="${BLUE}" stroke="${INK}" stroke-width="3"/><rect x="318" y="180" width="12" height="32" rx="4" fill="${BLUE}" stroke="${INK}" stroke-width="3"/>`, 17.9);
  s += badge(414, 178, `<path d="M414,168 C398,154 384,176 396,194 C404,204 410,198 414,198 C418,198 424,204 432,194 C444,176 430,154 414,168Z" fill="#EF4444" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M414,168 q2,-10 8,-14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M420,158 q10,-6 14,2 q-8,6 -14,-2Z" fill="${GREEN}" stroke="${INK}" stroke-width="2.5"/>`, 18.2);
  s += `<path d="M196,250 Q230,200 252,120 M204,262 Q250,240 268,214" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round" opacity=".55"/>`;
  set('pn1', panel(470, 290, SKY, s));
})();

// 02 · Ziele (Dreierstreifen)
(function () {
  // Schlaf
  let a = `<rect x="166" y="20" width="80" height="84" fill="#2C5BA2" stroke="${INK}" stroke-width="4"/><path d="M206,20V104M166,62H246" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M214,34 a16,16 0 1 0 14,24 a12,12 0 0 1 -14,-24Z" fill="${YEL}" stroke="${INK}" stroke-width="2.5"/>` +
    `<circle cx="184" cy="40" r="2.5" fill="#fff"/><circle cx="190" cy="82" r="2" fill="#fff"/><circle cx="232" cy="88" r="2.5" fill="#fff"/>`;
  a += `<rect x="6" y="112" width="26" height="140" rx="6" fill="#2C5BA2" stroke="${INK}" stroke-width="4"/>` +
    `<rect x="20" y="176" width="260" height="80" fill="#F1F5FB" stroke="${INK}" stroke-width="4"/>` +
    `<rect x="34" y="132" width="108" height="56" rx="24" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
  a += `<g transform="translate(92,158) rotate(-80) scale(.86) translate(0,455)">${head({ expr: 'sleep' })}</g>`;
  a += `<path d="M124,170 Q150,134 200,140 Q250,146 280,138 V260 H124Z" fill="${BLUE}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
    `<path d="M124,170 Q150,150 176,160 L172,186 Q148,176 124,196Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  [[112, 92, 24, 0], [136, 62, 32, 1], [104, 32, 42, 2]].forEach(([x, y, sz, i]) => {
    a += `<g class="sv" data-cx="${x}" data-cy="${y}" data-in="-9" data-bob="5" data-ph="${i * 1.3}">${txt(x, y, 'Z', sz, { fill: '#fff' })}</g>`;
  });
  set('pn2a', panel(265, 250, NAVY, a));
  // Energie
  let b = '';
  for (let i = 0; i < 12; i++) {
    const a0 = (i * 30) * Math.PI / 180, a1 = (i * 30 + 15) * Math.PI / 180;
    b += `<path d="M132,130 L${132 + Math.cos(a0) * 400},${130 + Math.sin(a0) * 400} L${132 + Math.cos(a1) * 400},${130 + Math.sin(a1) * 400}Z" fill="#fff" opacity=".42"/>`;
  }
  b += person({ x: 132, y: 590, s: 1.05, expr: 'happy', aL: [[0, 0], [-78, -418], [-72, -492]], aR: [[0, 0], [78, -418], [72, -492]] });
  b += `<g class="sv" data-cx="30" data-cy="60" data-in="-9" data-bob="4" data-ph="0">${sparkle(30, 66, 16, '#fff')}</g>` +
    `<g class="sv" data-cx="236" data-cy="40" data-in="-9" data-bob="4" data-ph="2">${sparkle(236, 44, 13, '#fff')}</g>` +
    '';
  set('pn2b', panel(265, 250, LIGHT, b));
  // Prüfungsphase
  let c = `<circle cx="218" cy="52" r="27" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M218,52 V34 M218,52 L231,58" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  c += person({ x: 118, y: 560, s: 1.0, expr: 'focus', ly: 0.9, aL: [[0, 0], [-56, -330], [-30, -300]], aR: [[0, 0], [56, -330], [30, -300]] });
  c += `<rect x="-10" y="186" width="290" height="80" fill="#2C5BA2" stroke="${INK}" stroke-width="4"/>`;
  c += `<path d="M62,186 L80,160 H160 L176,186Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M119,160 V186" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M88,170h22M88,178h18M130,170h22M130,178h16" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>`;
  c += `<rect x="186" y="170" width="70" height="16" rx="3" fill="${YEL}" stroke="${INK}" stroke-width="3.5"/><rect x="192" y="154" width="60" height="16" rx="3" fill="${BLUE}" stroke="${INK}" stroke-width="3.5"/>` +
    `<rect x="188" y="138" width="64" height="16" rx="3" fill="${GREEN}" stroke="${INK}" stroke-width="3.5"/>`;
  set('pn2c', panel(265, 250, '#D4EEE6', c));
})();

// 03 · Vertrauen: Figur als Sticker neben der Empfehlungskarte
(function () {
  const fig = `<g filter="url(#sticker)">${person({ x: 180, y: 566, s: 0.82, expr: 'wow', lx: -1,
    aL: [[0, 0], [-88, -394], [-142, -412]], aR: [[0, 0], [70, -340], [34, -296]] })}</g>`;
  const bub = pop(speech(150, 66, 132, 56, [150, 150], txt(150, 68, 'Ah, deshalb!', 36)), 150, 80, 42.2, { out: 44.9 });
  set('pn3', `<svg viewBox="0 0 290 580" width="290" height="580" style="overflow:visible; display:block">${fig}${bub}</svg>`);
})();

// 04 · Conversion (Dreierstreifen)
(function () {
  let a = person({ x: 135, y: 574, s: 1.0, expr: 'confused', aL: [[0, 0], [-70, -340], [-104, -388]], aR: [[0, 0], [70, -340], [104, -388]] });
  a += `<g class="sv" data-cx="42" data-cy="52" data-in="-9" data-bob="4" data-ph="0">${qmark(42, 56, 62)}</g>` +
    `<g class="sv" data-cx="226" data-cy="44" data-in="-9" data-bob="4" data-ph="2">${qmark(228, 48, 50, LIGHT)}</g>`;
  set('pn4a', panel(270, 240, '#C9D8EC', a));
  let b = person({ x: 135, y: 574, s: 1.0, expr: 'wow', ly: 0.8, aL: [[0, 0], [-58, -330], [-17, -350]], aR: [[0, 0], [58, -330], [17, -350]], held: phoneItem(0, -364, { w: 36, h: 62 }) });
  b += `<g class="sv" data-cx="228" data-cy="60" data-in="47.9" data-pop="1">${bulb(228, 62, 0.8)}</g>`;
  b += `<g class="sv" data-cx="40" data-cy="70" data-in="-9" data-bob="4" data-ph="1">${sparkle(40, 74, 14, '#fff')}</g>`;
  set('pn4b', panel(270, 240, SKY, b));
  const bag = `<g transform="translate(-44,-34)"><path d="M118,-430 q0,-34 24,-34 q24,0 24,34" fill="none" stroke="${INK}" stroke-width="5"/>` +
    `<path d="M96,-426 H188 L196,-316 H88Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` + check(142, -368, 26) + `</g>`;
  let c = '';
  [[30, 40, BLUE], [66, 86, YEL], [236, 34, GREEN], [214, 96, BLUE], [100, 26, LIGHT], [246, 150, YEL], [22, 140, '#fff']].forEach(([x, y, col], i) => {
    c += `<rect class="sv" data-cx="${x}" data-cy="${y}" data-in="-9" data-bob="5" data-ph="${i}" x="${x - 7}" y="${y - 4}" width="14" height="8" rx="2" fill="${col}" stroke="${INK}" stroke-width="2.5" transform="rotate(${i * 40} ${x} ${y})"/>`;
  });
  c += person({ x: 104, y: 574, s: 1.0, expr: 'happy', aL: [[0, 0], [-78, -362], [-86, -430]], aR: [[0, 0], [80, -410], [98, -468]], held: bag });
  set('pn4c', panel(270, 240, '#D4EEE6', c));
  const arrow = `<svg viewBox="0 0 56 60" width="44" height="47" style="overflow:visible; display:block">` +
    `<path d="M6,20 H30 V6 L54,30 L30,54 V40 H6Z" fill="${LIGHT}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></svg>`;
  set('ar4a', arrow); set('ar4b', arrow);
})();

// 05 · Bindung: Einnahme am Morgen, Kalender mit Häkchen
(function () {
  let s = `<rect x="22" y="22" width="150" height="130" fill="${SKY}" stroke="${INK}" stroke-width="4"/><circle cx="62" cy="62" r="24" fill="${YEL}" stroke="${INK}" stroke-width="3.5"/>` +
    `<path d="M97,22V152M22,87H172" stroke="${INK}" stroke-width="4"/><rect x="14" y="150" width="166" height="12" rx="3" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
  s += `<rect x="352" y="22" width="150" height="156" rx="6" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="352" y="22" width="150" height="30" rx="6" fill="${BLUE}" stroke="${INK}" stroke-width="4"/>` +
    `<circle cx="384" cy="22" r="5" fill="${INK}"/><circle cx="470" cy="22" r="5" fill="${INK}"/>`;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x = 374 + c * 35, y = 76 + r * 36, i = r * 4 + c;
    s += `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="4" fill="#EEF3FA" stroke="${INK}" stroke-width="2"/>`;
    if (i < 10) s += `<g class="sv" data-cx="${x}" data-cy="${y}" data-in="${57.2 + i * 0.16}" data-pop="1">${check(x, y, 10)}</g>`;
  }
  const glass = `<g transform="translate(-26,-70)"><path d="M92,-398 H132 L127,-346 H97Z" fill="#DDF1FF" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M95,-376 H129 L127,-350 H97Z" fill="#8FC1FF"/></g>`;
  const caps = `<g transform="translate(22,-60) rotate(-30 -96 -388)"><rect x="-116" y="-397" width="40" height="18" rx="9" fill="#fff" stroke="${INK}" stroke-width="4"/>` +
    `<path d="M-96,-397 h11 a9,9 0 0 1 0,18 h-11Z" fill="${BLUE}" stroke="${INK}" stroke-width="4"/></g>`;
  s += person({ x: 262, y: 668, s: 1.2, expr: 'happy', aL: [[0, 0], [-78, -352], [-74, -416]], aR: [[0, 0], [80, -350], [86, -410]], held: glass + caps });
  s += `<rect x="-10" y="252" width="540" height="60" fill="#2C5BA2" stroke="${INK}" stroke-width="4"/>` + bottle('pill', PAL[1], 66, 252, 0.95) + bottle('jar', PAL[2], 124, 252, 0.9);
  set('pn5', panel(520, 290, '#EAF2FF', s));
})();

// Abschluss: dieselbe Kundin, jetzt mit einer sicheren Entscheidung
(function () {
  let s = `<rect width="760" height="600" fill="#2C5BA2"/>` + shelf(-40, 800, [150, 372, 594], 37, 1.5) + `<rect width="760" height="600" fill="${INK}" opacity=".22"/>`;
  const bt = bottle('pill', PAL[1], 110, -468, 0.95);
  s += person({ x: 372, y: 1010, s: 1.75, expr: 'happy', aL: [[0, 0], [-80, -340], [-88, -402]], aR: [[0, 0], [88, -410], [110, -476]],
    held: bt + phoneItem(-90, -432, { screen: true, w: 40, h: 72, rot: -8 }) });
  s += `<g class="sv" data-cx="664" data-cy="150" data-in="66.0" data-pop="1">${check(664, 150, 46)}</g>`;
  s += `<g class="sv" data-cx="500" data-cy="110" data-in="-9" data-bob="5" data-ph="0">${sparkle(500, 116, 22, YEL)}</g>` +
    `<g class="sv" data-cx="690" data-cy="300" data-in="-9" data-bob="5" data-ph="2">${sparkle(690, 306, 16, '#fff')}</g>`;
  set('pn6', panel(760, 600, '#2C5BA2', s));
})();

// ================================================================ Animation
const clamp = (x) => Math.max(0, Math.min(1, x));
const eio = (x) => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backOut = (x) => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const T_WIPE = 5.4, T_IDEA = 9.775, Z0 = 10.4, Z1 = 12.2;
const svs = [...document.querySelectorAll('.sv')];
const $ = (id) => document.getElementById(id);

// ================================================================ Story-Szenen (Zeit = Videozeit, nicht die Kapitelzeit)
const scene = (id, inner) => set(id, `<svg viewBox="0 0 1920 1080" width="1920" height="1080" preserveAspectRatio="xMidYMid slice">${inner}<rect width="1920" height="1080" fill="url(#vig)"/></svg>`);
const cup = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M26,-58 q30,0 30,22 q0,22 -30,22" fill="none" stroke="#fff" stroke-width="10"/><path d="M26,-58 q30,0 30,22 q0,22 -30,22" fill="none" stroke="${INK}" stroke-width="3"/>` +
  `<path d="M-32,-80 H32 L26,0 H-26Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M14,-76 H28 L23,-4 H12Z" fill="${INK}" opacity=".1"/><ellipse cx="0" cy="-80" rx="32" ry="7" fill="#6B4A3A" stroke="${INK}" stroke-width="4"/></g>`;

// 1 · Nachts wach
(function () {
  let s = `<rect width="1920" height="1080" fill="#0E1D38"/><rect y="880" width="1920" height="200" fill="#091322"/>`;
  s += `<rect x="130" y="110" width="400" height="430" rx="8" fill="#1B3A68" stroke="${INK}" stroke-width="10"/><path d="M330,110 V540 M130,325 H530" stroke="${INK}" stroke-width="8"/>` +
    `<path d="M430,170 a52,52 0 1 0 46,78 a40,40 0 0 1 -46,-78Z" fill="${YEL}" stroke="${INK}" stroke-width="4"/>` +
    [[190, 180, 5], [250, 260, 4], [200, 420, 5], [420, 440, 4], [470, 380, 3], [280, 470, 3]].map((c) => `<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}" fill="#fff"/>`).join('') +
    `<path d="M130,540 L530,540 L900,1080 L-80,1080Z" fill="#7FB0FF" opacity=".07"/>`;
  // Nachttisch mit Wecker
  s += `<rect x="250" y="700" width="230" height="200" rx="8" fill="#27508E" stroke="${INK}" stroke-width="6"/><path d="M250,790 H480" stroke="${INK}" stroke-width="5"/><circle cx="365" cy="745" r="9" fill="#B8D4F6" stroke="${INK}" stroke-width="3"/>` +
    `<rect x="262" y="596" width="206" height="104" rx="16" fill="#3A8BFF" opacity=".25" filter="url(#blur6)"/>` +
    `<rect x="272" y="606" width="186" height="94" rx="14" fill="#091322" stroke="${INK}" stroke-width="6"/>` +
    `<text x="322" y="655" text-anchor="middle" dominant-baseline="central" font-family="Consolas, monospace" font-size="62" font-weight="700" fill="#7FB0FF">3</text>` +
    `<text id="n1Colon" x="353" y="650" text-anchor="middle" dominant-baseline="central" font-family="Consolas, monospace" font-size="62" font-weight="700" fill="#7FB0FF">:</text>` +
    `<text x="404" y="655" text-anchor="middle" dominant-baseline="central" font-family="Consolas, monospace" font-size="62" font-weight="700" fill="#7FB0FF">00</text>`;
  // Bett
  s += `<rect x="560" y="420" width="70" height="470" rx="14" fill="#2C5BA2" stroke="${INK}" stroke-width="8"/>` +
    `<rect x="600" y="690" width="1250" height="150" fill="#F1F5FB" stroke="${INK}" stroke-width="8"/><rect x="600" y="836" width="1250" height="60" fill="#2C5BA2" stroke="${INK}" stroke-width="8"/>` +
    `<rect x="640" y="560" width="330" height="150" rx="60" fill="#fff" stroke="${INK}" stroke-width="8"/>`;
  s += `<g id="n1Head" transform="translate(818,640) rotate(-78) scale(2.5) translate(0,455)">${head({ expr: 'focus', ly: -0.6 })}</g>`;
  s += `<path d="M905,690 Q1000,575 1180,596 Q1480,630 1850,560 V842 H905Z" fill="${BLUE}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
    `<path d="M905,690 Q990,620 1090,640 L1076,722 Q990,700 905,760Z" fill="#fff" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
    `<path d="M1240,640 Q1400,700 1600,650 M1300,740 Q1500,780 1760,720" fill="none" stroke="#0E4FD0" stroke-width="6" stroke-linecap="round" opacity=".6"/>`;
  s += `<rect width="1920" height="1080" fill="#050B18" opacity=".28"/>`;
  scene('st1', s);
})();

// 2 · Nachmittags im Büro
(function () {
  let s = `<rect width="1920" height="1080" fill="${SKY}"/>`;
  s += `<rect x="1180" y="90" width="620" height="420" rx="8" fill="#EAF2FF" stroke="${INK}" stroke-width="10"/><path d="M1490,90 V510" stroke="${INK}" stroke-width="8"/>` +
    `<circle cx="1640" cy="210" r="62" fill="${YEL}" stroke="${INK}" stroke-width="4"/><path d="M1180,430 q150,-70 310,-10 q160,60 310,-20 V510 H1180Z" fill="#fff" opacity=".8"/>`;
  s += `<circle cx="330" cy="230" r="92" fill="#fff" stroke="${INK}" stroke-width="10"/>` +
    [0, 90, 180, 270].map((a) => `<path d="M330,152 V168" stroke="${INK}" stroke-width="7" stroke-linecap="round" transform="rotate(${a} 330 230)"/>`).join('') +
    `<path d="M330,230 L372,196 M330,230 V290" stroke="${BLUE}" stroke-width="10" stroke-linecap="round"/><circle cx="330" cy="230" r="9" fill="${INK}"/>`;
  // Bildschirm
  s += `<rect x="1330" y="700" width="34" height="80" fill="#31425F" stroke="${INK}" stroke-width="6"/><rect x="1130" y="420" width="440" height="290" rx="14" fill="#11233E" stroke="${INK}" stroke-width="8"/>` +
    `<rect x="1150" y="440" width="400" height="250" rx="6" fill="#EAF2FF"/>` +
    [0, 1, 2, 3, 4, 5].map((i) => `<rect x="1172" y="${464 + i * 36}" width="${[330, 250, 350, 200, 300, 260][i]}" height="16" rx="5" fill="${i % 3 ? '#B8D4F6' : '#7FB0FF'}"/>`).join('');
  s += person({ x: 860, y: 1500, s: 2.4, expr: 'sleep', tilt: 12, headId: 'n2Head', aL: [[0, 0], [-84, -306], [-40, -412]], aR: [[0, 0], [86, -310], [30, -306]] });
  s += `<rect x="-20" y="780" width="1960" height="320" fill="#2C5BA2" stroke="${INK}" stroke-width="8"/><rect x="-20" y="780" width="1960" height="34" fill="#4A78C2" stroke="${INK}" stroke-width="6"/>`;
  s += cup(300, 782, 1.25) + cup(420, 782, 1.25) + cup(1010, 782, 1.5) + `<ellipse cx="300" cy="700" rx="0" ry="0"/>`;
  s += `<path id="n2Steam" d="M990,640 q-20,-26 0,-52 q20,-26 0,-52 M1036,650 q-20,-26 0,-52 q20,-26 0,-52" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".8"/>`;
  [[1010, 330, 60, 0], [1080, 240, 82, 1], [1170, 130, 110, 2]].forEach(([x, y, sz, i]) => { s += `<g id="n2Z${i}">${txt(x, y, 'Z', sz, { fill: '#fff' })}</g>`; });
  scene('st2', s);
})();

// 3 · Abends auf dem Sofa
(function () {
  let s = `<rect width="1920" height="1080" fill="#162E52"/><rect y="900" width="1920" height="180" fill="#0E1D38"/><path d="M0,900 H1920" stroke="${INK}" stroke-width="8"/>`;
  // Stehlampe
  s += `<path d="M1660,300 L1500,1080 H1900 L1760,300Z" fill="${YEL}" opacity=".10"/><rect x="1702" y="300" width="14" height="600" fill="#31425F" stroke="${INK}" stroke-width="5"/>` +
    `<ellipse cx="1709" cy="902" rx="70" ry="14" fill="#31425F" stroke="${INK}" stroke-width="5"/><path d="M1640,300 L1670,180 H1750 L1780,300Z" fill="#F7C873" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
  // Flur: Sporttasche und Schuhe bleiben stehen
  s += `<rect x="90" y="200" width="330" height="700" fill="#11233E" stroke="${INK}" stroke-width="10"/><circle cx="382" cy="560" r="12" fill="#B8D4F6" stroke="${INK}" stroke-width="4"/>` +
    `<path d="M180,800 q95,-80 190,0" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M180,800 q95,-80 190,0" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>` +
    `<rect x="120" y="790" width="310" height="130" rx="44" fill="${BLUE}" stroke="${INK}" stroke-width="8"/><rect x="120" y="836" width="310" height="22" fill="#fff" stroke="${INK}" stroke-width="5"/>` +
    `<path d="M452,920 h96 q10,-22 -22,-30 l-34,-22 h-40Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M452,920 h96" stroke="${GREEN}" stroke-width="10"/>`;
  // Sofa und Lena
  s += `<rect x="640" y="470" width="900" height="380" rx="60" fill="#2C5BA2" stroke="${INK}" stroke-width="8"/>`;
  s += person({ x: 1080, y: 1420, s: 2.1, expr: 'confused', lx: -0.8, ly: -0.9, tilt: -7, aL: [[0, 0], [-70, -324], [-26, -306]], aR: [[0, 0], [70, -324], [24, -300]] });
  s += `<rect x="600" y="770" width="980" height="170" rx="40" fill="#3A6CB8" stroke="${INK}" stroke-width="8"/><rect x="560" y="640" width="130" height="300" rx="50" fill="#2C5BA2" stroke="${INK}" stroke-width="8"/>` +
    `<rect x="1490" y="640" width="130" height="300" rx="50" fill="#2C5BA2" stroke="${INK}" stroke-width="8"/>` +
    `<rect x="590" y="920" width="1000" height="70" rx="12" fill="#27508E" stroke="${INK}" stroke-width="8"/><rect x="-20" y="988" width="1960" height="120" fill="#0E1D38"/>`;
  // Gedankenknäuel
  let sp = ''; for (let i = 0; i < 260; i++) { const a = i * 0.21; sp += `${i ? ' L' : 'M'}${(128 * Math.sin(a * 1.3 + 0.5) * Math.cos(a * 0.31)).toFixed(1)},${(64 * Math.sin(a * 1.7) * Math.cos(a * 0.23 + 1)).toFixed(1)}`; }
  s += `<g id="n3Cloud"><circle cx="1020" cy="330" r="16" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="984" cy="286" r="24" fill="#fff" stroke="${INK}" stroke-width="5"/>` +
    cloud(880, 170, 440, 230, `<g transform="translate(880,170)"><g id="n3Knot"><path d="${sp}" fill="none" stroke="#162E52" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></g>`) + `</g>`;
  scene('st3', s);
})();

// 4 · Gute und schlechte Tage: woran lag es?
(function () {
  let s = `<rect width="1920" height="1080" fill="#EAF2FF"/><rect y="930" width="1920" height="150" fill="#B8D4F6"/><path d="M0,930 H1920" stroke="${INK}" stroke-width="6"/>`;
  s += `<rect x="776" y="126" width="1010" height="760" rx="26" fill="${INK}" opacity=".14"/><rect x="760" y="110" width="1010" height="760" rx="26" fill="#fff" stroke="${INK}" stroke-width="8"/>` +
    `<path d="M760,220 V136 a26,26 0 0 1 26,-26 H1744 a26,26 0 0 1 26,26 V220Z" fill="${BLUE}" stroke="${INK}" stroke-width="8"/>` +
    [900, 1265, 1630].map((x) => `<rect x="${x - 12}" y="76" width="24" height="70" rx="12" fill="#C9D3E6" stroke="${INK}" stroke-width="6"/>`).join('');
  const good = [[0, 0, 1, 0, 0, 1, 0], [0, 1, 1, 0, 1, 1, 0], [1, 1, 1, 1, 1, 1, 1], [1, 0, 1, 1, 0, 1, 0]];
  s += `<rect x="872" y="556" width="880" height="140" rx="20" fill="#FDF0CF"/>`;
  good.forEach((row, r) => row.forEach((g, c) => {
    const x = 940 + c * 124, y = 310 + r * 158;
    s += `<rect x="${x - 50}" y="${y - 58}" width="100" height="116" rx="14" fill="${r === 2 ? '#FFF8E6' : '#F1F5FB'}" stroke="${INK}" stroke-width="3"/>`;
    s += `<g class="n4Day" data-i="${r * 7 + c}" data-cx="${x}" data-cy="${y}">` + (g ? check(x, y, 30)
      : `<circle cx="${x}" cy="${y}" r="30" fill="#EF4444" stroke="${INK}" stroke-width="5"/><path d="M${x - 13},${y - 13} L${x + 13},${y + 13} M${x + 13},${y - 13} L${x - 13},${y + 13}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`) + `</g>`;
  }));
  // Zeichen am Rand: seit hier die Kapsel – und in dieser Woche der Urlaub
  s += `<g id="n4Pill"><g transform="rotate(-28 826 468)"><rect x="786" y="448" width="80" height="40" rx="20" fill="#fff" stroke="${INK}" stroke-width="6"/><path d="M826,448 h20 a20,20 0 0 1 0,40 h-20Z" fill="${BLUE}" stroke="${INK}" stroke-width="6"/></g></g>`;
  s += `<g id="n4Sun"><path d="M776,640 a50,50 0 0 1 100,0Z" fill="${YEL}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M826,590 V690" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M776,640 q12,-14 25,0 q12,-14 25,0 q12,-14 25,0 q12,-14 25,0" fill="none" stroke="${INK}" stroke-width="4"/></g>`;
  s += `<ellipse cx="400" cy="1002" rx="170" ry="20" fill="${INK}" opacity=".18"/>`;
  s += person({ x: 400, y: 1000, s: 1.72, expr: 'confused', lx: 1, ly: -0.3, headId: 'n4Head', aL: [[0, 0], [-74, -334], [-70, -278]], aR: [[0, 0], [76, -330], [30, -404]] });
  s += `<g id="n4Q1">${qmark(640, 300, 150)}</g><g id="n4Q2">${qmark(668, 640, 120, LIGHT)}</g>`;
  scene('st4', s);
})();

// 5 · Sie geht – ohne etwas zu kaufen
(function () {
  let s = `<rect x="-200" y="-200" width="2320" height="1480" fill="#2C5BA2"/>` + shelf(-80, 2000, [330, 510, 690, 870], 11, 1.2);
  s += `<rect x="-200" y="944" width="2320" height="340" fill="#11233E"/><path d="M-200,944 H2120" stroke="${INK}" stroke-width="5"/>`;
  for (let i = -6; i <= 6; i++) s += `<path d="M${960 + i * 190},944 L${960 + i * 330},1090" stroke="#fff" stroke-width="3" opacity=".07"/>`;
  s += `<rect x="-200" y="-200" width="2320" height="1480" fill="${INK}" opacity=".3"/>`;
  // leerer Einkaufskorb bleibt stehen
  s += `<ellipse cx="820" cy="1046" rx="150" ry="16" fill="${INK}" opacity=".45"/><path d="M730,930 q90,-150 180,0" fill="none" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M730,930 q90,-150 180,0" fill="none" stroke="#C9D3E6" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M690,926 H950 L926,1040 H714Z" fill="#EAF2FF" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M690,926 H950 L946,946 H694Z" fill="${BLUE}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` +
    [740, 790, 840, 890].map((x) => `<path d="M${x},950 L${x + (x - 815) * -0.12},1034" stroke="${INK}" stroke-width="4" opacity=".5"/>`).join('') + `<path d="M702,990 H938" stroke="${INK}" stroke-width="4" opacity=".5"/>`;
  s += `<g id="n5Walk"><ellipse cx="0" cy="1048" rx="150" ry="18" fill="${INK}" opacity=".4"/>` +
    person({ x: 0, y: 1045, s: 1.15, back: true, aL: [[0, 0], [-50, -338], [-58, -284]], aR: [[0, 0], [50, -338], [42, -286]] }) + `</g>`;
  scene('st5', s);
})();

const ST = [['st1', 0, 4.6], ['st2', 4.6, 7.8], ['st3', 7.8, 13.4], ['st4', 25.0, 31.0], ['st5', 31.0, 36.9]];
window.renderStory = function (T) {
  for (const [id, a, b] of ST) {
    const el = document.getElementById(id), on = T >= a - 0.2 && T < b + 0.35;
    el.style.display = on ? 'block' : 'none';
    if (!on) continue;
    // weich ein- und ausblenden, dazu eine langsame Kamerafahrt
    el.style.opacity = (a === 0 ? 1 : clamp((T - (a - 0.2)) / 0.4)) * (1 - clamp((T - (b - 0.05)) / 0.4));
    el.style.transform = `scale(${1.02 + 0.05 * clamp((T - a) / (b - a))})`;
  }
  const g = (id) => document.getElementById(id);
  g('n1Colon').setAttribute('opacity', Math.sin(T * Math.PI * 2) > 0 ? 1 : 0.25);
  g('n1Head').querySelector('.pupils').setAttribute('transform', `translate(${Math.sin(T * 1.3) * 3},0)`);
  g('n2Head').setAttribute('transform', `rotate(${12 + Math.sin((T - 4.6) * 2.1) * 5 + clamp((T - 6.6)) * 6} 0 -410)`);
  g('n2Steam').setAttribute('transform', `translate(0,${Math.sin(T * 2) * 5})`);
  for (let i = 0; i < 3; i++) { const p = ((T - 4.6) * 0.5 + (2 - i) * 0.33) % 1; g('n2Z' + i).setAttribute('opacity', Math.sin(p * Math.PI)); g('n2Z' + i).setAttribute('transform', `translate(${p * 14},${-p * 26})`); }
  g('n3Knot').setAttribute('transform', `rotate(${Math.sin(T * 1.1) * 14}) scale(${1 + Math.sin(T * 2.3) * 0.06})`);
  g('n3Cloud').setAttribute('transform', `translate(0,${Math.sin(T * 1.6) * 6})`);
  for (const d of document.querySelectorAll('.n4Day')) {
    const p = backOut((T - (25.25 + (+d.dataset.i) * 0.075)) / 0.35), cx = d.dataset.cx, cy = d.dataset.cy;
    d.setAttribute('opacity', clamp(p * 3)); d.setAttribute('transform', `translate(${cx},${cy}) scale(${Math.max(0.01, p)}) translate(${-cx},${-cy})`);
  }
  const pulse = (id, t0, cx, cy) => { const k = clamp((T - t0) / 0.3), b = 1 + 0.16 * Math.max(0, Math.sin((T - t0) * 5)) * clamp(1.6 - (T - t0));
    g(id).setAttribute('opacity', k); g(id).setAttribute('transform', `translate(${cx},${cy}) scale(${k * b}) translate(${-cx},${-cy})`); };
  pulse('n4Pill', 27.6, 826, 468); pulse('n4Q1', 27.9, 640, 300); pulse('n4Sun', 29.3, 826, 640); pulse('n4Q2', 29.6, 668, 640);
  g('n4Head').setAttribute('transform', `rotate(${Math.sin(T * 1.4) * 5} 0 -410)`);
  const w = eio((T - 31.4) / 5.6);
  g('n5Walk').setAttribute('transform', `translate(${1180 + w * 640},${Math.abs(Math.sin(T * 5.2)) * -7 * (w > 0 && w < 1 ? 1 : 0)})`);
};

window.renderComic = function (t) {
  // Einzelteile: aufpoppen, schweben
  for (const el of svs) {
    const tin = parseFloat(el.dataset.in), tout = parseFloat(el.dataset.out ?? 999);
    const cx = +el.dataset.cx, cy = +el.dataset.cy;
    const p = backOut((t - tin) / 0.42), q = eio((t - tout) / 0.25);
    el.setAttribute('opacity', clamp((t - tin) / 0.12) * (1 - q));
    const sc = tin < 0 ? 1 : Math.max(0.01, (0.3 + 0.7 * p) * (1 - 0.3 * q));
    const bob = el.dataset.bob ? Math.sin((window.RT ?? t) * 2.2 + parseFloat(el.dataset.ph || 0)) * parseFloat(el.dataset.bob) : 0;
    const own = el.tagName === 'rect' ? ` rotate(${(parseFloat(el.dataset.ph) || 0) * 40} ${cx} ${cy})` : '';
    el.setAttribute('transform', `translate(${cx},${cy + bob}) scale(${sc}) translate(${-cx},${-cy})${own}`);
  }

  const A = $('shotA'), B = $('shotB'), W = $('wipe');
  // Einstellung A: langsame Kamerafahrt, Kopf wandert ratlos hin und her
  A.style.display = t < T_WIPE + 0.4 ? 'block' : 'none';
  if (t < T_WIPE + 0.4) {
    const k = eio(t / 5.6) * 0.11, w = 1920 * (1 - k);
    $('svgA').setAttribute('viewBox', `${(1920 - w) * 0.56} ${(1080 - w * 0.5625) * 0.22} ${w} ${w * 0.5625}`);
    $('headA').setAttribute('transform', `rotate(${Math.sin((window.RT ?? t) * 1.9) * 8} 0 -410)`);
  }
  // Schräger Bildwechsel zu B
  const pw = eio((t - (T_WIPE - 0.28)) / 0.56);
  const poly = (p) => { const xt = 1920 * (1.25 - 1.55 * p); return `polygon(${xt}px 0, 1920px 0, 1920px 1080px, ${xt - 300}px 1080px)`; };
  const bOn = t >= T_WIPE - 0.3 && t < Z1 + 0.45;
  B.style.display = bOn ? 'block' : 'none';
  W.style.display = pw > 0 && pw < 1 ? 'block' : 'none';
  if (bOn) {
    B.style.clipPath = pw < 1 ? poly(pw) : 'none';
    W.style.clipPath = poly(Math.min(1, pw + 0.035));
    const idea = t >= T_IDEA;
    $('poseB').style.display = idea ? 'none' : 'block';
    $('poseC').style.display = idea ? 'block' : 'none';
    // Blick und Produkte wandern abwechselnd
    const sw = Math.sin((window.RT ?? t) * 2.6);
    B.querySelector('#poseB .pupils').setAttribute('transform', `translate(${sw * 4.5},0)`);
    $('botL').setAttribute('transform', `translate(0,${Math.max(0, -sw) * -16})`);
    $('botR').setAttribute('transform', `translate(0,${Math.max(0, sw) * -16})`);
    // Idee: Figur federt kurz, Glühbirne und Strahlen
    const pi = backOut((t - T_IDEA) / 0.45);
    $('poseC').setAttribute('transform', `translate(0,${(1 - pi) * 40})`);
    $('bulbC').setAttribute('transform', `translate(640,250) scale(${0.2 + 0.8 * pi}) translate(-640,-250)`);
    $('phRays').setAttribute('opacity', clamp((t - T_IDEA) / 0.2) * (0.55 + 0.45 * Math.sin(t * 9)) * (1 - clamp((t - Z0) / 0.4)));
    // Zoom auf den Handybildschirm
    const z = eio((t - Z0) / (Z1 - Z0));
    const w = 1920 * Math.pow(300 / 1920, z), k = (1920 - w) / (1920 - 300);
    $('svgB').setAttribute('viewBox', `${1190 * k} ${425.3 * k} ${w} ${w * 0.5625}`);
    const px = 130 + 70 * z, hgt = px * w / 1920, wid = hgt * 304 / 367;
    const L = $('phLogo');
    L.setAttribute('x', 1340 - wid / 2); L.setAttribute('y', 480 - hgt / 2); L.setAttribute('width', wid); L.setAttribute('height', hgt);
    $('phName').setAttribute('opacity', 1 - clamp(z * 3));
    $('vigB').setAttribute('opacity', 1 - z);
    B.style.opacity = 1 - clamp((t - (Z1 - 0.05)) / 0.4);
  }
};
})();
