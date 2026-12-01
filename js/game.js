// LIMIT BREAKER — moteur de combat : caméra orbitale, vagues, projectiles, rayons, chocs, arrêt du temps, combos, cinématiques
(function () {
  const T = THREE;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const tv = V(), tv2 = V(), tv3 = V();
  const angLerp = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
  const RANKS = [[0, 'D'], [5, 'C'], [10, 'B'], [20, 'A'], [35, 'S'], [60, 'SS'], [100, 'SSS']];

  class Game {
    constructor(canvas) {
      const S = LB.save.settings;
      this.renderer = new T.WebGLRenderer({ canvas, antialias: S.quality >= 2, powerPreference: 'high-performance' });
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(62, 1, 0.1, 2000); LB.camera = this.camera;
      LB.fx = new LB.FX(this.scene, S.quality);
      LB.world = new LB.World(this.scene);
      this.time = 0; this.slowT = 0; this.hitstopT = 0; this.shakeA = 0;
      this.mode = 'title'; this.fighters = []; this.enemies = []; this.blasts = []; this.beams = [];
      this.camPos = V(0, 3, 10); this.camLook = V(0, 1, 0); this.camYaw = 0; this.camH = 1.1; this.camDist = 4.6;
      this.dmgLayer = document.getElementById('dmgLayer'); this.dmgPool = [];
      const $ = (id) => document.getElementById(id);
      this.hud = {
        pHp: $('pHp'), pHpLag: $('pHpLag'), pKi: $('pKi'), pBp: $('pBp'), pForm: $('pForm'), pName: $('pName'),
        tPanel: $('tPanel'), tName: $('tName'), tHp: $('tHp'), tHpLag: $('tHpLag'),
        wave: $('waveLbl'), banner: $('banner'), toast: $('toast'), clash: $('clashUI'), clashBar: $('clashBar'), flash: $('flash'),
        speed: $('speedLines'), combo: $('combo'), comboN: $('comboN'), comboR: $('comboR'),
        btnTrans: document.querySelector('[data-btn="trans"]'), btnSpecial: document.querySelector('[data-btn="special"]'),
        btnPow: document.querySelector('[data-btn="power"]'), powLbl: $('powLbl'), btnTech: document.querySelector('[data-btn="tech"]'), techLbl: $('techLbl'),
      };
      this.bpShown = 0;
      this.dynPR = 1; this.frameAvg = 16;
      this.resize(); window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 300));
    }

    maxPR() { return Math.min(window.devicePixelRatio || 1, [0.85, 1.4, 2][LB.save.settings.quality]); }
    setQuality() { this.dynPR = 1; this.resize(); }
    resize() {
      const w = window.innerWidth, h = window.innerHeight;
      this.renderer.setPixelRatio(this.maxPR() * this.dynPR);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h; this.camera.fov = w < h ? 75 : 62; this.camera.updateProjectionMatrix();
      LB.fx.setScale(h * this.renderer.getPixelRatio());
    }
    // Résolution dynamique : garde le jeu fluide sur les téléphones moins puissants
    adapt(rdt) {
      this.frameAvg += (rdt * 1000 - this.frameAvg) * 0.05;
      this.adaptT = (this.adaptT || 0) + rdt;
      if (this.adaptT < 1.5) return; this.adaptT = 0;
      if (this.frameAvg > 22 && this.dynPR > 0.55) { this.dynPR = Math.max(0.55, this.dynPR - 0.1); this.resize(); }
      else if (this.frameAvg < 15 && this.dynPR < 1) { this.dynPR = Math.min(1, this.dynPR + 0.05); this.resize(); }
    }

    // ---------- Construction ----------
    playerLook() {
      const L = LB.save.look, O = LB.OUTFITS[L.outfit] || LB.OUTFITS.nuit;
      return Object.assign({}, O, { skin: LB.SKINS[L.skin] || LB.SKINS[0], hair: LB.HAIRS[L.hair].c, hairStyle: 'spiky', eyes: 0x3a2618 });
    }
    makePlayer() {
      const st = LB.playerStats();
      const p = new LB.Fighter(this, { isPlayer: true, look: this.playerLook(), stats: st, name: LB.save.name });
      p.ki = p.maxKi * 0.6;
      this.player = p; this.fighters.push(p); return p;
    }
    makeEnemy(type, sc) {
      const D = LB.ENEMIES[type];
      const k = D.boss ? 1 : sc;
      const st = { hp: D.hp * k, ki: 100, chargeRate: 32, melee: D.atk * Math.sqrt(k), blast: D.atk * 0.55 * Math.sqrt(k), beam: D.atk * 5.5 * Math.sqrt(k), speed: D.spd, aspd: 1 };
      const e = new LB.Fighter(this, { def: D, look: D.look, stats: st, name: D.name, kiColor: D.ki, scale: D.scale });
      e.type = type; e.ki = 60;
      this.fighters.push(e); this.enemies.push(e); return e;
    }

    clearBattle() {
      this.endTimeStop(true);
      this.fighters.forEach(f => f.destroy());
      this.beams.forEach(b => { this.scene.remove(b.mesh); if (b.snd) b.snd.stop(); });
      this.blasts.forEach(b => { b.mesh.visible = false; });
      this.fighters = []; this.enemies = []; this.blasts = []; this.beams = []; this.player = null;
      this.clash = null; this.cine = null; this.battleOver = false; this.hud.clash.hidden = true;
      LB.fx.clear(); LB.powers.clear(); LB.audio.chargeLoop(false);
      this.slowT = 0; this.combo = 0; this.comboT = 0; this.maxCombo = 0; this.eventDone = false; this.beamHint = false;
      this.hud.combo.classList.remove('on');
      this.wheel = false; const wh = document.getElementById('wheel'); if (wh) wh.hidden = true;
    }

    showcase(kind) {
      this.clearBattle();
      this.mode = 'title'; this.showKind = kind;
      LB.world.build(kind === 'hero' ? 'temple' : 'canyon');
      const p = this.makePlayer();
      p.pos.set(0, LB.world.groundY(0, 0), 0); p.yaw = 0;
      if (kind === 'title') { const f = LB.save.forms; if (f) p.setForm(f); p.setState(f >= 9 ? 'free' : 'charge'); p.ki = p.maxKi; }
      else p.setState('free');
      this.battleOver = kind === 'hero';
      this.camPos.set(0, 2, 7);
    }

    startBattle(cfg) {
      this.clearBattle();
      this.cfg = cfg; this.mode = 'battle';
      LB.world.build(cfg.arena);
      const p = this.makePlayer();
      p.pos.set(0, LB.world.groundY(0, 22) + 0.01, 22); p.yaw = Math.PI;
      this.waveI = -1; this.xpGained = 0; this.koCount = 0; this.battleTime = 0; this.minHpFrac = 1;
      this.camYaw = Math.PI; this.camPos.set(0, 4, 30); this.camLook.set(0, 1, 0);
      this.nextWave();
      LB.audio.music(cfg.boss ? 'boss' : 'battle');
    }

    nextWave() {
      this.waveI++;
      const types = this.cfg.waves[this.waveI];
      const sc = this.cfg.scale || 1;
      types.forEach((t, i) => {
        const e = this.makeEnemy(t, sc);
        const a = -Math.PI / 2 + (i - (types.length - 1) / 2) * 0.5 + rnd(-0.1, 0.1);
        const r = 30 + rnd(0, 8);
        e.pos.set(Math.cos(a) * r, LB.world.groundY(0, 0) + 14 + rnd(0, 6), Math.sin(a) * r - 6);
        e.vel.set(0, -6, 6); e.aiT = 1.2 + i * 0.6; e.target = this.player;
      });
      this.retarget(true);
      const total = this.cfg.waves.length;
      const boss = this.enemies.find(e => e.alive && e.boss);
      if (boss) this.showBanner(boss.name, 'boss');
      else this.showBanner(total > 1 ? `VAGUE ${this.waveI + 1}/${total}` : 'COMBAT !', 'wave');
      this.hud.wave.textContent = this.cfg.mode === 'survival' ? `VAGUE ${this.cfg.waveNum}` : (total > 1 ? `VAGUE ${this.waveI + 1}/${total}` : '');
    }

    retarget(nearest) {
      const p = this.player; if (!p) return;
      const alive = this.enemies.filter(e => e.alive);
      if (!alive.length) { p.target = null; return; }
      if (nearest || !p.target || !p.target.alive) { alive.sort((a, b) => a.distTo(p) - b.distTo(p)); p.target = alive[0]; }
      else { const i = alive.indexOf(p.target); p.target = alive[(i + 1) % alive.length]; }
    }
    requestToken(f) {
      if (f.boss || f.hasToken) return true;
      return this.enemies.filter(e => e.alive && e.hasToken && !e.boss).length < (this.cfg ? this.cfg.tokens || 2 : 2);
    }
    releaseToken(f) { f.hasToken = false; }

    // ---------- Projectiles ----------
    spawnBlast(owner, pos, vel, dmg, color, size = 0.42, boom = 1.2) {
      const m = LB.fx.getBlast(color, size); m.position.copy(pos); m.scale.setScalar(size); m.rotation.set(0, 0, 0);
      const b = { owner, pos, vel, dmg, color, mesh: m, life: 2, target: owner.target, boom, homing: 1.6 };
      this.blasts.push(b); return b;
    }
    updateBlasts(dt) {
      const W = LB.world;
      for (let i = this.blasts.length - 1; i >= 0; i--) {
        const b = this.blasts[i];
        if (this.timeStop) { b.mesh.position.copy(b.pos); continue; } // figés dans l'air
        b.life -= dt;
        if (b.delay > 0) { // orbe temporel : s'arrête, puis fonce
          b.delay -= dt; b.vel.multiplyScalar(Math.exp(-10 * dt));
          if (b.delay <= 0 && b.target && b.target.alive) { b.vel.copy(b.target.chestV(tv).sub(b.pos).normalize().multiplyScalar(b.speed * 1.4)); LB.fx.ring(b.pos, b.color, 0.2, 1.5, 0.2); }
        } else if (b.target && b.target.alive && !b.pierce) { b.target.chestV(tv).sub(b.pos).normalize().multiplyScalar(Math.max(b.vel.length(), b.seekSpeed || 0)); b.vel.lerp(tv, Math.min(1, b.homing * dt)); }
        b.pos.addScaledVector(b.vel, dt); b.mesh.position.copy(b.pos);
        if (b.pierce) b.mesh.lookAt(tv.copy(b.pos).add(b.vel));
        if (Math.random() < 0.6) LB.fx.emit({ pos: b.pos, color: b.color, count: 1, size: [0.35, 0.6], life: [0.1, 0.2] });
        let boom = false;
        for (const f of this.fighters) {
          if (!f.alive || f.team === b.owner.team) continue;
          if (f.chestV(tv).distanceTo(b.pos) < 0.85 * f.scale + 0.3) {
            if (f.god || (f.isPlayer && f.F.mirror)) { // renvoyé d'une pichenette
              b.vel.negate().multiplyScalar(1.3); b.owner = f; b.target = f.target; b.color = 0xffffff; b.dmg *= 3; b.life = 2;
              b.mesh.userData.glow.material.color.set(0xffffff); LB.audio.guard(); this.popText(tv, 'RENVOYÉ', '#bfe8ff');
              break;
            }
            if (b.pierce) { b.hitSet = b.hitSet || new Set(); if (b.hitSet.has(f)) continue; b.hitSet.add(f); }
            const ok = f.receive(b.owner, { dmg: b.dmg, kind: 'blast', knock: b.vel.clone().normalize().multiplyScalar(b.kind === 'heavy' || b.kind === 'rock' ? 14 : 5), stun: b.kind === 'bolt' ? 0.45 : 0.22 });
            if (ok && (b.kind === 'fire' || b.kind === 'hell')) { f.burnT = 2; f.burnDps = b.dmg * 0.4; }
            if (ok && b.kind === 'hell' && b.owner.isPlayer) b.owner.hp = Math.min(b.owner.maxHp, b.owner.hp + b.dmg * 0.1);
            if (ok && b.kind === 'chaos') this.fighters.forEach(o => { if (o !== f && o.alive && o.team === f.team && o.pos.distanceTo(f.pos) < 6) o.receive(b.owner, { dmg: b.dmg * 0.5, kind: 'blast', stun: 0.3 }); });
            if (ok && b.kind === 'void') f.vel.add(tv2.subVectors(b.owner.pos, f.pos).normalize().multiplyScalar(6));
            if (ok && b.kind === 'bolt') { // rebondit sur l'ennemi le plus proche
              const n = this.fighters.find(o => o.alive && o !== f && o.team === f.team && o.distTo(f) < 14);
              if (n) { LB.powers.bolt(f.chestV(V()), n.chestV(V()), b.color, 0.5); n.receive(b.owner, { dmg: b.dmg * 0.6, kind: 'blast', stun: 0.4 }); }
            }
            if (b.pierce) { LB.fx.hitSpark(f.chestV(V()), b.color, false); continue; }
            boom = true; break;
          }
        }
        const gy = W.groundY(b.pos.x, b.pos.z);
        if (!boom && (b.pos.y < gy || this.insideProp(b.pos))) { boom = true; W.blast(b.pos, 2.5 * b.boom, b.dmg * 0.8); }
        if (boom) { LB.fx.explode(b.pos, b.color, b.boom, gy); LB.audio.boom(0.3 * b.boom); }
        if (boom || b.life <= 0) { b.mesh.visible = false; this.blasts.splice(i, 1); }
      }
    }
    insideProp(p) {
      for (const q of LB.world.props) {
        if (!q.alive || q.r <= 0 || !q.solid) continue;
        if (p.y < q.y || p.y > q.y + q.h) continue;
        if (Math.hypot(p.x - q.x, p.z - q.z) < q.r) return true;
      }
      return false;
    }

    // ---------- Rayons ----------
    fireBeam(owner, dir, pow) {
      const color = owner.auraColor();
      const b = { owner, dir: dir.clone(), len: 0, w: (0.32 + 0.4 * pow) * Math.sqrt(owner.scale) * (owner.isPlayer ? 1 + owner.form * 0.06 : 1), dmg: owner.stats.beam * owner.dmgMult * (0.7 + pow * 1.1),
        t: 0, dur: 1.15 + pow * 0.4, mesh: LB.fx.createBeam(color), hit: new Set(), color, origin: V(), boomT: 0, dead: false, pow };
      b.mesh.visible = true; b.snd = LB.audio.beamStart();
      owner.beam = b;
      this.beams.push(b); this.shake(0.3);
      LB.fx.ring(owner.chestV(V()).addScaledVector(dir, 1), color, 0.5, 3, 0.3, { quat: new T.Quaternion().setFromUnitVectors(V(0, 0, 1), dir) });
    }
    beamOrigin(b) { const o = b.owner; o.chestV(b.origin); o.facing(tv); b.origin.addScaledVector(tv, 0.75 * o.scale); b.origin.y -= 0.05; return b.origin; }
    updateBeams(dt) {
      const W = LB.world;
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i], o = b.owner;
        const org = this.beamOrigin(b);
        if (!b.clash && !(this.timeStop && this.timeStop.by !== o)) {
          b.t += dt;
          const t = o.target;
          if (t && t.alive) { t.chestV(tv).sub(org).normalize(); b.dir.lerp(tv, Math.min(1, 1.1 * dt)).normalize(); }
          o.yaw = Math.atan2(b.dir.x, b.dir.z);
          b.len = Math.min(b.len + (o.isPlayer ? 160 : 95) * dt, 115);
          const head = tv2.copy(org).addScaledVector(b.dir, b.len);
          let gy = W.groundY(head.x, head.z);
          if (head.y < gy) {
            let lo = 0, hi = b.len;
            for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; tv3.copy(org).addScaledVector(b.dir, m); if (tv3.y < W.groundY(tv3.x, tv3.z)) hi = m; else lo = m; }
            b.len = hi; head.copy(org).addScaledVector(b.dir, b.len); gy = W.groundY(head.x, head.z);
            b.boomT -= dt;
            if (b.boomT <= 0) { b.boomT = 0.1; LB.fx.explode(head, b.color, 2.5 + b.pow * 2, gy); LB.fx.crater(head.x, gy, head.z, 3 + b.pow * 3); LB.fx.rocks(head.clone(), W.rockColor, 3, 16); W.blast(head, 6, 60); this.shake(0.25); }
          }
          for (const f of this.fighters) {
            if (!f.alive || f.team === o.team || b.hit.has(f)) continue;
            f.chestV(tv3);
            const proj = Math.max(0, Math.min(b.len, tv.copy(tv3).sub(org).dot(b.dir)));
            const cp = V().copy(org).addScaledVector(b.dir, proj);
            if (cp.distanceTo(tv3) < b.w * 1.4 + 0.6 * f.scale) {
              if (f.isPlayer && f.state === 'beamCharge' && f.st > 0.25 && !this.clash) {
                f.beamRelease(); const nb = f.beam;
                if (nb) { nb.len = 1; this.startClash(nb, b); break; }
              }
              b.hit.add(f);
              const knock = b.dir.clone().multiplyScalar(30); knock.y += 6;
              if (f.receive(o, { dmg: b.dmg, kind: 'beam', heavy: true, knock, shieldBreak: o.isPlayer })) { LB.fx.explode(tv3, b.color, 3 + b.pow * 2); LB.audio.boom(2); this.shake(0.6); }
            }
          }
          for (const c of this.beams) {
            if (c === b || c.clash || c.dead || c.owner.team === o.team || b.dead) continue;
            const oc = this.beamOrigin(c).clone(); const D = org.distanceTo(oc);
            const ha = V().copy(org).addScaledVector(b.dir, Math.min(b.len, D)), hb = V().copy(oc).addScaledVector(c.dir, Math.min(c.len, D));
            if (b.dir.dot(c.dir) < -0.75 && (b.len + c.len >= D * 0.92 || ha.distanceTo(hb) < (b.w + c.w) * 2.5 + 3)) this.startClash(b, c);
          }
          W.blast(V().copy(org).addScaledVector(b.dir, b.len), 3 + b.w * 2, Math.max(250 * dt, b.dmg * dt * 0.6));
          if (b.t > b.dur || !o.alive || o.state === 'hitstun' || o.state === 'tumble') this.endBeam(b);
        }
        if (!b.dead) {
          b.mesh.position.copy(org);
          b.mesh.quaternion.setFromUnitVectors(tv.set(0, 0, 1), b.dir);
          const fade = b.clash ? 1 : Math.min(1, (b.dur - b.t) * 5);
          b.mesh.setBeam(b.len, b.w * Math.max(0.2, fade), this.time);
          if (b.prism) { b.mesh.userData.outer.material.color.setHSL((this.time * 0.8) % 1, 0.9, 0.6); b.mesh.userData.outer2.material.color.setHSL((this.time * 0.8 + 0.3) % 1, 0.9, 0.6); }
          const h = V().copy(org).addScaledVector(b.dir, b.len);
          LB.fx.emit({ pos: h, color: b.color, count: 3, speed: 9, size: [0.5, 1.4], life: [0.1, 0.3], drag: 4 });
        } else this.beams.splice(i, 1);
      }
    }
    endBeam(b) {
      if (b.dead) return; b.dead = true;
      this.scene.remove(b.mesh); if (b.snd) b.snd.stop();
      b.owner.beam = null; if (b.owner.state === 'beamFire' || b.owner.state === 'clash') b.owner.setState('free');
    }
    startClash(a, b) {
      const p = a.owner.isPlayer ? a : b.owner.isPlayer ? b : null; if (!p) return;
      const e = p === a ? b : a;
      p.clash = e.clash = true;
      this.clash = { p, e, k: 0.5, t: 0 };
      p.owner.setState('clash'); e.owner.setState('clash');
      this.hud.clash.hidden = false; this.showBanner('CHOC DE RAYONS !', 'wave');
      LB.audio.boom(2); this.shake(0.8);
    }
    clashPush(f) { if (!this.clash || !f.isPlayer) return; this.clash.k = Math.min(1, this.clash.k + 0.034); LB.audio.blast(); }
    updateClash(dt) {
      const C = this.clash; if (!C) return;
      const P = C.p.owner, E = C.e.owner;
      const po = this.beamOrigin(C.p).clone(), eo = this.beamOrigin(C.e).clone();
      const ratio = Math.max(0.6, Math.min(1.8, (E.stats.beam * E.dmgMult) / (P.stats.beam * P.dmgMult)));
      C.k -= dt * 0.085 * ratio * [0.7, 1, 1.3][LB.save.settings.diff];
      if (!this.player.alive) C.k = 0;
      C.t += dt;
      const pt = V().lerpVectors(po, eo, Math.max(0.03, Math.min(0.97, C.k)));
      C.p.dir.subVectors(eo, po).normalize(); C.e.dir.copy(C.p.dir).negate();
      C.p.len = pt.distanceTo(po); C.e.len = pt.distanceTo(eo);
      P.yaw = Math.atan2(C.p.dir.x, C.p.dir.z); E.yaw = Math.atan2(C.e.dir.x, C.e.dir.z);
      LB.fx.emit({ pos: pt, color: 0xffffff, count: 4, speed: 14, size: [0.6, 1.6], life: [0.15, 0.4], drag: 3 });
      LB.fx.emit({ pos: pt, color: Math.random() > 0.5 ? C.p.color : C.e.color, count: 4, speed: 10, size: [1, 2.5], life: [0.15, 0.3], drag: 3 });
      if (Math.random() < 0.15) LB.fx.sphere(pt, 0xffffff, 1, 3.5, 0.2, 0.6);
      LB.fx.flash(pt, 0xffffff, 2); this.shake(0.12);
      this.hud.clashBar.style.width = (C.k * 100) + '%';
      const end = (winner) => {
        this.clash = null; this.hud.clash.hidden = true;
        C.p.clash = C.e.clash = false; this.endBeam(C.p); this.endBeam(C.e);
        if (winner === 'p') {
          LB.fx.explode(E.chestV(V()), C.p.color, 6); E.receive(P, { dmg: C.p.dmg * 1.6 + C.e.dmg * 0.4, kind: 'beam', heavy: true, knock: C.p.dir.clone().multiplyScalar(35).setY(8) });
          this.showBanner('VICTOIRE DU CHOC !', 'wave'); this.achieve('clash');
        } else if (winner === 'e') {
          LB.fx.explode(P.chestV(V()), C.e.color, 6); P.receive(E, { dmg: C.e.dmg * 1.3 + C.p.dmg * 0.3, kind: 'beam', heavy: true, knock: C.e.dir.clone().multiplyScalar(30).setY(8) });
        } else {
          LB.fx.explode(pt, 0xffffff, 8, LB.world.groundY(pt.x, pt.z)); P.vel.copy(C.p.dir).multiplyScalar(-20); E.vel.copy(C.e.dir).multiplyScalar(-20);
        }
        LB.audio.boom(3); this.shake(1); this.flash(0.8);
      };
      if (C.k >= 0.97) end('p'); else if (C.k <= 0.03) end('e'); else if (C.t > 9) end('n');
    }

    // ---------- Arrêt du temps ----------
    startTimeStop(by, dur) {
      this.endTimeStop(true);
      this.timeStop = { by, t: 0, dur };
      this.fighters.forEach(f => { if (f !== by && f.alive) { f.frozen = 'time'; } });
      if (this.clash) { this.clash = null; this.hud.clash.hidden = true; }
      document.body.classList.add('timestop'); document.body.classList.toggle('tsEnemy', !by.isPlayer);
      LB.fx.sphere(by.chestV(V()), 0xffffff, 0.5, 60, 0.6, 0.5); LB.fx.ring(by.chestV(V()), 0xffffff, 1, 40, 0.6);
      LB.audio.timeStop(true); this.shake(0.4);
      this.showBanner(by.isPlayer ? 'LE TEMPS S\'ARRÊTE' : `${by.name.split(',')[0]} ARRÊTE LE TEMPS !`, 'power');
      if (by.isPlayer) this.achieve('timestop');
    }
    endTimeStop(silent) {
      if (!this.timeStop) return;
      const by = this.timeStop.by; this.timeStop = null;
      this.fighters.forEach(f => { if (f.frozen === 'time') f.frozen = false; });
      document.body.classList.remove('timestop', 'tsEnemy');
      if (!silent) { LB.audio.timeStop(false); this.flash(0.5); if (by && by.alive) LB.fx.ring(by.chestV(V()), 0xffffff, 40, 1, 0.4); this.showBanner('LE TEMPS REPREND', 'wave'); }
    }

    // ---------- Événements ----------
    perfectGuard(p, att) {
      this.popText(p.chestV(V()), 'PARADE !', '#7fe0ff');
      LB.audio.vanish(); this.slow(0.3, 0.35);
      att.setState('hitstun'); att.stunT = 0.9;
      att.facing(tv).multiplyScalar(-2.2 * att.scale); p.pos.copy(att.pos).add(tv); p.vel.set(0, 0, 0); p.setState('free'); p.invuln = 0.4;
      p.ki = Math.min(p.maxKi, p.ki + 10);
      LB.fx.emit({ pos: p.chestV(V()), color: 0x7fe0ff, count: 20, speed: 8, size: [0.3, 0.8], life: [0.2, 0.4] });
      LB.save.parries = (LB.save.parries || 0) + 1; this.achieve('parry'); if (LB.save.parries >= 10) this.achieve('parry10');
    }
    onHitDealt(p, t, dmg, o) {
      const F = p.F;
      this.combo++; this.comboT = 2.4; this.maxCombo = Math.max(this.maxCombo, this.combo);
      if (this.combo >= 25) this.achieve('combo25'); if (this.combo >= 60) this.achieve('combo60');
      const r = this.rank(); if (r === 'S') this.achieve('rankS'); if (r === 'SSS') this.achieve('rankSSS');
      if (F.leech) p.hp = Math.min(p.maxHp, p.hp + dmg * F.leech);
      if (F.burn && o.kind === 'melee') { t.burnT = 2.5; t.burnDps = p.stats.melee * p.dmgMult * 0.25; }
      if (F.echo && o.kind === 'melee' && t.alive) {
        const extra = dmg * 0.4; t.hp -= extra; this.dmgNumber(t.chestV(V()).add(V(0.5, 0.3, 0)), extra, '#7ffff0');
        LB.fx.emit({ pos: t.chestV(V()), color: 0x30f0d0, count: 6, speed: 5, size: [0.4, 0.8], life: [0.15, 0.3] });
        if (t.hp <= 0) t.die(p);
      }
      p.ki = Math.min(p.maxKi, p.ki + (o.kind === 'melee' ? 1.2 : 0.3));
    }
    onPlayerHit(p) {
      this.combo = 0; this.minHpFrac = Math.min(this.minHpFrac, p.hp / p.maxHp);
    }
    onPowerUsed(id) { /* réservé aux stats */ }
    onFormChange(p) {
      if (LB.save.forms >= 9) this.achieve('allforms');
      if (LB.save.forms >= 14) this.achieve('forms15');
      if (LB.FORMS.some(F => LB.masteryLevel(F.id) >= 5)) this.achieve('master');
    }
    rank() { let r = 'D'; for (const [n, l] of RANKS) if (this.combo >= n) r = l; return r; }
    achieve(id) {
      const s = LB.save; if (!s.ach) s.ach = [];
      if (s.ach.includes(id)) return;
      const A = LB.ACHIEVEMENTS.find(a => a.id === id); if (!A) return;
      s.ach.push(id); s.points += A.pts; LB.writeSave();
      const el = document.getElementById('achPop'); el.innerHTML = `<small>DÉFI ACCOMPLI · +${A.pts} POINT${A.pts > 1 ? 'S' : ''}</small><b>${A.name}</b>`;
      el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); LB.audio.levelUp();
    }
    onDamage(v, att) {
      const C = this.cfg; if (!C) return;
      if (v.isPlayer && C.event && !this.eventDone && v.hp < v.maxHp * C.event.at) this.formEvent(C.event);
      if (!v.isPlayer && v.def.phase && !v.phased && v.hp < v.maxHp * 0.5) this.bossPhase(v);
      if (!v.isPlayer && v.def.spar && v.hp < v.maxHp * 0.2 && !this.battleOver) {
        v.hp = v.maxHp * 0.2; v.setState('free'); this.enemies.forEach(e => { e.alive = false; e.setState('victory'); });
        this.victory();
      }
    }
    onKO(f, att) {
      if (f.isPlayer) {
        if (this.battleOver) return;
        this.battleOver = true; this.slow(1.5, 0.25); LB.audio.ko();
        this.showBanner('K.O.', 'ko');
        setTimeout(() => LB.ui.battleEnd(false), 2400);
        return;
      }
      this.releaseToken(f); this.koCount++;
      if (att && att.isPlayer && att.god) this.achieve('godwalk');
      if (f.boss && this.minHpFrac > 0.9) this.achieve('nohit');
      const xp = f.def.xp * (f.def.boss ? 1 : (this.cfg.scale || 1));
      this.xpGained += xp;
      if (!f.def.boss) this.popText(f.chestV(V()), `+${Math.round(xp)} XP`, '#ffd040');
      if (this.player.target === f) this.retarget(true);
      if (this.enemies.every(e => !e.alive)) {
        if (this.timeStop) this.endTimeStop();
        if (this.cfg.endless) {
          if (this.cfg.onWaveClear) this.cfg.onWaveClear(this); this.slow(0.6, 0.35);
          setTimeout(() => { if (this.mode === 'battle' && !this.battleOver) this.nextWave(); }, 1600);
        } else if (this.waveI < this.cfg.waves.length - 1) {
          this.slow(0.6, 0.35);
          setTimeout(() => { if (this.mode === 'battle' && !this.battleOver) this.nextWave(); }, 1600);
        } else this.victory();
      }
    }
    victory() {
      if (this.battleOver) return;
      this.battleOver = true; this.slow(1.6, 0.2); LB.audio.ko();
      this.flash(0.6); this.showBanner(this.cfg.spar ? 'BIEN JOUÉ !' : 'VICTOIRE', 'win');
      setTimeout(() => { if (this.player && this.player.alive) this.player.setState('victory'); }, 900);
      setTimeout(() => LB.ui.battleEnd(true), 2600);
    }
    startTransformCine(p, big) {
      this.cine = { kind: 'transform', t: 0, f: p, big: !!big, applied: false };
      this.fighters.forEach(f => { if (f !== p && f.frozen !== 'time') f.frozen = true; });
      this.blasts.forEach(b => { b.mesh.visible = false; }); this.blasts = [];
    }
    bossPhase(v) {
      v.phased = true;
      this.cine = { kind: 'phase', t: 0, f: v, applied: false };
      this.fighters.forEach(f => { if (f !== v) f.frozen = true; });
      v.setState('charge'); v.aiChargeT = 99;
      this.showBanner(`${v.name.split(' ')[0]} libère sa vraie puissance !`, 'boss');
    }
    formEvent(ev) {
      this.eventDone = true; this.endTimeStop(true);
      const p = this.player;
      this.fighters.forEach(f => { f.frozen = true; });
      LB.ui.dialog(ev.lines, () => {
        this.fighters.forEach(f => { f.frozen = false; });
        if (LB.save.forms < ev.form) { LB.save.forms = ev.form; LB.writeSave(); }
        p.hp = Math.max(p.hp, p.maxHp * 0.8); p.ki = p.maxKi;
        p.nextForm = ev.form; p.setState('transform'); this.startTransformCine(p, true); LB.audio.transform();
        this.onFormChange(p);
      });
    }
    updateCine(dt) {
      const C = this.cine; if (!C) return;
      C.t += dt;
      const f = C.f; const dur = C.big ? 2.6 : C.kind === 'phase' ? 2.2 : (C.quick ? 0.55 : 1.1);
      const c = f.chestV(V());
      if (C.kind === 'transform') {
        const F = LB.FORMS[f.nextForm];
        if (Math.random() < 0.6) LB.fx.emit({ pos: V(c.x + rnd(-3, 3), c.y + rnd(-1, 3), c.z + rnd(-3, 3)), vel: V(), color: F.aura, count: 2, size: [0.2, 0.5], life: [0.3, 0.5] });
        this.shake(C.big ? 0.12 : 0.06);
        if (!C.applied && C.t > dur * 0.62) {
          C.applied = true; f.setForm(f.nextForm); this.flash(1);
          const gy = LB.world.groundY(f.pos.x, f.pos.z);
          LB.fx.ring(V(f.pos.x, gy + 0.3, f.pos.z), F.aura, 1, C.big ? 30 : 16, 0.8, { ground: true });
          LB.fx.ring(c, 0xffffff, 1, C.big ? 18 : 10, 0.5);
          LB.fx.sphere(c, F.aura, 1, C.big ? 12 : 6, 0.6, 0.8);
          LB.fx.rocks(V(f.pos.x, gy + 0.2, f.pos.z), LB.world.rockColor, 14, 22);
          if (f.pos.y - gy < 3) LB.fx.crater(f.pos.x, gy, f.pos.z, C.big ? 9 : 5);
          LB.world.blast(f.pos, C.big ? 20 : 10, 999);
          this.shake(1);
          this.showBanner(F.name, 'form');
          setTimeout(() => { if (this.mode === 'battle') this.toast(`POUVOIR : ${LB.POWERS[F.power].name}`); }, 900);
        }
        if (C.t > dur) { this.cine = null; f.setState('free'); this.fighters.forEach(x => { if (x.frozen === true) x.frozen = false; }); }
      } else if (C.kind === 'phase') {
        this.shake(0.08);
        if (!C.applied && C.t > 1.3) {
          C.applied = true; f.mult = 1.35; f.applyFormLook(0); f.rig.setHairColor(f.kiColor, 0.5);
          this.flash(0.8); LB.fx.ring(c, f.kiColor, 1, 14, 0.5); LB.fx.sphere(c, f.kiColor, 1, 8, 0.6); LB.audio.boom(3);
        }
        if (C.t > dur) { this.cine = null; f.setState('free'); f.aiChargeT = 0; this.fighters.forEach(x => { if (x.frozen === true) x.frozen = false; }); }
      }
    }

    // ---------- Effets d'écran ----------
    hitstop(t) { this.hitstopT = Math.max(this.hitstopT, t); }
    shake(a) { this.shakeA = Math.max(this.shakeA, a); }
    slow(t, s) { this.slowT = t; this.slowS = s; }
    flash(a) { const f = this.hud.flash; f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; }); }
    whiteout() { const f = this.hud.flash; f.style.transition = 'none'; f.style.opacity = 1; setTimeout(() => { f.style.transition = 'opacity 1.4s'; f.style.opacity = 0; }, 450); }
    showBanner(txt, kind) {
      this.lastBanner = [txt, kind];
      if (this.mode === 'dialog' || (LB.ui && LB.ui.cur === 'dialog')) return;
      const b = this.hud.banner; b.textContent = txt; b.className = 'banner show ' + kind;
      clearTimeout(this.bannerT); this.bannerT = setTimeout(() => { b.className = 'banner ' + kind; }, kind === 'ko' || kind === 'win' ? 2400 : 1500);
    }
    toast(txt) { const t = this.hud.toast; t.textContent = txt; t.classList.add('show'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('show'), 1600); }
    dmgNumber(pos, v, color, big, L = 0) { this.popText(pos, Math.round(v).toLocaleString('fr-FR'), color, (big ? 1.5 : 1) * (1 + L * 0.7)); }
    popText(pos, txt, color, scale = 1) {
      let el = this.dmgPool.find(e => !e._on);
      if (!el) { if (this.dmgPool.length > 40) return; el = document.createElement('div'); el.className = 'dmg'; this.dmgLayer.appendChild(el); this.dmgPool.push(el); }
      el._on = true; el._t = 0; el._p = pos.clone().add(V(rnd(-0.4, 0.4), rnd(0, 0.4), rnd(-0.4, 0.4))); el._s = scale;
      el.textContent = txt; el.style.color = color; el.style.display = 'block';
    }
    updatePops(dt) {
      const w = window.innerWidth, h = window.innerHeight;
      this.dmgPool.forEach(el => {
        if (!el._on) return; el._t += dt;
        if (el._t > 0.9) { el._on = false; el.style.display = 'none'; return; }
        el._p.y += dt * 1.2;
        tv.copy(el._p).project(this.camera);
        if (tv.z > 1) { el.style.display = 'none'; return; }
        el.style.display = 'block';
        const sc = el._s * (el._t < 0.1 ? 1.6 - el._t * 6 : 1);
        el.style.transform = `translate(${(tv.x * 0.5 + 0.5) * w}px, ${(-tv.y * 0.5 + 0.5) * h}px) translate(-50%, -50%) scale(${sc})`;
        el.style.opacity = el._t > 0.6 ? (0.9 - el._t) / 0.3 : 1;
      });
    }

    // ---------- Commandes ----------
    controlPlayer(dt) {
      const I = LB.input, p = this.player;
      if (!p || !p.alive || this.cine || this.battleOver || p.frozen) { if (p) { p.moveIn.set(0, 0, 0); p.vertIn = 0; } return; }
      const s = I.stick();
      const f = tv.set(Math.sin(this.camYaw), 0, Math.cos(this.camYaw));
      const r = tv2.set(-f.z, 0, f.x);
      p.moveIn.set(0, 0, 0).addScaledVector(f, s.y).addScaledVector(r, s.x);
      p.vertIn = (I.held.up ? 1 : 0) - (I.held.down ? 1 : 0);
      // aide à l'altitude : se met tout seul à hauteur de la cible quand tu avances
      if (!p.vertIn && LB.save.settings.assist && p.target && p.target.alive && !p.god) {
        const dy = p.target.pos.y - p.pos.y;
        if (Math.abs(dy) > 1.5 && (s.y > 0.3 || p.state === 'rush')) p.vertIn = Math.max(-0.8, Math.min(0.8, dy * 0.12));
      }
      if (I.pressed.up && p.grounded && p.canAct() && !p.god) p.vel.y = 14;
      if (I.pressed.atk || (I.held.atk && (p.state === 'free' || p.state === 'attack' || (p.god && p.state === 'blast')))) p.tryAttack();
      if (I.held.ki) p.kiBlast();
      if (I.held.guard && p.state !== 'guard' && p.canAct()) p.guardOn();
      if (!I.held.guard && p.state === 'guard') p.guardOff();
      if (I.held.charge && p.state !== 'charge' && (p.canAct() || p.state === 'guard')) p.chargeOn();
      if (!I.held.charge && p.state === 'charge') p.chargeOff();
      if (I.pressed.special) p.beamPress();
      if (!I.held.special && p.state === 'beamCharge') p.beamRelease();
      if (I.pressed.dash) p.dash(p.moveIn.lengthSq() > 0.09 ? p.moveIn.clone().add(V(0, p.vertIn * 0.6, 0)) : null);
      // POUVOIR / TECHNIQUE : touche = lancer ; appui long = roue de toutes les techniques débloquées
      ['power', 'tech'].forEach(k => {
        if (I.pressed[k]) this.holdK = { k, t0: performance.now() };
        if (this.holdK && this.holdK.k === k) {
          if (I.held[k]) { if (performance.now() - this.holdK.t0 > 350) { this.holdK = null; LB.ui.wheel(); } }
          else if (I.released[k]) { this.holdK = null; if (k === 'power') p.usePower(); else p.useTech(); }
        }
      });
      // ÉVEIL : touche = forme suivante, appui long = forme maximale
      if (I.pressed.trans) this.transHold = 0;
      if (I.held.trans && this.transHold !== null) { this.transHold += dt; if (this.transHold > 0.4) { this.transHold = null; LB.ui.formWheel(); } }
      if (I.released.trans && this.transHold !== null) { this.transHold = null; p.transformPress(false); }
      if (I.pressed.target) this.retarget(false);
    }

    updateCamera(dt, rdt) {
      const p = this.player; if (!p) return;
      const pc = p.chestV(V());
      let desired, look;
      if (this.mode === 'title') {
        const k = this.showKind === 'hero';
        const a = this.time * (k ? 0.12 : 0.15) + (k ? 0.6 : 0);
        const R = (k ? 3.4 : 4.2) * p.scale;
        desired = V(pc.x + Math.sin(a) * R, pc.y + (k ? 0.1 : 0.4), pc.z + Math.cos(a) * R);
        const side = k ? 1.0 : -1.3;
        look = pc.clone().add(V(Math.cos(a) * side, k ? 0.05 : 0.1, -Math.sin(a) * side));
      } else if (this.cine && (this.cine.kind === 'transform' || this.cine.kind === 'phase')) {
        const f = this.cine.f, c = f.chestV(V());
        if (this.cine.a0 === undefined) this.cine.a0 = Math.atan2(this.camPos.x - c.x, this.camPos.z - c.z);
        const a = this.cine.t * 0.8 + this.cine.a0;
        const R = (this.cine.big ? 4.2 : 3.6) * f.scale + this.cine.t * 0.8;
        desired = V(c.x + Math.sin(a) * R, c.y + 0.2 - this.cine.t * 0.15, c.z + Math.cos(a) * R); look = c.clone().add(V(0, 0.2 * f.scale, 0));
      } else {
        // caméra orbitale : on lisse l'angle (pas la position) pour éviter les à-coups
        const t = p.target && p.target.alive ? p.target : null;
        let want = this.camYaw;
        if (t) { const dx = t.pos.x - p.pos.x, dz = t.pos.z - p.pos.z; if (dx * dx + dz * dz > 0.5) want = Math.atan2(dx, dz); }
        else if (Math.hypot(p.vel.x, p.vel.z) > 3) want = Math.atan2(p.vel.x, p.vel.z);
        this.camYaw = angLerp(this.camYaw, want, 1 - Math.exp(-(t ? 4.5 : 2) * rdt));
        const dist3 = t ? t.chestV(V()).distanceTo(pc) : 0;
        const wantDist = (4.4 + (t ? Math.min(2.5, dist3 * 0.035) : 0) + (p.state === 'charge' ? 1 : 0) + (this.clash ? 2 : 0)) * Math.max(1, p.scale * (p.scale > 2 ? 1.35 : 0.95)) + (p.god ? 0.6 : 0);
        this.camDist += (wantDist - this.camDist) * (1 - Math.exp(-3 * rdt));
        const wantH = 1.1 + (p.scale > 1.5 ? (p.scale - 1) * 1.4 : 0) - (t ? Math.max(-3, Math.min(4, (t.pos.y - p.pos.y) * 0.3)) : 0) + (p.god ? -0.5 : 0);
        this.camH += (wantH - this.camH) * (1 - Math.exp(-3 * rdt));
        const hd = V(Math.sin(this.camYaw), 0, Math.cos(this.camYaw)), right = V(-hd.z, 0, hd.x);
        desired = pc.clone().addScaledVector(hd, -this.camDist).addScaledVector(right, 0.9); desired.y += this.camH;
        look = pc.clone();
        if (t) { tv3.copy(t.chestV(V())).sub(pc); if (tv3.length() > 14) tv3.setLength(14); look.addScaledVector(tv3, 0.5); }
        else look.addScaledVector(hd, 4);
      }
      const gy = LB.world.groundY(desired.x, desired.z);
      if (desired.y < gy + 0.5) desired.y = gy + 0.5;
      const k1 = 1 - Math.exp(-(this.mode === 'title' ? 3 : 14) * rdt), k2 = 1 - Math.exp(-10 * rdt);
      this.camPos.lerp(desired, k1); this.camLook.lerp(look, k2);
      this.shakeA *= Math.exp(-rdt * 6);
      const sh = this.shakeA * 0.32 * (LB.save.settings.shake === false ? 0 : 1);
      this.camera.position.copy(this.camPos).add(V(rnd(-sh, sh), rnd(-sh, sh), rnd(-sh, sh)));
      this.camera.lookAt(this.camLook);
    }

    updateHUD(rdt) {
      const p = this.player, H = this.hud; if (!p || this.mode !== 'battle') return;
      p.hpShown += (p.hp - p.hpShown) * Math.min(1, rdt * 3);
      H.pHp.style.width = Math.max(0, p.hp / p.maxHp * 100) + '%';
      H.pHpLag.style.width = Math.max(0, p.hpShown / p.maxHp * 100) + '%';
      H.pKi.style.width = (p.ki / p.maxKi * 100) + '%';
      const F = LB.FORMS[p.form];
      if (F.bp === Infinity) H.pBp.textContent = '∞';
      else {
        const bp = LB.basePower() * F.bp * (0.8 + 0.4 * p.ki / p.maxKi);
        this.bpShown += (bp - this.bpShown) * Math.min(1, rdt * 6);
        H.pBp.textContent = Math.round(this.bpShown).toLocaleString('fr-FR');
      }
      H.pForm.textContent = F.short; H.pForm.style.setProperty('--fc', '#' + new T.Color(F.aura).getHexString());
      const t = p.target;
      if (t && (t.alive || t.hp > 0)) {
        H.tPanel.hidden = false; H.tName.textContent = t.name;
        t.hpShown += (t.hp - t.hpShown) * Math.min(1, rdt * 3);
        H.tHp.style.width = Math.max(0, t.hp / t.maxHp * 100) + '%'; H.tHpLag.style.width = Math.max(0, t.hpShown / t.maxHp * 100) + '%';
      } else H.tPanel.hidden = true;
      H.btnTrans.classList.toggle('ready', LB.save.forms > p.form && p.ki >= p.maxKi * (LB.sk && LB.sk('b5') ? 0.15 : 0.3));
      H.btnTrans.classList.toggle('locked', LB.save.forms === 0);
      H.btnSpecial.classList.toggle('dim', p.ki < 25);
      [[H.btnPow, H.powLbl, F.power], [H.btnTech, H.techLbl, F.tech]].forEach(([btn, lbl, id]) => {
        const pw = LB.POWERS[id], cd = Math.max(0, p.powerCd[id] || 0);
        if (lbl.textContent !== pw.short) lbl.textContent = pw.short;
        btn.style.setProperty('--cd', (cd / (pw.cd * (1 - p.mastery * 0.06)) * 360) + 'deg');
        btn.classList.toggle('dim', cd > 0 || p.ki < pw.cost);
        btn.style.setProperty('--c', '#' + new T.Color(F.aura).getHexString());
      });
      // combo
      if (this.comboT > 0) { this.comboT -= rdt; if (this.comboT <= 0) this.combo = 0; }
      if (this.combo >= 3) {
        H.combo.classList.add('on');
        if (H.comboN._v !== this.combo) { H.comboN._v = this.combo; H.comboN.textContent = this.combo; H.comboN.classList.remove('pop'); void H.comboN.offsetWidth; H.comboN.classList.add('pop'); }
        const r = this.rank(); if (H.comboR._v !== r) { H.comboR._v = r; H.comboR.textContent = r; H.comboR.dataset.r = r; }
        H.combo.style.setProperty('--life', Math.max(0, this.comboT / 2.4));
      } else H.combo.classList.remove('on');
      H.speed.classList.toggle('on', p.state === 'rush' || p.state === 'dash' || (this.cine && this.cine.kind === 'transform') || !!this.clash);
    }

    update(rdt) {
      this.adapt(rdt);
      if (this.mode === 'paused' || this.mode === 'dialog') { this.updateCamera(0, rdt); return; }
      let dt = rdt;
      if (this.slowT > 0) { this.slowT -= rdt; dt *= this.slowS; }
      if (this.hitstopT > 0) { this.hitstopT -= rdt; dt *= 0.06; }
      if (this.wheel) dt *= 0.1; // ralenti pendant le choix d'une technique
      this.time += dt;
      if (this.timeStop) { this.timeStop.t += rdt; if (this.timeStop.t > this.timeStop.dur || !this.timeStop.by.alive) this.endTimeStop(); }
      if (this.mode === 'battle') { this.battleTime += dt; if (!this.wheel) this.controlPlayer(dt); }
      this.updateCine(dt);
      this.fighters.forEach(f => f.update(dt));
      for (let i = 0; i < this.fighters.length; i++) for (let j = i + 1; j < this.fighters.length; j++) {
        const a = this.fighters[i], b = this.fighters[j]; if (!a.alive || !b.alive || a.frozen === 'time' || b.frozen === 'time') continue;
        tv.subVectors(a.pos, b.pos); const d = tv.length(), m = 0.75 * (a.scale + b.scale);
        if (d < m && d > 0.001) { tv.multiplyScalar((m - d) / d * 0.5); a.pos.add(tv); b.pos.sub(tv); }
      }
      this.updateBlasts(dt); this.updateBeams(dt); this.updateClash(dt);
      LB.powers.update(dt);
      LB.world.update(this.timeStop ? 0 : dt, this.time, this.player ? this.player.pos : null);
      LB.fx.update(this.timeStop ? dt * 0.05 : dt, this.camera);
      this.updateCamera(dt, rdt);
      this.updateHUD(rdt);
      this.updatePops(rdt);
    }
    render() { this.renderer.render(this.scene, this.camera); }
  }
  LB.Game = Game;
})();
