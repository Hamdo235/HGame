// LIMIT BREAKER — commandes tactiles (joystick + boutons) et clavier
(function () {
  const Input = {
    joy: { x: 0, y: 0, active: false, id: null, ox: 0, oy: 0 },
    held: {}, pressed: {}, released: {},
    keys: {},
    init() {
      const zone = document.getElementById('joyZone');
      const base = document.getElementById('joyBase'), knob = document.getElementById('joyKnob');
      const R = 52;
      const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };
      zone.addEventListener('pointerdown', e => {
        if (this.joy.id !== null) return;
        e.preventDefault();
        this.joy.id = e.pointerId; this.joy.active = true; zone.setPointerCapture(e.pointerId);
        const rect = zone.getBoundingClientRect();
        this.joy.ox = e.clientX; this.joy.oy = e.clientY;
        base.style.left = (e.clientX - rect.left) + 'px'; base.style.top = (e.clientY - rect.top) + 'px';
        base.classList.add('on'); setKnob(0, 0);
      });
      const move = e => {
        if (e.pointerId !== this.joy.id) return;
        let dx = e.clientX - this.joy.ox, dy = e.clientY - this.joy.oy; const l = Math.hypot(dx, dy);
        if (l > R) { dx *= R / l; dy *= R / l; }
        setKnob(dx, dy); this.joy.x = dx / R; this.joy.y = -dy / R;
      };
      const up = e => {
        if (e.pointerId !== this.joy.id) return;
        this.joy.id = null; this.joy.active = false; this.joy.x = this.joy.y = 0; base.classList.remove('on'); setKnob(0, 0);
      };
      zone.addEventListener('pointermove', move); zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);

      document.querySelectorAll('[data-btn]').forEach(b => {
        const k = b.dataset.btn;
        const down = e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (_) {} if (!this.held[k]) this.pressed[k] = true; this.held[k] = true; b.classList.add('down'); };
        const rel = e => { e.preventDefault(); if (this.held[k]) this.released[k] = true; this.held[k] = false; b.classList.remove('down'); };
        b.addEventListener('pointerdown', down); b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel); b.addEventListener('lostpointercapture', rel);
        b.addEventListener('contextmenu', e => e.preventDefault());
      });

      const map = { KeyJ: 'atk', KeyK: 'ki', KeyL: 'guard', KeyI: 'dash', KeyU: 'charge', KeyO: 'special', KeyP: 'power', KeyY: 'tech', KeyR: 'ult', KeyT: 'trans', Space: 'up', ShiftLeft: 'down', KeyC: 'down', Tab: 'target', Escape: 'pause' };
      window.addEventListener('keydown', e => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        this.keys[e.code] = true; const k = map[e.code];
        if (k) { e.preventDefault(); if (!this.held[k]) this.pressed[k] = true; this.held[k] = true; }
      });
      window.addEventListener('keyup', e => {
        this.keys[e.code] = false; const k = map[e.code];
        if (k) { if (this.held[k]) this.released[k] = true; this.held[k] = false; }
      });
      window.addEventListener('blur', () => { this.reset(); });
      document.addEventListener('gesturestart', e => e.preventDefault());
      document.addEventListener('dblclick', e => e.preventDefault());
    },
    stick() {
      let x = this.joy.x, y = this.joy.y;
      const K = this.keys;
      if (K.KeyA || K.ArrowLeft) x -= 1; if (K.KeyD || K.ArrowRight) x += 1;
      if (K.KeyW || K.ArrowUp) y += 1; if (K.KeyS || K.ArrowDown) y -= 1;
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      return { x, y };
    },
    endFrame() { this.pressed = {}; this.released = {}; },
    reset() {
      Object.keys(this.held).forEach(k => { if (this.held[k]) this.released[k] = true; this.held[k] = false; });
      document.querySelectorAll('[data-btn].down').forEach(b => b.classList.remove('down'));
      this.joy.id = null; this.joy.x = this.joy.y = 0; this.joy.active = false;
      const base = document.getElementById('joyBase'); if (base) base.classList.remove('on');
    },
  };
  LB.input = Input;
})();
