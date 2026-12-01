// LIMIT BREAKER 2.0 — moteur : phases de boss, introductions, ultimes, poursuites, pièges, modes (entraînement, destruction, boss rush, tournoi)
(function () {
  const T = THREE;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const G = LB.Game.prototype;
  const $ = (id) => document.getElementById(id);

  // ---------- habitudes du joueur (IA adaptative) ----------
  G.trackHabit = function (kind) { const h = this.habit || (this.habit = { r: 0, m: 0 }); if (kind === 'melee') h.m += 1; else if (kind === 'blast' || kind === 'beam') h.r += 1; };
  G.habitRanged = function () { const h = this.habit; if (!h || h.r + h.m < 8) return 0; return h.r / (h.r + h.m); };
  G.habitMelee = function () { const h = this.habit; if (!h || h.r + h.m < 8) return 0; return h.m / (h.r + h.m); };

  // ---------- poursuite ----------
  G.openChase = function (t) {
    const prev = this.chase;
    this.chase = { t, until: this.time + 0.95, n: prev && prev.t === t && this.time - prev.last < 3 ? prev.n : 0, last: this.time };
  };
  G.canChase = function (p) {
    const c = this.chase;
    return c && c.t.alive && c.until > this.time && p.target === c.t && (p.state === 'free' || p.state === 'attack' || p.state === 'blast');
  };

  // ---------- ennemis : définition propre à chaque instance ----------
  const baseMake = G.makeEnemy;
  G.makeEnemy = function (type, sc) {
    const e = baseMake.call(this, type, sc);
    e.def = Object.assign({}, e.def); if (e.def.powers) e.def.powers = e.def.powers.slice();
    e.phaseI = 0;
    if (this.cfg && this.cfg.passive) { e.maxHp = e.hp = e.maxHp * 30; e.hpShown = e.hp; }
    if (this.cfg && this.cfg.enemyAtk) { e.stats.melee *= this.cfg.enemyAtk; e.stats.blast *= this.cfg.enemyAtk; }
    if (this.cfg && this.cfg.enemySpeed) e.stats.speed *= this.cfg.enemySpeed;
    return e;
  };

  // ---------- phases de boss ----------
  const baseOnDamage = G.onDamage;
  G.onDamage = function (v, att) {
    if (!v.isPlayer && v.def.phases && v.alive) {
      const ph = v.def.phases[v.phaseI];
      if (ph && v.hp < v.maxHp * ph.at && !this.cine) { v.phaseI++; this.bossPhase2(v, ph); }
    }
    const C = this.cfg;
    if (C && C.passive && !v.isPlayer && v.hp < v.maxHp * 0.1) v.hp = v.maxHp;
    if (!v.isPlayer && v.def.phases) { if (C) { const save = C.event; baseOnDamage.call(this, v, att); return; } }
    baseOnDamage.call(this, v, att);
  };
  G.bossPhase2 = function (v, ph) {
    this.cine = { kind: 'phase', t: 0, f: v, applied: false, ph };
    this.fighters.forEach(f => { if (f !== v) f.frozen = true; });
    v.setState('charge'); v.aiChargeT = 99;
    this.showBanner(`${v.name.split(/[,·]/)[0].trim()} · PHASE ${v.phaseI + 1}`, 'boss');
    if (ph.line) this.say(v, ph.line);
    LB.audio.setIntensity(Math.min(2, (ph.music || 1)));
  };
  G.applyPhase = function (v, ph) {
    v.mult = Math.max(v.mult, ph.mult || v.mult * 1.2);
    if (ph.kiColor) { v.kiColor = ph.kiColor; v.aura.material.uniforms.color.value.set(ph.kiColor); }
    v.rig.setHairColor(ph.hair || v.kiColor, 0.6); v.formFlare = 0.8;
    if (ph.scale) { v.scale *= ph.scale; v.root.scale.setScalar(v.scale); }
    if (ph.speed) v.stats.speed *= ph.speed;
    if (ph.weather) LB.world.setWeather(ph.weather);
    if (ph.hazards) this.hazardMode = ph.hazards;
    if (ph.shield) { v.shielded = true; v.shieldMax = v.shieldHp = v.maxHp * 0.06; this.toast('BOUCLIER : seuls le RAYON chargé ou une attaque ULTIME le brisent'); }
    if (ph.rewind) { v.hp = Math.min(v.maxHp, v.hp + v.maxHp * ph.rewind); this.popText(v.chestV(V()), 'TEMPS REMBOBINÉ', '#80b8ff', 1.4); LB.fx.ring(v.chestV(V()), 0x60a0ff, 6, 0.5, 0.6); LB.fx.ring(v.chestV(V()), 0xffd040, 0.5, 6, 0.6); }
    if (ph.summon) ph.summon.forEach((t, i) => this.summonShadow(v, t, i));
    if (ph.mirror) v.def.mirror = true;
    v.aiPowerT = 1.5;
  };
  G.summonShadow = function (boss, type, i) {
    const e = this.makeEnemy(type, 1);
    e.name = 'Ombre de ' + LB.ENEMIES[type].name.split(' ')[0]; e.def.phases = null; e.def.minionOf = boss;
    e.maxHp = e.hp = e.hpShown = boss.maxHp * 0.07; e.stats.melee = boss.stats.melee * 0.5; e.stats.blast = boss.stats.blast * 0.5; e.stats.beam = boss.stats.beam * 0.4;
    e.rig.root.traverse(o => { if (o.material && o.material.color && o.material.type !== 'ShaderMaterial') o.material.color.multiplyScalar(0.25); });
    e.kiColor = 0x8a5aff; e.aura.material.uniforms.color.value.set(0x8a5aff);
    const a = (i ? 1 : -1) * 1.2; e.pos.set(boss.pos.x + Math.cos(a) * 8, boss.pos.y + 2, boss.pos.z + Math.sin(a) * 8); e.target = this.player; e.aiT = 1.5;
    LB.fx.explode(e.chestV(V()), 0x8a5aff, 3);
  };
  G.bossRetreat = function (f) {
    f.retreated = true; f.alive = false; f.setState('free'); f.vel.set(0, 40, 0); f.invuln = 99;
    this.say(f, 'Assez. On se reverra.');
    LB.fx.ring(f.chestV(V()), f.kiColor, 1, 8, 0.4);
    setTimeout(() => { f.root.visible = false; f.shadow.visible = false; f.dead = true; }, 900);
    this.releaseToken(f);
    if (this.enemies.every(e => !e.alive)) this.victory();
  };

  // ---------- dialogues en combat (sous-titres) ----------
  G.say = function (f, line) {
    const el = $('say'); if (!el) return;
    const n = f.isPlayer ? LB.save.name : f.name.split(/[,·]/)[0].trim();
    el.innerHTML = `<b style="color:#${new T.Color(f.kiColor || 0xffffff).getHexString()}">${n}</b> ${line}`;
    el.classList.add('show'); clearTimeout(this.sayT); this.sayT = setTimeout(() => el.classList.remove('show'), 3200);
  };

  // ---------- introduction des boss ----------
  G.startIntro = function (boss) {
    this.cine = { kind: 'intro', t: 0, f: boss, dur: 2.6, skippable: true };
    this.hud.banner.className = 'banner';
    this.fighters.forEach(f => { if (f !== boss) f.frozen = true; });
    const card = $('nameCard'); card.querySelector('b').textContent = boss.name.split(/[,·]/)[0].trim().toUpperCase();
    card.querySelector('small').textContent = boss.def.title || (boss.name.split(/[,·]/)[1] || '').trim() || 'Boss';
    card.style.setProperty('--nc', '#' + new T.Color(boss.kiColor).getHexString()); card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
    LB.audio.sting(0);
    const tier = LB.repTier();
    if (tier >= 4 && this.cfg.mode === 'story' && LB.CHAPTERS[this.cfg.chapter] && LB.CHAPTERS[this.cfg.chapter].saga === 2) setTimeout(() => this.say(boss, ['On parle de toi dans toutes les dimensions, Kaen.', 'Ta légende te précède. Elle s\'arrête ici.', 'Même les dieux murmurent ton nom.'][Math.floor(Math.random() * 3)]), 2700);
  };
  const baseNextWave = G.nextWave;
  G.nextWave = function () {
    baseNextWave.call(this);
    const boss = this.enemies.find(e => e.alive && e.boss && !e.def.minion && !e.def.minionOf && !e.introDone);
    if (boss && !(this.cfg.passive)) { boss.introDone = true; this.startIntro(boss); }
  };

  // ---------- attaque ultime ----------
  G.startUltimate = function (p) {
    const U = LB.ULTS[p.F.id];
    this.cine = { kind: 'ult', t: 0, f: p, dur: 1.25, skippable: false };
    this.fighters.forEach(f => { if (f !== p && f.frozen !== 'time') f.frozen = true; });
    p.setState('power'); p.powerPose = 'raise'; p.powerDur = 1.3; p.powerInvuln = true;
    const card = $('ultCard'); card.querySelector('b').textContent = U.name.toUpperCase(); card.querySelector('small').textContent = 'ATTAQUE ULTIME · ' + p.F.short;
    card.style.setProperty('--nc', '#' + new T.Color(p.F.aura).getHexString()); card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
    LB.audio.sting(p.form); LB.world.skyFlash(p.F.aura, 3.5);
    this.achieve('ult');
  };

  // ---------- cinématiques supplémentaires ----------
  const baseCine = G.updateCine;
  G.updateCine = function (dt) {
    const C = this.cine; if (!C) return;
    if (C.kind === 'intro') {
      C.t += dt; const f = C.f;
      if (Math.random() < 0.4) LB.fx.emit({ pos: f.chestV(V()).add(V(rnd(-2, 2), rnd(-1, 2), rnd(-2, 2))), color: f.kiColor, count: 2, up: 4, size: [0.3, 0.7], life: [0.3, 0.6] });
      if (C.t > C.dur) { this.cine = null; this.fighters.forEach(x => { if (x.frozen === true) x.frozen = false; }); $('nameCard').classList.remove('show'); }
      return;
    }
    if (C.kind === 'ult') {
      C.t += dt; const f = C.f; const c = f.chestV(V());
      LB.fx.emit({ pos: c.clone().add(V(rnd(-4, 4), rnd(-2, 4), rnd(-4, 4))), vel: V(), color: f.auraColor(), count: 4, size: [0.3, 0.8], life: [0.2, 0.4] });
      this.shake(0.1);
      if (C.t > C.dur) {
        this.cine = null; this.fighters.forEach(x => { if (x.frozen === true) x.frozen = false; });
        f.setState('free'); this.flash(0.7); LB.fx.sphere(c, f.auraColor(), 1, 10, 0.4, 0.8);
        LB.powers.castUltimate(f);
      }
      return;
    }
    if (C.kind === 'phase' && C.ph) {
      C.t += dt; this.shake(0.08); const f = C.f, c = f.chestV(V());
      if (!C.applied && C.t > 1.3) { C.applied = true; this.applyPhase(f, C.ph); this.flash(0.8); LB.fx.ring(c, f.kiColor, 1, 14, 0.5); LB.fx.sphere(c, f.kiColor, 1, 8, 0.6); LB.audio.boom(3); }
      if (C.t > 2.2) { this.cine = null; f.setState('free'); f.aiChargeT = 0; this.fighters.forEach(x => { if (x.frozen === true) x.frozen = false; }); }
      return;
    }
    if (C.kind === 'transform') {
      // étapes : les yeux changent, les débris flottent, le sol se fissure, puis l'explosion
      const f = C.f, Fn = LB.FORMS[f.nextForm], dur = C.big ? 2.6 : (C.quick ? 0.55 : 1.1);
      if (!C.eyes && C.t > dur * 0.2) { C.eyes = true; f.rig.setEyes(Fn.eyes || f.rig.baseEyes); }
      if (C.big && Math.random() < 0.5) { const gy = LB.world.groundY(f.pos.x, f.pos.z); LB.fx.rocks(V(f.pos.x + rnd(-6, 6), gy + 0.2, f.pos.z + rnd(-6, 6)), LB.world.rockColor, 1, 3); }
      if (C.big && !C.crack && C.t > dur * 0.4) { C.crack = true; const gy = LB.world.groundY(f.pos.x, f.pos.z); LB.fx.ring(V(f.pos.x, gy + 0.08, f.pos.z), 0x101010, 0.5, 7, 1.2, { ground: true, alpha: 0.7 }); LB.audio.rumble(); }
      const wasApplied = C.applied;
      baseCine.call(this, dt);
      if (!wasApplied && C.applied) this.showBP(f);
      return;
    }
    baseCine.call(this, dt);
  };
  G.showBP = function (f) {
    const card = $('bpCard'); if (!card) return;
    const F = f.F; const to = F.bp === Infinity ? null : LB.basePower() * F.bp;
    card.querySelector('small').textContent = 'PUISSANCE';
    const b = card.querySelector('b');
    card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
    if (to === null) { b.textContent = F.bpLabel || '∞'; return; }
    const from = to / 3; const t0 = performance.now();
    const tick = () => { const k = Math.min(1, (performance.now() - t0) / 700); b.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))).toLocaleString('fr-FR'); if (k < 1) requestAnimationFrame(tick); };
    tick();
  };
  const baseTransCine = G.startTransformCine;
  G.startTransformCine = function (p, big) {
    const seen = LB.save.seenCine && LB.save.seenCine[p.nextForm];
    baseTransCine.call(this, p, big && !seen ? true : big);
    this.cine.skippable = !!seen;
    if (LB.save.seenCine) { LB.save.seenCine[p.nextForm] = 1; }
    LB.audio.sting(p.nextForm);
  };

  // caméra des cinématiques supplémentaires
  const baseCam = G.updateCamera;
  G.updateCamera = function (dt, rdt) {
    const C = this.cine;
    if (C && (C.kind === 'intro' || C.kind === 'ult')) {
      const f = C.f, c = f.chestV(V());
      const fwd = f.facing(V());
      let desired, look;
      if (C.kind === 'intro') {
        const k = Math.min(1, C.t / C.dur), R = (2.2 + k * 4.5) * f.scale;
        const a = Math.atan2(fwd.x, fwd.z) + 0.5 - k * 0.9;
        desired = V(c.x + Math.sin(a) * R, c.y + 0.3 * f.scale - k * 0.6, c.z + Math.cos(a) * R); look = c.clone().add(V(0, 0.25 * f.scale, 0));
      } else {
        const k = Math.min(1, C.t / C.dur), R = (1.6 + k * 2.4) * f.scale;
        const a = Math.atan2(fwd.x, fwd.z) + 0.25 + k * 0.6;
        desired = V(c.x + Math.sin(a) * R, c.y + 0.35 - k * 0.3, c.z + Math.cos(a) * R); look = c.clone().add(V(0, 0.3, 0));
      }
      this.camPos.lerp(desired, 1 - Math.exp(-6 * rdt)); this.camLook.lerp(look, 1 - Math.exp(-10 * rdt));
      this.shakeA *= Math.exp(-rdt * 6); const sh = this.shakeA * 0.3;
      this.camera.position.copy(this.camPos).add(V(rnd(-sh, sh), rnd(-sh, sh), rnd(-sh, sh))); this.camera.lookAt(this.camLook);
      return;
    }
    baseCam.call(this, dt, rdt);
  };

  // ---------- commandes supplémentaires ----------
  const baseControl = G.controlPlayer;
  G.controlPlayer = function (dt) {
    const I = LB.input, p = this.player;
    if (this.cine && this.cine.skippable && Object.keys(I.pressed).length) {
      const C = this.cine; if (C.kind === 'intro') C.t = C.dur; else if (C.kind === 'transform' && !C.applied) C.t = (C.big ? 2.6 : 1.1) * 0.6;
    }
    if (p && p.rampageT > 0) { p.moveIn.set(0, 0, 0); p.vertIn = 0; if (p.target) p.moveIn.subVectors(p.target.pos, p.pos).setY(0).normalize(); return; }
    if (p && p.alive && !this.cine && !this.battleOver && !p.frozen) {
      if (I.held.guard && I.pressed.atk) { p.grab(); delete I.pressed.atk; }
      if (I.pressed.ult) p.ult();
    }
    baseControl.call(this, dt);
  };

  // ---------- gains de jauge LIMITE et suivi ----------
  const baseHit = G.onHitDealt;
  G.onHitDealt = function (p, t, dmg, o) {
    baseHit.call(this, p, t, dmg, o);
    p.limit = Math.min(100, (p.limit || 0) + (o.heavy ? 2.5 : o.kind === 'melee' ? 1 : 0.4));
    this.dpsLog = this.dpsLog || []; this.dpsLog.push([this.time, dmg]);
  };
  const baseKO = G.onKO;
  G.onKO = function (f, att) {
    if (!f.isPlayer) {
      LB.save.rep = (LB.save.rep || 0) + (f.boss ? 25 : 1);
      if (this.cfg.xpMult) this.xpGained += f.def.xp * (this.cfg.scale || 1) * (this.cfg.xpMult - 1);
      if (this.cfg.vampire && this.player.alive) this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.maxHp * 0.08);
      if (this.cfg.healBetween && this.enemies.every(e => !e.alive) && this.waveI < this.cfg.waves.length - 1) {
        const p = this.player; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * this.cfg.healBetween); p.ki = Math.min(p.maxKi, p.ki + p.maxKi * 0.4);
        setTimeout(() => this.toast(`Manche suivante · +${Math.round(this.cfg.healBetween * 100)}% de vie`), 600);
        this.cfg.round = (this.cfg.round || 1) + 1;
      }
    }
    baseKO.call(this, f, att);
  };

  // ---------- pièges au sol (phases de boss) ----------
  G.updateHazards = function (dt) {
    if (!this.hazardMode || !this.player || !this.player.alive || this.cine || this.battleOver) return;
    this.hazT = (this.hazT || 2) - dt;
    if (this.hazT > 0) return;
    this.hazT = rnd(1.4, 2.4);
    const p = this.player; const boss = this.enemies.find(e => e.alive && e.boss);
    for (let k = 0; k < 3; k++) {
      const x = p.pos.x + p.vel.x * 0.5 + rnd(-6, 6), z = p.pos.z + p.vel.z * 0.5 + rnd(-6, 6), gy = LB.world.groundY(x, z);
      const col = this.hazardMode === 'lava' ? 0xff5010 : 0xffffff;
      LB.fx.ring(V(x, gy + 0.1, z), col, 3, 2.6, 0.9, { ground: true, alpha: 0.8 });
      LB.powers.fx.push({ type: 'delay', t: 0, at: 0.9, owner: null, run: () => {
        LB.fx.explode(V(x, gy + 1, z), col, 3, gy); LB.audio.boom(1);
        if (this.hazardMode === 'spikes') for (let s = 0; s < 4; s++) LB.fx.rocks(V(x, gy + 0.2, z), LB.world.rockColor, 2, 18);
        if (p.alive && Math.hypot(p.pos.x - x, p.pos.z - z) < 3.2 && p.pos.y - gy < 5 && boss) p.receive(boss, { dmg: boss.stats.melee * boss.dmgMult * 1.6, kind: 'beam', heavy: true, knock: V(0, 22, 0) });
        LB.world.blast(V(x, gy + 1, z), 3, 100);
      } });
    }
  };

  // ---------- modes : destruction ----------
  G.onPropDestroyed = function (p) {
    if (this.cfg && this.cfg.destruction && this.mode === 'battle') {
      const pts = Math.round(50 + p.h * 25 + p.r * 30); this.score = (this.score || 0) + pts;
      this.popText(V(p.x, p.y + Math.min(p.h, 10), p.z), '+' + pts, '#ffd040', 1.3);
    }
  };

  // ---------- mise à jour ----------
  const baseClear = G.clearBattle;
  G.clearBattle = function () {
    baseClear.call(this);
    this.chase = null; this.hazardMode = null; this.habit = { r: 0, m: 0 }; this.score = 0; this.dpsLog = []; this.unlimited = false;
    ['nameCard', 'ultCard', 'bpCard', 'say'].forEach(id => { const el = $(id); if (el) el.classList.remove('show'); });
    if (LB.audio.setIntensity) LB.audio.setIntensity(0);
  };
  const baseStart = G.startBattle;
  G.startBattle = function (cfg) {
    baseStart.call(this, cfg);
    this.unlimited = !!cfg.unlimited;
    if (cfg.destruction) { this.timer = cfg.time || 60; this.score = 0; }
    if (cfg.weather) LB.world.setWeather(cfg.weather);
    if (this.player) this.player.limit = this.unlimited ? 100 : 0;
  };
  const baseNW = G.nextWave;
  G.nextWave = function () { if (!this.cfg.waves.length) { this.waveI = 0; this.hud.wave.textContent = ''; return; } baseNW.call(this); };

  const baseUpdate = G.update;
  G.update = function (rdt) {
    baseUpdate.call(this, rdt);
    if (this.mode !== 'battle') return;
    const p = this.player;
    if (this.habit) { this.habit.r *= Math.exp(-rdt * 0.08); this.habit.m *= Math.exp(-rdt * 0.08); }
    this.updateHazards(rdt);
    if (this.unlimited && p) { p.ki = p.maxKi; p.limit = 100; for (const k in p.powerCd) p.powerCd[k] = Math.min(p.powerCd[k], 0.3); }
    if (this.cfg.destruction && !this.battleOver) {
      this.timer -= rdt;
      this.hud.wave.textContent = `${Math.max(0, Math.ceil(this.timer))} s · ${(this.score || 0).toLocaleString('fr-FR')} PTS`;
      if (this.timer <= 0) { this.battleOver = true; this.showBanner('TERMINÉ !', 'win'); setTimeout(() => LB.ui.battleEnd(true), 1800); }
    }
    // HUD : jauge LIMITE, poursuite, phases, DPS
    const H = this.hud; if (!p) return;
    if (!H.ult) { H.ult = document.querySelector('[data-btn="ult"]'); H.chaseLbl = $('chaseLbl'); H.pips = $('tPips'); H.dps = $('dps'); }
    const lim = p.limit || 0;
    H.ult.style.setProperty('--lim', (lim * 3.6) + 'deg'); H.ult.classList.toggle('full', lim >= 100);
    H.ult.style.setProperty('--c', '#' + new T.Color(p.F.aura).getHexString());
    H.chaseLbl.classList.toggle('on', this.canChase(p));
    const t = p.target;
    if (t && t.def && t.def.phases) { const n = t.def.phases.length + 1; let html = ''; for (let i = 0; i < n; i++) html += `<i class="${i <= t.phaseI ? 'on' : ''}"></i>`; if (H.pips._h !== html) { H.pips._h = html; H.pips.innerHTML = html; } }
    else if (H.pips._h) { H.pips._h = ''; H.pips.innerHTML = ''; }
    if (t && t.shielded) H.tName.textContent = t.name + ' · 🛡';
    if (this.cfg.training) {
      const now = this.time; this.dpsLog = (this.dpsLog || []).filter(e => now - e[0] < 5);
      const sum = this.dpsLog.reduce((a, e) => a + e[1], 0); H.dps.hidden = false; H.dps.textContent = `DÉGÂTS/S : ${Math.round(sum / 5).toLocaleString('fr-FR')}`;
    } else H.dps.hidden = true;
  };

  // libération mémoire des rayons
  const baseEndBeam = G.endBeam;
  G.endBeam = function (b) { const was = b.dead; baseEndBeam.call(this, b); if (!was) LB.disposeObj(b.mesh); };
})();
