// Teclado, ratón y pantalla táctil.
const $ = s => document.querySelector(s);
export class Input {
  constructor(cv) {
    this.cv = cv; this.k = new Set(); this.hit = new Set(); this.dx = this.dy = 0; this.mx = this.my = 0; this.on = false; this.sens = 1; this.lock = false; this.drag = false; this.touch = matchMedia('(pointer: coarse)').matches && 'ontouchstart' in window; this.runT = false; this.T = {};
    const MAP = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', ShiftLeft: 'run', ShiftRight: 'run', KeyC: 'c', ControlLeft: 'c', KeyE: 'e', KeyF: 'f', Space: 'br', KeyM: 'm', Tab: 'm', Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4', Digit5: '5', Escape: 'esc', KeyP: 'esc' };
    addEventListener('keydown', e => { if (!this.on || /INPUT|SELECT/.test(e.target.tagName)) return; const a = MAP[e.code]; if (!a) return; if (e.code == 'Tab' || e.code == 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat) this.hit.add(a); this.k.add(a); });
    addEventListener('keyup', e => { const a = MAP[e.code]; if (a) this.k.delete(a); }); addEventListener('blur', () => this.k.clear());
    document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement == cv; if (this.lock && !l && this.on && !this.free) this.hit.add('esc'); this.lock = l; });
    document.addEventListener('pointerlockerror', () => { this.nolock = true; });
    addEventListener('mousemove', e => { if (!this.on || this.touch) return; if (this.lock || (this.nolock && this.drag)) { const q = .0021 * this.sens; if (Math.abs(e.movementX) < 300) { this.dx += e.movementX * q; this.dy += e.movementY * q; } } });
    cv.addEventListener('mousedown', e => { if (!this.on) return; this.drag = true; if (e.button == 0 && !this.lock) this.grab(); else if (e.button == 0) { this.hit.add('e'); this.k.add('e'); } else if (e.button == 2) this.hit.add('f'); }); addEventListener('mouseup', () => { this.drag = false; this.k.delete('e'); }); addEventListener('contextmenu', e => e.preventDefault());
    this.bindTouch();
  }
  grab() { if (this.touch || this.nolock || this.free || this.lock) return; if (navigator.userActivation && !navigator.userActivation.isActive) return this.needClick = true; this.needClick = false; try { const p = this.cv.requestPointerLock(); p && p.catch && p.catch(() => { this.nolock = true; }); } catch { this.nolock = true; } }
  release() { if (document.pointerLockElement) { this.free = true; document.exitPointerLock(); setTimeout(() => this.free = false, 120); } }
  bindTouch() {
    const st = $('#stick'), nub = $('#stick i'); let sid = null, lid = null, lx = 0, ly = 0;
    const mv = t => { const r = st.getBoundingClientRect(), R = r.width / 2; let x = (t.clientX - r.left - R) / R, y = (t.clientY - r.top - R) / R; const d = Math.hypot(x, y); this.runT = d > 1.25; if (d > 1) { x /= d; y /= d; } this.mx = x; this.my = y; nub.style.transform = `translate(${x * R * .7}px,${y * R * .7}px)`; };
    this.cv.addEventListener('touchstart', e => { if (!this.on) return; e.preventDefault(); this.touch = true; for (const t of e.changedTouches) { if (t.clientX < innerWidth * .42 && sid === null) { sid = t.identifier; mv(t); } else if (lid === null) { lid = t.identifier; lx = t.clientX; ly = t.clientY; } } }, { passive: false });
    this.cv.addEventListener('touchmove', e => { if (!this.on) return; e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier == sid) mv(t); else if (t.identifier == lid) { this.dx += (t.clientX - lx) * .0052 * this.sens; this.dy += (t.clientY - ly) * .0052 * this.sens; lx = t.clientX; ly = t.clientY; } } }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { if (t.identifier == sid) { sid = null; this.mx = this.my = 0; this.runT = false; nub.style.transform = ''; } else if (t.identifier == lid) lid = null; } }; this.cv.addEventListener('touchend', end); this.cv.addEventListener('touchcancel', end);
    const hold = (id, k) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); this.hit.add(k); this.k.add(k); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => this.k.delete(k)); };
    hold('#tE', 'e'); hold('#tF', 'f'); hold('#tC', 'c'); hold('#tB', 'br'); hold('#tV', 'call'); hold('#tM', 'm'); hold('#tP', 'esc');
  }
  /** Lee y vacía lo acumulado desde el último fotograma. */
  read() { const h = this.hit; this.hit = new Set(); let x = this.mx, y = this.my; if (this.k.has('a')) x -= 1; if (this.k.has('d')) x += 1; if (this.k.has('w')) y -= 1; if (this.k.has('s')) y += 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const o = { x, y, run: this.k.has('run') || this.runT, hit: h, held: this.k, dx: this.dx, dy: this.dy }; this.dx = this.dy = 0; return o; }
}
