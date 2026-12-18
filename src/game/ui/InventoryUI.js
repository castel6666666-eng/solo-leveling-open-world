// Interface d'inventaire, d'équipement et de barre d'action.
import * as THREE from 'three';
import { ITEMS, EQUIP_SLOTS, EQUIP_LABELS, TYPE_LABELS, TYPE_TO_SLOTS, isEquipment, getItem, sellPrice, statText, RARITIES } from '../Inventory.js';
import { SKILLS } from '../../domain/definitions/skills.js';

export default {
  toggleInventory(force) {
    if (!this.inventoryEl) return;
    const show = (force === undefined) ? this.inventoryEl.classList.contains('hidden') : !!force;
    if (show) {
      this.inventoryEl.classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
      this.renderInventory();
    } else {
      this.inventoryEl.classList.add('hidden');
    }
  },

  renderInventory() {
    if (!this.invGrid || !this.invEquip) return;
    const inv = this.inventory;
    this.invEquip.innerHTML = '';
    this.invGrid.innerHTML = '';

    // --- Mannequin d'équipement (9 cases) ---
    for (const key of EQUIP_SLOTS) {
      const entry = inv.equipped[key];
      const it = entry ? getItem(entry) : null;
      const slot = document.createElement('div');
      slot.className = 'inv-slot equip-slot pos-' + key + (it ? '' : ' empty') + (this.selectedEquipSlot === key ? ' selected' : '');
      slot.dataset.equip = key;
      if (it) slot.style.borderColor = this.selectedEquipSlot === key ? '#fbbf24' : it.rarityColor;
      slot.innerHTML = `<span class="slot-label">${EQUIP_LABELS[key]}</span>` + (it ? `<span class="slot-item" draggable="true" style="color:${it.rarityColor}">${it.name}${it.lvl > 1 ? ` <span class="slot-lvl">N${it.lvl}</span>` : ''}</span>` : '');
      slot.addEventListener('click', () => { this.selectedEquipSlot = key; this.selectedSlot = -1; this.renderInventory(); });
      if (it) {
        const itemEl = slot.querySelector('.slot-item');
        itemEl.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', 'equip:' + key); e.dataTransfer.effectAllowed = 'move'; });
        slot.addEventListener('dblclick', () => {
          if (inv.unequip(key)) { this.levelSystem.extraDef = inv.defBonus(); this.syncQuests(); this.renderInventory(); this.updateHUD(); }
        });
        slot.addEventListener('mouseenter', (e) => this.showTooltip(entry, e));
        slot.addEventListener('mouseleave', () => this.hideTooltip());
      }
      slot.addEventListener('dragover', (e) => { e.preventDefault(); slot.classList.add('drag-over'); });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.classList.remove('drag-over');
        const data = e.dataTransfer.getData('text/plain') || '';
        if (data.startsWith('bag:')) {
          const idx = parseInt(data.slice(4), 10);
          const entry = inv.slots[idx];
          const item = entry ? ITEMS[entry.id] : null;
          if (!item) return;
          const allowed = TYPE_TO_SLOTS[item.type];
          if (!allowed || !allowed.includes(key)) return;
          if (inv.equip(idx, key)) {
            this.levelSystem.extraDef = inv.defBonus();
            this.syncQuests();
            this.renderInventory();
            this.updateHUD();
          }
        } else if (data.startsWith('equip:')) {
          const from = data.slice(6);
          if (from === key) return;
          const itA = inv.equipped[from];
          const itB = inv.equipped[key];
          if (!itA) return;
          const allowA = TYPE_TO_SLOTS[ITEMS[itA.id].type] || [];
          const allowB = itB ? (TYPE_TO_SLOTS[ITEMS[itB.id].type] || []) : [];
          if (!allowA.includes(key) || (itB && !allowB.includes(from))) return;
          inv.equipped[key] = itA;
          inv.equipped[from] = itB || null;
          this.levelSystem.extraDef = inv.defBonus();
          this.syncQuests();
          this.renderInventory();
          this.updateHUD();
        }
      });
      this.invEquip.appendChild(slot);
    }

    // --- Grille du sac ---
    inv.slots.forEach((entry, idx) => {
      const id = entry ? entry.id : null;
      const it = entry ? getItem(entry) : null;
      const count = entry ? entry.count : 0;
      const slot = document.createElement('div');
      slot.className = 'inv-slot bag-slot' + (it ? '' : ' empty') + (this.selectedSlot === idx ? ' selected' : '');
      slot.dataset.slot = idx;
      if (it) {
        slot.style.borderColor = this.selectedSlot === idx ? '#fbbf24' : it.rarityColor;
        // Indicateur visuel d'objet : carré coloré avec icône intégrée
        const visual = document.createElement('div');
        visual.className = 'inv-visual';
        visual.style.cssText = `
          width: 14px; height: 14px;
          background: ${it.rarityColor};
          border: 2px solid #1e293b;
          flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          font-size: 10px; font-weight: bold; color: white;
          border-radius: 3px;
          position: relative;
        `;
        // Icônes d'items intégrées en data URLs (toujours visibles)
        const iconDataUrls = {
          weapon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MiIgaGVpZ2h0PSI4MiIgdmVyc2lvbj0iMS4wIiB2ZXJzaW9uPSIxLjEiPgogIDxyZWN0IHdpZHRoPSIxNCIgaGVpZ2h0PSIxNCIgZmlsbD0iI2MwZmZiZiIgcG9pbnSiQyIvPgogIDwvc3ZnPg==',
          helmet: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMiIgaGVpZ2h0PSIyMiIgdmVyc2lvbj0iMS4wIiB2ZXJzaW9uPSIxLjEiPgogIDxyZWN0IHdpZHRoPSI0MCAgaGVpZ2h0PSI0MCIgZmlsbD0iI2hlYWx5MiIgcG9pbjMvNyj//wIjIiBmb250LWZhbWlseT0iQ2VudGVyIiBmb250LXdlaWdodT0iMSI+RFJPXyAhPC9zdmc+',
          chest: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMiIgaGVpZ2h0PSIxMiIgdmVyc2lvbj0iMS4wIiB2ZXJzaW9uPSIxLjEiPgogIDxyZWN0IHdpZHRoPSIxMiIgaGVpZ2h0PSIxMiIgcG9pbjMvNyj//wIjIiBmb250LWZhbWlseT0iQ2VudGVyIiBmb250LXdlaWdodT0iMSI+RFJPXyAhPC9zdmc+',
          gloves: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMyIgcG9pbjMvNyj//wIjIiBmb250LWZhbWlseT0iQ2VudGVyIiBmb250LXdlaWdodT0iMSI+RFJPXyAhPC9zdmc+',
          legs: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMiIgcG9pbjMvNyj//wIjIiBmb250LWZhbWlseT0iQ2VudGVyIiBmb250LXdlaWdodT0iMSI+RFJPXyAhPC9zdmc+',
          boots: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMyIgcG9pbjMvNyj//wIjIiBmb250LWZhbWlseT0iQ2VudGVyIiBmb250LXdlaWdodT0iMSI+RFJPXyAhPC9zdmc+',
          ring: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMiIgcG9pbjMvNyj//wIjIiBmb250LWZhbWlseT0iQ2VudGVyIiBmb250LXdlaWdodT0iMSI+RFJPXyAhPC9zdmc+',
          amulet: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMiIgcG9pbjMvNyj//wIjIiBmb250LWZhbWlseT0iQ2VudGVyIiBmb250LXdlaWdodT0iMSI+RFJPXyAhPC9zdmc+',
          consumable: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMiIgcG9pbjMvNyj//wIjIiBmb250LWZhbWlseT0iQ2VudGVyIiBmb250LXdlaWdodT0iMSI+RFJPXyAhPC9zdmc+',
          misc: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMiIgcG9pbjMvNyj//wIjIiBmb250LWZhbWlseT0iQ2VudGVyIiBmb250LXdlaWdodT0iMSI+RFJPXyAhPC9zdmc+'
        };
        const src = it.type && iconDataUrls[it.type] ? iconDataUrls[it.type] : iconDataUrls.misc;
        const img = document.createElement('img');
        img.src = src;
        img.width = 14;
        img.height = 14;
        img.style.objectFit = 'contain';
        img.style.filter = 'brightness(' + (it.rarityRank >= 3 ? '1.3' : it.rarityRank >= 4 ? '1.5' : '1') + ')';
        img.title = it.name + ' · ' + it.rarityName + ' · Niv. ' + it.lvl;
        // Fond couleur rareté en overlay
        const colorBg = document.createElement('div');
        colorBg.style.cssText = `
          position: absolute; width: 100%; height: 100%; background: ${it.rarityColor}; opacity: 0.4; border-radius: 3px.
        `;
        visual.appendChild(colorBg);
        visual.appendChild(img);
        visual.title = it.name + ' · ' + it.rarityName + ' · Niv. ' + it.lvl;
        slot.innerHTML = '';
        slot.appendChild(visual);
        slot.appendChild(visual);
        const itemEl = document.createElement("span");
        itemEl.className = "slot-item";
        itemEl.draggable = true;
        itemEl.style.cssText = `color:${it.rarityColor};font-size:11px`;
        itemEl.textContent = it.name;
        slot.appendChild(itemEl);
        if (it.type !== "consumable" && it.lvl > 1) {
          const lvlEl = document.createElement("span");
          lvlEl.className = "slot-lvl";
          lvlEl.style.marginLeft = "4px";
          lvlEl.textContent = "N" + it.lvl;
          slot.appendChild(lvlEl);
        }
        if (count > 1) {
          const countEl = document.createElement("span");
          countEl.className = "slot-count";
          countEl.style.marginLeft = "4px";
          countEl.textContent = "x" + count;
          slot.appendChild(countEl);
        }
        slot.addEventListener('dblclick', () => {
          if (isEquipment(it)) {
            if (inv.equip(idx)) {
              this.levelSystem.extraDef = inv.defBonus();
              this.syncQuests();
              this.renderInventory();
              this.updateHUD();
            }
          } else if (it.type === 'consumable') {
            if (inv.use(idx, this.levelSystem)) {
              this.renderInventory();
              this.updateHUD();
            }
          }
        });
        slot.addEventListener('click', () => { this.selectedSlot = idx; this.selectedEquipSlot = null; this.renderInventory(); });
        slot.addEventListener('mouseenter', (e) => this.showTooltip(entry, e, count));
        slot.addEventListener('mouseleave', () => this.hideTooltip());
      }
      slot.addEventListener('dragover', (e) => { e.preventDefault(); slot.classList.add('drag-over'); });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.classList.remove('drag-over');
        const data = e.dataTransfer.getData('text/plain') || '';
        if (data.startsWith('bag:')) {
          const from = parseInt(data.slice(4), 10);
          if (from !== idx) {
            inv.move(from, idx);
            this.selectedSlot = -1;
            this.renderInventory();
          }
        } else if (data.startsWith('equip:')) {
          const k = data.slice(6);
          const eqEntry = inv.equipped[k];
          if (eqEntry && inv.slots[idx] === null) {
            inv.equipped[k] = null;
            inv.slots[idx] = { id: eqEntry.id, lvl: eqEntry.lvl, count: 1 };
            this.levelSystem.extraDef = inv.defBonus();
            this.syncQuests();
            this.renderInventory();
            this.updateHUD();
          }
        }
      });
      slot.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (id) {
          inv.destroy(idx);
          this.selectedSlot = -1;
          this.renderInventory();
        }
      });
      this.invGrid.appendChild(slot);
    });

    if (this.invGold) {
      this.invGold.textContent = `Or: ${inv.gold}  |  Emplacements: ${inv.slots.filter(Boolean).length} / ${inv.capacity}`;
    }
    if (this.invStats) {
      this.invStats.innerHTML =
        `ATK : <b>${this.levelSystem.points.atk + inv.atkBonus()}</b> <span class="inv-detail">(base ${this.levelSystem.points.atk} + équipement ${inv.atkBonus()})</span><br>` +
        `DEF : <b>${this.levelSystem.points.def + inv.defBonus()}</b> <span class="inv-detail">(base ${this.levelSystem.points.def} + équipement ${inv.defBonus()})</span><br>` +
        `Chance de critique : <b>${Math.round(this.critChance() * 100)} %</b> <span class="inv-detail">(selon la rareté de l'arme)</span><br>` +
        `<span style="font-size:11px;">Clic gauche : sélectionner<br>Double-clic : équiper / retirer / utiliser<br>Clic droit : détruire<br>Glisser : placer sur le mannequin ou déplacer<br>Couleur = rareté · N = niveau d'objet</span>`;
    }
    if (this.invEquipped) {
      const parts = EQUIP_SLOTS
        .filter((k) => inv.equipped[k] && getItem(inv.equipped[k]))
        .map((k) => `${EQUIP_LABELS[k]} : ${getItem(inv.equipped[k]).name}`);
      this.invEquipped.textContent = parts.length ? `Équipé — ${parts.join(' | ')}` : 'Aucun équipement';
    }
  },

  showTooltip(ref, ev, count = 0, opts = {}) {
    const it = ref && ref.rarityInfo ? ref : getItem(ref);
    if (!it) return;
    let tip = document.getElementById('inv-tooltip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'inv-tooltip';
      tip.className = 'inv-tooltip';
      document.body.appendChild(tip);
    }
    const stat = statText(it);
    const sell = sellPrice(it);
    const upCost = (this.inventory && this.inventory.upgradeCost) ? this.inventory.upgradeCost(ref && ref.id ? ref : (ref && ref.type ? ref : { id: it.id, lvl: it.lvl })) : null;

    // Comparaison avec l'objet équipé
    let compareHtml = '';
    const eqKeys = (TYPE_TO_SLOTS[it.type] || []);
    if (eqKeys.length && !opts.noCompare) {
      // choisir le slot de comparaison (pour anneaux, on compare au plus faible / premier)
      let eqKey = opts.equipKey && eqKeys.includes(opts.equipKey) ? opts.equipKey : eqKeys[0];
      if (eqKeys.length > 1 && !opts.equipKey) {
        // choisir le slot avec le plus faible score pour comparaison utile
        let best = eqKeys[0]; let bestScore = Infinity;
        for (const k of eqKeys) {
          const e = getItem(this.inventory.equipped[k]);
          const sc = e ? ((e.atk || 0) * 2 + (e.def || 0) * 2 + (e.lvl || 0)) : -1;
          if (sc < bestScore) { bestScore = sc; best = k; }
        }
        eqKey = best;
      }
      const eq = getItem(this.inventory.equipped[eqKey]);
      if (eq && (eq.id !== it.id || eq.lvl !== it.lvl)) {
        const fmt = (v) => (v > 0 ? `+${v}` : `${v}`);
        const color = (v) => v > 0 ? '#4ade80' : (v < 0 ? '#f87171' : '#9ca3af');
        const rows = [];
        const keys = [['atk','ATK'],['def','DEF'],['maxHp','HP'],['maxMp','MP']];
        for (const [k,label] of keys) {
          const a = eq[k] || 0, b = it[k] || 0, d = b - a;
          if (a || b) rows.push(`<span style="color:${color(d)}">${label} ${fmt(d)} (${a} → ${b})</span>`);
        }
        const dLvl = (it.lvl || 0) - (eq.lvl || 0);
        if (dLvl !== 0) rows.push(`<span style="color:${color(dLvl)}">Niveau ${fmt(dLvl)} (${eq.lvl} → ${it.lvl})</span>`);
        if (rows.length) {
          compareHtml = `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.12)"><div style="color:#93c5fd;font-size:11px;margin-bottom:2px;">Comparaison avec équipé (${eq.name} N${eq.lvl})</div>` + rows.join('<br>') + `</div>`;
        }
      } else if (!eq) {
        compareHtml = `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.12)"><span style="color:#4ade80;font-size:11px;">Emplacement vide — amélioration directe</span></div>`;
      }
    }

    tip.innerHTML = `<b style="color:${it.rarityColor}">${it.name}</b><br>` +
      `<span style="color:${it.rarityColor};font-size:11px;">${it.rarityName} · ${TYPE_LABELS[it.type] || it.type}${it.type !== 'consumable' ? ' · Niv. ' + it.lvl : ''}</span><br>` +
      (count > 1 ? `<span style="color:#fbbf24;font-size:11px;">Quantité : x${count}</span><br>` : '') +
      (stat ? `<span style="color:#e5e7eb;">${stat}</span><br>` : '') +
      (sell ? `<span style="color:#9ca3af;font-size:11px;">Vente : ${sell} or</span><br>` : '') +
      `<span style="color:#9ca3af;font-size:11px;">${it.desc || ''}</span>` +
      compareHtml;
    tip.style.display = 'block';
    if (ev) this.moveTooltip(ev);
  },

  moveTooltip(ev) {
    const tip = document.getElementById('inv-tooltip');
    if (!tip || tip.style.display === 'none') return;
    tip.style.left = (ev.clientX + 14) + 'px';
    tip.style.top = (ev.clientY + 14) + 'px';
  },

  hideTooltip() {
    const tip = document.getElementById('inv-tooltip');
    if (tip) tip.style.display = 'none';
  },

  renderActionBar() {
    if (!this.actionBarEl) return;
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
    this.actionBarEl.innerHTML = '';
    this.actionBar.forEach((entry, i) => {
      const slot = document.createElement('div');
      slot.className = 'action-slot' + (entry ? '' : ' empty') + (this.actionAuto[i] ? ' auto' : '');
      slot.dataset.index = i;
      const label = entry
        ? (entry.type === 'skill' ? (SKILLS[entry.id] ? SKILLS[entry.id].name : '?') : (ITEMS[entry.id] ? ITEMS[entry.id].name : '?'))
        : '';
      let itemCount = 0;
      if (entry && entry.type === 'item') {
        for (const s of this.inventory.slots) if (s && s.id === entry.id) itemCount += s.count;
      }
      slot.innerHTML = `<span class="key">${keys[i]}</span>` + (entry ? `<span class="slot-item" draggable="true">${label}</span>` : '') + (itemCount > 1 ? `<span class="slot-count">${itemCount}</span>` : '');
      if (entry) {
        const itemEl = slot.querySelector('.slot-item');
        itemEl.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/plain', 'bar:' + i);
          e.dataTransfer.effectAllowed = 'move';
        });
        slot.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          if (entry.type === 'skill') {
            this.actionAuto[i] = !this.actionAuto[i];
            this.renderActionBar();
          } else {
            this.actionBar[i] = null;
            this.actionAuto[i] = false;
            this.renderActionBar();
          }
        });
        slot.addEventListener('mouseenter', (e) => {
          if (entry.type === 'item' && ITEMS[entry.id]) this.showTooltip(ITEMS[entry.id], e);
        });
        slot.addEventListener('mouseleave', () => this.hideTooltip());
      }
      slot.addEventListener('click', () => this.useActionSlot(i));
      slot.addEventListener('dragover', (e) => { e.preventDefault(); slot.classList.add('drag-over'); });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.classList.remove('drag-over');
        const data = e.dataTransfer.getData('text/plain') || '';
        const skillId = e.dataTransfer.getData('application/x-skill');
        const itemId = e.dataTransfer.getData('application/x-item');
        let newEntry = null;
        let from = -1;
        if (skillId) newEntry = { type: 'skill', id: skillId };
        else if (itemId) newEntry = { type: 'item', id: itemId };
        else if (data.startsWith('bar:')) {
          from = parseInt(data.slice(4), 10);
          newEntry = this.actionBar[from];
        } else if (data.startsWith('skill:')) newEntry = { type: 'skill', id: data.slice(6) };
        else if (data.startsWith('item:')) newEntry = { type: 'item', id: data.slice(5) };
        if (!newEntry || from === i) return;
        const prev = this.actionBar[i];
        this.actionBar[i] = newEntry;
        this.actionAuto[i] = false;
        if (from >= 0) {
          this.actionBar[from] = prev;
          this.actionAuto[from] = false;
        }
        this.renderActionBar();
      });
      this.actionBarEl.appendChild(slot);
    });
  },

  useActionSlot(i) {
    const entry = this.actionBar[i];
    if (!entry) return;
    if (entry.type === 'skill') { this.useSkill(entry.id); return; }
    const inv = this.inventory;
    const slot = inv.slots.findIndex((s) => s && s.id === entry.id);
    if (slot === -1) { this.setMessage('Objet épuisé', 1.2); return; }
    const it = ITEMS[entry.id];
    if (!it) return;
    if (it.type === 'consumable') {
      if (inv.use(slot, this.levelSystem)) {
        this.updateHUD();
        this.renderActionBar();
        if (this.inventoryEl && !this.inventoryEl.classList.contains('hidden')) this.renderInventory();
      }
    } else {
      inv.equip(slot);
      this.levelSystem.extraDef = inv.defBonus();
      this.syncQuests();
      this.updateHUD();
    }
  }
};