// LIMIT BREAKER 2.0 — techniques des nouvelles formes, attaques ultimes, projection, sceau, nettoyage mémoire
(function () {
  const T = THREE;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const P = LB.powers;

  // Libère la mémoire GPU d'un objet temporaire (fuites corrigées)
  LB.disposeObj = function (o) {
    if (!o) return;
    o.traverse(m => {
      if (m.geometry && !m.geometry.userData.keep) m.geometry.dispose();
      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach(mt => { if (!mt.userData || !mt.userData.keep) mt.dispose(); });
    });
  };
  const removeMesh = (mesh) => { if (!mesh) return; LB.game.scene.remove(mesh); LB.disposeObj(mesh); };

  // les dégâts des techniques sont multipliés pendant une attaque ultime
  const baseHit = P.hit;
  P.hit = function (f, t, mult, heavy, knock, stun) {
    if (f.boost) mult *= f.boost;
    if (!f.isPlayer) mult *= 1;
    const ok = t.receive(f, { dmg: f.stats.melee * f.dmgMult * mult * (f.isPlayer ? 1 : 0.45), kind: 'beam', heavy, knock, stun: stun || 0.5, shieldBreak: !!f.ultMode });
    return ok;
  };
  const baseBanner = P.banner;
  P.banner = function (f, id) { if (f.ultMode) return; baseBanner.call(this, f, id); };

  // les effets temporaires se nettoient correctement
  const baseUpdate = P.update;
  P.update = function (dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const e = this.fx[i]; const h = this.custom[e.type]; if (!h) continue;
      if (LB.game.timeStop && e.owner && LB.game.timeStop.by !== e.owner) continue;
      e.t += dt;
      if (h.call(this, e, dt)) { if (e.mesh) removeMesh(e.mesh); this.fx.splice(i, 1); }
    }
    const before = this.fx.slice();
    baseUpdate.call(this, dt);
    before.forEach(e => { if (!this.fx.includes(e) && e.mesh && !this.custom[e.type]) LB.disposeObj(e.mesh); });
  };
  const baseClear = P.clear;
  P.clear = function () { this.fx.forEach(e => { if (e.mesh) LB.disposeObj(e.mesh); }); baseClear.call(this); };

  const glowMat = (color, op = 0.6) => new T.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  function pillar(x, z, color, r, h) {
    const gy = LB.world.groundY(x, z);
    const g = new T.CylinderGeometry(r, r * 1.3, h, 10, 1, true); g.translate(0, h / 2, 0);
    const m = new T.Mesh(g, glowMat(color, 0.8)); m.position.set(x, gy, z); m.scale.set(1, 0.05, 1); LB.game.scene.add(m);
    P.fx.push({ type: 'pillar2', t: 0, dur: 0.6, mesh: m });
    return m;
  }

  P.custom = {
    pillar2(e) { const k = e.t / e.dur; e.mesh.scale.set(Math.max(0.05, 1 - k * 0.8), Math.min(1, k * 6), Math.max(0.05, 1 - k * 0.8)); e.mesh.material.opacity = 0.8 * (1 - k); return k >= 1; },
    slash(e) { const k = e.t / e.dur; e.mesh.scale.set(1 + k * 0.6, 1, 1); e.mesh.material.opacity = 1 - k; return k >= 1; },
    portal(e) { const k = e.t / e.dur; e.mesh.rotation.z += 0.2; e.mesh.scale.setScalar(k < 0.2 ? k * 5 : k > 0.8 ? (1 - k) * 5 : 1); return k >= 1; },
    crack(e) { const k = e.t / e.dur; e.mesh.material.opacity = k < 0.6 ? 0.4 + Math.sin(e.t * 40) * 0.3 : 0.9 * (1 - k); return k >= 1; },
    grab(e, dt) {
      const o = e.owner, t = e.target;
      if (!o.alive || !t.alive) { if (o.state === 'power') o.setState('free'); return true; }
      if (e.t < 0.5) {
        o.yaw += dt * 16; o.facing(V()).multiplyScalar(1.3 * Math.max(1, t.scale * 0.7));
        t.pos.copy(o.pos).add(o.facing(V()).multiplyScalar(1.3 * Math.max(1, t.scale * 0.7))); t.pos.y = o.pos.y + 0.4; t.vel.set(0, 0, 0); t.setState('hitstun'); t.stunT = 0.6;
        if (Math.random() < 0.6) LB.fx.emit({ pos: t.chestV(V()), color: o.auraColor(), count: 2, speed: 3, size: [0.4, 0.8], life: [0.15, 0.3] });
        return false;
      }
      const air = o.pos.y - LB.world.groundY(o.pos.x, o.pos.z) > 3;
      const knock = o.facing(V()).multiplyScalar(36); knock.y = air ? -40 : 14;
      this.hit(o, t, 3.5 * (LB.sk && LB.sk('c3') ? 2 : 1), true, knock); LB.audio.boom(1.5); LB.game.shake(0.6); LB.game.hitstop(0.1);
      LB.game.popText(t.chestV(V()), 'PROJECTION !', '#ffd040', 1.2); LB.game.achieve('grab');
      o.setState('free'); return true;
    },
  };

  // ---------- nouvelles techniques ----------
  const casts = {
    seal(f) {
      this.beginPower(f, 'point', 0.4);
      this.foes(f, 90).forEach(t => {
        if (t.isPlayer && t.F.primal) { LB.game.popText(t.chestV(V()), 'SCEAU RÉSISTÉ', '#40e0c0'); return; }
        t.sealT = 5; LB.fx.ring(t.chestV(V()), 0xb0b8ff, 2.5, 0.6, 0.5); LB.fx.ring(t.chestV(V()), 0xffffff, 0.5, 3, 0.5);
        if (t.isPlayer) LB.game.showBanner('TECHNIQUES SCELLÉES (5 s)', 'boss');
      });
      LB.audio.timeStop(false);
    },
    ultbeam(f) {
      const t = f.target; const dir = t && t.alive ? t.chestV(V()).sub(f.chestV(V())).normalize() : f.facing(V());
      f.setState('beamFire'); LB.game.fireBeam(f, dir, 1);
      const b = f.beam; if (b) { b.w *= 3.2; b.dmg *= 5 * (f.boost || 1) / Math.max(1, f.boost || 1); b.dur = 2.2; b.ult = true; }
    },
    hellfire(f) {
      this.beginPower(f, 'kiai', 0.9, { armor: true });
      [7, 12].forEach((R, ring) => {
        for (let k = 0; k < 10; k++) this.fx.push({ type: 'delay', t: 0, at: 0.1 + ring * 0.35 + k * 0.025, owner: f, run: () => {
          const a = k / 10 * Math.PI * 2 + ring * 0.3, x = f.pos.x + Math.cos(a) * R, z = f.pos.z + Math.sin(a) * R;
          pillar(x, z, k % 2 ? 0xff1a1a : 0x400000, 1.4, 16 * (f.boost || 1));
          LB.fx.emit({ pos: V(x, LB.world.groundY(x, z) + 1, z), color: 0xff2010, count: 6, up: 10, size: [0.8, 1.6], life: [0.4, 0.7], spread: 1 });
          this.foes(f, 3.5, V(x, f.pos.y, z)).forEach(t => { this.hit(f, t, 3, true, this.outward(f, t, 16, 14)); t.burnT = 4; t.burnDps = f.stats.melee * f.dmgMult * 0.6; });
          if (k === 0) { LB.audio.boom(2); LB.game.shake(0.6); }
          LB.world.blast(V(x, LB.world.groundY(x, z) + 1, z), 3, 150);
        } });
      });
      LB.world.skyFlash(0x400000, 2);
    },
    rend(f) {
      const t = f.target; if (!t || !t.alive) return;
      this.beginPower(f, 'jabR', 0.75, { invuln: true });
      f.blinkTo(t);
      [0, 0.18].forEach((at, k) => this.fx.push({ type: 'delay', t: 0, at: 0.05 + at, owner: f, run: () => {
        if (!t.alive) return;
        f.powerPose = k ? 'jabL' : 'jabR';
        const m = new T.Mesh(new T.PlaneGeometry(4.5 * t.scale, 0.25), glowMat(0xff2020, 1)); m.position.copy(t.chestV(V())); m.quaternion.copy(LB.camera.quaternion); m.rotateZ(k ? 0.8 : -0.8);
        LB.game.scene.add(m); this.fx.push({ type: 'slash', t: 0, dur: 0.35, mesh: m });
        this.hit(f, t, 4, k === 1, k ? this.outward(f, t, 24, 8) : null, 0.6); t.burnT = 3; t.burnDps = f.stats.melee * f.dmgMult * 0.5;
        LB.audio.hit(true, 0.8);
      } }));
    },
    rift(f) {
      const t = f.target; if (!t || !t.alive) return;
      this.beginPower(f, 'point', 0.5);
      const m = new T.Mesh(new T.TorusGeometry(2.2 * t.scale, 0.3, 8, 36), glowMat(0x7ff0ff, 0.9)); m.position.copy(t.chestV(V())); m.quaternion.copy(LB.camera.quaternion);
      LB.game.scene.add(m); this.fx.push({ type: 'portal', t: 0, dur: 0.6, mesh: m });
      this.fx.push({ type: 'delay', t: 0, at: 0.3, owner: f, run: () => {
        if (!t.alive) return;
        t.root.visible = false; t.pos.y += 24; t.vel.set(0, 0, 0); t.setState('hitstun'); t.stunT = 1;
        this.fx.push({ type: 'delay', t: 0, at: 0.5, owner: f, run: () => {
          t.root.visible = !t.dead; LB.fx.ring(t.chestV(V()), 0xbff8ff, 3, 0.5, 0.3);
          this.hit(f, t, 6, true, V(0, -55, 0)); LB.audio.vanish();
        } });
      } });
    },
    starfall(f) {
      this.beginPower(f, 'raise', 0.8);
      const foes = this.foes(f, 90); if (!foes.length) return;
      const n = Math.round(24 * Math.min(2, f.boost || 1));
      for (let k = 0; k < n; k++) this.fx.push({ type: 'delay', t: 0, at: 0.2 + k * 0.05, owner: f, run: () => {
        const t = foes[k % foes.length]; if (!t.alive) return;
        const p = t.pos.clone().add(V(rnd(-4, 4), 30, rnd(-4, 4)));
        const b = LB.game.spawnBlast(f, p, V(rnd(-3, 3), -95, rnd(-3, 3)), f.stats.melee * f.dmgMult * 2 * (f.boost || 1) * (f.isPlayer ? 1 : 0.45), 0xbff8ff, 0.35, 1.8);
        b.target = null; b.mesh.scale.set(0.3, 0.3, 2.4); b.mesh.lookAt(p.clone().add(b.vel));
      } });
    },
    overload(f) {
      this.beginPower(f, 'kiai', 1.0, { invuln: true });
      [0, 0.35, 0.7].forEach((at, k) => this.fx.push({ type: 'delay', t: 0, at, owner: f, run: () => {
        const c = f.chestV(V()), cols = [0xff3030, 0x30a0ff, 0xffffff], R = (9 + k * 3) * Math.sqrt(f.boost || 1);
        LB.fx.explode(c, cols[k], R * 0.6, LB.world.groundY(c.x, c.z)); LB.fx.sphere(c, cols[k], 1, R, 0.4, 0.7); LB.fx.ring(c, cols[(k + 1) % 3], 1, R * 1.4, 0.4);
        LB.audio.boom(3); LB.game.shake(0.8); LB.game.flash(0.3);
        this.foes(f, R, c).forEach(t => this.hit(f, t, 4, true, this.outward(f, t, 28, 12)));
        LB.world.blast(c, R, 400);
      } }));
    },
    fracture(f) {
      this.beginPower(f, 'slam', 0.6, { armor: true });
      const foes = this.foes(f, 60); const dirs = foes.length ? foes.slice(0, 5).map(t => V().subVectors(t.pos, f.pos).setY(0).normalize()) : [];
      while (dirs.length < 5) { const a = Math.random() * Math.PI * 2; dirs.push(V(Math.cos(a), 0, Math.sin(a))); }
      dirs.forEach((d, i) => {
        const len = 26, mid = f.pos.clone().addScaledVector(d, len / 2); const gy = LB.world.groundY(mid.x, mid.z);
        const m = new T.Mesh(new T.PlaneGeometry(0.5, len), glowMat(0xffffff, 0.7)); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(d.x, d.z) + Math.PI; m.position.set(mid.x, gy + 0.1, mid.z);
        LB.game.scene.add(m); this.fx.push({ type: 'crack', t: 0, dur: 0.9, mesh: m });
        this.fx.push({ type: 'delay', t: 0, at: 0.5, owner: f, run: () => {
          for (let s = 3; s <= len; s += 4) { const p = f.pos.clone().addScaledVector(d, s); p.y = LB.world.groundY(p.x, p.z) + 0.5; LB.fx.explode(p, i % 2 ? 0xffffff : 0xff40ff, 2.2, p.y - 0.5); LB.world.blast(p, 3, 150); }
          this.foes(f, len + 2).forEach(t => { const rel = V().subVectors(t.pos, f.pos).setY(0); const along = rel.dot(d); if (along > 0 && along < len && rel.addScaledVector(d, -along).length() < 3) this.hit(f, t, 5, true, V(0, 18, 0)); });
          if (i === 0) { LB.audio.boom(3); LB.game.shake(0.8); }
        } });
      });
    },
    genesis(f) {
      this.beginPower(f, 'slam', 0.7, { armor: true });
      this.foes(f, 45).forEach((t, i) => {
        for (let k = 0; k < 4; k++) {
          const a = k / 4 * Math.PI * 2, x = t.pos.x + Math.cos(a) * 2.2 * t.scale, z = t.pos.z + Math.sin(a) * 2.2 * t.scale, gy = LB.world.groundY(x, z);
          const g = new T.ConeGeometry(0.9, 7 * t.scale, 6); g.translate(0, 3.5 * t.scale, 0);
          const m = new T.Mesh(g, LB.toon(0x8a6a40)); m.position.set(x, gy - 7, z); m.rotation.z = Math.cos(a) * 0.3; m.rotation.x = Math.sin(a) * 0.3; LB.game.scene.add(m);
          this.fx.push({ type: 'rise', t: 0, mesh: m, y0: gy - 7, y1: gy, owner: f });
        }
        t.setState('hitstun'); t.stunT = 1.4; t.vel.set(0, 0, 0);
        this.fx.push({ type: 'delay', t: 0, at: 0.9 + i * 0.05, owner: f, run: () => {
          if (!t.alive) return; const c = t.chestV(V());
          LB.fx.explode(c, 0x40e0c0, 4, LB.world.groundY(c.x, c.z)); LB.fx.rocks(c.clone(), 0x8a6a40, 10, 20); LB.audio.boom(2);
          this.hit(f, t, 6, true, V(0, 24, 0));
        } });
      });
      LB.audio.rumble();
    },
    unmake(f) {
      this.beginPower(f, 'raise', 1.4, { invuln: true });
      const foes = this.foes(f, 55);
      foes.forEach(t => { t.setState('hitstun'); t.stunT = 1.6; this.fx.push({ type: 'lift', t: 0, owner: f, target: t, y0: t.pos.y }); });
      this.fx.push({ type: 'delay', t: 0, at: 1.0, owner: f, run: () => {
        f.powerPose = 'slam';
        foes.forEach(t => { if (t.alive) this.hit(f, t, 7, true, V(0, -60, 0)); });
        LB.audio.boom(4); LB.game.shake(1); LB.game.flash(0.4);
      } });
      LB.world.skyFlash(0x40e0c0, 2.5);
    },
    convergence(f) {
      const t = f.target; const dir = t && t.alive ? t.chestV(V()).sub(f.chestV(V())).normalize() : f.facing(V());
      f.setState('beamFire'); LB.game.fireBeam(f, dir, 1);
      const b = f.beam; if (b) { b.w *= 2.4; b.dmg *= 3; b.dur = 2; b.prism = true; b.ult = !!f.ultMode; }
      LB.world.skyFlash(0xffffff, 2);
    },
    infinity(f) {
      this.beginPower(f, 'kiai', 0.3);
      const pool = []; for (let i = 1; i <= 9; i++) { pool.push(LB.FORMS[i].power, LB.FORMS[i].tech); }
      const pick = pool.filter(id => !['timestop', 'instinct', 'haste', 'erase'].includes(id)).sort(() => Math.random() - 0.5).slice(0, 4);
      pick.forEach((id, k) => this.fx.push({ type: 'delay', t: 0, at: 0.35 + k * 0.75, owner: f, run: () => { if (f.state === 'power') f.setState('free'); if (f.alive) { LB.game.toast('INFINI : ' + LB.POWERS[id].name); P.cast(f, id); } } }));
    },
  };
  // pilier montant et lévitation forcée
  P.custom.rise = function (e) { const k = Math.min(1, e.t / 0.25); e.mesh.position.y = e.y0 + (e.y1 - e.y0) * k; if (e.t > 1.1) { LB.fx.rocks(e.mesh.position.clone().add(V(0, 2, 0)), 0x8a6a40, 3, 10); return true; } return false; };
  P.custom.lift = function (e, dt) { const t = e.target; if (!t.alive) return true; if (e.t < 1.0) { t.pos.y += (e.y0 + 12 - t.pos.y) * Math.min(1, dt * 4); t.vel.set(0, 0, 0); t.setState('hitstun'); t.stunT = 0.5; if (Math.random() < 0.3) LB.fx.emit({ pos: t.chestV(V()), color: 0x40e0c0, count: 2, size: [0.4, 0.8], life: [0.2, 0.4] }); return false; } return true; };

  const baseCast = P.cast;
  P.cast = function (f, id) {
    if (casts[id]) { this.banner(f, id); casts[id].call(this, f); if (f.isPlayer) LB.game.onPowerUsed(id); return; }
    baseCast.call(this, f, id);
  };
  const baseCan = P.can;
  P.can = function (f, id) {
    if (['rend', 'rift'].includes(id) && !(f.target && f.target.alive)) { if (f.isPlayer) LB.game.toast('Aucune cible'); return false; }
    return baseCan.call(this, f, id);
  };

  // ---------- nouveaux coups finaux ----------
  const baseFin = P.finisher;
  P.finisher = function (f, t, kind) {
    const G = LB.game, tc = t.chestV(V());
    const near = (r) => this.foes(f, r, t.pos).filter(o => o !== t);
    switch (kind) {
      case 'rend': {
        const m = new T.Mesh(new T.PlaneGeometry(4 * t.scale, 0.22), glowMat(0xff2020, 1)); m.position.copy(tc); m.quaternion.copy(LB.camera.quaternion); m.rotateZ(0.8);
        G.scene.add(m); this.fx.push({ type: 'slash', t: 0, dur: 0.3, mesh: m });
        this.extra(f, t, 2.2, '#ff4040'); near(6).forEach(o => this.hit(f, o, 2, true, this.outward(f, o, 18, 8))); return;
      }
      case 'rift': LB.fx.ring(tc, 0x7ff0ff, 3, 0.5, 0.3); this.extra(f, t, 2, '#bff8ff'); t.vel.y = -30; return;
      case 'surge': {
        LB.fx.explode(tc, 0xff40ff, 3); let prev = t;
        near(12).slice(0, 4).forEach((o, i) => this.fx.push({ type: 'delay', t: 0, at: 0.08 * (i + 1), owner: f, run: () => { this.bolt(prev.chestV(V()), o.chestV(V()), 0xff40ff, 0.6); LB.fx.explode(o.chestV(V()), 0x40ffff, 2.5); this.hit(f, o, 2.5, true, this.outward(f, o, 16, 8)); prev = o; } }));
        this.extra(f, t, 2, '#ff80ff'); return;
      }
      case 'genesis':
        for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; LB.fx.rocks(V(t.pos.x + Math.cos(a) * 2, LB.world.groundY(t.pos.x, t.pos.z) + 0.3, t.pos.z + Math.sin(a) * 2), 0x8a6a40, 4, 14); }
        LB.fx.explode(tc, 0x40e0c0, 3); this.extra(f, t, 2.5, '#40e0c0'); near(7).forEach(o => this.hit(f, o, 2.5, true, V(0, 22, 0))); return;
      case 'prism': return baseFin.call(this, f, t, ['flame', 'thunder', 'void', 'sun'][Math.floor(Math.random() * 4)]);
    }
    return baseFin.call(this, f, t, kind);
  };

  // ---------- Attaques ultimes ----------
  P.castUltimate = function (f) {
    const U = LB.ULTS[f.F.id]; const seq = U.seq;
    f.ultMode = true; f.boost = LB.sk && LB.sk('e6') ? 4 : 3;
    seq.forEach((id, k) => this.fx.push({ type: 'delay', t: 0, at: k * 0.95, owner: f, run: () => {
      if (!f.alive) return;
      if (f.state === 'power' || f.state === 'beamFire') { if (f.beam) LB.game.endBeam(f.beam); f.setState('free'); }
      if (!LB.POWERS[id]) LB.POWERS[id] = { name: id, cost: 0, cd: 0 };
      if (this.can(f, id)) this.cast(f, id);
    } }));
    this.fx.push({ type: 'delay', t: 0, at: seq.length * 0.95 + 2.5, owner: f, run: () => { f.ultMode = false; f.boost = 1; } });
  };
  LB.POWERS.ultbeam = { name: 'Rayon Limite', short: 'LIMITE', cost: 0, cd: 0, desc: '' };
})();
