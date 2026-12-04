// LIMIT BREAKER — Ciblage : toucher un ennemi pour le viser, bouton CIBLE, marqueur au-dessus de la cible,
// flèches vers les ennemis hors écran. Éveils sans perte de ki. Conseil de forme (un toucher = bonne forme).
// Chargé après forms3.js.
(function () {
  const T = THREE;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const $ = (id) => document.getElementById(id);
  const G = LB.Game.prototype;

  // ---------- Éveils sans consommation de ki ----------
  LB.FORMS.forEach(F => { F.drain = 0; });

  // ---------- Choix de la cible ----------
  const fb = (g) => { g.tgtFlash = 0.4; if (LB.audio && LB.audio.ui) LB.audio.ui(); };
  G.setTarget = function (e) {
    const p = this.player; if (!p || !e || !e.alive || e.isPlayer || e === p.target) return;
    p.target = e; fb(this);
  };
  const baseRet = G.retarget;
  G.retarget = function (nearest) {
    const old = this.player && this.player.target;
    baseRet.call(this, nearest);
    if (!nearest && this.player && this.player.target && this.player.target !== old) fb(this);
  };

  // toucher un ennemi à l'écran : on prend le plus proche du doigt
  const tp = V();
  function project(g, e, out) {
    e.chestV(out).project(g.camera);
    return out;
  }
  function pick(g, cx, cy) {
    const r = g.renderer.domElement.getBoundingClientRect(); let best = null, bd = Infinity;
    for (const e of g.enemies) {
      if (!e.alive) continue;
      project(g, e, tp); if (tp.z > 1) continue;
      const sx = r.left + (tp.x + 1) / 2 * r.width, sy = r.top + (1 - tp.y) / 2 * r.height;
      const d = Math.hypot(sx - cx, sy - cy);
      if (d < 60 + 40 * (e.scale || 1) && d < bd) { bd = d; best = e; }
    }
    return best;
  }
  let bound = false;
  function bind() {
    if (bound) return; bound = true;
    $('c').addEventListener('pointerdown', (ev) => {
      const g = LB.game; if (!g || g.mode !== 'battle' || !g.player) return;
      const e = pick(g, ev.clientX, ev.clientY); if (e) g.setTarget(e);
    });
    const tip = $('formTip');
    tip.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      const g = LB.game, p = g && g.player, i = +tip.dataset.f;
      if (p && g.mode === 'battle' && i >= 0) p.transformTo(i);
    });
  }

  // ---------- Marqueur 3D au-dessus de la cible ----------
  function marker(g) {
    if (!g._tm) {
      const m = new T.MeshBasicMaterial({ color: 0xff3d4f, depthTest: false, transparent: true, opacity: 0.95 });
      const grp = new T.Group();
      const c = new T.Mesh(new T.ConeGeometry(0.2, 0.38, 4), m); c.rotation.x = Math.PI; c.renderOrder = 999; grp.add(c);
      const ring = new T.Mesh(new T.RingGeometry(0.5, 0.6, 32), new T.MeshBasicMaterial({ color: 0xff3d4f, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.renderOrder = 998;
      grp.frustumCulled = false; c.frustumCulled = false; ring.frustumCulled = false;
      g._tm = grp; g._tring = ring;
    }
    if (g._tm.parent !== g.scene) { g.scene.add(g._tm); g.scene.add(g._tring); }
    return g._tm;
  }

  // ---------- Flèches vers les ennemis hors écran ----------
  const arrows = [];
  function arrow(i) {
    if (!arrows[i]) { const d = document.createElement('div'); d.className = 'offArrow'; $('hud').appendChild(d); arrows[i] = d; }
    return arrows[i];
  }

  // meilleure forme possédée contre la cible (élément faible), ou -1
  function advice(p, t) {
    if (!t || !t.def || !t.alive) return -1;
    let weak = t.def.weak || [];
    if (t.def.phaseWeak) weak = t.def.phaseWeak[Math.min(t.phaseI || 0, t.def.phaseWeak.length - 1)];
    if (!weak.length || weak.includes(p.F.el) || p.F.el === 'all') return -1;
    let best = -1;
    LB.FORMS.forEach((F, i) => { if (i && weak.includes(F.el) && LB.formOwned(i) && (best < 0 || F.dmg > LB.FORMS[best].dmg)) best = i; });
    return best;
  }

  function updTarget(g, rdt) {
    const p = g.player, inBattle = g.mode === 'battle' && p && p.alive;
    const t = inBattle ? p.target : null;
    const m = g._tm ? g._tm : (inBattle ? marker(g) : null);
    if (m) {
      const show = !!(t && t.alive);
      m.visible = g._tring.visible = show;
      if (show) {
        g.tgtFlash = Math.max(0, (g.tgtFlash || 0) - rdt);
        const s = t.scale || 1, k = 1 + g.tgtFlash * 2.2;
        m.position.set(t.pos.x, t.pos.y + 2.45 * s + Math.sin(g.time * 5) * 0.08, t.pos.z);
        m.rotation.y += rdt * 3; m.scale.setScalar(k * Math.max(0.8, Math.sqrt(s)));
        g._tring.position.set(t.pos.x, t.pos.y + 0.05, t.pos.z); g._tring.scale.setScalar(s * (1 + g.tgtFlash));
      }
    }
    // flèches
    let n = 0;
    if (inBattle) {
      const W = innerWidth, H = innerHeight;
      for (const e of g.enemies) {
        if (!e.alive) continue;
        project(g, e, tp);
        let x = tp.x, y = tp.y; const behind = tp.z > 1;
        if (behind) { x = -x; y = -y; }
        if (!behind && Math.abs(x) < 0.96 && Math.abs(y) < 0.92) continue;
        const k = 1 / Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.78, 1e-3);
        x *= k; y *= k;
        const d = arrow(n++), isT = e === t;
        d.style.display = 'block';
        d.classList.toggle('tgt', isT);
        d.style.transform = `translate(${(x + 1) / 2 * W}px, ${(1 - y) / 2 * H}px) rotate(${Math.atan2(-y, x)}rad)`;
      }
    }
    for (let i = n; i < arrows.length; i++) arrows[i].style.display = 'none';
    // bouton CIBLE et conseil : placés juste sous le panneau de la cible (sa hauteur varie)
    if (inBattle) {
      const tpan = $('tPanel'), y = Math.round((tpan && !tpan.hidden ? tpan.getBoundingClientRect().bottom : 40) + 8) + 'px';
      for (const id of ['tgtBtn', 'formTip']) { const el = $(id); if (el && el.style.top !== y) el.style.top = y; }
    }
    // bouton CIBLE : seulement s'il y a plusieurs ennemis
    const alive = inBattle ? g.enemies.filter(e => e.alive) : [];
    const btn = $('tgtBtn');
    if (btn) {
      const many = alive.length > 1; if (btn.hidden === many) btn.hidden = !many;
      if (many) { const txt = `${alive.indexOf(t) + 1}/${alive.length}`; const sm = btn.lastChild; if (sm.textContent !== txt) sm.textContent = txt; }
    }
    // conseil de forme
    const tip = $('formTip');
    if (tip) {
      const i = inBattle && p.canAct ? advice(p, t) : -1;
      if (i < 0) { if (!tip.hidden) tip.hidden = true; }
      else {
        const F = LB.FORMS[i], E = LB.ELEMENTS[F.el];
        if (tip.dataset.f !== String(i)) {
          tip.dataset.f = String(i);
          tip.innerHTML = `<small>FORME EFFICACE</small><b>${F.short}</b><span style="color:${E.color}">${E.name}</span>`;
          tip.style.setProperty('--c', E.color);
        }
        if (tip.hidden) tip.hidden = false;
      }
    }
  }

  const baseUpdate = G.update;
  G.update = function (rdt) {
    baseUpdate.call(this, rdt);
    if (this.mode === 'battle') bind();
    updTarget(this, rdt);
  };
})();
