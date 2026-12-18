import * as THREE from 'three';
import { cloneModel } from './ModelLoader.js';
import { rollLoot } from './Inventory.js';
import { ENEMY_DEFS, ENEMY_TEMPLATES } from '../domain/definitions/enemies.js';

export const ENEMY_NAMES = {
  goblin: 'Démon',
  goblin2: 'Brute des marais',
  boss: 'Boss de la faille',
  ghost: 'Spectre',
  wolf: "Loup d'ombre",
  mage: 'Mage noir',
  shadow: 'Ombre',
  pirate: 'Pirate fantôme',
  astronaut: 'Astronaute perdu',
  robot: 'Robot garde',
  zombie: 'Zombie',
  princess: 'Princesse magique',
};

export class Enemy {
  constructor(scene, world, position, kind = 'shadow', models = {}, level = 1) {
    this.scene = scene; this.world = world; this.kind = kind;
    this.name = ENEMY_NAMES[kind] || 'Monstre';
    this.models = models;
    this.alive = true;
    this.specialCooldown = 0;
    this.phase = 1;
    this.pendingStrike = false;
    this.windup = 0;
    this.windupTotal = 0;
    this.stagger = 0;
    this.knock = new THREE.Vector3();

    // Statistiques centralisées dans le domaine (valeurs identiques à l'ancien code).
    const def = ENEMY_DEFS[kind] || ENEMY_DEFS.shadow;
    this.stats = {
      hp: def.hp, maxHp: def.hp, atk: def.atk, speed: def.speed,
      aggroRange: def.aggroRange, attackRange: def.attackRange,
      attackCooldown: def.attackCooldown,
    };
    this.windupTime = def.windupTime;
    this.xpReward = def.xpReward;
    this.scale = def.scale;
    this.goldReward = def.goldReward;
    this.template = (ENEMY_TEMPLATES[kind] || ENEMY_TEMPLATES.shadow)
      .map((key) => models[key]).find(Boolean);
    if (def.isBoss) {
      this.isBoss = true;
      const bossNames = ['Igris le chevalier rouge', 'Beru le roi des fourmis', 'Tusk le mage noir', 'Le monarque des ombres'];
      this.name = bossNames[Math.min(bossNames.length - 1, Math.floor((level - 1) / 2))];
    }

    // Difficulté du donjon : plus le niveau est élevé, plus les monstres sont forts
    const m = Math.max(0, level - 1);
    this.dungeonLevel = level;
    this.stats.hp = Math.round(this.stats.hp * (1 + 0.45 * m) * 2); // HP doublés
    this.stats.maxHp = this.stats.hp;
    this.stats.atk = Math.round(this.stats.atk * (1 + 0.3 * m));
    this.baseAtk = this.stats.atk;
    this.baseSpeed = this.stats.speed;
    this.xpReward = Math.round(this.xpReward * (1 + 0.35 * m));
    this.goldReward = Math.round(this.goldReward * (1 + 0.25 * m));
    if (this.isBoss) {
      this.scale *= 1 + Math.min(m, 8) * 0.05;
      // Boss plus dur (meilleur combat + meilleur loot)
      this.stats.hp = Math.round(this.stats.hp * 1.45);
      this.stats.maxHp = this.stats.hp;
      this.stats.atk = Math.round(this.stats.atk * 1.2);
      this.baseAtk = this.stats.atk;
      this.goldReward = Math.round(this.goldReward * 1.6);
      this.xpReward = Math.round(this.xpReward * 1.3);
    }

    // Butin : équipement selon le niveau du donjon et la rareté, ou potion.
    // Le boss donne toujours un équipement de rareté élevée.
    this.loot = null;
    if (kind === 'boss') {
      this.loot = rollLoot('boss', level + 1);
    } else {
      const r = Math.random();
      // Moins de loot (plus rare)
      if (r < 0.18) this.loot = rollLoot(kind, level);
      else if (r < 0.28) this.loot = { id: Math.random() < 0.7 ? 'potion_hp' : 'potion_mp', count: 1 };
    }

    this.mesh = this.buildMesh(kind);
    if (this.mesh.userData && this.mesh.userData.animations && this.mesh.userData.animations.length) {
      this._mixer = new THREE.AnimationMixer(this.mesh);
      this._actions = {};
      for (const clip of this.mesh.userData.animations) {
        this._actions[clip.name.toLowerCase()] = this._mixer.clipAction(clip);
      }
    } else {
      this._mixer = null; this._actions = {};
    }
    this.feetOffset = (this.mesh.userData && this.mesh.userData.feetOffset) ? this.mesh.userData.feetOffset : 0;
    this.mesh.position.copy(position);
    this.mesh.position.y = world.heightAt(position.x, position.z) + this.feetOffset;
    this.mesh.scale.setScalar(this.scale);
    // Teinte distinctive par boss (anime)
    if (this.isBoss) {
      const tints = [0xff4444, 0x9b59b6, 0x2ecc71, 0xf1c40f];
      const tint = new THREE.Color(tints[Math.min(tints.length - 1, Math.floor((level - 1) / 2))]);
      this.mesh.traverse((o) => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => { if (m.color) m.color.multiply(tint); if (m.emissive) { m.emissive.copy(tint).multiplyScalar(0.12); m.emissiveIntensity = 0.6; } });
        }
      });
    }
    scene.add(this.mesh);

    this.baseScaleY = this.mesh.scale.y;
    this.mesh.traverse((o) => {
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((mat) => {
          if (mat.emissive) {
            mat.userData = mat.userData || {};
            mat.userData.origEmissive = mat.emissive.clone();
            mat.userData.origEmissiveIntensity = mat.emissiveIntensity;
          }
        });
      }
    });

    this.velocity = new THREE.Vector3();
    this.home = position.clone();
    this.state = 'roam';
    this.roamTarget = position.clone();
    this.pickRoamTarget();
    this.attackTimer = 0;
    this.hitFlash = 0;
    this.walkPhase = 0;
    this.wakeAnnounced = false;
    this.spawn = position.clone();
    this.leashRange = this.isBoss ? 30 : 18;
    this.socialRange = this.isBoss ? 0 : 8;
    this.evading = false;
    this._aggro = false;
  }

  buildMesh(kind) {
    if (this.template) return cloneModel(this.template);
    const group = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1028, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.5, 6, 12), dark);
    body.position.y = 1.4; body.castShadow = true;
    group.add(body);
    return group;
  }

  pickRoamTarget() {
    const r = this.isBoss ? 5 : 12;
    const bx = this.home ? this.home.x : this.mesh.position.x;
    const bz = this.home ? this.home.z : this.mesh.position.z;
    for (let i = 0; i < 6; i++) {
      const tx = bx + (Math.random() - 0.5) * r * 2;
      const tz = bz + (Math.random() - 0.5) * r * 2;
      if (this.collides(tx, tz, 0.7)) continue;
      this.roamTarget.set(tx, 0, tz);
      this.roamTarget.y = this.world.heightAt(tx, tz);
      return;
    }
    this.roamTarget.set(bx, 0, bz);
  }

  playAction(name) {
    if (!this._mixer || !this._actions) return;
    const action = this._actions[name];
    if (!action || action === this._currentAction) return;
    if (this._currentAction) this._currentAction.fadeOut(0.12);
    action.reset().fadeIn(0.12).play();
    this._currentAction = action;
  }

  update(dt, playerPos) {
    if (!this.alive) return;
    const pos = this.mesh.position;
    const distToPlayer = pos.distanceTo(playerPos);

    if (this.stagger > 0) this.stagger = Math.max(0, this.stagger - dt);

    // Boss : ne s'éveille que lorsque le joueur entre dans l'arène
        const distFromSpawn = this.spawn ? pos.distanceTo(this.spawn) : 0;
    // Rappelz-like: leash / retour au spawn si trop loin ou joueur hors zone
    if (!this.isBoss && this._aggro && distFromSpawn > this.leashRange) {
      this.evading = true;
      this.state = 'return';
      this.pendingStrike = false;
      this.windup = 0;
    }
    if (this.evading || this.state === 'return') {
      this.state = 'return';
      if (distFromSpawn < 1.5) {
        this.evading = false;
        this._aggro = false;
        this.state = 'roam';
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + this.stats.maxHp * 0.25);
        this.pickRoamTarget();
      }
    } else {
      // Boss : ne s'éveille que lorsque le joueur entre dans l'arène
      if (this.isBoss && this.state === 'roam' && distToPlayer < this.stats.aggroRange) {
        this.state = 'chase';
        this._aggro = true;
        this.wakeAnnounced = true;
      } else if (distToPlayer < this.stats.aggroRange) { this.state = 'chase'; this._aggro = true; }
      else if (this.state === 'chase' && distToPlayer > this.stats.aggroRange * 1.6) { this.state = 'roam'; this._aggro = false; this.pickRoamTarget(); }
    }

    let dir = new THREE.Vector3();
    if (this.state === 'return') {
      dir.subVectors(this.spawn, pos); dir.y = 0;
      if (dir.length() > 0.01) dir.normalize();
    } else if (this.state === 'chase') {
      dir.subVectors(playerPos, pos); dir.y = 0;
      if (dir.length() > 0.01) dir.normalize();
      if (distToPlayer < this.stats.attackRange) this.state = 'attack';
    } else if (this.state === 'attack') {
      if (distToPlayer > this.stats.attackRange * 1.3) this.state = 'chase';
      dir.subVectors(playerPos, pos); dir.y = 0;
      if (dir.length() > 0.01) dir.normalize();
    } else {
      dir.subVectors(this.roamTarget, pos); dir.y = 0;
      if (dir.length() < 1.5) { this.pickRoamTarget(); } else dir.normalize();
    }

    // boss phases
    if (this.isBoss) {
      const ratio = this.stats.hp / this.stats.maxHp;
      if (ratio < 0.33) { this.phase = 3; this.stats.speed = 3.3; this.stats.atk = Math.round(this.baseAtk * 1.35); }
      else if (ratio < 0.66) { this.phase = 2; this.stats.speed = 2.9; this.stats.atk = Math.round(this.baseAtk * 1.18); }
      else { this.phase = 1; this.stats.speed = 2.4; this.stats.atk = this.baseAtk; }
    }

    // mage keeps distance
    if (this.kind === 'mage' && distToPlayer < 8) {
      dir.negate();
    }

    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);

    // Télégraphe d'attaque : l'ennemi se prépare, puis frappe (esquivable).
    if (this.windup > 0) {
      this.windup -= dt;
      dir.set(0, 0, 0);
      if (this.windup <= 0) {
        this.windup = 0;
        this.pendingStrike = true;
      }
    } else if (this.state === 'attack' && this.attackTimer <= 0 && this.stagger <= 0) {
      this.windup = this.windupTime;
      this.windupTotal = this.windupTime;
      this.attackTimer = this.stats.attackCooldown + this.windupTime;
    }

    const staggered = this.stagger > 0;
    let speed = (this.state === 'attack' || this.windup > 0) ? this.stats.speed * 0.15 : this.stats.speed;
    if (this.state === 'return') speed = this.stats.speed * 1.6;
    if (staggered) {
      this.velocity.lerp(this.knock, Math.min(1, dt * 24));
      this.knock.multiplyScalar(Math.max(0, 1 - dt * 7));
    } else {
      this.velocity.lerp(dir.multiplyScalar(speed), Math.min(1, dt * 6));
    }
    const oldX = pos.x, oldZ = pos.z;
    const nx = oldX + this.velocity.x * dt;
    const nz = oldZ + this.velocity.z * dt;
    let fx = nx, fz = nz;
    if (this.collides(nx, oldZ, 0.5)) fx = oldX;
    if (this.collides(fx, nz, 0.5)) fz = oldZ;
    pos.x = fx; pos.z = fz;
    pos.y = this.world.heightAt(pos.x, pos.z) + this.feetOffset;
    const emoving = this.velocity.length() > 0.05;
    if (!this._mixer) {
      if (emoving) { this.walkPhase += dt * 8; this.mesh.scale.y = this.baseScaleY * (1 + Math.sin(this.walkPhase * 2) * 0.05); }
      else { this.walkPhase = 0; this.mesh.scale.y = this.baseScaleY; }
      if (this.state === 'attack' || this.windup > 0) { this.mesh.rotation.x = -0.28; this.mesh.rotation.z = 0; }
      else { this.mesh.rotation.x = 0; if (emoving) this.mesh.rotation.z = Math.sin(this.walkPhase) * 0.07; else this.mesh.rotation.z = 0; }
    }
    // Animation riggée
    if (this._mixer) {
      let desired = 'idle';
      if (this.state === 'dead') desired = this._actions['die'] ? 'die' : 'idle';
      else if (this.windup > 0 || this.state === 'attack') desired = this._actions['attack'] ? 'attack' : (this._actions['roar'] ? 'roar' : 'idle');
      else if (emoving) desired = this._actions['run'] ? 'run' : (this._actions['walk'] ? 'walk' : 'idle');
      else desired = this._actions['idle'] ? 'idle' : (Object.keys(this._actions)[0] || 'idle');
      this.playAction(desired);
      this._mixer.update(dt);
    }

    if (this.velocity.length() > 0.05 && !staggered) {
      const ang = Math.atan2(this.velocity.x, this.velocity.z);
      this.mesh.rotation.y = ang;
    }

    // Retour visuel : flash rouge quand touché, orange pendant la préparation d'attaque
    const windupGlow = this.windup > 0 ? 0.5 + 1.6 * (1 - this.windup / Math.max(0.01, this.windupTotal)) : 0;
    this.mesh.traverse((o) => {
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((mat) => {
          if (!mat.emissive) return;
          if (this.hitFlash > 0) {
            mat.emissive.set(0xff0000);
            mat.emissiveIntensity = Math.min(1.4, this.hitFlash * 1.4);
          } else if (windupGlow > 0) {
            mat.emissive.set(0xff5522);
            mat.emissiveIntensity = Math.min(1.1, windupGlow);
          } else if (mat.userData && mat.userData.origEmissive) {
            mat.emissive.copy(mat.userData.origEmissive);
            mat.emissiveIntensity = mat.userData.origEmissiveIntensity || 0;
          } else {
            mat.emissiveIntensity = 0;
          }
        });
      }
    });
  }

  collides(x, z, r = 0.5) {
    if (!this.world.colliders) return false;
    for (const c of this.world.colliders) {
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
    }
    return false;
  }

  // Une attaque préparée est prête à frapper
  canAttack() { return this.pendingStrike; }
  markAttacked() { this.pendingStrike = false; }

  // attaque spéciale (bosse / mage)
  canSpecial() {
    if (this.kind !== 'boss' && this.kind !== 'mage') return false;
    if (this.alive === false) return false;
    return this.specialCooldown <= 0;
  }
  markSpecial() { this.specialCooldown = (this.kind === 'boss') ? 5.0 : 3.4; }

  takeDamage(amount, opts = {}) {
    if (!this.alive) return 0;
    const dmg = Math.max(1, Math.round(amount));
    this.stats.hp = Math.max(0, this.stats.hp - dmg);
    this.hitFlash = 0.25;
    this._aggro = true;
    if (this.state !== 'return') this.state = 'chase';
    if (opts.knockDir) {
      const resist = this.isBoss ? 0.15 : 1;
      const force = (opts.knockForce || 6) * resist;
      this.knock.set(opts.knockDir.x * force, 0, opts.knockDir.z * force);
      this.stagger = this.isBoss ? 0.05 : (opts.stagger || 0.2);
      if (!this.isBoss && this.windup > 0) {
        this.windup = 0;
        this.attackTimer = Math.max(this.attackTimer, this.stats.attackCooldown * 0.6);
      }
    }
    if (this.stats.hp <= 0) this.die();
  }

  die() {
    this.alive = false;
    this.state = 'dead';
    this.pendingStrike = false;
    this.windup = 0;
    this.mesh.traverse((o) => { if (o.material) { o.material.transparent = true; } });
    this.deathTime = 0;
  }

  updateDeath(dt) {
    this.deathTime += dt;
    this.mesh.scale.y = Math.max(0.01, this.baseScaleY * (1 - this.deathTime * 2));
    this.mesh.position.y -= dt * 0.5;
    if (this.deathTime > 0.6) {
      this.scene.remove(this.mesh);
      return true;
    }
    return false;
  }
}
