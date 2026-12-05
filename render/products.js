import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { glowTexture } from '../src/scene/textures.js';

/**
 * Studio product renders for the Gift Shop (offline: run via render.html).
 * Dark pine/navy studio sweep, warm key light, gold rim, soft bokeh.
 */
const S = 900;

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const gold = () => new THREE.MeshPhysicalMaterial({ color: 0xe0b45c, metalness: 1, roughness: 0.22, clearcoat: 0.3 });
const brass = () => new THREE.MeshPhysicalMaterial({ color: 0xc89a4a, metalness: 1, roughness: 0.35 });
const glass = (tint = 0xffffff) => new THREE.MeshPhysicalMaterial({ color: tint, metalness: 0, roughness: 0.03, transmission: 1, thickness: 0.4, ior: 1.5, transparent: true, envMapIntensity: 1.2, specularIntensity: 1 });
const woodTex = () => canvasTex(512, 512, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#5a3a24'); grad.addColorStop(0.5, '#7a5236'); grad.addColorStop(1, '#4e321f');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${30 + Math.random() * 30},${18 + Math.random() * 14},10,${0.15 + Math.random() * 0.25})`;
    g.lineWidth = 1 + Math.random() * 2;
    g.beginPath();
    const x = Math.random() * w;
    g.moveTo(x, 0);
    g.bezierCurveTo(x + 20 * Math.sin(i), h * 0.3, x - 20 * Math.cos(i), h * 0.6, x + 10, h);
    g.stroke();
  }
});
const wood = () => new THREE.MeshPhysicalMaterial({ map: woodTex(), roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 });
const glossy = (color) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.65, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });

function star(points, outer, inner, depth = 0.12, bevel = 0.04) {
  const sh = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : (points === 8 && (i / 2) % 2 ? outer * 0.62 : outer);
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i) sh.lineTo(x, y); else sh.moveTo(x, y);
  }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 4 });
  g.center();
  return g;
}

function bauble(color, r = 0.32) {
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), glossy(color));
  g.add(ball);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.26, r * 0.22, 24), gold());
  cap.position.y = r * 1.02;
  g.add(cap);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.12, r * 0.025, 12, 32), gold());
  loop.position.y = r * 1.22;
  g.add(loop);
  return g;
}

const BUILD = {
  'snow-globe'(root) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.7, 64), wood());
    base.position.y = 0.35;
    root.add(base);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.05, 16, 96), brass());
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.72;
    root.add(rim);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.06, 64), new THREE.MeshStandardMaterial({ color: 0xb8c4d6, roughness: 0.95 }));
    plate.position.y = 0.76;
    root.add(plate);
    // miniature village
    const fir = new THREE.Group();
    for (let t = 0; t < 4; t++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.34 - t * 0.07, 0.36, 24), new THREE.MeshStandardMaterial({ color: 0x1d4a36, roughness: 0.8 }));
      c.position.y = 0.95 + t * 0.2;
      fir.add(c);
    }
    const st = new THREE.Mesh(star(5, 0.07, 0.03, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd27a).multiplyScalar(3), toneMapped: false }));
    st.position.y = 1.78;
    fir.add(st);
    fir.position.set(0.1, 0, -0.15);
    root.add(fir);
    const cabin = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.28, 0.3, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x5a3e2c, roughness: 0.7 }));
    cabin.position.set(-0.36, 0.93, 0.25);
    root.add(cabin);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 4), new THREE.MeshStandardMaterial({ color: 0xf4f7fc, roughness: 0.9 }));
    roof.rotation.y = Math.PI / 4; roof.position.set(-0.36, 1.17, 0.25);
    root.add(roof);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc46b).multiplyScalar(2.5), toneMapped: false }));
    win.position.set(-0.36, 0.95, 0.401);
    root.add(win);
    // drifting snow inside the glass
    const flakes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 180);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 180; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.78, y = 0.9 + Math.random() * 1.3;
      if (Math.hypot(r, y - 1.55) > 0.9) { i--; continue; }
      m.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r);
      flakes.setMatrixAt(i, m);
    }
    root.add(flakes);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 96, 64), glass());
    dome.position.y = 1.55;
    root.add(dome);
    const glow = new THREE.PointLight(0xffc46b, 0.5, 1.6, 2);
    glow.position.set(-0.3, 1.0, 0.4);
    root.add(glow);
    return { cam: [0, 1.6, 5.4], look: [0, 1.25, 0] };
  },
  'cocoa-tin'(root) {
    const tinMat = new THREE.MeshPhysicalMaterial({ color: 0x0f4d36, metalness: 0.6, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 });
    const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 96), tinMat);
    tin.position.y = 0.65;
    root.add(tin);
    for (const y of [0.12, 1.18]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.765, 0.765, 0.1, 96), gold());
      band.position.y = y;
      root.add(band);
    }
    const label = canvasTex(1024, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#e8c27a';
      g.textAlign = 'center';
      g.font = 'italic 600 92px Georgia, serif';
      g.fillText('Spiced Cocoa', w / 2, 130);
      g.font = '600 34px Georgia, serif';
      g.fillText('W I N T E R   V I L L A G E', w / 2, 200);
    });
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.752, 0.752, 0.6, 96, 1, true, -Math.PI * 0.42, Math.PI * 0.84), new THREE.MeshStandardMaterial({ map: label, transparent: true, metalness: 0.8, roughness: 0.3 }));
    lab.position.y = 0.66;
    lab.rotation.y = Math.PI * 0.08;
    root.add(lab);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 0.16, 96), gold());
    lid.position.set(1.05, 0.12, 0.65);
    lid.rotation.z = 0.08;
    root.add(lid);
    const cols = [0x14553c, 0x1c2f5e, 0xd9a441];
    cols.forEach((c, i) => {
      const b = bauble(c, 0.3);
      b.position.set(-1.05 + i * 0.4, 0.3, 0.9 - i * 0.15);
      b.rotation.z = (i - 1) * 0.5;
      root.add(b);
    });
    return { cam: [0.6, 2.1, 5.2], look: [0.1, 0.6, 0.2] };
  },
  'brass-lantern'(root) {
    const B = brass();
    const W = 0.55, H = 1.25;
    for (const x of [-W, W]) for (const z of [-W, W]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, H, 0.07), B);
      p.position.set(x, 0.18 + H / 2, z);
      root.add(p);
    }
    const base = new THREE.Mesh(new RoundedBoxGeometry(1.35, 0.18, 1.35, 3, 0.04), B);
    base.position.y = 0.09;
    root.add(base);
    const top = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.12, 1.3, 3, 0.03), B);
    top.position.y = 0.18 + H + 0.06;
    root.add(top);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.55, 4), B);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.18 + H + 0.38;
    root.add(roof);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 16, 48), B);
    ring.position.y = 0.18 + H + 0.85;
    root.add(ring);
    const pane = glass(0xfff4e0);
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 - 0.08, H - 0.02), pane);
      const a = (i / 4) * Math.PI * 2;
      g.position.set(Math.sin(a) * W, 0.18 + H / 2, Math.cos(a) * W);
      g.rotation.y = a;
      root.add(g);
    }
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.6, 48), new THREE.MeshPhysicalMaterial({ color: 0xf4ead8, roughness: 0.5, sheen: 0.5, transmission: 0.2, thickness: 0.3 }));
    candle.position.y = 0.48;
    root.add(candle);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc46b).multiplyScalar(4), toneMapped: false }));
    flame.scale.set(1, 2, 1);
    flame.position.y = 0.92;
    root.add(flame);
    const l = new THREE.PointLight(0xffb45a, 6, 6, 1.6);
    l.position.y = 0.95;
    root.add(l);
    return { cam: [1.6, 1.9, 4.6], look: [0, 0.95, 0] };
  },
  'star-ornament'(root) {
    const s = new THREE.Mesh(star(8, 1.0, 0.24, 0.14, 0.06), gold());
    s.position.y = 1.1;
    s.rotation.set(0.05, -0.35, 0.04);
    root.add(s);
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 16, 48), new THREE.MeshPhysicalMaterial({ color: 0x0f4d36, roughness: 0.4, sheen: 1, sheenColor: 0x6fd3a8 }));
    ribbon.position.set(0, 2.2, 0);
    root.add(ribbon);
    const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.4, 8), new THREE.MeshPhysicalMaterial({ color: 0x0f4d36, roughness: 0.4 }));
    thread.position.y = 3.4;
    root.add(thread);
    return { cam: [0, 1.2, 4.8], look: [0, 1.15, 0], noFloor: true };
  },
  candle(root) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 1.15, 96, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x5a4a3c, transmission: 0.9, roughness: 0.08, thickness: 0.3, attenuationColor: 0x3a2a1c, attenuationDistance: 0.8, transparent: true, side: THREE.DoubleSide }));
    jar.position.y = 0.6;
    root.add(jar);
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 96), jar.material);
    bottom.position.y = 0.03;
    root.add(bottom);
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.54, 0.8, 96), new THREE.MeshPhysicalMaterial({ color: 0xefe3c8, roughness: 0.55, sheen: 0.6 }));
    wax.position.y = 0.44;
    root.add(wax);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc46b).multiplyScalar(4), toneMapped: false }));
    flame.scale.set(1, 2.2, 1);
    flame.position.y = 1.0;
    root.add(flame);
    const l = new THREE.PointLight(0xffb45a, 5, 5, 1.6);
    l.position.y = 1.05;
    root.add(l);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.12, 96), gold());
    lid.position.set(1.05, 0.62, -0.25);
    lid.rotation.z = Math.PI / 2 - 0.25;
    root.add(lid);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.625, 0.59, 0.36, 96, 1, true, -0.6, 1.2), new THREE.MeshPhysicalMaterial({ color: 0x0f2a20, roughness: 0.6 }));
    label.position.y = 0.55;
    root.add(label);
    return { cam: [0.4, 1.7, 4.4], look: [0.25, 0.6, 0] };
  },
  'bauble-set'(root) {
    const boxMat = new THREE.MeshPhysicalMaterial({ color: 0x0c2a20, roughness: 0.6, sheen: 1, sheenColor: 0x2c6a50 });
    const box = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.35, 1.8, 3, 0.04), boxMat);
    box.position.y = 0.17;
    root.add(box);
    for (const [w, d, x, z] of [[2.62, 0.05, 0, 0.9], [2.62, 0.05, 0, -0.9], [0.05, 1.82, 1.3, 0], [0.05, 1.82, -1.3, 0]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), gold());
      bar.position.set(x, 0.36, z);
      root.add(bar);
    }
    const inner = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.02, 1.7), new THREE.MeshPhysicalMaterial({ color: 0x0f3326, roughness: 0.9, sheen: 1, sheenColor: 0x2c6a50 }));
    inner.position.y = 0.355;
    root.add(inner);
    const cols = [0x14553c, 0x1c2f5e, 0xd9a441, 0x1c2f5e, 0xd9a441, 0x14553c];
    cols.forEach((c, i) => {
      const b = bauble(c, 0.34);
      b.position.set(-0.8 + (i % 3) * 0.8, 0.62, -0.42 + Math.floor(i / 3) * 0.84);
      b.rotation.set(Math.PI / 2 - 0.2, 0, 0.3 * (i % 2 ? 1 : -1));
      root.add(b);
    });
    return { cam: [0, 3.3, 3.9], look: [0, 0.4, 0.05] };
  },
  reindeer(root) {
    const W = wood();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 16, 32), W);
    body.rotation.z = Math.PI / 2;
    body.position.y = 1.0;
    root.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.7, 32), W);
    neck.position.set(0.62, 1.42, 0);
    neck.rotation.z = -0.5;
    root.add(neck);
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.3, 12, 24), W);
    head.rotation.z = Math.PI / 2 - 0.25;
    head.position.set(0.92, 1.8, 0);
    root.add(head);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), glossy(0x8e1f31));
    nose.position.set(1.16, 1.73, 0);
    root.add(nose);
    for (const x of [-0.45, 0.45]) for (const z of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.75, 24), W);
      leg.position.set(x, 0.42, z);
      root.add(leg);
    }
    const plat = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.12, 0.7, 3, 0.04), W);
    plat.position.y = 0.06;
    root.add(plat);
    for (const z of [-0.22, 0.22]) {
      const ant = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 12, 32, Math.PI), gold());
      ant.position.set(0.86, 2.08, z);
      ant.rotation.set(0, Math.PI / 2, -0.3);
      root.add(ant);
    }
    return { cam: [0.9, 1.6, 4.4], look: [0.3, 1.05, 0] };
  },
  'gingerbread-tin'(root) {
    const tin = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.5, 96, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.25, side: THREE.DoubleSide }));
    tin.position.y = 0.25;
    root.add(tin);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.04, 96), new THREE.MeshPhysicalMaterial({ color: 0xf2e6cc, roughness: 0.9 }));
    floor.position.y = 0.04;
    root.add(floor);
    const cookieMat = new THREE.MeshPhysicalMaterial({ color: 0xa8652e, roughness: 0.8 });
    const icing = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.6 });
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(star(5, 0.36, 0.16, 0.08, 0.03), cookieMat);
      const a = (i / 6) * Math.PI * 2;
      c.position.set(Math.cos(a) * 0.5, 0.18 + (i % 2) * 0.06, Math.sin(a) * 0.5);
      c.rotation.set(-Math.PI / 2 + 0.15 * (i % 2 ? 1 : -1), 0, a);
      root.add(c);
      const ic = new THREE.Mesh(star(5, 0.3, 0.13, 0.01, 0.005), icing);
      ic.position.copy(c.position).add(new THREE.Vector3(0, 0.06, 0));
      ic.rotation.copy(c.rotation);
      ic.scale.set(1, 1, 0.5);
      root.add(ic);
    }
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 0.14, 96), gold());
    lid.position.set(1.55, 0.08, 0.55);
    lid.rotation.set(0, 0, 0.05);
    root.add(lid);
    return { cam: [0.3, 3.2, 4.1], look: [0.35, 0.2, 0.15] };
  },
};

export function renderProduct(container, item) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(S, S);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;

  // Studio sweep backdrop: pine centre falling to midnight navy
  scene.background = canvasTex(512, 512, (g, w, h) => {
    const r = g.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.5, w * 0.75);
    r.addColorStop(0, '#1b3b2f'); r.addColorStop(0.55, '#0c1e1a'); r.addColorStop(1, '#050b14');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });

  const root = new THREE.Group();
  scene.add(root);
  const info = BUILD[item](root);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  if (!info.noFloor) {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({ color: 0x060f0c, roughness: 0.55, metalness: 0, envMapIntensity: 0.04 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
  }

  // Bokeh lights behind the product
  const glowTex = glowTexture(128);
  for (let i = 0; i < 26; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: i % 4 ? 0xffc46b : 0xfff0d0, transparent: true, opacity: 0.25 + Math.random() * 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    sp.position.set((Math.random() - 0.5) * 12, 0.6 + Math.random() * 4.5, -4 - Math.random() * 4);
    sp.scale.setScalar(0.5 + Math.random() * 1.1);
    scene.add(sp);
  }

  const key = new THREE.SpotLight(0xfff0dc, 30, 20, 0.45, 0.7, 1.6);
  key.position.set(-3.5, 5, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  scene.add(key);
  const rim = new THREE.SpotLight(0xffc46b, 40, 20, 0.6, 0.8, 1.6);
  rim.position.set(3.5, 3.5, -3.5);
  scene.add(rim);
  const fill = new THREE.PointLight(0x8fb4ff, 6, 12, 1.6);
  fill.position.set(3, 2, 4);
  scene.add(fill);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(...info.cam);
  camera.lookAt(...info.look);
  key.target.position.set(...info.look);
  rim.target.position.set(...info.look);
  scene.add(key.target, rim.target);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(S, S), 0.22, 0.45, 0.97));
  composer.addPass(new OutputPass());
  composer.render();
  composer.render();
  return renderer.domElement;
}
