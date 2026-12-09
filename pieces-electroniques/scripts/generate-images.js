// Génère une illustration SVG de départ pour chaque produit du catalogue.
// Usage : npm run images
// Remplacez ensuite ces visuels par de vraies photos depuis le back-office.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedProducts } from '../src/catalog-seed.js';

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/images/products');
fs.mkdirSync(outDir, { recursive: true });

const GOLD = '#c9a227';
const PIN = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${GOLD}"/>`;

const shadow = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="8" fill="#000" opacity=".12"/>`;

const pinRow = (x0, y, count, step) =>
  Array.from({ length: count }, (_, i) => PIN(x0 + i * step, y)).join('');

const drawBoard = ({ color, label, usb, antenna, small }) => {
  const w = small ? 150 : 230;
  const h = small ? 110 : 170;
  const x = (400 - w) / 2;
  const y = (300 - h) / 2 - 6;
  const chipW = small ? 50 : 70;
  const chipH = small ? 36 : 46;
  const parts = [
    shadow(200, y + h + 12, w / 2),
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${color}"/>`,
    pinRow(x + 12, y + 10, Math.floor((w - 24) / 14), 14),
    pinRow(x + 12, y + h - 10, Math.floor((w - 24) / 14), 14),
    `<rect x="${200 - chipW / 2}" y="${y + h / 2 - chipH / 2}" width="${chipW}" height="${chipH}" rx="4" fill="#111"/>`,
    `<text x="200" y="${y + h / 2 + 4}" text-anchor="middle" font-family="Arial,sans-serif" font-size="${small ? 11 : 13}" font-weight="700" fill="#fff">${label}</text>`,
  ];
  if (usb) {
    parts.push(`<rect x="${x - 14}" y="${y + h / 2 - 18}" width="26" height="36" rx="3" fill="#bfc5cd"/>`);
  }
  if (antenna) {
    parts.push(`<rect x="${x + w - 58}" y="${y + h - 52}" width="50" height="46" fill="#d9a441" opacity=".85"/>`);
    parts.push(`<path d="M${x + w - 58} ${y + h - 52} l 0 -10 M${x + w - 8} ${y + h - 52} l 0 -10" stroke="#d9a441" stroke-width="2"/>`);
  }
  return parts.join('');
};

const drawResistors = () => {
  const specs = [
    { x: 120, y: 120, r: -12, bands: ['#8b4513', '#000', '#ff0000', '#c9a227'] },
    { x: 260, y: 100, r: 8, bands: ['#ffa500', '#ffa500', '#ff0000', '#c9a227'] },
    { x: 200, y: 170, r: -4, bands: ['#008000', '#0000ff', '#8b4513', '#c9a227'] },
    { x: 150, y: 220, r: 14, bands: ['#ff0000', '#ff0000', '#000', '#c9a227'] },
    { x: 280, y: 215, r: -18, bands: ['#ffff00', '#800080', '#ffa500', '#c9a227'] },
  ];
  return specs
    .map(({ x, y, r, bands }) => {
      const bodyW = 110;
      const bodyH = 30;
      const bandsSvg = bands
        .map((c, i) => `<rect x="${-bodyW / 2 + 18 + i * 19}" y="${-bodyH / 2}" width="10" height="${bodyH}" fill="${c}"/>`)
        .join('');
      return `<g transform="translate(${x} ${y}) rotate(${r})">
        <line x1="${-bodyW / 2 - 45}" y1="0" x2="${-bodyW / 2}" y2="0" stroke="#9aa3ad" stroke-width="4"/>
        <line x1="${bodyW / 2}" y1="0" x2="${bodyW / 2 + 45}" y2="0" stroke="#9aa3ad" stroke-width="4"/>
        <rect x="${-bodyW / 2}" y="${-bodyH / 2}" width="${bodyW}" height="${bodyH}" rx="14" fill="#e6c99a"/>
        ${bandsSvg}
      </g>`;
    })
    .join('');
};

const drawCapacitors = () =>
  [
    [130, 140],
    [200, 110],
    [270, 150],
  ]
    .map(
      ([x, y]) => `<g transform="translate(${x} ${y})">
        <line x1="-6" y1="28" x2="-6" y2="70" stroke="#9aa3ad" stroke-width="3"/>
        <line x1="6" y1="28" x2="6" y2="70" stroke="#9aa3ad" stroke-width="3"/>
        <circle r="28" fill="#e9c46a" stroke="#b8862b" stroke-width="2"/>
        <text y="4" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" font-weight="700" fill="#5a3e0a">104</text>
      </g>`
    )
    .join('');

const drawLed = () => `
  ${shadow(200, 232, 60)}
  <line x1="182" y1="200" x2="182" y2="262" stroke="#9aa3ad" stroke-width="4"/>
  <line x1="218" y1="200" x2="218" y2="262" stroke="#9aa3ad" stroke-width="4"/>
  <path d="M150 200 L150 150 A50 50 0 0 1 250 150 L250 200 Z" fill="#e02424" opacity=".9"/>
  <ellipse cx="180" cy="130" rx="12" ry="18" fill="#fff" opacity=".45"/>
  <rect x="146" y="196" width="108" height="10" rx="3" fill="#b91c1c"/>`;

const drawTransistors = () =>
  [
    [140, 150],
    [200, 130],
    [260, 155],
  ]
    .map(
      ([x, y]) => `<g transform="translate(${x} ${y})">
        <line x1="-14" y1="30" x2="-14" y2="78" stroke="#9aa3ad" stroke-width="4"/>
        <line x1="0" y1="30" x2="0" y2="84" stroke="#9aa3ad" stroke-width="4"/>
        <line x1="14" y1="30" x2="14" y2="78" stroke="#9aa3ad" stroke-width="4"/>
        <path d="M-30 30 L-30 -6 A30 30 0 0 1 30 -6 L30 30 Z" fill="#1f2937"/>
        <text y="8" text-anchor="middle" font-family="Arial,sans-serif" font-size="9" fill="#e5e7eb">2N2222</text>
      </g>`
    )
    .join('');

const drawSensor = () => `
  ${shadow(200, 252, 70)}
  <rect x="140" y="70" width="120" height="170" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
  ${Array.from({ length: 9 }, (_, i) => `<line x1="155" y1="${100 + i * 9}" x2="245" y2="${100 + i * 9}" stroke="#94a3b8" stroke-width="2"/>`).join('')}
  <text x="200" y="200" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="#334155">DHT22</text>
  ${[160, 178, 196, 214].map((x) => `<rect x="${x - 4}" y="236" width="8" height="26" fill="#9aa3ad"/>`).join('')}`;

const drawRelay = () => `
  ${shadow(200, 232, 105)}
  <rect x="100" y="90" width="200" height="130" rx="8" fill="#1d4ed8"/>
  <rect x="128" y="112" width="144" height="46" rx="4" fill="#f8fafc"/>
  <text x="200" y="141" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="#1e3a8a">5V 10A</text>
  <circle cx="200" cy="182" r="12" fill="#60a5fa"/>
  ${[120, 150, 180, 210, 240, 270].map((x) => `<rect x="${x - 6}" y="218" width="12" height="18" fill="#9aa3ad"/>`).join('')}`;

const drawScreen = () => `
  ${shadow(200, 252, 120)}
  <rect x="90" y="80" width="220" height="160" rx="8" fill="#0f766e"/>
  <rect x="115" y="100" width="170" height="104" rx="4" fill="#020617"/>
  <text x="200" y="158" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" fill="#e2e8f0">Hello!</text>
  ${pinRow(120, 222, 9, 20)}`;

const drawServo = () => `
  ${shadow(200, 240, 120)}
  <rect x="120" y="110" width="160" height="110" rx="8" fill="#1f5fbf"/>
  <rect x="100" y="135" width="200" height="18" rx="4" fill="#1f5fbf"/>
  <circle cx="290" cy="128" r="22" fill="#f8fafc"/>
  <rect x="258" y="124" width="64" height="8" rx="4" fill="#f8fafc"/>
  <circle cx="290" cy="128" r="5" fill="#334155"/>
  <path d="M200 220 q 20 40 -40 60" stroke="#f59e0b" stroke-width="4" fill="none"/>
  <path d="M220 220 q 10 40 -20 60" stroke="#dc2626" stroke-width="4" fill="none"/>`;

const drawBreadboard = () => {
  const dots = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 22; c++) {
      dots.push(`<circle cx="${118 + c * 12}" cy="${100 + r * 14}" r="2.2" fill="#94a3b8"/>`);
    }
  }
  return `${shadow(200, 262, 150)}
  <rect x="80" y="70" width="240" height="180" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="100" y="80" width="200" height="4" fill="#dc2626"/>
  <rect x="100" y="86" width="200" height="4" fill="#2563eb"/>
  ${dots.join('')}`;
};

const drawPsu = () => `
  ${shadow(200, 250, 70)}
  <rect x="150" y="60" width="100" height="150" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="172" y="30" width="8" height="34" fill="#9aa3ad"/>
  <rect x="190" y="30" width="8" height="34" fill="#9aa3ad"/>
  <path d="M200 210 C 200 260, 260 250, 280 280" stroke="#111827" stroke-width="6" fill="none"/>
  <circle cx="280" cy="284" r="9" fill="#111827"/>
  <text x="200" y="130" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#334155">5V 2A</text>`;

const drawUltrasonic = () => `
  ${shadow(200, 232, 120)}
  <rect x="100" y="110" width="200" height="90" rx="6" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/>
  ${[150, 250].map((x) => `
    <circle cx="${x}" cy="155" r="34" fill="#cbd5e1" stroke="#64748b" stroke-width="3"/>
    <circle cx="${x}" cy="155" r="24" fill="#94a3b8"/>
    ${Array.from({ length: 6 }, (_, i) => `<line x1="${x - 20}" y1="${140 + i * 6}" x2="${x + 20}" y2="${140 + i * 6}" stroke="#64748b" stroke-width="1.5"/>`).join('')}
  `).join('')}
  ${[160, 180, 200, 220].map((x) => `<rect x="${x - 3}" y="200" width="6" height="22" fill="#9aa3ad"/>`).join('')}`;

const drawers = {
  resistors: drawResistors,
  capacitors: drawCapacitors,
  led: drawLed,
  transistors: drawTransistors,
  sensor: drawSensor,
  relay: drawRelay,
  screen: drawScreen,
  servo: drawServo,
  breadboard: drawBreadboard,
  psu: drawPsu,
  ultrasonic: drawUltrasonic,
  board: drawBoard,
};

const toSvg = (art) => {
  const draw = drawers[art.kind];
  if (!draw) throw new Error(`Type d'illustration inconnu : ${art.kind}`);
  const body = art.kind === 'board' ? draw(art) : draw();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f8fafc"/>
      <stop offset="1" stop-color="#e2e8f0"/>
    </linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#bg)"/>
  ${body}
</svg>
`;
};

for (const product of seedProducts) {
  const file = path.join(outDir, `${product.slug}.svg`);
  fs.writeFileSync(file, toSvg(product.art));
  console.log('✓', path.relative(process.cwd(), file));
}
