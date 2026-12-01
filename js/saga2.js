// LIMIT BREAKER 2.0 — Saga II « L'Anomalie » : nouvelles formes, techniques, ultimes, ennemis, boss à phases, chapitres, modes
(function () {
  // ---------- 5 nouvelles formes (au-delà de la Divine) ----------
  LB.FORMS.push(
    { id: 'demon', name: 'Forme Démoniaque', short: 'DÉMON', hair: 0x140000, eyes: 0xff1010, aura: 0xff1a1a, aura2: 0x3a0000,
      dmg: 26, spd: 1.9, def: 9, drain: 0, hpDrain: 0.005, bp: Infinity, bpLabel: '∞⁺', flare: 1.0, glow: 0.9, lightning: true, boltColor: 0xff2020,
      power: 'hellfire', tech: 'rend', rage: true, leech: 0.1, crackWalk: true, horns: true, dashHit: true,
      blastKind: 'hell', finisher: 'rend', passive: 'Rage : plus ta vie baisse, plus tu frappes fort (jusqu\'à ×2). Le pacte te coûte un peu de vie chaque seconde, mais 10% des dégâts te soignent.' },
    { id: 'celeste', name: 'Forme Céleste', short: 'CÉLESTE', hair: 0xfff8e0, eyes: 0x7ff0ff, aura: 0xbff8ff, aura2: 0xffe9a0,
      dmg: 34, spd: 2.1, def: 11, drain: 0, bp: Infinity, bpLabel: '∞²', flare: 0.9, glow: 0.9, lightning: false,
      power: 'rift', tech: 'starfall', lightWings: true, blink: true, aegis: 4, regen: 0.01, dashHit: true,
      blastKind: 'spear', finisher: 'rift', passive: 'Égide : un bouclier de lumière bloque entièrement un coup toutes les 4 s. Dash dimensionnel sans coût ni recharge.' },
    { id: 'instable', name: 'Forme Instable', short: 'INSTABLE', hair: 0xffffff, eyes: 0xffffff, aura: 0xff40ff, aura2: 0x40ffff,
      dmg: 45, spd: 2.2, def: 12, drain: 0, bp: Infinity, bpLabel: '∞ ?!', flare: 1.1, glow: 1, lightning: true, flicker: [0xff3030, 0x30a0ff, 0xffffff, 0xff40ff, 0xffd040],
      power: 'overload', tech: 'fracture', unstable: true, dashHit: true, armor: true,
      blastKind: 'chaos', finisher: 'surge', passive: 'Surcharge : toutes les 6 s ton énergie déborde et explose autour de toi. Chaque technique a 15% de chance de te faire perdre le contrôle : 2 s de furie dévastatrice.' },
    { id: 'primordial', name: 'Forme Primordiale', short: 'PRIMORDIAL', hair: 0x1a6a6a, eyes: 0xffc040, aura: 0x40e0c0, aura2: 0xffc040,
      dmg: 60, spd: 2.2, def: 15, drain: 0, bp: Infinity, bpLabel: '∞⁰', flare: 1.0, glow: 0.8, lightning: true, boltColor: 0xffc040,
      power: 'genesis', tech: 'unmake', markings: true, primal: true, armor: true, regen: 0.012, dashHit: true,
      blastKind: 'rock', finisher: 'genesis', passive: 'Loi originelle : immunisé à l\'arrêt du temps et aux sceaux. Dégâts doublés contre les boucliers.' },
    { id: 'transcend', name: 'Forme Transcendante', short: 'TRANSCENDANT', hair: 0xffffff, eyes: 0xffffff, aura: 0xffffff, aura2: 0xffffff,
      dmg: 80, spd: 1, def: 18, drain: 0, bp: Infinity, bpLabel: 'AU-DELÀ', flare: 1.0, glow: 1, lightning: true, prism: true, halo: true, orbs: true,
      power: 'convergence', tech: 'infinity', blinkMove: true, burn: true, leech: 0.1, sense: 0.5, regen: 0.015, armor: true, slowField: 0.6, echo: true, primal: true, dashHit: true,
      blastKind: 'prism', finisher: 'prism', passive: 'Il ne marche même plus : il apparaît là où il veut. Tous les passifs des formes précédentes réunis.' },
  );

  Object.assign(LB.BLAST_DESC, { hell: 'Orbes infernaux qui brûlent et drainent', spear: 'Lances de lumière qui transpercent', chaos: 'Tirs instables qui explosent en chaîne', rock: 'Rochers originels qui écrasent', prism: 'Prismes de tous les éléments' });
  Object.assign(LB.FINISH_DESC, { rend: 'Griffes infernales en croix', rift: 'Faille : la cible est projetée d\'une autre dimension', surge: 'Surtension qui explose en chaîne', genesis: 'Des piliers de roche jaillissent du sol', prism: 'Tous les éléments à la fois' });

  Object.assign(LB.POWERS, {
    hellfire: { name: 'Brasier infernal', short: 'BRASIER', cost: 0, cd: 7, desc: 'Un cercle de flammes noires et rouges jaillit du sol.' },
    rend: { name: 'Griffes du Démon', short: 'GRIFFES', cost: 0, cd: 5, desc: 'Tu fonces et lacères ta cible en croix.' },
    rift: { name: 'Faille dimensionnelle', short: 'FAILLE', cost: 0, cd: 7, desc: 'Ta cible disparaît dans une faille et retombe du ciel.' },
    starfall: { name: 'Pluie d\'étoiles', short: 'ÉTOILES', cost: 0, cd: 9, desc: 'Des dizaines de lances de lumière tombent du ciel.' },
    overload: { name: 'Surcharge totale', short: 'SURCHARGE', cost: 0, cd: 10, desc: 'Ton corps explose d\'énergie pure, plusieurs fois.' },
    fracture: { name: 'Fracture du réel', short: 'FRACTURE', cost: 0, cd: 8, desc: 'Des fissures traversent l\'arène et explosent.' },
    genesis: { name: 'Genèse', short: 'GENÈSE', cost: 0, cd: 9, desc: 'Des piliers de roche emprisonnent les ennemis puis explosent.' },
    unmake: { name: 'Défaire', short: 'DÉFAIRE', cost: 0, cd: 10, desc: 'Tu soulèves tous les ennemis et les écrases au sol.' },
    convergence: { name: 'Convergence', short: 'CONVERGENCE', cost: 0, cd: 10, desc: 'Un rayon qui contient tous les éléments à la fois.' },
    infinity: { name: 'Infini', short: 'INFINI', cost: 0, cd: 12, desc: 'Lance quatre techniques des formes passées d\'un coup.' },
    seal: { name: 'Sceau', short: 'SCEAU', cost: 0, cd: 14, desc: 'Scelle les techniques adverses pendant 5 s.' },
  });

  // ---------- Attaques ultimes (jauge LIMITE) ----------
  LB.ULTS = {
    base: { name: 'Rayon Limite', seq: ['ultbeam'] },
    braise: { name: 'Phénix Écarlate', seq: ['phoenix', 'nova'] },
    tempete: { name: 'Mille Éclairs', seq: ['chain', 'flashstep', 'chain'] },
    neant: { name: 'Singularité', seq: ['blackhole'] },
    titan: { name: 'Chute de la Montagne', seq: ['meteor', 'quake'] },
    spectre: { name: 'Légion Infinie', seq: ['clones', 'souls', 'clones'] },
    solaire: { name: 'Naissance d\'une Étoile', seq: ['supernova'] },
    argent: { name: 'Instant Absolu', seq: ['thousand'] },
    chrono: { name: 'Fin du Temps', seq: ['timestop', 'thousand'] },
    divin: { name: 'Création', seq: ['judgment', 'erase'] },
    demon: { name: 'Apocalypse', seq: ['hellfire', 'rend', 'hellfire'] },
    celeste: { name: 'Firmament', seq: ['rift', 'starfall'] },
    instable: { name: 'Point de Rupture', seq: ['overload', 'fracture'] },
    primordial: { name: 'Big Bang', seq: ['unmake', 'genesis', 'supernova'] },
    transcend: { name: 'Au-delà', seq: ['convergence', 'infinity', 'judgment'] },
  };

  // ---------- Phases des boss existants ----------
  const P = (at, o) => Object.assign({ at }, o);
  LB.ENEMIES.skarn.phases = [P(0.5, { mult: 1.3, line: 'Assez joué !', hair: 0xff6020 })];
  LB.ENEMIES.lyss.phases = [P(0.5, { mult: 1.3, line: 'Tu veux de la vitesse ? Regarde ça.', speed: 1.3 })];
  LB.ENEMIES.drekk.phases = [P(0.55, { mult: 1.3, line: 'LA. MONTAGNE. SE. RÉVEILLE.', scale: 1.15 })];
  LB.ENEMIES.vorath.phases = [P(0.5, { mult: 1.3, line: 'Tu commences à m\'agacer.' })];
  LB.ENEMIES.vorathX.phases = [P(0.6, { mult: 1.35, line: 'Contemple ma vraie puissance !' }), P(0.25, { mult: 1.6, line: 'JE DÉVORERAI TOUT !', weather: 'storm', music: 2 })];
  LB.ENEMIES.echo.phases = [P(0.5, { mult: 1.4, line: 'Je copie tout ce que tu fais. Même ça.', mirror: true })];
  LB.ENEMIES.nyx.phases = [P(0.6, { mult: 1.3, line: 'Mes ailes se déploient enfin.' }), P(0.3, { mult: 1.6, line: 'La nuit tombe sur toi, enfant.', weather: 'fog' })];
  LB.ENEMIES.aeon.phases = [P(0.6, { mult: 1.3, line: 'Revenons quelques secondes en arrière.', rewind: 0.2 }), P(0.3, { mult: 1.6, line: 'Le temps tout entier contre toi.', music: 2 })];
  LB.ENEMIES.zero.phases = [P(0.7, { mult: 1.3, line: 'Intéressant.' }), P(0.4, { mult: 1.6, line: 'Je suis le premier. Je serai le dernier.', summon: ['vorath'] }), P(0.15, { mult: 2, line: 'TOUT RETOURNE À ZÉRO.', music: 2 })];
  ['vorathX', 'zero'].forEach(k => { delete LB.ENEMIES[k].phase; });

  // ---------- Nouveaux ennemis et boss (ils ignorent la loi divine : « pierce ») ----------
  Object.assign(LB.ENEMIES, {
    wraith: { name: 'Spectre du Chaos', pierce: true, look: { skin: 0x3a0a14, top: 0x14060a, trim: 0xff2040, pants: 0x0a0406, sash: 0xff2040, bands: 0xff2040, boots: 0x0a0406, hair: 0x14060a, hairStyle: 'helmet', visor: 0xff2040, eyes: 0xff2040, pads: true, cape: 0x3a0610 },
      hp: 6000, atk: 600, spd: 21, combo: 4, blastRate: 0.45, guard: 0.2, dodge: 0.35, beam: true, ki: 0xff2040, xp: 420, scale: 1.05 },
    fiend: { name: 'Démon du Chaos', pierce: true, heavyArmor: true, look: { skin: 0x5a1008, top: 0x1a0606, trim: 0xff6020, pants: 0x140404, sash: 0xff6020, bands: 0xff6020, boots: 0x0a0202, hair: 0x0a0202, hairStyle: 'mohawk', eyes: 0xffd040, pads: true, horns: 0x1a0a06, bulk: 1.35 },
      hp: 18000, atk: 1000, spd: 14, combo: 4, blastRate: 0.3, guard: 0.35, dodge: 0.05, beam: true, ki: 0xff6020, xp: 900, scale: 1.45 },
    seraph: { name: 'Séraphin Gardien', pierce: true, look: { skin: 0xf0e8e0, top: 0xf0ece4, trim: 0xffd040, pants: 0xe0dcd4, sash: 0xffd040, bands: 0xffd040, boots: 0xd0c8b8, hair: 0xffe8a0, hairStyle: 'long', eyes: 0x60c0ff, wings: 0xfffaf0, halo: 0xffe070, female: true },
      hp: 12000, atk: 700, spd: 23, combo: 5, blastRate: 0.5, guard: 0.3, dodge: 0.3, beam: true, ki: 0xffe070, xp: 700, scale: 1.05 },
    chronoguard: { name: 'Garde Chronique', pierce: true, look: { skin: 0x9a9ab0, top: 0x1a2048, trim: 0x60a0ff, pants: 0x10142c, sash: 0x60a0ff, bands: 0xffd040, boots: 0x0c0e1e, hair: 0x1a2048, hairStyle: 'helmet', visor: 0x60a0ff, eyes: 0x60a0ff, pads: true, padColor: 0xd4a030 },
      hp: 14000, atk: 750, spd: 20, combo: 4, blastRate: 0.45, guard: 0.4, dodge: 0.2, beam: true, ki: 0x60a0ff, xp: 800, scale: 1.1, powers: ['kiai'] },
    shard: { name: 'Éclat de Fracture', pierce: true, look: { skin: 0xe0e0ff, top: 0xf0f0ff, trim: 0x000000, pants: 0xd0d0e8, sash: 0x000000, bands: 0x000000, boots: 0xc0c0d8, hair: 0xffffff, hairStyle: 'helmet', visor: 0x000000, eyes: 0x000000, pads: true },
      hp: 200000, atk: 1100, spd: 20, combo: 4, blastRate: 0.6, guard: 0.3, dodge: 0.2, beam: true, ki: 0xffffff, xp: 1500, scale: 0.95, boss: true, minion: true },
    veyl1: { name: 'Veyl, le Rival', title: 'Le guerrier venu d\'ailleurs', boss: true, pierce: true, retreatAt: 0.45, look: { skin: 0xe8d0b8, top: 0xe8e8f0, trim: 0x40a0ff, pants: 0x101826, sash: 0x40a0ff, bands: 0x101826, boots: 0x101826, hair: 0x101826, hairStyle: 'spiky', eyes: 0x40c0ff, cape: 0x101826 },
      hp: 300000, atk: 1050, spd: 24, combo: 5, blastRate: 0.5, guard: 0.4, dodge: 0.4, beam: true, ki: 0x40c0ff, xp: 3000, scale: 1, powers: ['chain', 'flashstep'], adaptive: true },
    mordrak: { name: 'Mordrak', title: 'Seigneur du Chaos', boss: true, pierce: true, look: { skin: 0x2a0a0a, top: 0x120404, trim: 0xff3010, pants: 0x0a0202, sash: 0xff3010, bands: 0xff3010, boots: 0x0a0202, hair: 0xff4010, hairStyle: 'mohawk', eyes: 0xff3010, pads: true, padColor: 0x2a0a06, horns: 0x0a0202, cape: 0x3a0606, bulk: 1.4 },
      hp: 600000, atk: 1650, spd: 18, combo: 5, blastRate: 0.45, guard: 0.35, dodge: 0.15, beam: true, ki: 0xff3010, xp: 6000, scale: 1.7, powers: ['nova', 'meteor', 'hellfire'],
      phases: [P(0.66, { mult: 1.3, line: 'Le Chaos se nourrit de ta colère !', weather: 'storm' }), P(0.33, { mult: 1.6, line: 'BRÛLE AVEC MON MONDE !', scale: 1.2, hazards: 'lava', music: 2 })] },
    ishra: { name: 'Ishra', title: 'La Lame des Dieux', boss: true, pierce: true, adaptive: true, look: { skin: 0xf0dcc0, top: 0xf0e6d0, trim: 0xd4a030, pants: 0xe0d4b8, sash: 0xd4a030, bands: 0xd4a030, boots: 0xc8b890, hair: 0xffffff, hairStyle: 'long', eyes: 0xffd040, pads: true, padColor: 0xd4a030, halo: 0xffe070, wings: 0xffe8a0, female: true },
      hp: 850000, atk: 1950, spd: 26, combo: 5, blastRate: 0.5, guard: 0.45, dodge: 0.45, beam: true, ki: 0xffe070, xp: 8000, scale: 1.15, powers: ['seal', 'judgment', 'flashstep'],
      phases: [P(0.66, { mult: 1.3, line: 'Les dieux ne pardonnent pas l\'orgueil.' }), P(0.33, { mult: 1.6, line: 'Ma lame tranche même le divin.', shield: true, music: 2 })] },
    veyl2: { name: 'Veyl, le Rival', title: 'Le miroir de ta puissance', boss: true, pierce: true, adaptive: true, mirror: true, look: { skin: 0xe8d0b8, top: 0xe8e8f0, trim: 0x40a0ff, pants: 0x101826, sash: 0x40a0ff, bands: 0x101826, boots: 0x101826, hair: 0x101826, hairStyle: 'spiky', eyes: 0x40c0ff, cape: 0x101826 },
      hp: 1150000, atk: 2250, spd: 27, combo: 5, blastRate: 0.5, guard: 0.45, dodge: 0.45, beam: true, ki: 0x40c0ff, xp: 10000, scale: 1, powers: ['flashstep', 'blackhole', 'thousand'],
      phases: [P(0.75, { mult: 1.3, line: 'Ta Tempête ? Je l\'ai aussi.', hair: 0x3cb6ff, kiColor: 0x3aa8ff }), P(0.5, { mult: 1.5, line: 'Ton Argent ? Aussi.', hair: 0xe8eef6, kiColor: 0xdfe9f4 }), P(0.25, { mult: 1.8, line: 'Et maintenant... ta Divine.', hair: 0xffffff, kiColor: 0xffffff, music: 2 })] },
    horlos: { name: 'Horlos', title: 'Gardien des Heures', boss: true, pierce: true, look: { skin: 0xa8b0c8, top: 0x10183a, trim: 0x60a0ff, pants: 0x0a1028, sash: 0xffd040, bands: 0xffd040, boots: 0x080c1c, hair: 0xd0d8f0, hairStyle: 'long', eyes: 0x60c0ff, pads: true, padColor: 0x60a0ff, halo: 0x60c0ff, cape: 0x0a1028, bulk: 1.1 },
      hp: 1400000, atk: 2400, spd: 24, combo: 5, blastRate: 0.5, guard: 0.45, dodge: 0.35, beam: true, ki: 0x60a0ff, xp: 12000, scale: 1.3, powers: ['timestop', 'haste', 'blackhole'],
      phases: [P(0.66, { mult: 1.3, line: 'Je rembobine.', rewind: 0.25 }), P(0.33, { mult: 1.6, line: 'Chaque seconde de ta vie m\'appartient.', rewind: 0.15, music: 2 })] },
    fracture: { name: 'Fracture', title: 'Celle qui brise les mondes', boss: true, pierce: true, look: { skin: 0x101010, top: 0x000000, trim: 0xffffff, pants: 0x050505, sash: 0xffffff, bands: 0xffffff, boots: 0x000000, hair: 0xffffff, hairStyle: 'none', eyes: 0xffffff, halo: 0xffffff, bulk: 1.2 },
      hp: 1500000, atk: 2700, spd: 22, combo: 5, blastRate: 0.6, guard: 0.4, dodge: 0.3, beam: true, ki: 0xffffff, xp: 14000, scale: 1.5, powers: ['fracture', 'blackhole', 'seal'],
      phases: [P(0.66, { mult: 1.3, line: 'Ton monde ? Je le plie.', hazards: 'spikes' }), P(0.33, { mult: 1.6, line: 'Plus de sol. Plus de ciel.', hazards: 'spikes', shield: true, music: 2 })] },
    nihil: { name: 'Nihil', title: 'L\'Avant-Tout', boss: true, pierce: true, adaptive: true, look: { skin: 0x05050a, top: 0x05050a, trim: 0x8a5aff, pants: 0x030306, sash: 0x8a5aff, bands: 0x8a5aff, boots: 0x030306, hair: 0x8a5aff, hairStyle: 'long', eyes: 0xffffff, halo: 0x6a3cff, wings: 0x0a0a14, bulk: 1.25 },
      hp: 3000000, atk: 3400, spd: 26, combo: 5, blastRate: 0.6, guard: 0.5, dodge: 0.4, beam: true, ki: 0x9a6aff, xp: 30000, scale: 1.6, powers: ['timestop', 'supernova', 'seal', 'blackhole'],
      phases: [P(0.8, { mult: 1.3, line: 'Je t\'observe depuis ton tout premier combat, Kaen.' }), P(0.6, { mult: 1.5, line: 'Tes ennemis reviennent. Je les ai gardés.', summon: ['skarn', 'lyss'] }),
        P(0.4, { mult: 1.7, line: 'Rien ne m\'atteint. Rien.', shield: true, weather: 'fog' }), P(0.2, { mult: 2.1, line: 'AVANT TOUT, IL Y AVAIT MOI. APRÈS TOUT, IL N\'Y AURA QUE MOI.', weather: 'storm', hazards: 'spikes', music: 2 })] },
  });
  LB.ENEMIES.shard.minion = true;

  // ---------- Chapitres de la Saga II ----------
  LB.CHAPTERS.push(
    { saga: 2, title: 'L\'Anomalie', arena: 'void', waves: [['wraith', 'wraith'], ['veyl1']], xp: 9000, tokens: 2,
      intro: [['oru', 'Kaen... depuis la chute de Zéro, le Vide Blanc se fissure.'], ['lumen', 'Je m\'appelle Lumen. Je viens d\'au-delà des dimensions. Ta victoire a ouvert une brèche.'], ['hero', 'Alors je vais la refermer.']],
      outro: [['veyl', 'Tu es plus fort que ce qu\'ils racontent. Mais pas assez.'], ['hero', 'Qui es-tu ?'], ['veyl', 'Ton rival. Retiens mon nom : Veyl.']], tip: 'NOUVEAU : après une projection, appuie sur FRAPPE pour POURSUIVRE l\'ennemi dans les airs !' },
    { saga: 2, title: 'Mordrak, Seigneur du Chaos', arena: 'chaos', waves: [['mordrak']], xp: 12000, tokens: 2,
      event: { form: 10, at: 0.35, lines: [['mordrak', 'Ta lumière s\'éteint. Accepte le Chaos.'], ['hero', '...Le Chaos ? Il est en moi aussi.'], ['lumen', 'Kaen, non ! Cette énergie... elle est démoniaque !'], ['hero', 'Alors qu\'elle brûle POUR moi.']] },
      intro: [['mordrak', 'Un dieu qui marche ? Ici, même les dieux rampent.'], ['hero', 'Alors regarde-moi marcher.']],
      outro: [['lumen', 'Tu as vaincu Mordrak... mais cette forme te dévore de l\'intérieur.'], ['hero', 'Je la contrôle.'], ['lumen', 'Pour l\'instant.']], tip: 'Les ennemis de la Saga II ignorent la loi divine : les attaques ne rebondissent plus sur toi.' },
    { saga: 2, title: 'Les Légions du Chaos', arena: 'chaos', waves: [['wraith', 'wraith', 'fiend'], ['fiend', 'fiend'], ['wraith', 'fiend', 'wraith']], xp: 13000, tokens: 2,
      intro: [['lumen', 'Mordrak avait une armée. Elle cherche un nouveau maître.'], ['hero', 'Elle va en trouver un. Moi.']],
      outro: [['lumen', 'Il faut purifier ta puissance. Viens dans la Dimension des Dieux.']], tip: 'GARDE + FRAPPE près d\'un ennemi : PROJECTION' },
    { saga: 2, title: 'La Lame des Dieux', arena: 'gods', waves: [['seraph', 'seraph'], ['ishra']], xp: 16000, tokens: 2, unlock: 11,
      intro: [['ishra', 'Un démon dans la cité des dieux. Je vais te purifier, ou te détruire.'], ['hero', 'Essaie les deux.']],
      outro: [['ishra', 'Ta lumière... elle a traversé ma lame.'], ['lumen', 'La purification a fonctionné. Forme Céleste.'], ['veyl', 'Joli. Mais je t\'attends, Kaen.']], tip: 'Le bouclier d\'un boss ne cède qu\'au RAYON chargé ou à une attaque ULTIME.' },
    { saga: 2, title: 'Le Miroir', arena: 'gods', waves: [['veyl2']], xp: 19000, tokens: 2,
      event: { form: 12, at: 0.4, lines: [['veyl', 'Je copie chacune de tes formes. Je suis toi, en plus fort.'], ['hero', 'Le démon... la lumière... les deux à la fois ?'], ['lumen', 'Kaen ! Ton corps ne peut pas contenir ça !'], ['hero', 'Alors qu\'il explose... sur LUI !']] },
      intro: [['veyl', 'Plus de retenue. Plus d\'excuse. Montre-moi tout.'], ['hero', 'Tu vas le regretter.']],
      outro: [['veyl', '...Tu es instable. Mais tu as gagné.'], ['veyl', 'Le temps lui-même te cherche. Horlos. Méfie-toi.']], tip: 'Veyl copie tes transformations au fil du combat. Varie tes techniques !' },
    { saga: 2, title: 'Le Gardien des Heures', arena: 'time', waves: [['chronoguard', 'chronoguard'], ['horlos']], xp: 22000, tokens: 2,
      intro: [['horlos', 'J\'ai vu la fin de cette histoire. Tu ne la verras pas.'], ['hero', 'Les fins, je les écris.']],
      outro: [['horlos', 'Le temps... saigne...'], ['lumen', 'La Dimension Interdite s\'ouvre. Quelqu\'un tire les fils depuis le début.']], tip: 'Horlos rembobine sa vie : enchaîne vite tes plus grosses attaques.' },
    { saga: 2, title: 'Fracture', arena: 'forbidden', waves: [['fracture', 'shard', 'shard']], xp: 26000, tokens: 2, unlock: 13,
      intro: [['fracture', 'Ce monde n\'a pas de règles. Les miennes suffisent.'], ['hero', 'Alors je vais casser les tiennes.']],
      outro: [['hero', 'Cette énergie... elle était là avant tout le reste.'], ['lumen', 'L\'énergie primordiale. Celle de l\'Avant-Tout. Kaen... il t\'attend.']], tip: 'Fracture est protégée tant que ses Éclats vivent. Détruis-les d\'abord !' },
    { saga: 2, title: 'L\'Avant-Tout', arena: 'origin', waves: [['nihil']], xp: 50000, tokens: 2, finale2: true,
      event: { form: 14, at: 0.3, lines: [['nihil', 'Démon, lumière, chaos, origine... tu n\'es qu\'une collection de formes.'], ['hero', '...Tu as raison.'], ['hero', 'Alors j\'arrête d\'en choisir une.'], ['lumen', '...Toutes à la fois. Il est au-delà de tout.']] },
      intro: [['nihil', 'Avant Zéro, il y avait moi. J\'ai regardé chacun de tes combats.'], ['hero', 'Alors tu sais que je ne perds pas.'], ['oru', 'Kaen. Où que tu sois... va au-delà.']],
      outro: [['nihil', 'Impossible... l\'Avant-Tout... vaincu par...'], ['hero', 'Par quelqu\'un qui n\'a jamais connu de limite.'], ['lumen', 'Les dimensions se referment. Tu es devenu une légende, Kaen.'], ['veyl', '...La prochaine fois, je gagnerai.'], ['hero', 'J\'ai hâte.']], tip: '' },
  );
  Object.assign(LB.SPEAKERS, {
    lumen: { name: 'Lumen', color: '#9ff0ff' }, veyl: { name: 'Veyl', color: '#60b0ff' }, mordrak: { name: 'Mordrak', color: '#ff5030' },
    ishra: { name: 'Ishra', color: '#ffd860' }, horlos: { name: 'Horlos', color: '#80b8ff' }, fracture: { name: 'Fracture', color: '#e0e0e0' }, nihil: { name: 'Nihil', color: '#b090ff' },
  });

  // ---------- Défis supplémentaires ----------
  const all = LB.ACHIEVEMENTS.find(a => a.id === 'allforms'); if (all) { all.name = 'Les dix formes'; all.desc = 'Débloquer la Forme Divine'; }
  LB.ACHIEVEMENTS.push(
    { id: 'chase', name: 'Poursuite', desc: 'Enchaîner 3 poursuites aériennes d\'affilée', pts: 2 },
    { id: 'grab', name: 'Lutteur', desc: 'Réussir une projection', pts: 1 },
    { id: 'ult', name: 'Au-delà de la limite', desc: 'Lancer une attaque ultime', pts: 1 },
    { id: 'shield', name: 'Brise-bouclier', desc: 'Briser le bouclier d\'un boss', pts: 2 },
    { id: 'forms15', name: 'Toutes les formes', desc: 'Débloquer la Forme Transcendante', pts: 5 },
    { id: 'saga2', name: 'Légende vivante', desc: 'Terminer la Saga II', pts: 5 },
    { id: 'bossrush', name: 'Marathon', desc: 'Terminer le Boss Rush', pts: 3 },
    { id: 'tournament', name: 'Champion divin', desc: 'Gagner le Tournoi Divin', pts: 3 },
    { id: 'destroy', name: 'Démolisseur', desc: 'Faire 30 000 points en mode Destruction', pts: 2 },
  );

  // ---------- Réputation ----------
  LB.REP_TIERS = [[0, 'Inconnu'], [150, 'Guerrier'], [600, 'Héros'], [1800, 'Légende'], [5000, 'Mythe'], [12000, 'Au-delà']];
  LB.repTier = (r = LB.save.rep || 0) => { let t = 0; LB.REP_TIERS.forEach(([n], i) => { if (r >= n) t = i; }); return t; };
  LB.repName = () => LB.REP_TIERS[LB.repTier()][1];

  // ---------- Migration de sauvegarde ----------
  const s = LB.save;
  s.version = 3; s.rep = s.rep || 0; s.records = s.records || {}; s.seenCine = s.seenCine || {};
  if (!s.ach) s.ach = []; if (!s.mastery) s.mastery = {};
  LB.writeSave();
})();
