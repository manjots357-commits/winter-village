/**
 * Generates the original SVG illustrations used by the site:
 * hero fallback, village map, story visual, 8 gallery postcards, favicon.
 * Run with:  npm run art
 * Everything is procedural and seeded, so re-running gives identical files.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
mkdirSync(join(root, 'art'), { recursive: true });

const C = {
  navy0: '#050a16', navy1: '#0b1426', navy2: '#14213d', navy3: '#1c2c4f', navy4: '#2a3d66',
  pine: '#10261f', pine2: '#173a2e', ever: '#2d6a4f',
  cran: '#a3263a', cran2: '#c0283f', gold: '#f2b84b', goldSoft: '#ffd98a', warm: '#ffc46b',
  snow: '#eef2f8', snow2: '#c9d6ee', cream: '#e6d6b8', wood: '#3b2418',
};

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
const f = (n) => Math.round(n * 10) / 10;

const defs = `
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${C.navy0}"/><stop offset="0.55" stop-color="${C.navy2}"/><stop offset="1" stop-color="#2b3f6b"/>
  </linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="#fff3d0" stop-opacity="0.95"/><stop offset="0.25" stop-color="${C.goldSoft}" stop-opacity="0.35"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></radialGradient>
  <radialGradient id="warmpool"><stop offset="0" stop-color="${C.warm}" stop-opacity="0.55"/><stop offset="1" stop-color="${C.warm}" stop-opacity="0"/></radialGradient>
  <radialGradient id="starhalo"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.08" stop-color="#fff2d0" stop-opacity="0.6"/><stop offset="0.35" stop-color="#9fb6ff" stop-opacity="0.12"/><stop offset="1" stop-color="#9fb6ff" stop-opacity="0"/></radialGradient>
  <linearGradient id="snowground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7d3ea"/><stop offset="1" stop-color="#8fa2c8"/></linearGradient>
  <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8b8d8" stop-opacity="0"/><stop offset="0.5" stop-color="#a8b8d8" stop-opacity="0.22"/><stop offset="1" stop-color="#a8b8d8" stop-opacity="0"/></linearGradient>
  <radialGradient id="halo"><stop offset="0" stop-color="#ffd98a" stop-opacity="0.9"/><stop offset="1" stop-color="#ffc46b" stop-opacity="0"/></radialGradient>
  <radialGradient id="halored"><stop offset="0" stop-color="#ff8a9a" stop-opacity="0.85"/><stop offset="1" stop-color="#e8455a" stop-opacity="0"/></radialGradient>
  <radialGradient id="smoke"><stop offset="0" stop-color="#9aa6c0" stop-opacity="0.8"/><stop offset="1" stop-color="#9aa6c0" stop-opacity="0"/></radialGradient>
</defs>`;

const svg = (w, h, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${title}</title>${defs}${body}</svg>\n`;

const sky = (w, h) => `<rect width="${w}" height="${h}" fill="url(#sky)"/>`;

function stars(n, w, h, seed) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) out += `<circle cx="${f(r() * w)}" cy="${f(r() * h)}" r="${f(0.5 + r() * 1.3)}" fill="#fff" opacity="${f(0.25 + r() * 0.7)}"/>`;
  return `<g>${out}</g>`;
}

function northStar(x, y, s) {
  const k = s * 0.14;
  const p = `M${x} ${y - s} Q${x + k} ${y - k} ${x + s} ${y} Q${x + k} ${y + k} ${x} ${y + s} Q${x - k} ${y + k} ${x - s} ${y} Q${x - k} ${y - k} ${x} ${y - s}Z`;
  const s2 = s * 0.45;
  const k2 = s2 * 0.2;
  const p2 = `M${x - s2} ${y - s2} Q${x - k2} ${y - k2 * 0} ${x} ${y} Q${x} ${y} ${x + s2} ${y + s2} M${x + s2} ${y - s2} Q${x} ${y} ${x - s2} ${y + s2}`;
  return `<circle cx="${x}" cy="${y}" r="${s * 3.2}" fill="url(#starhalo)"/><path d="${p2}" stroke="#fff3d6" stroke-width="${f(s * 0.04)}" opacity="0.5" fill="none"/><path d="${p}" fill="#fffaf0"/>`;
}

function mountains(w, baseY, amp, color, seed, snowCap = true) {
  const r = rng(seed);
  let x = -40;
  const pts = [[x, baseY]];
  const peaks = [];
  while (x < w + 40) {
    const step = 70 + r() * 150;
    const py = baseY - amp * (0.45 + r() * 0.55);
    peaks.push([x + step / 2, py, step]);
    pts.push([x + step / 2, py]);
    pts.push([x + step, baseY - amp * r() * 0.25]);
    x += step;
  }
  let d = `M-40 ${baseY + 400} ` + pts.map(([a, b]) => `L${f(a)} ${f(b)}`).join(' ') + ` L${w + 40} ${baseY + 400}Z`;
  let caps = '';
  if (snowCap) {
    peaks.forEach(([px, py, step]) => {
      const cw = step * 0.18;
      const ch = cw * 0.9;
      caps += `<path d="M${f(px)} ${f(py)} L${f(px - cw)} ${f(py + ch)} L${f(px - cw * 0.4)} ${f(py + ch * 0.75)} L${f(px)} ${f(py + ch * 1.05)} L${f(px + cw * 0.5)} ${f(py + ch * 0.7)} L${f(px + cw)} ${f(py + ch)}Z" fill="${C.snow2}" opacity="0.8"/>`;
    });
  }
  return `<path d="${d}" fill="${color}"/>${caps}`;
}

function pine(x, y, h, color = C.pine, snow = true) {
  let out = '';
  for (let t = 0; t < 3; t++) {
    const w = h * (0.56 - t * 0.12);
    const ty = y - t * h * 0.27;
    out += `<path d="M${f(x - w / 2)} ${f(ty)} L${f(x)} ${f(ty - h * 0.46)} L${f(x + w / 2)} ${f(ty)}Z" fill="${color}"/>`;
    if (snow) out += `<path d="M${f(x - w * 0.22)} ${f(ty - h * 0.26)} L${f(x)} ${f(ty - h * 0.46)} L${f(x + w * 0.22)} ${f(ty - h * 0.26)} Q${f(x)} ${f(ty - h * 0.3)} ${f(x - w * 0.22)} ${f(ty - h * 0.26)}Z" fill="${C.snow}" opacity="0.9"/>`;
  }
  out += `<rect x="${f(x - h * 0.03)}" y="${f(y)}" width="${f(h * 0.06)}" height="${f(h * 0.08)}" fill="${C.wood}"/>`;
  return out;
}

function forest(n, w, y, hMin, hMax, seed, color = C.pine) {
  const r = rng(seed);
  const arr = [];
  for (let i = 0; i < n; i++) arr.push([r() * w, y + r() * 20, hMin + r() * (hMax - hMin)]);
  arr.sort((a, b) => a[1] - b[1]);
  return arr.map(([x, yy, h]) => pine(x, yy, h, color)).join('');
}

function cottage(x, y, w, h, body, opts = {}) {
  const roofH = h * 0.75;
  const roof = opts.roof || '#3a2a2a';
  let o = '';
  o += `<ellipse cx="${f(x + w / 2)}" cy="${f(y + 6)}" rx="${f(w * 0.9)}" ry="${f(h * 0.25)}" fill="url(#warmpool)"/>`;
  o += `<rect x="${f(x + w * 0.66)}" y="${f(y - h - roofH * 0.9)}" width="${f(w * 0.12)}" height="${f(roofH * 0.6)}" fill="#2a1d18"/>`;
  o += `<rect x="${f(x + w * 0.64)}" y="${f(y - h - roofH * 0.95)}" width="${f(w * 0.16)}" height="${f(h * 0.08)}" fill="${C.snow}"/>`;
  o += `<rect x="${f(x)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" fill="${body}"/>`;
  o += `<path d="M${f(x - w * 0.1)} ${f(y - h + 2)} L${f(x + w / 2)} ${f(y - h - roofH)} L${f(x + w * 1.1)} ${f(y - h + 2)}Z" fill="${roof}"/>`;
  o += `<path d="M${f(x - w * 0.12)} ${f(y - h + 4)} L${f(x + w / 2)} ${f(y - h - roofH - 6)} L${f(x + w * 1.12)} ${f(y - h + 4)} Q${f(x + w * 0.85)} ${f(y - h - 6)} ${f(x + w * 0.7)} ${f(y - h - roofH * 0.35)} Q${f(x + w * 0.5)} ${f(y - h - roofH * 0.45)} ${f(x + w * 0.3)} ${f(y - h - roofH * 0.3)} Q${f(x + w * 0.1)} ${f(y - h - 4)} ${f(x - w * 0.12)} ${f(y - h + 4)}Z" fill="${C.snow}"/>`;
  const ww = w * 0.2, wh = h * 0.32;
  const wins = opts.door === false ? [0.18, 0.62] : [0.12, 0.68];
  wins.forEach((p) => {
    const wx = x + w * p, wy = y - h * 0.72;
    o += `<ellipse cx="${f(wx + ww / 2)}" cy="${f(wy + wh / 2)}" rx="${f(ww * 1.3)}" ry="${f(wh * 1.2)}" fill="url(#halo)" opacity="0.55"/>`;
    o += `<rect x="${f(wx)}" y="${f(wy)}" width="${f(ww)}" height="${f(wh)}" fill="${C.warm}"/>`;
    o += `<path d="M${f(wx + ww / 2)} ${f(wy)} V${f(wy + wh)} M${f(wx)} ${f(wy + wh / 2)} H${f(wx + ww)}" stroke="#2a1d18" stroke-width="${f(Math.max(1.5, w * 0.018))}"/>`;
    o += `<rect x="${f(wx - 3)}" y="${f(wy + wh)}" width="${f(ww + 6)}" height="${f(Math.max(3, h * 0.05))}" fill="${C.snow}"/>`;
  });
  if (opts.door !== false) {
    const dw = w * 0.18, dh = h * 0.5;
    o += `<rect x="${f(x + w / 2 - dw / 2)}" y="${f(y - dh)}" width="${f(dw)}" height="${f(dh)}" rx="${f(dw * 0.4)}" fill="${C.wood}"/>`;
    o += `<circle cx="${f(x + w / 2)}" cy="${f(y - dh * 0.72)}" r="${f(dw * 0.26)}" fill="none" stroke="${C.ever}" stroke-width="${f(dw * 0.12)}"/>`;
  }
  // attic window
  o += `<circle cx="${f(x + w / 2)}" cy="${f(y - h - roofH * 0.38)}" r="${f(w * 0.06)}" fill="${C.warm}"/>`;
  return o;
}

function lightString(x1, y1, x2, y2, sag, n, seed = 1) {
  const r = rng(seed);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag]);
  }
  const wire = `<path d="M${pts.map(([a, b]) => `${f(a)} ${f(b)}`).join(' L')}" stroke="#0b0f0d" stroke-width="1.4" fill="none" opacity="0.8"/>`;
  const cols = [C.warm, C.goldSoft, '#fff0c8', C.warm, '#e8455a'];
  const bulbs = pts.slice(1, -1).map(([a, b], i) => {
    const c = cols[Math.floor(r() * cols.length)];
    return `<circle cx="${f(a)}" cy="${f(b + 3)}" r="9" fill="url(#${c === '#e8455a' ? 'halored' : 'halo'})" opacity="0.7"/><circle cx="${f(a)}" cy="${f(b + 3)}" r="2.4" fill="${c}"/>`;
  }).join('');
  return wire + bulbs;
}

function bigTree(x, y, h, seed = 3) {
  const r = rng(seed);
  let o = `<ellipse cx="${x}" cy="${y}" rx="${f(h * 0.75)}" ry="${f(h * 0.12)}" fill="url(#warmpool)"/>`;
  o += `<rect x="${f(x - h * 0.03)}" y="${f(y - h * 0.08)}" width="${f(h * 0.06)}" height="${f(h * 0.09)}" fill="${C.wood}"/>`;
  const tiers = 6;
  for (let t = 0; t < tiers; t++) {
    const top = y - h * (0.2 + t * 0.14) - h * 0.2;
    const bottom = y - h * 0.06 - t * h * 0.14;
    const w = h * (0.46 - t * 0.065);
    o += `<path d="M${f(x - w)} ${f(bottom)} Q${f(x - w * 0.4)} ${f(bottom - h * 0.03)} ${f(x)} ${f(top)} Q${f(x + w * 0.4)} ${f(bottom - h * 0.03)} ${f(x + w)} ${f(bottom)} Q${f(x)} ${f(bottom + h * 0.035)} ${f(x - w)} ${f(bottom)}Z" fill="${t % 2 ? '#1d4a36' : '#173f2e'}"/>`;
  }
  // spiral of lights
  const n = Math.round(h * 0.9);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const yy = y - h * 0.08 - t * h * 0.8;
    const half = h * 0.44 * (1 - t) + 4;
    const xx = x + Math.sin(t * Math.PI * 2 * 6.5) * half * 0.92;
    const front = Math.cos(t * Math.PI * 2 * 6.5) > -0.2;
    if (!front) continue;
    const c = i % 9 === 0 ? '#ff6b7d' : r() > 0.5 ? C.warm : '#fff0c8';
    o += `<circle cx="${f(xx)}" cy="${f(yy)}" r="${f(h * 0.03 + 2)}" fill="url(#${c === '#ff6b7d' ? 'halored' : 'halo'})" opacity="0.65"/><circle cx="${f(xx)}" cy="${f(yy)}" r="${f(h * 0.008 + 1)}" fill="${c}"/>`;
  }
  // ornaments
  for (let i = 0; i < 26; i++) {
    const t = 0.08 + r() * 0.75;
    const yy = y - h * 0.1 - t * h * 0.78;
    const half = h * 0.4 * (1 - t);
    o += `<circle cx="${f(x + (r() - 0.5) * 2 * half)}" cy="${f(yy)}" r="${f(h * 0.014 + 1.5)}" fill="${r() > 0.5 ? C.cran2 : C.gold}"/>`;
  }
  // star
  const sy = y - h * 1.02;
  o += `<circle cx="${x}" cy="${f(sy)}" r="${f(h * 0.14)}" fill="url(#glow)"/>`;
  const R = h * 0.05, ri = R * 0.42;
  let p = '';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? ri : R;
    p += `${i ? 'L' : 'M'}${f(x + Math.cos(a) * rr)} ${f(sy + Math.sin(a) * rr)}`;
  }
  o += `<path d="${p}Z" fill="#ffe6a8"/>`;
  return o;
}

function snowfall(n, w, h, seed, maxR = 3) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) out += `<circle cx="${f(r() * w)}" cy="${f(r() * h)}" r="${f(0.8 + r() * maxR)}" fill="#fff" opacity="${f(0.3 + r() * 0.6)}"/>`;
  return `<g>${out}</g>`;
}

function lamp(x, y, s = 1) {
  return `<ellipse cx="${x}" cy="${y}" rx="${70 * s}" ry="${16 * s}" fill="url(#warmpool)"/>
  <rect x="${f(x - 2 * s)}" y="${f(y - 90 * s)}" width="${f(4 * s)}" height="${f(90 * s)}" fill="#1b1d24"/>
  <circle cx="${x}" cy="${f(y - 96 * s)}" r="${f(26 * s)}" fill="url(#glow)"/>
  <rect x="${f(x - 7 * s)}" y="${f(y - 104 * s)}" width="${f(14 * s)}" height="${f(16 * s)}" fill="${C.goldSoft}"/>
  <path d="M${f(x - 10 * s)} ${f(y - 104 * s)} L${x} ${f(y - 114 * s)} L${f(x + 10 * s)} ${f(y - 104 * s)}Z" fill="#1b1d24"/>
  <path d="M${f(x - 8 * s)} ${f(y - 108 * s)} L${x} ${f(y - 116 * s)} L${f(x + 8 * s)} ${f(y - 108 * s)}Z" fill="${C.snow}"/>`;
}

const ground = (w, h, y, color = 'url(#snowground)') =>
  `<path d="M0 ${y} Q${w * 0.25} ${y - 30} ${w * 0.5} ${y - 6} T${w} ${y - 14} V${h} H0Z" fill="${color}"/>`;

/* ── Hero fallback ─────────────────────────────────────────── */
function hero() {
  const w = 1600, h = 1000;
  let b = sky(w, h) + stars(260, w, 620, 1) + northStar(760, 150, 46);
  b += mountains(w, 560, 260, '#22345a', 7) + mountains(w, 640, 170, '#172747', 3) + mountains(w, 700, 110, '#101c36', 11, false);
  b += `<rect y="520" width="${w}" height="200" fill="url(#mist)"/>`;
  b += forest(60, w, 690, 40, 90, 5, '#0e221c');
  b += ground(w, h, 740);
  // path
  b += `<path d="M720 1000 C 760 900, 700 840, 780 760 L 820 760 C 860 840, 840 900, 960 1000Z" fill="#8a97b4" opacity="0.7"/>`;
  b += bigTree(800, 770, 380, 4);
  b += lightString(330, 640, 650, 690, 40, 22, 2) + lightString(950, 690, 1300, 640, 40, 22, 6);
  b += cottage(150, 800, 210, 140, C.cran) + cottage(420, 760, 160, 110, C.ever) + cottage(1040, 760, 170, 115, C.navy4) + cottage(1260, 810, 220, 145, '#b07a3a');
  b += cottage(-40, 900, 160, 120, C.cream) + cottage(1460, 920, 190, 130, C.ever);
  b += lamp(640, 880, 1.2) + lamp(1000, 900, 1.3);
  b += forest(10, w, 940, 120, 190, 9);
  b += snowfall(260, w, h, 3, 3.2);
  return svg(w, h, b, 'The North Star Village at night');
}

/* ── North Star Express snow globe (static fallback) ───────── */
function expressGlobe() {
  const W = 1000, H = 1000, S = 38, CX = 500, CY = 600;
  const el = Math.atan(0.78 / Math.SQRT2);
  const sinE = Math.sin(el), cosE = Math.cos(el);
  const P = (x, y, z) => [CX + ((x - z) / Math.SQRT2) * S, CY + ((x + z) / Math.SQRT2) * S * sinE - y * S * cosE];
  const depth = (x, z) => x + z;
  let b = '';
  // base
  const topR = 10.3 * S, botR = 11.4 * S;
  const yTop = P(0, -0.6, 0)[1], yBot = P(0, -3.6, 0)[1];
  b += `<ellipse cx="${CX}" cy="${f(yBot)}" rx="${f(botR)}" ry="${f(botR * sinE)}" fill="#24100a"/>`;
  b += `<path d="M${f(CX - topR)} ${f(yTop)} L${f(CX - botR)} ${f(yBot)} A${f(botR)} ${f(botR * sinE)} 0 0 0 ${f(CX + botR)} ${f(yBot)} L${f(CX + topR)} ${f(yTop)}Z" fill="#3a1a12"/>`;
  b += `<ellipse cx="${CX}" cy="${f(yTop)}" rx="${f(topR)}" ry="${f(topR * sinE)}" fill="none" stroke="#d9a441" stroke-width="7"/>`;
  b += `<rect x="${CX - 190}" y="${f(yTop + topR * sinE + 22)}" width="380" height="62" rx="20" fill="#d9a441" stroke="#7a5212" stroke-width="3"/>`;
  b += `<text x="${CX}" y="${f(yTop + topR * sinE + 64)}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="30" fill="#3a1a08">The North Star Express</text>`;
  // snowy ground
  b += `<ellipse cx="${CX}" cy="${f(CY + 0.3 * S * cosE)}" rx="${f(10.2 * S)}" ry="${f(10.2 * S * sinE)}" fill="#b9c6dd"/>`;
  b += `<ellipse cx="${CX}" cy="${CY}" rx="${f(10.2 * S)}" ry="${f(10.2 * S * sinE)}" fill="#eef3fa"/>`;
  // track
  const tr = (a) => 5.1 + 0.55 * Math.sin(a * 3 + 0.6) + 0.25 * Math.cos(a * 5);
  const rail = (off) => {
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      const r = tr(a) + off;
      pts.push(P(Math.cos(a) * r, 0.1, Math.sin(a) * r));
    }
    return 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L') + 'Z';
  };
  let sleepers = '';
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * Math.PI * 2;
    const r = tr(a);
    const [x1, y1] = P(Math.cos(a) * (r - 0.32), 0.05, Math.sin(a) * (r - 0.32));
    const [x2, y2] = P(Math.cos(a) * (r + 0.32), 0.05, Math.sin(a) * (r + 0.32));
    sleepers += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#5a3a26" stroke-width="5"/>`;
  }
  b += sleepers + `<path d="${rail(-0.19)}" fill="none" stroke="#8f96a3" stroke-width="2.5"/><path d="${rail(0.19)}" fill="none" stroke="#8f96a3" stroke-width="2.5"/>`;

  // items, drawn back to front
  const items = [];
  const at = (deg, r = 7.7) => { const a = (deg * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const sign = (x, z, label) => {
    const [sx, sy] = P(x, 0, z);
    const w = label.length * 11 + 26;
    return `<line x1="${f(sx)}" y1="${f(sy)}" x2="${f(sx)}" y2="${f(sy - 56)}" stroke="#3b2418" stroke-width="4"/>
      <rect x="${f(sx - w / 2)}" y="${f(sy - 88)}" width="${f(w)}" height="34" rx="5" fill="#6e452b" stroke="#2b1a10" stroke-width="2"/>
      <rect x="${f(sx - w / 2 + 5)}" y="${f(sy - 92)}" width="${f(w - 10)}" height="7" rx="3" fill="#f4f7fc"/>
      <text x="${f(sx)}" y="${f(sy - 64)}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="19" fill="#fbefd6">${label}</text>`;
  };
  const r = rng(91);
  for (let i = 0; i < 30; i++) {
    const a = r() * Math.PI * 2, rr = 3.3 + r() * 6;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (Math.abs(rr - tr(a)) < 1.1) continue;
    const [sx, sy] = P(x, 0, z);
    items.push({ d: depth(x, z), svg: pine(sx, sy, 34 + r() * 24, C.pine) });
  }
  // Santa's Workshop
  {
    const [x, z] = at(222); const [sx, sy] = P(x, 0, z);
    items.push({ d: depth(x, z), svg: cottage(sx - 60, sy, 120, 70, '#8e1f31', { roof: '#2a1d18' }) +
      `<rect x="${f(sx - 74)}" y="${f(sy - 170)}" width="30" height="70" fill="#6b1424"/><path d="M${f(sx - 80)} ${f(sy - 170)} L${f(sx - 59)} ${f(sy - 200)} L${f(sx - 38)} ${f(sy - 170)}Z" fill="#2a1d18"/><circle cx="${f(sx - 59)}" cy="${f(sy - 148)}" r="9" fill="#fff0c8"/>` });
    items.push({ d: depth(x, z) + 0.1, svg: sign(...at(222, 6.4), 'Santa’s Workshop') });
  }
  // Ice rink
  {
    const [x, z] = at(150); const [sx, sy] = P(x, 0, z);
    items.push({ d: depth(x, z), svg: `<ellipse cx="${f(sx)}" cy="${f(sy)}" rx="74" ry="34" fill="#eef3fa" stroke="#c9d6ee" stroke-width="3"/><ellipse cx="${f(sx)}" cy="${f(sy)}" rx="64" ry="28" fill="#9fd3ea"/><path d="M${f(sx - 40)} ${f(sy)} q30 -10 70 2" stroke="#fff" stroke-width="2" fill="none"/>` + lightString(sx - 74, sy - 30, sx + 74, sy - 30, 12, 10, 2) });
    items.push({ d: depth(x, z) + 0.1, svg: sign(...at(150, 6.3), 'Ice Rink') });
  }
  // Cookie Cottage
  {
    const [x, z] = at(98); const [sx, sy] = P(x, 0, z);
    items.push({ d: depth(x, z), svg: cottage(sx - 45, sy, 90, 56, '#9a5b2e', { roof: '#5a2f18' }) + `<circle cx="${f(sx - 14)}" cy="${f(sy - 100)}" r="15" fill="#c98a4a" stroke="#fff" stroke-width="2"/>` });
    items.push({ d: depth(x, z) + 0.1, svg: sign(...at(98, 6.3), 'Cookie Cottage') });
  }
  // Gift Market
  {
    const [x, z] = at(-38); const [sx, sy] = P(x, 0, z);
    let m = `<ellipse cx="${f(sx)}" cy="${f(sy + 6)}" rx="110" ry="22" fill="url(#warmpool)"/>`;
    [['#c0283f', -48], ['#24573f', 0], ['#d9a441', 48]].forEach(([col, dx]) => {
      m += `<rect x="${f(sx + dx - 20)}" y="${f(sy - 30)}" width="40" height="30" fill="#5a3a26"/><rect x="${f(sx + dx - 16)}" y="${f(sy - 24)}" width="32" height="12" fill="${C.warm}"/>`;
      m += `<path d="M${f(sx + dx - 26)} ${f(sy - 30)} L${f(sx + dx)} ${f(sy - 52)} L${f(sx + dx + 26)} ${f(sy - 30)}Z" fill="${col}"/><path d="M${f(sx + dx - 26)} ${f(sy - 30)} L${f(sx + dx)} ${f(sy - 54)} L${f(sx + dx + 26)} ${f(sy - 30)} Q${f(sx + dx)} ${f(sy - 40)} ${f(sx + dx - 26)} ${f(sy - 30)}Z" fill="#eef3fa"/>`;
    });
    m += lightString(sx - 80, sy - 58, sx + 80, sy - 58, 10, 12, 4);
    items.push({ d: depth(x, z), svg: m });
    items.push({ d: depth(x, z) + 0.1, svg: sign(...at(-38, 6.2), 'Gift Market') });
  }
  // Tree Square
  {
    const [sx, sy] = P(0, 0, 0);
    items.push({ d: 0, svg: `<ellipse cx="${sx}" cy="${sy}" rx="${f(2.6 * S)}" ry="${f(2.6 * S * sinE)}" fill="#c3c0cc"/>` + bigTree(sx, sy + 4, 175, 6) });
    const [tx, tz] = at(45, 3.4);
    items.push({ d: depth(tx, tz), svg: sign(tx, tz, 'Tree Square') });
  }
  // The train, waiting at the Tree Square platform
  {
    const a = (45 * Math.PI) / 180; const rr = tr(a);
    const [ex, ey] = P(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    const car = (x, col) => `<rect x="${f(x - 18)}" y="${f(ey - 26)}" width="36" height="18" rx="3" fill="${col}"/><rect x="${f(x - 14)}" y="${f(ey - 22)}" width="28" height="6" fill="${C.warm}"/><rect x="${f(x - 19)}" y="${f(ey - 30)}" width="38" height="5" rx="2" fill="#eef3fa"/><circle cx="${f(x - 10)}" cy="${f(ey - 6)}" r="4" fill="#2a2a30"/><circle cx="${f(x + 10)}" cy="${f(ey - 6)}" r="4" fill="#2a2a30"/>`;
    let t = car(ex - 48, '#24573f') + car(ex - 88, '#8e1f31');
    t += `<rect x="${f(ex - 26)}" y="${f(ey - 34)}" width="18" height="26" fill="#c0283f"/><rect x="${f(ex - 28)}" y="${f(ey - 38)}" width="22" height="5" fill="#2a2a30"/>`;
    t += `<rect x="${f(ex - 8)}" y="${f(ey - 24)}" width="30" height="16" rx="8" fill="#c0283f"/><rect x="${f(ex + 10)}" y="${f(ey - 36)}" width="6" height="12" fill="#2a2a30"/>`;
    t += `<circle cx="${f(ex + 24)}" cy="${f(ey - 16)}" r="10" fill="url(#halo)"/><circle cx="${f(ex + 24)}" cy="${f(ey - 16)}" r="3" fill="#fff0c8"/>`;
    t += `<circle cx="${f(ex - 18)}" cy="${f(ey - 6)}" r="4.5" fill="#2a2a30"/><circle cx="${f(ex + 2)}" cy="${f(ey - 6)}" r="4.5" fill="#2a2a30"/><circle cx="${f(ex + 14)}" cy="${f(ey - 6)}" r="4.5" fill="#2a2a30"/>`;
    t += `<circle cx="${f(ex + 18)}" cy="${f(ey - 52)}" r="12" fill="url(#smoke)"/><circle cx="${f(ex + 28)}" cy="${f(ey - 72)}" r="16" fill="url(#smoke)"/>`;
    items.push({ d: 7, svg: t });
  }
  items.sort((p, q) => p.d - q.d).forEach((it) => (b += it.svg));
  // glass dome
  const dCY = CY - 0.8 * S * cosE, R = 10.4 * S;
  b += `<defs><radialGradient id="glass" cx="0.5" cy="0.5" r="0.5"><stop offset="0.7" stop-color="#c8d8ff" stop-opacity="0.02"/><stop offset="0.95" stop-color="#e8f0ff" stop-opacity="0.22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.4"/></radialGradient></defs>`;
  b += `<path d="M${f(CX - R)} ${f(yTop)} A${f(R)} ${f(R)} 0 1 1 ${f(CX + R)} ${f(yTop)} A${f(topR)} ${f(topR * sinE)} 0 0 1 ${f(CX - R)} ${f(yTop)}Z" fill="url(#glass)" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>`;
  b += `<path d="M${f(CX - R * 0.78)} ${f(dCY - R * 0.2)} A${f(R * 0.82)} ${f(R * 0.82)} 0 0 1 ${f(CX - R * 0.2)} ${f(dCY - R * 0.8)}" stroke="#ffffff" stroke-opacity="0.45" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  b += `<circle cx="${f(CX - R * 0.45)}" cy="${f(dCY - R * 0.62)}" r="9" fill="#fff" opacity="0.7"/>`;
  // snow inside the glass
  const r2 = rng(5);
  let flakes = '';
  for (let i = 0; i < 140; i++) {
    const a = r2() * Math.PI * 2, rr = Math.sqrt(r2()) * R * 0.95;
    const x = CX + Math.cos(a) * rr, y = dCY + Math.sin(a) * rr;
    if (y > CY + 40) continue;
    flakes += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.2 + r2() * 2.4)}" fill="#fff" opacity="${f(0.5 + r2() * 0.5)}"/>`;
  }
  b += flakes;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"><title>The North Star Express snow globe</title>${defs}${b}</svg>\n`;
}

/* ── Story visual ─────────────────────────────────────────── */
function story() {
  const w = 1600, h = 900;
  let b = sky(w, h) + stars(300, w, 600, 21) + northStar(1180, 170, 60);
  b += `<path d="M1180 170 L 560 900 L 760 900Z" fill="#ffe6b0" opacity="0.05"/>`;
  b += mountains(w, 520, 240, '#22345a', 17) + mountains(w, 600, 150, '#14213d', 19);
  b += `<rect y="480" width="${w}" height="200" fill="url(#mist)"/>`;
  b += forest(50, w, 630, 50, 110, 4, '#0e221c');
  b += ground(w, h, 650);
  // distant village glow
  b += `<ellipse cx="1180" cy="640" rx="260" ry="50" fill="url(#warmpool)"/>`;
  b += cottage(1060, 650, 70, 46, C.cran, { door: false }) + cottage(1150, 655, 60, 40, C.ever, { door: false }) + cottage(1230, 652, 74, 48, C.navy4, { door: false });
  b += bigTree(1190, 640, 110, 9);
  // footpath + traveller
  b += `<path d="M260 900 C 480 760, 700 720, 1100 660" stroke="#a8b6d2" stroke-width="40" fill="none" opacity="0.55" stroke-linecap="round"/>`;
  b += `<g transform="translate(520 735) scale(1.25)">
    <ellipse cx="0" cy="40" rx="60" ry="10" fill="#0b1426" opacity="0.35"/>
    <path d="M-18 40 L-12 -20 Q0 -40 12 -20 L18 40Z" fill="${C.cran}"/>
    <circle cx="0" cy="-30" r="11" fill="#e8c8a8"/>
    <path d="M-13 -34 Q0 -52 13 -34 L10 -28 Q0 -36 -10 -28Z" fill="${C.ever}"/>
    <path d="M12 -8 L34 -2" stroke="#2a1d18" stroke-width="4"/>
    <circle cx="38" cy="6" r="34" fill="url(#glow)"/>
    <rect x="31" y="-2" width="14" height="18" rx="2" fill="${C.goldSoft}"/>
  </g>`;
  b += forest(8, w, 880, 140, 220, 30);
  b += snowfall(200, w, h, 13, 2.8);
  return svg(w, h, b, 'A traveller with a lantern walking toward the village');
}

/* ── Gallery postcards ────────────────────────────────────── */
function postcard(i) {
  const w = 800, h = 600;
  let b = sky(w, h) + stars(110, w, 380, 40 + i);
  switch (i) {
    case 1: { // gate
      b += mountains(w, 360, 120, '#1c2c4f', 2) + ground(w, h, 420) + forest(20, w, 410, 30, 60, 5, '#0e221c');
      b += bigTree(400, 420, 160, 1) + cottage(120, 430, 120, 80, C.cran) + cottage(560, 430, 120, 80, C.ever);
      b += `<path d="M230 600 V330 Q400 250 570 330 V600" fill="none" stroke="${C.wood}" stroke-width="22"/>`;
      b += `<path d="M230 330 Q400 250 570 330" fill="none" stroke="${C.snow}" stroke-width="8" transform="translate(0 -12)"/>`;
      b += `<circle cx="400" cy="300" r="34" fill="none" stroke="${C.ever}" stroke-width="14"/><circle cx="400" cy="336" r="8" fill="${C.cran2}"/>`;
      b += lamp(250, 600, 1.4) + lamp(550, 600, 1.4);
      break;
    }
    case 2: { // cookie cottage
      b += northStar(620, 90, 26) + mountains(w, 380, 110, '#1c2c4f', 4) + ground(w, h, 450);
      b += cottage(230, 520, 330, 210, '#b07a3a', { roof: '#4a2a22' });
      b += `<g opacity="0.55">${[0, 1, 2, 3, 4].map((k) => `<circle cx="${f(470 + k * 16 + Math.sin(k) * 10)}" cy="${f(130 - k * 34)}" r="${f(14 + k * 6)}" fill="url(#smoke)"/>`).join('')}</g>`;
      b += forest(6, w, 560, 90, 140, 6);
      break;
    }
    case 3: { // ice rink
      b += mountains(w, 340, 120, '#1c2c4f', 5) + ground(w, h, 380);
      b += `<ellipse cx="400" cy="470" rx="330" ry="90" fill="#9fc7da" stroke="#e9f2fa" stroke-width="10"/><ellipse cx="400" cy="470" rx="300" ry="72" fill="#b7dbea"/>`;
      b += `<path d="M200 470 q120 -40 260 0 t200 -10" stroke="#fff" stroke-width="3" fill="none" opacity="0.6"/>`;
      b += forest(26, w, 380, 50, 100, 7, '#0e221c');
      b += lightString(40, 330, 400, 360, 30, 18, 1) + lightString(400, 360, 760, 330, 30, 18, 2);
      b += `<g transform="translate(360 440)"><path d="M0 0 L-6 30 M0 0 L8 30" stroke="#14213d" stroke-width="5"/><path d="M-8 -30 L8 -30 L6 2 L-6 2Z" fill="${C.cran2}"/><circle cy="-40" r="8" fill="#e8c8a8"/></g>`;
      b += `<g transform="translate(470 470)"><path d="M0 0 L-8 26 M0 0 L6 26" stroke="#14213d" stroke-width="5"/><path d="M-8 -28 L8 -28 L6 2 L-6 2Z" fill="${C.ever}"/><circle cy="-38" r="8" fill="#c99a7a"/></g>`;
      break;
    }
    case 4: { // great fir
      b += northStar(400, 60, 22) + mountains(w, 420, 140, '#1c2c4f', 8) + ground(w, h, 520);
      b += bigTree(400, 560, 470, 12);
      break;
    }
    case 5: { // market
      b += mountains(w, 330, 100, '#1c2c4f', 9) + ground(w, h, 420);
      for (let k = 0; k < 4; k++) {
        const x = 40 + k * 190;
        const col = [C.cran, C.ever, '#b07a3a', C.navy4][k];
        b += `<ellipse cx="${x + 80}" cy="520" rx="120" ry="24" fill="url(#warmpool)"/>`;
        b += `<rect x="${x}" y="410" width="160" height="100" fill="#3b2418"/><rect x="${x + 10}" y="430" width="140" height="50" fill="${C.warm}" opacity="0.85"/>`;
        b += `<path d="M${x - 10} 410 L${x + 80} 350 L${x + 170} 410Z" fill="${col}"/><path d="M${x - 12} 410 L${x + 80} 346 L${x + 172} 410 Q${x + 80} 380 ${x - 12} 410Z" fill="${C.snow}"/>`;
        b += `<path d="M${x} 410 ${[0, 1, 2, 3, 4, 5, 6, 7].map((q) => `q 10 14 20 0`).join(' ')}" fill="${col}" />`;
      }
      b += lightString(0, 300, 400, 330, 50, 22, 3) + lightString(400, 330, 800, 300, 50, 22, 4);
      b += lightString(0, 250, 800, 260, 60, 40, 5);
      break;
    }
    case 6: { // under the north star
      b += northStar(400, 170, 70) + mountains(w, 420, 220, '#22345a', 13) + mountains(w, 480, 150, '#14213d', 14) + mountains(w, 540, 90, '#0e182e', 15, false);
      b += `<rect y="380" width="${w}" height="180" fill="url(#mist)"/>`;
      break;
    }
    case 7: { // workshop on hill
      b += northStar(160, 90, 24) + mountains(w, 320, 90, '#1c2c4f', 16);
      b += `<path d="M0 600 L0 420 Q 300 280 520 300 Q 700 320 800 380 V600Z" fill="url(#snowground)"/>`;
      b += cottage(380, 330, 260, 150, '#6b2430', { roof: '#2a1d18' });
      for (let k = 0; k < 9; k++) b += `<rect x="${f(470 - k * 16)}" y="${330 + k * 30}" width="80" height="10" fill="${C.snow}" stroke="#9aa9c6"/>`;
      b += lamp(350, 500, 1.1) + lamp(600, 520, 1.1) + forest(12, w, 560, 60, 110, 17);
      break;
    }
    case 8: { // wish ribbons
      b += mountains(w, 300, 80, '#1c2c4f', 18);
      b += `<path d="M-20 200 Q 300 150 820 230 L820 260 Q 300 190 -20 240Z" fill="#173f2e"/>`;
      b += `<path d="M-20 240 Q 300 190 820 260" stroke="${C.snow}" stroke-width="10" fill="none"/>`;
      const r = rng(33);
      for (let k = 0; k < 14; k++) {
        const x = 40 + k * 55 + r() * 10;
        const y = 228 + Math.sin(k * 0.5) * 6 + (x / 800) * 26;
        const col = k % 3 === 0 ? C.gold : k % 3 === 1 ? C.cran2 : C.goldSoft;
        const len = 120 + r() * 140;
        b += `<path d="M${f(x)} ${f(y)} q ${f(-14 + r() * 28)} ${f(len / 2)} ${f(-6 + r() * 12)} ${f(len)}" stroke="${col}" stroke-width="${f(7 + r() * 4)}" fill="none" stroke-linecap="round"/>`;
        b += `<circle cx="${f(x)}" cy="${f(y)}" r="6" fill="${col}"/>`;
      }
      b += lightString(-20, 250, 820, 280, 20, 30, 9);
      break;
    }
  }
  b += snowfall(120, w, h, 70 + i, 2.6);
  return svg(w, h, b, `Postcard ${i}`);
}

/* ── Favicon ──────────────────────────────────────────────── */
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0b1426"/><circle cx="32" cy="32" r="22" fill="#f2b84b" opacity="0.18"/><path d="M32 6 Q34.5 29.5 58 32 Q34.5 34.5 32 58 Q29.5 34.5 6 32 Q29.5 29.5 32 6Z" fill="#ffd98a"/><circle cx="32" cy="32" r="3.5" fill="#fff"/></svg>\n`;

writeFileSync(join(root, 'favicon.svg'), favicon);
writeFileSync(join(root, 'art', 'express-globe.svg'), expressGlobe());
console.log('Art generated in public/art');
