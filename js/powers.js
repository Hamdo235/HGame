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
      if (['blackhole', 'meteor', 'supernova', 'phoenix', 'flashstep', 'thousand', 'solarray'].includes(id) && !(f.target && f.target.alive)) { if (f.isPlayer) this.G().toast('Aucune cible'); return false; }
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
        // ----- techniques secondaires -----
        case 'barrage': {
          this.beginPower(f, 'blastR', 1.05);
          for (let k = 0; k < 10; k++) this.fx.push({ type: 'delay', t: 0, at: k * 0.1, owner: f, run: () => {
            f.powerPose = k % 2 ? 'blastL' : 'blastR';
            const t = f.target; const from = f.chestV(V()).add(f.facing(V()).multiplyScalar(0.8));
            const d = t && t.alive ? t.chestV(V()).sub(from).normalize() : f.facing(V());
            d.add(V(rnd(-0.08, 0.08), rnd(-0.08, 0.08), rnd(-0.08, 0.08))).normalize();
            G.spawnBlast(f, from, d.multiplyScalar(70), f.stats.blast * f.dmgMult * 1.3 * (f.isPlayer ? 1 : 0.45), f.auraColor(), 0.45, 1.4);
            LB.audio.blast();
          } });
          break;
        }
        case 'phoenix': {
          this.beginPower(f, 'flyFast', 1.2, { invuln: true, damp: 0 });
          this.fx.push({ type: 'phoenix', t: 0, owner: f }); LB.audio.whoosh();
          break;
        }
        case 'flashstep': {
          this.beginPower(f, 'jabR', 0.85, { invuln: true });
          for (let k = 0; k < 5; k++) this.fx.push({ type: 'delay', t: 0, at: k * 0.14, owner: f, run: () => {
            const t = f.target; if (!t || !t.alive) return;
            const a = k * 1.256 + t.yaw, R = 1.8 * Math.max(1, t.scale);
            const old = f.chestV(V());
            f.pos.set(t.pos.x + Math.sin(a) * R, t.pos.y + 0.1, t.pos.z + Math.cos(a) * R); f.vel.set(0, 0, 0);
            f.yaw = Math.atan2(t.pos.x - f.pos.x, t.pos.z - f.pos.z); f.powerPose = ['jabR', 'jabL', 'kick', 'jabR', 'upper'][k];
            this.bolt(old, f.chestV(V()), f.auraColor(), 0.5);
            const last = k === 4;
            this.hit(f, t, last ? 3.5 : 1.6, last, last ? this.outward(f, t, 30, 10) : null, 0.5);
            LB.audio.vanish();
          } });
          break;
        }
        case 'voidblade': {
          this.beginPower(f, 'blastR', 0.4);
          const g = new T.Group();
          const arc = new T.Mesh(new T.TorusGeometry(1.8, 0.22, 6, 28, Math.PI), new T.MeshBasicMaterial({ color: 0x1a0030 }));
          const glow = new T.Mesh(new T.TorusGeometry(1.8, 0.45, 6, 28, Math.PI), new T.MeshBasicMaterial({ color: f.isPlayer ? 0xb060ff : col, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false }));
          arc.rotation.z = glow.rotation.z = -Math.PI / 2; g.add(arc); g.add(glow);
          const pos = f.chestV(V()); const t = f.target;
          const dir = t && t.alive ? t.chestV(V()).sub(pos).normalize() : f.facing(V());
          g.position.copy(pos); g.lookAt(pos.clone().add(dir)); G.scene.add(g);
          this.fx.push({ type: 'blade', t: 0, owner: f, mesh: g, pos, dir, hitSet: new Set(), color: f.isPlayer ? 0xb060ff : col });
          LB.audio.whoosh();
          break;
        }
        case 'quake': {
          this.beginPower(f, 'slam', 0.9, { armor: true });
          if (!f.grounded) f.vel.set(0, -50, 0);
          [0, 0.25, 0.5].forEach((at, k) => this.fx.push({ type: 'delay', t: 0, at: at + 0.15, owner: f, run: () => {
            const gy = LB.world.groundY(f.pos.x, f.pos.z), r = 6 + k * 5, c = V(f.pos.x, gy + 0.3, f.pos.z);
            LB.fx.ring(c, f.auraColor(), r * 0.3, r, 0.35, { ground: true }); LB.fx.ring(c, 0xffffff, r * 0.2, r * 0.9, 0.3, { ground: true });
            LB.fx.rocks(c.clone(), LB.world.rockColor, 8, 14 + k * 4); LB.fx.emit({ dust: true, pos: c, color: LB.world.dustColor, count: 20, speed: r, up: 2, size: [1.2, 2.4], size1: 4, life: [0.5, 1], drag: 2, alpha: 0.6, spread: r * 0.5 });
            if (!k) LB.fx.crater(c.x, gy, c.z, 6);
            LB.audio.rumble(); G.shake(0.7);
            this.foes(f, r + 1.5).forEach(t => { const d = t.pos.distanceTo(f.pos); if (d > r - 6 && t.pos.y - LB.world.groundY(t.pos.x, t.pos.z) < 6) this.hit(f, t, 4, true, this.outward(f, t, 8, 20)); });
            LB.world.blast(c, r, 120);
          } }));
          break;
        }
        case 'souls': {
          this.beginPower(f, 'raise', 0.7);
          const foes = this.foes(f, 90);
          for (let k = 0; k < 8; k++) this.fx.push({ type: 'delay', t: 0, at: k * 0.07, owner: f, run: () => {
            const from = f.chestV(V()).add(V(rnd(-2, 2), 2 + rnd(0, 2), rnd(-2, 2)));
            const b = G.spawnBlast(f, from, V(rnd(-8, 8), 20, rnd(-8, 8)), f.stats.melee * f.dmgMult * 2.5 * (f.isPlayer ? 1 : 0.45), f.isPlayer ? 0x60fff0 : col, 0.5, 1.8);
            b.homing = 6; b.seekSpeed = 65; b.life = 3; if (foes.length) b.target = foes[k % foes.length];
          } });
          LB.audio.vanish();
          break;
        }
        case 'solarray': {
          this.beginPower(f, 'raise', 0.7);
          const t = f.target; const p0 = (t && t.alive ? t.pos : f.pos).clone();
          const g = new T.Group();
          const cg = new T.CylinderGeometry(1, 1, 80, 20, 1, true); cg.translate(0, 40, 0);
          const core = new T.Mesh(cg, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
          const glow = new T.Mesh(cg, new T.MeshBasicMaterial({ color: f.isPlayer ? 0xffc040 : col, transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
          g.add(core); g.add(glow); g.position.set(p0.x, LB.world.groundY(p0.x, p0.z), p0.z); g.scale.set(0.1, 1, 0.1); G.scene.add(g);
          this.fx.push({ type: 'solar', t: 0, owner: f, mesh: g, core, glow, tickT: 0, target: t, color: f.isPlayer ? 0xffc040 : col });
          LB.audio.beamStart && (this._solarSnd = LB.audio.beamStart());
          break;
        }
        case 'thousand': {
          const t = f.target; if (!t || !t.alive) break;
          this.beginPower(f, 'jabR', 1.8, { invuln: true, damp: 20 });
          t.facing(V()); f.pos.copy(t.pos).add(t.facing(V()).multiplyScalar(1.5 * Math.max(1, t.scale))); f.vel.set(0, 0, 0);
          this.fx.push({ type: 'flurry', t: 0, owner: f, target: t, hitT: 0, n: 0 });
          LB.audio.vanish();
          break;
        }
        case 'haste': {
          this.beginPower(f, 'kiai', 0.3);
          f.hasteT = 6; LB.fx.ring(c, 0xffd040, 0.5, 7, 0.4); LB.fx.ring(c, 0xffffff, 0.3, 5, 0.3); LB.audio.timeStop(false);
          break;
        }
        case 'judgment': {
          this.beginPower(f, 'raise', 1.6, { invuln: true });
          this.foes(f, 120).forEach((t, i) => {
            for (let k = 0; k < 3; k++) this.fx.push({ type: 'delay', t: 0, at: 0.3 + i * 0.08 + k * 0.3, owner: f, run: () => {
              if (!t.alive) return;
              const x = t.pos.x + rnd(-1, 1), z = t.pos.z + rnd(-1, 1), gy = LB.world.groundY(x, z);
              const cg = new T.CylinderGeometry(1.6, 1.6, 70, 16, 1, true); cg.translate(0, 35, 0);
              const m = new T.Mesh(cg, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
              m.position.set(x, gy, z); G.scene.add(m);
              this.fx.push({ type: 'pillar', t: 0, dur: 0.5, mesh: m });
              LB.fx.explode(V(x, gy + 1, z), 0xffffff, 3, gy); LB.audio.boom(1.5); G.shake(0.4);
              this.foes(f, 3.5, V(x, t.pos.y, z)).forEach(o2 => this.hit(f, o2, 6, true, this.outward(f, o2, 10, 18)));
            } });
          });
          break;
        }
      }
      if (f.isPlayer) G.onPowerUsed(id);
    },

    // dégâts directs (n'annule pas la projection en cours)
    extra(f, t, mult, color) {
      if (!t.alive) return;
      const dmg = f.stats.melee * f.dmgMult * mult / t.defMult;
      t.hp -= dmg; this.G().dmgNumber(t.chestV(V()).add(V(rnd(-0.5, 0.5), 0.5, 0)), dmg, color || '#ffd040', false, f.form / 9);
      this.G().combo++; this.G().comboT = 2.4; this.G().maxCombo = Math.max(this.G().maxCombo, this.G().combo);
      if (t.hp <= 0) t.die(f);
    },
    // coup final du combo, différent pour chaque forme
    finisher(f, t, kind) {
      const G = this.G(), tc = t.chestV(V()), col = f.auraColor();
      const near = (r) => this.foes(f, r, t.pos).filter(o => o !== t);
      switch (kind) {
        case 'flame':
          LB.fx.explode(tc, 0xff5a20, 3.5, LB.world.groundY(tc.x, tc.z)); LB.audio.boom(1.5);
          t.burnT = 3; t.burnDps = f.stats.melee * f.dmgMult * 0.4;
          near(6).forEach(o => { this.hit(f, o, 2, true, this.outward(f, o, 18, 8)); o.burnT = 3; o.burnDps = t.burnDps; });
          break;
        case 'thunder':
          this.bolt(V(tc.x, tc.y + 40, tc.z), tc, 0xbfeaff); LB.fx.explode(tc, 0x9fe0ff, 2.5); LB.audio.boom(1.5);
          this.extra(f, t, 2, '#9fe0ff');
          near(8).forEach(o => { this.bolt(tc, o.chestV(V()), 0x9fe0ff, 0.6); this.hit(f, o, 1.5, false, null, 0.8); });
          break;
        case 'void':
          LB.fx.sphere(tc, 0x000000, 3, 0.3, 0.35, 0.8); LB.fx.ring(tc, 0xb060ff, 6, 0.5, 0.35); LB.audio.boom(1.2);
          near(10).forEach(o => { o.vel.add(V().subVectors(t.pos, o.pos).normalize().multiplyScalar(25)); this.hit(f, o, 1.8, false, null, 0.8); });
          this.extra(f, t, 1.5, '#e080ff');
          break;
        case 'quake': {
          const gy = LB.world.groundY(t.pos.x, t.pos.z), c = V(t.pos.x, gy + 0.3, t.pos.z);
          LB.fx.ring(c, 0xffa018, 1, 10, 0.4, { ground: true }); LB.fx.rocks(c.clone(), LB.world.rockColor, 10, 18); LB.fx.crater(c.x, gy, c.z, 4); LB.audio.rumble(); G.shake(0.8);
          near(9).forEach(o => this.hit(f, o, 2.5, true, this.outward(f, o, 8, 20)));
          break;
        }
        case 'ghost':
          [0.06, 0.13, 0.2].forEach(at => this.fx.push({ type: 'delay', t: 0, at, owner: f, run: () => { this.extra(f, t, 0.9, '#7ffff0'); LB.fx.hitSpark(t.chestV(V()), 0x30f0d0, false, 0.5); } }));
          break;
        case 'sun':
          LB.fx.explode(tc, 0xffd060, 5, LB.world.groundY(tc.x, tc.z)); LB.fx.sphere(tc, 0xffffff, 1, 6, 0.3, 0.8); LB.audio.boom(2.5); G.flash(0.3);
          this.extra(f, t, 2.5, '#fff0a0');
          near(9).forEach(o => this.hit(f, o, 3, true, this.outward(f, o, 25, 10)));
          break;
        case 'flurry':
          for (let k = 0; k < 7; k++) this.fx.push({ type: 'delay', t: 0, at: 0.03 + k * 0.035, owner: f, run: () => { this.extra(f, t, 0.7, '#e8f0ff'); LB.fx.hitSpark(t.chestV(V()).add(V(rnd(-0.5, 0.5), rnd(-0.5, 0.5), rnd(-0.5, 0.5))), 0xffffff, false, 0.6); LB.audio.hit(false, 0.4); } });
          break;
        case 'freeze':
          LB.fx.ring(tc, 0xffd040, 2.5, 0.8, 0.5); LB.fx.ring(tc, 0x4a6aff, 0.5, 3, 0.5); LB.audio.timeStop(false);
          this.fx.push({ type: 'delay', t: 0, at: 0.05, owner: f, run: () => { if (t.alive) { t.setState('hitstun'); t.stunT = 1.6; t.vel.set(0, 0, 0); } this.extra(f, t, 1.5, '#ffd040'); } });
          break;
      }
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
      G.fighters.forEach(f => { if (f.state === 'power' && f.st > f.powerDur && !this.fx.some(e => e.owner === f && (e.type === 'meteor' || e.type === 'sun' || e.type === 'phoenix' || e.type === 'flurry') && !e.done)) f.setState('free'); });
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
          case 'phoenix': {
            const t = o.target;
            if (!t || !t.alive || !o.alive) { o.setState('free'); done = true; break; }
            o.powerPose = 'flyFast';
            o.vel.copy(V().subVectors(t.chestV(V()), o.chestV(V())).normalize().multiplyScalar(72));
            LB.fx.emit({ pos: o.chestV(V()), color: Math.random() > 0.5 ? 0xff5a20 : 0xffc040, count: 6, speed: 3, size: [0.8, 1.8], life: [0.2, 0.45] });
            if (o.distTo(t) < 2.4 * Math.max(1, t.scale) || e.t > 0.9) {
              o.powerPose = 'jabR'; o.vel.multiplyScalar(0.1);
              const tc = t.chestV(V());
              LB.fx.explode(tc, 0xff5a20, 5, LB.world.groundY(tc.x, tc.z)); LB.fx.ring(tc, 0xffc040, 1, 9, 0.4); LB.audio.boom(2.5); G.shake(0.8); G.hitstop(0.1);
              this.hit(o, t, 6, true, this.outward(o, t, 32, 10)); t.burnT = 4; t.burnDps = o.stats.melee * o.dmgMult * 0.5;
              this.foes(o, 6, t.pos).forEach(x => { if (x !== t) this.hit(o, x, 3, true, this.outward(o, x, 20, 8)); });
              o.setState('free'); done = true;
            }
            break;
          }
          case 'blade': {
            e.pos.addScaledVector(e.dir, 58 * dt); e.mesh.position.copy(e.pos); e.mesh.rotateZ(dt * 2);
            LB.fx.emit({ pos: e.pos, color: e.color, count: 3, speed: 2, size: [0.6, 1.2], life: [0.15, 0.3], spread: 1.5 });
            this.foes(o, 2.6, e.pos).forEach(t => { if (!e.hitSet.has(t)) { e.hitSet.add(t); this.hit(o, t, 7, true, e.dir.clone().multiplyScalar(22).setY(6)); LB.fx.explode(t.chestV(V()), e.color, 2.5); } });
            if (e.t > 1.6 || e.pos.y < LB.world.groundY(e.pos.x, e.pos.z)) { LB.fx.explode(e.pos, e.color, 3); G.scene.remove(e.mesh); done = true; }
            break;
          }
          case 'solar': {
            const t = e.target;
            const w = Math.min(1, e.t * 4) * (e.t > 1.8 ? Math.max(0, 1 - (e.t - 1.8) * 4) : 1);
            e.mesh.scale.set(2.6 * w + 0.01, 1, 2.6 * w + 0.01); e.core.scale.set(0.4, 1, 0.4);
            if (t && t.alive) { e.mesh.position.x += (t.pos.x - e.mesh.position.x) * Math.min(1, dt * 1.5); e.mesh.position.z += (t.pos.z - e.mesh.position.z) * Math.min(1, dt * 1.5); }
            const gy = LB.world.groundY(e.mesh.position.x, e.mesh.position.z); e.mesh.position.y = gy;
            G.shake(0.1);
            e.tickT -= dt;
            if (e.tickT <= 0 && e.t < 1.8) {
              e.tickT = 0.15; const c = e.mesh.position.clone().setY(gy + 0.5);
              LB.fx.emit({ pos: c, color: e.color, count: 8, speed: 8, up: 4, size: [0.6, 1.4], life: [0.2, 0.4] }); LB.fx.flash(c, e.color, 3);
              this.fhits = this.foes(o, 3.5, null).filter(x => Math.hypot(x.pos.x - c.x, x.pos.z - c.z) < 3.5);
              this.fhits.forEach(x => this.hit(o, x, 2, false, V(0, 3, 0), 0.3));
              if (Math.random() < 0.3) LB.fx.crater(c.x, gy, c.z, 3);
            }
            if (e.t > 2.1) { G.scene.remove(e.mesh); if (this._solarSnd) { this._solarSnd.stop(); this._solarSnd = null; } done = true; }
            break;
          }
          case 'flurry': {
            const t = e.target;
            if (!t.alive || !o.alive) { o.setState('free'); done = true; break; }
            t.vel.multiplyScalar(0.5); if (t.state !== 'hitstun') { t.setState('hitstun'); t.stunT = 0.4; }
            o.pos.lerp(V().copy(t.pos).add(V().subVectors(o.pos, t.pos).setY(0).normalize().multiplyScalar(1.5 * Math.max(1, t.scale))), 0.5);
            e.hitT -= dt;
            if (e.hitT <= 0 && e.t < 1.4) {
              e.hitT = 0.05; e.n++; o.powerPose = e.n % 2 ? 'jabL' : 'jabR';
              this.extra(o, t, 0.7, '#ffffff'); LB.fx.hitSpark(t.chestV(V()).add(V(rnd(-0.6, 0.6), rnd(-0.6, 0.6), rnd(-0.6, 0.6))), o.auraColor(), false, 0.5);
              if (e.n % 3 === 0) LB.audio.hit(false, 0.5); G.shake(0.15);
            }
            if (e.t >= 1.45) {
              o.powerPose = 'upper'; G.hitstop(0.15); LB.fx.explode(t.chestV(V()), o.auraColor(), 4); LB.audio.boom(3);
              this.hit(o, t, 6, true, this.outward(o, t, 35, 18)); o.setState('free'); done = true;
            }
            break;
          }
          case 'pillar': e.mesh.scale.set(Math.max(0.01, 1 - e.t / e.dur), 1, Math.max(0.01, 1 - e.t / e.dur)); e.mesh.material.opacity = 0.9 * (1 - e.t / e.dur); if (e.t > e.dur) { G.scene.remove(e.mesh); done = true; } break;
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
      if (this._solarSnd) { this._solarSnd.stop(); this._solarSnd = null; }
      this.fx = [];
      this.ghosts.forEach(g => this.G().scene.remove(g.rig.root)); this.ghosts.clear();
    },
  };
  LB.powers = P;
})();
