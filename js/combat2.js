// LIMIT BREAKER 2.0 — mécaniques avancées des combattants : poursuite aérienne, projection, ultime, passifs des nouvelles formes,
// boucliers des boss, IA adaptative, peur liée à la réputation
(function () {
  const T = THREE;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const F = LB.Fighter.prototype;

  // Avant chaque coup reçu. Retourne false si le coup est annulé.
  F.preReceive = function (att, o, pos) {
    const G = this.game;
    if (att.isPlayer) G.trackHabit(o.kind);
    // Égide céleste
    if (this.isPlayer && this.F.aegis && (this.aegisT || 0) <= 0) {
      this.aegisT = this.F.aegis; G.popText(pos, 'ÉGIDE', '#bff8ff'); LB.fx.ring(pos.clone(), 0xffe9a0, 0.5, 3.5, 0.3); LB.audio.guard();
      return false;
    }
    if (this.isPlayer) return true;
    // Fracture est protégée par ses Éclats
    if (this.type === 'fracture' && G.enemies.some(e => e.alive && e.def.minion)) {
      if (!this.protMsgT || G.time - this.protMsgT > 1) { this.protMsgT = G.time; G.popText(pos, 'PROTÉGÉE', '#e0e0e0'); }
      LB.fx.ring(this.chestV(V()), 0xffffff, 1, 2.5 * this.scale, 0.2); return false;
    }
    // Bouclier de boss : seuls le rayon, l'ultime ou la Loi originelle le brisent
    if (this.shielded) {
      const ok = att.isPlayer && (o.shieldBreak || att.ultMode || (att.F && att.F.primal));
      if (!ok) { if (!this.immT || G.time - this.immT > 0.8) { this.immT = G.time; G.popText(pos, 'IMMUNISÉ', '#c0c8ff'); } LB.fx.ring(this.chestV(V()), 0x9fb0ff, 1, 2.8 * this.scale, 0.2); return false; }
      this.shieldHp -= o.dmg * (att.F && att.F.primal ? 2 : 1);
      LB.fx.ring(this.chestV(V()), 0xffffff, 1, 3.5 * this.scale, 0.25); LB.audio.guard();
      if (this.shieldHp <= 0) {
        this.shielded = false; this.setState('hitstun'); this.stunT = 3;
        G.showBanner('BOUCLIER BRISÉ !', 'power'); G.flash(0.5); LB.fx.explode(this.chestV(V()), 0xbfd0ff, 6); LB.audio.boom(3); G.achieve('shield');
      } else G.popText(pos, `BOUCLIER ${Math.ceil(this.shieldHp / this.shieldMax * 100)}%`, '#c0c8ff');
      return false;
    }
    // Boss adaptatif : contre les joueurs qui ne font que du corps à corps
    if (this.def.adaptive && att.isPlayer && o.kind === 'melee' && G.habitMelee() > 0.75 && (this.state === 'free' || this.state === 'guard') && Math.random() < 0.22) {
      att.facing(pos).multiplyScalar(-2.2); this.pos.copy(att.pos).add(pos); this.yaw = Math.atan2(att.pos.x - this.pos.x, att.pos.z - this.pos.z);
      G.popText(this.chestV(V()), 'CONTRE !', '#ff6a6a'); LB.audio.vanish();
      att.receive(this, { dmg: this.stats.melee * this.dmgMult * 2, kind: 'melee', heavy: true, knock: V().subVectors(att.pos, this.pos).normalize().multiplyScalar(26).setY(6) });
      if (!this.adaptMsg2) { this.adaptMsg2 = true; G.toast(`${this.name.split(',')[0]} lit tes attaques au corps à corps !`); }
      return false;
    }
    return true;
  };

  // Passifs et effets continus (appelé à chaque image)
  F.tick2 = function (dt) {
    const G = this.game;
    this.sealT = (this.sealT || 0) - dt; this.aegisT = (this.aegisT || 0) - dt;
    if (!this.isPlayer) {
      const D = this.def;
      if (D.retreatAt && !this.retreated && this.alive && this.hp < this.maxHp * D.retreatAt) G.bossRetreat(this);
      if (D.adaptive && G.habitRanged() > 0.6) { // esquive les tirs du joueur
        G.blasts.forEach(b => {
          if (b.dodged || !b.owner.isPlayer || b.target !== this) return;
          if (b.pos.distanceTo(this.chestV(V())) < 7 && this.state === 'free') {
            b.dodged = true; if (Math.random() < 0.55) { const side = V(-b.vel.z, 0, b.vel.x).normalize().multiplyScalar(Math.random() > 0.5 ? 3 : -3); this.pos.add(side); LB.fx.emit({ pos: this.chestV(V()), color: this.kiColor, count: 8, speed: 4, size: [0.3, 0.6], life: [0.15, 0.3] }); }
          }
        });
        if (!this.adaptMsg) { this.adaptMsg = true; G.toast(`${this.name.split(',')[0]} s'adapte : il esquive tes tirs !`); }
      }
      if (D.mirror && this.alive && G.player) { const PF = G.player.F; this.def.powers = [PF.power, PF.tech].filter(id => !['erase', 'judgment', 'infinity', 'convergence'].includes(id)); }
      return;
    }
    const Fm = this.F;
    if (Fm.hpDrain && this.state !== 'transform' && this.alive) this.hp = Math.max(1, this.hp - this.maxHp * Fm.hpDrain * dt);
    if (Fm.unstable && this.alive && G.mode === 'battle') {
      this.surgeT = (this.surgeT === undefined ? 6 : this.surgeT) - dt;
      if (this.surgeT <= 0) {
        this.surgeT = 6; const c = this.chestV(V()), col = Fm.flicker[Math.floor(Math.random() * Fm.flicker.length)];
        LB.fx.explode(c, col, 5, LB.world.groundY(c.x, c.z)); LB.fx.ring(c, col, 1, 10, 0.4); LB.audio.boom(2); G.shake(0.5);
        LB.powers.foes(this, 9).forEach(t => LB.powers.hit(this, t, 3, true, LB.powers.outward(this, t, 22, 8)));
      }
    }
    if (Fm.flicker) {
      this.flickT = (this.flickT || 0) - dt;
      if (this.flickT <= 0) { this.flickT = 0.1 + Math.random() * 0.12; const c = Fm.flicker[Math.floor(Math.random() * Fm.flicker.length)]; this.rig.setHairColor(c, 1); this.aura.material.uniforms.color.value.set(c); this.bolt.material.color.set(c); }
    }
    if (Fm.crackWalk && this.alive && Math.random() < dt * 4 && (this.state === 'attack' || (this.grounded && Math.hypot(this.vel.x, this.vel.z) > 2))) {
      const gy = LB.world.groundY(this.pos.x, this.pos.z);
      if (this.pos.y - gy < 1.5) { LB.fx.ring(V(this.pos.x, gy + 0.08, this.pos.z), 0xff2010, 0.3, 2.5, 0.8, { ground: true, alpha: 0.6 }); LB.fx.emit({ pos: V(this.pos.x, gy + 0.2, this.pos.z), color: 0xff3010, count: 3, up: 4, size: [0.3, 0.6], life: [0.4, 0.7], spread: 1.5 }); }
    }
    // perte de contrôle : furie automatique
    if (this.rampageT > 0) {
      this.rampageT -= dt;
      if (!this.target || !this.target.alive) G.retarget(true);
      if (this.target && this.canAct()) this.tryAttack();
      if (Math.random() < 0.3) LB.fx.emit({ pos: this.chestV(V()), color: Fm.flicker ? Fm.flicker[0] : 0xff3030, count: 3, speed: 4, size: [0.5, 1], life: [0.2, 0.3] });
    }
    // téléportation à chaque déplacement (Transcendante)
    if (Fm.blinkMove && this.state === 'free') {
      const m = this.moveIn.length(), v = this.vertIn;
      this.blinkT = (this.blinkT || 0) - dt;
      if ((m > 0.2 || v) && this.blinkT <= 0) {
        this.blinkT = 0.26;
        const old = this.chestV(V());
        if (m > 0.2) this.pos.addScaledVector(this.moveIn.clone().normalize(), 4.5);
        this.pos.y += v * 3;
        const gy = LB.world.groundY(this.pos.x, this.pos.z); if (this.pos.y < gy) this.pos.y = gy;
        LB.fx.emit({ pos: old, color: 0xffffff, count: 10, speed: 3, size: [0.4, 0.9], life: [0.15, 0.3] });
        LB.fx.ring(this.chestV(V()), 0xffffff, 0.3, 2, 0.2);
        LB.audio.blink();
      }
      this.moveIn.set(0, 0, 0); this.vertIn = 0; this.vel.multiplyScalar(0.5);
    }
  };

  F.blinkTo = function (t) {
    const old = this.chestV(V());
    const dir = V().subVectors(this.pos, t.pos).setY(0); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize();
    this.pos.copy(t.pos).addScaledVector(dir, 1.6 * Math.max(1, t.scale)); this.vel.set(0, 0, 0);
    this.yaw = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
    LB.fx.emit({ pos: old, color: this.auraColor(), count: 10, speed: 3, size: [0.4, 0.9], life: [0.15, 0.3] });
    LB.audio.blink();
  };

  // Poursuite aérienne : on réapparaît sur l'ennemi projeté et on continue le combo
  F.doChase = function () {
    const G = this.game, c = G.chase, t = c.t;
    const old = this.chestV(V());
    const dir = V().subVectors(this.pos, t.pos).setY(0); if (dir.lengthSq() < 0.01) this.facing(dir).negate(); dir.normalize();
    c.n++; c.until = 0;
    this.pos.copy(t.pos).addScaledVector(dir, 1.5 * Math.max(1, t.scale)); this.pos.y = t.pos.y + (c.n % 3 === 0 ? 1.8 : 0.1);
    if (c.n % 3 === 0) this.forceSmash = true;
    this.yaw = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
    t.vel.multiplyScalar(0.08); t.setState('hitstun'); t.stunT = 1.0;
    LB.powers.bolt(old, this.chestV(V()), this.auraColor(), 0.3);
    LB.fx.emit({ pos: this.chestV(V()), color: this.auraColor(), count: 14, speed: 6, size: [0.4, 0.9], life: [0.15, 0.3] });
    LB.audio.vanish(); G.hitstop(0.06);
    G.popText(t.chestV(V()).add(V(0, 1, 0)), c.n % 3 === 0 ? 'SMASH !' : `POURSUITE ×${c.n}`, '#7fe0ff', 1.2);
    this.vel.set(0, 0, 0); this.startCombo(0);
    if (c.n >= 3) G.achieve('chase');
  };

  // Projection : GARDE + FRAPPE
  F.grab = function () {
    const G = this.game, t = this.target;
    if (!this.alive || !t || !t.alive || this.frozen) return;
    if (this.state !== 'free' && this.state !== 'guard' && this.state !== 'blast') return;
    if (this.distTo(t) > 3.6 * Math.max(1, t.scale * 0.8)) { G.toast('Trop loin pour une projection'); return; }
    if (t.boss && !['hitstun', 'tumble'].includes(t.state)) { G.toast('Le boss résiste : étourdis-le d\'abord'); return; }
    if (t.shielded) { G.toast('Impossible : il est protégé'); return; }
    this.setState('power'); this.powerPose = 'block'; this.powerDur = 0.8; this.powerInvuln = true; this.powerDamp = 20;
    t.setState('hitstun'); t.stunT = 1.2;
    LB.powers.fx.push({ type: 'grab', t: 0, owner: this, target: t, spin: 0 });
    LB.audio.whoosh();
  };

  F.startRampage = function () {
    const G = this.game; this.rampageT = 2; this.hp = Math.max(1, this.hp - this.maxHp * 0.05);
    G.showBanner('PERTE DE CONTRÔLE !', 'power'); G.flash(0.4); G.shake(0.6);
  };

  F.ult = function () {
    const G = this.game;
    if (!this.isPlayer || !this.canAct()) return;
    if ((this.limit || 0) < 100 && !G.unlimited) { G.toast(`Jauge LIMITE : ${Math.floor(this.limit || 0)}%`); return; }
    this.limit = 0; G.startUltimate(this);
  };

  // IA : peur liée à la réputation, entraînement passif, poursuite agressive des joueurs à distance
  const baseAI = F.ai;
  F.ai = function (dt) {
    const G = this.game, P = this.target, D = this.def;
    if (G.cfg && G.cfg.passive) { this.moveIn.set(0, 0, 0); this.vertIn = 0; return; }
    if (!D.boss && P && P.isPlayer && P.alive && !G.cine) {
      const tier = LB.repTier();
      if (this.fearChecked === undefined) {
        this.fearChecked = true;
        if (tier >= 3 && P.form >= 4 && Math.random() < 0.35) { this.aiT += 2.5; this.intent = 'retreat'; G.popText(this.chestV(V()), '...!', '#ffd040'); }
      }
      if (tier >= 3 && P.form >= 5 && this.hp < this.maxHp * 0.4 && !this.fled && Math.random() < dt * 0.6) {
        this.fled = true; this.intent = 'retreat'; this.aiT = 2.5; G.popText(this.chestV(V()), 'IL FUIT !', '#ffd040');
      }
    }
    baseAI.call(this, dt);
    if (D.adaptive && G.habitRanged() > 0.6 && this.intent === 'circle') { this.intent = 'approach'; this.hasToken = true; }
  };
})();
