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
    palette: { ground: '#2a2d36', road: '#1b1d24', sidewalk: '#676c76', plaza: '#4a4e59', border: 0x6a6f7c },
    gates: [
      { id: 'east', name: 'Faille du Centre-Est', x: 60, z: 0, level: 1 },
      { id: 'south', name: 'Faille du Quartier Sud', x: 0, z: 60, level: 2 },
      { id: 'west', name: "Faille de l'Ouest", x: -60, z: 0, level: 3 },
      { id: 'market', name: 'Faille du Marché', x: 120, z: 90, level: 4 },
      { id: 'north', name: 'Faille du Nord', x: 0, z: -60, level: 6 },
      { id: 'river', name: 'Faille du Port', x: 120, z: 150, level: 7 },
      { id: 'park', name: 'Faille du Parc', x: -120, z: -120, level: 9 },
      { id: 'tower', name: 'Faille de la Tour', x: -150, z: 150, level: 12 },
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
    subtitle: 'Île tropicale',
    desc: "Île volcanique aux plages dorées. Ses grottes cachent des failles plus dures.",
    seed: 17,
    palette: { ground: '#3a372c', road: '#24221c', sidewalk: '#8f8474', plaza: '#5e594a', border: 0x7d7663 },
    sky: {
      skyTopDay: '#1e78c8', skyHorizonDay: '#ffe2b0', skyDusk: '#ff7a3a',
      fogDay: '#e8c9a0', fogNight: '#16202e', hemiSkyDay: '#ffe9c8',
      hemiGroundDay: '#6a5a3a', ambDay: '#b8a888', sunNoon: '#fff0d0',
    },
    gates: [
      { id: 'jeju_plage', name: 'Grotte de la Plage', x: 60, z: 0, level: 3 },
      { id: 'jeju_port', name: 'Repaire des Contrebandiers', x: 0, z: 60, level: 5 },
      { id: 'jeju_volcan', name: 'Cratère du Volcan', x: -60, z: 0, level: 8 },
      { id: 'jeju_jungle', name: 'Jungle Nocturne', x: 0, z: -60, level: 10 },
      { id: 'jeju_abysse', name: "Fosse d'Émeraude", x: 120, z: 90, level: 13 },
    ],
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
    palette: { ground: '#2a2228', road: '#1a1418', sidewalk: '#5a4a56', plaza: '#4a3a48', border: 0x63485e },
    sky: {
      skyTopDay: '#3a1030', skyHorizonDay: '#b0486a', skyDusk: '#ff3a2a',
      fogDay: '#7a3a50', fogNight: '#140812', hemiSkyDay: '#d8a0b8',
      hemiGroundDay: '#4a2a3a', ambDay: '#8a6070', sunNoon: '#ffb890', sunDawn: '#ff5030',
    },
    gates: [
      { id: 'demon_beru', name: 'Porte de Beru', x: 60, z: 0, level: 14 },
      { id: 'demon_igris', name: "Trône d'Igris", x: 0, z: 60, level: 16 },
      { id: 'demon_tusk', name: 'Fosse de Tusk', x: -60, z: 0, level: 18 },
      { id: 'demon_fourmi', name: 'Tour du Roi des Fourmis', x: 0, z: -60, level: 20 },
      { id: 'demon_abime', name: 'Abîme du Monarque', x: -120, z: -120, level: 24 },
    ],
    npcs: [
      { id: 'merchant_demon', kind: 'merchant', name: 'Marchand démoniaque', x: 7, z: 4, yaw: Math.PI + 0.6, tint: 0xff7aa0 },
      { id: 'warp_demon', kind: 'warp', name: 'Portail dimensionnel', x: -7, z: 4, yaw: 1.2, tint: 0xc084fc },
    ],
  },
];
