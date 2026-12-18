// Mini-carte, carte complète, marqueur et HUD de quête.
import * as THREE from 'three';

export default {
  ensureObjectiveMarker() {
    if (!this.objectiveMarker) {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 32), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI/2; ring.position.y = 0.2; g.add(ring);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8, 10), new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.35 }));
      beam.position.y = 4.2; g.add(beam);
      g.visible = false;
      this.objectiveMarker = g;
    }
    // La scène change quand on voyage entre villes : déplacer le marqueur dans la scène active.
    if (this.objectiveMarker.parent !== this.scene) this.scene.add(this.objectiveMarker);
    return this.objectiveMarker;
  },

  updateObjectiveMarker(dt) {
    const m = this.ensureObjectiveMarker();
    const q = this.questSystem.current();
    let target = null;
    if (q && !this.inDungeon) {
      if (!q.accepted || q.ready) {
        const npc = this.npcs.find(n => n.id === q.giver);
        if (npc) target = { x: npc.position.x, z: npc.position.z, y: npc.position.y };
      } else if (q.type === 'gate') {
        const g = this.world.gates[0];
        if (g) target = { x: g.position.x, z: g.position.z, y: 0 };
      } else {
        const g = this.nearestGate(this.player.position);
        if (g) target = { x: g.position.x, z: g.position.z, y: 0 };
      }
    }
    if (!target) { m.visible = false; return; }
    m.visible = true;
    m.position.set(target.x, (target.y || 0), target.z);
    m.rotation.y += dt * 1.5;
    const pulse = 1 + Math.sin(performance.now() * 0.005) * 0.08;
    m.scale.setScalar(pulse);
  },

  updateQuestHUD() {
    if (!this.hud.quest) return;
    const qs = this.questSystem;
    if (qs.allDone()) { this.hud.quest.textContent = 'Histoire terminée : toutes les quêtes sont accomplies !'; return; }
    const q = qs.current();
    if (!q) { this.hud.quest.textContent = ''; return; }
    const giver = this.npcName(q.giver);
    // Indication de distance / cible
    let hint = '';
    if (!this.inDungeon) {
      if (!q.accepted || q.ready) {
        const npc = this.npcs.find(n => n.id === q.giver);
        if (npc && this.player) hint = ` (${Math.round(this.player.position.distanceTo(npc.position))}m)`;
        else { const c = this.npcCity(q.giver); if (c && c.id !== this.world.city.id) hint = ` (à ${c.name} — prenez le Téléporteur)`; }
      } else if (q.type === 'gate') {
        const g = this.world.gates[0];
        if (g && this.player) hint = ` · Portail ${g.name} (${Math.round(this.player.position.distanceTo(g.position))}m)`;
      } else if (q.type === 'boss' || q.type === 'kills' || q.type === 'clear') {
        const g = this.nearestGate(this.player.position);
        if (g) hint = ` · Donjon proche: ${g.name} (${Math.round(this.player.position.distanceTo(g.position))}m)`;
      }
    } else if (q.type === 'clear' || q.type === 'boss' || q.type === 'kills') {
      hint = ' · Donjon en cours';
    }
    const reward = `[+ ${q.rewardXp || 0} XP / ${q.rewardGold || 0} or]`;
    const rank = (q.minLevel ? `(Nv.${q.minLevel}+)` : '');
    if (!q.accepted) this.hud.quest.textContent = `📜 ${rank} ${q.title} — Parlez à ${giver}${hint} ${reward}`;
    else if (q.ready) this.hud.quest.textContent = `✅ Quête prête : ${q.title} — Retournez voir ${giver}${hint} ${reward}`;
    else this.hud.quest.textContent = `📜 ${q.title} (${q.progress}/${q.target}) — ${q.desc}${hint} ${reward}`;
  },

  updateMinimap() {
    const c = this.minimapCtx; if (!c) return;
    const w = 160, h = 160;
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#0b1220'; c.fillRect(0, 0, w, h);
    const world = this.inDungeon ? this.dungeon : this.world;
    const scale = w / world.size;
    const cx = w / 2, cz = h / 2;
    const zOff = this.inDungeon ? (this.dungeon.centerZ || 0) : 0;
    if (!this.inDungeon) {
      // Limite ville (bord de carte)
      c.strokeStyle = '#f59e0b';
      c.lineWidth = 2;
      c.strokeRect(1, 1, w - 2, h - 2);
      // quartiers / blocs
      c.fillStyle = '#1a2233';
      c.fillRect(2, 2, w - 4, h - 4);
      // parc
      c.fillStyle = '#1f4d2a';
      c.fillRect((98) * scale + cx, (-141) * scale + cz, 44 * scale, 90 * scale);
      // rivière
      c.fillStyle = '#1e5a8a';
      c.fillRect(0, (112) * scale + cz, w, 20 * scale);
      // routes
      c.strokeStyle = '#4b5568'; c.lineWidth = 2;
      for (const rc of [-150, -90, -30, 30, 90, 150]) {
        const x = rc * scale + cx;
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
        const z = rc * scale + cz;
        c.beginPath(); c.moveTo(0, z); c.lineTo(w, z); c.stroke();
      }
      // boulevard central
      c.beginPath(); c.moveTo(cx, (38) * scale + cz); c.lineTo(cx, h); c.stroke();
      // PNJ
      for (const n of this.npcs) {
        c.fillStyle = n.kind === 'warp' ? '#818cf8' : (n.state === 'ready' ? '#22c55e' : (n.state === 'active' ? '#38bdf8' : '#facc15'));
        const x = n.position.x * scale + cx;
        const z = n.position.z * scale + cz;
        c.fillRect(x - 2, z - 2, 4, 4);
      }
    }
    // portails
    for (const g of world.gates) {
      c.fillStyle = g.colorCss || '#7c3aed';
      const x = g.position.x * scale + cx;
      const z = (g.position.z - zOff) * scale + cz;
      c.beginPath(); c.arc(x, z, 3, 0, Math.PI * 2); c.fill();
    }
    // ennemis
    for (const e of this.enemies) {
      if (!e.alive) continue;
      c.fillStyle = e.isBoss ? '#ff00ff' : '#ff4444';
      const x = e.mesh.position.x * scale + cx;
      const z = (e.mesh.position.z - zOff) * scale + cz;
      const s = e.isBoss ? 5 : 2;
      c.fillRect(x - s / 2, z - s / 2, s, s);
    }
    // coffres donjon
    if (this.inDungeon && this.dungeon && Array.isArray(this.dungeon.chests)) {
      c.fillStyle = '#fbbf24';
      for (const ch of this.dungeon.chests) {
        if (ch.opened) continue;
        const x = ch.pos.x * scale + cx;
        const z = (ch.pos.z - zOff) * scale + cz;
        c.fillRect(x - 2, z - 2, 4, 4);
      }
    }
    // portail de sortie donjon
    if (this.inDungeon && this.dungeonExitPortal) {
      const p = this.dungeonExitPortal.pos;
      const x = p.x * scale + cx;
      const z = (p.z - zOff) * scale + cz;
      c.strokeStyle = '#60a5fa'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, z, 5, 0, Math.PI*2); c.stroke();
    }
    // objectif de quête
    const q = this.questSystem.current();
    let obj = null;
    if (q && !this.inDungeon) {
      if (!q.accepted || q.ready) {
        const npc = this.npcs.find(n => n.id === q.giver);
        if (npc) obj = { x: npc.position.x, z: npc.position.z, color: q.ready ? '#22c55e' : '#facc15' };
      } else if (q.type === 'gate') {
        const g = this.world.gates[0];
        if (g) obj = { x: g.position.x, z: g.position.z, color: '#a78bfa' };
      } else {
        const g = this.nearestGate(this.player.position);
        if (g) obj = { x: g.position.x, z: g.position.z, color: '#f472b6' };
      }
    }
    if (obj) {
      const ox = obj.x * scale + cx;
      const oz = (obj.z - zOff) * scale + cz;
      c.strokeStyle = obj.color; c.lineWidth = 1.5;
      c.beginPath(); c.arc(ox, oz, 5, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(ox - 4, oz); c.lineTo(ox + 4, oz); c.moveTo(ox, oz - 4); c.lineTo(ox, oz + 4); c.stroke();
    }
    // joueur + direction
    const px = this.player.position.x * scale + cx;
    const pz = (this.player.position.z - zOff) * scale + cz;
    const ang = this.player.yaw;
    c.fillStyle = '#00ff88';
    c.beginPath(); c.arc(px, pz, 3.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(px, pz); c.lineTo(px + Math.sin(ang) * 8, pz + Math.cos(ang) * 8); c.stroke();
  },

  renderMap() {
    if (this.mapOverlay.style.display === 'none') return;
    const c = this.mapCtx; if (!c) return;
    const w = 640, h = 640;
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#0b1220'; c.fillRect(0, 0, w, h);
    const world = this.inDungeon ? this.dungeon : this.world;
    const scale = w / world.size;
    const cx = w / 2, cz = h / 2;
    const zOff = this.inDungeon ? (this.dungeon.centerZ || 0) : 0;

    if (!this.inDungeon) {
      c.fillStyle = '#182235'; c.fillRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#1f5a33';
      c.fillRect((98) * scale + cx, (-141) * scale + cz, 44 * scale, 90 * scale);
      c.fillStyle = '#1f6aa0';
      c.fillRect(0, (112) * scale + cz, w, 20 * scale);
      c.fillStyle = '#7aa6c8';
      c.fillRect(0, (111) * scale + cz, w, 1.5);
      c.fillRect(0, (132) * scale + cz, w, 1.5);
      c.strokeStyle = '#6b7285'; c.lineWidth = 5;
      for (const rc of [-150, -90, -30, 30, 90, 150]) {
        const x = rc * scale + cx;
        c.beginPath(); c.moveTo(x, 8); c.lineTo(x, h - 8); c.stroke();
        const z = rc * scale + cz;
        c.beginPath(); c.moveTo(8, z); c.lineTo(w - 8, z); c.stroke();
      }
      c.beginPath(); c.moveTo(cx, (38) * scale + cz); c.lineTo(cx, h - 8); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.font = 'bold 13px sans-serif';
      c.fillText('QUARTIER NORD', 24, 34);
      c.fillText('CENTRE-VILLE', (cx - 35), (cz - 20));
      c.fillText('MARCHE / PORT', 430, 520);
      c.fillText('PARC MUNICIPAL', 430, 150);
      c.fillText('QUARTIER OUEST', 24, (cz + 10));
      c.fillText('QUARTIER EST', 500, (cz + 10));
      for (const n of this.npcs) {
        c.fillStyle = n.kind === 'warp' ? '#818cf8' : (n.state === 'ready' ? '#22c55e' : (n.state === 'active' ? '#38bdf8' : '#facc15'));
        const x = n.position.x * scale + cx;
        const z = n.position.z * scale + cz;
        c.fillRect(x - 4, z - 4, 8, 8);
        c.fillStyle = '#dbe4ff';
        c.font = '10px sans-serif';
        c.fillText(this.npcName(n.id).split(' ')[0], x + 6, z - 4);
      }
    }

    for (const g of world.gates) {
      c.fillStyle = g.colorCss || '#7c3aed';
      const x = g.position.x * scale + cx;
      const z = (g.position.z - zOff) * scale + cz;
      c.beginPath(); c.arc(x, z, 6, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#f5d0fe';
      c.font = '10px sans-serif';
      c.fillText('Niv.' + (g.level || 1), x + 8, z + 3);
    }

    for (const e of this.enemies) {
      if (!e.alive) continue;
      c.fillStyle = e.isBoss ? '#ff00ff' : '#ff4444';
      const x = e.mesh.position.x * scale + cx;
      const z = (e.mesh.position.z - zOff) * scale + cz;
      const s = e.isBoss ? 8 : 4;
      c.fillRect(x - s / 2, z - s / 2, s, s);
    }

    const px = this.player.position.x * scale + cx;
    const pz = (this.player.position.z - zOff) * scale + cz;
    const ang = this.player.yaw;
    c.fillStyle = '#00ff88';
    c.beginPath(); c.arc(px, pz, 6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(px, pz); c.lineTo(px + Math.sin(ang) * 14, pz + Math.cos(ang) * 14); c.stroke();

    const q = this.questSystem.current();
    if (q) {
      c.fillStyle = 'rgba(0,0,0,0.55)';
      c.fillRect(10, h - 34, w - 20, 24);
      c.fillStyle = '#fbbf24';
      c.font = '12px sans-serif';
      const giver = this.npcName(q.giver);
      const obj = (!q.accepted) ? ('Objectif: parler a ' + giver) : (q.ready ? ('Objectif: recompense chez ' + giver) : ('Objectif: ' + q.desc + ' (' + q.progress + '/' + q.target + ')'));
      c.fillText(obj, 18, h - 18);
    }

    c.fillStyle = '#ffffff'; c.font = '14px sans-serif';
    c.fillText(this.inDungeon
      ? ('Donjon « ' + (this.dungeonName || this.dungeonLevel) + ' » Niv. ' + this.dungeonLevel + ' - sortie = portail')
      : ('Carte de ' + this.world.city.name + ' (M) - violet = teleporteur vers les autres villes'), 10, 20);
  }
};
