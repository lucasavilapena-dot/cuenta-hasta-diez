// Constructor de geometría por lotes: todo el edificio se funde en pocas mallas por sala y material.
import * as THREE from 'three';
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const SCALE = { pared: 3.6, azulejo: 3.6, piedra: 3.6, hidraulica: 1.6, tablas: 2, cemento: 3.4, techo: 4, patio: 3.2, madera: 1.1, hierro: .9, colchon: 1.1, corteza: 1.4, oxido: 1.4, tela: 1.2, puerta: 1, plano: 1 };
export class Batch {
  constructor() { this.b = {}; this.m = new THREE.Matrix4(); this.st = []; this.chunk = 0; this.tint = [1, 1, 1]; }
  at(x, y, z, ry = 0, s = 1) { this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), v3(s, s, s))); return this; }
  rot(x, y, z) { this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z))); return this; }
  pop(n = 1) { while (n--) this.m = this.st.pop(); return this; }
  g(mat) { return this.b[this.chunk + '|' + mat] ||= { p: [], n: [], u: [], c: [], i: [] }; }
  v(g, p, n, u, w, k = 1) { const a = p.clone().applyMatrix4(this.m), e = this.m.elements, q = v3(e[0] * n.x + e[4] * n.y + e[8] * n.z, e[1] * n.x + e[5] * n.y + e[9] * n.z, e[2] * n.x + e[6] * n.y + e[10] * n.z).normalize(); g.p.push(a.x, a.y, a.z); g.n.push(q.x, q.y, q.z); g.u.push(u, w); g.c.push(this.tint[0] * k, this.tint[1] * k, this.tint[2] * k); return g.p.length / 3 - 1; }
  quad(mat, a, b, c, d, uv, n, k) { const g = this.g(mat); n ||= v3().subVectors(b, a).cross(v3().subVectors(d, a)).normalize(); const i = [a, b, c, d].map((p, j) => this.v(g, p, n, uv[j][0], uv[j][1], k ? k[j] : 1)); g.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); }
  /** caja con cantos biselados; el bisel recoge la luz de la linterna */
  box(mat, x, y, z, w, h, d, o = {}) {
    const b = Math.min(o.b ?? .008, w / 3, h / 3, d / 3), s = o.uv || SCALE[mat] || 1, H = [w / 2, h / 2, d / 2], g = this.g(mat), ox = o.ox ?? (x * 1.7 + z * .9) % 1, C = [x, y, z], sh = o.sh ?? 1;
    const P = (sx, sy, sz, ax) => { const q = [sx, sy, sz].map((t, i) => t * (H[i] - (i == ax ? 0 : b))); return v3(q[0], q[1], q[2]); };
    const face = (ax, sg) => { const [u, v] = ax == 0 ? [2, 1] : ax == 1 ? [0, 2] : [0, 1]; const n = [0, 0, 0]; n[ax] = sg; const N = v3(...n), cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; if ((ax == 0 ? -sg : ax == 1 ? -sg : sg) < 0) cs.reverse(); const id = cs.map(([a, c]) => { const e = [0, 0, 0]; e[ax] = sg; e[u] = a; e[v] = c; const p = P(e[0], e[1], e[2], ax); const uu = o.fit ? [(a + 1) / 2, (c + 1) / 2] : o.spin ? [p.getComponent(v) / s + ox, p.getComponent(u) / s] : [p.getComponent(u) / s + ox, p.getComponent(v) / s + ox * .37]; const yy = (p.y + H[1]) / h; p.add(v3(...C)); return this.v(g, p, N, uu[0], uu[1], sh < 1 ? sh + (1 - sh) * yy : 1); }); g.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); };
    for (const ax of [0, 1, 2]) for (const sg of [-1, 1]) if (!(o.skip && o.skip.includes((sg < 0 ? '-' : '+') + 'xyz'[ax]))) face(ax, sg);
    if (b < .002 || o.flat) return this;
    for (const [a, c] of [[0, 1], [1, 2], [0, 2]]) for (const sa of [-1, 1]) for (const sc of [-1, 1]) { const f = 3 - a - c, n = [0, 0, 0]; n[a] = sa * .707; n[c] = sc * .707; const N = v3(...n), q = []; for (const t of [-1, 1]) { const e = [0, 0, 0]; e[a] = sa; e[c] = sc; e[f] = t; q.push(P(e[0], e[1], e[2], a), P(e[0], e[1], e[2], c)); } q.forEach(p => p.add(v3(...C))); const id = q.map((p, i) => this.v(g, p, N, i * .1, p.getComponent(f) / s, 1.12)); const cr = v3().subVectors(q[1], q[0]).cross(v3().subVectors(q[2], q[0])).dot(N) > 0; cr ? g.i.push(id[0], id[1], id[3], id[0], id[3], id[2]) : g.i.push(id[0], id[3], id[1], id[0], id[2], id[3]); }
    return this;
  }
  /** superficie de revolución: prof = [[r,y],...] */
  lathe(mat, x, y, z, prof, seg = 12, o = {}) {
    const g = this.g(mat), s = o.uv || SCALE[mat] || 1, rows = []; let L = 0;
    for (let j = 0; j < prof.length; j++) { const [r, h] = prof[j], a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)]; if (j) L += Math.hypot(r - prof[j - 1][0], h - prof[j - 1][1]); const nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1, row = []; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2; row.push(this.v(g, v3(x + Math.sin(t) * r, y + h, z + Math.cos(t) * r), v3(Math.sin(t) * nx / l, ny / l, Math.cos(t) * nx / l), i / seg * Math.max(.2, o.ur ?? Math.max(...prof.map(q => q[0])) * 6.28) / s, L / s)); } rows.push(row); }
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < seg; i++) { const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i]; g.i.push(a, b, c, a, c, d); } return this;
  }
  cyl(mat, x, y, z, r, h, seg = 12, o = {}) { const c = o.r1 ?? r; return this.lathe(mat, x, y, z, [[.0001, 0], [r, 0], [r, .0001], [c, h - .0001], [c, h], [.0001, h]], seg, o); }
  /** barra entre dos puntos */
  rod(mat, a, b, r, seg = 6, r1 = r) { a = v3(...a); b = v3(...b); const d = v3().subVectors(b, a), l = d.length(); this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.divideScalar(l)), v3(1, 1, 1))); this.lathe(mat, 0, 0, 0, [[r, 0], [r1, l]], seg); return this.pop(); }
  tube(mat, pts, r, seg = 6) { for (let i = 0; i + 1 < pts.length; i++) this.rod(mat, pts[i], pts[i + 1], Array.isArray(r) ? r[i] : r, seg, Array.isArray(r) ? r[i + 1] : r); return this; }
  /** plano ondulado (telas) */
  cloth(mat, x, y, z, w, h, o = {}) { const g = this.g(mat), nx = o.nx || 14, ny = o.ny || 8, f = o.f || ((u, v) => Math.sin(u * 19) * .03 * (1 - v)), id = []; const P = (i, j) => { const u = i / nx, v = j / ny; return v3(x + (u - .5) * w, y - h * (1 - v), z + f(u, v)); }; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const p = P(i, j), a = P(i + .5, j).sub(P(i - .5, j)), b = P(i, j + .5).sub(P(i, j - .5)); id.push(this.v(g, p, a.cross(b).normalize(), i / nx * w / 1.2, j / ny * h / 1.2)); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; g.i.push(id[a], id[a + 1], id[a + nx + 2], id[a], id[a + nx + 2], id[a + nx + 1]); } return this; }
  build(mats, onMesh) {
    const G = new THREE.Group(); G.chunks = {};
    for (const k in this.b) { const [c, m] = k.split('|'), g = this.b[k]; if (!g.i.length) continue; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); q.setIndex(g.i); q.computeBoundingSphere(); const o = new THREE.Mesh(q, mats(m)); o.castShadow = !/hidraulica|tablas|cemento|patio|techo|calco/.test(m); o.receiveShadow = true; o.matrixAutoUpdate = false; onMesh && onMesh(o, m); (G.chunks[c] ||= new THREE.Group()).add(o); }
    for (const c in G.chunks) G.add(G.chunks[c]); return G;
  }
}
export { v3 };
