import * as THREE from 'three';
import { cloneModel, boneSocket } from './ModelLoader.js';

export class Player {
  constructor(scene, world, levelSystem, input, modelTemplate, audio = null) {
    this.scene = scene; this.world = world; this.stats = levelSystem;
    this.input = input;
    this.modelTemplate = modelTemplate;
    this.audio = audio;
    this.mesh = this.buildMesh();
    this._currentAction = null;
    this.feetOffset = (this.mesh.userData && this.mesh.userData.feetOffset) ? this.mesh.userData.feetOffset : 0;
    scene.add(this.mesh);
    this.auraLight = new THREE.PointLight(0x7c3aed, 1.8, 18);
    this.auraLight.position.set(0, 2.5, 0);
    scene.add(this.auraLight);
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0.3;
    this.cameraDistance = 9;
    this.speed = 6.5;
    this.attackCooldown = 0;
    this.attackDuration = 0;
    this.attackElapsed = 0;
    this.attackHit = false;
    this.comboStep = 0;
    this.comboTimer = 0;
    this.swingDir = 1;
    this.isAttacking = false;
    this.dodgeCooldown = 0;
    this.dodgeTimer = 0;
    this.dodgeDir = new THREE.Vector3();
    this.walkPhase = 0;
    this.sword = null;
    this.findSword();
    this.spawn();
  }

  buildMesh() {
    // Utiliser un modèle GLB uniquement s'il est animé (squelette/animations).
    if (this.modelTemplate && this.modelTemplate.userData && this.modelTemplate.userData.animations && this.modelTemplate.userData.animations.length) {
      // Modèle GLB animé : on garde ses matériaux et ses couleurs d'origine.
      const m = cloneModel(this.modelTemplate);
      this._mixer = new THREE.AnimationMixer(m);
      this._actions = {};
      for (const clip of m.userData.animations) {
        this._actions[clip.name.toLowerCase()] = this._mixer.clipAction(clip);
      }
      this.modelYawOffset = 0;
      this.addHeroDetails(m);
      return m;
    }
    this._mixer = null; this._actions = {};
    this.modelYawOffset = 0;
    // Personnage stylisé (chasseur type Solo Leveling) — animé procéduralement.
    const group = new THREE.Group();
    const coat = new THREE.MeshStandardMaterial({ color: 0x151821, roughness: 0.5, metalness: 0.18 });
    const coat2 = new THREE.MeshStandardMaterial({ color: 0x1f2433, roughness: 0.55, metalness: 0.12 });
    const armor = new THREE.MeshStandardMaterial({ color: 0x2a2f42, roughness: 0.35, metalness: 0.35 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xf1c8a4, roughness: 0.6 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x0d1018, roughness: 0.85 });
    const glow = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x7c3aed, emissiveIntensity: 2.2, roughness: 0.25 });

    // Corps (formes arrondies, moins "bloc minecraft")
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.42, 6, 10), coat);
    torso.scale.set(1.1, 1, 0.85); torso.position.y = 1.16; torso.castShadow = true; group.add(torso);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3), armor);
    chest.position.y = 1.36; chest.castShadow = true; group.add(chest);
    const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.16, 6, 10), coat2);
    hips.scale.set(1.15, 1, 0.9); hips.position.y = 0.78; group.add(hips);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.28), new THREE.MeshStandardMaterial({ color: 0x3b2f5a, roughness: 0.5, metalness: 0.3 }));
    belt.position.y = 0.93; group.add(belt);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.1, 10), skin);
    neck.position.y = 1.56; group.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), skin);
    head.position.y = 1.79; head.castShadow = true; group.add(head);
    // Cheveux style anime (mèches)
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.242, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hair);
    hairTop.position.y = 1.815; group.add(hairTop);
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.18), hair);
    fringe.position.set(0, 1.96, 0.13); fringe.rotation.x = 0.15; group.add(fringe);
    const spikeL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), hair);
    spikeL.position.set(-0.18, 1.98, 0.02); spikeL.rotation.z = 0.7; group.add(spikeL);
    const spikeR = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), hair);
    spikeR.position.set(0.18, 1.98, 0.02); spikeR.rotation.z = -0.7; group.add(spikeR);

    // Yeux lumineux violets (Sung Jin-Woo / aura)
    const eyeGeo = new THREE.SphereGeometry(0.026, 8, 8);
    const eyeL = new THREE.Mesh(eyeGeo, glow); eyeL.position.set(-0.065, 1.79, 0.205); group.add(eyeL);
    const eyeR = new THREE.Mesh(eyeGeo, glow.clone()); eyeR.position.set(0.065, 1.79, 0.205); group.add(eyeR);
    const browMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.02), browMat); browL.position.set(-0.065, 1.84, 0.2); browL.rotation.z = 0.15; group.add(browL);
    const browR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.02), browMat); browR.position.set(0.065, 1.84, 0.2); browR.rotation.z = -0.15; group.add(browR);

    const makeLimb = (radiusTop, radiusBot, h, mat, x, y, z) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry((radiusTop + radiusBot) / 2, Math.max(0.05, h - (radiusTop + radiusBot)), 6, 10), mat);
      mesh.position.y = -h / 2;
      mesh.castShadow = true;
      pivot.add(mesh);
      group.add(pivot);
      return { pivot, mesh };
    };

    this._limbs = {
      armL: makeLimb(0.075, 0.06, 0.62, coat2, -0.36, 1.42, 0),
      armR: makeLimb(0.075, 0.06, 0.62, coat2, 0.36, 1.42, 0),
      legL: makeLimb(0.09, 0.07, 0.74, coat, -0.13, 0.62, 0),
      legR: makeLimb(0.09, 0.07, 0.74, coat, 0.13, 0.62, 0),
      head,
      torso,
    };
    // Épaulières / gants / bottes
    const shoulderGeo = new THREE.SphereGeometry(0.1, 10, 10);
    const shL = new THREE.Mesh(shoulderGeo, armor); shL.position.set(-0.36, 1.42, 0); group.add(shL);
    const shR = new THREE.Mesh(shoulderGeo, armor); shR.position.set(0.36, 1.42, 0); group.add(shR);
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1a1030, roughness: 0.5, metalness: 0.2 });
    const gloveL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), gloveMat); gloveL.position.y = -0.62; this._limbs.armL.pivot.add(gloveL);
    const gloveR = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), gloveMat); gloveR.position.y = -0.62; this._limbs.armR.pivot.add(gloveR);
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x141420, roughness: 0.45, metalness: 0.25 });
    const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.28), bootMat); bootL.position.set(0, -0.72, 0.04); this._limbs.legL.pivot.add(bootL);
    const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.28), bootMat); bootR.position.set(0, -0.72, 0.04); this._limbs.legR.pivot.add(bootR);
    // Cape longue (style chasseur/monarque)
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.95, 0.05), new THREE.MeshStandardMaterial({ color: 0x0b0d18, roughness: 0.85 }));
    cape.position.set(0, 0.95, -0.2); cape.rotation.x = 0.12; group.add(cape);
    this._limbs.cape = cape;
    return group;
  }

  // Détails du rôdeur : dagues d'ombre, manteau sur les épaules, sacoche et fioles.
  addHeroDetails(m) {
    const dark = new THREE.MeshStandardMaterial({ color: 0x151022, roughness: 0.45, metalness: 0.55 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x1b1630, roughness: 0.85, metalness: 0.05 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x0e0b16, roughness: 0.35, metalness: 0.65 });
    const glow = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x7c3aed, emissiveIntensity: 2.6, roughness: 0.2 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.8, metalness: 0.08 });
    const makeBlade = (len, name) => {
      const g = new THREE.Group();
      g.name = name + '_group';
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.2, 8), cloth);
      grip.position.y = -0.02; g.add(grip);
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), trim);
      pommel.position.y = -0.13; g.add(pommel);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.06), trim);
      guard.position.y = 0.09; g.add(guard);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.085, len, 0.02), dark);
      blade.name = name;
      blade.position.y = 0.1 + len / 2; g.add(blade);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.016, len * 0.94, 0.024), glow);
      edge.position.y = 0.1 + len / 2; g.add(edge);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.043, 0.14, 4), dark);
      tip.position.y = 0.1 + len + 0.07; tip.rotation.y = Math.PI / 4; g.add(tip);
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      return g;
    };
    // dague principale (main droite du modèle = x négatif)
    const rh = boneSocket(m, 'RightHand');
    if (rh) {
      const sword = makeBlade(0.6, 'shadow_blade');
      sword.position.set(0.02, 0, 0.03);
      sword.rotation.set(1.25, 0, 0.1);
      rh.add(sword);
    }
    // dague secondaire (main gauche)
    const lh = boneSocket(m, 'LeftHand');
    if (lh) {
      const dagger = makeBlade(0.36, 'shadow_blade_off');
      dagger.position.set(-0.02, 0, 0.03);
      dagger.rotation.set(1.95, 0, -0.1);
      lh.add(dagger);
    }
    // manteau sur les épaules et pans dans le dos
    const spine = boneSocket(m, 'Spine02');
    if (spine) {
      const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.34), cloth);
      mantle.position.set(0, 0.3, 0.0); mantle.castShadow = true; spine.add(mantle);
      for (const s of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), dark);
        cap.position.set(s * 0.25, 0.3, 0); cap.castShadow = true; spine.add(cap);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.58, 0.035), cloth);
        tail.position.set(s * 0.085, -0.02, -0.19);
        tail.rotation.x = -0.22; tail.rotation.z = s * 0.05;
        tail.castShadow = true; spine.add(tail);
        const hem = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.04), glow);
        hem.position.set(s * 0.085, -0.31, -0.26);
        hem.rotation.x = -0.22; spine.add(hem);
      }
      const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), glow);
      clasp.position.set(0, 0.3, 0.19); spine.add(clasp);
    }
    // sacoche et fioles à la ceinture
    const hips = boneSocket(m, 'Hips');
    if (hips) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.09), leather);
      pouch.position.set(-0.2, -0.03, -0.05); pouch.castShadow = true; hips.add(pouch);
      const flaskMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 1.4, roughness: 0.25 });
      const manaMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.4, roughness: 0.25 });
      for (const [mat, x] of [[flaskMat, 0.19], [manaMat, 0.22]]) {
        const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.11, 8), mat);
        flask.position.set(x, -0.06, 0.07); hips.add(flask);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.035, 8), trim);
        neck.position.set(x, 0.005, 0.07); hips.add(neck);
      }
    }
  }

  switchModel(template) {
    if (!template) return;
    const parent = this.mesh && this.mesh.parent;
    if (parent) parent.remove(this.mesh);
    this.modelTemplate = template;
    this.mesh = this.buildMesh();
    this._currentAction = null;
    this.feetOffset = (this.mesh.userData && this.mesh.userData.feetOffset) ? this.mesh.userData.feetOffset : 0;
    this.mesh.position.x = this.position.x;
    this.mesh.position.z = this.position.z;
    this.mesh.position.y = this.position.y + this.feetOffset;
    this.mesh.rotation.y = this.yaw + (this.modelYawOffset || 0);
    if (parent) parent.add(this.mesh);
    this.findSword();
  }

  findSword() {
    if (!this.mesh) return;
    this.mesh.traverse((o) => {
      if (o.isMesh && /sword|blade|weapon/i.test(o.name)) this.sword = o;
    });
  }

  spawn() {
    this.position.set(0, this.world.heightAt(0, 0), 0);
    this.mesh.position.x = this.position.x;
    this.mesh.position.z = this.position.z;
    this.mesh.position.y = this.position.y + this.feetOffset;
  }

  // Invulnérable pendant l'esquive
  isInvulnerable() {
    return this.dodgeTimer > 0;
  }

  playAction(name) {
    if (!this._mixer || !this._actions) return;
    const action = this._actions[name];
    if (!action || action === this._currentAction) return;
    if (this._currentAction) this._currentAction.fadeOut(0.12);
    action.reset().fadeIn(0.12).play();
    this._currentAction = action;
  }

  update(dt, camera) {
    const input = this.input;
    const md = input.consumeMouse();
    if (input.pointerLocked) {
      const sens = 0.0025 * (this.input.sensitivity || 1);
      this.yaw -= md.x * sens;
      this.pitch = Math.max(-0.6, Math.min(1.2, this.pitch + md.y * sens));
    }

    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    const move = new THREE.Vector3();
    if (input.isDown('KeyW') || input.isDown('KeyZ')) move.add(forward);
    if (input.isDown('KeyS')) move.sub(forward);
    if (input.isDown('KeyA') || input.isDown('KeyQ')) move.sub(right);
    if (input.isDown('KeyD')) move.add(right);
    if (move.length() > 0) move.normalize();

    // Esquive avec brève invulnérabilité
    if (input.isDown('Space') && this.dodgeCooldown <= 0) {
      this.dodgeCooldown = 0.9;
      this.dodgeTimer = 0.28;
      this.dodgeDir.copy(move.length() > 0 ? move : forward);
      if (this.audio) this.audio.play('dodge');
    }
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);

    // Attaque combo en 3 coups (clic gauche maintenu enchaîne les coups)
    if (input.mouse.left && this.attackCooldown <= 0) {
      if (this.comboTimer > 0) this.comboStep = (this.comboStep + 1) % 3;
      else this.comboStep = 0;
      this.attackCooldown = [0.4, 0.4, 0.62][this.comboStep];
      this.attackDuration = [0.28, 0.28, 0.4][this.comboStep];
      this.attackElapsed = 0;
      this.comboTimer = 1.1;
      this.isAttacking = true;
      this.attackHit = false;
      this.swingDir = this.comboStep === 1 ? -1 : 1;
    }
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.isAttacking) {
      this.attackElapsed += dt;
      if (this.attackElapsed >= this.attackDuration) this.isAttacking = false;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0 && !this.isAttacking) this.comboStep = 0;
    }

    let speed = this.speed;
    if (input.isDown('ShiftLeft') || input.isDown('ShiftRight')) speed *= 1.55;
    if (this.dodgeTimer > 0) speed = 15;
    if (this.isAttacking) speed *= 0.7;
    const targetVel = move.clone().multiplyScalar(speed);
    // petit élan vers l'avant au début de chaque coup
    if (this.isAttacking && this.attackElapsed < 0.14) targetVel.addScaledVector(forward, 4.5);
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVel.x, Math.min(1, dt * 14));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, targetVel.z, Math.min(1, dt * 14));
    if (this.dodgeTimer > 0) {
      this.velocity.x = this.dodgeDir.x * 15;
      this.velocity.z = this.dodgeDir.z * 15;
    }

    const oldX = this.position.x, oldZ = this.position.z;
    const nx = oldX + this.velocity.x * dt;
    const nz = oldZ + this.velocity.z * dt;
    let fx = nx, fz = nz;
    if (this.collides(nx, oldZ, 0.45)) fx = oldX;
    if (this.collides(fx, nz, 0.45)) fz = oldZ;
    this.position.x = fx;
    this.position.z = fz;
    const half = this.world.size / 2 - 5;
    this.position.x = Math.max(-half, Math.min(half, this.position.x));
    this.position.z = Math.max(-half, Math.min(half, this.position.z));
    this.position.y = this.world.heightAt(this.position.x, this.position.z);

    this.mesh.position.x = this.position.x;
    this.mesh.position.z = this.position.z;
    this.mesh.position.y = this.position.y + this.feetOffset;
    const moving = this.velocity.length() > 0.1;
    if (!this._mixer) {
      if (moving) {
        const sprinting = this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight');
        this.walkPhase += dt * (sprinting ? 12 : 8.5);
        this.mesh.position.y += Math.sin(this.walkPhase) * 0.035;
      } else {
        this.walkPhase *= Math.max(0, 1 - dt * 6);
      }
      // Animation des membres (personnage procédural stylisé)
      if (this._limbs) {
        const t = this.walkPhase;
        const swing = moving ? Math.sin(t) * 0.75 : Math.sin(performance.now() * 0.0015) * 0.04;
        const idleBreath = Math.sin(performance.now() * 0.002) * 0.015;
        this._limbs.legL.pivot.rotation.x = swing;
        this._limbs.legR.pivot.rotation.x = -swing;
        this._limbs.armL.pivot.rotation.x = -swing * 0.8;
        this._limbs.armR.pivot.rotation.x = swing * 0.8;
        this._limbs.armL.pivot.rotation.z = 0.08;
        this._limbs.armR.pivot.rotation.z = -0.08;
        this._limbs.head.position.y = 1.79 + idleBreath;
        this._limbs.torso.rotation.x = moving ? 0.08 : 0;
        if (this._limbs.cape) this._limbs.cape.rotation.x = 0.12 + (moving ? 0.25 + Math.sin(t * 0.5) * 0.05 : idleBreath * 0.5);
      }
    }
    // Choix de l'animation (modèles riggés)
    if (this._mixer) {
      const sprinting = this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight');
      let desired = 'idle';
      if (this.isAttacking) desired = this._actions['punch'] ? 'punch' : (this._actions['attack'] ? 'attack' : (this._actions['run'] ? 'run' : 'idle'));
      else if (this.dodgeTimer > 0) desired = this._actions['run'] ? 'run' : 'walk';
      else if (moving) desired = sprinting && this._actions['run'] ? 'run' : (this._actions['walk'] ? 'walk' : 'idle');
      else if (this._actions['idle']) desired = 'idle';
      else if (this._actions['walk']) desired = 'walk';
      else desired = Object.keys(this._actions)[0] || 'idle';
      this.playAction(desired);
      // accélérer légèrement l'anim d'attaque de fallback
      if (this._currentAction) {
        if (this.isAttacking && !this._actions['punch'] && !this._actions['attack']) this._currentAction.timeScale = 1.6;
        else if (desired === 'walk' && !moving) { this._currentAction.timeScale = 0; this._currentAction.time = 0.05; }
        else this._currentAction.timeScale = 1;
      }
      this._mixer.update(dt);
    }
    const yawOff = this.modelYawOffset || 0;
    if (this.isAttacking) {
      // Pendant une attaque, le personnage regarde dans la direction de la caméra
      this.mesh.rotation.y = this.yaw + yawOff;
    } else if (this.velocity.length() > 0.1) {
      const ang = Math.atan2(this.velocity.x, this.velocity.z);
      this.mesh.rotation.y = ang + yawOff;
    } else {
      this.mesh.rotation.y = this.yaw + yawOff;
    }

    // Animation de coup / esquive (procédural)
    if (!this._mixer) {
      if (this.isAttacking) {
        const p = Math.min(1, this.attackElapsed / Math.max(0.01, this.attackDuration));
        const s = Math.sin(p * Math.PI);
        if (this.comboStep === 2) {
          this.mesh.rotation.x = -0.12 * s;
          this.mesh.rotation.y += this.swingDir * 0.06 * s;
          this.mesh.rotation.z = this.swingDir * 0.15 * s;
        } else {
          this.mesh.rotation.x = -0.22 * s;
          this.mesh.rotation.z = this.swingDir * 0.45 * s;
        }
        if (this._limbs) {
          // Coup de poing / slash animé
          this._limbs.armR.pivot.rotation.x = -1.35 * s;
          this._limbs.armR.pivot.rotation.z = -0.6 * s * this.swingDir;
          this._limbs.armL.pivot.rotation.x = 0.35 * s;
        }
      } else {
        this.mesh.rotation.x = this.dodgeTimer > 0 ? 0.35 : 0;
        if (moving) this.mesh.rotation.z = Math.sin(this.walkPhase) * 0.08;
        else this.mesh.rotation.z = 0;
        if (this._limbs && this.dodgeTimer > 0) {
          this._limbs.armL.pivot.rotation.x = -0.8;
          this._limbs.armR.pivot.rotation.x = -0.8;
          this._limbs.legL.pivot.rotation.x = 0.5;
          this._limbs.legR.pivot.rotation.x = -0.5;
        }
      }
    }

    const camDist = this.cameraDistance;
    const camX = this.position.x - Math.sin(this.yaw) * Math.cos(this.pitch) * camDist;
    const camY = this.position.y + 2.2 + Math.sin(this.pitch) * camDist;
    const camZ = this.position.z - Math.cos(this.yaw) * Math.cos(this.pitch) * camDist;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(this.position.x, this.position.y + 1.5, this.position.z);

    this.stats.regen(dt);
  }

  // Retourne les informations de frappe quand le coup est en phase active (une fois par coup).
  getAttackInfo() {
    if (!this.isAttacking || this.attackHit) return null;
    const dur = this.attackDuration || 0.28;
    if (this.attackElapsed < dur * 0.35) return null;
    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const finisher = this.comboStep === 2;
    return {
      forward,
      range: finisher ? 3.6 : 3.0,
      halfAngle: finisher ? 1.4 : 1.2,
      comboStep: this.comboStep,
      mult: [1.0, 1.1, 1.65][this.comboStep] || 1.0,
      finisher,
    };
  }

  collides(x, z, r = 0.45) {
    // Colliders fixes + voitures en circulation (mis à jour chaque image par World).
    for (const list of [this.world.colliders, this.world.trafficColliders]) {
      if (!list) continue;
      for (const c of list) {
        if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
      }
    }
    return false;
  }
  markAttackHit() { this.attackHit = true; }
}
