// LIMIT BREAKER — moteur de combat : caméra, vagues, projectiles, rayons, choc de rayons, cinématiques
(function () {
  const T = THREE;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const tv = V(), tv2 = V(), tv3 = V();

  class Game {
    constructor(canvas) {
      const S = LB.save.settings;
      this.renderer = new T.WebGLRenderer({ canvas, antialias: S.quality >= 2, powerPreference: 'high-performance' });
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(62, 1, 0.1, 2000); LB.camera = this.camera;
      LB.fx = new LB.FX(this.scene, S.quality);
      LB.world = new LB.World(this.scene);
      this.time = 0; this.timeScale = 1; this.slowT = 0; this.hitstopT = 0; this.shakeA = 0;
      this.mode = 'title'; this.fighters = []; this.enemies = []; this.blasts = []; this.beams = [];
      this.camPos = V(0, 3, 10); this.camLook = V(0, 1, 0);
      this.dmgLayer = document.getElementById('dmgLayer'); this.dmgPool = [];
      this.hud = {
        pHp: document.getElementById('pHp'), pHpLag: document.getElementById('pHpLag'), pKi: document.getElementById('pKi'),
        pBp: document.getElementById('pBp'), pForm: document.getElementById('pForm'), pName: document.getElementById('pName'),
        tPanel: document.getElementById('tPanel'), tName: document.getElementById('tName'), tHp: document.getElementById('tHp'), tHpLag: document.getElementById('tHpLag'),
        wave: document.getElementById('waveLbl'), banner: document.getElementById('banner'), toast: document.getElementById('toast'),
        clash: document.getElementById('clashUI'), clashBar: document.getElementById('clashBar'), flash: document.getElementById('flash'),
        speed: document.getElementById('speedLines'), btnTrans: document.querySelector('[data-btn="trans"]'), btnSpecial: document.querySelector('[data-btn="special"]'),
      };
      this.bpShown = 0;
      this.resize(); window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 300));
    }

    setQuality(q) {
      const pr = [0.75, 1.25, 2][q];
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pr));
      this.resize();
    }
    resize() {
      const w = window.innerWidth, h = window.innerHeight;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, [0.75, 1.25, 2][LB.save.settings.quality]));
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h; this.camera.fov = w < h ? 75 : 62; this.camera.updateProjectionMatrix();
      LB.fx.setScale(h * this.renderer.getPixelRatio());
    }

    // ---------- Construction ----------
    playerLook() {
      const L = LB.save.look, O = LB.OUTFITS[L.outfit] || LB.OUTFITS.nuit;
      return Object.assign({}, O, { skin: LB.SKINS[L.skin] || LB.SKINS[0], hair: LB.HAIRS[L.hair].c, hairStyle: 'spiky', eyes: 0x3a2618 });
    }
    makePlayer() {
      const p = new LB.Fighter(this, { isPlayer: true, look: this.playerLook(), stats: LB.playerStats(), name: LB.save.name, startKi: 60 });
      p.maxKi = LB.playerStats().ki; p.ki = p.maxKi * 0.6;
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
      this.fighters.forEach(f => f.destroy());
      this.beams.forEach(b => { this.scene.remove(b.mesh); if (b.snd) b.snd.stop(); });
      this.blasts.forEach(b => { b.mesh.visible = false; });
      this.fighters = []; this.enemies = []; this.blasts = []; this.beams = []; this.player = null;
      this.clash = null; this.cine = null; this.battleOver = false; this.hud.clash.hidden = true;
      LB.fx.clear(); LB.audio.chargeLoop(false);
      this.timeScale = 1; this.slowT = 0;
    }

    // Vitrine (écran titre / menu héros)
    showcase(kind) {
      this.clearBattle();
      this.mode = 'title'; this.showKind = kind;
      LB.world.build(kind === 'hero' ? 'temple' : 'canyon');
      const p = this.makePlayer();
      p.pos.set(0, LB.world.groundY(0, 0), 0); p.yaw = 0; p.form = 0;
      if (kind === 'title') { const f = Math.min(LB.save.forms, 4); if (f) { p.form = f; p.applyFormLook(f); } p.setState('charge'); p.ki = p.maxKi; }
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
      this.waveI = -1; this.xpGained = 0; this.koCount = 0; this.battleTime = 0;
      this.camPos.set(0, 4, 30); this.camLook.set(0, 1, 0);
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
        e.vel.set(0, -6, 6); e.yaw = 0; e.aiT = 1.2 + i * 0.6;
        e.target = this.player;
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
      if (nearest || !p.target || !p.target.alive) {
        alive.sort((a, b) => a.distTo(p) - b.distTo(p)); p.target = alive[0];
      } else {
        const i = alive.indexOf(p.target); p.target = alive[(i + 1) % alive.length];
      }
    }

    requestToken(f) {
      if (f.boss) return true;
      if (f.hasToken) return true;
      const n = this.enemies.filter(e => e.alive && e.hasToken && !e.boss).length;
      return n < (this.cfg ? this.cfg.tokens || 2 : 2);
    }
    releaseToken(f) { f.hasToken = false; }

    // ---------- Projectiles ----------
    spawnBlast(owner, pos, vel, dmg, color) {
      const m = LB.fx.getBlast(color, 0.42);
      m.position.copy(pos);
      this.blasts.push({ owner, pos, vel, dmg, color, mesh: m, life: 1.8, target: owner.target });
    }
    updateBlasts(dt) {
      const W = LB.world;
      for (let i = this.blasts.length - 1; i >= 0; i--) {
        const b = this.blasts[i];
        b.life -= dt;
        if (b.target && b.target.alive) {
          b.target.chestV(tv).sub(b.pos).normalize().multiplyScalar(b.vel.length());
          b.vel.lerp(tv, Math.min(1, 1.6 * dt));
        }
        b.pos.addScaledVector(b.vel, dt); b.mesh.position.copy(b.pos);
        if (Math.random() < 0.6) LB.fx.emit({ pos: b.pos, color: b.color, count: 1, size: [0.35, 0.6], life: [0.1, 0.2] });
        let boom = false;
        for (const f of this.fighters) {
          if (!f.alive || f.team === b.owner.team) continue;
          if (f.chestV(tv).distanceTo(b.pos) < 0.85 * f.scale + 0.3) {
            f.receive(b.owner, { dmg: b.dmg, kind: 'blast', knock: b.vel.clone().normalize().multiplyScalar(5), stun: 0.22 });
            boom = true; break;
          }
        }
        const gy = W.groundY(b.pos.x, b.pos.z);
        if (!boom && (b.pos.y < gy || this.insideProp(b.pos))) { boom = true; W.blast(b.pos, 2.5, b.dmg * 0.8); }
        if (boom) { LB.fx.explode(b.pos, b.color, 1.2, gy); LB.audio.boom(0.3); }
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
      const b = { owner, dir: dir.clone(), len: 0, w: (0.32 + 0.4 * pow) * Math.sqrt(owner.scale), dmg: owner.stats.beam * owner.dmgMult * (0.7 + pow * 1.1),
        t: 0, dur: 1.15 + pow * 0.4, mesh: LB.fx.createBeam(color), hit: new Set(), color, origin: V(), boomT: 0, dead: false, pow };
      b.mesh.visible = true; b.snd = LB.audio.beamStart();
      owner.beam = b; owner.beamSnd = null;
      this.beams.push(b); this.shake(0.3);
      LB.fx.ring(owner.chestV(V()).addScaledVector(dir, 1), color, 0.5, 3, 0.3, { quat: new T.Quaternion().setFromUnitVectors(V(0, 0, 1), dir) });
    }
    beamOrigin(b) {
      const o = b.owner; o.chestV(b.origin); o.facing(tv); b.origin.addScaledVector(tv, 0.75 * o.scale); b.origin.y -= 0.05;
      return b.origin;
    }
    updateBeams(dt) {
      const W = LB.world;
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        const o = b.owner;
        const org = this.beamOrigin(b);
        if (!b.clash) {
          b.t += dt;
          const t = o.target;
          if (t && t.alive) { t.chestV(tv).sub(org).normalize(); b.dir.lerp(tv, Math.min(1, 1.1 * dt)).normalize(); }
          o.yaw = Math.atan2(b.dir.x, b.dir.z);
          b.len = Math.min(b.len + (o.isPlayer ? 160 : 95) * dt, 115);
          // sol
          const head = tv2.copy(org).addScaledVector(b.dir, b.len);
          let gy = W.groundY(head.x, head.z);
          if (head.y < gy) {
            let lo = 0, hi = b.len;
            for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; tv3.copy(org).addScaledVector(b.dir, m); if (tv3.y < W.groundY(tv3.x, tv3.z)) hi = m; else lo = m; }
            b.len = hi; head.copy(org).addScaledVector(b.dir, b.len); gy = W.groundY(head.x, head.z);
            b.boomT -= dt;
            if (b.boomT <= 0) { b.boomT = 0.1; LB.fx.explode(head, b.color, 2.5 + b.pow * 2, gy); LB.fx.crater(head.x, gy, head.z, 3 + b.pow * 3); LB.fx.rocks(head.clone(), W.rockColor, 3, 16); W.blast(head, 6, 60); this.shake(0.25); }
          }
          // combattants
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
              const hitOk = f.receive(o, { dmg: b.dmg, kind: 'beam', heavy: true, knock });
              if (hitOk) { LB.fx.explode(tv3, b.color, 3 + b.pow * 2); LB.audio.boom(2); this.shake(0.6); }
            }
          }
          // choc de rayons
          for (const c of this.beams) {
            if (c === b || c.clash || c.dead || c.owner.team === o.team || b.dead) continue;
            const oc = this.beamOrigin(c).clone();
            const D = org.distanceTo(oc);
            const ha = V().copy(org).addScaledVector(b.dir, Math.min(b.len, D));
            const hb = V().copy(oc).addScaledVector(c.dir, Math.min(c.len, D));
            const crossed = b.len + c.len >= D * 0.92;
            if (b.dir.dot(c.dir) < -0.75 && (crossed || ha.distanceTo(hb) < (b.w + c.w) * 2.5 + 3)) this.startClash(b, c);
          }
          W.blast(V().copy(org).addScaledVector(b.dir, b.len), 3 + b.w * 2, 25 * dt * 10);
          if (b.t > b.dur || !o.alive || o.state === 'hitstun' || o.state === 'tumble') this.endBeam(b);
        }
        if (!b.dead) {
          b.mesh.position.copy(org);
          b.mesh.quaternion.setFromUnitVectors(tv.set(0, 0, 1), b.dir);
          const fade = b.clash ? 1 : Math.min(1, (b.dur - b.t) * 5);
          b.mesh.setBeam(b.len, b.w * Math.max(0.2, fade), this.time);
          const h = V().copy(org).addScaledVector(b.dir, b.len);
          LB.fx.emit({ pos: h, color: b.color, count: 3, speed: 9, size: [0.5, 1.4], life: [0.1, 0.3], drag: 4 });
          if (Math.random() < 0.5) LB.fx.emit({ pos: V().copy(org).addScaledVector(b.dir, Math.random() * b.len), color: 0xffffff, count: 1, speed: 3, size: [0.2, 0.4], life: [0.1, 0.25] });
        } else this.beams.splice(i, 1);
      }
    }
    endBeam(b) {
      if (b.dead) return; b.dead = true;
      this.scene.remove(b.mesh); if (b.snd) b.snd.stop();
      b.owner.beam = null; if (b.owner.state === 'beamFire' || b.owner.state === 'clash') b.owner.setState('free');
    }

    startClash(a, b) {
      const p = a.owner.isPlayer ? a : b.owner.isPlayer ? b : null;
      if (!p) return;
      const e = p === a ? b : a;
      p.clash = e.clash = true;
      this.clash = { p, e, k: 0.5, t: 0 };
      p.owner.setState('clash'); e.owner.setState('clash');
      this.hud.clash.hidden = false; this.showBanner('CHOC DE RAYONS !', 'wave');
      LB.audio.boom(2); this.shake(0.8);
    }
    clashPush(f) {
      if (!this.clash || !f.isPlayer) return;
      this.clash.k = Math.min(1, this.clash.k + 0.032);
      LB.audio.blast();
    }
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
      LB.fx.flash(pt, 0xffffff, 2);
      this.shake(0.12);
      this.hud.clashBar.style.width = (C.k * 100) + '%';
      const end = (winner) => {
        this.clash = null; this.hud.clash.hidden = true;
        C.p.clash = C.e.clash = false; this.endBeam(C.p); this.endBeam(C.e);
        if (winner === 'p') {
          LB.fx.explode(E.chestV(V()), C.p.color, 6); E.receive(P, { dmg: C.p.dmg * 1.6 + C.e.dmg * 0.4, kind: 'beam', heavy: true, knock: C.p.dir.clone().multiplyScalar(35).setY(8) });
          this.showBanner('VICTOIRE DU CHOC !', 'wave');
        } else if (winner === 'e') {
          LB.fx.explode(P.chestV(V()), C.e.color, 6); P.receive(E, { dmg: C.e.dmg * 1.3 + C.p.dmg * 0.3, kind: 'beam', heavy: true, knock: C.e.dir.clone().multiplyScalar(30).setY(8) });
        } else {
          LB.fx.explode(pt, 0xffffff, 8, LB.world.groundY(pt.x, pt.z)); P.vel.copy(C.p.dir).multiplyScalar(-20); E.vel.copy(C.e.dir).multiplyScalar(-20);
        }
        LB.audio.boom(3); this.shake(1); this.flash(0.8);
      };
      if (C.k >= 0.97) end('p'); else if (C.k <= 0.03) end('e'); else if (C.t > 9) end('n');
    }

    // ---------- Événements de combat ----------
    perfectGuard(p, att) {
      this.popText(p.chestV(V()), 'PARADE !', '#7fe0ff');
      LB.audio.vanish(); this.slow(0.3, 0.35);
      att.setState('hitstun'); att.stunT = 0.9;
      att.facing(tv).multiplyScalar(-2.2 * att.scale); p.pos.copy(att.pos).add(tv); p.vel.set(0, 0, 0); p.setState('free'); p.invuln = 0.4;
      p.ki = Math.min(p.maxKi, p.ki + 10);
      LB.fx.emit({ pos: p.chestV(V()), color: 0x7fe0ff, count: 20, speed: 8, size: [0.3, 0.8], life: [0.2, 0.4] });
    }
    onDamage(v, att) {
      const C = this.cfg; if (!C) return;
      if (v.isPlayer && C.finale && !this.ultEvent && v.hp < v.maxHp * 0.4) this.ultimateEvent();
      if (!v.isPlayer && v.type === 'vorathX' && !v.phased && v.hp < v.maxHp * 0.5) this.bossPhase(v);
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
      this.xpGained += f.def.xp * (f.def.boss ? 1 : (this.cfg.scale || 1));
      if (!f.def.boss) this.popText(f.chestV(V()), `+${Math.round(f.def.xp * (this.cfg.scale || 1))} XP`, '#ffd040');
      if (this.player.target === f) this.retarget(true);
      if (this.enemies.every(e => !e.alive)) {
        if (this.waveI < this.cfg.waves.length - 1) {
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
      this.fighters.forEach(f => { if (f !== p) f.frozen = true; });
      this.blasts.forEach(b => { b.mesh.visible = false; }); this.blasts = [];
    }
    bossPhase(v) {
      v.phased = true;
      this.cine = { kind: 'phase', t: 0, f: v, applied: false };
      this.fighters.forEach(f => { if (f !== v) f.frozen = true; });
      v.setState('charge'); v.aiChargeT = 99;
      this.showBanner('Vorath libère sa vraie puissance !', 'boss');
    }
    ultimateEvent() {
      this.ultEvent = true;
      const p = this.player;
      this.fighters.forEach(f => { f.frozen = true; });
      LB.ui.dialog([['hero', 'Non... pas maintenant... pas comme ça...'], ['oru', 'Kaen ! Ta limite n\'existe que dans ta tête !'], ['hero', '...Je la vois. La limite.'], ['hero', 'Et je passe AU-DELÀ !']], () => {
        this.fighters.forEach(f => { f.frozen = false; });
        if (LB.save.forms < 4) { LB.save.forms = 4; LB.writeSave(); }
        p.hp = Math.max(p.hp, p.maxHp * 0.75); p.ki = p.maxKi;
        p.nextForm = 4; p.setState('transform'); this.startTransformCine(p, true); LB.audio.transform();
      });
    }
    updateCine(dt) {
      const C = this.cine; if (!C) return;
      C.t += dt;
      const f = C.f; const dur = C.big ? 2.6 : C.kind === 'phase' ? 2.2 : 1.5;
      const c = f.chestV(V());
      if (C.kind === 'transform') {
        if (Math.random() < 0.6) LB.fx.emit({ pos: V(c.x + rnd(-3, 3), c.y + rnd(-1, 3), c.z + rnd(-3, 3)), vel: V(), color: LB.FORMS[f.nextForm].aura, count: 2, size: [0.2, 0.5], life: [0.3, 0.5] });
        this.shake(C.big ? 0.12 : 0.06);
        if (!C.applied && C.t > dur * 0.62) {
          C.applied = true; f.setForm(f.nextForm); this.flash(1);
          const gy = LB.world.groundY(f.pos.x, f.pos.z);
          LB.fx.ring(V(f.pos.x, gy + 0.3, f.pos.z), LB.FORMS[f.form].aura, 1, C.big ? 30 : 16, 0.8, { ground: true });
          LB.fx.ring(c, 0xffffff, 1, C.big ? 18 : 10, 0.5);
          LB.fx.sphere(c, LB.FORMS[f.form].aura, 1, C.big ? 12 : 6, 0.6, 0.8);
          LB.fx.rocks(V(f.pos.x, gy + 0.2, f.pos.z), LB.world.rockColor, 14, 22);
          if (f.pos.y - gy < 3) LB.fx.crater(f.pos.x, gy, f.pos.z, C.big ? 9 : 5);
          LB.world.blast(f.pos, C.big ? 20 : 10, 999);
          this.shake(1);
          this.showBanner(LB.FORMS[f.form].name, 'form');
        }
        if (C.t > dur) { this.cine = null; f.setState('free'); this.fighters.forEach(x => { x.frozen = false; }); }
      } else if (C.kind === 'phase') {
        this.shake(0.08);
        if (!C.applied && C.t > 1.3) {
          C.applied = true; f.mult = 1.35; f.applyFormLook(0); f.rig.setHairColor(0xff2040, 0.5);
          this.flash(0.8); LB.fx.ring(c, f.kiColor, 1, 14, 0.5); LB.fx.sphere(c, f.kiColor, 1, 8, 0.6); LB.audio.boom(3);
        }
        if (C.t > dur) { this.cine = null; f.setState('free'); f.aiChargeT = 0; this.fighters.forEach(x => { x.frozen = false; }); }
      }
    }

    // ---------- Effets d'écran ----------
    hitstop(t) { this.hitstopT = Math.max(this.hitstopT, t); }
    shake(a) { this.shakeA = Math.max(this.shakeA, a); }
    slow(t, s) { this.slowT = t; this.slowS = s; }
    flash(a) { const f = this.hud.flash; f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; }); }
    showBanner(txt, kind) {
      this.lastBanner = [txt, kind];
      if (this.mode === 'dialog' || (LB.ui && LB.ui.cur === 'dialog')) return;
      const b = this.hud.banner; b.textContent = txt; b.className = 'banner show ' + kind;
      clearTimeout(this.bannerT); this.bannerT = setTimeout(() => { b.className = 'banner ' + kind; }, kind === 'ko' || kind === 'win' ? 2400 : 1500);
    }
    toast(txt) { const t = this.hud.toast; t.textContent = txt; t.classList.add('show'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('show'), 1400); }
    dmgNumber(pos, v, color, big) { this.popText(pos, Math.round(v).toString(), color, big ? 1.5 : 1); }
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

    // ---------- Boucle ----------
    controlPlayer(dt) {
      const I = LB.input, p = this.player;
      if (!p || !p.alive || this.cine || this.battleOver) { if (p) { p.moveIn.set(0, 0, 0); p.vertIn = 0; } return; }
      const s = I.stick();
      const f = tv.subVectors(this.camLook, this.camPos).setY(0).normalize();
      const r = tv2.set(-f.z, 0, f.x);
      p.moveIn.set(0, 0, 0).addScaledVector(f, s.y).addScaledVector(r, s.x);
      p.vertIn = (I.held.up ? 1 : 0) - (I.held.down ? 1 : 0);
      if (I.pressed.up && p.grounded && p.canAct()) p.vel.y = 14;
      if (I.pressed.atk) p.tryAttack();
      if (I.held.ki) p.kiBlast();
      if (I.held.guard && p.state !== 'guard' && p.canAct()) p.guardOn();
      if (!I.held.guard && p.state === 'guard') p.guardOff();
      if (I.held.charge && p.state !== 'charge' && (p.canAct() || p.state === 'guard')) p.chargeOn();
      if (!I.held.charge && p.state === 'charge') p.chargeOff();
      if (I.pressed.special) p.beamPress();
      if (!I.held.special && p.state === 'beamCharge') p.beamRelease();
      if (I.pressed.dash) p.dash(p.moveIn.lengthSq() > 0.09 ? p.moveIn.clone().add(V(0, p.vertIn * 0.6, 0)) : null);
      if (I.pressed.trans) p.transformPress();
      if (I.pressed.target) this.retarget(false);
    }

    updateCamera(dt, rdt) {
      const p = this.player; if (!p) return;
      const pc = p.chestV(V());
      let desired, look;
      if (this.mode === 'title') {
        const k = this.showKind === 'hero';
        const a = this.time * (k ? 0.12 : 0.18) + (k ? 0.6 : 0);
        const R = k ? 3.4 : 4.2;
        desired = V(pc.x + Math.sin(a) * R, pc.y + (k ? 0.1 : 0.4), pc.z + Math.cos(a) * R);
        const side = k ? 1.0 : -1.3; // décale le héros hors des panneaux
        look = pc.clone().add(V(Math.cos(a) * side, k ? 0.05 : 0.1, -Math.sin(a) * side));
      } else if (this.cine && (this.cine.kind === 'transform' || this.cine.kind === 'phase')) {
        const f = this.cine.f, c = f.chestV(V()); const a = this.cine.t * 0.8 + (this.cine.a0 = this.cine.a0 ?? Math.atan2(this.camPos.x - c.x, this.camPos.z - c.z));
        const R = (this.cine.big ? 4.2 : 3.6) * f.scale + this.cine.t * 0.8;
        desired = V(c.x + Math.sin(a) * R, c.y + 0.2 - this.cine.t * 0.15, c.z + Math.cos(a) * R); look = c.clone().add(V(0, 0.2 * f.scale, 0));
      } else {
        const t = p.target && p.target.alive ? p.target : null;
        let d;
        if (t) { d = t.chestV(V()).sub(pc); } else { d = p.facing(V()); }
        const dist3 = d.length();
        const hd = V(d.x, 0, d.z); if (hd.lengthSq() < 0.01) p.facing(hd); hd.normalize();
        const right = V(-hd.z, 0, hd.x);
        const back = 4.4 + (t ? Math.min(2.5, dist3 * 0.035) : 0) + (p.state === 'charge' ? 1.0 : 0);
        desired = pc.clone().addScaledVector(hd, -back).addScaledVector(right, 0.9); desired.y += 1.1;
        if (t) desired.y -= Math.max(-3, Math.min(4, (t.pos.y - p.pos.y) * 0.3));
        look = pc.clone();
        if (t) { tv3.copy(t.chestV(V())).sub(pc); if (tv3.length() > 14) tv3.setLength(14); look.addScaledVector(tv3, 0.5); }
        else look.addScaledVector(hd, 4);
        if (this.clash) { desired.addScaledVector(right, 2); desired.y += 1; }
      }
      const gy = LB.world.groundY(desired.x, desired.z);
      if (desired.y < gy + 0.5) desired.y = gy + 0.5;
      const far = Math.min(3, this.camPos.distanceTo(desired) / 4);
      const k1 = 1 - Math.exp(-(this.mode === 'title' ? 3 : 7 + far * 6) * rdt), k2 = 1 - Math.exp(-10 * rdt);
      this.camPos.lerp(desired, k1); this.camLook.lerp(look, k2);
      this.shakeA *= Math.exp(-rdt * 6);
      const sh = this.shakeA * 0.35;
      this.camera.position.copy(this.camPos).add(V(rnd(-sh, sh), rnd(-sh, sh), rnd(-sh, sh)));
      this.camera.lookAt(this.camLook);
    }

    updateHUD(rdt) {
      const p = this.player, H = this.hud; if (!p || this.mode !== 'battle') return;
      p.hpShown += (p.hp - p.hpShown) * Math.min(1, rdt * 3);
      H.pHp.style.width = Math.max(0, p.hp / p.maxHp * 100) + '%';
      H.pHpLag.style.width = Math.max(0, p.hpShown / p.maxHp * 100) + '%';
      H.pKi.style.width = (p.ki / p.maxKi * 100) + '%';
      const bp = LB.basePower() * LB.FORMS[p.form].bp * (0.8 + 0.4 * p.ki / p.maxKi);
      this.bpShown += (bp - this.bpShown) * Math.min(1, rdt * 6);
      H.pBp.textContent = Math.round(this.bpShown).toLocaleString('fr-FR');
      H.pForm.textContent = LB.FORMS[p.form].short; H.pForm.style.setProperty('--fc', '#' + new T.Color(LB.FORMS[p.form].aura).getHexString());
      const t = p.target;
      if (t && (t.alive || t.hp > 0)) {
        H.tPanel.hidden = false; H.tName.textContent = t.name;
        t.hpShown += (t.hp - t.hpShown) * Math.min(1, rdt * 3);
        H.tHp.style.width = Math.max(0, t.hp / t.maxHp * 100) + '%'; H.tHpLag.style.width = Math.max(0, t.hpShown / t.maxHp * 100) + '%';
      } else H.tPanel.hidden = true;
      const canT = LB.save.forms > 0 && (p.form < LB.save.forms ? p.ki >= p.maxKi * 0.3 : true);
      H.btnTrans.classList.toggle('ready', canT && p.form < LB.save.forms);
      H.btnTrans.classList.toggle('locked', LB.save.forms === 0);
      H.btnSpecial.classList.toggle('dim', p.ki < 25);
      H.speed.classList.toggle('on', p.state === 'rush' || p.state === 'dash' || (this.cine && this.cine.kind === 'transform') || !!this.clash);
    }

    update(rdt) {
      if (this.mode === 'paused' || this.mode === 'dialog' || this.mode === 'menu-frozen') { this.updateCamera(0, rdt); return; }
      let dt = rdt;
      if (this.slowT > 0) { this.slowT -= rdt; dt *= this.slowS; }
      if (this.hitstopT > 0) { this.hitstopT -= rdt; dt *= 0.06; }
      this.time += dt;
      if (this.mode === 'battle') { this.battleTime += dt; this.controlPlayer(dt); }
      this.updateCine(dt);
      this.fighters.forEach(f => f.update(dt));
      // séparation des corps
      for (let i = 0; i < this.fighters.length; i++) for (let j = i + 1; j < this.fighters.length; j++) {
        const a = this.fighters[i], b = this.fighters[j]; if (!a.alive || !b.alive) continue;
        tv.subVectors(a.pos, b.pos); const d = tv.length(), m = 0.75 * (a.scale + b.scale);
        if (d < m && d > 0.001) { tv.multiplyScalar((m - d) / d * 0.5); a.pos.add(tv); b.pos.sub(tv); }
      }
      this.updateBlasts(dt); this.updateBeams(dt); this.updateClash(dt);
      LB.world.update(dt, this.time, this.player ? this.player.pos : null);
      LB.fx.update(dt, this.camera);
      this.updateCamera(dt, rdt);
      this.updateHUD(rdt);
      this.updatePops(rdt);
    }
    render() { this.renderer.render(this.scene, this.camera); }
  }
  LB.Game = Game;
})();
