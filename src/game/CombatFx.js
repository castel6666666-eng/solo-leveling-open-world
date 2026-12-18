// Effets de combat : étincelles, butin, projectiles, textes de dégâts et zones télégraphiées.
import * as THREE from 'three';
import { getItem, statText } from './Inventory.js';

export default {
  spawnSparks(pos, color = 0xffd27a) {
    if (this.sparks.length > 70) return;
    let mat = this._sparkMats.get(color);
    if (!mat) { mat = new THREE.MeshBasicMaterial({ color }); this._sparkMats.set(color, mat); }
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 3;
      this.sparks.push({ mesh: m, vx: Math.cos(a) * sp, vy: 1.5 + Math.random() * 2.5, vz: Math.sin(a) * sp, life: 0.35 });
    }
  },

  updateSparks(dt) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
        this.sparks.splice(i, 1);
        continue;
      }
      s.vy -= 9 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.scale.setScalar(Math.max(0.05, s.life / 0.35));
    }
  },

  spawnDrop(pos, type, amount = 1) {
    const isGold = type === 'gold';
    const entry = isGold ? null : (typeof type === 'string' ? { id: type, count: 1 } : { ...type, count: 1 });
    // Rappelz-like: loot d'équipement peut avoir des bonus aléatoires
    if (entry && entry.id) {
      const base = getItem(entry);
      if (base && base.type !== 'consumable' && base.type !== 'misc') {
        const roll = Math.random();
        if (roll < 0.10) {
          const bonus = {};
          const pool = ['pAtk','mAtk','pDef','mDef','acc','eva','crit','maxHp','maxMp','str','vit','agi','int','wis','luk'];
          const n = 1 + Math.floor(Math.random() * 2);
          for (let i=0;i<n;i++){ const k = pool[Math.floor(Math.random()*pool.length)]; bonus[k] = (bonus[k]||0) + 1 + Math.floor(Math.random()*Math.max(1, (entry.lvl||base.lvl||1))); }
          entry.bonus = bonus;
        }
      }
    }
    const it = entry ? getItem(entry) : null;
    const color = isGold ? 0xfbbf24 : new THREE.Color((it && it.rarityColor) || '#a855f7').getHex();
    const mesh = isGold
      ? new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), new THREE.MeshBasicMaterial({ color }))
      : new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color }));
    mesh.position.copy(pos);
    mesh.position.y += 0.6;
    this.scene.add(mesh);
    this.drops.push({ mesh, type, amount, item: entry, timer: 45 });
  },

  updateDrops(dt, playerPos) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.timer -= dt;
      d.mesh.rotation.y += dt * 2;
      d.mesh.position.y += Math.sin(performance.now() * 0.005 + i) * 0.002;
      if (d.timer <= 0) {
        this.scene.remove(d.mesh);
        this.drops.splice(i, 1);
        continue;
      }
      if (playerPos.distanceTo(d.mesh.position) < 1.8) {
        if (d.type === 'gold') {
          this.inventory.gold += d.amount;
          this.setMessage(`+${d.amount} or`, 1.2);
        } else if (d.item) {
          const it = getItem(d.item);
          if (!it) { this.scene.remove(d.mesh); this.drops.splice(i, 1); continue; }
          if (!this.inventory.addEntry(d.item)) {
            if (this.messageTimer <= 0.1) this.setMessage('Sac plein', 1.2);
            continue;
          }
          const stat = statText(it);
          this.setMessage(`Butin : ${it.name} (${it.rarityName}${it.type !== 'consumable' ? ', Niv. ' + it.lvl : ''})${stat ? ' — ' + stat : ''}`, 2);
          this.audio.play('pickup');
          if (this.inventoryEl && !this.inventoryEl.classList.contains('hidden')) this.renderInventory();
        }
        this.scene.remove(d.mesh);
        this.drops.splice(i, 1);
      }
    }
  },

  spawnProjectile(pos, dir, speed, damage, owner) {
    const group = new THREE.Group();
    const isEnemy = owner === 'enemy';
    const coreColor = isEnemy ? 0xff5a7a : 0xc084fc;
    const glowColor = isEnemy ? 0xff2244 : 0xa855f7;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), new THREE.MeshBasicMaterial({ color: coreColor }));
    group.add(core);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.28 }));
    group.add(glow);
    const tailGeo = new THREE.CylinderGeometry(0.05, 0.22, 1.4, 8, 1, true);
    const tail = new THREE.Mesh(tailGeo, new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -0.7;
    group.add(tail);
    const light = new THREE.PointLight(glowColor, isEnemy ? 2.2 : 1.5, 8);
    group.add(light);
    group.position.copy(pos);
    // orienter la traînée dans la direction
    const d = dir.clone().normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1), d.lengthSq() > 0 ? d : new THREE.Vector3(0,0,1));
    group.quaternion.copy(q);
    this.scene.add(group);
    return { mesh: group, velocity: dir.clone().multiplyScalar(speed), damage, owner, hit: false, life: 4, _isGroup:true };
  },

  updateProjectiles(dt, playerPos) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      // légère pulsation
      if (p._isGroup && p.mesh.children && p.mesh.children[1]) {
        const s = 1 + Math.sin((4 - p.life) * 18) * 0.12;
        p.mesh.children[1].scale.setScalar(s);
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.owner === 'enemy') {
        if (playerPos.distanceTo(p.mesh.position) < 1.2 && !p.hit) {
          p.hit = true;
          this.spawnSparks(p.mesh.position.clone(), 0xff6688);
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
          this.hurtPlayer(p.damage, 'Projectile');
        }
      }
    }
  },

  spawnDamageText(worldPos, text, kind = 'hit') {
    if (!this.dmgLayer) return;
    if (this.damageTexts.length > 40) {
      const old = this.damageTexts.shift();
      if (old && old.el) old.el.remove();
    }
    const el = document.createElement('div');
    el.className = 'dmg-text dmg-' + kind;
    el.textContent = text;
    this.dmgLayer.appendChild(el);
    this.damageTexts.push({ el, worldPos: worldPos.clone(), life: 0.85, maxLife: 0.85 });
  },

  updateDamageTexts(dt) {
    if (!this.damageTexts.length) return;
    const w = window.innerWidth, h = window.innerHeight;
    const v = new THREE.Vector3();
    for (let i = this.damageTexts.length - 1; i >= 0; i--) {
      const t = this.damageTexts[i];
      t.life -= dt;
      t.worldPos.y += dt * 1.5;
      if (t.life <= 0) {
        if (t.el) t.el.remove();
        this.damageTexts.splice(i, 1);
        continue;
      }
      v.copy(t.worldPos).project(this.camera);
      if (v.z > 1) { t.el.style.opacity = '0'; continue; }
      const x = (v.x * 0.5 + 0.5) * w;
      const y = (-v.y * 0.5 + 0.5) * h;
      t.el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      t.el.style.opacity = String(Math.min(1, t.life / (t.maxLife * 0.5)));
    }
  },

  spawnTelegraph(pos, radius, delay, damage, harmful = true) {
    const group = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff5533, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.05, radius - 0.35), radius, 48), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    const fillMat = new THREE.MeshBasicMaterial({ color: 0xff2200, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.position.y = 0.07;
    group.add(ring, fill);
    group.position.set(pos.x, this.player.world.heightAt(pos.x, pos.z), pos.z);
    this.scene.add(group);
    this.telegraphs.push({ group, ring, fill, ringMat, fillMat, pos: pos.clone(), radius, timer: delay, delay, damage, harmful });
  },

  updateTelegraphs(dt, playerPos) {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const t = this.telegraphs[i];
      if (t.group.parent !== this.scene) {
        if (t.group.parent) t.group.parent.remove(t.group);
        this.telegraphs.splice(i, 1);
        continue;
      }
      t.timer -= dt;
      const k = Math.max(0.05, Math.min(1, 1 - t.timer / Math.max(0.01, t.delay)));
      t.fill.scale.setScalar(k);
      t.ringMat.opacity = 0.7 + Math.sin(performance.now() * 0.025) * 0.25;
      if (t.timer <= 0) {
        if (t.harmful && this.state === 'playing') {
          const dx = playerPos.x - t.pos.x, dz = playerPos.z - t.pos.z;
          if (Math.hypot(dx, dz) <= t.radius) this.hurtPlayer(t.damage, 'Frappe du boss');
        }
        this.scene.remove(t.group);
        t.ring.geometry.dispose(); t.fill.geometry.dispose();
        t.ringMat.dispose(); t.fillMat.dispose();
        this.telegraphs.splice(i, 1);
      }
    }
  }
};
