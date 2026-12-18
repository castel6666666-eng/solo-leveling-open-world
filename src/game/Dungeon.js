import * as THREE from 'three';

// Ambiances de donjon selon le niveau (couleur du portail, de la roche, de la lumière)
// Chaque thème est un type de donjon avec sa taille propre (rx, rz).
export const DUNGEON_THEMES = [
  { key: 'violet', name: "Crypte d'Ombre", portal: 0x7c3aed, accent: 0xc084fc, light: 0xb388ff, ambient: 0x4a3d6a, sky: 0x9a88cc, rock: 0x625c78, floor: 0x2a2638, fog: 0x0a0714, rx: 30, rz: 48 },
  { key: 'bleu', name: 'Grotte de Glace', portal: 0x0ea5e9, accent: 0x7dd3fc, light: 0x60c8ff, ambient: 0x2e4a66, sky: 0x88b8e0, rock: 0x52606f, floor: 0x1f2a33, fog: 0x050b12, rx: 28, rz: 46 },
  { key: 'orange', name: 'Caverne Volcanique', portal: 0xf97316, accent: 0xfbbf24, light: 0xffa040, ambient: 0x5a3a24, sky: 0xd0a070, rock: 0x6e5c4a, floor: 0x342a20, fog: 0x120a04, rx: 32, rz: 44 },
  { key: 'rouge', name: 'Forteresse de Sang', portal: 0xef4444, accent: 0xf87171, light: 0xff5544, ambient: 0x5a2424, sky: 0xd08080, rock: 0x60464a, floor: 0x30201f, fog: 0x140404, rx: 30, rz: 50 },
  { key: 'vert', name: 'Jungle Maudite', portal: 0x16a34a, accent: 0x86efac, light: 0x60ff90, ambient: 0x2a4a30, sky: 0x88c898, rock: 0x4a6050, floor: 0x1c2a20, fog: 0x04100a, rx: 29, rz: 47 },
  { key: 'or', name: 'Temple Doré', portal: 0xd97706, accent: 0xfde68a, light: 0xffd060, ambient: 0x5a4a20, sky: 0xe0c070, rock: 0x7a6a40, floor: 0x3a2e18, fog: 0x140e02, rx: 31, rz: 45 },
  { key: 'abysse', name: "Abîme de Cristal", portal: 0x06b6d4, accent: 0x67e8f9, light: 0x40e0ff, ambient: 0x1e4a5a, sky: 0x70c8e0, rock: 0x3e5a68, floor: 0x16303a, fog: 0x020a10, rx: 28, rz: 49 },
  { key: 'sombre', name: 'Sanctuaire du Monarque', portal: 0x4f46e5, accent: 0x818cf8, light: 0x9090ff, ambient: 0x2a2548, sky: 0x6a68a0, rock: 0x3c3a52, floor: 0x14121f, fog: 0x03020a, rx: 33, rz: 50 },
];

export function dungeonTheme(level = 1) {
  const idx = Math.min(DUNGEON_THEMES.length - 1, Math.max(0, Math.floor((level - 1) / 2)));
  return DUNGEON_THEMES[idx];
}

// Grotte de donjon séparée de la ville : les monstres n'existent qu'ici.
// Le boss de fin se trouve tout au fond de la grotte (nord), loin de l'entrée.
export class Dungeon {
  constructor(level = 1, name = '') {
    this.level = level;
    this.theme = dungeonTheme(level);
    this.name = name || this.theme.name;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.theme.fog);
    this.scene.fog = new THREE.FogExp2(this.theme.fog, 0.010);
    // Grotte plus grande (style donjon Rappelz)
    this.size = 180;
    this.centerZ = -30;
    this.rx = (this.theme.rx || 30) + 10;
    this.rz = (this.theme.rz || 48) + 28;
    this.exitZ = 44.2;
    this.bossPosition = new THREE.Vector3(0, 0, this.centerZ - this.rz + 10);
    this.colliders = [];
    this.gates = [];
    this.time = 0;
    this.orbs = [];
    this.torchLights = [];
    this.lightBase = [];
    this.buildLights();
    this.buildFloor();
    this.buildWalls();
    this.buildProps();
    this.buildExitPortal();
  }

  heightAt() { return 0; }

  collidesAt(x, z, r = 0.5) {
    for (const c of this.colliders) {
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
    }
    return false;
  }

  randomPoint(avoid = null, minDist = 10) {
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.sqrt(Math.random()) * 0.72;
      const x = Math.cos(a) * this.rx * rr;
      const z = this.centerZ + Math.sin(a) * this.rz * rr;
      const p = new THREE.Vector3(x, 0, z);
      if (avoid && p.distanceTo(avoid) < minDist) continue;
      if (p.distanceTo(this.bossPosition) < 10) continue;
      if (this.collidesAt(x, z, 1.4)) continue;
      return p;
    }
    return new THREE.Vector3(0, 0, 6);
  }

  buildLights() {
    this.scene.add(new THREE.AmbientLight(this.theme.ambient, 1.1));
    const hemi = new THREE.HemisphereLight(this.theme.sky, 0x0a0810, 0.6);
    this.scene.add(hemi);
    const dir = new THREE.DirectionalLight(this.theme.light, 0.5);
    dir.position.set(15, 45, 10);
    this.scene.add(dir);
  }

  createRockTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const c = canvas.getContext('2d');
    c.fillStyle = '#c2c2ca';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * 256, y = Math.random() * 256;
      const v = Math.floor(Math.random() * 90 + 110);
      c.fillStyle = `rgba(${v},${v},${v + 8},0.55)`;
      c.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
    }
    c.strokeStyle = 'rgba(40,40,50,0.35)';
    c.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const y = Math.random() * 256;
      c.beginPath(); c.moveTo(0, y);
      c.bezierCurveTo(80, y + (Math.random() - 0.5) * 30, 170, y + (Math.random() - 0.5) * 30, 256, y);
      c.stroke();
    }
    c.strokeStyle = 'rgba(20,20,28,0.55)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      c.beginPath();
      let x = Math.random() * 256, y = Math.random() * 256;
      c.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        x += (Math.random() - 0.5) * 46;
        y += (Math.random() - 0.5) * 46;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  createFloorTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const c = canvas.getContext('2d');
    const base = new THREE.Color(this.theme.floor);
    const r0 = Math.round(base.r * 255), g0 = Math.round(base.g * 255), b0 = Math.round(base.b * 255);
    c.fillStyle = `rgb(${r0},${g0},${b0})`;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * 256, y = Math.random() * 256;
      const d = Math.floor(Math.random() * 30 - 15);
      c.fillStyle = `rgb(${Math.max(0, r0 + d)},${Math.max(0, g0 + d)},${Math.max(0, b0 + d + 4)})`;
      c.fillRect(x, y, 2 + Math.random() * 2, 2 + Math.random() * 2);
    }
    c.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * 256, y = Math.random() * 256;
      c.beginPath(); c.ellipse(x, y, 2 + Math.random() * 4, 1 + Math.random() * 3, Math.random() * 3, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = 'rgba(0,0,0,0.45)';
    c.lineWidth = 1.4;
    for (let i = 0; i < 14; i++) {
      c.beginPath();
      let x = Math.random() * 256, y = Math.random() * 256;
      c.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        x += (Math.random() - 0.5) * 54;
        y += (Math.random() - 0.5) * 54;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    const ac = new THREE.Color(this.theme.accent);
    c.fillStyle = `rgba(${Math.round(ac.r * 255)},${Math.round(ac.g * 255)},${Math.round(ac.b * 255)},0.16)`;
    for (let i = 0; i < 22; i++) {
      const x = Math.random() * 256, y = Math.random() * 256;
      c.fillRect(x, y, 14, 2);
      c.fillRect(x, y, 2, 14);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 12);
    return tex;
  }

  buildFloor() {
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1, 64),
      new THREE.MeshStandardMaterial({ map: this.createFloorTexture(), roughness: 0.96, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.scale.set(this.rx + 4, this.rz + 4, 1);
    floor.position.set(0, 0, this.centerZ);
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  makeRockGeometry(seed) {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const n = 1 + 0.22 * Math.sin(x * 5.1 + seed) + 0.16 * Math.sin(y * 6.7 + seed * 2.3) + 0.18 * Math.sin(z * 5.9 + seed * 3.7);
      pos.setXYZ(i, x * n, y * n, z * n);
    }
    geo.computeVertexNormals();
    return geo;
  }

  boundary(a, k = 1) {
    const wobble = 1 + 0.035 * Math.sin(a * 3 + this.level) + 0.025 * Math.cos(a * 5 + this.level * 2);
    return {
      x: Math.cos(a) * this.rx * k * wobble,
      z: this.centerZ + Math.sin(a) * this.rz * k * wobble,
    };
  }

  buildWalls() {
    let seed = 1337 + this.level * 97;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const rockGeos = [this.makeRockGeometry(1.3), this.makeRockGeometry(4.7), this.makeRockGeometry(8.1), this.makeRockGeometry(11.9)];
    const rockTex = this.createRockTexture();
    const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, color: this.theme.rock, roughness: 0.97, metalness: 0.03, flatShading: true });

    const N = 46;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      // ouverture au sud pour le portail de sortie
      const dSouth = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
      if (dSouth < 0.24) continue;
      const p = this.boundary(a);
      this.colliders.push({ minX: p.x - 2.4, maxX: p.x + 2.4, minZ: p.z - 2.4, maxZ: p.z + 2.4 });

      const sx = 2.7 + rand() * 1.3;
      const sy = 5.5 + rand() * 3.5;
      const m = new THREE.Mesh(rockGeos[i % rockGeos.length], rockMat);
      m.position.set(p.x + (rand() - 0.5) * 1.2, sy * 0.3, p.z + (rand() - 0.5) * 1.2);
      m.scale.set(sx, sy, sx);
      m.rotation.set((rand() - 0.5) * 0.4, rand() * Math.PI * 2, (rand() - 0.5) * 0.4);
      this.scene.add(m);

      if (i % 2 === 0) {
        const p2 = this.boundary(a, 1.18);
        const sy2 = 11 + rand() * 7;
        const m2 = new THREE.Mesh(rockGeos[(i + 1) % rockGeos.length], rockMat);
        m2.position.set(p2.x, sy2 * 0.32, p2.z);
        m2.scale.set(6 + rand() * 2.5, sy2, 6 + rand() * 2.5);
        m2.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.3);
        this.scene.add(m2);
      }
      if (i % 3 === 0) {
        const p3 = this.boundary(a, 1.5);
        const sy3 = 18 + rand() * 9;
        const m3 = new THREE.Mesh(rockGeos[(i + 2) % rockGeos.length], rockMat);
        m3.position.set(p3.x, sy3 * 0.3, p3.z);
        m3.scale.set(9 + rand() * 3, sy3, 9 + rand() * 3);
        m3.rotation.set(0, rand() * Math.PI * 2, 0);
        this.scene.add(m3);
      }
    }

    // Parois du couloir d'entrée (sud) et mur derrière le portail de sortie
    this.colliders.push({ minX: -9, maxX: 9, minZ: 37.4, maxZ: 41 });
    this.colliders.push({ minX: -9.5, maxX: -5.2, minZ: 27, maxZ: 41 });
    this.colliders.push({ minX: 5.2, maxX: 9.5, minZ: 27, maxZ: 41 });
  }

  buildProps() {
    const rockMat = new THREE.MeshStandardMaterial({ color: this.theme.rock, roughness: 0.95, metalness: 0.04, flatShading: true });

    // stalagmites et rochers intérieurs (avec collision) : jalonnent le chemin jusqu'au boss
    const spikes = [
      [-15, 10, 1.7, 6.2], [16, 4, 1.9, 7.4], [-17, -4, 1.5, 5.6], [18, -8, 1.8, 7.0],
      [-13, -20, 1.6, 6.4], [14, -24, 1.7, 6.8], [-19, -34, 1.9, 7.6], [20, -36, 1.8, 7.2],
      [-11, -46, 1.5, 6.0], [12, -48, 1.7, 6.6],
    ];
    for (const [x, z, w, h] of spikes) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 7), rockMat);
      cone.position.set(x, h / 2, z);
      cone.scale.set(w, h, w);
      cone.rotation.y = x * 0.7;
      this.scene.add(cone);
      this.colliders.push({ minX: x - 1.35, maxX: x + 1.35, minZ: z - 1.35, maxZ: z + 1.35 });
    }

    // cristaux lumineux
    const crystalMat = new THREE.MeshStandardMaterial({ color: this.theme.portal, emissive: this.theme.portal, emissiveIntensity: 1.3, roughness: 0.2, metalness: 0.3 });
    const crystals = [[-24, -22, 1.1], [24, -26, 1.2], [-24, 2, 0.9], [24, -2, 1.0], [-9, -64, 1.4], [10, -64, 1.3], [-22, -50, 1.0], [22, -52, 1.1]];
    for (const [cx, cz, s] of crystals) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), crystalMat);
      crystal.position.set(cx, 1.3 * s, cz);
      crystal.scale.set(s, s * 2.1, s);
      crystal.rotation.y = cx * 0.4;
      this.scene.add(crystal);
      this.colliders.push({ minX: cx - 1, maxX: cx + 1, minZ: cz - 1, maxZ: cz + 1 });
    }

    // brasiers (lumières) répartis sur le chemin
    const pedestalMat = new THREE.MeshStandardMaterial({ color: 0x2c2a36, roughness: 0.8, metalness: 0.2 });
    const orbMat = new THREE.MeshBasicMaterial({ color: this.theme.accent });
    const addBrazier = (x, z) => {
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 1.2, 8), pedestalMat);
      pedestal.position.set(x, 0.6, z);
      this.scene.add(pedestal);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), orbMat);
      orb.position.set(x, 1.55, z);
      this.scene.add(orb);
      this.orbs.push(orb);
      const light = new THREE.PointLight(this.theme.light, 55, 42, 1.6);
      light.position.set(x, 2.3, z);
      this.scene.add(light);
      this.torchLights.push(light);
      this.lightBase.push(46);
      this.colliders.push({ minX: x - 0.7, maxX: x + 0.7, minZ: z - 0.7, maxZ: z + 0.7 });
    };
    const braziers = [28, 72, 128, 232, 288, 332];
    for (const deg of braziers) {
      const a = (deg * Math.PI) / 180;
      const p = this.boundary(a, 0.84);
      addBrazier(p.x, p.z);
    }
    // deux brasiers encadrent l'arène du boss
    addBrazier(-11, -56);
    addBrazier(11, -56);

    // cercle de runes de l'arène du boss
    const runeMat = new THREE.MeshBasicMaterial({ color: this.theme.accent, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(7.0, 7.55, 64), runeMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(this.bossPosition.x, 0.06, this.bossPosition.z);
    this.scene.add(ring);
    this.bossRingMat = runeMat;
    const inner = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.25, 40), runeMat);
    inner.rotation.x = -Math.PI / 2;
    inner.position.set(this.bossPosition.x, 0.065, this.bossPosition.z);
    this.scene.add(inner);

    // deux grands cristaux qui encadrent le boss
    for (const sx of [-8, 8]) {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), crystalMat);
      c.position.set(sx, 2.6, -63.5);
      c.scale.set(1.7, 4.2, 1.7);
      this.scene.add(c);
      this.colliders.push({ minX: sx - 1.3, maxX: sx + 1.3, minZ: -64.8, maxZ: -62.2 });
    }
  }

  buildExitPortal() {
    const group = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0a0a14, metalness: 0.7, roughness: 0.3, emissive: this.theme.portal, emissiveIntensity: 0.35 });
    const pillarGeo = new THREE.BoxGeometry(1.4, 8.4, 1.4);
    const left = new THREE.Mesh(pillarGeo, frameMat); left.position.set(-3.3, 4.2, 0);
    const right = new THREE.Mesh(pillarGeo, frameMat); right.position.set(3.3, 4.2, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(8.0, 1.4, 1.4), frameMat); top.position.set(0, 9.0, 0);
    group.add(left, right, top);

    const portalMat = new THREE.MeshBasicMaterial({ color: this.theme.portal, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 8.0), portalMat);
    portal.position.set(0, 4.3, 0);
    group.add(portal);
    this.portalMat = portalMat;

    const torus = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.15, 8, 32), new THREE.MeshBasicMaterial({ color: this.theme.accent }));
    torus.position.set(0, 4.3, 0);
    group.add(torus);
    this.torus = torus;

    const light = new THREE.PointLight(this.theme.portal, 28, 30, 1.6);
    light.position.set(0, 4.3, 1.2);
    group.add(light);

    group.position.set(0, 0, this.exitZ);
    this.scene.add(group);
    this.exitPosition = new THREE.Vector3(0, 0, this.exitZ - 1.2);
    this.spawnPosition = new THREE.Vector3(0, 0, 20);
    this.gates.push({ position: this.exitPosition.clone(), radius: 3.0 });
  }

  update(dt) {
    this.time += dt;
    if (this.portalMat) {
      this.portalMat.opacity = 0.5 + Math.sin(performance.now() * 0.003) * 0.15;
    }
    if (this.torus) {
      this.torus.rotation.z += dt * 1.2;
    }
    if (this.bossRingMat) {
      this.bossRingMat.opacity = 0.4 + Math.sin(this.time * 2.4) * 0.18;
    }
    for (let i = 0; i < this.orbs.length; i++) {
      const s = 1 + Math.sin(this.time * 9 + i * 1.7) * 0.18;
      this.orbs[i].scale.setScalar(s);
    }
    for (let i = 0; i < this.torchLights.length; i++) {
      this.torchLights[i].intensity = this.lightBase[i] + Math.sin(this.time * 8 + i * 2.1) * 8;
    }
  }

  dispose() {
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    while (this.scene.children.length) this.scene.remove(this.scene.children[0]);
  }
}
