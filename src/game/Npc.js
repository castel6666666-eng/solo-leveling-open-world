import * as THREE from 'three';
import { cloneModel, boneSocket } from './ModelLoader.js';

// PNJ de ville : donneurs de quêtes (Séoul), marchand et téléporteur entre villes.
// Les définitions sont dans src/domain/definitions/cities.js.

// Style des PNJ selon le thème de la ville.
const THEME_STYLE = {
  modern: { accent: 0x38bdf8, label: 'rgba(56,189,248,0.62)', awning: 0x0ea5e9, trim: 0xe0f2fe, wood: 0x6b4a2e, stone: 0x4a4e59 },
  volcano: { accent: 0xff8a3a, label: 'rgba(255,138,58,0.62)', awning: 0xd97706, trim: 0xfef3c7, wood: 0x5c4128, stone: 0x4a3a30 },
  demon: { accent: 0xb44cff, label: 'rgba(180,76,255,0.62)', awning: 0x6b21a8, trim: 0xf472b6, wood: 0x2a1c30, stone: 0x241a2e },
};

function makeLabelSprite(text, border = 'rgba(168,85,247,0.55)') {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 96;
  const c = canvas.getContext('2d');
  c.fillStyle = 'rgba(5,8,20,0.72)';
  c.beginPath();
  c.roundRect(8, 14, 496, 68, 16);
  c.fill();
  c.strokeStyle = border;
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = '#f1f5f9';
  c.font = 'bold 40px "Segoe UI", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 256, 50);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.4, 0.64, 1);
  return sprite;
}

export class Npc {
  constructor(scene, world, def, models = {}) {
    this.scene = scene;
    this.world = world;
    this.theme = (world && world.theme) || 'modern';
    this.style = THEME_STYLE[this.theme] || THEME_STYLE.modern;
    this.floaters = [];
    this.def = def;
    this.id = def.id;
    this.kind = def.kind;
    this.name = def.name;
    this.interactRadius = 4.5;
    this.state = 'none';
    this.position = new THREE.Vector3(def.x, world.heightAt(def.x, def.z), def.z);
    this.feetOffset = 0;
    this.mesh = this.buildMesh(models);
    this.mesh.position.set(def.x, this.position.y + this.feetOffset, def.z);
    this.mesh.rotation.y = def.yaw || 0;
    scene.add(this.mesh);

    // Marqueur au-dessus de la tête
    this.marker = new THREE.Group();
    this.markerMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    if (this.kind === 'quest') {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.18), this.markerMat);
      bar.position.y = 0.38;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), this.markerMat);
      dot.position.y = -0.12;
      this.marker.add(bar, dot);
    } else {
      const coin = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 8, 20), this.markerMat);
      this.marker.add(coin);
    }
    this.marker.position.set(def.x, this.position.y + 2.7, def.z);
    scene.add(this.marker);

    // Étiquette de nom
    this.label = makeLabelSprite(this.name, this.style.label);
    this.label.position.set(def.x, this.position.y + 2.2, def.z);
    scene.add(this.label);

    // Anneau au sol
    const ringColor = this.kind === 'quest' ? 0xfacc15 : (this.kind === 'warp' ? 0x818cf8 : 0xfbbf24);
    this.ringMat = new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.2, 28), this.ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(def.x, this.position.y + 0.09, def.z);
    scene.add(ring);
    this.ring = ring;

    // Décor propre au rôle et à la ville (étal de marchand, autel de téléportation).
    if (this.kind === 'merchant') this.buildMarketStall(world);
    else if (this.kind === 'warp') this.buildWarpShrine(world);

    this.phase = Math.random() * Math.PI * 2;
    this.homePos = this.position.clone();
    this.patrolAngle = Math.random() * Math.PI * 2;
    this.patrolRadius = this.kind === 'quest' ? 1.8 : 0.8;
    this.patrolSpeed = 0.35 + Math.random() * 0.15;
    if (this.kind === 'merchant') this.setState('merchant');
    else if (this.kind === 'warp') this.setState('warp');
  }

  buildMesh(models) {
    // Modèle GLB animé si disponible (préféré)
    if (models.hero && models.hero.userData && models.hero.userData.animations && models.hero.userData.animations.length) {
      const m = cloneModel(models.hero);
      const tint = new THREE.Color(this.def.tint || 0xffffff).lerp(new THREE.Color(this.style.accent), 0.3);
      m.traverse((o) => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((mat) => {
            if (mat.color) {
              // Garde une base sombre "chasseur" puis applique la teinte du PNJ.
              mat.color.multiplyScalar(0.45).lerp(tint, 0.35);
            }
            if (mat.emissive) { mat.emissive.copy(tint).multiplyScalar(0.08); mat.emissiveIntensity = 0.4; }
            mat.needsUpdate = true;
          });
        }
      });
      this.feetOffset = (m.userData && m.userData.feetOffset) ? m.userData.feetOffset : 0;
      this.addRoleDetails(m);
      this._mixer = new THREE.AnimationMixer(m);
      const idle = m.userData.animations.find((c) => /idle/i.test(c.name)) || m.userData.animations[0];
      if (idle) this._mixer.clipAction(idle).play();
      return m;
    }
    this._mixer = null;
    // Personnage stylisé animé (remplace les modèles statiques/blocky)
    const group = new THREE.Group();
    const tint = new THREE.Color(this.def.tint || 0x9fb4ff);
    const coat = new THREE.MeshStandardMaterial({ color: tint.clone().multiplyScalar(0.35), roughness: 0.6, metalness: 0.12 });
    const coat2 = new THREE.MeshStandardMaterial({ color: tint.clone().multiplyScalar(0.5), roughness: 0.6, metalness: 0.1 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xf2c9a5, roughness: 0.65 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.85 });
    const accent = new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.6, roughness: 0.3 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.28), coat);
    torso.position.y = 1.12; torso.castShadow = true; group.add(torso);
    const hips = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.26), coat2);
    hips.position.y = 0.72; group.add(hips);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 14), skin);
    head.position.y = 1.78; head.castShadow = true; group.add(head);
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hair);
    hairTop.position.y = 1.8; group.add(hairTop);
    const eyeGeo = new THREE.SphereGeometry(0.024, 8, 8);
    const eyeL = new THREE.Mesh(eyeGeo, accent); eyeL.position.set(-0.065, 1.78, 0.2); group.add(eyeL);
    const eyeR = new THREE.Mesh(eyeGeo, accent.clone()); eyeR.position.set(0.065, 1.78, 0.2); group.add(eyeR);

    const makeLimb = (w, h, d, mat, x, y, z) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.y = -h / 2;
      mesh.castShadow = true;
      pivot.add(mesh);
      group.add(pivot);
      return { pivot, mesh };
    };
    this._limbs = {
      armL: makeLimb(0.15, 0.6, 0.15, coat2, -0.34, 1.4, 0),
      armR: makeLimb(0.15, 0.6, 0.15, coat2, 0.34, 1.4, 0),
      legL: makeLimb(0.17, 0.7, 0.17, coat, -0.12, 0.6, 0),
      legR: makeLimb(0.17, 0.7, 0.17, coat, 0.12, 0.6, 0),
      head,
      torso,
    };
    // badge/accessoire selon rôle
    if (this.kind === 'merchant') {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.12), new THREE.MeshStandardMaterial({ color: 0xb7791f, roughness: 0.8 }));
      bag.position.set(0.28, 0.85, 0.12); group.add(bag);
    } else {
      const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.34), new THREE.MeshStandardMaterial({ color: 0x2d3348, roughness: 0.5, metalness: 0.2 }));
      shoulder.position.set(0, 1.46, 0); group.add(shoulder);
    }
    return group;
  }

  // Accessoires portés par le PNJ selon son rôle (et la couleur de la ville).
  addRoleDetails(m) {
    const accent = new THREE.Color(this.style.accent);
    const accentMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.1, roughness: 0.35, metalness: 0.2 });
    const accentSoft = new THREE.MeshStandardMaterial({ color: accent.clone().multiplyScalar(0.7), emissive: accent, emissiveIntensity: 0.55, roughness: 0.5 });
    const leather = new THREE.MeshStandardMaterial({ color: this.theme === 'demon' ? 0x1e1428 : 0x4a3320, roughness: 0.82, metalness: 0.08 });
    const metal = new THREE.MeshStandardMaterial({ color: this.theme === 'demon' ? 0x2a2038 : 0x3a4254, roughness: 0.4, metalness: 0.6 });
    const chest = boneSocket(m, 'Chest');
    const hips = boneSocket(m, 'Hips');
    if (this.kind === 'merchant') {
      // sacoche dans le dos et sangle en travers de la poitrine
      if (hips) {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.16), leather);
        bag.position.set(0, 0.02, -0.2); bag.castShadow = true; hips.add(bag);
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.18), new THREE.MeshStandardMaterial({ color: 0x2a1c10, roughness: 0.8 }));
        flap.position.set(0, 0.12, -0.2); hips.add(flap);
        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), accentMat);
        buckle.position.set(0, 0.1, -0.3); hips.add(buckle);
      }
      if (chest) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 0.02), leather);
        strap.position.set(0, 0.08, 0.145); strap.rotation.z = 0.6; chest.add(strap);
      }
    } else if (this.kind === 'warp') {
      // pendentif lumineux de téléporteur
      if (chest) {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), accentMat);
        gem.position.set(0, 0.22, 0.17); chest.add(gem);
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 16), metal);
        collar.position.set(0, 0.34, 0.02); collar.rotation.x = Math.PI / 2; chest.add(collar);
      }
    } else {
      // chasseur : écharpe d'écharpe officielle et insigne
      if (chest) {
        const sash = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.6, 0.022), accentSoft);
        sash.position.set(0, 0.06, 0.15); sash.rotation.z = 0.62; sash.castShadow = true; chest.add(sash);
        const badge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.075, 0.025), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.6 }));
        badge.position.set(0.12, 0.2, 0.135); chest.add(badge);
      }
      for (const bone of ['UpperArm_L', 'UpperArm_R']) {
        const arm = boneSocket(m, bone);
        if (!arm) continue;
        const pad = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), metal);
        pad.scale.set(1.1, 0.75, 1.1); pad.position.set(0, 0.02, 0); pad.castShadow = true; arm.add(pad);
      }
    }
  }

  // Étal de marchand, aux couleurs de la ville.
  buildMarketStall(world) {
    const st = this.style;
    const yaw = this.def.yaw || 0;
    const sx = this.def.x + Math.cos(yaw) * 3.0;
    const sz = this.def.z - Math.sin(yaw) * 3.0;
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: st.wood, roughness: 0.85, metalness: 0.05 });
    const woodDark = new THREE.MeshStandardMaterial({ color: new THREE.Color(st.wood).multiplyScalar(0.65), roughness: 0.9 });
    const cloth = new THREE.MeshStandardMaterial({ color: st.awning, roughness: 0.8, emissive: st.awning, emissiveIntensity: this.theme === 'demon' ? 0.35 : 0.08 });
    const trimMat = new THREE.MeshStandardMaterial({ color: st.trim, roughness: 0.8 });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.95, 0.9), wood);
    counter.position.y = 0.5; counter.castShadow = true; counter.receiveShadow = true; g.add(counter);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 1.05), woodDark);
    top.position.y = 1.0; g.add(top);
    for (const [px, pz] of [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.1, 0.1), woodDark);
      post.position.set(px, 1.05, pz); post.castShadow = true; g.add(post);
    }
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.07, 1.5), cloth);
    awning.position.set(0, 2.25, 0); awning.rotation.x = 0.16; awning.castShadow = true; g.add(awning);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.075, 0.3), trimMat);
    stripe.position.set(0, 2.13, 0.74); stripe.rotation.x = 0.16; g.add(stripe);
    // marchandises : caisse et fioles lumineuses
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.45), woodDark);
    crate.position.set(-0.75, 1.24, 0); crate.castShadow = true; g.add(crate);
    const bottleCols = [[0xef4444, 0xb91c1c], [0x38bdf8, 0x0284c7], [0x22c55e, 0x15803d], [0xa855f7, 0x7e22ce]];
    bottleCols.forEach(([c, e], i) => {
      const mat = new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: 1.1, roughness: 0.25 });
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.2, 8), mat);
      b.position.set(0.15 + i * 0.22, 1.14, 0.12); g.add(b);
      const n = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.07, 8), woodDark);
      n.position.set(0.15 + i * 0.22, 1.27, 0.12); g.add(n);
    });
    // lanterne suspendue
    const lampMat = new THREE.MeshBasicMaterial({ color: st.accent });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), lampMat);
    lamp.position.set(0.95, 1.95, 0.55); g.add(lamp);
    const ll = new THREE.PointLight(st.accent, 4, 14);
    ll.position.copy(lamp.position); g.add(ll);
    g.position.set(sx, world.heightAt(sx, sz), sz);
    g.rotation.y = yaw + Math.PI;
    this.scene.add(g);
    this.stall = g;
    this.floaters.push({ mesh: lamp, baseY: 1.95, amp: 0.03, phase: this.id.length });
    world.colliders.push({ minX: sx - 1.4, maxX: sx + 1.4, minZ: sz - 1.4, maxZ: sz + 1.4 });
  }

  // Autel de téléportation : deux piliers à runes et un cristal flottant.
  buildWarpShrine(world) {
    const accent = this.style.accent;
    const yaw = this.def.yaw || 0;
    const stone = new THREE.MeshStandardMaterial({ color: this.style.stone, roughness: 0.85, metalness: 0.1 });
    const runeMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.6, roughness: 0.3 });
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.8, 0.42), stone);
      p.position.set(s * 1.7, 1.4, 0); p.castShadow = true; g.add(p);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 4), stone);
      cap.position.set(s * 1.7, 3.1, 0); cap.rotation.y = Math.PI / 4; g.add(cap);
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.0, 0.44), runeMat);
      rune.position.set(s * 1.7, 1.4, 0); g.add(rune);
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), runeMat);
      tip.position.set(s * 1.7, 3.0, 0); g.add(tip);
      const wx = this.def.x + Math.cos(yaw) * s * 1.7;
      const wz = this.def.z - Math.sin(yaw) * s * 1.7;
      world.colliders.push({ minX: wx - 0.35, maxX: wx + 0.35, minZ: wz - 0.35, maxZ: wz + 0.35 });
    }
    // grand cercle au sol
    const floorRing = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.1, 40), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.07;
    g.add(floorRing);
    g.position.set(this.def.x, this.position.y, this.def.z);
    g.rotation.y = this.def.yaw || 0;
    this.scene.add(g);
    this.shrine = g;
    // cristal flottant devant le PNJ
    const cx = this.def.x + Math.sin(yaw) * 1.15;
    const cz = this.def.z + Math.cos(yaw) * 1.15;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), runeMat);
    crystal.scale.set(1, 1.7, 1);
    crystal.position.set(cx, 2.0, cz);
    this.scene.add(crystal);
    const light = new THREE.PointLight(accent, 5, 16);
    light.position.set(cx, 2.0, cz);
    this.scene.add(light);
    this.floaters.push({ mesh: crystal, baseY: 2.0, amp: 0.18, phase: 0.7, spin: 1.2, light });
  }

  // state : 'available' (quête à prendre), 'active' (en cours), 'ready' (récompense à réclamer), 'none', 'merchant'
  setState(state) {
    if (this.state === state) return;
    this.state = state;
    const colors = {
      available: 0xfacc15,
      active: 0x38bdf8,
      ready: 0x22c55e,
      merchant: 0xfbbf24,
      warp: 0x818cf8,
    };
    const hex = colors[state];
    if (hex === undefined) {
      this.marker.visible = false;
      this.ringMat.opacity = 0.14;
      return;
    }
    this.marker.visible = true;
    this.ringMat.opacity = 0.6;
    this.markerMat.color.setHex(hex);
    this.ringMat.color.setHex(hex);
    if (this.label && this.label.material) {
      const c = new THREE.Color(hex);
      this.label.material.color.setRGB(1, 1, 1);
      this.ringMat.color.setHex(hex);
      void c;
    }
  }

  setMarkerColor(hex) {
    if (hex === null || hex === undefined) { this.setState('none'); return; }
    if (hex === 0xfacc15) this.setState('available');
    else if (hex === 0x38bdf8) this.setState('active');
    else if (hex === 0x22c55e) this.setState('ready');
    else { this.state = ''; this.marker.visible = true; this.ringMat.opacity = 0.6; this.markerMat.color.setHex(hex); this.ringMat.color.setHex(hex); }
  }

  update(dt, time) {
    this.marker.position.y = this.position.y + 2.7 + Math.sin(time * 2 + this.phase) * 0.12;
    this.marker.rotation.y += dt * 1.5;
    // respiration / animation idle
    if (this.mesh) {
      if (this._limbs) {
        const b = Math.sin(time * 2 + this.phase);
        this.mesh.position.y = this.position.y + b * 0.015;
        this._limbs.armL.pivot.rotation.x = b * 0.04;
        this._limbs.armR.pivot.rotation.x = -b * 0.04;
        this._limbs.armL.pivot.rotation.z = 0.1;
        this._limbs.armR.pivot.rotation.z = -0.1;
        this._limbs.head.position.y = 1.78 + Math.sin(time * 2.2 + this.phase) * 0.01;
        this.mesh.rotation.z = 0;
      } else {
        this.mesh.rotation.z = Math.sin(time * 1.6 + this.phase) * 0.04;
        this.mesh.position.y = this.position.y + Math.sin(time * 2 + this.phase) * 0.02;
      }
    }
    if (this.floaters.length) {
      for (const f of this.floaters) {
        f.mesh.position.y = f.baseY + Math.sin(time * 1.8 + f.phase) * f.amp;
        if (f.spin) f.mesh.rotation.y += dt * f.spin;
        if (f.light) f.light.position.y = f.mesh.position.y;
      }
    }
    if (this._mixer) this._mixer.update(dt);
  }
}
