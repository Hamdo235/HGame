// LIMIT BREAKER — menus, histoire, progression et boucle principale
(function () {
  const $ = (id) => document.getElementById(id);
  const S = () => LB.save;
  const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
  const hex = (c) => '#' + new THREE.Color(c).getHexString();

  const UI = {
    screens: ['title', 'chapters', 'freeSel', 'heroS', 'opts', 'dialog', 'results', 'pause'],
    show(id) {
      this.screens.forEach(s => { $(s).hidden = s !== id; });
      const inBattle = id === null || id === 'dialog' || id === 'pause';
      $('hud').hidden = !(LB.game.mode === 'battle' || LB.game.mode === 'paused' || LB.game.mode === 'dialog') || id === 'results';
      $('controls').hidden = !(id === null && LB.game.mode === 'battle');
      if (!inBattle) LB.input.reset();
      this.cur = id;
      this.checkRotate();
    },
    checkRotate() {
      const portrait = window.innerHeight > window.innerWidth * 1.05;
      const touch = matchMedia('(pointer: coarse)').matches;
      $('rotate').hidden = !(portrait && touch && $('start').hidden);
    },

    // ---------- Titre ----------
    title() {
      LB.game.showcase('title');
      LB.audio.music('menu');
      const s = S();
      $('storyProg').textContent = s.chapter >= LB.CHAPTERS.length ? 'TERMINÉE' : `CHAP. ${s.chapter + 1}/${LB.CHAPTERS.length}`;
      $('survBest').textContent = s.survivalBest ? `RECORD : VAGUE ${s.survivalBest}` : '';
      $('ptsBadge').textContent = s.points ? `${s.points} POINT${s.points > 1 ? 'S' : ''} À DÉPENSER` : `NIV. ${s.level}`;
      $('profName').textContent = `${s.name.toUpperCase()} · NIV. ${s.level}`;
      $('profBp').textContent = fmt(LB.basePower());
      this.show('title');
    },

    // ---------- Histoire ----------
    chapters() {
      const L = $('chapList'); L.innerHTML = '';
      LB.CHAPTERS.forEach((c, i) => {
        const b = document.createElement('button'); b.className = 'chap' + (i < S().chapter ? ' done' : '');
        const locked = i > S().chapter;
        b.disabled = locked;
        b.innerHTML = `<span class="n">${String(i + 1).padStart(2, '0')}</span><span><b>${locked ? '???' : c.title}</b><small>${LB.ARENAS[c.arena].name}${c.unlock ? ' · débloque un Éveil' : ''}</small></span><span class="st">${i < S().chapter ? 'TERMINÉ' : locked ? 'VERROUILLÉ' : 'JOUER ▸'}</span>`;
        b.onclick = () => { LB.audio.ui(); this.playChapter(i); };
        L.appendChild(b);
      });
      this.show('chapters');
      const cur = L.children[Math.min(S().chapter, LB.CHAPTERS.length - 1)]; if (cur) cur.scrollIntoView({ block: 'center' });
    },
    playChapter(i) {
      const c = LB.CHAPTERS[i];
      this.lastCfg = { mode: 'story', chapter: i, arena: c.arena, waves: c.waves, tokens: c.tokens, scale: 1 + i * 0.22, spar: c.spar, finale: c.finale, boss: c.waves.some(w => w.some(t => LB.ENEMIES[t].boss)) };
      this.launch(this.lastCfg, c.intro, c.tip);
    },
    launch(cfg, intro, tip) {
      LB.game.startBattle(cfg);
      $('pName').textContent = S().name.toUpperCase();
      $('controls').classList.toggle('lefty', !!S().settings.lefty);
      const go = () => {
        this.show(null);
        if (LB.game.lastBanner && LB.game.waveI === 0) LB.game.showBanner(...LB.game.lastBanner);
        if (tip) { const t = $('tip'); t.textContent = tip; t.hidden = false; t.style.opacity = 1; clearTimeout(this.tipT); this.tipT = setTimeout(() => { t.style.opacity = 0; setTimeout(() => { t.hidden = true; }, 600); }, 7000); }
        else $('tip').hidden = true;
      };
      if (intro && intro.length) this.dialog(intro, go); else go();
    },

    // ---------- Dialogues ----------
    dialog(lines, done) {
      const G = LB.game; const prev = G.mode === 'title' ? 'title' : 'battle';
      G.mode = 'dialog'; LB.input.reset();
      let i = 0;
      const box = $('dbox');
      const step = () => {
        if (i >= lines.length) { $('dialog').hidden = true; G.mode = prev; box.onclick = null; this.show(null); done && done(); return; }
        const [who, txt] = lines[i++];
        const sp = LB.SPEAKERS[who] || {};
        $('dWho').textContent = who === 'hero' ? S().name : (sp.name || who);
        box.style.setProperty('--spk', sp.color || '#ff5a24');
        $('dTxt').textContent = txt.replace(/Kaen/g, S().name);
        LB.audio.ui();
      };
      $('dialog').onclick = (e) => { if (e.target.id !== 'skipD') step(); };
      $('skipD').onclick = (e) => { e.stopPropagation(); i = lines.length; step(); };
      this.show('dialog'); $('hud').hidden = true; step();
    },

    // ---------- Fin de combat ----------
    addXp(n) {
      const s = S(); s.xp += Math.round(n); let lv = 0;
      while (s.xp >= LB.xpNeed(s.level)) { s.xp -= LB.xpNeed(s.level); s.level++; s.points += 3; lv++; }
      return lv;
    },
    battleEnd(win) {
      const G = LB.game, cfg = G.cfg, s = S();
      if (G.mode !== 'battle') return;
      LB.audio.chargeLoop(false);
      let xp = G.xpGained, unlock = 0, title = win ? 'VICTOIRE' : 'DÉFAITE', note = '';
      if (cfg.mode === 'story') {
        const c = LB.CHAPTERS[cfg.chapter];
        if (win) {
          xp += c.xp;
          if (cfg.chapter >= s.chapter) { s.chapter = cfg.chapter + 1; }
          if (c.unlock && s.forms < c.unlock) { s.forms = c.unlock; unlock = c.unlock; }
          c.waves.forEach(w => w.forEach(t => { if (LB.ENEMIES[t].boss && !s.beaten.includes(t)) s.beaten.push(t); }));
        } else { xp = Math.round(xp * 0.5 + c.xp * 0.2); note = 'Astuce : dépense tes points dans HÉROS, et charge ton ki avant les gros combats.'; }
      } else if (cfg.mode === 'survival') {
        title = 'FIN DE SURVIE'; const w = cfg.waveNum - (win ? 0 : 1);
        if (w > s.survivalBest) { s.survivalBest = w; note = 'Nouveau record !'; }
        note = `Vagues terminées : ${Math.max(0, w)}. ${note}`;
      } else if (!win) xp = Math.round(xp * 0.5);
      const lv = this.addXp(xp);
      LB.writeSave();
      const after = () => {
        const nextOk = cfg.mode === 'story' && win && cfg.chapter + 1 < LB.CHAPTERS.length;
        const F = LB.FORMS[unlock];
        $('resCard').innerHTML = `
          <h2 class="${win ? 'win' : 'lose'}">${title}</h2>
          <div class="kv"><span>XP gagnée</span><span>+${fmt(xp)}</span></div>
          <div class="kv"><span>Niveau</span><span>${s.level}${lv ? ` (+${lv})` : ''}</span></div>
          <div class="xpbar"><i style="width:${s.xp / LB.xpNeed(s.level) * 100}%"></i></div>
          <div class="kv"><span>Ennemis vaincus</span><span>${G.koCount}</span></div>
          <div class="kv"><span>Puissance de base</span><span>${fmt(LB.basePower())}</span></div>
          ${lv ? `<div class="unlock">NIVEAU SUPÉRIEUR ! +${lv * 3} POINTS</div>` : ''}
          ${unlock ? `<div class="unlock" style="color:${hex(F.aura)};border-color:${hex(F.aura)}">NOUVEL ÉVEIL : ${F.name.toUpperCase()}</div>` : ''}
          ${note ? `<p class="small">${note}</p>` : ''}
          <div class="row">
            ${nextOk ? '<button class="mbtn" id="rNext"><span>SUIVANT ▸</span></button>' : ''}
            ${!win || cfg.mode !== 'story' ? '<button class="mbtn" id="rRetry"><span>REJOUER</span></button>' : ''}
            ${s.points ? '<button class="mbtn" id="rHero"><span>HÉROS</span></button>' : ''}
            <button class="mbtn" id="rMenu"><span>MENU</span></button>
          </div>`;
        if (lv) LB.audio.levelUp();
        G.mode = 'results'; this.show('results');
        const on = (id, f) => { const b = $(id); if (b) b.onclick = () => { LB.audio.ui(); f(); }; };
        on('rNext', () => this.playChapter(cfg.chapter + 1));
        on('rRetry', () => { if (cfg.mode === 'survival') this.survival(); else this.launch(this.lastCfg); });
        on('rHero', () => this.hero());
        on('rMenu', () => this.title());
      };
      if (cfg.mode === 'story' && win && LB.CHAPTERS[cfg.chapter].outro) { G.mode = 'battle'; this.dialog(LB.CHAPTERS[cfg.chapter].outro, after); }
      else after();
    },

    // ---------- Survie ----------
    survival() {
      const gen = (n) => {
        const k = Math.min(4, 1 + Math.floor(n / 2));
        if (n % 5 === 0) { const b = ['skarn', 'lyss', 'drekk', 'vorath'][Math.floor(n / 5 - 1) % 4]; return [b]; }
        return Array.from({ length: k }, () => (n > 3 && Math.random() < 0.3 + n * 0.03 ? 'elite' : 'soldier'));
      };
      const arenas = ['canyon', 'city', 'planet', 'temple', 'void'];
      const cfg = { mode: 'survival', arena: arenas[Math.floor(Math.random() * arenas.length)], waves: [gen(1)], waveNum: 1, tokens: 2, scale: 1, endless: true };
      cfg.onWaveClear = (G) => {
        cfg.waveNum++; cfg.scale = 1 + (cfg.waveNum - 1) * 0.15; cfg.waves.push(gen(cfg.waveNum));
        const p = G.player; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.25); p.ki = Math.min(p.maxKi, p.ki + 30);
        G.popText(p.chestV(new THREE.Vector3()), '+25% VIE', '#7aff9a');
      };
      this.lastCfg = cfg;
      this.launch(cfg, null, 'Survie : tiens le plus de vagues possible. Chaque vague te soigne un peu.');
    },

    // ---------- Combat libre ----------
    free() {
      const s = S();
      const foes = ['soldier', 'elite', ...s.beaten.filter(t => t !== 'oru'), ...(s.beaten.includes('oru') ? ['oru'] : [])];
      const uniq = [...new Set(foes)];
      const arenas = Object.keys(LB.ARENAS).filter((a, i) => i === 0 || LB.CHAPTERS.some((c, j) => c.arena === a && j <= s.chapter));
      this.freeFoe = this.freeFoe && uniq.includes(this.freeFoe) ? this.freeFoe : uniq[0];
      this.freeArena = this.freeArena && arenas.includes(this.freeArena) ? this.freeArena : arenas[0];
      const draw = () => {
        $('freeFoes').innerHTML = uniq.map(t => `<button class="chip${t === this.freeFoe ? ' on' : ''}" data-f="${t}"><span class="sw" style="background:${hex(LB.ENEMIES[t].ki)}"></span>${LB.ENEMIES[t].name}</button>`).join('');
        $('freeArenas').innerHTML = arenas.map(a => `<button class="chip${a === this.freeArena ? ' on' : ''}" data-a="${a}">${LB.ARENAS[a].name}</button>`).join('');
        $('freeFoes').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { this.freeFoe = b.dataset.f; LB.audio.ui(); draw(); });
        $('freeArenas').querySelectorAll('[data-a]').forEach(b => b.onclick = () => { this.freeArena = b.dataset.a; LB.audio.ui(); draw(); });
      };
      $('freeNote').textContent = 'Bats des boss en mode Histoire pour les ajouter ici. Les combats libres donnent de l\'XP.';
      $('freeGo').onclick = () => {
        LB.audio.ui();
        const sc = 1 + Math.min(9, s.level / 2.5) * 0.22;
        this.lastCfg = { mode: 'free', arena: this.freeArena, waves: [[this.freeFoe]], tokens: 2, scale: sc, boss: LB.ENEMIES[this.freeFoe].boss, spar: this.freeFoe === 'oru' };
        this.launch(this.lastCfg);
      };
      draw(); this.show('freeSel');
    },

    // ---------- Héros ----------
    hero(tab) {
      this.heroTab = tab || this.heroTab || 'stats';
      LB.game.showcase('hero');
      document.querySelectorAll('#heroS [data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === this.heroTab); b.onclick = () => { LB.audio.ui(); this.hero(b.dataset.tab); }; });
      const B = $('heroBody'), s = S();
      $('heroTitle').textContent = `${s.name} · Niv. ${s.level}`;
      if (this.heroTab === 'stats') {
        const st = LB.playerStats();
        const rows = [['pow', 'Puissance', 'Dégâts des coups, du ki et des rayons'], ['spd', 'Vitesse', 'Vol, course et vitesse des combos'], ['end', 'Endurance', 'Points de vie'], ['spi', 'Esprit', 'Ki maximum et vitesse de charge']];
        B.innerHTML = `<div class="kv"><span>Points à dépenser</span><span>${s.points}</span></div>
          <div class="kv"><span>XP</span><span>${fmt(s.xp)} / ${fmt(LB.xpNeed(s.level))}</span></div>` +
          rows.map(([k, n, d]) => `<div class="stat"><span><b>${n}</b><small>${d}</small></span><span class="v">${s.stats[k]}</span><button class="plus" data-k="${k}" ${s.points ? '' : 'disabled'} aria-label="Ajouter un point en ${n}">+</button></div>`).join('') +
          `<div class="lbl" style="margin-top:10px">RÉSULTAT</div>
          <div class="kv"><span>Vie</span><span>${fmt(st.hp)}</span></div><div class="kv"><span>Ki</span><span>${fmt(st.ki)}</span></div>
          <div class="kv"><span>Dégâts par coup</span><span>${st.melee.toFixed(1)}</span></div><div class="kv"><span>Vitesse de vol</span><span>${st.speed.toFixed(1)}</span></div>
          <div class="kv"><span>Puissance de base</span><span>${fmt(LB.basePower())}</span></div>`;
        B.querySelectorAll('.plus').forEach(b => b.onclick = () => { if (!s.points) return; s.points--; s.stats[b.dataset.k]++; LB.writeSave(); LB.audio.ui(); this.hero(); });
      } else if (this.heroTab === 'forms') {
        const how = ['Disponible dès le début', 'Chapitre 3 de l\'Histoire', 'Chapitre 5 de l\'Histoire', 'Chapitre 8 de l\'Histoire', '???'];
        B.innerHTML = LB.FORMS.map((F, i) => {
          const ok = i <= s.forms;
          return `<div class="formRow${ok ? '' : ' lock'}"><i style="background:${hex(F.aura)}"></i><span><b>${ok || i < 4 ? F.name : '???'}</b><small>${ok ? (i ? `Dégâts ×${F.dmg} · Vitesse ×${F.spd} · Consomme ${F.drain} ki/s${F.sense ? ' · Esquive auto 35%' : ''}` : 'Ta forme naturelle') : how[i]}</small></span><span class="small">${ok ? '×' + F.bp + ' PUISSANCE' : 'VERROUILLÉ'}</span></div>`;
        }).join('') + '<p class="small">En combat : appuie sur ÉVEIL avec au moins 30% de ki pour passer à l\'éveil suivant. Quand tu es au maximum, ÉVEIL te ramène à la forme de base.</p>';
        if (s.forms) { const p = LB.game.player; p.form = s.forms; p.applyFormLook(s.forms); p.setState('charge'); }
      } else {
        const L = s.look;
        B.innerHTML = `<div class="lbl">NOM</div><input type="text" id="nameIn" maxlength="14" value="${s.name.replace(/"/g, '')}">
          <div class="lbl" style="margin-top:8px">TENUE</div><div class="chips">${Object.entries(LB.OUTFITS).map(([k, o]) => `<button class="chip${L.outfit === k ? ' on' : ''}" data-o="${k}"><span class="sw" style="background:${hex(o.top)};box-shadow:inset -6px 0 0 ${hex(o.trim)}"></span>${o.label}</button>`).join('')}</div>
          <div class="lbl">PEAU</div><div class="chips">${LB.SKINS.map((c, i) => `<button class="chip${L.skin === i ? ' on' : ''}" data-s="${i}" aria-label="Teinte ${i + 1}"><span class="sw" style="background:${hex(c)}"></span></button>`).join('')}</div>
          <div class="lbl">CHEVEUX (forme de base)</div><div class="chips">${LB.HAIRS.map((h, i) => `<button class="chip${L.hair === i ? ' on' : ''}" data-h="${i}"><span class="sw" style="background:${hex(h.c)}"></span>${h.label}</button>`).join('')}</div>`;
        const ni = $('nameIn');
        ni.onchange = () => { const v = ni.value.trim().slice(0, 14); if (v) { s.name = v; LB.writeSave(); $('heroTitle').textContent = `${s.name} · Niv. ${s.level}`; } };
        B.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { L.outfit = b.dataset.o; LB.writeSave(); LB.audio.ui(); this.hero(); });
        B.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { L.skin = +b.dataset.s; LB.writeSave(); LB.audio.ui(); this.hero(); });
        B.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { L.hair = +b.dataset.h; LB.writeSave(); LB.audio.ui(); this.hero(); });
      }
      this.show('heroS');
    },

    // ---------- Options ----------
    opts() {
      const s = S().settings, B = $('optBody');
      const seg = (key, labels) => `<div class="seg">${labels.map((l, i) => `<button data-set="${key}" data-v="${i}" class="${(+s[key]) === i ? 'on' : ''}">${l}</button>`).join('')}</div>`;
      B.innerHTML = `
        <div class="optRow"><b>Musique</b>${seg('music', ['NON', 'OUI'])}</div>
        <div class="optRow"><b>Effets sonores</b>${seg('sfx', ['NON', 'OUI'])}</div>
        <div class="optRow"><b>Difficulté</b>${seg('diff', ['FACILE', 'NORMAL', 'DIFFICILE'])}</div>
        <div class="optRow"><b>Qualité graphique</b>${seg('quality', ['BASSE', 'MOYENNE', 'HAUTE'])}</div>
        <div class="optRow"><b>Taille des boutons</b>${seg('btn', ['PETITS', 'NORMAUX', 'GRANDS'])}</div>
        <div class="optRow"><b>Mode gaucher</b>${seg('lefty', ['NON', 'OUI'])}</div>
        <div class="lbl" style="margin-top:10px">SAUVEGARDE</div>
        <p class="small">Ta progression est enregistrée dans ce navigateur. Copie ce code pour la garder en lieu sûr, ou colle un code pour la récupérer.</p>
        <textarea id="saveCode" spellcheck="false"></textarea>
        <div class="seg" style="margin-top:6px"><button id="sCopy">COPIER</button><button id="sLoad">CHARGER LE CODE</button><button id="sReset">TOUT EFFACER</button></div>
        <p class="small" id="sMsg"></p>`;
      $('saveCode').value = btoa(unescape(encodeURIComponent(JSON.stringify(S()))));
      B.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
        const k = b.dataset.set, v = +b.dataset.v;
        s[k] = (k === 'music' || k === 'sfx' || k === 'lefty') ? !!v : v;
        LB.writeSave(); LB.audio.ui(); this.applySettings(k === 'quality'); this.opts();
      });
      $('sCopy').onclick = () => { const t = $('saveCode'); const done = () => { $('sMsg').textContent = 'Code copié.'; }; try { navigator.clipboard.writeText(t.value).then(done, () => { t.select(); $('sMsg').textContent = 'Sélectionné : copie-le à la main.'; }); } catch (e) { t.select(); } };
      $('sLoad').onclick = () => {
        try { const o = JSON.parse(decodeURIComponent(escape(atob($('saveCode').value.trim())))); if (!o || !o.stats) throw 0; localStorage.setItem(LB.SAVE_KEY, JSON.stringify(o)); LB.save = LB.loadSave(); this.applySettings(true); $('sMsg').textContent = 'Sauvegarde chargée.'; }
        catch (e) { $('sMsg').textContent = 'Code invalide : vérifie que tu l\'as copié en entier.'; }
      };
      let armed = false;
      $('sReset').onclick = () => {
        if (!armed) { armed = true; $('sReset').textContent = 'CONFIRMER ?'; $('sMsg').textContent = 'Appuie encore pour effacer toute ta progression.'; return; }
        LB.save = LB.defaultSave(); LB.writeSave(); this.applySettings(true); this.opts(); $('sMsg').textContent = 'Progression effacée.';
      };
      this.show('opts');
    },
    applySettings(q) {
      const s = S().settings;
      LB.audio.sfxOn = s.sfx; LB.audio.musicOn = s.music; LB.audio.apply();
      document.documentElement.style.setProperty('--bs', [0.82, 1, 1.18][s.btn]);
      $('controls').classList.toggle('lefty', !!s.lefty);
      if (q && LB.game) LB.game.setQuality(s.quality);
    },

    pause() {
      const G = LB.game; if (G.mode !== 'battle' || G.battleOver) return;
      G.mode = 'paused'; LB.audio.chargeLoop(false); this.show('pause');
    },
  };
  LB.ui = UI;

  // ---------- Démarrage ----------
  function boot() {
    try {
      if (!window.THREE) throw new Error('Three.js introuvable');
      LB.input.init();
      LB.game = new LB.Game($('c'));
      UI.applySettings(false);
      // onKO -> vague suivante en survie
      const origKO = LB.game.onKO.bind(LB.game);
      LB.game.onKO = function (f, att) {
        if (!f.isPlayer && this.cfg && this.cfg.endless && this.enemies.filter(e => e !== f).every(e => !e.alive) && this.waveI >= this.cfg.waves.length - 1) {
          this.releaseToken(f); this.koCount++; this.xpGained += f.def.xp * (this.cfg.scale || 1);
          this.popText(f.chestV(new THREE.Vector3()), `+${Math.round(f.def.xp * (this.cfg.scale || 1))} XP`, '#ffd040');
          this.cfg.onWaveClear(this); this.slow(0.6, 0.35);
          setTimeout(() => { if (this.mode === 'battle' && !this.battleOver) this.nextWave(); }, 1600);
          return;
        }
        origKO(f, att);
      };
    } catch (e) {
      $('startTxt').textContent = 'ERREUR'; $('loadErr').textContent = 'Le jeu n\'a pas pu démarrer (' + e.message + '). Recharge la page.'; console.error(e); return;
    }
    document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { LB.audio.ui(); UI.title(); });
    $('bStory').onclick = () => { LB.audio.ui(); UI.chapters(); };
    $('bSurv').onclick = () => { LB.audio.ui(); UI.survival(); };
    $('bFree').onclick = () => { LB.audio.ui(); UI.free(); };
    $('bHero').onclick = () => { LB.audio.ui(); UI.hero('stats'); };
    $('bOpts').onclick = () => { LB.audio.ui(); UI.opts(); };
    $('pauseBtn').onclick = () => UI.pause();
    $('pResume').onclick = () => { LB.game.mode = 'battle'; UI.show(null); };
    $('pRetry').onclick = () => { UI.launch(UI.lastCfg); };
    $('pQuit').onclick = () => { UI.title(); };
    window.addEventListener('resize', () => UI.checkRotate());
    document.addEventListener('visibilitychange', () => { if (document.hidden) UI.pause(); });

    LB.game.showcase('title');
    $('startTxt').textContent = 'TOUCHE POUR COMMENCER';
    const startFn = () => {
      $('start').hidden = true; LB.audio.init(); UI.applySettings(false); UI.title();
    };
    $('start').addEventListener('pointerdown', startFn, { once: true });
    window.addEventListener('keydown', function k(e) { if (!$('start').hidden) { window.removeEventListener('keydown', k); startFn(); } });

    let last = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const G = LB.game;
      if (LB.input.pressed.pause) { if (G.mode === 'battle') UI.pause(); else if (G.mode === 'paused') { G.mode = 'battle'; UI.show(null); } }
      G.update(dt);
      G.render();
      LB.input.endFrame();
    };
    requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
