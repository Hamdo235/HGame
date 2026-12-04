// LIMIT BREAKER — menus, histoire, progression et boucle principale
(function () {
  const $ = (id) => document.getElementById(id);
  const S = () => LB.save;
  const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
  const hex = (c) => '#' + new THREE.Color(c).getHexString();

  const UI = {
    screens: ['title', 'chapters', 'freeSel', 'heroS', 'opts', 'dialog', 'results', 'pause', 'modesS'],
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
      $('profName').textContent = `${s.name.toUpperCase()} · NIV. ${s.level} · ${LB.repName().toUpperCase()}`;
      $('profBp').textContent = fmt(LB.basePower());
      this.show('title');
    },

    // ---------- Histoire ----------
    chapters() {
      const L = $('chapList'); L.innerHTML = '';
      LB.CHAPTERS.forEach((c, i) => {
        if (i === 0 || (c.saga || 1) !== (LB.CHAPTERS[i - 1].saga || 1)) {
          const h = document.createElement('div'); h.className = 'chap sagaHdr';
          h.innerHTML = `<b>${(c.saga || 1) === 1 ? 'SAGA I · AU-DELÀ DE LA LIMITE' : 'SAGA II · L\'ANOMALIE'}</b>`; L.appendChild(h);
        }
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
      this.lastCfg = { mode: 'story', chapter: i, arena: c.arena, waves: c.waves, tokens: c.tokens, scale: (c.saga === 2 ? 1 : 1 + i * 0.1), spar: c.spar, finale: c.finale || c.finale2, event: c.event, boss: c.waves.some(w => w.some(t => LB.ENEMIES[t].boss)) };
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
      } else if (cfg.mode === 'bossrush') {
        title = win ? 'BOSS RUSH TERMINÉ' : 'BOSS RUSH'; const rounds = (cfg.round || 1) - (win ? 0 : 1);
        if (win) { G.achieve('bossrush'); const tm = Math.round(G.battleTime); if (!s.records.bossrush || tm < s.records.bossrush) { s.records.bossrush = tm; note = 'Nouveau record de temps !'; } }
        note = `Boss vaincus : ${win ? cfg.waves.length : rounds} / ${cfg.waves.length}. ${note}`;
        if (!win) xp = Math.round(xp * 0.6);
      } else if (cfg.mode === 'tournament') {
        const rounds = (cfg.round || 1) - (win ? 0 : 1); title = win ? 'CHAMPION DIVIN' : 'TOURNOI DIVIN';
        if (rounds > (s.records.tournament || 0)) { s.records.tournament = rounds; note = 'Nouveau record !'; }
        if (win) { G.achieve('tournament'); s.points += 2; note += ' +2 points de stats.'; }
        note = `Manches gagnées : ${rounds} / ${cfg.waves.length}. ${note}`;
      } else if (cfg.mode === 'destruction') {
        title = 'DESTRUCTION'; const sc = G.score || 0; xp = Math.round(sc / 20);
        if (sc > (s.records.destruction || 0)) { s.records.destruction = sc; note = 'Nouveau record !'; }
        if (sc >= 30000) G.achieve('destroy');
        note = `Score : ${sc.toLocaleString('fr-FR')} points. ${note}`;
      } else if (cfg.mode === 'training') { xp = 0; title = 'ENTRAÎNEMENT'; }
      else if (cfg.mode === 'cosmic') { const C = LB.COSMIC.find(c => c.id === cfg.cosmic); title = win ? 'DÉFI RÉUSSI' : 'DÉFI ÉCHOUÉ'; note = C.name + ' · ' + C.desc; if (!win) xp = Math.round(xp * 0.5); }
      else if (!win) xp = Math.round(xp * 0.5);
      if (cfg.mode === 'story' && win && cfg.chapter === 15) G.achieve('story');
      if (cfg.mode === 'story' && win && cfg.chapter === LB.CHAPTERS.length - 1) G.achieve('saga2');
      if (cfg.mode === 'story' && win) s.rep = (s.rep || 0) + 40;
      if (cfg.mode === 'survival') { const w = cfg.waveNum - (win ? 0 : 1); if (w >= 10) G.achieve('surv10'); if (w >= 25) G.achieve('surv25'); }
      const rank = (() => { let r = 'D'; [[0, 'D'], [5, 'C'], [10, 'B'], [20, 'A'], [35, 'S'], [60, 'SS'], [100, 'SSS']].forEach(([n, l]) => { if (G.maxCombo >= n) r = l; }); return r; })();
      const bonus = Math.round(xp * ({ D: 0, C: 0.05, B: 0.1, A: 0.2, S: 0.3, SS: 0.45, SSS: 0.6 })[rank]);
      xp += bonus;
      if (G.maxCombo > (s.bestCombo || 0)) s.bestCombo = G.maxCombo;
      const lv = this.addXp(xp);
      LB.writeSave();
      const after = () => {
        const nextOk = cfg.mode === 'story' && win && cfg.chapter + 1 < LB.CHAPTERS.length;
        const F = LB.FORMS[unlock];
        $('resCard').innerHTML = `
          <h2 class="${win ? 'win' : 'lose'}">${title}</h2>
          <div class="kv"><span>XP gagnée</span><span>+${fmt(xp)}</span></div>
          ${G.eclatsGained ? `<div class="kv"><span>Éclats gagnés</span><span>+${G.eclatsGained} ✦</span></div>` : ''}
          <div class="kv"><span>Niveau</span><span>${s.level}${lv ? ` (+${lv})` : ''}</span></div>
          <div class="xpbar"><i style="width:${s.xp / LB.xpNeed(s.level) * 100}%"></i></div>
          <div class="kv"><span>Meilleur combo</span><span>${G.maxCombo} coups · note ${rank}</span></div>
          ${bonus ? `<div class="kv"><span>Bonus de style</span><span>+${fmt(bonus)} XP</span></div>` : ''}
          <div class="kv"><span>Ennemis vaincus</span><span>${G.koCount}</span></div>
          <div class="kv"><span>Puissance de base</span><span>${fmt(LB.basePower())}</span></div>
          ${lv ? `<div class="unlock">NIVEAU SUPÉRIEUR ! +${lv * 3} POINTS</div>` : ''}
          ${unlock ? `<div class="unlock" style="color:${hex(F.aura)};border-color:${hex(F.aura)}">NOUVEL ÉVEIL : ${F.name.toUpperCase()}</div>` : ''}
          ${note ? `<p class="small">${note}</p>` : ''}
          <div class="row">
            ${nextOk ? '<button class="mbtn" id="rNext"><span>SUIVANT ▸</span></button>' : ''}
            ${!win || cfg.mode !== 'story' ? '<button class="mbtn" id="rRetry"><span>REJOUER</span></button>' : ''}
            ${cfg.mode !== 'story' && cfg.mode !== 'survival' && cfg.mode !== 'free' ? '<button class="mbtn" id="rModes"><span>MODES</span></button>' : ''}
            ${s.points ? '<button class="mbtn" id="rHero"><span>HÉROS</span></button>' : ''}
            <button class="mbtn" id="rMenu"><span>MENU</span></button>
          </div>`;
        if (lv) LB.audio.levelUp();
        G.mode = 'results'; this.show('results');
        const on = (id, f) => { const b = $(id); if (b) b.onclick = () => { LB.audio.ui(); f(); }; };
        on('rNext', () => this.playChapter(cfg.chapter + 1));
        on('rRetry', () => { if (cfg.mode === 'survival') this.survival(); else if (cfg.mode === 'tournament') this.tournament(); else this.launch(this.lastCfg); });
        on('rHero', () => this.hero());
        on('rModes', () => this.modes());
        on('rMenu', () => this.title());
      };
      if (cfg.mode === 'story' && win && LB.CHAPTERS[cfg.chapter].outro) { G.mode = 'battle'; this.dialog(LB.CHAPTERS[cfg.chapter].outro, after); }
      else after();
    },

    // ---------- Survie ----------
    survival() {
      const gen = (n) => {
        const k = Math.min(4, 1 + Math.floor(n / 2));
        if (n % 5 === 0) { const b = ['skarn', 'lyss', 'drekk', 'vorath', 'echo', 'nyx', 'aeon', 'zero'][Math.floor(n / 5 - 1) % 8]; return [b]; }
        return Array.from({ length: k }, () => (n > 12 && Math.random() < 0.4 ? 'sentinel' : n > 3 && Math.random() < 0.3 + n * 0.03 ? 'elite' : 'soldier'));
      };
      const arenas = ['canyon', 'city', 'planet', 'temple', 'void', ...(S().chapter >= 17 ? ['chaos'] : []), ...(S().chapter >= 19 ? ['gods'] : []), ...(S().chapter >= 21 ? ['time'] : []), ...(S().chapter >= 23 ? ['forbidden', 'origin'] : [])];
      const cfg = { mode: 'survival', arena: arenas[Math.floor(Math.random() * arenas.length)], waves: [gen(1)], waveNum: 1, tokens: 2, scale: 1, endless: true };
      const MODS = [['Ennemis enragés (+40% dégâts, XP ×1,5)', c => { c.enemyAtk = 1.4; c.xpMult = 1.5; }], ['Ennemis rapides', c => { c.enemySpeed = 1.35; }], ['Tempête', () => LB.world.setWeather('storm')],
        ['Brume épaisse', () => LB.world.setWeather('fog')], ['Double XP', c => { c.xpMult = 2; }], ['Vampire : chaque ennemi vaincu te soigne', c => { c.vampire = true; }]];
      cfg.onWaveClear = (G) => {
        cfg.waveNum++; cfg.scale = 1 + (cfg.waveNum - 1) * 0.15; cfg.waves.push(gen(cfg.waveNum));
        if (cfg.waveNum % 5 === 1) { Object.assign(cfg, { enemyAtk: 1, enemySpeed: 1, xpMult: 1, vampire: false }); LB.world.setWeather(LB.ARENAS[cfg.arena].weather || null); const m = MODS[Math.floor(Math.random() * MODS.length)]; m[1](cfg); setTimeout(() => G.showBanner('MODIFICATEUR : ' + m[0], 'power'), 1700); }
        if (cfg.waveNum % 10 === 1 && cfg.waveNum > 1) { LB.save.points += 1; G.toast('Récompense : +1 point de stats'); }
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
        const sc = 1 + Math.min(15, s.level / 2.5) * 0.1;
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
        const unlockAt = {}; LB.CHAPTERS.forEach((c, k) => { if (c.unlock) unlockAt[c.unlock] = k + 1; if (c.event) unlockAt[c.event.form] = k + 1; });
        B.innerHTML = '<p class="small">Touche ÉVEIL pour passer à la forme suivante. Maintiens ÉVEIL pour sauter direct à ta forme la plus puissante. Maintiens POUVOIR ou TECH pour ouvrir la roue : elle contient les techniques de ta forme et de toutes les formes en dessous. Plus tu utilises une forme, plus sa maîtrise monte (dégâts +, techniques rechargées plus vite). Les Éveils ne consomment plus de ki : reste transformé aussi longtemps que tu veux.</p>' + LB.FORMS.map((F, i) => {
          const ok = i <= s.forms, P = LB.POWERS[F.power], m = LB.masteryLevel(F.id);
          const secret = !ok && i >= 7;
          return `<div class="formRow${ok ? '' : ' lock'}"><i style="background:${secret ? '#333' : hex(F.aura)}"></i><span><b>${secret ? '???' : F.name}</b><small>${ok
            ? `Techniques : <strong>${P.name}</strong> (${P.desc}) · <strong>${LB.POWERS[F.tech].name}</strong> (${LB.POWERS[F.tech].desc})<br>Tir de ki : ${LB.BLAST_DESC[F.blastKind]} · Coup final : ${LB.FINISH_DESC[F.finisher] || 'Uppercut'}<br>${F.passive}${i ? `<br>Dégâts ×${F.dmg} · Défense ×${F.def} · ${F.drain ? F.drain + ' ki/s' : 'aucune consommation'}` : ''}`
            : `Se débloque au chapitre ${unlockAt[i]}`}</small></span><span class="small mast">${ok ? (F.bp === Infinity ? '∞' : '×' + F.bp) + '<br>' + '★'.repeat(m) + '☆'.repeat(5 - m) : 'VERROUILLÉ'}</span></div>`;
        }).join('');
        if (s.forms) { const p = LB.game.player; p.setForm(s.forms); p.setState(s.forms >= 9 ? 'free' : 'charge'); }
      } else if (this.heroTab === 'ach') {
        const got = s.ach || [];
        B.innerHTML = `<div class="kv"><span>Défis accomplis</span><span>${got.length} / ${LB.ACHIEVEMENTS.length}</span></div><div class="kv"><span>Meilleur combo</span><span>${s.bestCombo || 0}</span></div>` +
          LB.ACHIEVEMENTS.map(a => `<div class="formRow${got.includes(a.id) ? '' : ' lock'}"><i style="background:${got.includes(a.id) ? 'var(--gold)' : '#444'}"></i><span><b>${a.name}</b><small>${a.desc}</small></span><span class="small">${got.includes(a.id) ? 'FAIT ✓' : '+' + a.pts + ' PT' + (a.pts > 1 ? 'S' : '')}</span></div>`).join('');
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
        <div class="optRow"><b>Aide à l'altitude</b>${seg('assist', ['NON', 'OUI'])}</div>
        <div class="lbl" style="margin-top:10px">SAUVEGARDE</div>
        <p class="small">Ta progression est enregistrée dans ce navigateur. Copie ce code pour la garder en lieu sûr, ou colle un code pour la récupérer.</p>
        <textarea id="saveCode" spellcheck="false"></textarea>
        <div class="seg" style="margin-top:6px"><button id="sCopy">COPIER</button><button id="sLoad">CHARGER LE CODE</button><button id="sReset">TOUT EFFACER</button></div>
        <p class="small" id="sMsg"></p>`;
      $('saveCode').value = btoa(unescape(encodeURIComponent(JSON.stringify(S()))));
      B.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
        const k = b.dataset.set, v = +b.dataset.v;
        s[k] = (k === 'music' || k === 'sfx' || k === 'lefty' || k === 'assist') ? !!v : v;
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

    modes() {
      const s = S(), R = s.records || {}, B = $('modesBody');
      const bosses = ['skarn', 'lyss', 'drekk', 'vorath', 'vorathX', 'echo', 'nyx', 'aeon', 'zero', 'mordrak', 'ishra', 'veyl2', 'horlos', 'fracture', 'nihil'].filter(t => s.beaten.includes(t));
      const fmtT = (t) => t ? `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')}` : '—';
      const cards = [
        ['bossrush', 'BOSS RUSH', `Enchaîne les ${bosses.length} boss que tu as vaincus. +25% de vie entre chaque.`, `RECORD<br>${fmtT(R.bossrush)}`, bosses.length >= 3, '#ff3d4f'],
        ['tournament', 'TOURNOI DIVIN', '8 manches de plus en plus dures. Gagne pour +2 points de stats.', `RECORD<br>${R.tournament || 0} / 8`, s.chapter >= 3, '#ffcf4a'],
        ['training', 'ENTRAÎNEMENT', 'Mannequin passif, ki infini, techniques sans recharge, compteur de dégâts.', '', true, '#6fdcff'],
        ['trainingBoss', 'ENTRAÎNEMENT · BOSS', 'Affronte un boss avec la PUISSANCE ILLIMITÉE : ki, ultime et techniques sans limite.', '', bosses.length > 0, '#9fb0ff'],
        ['destruction', 'MODE DESTRUCTION', '60 secondes pour tout raser. Plus c\'est gros, plus ça rapporte.', `RECORD<br>${(R.destruction || 0).toLocaleString('fr-FR')}`, true, '#ff8a2a'],
      ];
      B.innerHTML = cards.map(([id, n, d, rec, ok, c]) => `<button class="modeCard" data-m="${id}" ${ok ? '' : 'disabled'} style="--c:${c}"><b>${n}</b><small>${ok ? d : 'Progresse dans l\'Histoire pour débloquer ce mode.'}</small><span class="rec">${rec}</span></button>`).join('');
      B.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
        LB.audio.ui(); const m = b.dataset.m;
        if (m === 'bossrush') { this.lastCfg = { mode: 'bossrush', arena: 'void', waves: bosses.map(t => [t]), tokens: 2, scale: 1, boss: true, healBetween: 0.25 }; this.launch(this.lastCfg, null, 'Boss Rush : tiens jusqu\'au bout !'); }
        else if (m === 'tournament') this.tournament();
        else if (m === 'training') { this.lastCfg = { mode: 'training', training: true, passive: true, unlimited: true, arena: 'temple', waves: [['soldier']], tokens: 1, scale: 1 }; this.launch(this.lastCfg, null, 'Entraînement : teste tout librement. PAUSE ▸ QUITTER pour sortir.'); }
        else if (m === 'trainingBoss') { const t = bosses[bosses.length - 1]; this.lastCfg = { mode: 'training', training: true, unlimited: true, arena: 'origin', waves: [[t]], tokens: 2, scale: 1, boss: true }; this.launch(this.lastCfg, null, 'Puissance illimitée : défoule-toi !'); }
        else if (m === 'destruction') { this.lastCfg = { mode: 'destruction', destruction: true, unlimited: true, arena: 'city', waves: [], tokens: 0, time: 60 }; this.launch(this.lastCfg, null, 'Détruis un maximum de bâtiments en 60 secondes !'); }
      });
      this.show('modesS');
    },
    tournament() {
      const s = S(); const pool = ['soldier', 'elite', 'sentinel', ...s.beaten.filter(t => t !== 'oru' && t !== 'veyl1')];
      const ar = ['canyon', 'city', 'temple', 'planet', 'void'];
      const waves = []; for (let k = 0; k < 8; k++) { const sub = pool.slice(Math.floor(k / 8 * pool.length * 0.6), Math.max(2, Math.ceil((k + 1) / 8 * pool.length))); waves.push([sub[Math.floor(Math.random() * sub.length)]]); }
      this.lastCfg = { mode: 'tournament', arena: ar[Math.floor(Math.random() * ar.length)], waves, tokens: 2, scale: 1 + s.level * 0.04, boss: true, healBetween: 0.5, round: 1 };
      this.launch(this.lastCfg, null, 'Tournoi Divin : 8 manches. +50% de vie entre chaque.');
    },
    // Roue des techniques : toutes les techniques des formes débloquées jusqu'à la forme actuelle
    wheel() {
      const G = LB.game, p = G.player; if (!p || !p.alive || G.mode !== 'battle') return;
      G.wheel = true; LB.input.reset();
      const ids = [];
      for (let i = 0; i <= p.form; i++) { ids.push([LB.FORMS[i].power, i]); ids.push([LB.FORMS[i].tech, i]); }
      const draw = () => {
        $('wGrid').innerHTML = ids.map(([id, i]) => {
          const P = LB.POWERS[id], cd = Math.max(0, p.powerCd[id] || 0), off = cd > 0 || p.ki < P.cost;
          return `<button class="wt${off ? ' off' : ''}${i === p.form ? ' cur' : ''}" data-id="${id}" style="--c:${hex(LB.FORMS[i].aura)}"><b>${P.name}</b><small>${P.desc}</small><small>${P.cost ? P.cost + ' ki' : 'gratuit'} · ${LB.FORMS[i].short}</small>${cd > 0 ? `<span class="cd">${Math.ceil(cd)} s</span>` : ''}</button>`;
        }).join('');
        $('wGrid').querySelectorAll('[data-id]').forEach(b => b.onclick = (e) => { e.stopPropagation(); close(); p.usePowerId(b.dataset.id); });
      };
      const close = () => { G.wheel = false; $('wheel').hidden = true; LB.input.reset(); };
      $('wheel').onclick = (e) => { if (e.target.id === 'wheel') close(); };
      $('wClose').onclick = close;
      draw(); $('wheel').hidden = false; LB.audio.ui();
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
    } catch (e) {
      $('startTxt').textContent = 'ERREUR'; $('loadErr').textContent = 'Le jeu n\'a pas pu démarrer (' + e.message + '). Recharge la page.'; console.error(e); return;
    }
    document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { LB.audio.ui(); UI.title(); });
    $('bStory').onclick = () => { LB.audio.ui(); UI.chapters(); };
    $('bSurv').onclick = () => { LB.audio.ui(); UI.survival(); };
    $('bFree').onclick = () => { LB.audio.ui(); UI.free(); };
    $('bHero').onclick = () => { LB.audio.ui(); UI.hero('stats'); };
    $('bOpts').onclick = () => { LB.audio.ui(); UI.opts(); };
    $('bModes').onclick = () => { LB.audio.ui(); UI.modes(); };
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
