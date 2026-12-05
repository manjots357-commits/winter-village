import * as THREE from 'three';

/** Small canvas-generated textures — no downloads needed. */

function canvasTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft round glow, white → transparent. Tint it with material colour. */
export function glowTexture(size = 128) {
  return canvasTexture(size, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    // Smooth, edge-less falloff so halos read as light, not as discs
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const a = Math.exp(-t * t * 7.5) * (1 - t);
      g.addColorStop(t, `rgba(255,255,255,${a.toFixed(3)})`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

/** Four-pointed star flare for the North Star. */
export function flareTexture(size = 512) {
  return canvasTexture(size, (ctx, s) => {
    const c = s / 2;
    const halo = ctx.createRadialGradient(c, c, 0, c, c, c);
    halo.addColorStop(0, 'rgba(255,255,255,1)');
    halo.addColorStop(0.05, 'rgba(255,246,220,0.95)');
    halo.addColorStop(0.16, 'rgba(255,214,150,0.32)');
    halo.addColorStop(0.42, 'rgba(160,190,255,0.08)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, s, s);
    ctx.globalCompositeOperation = 'lighter';
    const ray = (angle, len, width, alpha) => {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(angle);
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, `rgba(255,248,230,${alpha})`);
      g.addColorStop(1, 'rgba(255,248,230,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -width);
      ctx.lineTo(len, 0);
      ctx.lineTo(0, width);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    for (let i = 0; i < 4; i++) ray((i * Math.PI) / 2, c * 0.98, s * 0.018, 0.95);
    for (let i = 0; i < 4; i++) ray((i * Math.PI) / 2 + Math.PI / 4, c * 0.42, s * 0.008, 0.5);
  });
}

/** Wispy fog blob for drifting mist planes. */
export function mistTexture(size = 256, seed = 1) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTexture(size, (ctx, n) => {
    ctx.clearRect(0, 0, n, n);
    for (let i = 0; i < 26; i++) {
      const x = n * (0.15 + rnd() * 0.7);
      const y = n * (0.35 + rnd() * 0.3);
      const r = n * (0.08 + rnd() * 0.18);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.22)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.8, r, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Horizontal log-cabin texture (warm wood with darker seams). */
export function logTexture(size = 256) {
  let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return canvasTexture(size, (ctx, n) => {
    const logs = 5;
    const h = n / logs;
    for (let i = 0; i < logs; i++) {
      const g = ctx.createLinearGradient(0, i * h, 0, (i + 1) * h);
      g.addColorStop(0, '#5a4a40'); g.addColorStop(0.12, '#d8cfc4'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.88, '#cfc4b8'); g.addColorStop(1, '#3a2e28');
      ctx.fillStyle = g;
      ctx.fillRect(0, i * h, n, h);
      ctx.globalAlpha = 0.18;
      for (let k = 0; k < 14; k++) {
        ctx.strokeStyle = rnd() > 0.5 ? '#6b5a4e' : '#ffffff';
        ctx.beginPath();
        const y = i * h + h * (0.2 + rnd() * 0.6);
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(n * 0.3, y + (rnd() - 0.5) * 6, n * 0.7, y + (rnd() - 0.5) * 6, n, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  });
}

/** Grey fieldstone texture for chimneys and walls. */
export function stoneTexture(size = 256) {
  let seed = 21;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return canvasTexture(size, (ctx, n) => {
    ctx.fillStyle = '#3c3a3e';
    ctx.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 26) {
      for (let x = -20; x < n; x += 30 + rnd() * 20) {
        const l = 120 + rnd() * 70;
        ctx.fillStyle = `rgb(${l},${l - 4},${l + 4})`;
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, 28 + rnd() * 16, 22, 6);
        ctx.fill();
      }
    }
  });
}

/** Soft full moon with a cool halo. */
export function moonTexture(size = 256) {
  return canvasTexture(size, (ctx, n) => {
    const c = n / 2;
    const halo = ctx.createRadialGradient(c, c, 0, c, c, c);
    halo.addColorStop(0, 'rgba(255,255,255,1)');
    halo.addColorStop(0.16, 'rgba(240,244,255,1)');
    halo.addColorStop(0.2, 'rgba(200,215,255,0.35)');
    halo.addColorStop(0.5, 'rgba(150,175,235,0.08)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, n, n);
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#7a86a8';
    [[0.46, 0.45, 0.05], [0.55, 0.52, 0.035], [0.5, 0.56, 0.03]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x * n, y * n, r * n, 0, Math.PI * 2); ctx.fill(); });
  });
}

/** Light-shaft gradient: soft vertical beam that fades towards its foot. */
export function shaftTexture(size = 128) {
  return canvasTexture(size, (ctx, n) => {
    const v = ctx.createLinearGradient(0, 0, 0, n);
    v.addColorStop(0, 'rgba(255,255,255,0.9)');
    v.addColorStop(0.6, 'rgba(255,255,255,0.35)');
    v.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, n, n);
    ctx.globalCompositeOperation = 'destination-in';
    const h = ctx.createLinearGradient(0, 0, n, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)');
    h.addColorStop(0.5, 'rgba(0,0,0,1)');
    h.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = h;
    ctx.fillRect(0, 0, n, n);
  });
}
