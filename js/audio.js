// Sonido 3D: panorama HRTF, paredes que amortiguan, reverberación por sala y subtítulos.
import * as M from './map.js';
import { SUB } from './textos.js';
const DIR = 'assets/audio/';
let C, master, wet, dry, comp, duck, ready = false; const buf = {}, pend = {}, live = new Set(), loops = {};
export const S = { vol: .9, subs: true, onSub: null, doors: 0, pos: { x: 0, y: 1.6, z: 0 } };
export const ctx = () => C;
export function start() {
  if (C) { C.state != 'running' && C.resume(); return; }
  C = new (window.AudioContext || window.webkitAudioContext)(); master = C.createGain(); master.gain.value = S.vol; comp = C.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6; comp.attack.value = .002; comp.release.value = .18; duck = C.createBiquadFilter(); duck.type = 'lowpass'; duck.frequency.value = 20000; dry = C.createGain(); dry.connect(duck); duck.connect(master); master.connect(comp); comp.connect(C.destination);
  const L = C.sampleRate * 2.6 | 0, ir = C.createBuffer(2, L, C.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { const t = i / L, k = .55 - .5 * t; lp += (Math.random() * 2 - 1 - lp) * Math.max(.04, k); d[i] = lp * Math.pow(1 - t, 3.2) * (i < 900 ? i / 900 : 1); } for (const [ms, g] of [[11, .5], [19, .4], [31, .3], [47, .22]]) d[(ms + c * 3) * C.sampleRate / 1000 | 0] += g; }
  const cv = C.createConvolver(); cv.buffer = ir; wet = C.createGain(); wet.gain.value = .9; wet.connect(cv); cv.connect(duck); ready = true;
}
export function load(k) { if (buf[k]) return Promise.resolve(buf[k]); return pend[k] ||= fetch(DIR + k + '.mp3').then(r => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }).then(a => C.decodeAudioData(a)).then(b => buf[k] = b).catch(e => { delete pend[k]; console.warn('audio', k, e.message); return null; }); }
/** Carga en segundo plano, de pocos en pocos, para no bloquear la partida. */
export async function preload(keys) { const q = [...keys]; await Promise.all(Array.from({ length: 5 }, async () => { while (q.length) await load(q.shift()); })); }
export function volume(v) { S.vol = v; if (master) master.gain.setTargetAtTime(v, C.currentTime, .05); }
/** Aprieta el mundo exterior: escondido, aturdido o capturado. 0 normal, 1 muy apagado */
export function muffle(k) { if (C) duck.frequency.setTargetAtTime(20000 * Math.pow(.05, k), C.currentTime, .12); }
const occl = (x, z) => { const d = Math.hypot(x - S.pos.x, z - S.pos.z); if (d < .6) return 0; const f = M.ray(S.pos.x, S.pos.z, x, z, S.doors, false); return f >= 1 ? 0 : M.roomAt(x, z) == M.roomAt(S.pos.x, S.pos.z) ? .25 : 1; };
/** Reproduce un sonido. o: {x,y,z} posición, v volumen, r velocidad, ref distancia de referencia, dry sin eco, sub fuerza subtítulo */
export function play(k, o = {}) {
  if (!ready || C.state != 'running') return null; const b = buf[k]; const pos = o.x !== undefined, d = pos ? Math.hypot(o.x - S.pos.x, o.z - S.pos.z) : 0;
  if (SUB[k] && S.subs && S.onSub && o.sub !== 0 && d < (o.far || 24)) S.onSub(SUB[k][0], SUB[k][1], b ? b.duration : 3, pos ? d : -1, k);
  if (!b) { load(k); return null; }
  const s = C.createBufferSource(); s.buffer = b; s.playbackRate.value = (o.r || 1) * (o.j === 0 ? 1 : 1 + (Math.random() - .5) * (o.j ?? .06)); s.loop = !!o.loop; const g = C.createGain(); g.gain.value = o.v ?? 1; s.connect(g); const h = { s, g, k, v: o.v ?? 1, end: false, dur: b.duration, stop(f = .15) { if (h.end) return; h.end = true; try { g.gain.setTargetAtTime(0, C.currentTime, f / 3); s.stop(C.currentTime + f * 1.6); } catch { } live.delete(h); } };
  if (pos) {
    const f = C.createBiquadFilter(); f.type = 'lowpass'; const p = C.createPanner(); p.panningModel = o.eq ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = o.ref || 1.6; p.rolloffFactor = o.roll || 1.25; p.maxDistance = 60; g.connect(f); f.connect(p); p.connect(dry); const w = C.createGain(); w.gain.value = o.wet ?? .5; const wf = C.createGain(); p.connect(w); w.connect(wet); h.f = f; h.p = p; h.x = o.x; h.y = o.y ?? 1.2; h.z = o.z; h.occ = occl(o.x, o.z); setP(h, 1); live.add(h);
  } else { g.connect(dry); if (o.wet) { const w = C.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(wet); } }
  s.onended = () => { h.end = true; live.delete(h); }; s.start(C.currentTime + (o.delay || 0)); return h;
}
function setP(h, now) { const p = h.p, t = C.currentTime; if (p.positionX) { if (now) { p.positionX.value = h.x; p.positionY.value = h.y; p.positionZ.value = h.z; } else { p.positionX.setTargetAtTime(h.x, t, .04); p.positionY.setTargetAtTime(h.y, t, .04); p.positionZ.setTargetAtTime(h.z, t, .04); } } else p.setPosition(h.x, h.y, h.z); const f = 19000 * Math.pow(.028, h.occ), a = h.v * (1 - h.occ * .42); if (now) { h.f.frequency.value = f; h.g.gain.value = a; } else { h.f.frequency.setTargetAtTime(f, t, .1); h.g.gain.setTargetAtTime(a, t, .1); } }
/** Bucle ambiental con volumen suave. */
export function loop(k, v, rate = 1, at) { let l = loops[k]; if (!ready || C.state != 'running') return; if (!l) { if (v <= .002 || !buf[k]) { if (v > .002) load(k); return; } l = loops[k] = play(k, { loop: true, v: at ? v : .0001, j: 0, ...(at || {}), sub: 0 }); if (!l) return; l.cur = 0; } if (at) { l.x = at.x; l.y = at.y ?? 1.2; l.z = at.z; l.v = v; } else if (Math.abs(l.cur - v) > .003) { l.cur = v; l.g.gain.setTargetAtTime(v, C.currentTime, .35); } if (l.rate != rate) { l.rate = rate; l.s.playbackRate.setTargetAtTime(rate, C.currentTime, .3); } if (v <= .002 && at) { l.stop(.4); delete loops[k]; } }
export function stopAll(f = .6) { for (const k in loops) { loops[k].stop(f); delete loops[k]; } for (const h of [...live]) h.stop(f); }
let tk = 0;
export function update(cam, yaw) {
  if (!ready) return; const l = C.listener, x = cam.x, y = cam.y, z = cam.z; S.pos = { x, y, z }; const fx = -Math.sin(yaw), fz = -Math.cos(yaw), t = C.currentTime; if (l.positionX) { l.positionX.setTargetAtTime(x, t, .02); l.positionY.setTargetAtTime(y, t, .02); l.positionZ.setTargetAtTime(z, t, .02); l.forwardX.setTargetAtTime(fx, t, .02); l.forwardZ.setTargetAtTime(fz, t, .02); l.forwardY.value = 0; l.upY.value = 1; l.upX.value = l.upZ.value = 0; } else { l.setPosition(x, y, z); l.setOrientation(fx, 0, fz, 0, 1, 0); }
  if (++tk % 6 == 0) for (const h of live) { h.occ = occl(h.x, h.z); setP(h); }
}
export const pick = (b, n) => b + (Math.random() * n | 0);
