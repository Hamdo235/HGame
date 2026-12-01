// LIMIT BREAKER — données du jeu (formes, ennemis, chapitres, sauvegarde)
window.LB = window.LB || {};

LB.FORMS = [
  { id: 'base', name: 'Forme de base', short: 'BASE', hair: null, eyes: null, aura: 0xcfeaff, aura2: 0xffffff,
    dmg: 1, spd: 1, def: 1, drain: 0, bp: 1, flare: 0, glow: 0, lightning: false },
  { id: 'e1', name: 'Éveil I · Braise', short: 'ÉVEIL I', hair: 0xd8283a, eyes: 0xff3a3a, aura: 0xff4a24, aura2: 0xffc040,
    dmg: 1.35, spd: 1.12, def: 1.1, drain: 1.2, bp: 2, flare: 0.45, glow: 0.25, lightning: false },
  { id: 'e2', name: 'Éveil II · Tempête', short: 'ÉVEIL II', hair: 0x3cb6ff, eyes: 0x8fe6ff, aura: 0x3aa8ff, aura2: 0xe6faff,
    dmg: 1.75, spd: 1.25, def: 1.2, drain: 2.4, bp: 5, flare: 0.75, glow: 0.4, lightning: true },
  { id: 'e3', name: 'Éveil III · Néant', short: 'ÉVEIL III', hair: 0x9a3cff, eyes: 0xe080ff, aura: 0x8a2cff, aura2: 0xff70d8,
    dmg: 2.2, spd: 1.35, def: 1.3, drain: 3.6, bp: 10, flare: 1, glow: 0.5, lightning: true },
  { id: 'ult', name: 'Forme Ultime · Argent', short: 'ULTIME', hair: 0xe8eef6, eyes: 0xff2030, aura: 0xdfe9f4, aura2: 0x9fbcd8,
    dmg: 3.0, spd: 1.5, def: 1.5, drain: 1.5, bp: 50, flare: 0.9, glow: 0.65, lightning: true, sense: 0.35 },
];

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

// Ennemis. hp/atk/spd sont multipliés par l'échelle du chapitre pour les non-boss.
LB.ENEMIES = {
  soldier: { name: 'Garde du Néant', look: { skin: 0x7d8fa0, top: 0x2a2f3a, trim: 0x8a2cff, pants: 0x1e2028, sash: 0x8a2cff, bands: 0x8a2cff, boots: 0x15161c, hair: 0x22242c, hairStyle: 'helmet', visor: 0xb070ff, eyes: 0xb070ff, pads: true },
    hp: 220, atk: 9, spd: 12, combo: 3, blastRate: 0.35, guard: 0.12, dodge: 0.05, beam: false, ki: 0xb070ff, xp: 40, scale: 1 },
  elite: { name: 'Élite du Néant', look: { skin: 0x8a8090, top: 0x3a1f4a, trim: 0xff4060, pants: 0x1a1420, sash: 0xff4060, bands: 0xff4060, boots: 0x120e14, hair: 0x2a1a30, hairStyle: 'helmet', visor: 0xff4060, eyes: 0xff4060, pads: true, cape: 0x5a1830 },
    hp: 420, atk: 14, spd: 14, combo: 4, blastRate: 0.4, guard: 0.28, dodge: 0.12, beam: true, ki: 0xff4060, xp: 80, scale: 1.05 },
  skarn: { name: 'Skarn la Brute', boss: true, look: { skin: 0xb8442e, top: 0x2a1a14, trim: 0xe0a030, pants: 0x2a1a14, sash: 0xe0a030, bands: 0xe0a030, boots: 0x1a0f0a, hair: 0x101010, hairStyle: 'mohawk', eyes: 0xffd040, pads: true, horns: 0xe8dcc0, bulk: 1.25 },
    hp: 1400, atk: 18, spd: 11, combo: 4, blastRate: 0.3, guard: 0.2, dodge: 0.05, beam: true, ki: 0xff7020, xp: 300, scale: 1.3,
    lines: ['Un gamin ? Vorath m\'envoie écraser un gamin ?', 'Tu tiens debout... pas pour longtemps !'] },
  lyss: { name: 'Lyss l\'Éclair', boss: true, look: { skin: 0xd4c8ec, top: 0x2a1a3a, trim: 0xff40c0, pants: 0x1a1024, sash: 0xff40c0, bands: 0xff40c0, boots: 0x140c1c, hair: 0x8a40d0, hairStyle: 'long', eyes: 0xff60d0, bulk: 0.88, female: true },
    hp: 1700, atk: 17, spd: 21, combo: 5, blastRate: 0.5, guard: 0.25, dodge: 0.38, beam: true, ki: 0xff40c0, xp: 450, scale: 0.98 },
  oru: { name: 'Maîtresse Oru', boss: true, spar: true, look: { skin: 0xc8946a, top: 0x2a4a78, trim: 0xf0e8d0, pants: 0x1c2a44, sash: 0xf0e8d0, bands: 0xf0e8d0, boots: 0x1a1a22, hair: 0xeeeeee, hairStyle: 'bun', eyes: 0x5ab0ff, female: true, bulk: 0.9 },
    hp: 2200, atk: 20, spd: 19, combo: 5, blastRate: 0.45, guard: 0.45, dodge: 0.4, beam: true, ki: 0x60c0ff, xp: 500, scale: 1.02 },
  drekk: { name: 'Drekk le Colosse', boss: true, look: { skin: 0x6a7068, top: 0x3a4038, trim: 0x60ff90, pants: 0x2a2e28, sash: 0x60ff90, bands: 0x60ff90, boots: 0x1a1c18, hair: 0x2a2e28, hairStyle: 'none', eyes: 0x60ff90, pads: true, horns: 0x2a2e28, bulk: 1.4 },
    hp: 3600, atk: 30, spd: 9, combo: 4, blastRate: 0.3, guard: 0.45, dodge: 0.02, beam: true, ki: 0x60ff90, xp: 700, scale: 1.8 },
  vorath: { name: 'Vorath', boss: true, look: { skin: 0xd0d8e4, top: 0x2a2418, trim: 0xd4a030, pants: 0x1a1610, sash: 0xd4a030, bands: 0xd4a030, boots: 0x1a1610, hair: 0xf4f4f8, hairStyle: 'long', eyes: 0xff2040, pads: true, padColor: 0xd4a030, horns: 0xf4f0e0, cape: 0x8a1020, bulk: 1.1 },
    hp: 5200, atk: 34, spd: 18, combo: 5, blastRate: 0.45, guard: 0.35, dodge: 0.28, beam: true, ki: 0xff2040, xp: 1200, scale: 1.25 },
  vorathX: { name: 'Vorath · Dévoreur d\'Étoiles', boss: true, look: { skin: 0x2a1a24, top: 0x120a0e, trim: 0xff2040, pants: 0x0a0608, sash: 0xff2040, bands: 0xff2040, boots: 0x0a0608, hair: 0xff2040, hairStyle: 'long', eyes: 0xffe040, pads: true, padColor: 0x3a0a14, horns: 0x101010, cape: 0x3a0610, bulk: 1.25 },
    hp: 9500, atk: 44, spd: 21, combo: 5, blastRate: 0.5, guard: 0.35, dodge: 0.3, beam: true, ki: 0xff2040, xp: 2000, scale: 1.4 },
};

LB.CHAPTERS = [
  { title: 'Le Réveil du Canyon', arena: 'canyon', waves: [['soldier']], xp: 60, tokens: 1,
    intro: [['oru', 'Kaen. Un vaisseau du Néant s\'est posé dans le Canyon Rouge.'], ['oru', 'Tu t\'entraînes depuis dix ans. Montre-moi ce que ça vaut.'], ['hero', 'Je m\'en occupe, Maîtresse.']],
    outro: [['hero', 'Un seul garde... Ils en ont envoyé d\'autres, je le sens.']],
    tip: 'Joystick : bouger · FRAPPE : combo (se rue sur la cible si elle est loin) · ▲ ▼ : voler' },
  { title: 'Patrouille du Néant', arena: 'canyon', waves: [['soldier', 'soldier'], ['soldier', 'elite']], xp: 120, tokens: 1,
    intro: [['hero', 'Toute une patrouille. Parfait, je chauffais à peine.']],
    outro: [['oru', 'Leur chef arrive. Tu as senti cette puissance ?'], ['hero', 'Oui... énorme.']],
    tip: 'Reste appuyé sur CHARGE pour remplir ton ki · KI : tir d\'énergie · GARDE au bon moment = contre-attaque' },
  { title: 'Skarn la Brute', arena: 'canyon', waves: [['skarn']], xp: 250, tokens: 2, unlock: 1,
    intro: [['skarn', 'Un gamin ? Vorath m\'envoie écraser un gamin ?'], ['hero', 'Le gamin va te renvoyer chez toi.']],
    outro: [['hero', 'Ce feu... dans ma poitrine...'], ['oru', 'C\'est ton premier Éveil, Kaen. La Braise. Maîtrise-la.']],
    tip: 'SPÉCIAL : reste appuyé pour charger un rayon, relâche pour tirer' },
  { title: 'La Ville en Cendres', arena: 'city', waves: [['soldier', 'soldier', 'soldier'], ['elite', 'elite']], xp: 300, tokens: 2,
    intro: [['oru', 'Ils attaquent la ville. Il n\'y a plus personne, mais elle brûle.'], ['hero', 'Ils vont le payer.']],
    outro: [['lyss', 'Pas mal, pour un humain. Mais tu es lent.']],
    tip: 'ÉVEIL : transforme-toi (il faut au moins 30% de ki). L\'éveil consomme du ki.' },
  { title: 'Lyss l\'Éclair', arena: 'city', waves: [['lyss']], xp: 450, tokens: 2, unlock: 2,
    intro: [['lyss', 'Essaie de me toucher. Juste une fois.'], ['hero', 'Une fois suffira.']],
    outro: [['hero', 'L\'électricité... elle obéit.'], ['oru', 'Éveil II, la Tempête. Viens au Temple. Il est temps.']],
    tip: 'DASH sans direction : téléportation derrière la cible' },
  { title: 'Le Temple des Nuages', arena: 'temple', waves: [['oru']], xp: 500, tokens: 2, spar: true,
    intro: [['oru', 'Ici, pas d\'ennemi. Seulement moi.'], ['oru', 'Frappe-moi comme si ta vie en dépendait. Car bientôt, ce sera le cas.']],
    outro: [['oru', 'Tu as dépassé ce que je pouvais t\'apprendre.'], ['oru', 'Drekk garde la porte de la Planète Néant. Va.']],
    tip: 'Combat d\'entraînement : fais tomber la vie de Maîtresse Oru à 20%' },
  { title: 'Drekk le Colosse', arena: 'planet', waves: [['elite', 'elite'], ['drekk']], xp: 700, tokens: 2,
    intro: [['drekk', 'PERSONNE. NE. PASSE.'], ['hero', 'Je vais passer.']],
    outro: [['hero', 'La porte est ouverte. Il ne reste que son armée d\'élite.']],
    tip: 'Si deux rayons se rencontrent : tapote FRAPPE le plus vite possible !' },
  { title: 'L\'Escouade d\'Élite', arena: 'planet', waves: [['elite', 'elite', 'elite'], ['elite', 'skarn']], xp: 800, tokens: 2, unlock: 3,
    intro: [['skarn', 'Tu te souviens de moi, gamin ? Cette fois, j\'ai ramené des amis.']],
    outro: [['hero', 'Ma colère... elle devient froide. Violette.'], ['vorath', 'Intéressant. Viens donc me voir, petit humain.']],
    tip: 'Chaque victoire donne de l\'XP. Dépense tes points dans le menu HÉROS.' },
  { title: 'Vorath', arena: 'void', waves: [['vorath']], xp: 1200, tokens: 2,
    intro: [['vorath', 'J\'ai dévoré cent mondes. Le tien sera le cent-unième.'], ['hero', 'Tu vas t\'étouffer avec.']],
    outro: [['vorath', 'Ha... HAHAHA ! Tu crois que c\'était ma vraie forme ?']],
    tip: '' },
  { title: 'Au-delà de la Limite', arena: 'void', waves: [['vorathX']], xp: 2000, tokens: 2, unlock: 4, finale: true,
    intro: [['vorath', 'Contemple le Dévoreur d\'Étoiles.'], ['hero', '...Maîtresse. Si je ne reviens pas...'], ['oru', 'Tu reviendras. Va au-delà de ta limite.']],
    outro: [['vorath', 'Impossible... un simple... humain...'], ['hero', 'Pas simple. Juste quelqu\'un qui ne s\'arrête jamais.'], ['oru', 'Bienvenue au-delà de la limite, Kaen.']],
    tip: '' },
];

LB.SPEAKERS = {
  hero: { color: '#ff6a3a' }, oru: { name: 'Maîtresse Oru', color: '#6fc2ff' }, skarn: { name: 'Skarn', color: '#ff9a40' },
  lyss: { name: 'Lyss', color: '#ff6ad8' }, drekk: { name: 'Drekk', color: '#7aff9a' }, vorath: { name: 'Vorath', color: '#ff3a5a' },
};

// ---------- Sauvegarde ----------
LB.SAVE_KEY = 'limitbreaker_save_v1';
LB.defaultSave = () => ({
  name: 'Kaen', level: 1, xp: 0, points: 0,
  stats: { pow: 5, spd: 5, end: 5, spi: 5 },
  forms: 0, // indice max débloqué (0 = base)
  chapter: 0, // chapitres terminés
  look: { outfit: 'nuit', skin: 0, hair: 0 },
  settings: { music: true, sfx: true, quality: 1, btn: 1, lefty: false, diff: 1 },
  survivalBest: 0, beaten: [],
});
LB.loadSave = () => {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(LB.SAVE_KEY)); } catch (e) { s = null; }
  const d = LB.defaultSave();
  if (!s || typeof s !== 'object') return d;
  return Object.assign(d, s, { stats: Object.assign(d.stats, s.stats || {}), look: Object.assign(d.look, s.look || {}), settings: Object.assign(d.settings, s.settings || {}) });
};
LB.writeSave = () => { try { localStorage.setItem(LB.SAVE_KEY, JSON.stringify(LB.save)); } catch (e) { /* stockage indisponible */ } };
LB.xpNeed = (lvl) => Math.floor(90 * Math.pow(lvl, 1.35));

// Stats dérivées du joueur
LB.playerStats = (s = LB.save) => {
  const st = s.stats;
  return {
    hp: 420 + st.end * 60,
    ki: 100 + st.spi * 6,
    chargeRate: 28 + st.spi * 2.5,
    melee: 8 + st.pow * 1.6,
    blast: 5 + st.pow * 0.9,
    beam: 60 + st.pow * 8,
    speed: 15 + st.spd * 0.35,
    aspd: 1 + st.spd * 0.012,
  };
};
LB.basePower = (s = LB.save) => {
  const st = s.stats;
  return Math.round((st.pow * 130 + st.spd * 85 + st.end * 75 + st.spi * 95) * (1 + s.level * 0.08));
};
LB.save = LB.loadSave();
