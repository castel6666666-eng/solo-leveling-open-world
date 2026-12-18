import * as THREE from 'three';
import { cloneModel } from './ModelLoader.js';

const SHADOW_COLOR = new THREE.Color(0x1b0a33);

// Allié invoqué par le Monarque des Ombres : attaque les ennemis proches
// pendant une durée limitée, puis disparaît.
export class ShadowAlly {
  constructor(scene, world, position, template, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.duration = opts.duration ?? 20;
    this.life = this.duration;
    this.atk = opts.atk ?? 8;
    this.speed = opts.speed ?? 4.8;
    this.range = 2.2;
    this.attackTimer = 0;
    this.scale = opts.scale ?? 1;
    this.target = null;
    this.dead = false;
    this._actions = {};
    this._currentAction = null;
    this.mesh = this._build(template);
    this.mesh.position.set(position.x, position.y, position.z);
    this.mesh.scale.setScalar(this.scale);
    scene.add(this.mesh);
  }

  _build(template) {
    let mesh;
    if (template && template.userData && template.userData.animations && template.userData.animations.length) {
      mesh = cloneModel(template);
      // Teinte d'ombre : couleurs très sombres + lueur violette.
      mesh.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((mat) => {
          if (mat.color) mat.color.multiplyScalar(0.2).lerp(SHADOW_COLOR, 0.5);
          if (mat.emissive) { mat.emissive.set(0x4c1d95); mat.emissiveIntensity = 0.45; }
          mat.needsUpdate = true;
        });
      });
      this._mixer = new THREE.AnimationMixer(mesh);
      for (const clip of mesh.userData.animations) {
        this._actions[clip.name.toLowerCase()] = this._mixer.clipAction(clip);
      }
      this.feetOffset = (mesh.userData && mesh.userData.feetOffset) || 0;
    } else {
      mesh = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.35, 0.9, 6, 10),
        new THREE.MeshStandardMaterial({ color: 0x1b0a33, emissive: 0x4c1d95, emissiveIntensity: 0.45, roughness: 0.5 })
      );
      body.position.y = 1.0;
      mesh.add(body);
      this.feetOffset = 0;
    }
    // Halo violet au sol pour distinguer l'ombre d'un ennemi.
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 24),
      new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    mesh.add(ring);
    return mesh;
  }

  play(name) {
    if (!this._mixer) return;
    const a = this._actions[name];
    if (!a || a === this._currentAction) return;
    if (this._currentAction) this._currentAction.fadeOut(0.12);
    a.reset().fadeIn(0.12).play();
    this._currentAction = a;
  }

  update(dt, enemies, game) {
    if (this.dead) return;
    this.life -= dt;
    if (this.life <= 0) { this.remove(); return; }

    const pos = this.mesh.position;
    // Cible : l'ennemi vivant le plus proche.
    if (!this.target || !this.target.alive) {
      this.target = null;
      let best = 26;
      for (const e of enemies) {
        if (!e.alive) continue;
        const d = e.mesh.position.distanceTo(pos);
        if (d < best) { best = d; this.target = e; }
      }
    }

    let moving = false;
    if (this.target) {
      const tp = this.target.mesh.position;
      const dx = tp.x - pos.x, dz = tp.z - pos.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      this.mesh.rotation.y = Math.atan2(dx, dz);
      if (dist > this.range + 0.6) {
        const sp = this.speed * (dist > 8 ? 1.5 : 1);
        pos.x += (dx / dist) * sp * dt;
        pos.z += (dz / dist) * sp * dt;
        moving = true;
      } else {
        this.attackTimer -= dt;
        if (this.attackTimer <= 0) {
          this.attackTimer = 0.95;
          game.damageEnemy(this.target, this.atk, { canCrit: false, knockForce: 2.5, stagger: 0.1, byAlly: true });
        }
      }
    } else {
      // Aucun ennemi : suit le joueur.
      const pp = game.player.position;
      const dx = pp.x - pos.x, dz = pp.z - pos.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist > 5) {
        pos.x += (dx / dist) * this.speed * dt;
        pos.z += (dz / dist) * this.speed * dt;
        this.mesh.rotation.y = Math.atan2(dx, dz);
        moving = true;
      }
    }

    if (this.world && typeof this.world.heightAt === 'function') {
      pos.y = this.world.heightAt(pos.x, pos.z) + this.feetOffset;
    }

    if (this._mixer) {
      let desired = 'idle';
      if (moving) desired = this._actions['run'] ? 'run' : (this._actions['walk'] ? 'walk' : 'idle');
      else if (!this._actions['idle']) desired = this._actions['walk'] ? 'walk' : (Object.keys(this._actions)[0] || 'idle');
      this.play(desired);
      if (this._currentAction) this._currentAction.timeScale = (desired === 'walk' && !moving) ? 0.25 : 1;
      this._mixer.update(dt);
    }

    // Disparition progressive sur les deux dernières secondes.
    if (this.life < 2) {
      this.mesh.scale.setScalar(Math.max(0.01, this.scale * (this.life / 2)));
    }
  }

  remove() {
    if (this.dead) return;
    this.dead = true;
    if (this.mesh.parent) this.mesh.parent.remove(this.mesh);
    if (this._mixer) { this._mixer.stopAllAction(); this._mixer = null; }
  }
}
