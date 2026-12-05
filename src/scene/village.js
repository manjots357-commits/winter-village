import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { glowTexture, flareTexture, mistTexture, logTexture, stoneTexture, moonTexture, shaftTexture } from './textures.js';

/**
 * The North Star Village — procedural Three.js scene.
 * Everything is built from primitives + instancing: no model downloads.
 *
 * World layout: the cobbled path runs from the village gate (z ≈ 52)
 * to Tree Square at the origin. Mountains sit far behind (−z).
 */

const PALETTE = {
  navy: 0x0b1426,
  fog: 0x0f1d2b,
  snow: 0xe8eef7,
  evergreen: 0x1f4a3a,
  pine: 0x173a2e,
  cranberry: 0xa3263a,
  gold: 0xf2b84b,
  warm: 0xffc46b,
};

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** x-offset of the path centre line at depth z (gentle S-bend). */
const pathX = (z) => Math.sin(z * 0.075) * 2.2;

/** Distance from a ground point to the walkable path / plaza. */
function pathDistance(x, z) {
  const plaza = Math.hypot(x, z) - 9.5;
  const along = z > 4 && z < 70 ? Math.abs(x - pathX(z)) - 2.4 : 99;
  return Math.min(plaza, along);
}

/** Terrain height: soft drifts, flattened path, rising hills at edges. */
function groundHeight(x, z) {
  let h = Math.sin(x * 0.09) * Math.cos(z * 0.07) * 0.9 + Math.sin(x * 0.23 + z * 0.17) * 0.35;
  h += Math.max(0, Math.abs(x) - 24) * 0.32;
  h += Math.max(0, -z - 16) * 0.22;
  h += Math.max(0, z - 62) * 0.25;
  const d = pathDistance(x, z);
  const flat = smoothstep(0.2, 3.2, d);
  return h * flat - 0.06 * (1 - flat);
}

export function createVillage(container, options = {}) {
  const {
    mobile = false,
    reducedMotion = false,
    onReady = () => {},
  } = options;

  const rand = mulberry32(2025);
  const quality = mobile ? 0.5 : 1;

  /* ── Renderer ───────────────────────────────────────────── */
  const renderer = new THREE.WebGLRenderer({
    antialias: !mobile,
    powerPreference: 'high-performance',
    alpha: false,
  });
  let maxDpr = mobile ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  if (!mobile) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  renderer.setClearColor(PALETTE.navy);
  renderer.domElement.className = 'hero__canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PALETTE.fog, 40, 190);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 900);

  /* ── Lights ─────────────────────────────────────────────── */
  scene.add(new THREE.HemisphereLight(0x5b78b8, 0x0c1424, 1.35));
  const moon = new THREE.DirectionalLight(0xb9ccff, 1.35);
  moon.position.set(-46, 52, -26);
  if (!mobile) {
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    const sc = moon.shadow.camera;
    sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 10; sc.far = 160;
    moon.shadow.bias = -0.0006;
    moon.shadow.normalBias = 0.04;
    moon.target.position.set(0, 0, 20);
    scene.add(moon.target);
  }
  scene.add(moon);

  const treeLight = new THREE.PointLight(0xffb45a, 55, 40, 1.4);
  treeLight.position.set(0, 8, 10);
  scene.add(treeLight);

  /* Shared textures */
  const glowTex = glowTexture(128);

  /* ── Sky dome + stars ───────────────────────────────────── */
  const starDir = new THREE.Vector3(-0.1, 0.42, -1).normalize();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(700, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(0x02060c) },
        uMid: { value: new THREE.Color(0x08142a) },
        uHorizon: { value: new THREE.Color(0x1a2c42) },
        uWarm: { value: new THREE.Color(0x3a3a30) },
        uStarDir: { value: starDir },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith, uMid, uHorizon, uWarm, uStarDir;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = mix(uHorizon, uMid, smoothstep(-0.02, 0.22, h));
          col = mix(col, uZenith, smoothstep(0.2, 0.85, h));
          col += uWarm * exp(-abs(h) * 16.0) * 0.12;
          float s = max(dot(normalize(vDir), uStarDir), 0.0);
          col += vec3(0.55, 0.62, 0.9) * pow(s, 60.0) * 0.35 + vec3(0.3, 0.35, 0.6) * pow(s, 8.0) * 0.08;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  const starCount = Math.round(1600 * (mobile ? 0.6 : 1));
  const starGeo = new THREE.BufferGeometry();
  {
    const pos = new Float32Array(starCount * 3);
    const seed = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      const u = rand() * Math.PI * 2;
      const v = 0.06 + Math.pow(rand(), 0.8) * 0.94;
      const r = 600;
      const y = v;
      const rr = Math.sqrt(1 - y * y);
      pos.set([Math.cos(u) * rr * r, y * r, Math.sin(u) * rr * r], i * 3);
      seed[i] = rand();
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  }
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixel: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime, uPixel;
      varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_Position.z = gl_Position.w * 0.9999;
        float tw = 0.65 + 0.35 * sin(uTime * (0.6 + aSeed * 1.6) + aSeed * 50.0);
        vA = (0.25 + aSeed * 0.75) * tw;
        gl_PointSize = (1.0 + aSeed * 2.2) * uPixel;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vA;
        gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * a, a);
      }`,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = -9;
  scene.add(stars);

  /* North Star */
  const flare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTexture(512),
      color: 0xffffff,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      transparent: true,
    }),
  );
  const northStarPos = starDir.clone().multiplyScalar(420);
  flare.position.copy(northStarPos);
  flare.scale.setScalar(70);
  flare.renderOrder = -8;
  scene.add(flare);

  /* Moon and volumetric moonlight shafts */
  const moonDir = new THREE.Vector3(-0.62, 0.5, -1).normalize();
  const moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture(256), depthWrite: false, fog: false, transparent: true, toneMapped: false, color: 0xdfe8ff }));
  moonSprite.position.copy(moonDir).multiplyScalar(500);
  moonSprite.scale.setScalar(80);
  moonSprite.renderOrder = -8;
  scene.add(moonSprite);
  const shafts = [];
  {
    const tex = shaftTexture(128);
    const n = mobile ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(5 + rand() * 7, 120),
        new THREE.MeshBasicMaterial({ map: tex, color: 0xa8c0ee, transparent: true, opacity: 0.07 + rand() * 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
      );
      // lean the beams along the moonlight direction
      m.position.set(-34 + i * 11 + rand() * 4, 30, -18 + rand() * 30);
      m.rotation.set(0, 0.3 + rand() * 0.2, 0.62);
      m.userData.base = m.material.opacity;
      m.userData.ph = rand() * 6;
      shafts.push(m);
      scene.add(m);
    }
  }

  /* ── Mountains: three layered ridges ────────────────────── */
  function ridge({ z, width, base, peak, seed, colorLow, colorHigh, snowLine, snow = 0xc9d6ee }) {
    const r = mulberry32(seed);
    const segX = mobile ? 90 : 160;
    const segY = 10;
    const geo = new THREE.PlaneGeometry(width, 1, segX, segY);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const phases = [r() * 10, r() * 10, r() * 10, r() * 10];
    const ridgeAt = (x) => {
      const nx = x / width;
      let h = 0.55 + 0.25 * Math.sin(nx * 7 + phases[0]) + 0.15 * Math.sin(nx * 17 + phases[1]);
      h += 0.08 * Math.sin(nx * 41 + phases[2]) + 0.04 * Math.sin(nx * 97 + phases[3]);
      h = Math.pow(Math.max(0.05, h), 1.4);
      return base + h * peak;
    };
    const cLow = new THREE.Color(colorLow);
    const cHigh = new THREE.Color(colorHigh);
    const cSnow = new THREE.Color(snow);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const t = pos.getY(i) + 0.5; // 0 bottom → 1 top
      const top = ridgeAt(x);
      const y = -8 + t * (top + 8);
      pos.setY(i, y);
      pos.setZ(i, (r() - 0.5) * 2);
      tmp.copy(cLow).lerp(cHigh, t);
      const snowy = smoothstep(snowLine, snowLine + 0.12, t + Math.sin(x * 0.21) * 0.04);
      tmp.lerp(cSnow, snowy * 0.85);
      colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    mesh.position.set(0, 0, z);
    return mesh;
  }
  scene.add(ridge({ z: -330, width: 1400, base: 40, peak: 150, seed: 7, colorLow: 0x18263c, colorHigh: 0x23344d, snowLine: 0.66, snow: 0x46577a }));
  scene.add(ridge({ z: -220, width: 1000, base: 18, peak: 95, seed: 3, colorLow: 0x0f1a2c, colorHigh: 0x18263a, snowLine: 0.72, snow: 0x34445f }));
  scene.add(ridge({ z: -130, width: 700, base: 6, peak: 50, seed: 11, colorLow: 0x08111c, colorHigh: 0x0f1a28, snowLine: 0.8, snow: 0x243146 }));

  /* ── Snowy ground ───────────────────────────────────────── */
  {
    const seg = mobile ? 110 : 180;
    const geo = new THREE.PlaneGeometry(320, 320, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const snow = new THREE.Color(PALETTE.snow);
    const shade = new THREE.Color(0x9fb3d6);
    const pathTint = new THREE.Color(0x7d8aa6);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) + 10;
      pos.setZ(i, z);
      const y = groundHeight(x, z);
      pos.setY(i, y);
      tmp.copy(snow).lerp(shade, 0.25 + 0.25 * Math.sin(x * 0.4 + z * 0.3) * Math.sin(z * 0.2));
      const d = pathDistance(x, z);
      tmp.lerp(pathTint, (1 - smoothstep(-0.5, 1.2, d)) * 0.55);
      colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }),
    );
    ground.receiveShadow = true;
    scene.add(ground);
  }

  /* ── Cobblestones (instanced) ───────────────────────────── */
  {
    const stones = [];
    const step = mobile ? 0.5 : 0.38;
    for (let z = 6; z < 60; z += step) {
      const cx = pathX(z);
      for (let x = -2.2; x <= 2.2; x += step * 1.15) {
        stones.push([cx + x + (rand() - 0.5) * 0.12, z + (rand() - 0.5) * 0.12]);
      }
    }
    for (let r = 1.6; r < 9.2; r += step * 1.1) {
      const n = Math.floor((Math.PI * 2 * r) / (step * 1.15));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r;
        stones.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
    const mesh = new THREE.InstancedMesh(geo, mat, stones.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const c = new THREE.Color();
    stones.forEach(([x, z], i) => {
      e.set((rand() - 0.5) * 0.05, (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.05);
      q.setFromEuler(e);
      const s = step * (0.84 + rand() * 0.14);
      m.compose(new THREE.Vector3(x, -0.06, z), q, new THREE.Vector3(s, 0.08 + rand() * 0.03, s * (0.82 + rand() * 0.18)));
      mesh.setMatrixAt(i, m);
      const snowy = rand() < 0.42;
      c.setHex(snowy ? 0xc9d3e2 : [0x55545c, 0x5f5b56, 0x4e5560, 0x66615e][Math.floor(rand() * 4)]);
      mesh.setColorAt(i, c);
    });
    scene.add(mesh);
  }

  /* ── Cottages ───────────────────────────────────────────── */
  const windowMats = []; // per-window world matrix + flicker seed
  const chimneyTops = [];
  const doorLamps = [];
  const houseColors = [0x6a4a35, 0x4f3a2c, 0x7a5a42, 0x5c4332, 0x84664c, 0x47352a, 0x6e5240, 0x5a4636];
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x241a16, roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5fb, roughness: 0.95 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1f1612, roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTexture(256), roughness: 0.95 });
  stoneMat.map.wrapS = stoneMat.map.wrapT = THREE.RepeatWrapping;
  stoneMat.map.repeat.set(1, 2);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x3b2418, roughness: 0.7 });
  const wreathMat = new THREE.MeshStandardMaterial({ color: 0x1f5a3a, roughness: 0.8 });
  const bowMat = new THREE.MeshStandardMaterial({ color: 0xc02a3e, roughness: 0.5 });
  const logTex = logTexture(256);
  logTex.wrapS = logTex.wrapT = THREE.RepeatWrapping;
  logTex.repeat.set(0.7, 0.7);
  const bodyMats = houseColors.map((c) => new THREE.MeshStandardMaterial({ color: c, map: logTex, roughness: 0.82 }));

  function makeCottage({ w, d, h, rh, color }) {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0);
    shape.lineTo(d / 2, 0);
    shape.lineTo(d / 2, h);
    shape.lineTo(0, h + rh);
    shape.lineTo(-d / 2, h);
    shape.closePath();
    const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    bodyGeo.rotateY(-Math.PI / 2);
    bodyGeo.translate(w / 2, 0, 0);
    g.add(new THREE.Mesh(bodyGeo, bodyMats[color]));

    // Roof panels with a thick snow layer on top
    const over = 0.45;
    const run = d / 2 + over;
    const L = Math.hypot(run, rh + over * (rh / (d / 2)));
    const a = Math.atan2(rh, d / 2);
    for (const side of [1, -1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.16, L), roofMat);
      panel.rotation.x = a * side;
      const cz = side * (L / 2) * Math.cos(a);
      const cy = h + rh - (L / 2) * Math.sin(a) + 0.12;
      panel.position.set(0, cy, cz);
      g.add(panel);
      const sn = new THREE.Mesh(new RoundedBoxGeometry(w + 0.86, 0.34, L + 0.1, 3, 0.15), snowMat);
      sn.rotation.x = a * side;
      sn.position.set(0, cy + Math.cos(a) * 0.2 + 0.02, cz + side * Math.sin(a) * 0.2);
      g.add(sn);
    }
    // Chimney
    const chH = 1.6;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.62, chH, 0.62), stoneMat);
    const chX = w * 0.26;
    const chZ = -d * 0.18;
    const roofYAt = h + rh - Math.abs(chZ) * (rh / (d / 2));
    chimney.position.set(chX, roofYAt + chH / 2 - 0.2, chZ);
    g.add(chimney);
    const chSnow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.7), snowMat);
    chSnow.position.set(chX, roofYAt + chH - 0.12, chZ);
    g.add(chSnow);
    g.userData.chimney = new THREE.Vector3(chX, roofYAt + chH, chZ);

    // Door with wreath on the long front (+z)
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.08), doorMat);
    door.position.set(0, 0.85, d / 2 + 0.02);
    g.add(door);
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 6, 14), wreathMat);
    wreath.position.set(0, 1.2, d / 2 + 0.1);
    g.add(wreath);
    const bow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), bowMat);
    bow.position.set(0, 1.02, d / 2 + 0.14);
    g.add(bow);
    g.userData.doorLamp = new THREE.Vector3(0.75, 2.05, d / 2 + 0.2);

    // Window slots (local transforms) — front, both gables, attic
    const wins = [];
    const front = (x) => ({ p: new THREE.Vector3(x, 1.55, d / 2 + 0.03), ry: 0, s: [0.78, 0.95] });
    wins.push(front(-w * 0.3), front(w * 0.3));
    for (const sx of [1, -1]) {
      wins.push({ p: new THREE.Vector3(sx * (w / 2 + 0.03), 1.5, 0), ry: sx * Math.PI / 2, s: [0.85, 1.0] });
      wins.push({ p: new THREE.Vector3(sx * (w / 2 + 0.03), h + rh * 0.38, 0), ry: sx * Math.PI / 2, s: [0.5, 0.55] });
    }
    g.userData.windows = wins;
    return g;
  }

  const houses = [];
  const slots = [];
  [48, 38, 28.5, 19.5].forEach((z, i) => {
    slots.push({ x: pathX(z) - 7.6 - rand() * 1.2, z: z + rand() * 1.5, side: -1, i });
    slots.push({ x: pathX(z + 4) + 7.6 + rand() * 1.2, z: z + 4 + rand() * 1.5, side: 1, i });
  });
  // second row & around the square
  slots.push({ x: -17, z: 33, side: -1, i: 9, rot: 0.2 });
  slots.push({ x: 17.5, z: 27, side: 1, i: 10, rot: -0.15 });
  slots.push({ x: -14, z: 4, side: -1, i: 11, rot: 0.55 });
  slots.push({ x: 14.5, z: 2, side: 1, i: 12, rot: -0.6 });
  slots.push({ x: -10, z: -11, side: -1, i: 13, rot: 1.0 });
  slots.push({ x: 11, z: -12, side: 1, i: 14, rot: -1.0 });
  if (mobile) slots.splice(8, 2);

  slots.forEach((s, idx) => {
    const house = makeCottage({
      w: 4.6 + rand() * 1.6,
      d: 3.6 + rand() * 0.8,
      h: 2.8 + rand() * 0.8,
      rh: 1.9 + rand() * 0.7,
      color: idx % houseColors.length,
    });
    const base = s.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    house.rotation.y = base + (s.rot || (rand() - 0.5) * 0.18);
    house.position.set(s.x, groundHeight(s.x, s.z) - 0.15, s.z);
    house.updateMatrixWorld(true);
    house.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(house);
    houses.push(house);
    house.userData.windows.forEach((wn) => {
      const m = new THREE.Matrix4().compose(
        wn.p,
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, wn.ry, 0)),
        new THREE.Vector3(wn.s[0], wn.s[1], 1),
      );
      windowMats.push({ m: house.matrixWorld.clone().multiply(m), seed: rand(), house: idx });
    });
    chimneyTops.push(house.userData.chimney.clone().applyMatrix4(house.matrixWorld));
    doorLamps.push(house.userData.doorLamp.clone().applyMatrix4(house.matrixWorld));
  });

  /* Windows: one instanced glowing pane + one instanced frame */
  const windowGlow = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    windowMats.length,
  );
  const frameGeo = mergeGeometries([
    new THREE.BoxGeometry(0.07, 1.08, 0.05),
    new THREE.BoxGeometry(1.08, 0.07, 0.05),
    new THREE.BoxGeometry(1.14, 0.07, 0.06).translate(0, 0.53, 0),
    new THREE.BoxGeometry(1.14, 0.07, 0.06).translate(0, -0.53, 0),
    new THREE.BoxGeometry(0.07, 1.14, 0.06).translate(0.53, 0, 0),
    new THREE.BoxGeometry(0.07, 1.14, 0.06).translate(-0.53, 0, 0),
  ]);
  frameGeo.translate(0, 0, 0.02);
  const sillGeo = new THREE.BoxGeometry(1.3, 0.12, 0.28).translate(0, -0.6, 0.1);
  const windowFrames = new THREE.InstancedMesh(frameGeo, trimMat, windowMats.length);
  const windowSills = new THREE.InstancedMesh(sillGeo, snowMat, windowMats.length);
  const windowBase = [];
  windowMats.forEach(({ m, seed }, i) => {
    windowGlow.setMatrixAt(i, m);
    windowFrames.setMatrixAt(i, m);
    windowSills.setMatrixAt(i, m);
    const warm = new THREE.Color().setHSL(0.09 + seed * 0.03, 0.95, 0.55);
    warm.multiplyScalar(1.5 + seed * 0.4);
    windowBase.push(warm);
    windowGlow.setColorAt(i, warm);
  });
  scene.add(windowGlow, windowFrames, windowSills);

  /* ── Pines (instanced, with snow caps) ──────────────────── */
  function pineGeometry(snow) {
    const parts = [];
    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const r = 1.35 - t * 0.28;
      const hh = 1.5 - t * 0.12;
      const y = 0.7 + t * 0.85;
      const cone = new THREE.ConeGeometry(snow ? r * 0.82 : r, snow ? hh * 0.5 : hh, 9, 1);
      cone.translate(0, y + (snow ? hh * 0.45 : hh / 2), 0);
      parts.push(cone);
    }
    if (!snow) parts.push(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 6).translate(0, 0.45, 0));
    return mergeGeometries(parts.map((p) => p.toNonIndexed()));
  }
  {
    const spots = [];
    const target = Math.round(260 * quality);
    let guard = 0;
    while (spots.length < target && guard++ < 6000) {
      const x = (rand() - 0.5) * 170;
      const z = -70 + rand() * 150;
      if (pathDistance(x, z) < 3.5) continue;
      if (Math.hypot(x, z) < 12) continue;
      if (houses.some((h) => Math.hypot(h.position.x - x, h.position.z - z) < 5.2)) continue;
      if (Math.abs(x) < 6 && z > 40) continue; // keep the gate view open
      spots.push([x, z]);
    }
    const foliage = new THREE.InstancedMesh(
      pineGeometry(false),
      new THREE.MeshStandardMaterial({ color: PALETTE.pine, roughness: 0.9, flatShading: true }),
      spots.length,
    );
    const caps = new THREE.InstancedMesh(
      pineGeometry(true),
      new THREE.MeshStandardMaterial({ color: 0xe9f0fa, roughness: 0.95, flatShading: true }),
      spots.length,
    );
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    spots.forEach(([x, z], i) => {
      const s = 0.9 + rand() * 1.4 + Math.max(0, -z - 20) * 0.01;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * Math.PI * 2);
      m.compose(new THREE.Vector3(x, groundHeight(x, z) - 0.1, z), q, new THREE.Vector3(s, s * (0.9 + rand() * 0.4), s));
      foliage.setMatrixAt(i, m);
      caps.setMatrixAt(i, m);
      c.setHSL(0.4 + rand() * 0.04, 0.45, 0.13 + rand() * 0.07);
      foliage.setColorAt(i, c);
    });
    foliage.castShadow = true;
    caps.receiveShadow = true;
    scene.add(foliage, caps);
  }

  /* ── The great Christmas tree ───────────────────────────── */
  const TREE_H = 15;
  const treeGroup = new THREE.Group();
  scene.add(treeGroup);
  const treeRadiusAt = (y) => 5.2 * Math.pow(1 - y / TREE_H, 0.95);
  {
    const parts = [];
    const tiers = 8;
    for (let t = 0; t < tiers; t++) {
      const y0 = 1.2 + t * 1.55;
      const r = treeRadiusAt(y0) + 0.5;
      const hh = 3.0 - t * 0.12;
      const cone = new THREE.ConeGeometry(r, hh, 18, 3, true);
      const p = cone.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
        const ang = Math.atan2(z, x);
        const wob = 1 + 0.12 * Math.sin(ang * 9 + t) * (0.5 - y / hh);
        p.setXYZ(i, x * wob, y, z * wob);
      }
      cone.translate(0, y0 + hh / 2, 0);
      parts.push(cone.toNonIndexed());
    }
    const fol = mergeGeometries(parts);
    fol.computeVertexNormals();
    const tree = new THREE.Mesh(
      fol,
      new THREE.MeshStandardMaterial({ color: 0x1d4a36, roughness: 0.85, flatShading: true, side: THREE.DoubleSide }),
    );
    tree.castShadow = true;
    treeGroup.add(tree);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.6, 8), trimMat);
    trunk.position.y = 0.6;
    treeGroup.add(trunk);
    // Stone base ring
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.3, 0.5, 20),
      new THREE.MeshStandardMaterial({ color: 0x4d4b55, roughness: 0.9 }),
    );
    base.position.y = 0.1;
    treeGroup.add(base);
    const baseSnow = new THREE.Mesh(new THREE.CylinderGeometry(2.12, 2.12, 0.08, 20), snowMat);
    baseSnow.position.y = 0.38;
    treeGroup.add(baseSnow);

    // Ornaments
    const nOrn = Math.round(90 * (mobile ? 0.7 : 1));
    const orn = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 12, 8),
      new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.65 }),
      nOrn,
    );
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    for (let i = 0; i < nOrn; i++) {
      const y = 2.2 + rand() * (TREE_H - 4.2);
      const a = rand() * Math.PI * 2;
      const r = treeRadiusAt(y) * 0.92;
      const s = 0.16 + rand() * 0.1;
      m.makeScale(s, s, s).setPosition(Math.cos(a) * r, y, Math.sin(a) * r);
      orn.setMatrixAt(i, m);
      c.setHex([0xd9a441, 0xf0d9a8, 0xd9a441, 0x14553c, 0xb8862e][i % 5]);
      orn.setColorAt(i, c);
    }
    treeGroup.add(orn);

    // Star topper
    const sShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.95 : 0.4;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) sShape.moveTo(x, y); else sShape.lineTo(x, y);
    }
    const topper = new THREE.Mesh(
      new THREE.ExtrudeGeometry(sShape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 1 }),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd27a).multiplyScalar(2.2), toneMapped: false }),
    );
    topper.geometry.center();
    topper.position.y = TREE_H + 1.1;
    treeGroup.add(topper);
    treeGroup.userData.topper = topper;
    const topperGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: 0xffc670, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9, toneMapped: false }),
    );
    topperGlow.scale.setScalar(6);
    topperGlow.position.y = TREE_H + 1.1;
    treeGroup.add(topperGlow);
    treeGroup.userData.topperGlow = topperGlow;
  }

  /* ── Fairy lights: tree spiral + strings across the street ─ */
  const bulbs = []; // { p: Vector3, color: Color, phase, size }
  const warmTones = [0xffd9a0, 0xffe6bf, 0xffc77a, 0xfff2dc, 0xffd9a0, 0xffcf8a];
  {
    const n = Math.round(320 * (mobile ? 0.65 : 1));
    const turns = 9;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const y = 1.8 + t * (TREE_H - 2.4);
      const a = t * turns * Math.PI * 2;
      const r = treeRadiusAt(y) * 0.98 + 0.05;
      bulbs.push({
        p: new THREE.Vector3(Math.cos(a) * r, y + Math.sin(a * 3) * 0.12, Math.sin(a) * r),
        color: new THREE.Color(warmTones[i % 6 === 5 ? 5 : Math.floor(rand() * 5)]),
        phase: t * 14 + rand() * 0.6,
        size: 0.075,
      });
    }
  }
  const stringLines = [];
  function catenary(a, b, sag, count) {
    const pts = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      pts.push(p);
    }
    return pts;
  }
  {
    const pairs = [];
    const left = houses.filter((_, i) => slots[i] && slots[i].side < 0 && slots[i].z > 12 && slots[i].i < 8);
    const right = houses.filter((_, i) => slots[i] && slots[i].side > 0 && slots[i].z > 12 && slots[i].i < 8);
    left.forEach((l, i) => right[i] && pairs.push([l, right[i]]));
    pairs.forEach(([l, r], k) => {
      const a = new THREE.Vector3(l.position.x + 2.4, 4.1, l.position.z);
      const b = new THREE.Vector3(r.position.x - 2.4, 4.1, r.position.z);
      const pts = catenary(a, b, 1.1, 26);
      stringLines.push(pts);
      pts.forEach((p, i) => {
        if (i === 0 || i === pts.length - 1) return;
        bulbs.push({ p, color: new THREE.Color(warmTones[(i + k) % 6]), phase: k * 2 + i * 0.45, size: 0.09 });
      });
    });
    // Garland from the tree top-down to the square edges
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2 + 0.3;
      const from = new THREE.Vector3(Math.cos(a) * 0.4, TREE_H - 0.5, Math.sin(a) * 0.4);
      const to = new THREE.Vector3(Math.cos(a) * 9.5, 3.4, Math.sin(a) * 9.5);
      const pts = catenary(from, to, 1.2, 30);
      stringLines.push(pts);
      pts.forEach((p, i) => {
        if (i < 6 || i === pts.length - 1) return;
        bulbs.push({ p, color: new THREE.Color(warmTones[(i + s) % 5]), phase: s * 1.3 + i * 0.35, size: 0.08 });
      });
      // pole at the far end
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 6), trimMat);
      pole.position.set(to.x, 1.7, to.z);
      scene.add(pole);
    }
  }
  if (stringLines.length) {
    const segs = [];
    stringLines.forEach((pts) => {
      for (let i = 0; i < pts.length - 1; i++) segs.push(pts[i], pts[i + 1]);
    });
    const wire = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(segs),
      new THREE.LineBasicMaterial({ color: 0x0e1210, transparent: true, opacity: 0.7 }),
    );
    scene.add(wire);
  }

  /* Lamp posts along the path */
  const lamps = [];
  {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.6, metalness: 0.4 });
    const lanternMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc46b).multiplyScalar(2.4), toneMapped: false });
    for (let z = 54, k = 0; z > 10; z -= 9, k++) {
      const side = k % 2 ? 1 : -1;
      const x = pathX(z) + side * 3.1;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.2, 6), postMat);
      post.position.set(x, 1.6, z);
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.34), lanternMat);
      lantern.position.set(x, 3.35, z);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 4), postMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(x, 3.72, z);
      const capSnow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.14, 4), snowMat);
      capSnow.rotation.y = Math.PI / 4;
      capSnow.position.set(x, 3.86, z);
      scene.add(post, lantern, cap, capSnow);
      lamps.push(new THREE.Vector3(x, 3.35, z));
    }
    // A few real lights for warm pools on the snow (kept to a handful)
    lamps.filter((_, i) => i % 2 === 0).slice(0, mobile ? 2 : 3).forEach((p) => {
      const l = new THREE.PointLight(0xffb062, 14, 16, 1.6);
      l.position.copy(p);
      scene.add(l);
    });
  }

  /* Bulbs mesh + halos */
  const bulbMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    bulbs.length,
  );
  {
    const m = new THREE.Matrix4();
    bulbs.forEach((b, i) => {
      m.makeScale(b.size, b.size, b.size).setPosition(b.p);
      bulbMesh.setMatrixAt(i, m);
      bulbMesh.setColorAt(i, b.color);
    });
  }
  scene.add(bulbMesh);

  const haloPoints = (() => {
    const all = [
      ...bulbs.map((b) => ({ p: b.p, c: b.color, s: b.size * 4.2, ph: b.phase })),
      ...windowMats.map((w, i) => ({ p: new THREE.Vector3().setFromMatrixPosition(w.m).add(new THREE.Vector3().setFromMatrixColumn(w.m, 2).normalize().multiplyScalar(0.7)), c: windowBase[i], s: 0.5, ph: -1 })),
      ...lamps.map((p) => ({ p, c: new THREE.Color(0xffc46b), s: 1.2, ph: -1 })),
      ...doorLamps.map((p) => ({ p, c: new THREE.Color(0xffc46b), s: 0.55, ph: -1 })),
    ];
    const pos = new Float32Array(all.length * 3);
    const col = new Float32Array(all.length * 3);
    const size = new Float32Array(all.length);
    all.forEach((h, i) => {
      pos.set([h.p.x, h.p.y, h.p.z], i * 3);
      col.set([h.c.r, h.c.g, h.c.b], i * 3);
      size[i] = h.s;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: { uMap: { value: glowTex }, uScale: { value: 400 }, uMax: { value: 64 }, uStrength: { value: mobile ? 0.6 : 0.4 } },
      vertexShader: /* glsl */ `
        attribute float aSize;
        uniform float uScale, uMax;
        varying vec3 vColor;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float size = aSize * uScale / -mv.z;
          // Fade halos that come very close to the lens instead of letting them balloon
          vColor = color * smoothstep(7.0, 18.0, -mv.z);
          gl_PointSize = min(size, uMax);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uStrength;
        varying vec3 vColor;
        void main() {
          float a = texture2D(uMap, gl_PointCoord).r;
          gl_FragColor = vec4(vColor * a * uStrength, 1.0);
        }`,
    });
    const pts = new THREE.Points(geo, mat);
    pts.userData.bulbCount = bulbs.length;
    pts.userData.windowCount = windowMats.length;
    return pts;
  })();
  scene.add(haloPoints);

  /* Door lamps */
  {
    const m = new THREE.Matrix4();
    const dl = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.11, 8, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc46b).multiplyScalar(2), toneMapped: false }),
      doorLamps.length,
    );
    doorLamps.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); dl.setMatrixAt(i, m); });
    scene.add(dl);
  }

  /* Warm light pools on the snow (cheap additive decals) */
  {
    const poolMat = new THREE.MeshBasicMaterial({
      map: glowTex, color: 0xff9a3c, transparent: true, opacity: 0.22,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    const spots = [
      ...lamps.map((p) => [p.x, p.z, 6.5]),
      ...doorLamps.map((p) => [p.x, p.z, 4]),
      [0, 0, 22],
    ];
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const inst = new THREE.InstancedMesh(geo, poolMat, spots.length);
    const m = new THREE.Matrix4();
    spots.forEach(([x, z, s], i) => {
      m.makeScale(s, 1, s).setPosition(x, groundHeight(x, z) + 0.06, z);
      inst.setMatrixAt(i, m);
    });
    inst.renderOrder = 2;
    scene.add(inst);
  }

  /* Chimney smoke */
  const smoke = (() => {
    const per = mobile ? 6 : 10;
    const n = chimneyTops.length * per;
    const pos = new Float32Array(n * 3);
    const phase = new Float32Array(n);
    chimneyTops.forEach((c, k) => {
      for (let j = 0; j < per; j++) {
        const i = k * per + j;
        pos.set([c.x, c.y, c.z], i * 3);
        phase[i] = j / per + rand() * 0.05;
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uMap: { value: glowTex }, uScale: { value: 400 } },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime, uScale;
        varying float vA;
        void main() {
          float t = fract(uTime * 0.045 + aPhase);
          vec3 p = position + vec3(sin(t * 5.0 + aPhase * 20.0) * 0.5 * t + t * 1.6, t * 6.0, cos(t * 4.0) * 0.3 * t);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min((0.35 + t * 1.5) * uScale / -mv.z, 120.0);
          vA = smoothstep(0.0, 0.12, t) * (1.0 - t) * 0.16;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying float vA;
        void main() {
          float a = texture2D(uMap, gl_PointCoord).r * vA;
          gl_FragColor = vec4(vec3(0.62, 0.68, 0.8) * a, a);
        }`,
    });
    const pts = new THREE.Points(geo, mat);
    return pts;
  })();
  scene.add(smoke);

  /* Drifting mist */
  const mists = [];
  {
    const tex = mistTexture(256, 4);
    const n = mobile ? 4 : 7;
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.3 + rand() * 0.2, depthWrite: false, color: 0xa8b8d8, fog: true });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(90, 14), mat);
      mesh.position.set((rand() - 0.5) * 60, 1.5 + rand() * 3, -30 - i * 14 + rand() * 6);
      mesh.userData.speed = 0.25 + rand() * 0.4;
      mesh.userData.baseX = mesh.position.x;
      mists.push(mesh);
      scene.add(mesh);
    }
  }

  /* ── Snow: three parallax layers on the GPU ─────────────── */
  const snowLayers = [];
  function snowLayer({ count, size, speed, depth, opacity }) {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([(rand() - 0.5) * 90, rand() * 34, depth[0] + rand() * (depth[1] - depth[0])], i * 3);
      seed[i] = rand();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 15, 20), 200);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 }, uSize: { value: size }, uSpeed: { value: speed },
        uScale: { value: 400 }, uOpacity: { value: opacity }, uCamZ: { value: 40 }, uPx: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime, uSize, uSpeed, uScale, uCamZ, uPx;
        varying float vA;
        void main() {
          vec3 p = position;
          float fall = uTime * uSpeed * (0.7 + aSeed * 0.6);
          p.y = mod(p.y - fall, 34.0) - 2.0;
          p.x += sin(uTime * 0.4 + aSeed * 40.0) * 1.2 + sin(uTime * 0.13 + p.y * 0.2) * 1.4;
          p.z += uCamZ - 40.0 + cos(uTime * 0.3 + aSeed * 20.0) * 0.8;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(uSize * (0.6 + aSeed * 0.8) * uScale / -mv.z, 14.0 * uPx);
          vA = smoothstep(-2.0, 2.0, p.y) * smoothstep(0.5, 3.0, -mv.z);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.15, d) * vA * uOpacity;
          gl_FragColor = vec4(vec3(0.95, 0.97, 1.0), a);
        }`,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    snowLayers.push(pts);
    scene.add(pts);
  }
  snowLayer({ count: Math.round(2800 * quality), size: 0.12, speed: 0.9, depth: [-60, 20], opacity: 0.6 });
  snowLayer({ count: Math.round(1500 * quality), size: 0.09, speed: 1.4, depth: [10, 38], opacity: 0.85 });
  snowLayer({ count: Math.round(300 * quality), size: 0.07, speed: 2.1, depth: [34, 46], opacity: 0.9 });

  /* ── Post-processing (restrained bloom, desktop only) ───── */
  let composer = null;
  let bloom = null;
  function setupBloom() {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.45, 0.92);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }
  if (!mobile) setupBloom();

  /* ── Camera path: village gate → Tree Square ────────────── */
  const camCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.5, 3.4, 66),
    new THREE.Vector3(-1.2, 3.2, 52),
    new THREE.Vector3(1.4, 3.3, 39),
    new THREE.Vector3(-0.6, 3.5, 31),
    new THREE.Vector3(0.6, 3.8, 25),
  ]);
  const lookStart = new THREE.Vector3(0, 7.2, 0);
  const lookEnd = new THREE.Vector3(0, 8.6, 0);
  const look = new THREE.Vector3();
  let progress = 0;
  let camOverride = null;
  let targetProgress = 0;
  const pointer = new THREE.Vector2();
  const pointerTarget = new THREE.Vector2();

  /* ── State & loop ───────────────────────────────────────── */
  let lastT = performance.now();
  let running = false;
  let raf = 0;
  let time = 0;
  let snowTime = 0;
  let snowOn = !reducedMotion;
  let motion = !reducedMotion;
  let boost = 0;
  const color = new THREE.Color();
  const haloColor = haloPoints.geometry.attributes.color;
  const baseHalo = haloColor.array.slice();

  // Adaptive quality
  let frameSamples = 0;
  let frameAccum = 0;
  let adapted = false;

  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = aspect < 0.8 ? 64 : aspect < 1.2 ? 56 : 48;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    const dpr = renderer.getPixelRatio();
    const scale = h * dpr * 0.5 / Math.tan((camera.fov * Math.PI) / 360);
    snowLayers.forEach((l) => { l.material.uniforms.uScale.value = scale; l.material.uniforms.uPx.value = dpr; });
    haloPoints.material.uniforms.uMax.value = 56 * dpr;
    haloPoints.material.uniforms.uScale.value = scale;
    smoke.material.uniforms.uScale.value = scale;
    starMat.uniforms.uPixel.value = dpr;
    if (composer) {
      composer.setSize(w, h);
      composer.setPixelRatio(dpr);
      bloom.resolution.set(w / 2, h / 2);
    }
  }

  function update(dt) {
    if (motion) time += dt;
    if (snowOn) snowTime += dt;

    // Camera
    const ease = motion ? 1 - Math.pow(0.0015, dt) : 1;
    progress += (targetProgress - progress) * ease;
    pointer.lerp(pointerTarget, motion ? 1 - Math.pow(0.02, dt) : 1);
    const p = Math.min(1, Math.max(0, progress));
    const eased = p * p * (3 - 2 * p);
    camCurve.getPointAt(eased, camera.position);
    camera.position.x += pointer.x * 0.7;
    camera.position.y += pointer.y * 0.35 + (motion ? Math.sin(time * 0.5) * 0.04 : 0);
    look.copy(lookStart).lerp(lookEnd, eased);
    look.x += pointer.x * 0.4;
    camera.lookAt(look);
    if (camOverride) {
      camera.position.copy(camOverride.pos);
      camera.lookAt(camOverride.target);
      if (camOverride.fov && camera.fov !== camOverride.fov) { camera.fov = camOverride.fov; camera.updateProjectionMatrix(); }
    }

    // Snow follows the camera depth so it always surrounds the view
    snowLayers.forEach((l) => {
      l.material.uniforms.uTime.value = snowTime;
      l.material.uniforms.uCamZ.value = camera.position.z;
    });
    starMat.uniforms.uTime.value = time;
    smoke.material.uniforms.uTime.value = time;

    // Fairy lights — slow, staggered warm breathing (no flashing)
    boost = Math.max(0, boost - dt * 0.35);
    const bulbCount = bulbs.length;
    for (let i = 0; i < bulbCount; i++) {
      const b = bulbs[i];
      const wave = motion ? 0.5 + 0.5 * Math.sin(time * 1.6 - b.phase) : 0.75;
      const k = 0.9 + wave * 1.6 + boost * 1.2;
      color.copy(b.color).multiplyScalar(k);
      bulbMesh.setColorAt(i, color);
      const h = 0.35 + wave * 0.75 + boost * 0.6;
      haloColor.array[i * 3] = baseHalo[i * 3] * h;
      haloColor.array[i * 3 + 1] = baseHalo[i * 3 + 1] * h;
      haloColor.array[i * 3 + 2] = baseHalo[i * 3 + 2] * h;
    }
    bulbMesh.instanceColor.needsUpdate = true;

    // Window glow — each home flickers softly on its own rhythm
    for (let i = 0; i < windowMats.length; i++) {
      const s = windowMats[i].seed;
      const f = motion ? 0.92 + 0.06 * Math.sin(time * (0.7 + s) + s * 30) + 0.03 * Math.sin(time * 3.1 * s + s * 9) : 1;
      color.copy(windowBase[i]).multiplyScalar(f);
      windowGlow.setColorAt(i, color);
    }
    windowGlow.instanceColor.needsUpdate = true;
    haloColor.needsUpdate = true;

    // Tree star + North Star shimmer
    const topper = treeGroup.userData.topper;
    if (motion) topper.rotation.y = Math.sin(time * 0.4) * 0.5;
    treeGroup.userData.topperGlow.scale.setScalar(6 + (motion ? Math.sin(time * 1.2) * 0.5 : 0) + boost * 4);
    flare.scale.setScalar(70 + (motion ? Math.sin(time * 0.8) * 3 : 0));
    flare.material.rotation = motion ? Math.sin(time * 0.1) * 0.05 : 0;
    treeLight.intensity = 55 + (motion ? Math.sin(time * 1.6) * 6 : 0) + boost * 50;

    shafts.forEach((m) => { if (motion) m.material.opacity = m.userData.base * (0.75 + 0.25 * Math.sin(time * 0.3 + m.userData.ph)); });
    mists.forEach((m) => {
      if (motion) m.position.x = m.userData.baseX + Math.sin(time * 0.02 * m.userData.speed * 10) * 18;
    });
  }

  function render() {
    if (composer) composer.render();
    else renderer.render(scene, camera);
  }

  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const nowT = performance.now();
    const dt = Math.min((nowT - lastT) / 1000, 0.1);
    lastT = nowT;
    update(dt);
    render();
    if (!adapted) {
      frameAccum += dt;
      frameSamples++;
      if (frameSamples === 90) {
        adapted = true;
        const avg = frameAccum / frameSamples;
        if (avg > 1 / 40) {
          // struggling: drop bloom and resolution
          if (composer) { composer.dispose(); composer = null; bloom = null; haloPoints.material.uniforms.uStrength.value = 0.55; }
          maxDpr = 1;
          renderer.setPixelRatio(1);
          resize();
        }
      }
    }
  }

  resize();
  update(0);
  render();
  requestAnimationFrame(() => onReady());

  const api = {
    start() {
      if (running) return;
      running = true;
      lastT = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    resize,
    setCameraOverride(pos, target, fov) { camOverride = pos ? { pos: new THREE.Vector3(...pos), target: new THREE.Vector3(...target), fov } : null; update(0); render(); },
    setProgress(p) { targetProgress = p; if (!running) { progress = p; update(0); render(); } },
    setPointer(x, y) { if (motion) pointerTarget.set(x, y); },
    setSnow(on) { snowOn = on; },
    setMotion(on) { motion = on; if (!on) pointerTarget.set(0, 0); },
    celebrate() { boost = 1; },
    renderOnce() { update(0); render(); },
    get bloomEnabled() { return !!composer; },
    dispose() {
      api.stop();
      renderer.dispose();
      composer?.dispose();
      renderer.domElement.remove();
    },
  };
  return api;
}
