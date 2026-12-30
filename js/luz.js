// Luz precalculada en planta: un mapa visto desde arriba guarda resplandor de luna, lámparas, velas y oclusión.
// Todos los materiales (también los personajes) lo consultan, así cada sala tiene luz propia con un coste mínimo.
import * as THREE from 'three';
import * as M from './map.js';

export const MOON = new THREE.Vector3(.52, -.64, -.46).normalize();
const X0 = -23, Z0 = -24.5, SZ = 46;
const H_PATIO = 7.6;
export const LAMPS = [
  [-6.5, -14], [3.5, -13], [3.5, -19], [12, -14], [18, -14], [-16, -14.5], [-16, -6], [-16, 0], [-16, 6], [-17, 14], [-11.5, 14], [-6, 11], [-6, 16], [0, 14], [8.5, 14], [16.5, 14], [16.5, 4], [16, -5],
  [-8, -7.5], [0, -7.5], [8, -7.5], [-9.5, 0], [9.5, 0], [-8, 7.5], [0, 7.5], [8, 7.5],
];
export const CANDLES = [[2.45, 1.45, -21.4], [2.7, 1.42, -21.4], [4.3, 1.44, -21.4], [4.55, 1.46, -21.4], [-1.05, .72, -20.2], [8, .72, -20.8], [-1.05, .72, -13.3], [10.05, .72, 8.1], [-10.05, .72, -8.1], [6, .72, -8.05], [12.05, .72, 8.1], [14.05, .72, -18.1], [3, .72, 18.05], [12.5, .8, -18.2]];

export const U = {
  uLM: { value: null }, uPM: { value: null }, uMoon: { value: new THREE.Color(.42, .56, .70) }, uLamp: { value: new THREE.Color(0, 0, 0) }, uCand: { value: new THREE.Color(1, .52, .2) },
  uAmb: { value: new THREE.Color(.042, .050, .052) }, uDark: { value: new THREE.Vector4(0, 0, 0, 0) }, uFlash: { value: 0 }, uT: { value: 0 },
};
const HEAD = `uniform sampler2D uLM,uPM; uniform vec3 uMoon,uLamp,uCand,uAmb; uniform vec4 uDark; uniform float uFlash;
varying vec3 vWP;
float vh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(vh(i),vh(i+vec3(1,0,0)),f.x),mix(vh(i+vec3(0,1,0)),vh(i+vec3(1,1,0)),f.x),f.y),mix(mix(vh(i+vec3(0,0,1)),vh(i+vec3(1,0,1)),f.x),mix(vh(i+vec3(0,1,1)),vh(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 bakedLight(vec3 wn, out float occ){
  vec2 q=(vWP.xz+wn.xz*.24-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/${SZ.toFixed(1)};
  vec4 L=texture2D(uLM,q); float y=vWP.y;
  occ=mix(1.,L.a,(1.-smoothstep(.0,2.2,y))*(.35+.65*max(0.,wn.y)));
  float dk=1.-uDark.w*(1.-smoothstep(2.5,8.5,distance(vWP.xz,uDark.xy)));
  vec3 b=uAmb*(.7+.3*wn.y);
  b+=uMoon*L.r*(1.-smoothstep(2.4,5.,y)*.45)*(.75+.25*wn.y)*(1.+uFlash*5.);
  b+=uLamp*L.g*dk*(.62+.38*smoothstep(-.4,.9,-wn.y*sign(y-2.75)*.5+.5));
  b+=uCand*L.b*(.8-.35*smoothstep(1.2,3.6,y))*(.6+.4*dk);
  vec3 D=vec3(${MOON.x.toFixed(4)},${MOON.y.toFixed(4)},${MOON.z.toFixed(4)});
  vec2 g=(vWP.xz+D.xz*(vWP.y/-D.y)-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/${SZ.toFixed(1)};
  float nl=max(0.,dot(wn,-D)); b+=uMoon*texture2D(uPM,g).r*nl*(4.2+uFlash*16.)*step(0.,vWP.y+.05);
  return b*occ;
}`;
/** Añade la luz precalculada a cualquier material estándar. */
export function lit(m, o = {}) {
  const prev = m.onBeforeCompile, key = (m.customProgramCacheKey ? m.customProgramCacheKey() : '') + 'lit' + (o.k || '');
  m.onBeforeCompile = (s, r) => {
    prev && prev.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wpq=instanceMatrix*wpq;
      #endif
      vWP=(modelMatrix*wpq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float occ; vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz); vec3 bl=bakedLight(wn,occ);
        reflectedLight.indirectDiffuse+=bl*diffuseColor.rgb*(1.-metalnessFactor*.6);
        float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),4.); reflectedLight.indirectSpecular+=bl*(.05+fr*.5)*(1.-roughnessFactor)*mix(vec3(1.),diffuseColor.rgb,metalnessFactor);
        reflectedLight.directDiffuse*=mix(1.,occ,.45); }`);
    if (o.macro) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q=vWP*.55; float n1=vnoise(q), n2=vnoise(q*2.7+9.), n3=vnoise(q*7.1+3.); float s=n1*.55+n2*.3+n3*.15; diffuseColor.rgb*=mix(${o.macro.toFixed(2)},1.22,smoothstep(.22,.72,s)); }`);
  };
  m.customProgramCacheKey = () => key; return m;
}

export function bake(branches) {
  // --- resplandores con visibilidad real contra las paredes ---
  const N = 256, C = SZ / N, moon = new Float32Array(N * N), lamp = new Float32Array(N * N), cand = new Float32Array(N * N), room = new Int8Array(N * N);
  const cx = i => X0 + (i + .5) * C, cz = j => Z0 + (j + .5) * C;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) room[j * N + i] = M.roomAt(cx(i), cz(j));
  const splat = (A, x, z, R, k, h = 1) => {
    const i0 = Math.max(0, Math.floor((x - R - X0) / C)), i1 = Math.min(N - 1, Math.ceil((x + R - X0) / C)), j0 = Math.max(0, Math.floor((z - R - Z0) / C)), j1 = Math.min(N - 1, Math.ceil((z + R - Z0) / C));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (room[j * N + i] < 0) continue; const px = cx(i), pz = cz(j), d = Math.hypot(px - x, pz - z); if (d > R) continue; const f = (1 - (d / R) ** 2) ** 2 / (h + d * d * .32); if (f * k < .004) continue; if (M.ray(x, z, px, pz, 0) >= .97) A[j * N + i] += f * k; }
  };
  const wins = [];
  for (const w of M.WALLS) {
    const q = (w.a + w.b) / 2, side = (w.ra < 0 || (w.t != 'win' && w.ra == 0)) ? 1 : -1; // hacia el interior
    if (w.t == 'win' || w.t == 'arc' || w.t == 'open') {
      const x = w.ax == 'h' ? q : w.c + side * .4, z = w.ax == 'h' ? w.c + side * .4 : q; const n = w.ax == 'h' ? [0, side] : [side, 0], dot = n[0] * MOON.x + n[1] * MOON.z;
      splat(moon, x, z, w.t == 'win' ? 6 : 4.5, (w.t == 'win' ? .55 : .38) + Math.max(0, dot) * .5); wins.push({ ...w, side, lit: dot > .15, x, z });
    }
  }
  for (const [x, z] of LAMPS) splat(lamp, x, z, 7.5, 1.5, 1.4); for (const [x, , z] of CANDLES) splat(cand, x, z, 5, .55, .5);
  const smooth = A => { for (let k = 0; k < 2; k++) { const o = A.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const c = j * N + i, r = room[c]; let s = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = c + b * N + a; if (room[q] == r) { s += o[q]; n++; } } A[c] = s / n; } } }; [moon, lamp, cand].forEach(smooth);
  // --- oclusión de contacto: paredes y muebles desenfocados ---
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d', { willReadFrequently: true }), P = 512 / SZ, X = x => (x - X0) * P, Y = z => (z - Z0) * P;
  const rects = f => { for (const s of M.SOLIDS) if (f(s)) g.fillRect(X(s.x0), Y(s.z0), (s.x1 - s.x0) * P, (s.z1 - s.z0) * P); };
  const layer = (blur, f) => { g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); const t = document.createElement('canvas'); t.width = t.height = 512; const k = t.getContext('2d'); k.fillStyle = '#fff'; for (const s of M.SOLIDS) if (f(s)) k.fillRect(X(s.x0), Y(s.z0), (s.x1 - s.x0) * P, (s.z1 - s.z0) * P); g.filter = `blur(${blur}px)`; g.drawImage(t, 0, 0); if (!('filter' in CanvasRenderingContext2D.prototype)) boxBlur(g, blur); return g.getImageData(0, 0, 512, 512).data; };
  const wa = layer(4.5, s => s.furn === undefined && !s.tree), fu = layer(3, s => s.furn !== undefined || s.tree), wd = layer(12, () => true);
  const D = new Uint8Array(512 * 512 * 4), S = (A, i, j) => { const x = Math.min(N - 1.01, Math.max(0, (i + .5) / 2 - .5)), y = Math.min(N - 1.01, Math.max(0, (j + .5) / 2 - .5)), a = x | 0, b = y | 0, u = x - a, v = y - b, c = b * N + a; return (A[c] * (1 - u) + A[c + 1] * u) * (1 - v) + (A[c + N] * (1 - u) + A[c + N + 1] * u) * v; };
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { const k = (j * 512 + i) * 4, pat = room[(j >> 1) * N + (i >> 1)] == 0 ? .42 : 0; D[k] = Math.min(255, (S(moon, i, j) * .6 + pat) * 255); D[k + 1] = Math.min(255, S(lamp, i, j) * 160); D[k + 2] = Math.min(255, S(cand, i, j) * 200); D[k + 3] = 255 * Math.max(.16, (1 - wa[k] / 255 * .75) * (1 - fu[k] / 255 * .8) * (1 - wd[k] / 255 * .45)); }
  const t1 = new THREE.DataTexture(D, 512, 512, THREE.RGBAFormat); t1.magFilter = t1.minFilter = THREE.LinearFilter; t1.needsUpdate = true; U.uLM.value = t1;
  // --- manchas de luna: cada hueco proyectado sobre el suelo en la dirección de la luz ---
  const c2 = document.createElement('canvas'); c2.width = c2.height = 1024; const p = c2.getContext('2d'), Q = 1024 / SZ, PX = x => (x - X0) * Q, PZ = z => (z - Z0) * Q; p.fillStyle = '#000'; p.fillRect(0, 0, 1024, 1024);
  const proj = (x, y, z) => [PX(x + MOON.x * y / -MOON.y), PZ(z + MOON.z * y / -MOON.y)], poly = pts => { p.beginPath(); pts.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); p.fill(); };
  p.save(); { const [x0, z0, x1, z1] = M.ROOMS[0].r; p.beginPath(); p.rect(PX(x0 - .2), PZ(z0 - 3.1), (x1 - x0 + 3.4) * Q, (z1 - z0 + 3.2) * Q); p.clip(); const a = proj(x0, H_PATIO, z1), e = [PX(26), PZ(-26)]; p.fillStyle = '#fff'; p.fillRect(a[0], 0, 1024, Math.max(0, a[1])); }
  p.strokeStyle = '#000'; p.lineCap = 'round'; for (const [a, b, r] of branches) { const q = proj(...a), s = proj(...b); p.lineWidth = Math.max(.7, r * 2 * Q); p.beginPath(); p.moveTo(...q); p.lineTo(...s); p.stroke(); } p.restore();
  // sombra del edificio dentro de las galerías: solo entra por los arcos
  p.fillStyle = '#000'; for (const w of M.WALLS) if ((w.ra == 0 || w.rb == 0) && w.t != 'open') { const seg = w.t == 'arc' ? [[0, .8], [2.75, H_PATIO]] : [[0, H_PATIO]]; for (const [y0, y1] of seg) { const A = w.ax == 'h' ? [[w.a, w.c], [w.b, w.c]] : [[w.c, w.a], [w.c, w.b]]; if ((w.ax == 'h' ? w.c > 0 : w.c < 0)) continue; p.save(); const gr = w.ax == 'h' ? [-11, -9, 22, 3.12] : [7.88, -9, 3.12, 18]; p.beginPath(); p.rect(PX(gr[0]), PZ(gr[1]), gr[2] * Q, gr[3] * Q); p.clip(); poly([proj(A[0][0], y0, A[0][1]), proj(A[1][0], y0, A[1][1]), proj(A[1][0], y1, A[1][1]), proj(A[0][0], y1, A[0][1])]); p.restore(); } }
  for (const w of wins) { if (w.t != 'win' || !w.lit) continue; const r = M.ROOMS[w.side > 0 ? w.rb : w.ra].r; p.save(); p.beginPath(); p.rect(PX(r[0] + .12), PZ(r[1] + .12), (r[2] - r[0] - .24) * Q, (r[3] - r[1] - .24) * Q); p.clip(); const pt = (u, y) => w.ax == 'h' ? proj(u, y, w.c) : proj(w.c, y, u); const n = 2, m = 3; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const L = w.b - w.a, a = w.a + L * i / n + .035, b = w.a + L * (i + 1) / n - .035, y0 = 1 + 1.6 * j / m + .035, y1 = 1 + 1.6 * (j + 1) / m - .035; p.fillStyle = `rgba(255,255,255,${.75 + .25 * Math.sin(i * 7 + j * 3 + w.c)})`; poly([pt(a, y0), pt(b, y0), pt(b, y1), pt(a, y1)]); } p.restore(); }
  const c3 = document.createElement('canvas'); c3.width = c3.height = 1024; const h = c3.getContext('2d'); h.filter = 'blur(1.1px)'; h.drawImage(c2, 0, 0);
  const t2 = new THREE.CanvasTexture(c3); t2.flipY = false; t2.minFilter = t2.magFilter = THREE.LinearFilter; t2.generateMipmaps = false; U.uPM.value = t2;
  return wins;
}
function boxBlur(g, r) { const n = 512, im = g.getImageData(0, 0, n, n), d = im.data, t = new Float32Array(n), k = Math.round(r * 1.2); for (let pass = 0; pass < 2; pass++) for (const ax of [0, 1]) for (let j = 0; j < n; j++) { let s = 0; const at = i => ((ax ? i * n + j : j * n + i) * 4); for (let i = -k; i <= k; i++) s += d[at(Math.max(0, Math.min(n - 1, i)))]; for (let i = 0; i < n; i++) { t[i] = s / (2 * k + 1); s += d[at(Math.min(n - 1, i + k + 1))] - d[at(Math.max(0, i - k))]; } for (let i = 0; i < n; i++) d[at(i)] = d[at(i) + 1] = d[at(i) + 2] = t[i]; } g.putImageData(im, 0, 0); }
