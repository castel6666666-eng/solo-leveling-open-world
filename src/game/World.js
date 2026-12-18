import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { dungeonTheme } from './Dungeon.js';

// Plan de la ville (m├¿tres)
const ROAD_CENTERS = [-150, -90, -30, 30, 90, 150]; // rues dispos├®es autour des blocs
const CELL_CENTERS = [-180, -120, -60, 0, 60, 120, 180]; // centres des blocs
const ROAD_W = 16;
// Circulation : une voie par sens sur les rues de la grille, assez loin du trottoir
// pour ne pas toucher les voitures gar├®es.
const TRAFFIC_LANE = 3.0;
const TRAFFIC_CENTERS = [-90, -30, 30, 90];
const SIDEWALK_W = 3.5;
const RIVER_Z = 122;
const RIVER_HALF = 10;
const BRIDGE_XS = [-150, -90, -30, 0, 30, 90, 150];

const SIGN_TEXTS = ['CAF├ë', '24H', 'RAMEN', 'PHARMACIE', 'H├öTEL', 'MARCH├ë', 'GYM', 'LIBRAIRIE', 'BANQUE', 'SEOUL', 'CHICKEN', 'KARAOK├ë', 'STUDIO', 'CLINIQUE', 'BOUTIQUE', 'BISTROT', '├ëPICERIE', 'T├ëL├ëCOM'];
const SIGN_COLORS = ['#ff4d8d', '#38bdf8', '#fbbf24', '#a855f7', '#34d399', '#fb7185', '#f97316', '#e2e8f0'];
const CAR_COLORS = [0x2b3442, 0x8a93a6, 0xd9dde4, 0x1a1a1e, 0x7f1d1d, 0x1e3a5f, 0xb45309, 0x3f6212, 0x9ca3af];

// Mod├¿les du village volcanique de Jeju (cases, arbres tropicaux, rochers)
const VOLCANO_KIT = [
  { url: '/models/city-real/cottage-house.glb', x: -64, z: -56, ry: 0.4, s: 2.1, half: 5.5 },
  { url: '/models/city-real/cape-cod-house.glb', x: 62, z: -66, ry: -0.6, s: 2.1, half: 5.5 },
  { url: '/models/city-real/colonial-style-house.glb', x: -72, z: 64, ry: 1.2, s: 2.1, half: 5.5 },
  { url: '/models/city-real/dream-house.glb', x: 68, z: 58, ry: 2.4, s: 2.1, half: 5.5 },
  { url: '/models/city-real/classic-villa-house.glb', x: -126, z: 22, ry: 0.8, s: 3.4, half: 5.8 },
  { url: '/models/city-real/suburban-family-house.glb', x: 126, z: -28, ry: 2.0, s: 3.4, half: 5.8 },
  { url: '/models/city-real/cottage-house.glb', x: -140, z: -110, ry: 1.9, s: 3.0, half: 5.2 },
  { url: '/models/city-real/cape-cod-house.glb', x: 120, z: 112, ry: 0.2, s: 3.0, half: 5.2 },
  { url: '/models/city-kit/mobiliario/quiosque.glb', x: -28, z: 28, ry: 0.5, s: 2.2 },
  { url: '/models/city-kit/mobiliario/quiosque.glb', x: 28, z: -28, ry: 2.1, s: 2.2 },
  { url: '/models/city-kit/vegetacao/buriti.glb', x: -40, z: -34, ry: 0, s: 3.0 },
  { url: '/models/city-kit/vegetacao/buriti.glb', x: 44, z: 22, ry: 1.2, s: 3.0 },
  { url: '/models/city-kit/vegetacao/buriti.glb', x: 96, z: 20, ry: 2.0, s: 3.0 },
  { url: '/models/city-kit/vegetacao/araucaria.glb', x: -92, z: 6, ry: 0.3, s: 3.0 },
  { url: '/models/city-kit/vegetacao/araucaria.glb', x: 6, z: -86, ry: 1.1, s: 3.0 },
  { url: '/models/city-kit/vegetacao/arbustos.glb', x: -26, z: -30, ry: 0, s: 2.4 },
  { url: '/models/city-kit/vegetacao/arbustos.glb', x: 30, z: 26, ry: 1.7, s: 2.4 },
  { url: '/models/city-kit/vegetacao/pedras.glb', x: -46, z: 40, ry: 0.6, s: 2.6 },
  { url: '/models/city-kit/vegetacao/pedras.glb', x: 40, z: -44, ry: 2.2, s: 2.6 },
  { url: '/models/city-kit/mobiliario/cerca_madeira.glb', x: -34, z: 44, ry: 0, s: 2.2 },
  { url: '/models/city-kit/mobiliario/cerca_madeira.glb', x: 34, z: -46, ry: 0.4, s: 2.2 },
];

// Mod├¿les du Royaume des D├®mons (tours sombres teint├®es)
const DEMON_TINT = [0.42, 0.32, 0.52];
const DEMON_KIT = [
  { url: '/models/city-real/futuristic-skyscraper.glb', x: -96, z: -92, ry: 0, s: 12, half: 16, tint: DEMON_TINT },
  { url: '/models/city-real/glass-office-building.glb', x: 102, z: -72, ry: Math.PI / 2, s: 12, half: 16, tint: DEMON_TINT },
  { url: '/models/city-real/apartment-tower-block.glb', x: -112, z: 82, ry: 0.3, s: 9, half: 12, tint: DEMON_TINT },
  { url: '/models/city-real/art-deco-apartment-building.glb', x: 92, z: 112, ry: 1.1, s: 9, half: 12, tint: DEMON_TINT },
  { url: '/models/city-real/city-block-corner-building.glb', x: -42, z: -152, ry: 0, s: 8, half: 11, tint: DEMON_TINT },
  { url: '/models/city-real/realistic-city-building.glb', x: 166, z: 22, ry: -Math.PI / 2, s: 9, half: 12, tint: DEMON_TINT },
  { url: '/models/city-real/downtown-storefront-row.glb', x: -170, z: -36, ry: Math.PI / 2, s: 8, half: 11, tint: DEMON_TINT },
  { url: '/models/city-real/japanese-city-building.glb', x: 42, z: 162, ry: Math.PI, s: 8, half: 11, tint: DEMON_TINT },
];

// Couleurs du cycle jour/nuit
const DN = {
  skyTopDay: new THREE.Color('#1c57bd'),
  skyTopNight: new THREE.Color('#04060f'),
  skyHorizonDay: new THREE.Color('#a9d2f2'),
  skyHorizonNight: new THREE.Color('#16213c'),
  skyDusk: new THREE.Color('#ff9455'),
  fogDay: new THREE.Color('#8fb2d8'),
  fogNight: new THREE.Color('#0d1424'),
  hemiSkyDay: new THREE.Color('#bcd7ff'),
  hemiSkyNight: new THREE.Color('#3a4a7a'),
  hemiGroundDay: new THREE.Color('#6b6350'),
  hemiGroundNight: new THREE.Color('#15121e'),
  ambDay: new THREE.Color('#8fa6cc'),
  ambNight: new THREE.Color('#2b3654'),
  sunNoon: new THREE.Color('#fff4dc'),
  sunDawn: new THREE.Color('#ffb066'),
};

// Couleurs du cycle jour/nuit d'une ville (surcharges de `city.sky`).
function cityDayNight(city) {
  const dn = { ...DN };
  const sky = city && city.sky;
  if (sky) for (const k of Object.keys(sky)) { if (dn[k]) dn[k] = new THREE.Color(sky[k]); }
  return dn;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeInstanced(geo, mat, items, opts = {}) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const col = new THREE.Color();
  items.forEach((it, i) => {
    e.set(it.rx || 0, it.ry || 0, it.rz || 0);
    q.setFromEuler(e);
    v.set(it.x, it.y, it.z);
    s.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1);
    m.compose(v, q, s);
    mesh.setMatrixAt(i, m);
    if (it.color !== undefined) {
      col.set(it.color);
      mesh.setColorAt(i, col);
    }
  });
  if (items.length === 0) mesh.count = 0;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = !!opts.castShadow;
  mesh.receiveShadow = !!opts.receiveShadow;
  mesh.frustumCulled = false;
  return mesh;
}

export class World {
  constructor(scene, city = null) {
    this.scene = scene;
    this.city = city || { id: 'seoul', name: 'S├®oul', gates: [], palette: {}, seed: 0 };
    this.palette = { ground: '#2a2d36', road: '#1b1d24', sidewalk: '#676c76', plaza: '#4a4e59', border: 0x6a6f7c, ...(this.city.palette || {}) };
    this.dn = cityDayNight(this.city);
    this.size = 420;
    this.gates = [];
    this.props = [];
    this.colliders = [];
    this.roadCenters = ROAD_CENTERS;
    this.theme = this.city.theme || 'modern';
    this.setupLighting();
    this.setupSky();
    this.buildGround();
    if (this.theme === 'modern') {
      // S├®oul : grille de rues, immeubles, parc, rivi├¿re, circulation, pluie.
      this.buildRoads();
      this.buildCity();
      this.buildPlaza();
      this.buildPark();
      this.buildRiver();
      this.buildStreetFurniture();
      this.buildNeonSigns();
      this.buildNamsan();
      this.buildRain();
      this.buildTraffic();
    } else {
      // Jeju (volcan) et Royaume des D├®mons : d├®cor propre ├á chaque th├¿me.
      this.buildPlaza();
      if (this.theme === 'volcano') this.buildVolcanoTheme();
      else this.buildDemonTheme();
    }
    this.buildGates();
    this.time = 0.25;
    this.dayLength = 240;
  }

  setupLighting() {
    const hemi = new THREE.HemisphereLight(0x6b88d8, 0x1a1422, 0.65);
    this.scene.add(hemi);
    this.hemi = hemi;
    const sun = new THREE.DirectionalLight(0xffe8c8, 0.85);
    sun.position.set(60, 85, 45);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 420;
    sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
    sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);
    this.sun = sun;
    const amb = new THREE.AmbientLight(0x334060, 0.35);
    this.scene.add(amb);
    this.amb = amb;
    // contre-jour froid (lune / ciel)
    const moon = new THREE.DirectionalLight(0x7a9cff, 0.45);
    moon.position.set(-70, 50, -50);
    this.scene.add(moon);
    this.moon = moon;
  }

  setupSky() {
    // Ciel d├®grad├® dont les couleurs changent avec l'heure.
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color('#1c57bd') },
        horizonColor: { value: new THREE.Color('#a9d2f2') },
        bottomColor: { value: new THREE.Color('#070912') },
      },
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 bottomColor; varying vec3 vDir; void main() { float h = vDir.y; vec3 c = h > 0.0 ? mix(horizonColor, topColor, pow(h, 0.55)) : mix(horizonColor, bottomColor, pow(-h, 0.5)); gl_FragColor = vec4(c, 1.0); }',
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), skyMat);
    sky.renderOrder = -10;
    this.scene.add(sky);
    this.skyMat = skyMat;

    // ├ëtoiles, visibles seulement la nuit.
    const starCount = 500;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.95);
      const r = 560;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.scene.add(this.stars);

    // Disques du soleil et de la lune.
    this.sunDisc = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff2c0, fog: false }));
    this.sunDisc.renderOrder = -9;
    this.scene.add(this.sunDisc);
    this.moonDisc = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xcfdcff, fog: false }));
    this.moonDisc.renderOrder = -9;
    this.scene.add(this.moonDisc);

    const fogDensity = this.theme === 'demon' ? 0.0034 : this.theme === 'volcano' ? 0.0018 : 0.0022;
    this.scene.fog = new THREE.FogExp2(0x141c34, fogDensity);
  }

  // Positionne le soleil, la lune, le ciel et les lumi├¿res selon l'heure (0 ├á 1).
  updateDayNight() {
    const angle = this.time * Math.PI * 2;
    const h = Math.sin(angle); // hauteur du soleil : -1 (minuit) ├á 1 (midi)
    const day = THREE.MathUtils.smoothstep(h, -0.12, 0.25);
    const len = Math.hypot(Math.cos(angle), h, Math.sin(angle) * 0.55 + 0.2) || 1;
    const dx = Math.cos(angle) / len, dy = h / len, dz = (Math.sin(angle) * 0.55 + 0.2) / len;
    const warm = Math.max(0, 1 - Math.abs(h) * 3) * (1 - Math.max(0, -h) * 4);

    if (this.sun) {
      this.sun.position.set(dx * 150, Math.max(0.06, dy) * 150, dz * 150);
      this.sun.intensity = day * 1.3;
      this.sun.color.copy(this.dn.sunNoon).lerp(this.dn.sunDawn, Math.max(0, 1 - h * 2.2));
    }
    if (this.moon) {
      this.moon.position.set(-dx * 120, Math.max(0.25, -dy) * 100, -dz * 120);
      this.moon.intensity = (1 - day) * 0.45;
    }
    if (this.amb) {
      this.amb.color.copy(this.dn.ambNight).lerp(this.dn.ambDay, day);
      this.amb.intensity = 0.22 + day * 0.2;
    }
    if (this.hemi) {
      this.hemi.color.copy(this.dn.hemiSkyNight).lerp(this.dn.hemiSkyDay, day);
      this.hemi.groundColor.copy(this.dn.hemiGroundNight).lerp(this.dn.hemiGroundDay, day);
      this.hemi.intensity = 0.3 + day * 0.35;
    }
    if (this.scene.fog) this.scene.fog.color.copy(this.dn.fogNight).lerp(this.dn.fogDay, day);
    if (this.skyMat) {
      const u = this.skyMat.uniforms;
      u.topColor.value.copy(this.dn.skyTopNight).lerp(this.dn.skyTopDay, day);
      u.horizonColor.value.copy(this.dn.skyHorizonNight).lerp(this.dn.skyHorizonDay, day).lerp(this.dn.skyDusk, warm * 0.9);
    }
    if (this.stars) this.stars.material.opacity = (1 - day) * 0.95;
    if (this.sunDisc) {
      this.sunDisc.position.set(dx * 520, dy * 520, dz * 520);
      this.sunDisc.visible = h > -0.05;
    }
    if (this.moonDisc) {
      this.moonDisc.position.set(-dx * 520, -dy * 520, -dz * 520);
      this.moonDisc.visible = h < 0.05;
    }
  }

  // Ville plate : les rues et les trottoirs sont au m├¬me niveau que le sol
  heightAt() {
    return 0;
  }

  makeNoiseTexture(baseColor, spots, size = 256) {
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const c = canvas.getContext('2d');
    c.fillStyle = baseColor;
    c.fillRect(0, 0, size, size);
    const col = new THREE.Color(baseColor);
    const r0 = Math.round(col.r * 255), g0 = Math.round(col.g * 255), b0 = Math.round(col.b * 255);
    for (let i = 0; i < spots; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      const d = Math.floor(Math.random() * 40 - 20);
      const a = 0.35 + Math.random() * 0.45;
      c.fillStyle = `rgba(${Math.max(0, Math.min(255, r0 + d))},${Math.max(0, Math.min(255, g0 + d))},${Math.max(0, Math.min(255, b0 + d))},${a})`;
      c.fillRect(x, y, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    // quelques taches plus grandes pour casser l'uniformit├®
    for (let i = 0; i < Math.floor(spots * 0.04); i++) {
      const x = Math.random() * size, y = Math.random() * size;
      const d = Math.floor(Math.random() * 24 - 12);
      c.fillStyle = `rgba(${Math.max(0, Math.min(255, r0 + d))},${Math.max(0, Math.min(255, g0 + d))},${Math.max(0, Math.min(255, b0 + d))},0.18)`;
      c.fillRect(x, y, 8 + Math.random() * 18, 8 + Math.random() * 18);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  buildGround() {
    const geo = new THREE.PlaneGeometry(this.size, this.size);
    geo.rotateX(-Math.PI / 2);
    const tex = this.makeNoiseTexture(this.palette.ground, 9000, 512);
    tex.repeat.set(18, 18);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0.03 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.ground = mesh;
  }

  buildRoads() {
    const roadTex = this.makeNoiseTexture(this.palette.road, 7000, 512);
    roadTex.repeat.set(2, 24);
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9, metalness: 0.05 });
    const walkTex = this.makeNoiseTexture(this.palette.sidewalk, 5000, 256);
    walkTex.repeat.set(2, 80);
    const walkMat = new THREE.MeshStandardMaterial({ map: walkTex, roughness: 0.88, metalness: 0.03 });
    const L = this.size;
    const roadGeoV = new THREE.PlaneGeometry(ROAD_W, L);
    roadGeoV.rotateX(-Math.PI / 2);
    const roadGeoH = new THREE.PlaneGeometry(L, ROAD_W);
    roadGeoH.rotateX(-Math.PI / 2);
    const walkGeoV = new THREE.BoxGeometry(SIDEWALK_W, 0.16, L);
    const walkGeoH = new THREE.BoxGeometry(L, 0.16, SIDEWALK_W);

    for (const rc of ROAD_CENTERS) {
      const rv = new THREE.Mesh(roadGeoV, roadMat);
      rv.position.set(rc, 0.02, 0);
      rv.receiveShadow = true;
      this.scene.add(rv);
      const rh = new THREE.Mesh(roadGeoH, roadMat);
      rh.position.set(0, 0.02, rc);
      rh.receiveShadow = true;
      this.scene.add(rh);
      for (const s of [-1, 1]) {
        const wv = new THREE.Mesh(walkGeoV, walkMat);
        wv.position.set(rc + s * (ROAD_W / 2 + SIDEWALK_W / 2 + 0.15), 0.08, 0);
        wv.receiveShadow = true;
        this.scene.add(wv);
        const wh = new THREE.Mesh(walkGeoH, walkMat);
        wh.position.set(0, 0.08, rc + s * (ROAD_W / 2 + SIDEWALK_W / 2 + 0.15));
        wh.receiveShadow = true;
        this.scene.add(wh);
      }
    }
    // boulevard central (x=0) qui descend de la place jusqu'au pont et au sud de la ville
    const blvdGeo = new THREE.PlaneGeometry(ROAD_W, 172);
    blvdGeo.rotateX(-Math.PI / 2);
    const blvd = new THREE.Mesh(blvdGeo, roadMat);
    blvd.position.set(0, 0.02, 38 + 86);
    blvd.receiveShadow = true;
    this.scene.add(blvd);
    for (const s of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(SIDEWALK_W, 0.16, 172), walkMat);
      sw.position.set(s * (ROAD_W / 2 + SIDEWALK_W / 2 + 0.15), 0.08, 38 + 86);
      sw.receiveShadow = true;
      this.scene.add(sw);
    }

    // marquage au sol : lignes jaunes centrales et pointill├®s blancs
    const yellow = [];
    const white = [];
    const inRiver = (z) => Math.abs(z - RIVER_Z) < RIVER_HALF + 2;
    const nearCross = (v, list) => list.some((c) => Math.abs(v - c) < ROAD_W / 2 + 3);
    const addDashes = (fixed, isVertical, isBlvd = false) => {
      for (let t = -L / 2 + 4; t <= L / 2 - 4; t += 8) {
        // plan inclin├® (rx = -90┬░) : l'├®chelle locale Y devient la profondeur (axe Z du monde)
        if (isVertical) {
          if (inRiver(t)) continue;
          if (!isBlvd && nearCross(t, ROAD_CENTERS)) continue;
          yellow.push({ x: fixed, y: 0.045, z: t, sx: 0.22, sy: 3.6, sz: 1, rx: -Math.PI / 2 });
          white.push({ x: fixed - 4.2, y: 0.045, z: t + 2, sx: 0.16, sy: 2.2, sz: 1, rx: -Math.PI / 2 });
          white.push({ x: fixed + 4.2, y: 0.045, z: t + 2, sx: 0.16, sy: 2.2, sz: 1, rx: -Math.PI / 2 });
        } else {
          if (nearCross(t, ROAD_CENTERS)) continue;
          yellow.push({ x: t, y: 0.045, z: fixed, sx: 3.6, sy: 0.22, sz: 1, rx: -Math.PI / 2 });
          white.push({ x: t + 2, y: 0.045, z: fixed - 4.2, sx: 2.2, sy: 0.16, sz: 1, rx: -Math.PI / 2 });
          white.push({ x: t + 2, y: 0.045, z: fixed + 4.2, sx: 2.2, sy: 0.16, sz: 1, rx: -Math.PI / 2 });
        }
      }
    };
    for (const rc of ROAD_CENTERS) {
      addDashes(rc, true);
      addDashes(rc, false);
    }
    addDashes(0, true, true);
    const unitPlane = new THREE.PlaneGeometry(1, 1);
    this.scene.add(makeInstanced(unitPlane, new THREE.MeshBasicMaterial({ color: 0xd9b13b }), yellow));
    this.scene.add(makeInstanced(unitPlane, new THREE.MeshBasicMaterial({ color: 0xd7dbe2 }), white));

    // passages pi├®tons aux carrefours (z├®bras)
    const zebra = [];
    for (const ix of ROAD_CENTERS) {
      for (const iz of ROAD_CENTERS) {
        for (const s of [-1, 1]) {
          for (let k = -6; k <= 6; k++) {
            // travers├®e nord/sud du carrefour
            zebra.push({ x: ix + k * 1.15, y: 0.048, z: iz + s * (ROAD_W / 2 + 2.2), sx: 0.6, sy: 3.2, sz: 1, rx: -Math.PI / 2 });
            // travers├®e est/ouest
            zebra.push({ x: ix + s * (ROAD_W / 2 + 2.2), y: 0.048, z: iz + k * 1.15, sx: 3.2, sy: 0.6, sz: 1, rx: -Math.PI / 2 });
          }
        }
      }
    }
    this.scene.add(makeInstanced(unitPlane, new THREE.MeshBasicMaterial({ color: 0xcfd5dd, transparent: true, opacity: 0.82 }), zebra));

    // ponts au-dessus de la rivi├¿re
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.85, metalness: 0.1 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x8a909c, roughness: 0.4, metalness: 0.7 });
    for (const bx of BRIDGE_XS) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 4, 0.7, RIVER_HALF * 2 + 8), deckMat);
      deck.position.set(bx, -0.33, RIVER_Z);
      deck.receiveShadow = true;
      this.scene.add(deck);
      for (const s of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, RIVER_HALF * 2 + 8), railMat);
        rail.position.set(bx + s * (ROAD_W / 2 + 1.7), 0.55, RIVER_Z);
        this.scene.add(rail);
      }
    }
  }

  // ---------- Textures de fa├ºades ----------
  makeFacadeTexture(style) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 1024;
    const c = canvas.getContext('2d');
    c.scale(2, 2);
    const palettes = {
      office: { base: '#182232', frame: '#243650', glass: ['#22406a', '#2f5888', '#1a3154'], lit: ['#ffe0a8', '#bfe0ff', '#ffd28a'] },
      apartment: { base: '#3a3b44', frame: '#2c2d35', glass: ['#1c2636', '#243248'], lit: ['#ffcf7a', '#ffdca0', '#cfe4ff'] },
      dark: { base: '#2a2329', frame: '#1c181e', glass: ['#161d2b', '#20304a'], lit: ['#ffd9a0', '#a8d0ff'] },
    };
    const p = palettes[style] || palettes.apartment;
    c.fillStyle = p.base;
    c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 2200; i++) {
      const x = Math.random() * 256, y = Math.random() * 512;
      c.fillStyle = `rgba(0,0,0,${Math.random() * 0.10})`;
      c.fillRect(x, y, 1.5, 1.5);
    }
    for (let i = 0; i < 180; i++) {
      const x = Math.random() * 256, y = Math.random() * 512;
      c.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
      c.fillRect(x, y, 8 + Math.random() * 20, 1);
    }
    const cols = style === 'office' ? 6 : 4;
    const rows = style === 'office' ? 16 : 12;
    const cw = 256 / cols, ch = 512 / rows;
    for (let r = 0; r < rows; r++) {
      if (style === 'apartment') {
        c.fillStyle = p.frame;
        c.fillRect(0, r * ch + ch - 5, 256, 5);
      }
      for (let col = 0; col < cols; col++) {
        const wx = col * cw + cw * 0.16;
        const wy = r * ch + ch * 0.2;
        const ww = cw * 0.68;
        const wh = ch * 0.58;
        const lit = Math.random() < (style === 'office' ? 0.32 : 0.4);
        c.fillStyle = lit ? p.lit[Math.floor(Math.random() * p.lit.length)] : p.glass[Math.floor(Math.random() * p.glass.length)];
        c.fillRect(wx, wy, ww, wh);
        c.strokeStyle = p.frame;
        c.lineWidth = 2;
        c.strokeRect(wx, wy, ww, wh);
        if (style === 'office') {
          c.beginPath(); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke();
        } else if (style === 'apartment') {
          c.fillStyle = 'rgba(0,0,0,0.35)';
          c.fillRect(wx - 2, wy + wh, ww + 4, 3);
        }
        if (lit) {
          c.fillStyle = 'rgba(255,220,150,0.12)';
          c.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  makeStorefrontTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 256;
    const c = canvas.getContext('2d');
    c.scale(2, 2);
    c.fillStyle = '#232733';
    c.fillRect(0, 0, 512, 128);
    // bandeau sup├®rieur
    c.fillStyle = '#171b24';
    c.fillRect(0, 0, 512, 22);
    // 2 boutiques vitr├®es par tuile
    for (let s = 0; s < 2; s++) {
      const ox = s * 256;
      // vitrine
      const litCol = Math.random() < 0.5 ? '#ffd89a' : '#a9d4ff';
      const grad = c.createLinearGradient(0, 28, 0, 118);
      grad.addColorStop(0, litCol);
      grad.addColorStop(1, '#3a3f52');
      c.fillStyle = grad;
      c.fillRect(ox + 16, 30, 160, 88);
      c.strokeStyle = '#0c0e14';
      c.lineWidth = 4;
      c.strokeRect(ox + 16, 30, 160, 88);
      // montants
      c.fillStyle = '#0c0e14';
      c.fillRect(ox + 68, 30, 3, 88);
      c.fillRect(ox + 120, 30, 3, 88);
      // porte
      c.fillStyle = '#141821';
      c.fillRect(ox + 196, 34, 44, 90);
      c.fillStyle = '#2b3344';
      c.fillRect(ox + 200, 38, 36, 60);
      // auvent
      c.fillStyle = ['#7f1d1d', '#1e3a8a', '#065f46', '#78350f'][Math.floor(Math.random() * 4)];
      c.fillRect(ox + 8, 22, 176, 10);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  makeSignTexture(text, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 64;
    const c = canvas.getContext('2d');
    c.fillStyle = 'rgba(8,10,16,0.92)';
    c.fillRect(0, 0, 256, 64);
    c.strokeStyle = color;
    c.lineWidth = 4;
    c.strokeRect(3, 3, 250, 58);
    c.fillStyle = color;
    c.font = 'bold 34px "Segoe UI", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = color;
    c.shadowBlur = 10;
    c.fillText(text, 128, 34);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // ---------- Construction des immeubles ----------
  buildCity() {
    this.buildingSlots = [];
    const addSlot = (x, z, w, d, h, district) => {
      this.buildingSlots.push({ x, z, w, d, h, district });
      this.colliders.push({ minX: x - (w + 1.4) / 2 - 0.2, maxX: x + (w + 1.4) / 2 + 0.2, minZ: z - (d + 1.4) / 2 - 0.2, maxZ: z + (d + 1.4) / 2 + 0.2 });
    };

    for (const bx of CELL_CENTERS) {
      for (const bz of CELL_CENTERS) {
        // cellules r├®serv├®es : place, places des failles, parc, berges de la rivi├¿re
        if (bx === 0 && bz === 0) continue;
        if ((bx === 60 || bx === -60) && bz === 0) continue;
        if (bx === 0 && bz === -60) continue;
        if (bx === 0 && bz > 0) continue; // boulevard central puis pont au sud
        if (bx === 120 && (bz === -60 || bz === -120)) continue;
        if (Math.abs(bz - 120) < 5) continue;

        const rand = mulberry32((bx + 300) * 7919 + (bz + 300) * 104729);
        const cx = bx, cz = bz;
        const dist = Math.hypot(cx, cz);
        const district = dist < 130 ? 'center' : (dist < 200 ? 'mid' : 'outer');

        if (dist < 130) {
          // centre des affaires : une grande tour par bloc
          const w = 22 + rand() * 9;
          const d = 22 + rand() * 9;
          const h = 34 + rand() * (dist < 95 ? 56 : 34);
          addSlot(cx + (rand() - 0.5) * 2, cz + (rand() - 0.5) * 2, w, d, h, district);
        } else {
          // quartiers : deux immeubles par bloc
          const h1 = dist < 200 ? 12 + rand() * 22 : 8 + rand() * 13;
          const h2 = dist < 200 ? 12 + rand() * 24 : 8 + rand() * 14;
          const d1 = 24 + rand() * 8;
          const d2 = 24 + rand() * 8;
          addSlot(cx - 9.5, cz + (rand() - 0.5) * 2, 15.5, d1, h1, district);
          addSlot(cx + 9.5, cz + (rand() - 0.5) * 2, 15.5, d2, h2, district);
        }
      }
    }
  }

  // ---------- Place centrale (apparition, PNJ, fontaine) ----------
  buildPlaza() {
    const tileTex = this.makeNoiseTexture(this.palette.plaza, 1500, 128);
    tileTex.repeat.set(14, 14);
    const plazaMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.88, metalness: 0.03 });
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), plazaMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.035, 0);
    plaza.receiveShadow = true;
    this.scene.add(plaza);
    // bordure claire autour de la place
    const borderMat = new THREE.MeshStandardMaterial({ color: this.palette.border, roughness: 0.85 });
    for (const s of [-1, 1]) {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(46, 0.2, 1.2), borderMat);
      b1.position.set(0, 0.1, s * 22.4);
      this.scene.add(b1);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 46), borderMat);
      b2.position.set(s * 22.4, 0.1, 0);
      this.scene.add(b2);
    }

    // fontaine (au sud de la place, le joueur appara├«t au centre)
    const fx = 0, fz = 16;
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7c8290, roughness: 0.7, metalness: 0.1 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 0.9, 28), stoneMat);
    base.position.set(fx, 0.45, fz);
    base.castShadow = true; base.receiveShadow = true;
    this.scene.add(base);
    const waterMat = this.theme === 'volcano'
      ? new THREE.MeshStandardMaterial({ color: 0xff5a14, roughness: 0.5, metalness: 0.1, emissive: 0xff3000, emissiveIntensity: 0.9 })
      : this.theme === 'demon'
        ? new THREE.MeshStandardMaterial({ color: 0x7b2ff7, roughness: 0.3, metalness: 0.4, transparent: true, opacity: 0.9, emissive: 0x4a10c0, emissiveIntensity: 0.9 })
        : new THREE.MeshStandardMaterial({ color: 0x2a6a9e, roughness: 0.12, metalness: 0.5, transparent: true, opacity: 0.82, emissive: 0x0a2a4a, emissiveIntensity: 0.4 });
    const water = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.7, 0.12, 28), waterMat);
    water.position.set(fx, 0.86, fz);
    this.scene.add(water);
    this.fountainWater = water;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 2.0, 12), stoneMat);
    col.position.set(fx, 1.8, fz);
    this.scene.add(col);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 0.5, 0.45, 18), stoneMat);
    bowl.position.set(fx, 2.9, fz);
    bowl.castShadow = true;
    this.scene.add(bowl);
    const jetMat = new THREE.MeshBasicMaterial({ color: this.theme === 'volcano' ? 0xffb066 : this.theme === 'demon' ? 0xd8b4fe : 0xbfe6ff, transparent: true, opacity: 0.55 });
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 10, 1, true), jetMat);
    jet.position.set(fx, 4.2, fz);
    this.scene.add(jet);
    this.fountainJet = jet;
    this.colliders.push({ minX: fx - 5.2, maxX: fx + 5.2, minZ: fz - 5.2, maxZ: fz + 5.2 });

    // bancs autour de la fontaine
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x5b4632, roughness: 0.8 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.5, metalness: 0.6 });
    const addBench = (x, z, ry) => {
      const g = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.65), benchMat);
      seat.position.y = 0.55;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 0.12), benchMat);
      back.position.set(0, 0.92, -0.3);
      const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.6), legMat); l1.position.set(-1.0, 0.27, 0);
      const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.6), legMat); l2.position.set(1.0, 0.27, 0);
      seat.castShadow = true;
      g.add(seat, back, l1, l2);
      g.position.set(x, 0.05, z);
      g.rotation.y = ry;
      this.scene.add(g);
    };
    addBench(-8, 16, Math.PI / 2);
    addBench(8, 16, -Math.PI / 2);
    addBench(0, 9.6, 0);
    addBench(0, 22.4, Math.PI);

    // arbres en bac sur la place
    const planterMat = new THREE.MeshStandardMaterial({ color: 0x6a6f7c, roughness: 0.85 });
    for (const [tx, tz] of [[-18, -18], [18, -18], [-18, 18], [18, 18], [-16, 8], [16, 8], [-16, -8], [16, -8]]) {
      const planter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 2.2), planterMat);
      planter.position.set(tx, 0.3, tz);
      this.scene.add(planter);
      this.addTree(tx, tz, 4.6 + (Math.abs(tx + tz) % 3) * 0.4);
      this.colliders.push({ minX: tx - 1.15, maxX: tx + 1.15, minZ: tz - 1.15, maxZ: tz + 1.15 });
    }

    // ├®clairage de la place
    const plazaLightCol = this.theme === 'volcano' ? 0xffa040 : this.theme === 'demon' ? 0xb07cff : 0xffd9a0;
    for (const [lx, lz] of [[-12, -10], [12, -10], [-12, 12], [12, 12]]) {
      const light = new THREE.PointLight(plazaLightCol, 26, 34, 1.8);
      light.position.set(lx, 6.5, lz);
      this.scene.add(light);
    }
  }

  addTree(x, z, height = 5) {
    if (this.theme === 'demon') {
      // arbre mort, sans feuilles
      if (!this._deadMat) this._deadMat = new THREE.MeshStandardMaterial({ color: 0x241c2a, roughness: 0.95 });
      const mat = this._deadMat;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, height * 0.7, 6), mat);
      trunk.position.set(x, height * 0.35, z);
      trunk.castShadow = true;
      this.scene.add(trunk);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + x * 0.3;
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, height * 0.5, 5), mat);
        br.position.set(x + Math.cos(a) * height * 0.14, height * 0.68 + i * 0.2, z + Math.sin(a) * height * 0.14);
        br.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
        br.castShadow = true;
        this.scene.add(br);
      }
      return;
    }
    if (this.theme === 'volcano') {
      // palmier
      if (!this._palmTrunkMat) {
        this._palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3f2a, roughness: 0.95 });
        this._palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x1f5a35, roughness: 0.9, side: THREE.DoubleSide });
      }
      const lean = ((x * 13 + z * 7) % 10) / 60;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, height, 6), this._palmTrunkMat);
      trunk.position.set(x, height / 2, z);
      trunk.rotation.z = lean;
      trunk.castShadow = true;
      this.scene.add(trunk);
      const topX = x - Math.sin(lean) * height * 0.5, topY = height - 0.05;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.55), this._palmLeafMat);
        leaf.rotation.order = 'YXZ';
        leaf.position.set(topX + Math.cos(a) * 0.9, topY, z + Math.sin(a) * 0.9);
        leaf.rotation.y = -a;
        leaf.rotation.z = -0.35;
        leaf.castShadow = true;
        this.scene.add(leaf);
      }
      return;
    }
    if (!this._trunkMat) {
      this._trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3423, roughness: 0.95 });
      this._leafMat = new THREE.MeshStandardMaterial({ color: 0x1f4d2c, roughness: 0.9 });
      this._leafMat2 = new THREE.MeshStandardMaterial({ color: 0x2a6238, roughness: 0.9 });
    }
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, height * 0.5, 6), this._trunkMat);
    trunk.position.set(x, height * 0.25, z);
    trunk.castShadow = true;
    this.scene.add(trunk);
    const r = height * 0.32;
    const f1 = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), this._leafMat);
    f1.position.set(x, height * 0.68, z);
    f1.castShadow = true;
    this.scene.add(f1);
    const f2 = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.75, 0), this._leafMat2);
    f2.position.set(x + r * 0.4, height * 0.86, z - r * 0.2);
    this.scene.add(f2);
    const f3 = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.7, 0), this._leafMat);
    f3.position.set(x - r * 0.45, height * 0.82, z + r * 0.25);
    this.scene.add(f3);
  }

  buildPark() {
    const grassTex = this.makeNoiseTexture('#254a2a', 2400, 256);
    grassTex.repeat.set(8, 8);
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96 });
    const pathMat = new THREE.MeshStandardMaterial({ color: 0x7a7466, roughness: 0.92 });
    for (const cz of [-60, -120]) {
      const grass = new THREE.Mesh(new THREE.PlaneGeometry(44, 58), grassMat);
      grass.rotation.x = -Math.PI / 2;
      grass.position.set(120, 0.03, cz);
      grass.receiveShadow = true;
      this.scene.add(grass);
      // all├®e centrale
      const path = new THREE.Mesh(new THREE.PlaneGeometry(4, 44), pathMat);
      path.rotation.x = -Math.PI / 2;
      path.position.set(120, 0.045, cz);
      this.scene.add(path);
      const cross = new THREE.Mesh(new THREE.PlaneGeometry(44, 3.2), pathMat);
      cross.rotation.x = -Math.PI / 2;
      cross.position.set(120, 0.046, cz);
      this.scene.add(cross);
    }
    const rand = mulberry32(4242);
    for (let i = 0; i < 34; i++) {
      const x = 101 + rand() * 38;
      const z = -141 + rand() * 74;
      if (Math.abs(x - 120) < 3.2 || Math.abs(z - (-90)) < 2.6 || Math.abs((z % 60)) < 2.6) continue;
      this.addTree(x, z, 4.5 + rand() * 2.5);
      this.colliders.push({ minX: x - 0.4, maxX: x + 0.4, minZ: z - 0.4, maxZ: z + 0.4 });
    }
    // petite fontaine du parc
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7c8290, roughness: 0.7 });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.3, 0.7, 20), stoneMat);
    basin.position.set(120, 0.35, -90);
    this.scene.add(basin);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.1, 20), new THREE.MeshStandardMaterial({ color: 0x2a6a9e, roughness: 0.15, metalness: 0.5, emissive: 0x0a2a4a, emissiveIntensity: 0.4 }));
    water.position.set(120, 0.72, -90);
    this.scene.add(water);
    this.colliders.push({ minX: 117, maxX: 123, minZ: -93, maxZ: -87 });
  }

  buildRiver() {
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x16324f, roughness: 0.15, metalness: 0.55, transparent: true, opacity: 0.9, emissive: 0x081a30, emissiveIntensity: 0.5 });
    const river = new THREE.Mesh(new THREE.PlaneGeometry(this.size, RIVER_HALF * 2), waterMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, -0.45, RIVER_Z);
    this.scene.add(river);
    this.riverWater = river;
    // berges en pierre
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x5c6068, roughness: 0.9 });
    for (const s of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(this.size, 1.3, 1.3), wallMat);
      wall.position.set(0, 0.2, RIVER_Z + s * (RIVER_HALF + 0.65));
      wall.receiveShadow = true;
      this.scene.add(wall);
    }
    // promenade le long de la rivi├¿re
    const walkMat = new THREE.MeshStandardMaterial({ color: 0x494d57, roughness: 0.92 });
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(this.size, 6), walkMat);
      p.rotation.x = -Math.PI / 2;
      p.position.set(0, 0.03, RIVER_Z + s * (RIVER_HALF + 5.2));
      this.scene.add(p);
    }
    // arbres sur les berges
    const rand = mulberry32(9876);
    for (let x = -190; x <= 190; x += 24) {
      if (BRIDGE_XS.some((b) => Math.abs(b - x) < 12)) continue;
      if (rand() < 0.75) this.addTree(x + rand() * 4, RIVER_Z + (RIVER_HALF + 9) * (rand() < 0.5 ? 1 : -1), 4.6 + rand() * 2);
    }
  }

  // ---------- Mobilier urbain : lampadaires, voitures, feux, arbres ----------
  buildStreetFurniture() {
    const lampItems = [];
    const armItems = [];
    const bulbItems = [];
    const inRiver = (z) => Math.abs(z - RIVER_Z) < RIVER_HALF + 4;
    const addLamp = (x, z, ry) => {
      lampItems.push({ x, y: 3.6, z, ry });
      const dx = Math.sin(ry) * 0.9, dz = Math.cos(ry) * 0.9;
      armItems.push({ x: x + dx, y: 7.05, z: z + dz, ry });
      bulbItems.push({ x: x + dx * 2, y: 6.92, z: z + dz * 2, ry });
    };
    for (const rc of ROAD_CENTERS) {
      for (let t = -180; t <= 180; t += 40) {
        // lampadaires le long des rues nord-sud, bras vers la chauss├®e
        if (!inRiver(t)) {
          addLamp(rc - (ROAD_W / 2 + 1.2), t + 10, Math.PI / 2);
          addLamp(rc + (ROAD_W / 2 + 1.2), t + 10, -Math.PI / 2);
        }
        // le long des rues est-ouest
        addLamp(t + 10, rc - (ROAD_W / 2 + 1.2), 0);
        addLamp(t + 10, rc + (ROAD_W / 2 + 1.2), Math.PI);
      }
    }
    // boulevard central
    for (let t = 52; t <= 200; t += 40) {
      if (!inRiver(t)) {
        addLamp(-(ROAD_W / 2 + 1.2), t, Math.PI / 2);
        addLamp(ROAD_W / 2 + 1.2, t, -Math.PI / 2);
      }
    }
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2d3138, roughness: 0.5, metalness: 0.7 });
    this.scene.add(makeInstanced(new THREE.CylinderGeometry(0.09, 0.14, 7.2, 6), poleMat, lampItems, { castShadow: true }));
    this.scene.add(makeInstanced(new THREE.BoxGeometry(0.12, 0.12, 2.0), poleMat, armItems));
    this.scene.add(makeInstanced(new THREE.BoxGeometry(0.42, 0.16, 0.9), new THREE.MeshBasicMaterial({ color: 0xffe2b0 }), bulbItems));

    // arbres le long des trottoirs
    const trees = [];
    const rand = mulberry32(777);
    for (const rc of ROAD_CENTERS) {
      for (let t = -168; t <= 168; t += 46) {
        if (inRiver(t)) continue;
        if (rand() < 0.55) {
          const x = rc + (rand() < 0.5 ? -1 : 1) * (ROAD_W / 2 + SIDEWALK_W * 0.5 - 0.3);
          const z = t + rand() * 8;
          if (ROAD_CENTERS.some((c) => Math.abs(c - z) < ROAD_W / 2 + 4)) continue;
          trees.push([x, z, 4.2 + rand() * 1.8]);
        }
        if (rand() < 0.55) {
          const z = rc + (rand() < 0.5 ? -1 : 1) * (ROAD_W / 2 + SIDEWALK_W * 0.5 - 0.3);
          const x = t + rand() * 8;
          if (ROAD_CENTERS.some((c) => Math.abs(c - x) < ROAD_W / 2 + 4)) continue;
          trees.push([x, z, 4.2 + rand() * 1.8]);
        }
      }
    }
    for (const [x, z, h] of trees) this.addTree(x, z, h);

    // voitures gar├®es le long des trottoirs
    const cars = [];
    const carCol = mulberry32(2024);
    const nearCross = (v, list) => list.some((c) => Math.abs(v - c) < ROAD_W / 2 + 7);
    for (const rc of ROAD_CENTERS) {
      for (let t = -192; t <= 192; t += 26) {
        for (const s of [-1, 1]) {
          if (carCol() > 0.5) continue;
          // rue nord-sud : voiture orient├®e selon l'axe z
          if (!inRiver(t) && !nearCross(t, ROAD_CENTERS)) {
            const x = rc + s * 5.6;
            const z = t + (carCol() - 0.5) * 4;
            const ry = s > 0 ? 0 : Math.PI;
            cars.push({ x, z, ry, color: CAR_COLORS[Math.floor(carCol() * CAR_COLORS.length)] });
          }
          // rue est-ouest : voiture orient├®e selon l'axe x
          if (carCol() < 0.6) {
            const z = rc + s * 5.6;
            const x = t + (carCol() - 0.5) * 4;
            if (nearCross(x, ROAD_CENTERS)) continue;
            const ry = (s > 0 ? 1 : -1) * Math.PI / 2;
            cars.push({ x, z, ry, color: CAR_COLORS[Math.floor(carCol() * CAR_COLORS.length)] });
          }
        }
      }
    }
    // boulevard central
    for (let t = 56; t <= 196; t += 26) {
      if (inRiver(t) || nearCross(t, ROAD_CENTERS)) continue;
      for (const s of [-1, 1]) {
        if (carCol() > 0.55) continue;
        cars.push({ x: s * 5.6, z: t, ry: s > 0 ? 0 : Math.PI, color: CAR_COLORS[Math.floor(carCol() * CAR_COLORS.length)] });
      }
    }
    const bodyItems = [];
    const cabinItems = [];
    const wheelItems = [];
    for (const c of cars) {
      bodyItems.push({ x: c.x, y: 0.62, z: c.z, ry: c.ry, color: c.color });
      const fx = Math.sin(c.ry), fz = Math.cos(c.ry);
      cabinItems.push({ x: c.x - fx * 0.25, y: 1.18, z: c.z - fz * 0.25, ry: c.ry });
      const rx = Math.cos(c.ry), rz = -Math.sin(c.ry);
      for (const [lx, lz] of [[0.92, 1.35], [-0.92, 1.35], [0.92, -1.35], [-0.92, -1.35]]) {
        wheelItems.push({ x: c.x + rx * lx + fx * lz, y: 0.34, z: c.z + rz * lx + fz * lz, ry: c.ry, rz: Math.PI / 2 });
      }
      const halfW = Math.abs(fx) > 0.5 ? 2.25 : 1.05;
      const halfD = Math.abs(fx) > 0.5 ? 1.05 : 2.25;
      this.colliders.push({ minX: c.x - halfW, maxX: c.x + halfW, minZ: c.z - halfD, maxZ: c.z + halfD });
    }
    const carBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.65 });
    const bodyMesh = makeInstanced(new THREE.BoxGeometry(1.9, 0.72, 4.3), carBodyMat, bodyItems, { castShadow: true });
    this.scene.add(bodyMesh);
    this.scene.add(makeInstanced(new THREE.BoxGeometry(1.7, 0.58, 2.2), new THREE.MeshStandardMaterial({ color: 0x11161f, roughness: 0.2, metalness: 0.6 }), cabinItems));
    this.scene.add(makeInstanced(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.9 }), wheelItems));

    // feux de circulation aux coins du carrefour de la place
    const tlPoles = [], tlRed = [], tlGreen = [];
    for (const ix of [-30, 30]) {
      for (const iz of [-30, 30]) {
        for (const [dx, dz] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) {
          const px = ix + dx * (ROAD_W / 2 + 1.1);
          const pz = iz + dz * (ROAD_W / 2 + 1.1);
          tlPoles.push({ x: px, y: 2.4, z: pz });
          tlRed.push({ x: px, y: 4.7, z: pz, ry: Math.PI / 4 * (dx + dz) });
          tlGreen.push({ x: px, y: 4.2, z: pz, ry: Math.PI / 4 * (dx + dz) });
        }
      }
    }
    this.scene.add(makeInstanced(new THREE.CylinderGeometry(0.08, 0.1, 4.8, 6), poleMat, tlPoles));
    this.scene.add(makeInstanced(new THREE.BoxGeometry(0.9, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0xef4444 }), tlRed));
    this.scene.add(makeInstanced(new THREE.BoxGeometry(0.9, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0x22c55e }), tlGreen));
  }

  buildNamsan() {
    // colline et tour de S├®oul en arri├¿re-plan (hors de la zone jouable)
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x16281c, roughness: 0.95 });
    const hill = new THREE.Mesh(new THREE.ConeGeometry(62, 52, 20), hillMat);
    hill.position.set(-250, 26, -190);
    this.scene.add(hill);
    const hill2 = new THREE.Mesh(new THREE.ConeGeometry(48, 38, 16), hillMat);
    hill2.position.set(-170, 19, -235);
    this.scene.add(hill2);
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x8892a6, metalness: 0.5, roughness: 0.4 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 46, 12), towerMat);
    shaft.position.set(-250, 52 + 23, -190);
    this.scene.add(shaft);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 9, 12), towerMat);
    head.position.set(-250, 52 + 50, -190);
    this.scene.add(head);
    const redLight = new THREE.PointLight(0xff2222, 2.5, 80);
    redLight.position.set(-250, 52 + 58, -190);
    this.scene.add(redLight);
    const redMesh = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3333 }));
    redMesh.position.set(-250, 52 + 58, -190);
    this.scene.add(redMesh);
  }

  buildTraffic() {
    this.traffic = [];
    this.trafficColliders = [];
    // Voitures en circulation : uniquement sur les rues de la grille, une voie par sens.
    // Elles freinent devant le joueur, aux croisements et devant les obstacles fixes.
    const roads = [];
    let n = 0;
    for (const fixed of TRAFFIC_CENTERS) {
      for (const axis of ['z', 'x']) {
        for (const dir of [1, -1]) {
          roads.push({
            axis, fixed, dir,
            lane: dir * TRAFFIC_LANE,
            from: -180, to: 180,
            speed: 8 + (n % 4),
            color: CAR_COLORS[n % CAR_COLORS.length],
          });
          n++;
        }
      }
    }
    roads.forEach((r, i) => {
      const group = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: r.color, roughness: 0.28, metalness: 0.72 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.55 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6, metalness: 0.3 });
      // bas de caisse
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 4.5), bodyMat); base.position.y = 0.58; base.castShadow = true; group.add(base);
      // haut/cabine
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 2.0), bodyMat); cabin.position.set(0, 1.12, -0.25); cabin.castShadow = true; group.add(cabin);
      // vitres
      const winFront = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.5, 0.08), glassMat); winFront.position.set(0, 1.15, 0.76); group.add(winFront);
      const winBack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.45, 0.08), glassMat); winBack.position.set(0, 1.12, -1.26); group.add(winBack);
      const winL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.6), glassMat); winL.position.set(-0.86, 1.12, -0.25); group.add(winL);
      const winR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.6), glassMat); winR.position.set(0.86, 1.12, -0.25); group.add(winR);
      // roues
      const wMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });
      const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.8 });
      [[-1.0, 1.45], [1.0, 1.45], [-1.0, -1.45], [1.0, -1.45]].forEach(([x, z]) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 12), wMat); w.rotation.z = Math.PI / 2; w.position.set(x, 0.34, z); group.add(w);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 8), rimMat); rim.rotation.z = Math.PI / 2; rim.position.set(x, 0.34, z); group.add(rim);
      });
      // phares / feux
      const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff7cc, emissive: 0xfff2a8, emissiveIntensity: 1.5 });
      const tlMat = new THREE.MeshStandardMaterial({ color: 0xff3333, emissive: 0xff2222, emissiveIntensity: 1.2 });
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.06), hlMat); hl.position.set(-0.62, 0.62, 2.26); group.add(hl);
      const hr = hl.clone(); hr.position.set(0.62, 0.62, 2.26); group.add(hr);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.06), tlMat); tl.position.set(-0.62, 0.62, -2.26); group.add(tl);
      const tr = tl.clone(); tr.position.set(0.62, 0.62, -2.26); group.add(tr);
      // plaque
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.02), new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.7 }));
      plate.position.set(0, 0.45, -2.27); group.add(plate);
      // pare-chocs
      const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.2, 0.18), trimMat); bumperF.position.set(0, 0.32, 2.2); group.add(bumperF);
      const bumperB = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.2, 0.18), trimMat); bumperB.position.set(0, 0.32, -2.2); group.add(bumperB);

      this.scene.add(group);
      const t = r.from + ((i * 53) % (r.to - r.from));
      const car = { group, axis: r.axis, lane: r.lane, fixed: r.fixed, t, from: r.from, to: r.to, speed: r.speed, curSpeed: r.speed, dir: r.dir, collider: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 } };
      this._placeTraffic(car);
      this._updateTrafficCollider(car);
      this.trafficColliders.push(car.collider);
      this.traffic.push(car);
    });
  }

  // La voiture doit-elle freiner ? (joueur, croisement, obstacle fixe)
  _carBlocked(car, playerPos) {
    const aheadT = car.t + car.dir * 3.6;
    const px = car.axis === 'z' ? car.fixed + car.lane : aheadT;
    const pz = car.axis === 'z' ? aheadT : car.fixed + car.lane;
    if (playerPos && Math.hypot(playerPos.x - px, playerPos.z - pz) < 2.7) return true;
    // Aux croisements, les voitures qui roulent en x c├¿dent le passage ├á celles en z.
    if (car.axis === 'x') {
      for (const o of this.traffic) {
        if (o === car || o.axis !== 'z') continue;
        if (Math.abs(o.fixed + o.lane - px) < 3.2 && Math.abs(o.t - pz) < 3.2) return true;
      }
    }
    // Obstacles fixes : voitures gar├®es, b├ótiments, fontaine...
    const halfX = car.axis === 'z' ? 1.3 : 2.5;
    const halfZ = car.axis === 'z' ? 2.5 : 1.3;
    for (const c of this.colliders) {
      if (px + halfX > c.minX && px - halfX < c.maxX && pz + halfZ > c.minZ && pz - halfZ < c.maxZ) return true;
    }
    return false;
  }

  _updateTrafficCollider(car) {
    const p = car.group.position;
    const alongZ = car.axis === 'z';
    const hx = alongZ ? 1.2 : 2.4;
    const hz = alongZ ? 2.4 : 1.2;
    const c = car.collider;
    c.minX = p.x - hx; c.maxX = p.x + hx;
    c.minZ = p.z - hz; c.maxZ = p.z + hz;
  }

  _placeTraffic(car) {
    if (car.axis === 'z') {
      car.group.position.set(car.fixed + car.lane, 0, car.t);
      car.group.rotation.y = car.dir > 0 ? 0 : Math.PI;
    } else {
      car.group.position.set(car.t, 0, car.fixed + car.lane);
      car.group.rotation.y = car.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }

  buildRain() {
    const count = 650;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * this.size;
      positions[i * 3 + 1] = Math.random() * 60;
      positions[i * 3 + 2] = (Math.random() - 0.5) * this.size;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xaabbff, size: 0.13, transparent: true, opacity: 0.4 });
    this.rain = new THREE.Points(geo, mat);
    this.scene.add(this.rain);
  }

  buildGates() {
    for (const def of (this.city.gates || [])) this.addGate({ ...def });
  }

  removeGate(id) {
    const i = this.gates.findIndex((g) => g.id === id);
    if (i === -1) return null;
    const g = this.gates[i];
    this.scene.remove(g.group);
    this.gates.splice(i, 1);
    return g;
  }

  resetGates() {
    for (const g of [...this.gates]) this.removeGate(g.id);
    for (const def of (this.city.gates || [])) this.addGate({ ...def });
  }

  // Applique l'├®tat sauvegard├® : portails restants (avec leur niveau) et portails en attente de r├®apparition.
  applyGateState(savedGates = []) {
    this.resetGates();
    const savedIds = new Set(savedGates.map((g) => g.id));
    for (const g of [...this.gates]) if (!savedIds.has(g.id)) this.removeGate(g.id);
    for (const sg of savedGates) {
      const base = (this.city.gates || []).find((d) => d.id === sg.id);
      if (!base) continue;
      const level = Math.max(1, Math.floor(sg.level || base.level));
      if (level !== base.level) {
        this.removeGate(base.id);
        this.addGate({ ...base, level });
      }
    }
  }

  addGate(def) {
    const level = Math.max(1, Math.floor(def.level || 1));
    const theme = dungeonTheme(level);
    const color = theme.portal;
    const accent = theme.accent;
    const group = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0a0a14, metalness: 0.7, roughness: 0.3, emissive: color, emissiveIntensity: 0.5 });
    const pillarGeo = new THREE.BoxGeometry(1.4, 9, 1.4);
    const left = new THREE.Mesh(pillarGeo, frameMat); left.position.set(-3.2, 4.5, 0);
    const right = new THREE.Mesh(pillarGeo, frameMat); right.position.set(3.2, 4.5, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.4, 1.4), frameMat); top.position.set(0, 9.7, 0);
    group.add(left, right, top);

    const runeMat = new THREE.MeshBasicMaterial({ color: accent });
    for (let i = 0; i < 6; i++) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.8, 0.1), runeMat);
      r.position.set(-3.2, 2 + i * 1.2, 0.75);
      group.add(r);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.8, 0.1), runeMat);
      r2.position.set(3.2, 2 + i * 1.2, 0.75);
      group.add(r2);
    }

    const portalGeo = new THREE.PlaneGeometry(6.0, 8.4);
    const portalMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    const portal = new THREE.Mesh(portalGeo, portalMat);
    portal.position.set(0, 4.6, 0);
    group.add(portal);

    const torus = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.15, 8, 32), new THREE.MeshBasicMaterial({ color: accent }));
    torus.position.set(0, 4.6, 0);
    group.add(torus);

    const plight = new THREE.PointLight(color, 6, 55);
    plight.position.set(0, 4.6, 0);
    group.add(plight);

    // gate label
    const labelText = (def.name || ('Donjon ' + level)) + ' (Nv.' + level + ')';
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0,0,512,96);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(10,10,492,76);
    ctx.strokeStyle = '#' + new THREE.Color(accent).getHexString();
    ctx.lineWidth = 4; ctx.strokeRect(10,10,492,76);
    ctx.fillStyle = '#f3f4f6';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(labelText, 256, 58);
    const tex = new THREE.CanvasTexture(canvas);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite:false }));
    label.scale.set(8, 1.5, 1);
    label.position.set(0, 11.2, 0);
    group.add(label);

    group.position.set(def.x, this.heightAt(def.x, def.z), def.z);
    this.scene.add(group);
    const gate = {
      id: def.id,
      name: def.name,
      level,
      group,
      position: group.position.clone(),
      radius: 7,
      portal,
      portalMat,
      torus,
      colorCss: '#' + new THREE.Color(color).getHexString(),
    };
    this.gates.push(gate);
    return gate;
  }

  async loadCityKit() {
    if (this._kitPromise) return this._kitPromise;
    this._kitPromise = this._loadCityKit();
    return this._kitPromise;
  }

  async _loadCityKit() {
        const loader = new GLTFLoader();
    const maxAniso = (this.renderer && this.renderer.capabilities) ? this.renderer.capabilities.getMaxAnisotropy() : 8;
    const load = (url) => new Promise((resolve) => loader.load(url, (g) => resolve(g.scene), undefined, () => resolve(null)));
    const place = (obj, x, z, ry = 0, scale = 1) => {
      if (!obj) return;
      obj.position.set(x, this.heightAt(x, z), z);
      obj.rotation.y = ry;
      obj.scale.setScalar(scale);
      obj.userData.cityKit = true;
      obj.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (!m) continue;
            if (m.map) { m.map.anisotropy = maxAniso; m.map.colorSpace = THREE.SRGBColorSpace; m.map.needsUpdate = true; }
            if (m.emissiveMap) { m.emissiveMap.anisotropy = maxAniso; m.emissiveMap.colorSpace = THREE.SRGBColorSpace; m.emissiveMap.needsUpdate = true; }
            m.needsUpdate = true;
          }
        }
      });
      this.scene.add(obj);
    };

    // Jeju et Royaume des D├®mons : d├®cor propre au th├¿me, sans les immeubles de S├®oul.
    if (this.theme === 'volcano' || this.theme === 'demon') {
      const defs = this.theme === 'volcano' ? VOLCANO_KIT : DEMON_KIT;
      const loaded = await Promise.all(defs.map((d) => load(d.url)));
      let count = 0;
      loaded.forEach((obj, i) => {
        const d = defs[i];
        if (!obj) return;
        if (d.tint) {
          obj.traverse((o) => {
            if (!o.isMesh) return;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            const cloned = mats.map((m) => {
              if (!m) return m;
              const c = m.clone();
              if (c.color) c.color.multiply(new THREE.Color(d.tint[0], d.tint[1], d.tint[2]));
              return c;
            });
            o.material = Array.isArray(o.material) ? cloned : cloned[0];
          });
        }
        place(obj, d.x, d.z, d.ry, d.s);
        count++;
        if (d.half) this.colliders.push({ minX: d.x - d.half, maxX: d.x + d.half, minZ: d.z - d.half, maxZ: d.z + d.half });
      });
      console.log('[city-kit] th├¿me', this.theme, 'mod├¿les charg├®s:', count);
      return;
    }

    // B├ótiments r├®alistes (remplacement des anciens blocs low-poly)
    const buildingDefs = [
      { url: '/models/city-real/brick-apartment-building.glb', x: -45, z: -45, ry: 0, s: 4.0 },
      { url: '/models/city-real/convenience-store-building.glb', x: 45, z: -45, ry: Math.PI, s: 4.0 },
      { url: '/models/city-real/bus-station.glb', x: -75, z: 45, ry: Math.PI/2, s: 3.8 },
      { url: '/models/city-real/city-hall-building.glb', x: 75, z: 45, ry: 0, s: 4.2 },
      { url: '/models/city-real/corner-cafe-building.glb', x: -45, z: 75, ry: 0, s: 3.8 },
      { url: '/models/city-real/apartment-tower-block.glb', x: -165, z: -45, ry: 0, s: 3.6 },
      { url: '/models/city-real/concrete-parking-garage.glb', x: 165, z: 75, ry: Math.PI, s: 3.5 },
      { url: '/models/city-real/brownstone-townhouse.glb', x: -105, z: -165, ry: 0, s: 4.2 },
      { url: '/models/city-real/art-deco-apartment-building.glb', x: 105, z: -165, ry: 0, s: 4.0 },
      { url: '/models/city-real/downtown-storefront-row.glb', x: 165, z: -105, ry: Math.PI, s: 4.0 },
      { url: '/models/city-real/corner-grocery-store.glb', x: -165, z: 165, ry: 0, s: 3.8 },
      { url: '/models/city-real/city-block-corner-building.glb', x: 165, z: -165, ry: 0, s: 3.8 },
      // Assets r├®alistes CC0 (Mint)
      { url: '/models/city-real/downtown-city-diorama.glb', x: -105, z: 45, ry: 0, s: 14.0 },
      { url: '/models/city-real/cyberpunk-city-block.glb', x: 105, z: 105, ry: Math.PI/4, s: 14.0 },
      { url: '/models/city-real/japanese-city-building.glb', x: -45, z: -105, ry: 0, s: 10.0 },
      { url: '/models/city-real/realistic-city-building.glb', x: 45, z: -105, ry: Math.PI, s: 10.0 },
      { url: '/models/city-real/futuristic-skyscraper.glb', x: -165, z: -135, ry: 0, s: 16.0 },
      { url: '/models/city-real/glass-office-building.glb', x: 165, z: -45, ry: 0, s: 14.0 },
    ];
    const carDefs = [
      { url: '/models/city-kit/veiculos/carro.glb', x: -20, z: 45, ry: 0, s: 2.4 },
      { url: '/models/city-kit/veiculos/taxi.glb', x: 20, z: -45, ry: Math.PI, s: 2.4 },
      { url: '/models/city-kit/veiculos/onibus.glb', x: 90, z: 45, ry: Math.PI/2, s: 2.2 },
      { url: '/models/city-kit/veiculos/caminhao_bombeiros.glb', x: -90, z: -45, ry: -Math.PI/2, s: 2.2 },
      { url: '/models/city-kit/veiculos/ambulancia.glb', x: -150, z: -20, ry: Math.PI/2, s: 2.2 },
    ];

    // Props urbains pour densifier la ville
    const propDefs = [
      { url: '/models/city-kit/mobiliario/banco_praca.glb', x: -12, z: 10, ry: 0, s: 2.2 },
      { url: '/models/city-kit/mobiliario/banco_praca.glb', x: 12, z: 10, ry: Math.PI, s: 2.2 },
      { url: '/models/city-kit/mobiliario/banco_praca.glb', x: -72, z: 72, ry: 0.3, s: 2.1 },
      { url: '/models/city-kit/mobiliario/poste_solar.glb', x: -18, z: -18, ry: 0, s: 2.4 },
      { url: '/models/city-kit/mobiliario/poste_solar.glb', x: 18, z: -18, ry: 0, s: 2.4 },
      { url: '/models/city-kit/mobiliario/poste_solar.glb', x: -78, z: 18, ry: 0, s: 2.4 },
      { url: '/models/city-kit/mobiliario/poste_solar.glb', x: 78, z: 18, ry: 0, s: 2.4 },
      { url: '/models/city-kit/mobiliario/semaforo_pedestre.glb', x: 8, z: 32, ry: 0, s: 2.2 },
      { url: '/models/city-kit/mobiliario/semaforo.glb', x: -32, z: 8, ry: Math.PI/2, s: 2.2 },
      { url: '/models/city-kit/mobiliario/ponto_onibus.glb', x: 45, z: -12, ry: Math.PI/2, s: 2.2 },
      { url: '/models/city-kit/mobiliario/ponto_onibus.glb', x: -135, z: 12, ry: -Math.PI/2, s: 2.2 },
      { url: '/models/city-kit/mobiliario/lixeira.glb', x: -10, z: 28, ry: 0, s: 2.0 },
      { url: '/models/city-kit/mobiliario/lixeira.glb', x: 70, z: -28, ry: 0, s: 2.0 },
      { url: '/models/city-kit/mobiliario/vaso_planta.glb', x: -38, z: -38, ry: 0, s: 2.0 },
      { url: '/models/city-kit/mobiliario/vaso_planta.glb', x: 38, z: 38, ry: 0, s: 2.0 },
      { url: '/models/city-kit/vegetacao/araucaria.glb', x: -25, z: -60, ry: 0, s: 2.8 },
      { url: '/models/city-kit/vegetacao/ipe_amarelo.glb', x: 25, z: -60, ry: 0.5, s: 2.8 },
      { url: '/models/city-kit/vegetacao/buriti.glb', x: -105, z: 80, ry: 0.2, s: 2.8 },
      { url: '/models/city-kit/vegetacao/araucaria.glb', x: 105, z: -80, ry: 1.2, s: 2.8 },
      { url: '/models/city-kit/vegetacao/ipe_amarelo.glb', x: 140, z: 140, ry: 0.8, s: 2.8 },
      { url: '/models/city-kit/vegetacao/buriti.glb', x: -140, z: -120, ry: 0.4, s: 2.8 },
      { url: '/models/city-kit/vegetacao/pedras.glb', x: 60, z: 60, ry: 0.4, s: 2.2 },
      { url: '/models/city-kit/vegetacao/pedras.glb', x: -60, z: -120, ry: 1.1, s: 2.2 },
      { url: '/models/city-kit/veiculos/bicicleta.glb', x: -15, z: 45, ry: 0.4, s: 2.4 },
      { url: '/models/city-kit/veiculos/bicicleta.glb', x: 85, z: -45, ry: 1.8, s: 2.4 },
      { url: '/models/city-kit/veiculos/carro.glb', x: -75, z: -20, ry: Math.PI/2, s: 2.8 },
      { url: '/models/city-kit/veiculos/carro_eletrico.glb', x: 75, z: -20, ry: -Math.PI/2, s: 2.8 },
    ];

    const all = [...buildingDefs, ...carDefs, ...propDefs];
    const loaded = await Promise.all(all.map(d => load(d.url)));
    let count = 0;
    const carColors = [0xc0392b, 0x2980b9, 0x27ae60, 0xf39c12, 0x8e44ad, 0xecf0f1, 0x2c3e50, 0x16a085, 0xd35400];
    loaded.forEach((obj, i) => {
      const d = all[i];
      if (!obj) return;
      place(obj, d.x, d.z, d.ry, d.s);
      const isCar = i >= buildingDefs.length && i < buildingDefs.length + carDefs.length && String(d.url).includes('kenney-cars');
      if (isCar) {
        const bodyColor = carColors[count % carColors.length];
        obj.traverse((o) => {
          if (!o.isMesh || !o.material) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((mat) => {
            if (!mat || !mat.color) return;
            const hex = mat.color.getHex();
            // colorie les parties claires/peinture, garde vitres/pneus foncés
            const isDark = mat.color.r < 0.15 && mat.color.g < 0.15 && mat.color.b < 0.15;
            const isGlass = mat.color.b > mat.color.r + 0.05 && mat.color.b > mat.color.g + 0.05;
            if (!isDark && !isGlass) mat.color.setHex(bodyColor);
            if ('metalness' in mat) mat.metalness = Math.min(mat.metalness ?? 0.2, 0.25);
            if ('roughness' in mat) mat.roughness = Math.max(mat.roughness ?? 0.5, 0.45);
            mat.needsUpdate = true;
          });
        });
      }
      count++;
      if (i < buildingDefs.length) {
        const half = Math.max(5, d.s * 1.2);
        this.colliders.push({ minX: d.x - half, maxX: d.x + half, minZ: d.z - half, maxZ: d.z + half });
      } else if (i >= buildingDefs.length && i < buildingDefs.length + carDefs.length) {
        // voitures statiques : petite collision
        this.colliders.push({ minX: d.x - 1.6, maxX: d.x + 1.6, minZ: d.z - 2.6, maxZ: d.z + 2.6 });
      }
    });
    // Remplacer les immeubles proc├®duraux par des mod├¿les GLB (par quartier)
    const slotPalettes = {
      center: [
        '/models/city-real/brick-apartment-building.glb',
        '/models/city-real/apartment-tower-block.glb',
        '/models/city-real/city-block-corner-building.glb',
        '/models/city-real/downtown-storefront-row.glb',
        '/models/city-real/city-hall-building.glb',
        '/models/city-real/concrete-parking-garage.glb',
        '/models/city-real/art-deco-apartment-building.glb',
        '/models/city-real/glass-office-building.glb',
        '/models/city-real/futuristic-skyscraper.glb',
      ],
      mid: [
        '/models/city-real/corner-cafe-building.glb',
        '/models/city-real/convenience-store-building.glb',
        '/models/city-real/corner-grocery-store.glb',
        '/models/city-real/bus-station.glb',
        '/models/city-real/brownstone-townhouse.glb',
        '/models/city-real/downtown-storefront-row.glb',
        '/models/city-real/japanese-city-building.glb',
        '/models/city-real/realistic-city-building.glb',
      ],
      outer: [
        '/models/city-real/cottage-house.glb',
        '/models/city-real/cape-cod-house.glb',
        '/models/city-real/colonial-style-house.glb',
        '/models/city-real/suburban-family-house.glb',
        '/models/city-real/duplex-house.glb',
        '/models/city-real/dream-house.glb',
        '/models/city-real/classic-villa-house.glb',
        '/models/city-real/brownstone-townhouse.glb',
      ],
    };
    const uniqueUrls = [...new Set(Object.values(slotPalettes).flat())];
    const paletteLoaded = {};
    await Promise.all(uniqueUrls.map(async (url) => { paletteLoaded[url] = await load(url); }));

    const placeFitted = (obj, slot, ry) => {
      if (!obj) return false;
      obj.userData.cityKit = true;
      obj.rotation.y = ry;
      // mesurer
      const box = new THREE.Box3().setFromObject(obj);
      const size = new THREE.Vector3(); box.getSize(size);
      if (size.x < 0.001 || size.y < 0.001 || size.z < 0.001) return false;
      // ├®chelle pour remplir le slot
      const targetW = slot.w * 0.95;
      const targetD = slot.d * 0.95;
      const sx = targetW / size.x;
      const sz = targetD / size.z;
      const finalS = Math.min(sx, sz);
      obj.scale.setScalar(finalS);
      // recentrer au sol apr├¿s scale+rotation
      const box2 = new THREE.Box3().setFromObject(obj);
      const center = new THREE.Vector3(); box2.getCenter(center);
      const minY = box2.min.y;
      obj.position.x += (slot.x - center.x);
      obj.position.z += (slot.z - center.z);
      obj.position.y += (this.heightAt(slot.x, slot.z) - minY);
      obj.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true; o.receiveShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (!m) continue;
            if (m.map) { m.map.anisotropy = maxAniso; m.map.colorSpace = THREE.SRGBColorSpace; m.map.needsUpdate = true; }
            m.needsUpdate = true;
          }
        }
      });
      this.scene.add(obj);
      return true;
    };

    let placed = 0;
    for (const slot of (this.buildingSlots || [])) {
      const pal = slotPalettes[slot.district] || slotPalettes.outer;
      // choix d├®terministe par position et par ville
      const idx = Math.abs((Math.floor((slot.x * 73856093) ^ (slot.z * 19349663)) + (this.city.seed || 0) * 7919)) % pal.length;
      const url = pal[idx];
      const src = paletteLoaded[url];
      if (!src) continue;
      const m = src.clone(true);
      const ry = ((Math.abs(Math.floor(slot.x + slot.z * 7)) % 4) * Math.PI) / 2;
      if (placeFitted(m, slot, ry)) placed++;
    }
    console.log('[city-kit] mod├¿les charg├®s:', count, 'b├ótiments GLB:', placed);
  }

  // Braises / poussi├¿res lumineuses qui montent dans le ciel de la ville.
  buildEmbers(color, count, speed = 3) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 420;
      positions[i * 3 + 1] = Math.random() * 34;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 420;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.45, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.embers = new THREE.Points(geo, mat);
    this.embersSpeed = speed;
    this.scene.add(this.embers);
  }

  // Fissures lumineuses au sol (lave ou ├®nergie d├®moniaque).
  buildGroundCracks(colors, count, rand) {
    const items = [];
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const d = 34 + rand() * 150;
      const len = 4 + rand() * 10;
      items.push({ x: Math.cos(a) * d, y: 0.04, z: Math.sin(a) * d, sx: 0.35 + rand() * 0.35, sy: len, sz: 1, rx: -Math.PI / 2, rz: rand() * Math.PI, color: colors[Math.floor(rand() * colors.length)] });
    }
    this.scene.add(makeInstanced(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), items));
  }

  // Enseignes n├®on autour de la place de S├®oul.
  buildNeonSigns() {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.5, metalness: 0.7 });
    const spots = [[-26, -26], [26, -26], [-26, 26], [26, 26], [-26, 0], [26, 0]];
    spots.forEach(([x, z], i) => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.2, 6), poleMat);
      pole.position.y = 2.6;
      g.add(pole);
      const mat = new THREE.MeshBasicMaterial({ map: this.makeSignTexture(SIGN_TEXTS[i % SIGN_TEXTS.length], SIGN_COLORS[i % SIGN_COLORS.length]), transparent: true, side: THREE.DoubleSide });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), mat);
      sign.position.y = 5.6;
      g.add(sign);
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan2(-x, -z);
      this.scene.add(g);
      this.colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3 });
    });
  }

  // ---------- Jeju : ├«le volcanique ----------
  buildVolcanoTheme() {
    const rand = mulberry32(1701);
    // mer autour de l'├«le et socle rocheux
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshStandardMaterial({ color: 0x0f3b58, roughness: 0.22, metalness: 0.45, emissive: 0x06243a, emissiveIntensity: 0.5 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -1.8;
    this.scene.add(sea);
    this.sea = sea;
    const base = new THREE.Mesh(new THREE.BoxGeometry(424, 3, 424), new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 0.95 }));
    base.position.y = -1.55;
    this.scene.add(base);
    const pools = [
      [-58, -22, 9], [52, 34, 7], [-32, 78, 10], [86, -58, 11], [-96, -80, 12],
      [24, -96, 8], [128, 64, 13], [-134, 72, 10], [72, 142, 12], [-70, 148, 9],
      [-158, -24, 11], [160, -128, 12], [-28, -150, 9],
    ];
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a12 });
    this.lavaMat = lavaMat;
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x241a16, roughness: 0.95 });
    for (const [x, z, r] of pools) {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.6, r + 2.4, 0.35, 22), rimMat);
      rim.position.set(x, 0.1, z);
      rim.receiveShadow = true;
      this.scene.add(rim);
      const lava = new THREE.Mesh(new THREE.CircleGeometry(r, 24), lavaMat);
      lava.rotation.x = -Math.PI / 2;
      lava.position.set(x, 0.3, z);
      this.scene.add(lava);
      this.colliders.push({ minX: x - r - 1, maxX: x + r + 1, minZ: z - r - 1, maxZ: z + r + 1 });
    }
    // rochers de basalte
    const rocks = [];
    for (let i = 0; i < 150; i++) {
      const a = rand() * Math.PI * 2;
      const d = 28 + rand() * 172;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (pools.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 3)) continue;
      const sc = 0.6 + rand() * 2.2;
      rocks.push({ x, y: sc * 0.45, z, ry: rand() * 6, sx: sc, sy: sc * (0.7 + rand() * 0.6), sz: sc, rz: (rand() - 0.5) * 0.5, color: rand() < 0.5 ? 0x2b2926 : 0x3a352f });
      if (sc > 1.9) this.colliders.push({ minX: x - sc, maxX: x + sc, minZ: z - sc, maxZ: z + sc });
    }
    this.scene.add(makeInstanced(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), rocks, { castShadow: true, receiveShadow: true }));
    // palmiers
    for (let i = 0; i < 34; i++) {
      const a = rand() * Math.PI * 2;
      const d = 32 + rand() * 150;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (pools.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 4)) continue;
      this.addTree(x, z, 5 + rand() * 3);
    }
    // volcans en arri├¿re-plan
    const coneMat = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.96 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
    for (const [vx, vz, r, h] of [[-250, -200, 62, 52], [235, -170, 48, 40], [210, 220, 55, 44]]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 20), coneMat);
      cone.position.set(vx, h / 2, vz);
      this.scene.add(cone);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.16, r * 0.16, 0.8, 16), glowMat);
      glow.position.set(vx, h * 0.94, vz);
      this.scene.add(glow);
      const pl = new THREE.PointLight(0xff5a12, 3, 120);
      pl.position.set(vx, h + 4, vz);
      this.scene.add(pl);
    }
    for (const [x, z] of [[-58, -22], [86, -58], [128, 64]]) {
      const l = new THREE.PointLight(0xff5a12, 2.2, 42);
      l.position.set(x, 2.2, z);
      this.scene.add(l);
    }
    this.buildGroundCracks([0xff5a12, 0xff8a2a, 0xffb040], 90, rand);
    this.buildEmbers(0xff8a3a, 240, 3.2);
  }

  // ---------- Royaume des D├®mons : forteresse sombre ----------
  buildDemonTheme() {
    const rand = mulberry32(5309);
    // lune de sang dans le ciel
    const moon = new THREE.Mesh(new THREE.SphereGeometry(26, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff4433, fog: false }));
    moon.position.set(150, 150, -280);
    this.scene.add(moon);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(34, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff4433, transparent: true, opacity: 0.18, fog: false, depthWrite: false }));
    halo.position.copy(moon.position);
    this.scene.add(halo);
    // cercle runique autour de la fontaine
    const rune = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.14, 6, 48), new THREE.MeshBasicMaterial({ color: 0xb44cff }));
    rune.rotation.x = Math.PI / 2;
    rune.position.set(0, 0.31, 16);
    this.scene.add(rune);
    this.runeRing = rune;
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1c1424, roughness: 0.9, metalness: 0.1 });
    const E = 204;
    for (const [x, z, w, d, h] of [[0, -E, 420, 7, 16], [0, E, 420, 7, 16], [-E, 0, 7, 420, 16], [E, 0, 7, 420, 16]]) {
      const wm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      wm.position.set(x, h / 2, z);
      wm.receiveShadow = true;
      this.scene.add(wm);
    }
    this.colliders.push({ minX: -215, maxX: -200, minZ: -215, maxZ: 215 });
    this.colliders.push({ minX: 200, maxX: 215, minZ: -215, maxZ: 215 });
    this.colliders.push({ minX: -215, maxX: 215, minZ: -215, maxZ: -200 });
    this.colliders.push({ minX: -215, maxX: 215, minZ: 200, maxZ: 215 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x2a1a34, roughness: 0.9 });
    for (const [tx, tz] of [[-204, -204], [204, -204], [-204, 204], [204, 204]]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(13, 15, 34, 10), wallMat);
      t.position.set(tx, 17, tz);
      this.scene.add(t);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(16, 14, 10), capMat);
      cap.position.set(tx, 41, tz);
      this.scene.add(cap);
      const gl = new THREE.PointLight(0xc060ff, 2.5, 90);
      gl.position.set(tx, 30, tz);
      this.scene.add(gl);
    }
    // aiguilles d'obsidienne
    const spires = [];
    for (let i = 0; i < 34; i++) {
      const a = rand() * Math.PI * 2;
      const d = 62 + rand() * 122;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const r = 2.4 + rand() * 3.4;
      const h = 14 + rand() * 26;
      spires.push({ x, y: h / 2, z, sx: r, sy: h, sz: r, ry: rand() * 3, rz: (rand() - 0.5) * 0.16, color: rand() < 0.5 ? 0x150f1c : 0x231a2e });
      if (r > 3.6) this.colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
    }
    this.scene.add(makeInstanced(new THREE.ConeGeometry(1, 1, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.35, flatShading: true }), spires, { castShadow: true }));
    // cristaux lumineux
    const crystals = [];
    const cCols = [0xb44cff, 0xff3b6b, 0x7c4dff, 0xff7a3a];
    for (let i = 0; i < 70; i++) {
      const a = rand() * Math.PI * 2;
      const d = 34 + rand() * 158;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const sc = 0.7 + rand() * 1.6;
      crystals.push({ x, y: sc * 1.3, z, sx: sc, sy: sc * 2.6, sz: sc, ry: rand() * 6, rz: (rand() - 0.5) * 0.5, color: cCols[Math.floor(rand() * cCols.length)] });
    }
    this.crystalMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.scene.add(makeInstanced(new THREE.OctahedronGeometry(1, 0), this.crystalMat, crystals));
    // arbres morts
    for (let i = 0; i < 22; i++) {
      const a = rand() * Math.PI * 2;
      const d = 34 + rand() * 148;
      this.addTree(Math.cos(a) * d, Math.sin(a) * d, 4.5 + rand() * 2.5);
    }
    for (const [x, z] of [[-70, -70], [78, 64], [0, -120], [110, -100]]) {
      const l = new THREE.PointLight(0x9a4dff, 2.4, 50);
      l.position.set(x, 3, z);
      this.scene.add(l);
    }
    this.buildGroundCracks([0xb44cff, 0x7c4dff, 0xff3b6b], 70, rand);
    this.buildEmbers(0xc084fc, 220, 2.6);
  }

  update(dt, playerPos = null) {
    // cycle jour/nuit
    this.time = (this.time + dt / this.dayLength) % 1;
    this.updateDayNight();
    for (const g of this.gates) {
      if (g.portalMat) g.portalMat.opacity = 0.58 + Math.sin(performance.now() * 0.003) * 0.18;
      if (g.torus) g.torus.rotation.z += dt * 1.2;
    }
    if (this.fountainWater) this.fountainWater.material.emissiveIntensity = 0.35 + Math.sin(performance.now() * 0.002) * 0.1;
    if (this.fountainJet) {
      const s = 0.9 + Math.sin(performance.now() * 0.006) * 0.12;
      this.fountainJet.scale.set(1, s, 1);
    }
    if (this.riverWater && this.riverWater.material.map === null) {
      this.riverWater.material.emissiveIntensity = 0.4 + Math.sin(performance.now() * 0.0015) * 0.12;
    }
    const now = performance.now();
    if (this.lavaMat) {
      const t = 0.5 + 0.5 * Math.sin(now * 0.0016);
      this.lavaMat.color.setRGB(0.85 + 0.15 * t, 0.3 + 0.22 * t, 0.06 + 0.04 * t);
    }
    if (this.crystalMat) {
      const b = 0.72 + 0.28 * Math.sin(now * 0.0022);
      this.crystalMat.color.setRGB(b, b * 0.88, b);
    }
    if (this.runeRing) {
      const s = 1 + 0.03 * Math.sin(now * 0.003);
      this.runeRing.scale.set(s, s, 1);
    }
    if (this.embers) {
      const pos = this.embers.geometry.attributes.position;
      const sp = this.embersSpeed || 3;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + dt * sp;
        if (y > 34) y = 0;
        let x = pos.getX(i) + dt * 1.4;
        if (x > 210) x = -210;
        pos.setY(i, y);
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }
    // circulation (voitures qui roulent, freinent et s'arr├¬tent si besoin)
    if (this.traffic) {
      for (const car of this.traffic) {
        const target = this._carBlocked(car, playerPos) ? 0 : car.speed;
        car.curSpeed += (target - car.curSpeed) * Math.min(1, dt * 6);
        if (car.curSpeed > 0.05) car.t += car.dir * car.curSpeed * dt;
        const span = car.to - car.from;
        if (car.t > car.to) car.t -= span;
        if (car.t < car.from) car.t += span;
        this._placeTraffic(car);
        this._updateTrafficCollider(car);
      }
    }
    if (this.rain) {
      const pos = this.rain.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 25;
        if (y < 0) y = 60;
        pos.setY(i, y);
        let x = pos.getX(i) + dt * 2;
        if (x > this.size / 2) x = -this.size / 2;
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }
  }
}
