import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowTexture } from './textures.js';

/**
 * The North Star Express — an isometric snow globe for the Village Guide.
 * A little red train loops through the village; selecting a stop sends it
 * there. Built from primitives + instancing (no model downloads).
 *
 * Stop ids are matched to layout slots below; unknown ids are spaced evenly.
 */
const LAYOUT = {
  'tree-square': { angle: 45, kind: 'tree' },
  'gift-market': { angle: -38, kind: 'market' },
  'santas-workshop': { angle: 222, kind: 'workshop' },
  'ice-rink': { angle: 150, kind: 'rink' },
  'cookie-cottage': { angle: 98, kind: 'cottage' },
};

const C = {
  snow: 0xeef3fa, wood: 0x3b2418, woodLight: 0x6b4430, stone: 0x8f8c96, red: 0xc0283f, redDeep: 0x8e1f31,
  green: 0x24573f, pine: 0x173a2e, gold: 0xf2b84b, warm: 0xffc46b, ice: 0x9fd3ea, iron: 0x2a2a30,
};

function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

export function createExpress(container, { stops, mobile = false, onArrive = () => {}, onPick = () => {} }) {
  const rand = rng(77);
  const ids = stops.map((s) => s.id);

  /* Renderer — transparent so the velvet section shows around the globe */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'express__canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);
  const CAM_DIR = new THREE.Vector3(1, 0.78, 1).normalize();
  const TARGET = new THREE.Vector3(0, 1.2, 0);
  camera.position.copy(TARGET).addScaledVector(CAM_DIR, 60);
  camera.lookAt(TARGET);

  /* Lights */
  scene.add(new THREE.HemisphereLight(0xcfdcff, 0x3a1420, 1.5));
  const moon = new THREE.DirectionalLight(0xdfe8ff, 1.5);
  moon.position.set(-12, 20, 8);
  scene.add(moon);
  const warmLight = new THREE.PointLight(0xffb45a, 40, 16, 1.5);
  warmLight.position.set(0, 4, 0);
  scene.add(warmLight);

  const glowTex = glowTexture(128);
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const snowMat = mat(C.snow, { roughness: 0.95 });
  const woodMat = mat(C.wood);
  const ironMat = mat(C.iron, { roughness: 0.5, metalness: 0.4 });
  const glowMat = (hex, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false });
  const windowMat = glowMat(C.warm, 1.8);

  /* ── Static base with a brass nameplate ─────────────────── */
  const base = new THREE.Group();
  scene.add(base);
  const baseBody = new THREE.Mesh(new THREE.CylinderGeometry(10.3, 11.4, 2.8, 64), mat(0x3a1a12, { roughness: 0.55 }));
  baseBody.position.y = -2.0;
  base.add(baseBody);
  const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 11.9, 0.6, 64), mat(0x2a120c, { roughness: 0.6 }));
  baseFoot.position.y = -3.6;
  base.add(baseFoot);
  const brass = mat(0xd9a441, { roughness: 0.3, metalness: 0.85 });
  for (const [r, y, t] of [[10.32, -0.62, 0.16], [11.45, -3.3, 0.14]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 96), brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    base.add(ring);
  }
  {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 160;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, '#f6d27e'); grad.addColorStop(0.5, '#d9a441'); grad.addColorStop(1, '#a8742a');
    g.fillStyle = grad;
    g.beginPath(); g.roundRect(6, 6, 1012, 148, 40); g.fill();
    g.strokeStyle = 'rgba(60,30,8,0.6)'; g.lineWidth = 4;
    g.beginPath(); g.roundRect(22, 22, 980, 116, 30); g.stroke();
    g.fillStyle = '#3a1a08';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 600 62px "Fraunces Variable", Georgia, serif';
    g.fillText('The North Star Express', 512, 84);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    const a = Math.PI / 4;
    plate.position.set(Math.cos(a) * 10.95, -2.0, Math.sin(a) * 10.95);
    plate.rotation.y = a;
    plate.rotation.x = -0.18;
    base.add(plate);
    base.userData.plateTex = tex;
    base.userData.redrawPlate = () => { tex.needsUpdate = true; };
  }

  /* ── The world inside the glass (rotates when dragged) ──── */
  const world = new THREE.Group();
  scene.add(world);

  const ground = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.2, 0.6, 72, 1), snowMat);
  ground.position.y = -0.3;
  world.add(ground);
  // snow drifts around the rim
  {
    const drift = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), snowMat, 26);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + rand() * 0.2;
      const r = 9.5 + rand() * 0.35;
      const s = 0.45 + rand() * 0.45;
      m.compose(new THREE.Vector3(Math.cos(a) * r, -0.2, Math.sin(a) * r), new THREE.Quaternion(), new THREE.Vector3(s * 1.5, s * 0.4, s));
      drift.setMatrixAt(i, m);
    }
    world.add(drift);
  }

  /* ── Track: a wavy loop around Tree Square ──────────────── */
  const trackPts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 5.1 + 0.55 * Math.sin(a * 3 + 0.6) + 0.25 * Math.cos(a * 5);
    trackPts.push(new THREE.Vector3(Math.cos(a) * r, 0.06, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(trackPts, true, 'centripetal');
  const L = curve.getLength();
  const SAMPLES = 600;
  const sampled = curve.getSpacedPoints(SAMPLES);
  {
    const off = (sign) => sampled.map((p, i) => {
      const t = curve.getTangentAt(i / SAMPLES);
      const n = new THREE.Vector3(-t.z, 0, t.x).normalize();
      return p.clone().addScaledVector(n, 0.19 * sign).setY(0.16);
    });
    const railMat = mat(0x9aa0aa, { roughness: 0.35, metalness: 0.8 });
    for (const s of [1, -1]) {
      const c = new THREE.CatmullRomCurve3(off(s).slice(0, -1), true);
      world.add(new THREE.Mesh(new THREE.TubeGeometry(c, 400, 0.04, 6, true), railMat));
    }
    const count = Math.floor(L / 0.32);
    const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.08, 0.62), mat(0x5a3a26), count);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < count; i++) {
      const u = i / count;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-t.z, t.x));
      m.compose(p.clone().setY(0.06), q, new THREE.Vector3(1, 1, 1));
      sleepers.setMatrixAt(i, m);
    }
    world.add(sleepers);
  }
  const nearestU = (target) => {
    let best = 0, bestD = Infinity;
    sampled.forEach((p, i) => { const d = p.distanceToSquared(target); if (d < bestD) { bestD = d; best = i; } });
    return best / SAMPLES;
  };

  /* ── Builders ───────────────────────────────────────────── */
  const bulbs = []; // {p: world-local Vector3, c: Color, ph}
  const warmTones = [0xffc46b, 0xffd98a, 0xfff0c8, 0xffb347, 0xe8455a];
  function lightString(a, b, sag, n, phase = 0) {
    const pts = [];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      pts.push(p);
      bulbs.push({ p, c: new THREE.Color(warmTones[(i + phase) % warmTones.length]), ph: phase + i * 0.5 });
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, ...pts, b]), new THREE.LineBasicMaterial({ color: 0x1a1210 }));
    world.add(line);
  }
  function pole(x, z, h = 1.4) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, h, 6), ironMat);
    p.position.set(x, h / 2, z);
    world.add(p);
    return new THREE.Vector3(x, h, z);
  }
  function gableHouse({ w, d, h, rh, body, roof = 0x3a2626, door = true }) {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0); shape.lineTo(d / 2, 0); shape.lineTo(d / 2, h); shape.lineTo(0, h + rh); shape.lineTo(-d / 2, h); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.rotateY(-Math.PI / 2); geo.translate(w / 2, 0, 0);
    g.add(new THREE.Mesh(geo, mat(body)));
    const a = Math.atan2(rh, d / 2);
    const Lr = Math.hypot(d / 2 + 0.2, rh + 0.2 * (rh / (d / 2)));
    for (const s of [1, -1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.1, Lr), mat(roof));
      panel.rotation.x = a * s;
      panel.position.set(0, h + rh - (Lr / 2) * Math.sin(a) + 0.06, s * (Lr / 2) * Math.cos(a));
      g.add(panel);
      const sn = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.16, Lr + 0.04), snowMat);
      sn.rotation.x = a * s;
      sn.position.set(0, h + rh - (Lr / 2) * Math.sin(a) + 0.06 + Math.cos(a) * 0.12, s * (Lr / 2) * Math.cos(a) + s * Math.sin(a) * 0.12);
      g.add(sn);
    }
    // amber windows on the long front and both gables
    const win = (x, y, z, ry, sw = 0.32, sh = 0.4) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), windowMat);
      m.position.set(x, y, z); m.rotation.y = ry;
      g.add(m);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.1, 0.05, 0.1), snowMat);
      sill.position.set(x, y - sh / 2 - 0.02, z); sill.rotation.y = ry;
      g.add(sill);
    };
    win(-w * 0.28, h * 0.55, d / 2 + 0.01, 0);
    win(w * 0.28, h * 0.55, d / 2 + 0.01, 0);
    for (const s of [1, -1]) win(s * (w / 2 + 0.01), h * 0.55, 0, s * Math.PI / 2);
    win(w / 2 + 0.01, h + rh * 0.35, 0, Math.PI / 2, 0.22, 0.24);
    if (door) {
      const dr = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.62, 0.04), woodMat);
      dr.position.set(0, 0.31, d / 2 + 0.02);
      g.add(dr);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glowMat(C.warm, 2.2));
      lamp.position.set(0.3, 0.75, d / 2 + 0.08);
      g.add(lamp);
    }
    return g;
  }
  function pine(x, z, s, parent = world) {
    const g = new THREE.Group();
    for (let t = 0; t < 3; t++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.7 - t * 0.17, 0.8, 8), mat(C.pine, { flatShading: true }));
      cone.position.y = 0.55 + t * 0.42;
      g.add(cone);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42 - t * 0.1, 0.34, 8), snowMat);
      cap.position.y = 0.55 + t * 0.42 + 0.26;
      g.add(cap);
    }
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    parent.add(g);
    return g;
  }

  /* Landmarks — each one distinct */
  const landmarkBuilders = {
    tree(g) {
      const parts = [];
      for (let t = 0; t < 6; t++) {
        const cone = new THREE.ConeGeometry(1.9 - t * 0.28, 1.5, 14, 1, true);
        cone.translate(0, 0.9 + t * 0.62, 0);
        parts.push(cone.toNonIndexed());
      }
      const fol = new THREE.Mesh(mergeGeometries(parts), mat(0x1d4a36, { flatShading: true, side: THREE.DoubleSide }));
      g.add(fol);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), woodMat);
      trunk.position.y = 0.25;
      g.add(trunk);
      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.06, 40), mat(0xb9b6c2, { roughness: 0.9 }));
      plaza.position.y = 0.02;
      g.add(plaza);
      // ornaments
      const orn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 10, 8), mat(0xffffff, { roughness: 0.25, metalness: 0.6 }), 34);
      const m = new THREE.Matrix4();
      for (let i = 0; i < 34; i++) {
        const y = 1.0 + rand() * 3.0;
        const r = (1.9 - ((y - 0.9) / 0.62) * 0.28) * 0.78;
        const a = rand() * Math.PI * 2;
        m.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r);
        orn.setMatrixAt(i, m);
        orn.setColorAt(i, new THREE.Color(i % 3 ? C.red : C.gold));
      }
      g.add(orn);
      // spiral of fairy lights
      const n = 70;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const y = 0.9 + t * 3.4;
        const r = Math.max(0.15, 1.75 * (1 - t * 0.95));
        const a = t * Math.PI * 2 * 5;
        bulbs.push({ p: new THREE.Vector3(g.position.x + Math.cos(a) * r, y, g.position.z + Math.sin(a) * r), c: new THREE.Color(warmTones[i % 5]), ph: t * 12, tree: true });
      }
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat(0xffd27a, 2.6));
      star.position.y = 4.55;
      star.scale.set(1, 1.2, 0.5);
      g.add(star);
      g.userData.star = star;
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc670, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      halo.scale.setScalar(2.4);
      halo.position.y = 4.55;
      g.add(halo);
      // lamp poles around the square with lights strung between them
      const poles = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        poles.push(pole(Math.cos(a) * 2.75, Math.sin(a) * 2.75, 1.3));
      }
      poles.forEach((p, i) => lightString(p, poles[(i + 1) % poles.length], 0.28, 8, i * 2));
      return { sign: new THREE.Vector3(0, 5.4, 0), size: 2.6 };
    },
    cottage(g) {
      const h = gableHouse({ w: 2.2, d: 1.7, h: 1.25, rh: 1.0, body: 0x9a5b2e, roof: 0x5a2f18 });
      h.rotation.z = 0.04; // a little crooked
      g.add(h);
      // white icing trim along the eaves
      const icing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.05, 6, 8), snowMat);
      for (let i = 0; i < 9; i++) {
        const d = icing.clone();
        d.position.set(-1.05 + i * 0.26, 1.22, 0.9);
        g.add(d);
      }
      // giant cookie on the roof and candy-cane posts
      const cookie = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 24), mat(0xc98a4a));
      cookie.rotation.z = Math.PI / 2;
      cookie.rotation.y = Math.PI / 2;
      cookie.position.set(-0.4, 2.15, 0.2);
      g.add(cookie);
      for (const x of [-0.55, 0.55]) {
        for (let k = 0; k < 6; k++) {
          const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), mat(k % 2 ? 0xffffff : C.red));
          seg.position.set(x, 0.06 + k * 0.12, 1.15);
          g.add(seg);
        }
      }
      // chimney smoke source
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.6, 0.26), mat(0x4a2a1a));
      ch.position.set(0.6, 2.0, -0.3);
      g.add(ch);
      g.userData.smoke = new THREE.Vector3(0.6, 2.35, -0.3);
      return { sign: new THREE.Vector3(0, 3.1, 0), size: 1.9 };
    },
    market(g) {
      const stripeTex = (a, b) => {
        const c = document.createElement('canvas');
        c.width = 64; c.height = 8;
        const x = c.getContext('2d');
        for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * 8, 0, 8, 8); }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const tones = [['#c0283f', '#fff4e6'], ['#24573f', '#fff4e6'], ['#d9a441', '#fff4e6']];
      tones.forEach(([a, b], i) => {
        const s = new THREE.Group();
        const counter = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.55, 0.6), mat(0x5a3a26));
        counter.position.y = 0.28;
        s.add(counter);
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), windowMat);
        glow.position.set(0, 0.36, 0.31);
        s.add(glow);
        for (const x of [-0.45, 0.45]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), woodMat);
          p.position.set(x, 0.55, 0.28);
          s.add(p);
        }
        const roof = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.85), new THREE.MeshStandardMaterial({ map: stripeTex(a, b), roughness: 0.8 }));
        roof.position.set(0, 1.12, 0.1);
        roof.rotation.x = 0.28;
        s.add(roof);
        const sn = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.5), snowMat);
        sn.position.set(0, 1.2, -0.05);
        sn.rotation.x = 0.28;
        s.add(sn);
        s.position.set((i - 1) * 1.2, 0, i === 1 ? -0.25 : 0);
        g.add(s);
      });
      // stacked gifts with ribbons
      const giftCols = [C.red, C.green, C.gold, 0x2b3f66, C.red];
      giftCols.forEach((col, i) => {
        const sz = 0.26 + rand() * 0.14;
        const box = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), mat(col));
        box.position.set(-1.2 + i * 0.55, sz / 2 + (i === 2 ? 0.3 : 0), 0.85);
        box.rotation.y = rand();
        g.add(box);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(sz + 0.01, sz + 0.01, 0.05), mat(C.gold, { metalness: 0.5, roughness: 0.4 }));
        rib.position.copy(box.position); rib.rotation.copy(box.rotation);
        g.add(rib);
      });
      g.updateMatrixWorld(true);
      const la = g.localToWorld(new THREE.Vector3(-1.9, 0, -0.2));
      const lb = g.localToWorld(new THREE.Vector3(1.9, 0, -0.2));
      const pa = pole(la.x, la.z, 1.5);
      const pb = pole(lb.x, lb.z, 1.5);
      lightString(pa, pb, 0.35, 14, 3);
      return { sign: new THREE.Vector3(0, 2.4, 0), size: 2.2 };
    },
    rink(g) {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.18, 40), snowMat);
      rim.scale.z = 0.72;
      rim.position.y = 0.06;
      g.add(rim);
      const ice = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.2, 40), new THREE.MeshStandardMaterial({ color: C.ice, roughness: 0.08, metalness: 0.15, emissive: 0x16405a, emissiveIntensity: 0.25 }));
      ice.scale.z = 0.72;
      ice.position.y = 0.08;
      g.add(ice);
      // two tiny skaters that glide around
      const skaters = new THREE.Group();
      [[C.red, 0.0], [C.green, Math.PI]].forEach(([col, a]) => {
        const sk = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 4, 8), mat(col));
        body.position.y = 0.38;
        sk.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat(0xe8c8a8));
        head.position.y = 0.6;
        sk.add(head);
        const hat = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 8), mat(0xffffff));
        hat.position.y = 0.7;
        sk.add(hat);
        sk.userData.a = a;
        skaters.add(sk);
      });
      g.add(skaters);
      g.userData.skaters = skaters;
      const poles = [];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.6;
        g.updateMatrixWorld(true);
        const lp = g.localToWorld(new THREE.Vector3(Math.cos(a) * 1.95, 0, Math.sin(a) * 1.45));
        poles.push(pole(lp.x, lp.z, 1.1));
      }
      poles.forEach((p, i) => lightString(p, poles[(i + 1) % poles.length], 0.22, 7, i));
      return { sign: new THREE.Vector3(0, 1.9, 0), size: 2.0 };
    },
    workshop(g) {
      const h = gableHouse({ w: 3.0, d: 2.1, h: 1.7, rh: 1.2, body: C.redDeep, roof: 0x2a1d18, door: false });
      g.add(h);
      // big glowing double door
      const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.95), glowMat(0xffb45a, 1.6));
      door.position.set(0, 0.48, 1.06);
      g.add(door);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.08, 0.06), woodMat);
      frame.position.set(0, 0.52, 1.04);
      g.add(frame);
      // clock tower
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.7), mat(0x6b1424));
      tower.position.set(-0.8, 3.0, 0);
      g.add(tower);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.8, 4), mat(0x2a1d18));
      cap.position.set(-0.8, 4.0, 0);
      cap.rotation.y = Math.PI / 4;
      g.add(cap);
      const capSnow = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.4, 4), snowMat);
      capSnow.position.set(-0.8, 4.22, 0);
      capSnow.rotation.y = Math.PI / 4;
      g.add(capSnow);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), glowMat(0xfff0c8, 1.4));
      face.position.set(-0.8, 3.15, 0.36);
      g.add(face);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.3), mat(0x4a2a1a));
      ch.position.set(0.9, 3.0, -0.4);
      g.add(ch);
      g.userData.smoke = new THREE.Vector3(0.9, 3.5, -0.4);
      // a sleigh by the door
      const sleigh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.28, 0.38), mat(C.red));
      sleigh.position.set(1.3, 0.25, 1.4);
      g.add(sleigh);
      const runner = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.03, 6, 16, Math.PI), brass);
      runner.position.set(1.3, 0.08, 1.4);
      g.add(runner);
      return { sign: new THREE.Vector3(0, 4.9, 0), size: 2.6 };
    },
  };

  /* Place landmarks, stations, signposts */
  const landmarkGroups = [];
  const smokeSources = [];
  const stations = {}; // id → u
  const signAnchors = {}; // id → local Vector3
  const rings = {};
  stops.forEach((stop, i) => {
    const lay = LAYOUT[stop.id] || { angle: (i / stops.length) * 360, kind: 'cottage' };
    const a = (lay.angle * Math.PI) / 180;
    const g = new THREE.Group();
    g.userData.stopId = stop.id;
    const onTrack = lay.kind === 'tree';
    const pos = onTrack ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(Math.cos(a) * 7.7, 0, Math.sin(a) * 7.7);
    g.position.copy(pos);
    // face the centre (front +z toward the middle)
    if (!onTrack) g.rotation.y = Math.atan2(-pos.x, -pos.z);
    world.add(g);
    const info = landmarkBuilders[lay.kind](g);
    const LS = onTrack ? 1 : 1.32;
    g.scale.setScalar(LS);
    info.size *= LS;
    landmarkGroups.push(g);
    if (g.userData.smoke) smokeSources.push(() => g.localToWorld(g.userData.smoke.clone()));

    // station on the track nearest the landmark direction
    const dirPoint = new THREE.Vector3(Math.cos(a) * 5, 0, Math.sin(a) * 5);
    const u = nearestU(dirPoint);
    stations[stop.id] = u;
    const sp = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    const outward = new THREE.Vector3(-t.z, 0, t.x).normalize();
    if (outward.dot(onTrack ? sp.clone().negate() : sp) < 0) outward.negate();
    const plat = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.6), mat(C.stone));
    slab.position.y = 0.08;
    plat.add(slab);
    const slabSnow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.5), snowMat);
    slabSnow.position.y = 0.18;
    plat.add(slabSnow);
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.9, 6), ironMat);
    lampPost.position.set(0.6, 0.6, 0);
    plat.add(lampPost);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), glowMat(C.warm, 2.4));
    lamp.position.set(0.6, 1.1, 0);
    plat.add(lamp);
    plat.position.copy(sp).addScaledVector(outward, 0.72).setY(0);
    plat.rotation.y = Math.atan2(-t.z, t.x);
    world.add(plat);

    // hotspot anchor (the hotspot itself is a crisp HTML button)
    signAnchors[stop.id] = onTrack
      ? new THREE.Vector3(1.3, 2.4, 1.3)
      : pos.clone().setY(info.sign.y * LS * 0.62);

    // selection glow ring under the landmark
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(info.size * 0.82, info.size, 48),
      new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(pos).setY(0.04);
    if (lay.kind === 'rink') ring.scale.y = 0.8;
    world.add(ring);
    rings[stop.id] = ring;
  });

  /* Pines around the rim */
  {
    const n = mobile ? 20 : 30;
    let guard = 0, placed = 0;
    while (placed < n && guard++ < 2000) {
      const a = rand() * Math.PI * 2;
      const r = 3.2 + rand() * 6.2;
      const p = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
      if (r > 9.5) continue;
      if (sampled.some((s, i) => i % 6 === 0 && s.distanceTo(p) < 1.2)) continue;
      if (landmarkGroups.some((g) => g.position.distanceTo(p) < (g.userData.stopId === 'tree-square' ? 3.1 : 3.1))) continue;
      pine(p.x, p.z, 0.55 + rand() * 0.6);
      placed++;
    }
  }

  /* Bulbs: one instanced mesh + additive halos */
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), bulbs.length);
  {
    const m = new THREE.Matrix4();
    bulbs.forEach((b, i) => { m.makeTranslation(b.p.x, b.p.y, b.p.z); bulbMesh.setMatrixAt(i, m); bulbMesh.setColorAt(i, b.c); });
  }
  world.add(bulbMesh);
  const haloGeo = new THREE.BufferGeometry().setFromPoints(bulbs.map((b) => b.p));
  const haloCol = new Float32Array(bulbs.length * 3);
  haloGeo.setAttribute('color', new THREE.BufferAttribute(haloCol, 3));
  const halos = new THREE.Points(haloGeo, new THREE.PointsMaterial({ map: glowTex, size: 14, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  world.add(halos);

  /* ── The train ──────────────────────────────────────────── */
  const train = [];
  {
    const engine = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.42), ironMat);
    chassis.position.y = 0.3;
    engine.add(chassis);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.6, 16), mat(C.red, { roughness: 0.45, metalness: 0.2 }));
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(0.15, 0.52, 0);
    engine.add(boiler);
    for (const x of [0.0, 0.3]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.018, 6, 20), brass);
      band.rotation.y = Math.PI / 2;
      band.position.set(x, 0.52, 0);
      engine.add(band);
    }
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.42), mat(C.red, { roughness: 0.45 }));
    cab.position.set(-0.3, 0.6, 0);
    engine.add(cab);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.44), windowMat);
    cabWin.position.set(-0.3, 0.68, 0);
    engine.add(cabWin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.5), ironMat);
    roof.position.set(-0.3, 0.84, 0);
    engine.add(roof);
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.26, 10), ironMat);
    chimney.position.set(0.35, 0.78, 0);
    engine.add(chimney);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glowMat(0xfff0c8, 3));
    light.position.set(0.47, 0.55, 0);
    engine.add(light);
    const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe2a0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    beam.scale.setScalar(0.9);
    beam.position.set(0.5, 0.55, 0);
    engine.add(beam);
    const cow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 4), ironMat);
    cow.rotation.z = -Math.PI / 2;
    cow.position.set(0.55, 0.3, 0);
    engine.add(cow);
    engine.userData.chimney = new THREE.Vector3(0.35, 0.95, 0);
    train.push({ obj: engine, offset: 0 });

    [[C.green, 1.02], [C.redDeep, 1.9]].forEach(([col, off]) => {
      const car = new THREE.Group();
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.4), ironMat);
      ch.position.y = 0.3;
      car.add(ch);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.36, 0.4), mat(col, { roughness: 0.5 }));
      body.position.y = 0.53;
      car.add(body);
      const wins = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.42), windowMat);
      wins.position.y = 0.58;
      car.add(wins);
      const cr = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.46), snowMat);
      cr.position.y = 0.74;
      car.add(cr);
      train.push({ obj: car, offset: off });
    });
    const wheelGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12);
    train.forEach((t) => { t.offset *= 1.3; t.obj.scale.setScalar(1.3); });
    train.forEach(({ obj }) => {
      for (const x of [-0.25, 0.25]) for (const z of [-0.2, 0.2]) {
        const w = new THREE.Mesh(wheelGeo, ironMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(x, 0.2, z);
        obj.add(w);
      }
      world.add(obj);
    });
  }

  /* Smoke puffs (engine + chimneys) and snow inside the globe */
  const PUFFS = 60;
  const puffPos = new Float32Array(PUFFS * 3);
  const puffLife = new Float32Array(PUFFS).fill(1);
  const puffVel = [];
  for (let i = 0; i < PUFFS; i++) puffVel.push(new THREE.Vector3());
  const puffGeo = new THREE.BufferGeometry();
  puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3));
  const puffs = new THREE.Points(puffGeo, new THREE.PointsMaterial({ map: glowTex, size: 18, sizeAttenuation: false, color: 0xd8dcea, transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(puffs);
  let puffIdx = 0;
  function emitPuff(p, strength = 1) {
    const i = puffIdx++ % PUFFS;
    puffPos.set([p.x, p.y, p.z], i * 3);
    puffLife[i] = 0;
    puffVel[i].set((Math.random() - 0.5) * 0.25, 0.7 + Math.random() * 0.4 * strength, (Math.random() - 0.5) * 0.25);
  }

  const SNOW = mobile ? 260 : 480;
  const snowPos = new Float32Array(SNOW * 3);
  const DOME_R = 10.4, DOME_Y = 0.8;
  const domeTop = (x, z) => DOME_Y + Math.sqrt(Math.max(0, DOME_R * DOME_R - x * x - z * z)) - 0.4;
  for (let i = 0; i < SNOW; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 9.3;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    snowPos.set([x, Math.random() * domeTop(x, z), z], i * 3);
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ map: glowTex, size: mobile ? 5 : 6, sizeAttenuation: false, color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
  scene.add(snow);

  /* ── Glass dome (fresnel rim + a curved highlight) ─────── */
  const theta = Math.acos(-(DOME_Y + 0.6) / DOME_R);
  const domeGeo = new THREE.SphereGeometry(DOME_R, 64, 40, 0, Math.PI * 2, 0, theta);
  const domeMat = (side, strength) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side,
    uniforms: { uStrength: { value: strength } },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uStrength;
      varying vec3 vN;
      void main() {
        vec3 n = normalize(vN);
        float f = pow(1.0 - abs(n.z), 2.6);
        float hl = smoothstep(0.18, 0.0, abs(length(n.xy - vec2(-0.28, 0.32)) - 0.5)) * smoothstep(-0.2, 0.6, n.y) * smoothstep(0.3, -0.6, n.x);
        float spot = smoothstep(0.16, 0.0, length(n.xy - vec2(-0.45, 0.55)));
        vec3 col = mix(vec3(0.78, 0.86, 1.0), vec3(1.0), f);
        float a = (0.035 + f * 0.5 + hl * 0.28 + spot * 0.5) * uStrength;
        gl_FragColor = vec4(col, a);
      }`,
  });
  const domeBack = new THREE.Mesh(domeGeo, domeMat(THREE.BackSide, 0.35));
  const domeFront = new THREE.Mesh(domeGeo, domeMat(THREE.FrontSide, 1));
  domeBack.position.y = domeFront.position.y = DOME_Y;
  domeFront.renderOrder = 10;
  scene.add(domeBack, domeFront);

  /* ── Train motion ───────────────────────────────────────── */
  let yaw = 0, yawTarget = 0, yawVel = 0;
  let u = stations[ids[0]] ?? 0;
  let travel = null; // { from, du, t0, dur, id }
  let currentId = ids[0];
  const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const tmpP = new THREE.Vector3();
  const tmpT = new THREE.Vector3();
  function placeTrain() {
    train.forEach(({ obj, offset }) => {
      const uu = (((u - offset / L) % 1) + 1) % 1;
      curve.getPointAt(uu, tmpP);
      curve.getTangentAt(uu, tmpT);
      obj.position.set(tmpP.x, 0.02, tmpP.z);
      obj.rotation.y = Math.atan2(-tmpT.z, tmpT.x);
    });
  }
  placeTrain();

  // Turn the globe so the chosen landmark swings round toward the viewer
  const angles = Object.fromEntries(stops.map((s, i) => [s.id, ((LAYOUT[s.id]?.angle ?? (i / stops.length) * 360) * Math.PI) / 180]));
  function faceLandmark(id) {
    if (LAYOUT[id]?.kind === 'tree') return;
    // back-left of the globe: the landmark's lit front faces the viewer and the tree doesn't hide it
    let want = angles[id] - (192 * Math.PI) / 180;
    while (want - yawTarget > Math.PI) want -= Math.PI * 2;
    while (want - yawTarget < -Math.PI) want += Math.PI * 2;
    yawVel = 0;
    yawTarget = want;
  }

  function travelTo(id) {
    if (!(id in stations)) return;
    currentId = id;
    faceLandmark(id);
    const target = stations[id];
    const du = (((target - u) % 1) + 1) % 1; // always forward, like a real train
    if (du < 0.002) { travel = null; onArrive(id); return; }
    const dur = Math.min(3600, Math.max(1300, du * L * 230));
    travel = { from: u, du, t0: performance.now(), dur, id };
  }

  /* ── Interaction: drag to turn, tap to choose ───────────── */
  let down = null;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, yaw: yawTarget, moved: false, id: e.pointerId };
  });
  window.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) {
      if (e.target === el) hover(e);
      return;
    }
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 6) down.moved = true;
    if (down.moved) {
      const next = down.yaw + dx * 0.008;
      yawVel = next - yawTarget;
      yawTarget = next;
    }
  });
  window.addEventListener('pointerup', (e) => {
    if (!down || e.pointerId !== down.id) return;
    if (!down.moved) {
      const id = pickAt(e);
      if (id) onPick(id);
    }
    down = null;
  });
  function pickAt(e) {
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(landmarkGroups, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.stopId) o = o.parent;
      if (o) return o.userData.stopId;
    }
    return null;
  }
  function hover(e) { el.style.cursor = pickAt(e) ? 'pointer' : 'grab'; }

  /* ── Signpost labels (HTML, projected each frame) ───────── */
  let signEls = {};
  const proj = new THREE.Vector3();
  function placeSigns() {
    const r = el.getBoundingClientRect();
    const w = r.width, h = r.height;
    for (const id of ids) {
      const s = signEls[id];
      if (!s) continue;
      proj.copy(signAnchors[id]);
      world.localToWorld(proj);
      const depth = proj.clone().sub(TARGET).dot(CAM_DIR);
      proj.project(camera);
      s.style.transform = `translate(${((proj.x + 1) / 2) * w}px, ${((1 - proj.y) / 2) * h}px) translate(-50%, -50%)`;
      s.style.opacity = depth < -4.5 ? '0.7' : '1';
      s.style.zIndex = String(Math.round(depth + 20));
    }
  }

  /* ── Resize & loop ──────────────────────────────────────── */
  function resize() {
    const w = container.clientWidth || 600;
    const h = container.clientHeight || 600;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const half = 12.4;
    const hh = aspect >= 1 ? half : half / aspect;
    const hw = hh * aspect;
    camera.left = -hw; camera.right = hw; camera.top = hh; camera.bottom = -hh;
    camera.updateProjectionMatrix();
  }
  resize();

  let running = false;
  let raf = 0;
  let last = performance.now();
  let time = 0;
  let puffTimer = 0;
  const col = new THREE.Color();
  const tmpW = new THREE.Vector3();

  function update(dt) {
    time += dt;
    // globe turning (with gentle inertia)
    if (!down) { yawTarget += yawVel; yawVel *= 0.9; }
    yaw += (yawTarget - yaw) * Math.min(1, dt * (down ? 10 : 2.2));
    world.rotation.y = yaw + Math.sin(time * 0.25) * 0.03;

    // train
    const moving = !!travel;
    if (travel) {
      const k = Math.min(1, (performance.now() - travel.t0) / travel.dur);
      u = (travel.from + travel.du * easeInOut(k)) % 1;
      if (k >= 1) { const id = travel.id; travel = null; onArrive(id); }
    }
    placeTrain();

    // smoke
    puffTimer += dt;
    const rate = moving ? 0.07 : 0.5;
    if (puffTimer > rate) {
      puffTimer = 0;
      const eng = train[0].obj;
      tmpW.copy(eng.userData.chimney);
      eng.localToWorld(tmpW);
      emitPuff(tmpW, moving ? 1.4 : 0.6);
      if (Math.random() < 0.35 && smokeSources.length) emitPuff(smokeSources[Math.floor(Math.random() * smokeSources.length)](), 0.6);
    }
    for (let i = 0; i < PUFFS; i++) {
      if (puffLife[i] >= 1) { puffPos[i * 3 + 1] = -99; continue; }
      puffLife[i] += dt * 0.45;
      puffPos[i * 3] += puffVel[i].x * dt;
      puffPos[i * 3 + 1] += puffVel[i].y * dt;
      puffPos[i * 3 + 2] += puffVel[i].z * dt;
    }
    puffGeo.attributes.position.needsUpdate = true;

    // snow inside the glass
    for (let i = 0; i < SNOW; i++) {
      let x = snowPos[i * 3], y = snowPos[i * 3 + 1], z = snowPos[i * 3 + 2];
      y -= dt * (0.5 + (i % 7) * 0.08);
      x += Math.sin(time * 0.7 + i) * dt * 0.15;
      if (y < 0.05) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 9.2;
        x = Math.cos(a) * r; z = Math.sin(a) * r; y = domeTop(x, z);
      }
      snowPos[i * 3] = x; snowPos[i * 3 + 1] = y; snowPos[i * 3 + 2] = z;
    }
    snowGeo.attributes.position.needsUpdate = true;

    // twinkling string lights — slow staggered warm pulses
    for (let i = 0; i < bulbs.length; i++) {
      const b = bulbs[i];
      const wv = 0.5 + 0.5 * Math.sin(time * 1.5 - b.ph);
      col.copy(b.c).multiplyScalar(1.0 + wv * 1.6);
      bulbMesh.setColorAt(i, col);
      haloCol[i * 3] = b.c.r * (0.25 + wv * 0.7);
      haloCol[i * 3 + 1] = b.c.g * (0.25 + wv * 0.7);
      haloCol[i * 3 + 2] = b.c.b * (0.25 + wv * 0.7);
    }
    bulbMesh.instanceColor.needsUpdate = true;
    haloGeo.attributes.color.needsUpdate = true;

    // landmarks: star spin, skaters, selection ring
    landmarkGroups.forEach((g) => {
      if (g.userData.star) g.userData.star.rotation.y += dt * 0.8;
      if (g.userData.skaters) g.userData.skaters.children.forEach((sk) => {
        const a = time * 0.6 + sk.userData.a;
        sk.position.set(Math.cos(a) * 0.95, 0.06, Math.sin(a) * 0.62);
        sk.rotation.y = -a;
      });
    });
    for (const id of ids) {
      const ring = rings[id];
      const target = id === currentId ? 0.55 + Math.sin(time * 2.4) * 0.2 : 0;
      ring.material.opacity += (target - ring.material.opacity) * Math.min(1, dt * 6);
    }
    warmLight.intensity = 40 + Math.sin(time * 1.5) * 4;
  }

  function render() {
    renderer.render(scene, camera);
    placeSigns();
  }

  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(dt);
    render();
  }

  // Repaint the nameplate once the display font has loaded
  document.fonts?.load('italic 600 62px "Fraunces Variable"').then(() => {
    const c = base.userData.plateTex.image;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const grad = g.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, '#f6d27e'); grad.addColorStop(0.5, '#d9a441'); grad.addColorStop(1, '#a8742a');
    g.fillStyle = grad; g.beginPath(); g.roundRect(6, 6, 1012, 148, 40); g.fill();
    g.strokeStyle = 'rgba(60,30,8,0.6)'; g.lineWidth = 4; g.beginPath(); g.roundRect(22, 22, 980, 116, 30); g.stroke();
    g.fillStyle = '#3a1a08'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 600 62px "Fraunces Variable", Georgia, serif';
    g.fillText('The North Star Express', 512, 84);
    base.userData.redrawPlate();
  }).catch(() => {});

  update(0);
  render();

  return {
    setSigns(map) { signEls = map; placeSigns(); },
    travelTo,
    start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    resize() { resize(); render(); },
    get state() { return { u, moving: !!travel, current: currentId, stations: { ...stations } }; },
    dispose() { this.stop(); renderer.dispose(); el.remove(); },
  };
}
