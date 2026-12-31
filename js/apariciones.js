// Apariciones: sustos en los que se ve a Amparo o a los niños. Ocurren solo en tu pantalla; la Amparo de verdad sigue a lo suyo.
// Mientras dura una, G.fake dice dónde y cómo dibujarla (ver Game.amparo).
import * as M from './map.js';
import * as A from './audio.js';
const rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const apariciones = {
  /** Distancia libre desde el jugador en una dirección (rumbo: mismo convenio que yaw, -sin/-cos es hacia delante) */
  libre(yaw, max) { const p = this.G.p, x = p.x - Math.sin(yaw) * max, z = p.z - Math.cos(yaw) * max; let d = M.ray(p.x, p.z, x, z, this.G.S.dr) * max; for (let q = .5; q <= d; q += .3) { const c = { x: p.x - Math.sin(yaw) * q, z: p.z - Math.cos(yaw) * q }, k = M.collide({ ...c }, .2, this.G.S.dr); if (M.roomAt(c.x, c.z) < 0 || Math.hypot(k.x - c.x, k.z - c.z) > .06) return q - .3; } return d; },
  /** ¿Puede salir una Amparo falsa? No si la de verdad está contando en voz alta, persiguiendo o demasiado cerca. */
  puede() { const G = this.G, a = G.S.a; return !G.fake && !G.cut && !G.endT && G.hold <= 0 && !(a.s == 0 && !a.r) && a.s != 3 && a.s != 5; },
  /** Crea la aparición y devuelve su ficha. Se corta sola si la de verdad te encuentra. */
  monja(o) { const G = this.G; G.fake = { own: 1, x: G.p.x, z: G.p.z, y: 0, yaw: 0, tilt: 0, an: 'idle', sp: 1, bl: .2, open: 0, scream: 0, smile: .3, vis: 1, lit: 0, lock: 0, zoom: 0, ...o }; return G.fake; },
  corta(hid) { const G = this.G, a = G.S.a; return G.cut || G.endT || G.jailed || !G.fake || (hid === undefined && G.p.hid >= 0) || a.s == 5 || (a.s == 3 && a.v == G.room.me) || (a.s != 0 && Math.hypot(a.x - G.p.x, a.z - G.p.z) < 4.5); },

  /** La monja, justo detrás. Pasos que se paran a tu espalda, una respiración en la nuca… y al volverte está ahí. Si no te vuelves, te vuelve ella. */
  detras(ya) {
    const G = this.G, p = G.p; if (!ya && !this.puede()) return false; if (this.libre(p.yaw + Math.PI, 1.6) < 1.0) return false;
    const F = this.monja({ vis: 0 }); let st = ya ? 1 : 0, b = p.yaw + Math.PI, paso = 0, lim = rnd(3.8, 5.8), aviso = Math.random() < .5, n = 0, d = .95; const sitio = (dist, h = 0) => { F.x = p.x - Math.sin(b) * dist; F.z = p.z - Math.cos(b) * dist; F.yaw = Math.atan2(p.x - F.x, p.z - F.z); F.y = h; };
    sitio(1.2); const oido = (k, v, dist, y = 1.7) => A.play(k, { x: p.x - Math.sin(b) * dist, y, z: p.z - Math.cos(b) * dist, v, ref: 1.6, wet: .2, sub: k[0] == 'k' ? 1 : 0 });
    this.act = { t: 0, step: (dt, t) => {
      if (this.corta()) return true;
      if (st == 0) {
        // te sigue pegada a la espalda, pero va un poco por detrás de tus giros
        const e = wrap(p.yaw + Math.PI - b); b += e * Math.min(1, dt * 1.1); sitio(Math.min(1.15, Math.max(.7, this.libre(b, 1.5) - .2))); F.an = p.mv ? 'walk' : 'idle'; F.vis = t > 1.3 ? 1 : 0;
        if (n < 3 && t > paso) { oido('s_amp' + n, 1, [3.6, 2.4, 1.4][n], .1); paso = t + .56; n++; if (n == 2) G.flk = .3; }
        if (!F.r1 && t > 1.95) { F.r1 = 1; oido('amp_breath', 1, .45); G.scare(.14); } if (!F.r2 && aviso && t > 3) { F.r2 = 1; const c = p.yaw + 1.1; A.play('k_detras', { x: p.x - Math.sin(c) * 1.6, y: 1, z: p.z - Math.cos(c) * 1.6, v: .8, ref: 1.6 }); }
        if (t > 1.9 && (Math.abs(e) > .85 || t > lim)) { st = 1; this.act.t = 0; }
        return false;
      }
      if (st == 1) { // media vuelta
        if (!F.lock) { F.lock = 1; F.vis = 1; d = Math.min(.95, this.libre(b, 1.5) - .1); if (d < .5) return true; F.an = 'grab'; F.bl = .04; F.open = 1; A.play('gasp', { v: .55 }); if (p.bat > .02) p.fl = 1; G.dead = 0; G.flk = 0; }
        sitio(d, (p.cr ? 1.0 : 1.62) - 1.8); const e = wrap(b - p.yaw); p.yaw += e * (1 - Math.exp(-dt * 15)); p.pitch += (.03 - p.pitch) * (1 - Math.exp(-dt * 12)); F.lit = Math.abs(e) < .9 ? 1 : 0;
        if (Math.abs(e) < .55 || t > .6) { st = 2; this.act.t = 0; A.play('sting0', { v: 1, j: 0 }); A.play('scream', { x: F.x, z: F.z, y: 1.7, v: .9, ref: 3, j: 0 }); G.scare(.85); }
        return false;
      }
      const k = clamp(t / .14); F.lit = 1; F.zoom = .5; F.scream = 1; sitio(d + (Math.min(d, .66) - d) * k + Math.sin(t * 43) * .006, (p.cr ? 1.0 : 1.62) - 1.8); p.yaw += wrap(b - p.yaw) * (1 - Math.exp(-dt * 18)) + Math.sin(t * 39) * .004; p.pitch = .03 + Math.sin(t * 31) * .008;
      if (t > .82) { G.blink(.24); G.dead = 1.5; const c = b + rnd(-.5, .5); setTimeout(() => G.live && A.play(Math.random() < .5 ? 'laugh0' : 'exhale', { x: p.x + Math.sin(c) * 1.4, z: p.z + Math.cos(c) * 1.4, v: .7, ref: 1.8 }), 900); return true; }
    }, end: () => { G.fake = null; } }; return true;
  },

  /** Una figura al fondo del pasillo. Cada vez que falla la linterna está más cerca. */
  acerca(quien = Math.random() < .6 ? 'monja' : 'ninos') {
    const G = this.G, p = G.p; if (!this.puede() || !G.p.fl) return false; let dir = p.yaw, max = 0; for (const o of [0, .12, -.12, .24, -.24, .36, -.36]) { const m = Math.min(11, this.libre(p.yaw + o, 12) - .5); if (m > max + .5) { max = m; dir = p.yaw + o; } } if (max < 5.6) return false; const ox = p.x, oz = p.z;
    const nun = quien == 'monja', F = this.monja({ vis: 0, amb: 1 }), D = [max, max * .62, max * .34, 1.55]; let i = -1, next = .1, off = 0, fin = 0;
    const pon = d => { const x = ox - Math.sin(dir) * d, z = oz - Math.cos(dir) * d; F.x = x; F.z = z; F.yaw = Math.atan2(p.x - x, p.z - z); if (nun) { F.vis = 1; F.open = i > 1 ? 1 : i > 0 ? .5 : 0; F.scream = i > 2 ? .7 : 0; F.tilt = [0, .1, -.16, .06][i]; F.an = i > 2 ? 'grab' : 'idle'; F.bl = .01; } else this.kids.forEach((k, j) => { const s = j ? .34 : -.34; this.put(k, { x: x + Math.cos(dir) * s, z: z - Math.sin(dir) * s }, i > 2 ? 'point' : 'idle'); k.setMorph('smile', i > 0 ? 1 : 0); k.setMorph('scream', i > 2 ? 1 : 0); }); };
    this.act = { t: 0, step: (dt, t) => {
      if (this.corta()) return true; const cerca = Math.hypot(p.x - F.x, p.z - F.z);
      if (fin) { if (t > fin) { if (this.nb < 3 && Math.random() < .5 && this.libre(p.yaw + Math.PI, 1.6) >= 1) { this.act.end(); this.nb++; this.bk = rnd(170, 280); this.detras(1); return false; } A.play(nun ? 'exhale' : 'laugh1', { x: p.x + Math.sin(p.yaw) * .8, z: p.z + Math.cos(p.yaw) * .8, v: .8, ref: 1.4 }); return true; } return false; }
      if (off) { if (t > off) { off = 0; pon(D[i]); G.scare([.12, .16, .24, .6][i]); if (i == 3) { A.play('sting1', { v: .9 }); A.play('scream', { x: F.x, z: F.z, v: nun ? .7 : .35, r: nun ? .9 : 1.5, ref: 2 }); next = t + .55; } else { A.play(i ? 'piano_low' : 'sting2', { v: i ? .4 : .22 }); next = t + rnd(1.25, 1.9); } } return false; }
      const veo = i < 0 || i > 2 || this.sees(F.x, F.z, 1.3, .55); if (t > next || (i >= 0 && i < 3 && cerca < 2.2)) {
        if (i == 3 || !veo) { F.vis = 0; this.kids.forEach(k => k.root.visible = false); G.dead = i == 3 ? 1.5 : .25; A.play('click', { v: .5 }); if (i < 3) return true; fin = t + 1.25; A.play('amp_breath', { x: p.x + Math.sin(p.yaw), z: p.z + Math.cos(p.yaw), v: nun ? .9 : 0, ref: 1.4, sub: 0 }); return false; }
        i++; G.dead = .24; F.vis = 0; this.kids.forEach(k => k.root.visible = false); A.play('click', { v: .35 }); A.play('static', { v: .12 }); off = t + .17;
      }
      if (nun && F.vis) F.yaw = Math.atan2(p.x - F.x, p.z - F.z); return false;
    }, end: () => { G.fake = null; for (const k of this.kids) { k.root.visible = false; k.setMorph('scream', 0); k.setMorph('smile', 0); } } }; return true;
  },

  /** Asoma medio cuerpo por el borde de una puerta o de un arco. Cuando la miras, se esconde despacio. */
  asoma() {
    const G = this.G, p = G.p; if (!this.puede()) return false; const o = [];
    const mira = (ax, u, c, w) => { for (const s of [-1, 1]) { const lado = Math.sign(ax == 'h' ? c - p.z : c - p.x) || 1, uu = u + s * (w / 2 + .2), cc = c + lado * .42, x = ax == 'h' ? uu : cc, z = ax == 'h' ? cc : uu, bx = ax == 'h' ? u + s * w * .28 : c, bz = ax == 'h' ? c : u + s * w * .28, d = Math.hypot(x - p.x, z - p.z); if (d < 3.6 || d > 10 || M.roomAt(x, z) < 0) continue; const k = M.collide({ x, z }, .2, G.S.dr); if (Math.hypot(k.x - x, k.z - z) > .16) continue; if (Math.abs(ax == 'h' ? p.z - c : p.x - c) < 1.4 || !this.sees(bx, bz, 1.6, .72) || M.los(p.x, p.z, x, z, G.S.dr)) continue; o.push({ x, z, s, ax, lado }); } };
    for (const d of M.DOORS) if (G.S.dr >> d.i & 1) mira(d.ax, d.ax == 'h' ? d.x : d.z, d.ax == 'h' ? d.z : d.x, d.w); for (const w of M.WALLS) if (w.t == 'arc' || w.t == 'open') mira(w.ax, (w.a + w.b) / 2, w.c, w.b - w.a);
    if (!o.length) return false; const q = o[Math.random() * o.length | 0], F = this.monja({ vis: 1, open: .75, smile: 1, amb: 1 }); let look = 0, k = 0, fuera = 0;
    this.act = { t: 0, step: (dt, t) => {
      if (this.corta()) return true; F.yaw = Math.atan2(p.x - q.x, p.z - q.z); k = clamp(k + (fuera ? -dt / .5 : dt / 1.6)); const e = k * k * (3 - 2 * k), u = -q.s * .16 * e; F.x = q.x + (q.ax == 'h' ? u : 0); F.z = q.z + (q.ax == 'h' ? 0 : u);
      // inclina el cuerpo hacia el hueco
      const hx = q.ax == 'h' ? -q.s : 0, hz = q.ax == 'h' ? 0 : -q.s, izq = -(Math.cos(F.yaw) * hx - Math.sin(F.yaw) * hz); F.tilt = Math.sign(izq) * .27 * e;
      if (!fuera) { const v = k > .8 && this.mira2(q, .95); if (v) { look += dt; if (!F.r1) { F.r1 = 1; A.play('sting2', { v: .3 }); G.scare(.22); } } if (look > 1.15 || t > 13 || Math.hypot(p.x - q.x, p.z - q.z) < 2.6) { fuera = 1; if (look) A.play('amp_breath', { x: q.x, z: q.z, v: .8, ref: 2, sub: 0 }); } } else if (k <= 0) return true;
    }, end: () => { G.fake = null; } }; return true;
  },
  /** ¿Está ese punto cerca del centro de la vista? (sin comprobar paredes) */
  mira2(q, m) { const p = this.G.p, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1; return (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d > m; },

  /** Se va la luz de todo el edificio unos segundos. Cuando la linterna vuelve, no estás solo. */
  fundido() {
    const G = this.G, p = G.p; if (G.S.ph != 2 || G.W.pow < .7 || G.hold > 0) return false; G.W.off = 4.6; G.dead = 2.3; A.play('fuse', { v: .8 }); A.play('piano_low', { v: .5 }); let st = 0, k = null; const lado = Math.random() < .5 ? 1 : -1;
    this.act = { t: 0, step: (dt, t) => {
      if (G.cut || G.endT || G.S.a.s == 5) return true; const suena = (n, a, d, v) => A.play(n, { x: p.x - Math.sin(p.yaw + a) * d, y: 1, z: p.z - Math.cos(p.yaw + a) * d, v, ref: 2 });
      if (st < 5 && t > .7 + st * .26) { suena('s_wood' + (st % 4), lado * (2.4 - st * .9), 2.2, .8); st++; } if (st == 5 && t > 2.0) { st = 6; suena('laugh' + (Math.random() * 2 | 0), 0, 1.4, .8); }
      if (st == 6 && t > 1.98) { st = 7; const d = Math.min(1.3, this.libre(p.yaw, 2) - .3); if (d > .8 && p.hid < 0 && !G.jailed) { k = this.kids[Math.random() * 2 | 0]; this.put(k, { x: p.x - Math.sin(p.yaw) * d, z: p.z - Math.cos(p.yaw) * d }, 'idle'); k.setMorph('scream', 1); setTimeout(() => { if (G.live) { A.play('sting1', { v: .85 }); G.scare(.6); } }, 330); } }
      if (st == 7 && k && t < 2.7) p.pitch += (-.34 - p.pitch) * (1 - Math.exp(-dt * 14)); if (st == 7 && k && t > 3.0) { st = 8; G.blink(.2); G.dead = .3; k.root.visible = false; } return t > 4.7;
    }, end: () => { for (const q of this.kids) { q.root.visible = false; q.setMorph('scream', 0); } } }; return true;
  },

  /** Dentro del armario: parpadeas y tiene la cara pegada a las rendijas. */
  rendija() {
    const G = this.G, h = G.hv; if (!this.puede() || !h || h.bed) return false; const yaw = h.yaw, F = this.monja({ vis: 0, y: 1.5 - 1.78, smile: 1 }), sitio = d => { F.x = h.x - Math.sin(yaw) * d; F.z = h.z - Math.cos(yaw) * d; F.yaw = yaw + 0; }; sitio(.74); let st = 0;
    this.act = { t: 0, step: (dt, t) => {
      if (this.corta(1) || G.p.hid < 0) return true; const aire = (k, v, d = .7) => A.play(k, { x: h.x - Math.sin(yaw) * d, y: 1.6, z: h.z - Math.cos(yaw) * d, v, ref: 1.6, sub: 0 });
      if (st == 0 && t > .2) { st = 1; aire('s_amp1', .8, 1.6); } if (st == 1 && t > .9) { st = 2; aire('s_amp2', .9, 1); } if (st == 2 && t > 1.8) { st = 3; aire('amp_breath', .9); } if (st == 3 && t > 2.9) { st = 4; G.blink(.22); }
      if (st == 4 && t > 3.02) { st = 5; F.vis = 1; F.lit = 2; } if (st == 5 && t > 3.95) { st = 6; F.open = 1; F.scream = 1; F.an = 'grab'; F.bl = .03; F.y -= .09; A.play('sting1', { v: 1 }); aire('scream', .8); G.scare(.75); } if (st == 6) sitio(.74 - .14 * clamp((t - 3.95) / .1));
      if (st == 6 && t > 4.6) { st = 7; G.blink(.26); } if (st == 7 && t > 4.74) return true;
    }, end: () => { G.fake = null; } }; return true;
  },
  /** Debajo de la cama: unos pies descalzos se paran delante. */
  pies() {
    const G = this.G, h = G.hv; if (!h || !h.bed || G.S.a.s == 3) return false; const k = this.kids[Math.random() * 2 | 0], fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw), s = Math.random() < .5 ? 1 : -1, en = (u, d) => ({ x: h.x + fx * d - fz * u, z: h.z + fz * d + fx * u }); let u = 1.7 * s, st = 0, ps = 0; const pon = (d, an, sp) => { const q = en(u, d); k.root.position.set(q.x, 0, q.z); k.play(an, sp, .15); };
    this.put(k, en(u, .8), 'walk', false); k.root.rotation.y = Math.atan2(fz * s, -fx * s); k.setMorph('smile', 1); const paso = v => { const q = en(u, .8); A.play('s_wood' + (Math.random() * 4 | 0), { x: q.x, y: .05, z: q.z, v, ref: 1.4, sub: 0 }); };
    this.act = { t: 0, step: (dt, t) => {
      if (G.p.hid < 0 || G.cut || G.endT) return true;
      if (st == 0) { u -= s * .62 * dt; pon(.8, 'walk', .55); if ((ps -= dt) < 0) { ps = .62; paso(.5); } if (u * s <= .05) { st = 1; this.act.t = 0; G.scare(.2); } }
      else if (st == 1) { const y = Math.atan2(-fx, -fz); k.root.rotation.y += wrap(y - k.root.rotation.y) * Math.min(1, dt * 5); pon(.8, 'idle', 1); if (t > 2.6) { st = 2; this.act.t = 0; const q = en(u, .8); A.play(Math.random() < .5 ? 'k_shh' : 'k_juegas', { x: q.x, y: .4, z: q.z, v: 1, ref: 1.6 }); } }
      else if (t < 2.4) pon(.8, 'idle', 1); else { u += s * 3.8 * dt; k.root.rotation.y = Math.atan2(-fz * s, fx * s); pon(.8, 'run', 1.2); if (!ps || (ps -= dt) < 0) { ps = .24; paso(.8); } if (u * s > 2.6) return true; }
    }, end: () => { k.root.visible = false; k.setMorph('smile', 0); } }; return true;
  },
};
