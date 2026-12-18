import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { World } from './World.js';
import { Player } from './Player.js';
import { Enemy } from './Enemy.js';
import { ShadowAlly } from './ShadowAlly.js';
import { Dungeon } from './Dungeon.js';
import { Npc } from './Npc.js';
import { CITY_DEFS } from '../domain/definitions/cities.js';
import { Input } from './Input.js';
import { LevelSystem } from './LevelSystem.js';
import { QuestSystem } from './QuestSystem.js';
import { AudioManager } from './AudioManager.js';
import { Inventory, ITEMS, EQUIP_SLOTS, EQUIP_LABELS, isEquipment, getItem, statText, rollLoot } from './Inventory.js';
import { SKILLS, skillBonus } from '../domain/definitions/skills.js';
import { EventBus } from '../application/events/EventBus.js';
import { CombatSystem } from '../application/systems/CombatSystem.js';
import { SaveLoadSystem } from '../application/systems/SaveLoadSystem.js';
import { LocalStorageSaveRepository } from '../infrastructure/persistence/LocalStorageSaveRepository.js';
import inventoryUi from './ui/InventoryUI.js';
import skillsUi from './ui/SkillsUI.js';
import mapUi from './ui/MapUI.js';
import settingsUi from './ui/SettingsUI.js';
import combatFx from './CombatFx.js';

// Marchand : objets Ã  l'achat (prix = valeur de l'objet Ã  son niveau de base)
const SHOP_STOCK = [
  { id: 'potion_hp', price: 15 },
  { id: 'potion_mp', price: 20 },
  { id: 'sword_iron', price: 70 },
  { id: 'sword_shadow', price: 200 },
  { id: 'helmet_leather', price: 25 },
  { id: 'helmet_iron', price: 60 },
  { id: 'helmet_guard', price: 95 },
  { id: 'armor_light', price: 40 },
  { id: 'armor_iron', price: 90 },
  { id: 'armor_heavy', price: 160 },
  { id: 'armor_steel', price: 300 },
  { id: 'gloves_leather', price: 25 },
  { id: 'gloves_iron', price: 65 },
  { id: 'gloves_shadow', price: 170 },
  { id: 'legs_leather', price: 25 },
  { id: 'legs_iron', price: 65 },
  { id: 'legs_shadow', price: 160 },
  { id: 'boots_leather', price: 20 },
  { id: 'boots_ranger', price: 60 },
  { id: 'boots_shadow', price: 150 },
  { id: 'ring_atk', price: 130 },
  { id: 'ring_def', price: 120 },
  { id: 'ring_shadow', price: 230 },
  { id: 'amulet_atk', price: 130 },
  { id: 'amulet_def', price: 120 },
];

// Migration des anciennes barres d'action : les entrÃ©es Ã©taient des chaÃ®nes
// ('dash', 'item:potion_hp') au lieu de { type, id }.
function normalizeActionBarEntry(entry) {
  if (!entry) return null;
  if (typeof entry === 'string') {
    return entry.startsWith('item:') ? { type: 'item', id: entry.slice(5) } : { type: 'skill', id: entry };
  }
  if (typeof entry !== 'object') return null;
  if (!entry.type) return entry.id ? { type: 'skill', id: entry.id } : null;
  return entry;
}

export class Game {
  constructor(canvas, models = {}) {
    this.canvas = canvas;
    this.models = models;
    this.state = 'menu';
    this.clock = new THREE.Clock();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.6;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    // HDRI Poly Haven (CC0) pour un Ã©clairage/reflets plus rÃ©alistes
    new RGBELoader().load('/hdr/modern_buildings_night_1k.hdr', (tex) => {
      const pm = new THREE.PMREMGenerator(this.renderer);
      const env = pm.fromEquirectangular(tex).texture;
      this.scene.environment = env;
      this.scene.environmentIntensity = 0.2;
      this.scene.background = env;
      this.scene.backgroundBlurriness = 0.35;
      this.scene.backgroundIntensity = 0.25;
      tex.dispose();
      pm.dispose();
      this.envTexture = env;
      for (const rec of Object.values(this.cities || {})) {
        rec.scene.environment = env;
        rec.scene.environmentIntensity = 0.2;
      }
    });
    this.envTexture = this.scene.environment;

    this.cityScene = this.scene;
    this.composer = new EffectComposer(this.renderer);
    // AnticrÃ©nelage (MSAA) du rendu final : bords du personnage plus nets.
    this.composer.renderTarget1.samples = 4;
    this.composer.renderTarget2.samples = 4;
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    // Seuil plus haut : seuls les Ã©lÃ©ments vraiment lumineux brillent (Ã©vite d'Ã©blouir avec les modÃ¨les clairs).
    const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.22, 0.5, 1.05);
    this.composer.addPass(bloom);
    this.composer.addPass(new OutputPass());

    this.eventBus = new EventBus();
    this.levelSystem = new LevelSystem();
    this.questSystem = new QuestSystem();
    this.audio = new AudioManager();
    this.inventory = new Inventory();
    this.combatSystem = new CombatSystem({ eventBus: this.eventBus, questSystem: this.questSystem, inventory: this.inventory, audio: this.audio });
    this.saveSystem = new SaveLoadSystem(new LocalStorageSaveRepository());
    this.input = new Input(canvas);
    this.dialogOpen = false;
    this.settingsOpen = false;
    this.input.onEscape = () => {
      if (this.dialogOpen) this.closeDialog();
      else if (this.settingsOpen) this.closeSettings();
      else this.togglePause();
    };

    // Villes : chacune a sa scÃ¨ne, son dÃ©cor, ses PNJ et ses portails de donjon.
    this.cities = {};
    this.citySaveStates = {};
    this.cityId = CITY_DEFS[0].id;
    const firstCity = this._buildCity(CITY_DEFS[0], this.scene);
    this.world = firstCity.world;
    this.cityScene = firstCity.scene;
    this.npcs = firstCity.npcs;
    // ModÃ¨le du joueur : le rÃ´deur.
    try { this.player = new Player(this.scene, this.world, this.levelSystem, this.input, this.models.hoodedRogue || this.models.hero, this.audio); } catch (e) { console.error('Player error:', e); this.player = new Player(this.scene, this.world, this.levelSystem, this.input, null, this.audio); }

    this.enemies = [];
    this.inDungeon = false;
    this.transitionCooldown = 0;
    this.dungeonWaveTimer = 0;
    this.dungeon = new Dungeon(1);
    this.dungeonScene = this.dungeon.scene;
    this.dungeonLevel = 1;
    this.dungeonName = '';
    this.dungeonReturn = null;
    this.currentGateId = null;
    this.collapseTimer = 0;
    this.nearNpc = null;
    this.activeNpc = null;
    this.shadows = [];
    this.shadowStock = []; // noms des ombres extraites

    this.messageTimer = 0;
    this.messageText = '';

    this.hud = {
      level: document.getElementById('level'),
      hpBar: document.getElementById('hp-bar'),
      mpBar: document.getElementById('mp-bar'),
      xpBar: document.getElementById('xp-bar'),
      hpText: document.getElementById('hp-text'),
      mpText: document.getElementById('mp-text'),
      xpText: document.getElementById('xp-text'),
      target: document.getElementById('target'),
      message: document.getElementById('message'),
      quest: document.getElementById('quest'),
    };
    this.overlay = document.getElementById('overlay');
    this.pause = document.getElementById('pause');

    this.hudEl = document.getElementById('hud');
    this.inventoryEl = document.getElementById('inventory');
    this.invGrid = document.getElementById('inv-grid');
    this.invEquip = document.getElementById('inv-equip');
    this.invStats = document.getElementById('inv-stats');
    this.invGold = document.getElementById('inv-gold');
    this.invEquipped = document.getElementById('inv-equipped');
    this.selectedSlot = -1;
    this.selectedEquipSlot = null;
    this.actionBar = ['dash', 'aoe', 'heal', 'ultimate', null, null, null, null, null, null, null, null].map((id) => (id ? { type: 'skill', id } : null));
    this.actionAuto = new Array(12).fill(false);
    this.actionTimer = 0;
    this.actionBarEl = document.getElementById('action-bar');
    this.enemyBar = document.getElementById('enemy-bar');
    this.enemyName = document.getElementById('enemy-name');
    this.enemyHpFill = document.getElementById('enemy-hp-fill');
    this.dmgLayer = document.getElementById('dmg-layer');
    this.hurtEl = document.getElementById('hurt-vignette');
    window.addEventListener('mousemove', (e) => this.moveTooltip(e));
    this.renderActionBar();

    const mm = document.getElementById('minimap');
    const mmCanvas = document.createElement('canvas');
    mmCanvas.width = 160; mmCanvas.height = 160;
    mmCanvas.style.width = '160px'; mmCanvas.style.height = '160px';
    mm.appendChild(mmCanvas);
    this.minimapCanvas = mmCanvas;
    this.minimapCtx = mmCanvas.getContext('2d');

    const mapOv = document.createElement('div');
    mapOv.style.cssText = 'position:fixed;inset:0;z-index:15;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.88);';
    const mapCanvas = document.createElement('canvas');
    mapCanvas.width = 640; mapCanvas.height = 640;
    mapCanvas.style.border = '2px solid #7c3aed';
    mapOv.appendChild(mapCanvas);
    document.body.appendChild(mapOv);
    this.mapOverlay = mapOv;
    this.mapCanvas = mapCanvas;
    this.mapCtx = mapCanvas.getContext('2d');

    // drops, projectiles, textes de dÃ©gÃ¢ts et attaques tÃ©lÃ©graphiÃ©es
    this.drops = [];
    this.projectiles = [];
    this.damageTexts = [];
    this.telegraphs = [];
    this.combatTarget = null;
    this.combatTargetTimer = 0;
    this.shake = 0;
    this.shopTab = 'buy';
    this.sparks = [];
    this.sparkGeo = new THREE.SphereGeometry(0.07, 5, 4);
    this._sparkMats = new Map();
    this._autoSaveTimer = 45;

    // death overlay
    const deathOv = document.createElement('div');
    deathOv.style.cssText = 'position:fixed;inset:0;z-index:16;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.85);';
    const deathPanel = document.createElement('div');
    deathPanel.style.cssText = 'background:rgba(10,14,26,0.9);border:1px solid rgba(239,68,68,0.5);border-radius:16px;padding:32px 40px;text-align:center;';
    deathPanel.innerHTML = '<h1 style="color:#ef4444;font-size:36px;">Vous Ãªtes tombÃ©</h1><p id="death-msg" style="color:#9ca3af;margin:12px 0 20px;">Niveau ' + this.levelSystem.level + '</p>';
    const rebirthBtn = document.createElement('button');
    rebirthBtn.className = 'btn primary';
    rebirthBtn.textContent = 'RenaÃ®tre';
    rebirthBtn.addEventListener('click', () => this.respawn());
    deathPanel.appendChild(rebirthBtn);
    deathOv.appendChild(deathPanel);
    document.body.appendChild(deathOv);
    this.deathOverlay = deathOv;

    // skills overlay
    const skillsOv = document.createElement('div');
    skillsOv.style.cssText = 'position:fixed;inset:0;z-index:16;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.88);';
    const skillsPanel = document.createElement('div');
    skillsPanel.className = 'panel skills-panel';
    skillsPanel.innerHTML = '<h1>CompÃ©tences</h1><div id="skill-points" class="skill-points-line"></div><div id="skill-list"></div><button id="btn-skills-close" class="btn primary" style="margin-top:16px;">Fermer (K)</button>';
    skillsOv.appendChild(skillsPanel);
    document.body.appendChild(skillsOv);
    this.skillsOverlay = skillsOv;
    const btnSkillsClose = skillsOv.querySelector('#btn-skills-close');
    if (btnSkillsClose) btnSkillsClose.addEventListener('click', () => this.toggleSkills(false));

    // PNJ dialog overlay (quÃªtes / marchand)
    const npcDialog = document.createElement('div');
    npcDialog.id = 'npc-dialog';
    npcDialog.className = 'overlay hidden';
    npcDialog.style.zIndex = '17';
    npcDialog.innerHTML = '<div class="panel npc-panel"><h2 id="npc-name"></h2><div id="npc-body"></div><button id="npc-close" class="btn secondary">Fermer (Ã‰chap)</button></div>';
    document.body.appendChild(npcDialog);
    this.dialogEl = npcDialog;
    this.dialogNameEl = npcDialog.querySelector('#npc-name');
    this.dialogBodyEl = npcDialog.querySelector('#npc-body');
    const btnNpcClose = npcDialog.querySelector('#npc-close');
    if (btnNpcClose) btnNpcClose.addEventListener('click', () => this.closeDialog());

    // keys
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM') {
        this.mapOverlay.style.display = (this.mapOverlay.style.display === 'none') ? 'flex' : 'none';
      }
      if (e.code === 'KeyI') {
        this.toggleInventory();
      }
      if (e.code === 'KeyK') {
        this.toggleSkills();
      }
      if (e.code === 'KeyE' && this.state === 'playing') {
        if (this.dialogOpen) this.closeDialog();
        else this.tryInteract();
      }
      if (e.code === 'KeyV' && this.state === 'playing') {
        this.summonShadowArmy();
        return;
      }
      if (e.code === 'KeyJ') {
        this.toggleQuestPanel();
        return;
      }
      if (e.code === 'KeyL') {
        this.saveGame();
        this.setMessage('Sauvegarde effectuÃ©e', 1.5);
      }
      if (e.code === 'F3') {
        e.preventDefault();
        this.toggleQuality();
      }
      if (e.code === 'Tab' && this.state === 'playing') {
        e.preventDefault();
        this.cycleLockTarget();
      }
      if (this.state === 'playing') {
        const slotKeys = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
        const si = slotKeys.indexOf(e.code);
        if (si !== -1) { this.useActionSlot(si); }
      }
    });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.composer.setSize(window.innerWidth, window.innerHeight);
    });

    document.getElementById('btn-start').addEventListener('click', () => this.start(false));
    const btnContinue = document.getElementById('btn-continue');
    if (btnContinue) btnContinue.addEventListener('click', () => this.start(true));
    document.getElementById('btn-resume').addEventListener('click', () => this.resume());
    document.getElementById('btn-quit').addEventListener('click', () => this.quitToMenu());
    const btnMute = document.getElementById('btn-mute');
    if (btnMute) btnMute.addEventListener('click', () => { this.audio.ensure(); this.audio.setMuted(!this.audio.muted); btnMute.textContent = this.audio.muted ? 'Muet' : 'Son'; });
    const btnInvClose = document.getElementById('btn-inv-close');
    if (btnInvClose) btnInvClose.addEventListener('click', () => this.toggleInventory(false));
    const btnInvSort = document.getElementById('btn-inv-sort');
    if (btnInvSort) btnInvSort.addEventListener('click', () => { this.inventory.sort(); this.selectedSlot = -1; this.renderInventory(); });
    const btnInvDestroy = document.getElementById('btn-inv-destroy');
    if (btnInvDestroy) btnInvDestroy.addEventListener('click', () => {
      if (this.selectedSlot >= 0 && this.inventory.slots[this.selectedSlot]) {
        this.inventory.destroy(this.selectedSlot);
        this.selectedSlot = -1;
        this.renderInventory();
      }
    });


    // ParamÃ¨tres (pause) : sensibilitÃ©, volume, qualitÃ©.
    this.settingsEl = document.getElementById('settings');
    const btnSettings = document.getElementById('btn-settings');
    if (btnSettings) btnSettings.addEventListener('click', () => this.openSettings());
    const btnSettingsClose = document.getElementById('btn-settings-close');
    if (btnSettingsClose) btnSettingsClose.addEventListener('click', () => this.closeSettings());
    this.setSensInput = document.getElementById('set-sens');
    this.setSensVal = document.getElementById('set-sens-val');
    this.setVolInput = document.getElementById('set-vol');
    this.setVolVal = document.getElementById('set-vol-val');
    this.btnQuality = document.getElementById('btn-quality');
    if (this.setSensInput) this.setSensInput.addEventListener('input', () => {
      this.settings.sensitivity = parseFloat(this.setSensInput.value) || 1;
      this.applySettings(); this.saveSettings(); this.syncSettingsUI();
    });
    if (this.setVolInput) this.setVolInput.addEventListener('input', () => {
      this.settings.volume = parseInt(this.setVolInput.value, 10) || 0;
      this.audio.ensure(); this.applySettings(); this.saveSettings(); this.syncSettingsUI();
    });
    if (this.btnQuality) this.btnQuality.addEventListener('click', () => { this.toggleQuality(); this.syncSettingsUI(); });
    this.loadSettings();

    // continue button visibility
    this.updateContinueButton();

    this.loop = this.loop.bind(this);
  }

  updateContinueButton() {
    const btn = document.getElementById('btn-continue');
    if (!btn) return;
    const save = this.saveSystem.loadGame();
    btn.style.display = save ? 'inline-block' : 'none';
  }

  // Construit une ville (scÃ¨ne + dÃ©cor + PNJ) et la garde en mÃ©moire.
  _buildCity(def, scene = null) {
    if (this.cities[def.id]) return this.cities[def.id];
    const s = scene || new THREE.Scene();
    if (this.envTexture) {
      s.environment = this.envTexture;
      s.environmentIntensity = 0.2;
    }
    const world = new World(s, def);
    world.renderer = this.renderer;
    const npcs = (def.npcs || []).map((n) => new Npc(s, world, n, this.models));
    const rec = { def, scene: s, world, npcs, respawns: [] };
    this.cities[def.id] = rec;
    return rec;
  }

  // RÃ©cupÃ¨re une ville ; la construit au premier voyage et applique son Ã©tat sauvegardÃ©.
  _getCity(id) {
    let rec = this.cities[id];
    if (!rec) {
      const def = CITY_DEFS.find((c) => c.id === id) || CITY_DEFS[0];
      rec = this._buildCity(def);
      if (this.citySaveStates[id]) {
        this._applyCityState(rec, this.citySaveStates[id]);
        delete this.citySaveStates[id];
      }
      if (def.id !== CITY_DEFS[0].id) rec.world.loadCityKit().catch((e) => console.warn('city-kit:', e));
    }
    return rec;
  }

  _applyCityState(rec, state) {
    rec.world.applyGateState(state.gates || []);
    rec.respawns = (state.respawns || []).map((r) => ({ def: { ...r.def }, timer: Math.max(1, r.timer || 5) }));
  }

  // Bascule la scÃ¨ne active sur une ville (sans dÃ©placer le joueur).
  _switchCity(id) {
    const rec = this._getCity(id);
    if (this.player.mesh.parent) this.player.mesh.parent.remove(this.player.mesh);
    rec.scene.add(this.player.mesh);
    this.cityId = rec.def.id;
    this.world = rec.world;
    this.cityScene = rec.scene;
    this.npcs = rec.npcs;
    this.scene = rec.scene;
    if (this.renderPass) this.renderPass.scene = rec.scene;
    this.player.world = rec.world;
    return rec;
  }

  // Voyage entre villes via le PNJ tÃ©lÃ©porteur.
  travelTo(cityId) {
    if (this.inDungeon) return;
    const def = CITY_DEFS.find((c) => c.id === cityId);
    if (!def) return;
    if (cityId === this.cityId) { this.closeDialog(); return; }
    this.closeDialog();
    this.clearEnemies();
    this.clearDropsAndProjectiles();
    this._switchCity(cityId);
    this.player.spawn();
    this.player.yaw = 0;
    this.player.velocity.set(0, 0, 0);
    this.player.mesh.rotation.y = 0;
    this.transitionCooldown = 1.5;
    this.cityHordeTimer = 25;
    if (def.area) {
      // ÃŽle de Jeju : les monstres attaquent directement, sans portail.
      this.spawnCityHorde(true);
      this.setMessage(`${def.name} â€” ${def.subtitle} : les monstres attaquent !`, 3.5);
    } else {
      this.setMessage(`Bienvenue Ã  ${def.name} â€” ${def.subtitle}`, 3);
    }
    this.audio.play('portal');
    this.updateHUD();
    this.updateQuestHUD();
    this.saveGame();
  }

  clearEnemies() {
    for (const e of this.enemies) {
      if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh);
    }
    this.enemies = [];
    this.clearShadows();
  }

  clearShadows() {
    for (const s of this.shadows) s.remove();
    this.shadows = [];
  }

  // RelÃ¨ve l'ennemi vaincu comme ombre alliÃ©e (max 3, durÃ©e limitÃ©e).
  raiseShadow(e) {
    const _sName = (e && (e.name || e.kind)) || 'Ombre';
    if (!this.shadowStock) this.shadowStock = [];
    if (e && !this.shadowStock.includes(_sName) && this.shadowStock.length < 6) this.shadowStock.push(_sName);
    if (!e || e._killedByAlly) return;
    while (this.shadows.length >= 3) {
      const old = this.shadows.shift();
      if (old) old.remove();
    }
    const boss = !!e.isBoss;
    const duration = boss ? 30 : 20;
    const atk = Math.max(8, Math.round(this.levelSystem.points.atk * 0.55 + (e.baseAtk || e.stats.atk || 8) * 0.35));
    this.shadows.push(new ShadowAlly(this.scene, this.inDungeon ? this.dungeon : this.world, e.mesh.position.clone(), e.template, {
      atk, duration, scale: Math.min(1.25, (e.scale || 1) * 0.95), speed: boss ? 3.4 : 5.0,
    }));
    this.audio.play('shadow');
    if (e && e.mesh) this.spawnDamageText(e.mesh.position.clone().add(new THREE.Vector3(0,2.2,0)), 'ARISE', 'crit');
    this.setMessage(`ARISE : ombre ${_sName} extraite (${duration}s)`, 1.8);
  }

  clearDropsAndProjectiles() {
    for (const d of this.drops) if (d.mesh && d.mesh.parent) d.mesh.parent.remove(d.mesh);
    for (const p of this.projectiles) if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    for (const t of this.telegraphs) if (t.group && t.group.parent) t.group.parent.remove(t.group);
    for (const t of this.damageTexts) if (t.el) t.el.remove();
    for (const s of this.sparks) if (s.mesh && s.mesh.parent) s.mesh.parent.remove(s.mesh);
    this.drops = [];
    this.projectiles = [];
    this.telegraphs = [];
    this.damageTexts = [];
    this.sparks = [];
    this.combatTarget = null;
  }

  spawnDungeonWave(initial = false) {
    if (!this.inDungeon) return;
    const lvl = this.dungeonLevel;
    const kinds = initial
      ? ['goblin', 'shadow', 'goblin2', 'shadow', 'wolf', 'ghost', 'goblin2', 'shadow', 'wolf', 'goblin2', 'shadow', 'wolf', 'goblin', 'mage', 'shadow', 'goblin2']
      : ['shadow', 'goblin', 'wolf', 'ghost', 'goblin2', 'shadow', 'wolf', 'mage'];
    const count = initial ? 20 : 6;
    for (let i = 0; i < count; i++) {
      const point = this.dungeon.randomPoint(this.player.position, 10);
      const mobLvl = lvl + (i % 3 === 0 ? 1 : 0);
      this.enemies.push(new Enemy(this.dungeonScene, this.dungeon, point, kinds[i % kinds.length], this.models, mobLvl));
    }
    if (initial) {
      this.enemies.push(new Enemy(this.dungeonScene, this.dungeon, this.dungeon.bossPosition.clone(), 'boss', this.models, lvl + 2));
    }
  }

  // Ville-zone de guerre (ÃŽle de Jeju) : pas de portail, une horde de monstres
  // apparaÃ®t autour du joueur dÃ¨s l'arrivÃ©e.
  spawnCityHorde(initial = false) {
    const def = this.world.city;
    const area = def && def.area;
    if (!area || this.inDungeon) return;
    const level = Math.max(1, Math.floor(area.level || 1));
    const kinds = ['wolf', 'goblin2', 'shadow', 'ghost', 'goblin2', 'wolf', 'shadow', 'mage'];
    const count = initial ? (area.count || 16) : 5;
    const p = this.player.position;
    const blocked = (x, z, r) => {
      for (const c of (this.world.colliders || [])) {
        if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
      }
      return false;
    };
    const findPoint = (rMin, rMax, r) => {
      for (let tries = 0; tries < 50; tries++) {
        const a = Math.random() * Math.PI * 2;
        const rr = rMin + Math.random() * (rMax - rMin);
        const x = p.x + Math.cos(a) * rr;
        const z = p.z + Math.sin(a) * rr;
        if (Math.abs(x) > 190 || Math.abs(z) > 190) continue;
        if (blocked(x, z, r)) continue;
        return new THREE.Vector3(x, this.world.heightAt(x, z), z);
      }
      return null;
    };
    for (let i = 0; i < count; i++) {
      const point = findPoint(initial ? 14 : 26, initial ? 34 : 40, 1.4) || new THREE.Vector3(p.x + 12, 0, p.z + 12);
      this.enemies.push(new Enemy(this.cityScene, this.world, point, kinds[i % kinds.length], this.models, level));
    }
    if (initial) {
      // Le boss de l'Ã®le garde la zone.
      const bp = findPoint(30, 44, 2.4) || new THREE.Vector3(0, 0, 40);
      this.enemies.push(new Enemy(this.cityScene, this.world, bp, 'boss', this.models, level));
    }
  }

  disposeDungeon() {
    if (!this.dungeon) return;
    if (this.player && this.player.mesh && this.player.mesh.parent === this.dungeon.scene) this.dungeon.scene.remove(this.player.mesh);
    this.dungeon.dispose();
    this.dungeon = null;
    this.dungeonScene = null;
  }

  dungeonRank(level = 1) {
    const n = Math.max(1, Math.floor(level));
    if (n <= 3) return 'E';
    if (n <= 6) return 'D';
    if (n <= 10) return 'C';
    if (n <= 15) return 'B';
    if (n <= 20) return 'A';
    return 'S';
  }

  enterDungeon(gate) {
    if (this.inDungeon || !gate) return;
    this.clearEnemies();
    this.clearDropsAndProjectiles();
    this.currentGateId = gate.id;
    this.dungeonLevel = gate.level;
    this.dungeonName = gate.name;
    // MÃ©morise la ville et la sortie pour le retour.
    this.dungeonReturn = { cityId: this.cityId, x: gate.position.x, z: gate.position.z + 13 };
    this.collapseTimer = 0;
    this.disposeDungeon();
    this.dungeon = new Dungeon(gate.level, gate.name);
    this.dungeonScene = this.dungeon.scene;
    this.inDungeon = true;
    this.scene = this.dungeonScene;
    if (this.renderPass) this.renderPass.scene = this.dungeonScene;
    this.scene.add(this.player.mesh);
    if (this.player.auraLight) this.scene.add(this.player.auraLight);
    this.player.world = this.dungeon;
    this.player.position.copy(this.dungeon.spawnPosition);
    this.player.yaw = Math.PI;
    this.player.velocity.set(0, 0, 0);
    this.player.mesh.position.set(this.player.position.x, this.player.feetOffset, this.player.position.z);
    this.player.mesh.rotation.y = Math.PI;
    this.transitionCooldown = 1.5;
    this.dungeonWaveTimer = 35;
    this.spawnDungeonWave(true);
    this.audio.play('portal');
    this.setMessage(`Donjon ${this.dungeonRank(gate.level)} â€” ${gate.name} (Niv. ${gate.level}) : le portail se referme derriÃ¨re vous. Le boss vous attend au fond.`, 3.5);
    this.updateHUD();
  }

  onBossDefeated(e) {
    const gold = e.goldReward || 0;
    this.inventory.gold += gold;
    let lootTxt = '';
    if (e.loot) {
      const it = getItem(e.loot);
      if (it && this.inventory.addEntry(e.loot)) lootTxt = ` + ${it.name} (${it.rarityName}, Niv. ${it.lvl})`;
    }
    // Extraction d'ombre (Solo Leveling) sur boss
    let shadowTxt = '';
    if (this.raiseShadow) {
      this.raiseShadow(e);
      shadowTxt = ` Â· ARISE ! Ombre de ${e.name || 'boss'} extraite`;
    }
    // Coffre de donjon (bonus)
    const bonusGold = 20 * this.dungeonLevel;
    this.inventory.gold += bonusGold;
    const chestLoot = (Math.random() < 0.45) ? rollLoot('boss', Math.max(1, this.dungeonLevel - 1)) : null;
    // Coffre final visible (à ouvrir)
    this.spawnDungeonBossChest(chestLoot);
    if (chestLoot) this.inventory.addEntry(chestLoot);
    // Bonus d'XP pour la fin du donjon (croÃ®t avec le niveau du donjon).
    const bonusXp = 40 * this.dungeonLevel;
    const levels = this.levelSystem.gainXp(bonusXp);
    this.setMessage(`Boss vaincu ! +${gold + 20 * this.dungeonLevel} or, +${bonusXp} XP${lootTxt}${shadowTxt}${levels.length ? ' Â· NIVEAU ' + levels[levels.length - 1] + ' !' : ''}  - ouvre le coffre puis prends le portail de sortie.`, 4.2);
    // Portail de sortie (apparaît après boss)
    this.spawnDungeonExitPortal();
    this.collapseTimer = 9999; // ne s'effondre pas tout seul; utiliser le portail de sortie
    this.updateHUD();
    // QuÃªtes : donjon terminÃ© (niveau du boss vaincu)
    const ready = this.questSystem.onDungeonClear(this.dungeonLevel) || [];
    this.announceReadyQuests(ready);
    if (this.inventoryEl && !this.inventoryEl.classList.contains('hidden')) this.renderInventory();
  }

  collapseDungeon() {
    const gateId = this.currentGateId;
    const level = this.dungeonLevel;
    let def = null;
    if (gateId) {
      const gate = this.world.gates.find((g) => g.id === gateId);
      if (gate) {
        this.world.removeGate(gateId);
        def = null; // faille fermée définitivement (pas de respawn)
      }
    }
    this.currentGateId = null;
    this.collapseTimer = 0;
    this.dungeonExitPortal = null;
    this.clearEnemies();
    this.clearDropsAndProjectiles();
    this.returnToCity(false);
    // Le joueur est de retour en ville : libÃ©rer la scÃ¨ne du donjon terminÃ©
    // (gÃ©omÃ©tries/matÃ©riaux/textures) au lieu de la garder en mÃ©moire.
    this.disposeDungeon();
    this.setMessage(def
      ? `Donjon "${this.dungeonName || level}" terminé ! La faille est fermée.`
      : `Donjon "${this.dungeonName || level}" terminé !`, 4);
    this.saveGame();
  }

  updateGateRespawns(dt) {
    const rec = this.cities[this.cityId];
    if (!rec) return;
    for (let i = rec.respawns.length - 1; i >= 0; i--) {
      const r = rec.respawns[i];
      r.timer -= dt;
      if (r.timer <= 0) {
        rec.respawns.splice(i, 1);
        rec.world.addGate({ ...r.def });
        this.setMessage(`Nouvelle faille ouverte : ${r.def.name} â€” Niveau ${r.def.level} (plus dure !)`, 3.5);
        this.audio.play('portal');
      }
    }
  }

  returnToCity(showMessage = true) {
    this.clearEnemies();
    this.clearDropsAndProjectiles();
    this.clearShadows();
    this.inDungeon = false;
    // Retour dans la ville d'oÃ¹ le joueur est entrÃ© dans le donjon.
    const ret = this.dungeonReturn || { cityId: this.cityId, x: 0, z: 0 };
    const rec = this._switchCity(ret.cityId);
    const sx = typeof ret.x === 'number' ? ret.x : 0;
    const sz = typeof ret.z === 'number' ? ret.z : 0;
    this.player.position.set(sx, this.world.heightAt(sx, sz), sz);
    this.player.yaw = Math.PI;
    this.player.velocity.set(0, 0, 0);
    this.player.mesh.position.set(sx, this.player.position.y + this.player.feetOffset, sz);
    this.player.mesh.rotation.y = 0;
    this.transitionCooldown = 1.5;
    if (showMessage) {
      this.setMessage(`Retour Ã  ${rec.def.name}`, 2);
      this.audio.play('portal');
    }
    this.updateHUD();
  }

  updateNpcs(dt) {
    const t = performance.now() * 0.001;
    const qs = this.questSystem;
    const cur = qs.current();
    this.nearNpc = null;
    let best = Infinity;
    for (const npc of this.npcs) {
      npc.update(dt, t);
      if (npc.kind === 'quest') {
        // Marqueur : jaune = quÃªte Ã  prendre, bleu = en cours, vert = rÃ©compense Ã  rÃ©clamer
        if (cur && cur.giver === npc.id) {
          const locked = !cur.accepted && (cur.minLevel || 1) > this.levelSystem.level;
          if (locked) npc.setMarkerColor(0x9ca3af);
          else npc.setState(!cur.accepted ? 'available' : (cur.ready ? 'ready' : 'active'));
        } else {
          npc.setState('none');
        }
      }
      const d = this.player.position.distanceTo(npc.position);
      if (d < npc.interactRadius && d < best) { best = d; this.nearNpc = npc; }
    }
  }

  tryInteract() {
    if (this.inDungeon || !this.nearNpc) return;
    this.openDialog(this.nearNpc);
  }

  openDialog(npc) {
    this.activeNpc = npc;
    this.dialogOpen = true;
    this.dialogEl.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    this.renderDialog();
  }

  closeDialog() {
    if (!this.dialogOpen) return;
    this.dialogOpen = false;
    this.activeNpc = null;
    if (this.dialogEl) this.dialogEl.classList.add('hidden');
    if (this.state === 'playing') {
      try { const p = this.canvas.requestPointerLock(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (e) {}
    }
  }

  renderDialog() {
    const npc = this.activeNpc;
    if (!npc || !this.dialogBodyEl) return;
    this.dialogNameEl.textContent = npc.name;
    if (npc.kind === 'quest') this.renderQuestDialog();
    else if (npc.kind === 'warp') this.renderWarpDialog();
    else this.renderShopDialog();
  }

  // TÃ©lÃ©porteur : liste des autres villes.
  renderWarpDialog() {
    const cur = this.world.city;
    const rows = CITY_DEFS.filter((c) => c.id !== cur.id).map((c) => {
      const levels = (c.gates || []).map((g) => g.level);
      const info = c.area
        ? `Zone de guerre : Niv. ${c.area.level} â€” les monstres attaquent dÃ¨s l'arrivÃ©e (aucun portail)`
        : `Donjons : Niv. ${Math.min(...levels)} Ã  ${Math.max(...levels)} (${levels.length})`;
      return `<div class="shop-row"><div class="shop-info"><b style="color:#c4b5fd">${c.name}</b> <span class="shop-stat">${c.subtitle}</span><br><span class="shop-desc">${c.desc || ''}</span><br><span class="shop-desc">${info}</span></div><div class="shop-buy"><button class="btn small warp-btn" data-city="${c.id}">Voyager</button></div></div>`;
    }).join('');
    this.dialogBodyEl.innerHTML =
      `<p class="npc-text">TÃ©lÃ©portation depuis ${cur.name}. OÃ¹ voulez-vous aller ?</p>` +
      `<div class="shop-list">${rows}</div>`;
    this.dialogBodyEl.querySelectorAll('.warp-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.travelTo(btn.dataset.city));
    });
  }

  npcName(id) {
    for (const rec of Object.values(this.cities)) {
      const n = rec.npcs.find((x) => x.id === id);
      if (n) return n.name;
    }
    for (const c of CITY_DEFS) {
      const d = (c.npcs || []).find((x) => x.id === id);
      if (d) return d.name;
    }
    return 'donneur de quÃªte';
  }

  // Ville oÃ¹ se trouve un PNJ (utile quand la quÃªte renvoie dans une autre ville).
  npcCity(id) {
    return CITY_DEFS.find((c) => (c.npcs || []).some((n) => n.id === id)) || null;
  }

  nearestGate(pos) {
    let best = null;
    let bestDist = Infinity;
    for (const g of this.world.gates) {
      const d = pos.distanceTo(g.position);
      if (d < bestDist) { bestDist = d; best = g; }
    }
    return best;
  }

  renderQuestDialog() {
    const qs = this.questSystem;
    const npc = this.activeNpc;
    const q = npc ? qs.questForNpc(npc.id) : null;
    if (!q) {
      const cur = qs.current();
      if (qs.allDone()) {
        this.dialogBodyEl.innerHTML = '<p class="npc-text">Vous avez terminÃ© toute l\'histoire. La ville est en paix grÃ¢ce Ã  vous, chasseur.</p>';
      } else if (qs.hasFutureQuests(npc.id)) {
        const nxt = cur ? this.npcName(cur.giver) : '';
        this.dialogBodyEl.innerHTML = `<p class="npc-text">Ce n'est pas encore le moment, chasseur. D'abord, voyez ${nxt} : l'histoire doit avancer avant que je vous confie ma mission.</p>`;
      } else {
        this.dialogBodyEl.innerHTML = '<p class="npc-text">Je n\'ai rien Ã  vous demander pour le moment. Revenez plus tard.</p>';
      }
      return;
    }
    const minLvl = q.minLevel || 1;
    if (!q.accepted && this.levelSystem.level < minLvl) {
      this.dialogBodyEl.innerHTML =
        `<p class="npc-text">Tu n'es pas encore prÃªt pour cette mission.</p>` +
        `<div class="quest-box"><b>${q.title}</b><br>${q.desc}<br><span style="color:#f87171">Niveau requis : ${minLvl} (ton niveau : ${this.levelSystem.level})</span></div>`;
      return;
    }
    const rewardItem = q.rewardItem ? getItem(q.rewardItem) : null;
    const reward = `RÃ©compense : ${q.rewardXp} XP, ${q.rewardGold} or` + (rewardItem ? `, ${rewardItem.name}` : '');
    const hints = {
      kills: 'Les monstres se trouvent uniquement dans les donjons. Traversez un portail de la ville.',
      level: 'Continuez Ã  combattre dans les donjons pour gagner des niveaux.',
      gate: "Approchez-vous d'un portail de donjon en ville pour le repÃ©rer.",
      boss: "Le boss vous attend tout au fond de la grotte. Le vaincre fait s'effondrer le donjon et une faille plus dure rÃ©apparaÃ®t.",
      equip: 'Ouvrez l\'inventaire (I) et Ã©quipez des piÃ¨ces sur le mannequin.',
      bosslevel: 'Les autres villes, accessibles par le TÃ©lÃ©porteur, ont des failles plus dures. Chaque faille gagne un niveau Ã  chaque boss vaincu.',
    };
    if (!q.accepted) {
      this.dialogBodyEl.innerHTML =
        `<p class="npc-text">${q.story || "J'ai une mission pour vous."}</p>` +
        `<div class="quest-box"><b>${q.title}</b><br>${q.desc}<br>${reward}</div>` +
        '<button id="btn-accept-quest" class="btn primary">Accepter la quÃªte</button>';
      const btn = this.dialogBodyEl.querySelector('#btn-accept-quest');
      if (btn) btn.addEventListener('click', () => this.acceptQuest(q.id));
    } else if (q.ready) {
      this.dialogBodyEl.innerHTML =
        '<p class="npc-text">Mission accomplie ! Vous avez bien mÃ©ritÃ© votre rÃ©compense.</p>' +
        `<div class="quest-box"><b>${q.title}</b> â€” terminÃ©e<br>${reward}</div>` +
        `<button id="btn-claim-quest" class="btn primary">RÃ©clamer la rÃ©compense</button>`;
      const btn = this.dialogBodyEl.querySelector('#btn-claim-quest');
      if (btn) btn.addEventListener('click', () => this.claimQuest(q.id));
    } else {
      this.dialogBodyEl.innerHTML =
        '<p class="npc-text">QuÃªte en cours :</p>' +
        `<div class="quest-box"><b>${q.title}</b> (${q.progress}/${q.target})<br>${q.desc}<br>${reward}</div>` +
        `<p class="npc-text">${hints[q.type] || ''}</p>`;
    }
  }

  acceptQuest(id) {
    const qs = this.questSystem;
    const q = qs.quests.find((x) => x.id === id);
    if (!q) return;
    const minLvl = q.minLevel || 1;
    if (this.levelSystem.level < minLvl) {
      this.setMessage(`Niveau ${minLvl} requis pour cette quÃªte`, 2);
      return;
    }
    const title = q.title;
    qs.accept(id, { level: this.levelSystem.level, equipped: this.inventory.equippedCount() });
    this.setMessage(`QuÃªte acceptÃ©e : ${title}`, 2.5);
    this.closeDialog();
    this.updateQuestHUD();
  }

  claimQuest(id) {
    const q = this.questSystem.claim(id);
    if (!q) return;
    this.grantQuestReward(q);
    this.closeDialog();
  }

  grantQuestReward(q) {
    if (!q) return;
    const levels = this.levelSystem.gainXp(q.rewardXp);
    this.inventory.gold += q.rewardGold;
    let itemTxt = '';
    if (q.rewardItem) {
      const it = getItem(q.rewardItem);
      if (it && this.inventory.add(q.rewardItem.id, q.rewardItem.count || 1, q.rewardItem.lvl || null)) {
        itemTxt = `, + ${it.name}` + (it.type !== 'consumable' ? ` (${it.rarityName}, Niv. ${it.lvl})` : ` x${q.rewardItem.count || 1}`);
      }
    }
    this.setMessage(`QuÃªte : ${q.title} (+${q.rewardXp} XP, +${q.rewardGold} or${itemTxt})`, 3);
    if (levels && levels.length) {
      this.setMessage(`NIVEAU ${levels[levels.length - 1]} ! Appuyez sur K pour amÃ©liorer vos compÃ©tences`, 3);
      this.audio.play('levelup');
    }
    if (this.inventoryEl && !this.inventoryEl.classList.contains('hidden')) this.renderInventory();
    this.updateHUD();
    this.updateQuestHUD();
    this.saveGame();
  }

  renderShopDialog() {
    const buyRows = SHOP_STOCK.map((entry) => {
      const it = getItem(entry.id);
      if (!it) return '';
      const canBuy = this.inventory.gold >= entry.price;
      return `<div class="shop-row"><div class="shop-info"><b style="color:${it.rarityColor}">${it.name}</b> <span class="shop-stat">${it.rarityName} Â· Niv. ${it.lvl} Â· ${statText(it)}</span><br><span class="shop-desc">${it.desc || ''}</span></div><div class="shop-buy"><span class="shop-price">${entry.price} or</span><button class="btn small buy-btn" data-item="${entry.id}" ${canBuy ? '' : 'disabled'}>Acheter</button></div></div>`;
    }).join('');
    const sellables = this.inventory.sellableEntries();
    const sellRows = sellables.length
      ? sellables.map(({ slot, entry, item, price }) =>
        `<div class="shop-row"><div class="shop-info"><b style="color:${item.rarityColor}">${item.name}</b>${entry.count > 1 ? ` x${entry.count}` : ''} <span class="shop-stat">${item.rarityName}${item.type !== 'consumable' ? ` Â· Niv. ${item.lvl}` : ''} Â· ${statText(item)}</span></div><div class="shop-buy"><span class="shop-price">${price} or</span><button class="btn small sell-btn" data-slot="${slot}">Vendre</button></div></div>`).join('')
      : '<p class="npc-text">Aucun objet Ã  vendre dans votre sac. (Retirez votre Ã©quipement dans l\'inventaire pour le vendre.)</p>';
    // Liste amÃ©lioration (Ã©quipement sac + Ã©quipÃ©)
    const upgradable = [];
    for (const k of EQUIP_SLOTS) {
      const e = this.inventory.equipped[k];
      if (e && ITEMS[e.id]) upgradable.push({ kind: 'equip', key: k, entry: e, item: getItem(e), cost: this.inventory.upgradeCost(e) });
    }
    this.inventory.slots.forEach((entry, idx) => {
      if (entry && ITEMS[entry.id] && isEquipment(ITEMS[entry.id])) upgradable.push({ kind: 'bag', slot: idx, entry, item: getItem(entry), cost: this.inventory.upgradeCost(entry) });
    });
    const upgradeRows = upgradable.length ? upgradable.map((u) => {
      const it = u.item;
      const costObj = (u.cost && typeof u.cost === 'object') ? u.cost : (u.cost == null ? null : { gold: u.cost, needsSameItem: false });
      const hasMat = costObj?.needsSameItem ? this.inventory.countSameItem(costObj.materialId, costObj.materialLvl, u.kind === 'bag' ? u.slot : -1) >= 1 : true;
      const can = !!costObj && this.inventory.gold >= costObj.gold && hasMat;
      const loc = u.kind === 'equip' ? `<span class="shop-stat">(Ã©quipÃ©: ${EQUIP_LABELS[u.key]})</span>` : '<span class="shop-stat">(sac)</span>';
      const priceTxt = !costObj ? 'MAX' : (costObj.gold + ' or' + (costObj.needsSameItem ? ` + mÃªme stuff niv.${costObj.materialLvl}` : ''));
      return `<div class="shop-row"><div class="shop-info"><b style="color:${it.rarityColor}">${it.name}</b> ${loc} <span class="shop-stat">Niv. ${it.lvl} Â· ${statText(it)}</span></div><div class="shop-buy"><span class="shop-price">${priceTxt}</span><button class="btn small upgrade-btn" data-kind="${u.kind}" data-key="${u.key || ''}" data-slot="${u.slot ?? ''}" ${can ? '' : 'disabled'}>Enchanter (+1)</button></div></div>`;
    }).join('') : '<p class="npc-text">Aucun Ã©quipement Ã  amÃ©liorer. Ã‰quipez ou achetez du stuff.</p>';

    const tab = (this.shopTab === 'sell' || this.shopTab === 'upgrade') ? this.shopTab : 'buy';
    this.dialogBodyEl.innerHTML =
      `<p class="npc-text">Or disponible : <b>${this.inventory.gold}</b></p>` +
      '<div class="shop-tabs">' +
      `<button class="shop-tab${tab === 'buy' ? ' active' : ''}" data-tab="buy">Acheter</button>` +
      `<button class="shop-tab${tab === 'sell' ? ' active' : ''}" data-tab="sell">Vendre (${sellables.length})</button>` +
      `<button class="shop-tab${tab === 'upgrade' ? ' active' : ''}" data-tab="upgrade">Enchanter (+1)</button>` +
      '</div>' +
      `<div class="shop-list" id="shop-buy-list" style="display:${tab === 'buy' ? 'block' : 'none'}">${buyRows}</div>` +
      `<div class="shop-list" id="shop-sell-list" style="display:${tab === 'sell' ? 'block' : 'none'}">` +
      (sellables.length ? `<div style="display:flex;justify-content:flex-end;margin-bottom:8px;"><button class="btn small sell-all-btn">Tout vendre (${sellables.length})</button></div>` : '') +
      `${sellRows}<p class="shop-desc" style="margin-top:8px;">Le marchand rachÃ¨te les objets Ã  40 % de leur valeur.</p></div>` +
      `<div class="shop-list" id="shop-upgrade-list" style="display:${tab === 'upgrade' ? 'block' : 'none'}">${upgradeRows}<p class="shop-desc" style="margin-top:8px;">Enchante ton Ã©quipement (+N) contre de l'or (style Rappelz).</p></div>`;
    this.dialogBodyEl.querySelectorAll('.buy-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.buyItem(btn.dataset.item));
    });
    this.dialogBodyEl.querySelectorAll('.sell-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.sellItem(parseInt(btn.dataset.slot, 10)));
    });
    const sellAllBtn = this.dialogBodyEl.querySelector('.sell-all-btn');
    if (sellAllBtn) sellAllBtn.addEventListener('click', () => this.sellAll());
    this.dialogBodyEl.querySelectorAll('.upgrade-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = btn.dataset.kind;
        const res = kind === 'equip'
          ? this.inventory.upgradeEquipped(btn.dataset.key)
          : this.inventory.upgrade(parseInt(btn.dataset.slot, 10));
        if (res.ok) {
          this.levelSystem.extraDef = this.inventory.defBonus();
          this.setMessage(`${res.name} amÃ©liorÃ© au niveau ${res.lvl} (-${res.cost} or)`, 2);
          this.audio.play('dodge');
          this.renderShopDialog();
          this.updateHUD();
          if (this.inventoryEl && !this.inventoryEl.classList.contains('hidden')) this.renderInventory();
          this.saveGame();
        } else {
          this.setMessage(res.reason, 1.5);
        }
      });
    });
    this.dialogBodyEl.querySelectorAll('.shop-tab').forEach((btn) => {
      btn.addEventListener('click', () => { this.shopTab = btn.dataset.tab; this.renderShopDialog(); });
    });
  }

  buyItem(id) {
    const entry = SHOP_STOCK.find((e) => e.id === id);
    const it = getItem(id);
    if (!entry || !it) return;
    if (this.inventory.gold < entry.price) { this.setMessage("Pas assez d'or", 1.5); return; }
    if (!this.inventory.add(id)) { this.setMessage('Sac plein', 1.5); return; }
    this.inventory.gold -= entry.price;
    this.setMessage(`Achat : ${it.name} (-${entry.price} or)`, 2);
    if (this.inventoryEl && !this.inventoryEl.classList.contains('hidden')) this.renderInventory();
    this.renderDialog();
  }

  sellItem(slot) {
    const res = this.inventory.sell(slot);
    if (!res) return;
    this.setMessage(`Vente : ${res.name} (+${res.price} or)`, 2);
    if (this.inventoryEl && !this.inventoryEl.classList.contains('hidden')) this.renderInventory();
    this.renderDialog();
  }

  sellAll() {
    const res = this.inventory.sellAll();
    if (!res || res.count === 0) { this.setMessage('Rien Ã  vendre', 1.5); return; }
    this.setMessage(`Vente totale : ${res.count} objet(s) (+${res.total} or)`, 2.5);
    if (this.inventoryEl && !this.inventoryEl.classList.contains('hidden')) this.renderInventory();
    this.renderDialog();
  }

  start(loadSave = false) {
    try {
    if (this.inDungeon) this.returnToCity(false);
    this.overlay.classList.add('hidden');
    this.state = 'playing';
    this.levelSystem.reset();
    this.player.stats = this.levelSystem;
    for (const rec of Object.values(this.cities)) { rec.world.resetGates(); rec.respawns = []; }
    this.citySaveStates = {};
    this.currentGateId = null;
    this.collapseTimer = 0;
    this.dungeonReturn = null;
    this.dungeonName = '';
    // Toujours repartir d'un Ã©tat propre : fromSave() ne remplace que les champs
    // prÃ©sents dans la sauvegarde et ne doit pas laisser fuir la partie prÃ©cÃ©dente.
    this.inventory = new Inventory();
    this.questSystem.reset();
    this.combatSystem.setInventory(this.inventory);
    let save = null;
    if (loadSave) {
      try {
        save = this.saveSystem.loadGame();
        if (save) {
          if (save.levelSystem) this.levelSystem.fromSave(save.levelSystem);
          if (save.inventory) this.inventory.fromSave(save.inventory);
          if (save.quest) this.questSystem.fromSave(save.quest);
          if (Array.isArray(save.actionBar)) { this.actionBar = save.actionBar.slice(0, 12).map(normalizeActionBarEntry); while (this.actionBar.length < 12) this.actionBar.push(null); }
          if (Array.isArray(save.actionAuto)) { this.actionAuto = save.actionAuto.slice(0, 12); while (this.actionAuto.length < 12) this.actionAuto.push(false); }
          if (Array.isArray(save.shadowStock)) this.shadowStock = save.shadowStock.slice(0, 6);
          if (save.dungeons) {
            const dg = save.dungeons;
            if (dg.cities && typeof dg.cities === 'object') {
              for (const [cid, state] of Object.entries(dg.cities)) {
                if (this.cities[cid]) this._applyCityState(this.cities[cid], state || {});
                else this.citySaveStates[cid] = state || {};
              }
            } else if (Array.isArray(dg.gates)) {
              // Ancienne sauvegarde : portails d'une seule ville (SÃ©oul).
              const first = this.cities[CITY_DEFS[0].id];
              if (first) this._applyCityState(first, { gates: dg.gates, respawns: dg.respawns || [] });
            }
          }
          this.renderActionBar();
        }
      } catch (e) { console.error(e); }
    }
    // Ville de dÃ©part : celle de la sauvegarde, sinon SÃ©oul.
    const savedCity = loadSave && save && save.player && save.player.city;
    this._switchCity(CITY_DEFS.some((c) => c.id === savedCity) ? savedCity : CITY_DEFS[0].id);
    if (loadSave && save && save.player) {
      const p = save.player;
      this.player.position.set(p.x || 0, p.y || 0, p.z || 0);
      this.player.yaw = p.yaw || 0;
      if (typeof p.hp === 'number') this.levelSystem.points.hp = Math.min(p.hp, this.levelSystem.maxHp());
      if (typeof p.mp === 'number') this.levelSystem.points.mp = Math.min(p.mp, this.levelSystem.points.maxMp);
      this.player.mesh.position.set(this.player.position.x, this.player.position.y + this.player.feetOffset, this.player.position.z);
    } else {
      this.player.spawn();
    }
    // SÃ©curitÃ© : une ancienne sauvegarde avec 0 PV ne doit jamais faire
    // dÃ©marrer le joueur dans l'Ã©tat Â« mort Â» sans Ã©cran de rÃ©surrection.
    if (this.levelSystem.isDead()) this.levelSystem.points.hp = this.levelSystem.maxHp();
    this.clearEnemies();
    this.clearDropsAndProjectiles();
    this.cityHordeTimer = 25;
    if (this.world.city && this.world.city.area) this.spawnCityHorde(true);
    this.transitionCooldown = 1.5;
    this.dialogOpen = false;
    this.activeNpc = null;
    if (this.dialogEl) this.dialogEl.classList.add('hidden');
    this.deathOverlay.style.display = 'none';
    this.skillsOverlay.style.display = 'none';
    this.state = 'playing';
    this.overlay.classList.add('hidden');
    this.pause.classList.add('hidden');
    this.hudEl.classList.remove('hidden');
    if (this.inventoryEl) this.inventoryEl.classList.add('hidden');
    if (this.settingsEl) this.settingsEl.classList.add('hidden');
    this.settingsOpen = false;
    try { const p = this.canvas.requestPointerLock(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (e) {}
    this.clock.getDelta();
    this.audio.ensure();
    this._autoSaveTimer = 45;
    this.inventory.expandForLevel(this.levelSystem.level);
    this.levelSystem.extraDef = this.inventory.defBonus();
    this.shopTab = 'buy';
    this.combatTarget = null;
    this.syncQuests();
    this.updateHUD();
    this.updateQuestHUD();
    // Objectif de dÃ©part lisible pour savoir quoi faire.
    const q0 = this.questSystem.current();
    if (q0) {
      this.setMessage(q0.accepted ? `Objectif : ${q0.desc}` : `Objectif : parlez au PNJ avec le marqueur jaune pour accepter : ${q0.title}`, 6);
    }
    } catch (e) { console.error('start() error:', e); }
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.pause.classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
    } else if (this.state === 'paused') {
      this.resume();
    }
  }

  resume() {
    this.state = 'playing';
    this.pause.classList.add('hidden');
    try { const p = this.canvas.requestPointerLock(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (e) {}
    this.clock.getDelta();
  }

  quitToMenu() {
    if (this.settingsOpen) { this.settingsOpen = false; if (this.settingsEl) this.settingsEl.classList.add('hidden'); }
    this.state = 'menu';
    this.pause.classList.add('hidden');
    this.hudEl.classList.add('hidden');
    this.overlay.classList.remove('hidden');
    if (this.inventoryEl) this.inventoryEl.classList.add('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    this.updateContinueButton();
  }

  setMessage(text, duration = 2.5) {
    this.messageText = text;
    this.messageTimer = duration;
  }








  saveGame() {
    const ret = this.dungeonReturn || { cityId: this.cityId, x: 0, z: 0 };
    const playerRef = this.inDungeon
      ? { position: new THREE.Vector3(ret.x, 0, ret.z), yaw: Math.PI, city: ret.cityId }
      : { position: this.player.position, yaw: this.player.yaw, city: this.cityId };
    const cities = {};
    for (const [cid, rec] of Object.entries(this.cities)) {
      cities[cid] = {
        gates: rec.world.gates.map((g) => ({ id: g.id, level: g.level })),
        respawns: rec.respawns.map((r) => ({ def: { ...r.def }, timer: r.timer })),
      };
    }
    for (const [cid, state] of Object.entries(this.citySaveStates)) if (!cities[cid]) cities[cid] = state;
    this.saveSystem.saveGame({
      levelSystem: this.levelSystem,
      inventory: this.inventory,
      quests: this.questSystem,
      player: playerRef,
      actionBar: this.actionBar,
      actionAuto: this.actionAuto,
      dungeons: { cities },
    });
  }

  spawnDungeonBossChest(lootEntry) {
    if (!this.inDungeon || !this.dungeon) return;
    const pos = (this.player && this.player.position) ? this.player.position.clone() : this.dungeon.bossPosition.clone();
    pos.y = 0;
    const group = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.2,0.7,0.8), new THREE.MeshStandardMaterial({color:0x7c5a2a, roughness:0.7, metalness:0.2, emissive:0x3b2a10, emissiveIntensity:0.4}));
    base.position.y = 0.35; group.add(base);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.25,0.25,0.85), new THREE.MeshStandardMaterial({color:0xa16207, roughness:0.6, metalness:0.25, emissive:0xf59e0b, emissiveIntensity:0.25}));
    lid.position.y = 0.82; group.add(lid);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.8,2.2,16,1,true), new THREE.MeshBasicMaterial({color:0xfbbf24, transparent:true, opacity:0.18, side:THREE.DoubleSide}));
    glow.position.y = 1.2; group.add(glow);
    const light = new THREE.PointLight(0xfbbf24, 3, 18); light.position.y = 1.6; group.add(light);
    group.position.copy(pos);
    this.dungeon.scene.add(group);
    this.dungeon.chests = this.dungeon.chests || [];
    this.dungeon.chests.push({ mesh: group, pos: pos.clone(), radius: 1.8, opened:false, loot: lootEntry || rollLoot('boss', Math.max(1,this.dungeonLevel)) , gold: 30 + this.dungeonLevel*10, final:true });
  }

  spawnDungeonExitPortal() {
    if (!this.inDungeon || !this.dungeon) return;
    if (this.dungeonExitPortal) return;
    const pos = (this.player && this.player.position) ? this.player.position.clone() : new THREE.Vector3(0,0,(this.dungeon.exitZ || 0) - 2);
    pos.y = 0;
    const group = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8,0.14,12,40), new THREE.MeshBasicMaterial({color:0x7dd3fc}));
    ring.rotation.x = Math.PI/2; ring.position.y = 1.2; group.add(ring);
    const portal = new THREE.Mesh(new THREE.CircleGeometry(1.7,40), new THREE.MeshBasicMaterial({color:0x60a5fa, transparent:true, opacity:0.55, side:THREE.DoubleSide}));
    portal.position.y = 1.2; group.add(portal);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5,1.2,6,20,1,true), new THREE.MeshBasicMaterial({color:0x93c5fd, transparent:true, opacity:0.18, side:THREE.DoubleSide}));
    beam.position.y = 3; group.add(beam);
    const light = new THREE.PointLight(0x60a5fa, 5, 28); light.position.y = 2.0; group.add(light);
    group.position.copy(pos);
    this.dungeon.scene.add(group);
    this.dungeonExitPortal = { mesh: group, pos: pos.clone(), radius: 2.4 };
    this.setMessage('Boss vaincu ! Portail de sortie ouvert (cercle bleu).', 4);
    if (this.audio) this.audio.play('portal');
  }

  updateDungeonExitPortal(playerPos) {
    if (!this.inDungeon || !this.dungeonExitPortal) return;
    const p = this.dungeonExitPortal;
    if (p.mesh) p.mesh.rotation.y += 0.02;
    if (playerPos.distanceTo(p.pos) < p.radius) {
      if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
      this.dungeonExitPortal = null;
      this.collapseDungeon();
    }
  }

  updateDungeonChests(playerPos) {
    if (!this.inDungeon || !this.dungeon || !Array.isArray(this.dungeon.chests)) return;
    for (const c of this.dungeon.chests) {
      if (c.opened) continue;
      if (playerPos.distanceTo(c.pos) < c.radius) {
        c.opened = true;
        if (c.mesh) { c.mesh.visible = false; }
        const gold = c.gold != null ? c.gold : (15 + this.dungeonLevel * 10);
        this.inventory.gold += gold;
        if (!c.final && Math.random() < 0.25) this.inventory.add('potion_hp', 1);
        const loot = c.loot !== undefined ? c.loot : ((Math.random() < 0.35) ? rollLoot('mage', this.dungeonLevel) : null);
        let msg = c.final ? `Coffre du boss : +${gold} or` : `Coffre : +${gold} or`;
        if (loot && this.inventory.addEntry(loot)) { const it = getItem(loot); if (it) msg += ` + ${it.name}`; }
        this.setMessage(msg, 2.2);
        this.audio.play('pickup');
        this.updateHUD();
      }
    }
  }

  update(dt) {
    if (this.state !== 'playing') {
      this.world.update(dt);
      return;
    }

    this.world.update(dt, this.inDungeon ? null : this.player.position);
    this._dayTime = (this._dayTime || 0) + dt;
    if (!this.inDungeon && this.world.updateDayNight) this.world.updateDayNight(this._dayTime);
    if (this.dungeon) this.dungeon.update(dt);
    this.updateDungeonChests(this.player.position);
    this.updateDungeonExitPortal(this.player.position);
    // Poids de l'inventaire : au-dessus de 75%, le joueur ralentit (comme Rappelz)
    // Passif RÃ©flexes : bonus de vitesse de dÃ©placement.
    this.player.speed = ((this.inventory.weight() >= this.inventory.maxWeight * 0.75) ? 5 : 7.5)
      * (1 + skillBonus(this.levelSystem.skills, 'haste', 'bonusSpeed'));
    if (this.dialogOpen) {
      this.levelSystem.regen(dt);
    } else {
      this.player.update(dt, this.camera);
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
    }
    if (this.lockedTarget) this.updateLockOn();
    // Auto-incantation des compÃ©tences placÃ©es sur la barre d'action (clic droit pour activer)
    this.actionTimer -= dt;
    if (!this.dialogOpen && this.actionTimer <= 0) {
      this.actionTimer = 1.2;
      for (let i = 0; i < this.actionBar.length; i++) {
        if (!this.actionAuto[i]) continue;
        const entry = this.actionBar[i];
        if (!entry || entry.type !== 'skill') continue;
        const sk = SKILLS[entry.id];
        const lvl = this.levelSystem.skills[entry.id] || 0;
        if (!sk || lvl <= 0) continue;
        if (sk.mpCost > 0 && this.levelSystem.points.mp < sk.mpCost) continue;
        if (sk.mpCost > 0) this.useActionSlot(i);
      }
    }

    this._questHudTimer = (this._questHudTimer || 0) - dt;
    if (this._questHudTimer <= 0) { this._questHudTimer = 1; this.updateQuestHUD(); }
    this.updateObjectiveMarker(dt);

    const playerPos = this.player.position;

    for (const e of this.enemies) {
      if (!e.alive) {
        e.updateDeath(dt);
        continue;
      }
      e.update(dt, playerPos);
      // Anneau au sol pendant la prÃ©paration d'une attaque simple (plus lisible).
      if (e.windup > 0 && e.kind !== 'boss' && e.kind !== 'mage') {
        if (!e._warned) {
          e._warned = true;
          this.spawnTelegraph(e.mesh.position.clone(), Math.max(1.7, e.stats.attackRange || 2), e.windup, 0, false);
        }
      } else if (e.windup <= 0) e._warned = false;
      // EmpÃªcher de traverser les ennemis (sÃ©paration simple)
      const minD = 0.9 + (e.scale || 1) * 0.35;
      const dx = e.mesh.position.x - playerPos.x;
      const dz = e.mesh.position.z - playerPos.z;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d < minD) {
        const push = (minD - d);
        e.mesh.position.x += (dx / d) * push;
        e.mesh.position.z += (dz / d) * push;
      }
      if (e.isBoss && e.wakeAnnounced) {
        e.wakeAnnounced = false;
        this.setMessage("Le boss de la faille s'Ã©veille !", 2.5);
        this.audio.play('portal');
      }

      // Rappelz-like: mob en fuite ne combat pas
      if (e.evading || e.state === 'return') continue;
      // Attaque prÃ©parÃ©e (tÃ©lÃ©graphe) : frappe si le joueur est encore Ã  portÃ©e
      if (e.canAttack()) {
        e.markAttacked();
        if (e.kind === 'mage') {
          const dir = new THREE.Vector3().subVectors(playerPos, e.mesh.position);
          dir.y = 0;
          if (dir.length() > 0.01) dir.normalize();
          // Attaque distance améliorée (plus rapide, plus dangereuse)
          const proj = this.spawnProjectile(e.mesh.position.clone().add(new THREE.Vector3(0, 1.3, 0)), dir, 24, Math.round(e.stats.atk * 1.25), 'enemy');
          this.projectiles.push(proj);
        } else if (e.mesh.position.distanceTo(playerPos) <= e.stats.attackRange + 0.8) {
          this.hurtPlayer(e.stats.atk);
        } else {
          this.spawnDamageText(e.mesh.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 'EsquivÃ©', 'dodge');
        }
      }

      // Attaque spÃ©ciale du boss : frappe au sol tÃ©lÃ©graphiÃ©e
      if (e.canSpecial() && e.kind === 'boss') {
        const d = e.mesh.position.distanceTo(playerPos);
        if (d < 22 && this.state === 'playing') {
          e.markSpecial();
          this.spawnTelegraph(playerPos.clone(), 5.5, 1.15, Math.round(e.stats.atk * 1.25));
          this.setMessage('Le boss prÃ©pare une frappe au sol â€” esquivrez !', 1.5);
        }
      }

      // Attaque spÃ©ciale du mage : salve de trois projectiles (avant, canSpecial()
      // Ã©tait vrai mais n'Ã©tait jamais consommÃ© pour ce type d'ennemi).
      if (e.canSpecial() && e.kind === 'mage' && this.state === 'playing') {
        e.markSpecial();
        const dir0 = new THREE.Vector3().subVectors(playerPos, e.mesh.position);
        dir0.y = 0;
        if (dir0.length() < 0.01) dir0.set(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
        dir0.normalize();
        const origin = e.mesh.position.clone().add(new THREE.Vector3(0, 1.3, 0));
        for (const spread of [-0.18, 0, 0.18]) {
          const dir = dir0.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
          this.projectiles.push(this.spawnProjectile(origin.clone(), dir, 24, Math.round(e.stats.atk * 1.1), 'enemy'));
        }
        this.setMessage('Le mage lance une salve â€” esquivez !', 1.4);
      }
    }
    // Ombres alliÃ©es : attaquent les ennemis proches puis disparaissent.
    for (let i = this.shadows.length - 1; i >= 0; i--) {
      const s = this.shadows[i];
      s.update(dt, this.enemies, this);
      if (s.dead) this.shadows.splice(i, 1);
    }
    // remove dead enemies, drop loot
    const stillAlive = [];
    for (const e of this.enemies) {
      if (e.state === 'dead' && e.deathTime > 0.6) {
        if (e.isBoss && this.inDungeon) {
          // Le donjon s'effondre : le butin du boss est donnÃ© directement
          this.onBossDefeated(e);
        } else {
          if (e.loot) this.spawnDrop(e.mesh.position.clone(), e.loot);
          if (e.goldReward) this.spawnDrop(e.mesh.position.clone(), 'gold', e.goldReward);
        }
        continue;
      }
      stillAlive.push(e);
    }
    this.enemies = stillAlive;

    // Coup de l'Ã©pÃ©e : zone en cÃ´ne devant le joueur, multiplicateur selon le combo (1, 1.1, 1.65)
    const info = this.player.getAttackInfo();
    if (info) {
      // Une seule source de vÃ©ritÃ© pour les dÃ©gÃ¢ts (inclut l'aura d'ombre).
      const baseAtk = this.combatSystem.playerAttackDamage(this.levelSystem);
      let hitAny = false;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const dx = e.mesh.position.x - playerPos.x;
        const dz = e.mesh.position.z - playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > info.range + 0.9 * e.scale) continue;
        if (dist > 1.3) {
          const dot = (dx * info.forward.x + dz * info.forward.z) / Math.max(0.001, dist);
          if (dot < Math.cos(info.halfAngle)) continue;
        }
        this.damageEnemy(e, baseAtk * info.mult, { knockForce: info.finisher ? 8.5 : 5 });
        hitAny = true;
      }
      this.audio.play('attack');
      if (hitAny) this.audio.play('hitEnemy');
      this.player.markAttackHit();
      if (hitAny && info.finisher) this.shake = 0.14;
    }

    this.transitionCooldown = Math.max(0, this.transitionCooldown - dt);
    let targetText = '';
    if (this.inDungeon) {
      if (this.collapseTimer > 0) {
        this.collapseTimer -= dt;
        targetText = "Le donjon s'effondre...";
        if (this.collapseTimer <= 0) { this.collapseDungeon(); return; }
      } else {
        const dExit = playerPos.distanceTo(this.dungeon.exitPosition);
        if (dExit < 4.5) targetText = 'Portail de sortie â€” entrez pour retourner en ville';
        if (dExit < 3.0 && this.transitionCooldown <= 0) {
          this.returnToCity(true);
          return;
        }
        this.dungeonWaveTimer -= dt;
        if (this.dungeonWaveTimer <= 0 && this.enemies.length < 22) {
          this.dungeonWaveTimer = 45;
          this.spawnDungeonWave(false);
        }
      }
    } else {
      this.updateGateRespawns(dt);
      this.updateNpcs(dt);
      // Zone de guerre (ÃŽle de Jeju) : nouvelles vagues de monstres en continu.
      if (this.world.city && this.world.city.area) {
        this.cityHordeTimer = (this.cityHordeTimer || 25) - dt;
        if (this.cityHordeTimer <= 0 && this.enemies.filter((e) => e.alive).length < 8) {
          this.cityHordeTimer = 25;
          this.spawnCityHorde(false);
        }
      }
      let nearGate = null;
      let nearestDist = Infinity;
      for (const g of this.world.gates) {
        const dg = playerPos.distanceTo(g.position);
        if (dg < g.radius + 2) {
          const ready = this.questSystem.onGate();
          this.announceReadyQuests(ready);
        }
        if (dg < g.radius + 2.5 && dg < nearestDist) { nearestDist = dg; nearGate = g; }
        if (dg < 3.2 && this.transitionCooldown <= 0) {
          this.enterDungeon(g);
          return;
        }
      }
      if (nearGate) targetText = `Portail Rang ${this.dungeonRank(nearGate.level)} â€” ${nearGate.name} (Niv. ${nearGate.level}) â€” E pour entrer`;
      else if (this.nearNpc) targetText = `[E] Parler Ã  ${this.nearNpc.name}`;
    }
    const shadowInfo = this.shadows && this.shadows.length ? ` | Ombres: ${this.shadows.length}/3` : '';
    let obj = '';
    if (this.inDungeon) {
      const boss = this.enemies.find(e=>e.isBoss && !e.dead);
      if (boss && boss.locked) obj = `[Objectif: ${this.dungeonKillCount||0}/${this.dungeonKillGoal||0} mobs]`;
      else if (boss) obj = `[Boss: ${boss.name || 'Boss'}]`;
      else if (this.dungeonExitPortal) obj = '[Portail de sortie ouvert]';
      if (this.dungeonName) obj = `[${this.dungeonRank?this.dungeonRank(this.dungeonLevel):'Donjon'} ${this.dungeonName}] ` + obj;
    }
    this.hud.target.textContent = (obj ? obj + (targetText ? ' · ' + targetText : '') : targetText) + shadowInfo;

    if (this.state !== 'playing') {
      this.updateSparks(dt);
      this.updateDrops(dt, playerPos);
      this.updateProjectiles(dt, playerPos);
      this.updateTelegraphs(dt, playerPos);
      return;
    }

    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      this.hud.message.textContent = this.messageText;
      if (this.messageTimer <= 0) this.hud.message.textContent = '';
    }

    this.updateSparks(dt);
    this.updateDrops(dt, playerPos);
    this.updateProjectiles(dt, playerPos);
    this.updateTelegraphs(dt, playerPos);
    if (this.combatTargetTimer > 0) this.combatTargetTimer -= dt;

    // Sauvegarde automatique toutes les 45 secondes.
    this._autoSaveTimer -= dt;
    if (this._autoSaveTimer <= 0) {
      this._autoSaveTimer = 45;
      if (this.state === 'playing' && !this.levelSystem.isDead()) {
        this.saveGame();
        if (this.messageTimer <= 0.3) this.setMessage('Sauvegarde automatique', 1.2);
      }
    }

    this.updateMinimap();
    this.renderMap();
    this.levelSystem.extraDef = this.inventory.defBonus();
    this.syncQuests();
    this.updateHUD();
    this.updateQuestHUD();
  }


  handleDeath() {
    this.state = 'dead';
    this.combatTarget = null;
    const xpLost = this.levelSystem.loseXp ? this.levelSystem.loseXp(0.10) : 0;
    const msg = 'Vous Ãªtes tombÃ©... Niveau ' + this.levelSystem.level + (xpLost ? ' (-' + xpLost + ' XP)' : '');
    this.setMessage(msg, 999);
    if (document.pointerLockElement) document.exitPointerLock();
    const dm = this.deathOverlay.querySelector('#death-msg');
    if (dm) dm.textContent = 'Niveau ' + this.levelSystem.level + (xpLost ? '  â€¢  -' + xpLost + ' XP' : '');
    this.deathOverlay.style.display = 'flex';
    this.saveGame();
  }

  respawn() {
    this.levelSystem.points.hp = this.levelSystem.maxHp();
    this.levelSystem.points.mp = this.levelSystem.points.maxMp;
    if (this.inDungeon) {
      this.returnToCity(false);
      this.setMessage('Vous Ãªtes de retour en ville', 2.5);
    } else if (this.world.city && this.world.city.area) {
      // Mort sur une zone de guerre : retour Ã  SÃ©oul, la ville sÃ»re.
      this.clearEnemies();
      this.clearDropsAndProjectiles();
      const rec = this._switchCity(CITY_DEFS[0].id);
      this.setMessage(`Vous avez Ã©tÃ© repoussÃ© Ã  ${rec.def.name}`, 2.5);
    }
    this.player.spawn();
    if (this.world.city && !this.world.city.area) this.saveGame();
    this.state = 'playing';
    this.deathOverlay.style.display = 'none';
    try { const p = this.canvas.requestPointerLock(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (e) {}
    this.clock.getDelta();
    this.updateHUD();
  }

  equippedCount() {
    return this.inventory.equippedCount();
  }

  equippedStat(key) {
    let sum = 0;
    for (const k of EQUIP_SLOTS) {
      const it = getItem(this.inventory.equipped[k]);
      if (it && it[key]) sum += it[key];
    }
    return sum;
  }

  critChance() {
    // Critique rare (style Rappelz) : vient du stuff + un peu de LUK
    const fromGear = this.equippedStat('crit');
    const luk = this.levelSystem?.stats?.luk || 0;
    return (fromGear * 0.01) + (luk * 0.002) + skillBonus(this.levelSystem.skills, 'crit', 'bonusCrit');
  }

  syncQuests() {
    const ready = this.questSystem.updateProgress(this.levelSystem.level, this.inventory.equippedCount()) || [];
    this.announceReadyQuests(ready);
  }

  announceReadyQuests(list) {
    if (!list || !list.length) return;
    for (const q of list) {
      this.setMessage(`QuÃªte prÃªte : ${q.title} â€” retournez voir ${this.npcName(q.giver)} pour la rÃ©compense`, 3);
    }
    this.audio.play('levelup');
  }

  flashHurt() {
    if (!this.hurtEl) return;
    this.hurtEl.classList.add('show');
    clearTimeout(this._hurtTimer);
    this._hurtTimer = setTimeout(() => this.hurtEl.classList.remove('show'), 180);
  }

  hurtPlayer(amount, label = 'PV') {
    if (this.state !== 'playing') return;
    const ppos = this.player.position;
    if (this.player.isInvulnerable()) {
      this.spawnDamageText(new THREE.Vector3(ppos.x, ppos.y + 1.9, ppos.z), 'EsquivÃ©', 'dodge');
      return;
    }
    const dmg = this.levelSystem.damage(amount);
    this.spawnDamageText(new THREE.Vector3(ppos.x, ppos.y + 1.9, ppos.z), `-${dmg}`, 'hurt');
    this.flashHurt();
    this.shake = Math.max(this.shake, 0.12);
    this.audio.play('hit');
    this.setMessage(`${label} : -${dmg} PV`, 1.2);
    if (this.levelSystem.isDead()) this.handleDeath();
  }

  // Inflige des dÃ©gÃ¢ts Ã  un ennemi (coup critique possible), affiche les dÃ©gÃ¢ts, applique recul/stagger.
  damageEnemy(e, baseDmg, opts = {}) {
    if (!e || !e.alive) return;
    let dmg = baseDmg;
    let crit = false;
    if (opts.canCrit !== false && Math.random() < this.critChance()) {
      const critPower = this.equippedStat('critPower') + ((this.inventory.setBonuses && this.inventory.setBonuses().critPower) || 0);
      dmg *= 1.5 + (critPower * 0.01); // Force Crit augmente les dÃ©gÃ¢ts critiques
      crit = true;
    }
    dmg = Math.max(1, Math.round(dmg));
    const dir = new THREE.Vector3(e.mesh.position.x - this.player.position.x, 0, e.mesh.position.z - this.player.position.z);
    if (dir.length() < 0.01) dir.set(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
    dir.normalize();
    if (opts.byAlly) e._killedByAlly = true;
    e.takeDamage(dmg, {
      knockDir: dir,
      knockForce: opts.knockForce !== undefined ? opts.knockForce : 5,
      stagger: opts.stagger,
    });
    // Rappelz-like: aggro sociale (les monstres proches assistent)
    if (!opts.byAlly && e.alive && e.socialRange > 0) {
      for (const other of this.enemies) {
        if (!other || other === e || !other.alive || other._aggro) continue;
        if (other.kind !== e.kind && !e.isBoss) continue;
        const d = other.mesh.position.distanceTo(e.mesh.position);
        if (d <= e.socialRange) { other._aggro = true; other.state = 'chase'; }
      }
    }
    const top = e.mesh.position.clone();
    top.y += 1.9 * (e.scale || 1);
    this.spawnDamageText(top, crit ? `${dmg} !` : `${dmg}`, crit ? 'crit' : 'hit');
    this.spawnSparks(new THREE.Vector3(e.mesh.position.x, e.mesh.position.y + 1.2 * (e.scale || 1), e.mesh.position.z), crit ? 0xfbbf24 : 0xffd27a);
    this.shake = Math.max(this.shake, crit ? 0.1 : 0.05);
    this.combatTarget = e;
    this.combatTargetTimer = 5;
    if (!e.alive) this.onEnemyKilled(e);
  }

  // Mort d'un ennemi : XP et progression des quÃªtes (les rÃ©compenses se rÃ©clament auprÃ¨s du donneur)
  onEnemyKilled(e) {
    if (!e || e._rewardsGiven) return;
    e._rewardsGiven = true;
    if (this.inDungeon && !e.isBoss) {
      this.dungeonKillCount = (this.dungeonKillCount || 0) + 1;
      if (this.dungeonKillGoal && this.dungeonKillCount >= this.dungeonKillGoal) {
        const boss = this.enemies.find(x => x.isBoss && x.locked);
        if (boss) { boss.locked = false; this.setMessage("Le boss s'éveille ! " + (boss.name||''), 2.8); if(this.audio) this.audio.play('boss'); }
      } else if (this.dungeonKillGoal && (this.dungeonKillCount % 2 === 0)) {
        this.setMessage(`Objectif donjon: ${this.dungeonKillCount}/${this.dungeonKillGoal} monstres`, 1.2);
      }
    }
    const levels = this.levelSystem.gainXp(e.xpReward);
    this.setMessage(`+${e.xpReward} XP`, 1.2);
    this.audio.play('enemyDie');
    const ready = this.questSystem.onKill(!!e.isBoss) || [];
    this.announceReadyQuests(ready);
    this.syncQuests();
    if (levels.length) {
      const newSlots = this.inventory.expandForLevel(this.levelSystem.level);
      const msg = `NIVEAU ${levels[levels.length - 1]} ! Appuyez sur K pour amÃ©liorer vos compÃ©tences` + (newSlots ? ' Â· Inventaire agrandi !' : '');
      this.setMessage(msg, 2.8);
      this.audio.play('levelup');
      this.saveGame();
    }
    this.raiseShadow(e);
    this.updateHUD();
  }



  // Zone d'attaque tÃ©lÃ©graphiÃ©e (frappe au sol du boss) : prÃ©vient avant de frapper








  useSkill(id) {
    const sk = SKILLS[id];
    if (!sk) return;
    const lvl = (this.levelSystem.skills[id] || 0);
    if (lvl <= 0) { this.setMessage("CompÃ©tence non apprise â€” appuyez sur K pour l'apprendre", 2); return; }
    if (sk.prereq) {
      for (const [pid, plvl] of Object.entries(sk.prereq)) {
        if ((this.levelSystem.skills[pid] || 0) < plvl) { this.setMessage('PrÃ©requis non rempli', 1.2); return; }
      }
    }
    if (!this.levelSystem.spendMp(sk.mpCost)) { this.setMessage('Pas assez de PM', 1.2); return; }
    const playerPos = this.player.position;
    // Les compÃ©tences doivent bÃ©nÃ©ficier du mÃªme bonus d'arme et d'aura d'ombre.
    const baseAtk = this.combatSystem.playerAttackDamage(this.levelSystem);
    const power = 1 + (this.levelSystem.level - 1) * 0.03;
    if (id === 'dash') {
      const forward = new THREE.Vector3(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
      this.player.position.addScaledVector(forward, 6);
      this.player.position.y = this.player.world.heightAt(this.player.position.x, this.player.position.z);
      this.player.mesh.position.x = this.player.position.x;
      this.player.mesh.position.z = this.player.position.z;
      this.player.mesh.position.y = this.player.position.y + this.player.feetOffset;
      const dmg = baseAtk * sk.dmgFactor * (0.6 + lvl * 0.2) * power;
      for (const e of [...this.enemies]) {
        if (!e.alive) continue;
        if (e.mesh.position.distanceTo(this.player.position) < 4.2) {
          this.damageEnemy(e, dmg, { knockForce: 7, stagger: 0.3 });
        }
      }
      this.audio.play('attack');
      this.shake = 0.08;
    } else if (id === 'aoe' || id === 'ultimate') {
      const isUlt = id === 'ultimate';
      const radius = sk.radius;
      this.spawnTelegraph(playerPos.clone(), radius, 0.35, 0, false);
      const tg = this.telegraphs[this.telegraphs.length - 1];
      tg.ringMat.color.setHex(isUlt ? 0x38bdf8 : 0xa855f7);
      tg.fillMat.color.setHex(isUlt ? 0x1d4ed8 : 0x7c3aed);
      const dmg = baseAtk * sk.dmgFactor * (isUlt ? (0.5 + lvl * 0.25) : (0.6 + lvl * 0.2)) * power;
      for (const e of [...this.enemies]) {
        if (!e.alive) continue;
        if (e.mesh.position.distanceTo(playerPos) < radius) {
          this.damageEnemy(e, dmg, { knockForce: isUlt ? 10 : 6, stagger: isUlt ? 0.45 : 0.3 });
        }
      }
      if (isUlt) {
        this.levelSystem.heal(sk.heal * lvl * power);
        this.setMessage(`TempÃªte d'ombres ! +${sk.heal * lvl} PV`, 1.8);
      }
      this.audio.play('attack');
      this.shake = isUlt ? 0.2 : 0.1;
    } else if (id === 'heal') {
      const amount = sk.baseHeal + lvl * sk.healPerLevel;
      this.levelSystem.heal(amount);
      this.spawnDamageText(new THREE.Vector3(playerPos.x, playerPos.y + 1.9, playerPos.z), `+${amount}`, 'heal');
      this.setMessage(`+${amount} PV`, 1.4);
      this.audio.play('levelup');
    }
    this.updateHUD();
  }










  cycleLockTarget() {
    const alive = this.enemies.filter(e => e.alive);
    if (!alive.length) { this.lockedTarget = null; this.setMessage('Aucune cible', 0.8); return; }
    const p = this.player.position;
    alive.sort((a,b)=>a.mesh.position.distanceToSquared(p)-b.mesh.position.distanceToSquared(p));
    if (!this.lockedTarget || !this.lockedTarget.alive) {
      this.lockedTarget = alive[0];
    } else {
      const idx = alive.indexOf(this.lockedTarget);
      this.lockedTarget = alive[(idx + 1) % alive.length];
    }
    this.setMessage('Cible: ' + (this.lockedTarget.isBoss ? 'Boss' : 'Ennemi'), 0.8);
  }

  updateLockOn() {
    const t = this.lockedTarget;
    if (!t || !t.alive) { this.lockedTarget = null; return; }
    const p = this.player.position;
    const e = t.mesh.position;
    const dx = e.x - p.x; const dz = e.z - p.z;
    if (Math.hypot(dx, dz) > 32) { this.lockedTarget = null; return; }
    this.combatTarget = t;
    this.combatTargetTimer = Math.max(this.combatTargetTimer, 1.5);
    const desired = Math.atan2(dx, dz);
    // Lissage vers la cible
    let diff = desired - this.player.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.player.yaw += diff * 0.12;
  }






  updateHUD() {
    const L = this.levelSystem;
    this.hud.level.textContent = L.level;
    this.hud.hpBar.style.width = (L.points.hp / L.maxHp() * 100) + '%';
    this.hud.mpBar.style.width = (L.points.mp / L.points.maxMp * 100) + '%';
    this.hud.xpBar.style.width = (L.xp / L.xpToNext * 100) + '%';
    this.hud.hpText.textContent = `${Math.round(L.points.hp)} / ${Math.round(L.maxHp())}`;
    this.hud.mpText.textContent = `${Math.round(L.points.mp)} / ${L.points.maxMp}`;
    this.hud.xpText.textContent = `${Math.round(L.xp)} / ${L.xpToNext}`;
    const bar = this.enemyBar;
    if (bar) {
      const t = this.combatTarget;
      if (t && t.alive && this.combatTargetTimer > 0) {
        bar.classList.remove('hidden');
        const rank = this.dungeonRank ? this.dungeonRank(t.dungeonLevel) : '';
        this.enemyName.textContent = `${t.name}${t.isBoss ? ' â€” BOSS' : ''} Â· Rang ${rank} (Niv. ${t.dungeonLevel}) Â· ${Math.ceil(t.stats.hp)} / ${t.stats.maxHp} PV`;
        this.enemyHpFill.style.width = Math.max(0, Math.min(100, (t.stats.hp / t.stats.maxHp) * 100)) + '%';
      } else {
        bar.classList.add('hidden');
      }
    }
  }

  loop() {
    requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.1);
    this.update(dt);
    this.updateDamageTexts(dt);
    this.composer.render();
  }

  startLoop() {
    this.clock.start();
    this.loop();
  }
}

// MÃ©thodes rÃ©parties dans des modules plus petits (UI, paramÃ¨tres, effets de combat).
Object.assign(Game.prototype, inventoryUi, skillsUi, mapUi, settingsUi, combatFx);

