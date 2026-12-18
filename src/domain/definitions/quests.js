// Histoire principale inspirée de Solo Leveling.
// Chaque quête est donnée par un PNJ (`giver`) et se débloque dans l'ordre.
// Types : kills, level, gate, boss, equip, bosslevel.
export const QUEST_DEFS = [
  {
    id: 'q1', minLevel: 1, giver: 'guild', title: 'Le double donjon', type: 'kills', target: 5,
    desc: 'Vaincre 5 monstres dans les donjons',
    story: "Go Gun-Hee, président de l'Association des Chasseurs : « Vous êtes le survivant du double donjon. Prouvez que cet éveil n'est pas un hasard. Éliminez cinq monstres dans les failles. »",
    rewardXp: 60, rewardGold: 30,
  },
  {
    id: 'q2', minLevel: 2, giver: 'guild', title: "L'éveil du Monarque", type: 'level', target: 5,
    desc: 'Atteindre le niveau 5',
    story: "« Le Système vous a choisi. Montez au niveau 5. Chaque niveau vous rapproche de la vérité sur votre pouvoir. »",
    rewardXp: 120, rewardGold: 50,
  },
  {
    id: 'q3', minLevel: 2, giver: 'scout', title: 'Première reconnaissance', type: 'gate', target: 1,
    desc: 'Approcher un portail de donjon en ville',
    story: "Cha Hae-In : « Les failles apparaissent partout en ville : quartiers nord, port, centre… Repérez une faille pour que l'Association puisse sécuriser le périmètre. »",
    rewardXp: 100, rewardGold: 40,
  },
  {
    id: 'q4', minLevel: 3, giver: 'scout', title: "Igris, le chevalier rouge", type: 'boss', target: 1,
    desc: "Vaincre le boss d'un donjon",
    story: "« Au fond de chaque grotte veille un boss. Vainquez Igris, le chevalier rouge. Quand il tombera, le donjon s'effondrera… mais une faille plus dangereuse s'ouvrira. »",
    rewardXp: 300, rewardGold: 100, rewardItem: { id: 'ring_atk', lvl: 3 },
  },
  {
    id: 'q5', minLevel: 4, giver: 'smith', title: "Équipement de chasseur", type: 'equip', target: 4,
    desc: "Porter 4 pièces d'équipement",
    story: "Baek Yoon-Ho : « Un chasseur sans armure est un mort en sursis. Équipez au moins quatre pièces avant d'affronter des portes rouges. »",
    rewardXp: 180, rewardGold: 70, rewardItem: { id: 'potion_hp', count: 3 },
  },
  {
    id: 'q6', minLevel: 5, giver: 'veteran', title: 'La porte rouge', type: 'bosslevel', target: 2,
    desc: "Vaincre le boss d'un donjon de niveau 2 ou plus",
    story: "Woo Jin-Chul : « Les portes rouges n'ont pas de retour possible. Survivez à un donjon de niveau 2 et rapportez-moi la preuve. »",
    rewardXp: 400, rewardGold: 150,
  },
  {
    id: 'q7', minLevel: 8, giver: 'smith', title: "Forger sa force", type: 'level', target: 10,
    desc: 'Atteindre le niveau 10',
    story: "« Votre ombre grandit. Atteignez le niveau 10, puis je vous donnerai une lame digne d'un vrai chasseur. »",
    rewardXp: 500, rewardGold: 180, rewardItem: { id: 'sword_iron', lvl: 4 },
  },
  {
    id: 'q8', minLevel: 10, giver: 'guild', title: 'Château des démons', type: 'bosslevel', target: 3,
    desc: "Vaincre le boss d'un donjon de niveau 3 ou plus",
    story: "Go Gun-Hee : « Le Château des Démons s'ouvre. Beru et Tusk règnent sur les étages. Abattez le boss d'un donjon de niveau 3. »",
    rewardXp: 700, rewardGold: 250, rewardItem: { id: 'sword_void' },
  },
  {
    id: 'q9', minLevel: 11, giver: 'scout', title: "L'armée des ombres", type: 'kills', target: 30,
    desc: 'Vaincre 30 monstres au total',
    story: "Cha Hae-In : « Les monstres affluent depuis les failles du port. Éliminez 30 monstres au total pour affaiblir leur armée. »",
    rewardXp: 800, rewardGold: 220,
  },
  {
    id: 'q10', minLevel: 13, giver: 'veteran', title: 'Menace de rang S', type: 'bosslevel', target: 5,
    desc: "Vaincre le boss d'un donjon de niveau 5 ou plus",
    story: "Woo Jin-Chul : « Une faille de rang S menace le quartier nord. Abattez le boss d'un donjon de niveau 5 pour empêcher une catastrophe. »",
    rewardXp: 1000, rewardGold: 350, rewardItem: { id: 'armor_iron', lvl: 5 },
  },
  {
    id: 'q11', minLevel: 15, giver: 'guild', title: "L'île de Jeju", type: 'level', target: 15,
    desc: 'Atteindre le niveau 15',
    story: "Go Gun-Hee : « Le raid de Jeju approche. Seuls les chasseurs de haut niveau survivent. Atteignez le niveau 15. »",
    rewardXp: 1200, rewardGold: 400,
  },
  {
    id: 'q12', minLevel: 17, giver: 'scout', title: 'Le roi des fourmis', type: 'bosslevel', target: 7,
    desc: "Vaincre le boss d'un donjon de niveau 7 ou plus",
    story: "Cha Hae-In : « Le Roi des Fourmis a massacré une équipe entière. Vengez-les : terrassez un boss de donjon niveau 7. »",
    rewardXp: 1600, rewardGold: 500, rewardItem: { id: 'ring_atk', lvl: 7 },
  },
  {
    id: 'q13', minLevel: 18, giver: 'smith', title: "L'armement parfait", type: 'equip', target: 8,
    desc: "Porter 8 pièces d'équipement",
    story: "Baek Yoon-Ho : « Pour affronter les Monarques, vous devez être entièrement équipé. Remplissez chaque emplacement d'équipement. »",
    rewardXp: 900, rewardGold: 300, rewardItem: { id: 'potion_hp', count: 5 },
  },
  {
    id: 'q14', minLevel: 20, giver: 'veteran', title: 'La guerre des Monarques', type: 'bosslevel', target: 9,
    desc: "Vaincre le boss d'un donjon de niveau 9 ou plus",
    story: "Woo Jin-Chul : « Les Monarques ont commencé à bouger. Les failles les plus profondes mènent à leur domaine. Abattez un boss de niveau 9. »",
    rewardXp: 2200, rewardGold: 700,
  },
  {
    id: 'q15', minLevel: 24, giver: 'guild', title: "L'Ombre du Monarque", type: 'bosslevel', target: 12,
    desc: "Vaincre le boss d'un donjon de niveau 12 ou plus",
    story: "Go Gun-Hee : « Vous êtes devenu le Monarque des Ombres. Prouvez-le en terrassant le boss d'une faille de niveau 12. L'histoire ne fait que commencer… »",
    rewardXp: 4000, rewardGold: 1200, rewardItem: { id: 'sword_void', lvl: 10 },
  },
];
