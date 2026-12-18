import { Game } from './game/Game.js';
import { loadModel } from './game/ModelLoader.js';

const canvas = document.getElementById('game');

window.addEventListener('error', (e) => console.error(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => console.error(e.reason));

const loading = document.createElement('div');
loading.style.cssText = 'position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:#050814;color:#c084fc;font-family:sans-serif;font-size:20px;';
loading.textContent = 'Chargement des modèles...';
document.body.appendChild(loading);

const models = {};
function startGame() {
  loading.remove();
  try {
    const game = new Game(canvas, models);
    window.game = game;
    // Intègre les modèles GLB du city-kit (bâtiments/véhicules) de façon non bloquante.
    if (game.world && typeof game.world.loadCityKit === 'function') {
      game.world.loadCityKit().catch((e) => console.warn('city-kit:', e));
    }
    game.startLoop();
  } catch (e) {
    console.error(e);
  }
}

// Personnages humains animés (marche/course/idle) — vrais modèles riggés.
loadModel('/models/hero_soldier.glb', 1.85)
  .catch(() => loadModel('/models/Soldier.glb', 1.85))
  .catch(() => loadModel('/models/Xbot.glb', 1.85))
  .catch(() => loadModel('/models/blocky_hero.glb', 1.8))
  .then((m) => { m.userData.soloStyle = true; models.hero = m; models.npc = m; return loadModel('/models/vinish_demon.glb', 1.5); })
  .then((m) => { models.goblin = m; return loadModel('/models/vinish_bog.glb', 1.9); })
  .then((m) => { models.shadow = m; return loadModel('/models/vinish_bog.glb', 2.6); })
  .then((m) => { models.boss = m; return loadModel('/models/vinish_demon.glb', 1.7); })
  .then((m) => { models.ghost = m; return loadModel('/models/blocky_06_pirate.glb', 1.8); })
  .then((m) => { models.pirate = m; return loadModel('/models/blocky_07_astronaut.glb', 1.8); })
  .then((m) => { models.astronaut = m; return loadModel('/models/blocky_08_robot.glb', 1.8); })
  .then((m) => { models.robot = m; return loadModel('/models/blocky_09_zombie.glb', 1.8); })
  .then((m) => { models.zombie = m; return loadModel('/models/blocky_19_princess.glb', 1.8); })
  .then((m) => { models.princess = m; return loadModel('/models/hooded_rogue.glb', 1.8); })
  .then((m) => { models.hoodedRogue = m; return loadModel('/models/Xbot.glb', 1.8); })
  .catch(() => loadModel('/models/Soldier.glb', 1.8))
  .catch(() => loadModel('/models/blocky_hero.glb', 1.5))
  .then((m) => { models.goblin2 = m; startGame(); })
  .catch((e) => { console.error(e); startGame(); });