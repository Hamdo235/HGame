// LIMIT BREAKER — arènes 3D (sol, ciel, décors destructibles)
(function () {
  const T = THREE;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // pseudo-aléatoire déterministe pour les décors
  function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  LB.ARENAS = {
    canyon: {
      name: 'Canyon Rouge', sky: [0x3f78b8, 0xf2b98a, 0xd08050], sunCol: 0xfff0c0, sunDir: [0.4, 0.35, -0.85],
      fog: 0xe8b088, fogN: 70, fogF: 340, ground: [0xb05a34, 0xd88a5a, 0xe8b07a], light: 0xfff0dc, hemi: [0xbfd8ff, 0x8a4a30], dust: 0xc89070, rock: 0xa85a38,
      h(x, z) {
        const r = Math.hypot(x, z);
        let h = 0.9 * Math.sin(x * 0.05) * Math.cos(z * 0.045) + 0.35 * Math.sin(x * 0.13 + z * 0.1) + 0.2 * Math.sin(z * 0.21 - x * 0.07);
        if (r > 105) h += Math.pow(r - 105, 1.25) * 0.9;
        return h;
      },
    },
    city: {
      name: 'Ville en Cendres', sky: [0x07081a, 0x4a2238, 0x401818], sunCol: 0xff6030, sunDir: [-0.3, 0.06, -0.95],
      fog: 0x3a1c2c, fogN: 50, fogF: 260, ground: [0x2c2c34, 0x3a3a44, 0x4a4650], light: 0xffb090, hemi: [0x6070a0, 0x401a10], dust: 0x6a6070, rock: 0x5a5a66, night: true,
      h(x, z) { const r = Math.hypot(x, z); return 0.12 * Math.sin(x * 0.3) * Math.sin(z * 0.27) + (r > 150 ? (r - 150) * 0.5 : 0); },
    },
    temple: {
      name: 'Temple des Nuages', sky: [0x4a7ad0, 0xffd6b0, 0xffffff], sunCol: 0xfff4d0, sunDir: [-0.5, 0.25, -0.8],
      fog: 0xfbe2d0, fogN: 80, fogF: 380, ground: [0x8a8478, 0xa8a090, 0xf6f2ee], light: 0xfff6e8, hemi: [0xcfe4ff, 0xa08870], dust: 0xd8d0c4, rock: 0x9a9284,
      h(x, z) { const r = Math.hypot(x, z); if (r < 62) return 0; if (r < 70) return -(r - 62) * 3; return -24 + Math.sin(x * 0.08) * Math.cos(z * 0.07) * 1.5; },
    },
    planet: {
      name: 'Planète Néant', sky: [0x100424, 0x6a2a8a, 0x2a0a3a], sunCol: 0xff80ff, sunDir: [0.6, 0.2, -0.75],
      fog: 0x3a1650, fogN: 60, fogF: 300, ground: [0x24163a, 0x3a2656, 0x52386e], light: 0xe0c0ff, hemi: [0x9a70ff, 0x200a30], dust: 0x6a4a8a, rock: 0x3a2a50, night: true,
      h(x, z) {
        const r = Math.hypot(x, z);
        let h = 1.3 * Math.sin(x * 0.07) * Math.sin(z * 0.06) + 0.5 * Math.cos(x * 0.17 - z * 0.12);
        if (r > 115) h += Math.pow(r - 115, 1.2) * 0.8;
        return h;
      },
    },
    void: {
      name: 'Le Vide Blanc', sky: [0xd8dcf0, 0xfafaff, 0xe8e8f4], sunCol: 0xffffff, sunDir: [0, 0.9, -0.3],
      fog: 0xf4f4fa, fogN: 90, fogF: 420, ground: [0xe4e4ee, 0xf0f0f6, 0xfafaff], light: 0xffffff, hemi: [0xffffff, 0xb0b0c8], dust: 0xc8c8d8, rock: 0xd0d0dc,
      h() { return 0; },
    },
  };

  const SKY_VS = 'varying vec3 vW; void main(){ vW = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }';
  const SKY_FS = `uniform vec3 top; uniform vec3 hor; uniform vec3 bot; uniform vec3 sunCol; uniform vec3 sunDir; varying vec3 vW;
    void main(){ float h = vW.y; vec3 c = h > 0.0 ? mix(hor, top, pow(h, 0.55)) : mix(hor, bot, pow(-h, 0.4));
      float s = max(dot(normalize(vW), normalize(sunDir)), 0.0); c += sunCol * (pow(s, 600.0) * 1.6 + pow(s, 12.0) * 0.35 + pow(s, 3.0) * 0.08);
      gl_FragColor = vec4(c, 1.0); }`;

  class World {
    constructor(scene) {
      this.scene = scene;
      this.group = new T.Group(); scene.add(this.group);
      this.props = []; this.emitters = []; this.spinners = [];
      this.hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.75); scene.add(this.hemi);
      this.sun = new T.DirectionalLight(0xffffff, 0.95); scene.add(this.sun);
      const sky = new T.Mesh(new T.SphereGeometry(900, 32, 16), new T.ShaderMaterial({
        uniforms: { top: { value: new T.Color() }, hor: { value: new T.Color() }, bot: { value: new T.Color() }, sunCol: { value: new T.Color() }, sunDir: { value: new T.Vector3() } },
        vertexShader: SKY_VS, fragmentShader: SKY_FS, side: T.BackSide, depthWrite: false,
      }));
      sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky); this.sky = sky;
      scene.fog = new T.Fog(0xffffff, 60, 300);
      this.id = null;
      this.groundY = () => 0;
    }

    build(id) {
      if (this.id === id) return;
      this.id = id;
      const A = LB.ARENAS[id]; this.A = A;
      this.scene.remove(this.group);
      this.group.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); });
      this.group = new T.Group(); this.scene.add(this.group);
      this.props = []; this.emitters = []; this.spinners = [];
      const u = this.sky.material.uniforms;
      u.top.value.set(A.sky[0]); u.hor.value.set(A.sky[1]); u.bot.value.set(A.sky[2]); u.sunCol.value.set(A.sunCol); u.sunDir.value.set(...A.sunDir);
      this.scene.fog.color.set(A.fog); this.scene.fog.near = A.fogN; this.scene.fog.far = A.fogF;
      this.hemi.color.set(A.hemi[0]); this.hemi.groundColor.set(A.hemi[1]);
      this.sun.color.set(A.light); this.sun.position.set(A.sunDir[0] * 100, Math.max(A.sunDir[1], 0.4) * 100, A.sunDir[2] * 100);
      this.dustColor = A.dust; this.rockColor = A.rock;
      this.groundY = (x, z) => A.h(x, z);
      this.buildGround(A);
      this['props_' + id](A);
    }

    buildGround(A) {
      const S = 640, N = 128;
      const g = new T.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position; const cols = new Float32Array(p.count * 3);
      const c0 = new T.Color(A.ground[0]), c1 = new T.Color(A.ground[1]), c2 = new T.Color(A.ground[2]), c = new T.Color();
      const R = rng(7);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i); const y = A.h(x, z); p.setY(i, y);
        const n = R();
        if (this.id === 'temple') {
          const r = Math.hypot(x, z);
          if (r < 62) { const tile = (Math.floor(x / 5) + Math.floor(z / 5)) & 1; c.copy(tile ? c0 : c1).multiplyScalar(0.92 + n * 0.12); }
          else c.copy(c2).multiplyScalar(0.94 + n * 0.06);
        } else if (this.id === 'void') {
          const gx = Math.abs(((x % 10) + 10) % 10 - 5) < 0.25 || Math.abs(((z % 10) + 10) % 10 - 5) < 0.25;
          c.copy(gx ? new T.Color(0xc8c8dc) : c1).multiplyScalar(0.97 + n * 0.03);
        } else if (this.id === 'city') {
          const road = Math.abs(((x % 40) + 40) % 40 - 20) < 4 || Math.abs(((z % 40) + 40) % 40 - 20) < 4;
          c.copy(road ? c0 : c1).multiplyScalar(0.85 + n * 0.25);
        } else {
          const t = Math.min(1, Math.max(0, (y + 1.5) / 6));
          c.copy(c0).lerp(c1, Math.min(1, t * 2)); if (t > 0.5) c.lerp(c2, (t - 0.5) * 2);
          c.multiplyScalar(0.88 + n * 0.22);
        }
        cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new T.BufferAttribute(cols, 3));
      g.computeVertexNormals();
      const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
      this.group.add(m);
    }

    addProp(mesh, x, z, radius, height, hp, opts = {}) {
      const y = opts.y !== undefined ? opts.y : this.groundY(x, z);
      mesh.position.set(x, y, z); this.group.add(mesh);
      const p = { mesh, x, z, y, r: radius, h: height, hp, max: hp, color: opts.color || this.rockColor, alive: true, solid: opts.solid !== false };
      this.props.push(p); return p;
    }

    jitter(g, a) { const p = g.attributes.position; const R = rng(Math.floor(a * 1000) + p.count); for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) + (R() - 0.5) * a); p.setZ(i, p.getZ(i) + (R() - 0.5) * a); p.setY(i, p.getY(i) + (R() - 0.5) * a * 0.5); } g.computeVertexNormals(); return g; }

    rock(x, z, s, color, hp) {
      const g = this.jitter(new T.DodecahedronGeometry(s, 0), s * 0.3);
      const m = new T.Mesh(g, LB.toon(color)); m.add(new T.Mesh(g, LB.outlineMat(0.06)));
      m.rotation.set(Math.random(), Math.random() * 6, Math.random());
      return this.addProp(m, x, z, s * 0.9, s * 1.5, hp || 30, { color });
    }

    ring(n, r0, r1, seed, fn) { const R = rng(seed); for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, r = r0 + R() * (r1 - r0); fn(Math.cos(a) * r, Math.sin(a) * r, R, i); } }

    props_canyon(A) {
      this.ring(16, 42, 120, 3, (x, z, R) => {
        const h = 10 + R() * 28, rt = 4 + R() * 6, rb = rt * (1.15 + R() * 0.3);
        const g = this.jitter(new T.CylinderGeometry(rt, rb, h, 7, 3), 1.4); g.translate(0, h / 2 - 1, 0);
        const cols = [0xb8643a, 0xc87a4a, 0x9a4e2e];
        const m = new T.Mesh(g, LB.toon(cols[Math.floor(R() * 3)])); m.add(new T.Mesh(g, LB.outlineMat(0.15)));
        this.addProp(m, x, z, rb, h, 260, { color: 0xb8643a });
      });
      this.ring(30, 14, 100, 9, (x, z, R) => this.rock(x, z, 0.6 + R() * 1.6, R() > 0.5 ? 0xa85a38 : 0xc48a60));
      this.emitters.push({ kind: 'dustwind' });
    }

    props_city(A) {
      const win = document.createElement('canvas'); win.width = 64; win.height = 128; const g2 = win.getContext('2d');
      g2.fillStyle = '#1a1820'; g2.fillRect(0, 0, 64, 128);
      for (let y = 6; y < 128; y += 12) for (let x = 5; x < 64; x += 12) { const lit = Math.random(); g2.fillStyle = lit > 0.75 ? '#ffb060' : lit > 0.6 ? '#ff6a30' : '#26242e'; g2.fillRect(x, y, 6, 7); }
      const tex = new T.CanvasTexture(win); tex.wrapS = tex.wrapT = T.RepeatWrapping;
      const R = rng(21);
      for (let gx = -6; gx <= 6; gx++) for (let gz = -6; gz <= 6; gz++) {
        const cx = gx * 40, cz = gz * 40; const d = Math.hypot(cx, cz);
        if (d < 34 || d > 230) continue;
        const n = 1 + Math.floor(R() * 2);
        for (let k = 0; k < n; k++) {
          const w = 8 + R() * 8, dd = 8 + R() * 8, h = 10 + R() * 34 * (d > 120 ? 1.4 : 1);
          const geo = new T.BoxGeometry(w, h, dd); geo.translate(0, h / 2, 0);
          const t = tex.clone(); t.needsUpdate = true; t.repeat.set(w / 8, h / 10);
          const shade = 0.35 + R() * 0.25;
          const mat = new T.MeshLambertMaterial({ color: new T.Color(shade, shade * 0.95, shade * 1.05), emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.9, map: t });
          const m = new T.Mesh(geo, mat); m.add(new T.Mesh(geo, LB.outlineMat(0.12)));
          m.rotation.y = (R() - 0.5) * 0.2; m.rotation.z = R() > 0.8 ? (R() - 0.5) * 0.25 : 0;
          this.addProp(m, cx + (R() - 0.5) * 14, cz + (R() - 0.5) * 14, Math.max(w, dd) * 0.6, h, 320, { color: 0x5a5a66 });
        }
        if (R() > 0.55 && d < 160) this.emitters.push({ kind: 'fire', x: cx + (R() - 0.5) * 20, z: cz + (R() - 0.5) * 20, s: 1 + R() * 1.5 });
      }
      this.ring(20, 16, 90, 5, (x, z, R) => this.rock(x, z, 0.5 + R() * 1.1, 0x55545e));
      this.emitters.push({ kind: 'embers' });
    }

    props_temple(A) {
      const red = 0xb8302a, wood = 0x5a2a1a, roof = 0x2a3a4a, stone = 0xb8b0a0;
      // piliers
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2; const g = new T.CylinderGeometry(1, 1.1, 14, 10); g.translate(0, 7, 0);
        const m = new T.Mesh(g, LB.toon(red)); m.add(new T.Mesh(g, LB.outlineMat(0.08)));
        const cap = new T.Mesh(new T.BoxGeometry(3, 0.8, 3), LB.toon(wood)); cap.position.y = 14.2; m.add(cap);
        this.addProp(m, Math.cos(a) * 48, Math.sin(a) * 48, 1.1, 14.5, 180, { color: red });
      }
      // pagode
      const pag = new T.Group();
      for (let l = 0; l < 4; l++) {
        const w = 18 - l * 3.5, h = 6;
        const b = new T.Mesh(new T.BoxGeometry(w * 0.7, h, w * 0.7), LB.toon(l === 0 ? stone : red)); b.position.y = l * 8 + h / 2; b.add(new T.Mesh(b.geometry, LB.outlineMat(0.12)));
        const rg = new T.ConeGeometry(w * 0.75, 3.2, 4); const r = new T.Mesh(rg, LB.toon(roof)); r.rotation.y = Math.PI / 4; r.position.y = l * 8 + h + 1.3; r.add(new T.Mesh(rg, LB.outlineMat(0.12)));
        pag.add(b); pag.add(r);
      }
      const sp = new T.Mesh(new T.ConeGeometry(0.4, 6, 6), LB.toon(0xe0b040)); sp.position.y = 36; pag.add(sp);
      this.addProp(pag, 0, -95, 0, 0, 99999, { solid: false, y: -24 });
      // escaliers vers la pagode
      for (let s = 0; s < 8; s++) { const st = new T.Mesh(new T.BoxGeometry(12, 1, 3), LB.toon(stone)); st.position.set(0, -s * 3, -64 - s * 3); this.group.add(st); }
      // lanternes
      [[-14, 22], [14, 22], [-14, -22], [14, -22]].forEach(([x, z]) => {
        const g = new T.Group(); const b = new T.Mesh(new T.CylinderGeometry(0.5, 0.8, 2.2, 6), LB.toon(stone)); b.position.y = 1.1; g.add(b);
        const t = new T.Mesh(new T.BoxGeometry(1.4, 1.2, 1.4), new T.MeshBasicMaterial({ color: 0xffd080 })); t.position.y = 2.8; g.add(t);
        const r = new T.Mesh(new T.ConeGeometry(1.3, 1, 4), LB.toon(roof)); r.rotation.y = Math.PI / 4; r.position.y = 3.8; g.add(r);
        this.addProp(g, x, z, 0.8, 4, 40, { color: stone });
      });
      // mer de nuages
      const cg = new T.SphereGeometry(1, 10, 8);
      const cm = LB.toon(0xffffff, { transparent: true, opacity: 0.92 });
      this.ring(70, 75, 300, 11, (x, z, R) => {
        const m = new T.Mesh(cg, cm); m.scale.set(8 + R() * 14, 3 + R() * 4, 8 + R() * 14); m.position.set(x, -22 + R() * 4, z); this.group.add(m);
      });
      this.emitters.push({ kind: 'petals' });
    }

    props_planet(A) {
      const cols = [0xb070ff, 0x60e0ff, 0xff70d0];
      this.ring(22, 30, 120, 13, (x, z, R) => {
        const h = 6 + R() * 22; const g = new T.OctahedronGeometry(1, 0); g.scale(h * 0.18, h, h * 0.18); g.translate(0, h * 0.6, 0);
        const c = cols[Math.floor(R() * 3)];
        const m = new T.Mesh(g, LB.toon(c, { emissive: c, emissiveIntensity: 0.35 })); m.add(new T.Mesh(g, LB.outlineMat(0.1)));
        m.rotation.set((R() - 0.5) * 0.4, R() * 6, (R() - 0.5) * 0.4);
        this.addProp(m, x, z, h * 0.18, h * 1.4, 160, { color: c });
      });
      this.ring(26, 14, 100, 17, (x, z, R) => this.rock(x, z, 0.6 + R() * 1.4, 0x3a2a50));
      // lunes
      const m1 = new T.Mesh(new T.SphereGeometry(40, 24, 16), new T.MeshBasicMaterial({ color: 0xd8b0ff, fog: false })); m1.position.set(-300, 220, -600); this.group.add(m1);
      const m2 = new T.Mesh(new T.SphereGeometry(18, 20, 12), new T.MeshBasicMaterial({ color: 0x80e8ff, fog: false })); m2.position.set(180, 160, -620); this.group.add(m2);
      this.addStars(900);
      this.emitters.push({ kind: 'sparkle' });
    }

    props_void(A) {
      const geos = [new T.IcosahedronGeometry(3, 0), new T.BoxGeometry(4, 4, 4), new T.TorusGeometry(3, 0.8, 8, 16), new T.OctahedronGeometry(3, 0)];
      this.ring(28, 30, 160, 23, (x, z, R, i) => {
        const g = geos[i % 4]; g.userData = {};
        const m = new T.Mesh(g, LB.toon(R() > 0.8 ? 0x20202a : 0xe8e8f2)); const o = new T.Mesh(g, LB.outlineMat(0.1)); m.add(o);
        m.geometry.userData.shared = true; o.userData.shared = true; m.userData.shared = true;
        const s = 0.6 + R() * 2; m.scale.setScalar(s);
        const y = 4 + R() * 40;
        this.addProp(m, x, z, 3 * s, 3 * s, 120, { y, color: 0xd0d0dc, solid: false });
        this.spinners.push({ m, sp: (R() - 0.5) * 0.6, by: y, ph: R() * 6 });
      });
      this.emitters.push({ kind: 'motes' });
    }

    addStars(n) {
      const g = new T.BufferGeometry(); const p = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 1.3 + 0.08; p[i * 3] = Math.cos(a) * Math.cos(e) * 800; p[i * 3 + 1] = Math.sin(e) * 800; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 800; }
      g.setAttribute('position', new T.BufferAttribute(p, 3));
      const s = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false }));
      s.frustumCulled = false; this.group.add(s);
    }

    // Dégâts aux décors depuis une explosion
    blast(pos, radius, dmg) {
      const fx = LB.fx;
      this.props.forEach(p => {
        if (!p.alive || p.max > 9000) return;
        const dx = pos.x - p.x, dz = pos.z - p.z; const d = Math.hypot(dx, dz) - p.r;
        if (d > radius) return;
        if (pos.y < p.y - 2 || pos.y > p.y + p.h + 2) return;
        p.hp -= dmg;
        if (p.hp <= 0) {
          p.alive = false; p.mesh.visible = false;
          const c = new T.Vector3(p.x, p.y + Math.min(p.h, 12) * 0.5, p.z);
          fx.rocks(c, p.color, Math.min(14, 4 + Math.floor(p.h / 3)), 12 + p.h * 0.4);
          fx.emit({ dust: true, pos: c, color: this.dustColor, count: 20, speed: 6, up: 3, size: [2, 4], size1: 6, life: [1, 2], drag: 1.5, alpha: 0.7, spread: p.r });
          fx.crater(p.x, this.groundY(p.x, p.z), p.z, p.r * 1.4);
          if (LB.audio) LB.audio.rumble();
        } else {
          fx.rocks(new T.Vector3(pos.x, pos.y, pos.z), p.color, 2, 8);
        }
      });
    }

    // Collision cylindrique combattant / décors
    collide(pos, rad) {
      for (const p of this.props) {
        if (!p.alive || !p.solid || p.r <= 0) continue;
        if (pos.y > p.y + p.h) continue;
        const dx = pos.x - p.x, dz = pos.z - p.z; const d = Math.hypot(dx, dz); const m = p.r + rad;
        if (d < m && d > 0.001) { pos.x = p.x + dx / d * m; pos.z = p.z + dz / d * m; }
      }
    }

    update(dt, t, focus) {
      const fx = LB.fx; if (!fx) return;
      this.spinners.forEach(s => { s.m.rotation.y += s.sp * dt; s.m.rotation.x += s.sp * 0.5 * dt; s.m.position.y = s.by + Math.sin(t * 0.5 + s.ph) * 1.5; });
      this.acc = (this.acc || 0) + dt; if (this.acc < 0.08) return; this.acc = 0;
      const f = focus || new T.Vector3();
      this.emitters.forEach(e => {
        if (e.kind === 'fire') {
          if (Math.hypot(e.x - f.x, e.z - f.z) > 150) return;
          const y = this.groundY(e.x, e.z);
          fx.emit({ pos: new T.Vector3(e.x, y + 0.5, e.z), color: 0xff6a20, count: 3, speed: 1, up: 5 * e.s, size: [1.5 * e.s, 3 * e.s], size1: 0.4, life: [0.6, 1.1], spread: e.s, vary: 0.1 });
          fx.emit({ dust: true, pos: new T.Vector3(e.x, y + 3 * e.s, e.z), color: 0x2a2228, count: 1, speed: 0.5, up: 4, size: [3, 4], size1: 8, life: [2, 3], alpha: 0.5 });
        } else if (e.kind === 'embers') {
          fx.emit({ pos: new T.Vector3(f.x + rnd(-30, 30), f.y + rnd(-2, 8), f.z + rnd(-30, 30)), color: 0xff8a30, count: 2, speed: 1, up: 1.5, size: [0.12, 0.25], life: [2, 4], alpha: 0.9 });
        } else if (e.kind === 'dustwind') {
          fx.emit({ dust: true, pos: new T.Vector3(f.x + rnd(-40, 40), this.groundY(f.x, f.z) + 0.5, f.z + rnd(-40, 40)), vel: new T.Vector3(4, 0.2, 1), color: this.dustColor, count: 1, size: [1.5, 3], size1: 5, life: [2, 3], alpha: 0.25 });
        } else if (e.kind === 'petals') {
          fx.emit({ dust: true, pos: new T.Vector3(f.x + rnd(-30, 30), f.y + rnd(4, 14), f.z + rnd(-30, 30)), vel: new T.Vector3(1.5, -0.8, 0.6), color: 0xffb0c8, count: 1, speed: 0.5, size: [0.15, 0.25], size1: 0.2, life: [4, 6], alpha: 0.9 });
        } else if (e.kind === 'sparkle') {
          fx.emit({ pos: new T.Vector3(f.x + rnd(-40, 40), f.y + rnd(-3, 12), f.z + rnd(-40, 40)), color: Math.random() > 0.5 ? 0xb070ff : 0x60e0ff, count: 2, speed: 0.3, up: 0.6, size: [0.15, 0.3], life: [1.5, 3] });
        } else if (e.kind === 'motes') {
          fx.emit({ dust: true, pos: new T.Vector3(f.x + rnd(-40, 40), f.y + rnd(-2, 14), f.z + rnd(-40, 40)), color: 0x9090b0, count: 1, speed: 0.3, size: [0.12, 0.2], life: [3, 5], alpha: 0.6 });
        }
      });
    }
  }
  LB.World = World;
})();
