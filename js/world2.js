// LIMIT BREAKER 2.0 — 5 nouvelles dimensions, météo, effondrements, remise à zéro des décors
(function () {
  const T = THREE;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  const W = LB.World.prototype;

  Object.assign(LB.ARENAS, {
    gods: {
      name: 'Dimension des Dieux', sky: [0x7aa8ff, 0xfff2d8, 0xffffff], sunCol: 0xfff0c0, sunDir: [0.3, 0.5, -0.8],
      fog: 0xfff4e4, fogN: 90, fogF: 420, ground: [0xd8d0c0, 0xf4efe4, 0xffffff], light: 0xfff8ec, hemi: [0xe0ecff, 0xc8b890], dust: 0xf0e8d8, rock: 0xe8e0d0,
      h(x, z) { const r = Math.hypot(x, z); if (r < 70) return 0; if (r < 76) return -(r - 70) * 4; return -30 + Math.sin(x * 0.06) * Math.cos(z * 0.05) * 2; },
    },
    chaos: {
      name: 'Dimension du Chaos', sky: [0x140004, 0x7a1408, 0x1a0000], sunCol: 0xff4010, sunDir: [0.2, 0.15, -0.95],
      fog: 0x3a0806, fogN: 45, fogF: 240, ground: [0x140606, 0x2a0c08, 0xff5010], light: 0xff9070, hemi: [0x8a2010, 0x200404], dust: 0x4a1a10, rock: 0x2a0c08, night: true, weather: 'storm',
      h(x, z) { const r = Math.hypot(x, z); let h = 1.6 * Math.sin(x * 0.08) * Math.cos(z * 0.07) + 0.8 * Math.sin(x * 0.21 - z * 0.17); if (r > 110) h += Math.pow(r - 110, 1.3) * 1.1; return h; },
    },
    time: {
      name: 'Dimension Temporelle', sky: [0x060c28, 0x3a5ad0, 0x0a1030], sunCol: 0xffd040, sunDir: [0, 0.6, -0.8],
      fog: 0x18245a, fogN: 70, fogF: 340, ground: [0x1a2450, 0x2a3a78, 0xffd040], light: 0xc8d8ff, hemi: [0x6080ff, 0x101830], dust: 0x4a5a9a, rock: 0x3a4a80, night: true,
      h(x, z) { const r = Math.hypot(x, z); return r > 120 ? Math.pow(r - 120, 1.2) * 0.7 : 0; },
    },
    origin: {
      name: 'Dimension Originelle', sky: [0x04020c, 0x3a1a6a, 0x000000], sunCol: 0xc080ff, sunDir: [-0.4, 0.3, -0.85],
      fog: 0x140828, fogN: 70, fogF: 360, ground: [0x2a2030, 0x4a3a50, 0x1a1020], light: 0xd8c0ff, hemi: [0x8060ff, 0x100818], dust: 0x5a4a70, rock: 0x3a2a48, night: true,
      h(x, z) { const r = Math.hypot(x, z); if (r < 62) return 0.6 * Math.sin(x * 0.1) * Math.cos(z * 0.09); if (r < 68) return -(r - 62) * 6; return -60; },
    },
    forbidden: {
      name: 'Dimension Interdite', sky: [0x000000, 0xdcdcdc, 0x000000], sunCol: 0xffffff, sunDir: [0, 0.1, -1],
      fog: 0x202020, fogN: 60, fogF: 300, ground: [0x050505, 0x0a0a0a, 0xffffff], light: 0xffffff, hemi: [0xffffff, 0x000000], dust: 0x808080, rock: 0x101010, night: true, outline: 0xffffff,
      h() { return 0; },
    },
  });

  // sol spécifique (motifs)
  const baseGround = W.buildGround;
  W.buildGround = function (A) {
    baseGround.call(this, A);
    const m = this.group.children[this.group.children.length - 1];
    const id = this.id; if (!['gods', 'chaos', 'time', 'forbidden', 'origin'].includes(id)) return;
    const g = m.geometry, p = g.attributes.position, c = g.attributes.color; const R = rng(31);
    const C = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), n = R();
      if (id === 'gods') { if (r < 70) { const ring = Math.abs((r % 12) - 6) < 0.5 || Math.abs(((Math.atan2(z, x) * 8 / Math.PI) % 1)) < 0.04; C.set(ring ? 0xd4a030 : ((Math.floor(x / 6) + Math.floor(z / 6)) & 1) ? 0xf6f2ea : 0xe6dfd2); } else C.set(0xffffff).multiplyScalar(0.94 + n * 0.06); }
      else if (id === 'chaos') { const crack = Math.abs(Math.sin(x * 0.13 + Math.sin(z * 0.09) * 2) * Math.cos(z * 0.11 + Math.sin(x * 0.07) * 2)) < 0.06; C.set(crack ? 0xff5a10 : (n > 0.5 ? 0x1a0808 : 0x2a0c08)); }
      else if (id === 'time') { const ring = Math.abs((r % 14) - 7) < 0.35; const tick = r < 98 && Math.abs(((Math.atan2(z, x) * 6 / Math.PI) % 1 + 1) % 1 - 0.5) > 0.47; C.set(ring || tick ? 0xffd040 : 0x1e2a5a).multiplyScalar(0.9 + n * 0.15); }
      else if (id === 'forbidden') { const line = Math.abs(((x % 8) + 8) % 8 - 4) < 0.12 || Math.abs(((z % 8) + 8) % 8 - 4) < 0.12; C.set(line ? 0xffffff : 0x060606); }
      else if (id === 'origin') { C.set(r < 62 ? (n > 0.6 ? 0x5a4a68 : 0x3a2e48) : 0x1a1024); }
      c.setXYZ(i, C.r, C.g, C.b);
    }
    c.needsUpdate = true;
  };

  W.mat = function (color, o) { const m = LB.toon(color, o); return m; };
  W.ol = function (g, th) { return new T.Mesh(g, LB.outlineMat(th, this.A.outline || 0x07070d)); };

  W.props_gods = function () {
    const gold = 0xd4a030, marble = 0xf4efe4;
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2; const g = new T.CylinderGeometry(1.2, 1.4, 18, 12); g.translate(0, 9, 0);
      const m = new T.Mesh(g, this.mat(marble)); m.add(this.ol(g, 0.08));
      const cap = new T.Mesh(new T.CylinderGeometry(2, 1.4, 1.2, 12), this.mat(gold)); cap.position.y = 18.6; m.add(cap);
      this.addProp(m, Math.cos(a) * 56, Math.sin(a) * 56, 1.4, 19, 300, { color: marble });
    }
    // statues gardiennes
    [[-30, -50], [30, -50]].forEach(([x, z], k) => {
      const g = new T.Group();
      const b = new T.Mesh(new T.CylinderGeometry(3, 4, 26, 8), this.mat(marble)); b.position.y = 13; b.add(this.ol(b.geometry, 0.1)); g.add(b);
      const hd = new T.Mesh(new T.SphereGeometry(3.2, 12, 10), this.mat(marble)); hd.position.y = 29; hd.add(this.ol(hd.geometry, 0.1)); g.add(hd);
      const halo = new T.Mesh(new T.TorusGeometry(4.5, 0.3, 8, 32), new T.MeshBasicMaterial({ color: 0xffd860 })); halo.position.set(0, 30, -2); g.add(halo);
      const sw = new T.Mesh(new T.BoxGeometry(1, 30, 0.4), this.mat(gold)); sw.position.set(k ? -5 : 5, 16, 2); g.add(sw);
      this.addProp(g, x, z, 4, 32, 900, { color: marble });
    });
    // temples flottants
    const R = rng(41);
    for (let i = 0; i < 7; i++) {
      const a = R() * Math.PI * 2, r = 110 + R() * 80; const g = new T.Group();
      const base = new T.Mesh(new T.CylinderGeometry(10, 4, 8, 7), this.mat(0xcfc6b4)); base.add(this.ol(base.geometry, 0.15)); g.add(base);
      for (let k = 0; k < 6; k++) { const c = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 7, 8), this.mat(marble)); const b = k / 6 * Math.PI * 2; c.position.set(Math.cos(b) * 6, 7.5, Math.sin(b) * 6); g.add(c); }
      const roof = new T.Mesh(new T.ConeGeometry(8.5, 5, 7), this.mat(gold)); roof.position.y = 13.5; roof.add(this.ol(roof.geometry, 0.15)); g.add(roof);
      g.position.set(Math.cos(a) * r, 10 + R() * 40, Math.sin(a) * r); this.group.add(g);
      this.spinners.push({ m: g, sp: 0.05, by: g.position.y, ph: R() * 6 });
    }
    const cg = new T.SphereGeometry(1, 10, 8), cm = LB.toon(0xffffff, { transparent: true, opacity: 0.9 });
    for (let i = 0; i < 60; i++) { const a = R() * Math.PI * 2, r = 80 + R() * 220; const m = new T.Mesh(cg, cm); m.scale.set(8 + R() * 14, 3 + R() * 4, 8 + R() * 14); m.position.set(Math.cos(a) * r, -28 + R() * 4, Math.sin(a) * r); this.group.add(m); }
    this.emitters.push({ kind: 'feathers' });
  };

  W.props_chaos = function () {
    const R = rng(53);
    for (let i = 0; i < 22; i++) {
      const a = R() * Math.PI * 2, r = 30 + R() * 90; const h = 10 + R() * 30;
      const g = new T.ConeGeometry(2 + R() * 3, h, 5); g.translate(0, h / 2 - 1, 0); this.jitter(g, 1.2);
      const m = new T.Mesh(g, this.mat(0x1a0606)); m.add(this.ol(g, 0.12)); m.rotation.set((R() - 0.5) * 0.4, R() * 6, (R() - 0.5) * 0.4);
      this.addProp(m, Math.cos(a) * r, Math.sin(a) * r, 2.5, h, 260, { color: 0x2a0c08 });
    }
    for (let i = 0; i < 26; i++) { const a = R() * Math.PI * 2, r = 14 + R() * 90; this.rock(Math.cos(a) * r, Math.sin(a) * r, 0.7 + R() * 1.6, R() > 0.5 ? 0x2a0c08 : 0x3a1008); }
    for (let i = 0; i < 9; i++) { const a = R() * Math.PI * 2, r = 20 + R() * 80; this.emitters.push({ kind: 'geyser', x: Math.cos(a) * r, z: Math.sin(a) * r, t: R() * 4 }); }
    this.emitters.push({ kind: 'embers' });
  };

  W.props_time = function () {
    const R = rng(61), gold = 0xd4a030;
    const mkGear = (rad, teeth, color) => {
      const g = new T.Group();
      const ring = new T.Mesh(new T.TorusGeometry(rad, rad * 0.12, 8, 40), this.mat(color)); ring.add(this.ol(ring.geometry, 0.06)); g.add(ring);
      const tg = new T.BoxGeometry(rad * 0.22, rad * 0.22, rad * 0.18);
      for (let k = 0; k < teeth; k++) { const t = new T.Mesh(tg, ring.material); const a = k / teeth * Math.PI * 2; t.position.set(Math.cos(a) * rad * 1.12, Math.sin(a) * rad * 1.12, 0); t.rotation.z = a; g.add(t); }
      const hub = new T.Mesh(new T.CylinderGeometry(rad * 0.2, rad * 0.2, rad * 0.2, 12), ring.material); hub.rotation.x = Math.PI / 2; g.add(hub);
      for (let k = 0; k < 4; k++) { const sp = new T.Mesh(new T.BoxGeometry(rad * 2, rad * 0.06, rad * 0.06), ring.material); sp.rotation.z = k * Math.PI / 4; g.add(sp); }
      return g;
    };
    for (let i = 0; i < 9; i++) {
      const a = R() * Math.PI * 2, r = 60 + R() * 110; const g = mkGear(6 + R() * 12, 12 + Math.floor(R() * 10), R() > 0.4 ? gold : 0x8a9ac8);
      g.position.set(Math.cos(a) * r, 15 + R() * 40, Math.sin(a) * r); g.lookAt(0, g.position.y, 0); this.group.add(g);
      this.spinners.push({ m: g, sp: 0, by: g.position.y, ph: R() * 6, gear: (R() > 0.5 ? 1 : -1) * (0.1 + R() * 0.3) });
    }
    // aiguilles d'horloge géantes (destructibles)
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2; const g = new T.BoxGeometry(1.4, 14, 1.4); g.translate(0, 7, 0);
      const m = new T.Mesh(g, this.mat(i % 3 ? 0x2a3a78 : gold)); m.add(this.ol(g, 0.08));
      this.addProp(m, Math.cos(a) * 92, Math.sin(a) * 92, 1, 14, 220, { color: 0x3a4a80 });
    }
    // sabliers
    [[-25, 25], [25, 25], [0, -35]].forEach(([x, z]) => {
      const g = new T.Group(); const top = new T.Mesh(new T.ConeGeometry(2, 3, 12), new T.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.5 })); top.position.y = 4.5; top.rotation.x = Math.PI; g.add(top);
      const bot = new T.Mesh(new T.ConeGeometry(2, 3, 12), top.material); bot.position.y = 1.5; g.add(bot);
      const sand = new T.Mesh(new T.ConeGeometry(1.4, 1.6, 12), new T.MeshBasicMaterial({ color: 0xffd040 })); sand.position.y = 0.8; g.add(sand);
      [0, 6].forEach(y => { const p = new T.Mesh(new T.CylinderGeometry(2.4, 2.4, 0.4, 12), this.mat(gold)); p.position.y = y; g.add(p); });
      this.addProp(g, x, z, 2.4, 6, 120, { color: 0xbfe0ff });
    });
    this.emitters.push({ kind: 'timemotes' });
  };

  W.props_origin = function () {
    const R = rng(71);
    for (let i = 0; i < 8; i++) {
      const a = R() * Math.PI * 2, r = 120 + R() * 200, s = 6 + R() * 22;
      const cols = [0x8a5aff, 0x40e0c0, 0xff8a40, 0xffd040, 0x5a8aff];
      const pl = new T.Mesh(new T.IcosahedronGeometry(s, 1), this.mat(cols[i % 5], { emissive: cols[i % 5], emissiveIntensity: 0.25 })); pl.add(this.ol(pl.geometry, 0.3));
      if (R() > 0.4) { const ring = new T.Mesh(new T.TorusGeometry(s * 1.6, s * 0.08, 6, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); ring.rotation.x = 1.2; pl.add(ring); }
      pl.position.set(Math.cos(a) * r, 20 + R() * 90, Math.sin(a) * r); this.group.add(pl);
      this.spinners.push({ m: pl, sp: 0.1, by: pl.position.y, ph: R() * 6 });
    }
    for (let i = 0; i < 16; i++) {
      const a = R() * Math.PI * 2, r = 20 + R() * 38, h = 4 + R() * 12;
      const g = new T.OctahedronGeometry(1, 0); g.scale(h * 0.2, h, h * 0.2); g.translate(0, h * 0.5, 0);
      const c = R() > 0.5 ? 0x8a5aff : 0x40e0c0;
      const m = new T.Mesh(g, this.mat(c, { emissive: c, emissiveIntensity: 0.35 })); m.add(this.ol(g, 0.08));
      this.addProp(m, Math.cos(a) * r, Math.sin(a) * r, h * 0.2, h, 180, { color: c });
    }
    for (let i = 0; i < 30; i++) { const a = R() * Math.PI * 2, r = 70 + R() * 120; const s = 2 + R() * 6; const m = new T.Mesh(this.jitter(new T.DodecahedronGeometry(s, 0), s * 0.4), this.mat(0x3a2a48)); m.add(this.ol(m.geometry, 0.1)); m.position.set(Math.cos(a) * r, -20 + R() * 50, Math.sin(a) * r); this.group.add(m); this.spinners.push({ m, sp: (R() - 0.5) * 0.4, by: m.position.y, ph: R() * 6 }); }
    this.addStars(1400);
    this.emitters.push({ kind: 'sparkle' });
  };

  W.props_forbidden = function () {
    const R = rng(83);
    for (let i = 0; i < 26; i++) {
      const a = R() * Math.PI * 2, r = 25 + R() * 110, h = 6 + R() * 30, w = 2 + R() * 5;
      const g = new T.BoxGeometry(w, h, w * 0.5); g.translate(0, h / 2, 0);
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x000000 })); m.add(this.ol(g, 0.15));
      m.rotation.y = R() * 6; m.rotation.z = (R() - 0.5) * 0.3;
      const p = this.addProp(m, Math.cos(a) * r, Math.sin(a) * r, w * 0.5, h, 240, { color: 0x101010 });
      if (R() > 0.7) p.glitch = true;
    }
    this.emitters.push({ kind: 'glitch' });
  };

  // ---------- Météo ----------
  W.setWeather = function (kind) {
    this.weather = kind || null; this.lightT = rnd(1, 3);
    const A = this.A; if (!A) return;
    this.scene.fog.near = kind === 'fog' ? 12 : A.fogN; this.scene.fog.far = kind === 'fog' ? 90 : A.fogF;
    if (kind === 'storm') { this.scene.fog.far = Math.min(A.fogF, 220); }
  };
  W.skyFlash = function (color, dur) { this.skyFx = { c: new T.Color(color), t: 0, dur }; };

  const baseBuild = W.build;
  W.build = function (id) {
    const same = this.id === id;
    baseBuild.call(this, id);
    if (same) this.reset();
    this.setWeather(LB.ARENAS[id].weather || null);
  };
  // les décors détruits repoussent à chaque nouveau combat
  W.reset = function () {
    this.props.forEach(p => { p.alive = true; p.hp = p.max; p.fall = null; p.mesh.visible = true; p.mesh.position.set(p.x, p.y, p.z); if (p.rot0) p.mesh.rotation.copy(p.rot0); });
  };
  const baseAdd = W.addProp;
  W.addProp = function (mesh, x, z, r, h, hp, o) { const p = baseAdd.call(this, mesh, x, z, r, h, hp, o); p.rot0 = mesh.rotation.clone(); return p; };

  // effondrement : le décor bascule avant d'exploser
  W.blast = function (pos, radius, dmg) {
    const fx = LB.fx;
    this.props.forEach(p => {
      if (!p.alive || p.max > 9000) return;
      const dx = pos.x - p.x, dz = pos.z - p.z; const d = Math.hypot(dx, dz) - p.r;
      if (d > radius) return;
      if (pos.y < p.y - 2 || pos.y > p.y + p.h + 2) return;
      p.hp -= dmg;
      if (p.hp <= 0) {
        p.alive = false;
        if (p.h > 6) p.fall = { t: 0, ax: new T.Vector3(-dz, 0, dx).normalize(), dir: Math.sign(Math.random() - 0.5) || 1 };
        else this.shatter(p);
        if (LB.game && LB.game.onPropDestroyed) LB.game.onPropDestroyed(p);
      } else fx.rocks(new T.Vector3(pos.x, pos.y, pos.z), p.color, 2, 8);
    });
  };
  W.shatter = function (p) {
    const fx = LB.fx; p.mesh.visible = false; p.fall = null;
    const c = new T.Vector3(p.x, p.y + Math.min(p.h, 12) * 0.5, p.z);
    fx.rocks(c, p.color, Math.min(16, 5 + Math.floor(p.h / 3)), 12 + p.h * 0.4);
    fx.emit({ dust: true, pos: c, color: this.dustColor, count: 24, speed: 7, up: 3, size: [2, 4], size1: 7, life: [1, 2], drag: 1.5, alpha: 0.7, spread: p.r });
    fx.crater(p.x, this.groundY(p.x, p.z), p.z, p.r * 1.6);
    if (LB.audio) LB.audio.rumble();
    if (LB.game) LB.game.shake(0.3);
  };

  const baseUpdate = W.update;
  W.update = function (dt, t, focus) {
    // effondrements
    this.props.forEach(p => {
      if (!p.fall) return; p.fall.t += dt;
      const k = Math.min(1, p.fall.t / 0.7);
      p.mesh.rotation.copy(p.rot0); p.mesh.rotateOnWorldAxis(p.fall.ax, p.fall.dir * k * k * 1.3);
      p.mesh.position.y = p.y - k * k * 2;
      if (Math.random() < 0.5) LB.fx.emit({ dust: true, pos: new T.Vector3(p.x, p.y + 1, p.z), color: this.dustColor, count: 2, speed: 3, up: 2, size: [1.5, 3], size1: 5, life: [0.6, 1.2], alpha: 0.6, spread: p.r });
      if (k >= 1) this.shatter(p);
    });
    this.spinners.forEach(s => { if (s.gear) s.m.rotateZ(s.gear * dt); });
    baseUpdate.call(this, dt, t, focus);
    // ciel modifié temporairement (attaques ultimes)
    const u = this.sky.material.uniforms, A = this.A;
    if (this.skyFx) {
      this.skyFx.t += dt; const k = Math.max(0, 1 - this.skyFx.t / this.skyFx.dur);
      u.top.value.set(A.sky[0]).lerp(this.skyFx.c, k * 0.85); u.hor.value.set(A.sky[1]).lerp(this.skyFx.c, k * 0.7);
      this.scene.fog.color.set(A.fog).lerp(this.skyFx.c, k * 0.6);
      if (k <= 0) this.skyFx = null;
    }
    const fx = LB.fx, f = focus || new T.Vector3();
    this.wAcc = (this.wAcc || 0) + dt; if (this.wAcc < 0.05) return; const wd = this.wAcc; this.wAcc = 0;
    if (this.weather === 'storm' || this.weather === 'rain') {
      for (let i = 0; i < 6; i++) fx.emit({ dust: true, pos: new T.Vector3(f.x + rnd(-25, 25), f.y + rnd(8, 18), f.z + rnd(-25, 25)), vel: new T.Vector3(-3, -38, -1), color: 0xbfc8e0, count: 1, size: [0.12, 0.18], size1: 0.12, life: [0.5, 0.7], alpha: 0.55 });
    }
    if (this.weather === 'storm') {
      this.lightT -= wd;
      if (this.lightT <= 0) {
        this.lightT = rnd(1.5, 4.5);
        const x = f.x + rnd(-40, 40), z = f.z + rnd(-40, 40), gy = this.groundY(x, z);
        if (LB.powers) LB.powers.bolt(new T.Vector3(x, gy + 60, z), new T.Vector3(x, gy, z), 0xe0e8ff, 2.5);
        fx.explode(new T.Vector3(x, gy + 0.5, z), 0xbfd0ff, 2, gy); if (LB.game) LB.game.flash(0.25);
        if (LB.audio) LB.audio.thunder();
        this.blast(new T.Vector3(x, gy + 1, z), 5, 80);
      }
    }
    this.emitters.forEach(e => {
      if (e.kind === 'geyser') {
        e.t -= wd; const y = this.groundY(e.x, e.z);
        if (Math.hypot(e.x - f.x, e.z - f.z) > 120) return;
        if (e.t < 0.6) fx.emit({ pos: new T.Vector3(e.x, y + 0.3, e.z), color: 0xff5010, count: 4, speed: 2, up: 18, size: [1, 2.2], size1: 0.3, life: [0.5, 0.9], spread: 1, grav: 12 });
        if (e.t <= 0) e.t = rnd(3, 6);
      } else if (e.kind === 'feathers') {
        fx.emit({ dust: true, pos: new T.Vector3(f.x + rnd(-30, 30), f.y + rnd(4, 16), f.z + rnd(-30, 30)), vel: new T.Vector3(0.8, -0.6, 0.4), color: 0xffffff, count: 1, speed: 0.4, size: [0.15, 0.25], size1: 0.2, life: [4, 6], alpha: 0.9 });
      } else if (e.kind === 'timemotes') {
        fx.emit({ pos: new T.Vector3(f.x + rnd(-40, 40), f.y + rnd(-3, 14), f.z + rnd(-40, 40)), vel: new T.Vector3(0, 0.2, 0), color: 0xffd040, count: 1, size: [0.12, 0.25], life: [3, 5], alpha: 0.8 });
      } else if (e.kind === 'glitch') {
        if (Math.random() < 0.02) { const p = this.props.find(q => q.glitch && q.alive && !q.fall); if (p) { p.mesh.position.x = p.x + rnd(-1.5, 1.5); setTimeout(() => { if (p.alive) p.mesh.position.x = p.x; }, 90); } }
        if (Math.random() < 0.01) document.body.classList.add('glitch'), setTimeout(() => document.body.classList.remove('glitch'), 120);
      }
    });
  };
})();
