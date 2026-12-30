// Arranque, menús, sala y ciclo principal.
import * as THREE from 'three';
import { Render } from './render.js';
import { buildWorld } from './world.js';
import { CAST, ORDER, makeChar, loadChar, twist } from './chars.js';
import { Input } from './input.js';
import { Game } from './game.js';
import * as A from './audio.js';
import * as N from './net.js';
import { SUB } from './textos.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const coarse = matchMedia('(pointer: coarse)').matches;
const cfg = Object.assign({ q: coarse ? 'baja' : 'media', s: 1, v: .9, bri: 1, st: true, sl: matchMedia('(prefers-reduced-motion: reduce)').matches, sm: false, nick: '', char: 'vera' }, (() => { try { return JSON.parse(localStorage.getItem('cuenta10') || '{}'); } catch { return {}; } })());
if (!CAST[cfg.char]) cfg.char = 'vera'; const save = () => { try { localStorage.setItem('cuenta10', JSON.stringify(cfg)); } catch { } };
let R, W, I, G, mode = 'load', room = null, cast = {}, lastSd = 0, t = 0, last = performance.now(), lobT = 0, menuT = 0, paused = false, noteOpen = false, audioDone = false;
const show = (id, on = true) => { $(id).hidden = !on; };

// ---------- carga: cuenta de uno a diez ----------
const NUM = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
const prog = k => { const n = clamp(Math.ceil(k * 10), 1, 10); $('#load .cnt').textContent = NUM[n]; };
async function boot() {
  N.claudeRoom(); // se pide pronto: la respuesta puede tardar
  prog(.05); try { await Promise.race([Promise.all([document.fonts.load('300 40px "Playwrite ES"', 'ABCabc1234'), document.fonts.load('600 20px Archivo')]), new Promise(r => setTimeout(r, 3500))]); } catch { }
  try {
    const c = document.createElement('canvas'); if (!c.getContext('webgl2')) throw new Error('webgl');
    R = new Render($('#c'), cfg.q); W = await buildWorld(k => prog(.05 + k * .6)); R.scene.add(W.root); I = new Input($('#c')); I.sens = cfg.s; G = new Game(R, W, I, cfg); prog(.7); await G.prepare(); prog(.85);
    G.onEnd = ending; G.onPause = () => pause(true); G.onNote = openNote; window.__g = { R, W, G, I, cfg, get room() { return room; }, get mode() { return mode; } };
    menuScene(); await new Promise(r => { const m = THREE.DefaultLoadingManager; let n = 0; const id = setInterval(() => { if (++n > 80 || !pendingTex()) { clearInterval(id); r(); } }, 100); }); prog(.95); try { await R.r.compileAsync(R.scene, R.cam); } catch { } prog(1);
    requestAnimationFrame(loop); setTimeout(() => { show('#load', false); $('#lowf').checked = cfg.sl; show('#warn'); $('#enter').focus({ preventScroll: true }); }, 350);
  } catch (e) { console.error(e); $('#loadt').textContent = 'No se ha podido abrir'; show('#loade'); $('#loade').textContent = e.message == 'webgl' ? 'Este navegador no tiene gráficos 3D (WebGL 2) activos. Prueba con Chrome, Edge, Firefox o Safari actualizados.' : 'Algo no ha cargado. Revisa la conexión y recarga la página.'; }
}
let texN = 0, texD = 0; const LM = THREE.DefaultLoadingManager; LM.onStart = (u, d, n) => { texN = n; texD = d; }; LM.onProgress = (u, d, n) => { texD = d; texN = n; }; const pendingTex = () => texD < texN;

// ---------- menú ----------
const home = { x: 0, z: 1.12 };
function menuScene() { mode = 'menu'; menuT = 0; const a = G.am; a.root.visible = true; a.root.position.set(home.x, 0, home.z); a.root.rotation.y = Math.PI; a.play('count', .7, .01); a.hands(0); a.setMorph('scream', 0); a.setMorph('smile', 0); for (const id in cast) cast[id].root.visible = false; R.fx.black = 1; Object.assign(R.fx, { fear: .12, hurt: 0, white: 0, slat: 0, bed: 0, lid: 0, zoom: 0, red: 0 }); W.pow = 0; W.doors.forEach(d => d.a = 0); W.setLeaf(); }
function menuStep(dt) {
  menuT += dt; const k = Math.sin(menuT * .07), c = R.cam; { const nar = R.cam.aspect < 1; R.fov(nar ? 62 : 50); c.position.set(1.15 + k * .3, 1.12 + Math.sin(menuT * .23) * .03, nar ? 5.4 : 4.9); c.lookAt((nar ? .1 : -1.25) + k * .15, 1.68, 0); } R.fx.black = Math.max(0, R.fx.black - dt * .5); G.am.update(dt); G.am.setMorph('blink', 0);
  { const q = menuT % 46, h = q > 19 && q < 29 ? clamp((q - 19) / 3.2) * clamp((29 - q) / .5) : 0; if (h) { twist(G.am.bones.Neck, 0, h * 1.25, 0); twist(G.am.bones.Head, 0, h * 1.5, h * .35); } } G.spot.color.setHex(0xa9c4dc); G.spot.intensity = 62; G.spot.angle = .5; G.spot.position.set(4.2, 3.4, 3.6); G.spot.target.position.set(0, 1.35, 1.0); G.fill.intensity = 0; W.update(dt, t, c, null, cfg.sl); W.U.uDark.value.w = 0;
  if (A.ctx()) { A.update(c.position, c.rotation.y); A.loop('l_ambient', .4); A.loop('l_rain', .26); if (mi < 10 && (mn -= dt) < 0) { mn = 5.2; mi++; A.play('n' + mi, { x: 0, y: 1.9, z: 1, v: .9, ref: 3, wet: .8, sub: 0 }); } }
}
let mn = 7, mi = 0;
const panes = ['#m0', '#mjoin', '#mhow', '#mset', '#mcred']; const pane = p => { panes.forEach(x => show(x, x == p)); A.ctx() && A.play('ui', { v: .35 }); };
let setFrom = null;
$('#enter').onclick = () => { cfg.sl = $('#lowf').checked; $('#sl').checked = cfg.sl; save(); A.start(); A.volume(cfg.v); A.S.subs = cfg.st; A.S.onSub = subtitle; show('#warn', false); show('#menu'); mn = 3.5; if (cfg.sm) mic(true); first(); };
/** primero lo que suena en los primeros minutos; el resto entra después sin parar el juego */
async function first() { const l = await (await fetch('assets/audio/lista.json')).json(); const k = Object.keys(l), pr = k.filter(x => /^(n\d+|l_ambient|l_rain|ui|thunder|n_|t_intro|s_|door|click|gasp|heart)/.test(x)); await A.preload(pr); await A.preload(k.filter(x => !pr.includes(x))); audioDone = true; }
$$('[data-go]').forEach(b => b.onclick = e => { const g = b.dataset.go; if (g == 'how') pane('#mhow'); else if (g == 'cred') pane('#mcred'); else if (g == 'set') { setFrom = null; pane('#mset'); } else if (g == 'back') { if (setFrom) { setFrom = null; show('#menu', false); show('#pause'); } else pane('#m0'); } else if (g == 'join') { pane('#mjoin'); $('#jerr').textContent = ''; $('#code').focus(); } else if (g == 'solo') toLobby(null, true); else if (g == 'create') toLobby(N.newCode(), true); });
$('#mjoin').onsubmit = e => { e.preventDefault(); const c = N.cleanCode($('#code').value); if (c.length != 4) { $('#jerr').textContent = 'El código tiene cuatro letras.'; return; } toLobby(c, false); };
const NETERR = { none: 'Aquí no se puede abrir una sala. Hay que tener la sesión iniciada en claude.ai y que la página esté compartida con tu cuenta. En solitario puedes jugar siempre.', not_granted: 'Tu cuenta no tiene permiso para entrar en salas. Pide a quien creó el juego que te invite por tu correo, no solo con el enlace público.', not_permitted: 'Tu cuenta no tiene permiso para entrar en salas. Pide a quien creó el juego que te invite por tu correo, no solo con el enlace público.', full: 'Esa sala ya tiene cuatro personas.', timeout: 'No responde nadie. Prueba otra vez.', 'peer-unavailable': 'No hay nadie en esa sala. Revisa las letras.', 'unavailable-id': 'Ese código está en uso. Crea otra sala.' };

// ---------- sala ----------
const LX = [-2.0, -.85, .3, 1.45];
async function toLobby(code, create) {
  const b = $$('#menu button'), bc = $('[data-go=create]'), was = bc.textContent; b.forEach(x => x.disabled = true); if (code && create) bc.textContent = 'Abriendo la sala…'; $('#jerr').textContent = code && !create ? 'Buscando la sala…' : ''; let err;
  try { room = await N.connect(code, create); } catch (e) { err = NETERR[e.code] || 'No se ha podido conectar. Prueba otra vez.'; console.warn('red', e.code || e.message); } b.forEach(x => x.disabled = false); bc.textContent = was; if (err) { if (create) { pane('#mjoin'); } $('#jerr').textContent = err; return; }
  room.code = code; room.late = N.roster(room).some(p => !p.me && p.d.w && !p.d.w.e); room.onlost = () => { if (mode == 'lobby') { leaveRoom(); $('#jerr').textContent = 'Se ha perdido la conexión con la sala.'; pane('#mjoin'); } else if (mode == 'game') G.toast('Conexión perdida. Sigues en solitario', 5); };
  show('#menu', false); show('#lobby'); $('#nick').value = cfg.nick; announce(); await lobbyScene();
}
function announce() { room.set({ o: room.order, n: cfg.nick || CAST[cfg.char].name, c: cfg.char, w: null, p: null, a: null }); }
async function lobbyScene() {
  mode = 'lobby'; lobT = 0; R.fx.black = 1; G.am.root.visible = false; Object.assign(R.fx, { fear: 0, hurt: 0, white: 0, zoom: 0 }); W.pow = 0; W.doors.forEach(d => d.a = 0); W.setLeaf(); show('#ltop', !!room.code); $('#lcode').textContent = room.code || ''; $('#lcopy').textContent = 'Copiar'; $('#lhint').textContent = ''; $('#lteam').textContent = ''; team = 1; sig = ''; $('#lwait').textContent = 'Llamando a los demás…';
  const pk = $('#pick'); pk.textContent = ''; ORDER.forEach(id => { const b = document.createElement('button'); b.type = 'button'; b.textContent = CAST[id].name; b.dataset.c = id; b.onclick = () => { cfg.char = id; save(); A.play('ui', { v: .4 }); announce(); paint(); if (cast[id]) cast[id].hi = 1.2; A.play(id + '_aqui', { v: .5, wet: .3, j: 0, sub: 0 }); }; pk.append(b); }); paint();
  await Promise.all(ORDER.map(async (id, i) => { if (!cast[id]) { const c = cast[id] = await makeChar(id); c.root.visible = false; R.scene.add(c.root); c.bl = 2 + i; } const c = cast[id]; c.root.position.set(LX[i], 0, 13.35 + (i % 2) * .28); c.root.rotation.y = LX[i] * -.07 + .02; c.play('idle', .9 + i * .05); if (mode == 'lobby') c.root.visible = true; })); await new Promise(r => { let n = 0; const id = setInterval(() => { if (++n > 60 || !pendingTex()) { clearInterval(id); r(); } }, 100); });
}
let sig = '', team = 1;
$('#lcopy').onclick = async () => { const b = $('#lcopy'); try { await navigator.clipboard.writeText(room.code); b.textContent = 'Copiado'; } catch { b.textContent = 'Apúntalo'; } setTimeout(() => b.textContent = 'Copiar', 2500); };
/** Cabecera de la sala: el código y quién está ya en el equipo. */
function drawTeam(ps) {
  if (!room.code) return; const solo = ps.length < 2; $('#ltag').textContent = room.created ? 'Código de tu sala' : 'Estás en la sala';
  $('#lhint').textContent = !solo ? `Mismo equipo, ${ps.length} de ${N.MAX}` : room.created ? 'La otra persona abre el juego, pulsa «Tengo un código» y escribe estas letras' : 'Aún no hay nadie más con este código. Revisa las letras o espera un momento';
  const ul = $('#lteam'); ul.textContent = ''; if (!solo) for (const p of ps) { const li = document.createElement('li'); li.textContent = p.me ? `${p.d.n} (tú)` : p.d.n; ul.append(li); }
  if (ps.length > team) A.play('knock', { v: .5, wet: .5, j: 0 }); team = ps.length;
}
function paint() { const c = CAST[cfg.char]; $('#cname').textContent = c.full; $('#cjob').textContent = `${c.job}, ${c.age} años`; $('#cperk').textContent = c.perk; }
let lobX = 0;
function lobbyStep(dt) {
  lobT += dt; const c = R.cam; { const a = R.cam.aspect, xs = LX[Math.max(0, ORDER.indexOf(cfg.char))] * .85; lobX += (xs - lobX) * (1 - Math.exp(-3.5 * dt)); const x = a < .8 ? lobX : a < 1.3 ? -.25 : -.62; R.fov(a < .8 ? 66 : a < 1.3 ? 54 : 43); c.position.set(x + .1 + Math.sin(lobT * .12) * .1, 1.38, 18.35); c.lookAt(x, a < .8 ? .5 : .72, 13.4); } R.fx.black = Math.max(0, R.fx.black - dt * .9); const ps = N.roster(room), mine = ps.find(p => p.me), used = {};
  for (const p of ps) { if (p.me && used[p.d.c]) { const f = ORDER.find(x => !ps.some(q => q.d.c == x)); if (f) { cfg.char = f; announce(); paint(); } } else used[p.d.c] = p; }
  const s = JSON.stringify([ps.map(p => [p.id, p.d.n, p.d.c, !!p.d.w]), cfg.char]); if (s != sig) { sig = s; drawTeam(ps); $$('#pick button').forEach(b => { const u = used[b.dataset.c]; b.setAttribute('aria-pressed', b.dataset.c == cfg.char); b.disabled = !!(u && !u.me); b.textContent = CAST[b.dataset.c].name + (u && !u.me ? ` (${u.d.n})` : ''); }); const h = ps[0], run = ps.find(p => !p.me && p.d.w && !p.d.w.e && p.d.w.sd != lastSd); room.running = run; const rb = $('#ready'); show('#ldf', h && h.me && !run); rb.disabled = !(run || (h && h.me)); rb.textContent = run ? 'Entrar en la partida' : h && h.me ? 'Empezar' : 'Esperando'; $('#lwait').textContent = !room.code ? '' : run ? 'Ya están dentro. Puedes unirte ahora.' : h && h.me ? (ps.length == 1 ? room.created ? 'Puedes empezar ya o esperar a tu equipo.' : 'Espera a quien creó la sala. Entrará aquí en cuanto vuelva a su página.' : 'Ya estáis en el mismo equipo. Empieza cuando queráis.') : `${h ? h.d.n : 'El anfitrión'} decide cuándo empezar.`; }
  // si alguien que no soy yo arranca la partida mientras espero, entro con él
  const r = ps.find(p => !p.me && p.d.w && !p.d.w.e && p.d.w.sd != lastSd); if (r && !room.late && ps[0] && !ps[0].me) return begin(r.d.w); if (!r) room.late = false;
  ORDER.forEach((id, i) => { const k = cast[id]; if (!k) return; const u = used[id], on = u ? 1 : 0, z = 13.35 + (i % 2) * .28 + (on ? .55 : 0); k.root.position.z += (z - k.root.position.z) * (1 - Math.exp(-4 * dt)); if ((k.bl -= dt) < 0) k.bl = 1.6 + Math.random() * 4; k.setMorph('blink', k.bl < .13 ? 1 : 0); k.setMorph('fear', .25); k.update(dt); if (on) twist(k.bones.Head, .02, Math.sin(lobT * .5 + i) * .10, 0); });
  // detrás, la puerta del patio se abre sola
  const am = G.am, ph = lobT % 58, D = W.doors[15]; const open = ph > 34 && ph < 47 ? 1 : 0; if (open != D.o) { D.o = open; if (lobT > 1) A.play(open ? 'door_open2' : 'door_close', { x: 0, z: 9, v: .7 }); } D.v = open ? .22 : 2.4; am.root.visible = ph > 36.5 && ph < 47.6; if (am.root.visible) { am.root.position.set(.15, 0, 7.6); am.root.rotation.y = 0; am.play('idle', 1, .01); am.update(dt); am.hands(ph > 43 ? 1 : 0); twist(am.bones.Head, .1, 0, ph > 41 ? .55 : 0); }
  const sp = G.spot; sp.position.set(-1.5, 2.5, 17.2); sp.target.position.set(-.2, .95, 13.3); sp.angle = .78; sp.color.setHex(0xfff0da); sp.intensity = 43 * (Math.random() < .006 ? .4 : 1); G.fill.position.set(.9, 1.7, 17.6); G.fill.intensity = 2.4; W.update(dt, t, c, { dr: open << 15, ph: 1 }, cfg.sl); if (A.ctx()) { A.S.doors = open << 15; A.update(c.position, 0); A.loop('l_ambient', .4); A.loop('l_rain', .10); }
}
$('#nick').oninput = e => { cfg.nick = e.target.value.replace(/[<>&]/g, '').slice(0, 14).trim(); save(); room && announce(); }; $('#nick').onkeydown = e => { if (e.key == 'Enter') e.target.blur(); };
$('#ready').onclick = () => { const h = N.roster(room)[0]; if (room.running) begin(room.running.d.w); else if (h && h.me) begin(null); };
$('#lleave').onclick = () => { leaveRoom(); pane('#m0'); };
function leaveRoom() { room && room.leave(); room = null; sig = ''; show('#lobby', false); show('#menu'); A.stopAll(.4); menuScene(); }

// ---------- partida ----------
function begin(S) {
  mode = 'game'; paused = false; sig = ''; show('#lobby', false); for (const id in cast) cast[id].root.visible = false; A.stopAll(.5); I.on = true; I.read(); G.start({ room, char: cfg.char, name: cfg.nick || CAST[cfg.char].name, S: S ? JSON.parse(JSON.stringify(S)) : null, df: +$('#df').value }); lastSd = G.S.sd; G.mic = cfg.sm ? micLevel : null; if (!S || S.t < 12) intro(); else { G.frozen = false; I.grab(); G.toast('Han empezado sin ti. Búscalos', 5); }
}
let introTok = 0;
async function intro() {
  const k = ++introTok, el = $('#intro'), tx = $('#itxt'); el.style.opacity = 1; show('#intro'); G.frozen = true; tx.textContent = ''; const wait = ms => new Promise(r => setTimeout(r, ms));
  for (const [c, ms] of [['n_1', 5400], ['n_2', 6900], ['n_3', 6200]]) { if (k != introTok) return; tx.style.opacity = 0; await wait(500); if (k != introTok) return; tx.textContent = SUB[c][1]; tx.style.opacity = 1; introSnd = A.play(c, { v: .95, j: 0, sub: 0 }); await wait(ms); }
  if (k != introTok) return; endIntro(true);
}
let introSnd = null;
function endIntro(tape) { introTok++; introSnd && introSnd.stop(.3); introSnd = null; const el = $('#intro'); el.style.opacity = 0; setTimeout(() => show('#intro', false), 1200); G.frozen = false; G.R.fx.black = 1; G.fadeTo = 0; I.read(); I.grab(); if (I.needClick && !I.touch) G.toast('Haz clic para mirar alrededor', 6); setTimeout(() => { if (mode == 'game') { A.play('static', { v: .25 }); A.play('t_intro', { v: .75, wet: .15, j: 0 }); } }, 900); }
$('#intro').onclick = () => { if (!$('#intro').hidden && $('#intro').style.opacity != 0) endIntro(); }; addEventListener('keydown', e => { if (mode == 'game' && !$('#intro').hidden && $('#intro').style.opacity != 0 && /Space|Enter|Escape|KeyE/.test(e.code) && !e.repeat) { e.preventDefault(); endIntro(); } });
function pause(on) { if (mode != 'game' || noteOpen) return; if (on && (G.endT || !$('#choice').hidden || !$('#intro').hidden)) return; paused = on; show('#pause', on); G.frozen = on; if (on) { I.release(); $('#pnote').textContent = room.kind == 'solo' ? '' : `La partida sigue mientras estás aquí. Código de la sala: ${room.code}`; $('#resume').focus({ preventScroll: true }); } else { I.read(); I.grab(); } }
$('#resume').onclick = () => pause(false); $('#quit').onclick = () => { show('#pause', false); quit(); }; $('#pset').onclick = () => { setFrom = 'pause'; show('#pause', false); show('#menu'); pane('#mset'); };
function quit() { G.stop(); I.on = false; I.release(); paused = false; leaveRoom(); pane('#m0'); }
function openNote(n) { noteOpen = true; G.frozen = true; $('#note h2').textContent = n.t; $('#note p').textContent = n.x; show('#note'); A.play('pick', { v: .3, r: 1.3 }); if (I.touch === false && !I.lock) $('#note button').focus({ preventScroll: true }); }
function closeNote() { noteOpen = false; G.frozen = false; show('#note', false); I.read(); }
$('#note button').onclick = closeNote; $('#note').onclick = e => { if (e.target.id == 'note') closeNote(); };
$$('#choice button').forEach(b => b.onclick = () => { $$('#choice button').forEach(x => x.classList.toggle('sel', x == b)); G.act('choose', +b.dataset.c); A.play('ui', { v: .5 }); });
const ENDS = { 1: ['Salvados', 'Los cuatro nombres vuelven a estar en alguna parte. La casa ya no cuenta.'], 2: ['Salvado', 'Has salido. Los demás siguen escondidos, y ahora cuentan contigo.'], 4: ['Se la queda otro', ''], 3: ['Diez', 'Nadie os encontró. Nadie os buscó.'] };
function ending(e, mine, st, who) {
  G.stop(); I.on = false; I.release(); const k = e == 2 && !mine ? 4 : e, [h, tx] = ENDS[k]; $('#end h2').textContent = h; $('#etxt').textContent = k == 4 ? `${who} dijo «por mí el primero». Vosotros os la quedáis.` : tx; const dl = $('#estat'); dl.textContent = ''; const s = Math.round((performance.now() - st.t0) / 1000); for (const [a, b] of [['Tiempo', `${s / 60 | 0} min ${s % 60} s`], ['Veces atrapado', st.cap], ['Objetos encontrados', st.items], ['Rescates', st.res]]) { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; dl.append(x, y); } mode = 'end'; document.body.classList.add('end'); $('#subs').textContent = ''; show('#end'); show('#pause', false); closeNote(); R.fx.black = 1;
}
$('#again').onclick = async () => { document.body.classList.remove('end'); show('#end', false); if (!room || room.closed) return leaveRoom(); show('#lobby'); announce(); room.late = N.roster(room).some(p => !p.me && p.d.w && !p.d.w.e); await lobbyScene(); }; $('#tomenu').onclick = () => { document.body.classList.remove('end'); show('#end', false); leaveRoom(); pane('#m0'); };

// ---------- subtítulos ----------
function subtitle(who, text, dur, d, key) { const box = $('#subs'), p = document.createElement('p'); p.className = who == 'Amparo' ? 'Amparo' : /^Niñ/.test(who) ? 'kid' : ''; if (who) { const b = document.createElement('b'); b.textContent = who + (d > 9 ? ' (lejos)' : '') + ': '; p.append(b); } p.append(text); box.append(p); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => p.remove(), Math.max(1600, dur * 1000 + 500)); }

// ---------- ajustes y micrófono ----------
const bind = (id, k, f) => { const e = $(id), c = e.type == 'checkbox'; c ? e.checked = cfg[k] : e.value = cfg[k]; e.oninput = () => { cfg[k] = c ? e.checked : e.type == 'range' ? +e.value : e.value; save(); f && f(cfg[k]); }; };
bind('#sq', 'q', v => R && R.setQ(v)); bind('#ss', 's', v => I && (I.sens = v)); bind('#sv', 'v', v => A.volume(v)); bind('#sb', 'bri'); bind('#st', 'st', v => A.S.subs = v); bind('#sl', 'sl'); bind('#sm', 'sm', v => mic(v));
let an = null, ab = null, ms = null; async function mic(on) { if (!on) { ms && ms.getTracks().forEach(x => x.stop()); ms = an = null; G && (G.mic = null); return; } try { ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); const s = A.ctx().createMediaStreamSource(ms); an = A.ctx().createAnalyser(); an.fftSize = 1024; s.connect(an); ab = new Float32Array(1024); if (mode == 'game') G.mic = micLevel; } catch (e) { cfg.sm = false; save(); $('#sm').checked = false; $('#mnote').textContent = 'El micrófono no está disponible ahora. Si acabas de dar permiso, vuelve a marcar la casilla. Puedes jugar igual sin él.'; } }
const micLevel = () => { if (!an) return 0; an.getFloatTimeDomainData(ab); let s = 0; for (const x of ab) s += x * x; return Math.sqrt(s / ab.length); };

// ---------- ciclo ----------
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; const dt = Math.min(.1, Math.max(.001, raw)); if (mode == 'menu') { t += dt; menuStep(dt); } else if (mode == 'lobby') { t += dt; lobbyStep(dt); }
  else if (mode == 'game') { if (noteOpen && (I.hit.has('e') || I.hit.has('esc'))) { I.hit.clear(); closeNote(); } if (!(paused && room.kind == 'solo')) { t += dt; G.R.fx.expo = cfg.bri; G.update(dt, t); if (mode == 'game') W.update(dt, t, R.cam, G.S, cfg.sl); } else { I.read(); G.last = performance.now(); } }
  R.draw(raw, t);
}
boot();
