// LIMIT BREAKER — pouvoirs des formes (et des boss) : nova, foudre, trou noir, météore, échos, supernova, instinct, arrêt du temps, effacement
(function () {
  const T = THREE;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a);

  const P = {
    fx: [], ghosts: new Map(),
    G() { return LB.game; },
    foes(f, radius, center) {
      const c = center || f.pos;
      return this.G().fighters.filter(o => o.alive && o.team !== f.team && o.pos.distanceTo(c) < radius);
    },
    hit(f, t, mult, heavy, knock, stun) {
      if (!f.isPlayer) mult *= 0.45;
      return t.receive(f, { dmg: f.stats.melee * f.dmgMult * mult, kind: 'beam', heavy, knock, stun: stun || 0.5 });
    },
    outward(f, t, force, up = 6) { return V().subVectors(t.pos, f.pos).setY(0).normalize().multiplyScalar(force).setY(up); },
    can(f, id) {
      if (id === 'timestop' && this.G().timeStop) return false;
      if ((id === 'blackhole' || id === 'meteor' || id === 'supernova') && !(f.target && f.target.alive)) { if (f.isPlayer) this.G().toast('Aucune cible'); return false; }
      return true;
    },
    beginPower(f, pose, dur, opts = {}) {
      f.setState('power'); f.powerPose = pose; f.powerDur = dur; f.powerInvuln = !!opts.invuln; f.powerArmor = !!opts.armor; f.powerDamp = opts.damp;
      f.vel.multiplyScalar(0.2);
    },
    banner(f, id) {
      const G = this.G(); const p = LB.POWERS[id];
      if (f.isPlayer) G.showBanner(p.name, 'power'); else G.toast(`${f.name} : ${p.name} !`);
    },

    cast(f, id) {
      const G = this.G(); const c = f.chestV(V()); const col = f.auraColor();
      this.banner(f, id);
      switch (id) {
        case 'kiai': {
          this.beginPower(f, 'kiai', 0.35);
          LB.fx.ring(c, 0xffffff, 0.5, 10, 0.35); LB.fx.sphere(c, col, 0.5, 6, 0.3, 0.5); LB.audio.boom(1); G.shake(0.3);
          this.foes(f, 9).forEach(t => this.hit(f, t, 0.8, true, this.outward(f, t, 26)));
          G.blasts = G.blasts.filter(b => { if (b.owner.team !== f.team && b.pos.distanceTo(c) < 9) { b.mesh.visible = false; LB.fx.explode(b.pos, b.color, 0.8); return false; } return true; });
          break;
        }
        case 'nova': {
          this.beginPower(f, 'kiai', 0.5, { armor: true });
          this.fx.push({ type: 'delay', t: 0, at: 0.2, owner: f, run: () => {
            const cc = f.chestV(V());
            LB.fx.explode(cc, 0xff5a20, 7, LB.world.groundY(cc.x, cc.z)); LB.fx.sphere(cc, 0xffc040, 1, 11, 0.5, 0.7); LB.fx.ring(cc, 0xffc040, 1, 16, 0.5);
            LB.audio.boom(3); G.shake(0.7);
            this.foes(f, 11).forEach(t => { this.hit(f, t, 5, true, this.outward(f, t, 30, 10)); t.burnT = 4; t.burnDps = f.stats.melee * f.dmgMult * 0.5; });
            LB.world.blast(cc, 11, 200);
          } });
          break;
        }
        case 'chain': {
          this.beginPower(f, 'point', 0.45);
          const foes = this.foes(f, 80);
          foes.forEach((t, i) => this.fx.push({ type: 'delay', t: 0, at: 0.12 + i * 0.08, owner: f, run: () => {
            if (!t.alive) return;
            const tc = t.chestV(V());
            this.bolt(V(tc.x + rnd(-3, 3), tc.y + 40, tc.z + rnd(-3, 3)), tc, f.isPlayer ? 0xbfeaff : col);
            this.bolt(f.chestV(V()), tc, f.isPlayer ? 0x6fd0ff : col, 0.6);
            LB.fx.explode(tc, 0x9fe0ff, 2); LB.audio.boom(1.2);
            this.hit(f, t, 4, false, V(), 1.1);
          } }));
          G.flash(0.3);
          break;
        }
        case 'blackhole': {
          this.beginPower(f, 'point', 0.5);
          const tp = f.target.pos.clone(); tp.y += 1.5 * f.target.scale;
          const core = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: 0x000000 }));
          const disk = new T.Mesh(new T.TorusGeometry(2.2, 0.5, 8, 40), new T.MeshBasicMaterial({ color: f.isPlayer ? 0xb060ff : col, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false }));
          disk.rotation.x = 1.3; const g = new T.Group(); g.add(core); g.add(disk); g.position.copy(tp); g.scale.setScalar(0.1); G.scene.add(g);
          this.fx.push({ type: 'bh', t: 0, dur: 2.6, owner: f, pos: tp, mesh: g, disk, color: f.isPlayer ? 0xb060ff : col });
          LB.audio.boom(1.5);
          break;
        }
        case 'meteor': {
          this.beginPower(f, 'flyUp', 2.4, { invuln: true, damp: 0 });
          this.fx.push({ type: 'meteor', t: 0, owner: f, phase: 0, from: f.pos.clone() });
          LB.audio.whoosh();
          break;
        }
        case 'clones': {
          this.beginPower(f, 'kiai', 0.4);
          const foes = this.foes(f, 80); if (!foes.length) break;
          for (let i = 0; i < 3; i++) {
            const g = this.ghost(f, i); const t = foes[i % foes.length];
            g.rig.root.visible = true;
            this.fx.push({ type: 'clone', t: 0, dur: 4.2, owner: f, g, target: t, ang: i * 2.1, hitT: 0.3 + i * 0.07, seq: 0 });
          }
          LB.audio.vanish();
          break;
        }
        case 'supernova': {
          this.beginPower(f, 'raise', 2.0, { invuln: true });
          const sun = new T.Group();
          const core = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: 0xffffff }));
          const glow = new T.Mesh(new T.SphereGeometry(1.35, 24, 16), new T.MeshBasicMaterial({ color: f.isPlayer ? 0xffc040 : col, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
          sun.add(core); sun.add(glow); sun.scale.setScalar(0.2); G.scene.add(sun);
          this.fx.push({ type: 'sun', t: 0, owner: f, mesh: sun, glow, phase: 0, pos: V(), color: f.isPlayer ? 0xffc040 : col });
          LB.audio.transform();
          break;
        }
        case 'instinct': {
          this.beginPower(f, 'godwalkA', 0.3);
          f.instinctT = 6; LB.fx.ring(c, 0xffffff, 0.5, 6, 0.4); LB.fx.sphere(c, 0xdfe9f4, 0.5, 4, 0.3, 0.6); LB.audio.vanish();
          break;
        }
        case 'timestop': {
          this.beginPower(f, 'point', 0.6);
          G.startTimeStop(f, f.isPlayer ? 5 : 2.6);
          if (!f.isPlayer && f.target) { // le boss se replace derrière toi et prépare une rafale figée
            this.fx.push({ type: 'delay', t: 0, at: 0.6, owner: f, run: () => { const t = f.target; t.facing(V()); f.pos.copy(t.pos).add(t.facing(V()).multiplyScalar(-7)); f.pos.y += 1; f.setState('free'); f.volley = 5; f.volleyT = 0; } });
          }
          break;
        }
        case 'erase': {
          this.beginPower(f, 'point', 1.3, { invuln: true });
          this.fx.push({ type: 'delay', t: 0, at: 0.55, owner: f, run: () => {
            LB.audio.snap(); G.whiteout();
            this.fx.push({ type: 'delay', t: 0, at: 0.35, owner: f, run: () => {
              this.foes(f, 200).forEach(t => {
                const dmg = t.boss ? t.maxHp * 0.3 * t.defMult : t.hp * 20 * t.defMult;
                t.receive(f, { dmg: f.isPlayer ? dmg : f.stats.melee * 12, kind: 'beam', heavy: true, knock: this.outward(f, t, 40, 15) });
                LB.fx.explode(t.chestV(V()), 0xffffff, 5);
              });
              LB.audio.boom(4); G.shake(1);
            } });
          } });
          break;
        }
      }
      if (f.isPlayer) G.onPowerUsed(id);
    },

    interrupt(f) {
      this.fx.forEach(e => { if (e.owner === f && (e.type === 'sun' || e.type === 'meteor') && e.phase === 0) e.cancel = true; });
    },

    bolt(a, b, color, w = 1) {
      const pts = []; const n = 10;
      for (let i = 0; i <= n; i++) { const p = V().lerpVectors(a, b, i / n); if (i && i < n) p.add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(1.4 * w)); pts.push(p); }
      const g = new T.BufferGeometry().setFromPoints(pts);
      const l = new T.Line(g, new T.LineBasicMaterial({ color, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false }));
      l.frustumCulled = false; this.G().scene.add(l);
      this.fx.push({ type: 'line', t: 0, dur: 0.35, mesh: l });
      LB.fx.flash(b, color, 3);
    },

    ghost(f, i) {
      const key = f.isPlayer ? 'p' + i : f.name + i;
      let g = this.ghosts.get(key);
      if (!g) {
        const look = f.isPlayer ? this.G().playerLook() : f.def.look;
        const rig = LB.buildCharacter(look);
        const mat = new T.MeshBasicMaterial({ color: f.auraColor(), transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false });
        rig.root.traverse(o => { if (o.isMesh) { o.material = o.material.type === 'ShaderMaterial' ? new T.MeshBasicMaterial({ visible: false }) : mat; } });
        rig.root.scale.setScalar(f.scale); this.G().scene.add(rig.root);
        g = { rig, mat }; this.ghosts.set(key, g);
      }
      g.mat.color.set(f.auraColor());
      return g;
    },

    update(dt) {
      const G = this.G();
      // fin de la posture de pouvoir
      G.fighters.forEach(f => { if (f.state === 'power' && f.st > f.powerDur && !this.fx.some(e => e.owner === f && (e.type === 'meteor' || e.type === 'sun') && !e.done)) f.setState('free'); });
      for (let i = this.fx.length - 1; i >= 0; i--) {
        const e = this.fx[i]; e.t += dt;
        const o = e.owner;
        if (G.timeStop && o && G.timeStop.by !== o && e.type !== 'line') continue; // figé par l'arrêt du temps
        let done = false;
        switch (e.type) {
          case 'delay': if (e.t >= e.at) { if (!o || o.alive) e.run(); done = true; } break;
          case 'line': e.mesh.material.opacity = 1 - e.t / e.dur; if (e.t > e.dur) { G.scene.remove(e.mesh); e.mesh.geometry.dispose(); done = true; } break;
          case 'bh': {
            const s = Math.min(1, e.t * 2) * (1 + e.t * 0.4);
            e.mesh.scale.setScalar(s); e.disk.rotation.z += dt * 6;
            LB.fx.emit({ pos: e.pos.clone().add(V(rnd(-8, 8), rnd(-4, 4), rnd(-8, 8))), vel: V(), color: e.color, count: 3, size: [0.3, 0.7], life: [0.3, 0.5] });
            G.shake(0.06);
            this.foes(o, 16, e.pos).forEach(t => {
              const d = V().subVectors(e.pos, t.chestV(V())); const l = d.length();
              t.vel.addScaledVector(d.normalize(), 40 * dt); if (t.state !== 'tumble' && t.state !== 'ko') { t.setState('hitstun'); t.stunT = 0.3; }
              if (Math.random() < dt * 4) this.hit(o, t, 0.5, false, null, 0.3);
            });
            if (e.t > e.dur) {
              LB.fx.explode(e.pos, e.color, 9, LB.world.groundY(e.pos.x, e.pos.z)); LB.fx.sphere(e.pos, 0x000000, 1, 6, 0.3, 0.6);
              LB.audio.boom(4); G.shake(1); G.flash(0.4);
              this.foes(o, 14, e.pos).forEach(t => this.hit(o, t, 8, true, V().subVectors(t.pos, e.pos).normalize().multiplyScalar(32).setY(10)));
              LB.world.blast(e.pos, 14, 300);
              G.scene.remove(e.mesh); done = true;
            }
            break;
          }
          case 'meteor': {
            const t = o.target;
            if (e.cancel || !o.alive) { done = true; break; }
            if (e.phase === 0) {
              o.powerPose = 'flyUp';
              const goal = t && t.alive ? t.pos.clone().add(V(0, 20, 0)) : o.pos.clone().add(V(0, 20, 0));
              o.vel.copy(goal.sub(o.pos)).multiplyScalar(4);
              LB.fx.emit({ pos: o.chestV(V()), color: o.auraColor(), count: 3, size: [0.5, 1.2], life: [0.2, 0.4] });
              if (e.t > 0.55) { e.phase = 1; e.t = 0; LB.audio.whoosh(); }
            } else {
              o.powerPose = 'slam';
              const goal = t && t.alive ? t.pos.clone() : o.pos.clone().setY(LB.world.groundY(o.pos.x, o.pos.z));
              o.vel.copy(goal.sub(o.pos).normalize().multiplyScalar(75));
              LB.fx.emit({ pos: o.chestV(V()), color: o.auraColor(), count: 5, speed: 2, size: [0.8, 1.8], life: [0.2, 0.4] });
              const gy = LB.world.groundY(o.pos.x, o.pos.z);
              const close = t && t.alive && o.pos.distanceTo(t.pos) < 2.5 * Math.max(1, t.scale);
              if (o.pos.y <= gy + 0.2 || close || e.t > 1.2) {
                const cc = V(o.pos.x, gy, o.pos.z);
                LB.fx.explode(cc.clone().setY(gy + 1), o.auraColor(), 8, gy); LB.fx.crater(cc.x, gy, cc.z, 10); LB.fx.rocks(cc.clone().setY(gy + 0.3), LB.world.rockColor, 16, 26);
                LB.fx.ring(cc.clone().setY(gy + 0.3), 0xffffff, 1, 22, 0.6, { ground: true });
                LB.audio.boom(4); G.shake(1.1); G.hitstop(0.12);
                this.foes(o, 15, cc.clone().setY(o.pos.y)).forEach(t2 => this.hit(o, t2, 9, true, this.outward(o, t2, 22, 22)));
                LB.world.blast(cc, 15, 400);
                o.vel.set(0, 6, 0); o.setState('free'); done = true; e.done = true;
              }
            }
            break;
          }
          case 'clone': {
            const g = e.g, t = e.target, R = g.rig;
            if (!t.alive || e.t > e.dur || !o.alive) {
              g.mat.opacity = Math.max(0, g.mat.opacity - dt * 3);
              if (g.mat.opacity <= 0 || !o.alive) { R.root.visible = false; g.mat.opacity = 0.45; done = true; }
              break;
            }
            e.ang += dt * 1.4;
            const tp = t.pos; const want = V(tp.x + Math.cos(e.ang) * 1.7 * t.scale, tp.y + 0.1, tp.z + Math.sin(e.ang) * 1.7 * t.scale);
            R.root.position.lerp(want, Math.min(1, dt * 12));
            R.root.rotation.y = Math.atan2(tp.x - R.root.position.x, tp.z - R.root.position.z);
            e.hitT -= dt;
            const seq = [LB.POSES.jabR, LB.POSES.jabL, LB.POSES.kick, LB.POSES.upper];
            LB.applyPose(R, seq[e.seq % 4], 30, dt); LB.updateHair(R, G.time, 0.6);
            if (e.hitT <= 0) {
              e.hitT = 0.24; e.seq++;
              this.hit(o, t, 0.75, e.seq % 6 === 0, e.seq % 6 === 0 ? this.outward(o, t, 14, 6) : null, 0.35);
              LB.fx.emit({ pos: t.chestV(V()), color: o.auraColor(), count: 5, speed: 6, size: [0.3, 0.7], life: [0.1, 0.25] });
            }
            break;
          }
          case 'sun': {
            if (e.cancel || !o.alive) { G.scene.remove(e.mesh); done = true; break; }
            if (e.phase === 0) {
              o.root.updateMatrixWorld(); e.pos.copy(o.chestV(V())).add(V(0, 2.2 * o.scale + e.t * 2.2, 0));
              const s = 0.3 + e.t * 3.2; e.mesh.scale.setScalar(s); e.mesh.position.copy(e.pos);
              LB.fx.emit({ pos: e.pos.clone().add(V(rnd(-12, 12), rnd(-8, 8), rnd(-12, 12))), vel: V(), color: e.color, count: 4, size: [0.3, 0.8], life: [0.2, 0.4] });
              e.glow.scale.setScalar(1.35 + Math.sin(e.t * 30) * 0.08); G.shake(0.08 + e.t * 0.06);
              LB.fx.flash(e.pos, e.color, 2 + e.t * 2);
              if (e.t > 1.4) {
                e.phase = 1; e.t = 0; o.powerPose = 'throwF'; e.r = s;
                const t = o.target; e.dir = t && t.alive ? V().subVectors(t.chestV(V()), e.pos).normalize() : o.facing(V());
                LB.audio.whoosh();
              }
            } else {
              e.pos.addScaledVector(e.dir, 34 * dt); e.mesh.position.copy(e.pos);
              LB.fx.emit({ pos: e.pos, color: e.color, count: 6, speed: 4, size: [1.5, 3], life: [0.2, 0.4] });
              const gy = LB.world.groundY(e.pos.x, e.pos.z);
              const hitF = this.foes(o, e.r + 1.5, e.pos).length > 0;
              if (hitF || e.pos.y - e.r * 0.5 < gy || e.t > 3) {
                LB.fx.explode(e.pos, e.color, 14, gy); LB.fx.sphere(e.pos, 0xffffff, 2, 22, 0.7, 0.9); LB.fx.crater(e.pos.x, gy, e.pos.z, 14);
                LB.fx.ring(V(e.pos.x, gy + 0.4, e.pos.z), e.color, 2, 36, 0.8, { ground: true });
                LB.audio.boom(5); G.shake(1.3); G.flash(0.9); G.hitstop(0.15);
                this.foes(o, 18, e.pos).forEach(t => this.hit(o, t, 22, true, V().subVectors(t.pos, e.pos).normalize().multiplyScalar(40).setY(14)));
                LB.world.blast(e.pos, 20, 999);
                G.scene.remove(e.mesh); done = true; e.done = true;
                if (o.state === 'power') o.setState('free');
              }
            }
            break;
          }
        }
        if (done) this.fx.splice(i, 1);
      }
    },
    clear() {
      this.fx.forEach(e => { if (e.mesh) this.G().scene.remove(e.mesh); });
      this.fx = [];
      this.ghosts.forEach(g => this.G().scene.remove(g.rig.root)); this.ghosts.clear();
    },
  };
  LB.powers = P;
})();
