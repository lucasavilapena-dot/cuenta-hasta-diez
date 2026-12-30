// Reglas de la partida e inteligencia de Amparo. Solo la ejecuta el anfitrión. Sin gráficos.
import * as M from './map.js';
const EXTRA = 2; // cuentas al azar, además de la primera
export const A = { COUNT: 0, ROAM: 1, HEAR: 2, CHASE: 3, SEARCH: 4, GRAB: 5, BACK: 6, RITUAL: 7, GONE: 8 };
export const ITEMS = [
  { k: 'fuse', n: 'Fusible' }, { k: 'fuse', n: 'Fusible' }, { k: 'fuse', n: 'Fusible' },
  { k: 'zapato', n: 'El zapato de Nico', tape: 't_zapato' }, { k: 'muneca', n: 'La muñeca de Alba', tape: 't_muneca' }, { k: 'peonza', n: 'La peonza de Mateo', tape: 't_peonza' }, { k: 'lazo', n: 'El lazo de Lucía', tape: 't_lazo' }];
export const SPEED = { walk: 2.25, run: 4.7, crouch: 1.15 };
const HOME = { x: 0, z: 1.12, y: Math.PI };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function fresh(seed, peers, df = 0) {
  const R = M.rng(seed), sp = [], used = new Set([M.RI.vestibulo]);
  const pool = M.SPOTS.slice().sort(() => R() - .5);
  for (let i = 0; i < 7; i++) { // un objeto por sala, lejos unos de otros
    const o = pool.find(p => !sp.includes(p.i) && !used.has(p.room) && (i > 2 || !['despacho', 'enfermeria', 'capilla'].includes(M.ROOMS[p.room].id)) && (i || ['dninos', 'dninas', 'archivo', 'comedor'].includes(M.ROOMS[p.room].id))) || pool.find(p => !sp.includes(p.i)); sp.push(o.i); used.add(o.room);
  }
  const bt = pool.filter(p => !sp.includes(p.i)).slice(0, 9).map(p => p.i);
  let dr = 0; for (const d of M.DOORS) if (R() < .28 && d.i != M.JAIL_DOOR) dr |= 1 << d.i; dr |= 1 << 15;
  const pl = {}; for (const p of peers) pl[p] = { s: 0, c: 0 };
  return { sd: seed, df, t: 0, ph: 1, dr, sp, it: [0, 0, 0, 0, 0, 0, 0], bt, bm: 0, pl, k: 0, a: { x: HOME.x, z: HOME.z, y: HOME.y, s: A.COUNT, r: 0, n: 0, v: '', c: 0, m: 0 }, ev: [], q: 0, e: 0, w: '', solo: peers.length == 1 ? 1 : 0 };
}

export class Sim {
  constructor(S) { this.S = S; this.eid = S.ev.length ? S.ev[S.ev.length - 1][0] : 0; this.R = Math.random; this.tm = 0; this.path = null; this.al = {}; this.seen = {}; this.jt = {}; this.cn = 12; this.hunt = 0; this.scare = 30; this.pend = []; this.vote = {}; this.look = 0; this.stuck = 0; this.voice = 0; this.stare = 0; if (S.a.s != A.COUNT && S.ph < 4) this.hunt = 25; }
  ev(...e) { this.S.ev.push([++this.eid, ...e]); if (this.S.ev.length > 14) this.S.ev.shift(); }
  prog() { return this.S.it.filter(x => x).length; }
  have(a, b) { return this.S.it.slice(a, b).every(x => x >= 1); }
  setDoor(i, o, slam = 0) { const S = this.S; if (!!(S.dr >> i & 1) == !!o) return; S.dr = o ? S.dr | 1 << i : S.dr & ~(1 << i); this.ev('door', i, o ? 1 : 0, slam); }
  free(P) { return P.filter(p => this.S.pl[p.id] && !this.S.pl[p.id].s); }

  action(id, type, arg, P) {
    const S = this.S, me = S.pl[id], p = P.find(q => q.id == id); if (!me || !p || S.e) return;
    if (type == 'call') { this.ev('call', id, String(arg).slice(0, 8)); this.noise(p, 11); return; }
    if (type == 'esc' && me.s) { if (S.solo || S.t - (this.jt[id] || 0) > 55) { me.s = 0; this.setDoor(M.JAIL_DOOR, 1); this.ev('free', id, id); this.noise(p, 7); } return; }
    if (me.s) return;
    if (type == 'door') { const d = M.DOORS[arg]; if (!d || dist(p, d) > 3.2) return; if (arg == M.JAIL_DOOR && !(S.dr >> arg & 1)) { this.ev('lock', arg); return; } this.setDoor(arg, !(S.dr >> arg & 1)); this.noise(p, 5); }
    else if (type == 'free' && dist(p, M.DOORS[M.JAIL_DOOR]) < 3.4) { const j = Object.keys(S.pl).filter(k => S.pl[k].s); if (!j.length) return; for (const k of j) S.pl[k].s = 0; this.setDoor(M.JAIL_DOOR, 1); this.ev('free', id, ...j); this.noise(p, 9); }
    else if (type == 'pick' && S.it[arg] === 0) { const s = M.SPOTS[S.sp[arg]]; if (dist(p, s) > 3.2 || (arg > 2 && S.ph < 2)) return; S.it[arg] = 1; this.ev('pick', arg, id); this.noise(p, 4); if (S.ph == 2 && this.have(3, 7)) { S.ph = 3; this.ev('ph', 3); } if (this.prog() == 1 && S.a.s == A.COUNT && !S.a.r && S.a.n < 6) this.cn = Math.min(this.cn, 1.4); }
    else if (type == 'fuse' && S.ph == 1 && this.have(0, 3) && dist(p, M.PANEL) < 3.2) { S.it[0] = S.it[1] = S.it[2] = 2; S.ph = 2; this.ev('power'); this.noise(p, 16); }
    else if (type == 'place' && S.ph == 3 && dist(p, M.TREE) < 3.4) { for (let i = 3; i < 7; i++) S.it[i] = 2; S.ph = 4; S.q = 0; S.a.s = A.GONE; this.rt = 12; this.stare = 0; this.ev('giro'); }
    else if (type == 'choose' && S.ph == 5) { this.vote[id] = arg ? 1 : 2; if (arg == 1) { S.w = id; S.e = 2; S.ph = 6; this.ev('end', 2, id); } else this.ev('vote', id); }
    else if (type == 'bat' && !(S.bm >> arg & 1) && dist(p, M.SPOTS[S.bt[arg]] || p) < 3.2) { S.bm |= 1 << arg; this.ev('bat', arg, id); }
  }
  noise(p, r) { this.pend.push({ x: p.x, z: p.z, r }); }

  tick(dt, P) {
    const S = this.S, a = S.a; if (S.e) return; S.t += dt; this.voice -= dt; for (const id in S.pl) if (!P.find(p => p.id == id)) delete S.pl[id]; if (!Object.keys(S.pl).length) return;
    const L = this.free(P), pr = this.prog();
    if (!L.length && a.s != A.GRAB && !S.solo) { S.e = 3; S.ph = 6; this.ev('end', 3); return; }
    if (S.ph == 4) return this.ritual(dt, L); if (S.ph == 5) { this.tm -= dt; const ok = L.filter(p => this.vote[p.id] == 2); if (this.tm <= 0 || (ok.length && ok.length == L.length)) { S.e = ok.length ? 1 : 3; S.ph = 6; this.ev('end', S.e); } return; }
    // sustos globales
    if ((this.scare -= dt) < 0) { this.scare = 24 + this.R() * 30 - pr * 2; this.globalScare(P); }
    if (a.s == A.COUNT) {
      a.x = HOME.x; a.z = HOME.z; a.y = HOME.y; a.m = 0;
      if ((this.cn -= dt) <= 0) {
        if (a.r) { a.r = 0; a.s = A.ROAM; a.n = 0; a.c++; this.hunt = (46 + pr * 5) * (S.df ? 1.3 : 1); this.path = null; this.goal = null; this.look = .6; this.al = {}; if (this.R() < .4) { this.ev('say', 'a_voy'); this.voice = 6; } return; }
        if (a.n >= 10) { a.s = A.ROAM; a.n = 0; a.c++; this.hunt = (a.c == 1 ? 30 : 46 + pr * 5) * (S.df ? 1.3 : 1); this.path = null; this.goal = null; this.look = 1.2; this.al = {}; this.ev('say', a.c == 1 ? 'a_tiempo' : this.R() < .5 ? 'a_voy' : 'a_tiempo'); this.voice = 6; return; }
        if (pr >= 3 && a.n > 1 && a.n < 7 && this.R() < .16 + .03 * pr) a.n = 8; a.n++; this.ev('n', a.n); this.cn = Math.max(1.55, (a.c == 0 ? 4.6 : 3.7 - pr * .27) * (S.df ? .8 : 1)); if (a.n == 10) this.cn = 1.7;
      } this.pend.length = 0; return;
    }
    if (a.s == A.GRAB) { a.m = 0; if ((this.tm -= dt) <= 0) { const v = S.pl[a.v]; if (v) { v.s = 1; v.c++; this.jt[a.v] = S.t; this.setDoor(M.JAIL_DOOR, 0); this.ev('cap', a.v); if (S.solo && v.c >= (S.df ? 2 : 4)) { S.e = 3; S.ph = 6; this.ev('end', 3); return; } } a.v = ''; this.goBack(); } return; }
    // percepción
    let best = null;
    for (const p of L) {
      const d = dist(a, p); this.al[p.id] ||= 0;
      if (p.hid >= 0) { this.al[p.id] = Math.max(0, this.al[p.id] - dt * .3); if (a.s != A.CHASE && d < 2.3 && !p.br) { this.seen[p.id + 'b'] = (this.seen[p.id + 'b'] || 0) + dt * (.22 + .04 * pr); if (this.seen[p.id + 'b'] > 1) { this.seen[p.id + 'b'] = 0; this.say('a_oigo', 1); this.check(p.hid, p.id, true); } } continue; }
      const R = clamp(8.5 + (p.fl ? 4 : 0) + (p.run ? 2 : 0) - (p.cr && !p.fl ? 4 : 0) + pr * .4, 3, 17), fw = (Math.sin(a.y) * (p.x - a.x) + Math.cos(a.y) * (p.z - a.z)) / (d || 1);
      if (d < R && (fw > .3 || d < 1.7) && M.los(a.x, a.z, p.x, p.z, S.dr)) { this.al[p.id] += dt * (.45 + 2.6 * (1 - d / R)); this.seen[p.id] = S.t; if (a.s == A.CHASE && a.v == p.id) this.last = { x: p.x, z: p.z }; if (this.al[p.id] >= 1 && (!best || d < dist(a, best))) best = p; }
      else this.al[p.id] = Math.max(0, this.al[p.id] - dt * .3);
      const N = (p.run ? 8.5 : p.mv ? (p.cr ? .9 : 3.6) : 0) + (p.nz || 0); if (N > 0) this.pend.push({ x: p.x, z: p.z, r: N });
    }
    if (best && a.s != A.CHASE) { a.s = A.CHASE; a.v = best.id; this.last = { x: best.x, z: best.z }; this.path = null; this.lost = 0; this.ev('see', best.id); this.say('a_visto', 1); }
    if (a.s == A.ROAM || a.s == A.SEARCH || a.s == A.HEAR) { let b = null, bs = 0; for (const n of this.pend) { const d = dist(a, n), w = M.los(a.x, a.z, n.x, n.z, S.dr) ? 1 : .62; const s = n.r * w - d; if (s > bs) { bs = s; b = n; } } if (b && (a.s != A.SEARCH || bs > 3)) { if (!this.goal || dist(this.goal, b) > 1.6) { a.s = A.HEAR; this.goal = { x: b.x, z: b.z }; this.path = null; this.look = 0; } } }
    this.pend.length = 0;
    this.hunt -= dt;
    const sp = [0, 1.75 + pr * .09, 2.5 + pr * .08, Math.min(4.62, 4.0 + pr * .08), 2.3, 0, 2.9][a.s] * (S.df ? 1.07 : 1);
    if (a.s == A.CHASE) {
      const v = L.find(p => p.id == a.v); if (!v) return this.goBack(); const d = dist(a, v), vis = v.hid < 0 && S.t - (this.seen[v.id] || 0) < .3;
      if (v.hid >= 0) { if (S.t - (this.seen[v.id] || -9) < 1.3 || this.sawHide == v.id) { this.sawHide = v.id; const h = M.HIDES[v.hid]; if (Math.hypot(a.x - h.ex, a.z - h.ez) < 1.0) { this.sawHide = 0; return this.grab(v); } this.move(dt, h.ex, h.ez, sp, .4); return; } a.s = A.SEARCH; this.tm = 9; this.path = null; this.chk = null; return; }
      if (d < 1.05 && M.los(a.x, a.z, v.x, v.z, S.dr)) return this.grab(v);
      if (vis) { this.lost = 0; this.last = { x: v.x, z: v.z }; } else { this.lost += dt; if (this.lost < 1.6) this.last = { x: v.x, z: v.z }; }
      const ar = this.move(dt, this.last.x, this.last.z, sp, .3); if ((ar && !vis) || this.lost > 6) { a.s = A.SEARCH; this.tm = 10 + pr; this.path = null; this.chk = null; this.al = {}; } return;
    }
    if (a.s == A.BACK) { if (this.move(dt, HOME.x, HOME.z, sp, 1.) || (this.tm -= dt) <= 0) { a.s = A.COUNT; a.n = 0; a.v = ''; this.home(); } return; }
    if (this.hunt <= 0) return this.goBack();
    if (a.s == A.SEARCH) {
      if ((this.tm -= dt) <= 0 && !this.chk) { a.s = A.ROAM; this.goal = null; return; }
      if (!this.chk) { const o = M.HIDES.filter(h => Math.hypot(h.x - a.x, h.z - a.z) < 6.5 && !(this.chkd || []).includes(h.i) && h.room == M.roomAt(a.x, a.z)); if (o.length && this.R() < .75) this.check(o[this.R() * o.length | 0].i); else { const q = this.R() * 6.28; this.chk = { x: a.x + Math.sin(q) * 3, z: a.z + Math.cos(q) * 3, h: -1 }; } }
      if (this.chk) { const c = this.chk; if (this.move(dt, c.x, c.z, sp, .45)) { a.m = 0; if (c.h >= 0) { const h = M.HIDES[c.h]; a.y = Math.atan2(h.x - a.x, h.z - a.z); } if ((c.t = (c.t || 0) + dt) > 1.7) { if (c.h >= 0) { (this.chkd ||= []).push(c.h); if (this.chkd.length > 3) this.chkd.shift(); const v = L.find(p => p.hid == c.h); if (v && (c.sure ? !v.br || this.R() < .35 : this.R() < (v.br ? .10 : .72))) { this.chk = null; return this.grab(v); } this.ev('chk', c.h); } this.chk = null; } } } return;
    }
    if (this.look > 0) { this.look -= dt; a.m = 0; a.y += Math.sin(S.t * 1.3) * dt * .6; return; }
    if (!this.goal) { const near = L.length && this.R() < .5 + pr * .05, v = near && L[this.R() * L.length | 0]; if (v) { const e = 7 - pr * .5; this.goal = { x: v.x + (this.R() - .5) * 2 * e, z: v.z + (this.R() - .5) * 2 * e }; if (M.roomAt(this.goal.x, this.goal.z) < 0) this.goal = { x: v.x, z: v.z }; } else { const r = M.ROOMS[1 + this.R() * (M.ROOMS.length - 1) | 0]; if (r.id == 'oscuro') return; this.goal = { x: (r.r[0] + r.r[2]) / 2, z: (r.r[1] + r.r[3]) / 2 }; } this.path = null; }
    if (this.move(dt, this.goal.x, this.goal.z, sp, .8)) { const was = a.s; a.s = A.ROAM; this.goal = null; this.look = 1.2 + this.R() * 1.8; if (was == A.HEAR) { a.s = A.SEARCH; this.tm = 6; this.chk = null; } else this.say(this.R() < .5 ? 'a_donde' : 'a_sal', .5); }
  }
  /** De vuelta en el árbol. Solo cuenta otras dos veces en toda la partida, al azar; las demás se queda callada un rato. */
  home() {
    const S = this.S, a = S.a, again = (S.k || 0) < EXTRA && this.R() < (S.lk ? .2 : .42); S.lk = again ? 1 : 0;
    if (again) { S.k = (S.k || 0) + 1; a.r = 0; this.cn = 2.2; this.ev('ct'); } else { a.r = 1; this.cn = (17 + this.R() * 10) * (S.df ? .75 : 1); this.ev('rs'); }
  }
  check(h, id, sure) { const q = M.HIDES[h]; this.S.a.s = A.SEARCH; this.tm = Math.max(this.tm || 0, 5); this.chk = { x: q.ex, z: q.ez, h, sure }; this.path = null; }
  say(k, p) { if (this.voice <= 0 && this.R() < p) { this.ev('say', k); this.voice = 7; } }
  goBack() { const a = this.S.a; a.s = A.BACK; a.v = ''; this.tm = 26; this.path = null; this.al = {}; this.goal = null; this.chk = null; this.voice = 0; this.say('a_otra', 1); }
  grab(v) { const a = this.S.a; a.s = A.GRAB; a.v = v.id; a.m = 0; a.y = Math.atan2(v.x - a.x, v.z - a.z); this.tm = 2.9; this.sawHide = 0; this.al = {}; this.ev('grab', v.id); }
  /** Avanza hacia (x,z). true al llegar a menos de r. */
  move(dt, x, z, sp, r) {
    const a = this.S.a; const D = Math.hypot(x - a.x, z - a.z); if (D < r) { a.m = 0; return true; }
    this.rp = (this.rp || 0) - dt; if (!this.path || !this.path.length || (this.rp <= 0 && Math.hypot(this.px - x, this.pz - z) > .5)) { this.path = M.path(a.x, a.z, x, z); this.px = x; this.pz = z; this.rp = .3; if (!this.path) { a.m = 0; return true; } this.path.shift(); if (!this.path.length) return D < 1.6 || (this.path = null, true); }
    if (this.wait > 0) { this.wait -= dt; a.m = 0; return false; }
    for (const d of M.DOORS) if (!(this.S.dr >> d.i & 1) && Math.hypot(d.x - a.x, d.z - a.z) < .95) { const q = this.path[0]; if (M.ray(a.x, a.z, q[0], q[1], this.S.dr) < 1 || (this.path[1] && M.ray(q[0], q[1], this.path[1][0], this.path[1][1], this.S.dr) < 1)) { const c = a.s == A.CHASE; this.setDoor(d.i, 1, c ? 1 : 2); this.wait = c ? .55 : .8; return false; } }
    let s = sp * dt; while (s > 0 && this.path.length) { const q = this.path[0], dx = q[0] - a.x, dz = q[1] - a.z, d = Math.hypot(dx, dz); if (d < .05) { this.path.shift(); continue; } const k = Math.min(s, d), t = Math.atan2(dx, dz); let e = t - a.y; e = Math.atan2(Math.sin(e), Math.cos(e)); a.y += clamp(e, -dt * 9, dt * 9); a.x += dx / d * k; a.z += dz / d * k; s -= k; }
    a.m = sp; if (!this.path.length) { if (Math.hypot(x - a.x, z - a.z) < Math.max(r, .9)) { a.m = 0; return true; } this.path = null; if ((this.stuck += 1) > 4) { this.stuck = 0; a.m = 0; return true; } } else this.stuck = 0; return false;
  }
  globalScare(P) {
    const S = this.S, o = M.DOORS.filter(d => (S.dr >> d.i & 1) && P.every(p => dist(p, d) > 1.9) && P.some(p => dist(p, d) < 13)); const r = this.R();
    if (r < .4 && o.length) this.setDoor(o[this.R() * o.length | 0].i, 0, 1); else if (r < .6) this.ev('sc', 'phone'); else if (r < .8) this.ev('sc', 'lamp'); else this.ev('sc', ['bang', 'piano', 'laugh', 'knock'][this.R() * 4 | 0], (this.R() * M.ROOMS.length) | 0);
  }
  ritual(dt, L) {
    const S = this.S, a = S.a; if (this.rt > 0) { this.rt -= dt; if (this.rt <= 0) { this.cn = .5; this.respawn = 1.5; } return; }
    if (a.s == A.GRAB) { if ((this.tm -= dt) <= 0) { const v = S.pl[a.v]; if (v) { v.s = 1; v.c++; this.jt[a.v] = S.t; if (!S.solo) { this.ev('cap', a.v); this.setDoor(M.JAIL_DOOR, 0); } } if (v && S.solo) { if (v.c >= (S.df ? 2 : 4)) { S.e = 3; S.ph = 6; this.ev('end', 3); return; } v.s = 0; this.ev('back', a.v); } a.v = ''; S.q = Math.max(0, S.q - (S.solo ? 4 : 2)); a.s = A.GONE; this.respawn = 3.5; } return; }
    const at = L.filter(p => dist(p, M.TREE) < 3.4);
    if (at.length == L.length && L.length) { if ((this.cn -= dt) <= 0) { if (S.q >= 10) { S.ph = 5; this.tm = 16; this.vote = {}; const p = L[0], an = Math.atan2(p.x, p.z); a.s = A.RITUAL; a.x = Math.sin(an) * 4.6; a.z = Math.cos(an) * 4.6; a.y = an + Math.PI; a.m = 0; this.ev('dev'); return; } S.q++; this.ev('q', S.q); this.cn = 3.1; } } else this.cn = Math.max(this.cn, 1);
    if (a.s == A.GONE) { if ((this.respawn -= dt) <= 0) { let an = this.R() * 6.283; if (this.lastAn !== undefined && Math.cos(an - this.lastAn) > .3) an += Math.PI; this.lastAn = an; const c = M.cell(Math.sin(an) * 7.2, Math.cos(an) * 5.4); a.x = M.cell ? clamp(Math.sin(an) * 7.2, -7.3, 7.3) : 0; a.z = clamp(Math.cos(an) * 5.4, -5.3, 5.3); a.s = A.RITUAL; this.stare = 0; this.ev('app'); } return; }
    let v = null, bd = 1e9; for (const p of L) { const d = dist(a, p); if (d < bd) { bd = d; v = p; } } if (!v) return;
    let lit = false; for (const p of L) { if (!p.fl) continue; const d = dist(a, p), fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), c = (fx * (a.x - p.x) + fz * (a.z - p.z)) / (d || 1); if (c > .955 && M.los(p.x, p.z, a.x, a.z, S.dr)) lit = true; }
    if (lit) { a.m = 0; this.stare += dt; if (this.stare > .85) { a.s = A.GONE; this.respawn = Math.max(.7, 2.4 - S.q * .14) * (L.length > 1 ? .8 : 1.15); this.ev('van'); } a.y = Math.atan2(v.x - a.x, v.z - a.z); return; }
    this.stare = Math.max(0, this.stare - dt * .5); const s = (1.5 + S.q * .16) * (S.df ? 1.25 : 1) * (L.length > 1 ? 1.12 : 1); a.y = Math.atan2(v.x - a.x, v.z - a.z); a.x += Math.sin(a.y) * s * dt; a.z += Math.cos(a.y) * s * dt; a.m = s; const q = M.collide({ x: a.x, z: a.z }, .3, S.dr); a.x = q.x; a.z = q.z;
    if (bd < 1.05) this.grab(v);
  }
}
