// LIMIT BREAKER — Équilibrage des formes : éléments, faiblesses/résistances, roue des formes, choc d'Éveil, formes spéciales loufoques
(function () {
  const T = THREE;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const $ = (id) => document.getElementById(id);
  const S = () => LB.save;

  // ---------- Éléments ----------
  LB.ELEMENTS = {
    neutre: { name: 'NEUTRE', color: '#c8ccd8' }, feu: { name: 'FEU', color: '#ff6a30' }, foudre: { name: 'FOUDRE', color: '#5ac8ff' },
    ombre: { name: 'OMBRE', color: '#b070ff' }, lumiere: { name: 'LUMIÈRE', color: '#ffe680' }, terre: { name: 'TERRE', color: '#d8a050' }, temps: { name: 'TEMPS', color: '#7090ff' },
  };
  // Puissance resserrée : chaque forme reste utile. Les hautes formes coûtent plus de ki.
  const TUNE = {
    base: [1, 1, 0, 'neutre'], braise: [1.4, 1.1, 1, 'feu'], tempete: [1.7, 1.2, 1.4, 'foudre'], neant: [1.9, 1.3, 1.8, 'ombre'],
    titan: [2.1, 1.6, 2.2, 'terre'], spectre: [2.3, 1.4, 2.5, 'ombre'], solaire: [2.5, 1.5, 2.8, 'lumiere'], argent: [2.7, 1.6, 2.8, 'neutre'],
    chrono: [2.9, 1.7, 3.2, 'temps'], divin: [3.1, 2.4, 4, 'lumiere'], demon: [3.2, 1.8, 3, 'ombre'], celeste: [3.3, 2, 3.4, 'lumiere'],
    instable: [3.4, 1.9, 3.6, 'foudre'], primordial: [3.5, 2.2, 4, 'terre'], transcend: [3.8, 2.5, 6, 'all'],
  };
  LB.FORMS.forEach(F => { const t = TUNE[F.id]; if (!t) return; F.dmg = t[0]; F.def = t[1]; F.drain = t[2]; F.el = t[3]; });

  // ---------- 5 formes spéciales loufoques ----------
  LB.FORMS.push(
    { id: 'chibi', special: true, name: 'Mini-Kaen', short: 'MINI', hair: 0xff80c0, eyes: 0x60d0ff, aura: 0xff9ad8, aura2: 0xffffff,
      dmg: 1.3, spd: 1.9, def: 1, drain: 1, bp: 3, flare: 0.5, glow: 0.4, el: 'neutre', size: 0.5, chibi: true, sense: 0.55, comboX: 10,
      power: 'flashstep', tech: 'barrage', blastKind: 'rapid', finisher: 'flurry',
      passive: 'Minuscule et ultra-rapide : 55% d\'esquive, combos de 10 coups. Les gros ennemis ne te voient même pas.', unlockAch: 'combo60', unlockTxt: 'Défi « Tempête de poings » (combo de 60)' },
    { id: 'colosse', special: true, name: 'Kaen Colossal', short: 'COLOSSE', hair: 0xb06030, eyes: 0xffd040, aura: 0xd8a050, aura2: 0xfff0c0,
      dmg: 2.6, spd: 0.75, def: 2.4, drain: 2.5, bp: 40, flare: 0.8, glow: 0.4, el: 'terre', size: 3.2, armor: true, noFly: true, stomp: true,
      power: 'quake', tech: 'genesis', blastKind: 'rock', finisher: 'quake',
      passive: 'Tu fais 3 fois ta taille. Impossible de voler, mais chaque pas fait trembler le sol et écrase les petits ennemis.', unlockAch: 'destroy', unlockTxt: 'Défi « Démolisseur » (30 000 pts en Destruction)' },
    { id: 'miroir', special: true, name: 'Forme Miroir', short: 'MIROIR', hair: 0xd8e4f0, eyes: 0x9fe8ff, aura: 0xc8e0ff, aura2: 0xffffff,
      dmg: 1.6, spd: 1.3, def: 1.6, drain: 2, bp: 20, flare: 0.6, glow: 0.7, el: 'lumiere', mirror: true, chrome: true,
      power: 'kiai', tech: 'instinct', blastKind: 'spear', finisher: 'rift',
      passive: 'Ton corps est un miroir : tous les tirs, rayons et techniques ennemis sont renvoyés à leur lanceur.', unlockAch: 'clash', unlockTxt: 'Défi « Volonté de fer » (gagner un choc de rayons)' },
    { id: 'multi', special: true, name: 'Forme Multiplication', short: 'MULTI', hair: 0x50ff90, eyes: 0x50ff90, aura: 0x50ff90, aura2: 0xd0ffe0,
      dmg: 1.5, spd: 1.4, def: 1.3, drain: 2.2, bp: 25, flare: 0.6, glow: 0.5, el: 'ombre', multi: true,
      power: 'clones', tech: 'souls', blastKind: 'spread', finisher: 'ghost',
      passive: 'Trois copies de toi te suivent partout et frappent en même temps que toi.', unlockAch: 'rankSSS', unlockTxt: 'Défi « Légende » (note SSS)' },
    { id: 'dragon', special: true, name: 'Forme Dragon', short: 'DRAGON', hair: 0xff5010, eyes: 0xffd040, aura: 0xff7020, aura2: 0xffd040,
      dmg: 2.2, spd: 1.4, def: 1.6, drain: 2.6, bp: 50, flare: 0.9, glow: 0.6, el: 'feu', dragon: true, burn: true,
      power: 'phoenix', tech: 'hellfire', blastKind: 'fire', finisher: 'flame',
      passive: 'Un dragon d\'énergie s\'enroule autour de toi et mord tes ennemis tout seul.', unlockAch: 'bossrush', unlockTxt: 'Défi « Marathon » (terminer le Boss Rush)' },
  );
  ['chibi', 'colosse', 'miroir', 'multi', 'dragon'].forEach(id => {
    const F = LB.FORMS.find(f => f.id === id);
    LB.ULTS[id] = { chibi: { name: 'Mini-Tornade', seq: ['flashstep', 'barrage', 'flashstep'] }, colosse: { name: 'Pas du Géant', seq: ['quake', 'quake', 'genesis'] },
      miroir: { name: 'Palais des Glaces', seq: ['instinct', 'starfall'] }, multi: { name: 'Armée de Moi', seq: ['clones', 'clones', 'souls'] }, dragon: { name: 'Souffle du Dragon', seq: ['hellfire', 'phoenix', 'nova'] } }[id];
  });
  LB.formIndex = (id) => LB.FORMS.findIndex(f => f.id === id);
  LB.formOwned = (i) => { const F = LB.FORMS[i]; if (!F) return false; return F.special ? (S().special || []).includes(F.id) : i <= S().forms; };

  // ---------- Affinités des ennemis ----------
  const AFF = {
    skarn: [['foudre', 'lumiere'], ['feu']], lyss: [['terre', 'temps'], ['foudre']], drekk: [['foudre', 'temps'], ['terre', 'feu']],
    vorath: [['lumiere', 'foudre'], ['ombre']], vorathX: [['lumiere', 'terre'], ['ombre', 'feu']], echo: [['lumiere', 'temps'], ['ombre', 'foudre']],
    nyx: [['feu', 'foudre'], ['ombre', 'lumiere']], aeon: [['ombre', 'terre'], ['temps', 'lumiere']], zero: [['ombre', 'temps'], ['lumiere', 'feu']],
    wraith: [['lumiere'], ['feu', 'ombre']], fiend: [['foudre', 'temps'], ['feu']], seraph: [['ombre'], ['lumiere']], chronoguard: [['terre'], ['temps']],
    shard: [['terre'], ['lumiere']], veyl1: [['terre'], []], mordrak: [['foudre', 'terre'], ['feu', 'ombre', 'lumiere']],
    ishra: [['ombre', 'temps'], ['lumiere', 'feu']], veyl2: [[], []], horlos: [['terre', 'ombre'], ['temps', 'foudre', 'lumiere']],
    fracture: [['terre', 'feu'], ['ombre', 'foudre', 'lumiere']], nihil: [[], ['ombre']],
  };
  Object.entries(AFF).forEach(([k, [w, r]]) => { if (LB.ENEMIES[k]) { LB.ENEMIES[k].weak = w; LB.ENEMIES[k].resist = r; } });
  LB.ENEMIES.nihil.phaseWeak = [['lumiere'], ['feu', 'foudre'], ['terre'], ['temps', 'ombre'], ['lumiere', 'terre']];
  LB.ENEMIES.veyl2.adaptForm = true; LB.ENEMIES.veyl1.adaptForm = true;

  // Vie et force des ennemis ajustées à la nouvelle échelle de puissance
  const HP = { lyss: 1900, oru: 2800, drekk: 4800, vorath: 7000, vorathX: 13000, echo: 16000, nyx: 22000, aeon: 30000, zero: 42000,
    wraith: 2500, fiend: 5000, seraph: 3500, chronoguard: 4000, shard: 18000, veyl1: 30000, mordrak: 60000, ishra: 80000, veyl2: 100000, horlos: 120000, fracture: 140000, nihil: 250000 };
  const ATK = { wraith: 160, fiend: 260, seraph: 200, chronoguard: 210, shard: 260, veyl1: 240, mordrak: 340, ishra: 380, veyl2: 420, horlos: 440, fracture: 460, nihil: 540 };
  Object.entries(HP).forEach(([k, v]) => { if (LB.ENEMIES[k]) LB.ENEMIES[k].hp = v; });
  Object.entries(ATK).forEach(([k, v]) => { if (LB.ENEMIES[k]) LB.ENEMIES[k].atk = v; });

  // multiplicateur élémentaire
  LB.affinity = (att, vic) => {
    if (!att.isPlayer || vic.isPlayer || !vic.def) return { m: 1 };
    const el = att.F.el || 'neutre';
    if (el === 'all') return { m: 1.4, tag: 'eff' };
    let weak = vic.def.weak || [], resist = (vic.def.resist || []).slice();
    if (vic.def.phaseWeak) weak = vic.def.phaseWeak[Math.min(vic.phaseI || 0, vic.def.phaseWeak.length - 1)];
    if (vic.adaptedEl) resist.push(vic.adaptedEl);
    if (resist.includes(el)) return { m: 0.35, tag: 'res' };
    if (weak.includes(el)) return { m: 2.5, tag: 'eff' };
    return { m: 1 };
  };
  LB.affText = (def, phaseI = 0, adapted) => {
    let w = def.weak || [], r = (def.resist || []).slice();
    if (def.phaseWeak) w = def.phaseWeak[Math.min(phaseI, def.phaseWeak.length - 1)];
    if (adapted) r.push(adapted);
    const fmt = (a) => a.map(e => `<b style="color:${LB.ELEMENTS[e].color}">${LB.ELEMENTS[e].name}</b>`).join(' ');
    return (w.length ? `FAIBLE ${fmt(w)}` : '') + (w.length && r.length ? ' · ' : '') + (r.length ? `RÉSISTE ${fmt(r)}` : '');
  };

  // ---------- Protection du joueur (équilibrage fin de jeu) ----------
  // 1) Plafond par coup, en part de la vie max : un boss ne peut plus tuer en 2-3 coups.
  //    Le plafond est divisé par la défense de la forme : les formes solides encaissent mieux.
  // 2) Garde élémentaire : la forme dont le boss a peur réduit aussi les dégâts qu'il t'inflige.
  const CAP = { melee: 0.065, blast: 0.06, beam: 0.17, ult: 0.2 }, CAP_REF = 1.6;
  LB.guardPlayer = (p, att, o) => {
    let dmg = Math.min(o.dmg, (CAP[o.kind] || 0.12) * p.maxHp * CAP_REF);
    if (att.def && (att.def.boss || att.def.weak)) {
      const el = p.F.el || 'neutre';
      let weak = att.def.weak || [];
      if (att.def.phaseWeak) weak = att.def.phaseWeak[Math.min(att.phaseI || 0, att.def.phaseWeak.length - 1)];
      const g = el === 'all' ? 0.8 : weak.includes(el) ? 0.6 : 1;
      if (g < 1) {
        dmg *= g;
        const G = p.game;
        if (!p.egT || G.time - p.egT > 2.5) { p.egT = G.time; G.popText(p.chestV(V()).add(V(0, 1.1, 0)), 'GARDE ÉLÉMENTAIRE', '#7aff9a', 0.9); }
      }
    }
    return dmg === o.dmg ? o : Object.assign({}, o, { dmg });
  };

  // ---------- Fighter : dégâts élémentaires, miroir, colosse, dragon, multiplication ----------
  const F = LB.Fighter.prototype;
  const dmgD = Object.getOwnPropertyDescriptor(F, 'dmgMult');
  Object.defineProperty(F, 'dmgMult', { get() { let m = dmgD.get.call(this); if (this.isPlayer && this.elanT > 0) m *= 1.3; return m; } });
  const baseRecv = F.receive;
  F.receive = function (att, o) {
    if (this.isPlayer && att && !att.isPlayer && o && o.dmg > 0) o = LB.guardPlayer(this, att, o);
    if (att && att.isPlayer && !this.isPlayer && this.def) {
      const a = LB.affinity(att, this);
      if (a.m !== 1) {
        o = Object.assign({}, o, { dmg: o.dmg * a.m });
        const G = this.game;
        if (!this.affT || G.time - this.affT > 0.7) { this.affT = G.time; G.popText(this.chestV(V()).add(V(0, 1.1 * this.scale, 0)), a.tag === 'eff' ? 'EFFICACE !' : 'RÉSISTE…', a.tag === 'eff' ? '#7aff9a' : '#9a9aaa', a.tag === 'eff' ? 1.2 : 0.9); }
      }
    }
    // Forme Miroir : renvoie rayons et techniques
    if (this.isPlayer && this.F.mirror && att && !att.isPlayer && o.kind === 'beam' && this.alive && this.invuln <= 0) {
      const G = this.game; this.chestV(V());
      if (!this.mirT || G.time - this.mirT > 0.3) { this.mirT = G.time; G.popText(this.chestV(V()), 'RENVOYÉ !', '#c8e0ff'); LB.fx.ring(this.chestV(V()), 0xffffff, 0.5, 4, 0.3); LB.audio.guard(); }
      if (att.alive) att.receive(this, { dmg: o.dmg * 1.5, kind: 'blast', heavy: !!o.heavy, knock: V().subVectors(att.pos, this.pos).normalize().multiplyScalar(18) });
      return false;
    }
    return baseRecv.call(this, att, o);
  };

  const baseLook = F.applyFormLook;
  F.applyFormLook = function (i) {
    baseLook.call(this, i);
    if (!this.isPlayer) return;
    const Fm = LB.FORMS[i], r = this.rig;
    r.J.head.scale.setScalar(Fm.chibi ? 1.22 * 1.6 : 1.22);
    if (!r.orig) r.orig = { skin: r.M.skin.color.getHex(), top: r.M.top.color.getHex(), pants: r.M.pants.color.getHex() };
    if (Fm.chrome) { r.M.skin.color.set(0xd8e4f0); r.M.top.color.set(0x9aaabc); r.M.pants.color.set(0x5a6a7c); r.M.skin.emissive.set(0x2a3a4a); }
    else { r.M.skin.color.set(r.orig.skin); r.M.top.color.set(r.orig.top); r.M.pants.color.set(r.orig.pants); }
    this.comboMax = Fm.comboX || (LB.sk && LB.sk('c4') ? 6 : 5);
    // dragon d'énergie
    if (Fm.dragon && !this.dragonG) {
      const g = new T.Group(); const m = new T.MeshBasicMaterial({ color: 0xff7020 }); const gl = new T.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false });
      const segs = [];
      for (let k = 0; k < 16; k++) { const s = 0.35 - k * 0.016; const b = new T.Mesh(new T.SphereGeometry(s, 10, 8), m); b.add(new T.Mesh(new T.SphereGeometry(s * 1.6, 10, 8), gl)); g.add(b); segs.push(b); }
      const head = segs[0]; const jaw = new T.Mesh(new T.ConeGeometry(0.22, 0.6, 6), m); jaw.rotation.x = Math.PI / 2; jaw.position.z = 0.35; head.add(jaw);
      [-1, 1].forEach(s => { const h = new T.Mesh(new T.ConeGeometry(0.05, 0.35, 5), new T.MeshBasicMaterial({ color: 0xffd040 })); h.position.set(s * 0.15, 0.25, -0.05); h.rotation.x = -0.6; head.add(h); });
      g.frustumCulled = false; g.traverse(o => { o.frustumCulled = false; }); this.game.scene.add(g); this.dragonG = { g, segs, trail: [], biteT: 1, bite: null };
    }
    if (!Fm.dragon && this.dragonG) { this.game.scene.remove(this.dragonG.g); LB.disposeObj && LB.disposeObj(this.dragonG.g); this.dragonG = null; }
    if (Fm.multi && !this.multiG) { this.multiG = [0, 1, 2].map(k => LB.powers.ghost(this, k + 5)); this.multiG.forEach(g => { g.rig.root.visible = true; g.mat.color.set(0x50ff90); }); }
    if (!Fm.multi && this.multiG) { this.multiG.forEach(g => { g.rig.root.visible = false; }); this.multiG = null; }
  };
  const baseDestroy = F.destroy;
  F.destroy = function () { if (this.dragonG) { this.game.scene.remove(this.dragonG.g); this.dragonG = null; } if (this.multiG) { this.multiG.forEach(g => { g.rig.root.visible = false; }); this.multiG = null; } baseDestroy.call(this); };

  const baseTick = F.tick2;
  F.tick2 = function (dt) {
    baseTick.call(this, dt);
    const G = this.game;
    this.elanT = (this.elanT || 0) - dt;
    // Veyl s'adapte à la forme que tu gardes trop longtemps
    if (!this.isPlayer && this.def.adaptForm && G.player && this.alive) {
      const el = G.player.F.el;
      if (this.adaptEl !== el) { this.adaptEl = el; this.adaptT = 0; if (this.adaptedEl && this.adaptedEl !== el) { /* garde l'ancienne résistance */ } }
      this.adaptT += dt;
      if (this.adaptT > 10 && this.adaptedEl !== el && el !== 'all' && el !== 'neutre') { this.adaptedEl = el; G.say(this, `Ta forme ${LB.ELEMENTS[el].name.toLowerCase()} ? Je m'y suis habitué. Change, si tu peux.`); }
    }
    if (!this.isPlayer || !this.alive) return;
    const Fm = this.F;
    // Colosse : chaque pas fait trembler le sol
    if (Fm.stomp && this.grounded && Math.hypot(this.vel.x, this.vel.z) > 1) {
      this.stompT = (this.stompT || 0) - dt;
      if (this.stompT <= 0) {
        this.stompT = 0.55; const gy = LB.world.groundY(this.pos.x, this.pos.z), c = V(this.pos.x, gy + 0.2, this.pos.z);
        LB.fx.ring(c, 0xd8a050, 1, 9, 0.4, { ground: true }); LB.fx.emit({ dust: true, pos: c, color: LB.world.dustColor, count: 10, speed: 6, up: 2, size: [1.5, 3], size1: 5, life: [0.5, 1], drag: 2, alpha: 0.6 });
        G.shake(0.35); LB.audio.rumble();
        LB.powers.foes(this, 8).forEach(t => { if (t.pos.y - gy < 3) LB.powers.hit(this, t, t.boss ? 0.6 : 1.5, !t.boss, V(0, 10, 0)); });
        LB.world.blast(c, 7, 150);
      }
    }
    if (Fm.noFly) { const gy = LB.world.groundY(this.pos.x, this.pos.z); if (this.pos.y > gy + 0.3 && this.state !== 'tumble' && this.state !== 'power') this.vel.y -= 50 * dt; }
    // Dragon : suit une trajectoire sinueuse et mord
    const D = this.dragonG;
    if (D) {
      const t = G.time, c = this.chestV(V());
      D.biteT -= dt;
      const tgt = this.target && this.target.alive && this.distTo(this.target) < 25 ? this.target : null;
      if (D.biteT <= 0 && tgt && G.mode === 'battle') { D.biteT = 1.3; D.bite = { t: 0, tgt }; }
      let head;
      if (D.bite) {
        D.bite.t += dt; const k = D.bite.t < 0.25 ? D.bite.t / 0.25 : Math.max(0, 1 - (D.bite.t - 0.25) / 0.35);
        head = c.clone().lerp(D.bite.tgt.chestV(V()), k * 0.95);
        if (!D.bite.hit && D.bite.t >= 0.25 && D.bite.tgt.alive) { D.bite.hit = true; LB.powers.hit(this, D.bite.tgt, 2.5, false, null, 0.4); LB.fx.explode(D.bite.tgt.chestV(V()), 0xff7020, 2); LB.audio.hit(true, 0.5); }
        if (D.bite.t > 0.6) D.bite = null;
      } else head = c.clone().add(V(Math.cos(t * 1.8) * 2.2, Math.sin(t * 2.6) * 0.8 + 0.6, Math.sin(t * 1.8) * 2.2));
      D.trail.unshift(head); if (D.trail.length > 64) D.trail.length = 64;
      D.segs.forEach((s, k) => { const p = D.trail[Math.min(D.trail.length - 1, k * 3)]; s.position.copy(p); });
      if (D.trail.length > 2) D.segs[0].lookAt(D.trail[0].clone().add(D.trail[0].clone().sub(D.trail[2])));
      if (Math.random() < 0.3) LB.fx.emit({ pos: D.trail[Math.min(D.trail.length - 1, 20)], color: 0xffa040, count: 1, size: [0.3, 0.6], life: [0.2, 0.4] });
    }
    // Multiplication : les copies suivent et imitent la pose
    if (this.multiG) {
      const fwd = this.facing(V()), right = V(fwd.z, 0, -fwd.x);
      this.multiG.forEach((g, k) => {
        const R = g.rig, off = [[-1.6, -0.6], [1.6, -0.6], [0, -1.8]][k];
        const want = this.pos.clone().addScaledVector(right, off[0]).addScaledVector(fwd, off[1]);
        R.root.position.lerp(want, Math.min(1, dt * 8)); R.root.rotation.y = this.yaw; R.root.scale.setScalar(this.scale);
        ['spine', 'neck', 'shL', 'elL', 'shR', 'elR', 'hipL', 'knL', 'hipR', 'knR'].forEach(j => R.J[j].rotation.copy(this.rig.J[j].rotation));
        R.body.rotation.copy(this.rig.body.rotation); LB.updateHair(R, G.time, 0.5);
      });
    }
  };

  // ---------- Game : choc d'Éveil, multiplication, transformation rapide, forme de départ ----------
  const G = LB.Game.prototype;
  const baseForm = G.onFormChange;
  G.onFormChange = function (p) {
    baseForm.call(this, p);
    if (this.mode !== 'battle' || !p.alive || p.form === 0) return;
    if (this.lastSwitchT && this.time - this.lastSwitchT < 0.5) return;
    this.lastSwitchT = this.time;
    p.elanT = 3; const c = p.chestV(V());
    LB.fx.ring(c, p.F.aura, 0.5, 9, 0.35); LB.fx.sphere(c, p.F.aura, 0.5, 4, 0.25, 0.6);
    LB.powers.foes(p, 8).forEach(t => LB.powers.hit(p, t, 2, true, LB.powers.outward(p, t, 20, 8)));
    this.popText(c.clone().add(V(0, 1, 0)), 'CHOC D\'ÉVEIL · +30%', '#' + new T.Color(p.F.aura).getHexString(), 1.1);
    S().special = S().special || [];
  };
  const baseHit = G.onHitDealt;
  G.onHitDealt = function (p, t, dmg, o) {
    baseHit.call(this, p, t, dmg, o);
    if (p.F.multi && o.kind === 'melee' && t.alive && p.multiG) {
      for (let k = 0; k < 3; k++) LB.powers.fx.push({ type: 'delay', t: 0, at: 0.05 + k * 0.05, owner: p, run: () => { if (t.alive) { LB.powers.extra(p, t, 0.35, '#7aff9a'); LB.fx.hitSpark(t.chestV(V()).add(V(rnd(-0.5, 0.5), rnd(-0.3, 0.5), rnd(-0.5, 0.5))), 0x50ff90, false, 0.3); } } });
    }
  };
  const baseStart = G.startBattle;
  G.startBattle = function (cfg) {
    baseStart.call(this, cfg);
    const p = this.player, sf = S().startForm || 0, R = cfg.rules || {};
    if (sf && LB.formOwned(sf) && !R.noTransform && !R.forceForm && cfg.mode !== 'destruction') { p.form = sf; p.applyFormLook(sf); p.ki = p.maxKi; }
  };
  const baseCtrl = G.controlPlayer;
  G.controlPlayer = function (dt) {
    const p = this.player, I = LB.input;
    if (p && p.F.noFly) { delete I.pressed.up; I.held.up = false; delete I.pressed.down; I.held.down = false; }
    baseCtrl.call(this, dt);
  };
  // les cinématiques complètes ne se jouent qu'à la première transformation
  const baseTC = G.startTransformCine;
  G.startTransformCine = function (p, big) {
    const seen = S().seenCine && S().seenCine[p.nextForm];
    baseTC.call(this, p, big && !seen);
    this.cine.quick = !!seen;
  };

  // HUD : affinités de la cible + élément de la forme
  const baseUpd = G.updateHUD;
  G.updateHUD = function (rdt) {
    baseUpd.call(this, rdt);
    const p = this.player; if (!p || this.mode !== 'battle') return;
    const el = $('tAff'), t = p.target;
    if (t && t.def && t.alive) { const html = LB.affText(t.def, t.phaseI || 0, t.adaptedEl); if (el._h !== html) { el._h = html; el.innerHTML = html; } }
    else if (el._h) { el._h = ''; el.innerHTML = ''; }
    const fe = LB.ELEMENTS[p.F.el] || { name: 'TOUS', color: '#ffffff' };
    const pf = $('pEl'); const txt = p.F.el === 'all' ? 'TOUS' : fe.name; if (pf.textContent !== txt) { pf.textContent = txt; pf.style.color = p.F.el === 'all' ? '#fff' : fe.color; }
  };

  // ---------- Fighter : transformation directe vers une forme ----------
  F.transformTo = function (i) {
    if (!this.isPlayer || !this.canAct() || i === this.form || !LB.formOwned(i)) return;
    if (i === 0) { this.setForm(0); return; }
    const need = LB.sk && LB.sk('b5') ? 0.15 : 0.3;
    if (this.ki < this.maxKi * need) { this.game.toast(`Il faut ${need * 100}% de ki pour l'Éveil`); return; }
    this.nextForm = i; this.setState('transform'); this.game.startTransformCine(this, i >= 7 && !LB.FORMS[i].special);
    LB.audio.transform();
  };
  // ÉVEIL (toucher) : forme suivante de la chaîne ; depuis une forme spéciale, retour à la base
  const baseTP = F.transformPress;
  F.transformPress = function (direct) {
    if (this.isPlayer && this.F.special) { this.setForm(0); this.game.toast('Retour à la forme de base'); return; }
    baseTP.call(this, direct);
  };

  // ---------- Déblocage des formes spéciales par les défis ----------
  const baseAch = G.achieve;
  G.achieve = function (id) {
    baseAch.call(this, id);
    LB.FORMS.forEach(Fm => { if (Fm.special && Fm.unlockAch === id) unlockSpecial(Fm, this); });
  };
  function unlockSpecial(Fm, game) {
    const s = S(); s.special = s.special || [];
    if (s.special.includes(Fm.id)) return; s.special.push(Fm.id); LB.writeSave();
    if (game) setTimeout(() => game.showBanner('NOUVELLE FORME SPÉCIALE : ' + Fm.name.toUpperCase(), 'form'), 1200);
  }
  S().special = S().special || [];
  LB.FORMS.forEach(Fm => { if (Fm.special && (S().ach || []).includes(Fm.unlockAch)) unlockSpecial(Fm, null); });
})();

// ---------- Interface : roue des formes + onglet FORMES ----------
(function () {
  const T = THREE, $ = (id) => document.getElementById(id), S = () => LB.save;
  const hex = (c) => '#' + new T.Color(c).getHexString();
  const UI = LB.ui;
  const owned = () => LB.FORMS.map((F, i) => i).filter(i => LB.formOwned(i));
  const effTag = (F, t) => {
    if (!t || !t.def) return '';
    const a = LB.affinity({ isPlayer: true, F }, t);
    return a.tag === 'eff' ? '<span class="eff">EFFICACE</span>' : a.tag === 'res' ? '<span class="res">RÉSISTE</span>' : '';
  };
  UI.formWheel = function () {
    const G = LB.game, p = G.player; if (!p || !p.alive || G.mode !== 'battle') return;
    if (G.cfg.rules && (G.cfg.rules.noTransform || G.cfg.rules.forceForm)) { G.toast('Transformations interdites dans ce défi'); return; }
    G.wheel = true; LB.input.reset();
    const t = p.target && p.target.alive ? p.target : null;
    $('wheel').querySelector('.whdr b').textContent = 'FORMES';
    $('wheel').querySelector('.whdr .small').textContent = t ? `Contre ${t.name.split(/[,·]/)[0].trim()} · le temps ralentit` : 'Le temps ralentit · choisis ta forme';
    $('wGrid').innerHTML = owned().map(i => {
      const F = LB.FORMS[i], E = LB.ELEMENTS[F.el] || { name: 'TOUS', color: '#fff' };
      return `<button class="wt${i === p.form ? ' cur' : ''}" data-f="${i}" style="--c:${hex(F.aura)}"><b>${F.name}</b><small><span style="color:${E.color}">${F.el === 'all' ? 'TOUS LES ÉLÉMENTS' : E.name}</span> · ×${F.dmg} · ${F.drain ? F.drain + ' ki/s' : 'gratuit'}</small>${effTag(F, t)}</button>`;
    }).join('');
    const close = () => { G.wheel = false; $('wheel').hidden = true; LB.input.reset(); $('wheel').querySelector('.whdr b').textContent = 'TECHNIQUES'; };
    $('wGrid').querySelectorAll('[data-f]').forEach(b => b.onclick = (e) => { e.stopPropagation(); close(); p.transformTo(+b.dataset.f); });
    $('wheel').onclick = (e) => { if (e.target.id === 'wheel') close(); };
    $('wClose').onclick = close;
    $('wheel').hidden = false; LB.audio.ui();
  };
  // roue des techniques : ta forme + les formes de la chaîne en dessous (+ la forme spéciale active)
  UI.wheel = (function (base) {
    return function () {
      const G = LB.game, p = G.player; if (!p) return;
      const f = p.form; const save = p.form;
      if (LB.FORMS[f].special) {
        // on liste la forme spéciale puis la chaîne jusqu'à ta forme max
        p.form = Math.min(S().forms, 14); base.call(this); p.form = save;
        const F = LB.FORMS[f]; const grid = $('wGrid');
        const extra = [F.power, F.tech].map(id => { const P = LB.POWERS[id], cd = Math.max(0, p.powerCd[id] || 0); return `<button class="wt cur" data-id="${id}" style="--c:${hex(F.aura)}"><b>${P.name}</b><small>${P.desc}</small><small>${P.cost ? P.cost + ' ki' : 'gratuit'} · ${F.short}</small>${cd > 0 ? `<span class="cd">${Math.ceil(cd)} s</span>` : ''}</button>`; }).join('');
        grid.insertAdjacentHTML('afterbegin', extra);
        grid.querySelectorAll('[data-id]').forEach(b => b.onclick = (e) => { e.stopPropagation(); G.wheel = false; $('wheel').hidden = true; LB.input.reset(); p.usePowerId(b.dataset.id); });
      } else base.call(this);
    };
  })(UI.wheel);

  const baseHero = UI.hero.bind(UI);
  UI.hero = function (tab) {
    const t = tab || this.heroTab || 'stats';
    if (t !== 'forms') { baseHero(t); return; }
    baseHero('stats'); this.heroTab = 'forms';
    document.querySelectorAll('#heroS [data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === 'forms'); b.onclick = () => { LB.audio.ui(); this.hero(b.dataset.tab); }; });
    const s = S(), B = $('heroBody');
    const unlockAt = {}; LB.CHAPTERS.forEach((c, k) => { if (c.unlock) unlockAt[c.unlock] = k + 1; if (c.event) unlockAt[c.event.form] = k + 1; });
    const sf = s.startForm || 0;
    const row = (F, i) => {
      const ok = LB.formOwned(i), P = LB.POWERS[F.power], P2 = LB.POWERS[F.tech], m = LB.masteryLevel(F.id), E = LB.ELEMENTS[F.el] || { name: 'TOUS', color: '#fff' };
      const secret = !ok && (i >= 7 || F.special);
      return `<div class="formRow${ok ? '' : ' lock'}"><i style="background:${secret ? '#333' : hex(F.aura)}"></i><span><b>${secret && !F.special ? '???' : F.name}</b><small>${ok
        ? `<strong style="color:${E.color}">${F.el === 'all' ? 'TOUS LES ÉLÉMENTS' : E.name}</strong> · Dégâts ×${F.dmg} · ${F.drain ? F.drain + ' ki/s' : 'aucune consommation'}<br>Techniques : <strong>${P.name}</strong> · <strong>${P2.name}</strong> · Tir : ${LB.BLAST_DESC[F.blastKind] || ''}<br>${F.passive}`
        : F.special ? `Forme spéciale · ${F.unlockTxt}` : `Se débloque au chapitre ${unlockAt[i]}`}</small></span><span class="small mast">${ok ? '★'.repeat(m) + '☆'.repeat(5 - m) : 'VERROUILLÉ'}</span></div>`;
    };
    const ownedList = owned();
    B.innerHTML = `<p class="small">Chaque forme a un <b>élément</b>. Contre un ennemi FAIBLE à cet élément, tes dégâts sont multipliés par 2,5 et ses coups te font 40 % de dégâts en moins (GARDE ÉLÉMENTAIRE) ; s'il RÉSISTE, tes dégâts sont divisés par 3. Regarde sous la barre de vie de ta cible, et change de forme : chaque changement déclenche un CHOC D'ÉVEIL (+30% de dégâts pendant 3 s).</p>
      <p class="small">ÉVEIL : touche = forme suivante · <b>maintiens = roue des formes</b> (transformation directe).</p>
      <div class="lbl">COMMENCER LES COMBATS EN</div><div class="chips">${ownedList.map(i => `<button class="chip${sf === i ? ' on' : ''}" data-sf="${i}"><span class="sw" style="background:${hex(LB.FORMS[i].aura)}"></span>${LB.FORMS[i].short}</button>`).join('')}</div>
      <div class="lbl" style="margin-top:6px">LA CHAÎNE DES ÉVEILS</div>` + LB.FORMS.map((F, i) => F.special ? '' : row(F, i)).join('') +
      `<div class="lbl" style="margin-top:10px">FORMES SPÉCIALES</div>` + LB.FORMS.map((F, i) => F.special ? row(F, i) : '').join('');
    B.querySelectorAll('[data-sf]').forEach(b => b.onclick = () => { s.startForm = +b.dataset.sf; LB.writeSave(); LB.audio.ui(); this.hero('forms'); });
    const p = LB.game.player; if (p) { const f = s.startForm && LB.formOwned(s.startForm) ? s.startForm : s.forms; if (f) { p.setForm(f); p.setState(LB.FORMS[f].godwalk ? 'free' : 'charge'); } }
  };
})();
