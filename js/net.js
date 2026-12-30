// Red. Tres transportes con la misma interfaz: sala del artefacto (claude.ai), PeerJS (alojado por tu cuenta) y BroadcastChannel (pruebas).
// Cada participante publica un objeto con su estado absoluto; nadie depende de que llegue un mensaje concreto.
export const MAX = 4;
const ID = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return Array.from(a, x => (x % 36).toString(36)).join(''); };
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const newCode = () => { const a = new Uint8Array(4); crypto.getRandomValues(a); return Array.from(a, x => AB[x % 24]).join(''); };
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

class Base {
  constructor() { this.me = ID(); this.mine = { i: this.me }; this.map = new Map(); this.closed = false; this.onlost = null; }
  /** [{id, me, d, t}] ; t = instante local del último cambio */
  peers() { const o = [{ id: this.me, me: true, d: this.mine, t: performance.now() }]; for (const [id, p] of this.map) o.push({ id, me: false, d: p.d, t: p.t }); return o; }
  set(patch) { for (const k in patch) { if (patch[k] === null) delete this.mine[k]; else this.mine[k] = patch[k]; } this.dirty = true; this.flush(); }
  flush() { }
  got(id, d) { if (id == this.me || !d || typeof d != 'object') return; this.map.set(id, { d, t: performance.now() }); }
  leave() { this.closed = true; }
}

// ---- sala del artefacto ----
let ns; export const claudeRoom = () => ns ||= (async () => { try { if (!window.claude || !window.claude.use) return null; return await window.claude.use('room'); } catch { return null; } })();
class ClaudeRoom extends Base {
  constructor() { super(); this.kind = 'claude'; }
  async open(code) {
    const room = await claudeRoom(); if (!room) throw Object.assign(new Error('no-room'), { code: 'none' });
    this.name = 'casa-' + code.toLowerCase(); let first; const ready = new Promise(ok => first = ok); await this.link(room, first);
    await Promise.race([ready, new Promise(ok => setTimeout(ok, 1500))]); await new Promise(ok => setTimeout(ok, 1500)); return this; // los demás tardan un segundo en responder
  }
  /** Entra en la sala con nombre; si falla por algo pasajero, insiste. */
  async link(room, first) {
    for (let i = 0; ; i++) { try { this.r = await room.join(this.name); break; } catch (e) { if (this.closed || i >= 3 || !/^(upstream_error|limit_reached)$/.test(e && e.code)) throw e; await new Promise(ok => setTimeout(ok, 700 * (i + 1))); } }
    if (this.closed) { this.r.leave().catch(() => { }); return; } this.last = null; this.flush();
    // la etiqueta que da la plataforma solo sirve para casar entradas y salidas; el juego usa la identidad que cada uno publica en `i`
    this.r.onPeers(ch => {
      const seen = new Set();
      for (const p of ch.peers) { if (p.sameTab) continue; const d = p.presence || {}, id = typeof d.i == 'string' ? d.i.slice(0, 24) : p.peer; seen.add(id); const o = this.map.get(id); if (!o || o.src !== p.presence) this.map.set(id, { d, t: performance.now(), src: p.presence }); }
      for (const id of [...this.map.keys()]) if (!seen.has(id)) this.map.delete(id); first();
    }, e => { if (this.closed) return; const lost = () => this.onlost && this.onlost(e.code); if (/^(upstream_error|limit_reached)$/.test(e.code)) this.link(room, first).catch(lost); else lost(); });
  }
  flush() { if (this.closed || !this.r) return; this.r.presence(Object.fromEntries([...Object.entries(this.mine), ...(this.last || []).filter(k => !(k in this.mine)).map(k => [k, null])])).catch(() => { }); this.last = Object.keys(this.mine); }
  leave() { super.leave(); this.r && this.r.leave().catch(() => { }); }
}

// ---- misma máquina ----
class Local extends Base {
  constructor() { super(); this.kind = 'local'; }
  async open(code) {
    this.c = new BroadcastChannel('cuenta10-' + code); this.c.onmessage = e => { const m = e.data; if (m.bye) this.map.delete(m.id); else { this.got(m.id, m.d); if (m.hi) this.post(); } };
    this.tm = setInterval(() => { this.post(); const n = performance.now(); for (const [id, p] of this.map) if (n - p.t > 7000) this.map.delete(id); }, 1000); this.c.postMessage({ id: this.me, d: {}, hi: 1 }); await new Promise(ok => setTimeout(ok, 350)); addEventListener('pagehide', () => this.leave()); return this;
  }
  post() { if (!this.closed) this.c.postMessage({ id: this.me, d: this.mine }); }
  flush() { const n = performance.now(); if (n - (this.lt || 0) > 45) { this.lt = n; this.post(); } }
  leave() { if (this.closed) return; this.c.postMessage({ id: this.me, bye: 1 }); super.leave(); clearInterval(this.tm); this.c.close(); }
}

// ---- PeerJS: estrella con relevo si cae el centro ----
class P2P extends Base {
  constructor() { super(); this.kind = 'p2p'; this.con = new Map(); }
  async open(code, create) { if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); this.code = code; await (create ? this.hub() : this.spoke()); this.tm = setInterval(() => this.pump(), 66); addEventListener('pagehide', () => this.leave()); return this; }
  mk(id) { const q = new URLSearchParams(location.search).get('peer'); const o = q ? { host: q.split(':')[0], port: +q.split(':')[1] || 443, path: '/', secure: !/^(localhost|127)/.test(q) } : {}; return id ? new window.Peer(id, o) : new window.Peer(o); }
  hub() { return new Promise((ok, no) => { const p = this.p = this.mk('cuenta10-' + this.code.toLowerCase()); const t = setTimeout(() => no(Object.assign(new Error('t'), { code: 'timeout' })), 12000); p.on('open', () => { clearTimeout(t); this.isHub = true; if (this.map.size) this.healed = performance.now(); ok(); }); p.on('error', e => { clearTimeout(t); no(Object.assign(e, { code: e.type })); }); p.on('disconnected', () => { if (!this.closed) try { p.reconnect(); } catch { } }); p.on('connection', c => { c.on('data', m => { if (!m || typeof m.id != 'string') return; if (!this.con.has(m.id) && this.con.size >= 8) return c.close(); this.con.set(m.id, c); this.got(m.id, m.d); }); c.on('close', () => { for (const [id, q] of this.con) if (q == c) { this.con.delete(id); this.map.delete(id); } }); }); }); }
  spoke() { return new Promise((ok, no) => { const p = this.p = this.mk(); const t = setTimeout(() => no(Object.assign(new Error('t'), { code: 'timeout' })), 12000); p.on('error', e => { clearTimeout(t); no(Object.assign(e, { code: e.type })); }); p.on('open', () => { const c = this.c = p.connect('cuenta10-' + this.code.toLowerCase(), { reliable: true }); c.on('open', () => { clearTimeout(t); this.isHub = false; c.send({ id: this.me, d: this.mine }); }); c.on('data', m => { if (!m.all) return; const s = new Set(); for (const [id, d] of m.all) { s.add(id); const o = this.map.get(id); if (!o || JSON.stringify(o.d) != JSON.stringify(d)) this.got(id, d); } for (const id of [...this.map.keys()]) if (!s.has(id)) this.map.delete(id); ok(); }); c.on('close', () => { if (!this.closed) this.heal(); }); }); }); }
  async heal() { const ids = [this.me, ...this.map.keys()].sort(), k = ids.indexOf(this.me); for (let i = 0; i < 6 && !this.closed; i++) { await new Promise(r => setTimeout(r, 600 + k * 900 + i * 400)); try { this.p.destroy(); } catch { } try { await (i % 2 == 0 && k == 0 ? this.hub() : this.spoke()); return; } catch { try { await this.hub(); return; } catch { } } } this.onlost && this.onlost('lost'); }
  pump() { if (this.closed) return; if (this.isHub) { if (this.healed && performance.now() - this.healed > 5000) { this.healed = 0; for (const id of [...this.map.keys()]) if (!this.con.has(id)) this.map.delete(id); } const all = [[this.me, this.mine], ...[...this.map].map(([i, p]) => [i, p.d])], m = { all }; for (const c of new Set(this.con.values())) if (c.open && (!c.dataChannel || c.dataChannel.bufferedAmount < 65536)) c.send(m); } else if (this.c && this.c.open && this.dirty) { this.dirty = false; this.c.send({ id: this.me, d: this.mine }); } }
  leave() { super.leave(); clearInterval(this.tm); try { this.p && this.p.destroy(); } catch { } }
}
class Solo extends Base { constructor() { super(); this.kind = 'solo'; } async open() { return this; } }

export async function kind() { const q = new URLSearchParams(location.search).get('net'); if (q) return q; if (await Promise.race([claudeRoom(), new Promise(ok => setTimeout(() => ok(null), 15000))])) return 'claude'; return window.claude && window.claude.use ? 'none' : 'p2p'; }
/** Abre una sala. Lanza un error con .code si no se puede. */
export async function connect(code, create, k) {
  if (!code) return new Solo().open(); k ||= await kind(); const N = { claude: ClaudeRoom, bc: Local, p2p: P2P }[k]; if (!N) throw Object.assign(new Error('none'), { code: 'none' });
  const r = await new N().open(code, create), others = () => r.peers().filter(p => !p.me && p.d.n !== undefined);
  const lim = performance.now() + 2000; if (!create) while (performance.now() < lim && !others().length) await new Promise(ok => setTimeout(ok, 120)); // da tiempo a que contesten
  const o = others();
  if (o.length >= MAX) { r.leave(); throw Object.assign(new Error('full'), { code: 'full' }); }
  r.created = !!create; r.order = o.length ? Math.max(...o.map(p => p.d.o || 0)) + 1 : create ? 0 : 100; return r;
}
/** Participantes válidos ordenados por llegada. */
export const roster = r => r.peers().filter(p => p.d && p.d.n !== undefined).sort((a, b) => (a.d.o - b.d.o) || (a.id < b.id ? -1 : 1)).slice(0, MAX);
