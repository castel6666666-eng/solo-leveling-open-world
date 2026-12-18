import * as THREE from 'three';
import { cloneModel } from './ModelLoader.js';

// PNJ de la ville : 4 donneurs de quêtes (histoire) + 1 marchand.
// Les positions sont dans la place centrale (autour du point d'apparition).
export const NPC_DEFS = [
  { id: 'guild', kind: 'quest', name: 'Go Gun-Hee (Président)', x: 0, z: -13, yaw: 0, tint: 0x9fb4ff },
  { id: 'scout', kind: 'quest', name: 'Cha Hae-In (Chasseuse S)', x: -10, z: -8, yaw: 0.9, tint: 0xffd0a0 },
  { id: 'smith', kind: 'quest', name: 'Baek Yoon-Ho (Chef de guilde)', x: 10, z: -8, yaw: -0.9, tint: 0xffa07a },
  { id: 'veteran', kind: 'quest', name: 'Woo Jin-Chul (Enquêteur)', x: -15, z: 2, yaw: 1.7, tint: 0xb8ffcf },
  { id: 'merchant', kind: 'merchant', name: 'Yoo Jin-Ho (Marchand)', x: 7, z: 4, yaw: Math.PI + 0.6, tint: 0x9dffb0 },
];

function makeLabelSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 96;
  const c = canvas.getContext('2d');
  c.fillStyle = 'rgba(5,8,20,0.72)';
  c.beginPath();
  c.roundRect(8, 14, 496, 68, 16);
  c.fill();
  c.strokeStyle = 'rgba(168,85,247,0.55)';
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
    this.label = makeLabelSprite(this.name);
    this.label.position.set(def.x, this.position.y + 2.2, def.z);
    scene.add(this.label);

    // Anneau au sol
    const ringColor = this.kind === 'quest' ? 0xfacc15 : 0xfbbf24;
    this.ringMat = new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.2, 28), this.ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(def.x, this.position.y + 0.09, def.z);
    scene.add(ring);
    this.ring = ring;

    this.phase = Math.random() * Math.PI * 2;
    if (this.kind === 'merchant') this.setState('merchant');
  }

  buildMesh(models) {
    // Modèle GLB animé si disponible (préféré)
    if (models.hero && models.hero.userData && models.hero.userData.animations && models.hero.userData.animations.length) {
      const m = cloneModel(models.hero);
      const tint = new THREE.Color(this.def.tint || 0xffffff);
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

  // state : 'available' (quête à prendre), 'active' (en cours), 'ready' (récompense à réclamer), 'none', 'merchant'
  setState(state) {
    if (this.state === state) return;
    this.state = state;
    const colors = {
      available: 0xfacc15,
      active: 0x38bdf8,
      ready: 0x22c55e,
      merchant: 0xfbbf24,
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
    if (this._mixer) this._mixer.update(dt);
  }
}
