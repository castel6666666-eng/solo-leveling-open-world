# Solo Leveling - Open World

Jeu d'action RPG en monde ouvert inspiré du manga **Solo Leveling**.
Construit avec **Three.js** + **Vite**.

## Prérequis
- Node.js 18+ (https://nodejs.org)

## Installation
```bash
cd "Solo Leveling - Open World"
npm install
```

## Lancer le jeu
```bash
npm run dev
```
Le navigateur s'ouvre sur http://127.0.0.1:5173

## Contrôles
- ZQSD / WASD : se déplacer
- Souris : regarder autour (clic pour verrouiller la souris)
- Clic gauche : attaquer
- Espace : esquiver
- Échap : pause / menu

## Structure
- `src/game/` : logique du jeu (Player, Enemy, World, Game, ...)
- `src/styles/` : styles de l'interface
- `public/` : assets statiques

## Roadmap
- [ ] Modèles 3D (personnage, monstres, armes)
- [ ] Système de quêtes et portails (donjons)
- [ ] Inventaire et équipement
- [ ] Sauvegarde locale
- [ ] Multijoueur (optionnel)
