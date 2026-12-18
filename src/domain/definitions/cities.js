// Villes du monde (style Rappelz) : chaque ville a son décor, ses PNJ,
// son téléporteur et ses propres portails de donjon.
// `gates` : portails de donjon de la ville (id unique, nom, position, niveau).
// `npcs` : PNJ de la place centrale (quêtes, marchand, téléporteur).
export const CITY_DEFS = [
  {
    id: 'seoul',
    name: 'Séoul',
    subtitle: 'Capitale des chasseurs',
    desc: "Grande ville moderne, siège de l'Association des Chasseurs.",
    seed: 0,
    theme: 'modern',
    palette: { ground: '#2a2d36', road: '#1b1d24', sidewalk: '#676c76', plaza: '#4a4e59', border: 0x6a6f7c },
    gates: [
      { id: 'east', name: 'Grotte des Gobelins (E)', x: 75, z: 20, level: 1 },
      { id: 'south', name: 'Caverne des Ombres (E)', x: -40, z: 170, level: 2 },
      { id: 'west', name: 'Grotte des Loups (D)', x: -175, z: 40, level: 3 },
      { id: 'market', name: 'Mine Abandonnée (D)', x: 170, z: -110, level: 4 },
      { id: 'north', name: 'Ruines Souterraines (D)', x: -30, z: -175, level: 6 },
      { id: 'river', name: 'Temple Oublié (C)', x: 165, z: 155, level: 7 },
      { id: 'park', name: 'Nid des Spectres (C)', x: -165, z: -140, level: 9 },
      { id: 'tower', name: 'Sanctuaire du Monarque (B)', x: -140, z: 150, level: 12 },
    ],
    npcs: [
      { id: 'guild', kind: 'quest', name: 'Go Gun-Hee (Président)', x: 0, z: -13, yaw: 0, tint: 0x9fb4ff },
      { id: 'scout', kind: 'quest', name: 'Cha Hae-In (Chasseuse S)', x: -10, z: -8, yaw: 0.9, tint: 0xffd0a0 },
      { id: 'smith', kind: 'quest', name: 'Baek Yoon-Ho (Chef de guilde)', x: 10, z: -8, yaw: -0.9, tint: 0xffa07a },
      { id: 'veteran', kind: 'quest', name: 'Woo Jin-Chul (Enquêteur)', x: -15, z: 2, yaw: 1.7, tint: 0xb8ffcf },
      { id: 'merchant', kind: 'merchant', name: 'Yoo Jin-Ho (Marchand)', x: 7, z: 4, yaw: Math.PI + 0.6, tint: 0x9dffb0 },
      { id: 'warp_seoul', kind: 'warp', name: 'Téléporteur de Séoul', x: 15, z: -4, yaw: -1.5, tint: 0x8a7dff },
    ],
  },
  {
    id: 'jeju',
    name: 'Île de Jeju',
    subtitle: 'Zone de guerre — la plus dure',
    desc: "Île volcanique infestée de monstres. Aucun portail : les monstres attaquent dès votre arrivée. Niveau 28.",
    seed: 17,
    theme: 'volcano',
    // Zone de combat : pas de portail, une horde de monstres apparaît à l'arrivée.
    area: { level: 28, count: 16 },
    palette: { ground: '#3a372c', road: '#24221c', sidewalk: '#8f8474', plaza: '#5e594a', border: 0x7d7663 },
    sky: {
      skyTopDay: '#1e78c8', skyHorizonDay: '#ffe2b0', skyDusk: '#ff7a3a',
      fogDay: '#e8c9a0', fogNight: '#16202e', hemiSkyDay: '#ffe9c8',
      hemiGroundDay: '#6a5a3a', ambDay: '#b8a888', sunNoon: '#fff0d0',
    },
    gates: [],
    npcs: [
      { id: 'merchant_jeju', kind: 'merchant', name: 'Marchande de Jeju', x: 7, z: 4, yaw: Math.PI + 0.6, tint: 0x9dffb0 },
      { id: 'warp_jeju', kind: 'warp', name: 'Téléporteur de Jeju', x: -7, z: 4, yaw: 1.2, tint: 0x8a7dff },
    ],
  },
  {
    id: 'demon',
    name: 'Royaume des Démons',
    subtitle: 'Terres sombres',
    desc: "Forteresse des Monarques. Les failles les plus profondes y règnent.",
    seed: 53,
    theme: 'demon',
    palette: { ground: '#2a2228', road: '#1a1418', sidewalk: '#5a4a56', plaza: '#4a3a48', border: 0x63485e },
    sky: {
      skyTopDay: '#3a1030', skyHorizonDay: '#b0486a', skyDusk: '#ff3a2a',
      fogDay: '#7a3a50', fogNight: '#140812', hemiSkyDay: '#d8a0b8',
      hemiGroundDay: '#4a2a3a', ambDay: '#8a6070', sunNoon: '#ffb890', sunDawn: '#ff5030',
    },
    gates: [
      { id: 'demon_beru', name: 'Porte de Beru', x: 150, z: -60, level: 14 },
      { id: 'demon_igris', name: "Trône d'Igris", x: -140, z: 120, level: 16 },
      { id: 'demon_tusk', name: 'Fosse de Tusk', x: -160, z: -80, level: 18 },
      { id: 'demon_fourmi', name: 'Tour du Roi des Fourmis', x: 80, z: 170, level: 20 },
      { id: 'demon_abime', name: 'Abîme du Monarque', x: -170, z: -160, level: 24 },
    ],
    npcs: [
      { id: 'merchant_demon', kind: 'merchant', name: 'Marchand démoniaque', x: 7, z: 4, yaw: Math.PI + 0.6, tint: 0xff7aa0 },
      { id: 'warp_demon', kind: 'warp', name: 'Portail dimensionnel', x: -7, z: 4, yaw: 1.2, tint: 0xc084fc },
    ],
  },
];
