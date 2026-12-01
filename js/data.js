// LIMIT BREAKER — données du jeu (formes, pouvoirs, ennemis, chapitres, défis, sauvegarde)
window.LB = window.LB || {};

// 10 formes. Chaque forme a un pouvoir (bouton POUVOIR) et un passif.
LB.FORMS = [
  { id: 'base', name: 'Forme de base', short: 'BASE', hair: null, eyes: null, aura: 0xcfeaff, aura2: 0xffffff,
    dmg: 1, spd: 1, def: 1, drain: 0, bp: 1, flare: 0, glow: 0, lightning: false, power: 'kiai', tech: 'barrage',
    blastKind: 'normal', finisher: 'upper', passive: 'Ta forme naturelle.' },
  { id: 'braise', name: 'Éveil I · Braise', short: 'BRAISE', hair: 0xd8283a, eyes: 0xff3a3a, aura: 0xff4a24, aura2: 0xffc040,
    dmg: 1.6, spd: 1.12, def: 1.2, drain: 1.0, bp: 2, flare: 0.4, glow: 0.25, power: 'nova', tech: 'phoenix', burn: true,
    blastKind: 'fire', finisher: 'flame', passive: 'Coups brûlants : tes frappes enflamment l\'ennemi.' },
  { id: 'tempete', name: 'Éveil II · Tempête', short: 'TEMPÊTE', hair: 0x3cb6ff, eyes: 0x8fe6ff, aura: 0x3aa8ff, aura2: 0xe6faff,
    dmg: 2.3, spd: 1.28, def: 1.4, drain: 1.6, bp: 4, flare: 0.6, glow: 0.4, lightning: true, power: 'chain', tech: 'flashstep', cheapDash: true, dashHit: true,
    blastKind: 'bolt', finisher: 'thunder', passive: 'Pas de l\'éclair : le dash ne coûte presque rien et électrocute ceux que tu traverses.' },
  { id: 'neant', name: 'Éveil III · Néant', short: 'NÉANT', hair: 0x9a3cff, eyes: 0xe080ff, aura: 0x8a2cff, aura2: 0xff70d8,
    dmg: 3.2, spd: 1.35, def: 1.7, drain: 2.2, bp: 8, flare: 0.8, glow: 0.5, lightning: true, power: 'blackhole', tech: 'voidblade', leech: 0.06, dashHit: true,
    blastKind: 'void', finisher: 'void', passive: 'Vol de vie : 6% des dégâts infligés te soignent.' },
  { id: 'titan', name: 'Éveil IV · Titan', short: 'TITAN', hair: 0xffb020, eyes: 0xfff080, aura: 0xffa018, aura2: 0xfff0a0,
    dmg: 4.3, spd: 1.25, def: 2.4, drain: 2.6, bp: 15, flare: 1.0, glow: 0.55, lightning: true, power: 'meteor', tech: 'quake', armor: true, size: 1.12, dashHit: true,
    blastKind: 'heavy', finisher: 'quake', passive: 'Super-armure : les petits coups ne t\'interrompent plus.' },
  { id: 'spectre', name: 'Éveil V · Spectre', short: 'SPECTRE', hair: 0x30f0d0, eyes: 0xc0fff4, aura: 0x30f0d0, aura2: 0xe0fffa,
    dmg: 5.6, spd: 1.48, def: 2.6, drain: 3.0, bp: 30, flare: 0.85, glow: 0.6, power: 'clones', tech: 'souls', echo: true, dashHit: true,
    blastKind: 'spread', finisher: 'ghost', passive: 'Écho : un double fantôme frappe en même temps que toi.' },
  { id: 'solaire', name: 'Éveil VI · Solaire', short: 'SOLAIRE', hair: 0xfff2a8, eyes: 0xffffff, aura: 0xffe070, aura2: 0xffffff,
    dmg: 7.2, spd: 1.55, def: 3, drain: 3.4, bp: 60, flare: 1.0, glow: 0.8, lightning: true, power: 'supernova', tech: 'solarray', regen: 0.012, dashHit: true,
    blastKind: 'laser', finisher: 'sun', passive: 'Régénération : ta vie remonte toute seule.' },
  { id: 'argent', name: 'Forme Ultime · Argent', short: 'ULTIME', hair: 0xe8eef6, eyes: 0xff2030, aura: 0xdfe9f4, aura2: 0x9fbcd8,
    dmg: 9, spd: 1.7, def: 3.5, drain: 2.5, bp: 120, flare: 0.9, glow: 0.65, lightning: true, power: 'instinct', tech: 'thousand', sense: 0.5, dashHit: true,
    blastKind: 'rapid', finisher: 'flurry', passive: 'Sixième sens : 50% des attaques sont esquivées toutes seules.' },
  { id: 'chrono', name: 'Forme Chrono', short: 'CHRONO', hair: 0x2c3cb0, eyes: 0xffd040, aura: 0x4a6aff, aura2: 0xffd040,
    dmg: 12, spd: 1.85, def: 4.2, drain: 3.0, bp: 300, flare: 1.0, glow: 0.7, lightning: true, power: 'timestop', tech: 'haste', sense: 0.5, slowField: 0.7, rings: true, dashHit: true,
    blastKind: 'delay', finisher: 'freeze', passive: 'Champ temporel : les ennemis autour de toi sont ralentis.' },
  { id: 'divin', name: 'Forme Divine · Au-delà', short: 'DIVINE', hair: 0xffffff, eyes: 0xbff6ff, aura: 0xffffff, aura2: 0xbfe0ff,
    dmg: 20, spd: 1, def: 8, drain: 0, bp: Infinity, flare: 1.0, glow: 1, lightning: false, power: 'erase', tech: 'judgment', godwalk: true, halo: true, prism: true,
    blastKind: 'flick', finisher: 'upper', passive: 'Marche divine : tu ne cours plus. Tu n\'en as plus besoin. Les attaques rebondissent sur toi.' },
];

// Variantes des attaques de base selon la forme (affichées dans le menu FORMES)
LB.BLAST_DESC = { normal: 'Boule de ki', fire: 'Boules de feu qui brûlent', bolt: 'Éclairs ultra-rapides qui rebondissent sur un 2e ennemi', void: 'Orbes du Néant à tête chercheuse', heavy: 'Énormes boules explosives',
  spread: 'Trois tirs en éventail', laser: 'Lasers qui transpercent tout', rapid: 'Mitraillage', delay: 'Orbes qui s\'arrêtent puis foncent', flick: 'Pichenette dévastatrice' };
LB.FINISH_DESC = { upper: 'Uppercut', flame: 'Explosion de flammes', thunder: 'La foudre tombe sur la cible', void: 'Implosion qui aspire les ennemis proches', quake: 'Onde de choc au sol',
  ghost: 'Trois coups fantômes', sun: 'Éruption solaire', flurry: 'Rafale de coups invisibles', freeze: 'Fige la cible dans le temps' };

// Pouvoirs (bouton POUVOIR) : coût en ki, recharge en secondes
LB.POWERS = {
  kiai: { name: 'Kiai', short: 'KIAI', cost: 10, cd: 4, desc: 'Une onde de choc repousse tout le monde autour de toi.' },
  nova: { name: 'Nova de Braise', short: 'NOVA', cost: 20, cd: 6, desc: 'Explosion de feu autour de toi.' },
  chain: { name: 'Foudre en chaîne', short: 'FOUDRE', cost: 22, cd: 7, desc: 'La foudre frappe tous les ennemis et les paralyse.' },
  blackhole: { name: 'Trou noir', short: 'TROU NOIR', cost: 30, cd: 10, desc: 'Aspire les ennemis puis explose.' },
  meteor: { name: 'Chute du Titan', short: 'MÉTÉORE', cost: 30, cd: 9, desc: 'Tu bondis dans le ciel et t\'écrases sur ta cible.' },
  clones: { name: 'Légion spectrale', short: 'ÉCHOS', cost: 28, cd: 12, desc: 'Trois doubles fantômes attaquent avec toi.' },
  supernova: { name: 'Supernova', short: 'SUPERNOVA', cost: 50, cd: 16, desc: 'Tu crées un soleil et tu le lances.' },
  instinct: { name: 'Instinct absolu', short: 'INSTINCT', cost: 20, cd: 12, desc: 'Pendant 6 s, tu esquives tout et tu contre-attaques seul.' },
  timestop: { name: 'Arrêt du temps', short: 'STOP TEMPS', cost: 40, cd: 22, desc: 'Le temps s\'arrête 5 secondes. Seul toi bouges.' },
  barrage: { name: 'Rafale', short: 'RAFALE', cost: 15, cd: 6, desc: 'Dix tirs de ki en une seconde.' },
  phoenix: { name: 'Poing du Phénix', short: 'PHÉNIX', cost: 18, cd: 6, desc: 'Tu fonces enflammé et tu exploses sur ta cible.' },
  flashstep: { name: 'Éclair fulgurant', short: 'FULGURANT', cost: 20, cd: 7, desc: 'Cinq frappes éclair de tous les côtés à la fois.' },
  voidblade: { name: 'Lame du Néant', short: 'LAME', cost: 22, cd: 7, desc: 'Un croissant noir qui tranche tout sur son passage.' },
  quake: { name: 'Séisme', short: 'SÉISME', cost: 25, cd: 8, desc: 'Trois ondes de choc qui font décoller tout le monde.' },
  souls: { name: 'Pluie d\'âmes', short: 'ÂMES', cost: 22, cd: 7, desc: 'Huit âmes fantômes chassent tes ennemis.' },
  solarray: { name: 'Lance solaire', short: 'LANCE', cost: 30, cd: 10, desc: 'Un rayon tombe du ciel et brûle tout en dessous.' },
  thousand: { name: 'Mille Poings', short: 'MILLE POINGS', cost: 25, cd: 9, desc: 'Une rafale de 30 coups en une seconde et demie.' },
  haste: { name: 'Accélération', short: 'ACCÉLÈRE', cost: 25, cd: 14, desc: 'Pendant 6 s, tu bouges et frappes deux fois plus vite.' },
  judgment: { name: 'Jugement', short: 'JUGEMENT', cost: 0, cd: 10, desc: 'Des colonnes de lumière s\'abattent sur chaque ennemi.' },
  erase: { name: 'Effacement', short: 'EFFACER', cost: 0, cd: 25, desc: 'Un claquement de doigts. Le monde devient blanc.' },
};

LB.OUTFITS = {
  nuit:   { label: 'Nuit',   top: 0x1d2a4a, trim: 0xc8283c, pants: 0x17171f, sash: 0xc8283c, bands: 0x111116, boots: 0x2a2a32 },
  braise: { label: 'Braise', top: 0x7a1e22, trim: 0xf0b030, pants: 0x1c1a1a, sash: 0xf0b030, bands: 0x141010, boots: 0x30241e },
  jade:   { label: 'Jade',   top: 0x1d5a4a, trim: 0xe8e0c8, pants: 0x202826, sash: 0xe8e0c8, bands: 0x101614, boots: 0x26302c },
  cendre: { label: 'Cendre', top: 0xdedad2, trim: 0x222222, pants: 0x2a2a2e, sash: 0x3a3a40, bands: 0x141414, boots: 0x303034 },
};
LB.SKINS = [0xf0c8a0, 0xd9a47a, 0xa8714a, 0x6e4630];
LB.HAIRS = [
  { label: 'Noir', c: 0x17171f }, { label: 'Brun', c: 0x4a2a1a },
  { label: 'Bleu nuit', c: 0x1c2858 }, { label: 'Rouge sombre', c: 0x5a1418 },
];

// Ennemis. Les non-boss sont renforcés selon le chapitre.
LB.ENEMIES = {
  soldier: { name: 'Garde du Néant', look: { skin: 0x7d8fa0, top: 0x2a2f3a, trim: 0x8a2cff, pants: 0x1e2028, sash: 0x8a2cff, bands: 0x8a2cff, boots: 0x15161c, hair: 0x22242c, hairStyle: 'helmet', visor: 0xb070ff, eyes: 0xb070ff, pads: true },
    hp: 220, atk: 9, spd: 12, combo: 3, blastRate: 0.35, guard: 0.12, dodge: 0.05, beam: false, ki: 0xb070ff, xp: 40, scale: 1 },
  elite: { name: 'Élite du Néant', look: { skin: 0x8a8090, top: 0x3a1f4a, trim: 0xff4060, pants: 0x1a1420, sash: 0xff4060, bands: 0xff4060, boots: 0x120e14, hair: 0x2a1a30, hairStyle: 'helmet', visor: 0xff4060, eyes: 0xff4060, pads: true, cape: 0x5a1830 },
    hp: 420, atk: 14, spd: 14, combo: 4, blastRate: 0.4, guard: 0.28, dodge: 0.12, beam: true, ki: 0xff4060, xp: 80, scale: 1.05 },
  sentinel: { name: 'Sentinelle d\'Or', look: { skin: 0xe8dcc0, top: 0x3a3020, trim: 0xffd040, pants: 0x2a2418, sash: 0xffd040, bands: 0xffd040, boots: 0x1a1610, hair: 0xd4a030, hairStyle: 'helmet', visor: 0xffe070, eyes: 0xffe070, pads: true, padColor: 0xd4a030, cape: 0xf0e0b0 },
    hp: 700, atk: 20, spd: 16, combo: 4, blastRate: 0.45, guard: 0.35, dodge: 0.2, beam: true, ki: 0xffd040, xp: 140, scale: 1.1 },
  skarn: { name: 'Skarn la Brute', boss: true, look: { skin: 0xb8442e, top: 0x2a1a14, trim: 0xe0a030, pants: 0x2a1a14, sash: 0xe0a030, bands: 0xe0a030, boots: 0x1a0f0a, hair: 0x101010, hairStyle: 'mohawk', eyes: 0xffd040, pads: true, horns: 0xe8dcc0, bulk: 1.25 },
    hp: 1400, atk: 18, spd: 11, combo: 4, blastRate: 0.3, guard: 0.2, dodge: 0.05, beam: true, ki: 0xff7020, xp: 300, scale: 1.3, powers: ['nova'] },
  lyss: { name: 'Lyss l\'Éclair', boss: true, look: { skin: 0xd4c8ec, top: 0x2a1a3a, trim: 0xff40c0, pants: 0x1a1024, sash: 0xff40c0, bands: 0xff40c0, boots: 0x140c1c, hair: 0x8a40d0, hairStyle: 'long', eyes: 0xff60d0, bulk: 0.88, female: true },
    hp: 2210, atk: 17, spd: 21, combo: 5, blastRate: 0.5, guard: 0.25, dodge: 0.38, beam: true, ki: 0xff40c0, xp: 450, scale: 0.98, powers: ['chain'] },
  oru: { name: 'Maîtresse Oru', boss: true, spar: true, look: { skin: 0xc8946a, top: 0x2a4a78, trim: 0xf0e8d0, pants: 0x1c2a44, sash: 0xf0e8d0, bands: 0xf0e8d0, boots: 0x1a1a22, hair: 0xeeeeee, hairStyle: 'bun', eyes: 0x5ab0ff, female: true, bulk: 0.9 },
    hp: 3520, atk: 20, spd: 19, combo: 5, blastRate: 0.45, guard: 0.45, dodge: 0.4, beam: true, ki: 0x60c0ff, xp: 500, scale: 1.02, powers: ['kiai'] },
  drekk: { name: 'Drekk le Colosse', boss: true, look: { skin: 0x6a7068, top: 0x3a4038, trim: 0x60ff90, pants: 0x2a2e28, sash: 0x60ff90, bands: 0x60ff90, boots: 0x1a1c18, hair: 0x2a2e28, hairStyle: 'none', eyes: 0x60ff90, pads: true, horns: 0x2a2e28, bulk: 1.4 },
    hp: 6480, atk: 30, spd: 9, combo: 4, blastRate: 0.3, guard: 0.45, dodge: 0.02, beam: true, ki: 0x60ff90, xp: 700, scale: 1.8, powers: ['meteor'] },
  vorath: { name: 'Vorath', boss: true, look: { skin: 0xd0d8e4, top: 0x2a2418, trim: 0xd4a030, pants: 0x1a1610, sash: 0xd4a030, bands: 0xd4a030, boots: 0x1a1610, hair: 0xf4f4f8, hairStyle: 'long', eyes: 0xff2040, pads: true, padColor: 0xd4a030, horns: 0xf4f0e0, cape: 0x8a1020, bulk: 1.1 },
    hp: 11440, atk: 34, spd: 18, combo: 5, blastRate: 0.45, guard: 0.35, dodge: 0.28, beam: true, ki: 0xff2040, xp: 1200, scale: 1.25, powers: ['blackhole'] },
  vorathX: { name: 'Vorath · Dévoreur d\'Étoiles', boss: true, look: { skin: 0x2a1a24, top: 0x120a0e, trim: 0xff2040, pants: 0x0a0608, sash: 0xff2040, bands: 0xff2040, boots: 0x0a0608, hair: 0xff2040, hairStyle: 'long', eyes: 0xffe040, pads: true, padColor: 0x3a0a14, horns: 0x101010, cape: 0x3a0610, bulk: 1.25 },
    hp: 22800, atk: 44, spd: 21, combo: 5, blastRate: 0.5, guard: 0.35, dodge: 0.3, beam: true, ki: 0xff2040, xp: 2000, scale: 1.4, powers: ['blackhole', 'nova'], phase: true },
  echo: { name: 'Écho, le Kaen Sombre', boss: true, look: { skin: 0x9a8a90, top: 0x101014, trim: 0x8a2cff, pants: 0x08080a, sash: 0x8a2cff, bands: 0x8a2cff, boots: 0x101012, hair: 0x5a10a0, hairStyle: 'spiky', eyes: 0xff30a0 },
    hp: 31200, atk: 52, spd: 24, combo: 5, blastRate: 0.5, guard: 0.4, dodge: 0.4, beam: true, ki: 0xb040ff, xp: 2600, scale: 1, powers: ['clones', 'chain'] },
  nyx: { name: 'Nyx, Séraphin Noir', boss: true, look: { skin: 0xe8e0f0, top: 0x0e0e18, trim: 0xc0c8ff, pants: 0x0a0a12, sash: 0xc0c8ff, bands: 0xc0c8ff, boots: 0x0a0a12, hair: 0x101018, hairStyle: 'long', eyes: 0x9fb0ff, female: true, wings: 0x14141e, bulk: 0.92 },
    hp: 48000, atk: 60, spd: 27, combo: 5, blastRate: 0.6, guard: 0.35, dodge: 0.5, beam: true, ki: 0x9fb0ff, xp: 3400, scale: 1.05, powers: ['supernova', 'chain'] },
  aeon: { name: 'Aeon, Maître du Temps', boss: true, look: { skin: 0xc8b090, top: 0x1a2048, trim: 0xffd040, pants: 0x10142c, sash: 0xffd040, bands: 0xffd040, boots: 0x0c0e1e, hair: 0xe8e0c8, hairStyle: 'long', eyes: 0xffd040, pads: true, padColor: 0xd4a030, halo: 0xffd040, cape: 0x1a2048, bulk: 1.05 },
    hp: 70400, atk: 70, spd: 22, combo: 5, blastRate: 0.5, guard: 0.45, dodge: 0.35, beam: true, ki: 0xffd040, xp: 4200, scale: 1.2, powers: ['timestop', 'blackhole'] },
  zero: { name: 'Zéro, l\'Origine', boss: true, look: { skin: 0xf4f4f8, top: 0xf0f0f4, trim: 0x101010, pants: 0xe8e8ee, sash: 0x101010, bands: 0x101010, boots: 0xdadae0, hair: 0xffffff, hairStyle: 'none', eyes: 0x101010, halo: 0xffffff, wings: 0xf4f4f8, bulk: 1.05 },
    hp: 119000, atk: 85, spd: 25, combo: 5, blastRate: 0.6, guard: 0.45, dodge: 0.45, beam: true, ki: 0xffffff, xp: 6000, scale: 1.3, powers: ['timestop', 'supernova', 'blackhole'], phase: true },
};

LB.CHAPTERS = [
  { title: 'Le Réveil du Canyon', arena: 'canyon', waves: [['soldier']], xp: 60, tokens: 1,
    intro: [['oru', 'Kaen. Un vaisseau du Néant s\'est posé dans le Canyon Rouge.'], ['oru', 'Tu t\'entraînes depuis dix ans. Montre-moi ce que ça vaut.'], ['hero', 'Je m\'en occupe, Maîtresse.']],
    outro: [['hero', 'Un seul garde... Ils en ont envoyé d\'autres, je le sens.']],
    tip: 'Joystick : bouger · Maintiens FRAPPE pour enchaîner les combos · Ta caméra suit ta cible' },
  { title: 'Patrouille du Néant', arena: 'canyon', waves: [['soldier', 'soldier'], ['soldier', 'elite']], xp: 120, tokens: 1,
    intro: [['hero', 'Toute une patrouille. Parfait, je chauffais à peine.']],
    outro: [['oru', 'Leur chef arrive. Tu as senti cette puissance ?'], ['hero', 'Oui... énorme.']],
    tip: 'CHARGE : remplis ton ki · KI : tirs d\'énergie · GARDE au dernier moment = parade parfaite' },
  { title: 'Skarn la Brute', arena: 'canyon', waves: [['skarn']], xp: 250, tokens: 2, unlock: 1,
    intro: [['skarn', 'Un gamin ? Vorath m\'envoie écraser un gamin ?'], ['hero', 'Le gamin va te renvoyer chez toi.']],
    outro: [['hero', 'Ce feu... dans ma poitrine...'], ['oru', 'Ton premier Éveil, Kaen. La Braise. Chaque Éveil t\'apportera un nouveau POUVOIR.']],
    tip: 'SPÉCIAL : maintiens pour charger un rayon · POUVOIR : la technique de ta forme actuelle' },
  { title: 'La Ville en Cendres', arena: 'city', waves: [['soldier', 'soldier', 'soldier'], ['elite', 'elite']], xp: 300, tokens: 2,
    intro: [['oru', 'Ils attaquent la ville. Il n\'y a plus personne, mais elle brûle.'], ['hero', 'Ils vont le payer.']],
    outro: [['lyss', 'Pas mal, pour un humain. Mais tu es lent.']],
    tip: 'ÉVEIL : touche pour te transformer · Maintiens ÉVEIL pour sauter direct à ta forme la plus puissante' },
  { title: 'Lyss l\'Éclair', arena: 'city', waves: [['lyss']], xp: 450, tokens: 2, unlock: 2,
    intro: [['lyss', 'Essaie de me toucher. Juste une fois.'], ['hero', 'Une fois suffira.']],
    outro: [['hero', 'L\'électricité... elle m\'obéit.'], ['oru', 'Éveil II, la Tempête. Viens au Temple. Il est temps.']],
    tip: 'DASH sans direction : téléportation derrière la cible' },
  { title: 'Le Temple des Nuages', arena: 'temple', waves: [['oru']], xp: 500, tokens: 2, spar: true, unlock: 3,
    intro: [['oru', 'Ici, pas d\'ennemi. Seulement moi.'], ['oru', 'Frappe-moi comme si ta vie en dépendait. Car bientôt, ce sera le cas.']],
    outro: [['oru', 'Le Néant ne t\'effraie plus. Il t\'appartient. Éveil III.'], ['oru', 'Drekk garde la porte de la Planète Néant. Va.']],
    tip: 'Combat d\'entraînement : fais tomber la vie de Maîtresse Oru à 20%' },
  { title: 'Drekk le Colosse', arena: 'planet', waves: [['elite', 'elite'], ['drekk']], xp: 700, tokens: 2,
    intro: [['drekk', 'PERSONNE. NE. PASSE.'], ['hero', 'Je vais passer.']],
    outro: [['hero', 'La porte est ouverte. Il ne reste que son armée d\'élite.']],
    tip: 'Si deux rayons se rencontrent : tapote FRAPPE le plus vite possible !' },
  { title: 'L\'Escouade d\'Élite', arena: 'planet', waves: [['elite', 'elite', 'elite'], ['elite', 'skarn']], xp: 800, tokens: 2, unlock: 4,
    intro: [['skarn', 'Tu te souviens de moi, gamin ? Cette fois, j\'ai ramené des amis.']],
    outro: [['hero', 'Mon corps... il grandit. Je me sens comme une montagne.'], ['oru', 'Éveil IV, le Titan. Rien ne t\'arrête plus.'], ['vorath', 'Intéressant. Viens donc me voir, petit humain.']],
    tip: 'Un gros combo augmente ta NOTE (D → SSS) et ton bonus d\'XP' },
  { title: 'Vorath', arena: 'void', waves: [['vorath']], xp: 1200, tokens: 2,
    intro: [['vorath', 'J\'ai dévoré cent mondes. Le tien sera le cent-unième.'], ['hero', 'Tu vas t\'étouffer avec.']],
    outro: [['vorath', 'Ha... HAHAHA ! Tu crois que c\'était ma vraie forme ?']], tip: '' },
  { title: 'Le Dévoreur d\'Étoiles', arena: 'void', waves: [['vorathX']], xp: 2000, tokens: 2, unlock: 5,
    intro: [['vorath', 'Contemple le Dévoreur d\'Étoiles.'], ['hero', 'Je contemple surtout ta défaite.']],
    outro: [['vorath', 'Impossible... un simple... humain...'], ['hero', 'Je sens des échos de moi-même... partout.'], ['oru', 'Éveil V, le Spectre. Mais Kaen... Vorath n\'était qu\'un serviteur.']], tip: '' },
  { title: 'Le Reflet', arena: 'city', waves: [['echo']], xp: 2600, tokens: 2, unlock: 6,
    intro: [['echo', 'Tu me reconnais ? Je suis toi. En mieux.'], ['hero', 'Alors tu sais déjà comment ça va finir.']],
    outro: [['hero', 'Je brûle comme un soleil...'], ['oru', 'Éveil VI, le Solaire. Les Sentinelles d\'Or arrivent.']], tip: '' },
  { title: 'Les Sentinelles d\'Or', arena: 'temple', waves: [['sentinel', 'sentinel'], ['sentinel', 'sentinel', 'sentinel']], xp: 3000, tokens: 2,
    intro: [['oru', 'Elles gardent le chemin vers Nyx, le Séraphin Noir.'], ['hero', 'Alors j\'ouvre le chemin.']],
    outro: [['nyx', 'Tu as tué mes Sentinelles. Viens mourir dans le ciel, enfant.']], tip: '' },
  { title: 'Nyx, Séraphin Noir', arena: 'planet', waves: [['nyx']], xp: 3400, tokens: 2,
    event: { form: 7, at: 0.4, lines: [['hero', 'Non... pas maintenant... pas comme ça...'], ['oru', 'Kaen ! Ton corps sait déjà quoi faire. Laisse-le bouger seul !'], ['hero', '...Je n\'ai plus besoin de réfléchir.'], ['hero', 'Je bouge, c\'est tout.']] },
    intro: [['nyx', 'Mes ailes ont vu naître des étoiles. Les tiennes ?'], ['hero', 'Je n\'ai pas d\'ailes. Je n\'en ai pas besoin.']],
    outro: [['nyx', 'Cet argent... ce regard... Aeon avait raison de te craindre.']], tip: '' },
  { title: 'Aeon, Maître du Temps', arena: 'void', waves: [['aeon']], xp: 4200, tokens: 2,
    event: { form: 8, at: 0.5, lines: [['aeon', 'Le temps est à moi. Chaque seconde de ta vie m\'appartient.'], ['hero', '...Alors pourquoi je l\'entends battre ?'], ['hero', 'Tic. Tac. Le temps vient de changer de maître.']] },
    intro: [['aeon', 'J\'ai vu ce combat mille fois. Tu perds dans chacune des versions.'], ['hero', 'Alors regarde bien celle-là.']],
    outro: [['aeon', 'Le temps... ne m\'obéit plus...'], ['oru', 'Kaen. Il reste l\'Origine. Zéro. Celui qui a tout créé.']], tip: 'Aeon peut arrêter le temps. Garde ta GARDE prête quand le temps reprend !' },
  { title: 'La Tour des Échos', arena: 'canyon', waves: [['skarn', 'lyss'], ['drekk', 'vorath'], ['echo']], xp: 5000, tokens: 2,
    intro: [['zero', 'Revis tes combats, petit dieu. Tous en même temps.'], ['hero', 'Avec plaisir.']],
    outro: [['zero', 'Viens. Au bout de tout. Là où il n\'y a plus rien.']], tip: 'Enchaîne : utilise tes POUVOIRS dès qu\'ils sont rechargés' },
  { title: 'Au-delà de la Limite', arena: 'void', waves: [['zero']], xp: 8000, tokens: 2, finale: true,
    event: { form: 9, at: 0.35, lines: [['zero', 'Tu as atteint la limite. Comme tous les autres avant toi.'], ['hero', '...La limite ?'], ['hero', 'Il n\'y en a jamais eu.'], ['oru', '...Il marche. Il ne court même plus.']] },
    intro: [['zero', 'Je suis le premier. Je serai le dernier.'], ['hero', '...Maîtresse. Si je ne reviens pas...'], ['oru', 'Tu reviendras. Va au-delà de ta limite.']],
    outro: [['zero', 'Alors... c\'est ça... l\'au-delà...'], ['hero', 'Non. Ça, c\'était juste le début.'], ['oru', 'Bienvenue au-delà de la limite, Kaen.']], tip: '' },
];

LB.SPEAKERS = {
  hero: { color: '#ff6a3a' }, oru: { name: 'Maîtresse Oru', color: '#6fc2ff' }, skarn: { name: 'Skarn', color: '#ff9a40' },
  lyss: { name: 'Lyss', color: '#ff6ad8' }, drekk: { name: 'Drekk', color: '#7aff9a' }, vorath: { name: 'Vorath', color: '#ff3a5a' },
  echo: { name: 'Écho', color: '#c070ff' }, nyx: { name: 'Nyx', color: '#9fb0ff' }, aeon: { name: 'Aeon', color: '#ffd040' }, zero: { name: 'Zéro', color: '#ffffff' },
};

// Défis : récompensés par des points de stats
LB.ACHIEVEMENTS = [
  { id: 'combo25', name: 'Enchaîneur', desc: 'Faire un combo de 25 coups', pts: 1 },
  { id: 'combo60', name: 'Tempête de poings', desc: 'Faire un combo de 60 coups', pts: 2 },
  { id: 'rankS', name: 'Style S', desc: 'Atteindre la note S', pts: 1 },
  { id: 'rankSSS', name: 'Légende', desc: 'Atteindre la note SSS', pts: 3 },
  { id: 'parry', name: 'Réflexes', desc: 'Réussir une parade parfaite', pts: 1 },
  { id: 'parry10', name: 'Intouchable', desc: 'Réussir 10 parades parfaites', pts: 2 },
  { id: 'clash', name: 'Volonté de fer', desc: 'Gagner un choc de rayons', pts: 1 },
  { id: 'timestop', name: 'Za... Non.', desc: 'Arrêter le temps', pts: 1 },
  { id: 'godwalk', name: 'Pas besoin de courir', desc: 'Vaincre un ennemi en Forme Divine', pts: 2 },
  { id: 'allforms', name: 'Toutes les formes', desc: 'Débloquer les 10 formes', pts: 3 },
  { id: 'master', name: 'Maître d\'une forme', desc: 'Atteindre la maîtrise 5 d\'une forme', pts: 2 },
  { id: 'surv10', name: 'Survivant', desc: 'Atteindre la vague 10 en Survie', pts: 2 },
  { id: 'surv25', name: 'Inépuisable', desc: 'Atteindre la vague 25 en Survie', pts: 3 },
  { id: 'nohit', name: 'Sans une égratignure', desc: 'Battre un boss sans perdre plus de 10% de vie', pts: 2 },
  { id: 'story', name: 'Au-delà', desc: 'Terminer l\'Histoire', pts: 3 },
];

// ---------- Sauvegarde ----------
LB.SAVE_KEY = 'limitbreaker_save_v1';
LB.defaultSave = () => ({
  version: 3, name: 'Kaen', level: 1, xp: 0, points: 0,
  stats: { pow: 5, spd: 5, end: 5, spi: 5 },
  forms: 0, chapter: 0,
  look: { outfit: 'nuit', skin: 0, hair: 0 },
  settings: { music: true, sfx: true, quality: 1, btn: 1, lefty: false, diff: 1, assist: true },
  survivalBest: 0, beaten: [], ach: [], mastery: {}, parries: 0, bestCombo: 0,
  rep: 0, records: {}, seenCine: {},
});
LB.loadSave = () => {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(LB.SAVE_KEY)); } catch (e) { s = null; }
  const d = LB.defaultSave();
  if (!s || typeof s !== 'object') return d;
  const out = Object.assign(d, s, { stats: Object.assign(d.stats, s.stats || {}), look: Object.assign(d.look, s.look || {}), settings: Object.assign(d.settings, s.settings || {}) });
  if ((s.version || 1) < 2) { // ancienne version : 5 formes -> 10 formes
    out.forms = Math.min(out.forms, 4); out.version = 2; out.ach = out.ach || []; out.mastery = out.mastery || {};
  }
  return out;
};
LB.writeSave = () => { try { localStorage.setItem(LB.SAVE_KEY, JSON.stringify(LB.save)); } catch (e) { /* stockage indisponible */ } };
LB.xpNeed = (lvl) => Math.floor(90 * Math.pow(lvl, 1.35));
LB.masteryLevel = (id) => Math.min(5, Math.floor(Math.sqrt(((LB.save.mastery || {})[id] || 0) / 25)));

LB.playerStats = (s = LB.save) => {
  const st = s.stats;
  return {
    hp: 420 + st.end * 60, ki: 100 + st.spi * 6, chargeRate: 32 + st.spi * 2.5,
    melee: 8 + st.pow * 1.6, blast: 5 + st.pow * 0.9, beam: 60 + st.pow * 8,
    speed: 15 + st.spd * 0.35, aspd: 1 + st.spd * 0.012,
  };
};
LB.basePower = (s = LB.save) => {
  const st = s.stats;
  return Math.round((st.pow * 130 + st.spd * 85 + st.end * 75 + st.spi * 95) * (1 + s.level * 0.08));
};
LB.save = LB.loadSave();
