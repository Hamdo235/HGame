// LIMIT BREAKER — combattants (joueur + IA) : déplacement fluide, combos, ki, rayons, garde, formes et pouvoirs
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
      this.baseScale = this.scale = o.scale || 1;
      this.rig = LB.buildCharacter(Object.assign({ player: this.isPlayer }, o.look));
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
      this.maxHp = this.hp = o.stats.hp; this.maxKi = o.stats.ki; this.ki = this.maxKi * 0.5;
      this.hpShown = this.hp;
      this.form = 0; this.state = 'free'; this.st = 0; this.combo = 0; this.comboMax = this.isPlayer ? 5 : (this.def ? this.def.combo : 3);
      this.target = null; this.alive = true; this.dead = false; this.invuln = 0; this.frozen = false;
      this.blastCd = 0; this.dashCd = 0; this.blastHand = 0; this.runPh = 0; this.airT = 0; this.landT = 0;
      this.moveIn = V(); this.vertIn = 0;
      this.aiT = rnd(0.5, 1.5); this.intent = 'circle'; this.circleDir = Math.random() > 0.5 ? 1 : -1; this.hasToken = false;
      this.mult = 1; this.powerCd = {}; this.aiPowerT = rnd(6, 10);
      this.beam = null; this.beamPow = 0; this.burnT = 0; this.instinctT = 0; this.strikeCd = 0; this.strikeN = 0;
      this.boltT = 0;
      this.applyFormLook(0, true);
    }

    get F() { return this.isPlayer ? LB.FORMS[this.form] : null; }
    get mastery() { return this.isPlayer ? LB.masteryLevel(this.F.id) : 0; }
    get dmgMult() { return this.isPlayer ? this.F.dmg * (1 + this.mastery * 0.05) * (this.F.rage ? 2 - Math.max(0, this.hp / this.maxHp) : 1) * (this.rampageT > 0 ? 1.5 : 1) : this.mult; }
    get spdMult() { return this.isPlayer ? this.F.spd : 1 + (this.mult - 1) * 0.3; }
    get defMult() { return this.isPlayer ? this.F.def : 1 + (this.mult - 1) * 0.5; }
    get god() { return this.isPlayer && !!this.F.godwalk; }
    chestV(out) { return out.set(this.pos.x, this.pos.y + 1.2 * this.scale, this.pos.z); }
    get grounded() { return this.pos.y <= LB.world.groundY(this.pos.x, this.pos.z) + 0.06; }
    canAct() { return this.alive && !this.frozen && (this.state === 'free' || this.state === 'blast'); }
    facing(out) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
    distTo(f) { return this.pos.distanceTo(f.pos); }
    auraColor() { return this.isPlayer ? LB.FORMS[this.form].aura : this.kiColor; }

    setState(s) {
      if (this.state === 'charge' && s !== 'charge' && this.isPlayer) LB.audio.chargeLoop(false);
      this.state = s; this.st = 0;
    }

    applyFormLook(i) {
      const r = this.rig;
      if (this.isPlayer) {
        const F = LB.FORMS[i];
        r.setHairColor(F.hair || r.baseHair.getHex(), F.glow);
        r.setEyes(F.eyes || r.baseEyes);
        this.aura.material.uniforms.color.value.set(F.aura); this.aura.material.uniforms.color2.value.set(F.aura2);
        this.bolt.material.color.set(i >= 7 ? 0xffffff : i === 3 ? 0xe0a0ff : i === 4 ? 0xffe080 : i === 8 ? 0xffd040 : 0xbfe8ff);
        this.formFlare = F.flare;
        this.scale = this.baseScale * (F.size || 1); this.root.scale.setScalar(this.scale);
        if (r.J.rings) r.J.rings.visible = !!F.rings;
        if (r.J.pHalo) r.J.pHalo.visible = !!F.halo;
        if (r.J.pHorns) r.J.pHorns.visible = !!F.horns;
        if (r.J.pWings) r.J.pWings.visible = !!F.lightWings;
        if (r.J.orbs) r.J.orbs.visible = !!F.orbs;
        r.M.skin.emissive.set(F.markings ? 0x1a6a5a : F.horns ? 0x2a0000 : 0x000000);
      } else this.formFlare = this.mult > 1 ? 0.7 : 0;
    }

    // ---------- Actions ----------
    tryAttack() {
      if (this.state === 'clash') { this.game.clashPush(this); return; }
      if (this.isPlayer && this.game.canChase(this)) { this.doChase(); return; }
      if (this.god) { this.divineStrike(); return; }
      if (this.state === 'attack') { this.queued = true; return; }
      if (!this.canAct()) return;
      const t = this.target;
      if (t && t.alive) {
        const d = this.distTo(t);
        if (d > 2.6 * Math.max(1, t.scale * 0.8) && d < 50) {
          if (this.isPlayer && this.F.blinkMove) { this.blinkTo(t); this.startCombo(0); return; }
          this.setState('rush'); LB.audio.whoosh(); return;
        }
      }
      this.startCombo(0);
    }
    // Forme divine : frappe invisible à distance, sans bouger
    divineStrike() {
      if (!this.canAct() || this.strikeCd > 0) return;
      const t = this.target; if (!t || !t.alive || this.distTo(t) > 60) return;
      this.strikeCd = 0.32; this.strikeN++;
      this.setState('blast'); this.blastHand ^= 1;
      const c = t.chestV(V());
      LB.fx.ring(c, 0xffffff, 0.3, 3.5, 0.25); LB.fx.emit({ pos: c, color: 0xbfe8ff, count: 10, speed: 9, size: [0.2, 0.5], life: [0.1, 0.25] });
      const heavy = this.strikeN % 4 === 0;
      const knock = tv.subVectors(t.pos, this.pos).setY(0).normalize().multiplyScalar(heavy ? 30 : 3); knock.y = heavy ? 8 : 0;
      t.receive(this, { dmg: this.stats.melee * this.dmgMult * (heavy ? 2.4 : 1), kind: 'melee', heavy, knock: knock.clone(), stun: 0.4 });
    }
    startCombo(step) {
      this.setState('attack'); this.combo = step; this.hitDone = false; this.queued = !this.isPlayer && step < this.comboMax - 1;
      if (this.target) { this.chestV(tv); this.target.chestV(tv2); tv2.sub(tv).normalize(); this.vel.copy(tv2).multiplyScalar(7); }
      LB.audio.whoosh();
    }
    kiBlast() {
      if (!this.canAct() || this.blastCd > 0 || this.ki < 4) return;
      const kind = this.isPlayer ? this.F.blastKind : 'normal';
      const K = { normal: [0.15, 64, 0.42, 1.2, 1], fire: [0.16, 60, 0.5, 1.6, 1.15], bolt: [0.12, 115, 0.3, 1.2, 1.1], void: [0.17, 50, 0.55, 1.8, 1.3],
        heavy: [0.28, 46, 0.85, 3, 2.4], spread: [0.2, 66, 0.4, 1.4, 1], laser: [0.13, 140, 0.28, 1.4, 1.4], rapid: [0.065, 90, 0.3, 1, 0.6], delay: [0.14, 95, 0.45, 2, 1.6], flick: [0.45, 40, 0.25, 3.5, 3],
        hell: [0.15, 70, 0.5, 1.8, 1.3], spear: [0.11, 150, 0.3, 1.4, 1.5], chaos: [0.13, 80, 0.45, 2.2, 1.5], rock: [0.25, 55, 0.8, 3, 2.5], prism: [0.1, 100, 0.45, 2, 1.8] }[kind];
      this.ki -= this.god ? 0 : (kind === 'rapid' ? 2 : 4); this.blastCd = this.isPlayer ? K[0] / (this.hasteT > 0 ? 1.8 : 1) : 0.28;
      this.setState('blast'); this.blastHand ^= 1;
      const hand = this.blastHand ? this.rig.J.handL : this.rig.J.handR;
      this.root.updateMatrixWorld(); hand.getWorldPosition(tv);
      this.facing(tv2).multiplyScalar(0.6); tv.add(tv2);
      const dir = V();
      if (this.target) this.target.chestV(dir).sub(tv).normalize(); else this.facing(dir);
      const dmg = this.stats.blast * this.dmgMult * K[4];
      const shots = kind === 'spread' ? [-0.22, 0, 0.22] : (this.isPlayer && LB.sk && LB.sk('e3') ? [-0.06, 0.06] : [0]);
      shots.forEach(a => {
        const d = dir.clone().applyAxisAngle(tv3.set(0, 1, 0), a);
        const b = this.game.spawnBlast(this, tv.clone(), d.multiplyScalar(K[1]), dmg, this.auraColor(), K[2], K[3]);
        b.kind = kind === 'prism' ? ['fire', 'bolt', 'void', 'chaos'][Math.floor(Math.random() * 4)] : kind;
        if (kind === 'prism') { b.color = [0xff4a24, 0x3aa8ff, 0x8a2cff, 0xffe070][Math.floor(Math.random() * 4)]; b.mesh.userData.glow.material.color.set(b.color); }
        if (kind === 'spear') { b.pierce = true; b.mesh.scale.set(K[2], K[2], K[2] * 5); b.mesh.lookAt(b.pos.clone().add(b.vel)); }
        if (kind === 'delay') { b.delay = 0.35; b.speed = K[1]; }
        if (kind === 'laser') { b.pierce = true; b.mesh.scale.set(K[2], K[2], K[2] * 4); b.mesh.lookAt(b.pos.clone().add(b.vel)); }
        if (kind === 'void') b.homing = 4;
      });
      LB.audio.blast(kind);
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
      if (this.target) this.target.chestV(dir).sub(this.chestV(tv)).normalize(); else this.facing(dir);
      this.game.fireBeam(this, dir, p);
    }
    usePower() {
      if (!this.canAct()) return false;
      const id = this.isPlayer ? this.F.power : null; return this.usePowerId(id);
    }
    useTech() { if (!this.canAct()) return false; return this.usePowerId(this.isPlayer ? this.F.tech : null); }
    usePowerId(id) {
      if (!id || !this.canAct()) return false;
      const P = LB.POWERS[id];
      if ((this.powerCd[id] || 0) > 0) { if (this.isPlayer) this.game.toast(`${P.name} : encore ${Math.ceil(this.powerCd[id])} s`); return false; }
      if (this.ki < P.cost) { if (this.isPlayer) this.game.toast(`${P.name} : il faut ${P.cost} de ki`); return false; }
      if (this.sealT > 0 && !(this.isPlayer && this.F.primal)) { if (this.isPlayer) this.game.toast('Techniques scellées !'); return false; }
      if (!LB.powers.can(this, id)) return false;
      this.ki -= P.cost;
      if (this.isPlayer && this.F.unstable && Math.random() < 0.15) this.startRampage();
      const cd = P.cd * (this.isPlayer ? (1 - this.mastery * 0.06) * (LB.sk && LB.sk('e4') ? 0.85 : 1) : 1.3);
      this.powerCd[id] = cd;
      LB.powers.cast(this, id);
      return true;
    }
    guardOn() { if (this.canAct() || this.state === 'charge') { this.setState('guard'); this.guardStart = this.game.time; } }
    guardOff() { if (this.state === 'guard') this.setState('free'); }
    chargeOn() { if (this.canAct() || this.state === 'guard') this.setState('charge'); }
    chargeOff() { if (this.state === 'charge') this.setState('free'); }
    dash(dir) {
      if (!this.alive || this.frozen || this.dashCd > 0) return;
      if (!['free', 'blast', 'guard', 'charge', 'hitstun', 'attack'].includes(this.state)) return;
      if (this.state === 'attack' && this.st < 0.08) return;
      const cheap = this.isPlayer && (this.F.cheapDash || this.god);
      const cost = this.state === 'hitstun' ? 20 : cheap ? 1 : 6;
      if (this.ki < cost || (this.state === 'hitstun' && !this.isPlayer)) return;
      this.ki -= cost; this.dashCd = this.god ? 0.6 : 0.3;
      LB.fx.emit({ pos: this.chestV(V()), color: this.auraColor(), count: 16, speed: 4, size: [0.6, 1.2], life: [0.2, 0.4], spread: 0.6 });
      if (this.god) { // pas calme : un simple pas qui le déplace de quelques mètres
        const d = dir && dir.lengthSq() > 0.09 ? dir.clone().setY(0).normalize() : (this.target ? tv.subVectors(this.target.pos, this.pos).setY(0).normalize().negate() : this.facing(V()));
        this.pos.addScaledVector(d, 4); this.invuln = 0.3; this.setState('free');
      } else if (dir && dir.lengthSq() > 0.09) {
        this.setState('dash'); this.vel.copy(dir).normalize().multiplyScalar(66); this.invuln = 0.22;
        if (this.isPlayer && this.F.dashHit) { this.dashFrom = this.pos.clone(); this.dashHitDone = new Set(); }
      } else if (this.target && this.target.alive) {
        const t = this.target; t.facing(tv).multiplyScalar(-2.4 * Math.max(1, t.scale * 0.9));
        this.pos.copy(t.pos).add(tv); this.pos.y += 0.2;
        const gy = LB.world.groundY(this.pos.x, this.pos.z); if (this.pos.y < gy) this.pos.y = gy;
        this.vel.set(0, 0, 0); this.invuln = 0.3; this.setState('free');
        this.yaw = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
      } else return;
      LB.fx.emit({ pos: this.chestV(V()), color: 0xffffff, count: 12, speed: 6, size: [0.3, 0.6], life: [0.15, 0.3] });
      LB.audio.vanish();
    }
    transformPress(direct) {
      if (!this.isPlayer || !this.canAct()) return;
      const max = LB.save.forms;
      if (this.form < max) {
        const need = LB.sk && LB.sk('b5') ? 0.15 : 0.3; if (this.ki < this.maxKi * need) { this.game.toast(`Il faut ${need * 100}% de ki pour l'Éveil`); return; }
        this.nextForm = direct ? max : this.form + 1;
        this.setState('transform'); this.game.startTransformCine(this, this.nextForm >= 7);
        LB.audio.transform();
      } else if (this.form > 0) { this.setForm(0); this.game.toast('Retour à la forme de base'); }
      else this.game.toast('Aucun Éveil débloqué pour l\'instant');
    }
    setForm(i) {
      this.form = i; this.applyFormLook(i);
      const c = this.chestV(V());
      LB.fx.ring(c, LB.FORMS[i].aura, 0.5, i ? 9 : 4, 0.5);
      LB.fx.emit({ pos: c, color: LB.FORMS[i].aura, count: 50, speed: 14, size: [0.4, 1.2], life: [0.3, 0.8], drag: 3 });
      if (this.isPlayer) this.game.onFormChange(this);
    }

    // ---------- Réception des coups ----------
    receive(att, o) {
      if (!this.alive || this.invuln > 0 || this.state === 'transform' || this.state === 'power' && this.powerInvuln) return false;
      const G = this.game;
      this.chestV(tv);
      // esquive automatique (Argent, Chrono, Instinct)
      const sense = this.isPlayer ? Math.max(this.F.sense || 0, this.instinctT > 0 ? 1 : 0, LB.sk && LB.sk('b3') ? 0.1 : 0) : 0;
      if (sense && o.kind !== 'beam' && Math.random() < sense && this.state !== 'hitstun' && this.state !== 'tumble') {
        const side = V().set(-(att.pos.z - this.pos.z), 0, att.pos.x - this.pos.x).normalize().multiplyScalar(Math.random() > 0.5 ? 1.6 : -1.6);
        this.pos.add(side); this.invuln = 0.2; G.popText(tv, 'ESQUIVE', '#e8f0ff'); LB.audio.vanish();
        LB.fx.emit({ pos: tv.clone(), color: this.auraColor(), count: 10, speed: 5, size: [0.3, 0.7], life: [0.15, 0.3] });
        if (this.instinctT > 0 && att.alive && o.kind === 'melee') { // contre automatique
          att.receive(this, { dmg: this.stats.melee * this.dmgMult * 2, kind: 'melee', heavy: true, knock: tv2.subVectors(att.pos, this.pos).normalize().multiplyScalar(25).clone() });
        }
        return false;
      }
      let dmg = o.dmg * (0.9 + Math.random() * 0.2) / this.defMult;
      if (this.isPlayer) dmg *= [0.65, 1, 1.4][LB.save.settings.diff];
      if (this.preReceive(att, o, tv) === false) return false;
      // forme divine : les attaques rebondissent (sauf face aux êtres qui ignorent la loi divine)
      if (this.god && !(att.def && att.def.pierce)) {
        dmg *= o.kind === 'beam' ? 0.15 : 0.05;
        this.hp = Math.max(1, this.hp - dmg); G.dmgNumber(tv, dmg, '#bfe8ff');
        LB.fx.ring(tv.clone(), 0xffffff, 0.4, 2.5, 0.25); LB.audio.guard();
        if (o.kind === 'melee' && att.alive) { att.setState('tumble'); att.stunT = 0.9; att.vel.subVectors(att.pos, this.pos).setY(0).normalize().multiplyScalar(28).setY(6); }
        return true;
      }
      // garde
      if (this.state === 'guard' && o.kind !== 'beam') {
        const toAtt = V().subVectors(att.pos, this.pos).setY(0).normalize();
        this.facing(tv2);
        if (tv2.dot(toAtt) > -0.2) {
          if (this.isPlayer && o.kind === 'melee' && G.time - this.guardStart < (LB.sk && LB.sk('c5') ? 0.42 : 0.24)) { G.perfectGuard(this, att); return false; }
          if (o.heavy && !this.isPlayer) { this.setState('hitstun'); this.stunT = 0.8; G.popText(tv, 'GARDE BRISÉE', '#ffd040'); }
          else {
            dmg *= (this.isPlayer && LB.sk && LB.sk('b2') ? 0.05 : 0.15); this.vel.addScaledVector(toAtt, -4);
            LB.fx.emit({ pos: tv.clone().addScaledVector(toAtt, 0.6), color: 0x9fd8ff, count: 8, speed: 6, size: [0.3, 0.6], life: [0.1, 0.2] });
            LB.audio.guard(); this.hp -= dmg; G.dmgNumber(tv, dmg, '#9fc8ff');
            if (this.hp <= 0) this.die(att);
            return true;
          }
        }
      }
      const L = att.isPlayer ? att.form / 9 : (att.mult > 1 ? 0.3 : 0.1); // niveau d'impact 0..1
      // contre les ennemis normaux, les formes élevées projettent à chaque coup
      if (att.isPlayer && !this.boss && !o.heavy && o.kind === 'melee' && att.form >= 2 && Math.random() < 0.08 + att.form * 0.05) {
        o.heavy = true; o.knock = tv2.subVectors(this.pos, att.pos).normalize().multiplyScalar(18 + att.form * 3).setY(6 + att.form);
      }
      const overkill = !this.boss && !this.isPlayer && dmg >= this.hp && dmg > this.maxHp * 0.5;
      this.hp -= dmg;
      G.dmgNumber(tv, dmg, this.isPlayer ? '#ff6060' : (o.heavy ? '#ffd040' : L > 0.2 ? '#' + new T.Color(att.auraColor()).lerp(new T.Color(0xffffff), 0.5).getHexString() : '#ffffff'), o.heavy, L);
      LB.fx.hitSpark(tv.clone(), att.auraColor(), o.heavy, L);
      LB.audio.hit(o.heavy, L);
      G.hitstop((o.heavy ? 0.09 : 0.035) * (1 + L * 1.2)); G.shake((o.heavy ? 0.4 : 0.1) * (1 + L * 1.6));
      if (overkill) { G.popText(tv.clone().add(V().set(0, 0.8, 0)), 'K.O. !', '#ff5a3a', 1.4); LB.fx.explode(tv.clone(), att.auraColor(), 2 + L * 4); G.hitstop(0.08); }
      if (att.isPlayer) G.onHitDealt(att, this, dmg, o);
      if (this.isPlayer) { G.onPlayerHit(this); this.limit = Math.min(100, (this.limit || 0) + 3); }
      if (this.hp <= 0) { this.die(att, o); return true; }
      // super-armure (Titan) : les petits coups n'interrompent pas
      if (this.isPlayer && this.F.armor && !o.heavy) return true;
      if (!this.isPlayer && this.def.heavyArmor && !o.heavy && Math.random() < 0.7) { G.onDamage(this, att); return true; }
      if (this.isPlayer && o.heavy && att.def && !att.isPlayer) this.game.chase = null;
      if (att.isPlayer && o.heavy && !this.def.minion) G.openChase(this);
      if (this.state === 'charge' || this.state === 'beamCharge' || this.state === 'guard') this.setState('free');
      if (this.state === 'beamFire' && this.beam) this.beam.dur = 0;
      if (this.state === 'power' && !this.powerArmor) { this.setState('free'); LB.powers.interrupt(this); }
      if (o.heavy) { this.setState('tumble'); this.stunT = 0.95; this.vel.copy(o.knock || V()); this.invuln = 0.2; }
      else { this.setState('hitstun'); this.stunT = o.stun || 0.32; if (o.knock) this.vel.copy(o.knock); else this.vel.multiplyScalar(0.2); }
      G.onDamage(this, att);
      return true;
    }

    die(att, o) {
      this.hp = 0; this.alive = false; this.setState('ko');
      this.vel.copy((o && o.knock) || V()).multiplyScalar(0.7); this.vel.y = Math.max(this.vel.y, 6);
      this.game.onKO(this, att);
    }

    // ---------- Mise à jour ----------
    update(dt0) {
      const G = this.game, W = LB.world;
      if (this.frozen === 'time') return; // temps arrêté : immobile, figé
      if (this.frozen) { this.animate(dt0 * 0.15); return; }
      let dt = dt0;
      // champ temporel de la Forme Chrono : ralentit les ennemis proches
      if (!this.isPlayer && G.player && G.player.alive && G.player.F.slowField && this.distTo(G.player) < 16) dt *= G.player.F.slowField;
      this.st += dt;
      this.invuln = Math.max(0, this.invuln - dt); this.blastCd -= dt; this.dashCd -= dt; this.strikeCd -= dt; this.instinctT -= dt; this.hasteT = (this.hasteT || 0) - dt;
      if (this.hasteT > 0 && Math.random() < 0.5) LB.fx.emit({ pos: this.chestV(V()), color: 0xffd040, count: 1, size: [0.6, 1.2], life: [0.15, 0.3] });
      for (const k in this.powerCd) this.powerCd[k] -= dt;
      this.tick2(dt);
      if (this.isPlayer && this.form > 0 && this.state !== 'transform') {
        const drain = this.F.drain * (1 - this.mastery * 0.08);
        this.ki -= drain * dt;
        if (this.F.regen) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * this.F.regen * dt);
        if (G.mode === 'battle') { LB.save.mastery[this.F.id] = (LB.save.mastery[this.F.id] || 0) + dt * (LB.sk && LB.sk('b6') ? 2 : 1); }
        if (this.ki <= 0) { this.ki = 0; this.setForm(0); G.toast('Ki épuisé · retour à la forme de base'); }
      } else if (this.state !== 'charge' && this.alive) this.ki = Math.min(this.maxKi, this.ki + (this.isPlayer ? (LB.sk && LB.sk('e1') ? 3.5 : 1.5) : 2.5) * dt);
      if (this.burnT > 0 && this.alive) { this.burnT -= dt; this.hp -= this.burnDps * dt; if (Math.random() < 0.4) LB.fx.emit({ pos: this.chestV(V()), color: 0xff5a20, count: 1, up: 4, size: [0.3, 0.6], life: [0.3, 0.5], spread: 0.5 }); if (this.hp <= 0) this.die(G.player); }
      if (!this.isPlayer && this.alive) this.ai(dt);

      const t = this.target;
      let S = this.stats.speed * this.spdMult;
      if (this.hasteT > 0) S *= 1.8;
      if (this.god) S = 2.6; // il marche. Même quand tu veux courir.
      let damp = 8;
      switch (this.state) {
        case 'free': case 'blast': {
          const k = this.state === 'blast' ? (this.god ? 1 : 0.45) : 1;
          tv.copy(this.moveIn).multiplyScalar(S * k); tv.y = this.vertIn * (this.god ? 3 : S * 0.75) * k;
          // accélération douce, freinage plus net : sensation de contrôle
          const accel = tv.lengthSq() > this.vel.lengthSq() ? 7 : 11;
          this.vel.lerp(tv, 1 - Math.exp(-accel * dt));
          if (this.state === 'blast' && this.st > 0.16) this.setState('free');
          damp = 0; break;
        }
        case 'rush': {
          if (!t || !t.alive) { this.setState('free'); break; }
          t.chestV(tv); this.chestV(tv2); const d = tv.distanceTo(tv2);
          tv.sub(tv2).normalize();
          this.vel.lerp(tv.multiplyScalar(50 * Math.max(1, this.spdMult * 0.9)), 1 - Math.exp(-20 * dt));
          if (Math.random() < 0.7) LB.fx.emit({ pos: tv2.clone(), color: this.auraColor(), count: 2, speed: 1, size: [0.5, 1], life: [0.15, 0.3] });
          if (d < 1.9 * Math.max(1, t.scale * 0.85)) this.startCombo(0);
          else if (this.st > 1.0) this.setState('free');
          damp = 0; break;
        }
        case 'dash': damp = 0;
          if (this.dashHitDone) G.fighters.forEach(e => { if (e.alive && e.team !== this.team && !this.dashHitDone.has(e) && e.distTo(this) < 2.6 * e.scale) { this.dashHitDone.add(e); e.receive(this, { dmg: this.stats.melee * this.dmgMult * 1.5, kind: 'melee', knock: this.vel.clone().normalize().multiplyScalar(8), stun: 0.5 }); LB.powers.bolt(this.chestV(V()), e.chestV(V()), this.auraColor(), 0.4); } });
          if (this.st > 0.2) { this.setState('free'); this.vel.multiplyScalar(0.35); this.dashHitDone = null; } break;
        case 'attack': {
          const as = this.isPlayer ? this.stats.aspd * Math.min(1.3, this.spdMult) * (this.hasteT > 0 ? 1.8 : 1) : 0.9;
          const last = this.combo >= this.comboMax - 1;
          const dur = (last ? 0.4 : 0.25) / as, hitT = (last ? 0.15 : 0.085) / as;
          if (t && t.alive) {
            t.chestV(tv); this.chestV(tv2); const d = tv.distanceTo(tv2);
            const want = 1.45 * Math.max(1, t.scale * 0.85);
            if (d > want) { tv.sub(tv2).normalize(); this.vel.lerp(tv.multiplyScalar(Math.min(20, (d - want) * 10)), 0.4); }
          }
          if (!this.hitDone && this.st >= hitT) { this.hitDone = true; this.meleeHit(last); }
          if (this.st >= dur) {
            if (this.queued && !last) this.startCombo(this.combo + 1);
            else if (this.queued && last && this.isPlayer) this.startCombo(0);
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
          if (Math.random() < 0.5) LB.fx.emit({ pos: V().set(this.pos.x + rnd(-3, 3), gy + 0.2, this.pos.z + rnd(-3, 3)), color: this.auraColor(), count: 1, up: 6, size: [0.15, 0.35], life: [0.5, 1] });
          if (this.pos.y - gy < 1 && Math.random() < 0.12) LB.fx.rocks(V().set(this.pos.x + rnd(-3, 3), gy + 0.1, this.pos.z + rnd(-3, 3)), W.rockColor, 1, 5);
          if (this.isPlayer) G.shake(0.035);
          if (!this.isPlayer && this.st > this.aiChargeT) this.setState('free');
          break;
        }
        case 'beamCharge': {
          damp = 10; this.beamPow = Math.min(1, this.st / (this.isPlayer && LB.sk && LB.sk('e2') ? 0.8 : 1.4));
          this.root.updateMatrixWorld(); this.rig.J.handR.getWorldPosition(tv);
          LB.fx.emit({ pos: tv, color: this.auraColor(), count: 2, speed: 2, size: [0.3, 0.6 + this.beamPow], life: [0.1, 0.2] });
          if (!this.isPlayer && this.st > this.aiBeamHold) this.beamRelease();
          break;
        }
        case 'beamFire': damp = 10; if (!this.beam || this.beam.dead) { this.setState('free'); this.beam = null; } break;
        case 'clash': damp = 20; break;
        case 'power': damp = this.powerDamp !== undefined ? this.powerDamp : 10; break;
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

      const gy = W.groundY(this.pos.x, this.pos.z);
      const wasAir = this.airT;
      if (this.pos.y < gy) { this.pos.y = gy; if (this.vel.y < 0) this.vel.y = 0; }
      if (this.pos.y > gy + 0.3) this.airT += dt;
      else {
        if (wasAir > 0.4 && this.state === 'free' && this.isPlayer) { this.landT = 0.22; LB.fx.emit({ dust: true, pos: V().set(this.pos.x, gy + 0.3, this.pos.z), color: W.dustColor, count: 8, speed: 4, size: [0.8, 1.4], size1: 2.4, life: [0.4, 0.8], drag: 3, alpha: 0.5 }); }
        this.airT = 0;
      }
      this.landT -= dt;
      if (this.pos.y > gy + 70) { this.pos.y = gy + 70; this.vel.y = Math.min(0, this.vel.y); }
      const r = Math.hypot(this.pos.x, this.pos.z);
      if (r > 165) { this.pos.x *= 165 / r; this.pos.z *= 165 / r; }
      if (this.state !== 'ko') W.collide(this.pos, 0.5 * this.scale);

      if (this.state !== 'ko' && this.state !== 'tumble') {
        let want = null;
        if (t && t.alive && this.state !== 'dash') want = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
        else if (Math.hypot(this.vel.x, this.vel.z) > 1.5) want = Math.atan2(this.vel.x, this.vel.z);
        if (want !== null) {
          let d = want - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
          this.yaw += d * (1 - Math.exp(-(this.god ? 5 : 12) * dt));
        }
      }
      this.animate(dt);
    }

    groundImpact(gy) {
      const sp = -this.vel.y;
      LB.fx.crater(this.pos.x, gy, this.pos.z, 1.5 + sp * 0.08);
      LB.fx.rocks(V().set(this.pos.x, gy + 0.2, this.pos.z), LB.world.rockColor, 6, 8 + sp * 0.3);
      LB.fx.ring(V().set(this.pos.x, gy + 0.2, this.pos.z), 0xffffff, 0.5, 4 + sp * 0.1, 0.4, { ground: true });
      LB.fx.emit({ dust: true, pos: V().set(this.pos.x, gy + 0.5, this.pos.z), color: LB.world.dustColor, count: 16, speed: 7, up: 2, size: [1.2, 2.2], size1: 4, life: [0.6, 1.2], drag: 2, alpha: 0.7 });
      this.game.shake(0.4); LB.audio.rumble();
      this.vel.y = sp * 0.35; this.vel.x *= 0.5; this.vel.z *= 0.5;
      LB.world.blast(this.pos, 3, 40);
    }

    meleeHit(last) {
      const t = this.target; if (!t || !t.alive) return;
      t.chestV(tv); this.chestV(tv2); const d = tv.distanceTo(tv2);
      if (d > 2.7 * Math.max(1, t.scale * 0.85) + (this.scale - 1)) return;
      const dir = V().subVectors(tv, tv2).normalize();
      const dmg = this.stats.melee * this.dmgMult * (last ? 2.2 : 1);
      let knock;
      if (last && this.forceSmash) { knock = dir.clone().multiplyScalar(6); knock.y = -45; this.forceSmash = false; }
      else if (last) { knock = dir.clone().multiplyScalar(34); knock.y = (t.pos.y - LB.world.groundY(t.pos.x, t.pos.z) > 3 && this.isPlayer && this.comboSeq % 2) ? -30 : 9; this.comboSeq = (this.comboSeq || 0) + 1; }
      else knock = dir.clone().multiplyScalar(3);
      const ok = t.receive(this, { dmg, kind: 'melee', heavy: last, knock, stun: 0.36 });
      if (ok && last && this.isPlayer && this.F.finisher !== 'upper') LB.powers.finisher(this, t, this.F.finisher);
    }

    // ---------- IA ----------
    ai(dt) {
      const P = this.target, G = this.game, D = this.def;
      this.moveIn.set(0, 0, 0); this.vertIn = 0;
      if (!P || !P.alive || G.cine || G.timeStop) return;
      const d = this.distTo(P);
      const threat = P.state === 'rush' || (P.state === 'attack' && d < 3.2 && P.target === this);
      if (threat && !this.reacted && (this.state === 'free' || this.state === 'blast')) {
        this.reacted = true;
        const r = Math.random();
        if (r < D.dodge) this.dash(null);
        else if (r < D.dodge + D.guard) { this.setState('guard'); this.aiGuardT = rnd(0.5, 0.9); }
      }
      if (!threat) this.reacted = false;
      if (this.state !== 'free') return;
      // pouvoirs des boss
      this.aiPowerT -= dt;
      if (D.powers && this.aiPowerT <= 0 && this.hp < this.maxHp * 0.92) {
        this.aiPowerT = rnd(7, 12);
        const id = D.powers[Math.floor(Math.random() * D.powers.length)];
        this.ki = Math.max(this.ki, LB.POWERS[id].cost);
        if (this.usePowerId(id)) return;
      }
      if (this.volley > 0) { this.volleyT -= dt; if (this.volleyT <= 0) { this.kiBlast(); this.volley--; this.volleyT = 0.26; } }
      tv.subVectors(P.pos, this.pos); const dy = tv.y; tv.y = 0; const hd = tv.length(); if (hd > 0.01) tv.divideScalar(hd);
      if (this.intent === 'approach') {
        this.moveIn.copy(tv);
        if (d < 10 && this.hasToken) { this.setState('windup'); this.vel.multiplyScalar(0.3); }
      } else if (this.intent === 'circle') {
        const want = this.boss ? 9 : 12;
        tv2.set(-tv.z, 0, tv.x).multiplyScalar(this.circleDir * 0.7);
        tv2.addScaledVector(tv, (hd - want) * 0.15);
        this.moveIn.copy(tv2).clampLength(0, 1).multiplyScalar(0.8);
      } else if (this.intent === 'retreat') this.moveIn.copy(tv).multiplyScalar(-0.8);
      this.vertIn = Math.max(-1, Math.min(1, dy * 0.35));
      this.aiT -= dt;
      if (this.aiT > 0) return;
      this.aiT = rnd(1.1, 2.2);
      this.hasToken = G.requestToken(this);
      const r = Math.random();
      if (this.ki < 30 && d > 12 && r < 0.3) { this.setState('charge'); this.aiChargeT = rnd(0.8, 1.6); return; }
      if (D.beam && this.ki >= 55 && d > 9 && r < (D.boss ? 0.24 : 0.1)) { this.beamPress(); this.aiBeamHold = rnd(0.7, 1.3); return; }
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
      let pose = P.idle, k = 14;
      const t = this.game.time;
      const lv = tv.copy(this.vel); const fwd = this.facing(tv2);
      const hs = Math.hypot(lv.x, lv.z); const fv = lv.x * fwd.x + lv.z * fwd.z;
      switch (s) {
        case 'free': case 'dash': case 'rush':
          if (this.god && s === 'free') {
            if (hs > 0.5) { this.runPh += dt * (1.6 + hs * 0.9); pose = LB.godwalkPose(this.runPh, Math.min(1, hs / 2.6)); k = 8; }
            else { pose = P.godwalkA; k = 6; }
          } else if (s === 'free' && this.grounded) {
            if (this.landT > 0) { pose = P.land; k = 24; }
            else if (hs > 2) { this.runPh += dt * (5 + hs * 0.55); pose = LB.runPose(this.runPh, Math.min(1, hs / 12)); k = 16; }
            else pose = this.game.battleOver ? P.stand : P.idle;
          } else if (s !== 'free' || fv > 12 || hs > 20) { pose = P.flyFast; k = 10; }
          else if (lv.y > 6) pose = P.flyUp;
          else if (lv.y < -8) pose = P.flyDown;
          else pose = P.hover;
          break;
        case 'attack': {
          const seq = this.isPlayer ? [P.jabR, P.jabL, P.jabR, P.kick, P.upper] : [P.jabR, P.jabL, P.kick, P.jabR, P.smash];
          pose = this.combo >= this.comboMax - 1 ? (this.isPlayer ? P.upper : P.smash) : seq[this.combo % 4];
          k = this.st < 0.05 ? 18 : 32; break;
        }
        case 'windup': pose = P.windup; k = 14; break;
        case 'blast': pose = this.god ? P.point : (this.blastHand ? P.blastL : P.blastR); k = this.god ? 16 : 36; break;
        case 'guard': pose = P.block; k = 28; break;
        case 'charge': pose = P.charge; k = 12; break;
        case 'beamCharge': pose = P.beamCharge; k = 12; break;
        case 'beamFire': case 'clash': pose = P.beamFire; k = 26; break;
        case 'power': pose = P[this.powerPose] || P.kiai; k = 16; break;
        case 'hitstun': pose = P.hit; k = 28; break;
        case 'tumble': pose = P.tumble; k = 12; break;
        case 'ko': pose = P.ko; k = 6; break;
        case 'transform': pose = P.transform; k = 9; break;
        case 'victory': pose = this.god ? P.godwalkA : P.victory; k = 7; break;
      }
      LB.applyPose(r, pose, k, dt);
      if (s === 'tumble') r.body.rotation.x -= dt * 14;
      else {
        const lat = (lv.x * fwd.z - lv.z * fwd.x);
        r.body.rotation.z += ((this.grounded ? 0 : Math.max(-0.5, Math.min(0.5, lat * 0.03))) - r.body.rotation.z) * Math.min(1, dt * 8);
      }
      // flottement en vol stationnaire
      const hover = !this.grounded && (s === 'free' || s === 'charge') && hs < 6;
      r.body.position.y += ((hover ? Math.sin(t * 2.2) * 0.06 : 0) - r.body.position.y) * Math.min(1, dt * 6);
      r.J.spine.position.y = 0.06 + Math.sin(t * 3) * 0.006;
      r.setMouth(s === 'charge' || s === 'transform' || s === 'beamFire' || s === 'clash' || s === 'tumble' || (s === 'power' && this.powerPose !== 'point') || (s === 'attack' && this.combo >= this.comboMax - 1));
      const charging = s === 'charge' || s === 'transform' || s === 'beamCharge' || s === 'clash' || s === 'power';
      LB.updateHair(r, t, Math.min(1.2, (this.formFlare || 0) + (charging ? 0.25 : 0)));
      // aura
      const U = this.aura.material.uniforms;
      U.time.value = t;
      if (this.isPlayer && this.F.prism) U.color.value.setHSL((t * 0.15) % 1, 0.6, 0.75);
      const base = this.isPlayer ? (this.form ? 0.4 + Math.min(0.4, this.form * 0.05) : 0) : (this.mult > 1 ? 0.5 : 0);
      const want = !this.alive ? 0 : charging ? 1.0 : (s === 'rush' || s === 'dash' || s === 'beamFire') ? Math.max(base, 0.5) : base;
      U.intensity.value += (want - U.intensity.value) * Math.min(1, dt * 8);
      U.power.value = U.intensity.value * (this.isPlayer && this.form >= 4 ? 1.25 : 1);
      this.aura.visible = U.intensity.value > 0.02;
      const sc = 1 + (charging ? 0.15 : 0) + Math.sin(t * 20) * 0.03 + (this.isPlayer ? this.form * 0.015 : 0);
      this.aura.scale.set(0.7 * sc, 1.05 * sc, 0.7 * sc);
      if (this.aura.visible && (charging || (this.isPlayer && this.form > 0) || this.mult > 1) && Math.random() < (charging ? 0.9 : 0.3 + this.form * 0.04)) {
        const p = this.pos;
        LB.fx.emit({ pos: V().set(p.x + rnd(-0.6, 0.6) * this.scale, p.y + rnd(0, 1.2) * this.scale, p.z + rnd(-0.6, 0.6) * this.scale), color: this.isPlayer && this.F.prism ? U.color.value.getHex() : this.auraColor(), count: charging ? 3 : 1, up: charging ? 9 : 5, size: [0.4 * this.scale, 0.9 * this.scale], size1: 0.05, life: [0.3, 0.6], vary: 0.08 });
      }
      if (this.god && hs > 0.5 && this.grounded && Math.random() < 0.15) { // le sol se fissure sous ses pas
        const gy = LB.world.groundY(this.pos.x, this.pos.z); LB.fx.ring(V().set(this.pos.x, gy + 0.1, this.pos.z), 0xffffff, 0.2, 1.6, 0.6, { ground: true, alpha: 0.4 });
      }
      const lightning = this.alive && ((this.isPlayer && this.F.lightning) || (charging && this.isPlayer && this.form >= 1) || this.mult > 1.3);
      this.bolt.visible = lightning && Math.random() < 0.7;
      if (lightning) { this.boltT -= dt; if (this.boltT <= 0) { this.boltT = 0.05; LB.fx.regenLightning(this.bolt, 2.0, 0.7); } }
      this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
      const gy = LB.world.groundY(this.pos.x, this.pos.z);
      this.shadow.position.set(this.pos.x, gy + 0.05, this.pos.z);
      const h = this.pos.y - gy; this.shadow.scale.setScalar(this.scale * Math.max(0.35, 1 - h * 0.02));
      this.shadow.material.opacity = Math.max(0.15, 1 - h * 0.025);
      this.shadow.visible = !this.dead;
    }

    destroy() {
      this.game.scene.remove(this.root); this.game.scene.remove(this.shadow);
      if (this.isPlayer) LB.audio.chargeLoop(false);
    }
  }
  LB.Fighter = Fighter;
})();
