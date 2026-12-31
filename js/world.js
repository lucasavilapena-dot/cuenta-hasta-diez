// El Hogar de Santa Olvido en 3D, levantado a partir del plano de map.js.
import * as THREE from 'three';
import * as M from './map.js';
import { Batch, v3 } from './geo.js';
import { furniture } from './muebles.js';
import { tex, mat as charMat, loadChar } from './chars.js';
import { lit, bake, U, MOON, LAMPS, CANDLES } from './luz.js';
import * as D from './dibujos.js';
import { NOTES } from './textos.js';

const DH = 2.14; // alto de puerta
const cache = {};
export function wmat(n) {
  if (cache[n]) return cache[n];
  const S = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, metalness: 0 }, o));
  const T = (k, ns = 1, o = {}) => lit(S({ map: tex(k + '.jpg', true, true), normalMap: tex(k + '_n.jpg', false, true), roughnessMap: tex(k + '_r.jpg', false, true), roughness: 1, normalScale: new THREE.Vector2(ns, ns), ...o }), { k: 'm' + (/pared|azulejo|piedra|hidraulica|tablas|cemento|patio|techo/.test(k) ? 1 : 0), macro: /pared|azulejo|piedra|hidraulica|tablas|cemento|patio|techo/.test(k) ? .5 : 0 });
  const F = o => lit(S(o)); let m;
  switch (n) {
    case 'laton': m = F({ color: 0x8a6a34, metalness: .75, roughness: .42 }); break;
    case 'negro': m = F({ color: 0x0b0b0c, roughness: .6 }); break;
    case 'loza': m = F({ color: 0xcfccc0, roughness: .22 }); break;
    case 'cera': m = F({ color: 0xd8cba6, roughness: .5, emissive: 0x3a1c08 }); break;
    case 'papel': m = F({ color: 0xb9ab88, roughness: .95 }); break;
    case 'tela': m = lit(S({ color: 0xb3aea0, normalMap: tex('camison_n.jpg', false, true), normalScale: new THREE.Vector2(1.6, 1.6), roughness: .97, side: THREE.DoubleSide })); break;
    case 'vidriob': m = F({ color: 0x51604f, roughness: .1 }); break;
    case 'agua': m = F({ color: 0x050706, roughness: .04 }); break;
    case 'espejo': m = F({ color: 0x39423f, metalness: .9, roughness: .14 }); break;
    case 'pintr': m = F({ color: 0x7d2219, roughness: .45, metalness: .2 }); break;
    case 'teja': m = F({ color: 0x3d2a22, roughness: .95 }); break;
    case 'fuego': m = new THREE.MeshBasicMaterial({ color: 0xff6a1e }); break;
    case 'pizarra': m = lit(S({ map: D.pizarra(), roughness: .9, vertexColors: false })); break;
    case 'cristal': m = new THREE.MeshBasicMaterial({ map: D.cristal(), color: 0x64757c }); break;
    case 'bombilla': m = new THREE.MeshBasicMaterial({ color: 0x1a1611 }); break;
    case 'piedra': m = T('piedra', 1.1); break;
    case 'patio': m = T('patio', 1.3, { roughness: .8 }); break;
    case 'hierro': m = T('hierro', .8, { metalness: .35 }); break;
    case 'oxido': m = T('oxido', 1, { metalness: .3 }); break;
    case 'hidraulica': m = T('hidraulica', .8, { roughness: .9 }); break;
    default: m = T(n);
  }
  return cache[n] = m;
}

// --- árbol: ramas generadas una vez, se usan para la malla y para su sombra ---
const tr = M.rng(1984), BR = [];
(function grow(p, d, L, r, n) {
  const segs = n > 3 ? 3 : 2; for (let i = 0; i < segs; i++) { const q = p.clone().addScaledVector(d, L / segs); BR.push([[p.x, p.y, p.z], [q.x, q.y, q.z], r * (1 - i / segs * .25), r * (1 - (i + 1) / segs * .25), n]); p = q; d = d.clone().add(v3((tr() - .5) * .42, (tr() - .42) * .3, (tr() - .5) * .42)).normalize(); }
  if (n <= 0) return; const k = n > 4 ? 4 : n > 1 ? 3 : 2, a0 = tr() * 6.28;
  for (let i = 0; i < k; i++) { const a = a0 + i * 6.283 / k + (tr() - .5) * .8, s = .55 + tr() * .5, u = v3(Math.cos(a), 0, Math.sin(a)); const e = d.clone().multiplyScalar(.75).addScaledVector(u, s).add(v3(0, n > 3 ? .12 : (tr() - .55) * .4, 0)).normalize(); grow(p, e, L * (.66 + tr() * .16), r * (.52 + tr() * .12), n - 1); }
})(v3(0, 0, 0), v3(.06, 1, .03).normalize(), 2.7, .4, 5);

const doorPivot = [];
export async function buildWorld(progress = () => { }) {
  const W = { root: new THREE.Group(), doors: [], items: [], bats: [], notes: [], flames: [], lamps: [], U };
  const wins = bake(BR.filter(b => b[2] > .012)); progress(.25); await 0;
  const B = new Batch(), R = M.rng(77), rooms = M.ROOMS;
  const tint = r => { const t = { dninas: [1.04, .95, .93], dninos: [.92, 1, 1.03], despacho: [.95, .88, .74], aula: [1, 1, .92], comedor: [1.03, 1, .9], cocina: [1, .99, .93], banos: [.86, .97, .94], oscuro: [.42, .4, .4], calderas: [.62, .56, .5], capilla: [.98, .95, .88] }[r.id]; return t || [1, 1, 1]; };
  // ---------- suelos y techos ----------
  rooms.forEach((r, i) => {
    B.chunk = i; const [x0, z0, x1, z1] = r.r, s = { hidraulica: 1.6, tablas: 2, cemento: 3.4, patio: 3.2 }[r.floor]; B.tint = tint(r).map(q => .55 + q * .45);
    const rot = r.floor == 'tablas' && x1 - x0 < z1 - z0, uv = (x, z) => rot ? [z / s, x / s] : [x / s, -z / s];
    if (r.floor == 'tablas') B.quad(r.floor, v3(x0, 0, z1), v3(x1, 0, z1), v3(x1, 0, z0), v3(x0, 0, z0), [uv(x0, z1), uv(x1, z1), uv(x1, z0), uv(x0, z0)]);
    else for (let a = Math.floor(x0 / s); a * s < x1; a++) for (let b = Math.floor(z0 / s); b * s < z1; b++) { // losas giradas al azar para que no se repita el dibujo
      const q = R() * 4 | 0, f = (x, z) => { let u = x / s - a - .5, v = z / s - b - .5; for (let k = 0; k < q; k++) [u, v] = [-v, u]; return [u + .5, .5 - v]; }, a0 = Math.max(x0, a * s), a1 = Math.min(x1, (a + 1) * s), b0 = Math.max(z0, b * s), b1 = Math.min(z1, (b + 1) * s); B.quad(r.floor, v3(a0, 0, b1), v3(a1, 0, b1), v3(a1, 0, b0), v3(a0, 0, b0), [f(a0, b1), f(a1, b1), f(a1, b0), f(a0, b0)]); }
    if (i) { B.tint = [.9, .9, .88]; const h = r.h, c = 4; B.quad('techo', v3(x0, h, z0), v3(x1, h, z0), v3(x1, h, z1), v3(x0, h, z1), [[x0 / c, z0 / c], [x1 / c, z0 / c], [x1 / c, z1 / c], [x0 / c, z1 / c]]); }
    B.tint = [.62, .56, .5]; // vigas
    if (/dninos|dninas|archivo|comedor|sacristia|despacho|cocina/.test(r.id)) { const al = x1 - x0 > z1 - z0, n = Math.floor((al ? x1 - x0 : z1 - z0) / 2.1); for (let k = 1; k < n; k++) { const q = (al ? x0 : z0) + k * (al ? x1 - x0 : z1 - z0) / n; al ? B.box('madera', q, r.h - .09, (z0 + z1) / 2, .2, .2, z1 - z0, { b: .012 }) : B.box('madera', (x0 + x1) / 2, r.h - .09, q, x1 - x0, .2, .2, { b: .012 }); } }
    if (r.id == 'capilla') { B.tint = [.85, .82, .76]; for (const z of [-12.4, -15.9, -19.4]) { for (const x of [x0 + .25, x1 - .25]) { B.box('piedra', x, 2.2, z, .3, 4.4, .5, { b: .03 }); B.box('piedra', x, 4.45, z, .42, .16, .62, { b: .03 }); } const n = 14, cxx = (x0 + x1) / 2, a = (x1 - x0) / 2 - .15; for (let k = 0; k < n; k++) { const t0 = Math.PI * k / n, t1 = Math.PI * (k + 1) / n, p = t => v3(cxx - Math.cos(t) * a, 4.5 + Math.sin(t) * 1.85, z); const p0 = p(t0), p1 = p(t1), m = p0.clone().add(p1).multiplyScalar(.5), L = p0.distanceTo(p1) + .06; B.at(m.x, m.y, m.z).rot(0, 0, Math.atan2(p1.y - p0.y, p1.x - p0.x)); B.box('piedra', 0, 0, 0, L, .26, .42, { b: .03 }); B.pop(2); } } for (let k = 0; k < 6; k++) B.box('madera', (x0 + x1) / 2, r.h - .08, z0 + 1.2 + k * 2.3, x1 - x0, .16, .18, { b: .01 }); }
    if (r.gal) { B.tint = [.8, .78, .72]; const al = x1 - x0 > z1 - z0; for (let q = (al ? x0 : z0) + 1.5; q < (al ? x1 : z1); q += 3) al ? B.box('piedra', q, r.h - .13, (z0 + z1) / 2, .3, .26, z1 - z0, { b: .03 }) : B.box('piedra', (x0 + x1) / 2, r.h - .13, q, x1 - x0, .26, .3, { b: .03 }); }
    B.tint = [1, 1, 1];
  });
  // ---------- paredes ----------
  const T2 = M.WALL_T / 2;
  for (const w of M.WALLS) for (const side of [-1, 1]) {
    const ri = side < 0 ? w.ra : w.rb; if (ri < 0) continue; const r = rooms[ri], c = w.c + side * T2, h = ri ? r.h : 7.6, m = r.wall, sc = 3.6; B.chunk = ri; B.tint = tint(r);
    const P = (u, y, d = 0) => w.ax == 'h' ? v3(u, y, c - side * d) : v3(c - side * d, y, u), flip = (w.ax == 'h') == (side > 0) ? 0 : 1;
    const face = (a, b, y0, y1) => { if (b - a < .002 || y1 - y0 < .002) return; const U0 = flip ? -a : a, U1 = flip ? -b : b; const q = [P(a, y0), P(b, y0), P(b, y1), P(a, y1)], t = [[U0 / sc, y0 / sc], [U1 / sc, y0 / sc], [U1 / sc, y1 / sc], [U0 / sc, y1 / sc]]; if (flip) { q.reverse(); t.reverse(); } B.quad(m, ...q, t, null); };
    // jambas y dinteles hasta el eje del muro
    const reveal = (a, b, y0, y1, mm = m, dep = T2) => { const E = (u, s) => { const q = [P(u, y0), P(u, y0, dep), P(u, y1, dep), P(u, y1)], t = [[0, y0 / sc], [dep / sc, y0 / sc], [dep / sc, y1 / sc], [0, y1 / sc]]; const n = w.ax == 'h' ? v3(s, 0, 0) : v3(0, 0, s); const cr = v3().subVectors(q[1], q[0]).cross(v3().subVectors(q[3], q[0])).dot(n); if (cr < 0) { q.reverse(); t.reverse(); } B.quad(mm, ...q, t, n); }; E(a, 1); E(b, -1); };
    const flat = (a, b, y, up, mm = m, dep = T2) => { const q = [P(a, y), P(b, y), P(b, y, dep), P(a, y, dep)], t = [[a / sc, 0], [b / sc, 0], [b / sc, .04], [a / sc, .04]]; const n = v3(0, up, 0); if (v3().subVectors(q[1], q[0]).cross(v3().subVectors(q[3], q[0])).dot(n) < 0) { q.reverse(); t.reverse(); } B.quad(mm, ...q, t, n); };
    const bx = (mm, a, b, y0, y1, out, th, o) => { const u = (a + b) / 2, k = c + side * (out - th / 2); w.ax == 'h' ? B.box(mm, u, (y0 + y1) / 2, k, b - a, y1 - y0, th, o) : B.box(mm, k, (y0 + y1) / 2, u, th, y1 - y0, b - a, o); };
    const skirt = (a, b) => { if (!ri) return; const wood = r.floor == 'tablas'; B.tint = wood ? [.6, .55, .5] : [.72, .7, .66]; bx(wood ? 'madera' : 'piedra', a, b, 0, wood ? .15 : .12, .02, .03, { b: .006 }); if (r.wall == 'pared') { B.tint = [.5, .46, .42]; bx('madera', a, b, 1.17, 1.23, .018, .024, { b: .006 }); } B.tint = tint(r); };
    if (w.t == 'wall') { face(w.a, w.b, 0, h); skirt(w.a, w.b); }
    else if (w.t == 'door') { face(w.a, w.b, DH, h); reveal(w.a, w.b, 0, DH); flat(w.a, w.b, DH, -1); B.tint = [.55, .5, .46]; for (const u of [w.a - .055, w.b + .055]) bx('madera', u - .055, u + .055, 0, DH + .1, .022, .034, { b: .008 }); bx('madera', w.a - .13, w.b + .13, DH, DH + .13, .028, .04, { b: .01 }); }
    else if (w.t == 'win') {
      const y0 = 1, y1 = 2.6; face(w.a, w.b, 0, y0); face(w.a, w.b, y1, h); reveal(w.a, w.b, y0, y1); flat(w.a, w.b, y0, 1); flat(w.a, w.b, y1, -1); skirt(w.a, w.b); B.tint = [.6, .57, .5];
      bx('madera', w.a - .06, w.b + .06, y0 - .03, y0 + .015, .06, .1, { b: .01 }); const k = -.075, th = .045; for (const u of [w.a + .025, (w.a + w.b) / 2, w.b - .025]) bx('madera', u - .025, u + .025, y0, y1, k + th / 2, th, { b: .008 }); for (const y of [y0 + .025, y0 + .55, y0 + 1.07, y1 - .025]) bx('madera', w.a, w.b, y - .02, y + .02, k + th / 2, th, { b: .008 });
      B.tint = [1, 1, 1]; { const q = [P(w.a, y0, .1), P(w.b, y0, .1), P(w.b, y1, .1), P(w.a, y1, .1)], t = [[0, 0], [1, 0], [1, 1], [0, 1]]; if (flip) q.reverse(), t.reverse(); B.quad('cristal', ...q, t); }
      if (/dninos|dninas|despacho|enfermeria/.test(r.id)) { B.tint = r.id == 'despacho' ? [.36, .1, .08] : [.62, .6, .52]; const o = w.ax == 'h' ? [(w.a + w.b) / 2, c + side * .09, side > 0 ? 0 : Math.PI] : [c + side * .09, (w.a + w.b) / 2, side * Math.PI / 2]; B.at(o[0], 0, o[1], o[2]); for (const s of [-1, 1]) { const ww = .34 + R() * .22, ph = R() * 9; B.cloth('tela', s * (.66 - ww / 2 + .06), 2.74, 0, ww, r.id == 'despacho' ? 2.6 : 1.9, { nx: 12, ny: 6, f: (a, b) => Math.sin(a * 22 + ph) * .035 * (1.1 - b * .6) }); } B.rod('hierro', [-.8, 2.75, 0], [.8, 2.75, 0], .012); B.pop(); }
    } else { // arcos del patio
      const y0 = w.t == 'arc' ? .8 : 0, L = w.b - w.a, rr = L / 2, sp = (w.t == 'arc' ? 2.75 : 2.8) - rr, mid = (w.a + w.b) / 2, n = 12; if (y0) { face(w.a, w.b, 0, y0); flat(w.a, w.b, y0, 1); } reveal(w.a, w.b, y0, sp); const pt = k => { const t = Math.PI * k / n; return [mid - Math.cos(t) * rr, sp + Math.sin(t) * rr]; };
      for (let k = 0; k < n; k++) { const [a, ya] = pt(k), [b, yb] = pt(k + 1); const q = [P(a, ya), P(b, yb), P(b, h), P(a, h)], e = flip ? -1 : 1, t = [[e * a / sc, ya / sc], [e * b / sc, yb / sc], [e * b / sc, h / sc], [e * a / sc, h / sc]]; if (flip) { q.reverse(); t.reverse(); } B.quad(m, ...q, t); const s = [P(a, ya), P(b, yb), P(b, yb, T2), P(a, ya, T2)], nn = v3(0, -1, 0), tt = [[k / 12, 0], [(k + 1) / 12, 0], [(k + 1) / 12, .04], [k / 12, .04]]; if (v3().subVectors(s[1], s[0]).cross(v3().subVectors(s[3], s[0])).dot(nn) < 0) { s.reverse(); tt.reverse(); } B.quad(m, ...s, tt); }
      B.tint = [.92, .9, .84]; if (y0) bx('piedra', w.a - .04, w.b + .04, y0 - .05, y0 + .03, .05, .1, { b: .015 }); for (const u of [w.a - .1, w.b + .1]) bx('piedra', u - .12, u + .12, sp - .08, sp + .04, .04, .07, { b: .015 });
    }
  }
  // pilares de esquina: los muros del patio acaban en su eje y por la galería quedaba una rendija abierta
  for (const [x, z] of M.PILARES) { const g = M.PILAR; B.chunk = z < 0 ? M.RI.galN : M.RI.galS; B.tint = [.86, .83, .76]; B.box('piedra', x, 1.81, z, g, 3.64, g, { b: .03 }); B.tint = [.7, .67, .61]; B.box('piedra', x, .13, z, g + .1, .26, g + .1, { b: .025 }); B.box('piedra', x, 3.16, z, g + .07, .09, g + .07, { b: .02 }); B.box('piedra', x, 3.28, z, g + .15, .15, g + .15, { b: .03 }); } B.tint = [1, 1, 1];
  // fachada interior del patio: ventanas ciegas del piso alto y alero
  B.chunk = 0; const px = [-6, -3.6, -1.2, 1.2, 3.6, 6], pz = [-4, -1.4, 1.4, 4];
  const fac = (x, z, ry) => { B.at(x, 0, z, ry); B.tint = [.8, .78, .72]; B.box('piedra', 0, 4.62, .03, 1.16, .1, .14, { b: .02 }); B.tint = [1, 1, 1]; B.box('negro', 0, 5.5, -.02, .86, 1.6, .05, { flat: 1 }); B.tint = [.5, .5, .45]; for (const s of [-1, 1]) { B.at(s * .44, 0, .03, s * -(.1 + R() * .9)); B.box('madera', s * .21, 5.5, 0, .42, 1.6, .03); B.pop(); } B.tint = [1, 1, 1]; B.pop(); };
  for (const x of px) { fac(x, -6 + T2, 0); fac(x, 6 - T2, Math.PI); } for (const z of pz) { fac(-8 + T2, z, Math.PI / 2); fac(8 - T2, z, -Math.PI / 2); }
  B.tint = [1, 1, 1]; for (const s of [-1, 1]) { B.at(0, 7.65, s * 5.75).rot(s * .32, 0, 0); B.box('teja', 0, 0, 0, 17, .09, 1.1); for (let i = 0; i < 48; i++) B.lathe('teja', -8.2 + i * .35, .02, 0, [[.001, 0]], 3); B.pop(2); B.at(s * 7.75, 7.65, 0).rot(0, 0, -s * .32); B.box('teja', 0, 0, 0, 1.1, .09, 13); B.pop(2); }
  // hojas y charcos alrededor del árbol: alcorque de piedra
  B.tint = [.7, .7, .66]; B.lathe('piedra', 0, 0, 0, [[1.55, 0], [1.55, .16], [1.3, .16], [1.3, .02]], 22); B.tint = [.16, .13, .1]; B.lathe('patio', 0, .03, 0, [[1.32, 0], [.001, .06]], 22);
  // --- árbol ---
  B.tint = [1, 1, 1]; for (const [a, b, r0, r1, n] of BR) { const d = v3(...b).sub(v3(...a)).normalize().multiplyScalar(-Math.min(.16, r0 * .55)); B.rod('corteza', n == 5 && a[1] < .01 ? a : [a[0] + d.x, a[1] + d.y, a[2] + d.z], b, Math.max(.007, r0 * 1.02), n > 3 ? 16 : n > 1 ? 7 : 4, Math.max(.005, r1)); }
  for (let i = 0; i < 9; i++) { const a = i * .7 + .2; B.tube('corteza', [[Math.sin(a) * .25, .75, Math.cos(a) * .25], [Math.sin(a) * .52, .25, Math.cos(a) * .52], [Math.sin(a + .1) * (.9 + R() * .4), .04, Math.cos(a + .1) * (.9 + R() * .4)]], [.2, .15, .03], 7); }
  progress(.4); await 0;
  // ---------- muebles ----------
  for (const o of M.FURN) { const ri = M.roomAt(o.x, o.z); B.chunk = ri; B.at(o.x, 0, o.z, [0, Math.PI / 2, Math.PI, -Math.PI / 2][o.r]); furniture(B, o, R); B.pop(); }
  B.tint = [1, 1, 1];
  // ---------- lámparas y velas ----------
  for (const [x, z] of LAMPS) { const ri = M.roomAt(x, z), h = rooms[ri].h; B.chunk = ri; const y = h > 4 ? 3.6 : 2.86; B.rod('negro', [x, h, z], [x, y, z], .008, 4); B.tint = [.35, .42, .38]; B.lathe('hierro', x, y - .1, z, [[.19, 0], [.17, .035], [.05, .1], [.03, .14]], 16); B.lathe('hierro', x, y - .1, z, [[.03, .138], [.05, .098], [.168, .033], [.19, 0]], 16); B.tint = [1, 1, 1]; B.lathe('bombilla', x, y - .115, z, [[.001, 0], [.03, .015], [.036, .045], [.02, .09]], 8); }
  const st = M.FURN.filter(o => o.t == 'santo'); for (const [x, y, z] of CANDLES) { if (y > 1.2) continue; B.chunk = M.roomAt(x, z); for (let k = 0; k < 3; k++) { const a = k * 2.1 + x, q = [x + Math.sin(a) * .08, z + Math.cos(a) * .08], h = .05 + R() * .1; const y0 = y > .75 ? .79 : y; B.lathe('cera', q[0], y0 > .71 ? y0 : .67, q[1], [[.03, 0], [.026, h], [.001, h - .01]], 8); if (!k) W.flames.push([q[0], Math.max(.67, y0) + h + .025, q[1]]); } }
  for (const [x, y, z] of CANDLES) if (y > 1.2) W.flames.push([x, y + .04, z]);
  // portón de entrada
  B.chunk = M.RI.vestibulo; B.tint = [.6, .55, .5]; for (const s of [-1, 1]) { B.box('puerta', s * .5, 1.25, 18.85, .98, 2.5, .07, { fit: 1 }); for (const y of [.4, 1.3, 2.2]) B.box('oxido', s * .5, y, 18.81, .92, .07, .02); } B.box('madera', 0, 2.6, 18.83, 2.3, .2, .16); for (const s of [-1.08, 1.08]) B.box('madera', s, 1.3, 18.83, .16, 2.6, .16); B.tint = [1, 1, 1]; for (let k = 0; k < 11; k++) { const u = -.5 + k * .1; B.at(u, 1.32 - Math.cos(u * 3.1) * .22 + .12, 18.775).rot(k % 2 ? 1.57 : 0, 0, .3); B.lathe('oxido', 0, 0, 0, [[.045, -.008], [.053, 0], [.045, .008], [.037, 0], [.045, -.008]], 8); B.pop(2); } B.box('laton', 0, 1.12, 18.77, .12, .15, .05, { b: .015 });
  const G = B.build(wmat, (o, m) => { if (m == 'cristal' || m == 'fuego') o.castShadow = o.receiveShadow = false; }); W.chunks = G.chunks; W.root.add(G); progress(.55); await 0;
  // ---------- puertas ----------
  const DB = new Batch(); DB.box('puerta', .5, .5, 0, 1, 1, .045, { fit: 1, b: .01 }); const HB = new Batch(); for (const s of [-1, 1]) { HB.box('laton', .9, .47, s * .026, .045, .11, .008); HB.rod('laton', [.9, .478, s * .03], [.9, .478, s * .062], .008); HB.rod('laton', [.905, .478, s * .062], [.79, .474, s * .062], .009, 8); }
  const geo = b => { const g = b.build(() => new THREE.MeshBasicMaterial()); return Object.values(g.chunks)[0].children[0].geometry; }, dg = geo(DB), hg = geo(HB);
  const leaves = []; for (const d of M.DOORS) { const dbl = d.w > 1.4, L = dbl ? d.w / 2 : d.w; const inward = d.ax == 'h' ? (rooms[M.roomAt(d.x, d.z + .3)].gal ? -1 : 1) : (rooms[M.roomAt(d.x + .3, d.z)].gal ? -1 : 1); for (const s of dbl ? [1, -1] : [1]) leaves.push({ d: d.i, L, s, x: d.x, z: d.z, ax: d.ax, w: d.w, dir: inward }); W.doors[d.i] = { a: 0, t: 0, v: 5 }; }
  const im = [new THREE.InstancedMesh(dg, wmat('puerta'), leaves.length), new THREE.InstancedMesh(hg, wmat('laton'), leaves.length)]; im.forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; W.root.add(m); });
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = v3(0, 1, 0); W.setLeaf = () => { leaves.forEach((l, i) => { const a = W.doors[l.d].a * 1.72; const base = l.ax == 'h' ? (l.s > 0 ? 0 : Math.PI) : (l.s > 0 ? -Math.PI / 2 : Math.PI / 2); const sg = l.ax == 'h' ? -l.dir * l.s : l.dir * l.s; const p = l.ax == 'h' ? v3(l.x - l.s * l.w / 2, .008, l.z) : v3(l.x, .008, l.z - l.s * l.w / 2); M4.compose(p, Q.setFromAxisAngle(UP, base + sg * a), v3(l.L - .012, DH - .014, 1)); im[0].setMatrixAt(i, M4); im[1].setMatrixAt(i, M4); }); im[0].instanceMatrix.needsUpdate = im[1].instanceMatrix.needsUpdate = true; }; W.setLeaf();
  // ---------- santos ----------
  const sg = await loadChar('santos'); const esc = lit(new THREE.MeshStandardMaterial({ color: 0x9d998c, roughness: .85, map: tex('toca.jpg', true, true), side: THREE.DoubleSide }), { k: 's' }); W.saints = [];
  for (const o of st) { const src = sg.scene.getObjectByName(o.s); const s = src.clone(); s.traverse(q => { if (q.isMesh) { q.material = esc; q.castShadow = q.receiveShadow = true; } }); s.position.set(o.x, .665, o.z); s.rotation.y = [0, Math.PI / 2, Math.PI, -Math.PI / 2][o.r]; s.scale.setScalar(.98); W.root.add(s); W.saints.push({ m: s, x: o.x, z: o.z, y0: s.rotation.y, room: M.roomAt(o.x, o.z) }); }
  progress(.65);
  // ---------- pintadas y dibujos ----------
  const pasted = (t, x, y, z, ry, w, h, o = {}) => { const m = lit(new THREE.MeshStandardMaterial({ map: t, transparent: !!o.a, depthWrite: !o.a, roughness: .95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), { k: 'p' }); const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(0, ry, o.r || 0); q.receiveShadow = true; q.renderOrder = o.a ? 1 : 0; (W.chunks[M.roomAt(x, z)] || W.root).add(q); return q; };
  const N = 0, S_ = Math.PI, E = -Math.PI / 2, O = Math.PI / 2, e = T2 + .012, dr = {}, mk = {}, d1 = k => dr[k] ||= D.drawings[k](), m1 = k => mk[k] ||= D.marks[k]();
  [['corro', -4.2, 1.62, 6 + 3 - e, S_, .42, .32, .05], ['madre', 5.9, 1.6, 9 - e, S_, .32, .42, -.04], ['arbol', -8 + e, 1.55, 11, O, .4, .4, .06], ['tachado', 4 + e, 1.6, 12.4, O, .44, .33, -.05], ['corro', 14.2, 1.65, 9 + e, N, .42, .32, .03], ['madre', -8 - e, 1.55, 11.6, E, .32, .42, .04], ['ojos', -11 - e, 1.6, 15.5, E, .36, .36, -.06], ['arbol', -2 - e, 1.6, -13, E, .4, .4, -.03], ['corro', -2 - e, 1.7, -12.3, E, .42, .32, .04], ['ojos', 11 - e, 1.6, 1.8, E, .36, .36, .05], ['tachado', -11 + e, 1.6, 2, O, .44, .33, .04], ['madre', 1.9, 1.6, -9 + e, N, .32, .42, .02], ['tachado', 2.1, 1.65, 9 + e, N, .44, .33, .02]].forEach(([k, x, y, z, r, w, h, a]) => { if (M.roomAt(x, z) >= 0) pasted(d1(k), x, y, z, r, w, h, { r: a }); });
  [['palotes', -8 + e, 1.5, 10.9, O, 2.6, 1.3], ['palotes', -4 - e, 1.45, 11.4, E, 2.6, 1.3], ['nomires', -6, 1.9, 13 - e, S_, 2.6, 1], ['cuenta', 11 - e, 1.9, -2.7, E, 1.7, .85], ['detras', -9.7, 1.95, 9 - e, S_, 1.9, .7], ['manos', -11 - e, 1.3, -11.4, E, 1.3, 1.3], ['manos', 12.6, 1.4, 9 - e, S_, 1.3, 1.3], ['manos', -4.6, .9, 9 + e, N, .8, 1.2], ['palotes', -20.88 + .03, 1.7, -1, O, 2.2, 1.1], ['humedad', -14, 1.9, 9 - e, S_, 2.4, 2.6], ['humedad', 11 + e, 1.8, -6.3, O, 2, 2.6], ['humedad', 6, 1.9, 9 + e, N, 2.4, 2.8], ['humedad', -2 + e, 2, -15, O, 2.6, 3.2], ['humedad', 15 - e, 1.9, -16.6, E, 2.4, 2.8], ['sangre', -16, 1.4, -19 + e, N, 1.8, 1.8], ['nomires', 13.4, 2, 9 + e, N, 2.2, .85]].forEach(([k, x, y, z, r, w, h]) => pasted(m1(k), x, y, z, r, w, h, { a: 1 }));
  { const q = pasted(m1('sangre'), -13.4, .012, -13.5, 0, 2.6, 2.6, { a: 1 }); q.rotation.set(-Math.PI / 2, 0, 0); const q2 = pasted(m1('sangre'), -5.9, .012, 11.2, 0, 2, 2, { a: 1 }); q2.rotation.set(-Math.PI / 2, 0, 1); }
  // ---------- haces de luna ----------
  { const p = [], u = []; const add = (a, b, c, d) => { for (const [q, s, t] of [[a, 0, 0], [b, 1, 0], [c, 1, 1], [a, 0, 0], [c, 1, 1], [d, 0, 1]]) { p.push(q.x, q.y, q.z); u.push(s, t); } }; for (const w of wins) { if (w.t != 'win' || !w.lit) continue; const P = (k, y) => w.ax == 'h' ? v3(k, y, w.c + w.side * .13) : v3(w.c + w.side * .13, y, k); for (let k = 0; k < 5; k++) { const y = 1.05 + 1.5 * (k + .5) / 5, a = P(w.a + .06, y), b = P(w.b - .06, y), L = y / -MOON.y, D_ = MOON.clone().multiplyScalar(L); add(a, b, b.clone().add(D_), a.clone().add(D_)); } for (let k = 0; k < 4; k++) { const q = w.a + (w.b - w.a) * (k + .5) / 4, a = P(q, 1.05), b = P(q, 2.55); const D1 = MOON.clone().multiplyScalar(1.05 / -MOON.y), D2 = MOON.clone().multiplyScalar(2.55 / -MOON.y); add(a, b, b.clone().add(D2), a.clone().add(D1)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    W.shafts = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: U.uT, f: U.uFlash }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; varying vec3 vW; varying float vD; void main(){ vU=uv; vW=position; vec4 m=modelViewMatrix*vec4(position,1.); vD=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec2 vU; varying vec3 vW; varying float vD; uniform float t,f; void main(){ float e=smoothstep(0.,.3,vU.x)*smoothstep(1.,.7,vU.x); float l=(1.-vU.y)*.8+.2; l*=smoothstep(1.,.75,vU.y); float n=.7+.3*sin(vW.x*3.+vW.y*4.+t*.35)*sin(vW.z*3.7-t*.27+vW.y); gl_FragColor=vec4(vec3(.42,.58,.74)*e*l*n*(.021+f*.16)*smoothstep(.4,1.6,vD)*exp(-vD*.07),1.); }' })); W.shafts.frustumCulled = false; W.root.add(W.shafts); }
  // ---------- llamas ----------
  { const t = D.llama(), n = W.flames.length, g = new THREE.PlaneGeometry(.045, .1); g.translate(0, .03, 0); W.fl = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { m: { value: t }, t: U.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; uniform float t; void main(){ vU=uv; vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float id=instanceMatrix[3].x*7.+instanceMatrix[3].z*3.; float k=.85+.15*sin(t*11.+id)+.08*sin(t*23.+id*2.); vec2 p=position.xy*vec2(1.,k); p.x+=uv.y*uv.y*.012*sin(t*5.+id); c.xy+=p*1.15; gl_Position=projectionMatrix*c; }', fragmentShader: 'varying vec2 vU; uniform sampler2D m; void main(){ vec4 c=texture2D(m,vU); gl_FragColor=vec4(c.rgb*c.a*2.6,1.); }' }), n); W.flames.forEach((f, i) => W.fl.setMatrixAt(i, M4.makeTranslation(...f))); W.fl.frustumCulled = false; W.root.add(W.fl); }
  // ---------- columpio ----------
  { const b = new Batch(); b.box('madera', 0, -2.55, 0, .5, .035, .19); b.rod('tela', [-.21, 0, 0], [-.21, -2.55, 0], .011, 5); b.rod('tela', [.21, 0, 0], [.21, -2.55, 0], .011, 5); const g = b.build(wmat); g.traverse(o => o.matrixAutoUpdate = true); W.swing = new THREE.Group(); W.swing.add(g); W.swing.position.set(-1.9, 3.1, .55); W.swing.rotation.y = 1.2; W.root.add(W.swing); const c = new Batch(); c.rod('corteza', [-.2, 2.75, .1], [-2.5, 3.14, .72], .075, 8, .04); W.root.add(c.build(wmat)); }
  // ---------- cielo y lluvia ----------
  W.sky = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: U.uT, f: U.uFlash, d: { value: MOON.clone().negate() } }, vertexShader: 'varying vec3 d0; void main(){ d0=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d0; uniform float t,f; uniform vec3 d; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
    void main(){ vec3 v=normalize(d0); float y=max(v.y,.02); vec2 p=v.xz/y; float c=fb(p*1.1+vec2(t*.02,t*.008)); float c2=fb(p*2.3-vec2(t*.03,0.)+c*2.); float m=max(0.,dot(v,d)); vec3 k=mix(vec3(.006,.010,.014),vec3(.035,.048,.056),smoothstep(.3,.8,c*c2*2.)); k+=vec3(.30,.38,.44)*pow(m,60.)*(.25+.9*c2); k+=vec3(.9,.95,1.)*smoothstep(.9988,.9992,m)*smoothstep(.75,.35,c); k+=vec3(.35,.45,.6)*f*(.3+c*c2*2.); gl_FragColor=vec4(k,1.); }` })); W.sky.renderOrder = -5; W.sky.frustumCulled = false; W.root.add(W.sky);
  { const n = 900, p = new Float32Array(n * 6), q = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = (R() - .5) * 15.4, z = (R() - .5) * 11.4, y = R() * 9; for (let k = 0; k < 2; k++) { p.set([x, y, z], i * 6 + k * 3); q[i * 2 + k] = k; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(q, 1)); W.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: U.uT, f: U.uFlash }, vertexShader: 'attribute float k; uniform float t; varying float a; void main(){ vec3 p=position; p.y=mod(p.y-t*8.5,9.)+k*.32; p.x+=k*.03; vec4 m=modelViewMatrix*vec4(p,1.); a=(.05+.05*k)*exp(m.z*.06); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float a; uniform float f; void main(){ gl_FragColor=vec4(vec3(.5,.62,.72)*a*(1.+f*4.),1.); }' })); W.rain.frustumCulled = false; W.root.add(W.rain); }
  // ---------- motas de polvo ----------
  { const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = R(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); W.dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: U.uT, c: { value: v3() }, d: { value: v3(0, 0, -1) }, on: { value: 1 } }, vertexShader: 'uniform float t; uniform vec3 c,d; varying float a; void main(){ vec3 s=vec3(6.,3.4,6.); vec3 p=position*s+vec3(sin(t*.11+position.z*30.),sin(t*.17+position.x*40.)*.5-t*.03,cos(t*.13+position.y*30.))*.3; p=mod(p-c,s)-s*.5+c; vec3 r=p-c; float l=length(r); float k=dot(r/l,d); a=smoothstep(.86,.97,k)*smoothstep(.25,.8,l)/(1.+l*l*.35); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(4.,(3.+3.*position.x)/max(.3,-m.z)*2.2); }', fragmentShader: 'varying float a; uniform float on; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(.95,.88,.72)*a*on*.5*(1.-r*r),1.); if(r>1.)discard; }' })); W.dust.frustumCulled = false; W.root.add(W.dust); }
  progress(.75);
  // ---------- objetos ----------
  const og = await loadChar('objetos'), clone = n => { const s = og.scene.getObjectByName(n).clone(); s.traverse(q => { if (q.isMesh) { q.material = charMat(q.material.name || q.userData.mat || n); q.castShadow = q.receiveShadow = true; } }); return s; };
  const mk1 = {
    fuse() { const b = new Batch(); b.rot(0, 0, Math.PI / 2); b.lathe('loza', 0, -.05, 0, [[.001, 0], [.017, 0], [.017, .1], [.001, .1]], 12); for (const y of [-.062, .032]) b.lathe('laton', 0, y, 0, [[.001, 0], [.02, .002], [.02, .03], [.001, .032]], 12); b.pop(); const g = new THREE.Group(), m = b.build(wmat); m.position.y = .022; g.add(m); g.scale.setScalar(1.5); return g; },
    zapato() { const g = new THREE.Group(); g.add(clone('zapato')); g.rotation.y = .7; return g; },
    muneca() { const g = new THREE.Group(); for (const n of ['muneca', 'm_ropa', 'm_falda', 'm_pelo']) g.add(clone(n)); return g; },
    peonza() { const b = new Batch(); b.rot(0, 0, 1.12); b.tint = [.9, .3, .2]; b.lathe('madera', 0, 0, 0, [[.001, 0], [.006, .004], [.012, .02], [.042, .06], [.05, .078], [.046, .092], [.02, .1], [.01, .104], [.01, .13], [.001, .132]], 18); b.tint = [.95, .85, .5]; b.lathe('madera', 0, .058, 0, [[.0425, 0], [.0515, .018], [.0515, .021]], 18); b.pop(); const g = new THREE.Group(), m = b.build(wmat); m.position.set(.05, .045, 0); g.add(m); return g; },
    lazo() { const b = new Batch(); b.tint = [.62, .07, .05]; for (const s of [-1, 1]) { b.at(0, .03, 0, s * .1); b.tube('cinta', [[0, 0, 0], [s * .06, .028, .01], [s * .085, .004, .01], [s * .05, -.018, 0], [0, 0, 0]], [.012, .02, .022, .018, .012], 6); b.tube('cinta', [[0, 0, 0], [s * .035, -.02, .05], [s * .055, -.026, .11]], [.011, .013, .012], 5); b.pop(); } b.lathe('cinta', 0, .015, 0, [[.001, 0], [.02, .006], [.02, .024], [.001, .03]], 8); const g = new THREE.Group(); g.add(b.build(n => cache.cinta ||= lit(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .55 })))); g.scale.setScalar(1.25); return g; },
    bat() { const b = new Batch(); b.rot(0, 0, Math.PI / 2); for (const z of [-.017, .017]) { b.tint = [.55, .1, .07]; b.lathe('loza', 0, -.03, z, [[.001, 0], [.0155, 0], [.0155, .045], [.001, .045]], 10); b.tint = [1, 1, 1]; b.lathe('laton', 0, .015, z, [[.0155, 0], [.0155, .012], [.005, .013], [.005, .018], [.001, .018]], 10); } b.pop(); const g = new THREE.Group(), m = b.build(wmat); m.position.y = .017; g.add(m); g.scale.setScalar(1.5); return g; },
  };
  W.newItem = k => { const g = mk1[k](); g.traverse(o => { o.matrixAutoUpdate = true; if (o.isMesh) o.castShadow = true; }); return g; };
  const paper = new THREE.PlaneGeometry(.2, .27), pm = lit(new THREE.MeshStandardMaterial({ map: D.drawings.madre(), color: 0xbdb193, roughness: .95, side: THREE.DoubleSide }), { k: 'n' }); pm.map = null; pm.needsUpdate = true;
  for (const n of NOTES) { const m = new THREE.Mesh(paper, pm); m.position.set(...n.p); m.rotation.set(n.wall ? 0 : -Math.PI / 2, n.wall ? n.ry : 0, n.wall ? .05 : n.ry || .3); m.receiveShadow = true; W.root.add(m); W.notes.push({ ...n, m }); }
  // fusibles colocados en el cuadro
  W.panel = new THREE.Group(); for (let i = 0; i < 3; i++) { const f = W.newItem('fuse'); f.rotation.z = Math.PI / 2; f.position.set(-12.85 + i * .25, 1.62, 3.34); f.visible = false; W.panel.add(f); } W.root.add(W.panel);
  W.setSeed = S => { for (const o of [...W.items, ...W.bats]) W.root.remove(o); const K = ['fuse', 'fuse', 'fuse', 'zapato', 'muneca', 'peonza', 'lazo']; W.items = K.map((k, i) => { const g = W.newItem(k), s = M.SPOTS[S.sp[i]]; g.position.set(s.x, s.y, s.z); g.rotation.y += i * 1.3; g.userData.k = k; W.root.add(g); return g; }); W.bats = S.bt.map((b, i) => { const g = W.newItem('bat'), s = M.SPOTS[b]; g.position.set(s.x, s.y, s.z); g.rotation.y = i; W.root.add(g); return g; }); };
  /** objetos al pie del árbol durante el final */
  W.atTree = (i, g) => { const a = -2.2 + (i - 3) * .62; g.position.set(Math.sin(a) * 1.42, .17, Math.cos(a) * 1.42); g.rotation.set(0, a, 0); };
  // ---------- actualización ----------
  const box = rooms.map(r => r.r); W.lampOn = 0; W.pow = 0; let flick = 0, storm = 14, fl = 0;
  W.update = (dt, t, cam, S, low) => {
    U.uT.value = t; W.sky.position.copy(cam.position); W.dust.material.uniforms.c.value.copy(cam.position); cam.getWorldDirection(W.dust.material.uniforms.d.value);
    let mv = 0; for (let i = 0; i < W.doors.length; i++) { const d = W.doors[i], o = S ? S.dr >> i & 1 : 0; if (d.a != o) { const k = d.v * dt; d.a = o > d.a ? Math.min(o, d.a + k) : Math.max(o, d.a - k); mv = 1; } } if (mv) W.setLeaf();
    // lámparas: encienden con los fusibles y nunca se quedan quietas
    if (W.off > 0) W.off -= dt; const on = S && S.ph >= 2 && S.ph < 4 && !(W.off > 0) ? 1 : 0; W.pow += (on - W.pow) * Math.min(1, dt * (W.off > 0 ? 14 : 1.6)); if (flick > 0) flick -= dt; else if (Math.random() < dt * .16) flick = .15 + Math.random() * .7; const q = W.pow * (flick > 0 ? (Math.random() < .5 ? .25 : .8) : .92 + .08 * Math.sin(t * 7)); W.lampOn = q; U.uLamp.value.setRGB(2.0 * q, 1.16 * q, .54 * q); wmat('bombilla').color.setRGB(.010 + 3.2 * q, .009 + 2.0 * q, .007 + .9 * q);
    const c = .85 + .1 * Math.sin(t * 9.1) + .06 * Math.sin(t * 17.3 + 1) + .05 * Math.sin(t * 31); U.uCand.value.setRGB(1 * c, .5 * c, .19 * c); wmat('fuego').color.setRGB(2.2 * c, .7 * c, .15 * c);
    if ((storm -= dt) < 0) { storm = 16 + Math.random() * 30; fl = 1; W.onStorm && W.onStorm(); } fl = Math.max(0, fl - dt * 1.7); const F = fl > 0 ? (low ? fl * .35 : fl * (Math.sin(fl * 34) > -.3 ? 1 : .25)) : 0; U.uFlash.value = F; wmat('cristal').color.setRGB(.36 + F * 2.4, .44 + F * 2.7, .48 + F * 3);
    W.swing.rotation.x = Math.sin(t * 1.15) * (.13 + .05 * Math.sin(t * .21)); W.shafts.visible = true;
    // visibilidad por salas
    const x = cam.position.x, z = cam.position.z; for (const k in W.chunks) { const b = box[k]; if (!b) continue; const dx = Math.max(b[0] - x, 0, x - b[2]), dz = Math.max(b[1] - z, 0, z - b[3]); W.chunks[k].visible = dx * dx + dz * dz < 17 * 17; } const pd = Math.hypot(Math.max(0, Math.abs(x) - 8), Math.max(0, Math.abs(z) - 6)); W.rain.visible = pd < 9; W.sky.visible = pd < 14;
  };
  W.storm = () => { storm = 0; };
  progress(.8); return W;
}
export { BR, DH };
