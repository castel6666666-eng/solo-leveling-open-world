// Fenêtre des compétences : arbre (actifs + passifs) et statistiques.
import { SKILLS, SKILL_BRANCHES } from '../../domain/definitions/skills.js';

const NODE_W = 156;
const NODE_H = 64;
const GAP_X = 42;
const GAP_Y = 44;
const TOP = 26;
const BAR_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];

function prereqMet(ls, sk) {
  if (!sk.prereq) return true;
  for (const [pid, plvl] of Object.entries(sk.prereq)) {
    if ((ls.skills[pid] || 0) < plvl) return false;
  }
  return true;
}

function nodePos(sk) {
  return {
    x: sk.branch * (NODE_W + GAP_X),
    y: TOP + sk.row * (NODE_H + GAP_Y),
  };
}

export default {
  toggleSkills(force) {
    if (!this.skillsOverlay) return;
    const show = (force === undefined) ? this.skillsOverlay.style.display === 'none' : !!force;
    if (show) {
      this.skillsOverlay.style.display = 'flex';
      if (document.pointerLockElement) document.exitPointerLock();
      this.renderSkills();
    } else {
      this.skillsOverlay.style.display = 'none';
    }
  },

  upgradeSkill(id) {
    const sk = SKILLS[id];
    if (!sk) return;
    const ls = this.levelSystem;
    const lvl = ls.skills[id] || 0;
    if (ls.skillPoints <= 0) return;
    if (lvl >= sk.maxLevel) return;
    if (!prereqMet(ls, sk)) return;
    ls.skillPoints--;
    ls.skills[id] = lvl + 1;
    // Les passifs (PV, PM, ATQ) passent par recalcDerived.
    ls.recalcDerived(false);
    if (this.audio) this.audio.play('pickup');
    this.updateHUD();
    this.renderSkills();
    this.saveGame();
  },

  placeSkillOnBar(id) {
    const sk = SKILLS[id];
    if (!sk || sk.type !== 'active') return;
    if ((this.levelSystem.skills[id] || 0) <= 0) return;
    const bar = this.actionBar;
    if (bar.some((e) => e && e.type === 'skill' && e.id === id)) {
      this.setMessage("Déjà sur la barre d'action", 1.4);
      return;
    }
    const idx = bar.findIndex((e) => !e);
    if (idx === -1) { this.setMessage("Barre d'action pleine", 1.4); return; }
    bar[idx] = { type: 'skill', id };
    this.actionAuto[idx] = false;
    this.renderActionBar();
    this.saveGame();
    this.setMessage(`${sk.name} placée sur la touche ${BAR_KEYS[idx]}`, 1.8);
  },

  renderSkills() {
    const ls = this.levelSystem;
    const sp = document.getElementById('skill-points');
    if (sp) sp.textContent = `Points compétence (JP) : ${ls.skillPoints} | Points stats : ${ls.statPoints || 0}`;
    const list = document.getElementById('skill-list');
    if (!list) return;
    list.innerHTML = '';

    // --- Arbre de compétences ---
    const layout = document.createElement('div');
    layout.className = 'skill-layout';

    const treePane = document.createElement('div');
    treePane.className = 'skill-tree-pane';
    const cols = SKILL_BRANCHES.length;
    const rows = Math.max(...Object.values(SKILLS).map((s) => s.row)) + 1;
    const treeW = cols * NODE_W + (cols - 1) * GAP_X;
    const treeH = TOP + rows * NODE_H + (rows - 1) * GAP_Y;
    const tree = document.createElement('div');
    tree.className = 'skill-tree';
    tree.style.width = treeW + 'px';
    tree.style.height = treeH + 'px';

    // Titres des branches (colonnes)
    const heads = document.createElement('div');
    heads.className = 'skill-branch-heads';
    heads.style.height = TOP + 'px';
    SKILL_BRANCHES.forEach((b, i) => {
      const h = document.createElement('div');
      h.className = 'skill-branch-head';
      h.textContent = b.name;
      h.style.left = i * (NODE_W + GAP_X) + 'px';
      h.style.width = NODE_W + 'px';
      h.style.color = b.color;
      heads.appendChild(h);
    });
    tree.appendChild(heads);

    // Liens entre prérequis (SVG derrière les nœuds)
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'skill-lines');
    svg.setAttribute('width', treeW);
    svg.setAttribute('height', treeH);
    svg.setAttribute('viewBox', `0 0 ${treeW} ${treeH}`);
    for (const id of Object.keys(SKILLS)) {
      const sk = SKILLS[id];
      if (!sk.prereq) continue;
      const to = nodePos(sk);
      for (const [pid, plvl] of Object.entries(sk.prereq)) {
        const src = SKILLS[pid];
        if (!src) continue;
        const from = nodePos(src);
        const met = (ls.skills[pid] || 0) >= plvl;
        const line = document.createElementNS(ns, 'line');
        line.setAttribute('x1', from.x + NODE_W / 2);
        line.setAttribute('y1', from.y + NODE_H);
        line.setAttribute('x2', to.x + NODE_W / 2);
        line.setAttribute('y2', to.y);
        line.setAttribute('stroke', met ? '#a855f7' : '#374151');
        line.setAttribute('stroke-width', met ? 3 : 2);
        if (!met) line.setAttribute('stroke-dasharray', '6 5');
        svg.appendChild(line);
      }
    }
    tree.appendChild(svg);

    // Nœuds
    if (!SKILLS[this.skillSelected]) this.skillSelected = 'dash';
    const selectedId = this.skillSelected;
    for (const id of Object.keys(SKILLS)) {
      const sk = SKILLS[id];
      const lvl = ls.skills[id] || 0;
      const ok = prereqMet(ls, sk);
      const pos = nodePos(sk);
      const node = document.createElement('div');
      node.className = 'skill-node'
        + (lvl > 0 ? ' learned' : '')
        + (ok ? '' : ' locked')
        + (lvl >= sk.maxLevel ? ' maxed' : '')
        + (id === selectedId ? ' selected' : '')
        + (ok && lvl > 0 && lvl < sk.maxLevel && ls.skillPoints > 0 ? ' available' : '');
      node.style.left = pos.x + 'px';
      node.style.top = pos.y + 'px';
      node.dataset.skill = id;
      node.innerHTML = `<div class="skill-node-top"><span class="skill-node-type ${sk.type}">${sk.type === 'passive' ? 'PASSIF' : 'ACTIF'}</span><span class="skill-node-lvl">${lvl}/${sk.maxLevel}</span></div><div class="skill-node-name">${sk.name}</div>`;
      if (sk.type === 'active' && lvl > 0) {
        node.draggable = true;
        node.classList.add('draggable');
        node.title = "Glisser sur la barre d'action";
        node.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/plain', 'skill:' + id);
          e.dataTransfer.setData('application/x-skill', id);
          e.dataTransfer.effectAllowed = 'copy';
        });
      }
      node.addEventListener('click', () => { this.skillSelected = id; this.renderSkills(); });
      tree.appendChild(node);
    }
    treePane.appendChild(tree);
    layout.appendChild(treePane);

    // --- Panneau de détail du nœud sélectionné ---
    const sk = SKILLS[selectedId];
    const lvl = ls.skills[selectedId] || 0;
    const ok = prereqMet(ls, sk);
    const isMax = lvl >= sk.maxLevel;
    const canUp = ls.skillPoints > 0 && !isMax && ok;
    const branch = SKILL_BRANCHES[sk.branch] || {};
    const detail = document.createElement('div');
    detail.className = 'skill-detail';
    let html = `<h3>${sk.name}</h3>`;
    html += `<div class="skill-detail-type">${sk.type === 'passive' ? 'Passif' : 'Actif'} · Branche ${branch.name || ''} · Niveau ${lvl}/${sk.maxLevel}</div>`;
    html += `<div class="skill-detail-desc">${sk.desc}</div>`;
    if (sk.type === 'active') html += `<div class="skill-detail-desc">Coût : ${sk.mpCost} PM</div>`;
    if (lvl > 0) html += `<div class="skill-effect">Niveau actuel : ${sk.levelText(lvl)}</div>`;
    if (!isMax) html += `<div class="skill-next">${lvl === 0 ? 'Niveau 1' : 'Niveau ' + (lvl + 1)} : ${sk.levelText(lvl + 1)}</div>`;
    if (sk.prereq) {
      const reqs = Object.entries(sk.prereq).map(([pid, plvl]) => {
        const have = ls.skills[pid] || 0;
        const met = have >= plvl;
        const nm = SKILLS[pid] ? SKILLS[pid].name : pid;
        return `<span class="${met ? 'ok' : 'ko'}">${met ? '✓' : '✗'} ${nm} ${plvl}</span>`;
      });
      html += `<div class="skill-prereq">Prérequis : ${reqs.join(' · ')}</div>`;
    }
    detail.innerHTML = html;

    const btn = document.createElement('button');
    btn.className = 'btn primary small';
    btn.textContent = canUp
      ? (lvl === 0 ? 'Apprendre (1 pt)' : 'Améliorer (1 pt)')
      : (isMax ? 'Niveau max' : (!ok ? 'Prérequis manquants' : 'Pas de points'));
    btn.disabled = !canUp;
    btn.addEventListener('click', () => this.upgradeSkill(selectedId));
    detail.appendChild(btn);

    if (sk.type === 'active' && lvl > 0) {
      const btnPlace = document.createElement('button');
      btnPlace.className = 'btn secondary small';
      btnPlace.textContent = "Placer sur la barre";
      btnPlace.addEventListener('click', () => this.placeSkillOnBar(selectedId));
      detail.appendChild(btnPlace);
      const hint = document.createElement('div');
      hint.className = 'skill-hint';
      hint.textContent = "Glissez aussi le nœud sur la barre d'action. Clic droit sur la case : lancer automatique.";
      detail.appendChild(hint);
    } else if (sk.type === 'passive' && lvl > 0) {
      const hint = document.createElement('div');
      hint.className = 'skill-hint';
      hint.textContent = 'Bonus appliqué en permanence.';
      detail.appendChild(hint);
    }
    layout.appendChild(detail);
    list.appendChild(layout);

    // --- Stats Rappelz-like ---
    const statsBox = document.createElement('div');
    statsBox.className = 'skill-stats';
    const st = ls.stats || {};
    const statRows = [
      ['STR', 'str', 'P.Atk / P.Def'],
      ['VIT', 'vit', 'Max HP / P.Def'],
      ['AGI', 'agi', 'Acc / Eva'],
      ['INT', 'int', 'M.Atk / Max MP'],
      ['WIS', 'wis', 'M.Def / MP regen'],
      ['LUK', 'luk', 'Crit / loot'],
    ];
    statsBox.innerHTML = '<div style="color:#fbbf24;font-weight:bold;margin-bottom:6px;">Stats (Rappelz-like)</div>' +
      '<div style="font-size:12px;color:#9ca3af;margin-bottom:8px;">P.Atk ' + ls.getPAtk() + ' · M.Atk ' + ls.getMAtk() + ' · P.Def ' + ls.getPDef() + ' · M.Def ' + ls.getMDef() + ' · Acc ' + ls.getAccuracy() + ' · Eva ' + ls.getEvasion() + ' · Crit ' + ls.getCritRate().toFixed(1) + '%</div>';
    statRows.forEach(([label, key, hint]) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin:4px 0;font-size:13px;';
      row.innerHTML = '<span style="min-width:52px;color:#c4b5fd">' + label + '</span><span style="min-width:34px">' + (st[key] || 0) + '</span><span style="flex:1;color:#9ca3af;font-size:11px">' + hint + '</span>';
      const b = document.createElement('button');
      b.className = 'btn small';
      b.textContent = '+';
      b.disabled = !(ls.statPoints > 0);
      b.addEventListener('click', () => { if (ls.addStat(key, 1)) { this.renderSkills(); this.updateHUD(); this.saveGame(); } });
      row.appendChild(b);
      statsBox.appendChild(row);
    });
    list.appendChild(statsBox);
  },
};
