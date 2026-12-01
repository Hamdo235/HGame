// LIMIT BREAKER — combattants (joueur + IA) : déplacement, combos, ki, rayons, garde, transformations
(function () {
  const T = THREE;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const V = () => new T.Vector3();
  const tv = V(), tv2 = V(), tv3 = V();

  let shadowTex = null;
  function blobShadow() {
    if (!shadowTex) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
      const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); shadowTex = new T.CanvasTexture(c);
    }
    const g = new T.CircleGeometry(0.8, 20); g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    m.renderOrder = 1; return m;
  }

  class Fighter {
    constructor(game, o) {
      this.game = game; this.isPlayer = !!o.isPlayer; this.team = this.isPlayer ? 0 : 1;
      this.def = o.def || null; this.name = o.name;
      this.scale = o.scale || 1;
      this.rig = LB.buildCharacter(o.look);
      this.rig.root.scale.setScalar(this.scale);
      this.root = this.rig.root;
      game.scene.add(this.root);
      this.kiColor = o.kiColor || 0x8fd8ff;
      const F0 = LB.FORMS[0];
      this.aura = LB.fx.createAura(this.isPlayer ? F0.aura : this.kiColor, this.isPlayer ? F0.aura2 : 0xffffff);
      this.root.add(this.aura);
      this.bolt = LB.fx.createLightning(0xbfe8ff); this.root.add(this.bolt);
      this.shadow = blobShadow(); game.scene.add(this.shadow);
      this.pos = V(); this.vel = V(); this.yaw = 0;
      this.stats = o.stats;
      this.maxHp = this.hp = o.stats.hp; this.maxKi = o.stats.ki; this.ki = o.startKi !== undefined ? o.startKi : this.maxKi * 0.5;
      this.hpShown = this.hp;
      this.form = 0; this.state = 'free'; this.st = 0; this.combo = 0; this.comboMax = this.isPlayer ? 5 : (this.def ? this.def.combo : 3);
      this.target = null; this.alive = true; this.dead = false; this.invuln = 0; this.frozen = false;
      this.blastCd = 0; this.dashCd = 0; this.blastHand = 0; this.runPh = 0;
      this.moveIn = V(); this.vertIn = 0;
      this.aiT = rnd(0.5, 1.5); this.intent = 'circle'; this.circleDir = Math.random() > 0.5 ? 1 : -1; this.hasToken = false;
      this.mult = 1; // multiplicateur de phase pour les boss
      this.beam = null; this.beamPow = 0; this.chargeSnd = false;
      this.boltT = 0;
      this.applyFormLook(0, true);
    }

    get F() { return this.isPlayer ? LB.FORMS[this.form] : null; }
    get dmgMult() { return (this.isPlayer ? this.F.dmg : this.mult); }
    get spdMult() { return (this.isPlayer ? this.F.spd : 1 + (this.mult - 1) * 0.3); }
    get defMult() { return (this.isPlayer ? this.F.def : 1 + (this.mult - 1) * 0.5); }
    get chest() { return tv3.set(this.pos.x, this.pos.y + 1.2 * this.scale, this.pos.z); }
    chestV(out) { return out.set(this.pos.x, this.pos.y + 1.2 * this.scale, this.pos.z); }
    get grounded() { return this.pos.y <= LB.world.groundY(this.pos.x, this.pos.z) + 0.06; }
    canAct() { return this.alive && !this.frozen && (this.state === 'free' || this.state === 'blast'); }
    facing(out) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
    distTo(f) { return this.pos.distanceTo(f.pos); }

    setState(s) {
      if (this.state === 'charge' && s !== 'charge' && this.isPlayer) LB.audio.chargeLoop(false);
      if (this.state === 'beamCharge' && s !== 'beamFire' && this.beamSnd) { this.beamSnd.stop(); this.beamSnd = null; }
      this.state = s; this.st = 0;
    }

    applyFormLook(i, instant) {
      const r = this.rig;
      if (this.isPlayer) {
        const F = LB.FORMS[i];
        r.setHairColor(F.hair || r.baseHair.getHex(), F.glow);
        r.setEyes(F.eyes || r.baseEyes);
        this.aura.material.uniforms.color.value.set(F.aura); this.aura.material.uniforms.color2.value.set(F.aura2);
        this.bolt.material.color.set(i === 4 ? 0xffffff : i === 3 ? 0xe0a0ff : 0xbfe8ff);
        this.formFlare = F.flare;
      } else {
        this.formFlare = this.mult > 1 ? 0.7 : 0;
      }
    }

    // ---------- Actions ----------
    tryAttack() {
      if (this.state === 'attack') { this.queued = true; return; }
      if (this.state === 'clash') { this.game.clashPush(this); return; }
      if (!this.canAct()) return;
      const t = this.target;
      if (t && t.alive) {
        const d = this.distTo(t);
        if (d > 2.6 * Math.max(1, t.scale * 0.8) && d < 45) { this.setState('rush'); LB.audio.whoosh(); return; }
      }
      this.startCombo(0);
    }
    startCombo(step) {
      this.setState('attack'); this.combo = step; this.hitDone = false; this.queued = !this.isPlayer && step < this.comboMax - 1;
      if (this.target) { this.chestV(tv); this.target.chestV(tv2); tv2.sub(tv).normalize(); this.vel.copy(tv2).multiplyScalar(7); }
      LB.audio.whoosh();
    }
    kiBlast() {
      if (!this.canAct() || this.blastCd > 0 || this.ki < 4) return;
      this.ki -= 4; this.blastCd = this.isPlayer ? 0.17 : 0.28;
      this.setState('blast'); this.blastHand ^= 1;
      const hand = this.blastHand ? this.rig.J.handL : this.rig.J.handR;
      this.root.updateMatrixWorld(); hand.getWorldPosition(tv);
      this.facing(tv2).multiplyScalar(0.6); tv.add(tv2);
      const dir = V();
      if (this.target) { this.target.chestV(dir).sub(tv).normalize(); } else this.facing(dir);
      const dmg = this.stats.blast * this.dmgMult;
      this.game.spawnBlast(this, tv.clone(), dir.multiplyScalar(62), dmg, this.isPlayer ? (this.form ? LB.FORMS[this.form].aura : 0x8fd8ff) : this.kiColor);
      LB.audio.blast();
    }
    beamPress() {
      if (!this.canAct() || this.ki < 25) { if (this.isPlayer && this.ki < 25) this.game.toast('Pas assez de ki'); return; }
      this.setState('beamCharge'); this.beamPow = 0;
      if (!this.isPlayer && !this.game.beamHint) { this.game.beamHint = true; this.game.toast('Rayon en approche ! Maintiens SPÉCIAL pour le contrer'); }
    }
    beamRelease() {
      if (this.state !== 'beamCharge') return;
      if (this.st < 0.25) { this.setState('free'); return; }
      const p = this.beamPow;
      this.ki = Math.max(0, this.ki - (25 + 15 * p));
      this.setState('beamFire');
      const dir = V();
      if (this.target) { this.target.chestV(dir).sub(this.chestV(tv)).normalize(); } else this.facing(dir);
      this.game.fireBeam(this, dir, p);
    }
    guardOn() { if (this.canAct() || this.state === 'charge') { this.setState('guard'); this.guardStart = this.game.time; } }
    guardOff() { if (this.state === 'guard') this.setState('free'); }
    chargeOn() { if (this.canAct() || this.state === 'guard') this.setState('charge'); }
    chargeOff() { if (this.state === 'charge') this.setState('free'); }
    dash(dir) {
      if (!this.alive || this.frozen || this.dashCd > 0 || this.ki < 6) return;
      if (!['free', 'blast', 'guard', 'charge', 'hitstun'].includes(this.state)) return;
      if (this.state === 'hitstun' && (!this.isPlayer || this.ki < 20)) return;
      this.ki -= this.state === 'hitstun' ? 20 : 6; this.dashCd = 0.35;
      LB.fx.emit({ pos: this.chestV(V()), color: this.auraColor(), count: 16, speed: 4, size: [0.6, 1.2], life: [0.2, 0.4], spread: 0.6 });
      if (dir && dir.lengthSq() > 0.09) {
        this.setState('dash'); this.vel.copy(dir).normalize().multiplyScalar(62); this.invuln = 0.22;
      } else if (this.target && this.target.alive) {
        // téléportation derrière la cible
        const t = this.target; t.facing(tv).multiplyScalar(-2.4 * Math.max(1, t.scale * 0.9));
        this.pos.copy(t.pos).add(tv); this.pos.y += 0.2;
        const gy = LB.world.groundY(this.pos.x, this.pos.z); if (this.pos.y < gy) this.pos.y = gy;
        this.vel.set(0, 0, 0); this.invuln = 0.3; this.setState('free');
        this.yaw = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
        LB.fx.emit({ pos: this.chestV(V()), color: 0xffffff, count: 14, speed: 6, size: [0.3, 0.6], life: [0.15, 0.3] });
      } else return;
      LB.audio.vanish();
    }
    transformPress() {
      if (!this.isPlayer || !this.canAct()) return;
      const max = LB.save.forms;
      if (this.form < max) {
        if (this.ki < this.maxKi * 0.3) { this.game.toast('Il faut 30% de ki pour l\'Éveil'); return; }
        this.nextForm = this.form + 1; this.setState('transform'); this.game.startTransformCine(this);
        LB.audio.transform();
      } else if (this.form > 0) {
        this.setForm(0); this.game.toast('Retour à la forme de base');
      } else this.game.toast('Aucun Éveil débloqué pour l\'instant');
    }
    setForm(i) {
      this.form = i; this.applyFormLook(i);
      const c = this.chestV(V());
      LB.fx.ring(c, LB.FORMS[i].aura, 0.5, i ? 9 : 4, 0.5);
      LB.fx.emit({ pos: c, color: LB.FORMS[i].aura, count: 50, speed: 14, size: [0.4, 1.2], life: [0.3, 0.8], drag: 3 });
    }
    auraColor() { return this.isPlayer ? LB.FORMS[this.form].aura : this.kiColor; }

    // ---------- Réception des coups ----------
    receive(att, o) {
      if (!this.alive || this.invuln > 0 || this.state === 'transform') return false;
      const G = this.game;
      this.chestV(tv);
      // sixième sens (forme ultime)
      if (this.isPlayer && this.F.sense && o.kind !== 'beam' && Math.random() < this.F.sense && this.state !== 'hitstun' && this.state !== 'tumble') {
        const side = V().set(-(att.pos.z - this.pos.z), 0, att.pos.x - this.pos.x).normalize().multiplyScalar(Math.random() > 0.5 ? 1.6 : -1.6);
        this.pos.add(side); this.invuln = 0.25; G.popText(tv, 'ESQUIVE', '#e8f0ff'); LB.audio.vanish();
        LB.fx.emit({ pos: tv.clone(), color: 0xdfe9f4, count: 10, speed: 5, size: [0.3, 0.7], life: [0.15, 0.3] });
        return false;
      }
      let dmg = o.dmg * (0.9 + Math.random() * 0.2) / this.defMult;
      if (!this.isPlayer) dmg *= 1; else dmg *= [0.65, 1, 1.4][LB.save.settings.diff];
      // garde
      if (this.state === 'guard' && o.kind !== 'beam') {
        att.facing(tv2);
        const toAtt = V().subVectors(att.pos, this.pos).setY(0).normalize();
        this.facing(tv2);
        if (tv2.dot(toAtt) > -0.2) {
          if (this.isPlayer && o.kind === 'melee' && G.time - this.guardStart < 0.22) {
            G.perfectGuard(this, att); return false;
          }
          if (o.heavy && !this.isPlayer) { // brise-garde
            this.setState('hitstun'); this.stunT = 0.8; G.popText(tv, 'GARDE BRISÉE', '#ffd040');
          } else {
            dmg *= 0.15; this.vel.addScaledVector(toAtt, -4);
            LB.fx.emit({ pos: tv.clone().addScaledVector(toAtt, 0.6), color: 0x9fd8ff, count: 8, speed: 6, size: [0.3, 0.6], life: [0.1, 0.2] });
            LB.audio.guard(); this.hp -= dmg; G.dmgNumber(tv, dmg, '#9fc8ff');
            if (this.hp <= 0) this.die(att);
            return true;
          }
        }
      }
      this.hp -= dmg;
      G.dmgNumber(tv, dmg, this.isPlayer ? '#ff6060' : (o.heavy ? '#ffd040' : '#ffffff'), o.heavy);
      LB.fx.hitSpark(tv.clone(), att.auraColor(), o.heavy);
      LB.audio.hit(o.heavy);
      G.hitstop(o.heavy ? 0.11 : 0.045); G.shake(o.heavy ? 0.5 : 0.15);
      if (this.state === 'charge' || this.state === 'beamCharge' || this.state === 'guard') this.setState('free');
      if (this.state === 'beamFire' && this.beam) this.beam.dur = 0;
      if (this.hp <= 0) { this.die(att, o); return true; }
      if (o.heavy) {
        this.setState('tumble'); this.stunT = 1.0;
        this.vel.copy(o.knock || V()); this.invuln = 0.2;
      } else {
        this.setState('hitstun'); this.stunT = o.stun || 0.32;
        if (o.knock) this.vel.copy(o.knock); else this.vel.multiplyScalar(0.2);
      }
      G.onDamage(this, att);
      return true;
    }

    die(att, o) {
      this.hp = 0; this.alive = false; this.setState('ko');
      this.vel.copy((o && o.knock) || V()).multiplyScalar(0.7); this.vel.y = Math.max(this.vel.y, 6);
      this.game.onKO(this, att);
    }

    // ---------- Mise à jour ----------
    update(dt) {
      const G = this.game, W = LB.world;
      if (this.frozen) { this.animate(dt * 0.15); return; }
      this.st += dt;
      this.invuln = Math.max(0, this.invuln - dt); this.blastCd -= dt; this.dashCd -= dt;
      if (this.isPlayer && this.form > 0 && this.state !== 'transform') {
        this.ki -= LB.FORMS[this.form].drain * dt;
        if (this.ki <= 0) { this.ki = 0; this.setForm(0); G.toast('Ki épuisé · retour à la forme de base'); }
      } else if (this.state !== 'charge' && this.alive) this.ki = Math.min(this.maxKi, this.ki + (this.isPlayer ? 1.2 : 2.5) * dt);
      if (!this.isPlayer && this.alive) this.ai(dt);

      const t = this.target;
      const S = this.stats.speed * this.spdMult;
      let damp = 8;
      switch (this.state) {
        case 'free': case 'blast': {
          const k = this.state === 'blast' ? 0.45 : 1;
          tv.copy(this.moveIn).multiplyScalar(S * k); tv.y = this.vertIn * S * 0.75 * k;
          this.vel.lerp(tv, 1 - Math.exp(-9 * dt));
          if (this.state === 'blast' && this.st > 0.16) this.setState('free');
          damp = 0; break;
        }
        case 'rush': {
          if (!t || !t.alive) { this.setState('free'); break; }
          t.chestV(tv); this.chestV(tv2); const d = tv.distanceTo(tv2);
          tv.sub(tv2).normalize();
          this.vel.copy(tv).multiplyScalar(48 * Math.max(1, this.spdMult * 0.9));
          if (Math.random() < 0.7) LB.fx.emit({ pos: tv2.clone(), color: this.auraColor(), count: 2, speed: 1, size: [0.5, 1], life: [0.15, 0.3] });
          if (d < 1.9 * Math.max(1, t.scale * 0.85)) this.startCombo(0);
          else if (this.st > 0.9) this.setState('free');
          damp = 0; break;
        }
        case 'dash': damp = 0; if (this.st > 0.22) { this.setState('free'); this.vel.multiplyScalar(0.3); } break;
        case 'attack': {
          const as = this.isPlayer ? this.stats.aspd * Math.min(1.25, this.spdMult) : 0.9;
          const last = this.combo >= this.comboMax - 1;
          const dur = (last ? 0.42 : 0.27) / as, hitT = (last ? 0.16 : 0.09) / as;
          if (t && t.alive) {
            t.chestV(tv); this.chestV(tv2); const d = tv.distanceTo(tv2);
            const want = 1.45 * Math.max(1, t.scale * 0.85);
            if (d > want) { tv.sub(tv2).normalize(); this.vel.lerp(tv.multiplyScalar(Math.min(18, (d - want) * 10)), 0.4); }
          }
          if (!this.hitDone && this.st >= hitT) { this.hitDone = true; this.meleeHit(last); }
          if (this.st >= dur) {
            if (this.queued && !last) this.startCombo(this.combo + 1);
            else { this.setState('free'); if (!this.isPlayer) this.endAttack(); }
          }
          damp = 10; break;
        }
        case 'windup': damp = 6; if (this.st > (this.def && this.def.boss ? 0.3 : 0.42)) this.afterWindup(); break;
        case 'guard': damp = 10; if (!this.isPlayer && this.st > this.aiGuardT) this.setState('free'); break;
        case 'charge': {
          damp = 10;
          this.ki = Math.min(this.maxKi, this.ki + this.stats.chargeRate * dt);
          if (this.isPlayer) LB.audio.chargeLoop(true, this.ki / this.maxKi);
          const gy = W.groundY(this.pos.x, this.pos.z);
          if (Math.random() < 0.5) LB.fx.emit({ pos: V(this.pos.x + rnd(-3, 3), gy + 0.2, this.pos.z + rnd(-3, 3)), color: this.auraColor(), count: 1, up: 6, size: [0.15, 0.35], life: [0.5, 1] });
          if (this.pos.y - gy < 1 && Math.random() < 0.15) LB.fx.rocks(V(this.pos.x + rnd(-3, 3), gy + 0.1, this.pos.z + rnd(-3, 3)), W.rockColor, 1, 5);
          if (this.isPlayer) G.shake(0.04);
          if (!this.isPlayer && this.st > this.aiChargeT) this.setState('free');
          break;
        }
        case 'beamCharge': {
          damp = 10; this.beamPow = Math.min(1, this.st / 1.4);
          this.root.updateMatrixWorld(); this.rig.J.handR.getWorldPosition(tv);
          LB.fx.emit({ pos: tv, color: this.auraColor(), count: 2, speed: 2, size: [0.3, 0.6 + this.beamPow], life: [0.1, 0.2] });
          if (Math.random() < 0.3) LB.fx.emit({ pos: tv.clone().add(V(rnd(-2, 2), rnd(-2, 2), rnd(-2, 2))), vel: V(), color: 0xffffff, count: 1, size: [0.15, 0.25], life: [0.2, 0.3] });
          if (!this.isPlayer && this.st > this.aiBeamHold) this.beamRelease();
          break;
        }
        case 'beamFire': damp = 10; if (!this.beam || this.beam.dead) { this.setState('free'); this.beam = null; } break;
        case 'clash': damp = 20; break;
        case 'hitstun': damp = 5; if (this.st > this.stunT) this.setState('free'); break;
        case 'tumble': {
          damp = 1.2;
          const gy = W.groundY(this.pos.x, this.pos.z);
          if (this.pos.y <= gy + 0.05 && this.vel.y < -6) this.groundImpact(gy);
          if (this.st > this.stunT) { this.setState('free'); this.vel.multiplyScalar(0.2); LB.fx.emit({ pos: this.chestV(V()), color: this.auraColor(), count: 10, speed: 5, size: [0.4, 0.8], life: [0.2, 0.3] }); }
          break;
        }
        case 'ko': {
          damp = 1; this.vel.y -= 25 * dt;
          if (!this.isPlayer && this.st > 1.8 && !this.dead) {
            this.dead = true; this.root.visible = false; this.shadow.visible = false;
            LB.fx.emit({ pos: this.chestV(V()), color: this.kiColor, count: 40, speed: 6, up: 3, size: [0.4, 1], life: [0.6, 1.2], spread: 1 });
          }
          break;
        }
        case 'transform': damp = 10; this.vel.y = 0; break;
        case 'victory': damp = 10; break;
      }
      if (damp) this.vel.multiplyScalar(Math.exp(-damp * dt));
      this.pos.addScaledVector(this.vel, dt);

      // sol + limites
      const gy = W.groundY(this.pos.x, this.pos.z);
      if (this.pos.y < gy) { this.pos.y = gy; if (this.vel.y < 0) this.vel.y = 0; }
      if (this.pos.y > gy + 70) { this.pos.y = gy + 70; this.vel.y = Math.min(0, this.vel.y); }
      const r = Math.hypot(this.pos.x, this.pos.z);
      if (r > 165) { this.pos.x *= 165 / r; this.pos.z *= 165 / r; }
      if (this.state !== 'ko') W.collide(this.pos, 0.5 * this.scale);

      // orientation
      if (this.state !== 'ko' && this.state !== 'tumble') {
        let want = null;
        if (t && t.alive && this.state !== 'dash') want = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
        else if (Math.hypot(this.vel.x, this.vel.z) > 1.5) want = Math.atan2(this.vel.x, this.vel.z);
        if (want !== null) {
          let d = want - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
          this.yaw += d * (1 - Math.exp(-14 * dt));
        }
      }
      this.animate(dt);
    }

    groundImpact(gy) {
      const sp = -this.vel.y;
      LB.fx.crater(this.pos.x, gy, this.pos.z, 1.5 + sp * 0.08);
      LB.fx.rocks(V(this.pos.x, gy + 0.2, this.pos.z), LB.world.rockColor, 6, 8 + sp * 0.3);
      LB.fx.ring(V(this.pos.x, gy + 0.2, this.pos.z), 0xffffff, 0.5, 4 + sp * 0.1, 0.4, { ground: true });
      LB.fx.emit({ dust: true, pos: V(this.pos.x, gy + 0.5, this.pos.z), color: LB.world.dustColor, count: 16, speed: 7, up: 2, size: [1.2, 2.2], size1: 4, life: [0.6, 1.2], drag: 2, alpha: 0.7 });
      this.game.shake(0.4); LB.audio.rumble();
      this.vel.y = sp * 0.35; this.vel.x *= 0.5; this.vel.z *= 0.5;
      LB.world.blast(this.pos, 3, 40);
    }

    meleeHit(last) {
      const t = this.target; if (!t || !t.alive) return;
      t.chestV(tv); this.chestV(tv2); const d = tv.distanceTo(tv2);
      if (d > 2.6 * Math.max(1, t.scale * 0.85) + (this.scale - 1)) return;
      const dir = V().subVectors(tv, tv2).normalize();
      const dmg = this.stats.melee * this.dmgMult * (last ? 2.2 : 1) * (this.isPlayer ? 1 : 1);
      let knock = null;
      if (last) {
        knock = dir.clone().multiplyScalar(34); knock.y = (t.pos.y - LB.world.groundY(t.pos.x, t.pos.z) > 3 && this.isPlayer && this.combo % 2) ? -30 : 9;
      } else knock = dir.clone().multiplyScalar(3);
      t.receive(this, { dmg, kind: 'melee', heavy: last, knock, stun: 0.34 });
    }

    // ---------- IA ----------
    ai(dt) {
      const P = this.target, G = this.game, D = this.def;
      this.moveIn.set(0, 0, 0); this.vertIn = 0;
      if (!P || !P.alive || G.cine) return;
      const d = this.distTo(P);
      // réactions défensives
      const threat = P.state === 'rush' || (P.state === 'attack' && d < 3.2 && P.target === this);
      if (threat && !this.reacted && (this.state === 'free' || this.state === 'blast')) {
        this.reacted = true;
        const r = Math.random();
        if (r < D.dodge) { this.dash(null); }
        else if (r < D.dodge + D.guard) { this.setState('guard'); this.aiGuardT = rnd(0.5, 0.9); }
      }
      if (!threat) this.reacted = false;
      if (this.state === 'beamCharge' || this.state === 'charge') return;
      if (this.state !== 'free') return;

      if (this.volley > 0) {
        this.volleyT -= dt;
        if (this.volleyT <= 0) { this.kiBlast(); this.volley--; this.volleyT = 0.26; }
      }
      // déplacement selon l'intention
      tv.subVectors(P.pos, this.pos); const dy = tv.y; tv.y = 0; const hd = tv.length(); if (hd > 0.01) tv.divideScalar(hd);
      const sp = D.spd / (this.stats.speed);
      if (this.intent === 'approach') {
        this.moveIn.copy(tv).multiplyScalar(Math.min(1, sp));
        if (d < 10 && this.hasToken) { this.setState('windup'); this.vel.multiplyScalar(0.3); }
      } else if (this.intent === 'circle') {
        const want = this.boss ? 9 : 12;
        tv2.set(-tv.z, 0, tv.x).multiplyScalar(this.circleDir * 0.7);
        tv2.addScaledVector(tv, (hd - want) * 0.15);
        this.moveIn.copy(tv2).clampLength(0, 1).multiplyScalar(Math.min(1, sp) * 0.8);
      } else if (this.intent === 'retreat') {
        this.moveIn.copy(tv).multiplyScalar(-0.8);
      }
      this.vertIn = Math.max(-1, Math.min(1, dy * 0.35));

      this.aiT -= dt;
      if (this.aiT > 0) return;
      // nouvelle décision
      this.aiT = rnd(1.2, 2.4);
      this.hasToken = G.requestToken(this);
      const r = Math.random();
      if (this.ki < 30 && d > 12 && r < 0.3) { this.setState('charge'); this.aiChargeT = rnd(0.8, 1.6); return; }
      if (D.beam && this.ki >= 55 && d > 9 && r < (D.boss ? 0.24 : 0.1)) { this.beamPress(); this.aiBeamHold = rnd(0.6, 1.3); return; }
      if (d > 12 && Math.random() < D.blastRate) { this.volley = 2 + Math.floor(Math.random() * (D.boss ? 4 : 3)); this.volleyT = 0; }
      if (this.hasToken) this.intent = 'approach';
      else { this.intent = 'circle'; if (Math.random() < 0.3) this.circleDir *= -1; }
    }
    get boss() { return this.def && this.def.boss; }
    afterWindup() {
      const t = this.target; if (!t || !t.alive) { this.setState('free'); return; }
      if (this.distTo(t) < 2.8 * Math.max(1, this.scale * 0.8)) this.startCombo(0);
      else { this.setState('rush'); LB.audio.whoosh(); }
    }
    endAttack() { this.game.releaseToken(this); this.hasToken = false; this.intent = 'retreat'; this.aiT = rnd(0.5, 1.0); }

    // ---------- Animation ----------
    animate(dt) {
      const P = LB.POSES, r = this.rig, s = this.state;
      let pose = P.idle, k = 16;
      const t = this.game.time;
      const lv = tv.copy(this.vel); const fwd = this.facing(tv2);
      const hs = Math.hypot(lv.x, lv.z); const fv = lv.x * fwd.x + lv.z * fwd.z;
      switch (s) {
        case 'free': case 'dash': case 'rush':
          if (s === 'free' && this.grounded) {
            if (hs > 2) { this.runPh += dt * (6 + hs * 0.5); pose = LB.runPose(this.runPh, Math.min(1, hs / 12)); k = 18; }
            else pose = this.game.battleOver ? P.stand : P.idle;
          } else if (s !== 'free' || fv > 12 || hs > 20) { pose = P.flyFast; k = 12; }
          else if (lv.y > 6) pose = P.flyUp;
          else if (lv.y < -8) pose = P.flyDown;
          else pose = P.hover;
          break;
        case 'attack': {
          const seq = this.isPlayer ? [P.jabR, P.jabL, P.jabR, P.kick, P.upper] : [P.jabR, P.jabL, P.kick, P.jabR, P.smash];
          pose = this.combo >= this.comboMax - 1 ? (this.isPlayer ? P.upper : P.smash) : seq[this.combo % 4];
          k = 34; break;
        }
        case 'windup': pose = P.windup; k = 14; break;
        case 'blast': pose = this.blastHand ? P.blastL : P.blastR; k = 40; break;
        case 'guard': pose = P.block; k = 30; break;
        case 'charge': pose = P.charge; k = 14; break;
        case 'beamCharge': pose = P.beamCharge; k = 14; break;
        case 'beamFire': case 'clash': pose = P.beamFire; k = 30; break;
        case 'hitstun': pose = P.hit; k = 30; break;
        case 'tumble': pose = P.tumble; k = 14; break;
        case 'ko': pose = P.ko; k = 6; break;
        case 'transform': pose = P.transform; k = 10; break;
        case 'victory': pose = P.victory; k = 8; break;
      }
      LB.applyPose(r, pose, k, dt);
      // inclinaison en vol (roulis) et tonneau en culbute
      if (s === 'tumble') r.body.rotation.x -= dt * 14;
      else {
        const lat = (lv.x * fwd.z - lv.z * fwd.x);
        r.body.rotation.z += ((this.grounded ? 0 : Math.max(-0.5, Math.min(0.5, lat * 0.03))) - r.body.rotation.z) * 0.15;
      }
      // respiration
      r.J.spine.position.y = 0.06 + Math.sin(t * 3) * 0.006;
      // bouche
      r.setMouth(s === 'charge' || s === 'transform' || s === 'beamFire' || s === 'clash' || s === 'tumble' || (s === 'attack' && this.combo >= this.comboMax - 1));
      // cheveux
      const charging = s === 'charge' || s === 'transform' || s === 'beamCharge' || s === 'clash';
      LB.updateHair(r, t, Math.min(1.2, (this.formFlare || 0) + (charging ? 0.25 : 0)));
      // aura
      const U = this.aura.material.uniforms;
      U.time.value = t;
      const base = this.isPlayer ? (this.form ? 0.55 : 0) : (this.mult > 1 ? 0.5 : 0);
      const want = !this.alive ? 0 : charging ? 1.0 : (s === 'rush' || s === 'dash' || s === 'beamFire') ? Math.max(base, 0.5) : base;
      U.intensity.value += (want - U.intensity.value) * Math.min(1, dt * 8);
      U.power.value = U.intensity.value;
      this.aura.visible = U.intensity.value > 0.02;
      const sc = 1 + (charging ? 0.15 : 0) + Math.sin(t * 20) * 0.03;
      this.aura.scale.set(0.7 * sc, 1.05 * sc, 0.7 * sc);
      if (this.aura.visible && (charging || (this.isPlayer && this.form > 0) || this.mult > 1) && Math.random() < (charging ? 0.9 : 0.35)) {
        const p = this.pos;
        LB.fx.emit({ pos: V(p.x + rnd(-0.6, 0.6) * this.scale, p.y + rnd(0, 1.2) * this.scale, p.z + rnd(-0.6, 0.6) * this.scale), color: this.auraColor(), count: charging ? 3 : 1, up: charging ? 9 : 5, size: [0.4 * this.scale, 0.9 * this.scale], size1: 0.05, life: [0.3, 0.6], vary: 0.08 });
      }
      // éclairs
      const lightning = this.alive && ((this.isPlayer && this.F.lightning) || (charging && this.isPlayer && this.form >= 1) || this.mult > 1.3);
      this.bolt.visible = lightning && Math.random() < 0.7;
      if (lightning) { this.boltT -= dt; if (this.boltT <= 0) { this.boltT = 0.05; LB.fx.regenLightning(this.bolt, 2.0, 0.7); } }
      // placement
      this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
      const gy = LB.world.groundY(this.pos.x, this.pos.z);
      this.shadow.position.set(this.pos.x, gy + 0.05, this.pos.z);
      const h = this.pos.y - gy; this.shadow.scale.setScalar(this.scale * Math.max(0.35, 1 - h * 0.02));
      this.shadow.material.opacity = Math.max(0.15, 1 - h * 0.025);
      this.shadow.visible = !this.dead;
    }

    destroy() {
      this.game.scene.remove(this.root); this.game.scene.remove(this.shadow);
      if (this.beamSnd) this.beamSnd.stop();
      if (this.isPlayer) LB.audio.chargeLoop(false);
    }
  }
  LB.Fighter = Fighter;
})();
