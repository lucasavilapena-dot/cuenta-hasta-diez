// Plano del Hogar de Santa Olvido. Lógica pura: sin gráficos, se puede probar en Node.
export const ROOMS = [
  { id: 'patio', n: 'Patio del árbol', r: [-8, -6, 8, 6], h: 99, floor: 'patio', wall: 'piedra', step: 'wet' },
  { id: 'galN', n: 'Galería norte', r: [-11, -9, 11, -6], h: 3.6, floor: 'hidraulica', wall: 'pared', step: 'tile', gal: 1 },
  { id: 'galS', n: 'Galería sur', r: [-11, 6, 11, 9], h: 3.6, floor: 'hidraulica', wall: 'pared', step: 'tile', gal: 1 },
  { id: 'galO', n: 'Galería oeste', r: [-11, -6, -8, 6], h: 3.6, floor: 'hidraulica', wall: 'pared', step: 'tile', gal: 1 },
  { id: 'galE', n: 'Galería este', r: [8, -6, 11, 6], h: 3.6, floor: 'hidraulica', wall: 'pared', step: 'tile', gal: 1 },
  { id: 'aula', n: 'Aula', r: [-11, -19, -2, -9], h: 3.6, floor: 'tablas', wall: 'pared', step: 'wood' },
  { id: 'capilla', n: 'Capilla', r: [-2, -23, 9, -9], h: 6.4, floor: 'hidraulica', wall: 'piedra', step: 'tile' },
  { id: 'sacristia', n: 'Sacristía', r: [9, -19, 15, -9], h: 3.6, floor: 'tablas', wall: 'pared', step: 'wood' },
  { id: 'despacho', n: 'Despacho de la Madre', r: [15, -19, 21, -9], h: 3.6, floor: 'tablas', wall: 'pared', step: 'wood' },
  { id: 'enfermeria', n: 'Enfermería', r: [-21, -19, -11, -9], h: 3.6, floor: 'cemento', wall: 'azulejo', step: 'tile' },
  { id: 'banos', n: 'Baños', r: [-21, -9, -11, -3], h: 3.6, floor: 'cemento', wall: 'azulejo', step: 'wet' },
  { id: 'lavanderia', n: 'Lavandería', r: [-21, -3, -11, 3], h: 3.6, floor: 'cemento', wall: 'azulejo', step: 'tile' },
  { id: 'calderas', n: 'Cuarto de calderas', r: [-21, 3, -11, 9], h: 3.6, floor: 'cemento', wall: 'piedra', step: 'tile' },
  { id: 'dninos', n: 'Dormitorio de los niños', r: [-21, 9, -8, 19], h: 3.6, floor: 'tablas', wall: 'pared', step: 'wood' },
  { id: 'oscuro', n: 'El cuarto oscuro', r: [-8, 9, -4, 13], h: 3.6, floor: 'cemento', wall: 'piedra', step: 'tile' },
  { id: 'archivo', n: 'Archivo', r: [-8, 13, -4, 19], h: 3.6, floor: 'tablas', wall: 'pared', step: 'wood' },
  { id: 'vestibulo', n: 'Vestíbulo', r: [-4, 9, 4, 19], h: 3.6, floor: 'hidraulica', wall: 'pared', step: 'tile' },
  { id: 'dninas', n: 'Dormitorio de las niñas', r: [4, 9, 21, 19], h: 3.6, floor: 'tablas', wall: 'pared', step: 'wood' },
  { id: 'comedor', n: 'Comedor', r: [11, -1, 21, 9], h: 3.6, floor: 'hidraulica', wall: 'pared', step: 'tile' },
  { id: 'cocina', n: 'Cocina', r: [11, -9, 21, -1], h: 3.6, floor: 'cemento', wall: 'azulejo', step: 'tile' },
];
export const RI = Object.fromEntries(ROOMS.map((r, i) => [r.id, i]));
// eje 'h': pared a lo largo de x (z constante). 'v': a lo largo de z. w = ancho del hueco.
export const DOORS = [
  ['h', -6.5, -9, 1.1], ['h', 3.5, -9, 1.8], ['v', -11, -14, 1.1], ['v', -2, -17, 1.1], ['h', -16, -9, 1.1], ['v', -11, -5, 1.1], ['h', -16, -3, 1.1], ['v', -11, 0, 1.1],
  ['h', -16, 3, 1.1], ['v', -11, 6, 1.1], ['h', -17, 9, 1.1], ['h', -9.5, 9, 1.1], ['v', -8, 16, 1.1], ['v', -4, 16, 1.1], ['h', -6, 9, 1.1], ['h', 0, 9, 1.8],
  ['v', 4, 14, 1.1], ['h', 7.5, 9, 1.1], ['h', 16, 9, 1.1], ['v', 11, 4, 1.8], ['h', 16, -1, 1.1], ['v', 11, -5, 1.1], ['h', 18, -9, 1.1], ['h', 13, -9, 1.1], ['v', 15, -14, 1.1], ['v', 9, -14, 1.1],
].map(([ax, x, z, w], i) => ({ i, ax, x, z, w }));
export const JAIL_DOOR = 14, EXIT = { x: 0, z: 19 };
export const ARCHES = [{ ax: 'h', x: 0, z: 6, w: 2 }, { ax: 'h', x: 0, z: -6, w: 2 }]; // huecos sin puerta al patio
const T = .24;
export const WALL_T = T;
export function roomAt(x, z) { for (let i = 0; i < ROOMS.length; i++) { const r = ROOMS[i].r; if (x >= r[0] && x < r[2] && z >= r[1] && z < r[3]) return i; } return -1; }

// ---------- paredes ----------
export const WALLS = []; // {ax,c,a,b,t:'wall'|'win'|'arc'|'door'|'open', ra, rb} ra: lado negativo, rb: positivo
(function () {
  for (const ax of ['h', 'v']) {
    const L = {};
    for (const R of ROOMS) { const [x0, z0, x1, z1] = R.r; for (const [c, a, b] of ax == 'h' ? [[z0, x0, x1], [z1, x0, x1]] : [[x0, z0, z1], [x1, z0, z1]]) (L[c] ||= new Set([])).add(a).add(b); }
    for (const c0 in L) {
      const c = +c0, cuts = [...L[c0]]; for (const R of ROOMS) { const k = ax == 'h' ? [R.r[0], R.r[2]] : [R.r[1], R.r[3]]; cuts.push(...k); }
      const P = [...new Set(cuts)].sort((a, b) => a - b);
      for (let i = 0; i + 1 < P.length; i++) {
        const m = (P[i] + P[i + 1]) / 2, ra = ax == 'h' ? roomAt(m, c - .1) : roomAt(c - .1, m), rb = ax == 'h' ? roomAt(m, c + .1) : roomAt(c + .1, m);
        if (ra == rb || (ra >= 0 && rb >= 0 && ROOMS[ra].gal && ROOMS[rb].gal)) continue;
        const ho = []; // huecos
        for (const d of DOORS) if (d.ax == ax && (ax == 'h' ? d.z : d.x) == c) { const q = ax == 'h' ? d.x : d.z; if (q > P[i] && q < P[i + 1]) ho.push([q - d.w / 2, q + d.w / 2, 'door', d.i]); }
        for (const d of ARCHES) if (d.ax == ax && d.z == c && d.x > P[i] && d.x < P[i + 1]) ho.push([d.x - d.w / 2, d.x + d.w / 2, 'open']);
        const patio = ra == 0 || rb == 0, ext = ra < 0 || rb < 0;
        if (patio) { const n = Math.floor((P[i + 1] - P[i]) / 2.4), s = (P[i + 1] - P[i]) / n; for (let k = 0; k < n; k++) { const q = P[i] + s * (k + .5); if (!ho.some(h => q + .85 > h[0] - .3 && q - .85 < h[1] + .3)) ho.push([q - .8, q + .8, 'arc']); } }
        else if (ext) { const id = ROOMS[ra < 0 ? rb : ra].id; if (!['oscuro', 'archivo', 'calderas'].includes(id)) { const n = Math.floor((P[i + 1] - P[i]) / 3.1), s = (P[i + 1] - P[i]) / n; for (let k = 0; k < n; k++) { const q = P[i] + s * (k + .5); if (!(c == EXIT.z && Math.abs(q) < 1.6) && !(id == 'capilla' && ax == 'h')) ho.push([q - .55, q + .55, 'win']); } } }
        ho.sort((a, b) => a[0] - b[0]); let p = P[i];
        for (const h of ho) { if (h[0] > p) WALLS.push({ ax, c, a: p, b: h[0], t: 'wall', ra, rb }); WALLS.push({ ax, c, a: h[0], b: h[1], t: h[2], d: h[3], ra, rb }); p = h[1]; }
        if (p < P[i + 1]) WALLS.push({ ax, c, a: p, b: P[i + 1], t: 'wall', ra, rb });
      }
    }
  }
})();

// ---------- mobiliario ----------  r: cuartos de vuelta; 0 mira a +z, 1 a +x, 2 a -z, 3 a -x
export const DIM = {
  cama: [.95, 2, .6], camae: [.95, 2, .8], armario: [1.3, .64, 2.15], taquilla: [.9, .6, 2], confes: [1.7, 1.1, 2.4], mesilla: [.46, .42, .62], pupitre: [.66, .9, .78], silla: [.42, .42, .9],
  banco: [1.7, .42, .46], banca: [3.3, .72, .95], altar: [2.6, 1, 1.05], mesaL: [4.6, .95, .78], bancoL: [4.4, .32, .45], mesa: [1.7, .85, .78], mesaC: [2.8, 1.2, .86], fogon: [1.9, .8, .92], pila: [1.6, .65, .9],
  alacena: [1.5, .5, 2.1], estante: [3, .45, 2.3], archivador: [.5, .6, 1.35], mostrador: [2.4, .7, 1.1], caldera: [2.2, 2.2, 2.9], cuadro: [1, .25, 1.9], banera: [.8, 1.75, .6], lavabo: [2.6, .5, .9], retrete: [1.1, 1.5, 2.1],
  piano: [1.5, .7, 1.25], pizarra: [3.4, .1, 2.2], biombo: [1.6, .12, 1.8], silla_r: [.65, .95, 1], santo: [.7, .7, 2.5], arcon: [1.2, .6, .6], carro: [1, .65, .8], pozo: [1.7, 1.7, .9], bancop: [1.7, .5, .45], radiador: [1.3, .2, .8], triciclo: [.5, .7, .6], maletas: [1.2, .7, .8], reclin: [.6, .7, .9], perchero: [.5, .5, 1.8], casita: [.9, .5, .95], cesto: [.6, .6, .65],
};
const TALL = new Set(['armario', 'taquilla', 'confes', 'alacena', 'estante', 'caldera', 'cuadro', 'retrete', 'biombo', 'santo']);
const HIDE = new Set(['armario', 'taquilla', 'confes', 'retrete', 'cama']);
const F = [];
const f = (t, x, z, r = 0, o = {}) => F.push({ t, x, z, r, ...o });
// dormitorio de los niños
for (const x of [-20.2, -18.2, -16.2, -14.2, -12.2, -10.2]) f('cama', x, 17.85, 2, { hide: x == -18.2 || x == -12.2 });
for (const x of [-19.8, -14.6, -12.6]) f('cama', x, 10.2, 0, { hide: x == -14.6 });
for (const x of [-19.2, -15.2, -11.2]) f('mesilla', x, 18.62, 2); f('mesilla', -13.6, 9.4, 0); f('armario', -20.55, 14, 1); f('armario', -8.48, 13.1, 3); f('triciclo', -15.5, 14.2, 1);
// dormitorio de las niñas
for (const x of [6, 8, 10, 12, 14, 16, 18, 20]) f('cama', x, 17.85, 2, { hide: x == 8 || x == 16 });
for (const x of [10, 12, 14, 18.4, 20.2]) f('cama', x, 10.2, 0, { hide: x == 12 });
for (const x of [7, 11, 15, 19]) f('mesilla', x, 18.62, 2); f('mesilla', 13, 9.4, 0); f('armario', 20.55, 14, 3); f('armario', 4.48, 11, 1); f('casita', 9.5, 14.4, 0); f('silla', 18, 14.2, 3);
// vestíbulo
f('mostrador', 2.4, 12.2, 3); f('banco', -3.6, 12.2, 1); f('maletas', -2.9, 18.2, 2); f('santo', 3.35, 18.3, 3, { s: 'abre' }); f('perchero', 3.5, 9.7, 0); f('silla', 3.4, 12.2, 3);
// archivo
f('estante', -6, 13.4, 0); f('estante', -6.1, 18.6, 2); f('archivador', -4.5, 14, 3); f('archivador', -4.5, 14.6, 3); f('archivador', -7.55, 17.5, 1);
// calderas
f('caldera', -19.4, 5.6, 1); f('cuadro', -12.6, 3.26, 0); f('taquilla', -11.55, 8.2, 3); f('taquilla', -14, 8.55, 2); f('arcon', -20.4, 8.4, 1); f('estante', -20.6, 3.6, 0, { w: 1.6 });
// lavandería
f('pila', -20.6, -1.6, 1); f('pila', -20.6, .4, 1); f('cesto', -20.4, 2.4, 0); f('carro', -13, -2.3, 0); f('armario', -11.6, -2.0, 3); f('mesa', -18.2, 2.4, 2); f('cesto', -13, 2.4, 0);
// baños
for (const x of [-20.4, -19, -17.6]) f('banera', x, -7.9, 0); f('retrete', -13.9, -8.15, 0); f('retrete', -12.75, -8.15, 0); f('retrete', -11.65, -8.15, 0, { w: 1 }); f('lavabo', -19.3, -3.35, 2);
// enfermería
for (const z of [-17.8, -15.2, -12.6]) f('camae', -19.9, z, 1); f('biombo', -19.6, -16.5, 0); f('biombo', -19.6, -13.9, 0); f('mesa', -13.2, -18.2, 0); f('silla', -13.2, -17.3, 2); f('alacena', -16, -18.68, 0); f('taquilla', -11.55, -10.2, 3); f('silla_r', -15.2, -12.2, 1); f('carro', -17.2, -14.4, 0); f('taquilla', -20.62, -10.2, 1);
// aula
for (const x of [-9.4, -7.6, -5.8, -4]) for (const z of [-15.4, -13.7, -12]) f('pupitre', x, z, 2); f('mesa', -5, -17.6, 0); f('pizarra', -6.6, -18.85, 0); f('piano', -10.4, -17.4, 1); f('armario', -2.5, -10.2, 3); f('estante', -9.6, -9.38, 2, { w: 2 });
// capilla
for (const z of [-11.8, -13.3, -14.8, -16.3, -17.8]) { f('banca', .55, z, 2); f('banca', 6.2, z, 2, { w: 3 }); }
f('altar', 3.5, -21.4, 0); f('confes', 8.35, -10.6, 3); f('confes', -1.38, -10.6, 1); f('santo', -1.45, -20.5, 1, { s: 'reza' }); f('santo', 8.4, -20.5, 3, { s: 'cubre' }); f('santo', -1.45, -13.6, 1, { s: 'abre' }); f('reclin', 3.5, -19.4, 2);
// sacristía
f('armario', 9.5, -17.6, 1); f('armario', 9.5, -10.4, 1); f('mesa', 12, -18.4, 0); f('arcon', 14.4, -11, 3); f('santo', 14.4, -18.4, 3, { s: 'reza' }); f('perchero', 11.2, -9.6, 0);
// despacho
f('mesa', 18.2, -16.4, 0, { w: 1.9 }); f('silla', 18.2, -17.3, 0); f('estante', 18, -18.68, 0); f('archivador', 20.65, -16, 3); f('archivador', 20.65, -15.4, 3); f('armario', 20.62, -11.2, 3); f('silla', 17.4, -15, 2); f('reclin', 15.6, -17.6, 1);
// cocina
f('mesaC', 16, -5, 0); f('fogon', 20.5, -3.4, 3); f('fogon', 20.5, -5.6, 3); f('pila', 20.55, -7.8, 3); f('alacena', 11.45, -7.6, 1); f('armario', 11.5, -2.2, 1); f('alacena', 13.6, -1.42, 2); f('cesto', 15, -8.4, 0);
// comedor
for (const z of [1.2, 4.4, 7.2]) { f('mesaL', 17.4, z, 0); if (z != 7.2) f('bancoL', 17.4, z + .85, 0); f('bancoL', 17.4, z - .85, 0); } f('armario', 11.5, .2, 1); f('radiador', 20.8, 3, 3); f('santo', 11.7, 8.3, 1, { s: 'cubre' });
// galería
f('banco', -4, 8.55, 2); f('banco', 5, 6.42, 0); f('santo', 10.4, 8.3, 3, { s: 'reza' }); f('santo', -10.4, -8.3, 1, { s: 'cubre' }); f('radiador', -3, -8.78, 0); f('armario', 10.5, -1.6, 3); f('armario', -10.5, 3, 1); f('silla_r', -8.7, -2.4, 0); f('maletas', 10.3, -7.7, 3); f('santo', 6.2, -8.4, 0, { s: 'abre' }); f('banco', -9.2, -8.6, 0);
// patio
f('pozo', -5.4, 3.6, 0); f('bancop', 5, -4.6, 0); f('bancop', -4.6, -4.8, 0); f('bancop', 5.6, 4.2, 3);
F.forEach((o, i) => { o.i = i; const d = DIM[o.t]; const w = o.w || d[0], dd = d[1]; o.wd = w; o.dp = dd; o.ht = d[2]; const q = o.r % 2; o.hx = (q ? dd : w) / 2; o.hz = (q ? w : dd) / 2; o.tall = TALL.has(o.t); });
export const FURN = F;
export const TREE = { x: 0, z: 0, r: .62 };
export const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const HIDES = F.filter(o => HIDE.has(o.t) && (o.t != 'cama' || o.hide)).map((o, i) => { const [dx, dz] = DIRS[o.r], bed = o.t == 'cama'; const e = o.dp / 2 + .5; o.hid = i; return { i, f: o.i, bed, x: o.x + dx * (bed ? .35 : .02), z: o.z + dz * (bed ? .35 : .02), y: bed ? .27 : 1.5, yaw: Math.atan2(-dx, -dz), ex: o.x + dx * e, ez: o.z + dz * e, room: roomAt(o.x, o.z) }; });

// Sitios donde pueden aparecer objetos [x, y, z]
export const SPOTS = [
  [-19.2, .63, 18.6], [-13.6, .63, 9.4], [-15.6, .02, 12.6], [10, .58, 17.3], [18, .58, 17.3], [9.5, .02, 13.6], [2.4, 1.11, 12.6], [-2.9, .82, 18.2], [-4.5, 1.37, 14.3], [-6, .02, 17.9], [-20.4, .62, 8.4], [-18.2, .8, 2.4], [-20.6, .92, -.6],
  [-19, .02, -6.6], [-18.6, .92, -3.4], [-13.2, .8, -18.2], [-17.2, .82, -14.4], [-15.2, .5, -12.2], [-5, .8, -17.6], [-7.6, .8, -12], [-10.4, 1.27, -17.4], [4.4, 1.07, -21.4], [.6, .47, -14.8], [6.2, .47, -11.8], [12, .8, -18.4], [14.4, .62, -11], [17.6, .8, -16.4], [18.6, 1.32, -18.6], [16.6, .88, -5], [20.5, .94, -4.4], [13.6, .95, -1.5], [16, .8, 1.2], [18.6, .8, 7.2], [5, .02, -3.9], [-5.4, .92, 3.6], [-4, .48, 8.5], [10.3, .84, -7.7],
].map((p, i) => ({ i, x: p[0], y: p[1], z: p[2], room: roomAt(p[0], p[2]) }));
export const PANEL = { x: -12.6, y: 1.3, z: 3.55 };
export const SPAWNS = [[-1, 15.2], [1, 15.2], [-.4, 16.6], [1.5, 16.8]];
export const JAIL = [[-7, 11.8], [-5, 11.8], [-7, 10.6], [-5, 10.6]];

// ---------- colisión, visión y navegación ----------
export const SOLIDS = [];
for (const w of WALLS) { if (w.t == 'door' || w.t == 'open') continue; const s = w.ax == 'h' ? [w.a - .0, w.c - T / 2, w.b + .0, w.c + T / 2] : [w.c - T / 2, w.a, w.c + T / 2, w.b]; SOLIDS.push({ x0: s[0], z0: s[1], x1: s[2], z1: s[3], see: w.t == 'arc' }); }
export const PILARES = [[-8, -6], [8, -6], [-8, 6], [8, 6]], PILAR = .42; // esquinas del patio
for (const [x, z] of PILARES) SOLIDS.push({ x0: x - PILAR / 2, z0: z - PILAR / 2, x1: x + PILAR / 2, z1: z + PILAR / 2, see: false });
SOLIDS.push({ x0: EXIT.x - 1, x1: EXIT.x + 1, z0: 18.9, z1: 19.2 });
for (const o of F) if (o.t != 'pizarra') SOLIDS.push({ x0: o.x - o.hx, z0: o.z - o.hz, x1: o.x + o.hx, z1: o.z + o.hz, see: !o.tall, furn: o.i });
SOLIDS.push({ x0: -TREE.r, x1: TREE.r, z0: -TREE.r, z1: TREE.r, tree: 1 });
const GX = -22, GZ = -24, CS = 4, GW = 11, GH = 11; // rejilla gruesa para buscar sólidos
const HASH = Array.from({ length: GW * GH }, () => []);
for (const s of SOLIDS) for (let i = Math.floor((s.x0 - .6 - GX) / CS); i <= Math.floor((s.x1 + .6 - GX) / CS); i++) for (let j = Math.floor((s.z0 - .6 - GZ) / CS); j <= Math.floor((s.z1 + .6 - GZ) / CS); j++) if (i >= 0 && j >= 0 && i < GW && j < GH) HASH[j * GW + i].push(s);
const near = (x, z) => HASH[Math.min(GH - 1, Math.max(0, Math.floor((z - GZ) / CS))) * GW + Math.min(GW - 1, Math.max(0, Math.floor((x - GX) / CS)))];
export const doorBox = d => d.ax == 'h' ? [d.x - d.w / 2, d.z - .06, d.x + d.w / 2, d.z + .06] : [d.x - .06, d.z - d.w / 2, d.x + .06, d.z + d.w / 2];
/** Empuja un círculo fuera de los sólidos. doors: máscara de puertas abiertas. */
export function collide(p, r, doors, skip = -1) {
  for (let k = 0; k < 3; k++) {
    const t = (x0, z0, x1, z1) => {
      const cx = Math.max(x0, Math.min(p.x, x1)), cz = Math.max(z0, Math.min(p.z, z1)); let dx = p.x - cx, dz = p.z - cz; const d = dx * dx + dz * dz;
      if (d >= r * r) return;
      if (d > 1e-9) { const q = Math.sqrt(d); p.x = cx + dx / q * r; p.z = cz + dz / q * r; }
      else { const a = [p.x - x0 + r, x1 - p.x + r, p.z - z0 + r, z1 - p.z + r], m = a.indexOf(Math.min(...a)); if (m == 0) p.x = x0 - r; else if (m == 1) p.x = x1 + r; else if (m == 2) p.z = z0 - r; else p.z = z1 + r; }
    };
    for (const s of near(p.x, p.z)) if (s.furn === undefined || s.furn != skip) t(s.x0, s.z0, s.x1, s.z1);
    for (const d of DOORS) if (!(doors >> d.i & 1) && Math.abs(d.x - p.x) < 1.6 && Math.abs(d.z - p.z) < 1.6) t(...doorBox(d));
  }
  return p;
}
function segBox(ax, az, bx, bz, x0, z0, x1, z1) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
  for (const [p, d, a, b] of [[ax, dx, x0, x1], [az, dz, z0, z1]]) {
    if (Math.abs(d) < 1e-9) { if (p < a || p > b) return -1; continue; }
    let u = (a - p) / d, v = (b - p) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return -1;
  } return t0;
}
/** Fracción libre del segmento (1 = visión limpia). */
export function ray(ax, az, bx, bz, doors, all = false) {
  let m = 1; for (const s of SOLIDS) { if (s.see && !all) continue; const t = segBox(ax, az, bx, bz, s.x0, s.z0, s.x1, s.z1); if (t >= 0 && t < m) m = t; }
  for (const d of DOORS) if (!(doors >> d.i & 1)) { const t = segBox(ax, az, bx, bz, ...doorBox(d)); if (t >= 0 && t < m) m = t; } return m;
}
export const los = (ax, az, bx, bz, doors) => ray(ax, az, bx, bz, doors) >= 1;
const C = .4, NX = 106, NZ = 106, OX = -21.2, OZ = -23.2;
export const NAV = new Uint8Array(NX * NZ);
(function () {
  const R = .34; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = OX + i * C, z = OZ + j * C; if (roomAt(x, z) < 0) continue; let ok = 1; for (const s of near(x, z)) { const cx = Math.max(s.x0, Math.min(x, s.x1)), cz = Math.max(s.z0, Math.min(z, s.z1)); if ((x - cx) ** 2 + (z - cz) ** 2 < R * R) { ok = 0; break; } } NAV[j * NX + i] = ok; }
})();
export function cell(x, z) { // celda libre más cercana
  let i = Math.round((x - OX) / C), j = Math.round((z - OZ) / C); let b = -1, bd = 1e9;
  for (let r = 0; r < 7; r++) { for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) != r) continue; const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= NX || c >= NZ || !NAV[c * NX + a]) continue; const d = (OX + a * C - x) ** 2 + (OZ + c * C - z) ** 2; if (d < bd) { bd = d; b = c * NX + a; } } if (b >= 0) return b; } return b;
}
const gS = new Float32Array(NX * NZ), fr = new Int32Array(NX * NZ), st = new Int32Array(NX * NZ); let stamp = 0;
const heap = []; const hp = (k, v) => { let i = heap.length; heap.push([k, v]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break;[heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
const hpop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break;[heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
/** A* sobre la rejilla. Devuelve puntos [x,z] ya suavizados, o null. */
export function path(ax, az, bx, bz) {
  const s = cell(ax, az), g = cell(bx, bz); if (s < 0 || g < 0) return null; stamp++; heap.length = 0; const gi = g % NX, gj = g / NX | 0; const H = c => { const dx = Math.abs(c % NX - gi), dz = Math.abs((c / NX | 0) - gj); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
  gS[s] = 0; st[s] = stamp; fr[s] = -1; hp(H(s), s); let n = 0;
  while (heap.length && n++ < 20000) {
    const [k, c] = hpop(); if (c == g) break; if (k - H(c) > gS[c] + .01) continue; const ci = c % NX, cj = c / NX | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const a = ci + di, b = cj + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const q = b * NX + a; if (!NAV[q] || (di && dj && (!NAV[cj * NX + a] || !NAV[b * NX + ci]))) continue; const w = gS[c] + (di && dj ? 1.414 : 1); if (st[q] != stamp || w < gS[q] - 1e-4) { st[q] = stamp; gS[q] = w; fr[q] = c; hp(w + H(q), q); } }
  }
  if (st[g] != stamp) return null; const o = []; for (let c = g; c >= 0; c = fr[c]) o.push([OX + (c % NX) * C, OZ + (c / NX | 0) * C]); o.reverse();
  const free = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.ceil(L / .2); for (let i = 1; i < m; i++) { const x = p[0] + (q[0] - p[0]) * i / m, z = p[1] + (q[1] - p[1]) * i / m; if (!NAV[Math.round((z - OZ) / C) * NX + Math.round((x - OX) / C)]) return false; } return true; };
  const r = [o[0]]; let i = 0; while (i < o.length - 1) { let j = Math.min(o.length - 1, i + 14); while (j > i + 1 && !free(o[i], o[j])) j--; r.push(o[j]); i = j; } r.len = gS[g] * C; return r;
}
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
