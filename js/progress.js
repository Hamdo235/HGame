// LIMIT BREAKER 2.0 — progression : Éclats, arbre de compétences, cosmétiques, défis cosmiques, cinématiques de fin, crédits
(function () {
  const T = THREE;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const $ = (id) => document.getElementById(id);
  const S = () => LB.save;
  const hex = (c) => '#' + new T.Color(c).getHexString();

  // ---------- Sauvegarde ----------
  const s0 = S(); s0.eclats = s0.eclats || 0; s0.skills = s0.skills || []; s0.owned = s0.owned || []; s0.cosmic = s0.cosmic || {};
  s0.look.acc = s0.look.acc || []; s0.look.fx = s0.look.fx || 'none';
  const baseDefault = LB.defaultSave;
  LB.defaultSave = () => { const d = baseDefault(); d.eclats = 0; d.skills = []; d.owned = []; d.cosmic = {}; d.look.acc = []; d.look.fx = 'none'; return d; };
  LB.sk = (id) => !!(LB.save.skills && LB.save.skills.includes(id));

  // ---------- Arbre de compétences (3 branches de 6) ----------
  LB.SKILLS = [
    { branch: 'COMBAT', color: '#ff5a24', nodes: [
      ['c1', 'Poings d\'acier', '+15% de dégâts au corps à corps'], ['c2', 'Traque', 'Fenêtre de POURSUITE plus longue (+0,4 s)'], ['c3', 'Projection brutale', 'Projections 2× plus puissantes'],
      ['c4', 'Sixième coup', 'Tes combos ont un coup de plus'], ['c5', 'Œil du maître', 'Parade parfaite beaucoup plus facile'], ['c6', 'Fureur', '+30% de dégâts quand ton combo dépasse 20 coups']] },
    { branch: 'ÉNERGIE', color: '#6fdcff', nodes: [
      ['e1', 'Flux', 'Ton ki remonte 2× plus vite'], ['e2', 'Rayon éclair', 'Le RAYON se charge presque 2× plus vite'], ['e3', 'Double tir', 'Chaque tir de ki part en double'],
      ['e4', 'Concentration', 'Recharge des techniques −15%'], ['e5', 'Au bord de la limite', 'La jauge LIMITE se remplit 40% plus vite'], ['e6', 'Ultime absolu', 'Attaques ultimes +33% de dégâts']] },
    { branch: 'CORPS', color: '#7aff9a', nodes: [
      ['b1', 'Vitalité', '+15% de vie'], ['b2', 'Garde de fer', 'La garde bloque 95% des dégâts au lieu de 85%'], ['b3', 'Réflexes', '10% d\'esquive automatique dans toutes les formes'],
      ['b4', 'Récupération', 'Ta vie remonte lentement'], ['b5', 'Éveil facile', 'Il ne faut plus que 15% de ki pour se transformer'], ['b6', 'Maître des formes', 'La maîtrise des formes monte 2× plus vite']] },
  ];
  LB.SKILL_COST = [30, 60, 100, 150, 220, 300];

  // ---------- Cosmétiques ----------
  Object.assign(LB.OUTFITS, {
    ombre: { label: 'Ombre', top: 0x101014, trim: 0x8a2cff, pants: 0x0a0a0e, sash: 0x8a2cff, bands: 0x8a2cff, boots: 0x101014, cost: 80 },
    royal: { label: 'Royal', top: 0xf0ece4, trim: 0xd4a030, pants: 0x1c2240, sash: 0xd4a030, bands: 0xd4a030, boots: 0x1c2240, cost: 120 },
    neon: { label: 'Néon', top: 0x0a1a2a, trim: 0x30f0d0, pants: 0x0a0a14, sash: 0xff40c0, bands: 0x30f0d0, boots: 0x0a0a14, cost: 150 },
    legende: { label: 'Légende', top: 0x8a1010, trim: 0xffd040, pants: 0x101010, sash: 0xffd040, bands: 0xffd040, boots: 0x2a1a10, cost: 0, ach: 'saga2' },
  });
  LB.ACCESSORIES = [
    ['headband', 'Bandeau', 40], ['scarf', 'Écharpe de combat', 90], ['pauldron', 'Épaulière', 70], ['goldbands', 'Brassards dorés', 60],
  ];
  LB.AURA_FX = [['none', 'Aucun', 0], ['sparks', 'Étincelles', 50], ['petals', 'Pétales', 80], ['blackflame', 'Flammes noires', 140], ['stars', 'Poussière d\'étoiles', 200]];
  const owns = (id) => S().owned.includes(id);

  // accessoires sur le modèle du héros
  const baseBuild = LB.buildCharacter;
  LB.buildCharacter = function (L) {
    const rig = baseBuild(L);
    if (!L.player) return rig;
    const J = rig.J, spine = J.spine, head = J.head;
    // silhouette plus héroïque : trapèzes + emblème
    const tm = rig.M.top;
    [-1, 1].forEach(s => { const t = LB.part(new T.SphereGeometry(0.1, 10, 8), tm, spine, 0.01); t.position.set(s * 0.13, 0.58, -0.01); t.scale.set(1.3, 0.7, 1); });
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.strokeStyle = '#' + new T.Color(L.trim).getHexString(); g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.stroke();
    g.fillStyle = g.strokeStyle; g.beginPath(); g.moveTo(32, 12); g.lineTo(40, 34); g.lineTo(33, 32); g.lineTo(36, 52); g.lineTo(24, 28); g.lineTo(31, 30); g.closePath(); g.fill();
    const em = new T.Mesh(new T.PlaneGeometry(0.13, 0.13), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
    em.position.set(0.09, 0.4, 0.155); em.rotation.y = 0.35; spine.add(em);
    const acc = L.acc || [];
    if (acc.includes('headband')) {
      const hb = LB.part(new T.TorusGeometry(0.155, 0.022, 6, 24), LB.toon(L.trim), head, 0.008); hb.rotation.x = Math.PI / 2 - 0.25; hb.position.y = 0.05; hb.scale.set(0.95, 1.05, 1);
      const tg = new T.BoxGeometry(0.04, 0.22, 0.012); tg.translate(0, -0.11, 0);
      [-1, 1].forEach(s => { const t = LB.part(tg, LB.toon(L.trim), head, 0.006); t.position.set(s * 0.03, 0.06, -0.16); t.rotation.set(0.6, 0, s * 0.25); J['band' + s] = t; });
    }
    if (acc.includes('scarf')) {
      const sg = new T.PlaneGeometry(0.16, 0.9, 1, 6); sg.translate(0, -0.45, 0);
      const sc = new T.Mesh(sg, LB.toon(L.sash, { side: T.DoubleSide })); sc.position.set(0.05, 0.62, -0.12); sc.rotation.x = 1.2; spine.add(sc); J.scarf = sc;
      const ring = LB.part(new T.TorusGeometry(0.1, 0.035, 6, 16), LB.toon(L.sash), spine, 0.008); ring.position.y = 0.62; ring.rotation.x = Math.PI / 2;
    }
    if (acc.includes('pauldron')) {
      const p = LB.part(new T.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), LB.toon(0x8a8a96), spine, 0.012); p.position.set(0.28, 0.56, 0); p.rotation.z = -0.5;
      const p2 = LB.part(new T.TorusGeometry(0.13, 0.015, 6, 16), LB.toon(L.trim), spine, 0); p2.position.copy(p.position); p2.rotation.set(Math.PI / 2, 0, -0.5);
    }
    if (acc.includes('goldbands')) rig.M.bands.color.set(0xd4a030);
    return rig;
  };
  const baseHair = LB.updateHair;
  LB.updateHair = function (rig, t, flare) {
    baseHair(rig, t, flare);
    if (rig.J.scarf) rig.J.scarf.rotation.x = 1.25 + Math.sin(t * 5) * 0.12 + Math.sin(t * 9) * 0.05;
    if (rig.J.band1) { rig.J.band1.rotation.x = 0.6 + Math.sin(t * 6) * 0.15; rig.J['band-1'].rotation.x = 0.6 + Math.sin(t * 6 + 1) * 0.15; }
  };
  const basePL = LB.Game.prototype.playerLook;
  LB.Game.prototype.playerLook = function () { const L = basePL.call(this); L.acc = S().look.acc || []; return L; };

  // ---------- Effets des compétences ----------
  const F = LB.Fighter.prototype;
  const dmgDesc = Object.getOwnPropertyDescriptor(F, 'dmgMult');
  Object.defineProperty(F, 'dmgMult', { get() {
    let m = dmgDesc.get.call(this);
    if (this.isPlayer) { if (LB.sk('c1') && this.state === 'attack') m *= 1.15; if (LB.sk('c6') && this.game.combo > 20) m *= 1.3; }
    return m;
  } });
  const baseStats = LB.playerStats;
  LB.playerStats = (s) => { const st = baseStats(s); if (LB.sk('b1')) st.hp = Math.round(st.hp * 1.15); return st; };
  const baseTick = F.tick2;
  F.tick2 = function (dt) {
    baseTick.call(this, dt);
    if (this.isPlayer && this.alive && LB.sk('b4')) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.005 * dt);
    // effets d'aura cosmétiques
    if (this.isPlayer && S().look.fx !== 'none' && Math.random() < 0.35) {
      const c = this.chestV(V()).add(V(rnd(-0.6, 0.6), rnd(-1, 0.8), rnd(-0.6, 0.6)));
      const fx = S().look.fx;
      if (fx === 'sparks') LB.fx.emit({ pos: c, color: 0xffd060, count: 1, speed: 2, up: 2, size: [0.1, 0.2], life: [0.3, 0.6] });
      else if (fx === 'petals') LB.fx.emit({ dust: true, pos: c, color: 0xffa0c8, count: 1, vel: V(rnd(-1, 1), -0.5, rnd(-1, 1)), size: [0.15, 0.25], size1: 0.2, life: [1, 1.6], alpha: 0.9 });
      else if (fx === 'blackflame') LB.fx.emit({ dust: true, pos: c, color: 0x100810, count: 1, up: 3, size: [0.4, 0.7], size1: 0.1, life: [0.4, 0.7], alpha: 0.8 });
      else if (fx === 'stars') LB.fx.emit({ pos: c, color: Math.random() > 0.5 ? 0xffffff : 0x9fd0ff, count: 1, speed: 0.6, size: [0.12, 0.25], life: [0.6, 1.2] });
    }
  };
  const baseMakeP = LB.Game.prototype.makePlayer;
  LB.Game.prototype.makePlayer = function () { const p = baseMakeP.call(this); if (LB.sk('c4')) p.comboMax = 6; return p; };
  const baseChase = LB.Game.prototype.openChase;
  LB.Game.prototype.openChase = function (t) { baseChase.call(this, t); if (LB.sk('c2') && this.chase) this.chase.until += 0.4; };
  const baseHitDealt = LB.Game.prototype.onHitDealt;
  LB.Game.prototype.onHitDealt = function (p, t, dmg, o) {
    const before = p.limit || 0; baseHitDealt.call(this, p, t, dmg, o);
    if (LB.sk('e5')) p.limit = Math.min(100, (p.limit || 0) + ((p.limit || 0) - before) * 0.4);
  };

  // ---------- Défis cosmiques ----------
  LB.COSMIC = [
    { id: 'noguard', name: 'Sans filet', desc: 'La GARDE est désactivée.', rules: { noGuard: true }, arena: 'city', waves: [['elite', 'elite'], ['elite', 'elite', 'elite']], scale: 4, reward: 60, need: 3 },
    { id: 'kionly', name: 'Pur esprit', desc: 'Pas de corps à corps : uniquement ki, rayon et techniques.', rules: { noMelee: true }, arena: 'planet', waves: [['sentinel', 'sentinel']], scale: 3, reward: 70, need: 6 },
    { id: 'melee', name: 'Poings nus', desc: 'Ni ki, ni rayon, ni techniques. Seulement tes poings.', rules: { noKi: true }, arena: 'canyon', waves: [['skarn'], ['drekk']], scale: 1, reward: 80, need: 7 },
    { id: 'grav', name: 'Gravité écrasante', desc: 'Impossible de voler : tu restes au sol.', rules: { noFly: true }, arena: 'temple', waves: [['lyss']], scale: 1, reward: 70, need: 5 },
    { id: 'fragile', name: 'Fil du rasoir', desc: 'Un seul coup et c\'est fini.', rules: { oneHit: true }, arena: 'void', waves: [['soldier', 'soldier', 'soldier'], ['elite', 'elite']], scale: 3, reward: 120, need: 4 },
    { id: 'rush', name: 'Contre la montre', desc: 'Élimine 12 ennemis en 60 secondes.', rules: { timeLimit: 60, killGoal: 12 }, arena: 'city', waves: [['soldier', 'soldier', 'elite']], scale: 4, reward: 90, need: 4, endless: true },
    { id: 'baseonly', name: 'Retour aux sources', desc: 'Transformations interdites. Bats Vorath en forme de base.', rules: { noTransform: true }, arena: 'void', waves: [['vorath']], scale: 1, reward: 200, need: 9 },
    { id: 'god', name: 'Duel divin', desc: 'Forme Divine imposée contre Veyl, qui copie tout.', rules: { forceForm: 9, noTransform: true }, arena: 'gods', waves: [['veyl2']], scale: 1, reward: 300, need: 21 },
  ];

  const G = LB.Game.prototype;
  const baseStart = G.startBattle;
  G.startBattle = function (cfg) {
    baseStart.call(this, cfg);
    const R = cfg.rules || {}; const p = this.player;
    if (R.oneHit) { p.maxHp = p.hp = p.hpShown = 1; }
    if (R.forceForm && S().forms >= R.forceForm) p.setForm(R.forceForm);
    if (R.timeLimit) this.timer = R.timeLimit;
    this.establishT = cfg.mode === 'story' ? 3.2 : 0;
  };
  const baseCtrl = G.controlPlayer;
  G.controlPlayer = function (dt) {
    const R = (this.cfg && this.cfg.rules) || {}; const I = LB.input; const p = this.player;
    const strip = (keys) => keys.forEach(k => { delete I.pressed[k]; I.held[k] = false; });
    if (R.noGuard) strip(['guard']);
    if (R.noMelee) strip(['atk']);
    if (R.noKi) strip(['ki', 'special', 'power', 'tech', 'ult']);
    if (R.noFly) { strip(['up', 'down']); if (p) { const gy = LB.world.groundY(p.pos.x, p.pos.z); if (p.pos.y > gy + 0.5 && p.state !== 'tumble') p.vel.y -= 60 * dt; } }
    if (R.noTransform) strip(['trans']);
    baseCtrl.call(this, dt);
  };
  const baseUpd = G.update;
  G.update = function (rdt) {
    baseUpd.call(this, rdt);
    const R = (this.cfg && this.cfg.rules) || {};
    if (this.mode === 'battle' && R.timeLimit && !this.battleOver) {
      this.timer -= rdt;
      this.hud.wave.textContent = `${Math.max(0, Math.ceil(this.timer))} s · ${this.koCount} / ${R.killGoal}`;
      if (this.koCount >= R.killGoal) this.victory();
      else if (this.timer <= 0) { this.battleOver = true; this.showBanner('TEMPS ÉCOULÉ', 'ko'); setTimeout(() => LB.ui.battleEnd(false), 2000); }
    }
    if (this.establishT > 0) this.establishT -= rdt;
  };

  // ---------- Cinématiques : plan d'ouverture, victoire, défaite ----------
  const baseCam = G.updateCamera;
  G.updateCamera = function (dt, rdt) {
    const p = this.player;
    if (p && this.mode !== 'title' && !this.cine) {
      let desired = null, look = null;
      if (this.establishT > 0 && this.mode === 'dialog') {
        const k = 1 - this.establishT / 3.2, a = k * 1.4 + 0.5;
        const c = p.chestV(V()); desired = V(c.x + Math.sin(a) * (40 - k * 25), c.y + 18 - k * 12, c.z + Math.cos(a) * (40 - k * 25)); look = c;
      } else if (this.battleOver && (this.mode === 'battle' || this.mode === 'results')) {
        const c = p.chestV(V()); this.endCamT = (this.endCamT || 0) + rdt;
        if (p.alive) { const a = this.endCamT * 0.5 + p.yaw + 0.6; desired = V(c.x + Math.sin(a) * 3.4 * p.scale, c.y - 0.3, c.z + Math.cos(a) * 3.4 * p.scale); look = c.clone().add(V(0, 0.2, 0)); }
        else { desired = V(c.x + 0.5, c.y + 6 + this.endCamT * 0.6, c.z + 1.5); look = c; }
      } else this.endCamT = 0;
      if (desired) {
        this.camPos.lerp(desired, 1 - Math.exp(-3 * rdt)); this.camLook.lerp(look, 1 - Math.exp(-5 * rdt));
        this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook); return;
      }
    }
    baseCam.call(this, dt, rdt);
  };

  // ---------- Récompenses en Éclats ----------
  LB.eclatsFor = (cfg, win, G) => {
    if (cfg.mode === 'training') return 0;
    let e = 0;
    if (cfg.mode === 'story') e = win ? 20 + cfg.chapter * 6 * ((LB.CHAPTERS[cfg.chapter].saga || 1) === 2 ? 2 : 1) : 5;
    else if (cfg.mode === 'survival') e = cfg.waveNum * 3;
    else if (cfg.mode === 'bossrush') e = ((cfg.round || 1) - (win ? 0 : 1)) * 12 + (win ? 60 : 0);
    else if (cfg.mode === 'tournament') e = ((cfg.round || 1) - (win ? 0 : 1)) * 10 + (win ? 40 : 0);
    else if (cfg.mode === 'destruction') e = Math.round((G.score || 0) / 600);
    else if (cfg.mode === 'cosmic') { const C = LB.COSMIC.find(c => c.id === cfg.cosmic); e = win ? (S().cosmic[C.id] ? Math.round(C.reward / 4) : C.reward) : 0; if (win) S().cosmic[C.id] = 1; }
    else e = win ? 15 : 4;
    e += Math.floor((G.maxCombo || 0) / 10);
    return e;
  };

  // ---------- Interface ----------
  const UI = LB.ui;
  const baseEnd = UI.battleEnd.bind(UI);
  UI.battleEnd = function (win) {
    const G = LB.game; if (G.mode !== 'battle') return;
    const e = LB.eclatsFor(G.cfg, win, G); S().eclats += e; G.eclatsGained = e;
    const showCredits = G.cfg.mode === 'story' && win && G.cfg.chapter === LB.CHAPTERS.length - 1;
    baseEnd(win);
    if (showCredits) { const obs = setInterval(() => { if (UI.cur === 'results') { clearInterval(obs); UI.credits(); } }, 200); }
  };
  UI.credits = function () {
    const el = $('credits'); el.hidden = false; LB.audio.music('menu');
    const roll = el.querySelector('.roll'); roll.style.animation = 'none'; void roll.offsetWidth; roll.style.animation = '';
    const close = () => { el.hidden = true; el.onclick = null; };
    el.onclick = close; setTimeout(close, 32000);
  };

  // ÉCLATS dans le titre + onglets du héros
  const baseTitle = UI.title.bind(UI);
  UI.title = function () { baseTitle(); const s = S(); const free = LB.SKILLS.some((b, bi) => b.nodes.some((n, i) => !LB.sk(n[0]) && (i === 0 || LB.sk(b.nodes[i - 1][0])) && s.eclats >= LB.SKILL_COST[i])); $('ptsBadge').textContent = `${s.eclats} ÉCLATS${free ? ' · COMPÉTENCE DISPO' : ''}${s.points ? ` · ${s.points} PTS` : ''}`; };

  const baseHero = UI.hero.bind(UI);
  UI.hero = function (tab) {
    const t = tab || this.heroTab || 'stats';
    if (t !== 'skills' && t !== 'look') { baseHero(t); return; }
    baseHero('stats'); this.heroTab = t;
    document.querySelectorAll('#heroS [data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); b.onclick = () => { LB.audio.ui(); this.hero(b.dataset.tab); }; });
    const B = $('heroBody'), s = S();
    if (t === 'skills') {
      B.innerHTML = `<div class="kv"><span>Éclats</span><span>${s.eclats}</span></div><p class="small">Gagne des Éclats dans tous les modes (plus en Saga II, avec de gros combos et dans les défis cosmiques). Chaque branche se débloque dans l'ordre.</p>` +
        LB.SKILLS.map(b => `<div class="lbl" style="color:${b.color};margin-top:8px">${b.branch}</div>` + b.nodes.map(([id, n, d], i) => {
          const got = LB.sk(id), open = i === 0 || LB.sk(b.nodes[i - 1][0]), cost = LB.SKILL_COST[i];
          return `<div class="stat skill${got ? ' got' : ''}" style="--c:${b.color}"><span><b>${n}</b><small>${d}</small></span><span class="v">${got ? '✓' : cost}</span><button class="plus" data-sk="${id}" data-cost="${cost}" ${!got && open && s.eclats >= cost ? '' : 'disabled'} aria-label="Apprendre ${n}">${got ? '✓' : '+'}</button></div>`;
        }).join('')).join('');
      B.querySelectorAll('[data-sk]').forEach(bt => bt.onclick = () => { const c = +bt.dataset.cost; if (s.eclats < c) return; s.eclats -= c; s.skills.push(bt.dataset.sk); LB.writeSave(); LB.audio.levelUp(); this.hero('skills'); });
    } else {
      const L = s.look;
      const outfitOk = (k, o) => !o.cost && !o.ach || owns('o_' + k) || (o.ach && s.ach.includes(o.ach));
      B.innerHTML = `<div class="kv"><span>Éclats</span><span>${s.eclats}</span></div>
        <div class="lbl">NOM</div><input type="text" id="nameIn" maxlength="14" value="${s.name.replace(/"/g, '')}">
        <div class="lbl" style="margin-top:8px">TENUE</div><div class="chips">${Object.entries(LB.OUTFITS).map(([k, o]) => { const ok = outfitOk(k, o); return `<button class="chip${L.outfit === k ? ' on' : ''}${ok ? '' : ' lockd'}" data-o="${k}"><span class="sw" style="background:${hex(o.top)};box-shadow:inset -6px 0 0 ${hex(o.trim)}"></span>${o.label}${ok ? '' : o.ach ? ' 🔒' : ` · ${o.cost}✦`}</button>`; }).join('')}</div>
        <div class="lbl">ACCESSOIRES</div><div class="chips">${LB.ACCESSORIES.map(([id, n, c]) => { const ok = owns('a_' + id); return `<button class="chip${L.acc.includes(id) ? ' on' : ''}${ok ? '' : ' lockd'}" data-a="${id}" data-c="${c}">${n}${ok ? '' : ` · ${c}✦`}</button>`; }).join('')}</div>
        <div class="lbl">EFFET D'AURA</div><div class="chips">${LB.AURA_FX.map(([id, n, c]) => { const ok = !c || owns('f_' + id); return `<button class="chip${L.fx === id ? ' on' : ''}${ok ? '' : ' lockd'}" data-f="${id}" data-c="${c}">${n}${ok ? '' : ` · ${c}✦`}</button>`; }).join('')}</div>
        <div class="lbl">PEAU</div><div class="chips">${LB.SKINS.map((c, i) => `<button class="chip${L.skin === i ? ' on' : ''}" data-s="${i}" aria-label="Teinte ${i + 1}"><span class="sw" style="background:${hex(c)}"></span></button>`).join('')}</div>
        <div class="lbl">CHEVEUX (forme de base)</div><div class="chips">${LB.HAIRS.map((h, i) => `<button class="chip${L.hair === i ? ' on' : ''}" data-h="${i}"><span class="sw" style="background:${hex(h.c)}"></span>${h.label}</button>`).join('')}</div>
        <p class="small" id="shopMsg">✦ = Éclats. Touche un objet verrouillé pour l'acheter.</p>`;
      const buy = (key, cost) => { if (owns(key)) return true; if (s.eclats < cost) { $('shopMsg').textContent = `Il te manque ${cost - s.eclats} Éclats.`; return false; } s.eclats -= cost; s.owned.push(key); LB.audio.levelUp(); return true; };
      const ni = $('nameIn'); ni.onchange = () => { const v = ni.value.trim().slice(0, 14); if (v) { s.name = v; LB.writeSave(); } };
      B.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const k = b.dataset.o, o = LB.OUTFITS[k]; if (!outfitOk(k, o)) { if (o.ach) { $('shopMsg').textContent = 'Se débloque en terminant la Saga II.'; return; } if (!buy('o_' + k, o.cost)) return; } L.outfit = k; LB.writeSave(); LB.audio.ui(); this.hero('look'); });
      B.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const id = b.dataset.a; if (!buy('a_' + id, +b.dataset.c)) return; L.acc = L.acc.includes(id) ? L.acc.filter(x => x !== id) : [...L.acc, id]; LB.writeSave(); LB.audio.ui(); this.hero('look'); });
      B.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const id = b.dataset.f; if (+b.dataset.c && !buy('f_' + id, +b.dataset.c)) return; L.fx = id; LB.writeSave(); LB.audio.ui(); this.hero('look'); });
      B.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { L.skin = +b.dataset.s; LB.writeSave(); LB.audio.ui(); this.hero('look'); });
      B.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { L.hair = +b.dataset.h; LB.writeSave(); LB.audio.ui(); this.hero('look'); });
    }
  };

  // Défis cosmiques (dans l'écran MODES)
  const baseModes = UI.modes.bind(UI);
  UI.modes = function () {
    baseModes();
    const B = $('modesBody'), s = S();
    const h = document.createElement('div'); h.className = 'chap sagaHdr'; h.innerHTML = '<b>DÉFIS COSMIQUES</b>'; B.appendChild(h);
    LB.COSMIC.forEach(C => {
      const ok = s.chapter >= C.need; const done = s.cosmic[C.id];
      const b = document.createElement('button'); b.className = 'modeCard'; b.disabled = !ok; b.style.setProperty('--c', done ? '#7aff9a' : '#b090ff');
      b.innerHTML = `<b>${C.name}</b><small>${ok ? C.desc : `Termine le chapitre ${C.need} pour débloquer ce défi.`}</small><span class="rec">${done ? 'RÉUSSI ✓' : `${C.reward} ✦`}</span>`;
      b.onclick = () => {
        LB.audio.ui();
        this.lastCfg = { mode: 'cosmic', cosmic: C.id, rules: C.rules, arena: C.arena, waves: C.waves.map(w => w.slice()), tokens: 2, scale: C.scale * (1 + s.level * 0.03), boss: C.waves.some(w => w.some(t => LB.ENEMIES[t].boss)), endless: !!C.endless };
        if (C.endless) this.lastCfg.onWaveClear = (G) => { this.lastCfg.waves.push(C.waves[0].slice()); };
        this.launch(this.lastCfg, null, `Défi cosmique : ${C.desc}`);
      };
      B.appendChild(b);
    });
  };
})();
