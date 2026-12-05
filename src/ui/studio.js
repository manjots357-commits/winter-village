import { $, store } from './utils.js';

/**
 * Wish Card Studio — draws the card on a <canvas> and exports a PNG.
 * The wish is kept only in this browser's localStorage. Nothing is sent.
 */
const W = 1080;
const H = 1350;
const SERIF = '"Fraunces Variable", Georgia, serif';
const SANS = '"Figtree Variable", system-ui, sans-serif';

function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

function star4(ctx, x, y, r, color, glow = 0) {
  ctx.save();
  if (glow) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, glow);
    g.addColorStop(0, 'rgba(255,230,170,0.55)');
    g.addColorStop(0.3, 'rgba(255,210,140,0.16)');
    g.addColorStop(1, 'rgba(255,210,140,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - glow, y - glow, glow * 2, glow * 2);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  const k = r * 0.16;
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + k, y - k, x + r, y);
  ctx.quadraticCurveTo(x + k, y + k, x, y + r);
  ctx.quadraticCurveTo(x - k, y + k, x - r, y);
  ctx.quadraticCurveTo(x - k, y - k, x, y - r);
  ctx.fill();
  ctx.restore();
}

function dots(ctx, n, seed, color, maxR, area = [0, 0, W, H]) {
  const r = rng(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.25 + r() * 0.75;
    ctx.beginPath();
    ctx.arc(area[0] + r() * area[2], area[1] + r() * area[3], 0.8 + r() * maxR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function mountains(ctx, y, color, seed, amp) {
  const r = rng(seed);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  let x = 0;
  ctx.lineTo(0, y);
  while (x < W) {
    const step = 60 + r() * 120;
    ctx.lineTo(x + step / 2, y - amp * (0.4 + r() * 0.6));
    ctx.lineTo(x + step, y - r() * amp * 0.2);
    x += step;
  }
  ctx.lineTo(W, H);
  ctx.fill();
}

function pine(ctx, x, y, h, color, snow) {
  ctx.fillStyle = color;
  for (let t = 0; t < 3; t++) {
    const w = h * (0.5 - t * 0.1);
    const ty = y - t * h * 0.28;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty);
    ctx.lineTo(x, ty - h * 0.45);
    ctx.lineTo(x + w / 2, ty);
    ctx.fill();
    if (snow) {
      ctx.fillStyle = snow;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.18, ty - h * 0.3);
      ctx.lineTo(x, ty - h * 0.45);
      ctx.lineTo(x + w * 0.18, ty - h * 0.3);
      ctx.fill();
      ctx.fillStyle = color;
    }
  }
}

function cottages(ctx, baseY, body, roof, win) {
  const r = rng(31);
  let x = 40;
  while (x < W - 40) {
    const w = 110 + r() * 60;
    const h = 70 + r() * 40;
    ctx.fillStyle = body;
    ctx.fillRect(x, baseY - h, w, h);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - 12, baseY - h);
    ctx.lineTo(x + w / 2, baseY - h - 60 - r() * 20);
    ctx.lineTo(x + w + 12, baseY - h);
    ctx.fill();
    ctx.fillStyle = win;
    ctx.shadowColor = win;
    ctx.shadowBlur = 24;
    ctx.fillRect(x + w * 0.2, baseY - h * 0.7, 22, 26);
    ctx.fillRect(x + w * 0.62, baseY - h * 0.7, 22, 26);
    ctx.shadowBlur = 0;
    x += w + 30 + r() * 30;
  }
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

const DESIGNS = {
  midnight: {
    label: 'Midnight Star',
    swatch: 'radial-gradient(circle at 50% 22%, #ffd98a 0 4%, transparent 14%), linear-gradient(#070d1a, #1c2c4f)',
    ink: '#f6f1e7', accent: '#ffd98a', sub: '#c9cfdc',
    bg(ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#050a16'); g.addColorStop(0.65, '#14213d'); g.addColorStop(1, '#22345a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      dots(ctx, 220, 7, '#ffffff', 1.6, [0, 0, W, H * 0.7]);
      star4(ctx, W / 2, 210, 70, '#fff6dc', 330);
      mountains(ctx, H - 230, '#1c2c4f', 3, 160);
      mountains(ctx, H - 140, '#0f1a31', 9, 110);
      ctx.fillStyle = '#e8eef7';
      ctx.fillRect(0, H - 70, W, 70);
      const r = rng(5);
      for (let i = 0; i < 14; i++) pine(ctx, 40 + r() * (W - 80), H - 60, 90 + r() * 70, '#0c1a17', '#e8eef7');
    },
  },
  evergreen: {
    label: 'Evergreen',
    swatch: 'radial-gradient(circle at 50% 24%, transparent 0 9%, #2d6a4f 10% 15%, transparent 16%), linear-gradient(#173a2e, #0f2a20)',
    ink: '#f6f1e7', accent: '#ffd98a', sub: '#cfe0d4',
    bg(ctx) {
      ctx.fillStyle = '#123227'; ctx.fillRect(0, 0, W, H);
      const r = rng(13);
      ctx.globalAlpha = 0.18;
      for (let i = 0; i < 26; i++) pine(ctx, r() * W, 200 + r() * (H - 100), 120 + r() * 120, '#2d6a4f');
      ctx.globalAlpha = 1;
      // wreath
      const cx = W / 2, cy = 250, R = 130;
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        ctx.rotate(a + (i % 2 ? 0.6 : -0.6));
        ctx.fillStyle = i % 3 ? '#2d6a4f' : '#3e8a66';
        ctx.beginPath(); ctx.ellipse(0, 0, 34, 13, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + 0.2;
        ctx.fillStyle = '#d23a50';
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (R + (i % 2 ? 14 : -14)), cy + Math.sin(a) * (R + (i % 2 ? 14 : -14)), 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#c0283f';
      ctx.beginPath(); ctx.moveTo(cx, cy + R); ctx.lineTo(cx - 70, cy + R - 40); ctx.lineTo(cx - 64, cy + R + 36); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx, cy + R); ctx.lineTo(cx + 70, cy + R - 40); ctx.lineTo(cx + 64, cy + R + 36); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy + R, 18, 0, Math.PI * 2); ctx.fill();
      star4(ctx, cx, cy, 34, '#ffd98a', 120);
      ctx.strokeStyle = 'rgba(255,217,138,0.5)'; ctx.lineWidth = 3;
      ctx.strokeRect(36, 36, W - 72, H - 72);
    },
  },
  cranberry: {
    label: 'Cranberry Ribbon',
    swatch: 'linear-gradient(135deg, transparent 44%, #f2b84b 45% 52%, transparent 53%), #8e1f31',
    ink: '#fff5e8', accent: '#ffd98a', sub: '#f3d2d6',
    bg(ctx) {
      const g = ctx.createRadialGradient(W / 2, H * 0.45, 100, W / 2, H / 2, H * 0.8);
      g.addColorStop(0, '#b3263e'); g.addColorStop(1, '#6b1424');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#f2b84b'; ctx.lineWidth = 6; ctx.strokeRect(40, 40, W - 80, H - 80);
      ctx.lineWidth = 2; ctx.strokeRect(58, 58, W - 116, H - 116);
      // ribbon across the corner + bow
      ctx.fillStyle = '#f2b84b';
      ctx.beginPath(); ctx.moveTo(W - 330, 0); ctx.lineTo(W - 250, 0); ctx.lineTo(W, 250); ctx.lineTo(W, 330); ctx.closePath(); ctx.fill();
      const bx = W - 190, by = 190;
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.ellipse(bx - 60, by - 40, 70, 34, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx + 40, by + 60, 70, 34, -0.95, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2b84b';
      ctx.beginPath(); ctx.arc(bx, by, 30, 0, Math.PI * 2); ctx.fill();
      dots(ctx, 90, 21, '#ffd98a', 2.4);
      star4(ctx, 190, 210, 46, '#ffe7b0', 160);
    },
  },
  snowfall: {
    label: 'Snowfall',
    swatch: 'radial-gradient(circle at 30% 30%, #9fb3d6 0 3%, transparent 4%), radial-gradient(circle at 70% 55%, #9fb3d6 0 3%, transparent 4%), #f6f1e7',
    ink: '#14213d', accent: '#a3263a', sub: '#46557a',
    bg(ctx) {
      ctx.fillStyle = '#f6f1e7'; ctx.fillRect(0, 0, W, H);
      dots(ctx, 260, 17, '#9fb3d6', 5);
      ctx.fillStyle = '#e3e9f3';
      ctx.beginPath(); ctx.moveTo(0, H - 190);
      ctx.bezierCurveTo(W * 0.3, H - 250, W * 0.6, H - 150, W, H - 220);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
      cottages(ctx, H - 150, '#14213d', '#a3263a', '#ffc46b');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, H - 150, W, 150);
      star4(ctx, W / 2, 200, 50, '#f2b84b', 0);
    },
  },
};

export function initStudio() {
  const form = $('[data-studio-form]');
  const canvas = $('[data-card-canvas]');
  const ctx = canvas.getContext('2d');
  const designsBox = $('[data-designs]');
  const status = $('[data-studio-status]');
  const counter = $('[data-wish-count]');
  const fields = { to: form.elements.to, wish: form.elements.wish, from: form.elements.from };

  designsBox.innerHTML = Object.entries(DESIGNS)
    .map(([id, d], i) => `
      <div class="design-opt">
        <input type="radio" name="design" id="design-${id}" value="${id}" ${i === 0 ? 'checked' : ''} />
        <label for="design-${id}"><span class="swatch" style="--sw:${d.swatch}"></span>${d.label}</label>
      </div>`)
    .join('');

  const saved = store.get('wishcard', null);
  if (saved) {
    fields.to.value = saved.to || '';
    fields.wish.value = saved.wish || '';
    fields.from.value = saved.from || '';
    if (DESIGNS[saved.design]) form.elements.design.value = saved.design;
  }

  const state = () => ({
    design: form.elements.design.value || 'midnight',
    to: fields.to.value.trim(),
    wish: fields.wish.value.trim(),
    from: fields.from.value.trim(),
  });

  function draw() {
    const s = state();
    const d = DESIGNS[s.design];
    ctx.clearRect(0, 0, W, H);
    d.bg(ctx);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    // Each design leaves a calm region for the words; centre the text block in it
    const REGION = { midnight: [380, 1020], evergreen: [440, 1180], cranberry: [300, 1180], snowfall: [300, 1050] }[s.design];
    const wish = s.wish || 'May your home be warm, your table full and your heart light.';
    let size = 66;
    let lines;
    do {
      ctx.font = `500 ${size}px ${SERIF}`;
      lines = wrap(ctx, wish, W - 240);
      size -= 4;
    } while (lines.length * size * 1.3 > 470 && size > 34);
    size += 4;
    const lh = size * 1.32;
    const blockH = 64 + 46 + lines.length * lh + 30 + 46;
    const top = Math.round((REGION[0] + REGION[1]) / 2 - blockH / 2) + 56;

    ctx.fillStyle = d.accent;
    ctx.font = `italic 400 64px ${SERIF}`;
    ctx.fillText(s.to ? `Dear ${s.to},` : 'Dear friend,', W / 2, top);

    ctx.fillStyle = d.ink;
    ctx.font = `500 ${size}px ${SERIF}`;
    lines.forEach((l, i) => ctx.fillText(l, W / 2, top + 46 + lh * 0.85 + i * lh));

    const after = top + 46 + lines.length * lh + 60;
    ctx.fillStyle = d.sub;
    ctx.font = `italic 400 46px ${SERIF}`;
    ctx.fillText(`— ${s.from || 'with love'}`, W / 2, after);

    ctx.font = `700 24px ${SANS}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
    ctx.fillStyle = s.design === 'snowfall' || s.design === 'midnight' ? '#46557a' : 'rgba(246,241,231,0.75)';
    ctx.fillText('THE NORTH STAR VILLAGE · CHRISTMAS', W / 2, s.design === 'midnight' ? H - 26 : H - 96);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    canvas.setAttribute('aria-label', `Preview of your ${d.label} wish card. ${s.to ? 'To ' + s.to + '. ' : ''}${wish} ${s.from ? 'From ' + s.from + '.' : ''}`);
  }

  let saveTimer = 0;
  function onChange() {
    counter.textContent = `${fields.wish.value.length} / ${fields.wish.maxLength} characters`;
    draw();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      status.textContent = store.set('wishcard', state()) ? 'Saved on this device.' : 'Couldn’t save on this device (storage is off) — your card still works.';
    }, 400);
  }

  form.addEventListener('input', onChange);
  form.addEventListener('change', onChange);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(saveTimer);
    store.set('wishcard', state());
    draw();
    const done = (blob) => {
      if (!blob) { status.textContent = 'Sorry — this browser couldn’t create the image.'; return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const who = state().to.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase();
      a.href = url;
      a.download = `north-star-wish${who ? '-for-' + who : ''}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Also show the finished image, so it can be long-pressed / right-clicked to save
      // on devices or embedded viewers where automatic downloads are blocked.
      let saved = document.querySelector('[data-card-saved]');
      if (!saved) {
        saved = document.createElement('div');
        saved.className = 'studio__saved';
        saved.setAttribute('data-card-saved', '');
        canvas.closest('figure').after(saved);
      }
      const prev = saved.querySelector('img')?.src;
      saved.innerHTML = `<img alt="Your finished wish card" width="1080" height="1350" /><p class="field__hint">If the download didn’t start, long-press or right-click the card above to save it.</p>`;
      saved.querySelector('img').src = url;
      if (prev) URL.revokeObjectURL(prev);
      status.textContent = 'Your card is ready as a PNG. It never left your device.';
    };
    canvas.toBlob(done, 'image/png');
  });
  $('[data-studio-clear]').addEventListener('click', () => {
    form.reset();
    store.remove('wishcard');
    onChange();
    status.textContent = 'Cleared. Start a fresh wish whenever you like.';
    fields.to.focus();
  });

  // Draw once now, and again when the display fonts are ready
  counter.textContent = `${fields.wish.value.length} / ${fields.wish.maxLength} characters`;
  draw();
  if (document.fonts?.load) {
    Promise.all([
      document.fonts.load(`italic 400 64px ${SERIF}`),
      document.fonts.load(`500 64px ${SERIF}`),
      document.fonts.load(`700 24px ${SANS}`),
    ]).then(draw, draw);
  }
}
