/* Wayne's Gym: how browsers find and talk to each other. No accounts.
   First choice is a direct connection (WebRTC, introduced by PeerJS). When two networks won't allow that, messages go
   through a free public relay instead, scrambled with a key made from the room code.
   One browser holds the room. If it drops out, another takes over; if two ever hold the same room, they merge. */
const ROOM = { prefix: 'waynes-gym-wf-', max: 6, version: 2, relays: ['wss://broker.emqx.io:8084/mqtt', 'wss://mqtt.eclipseprojects.io/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], ...window.WAYNE_ROOM };
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');

// just enough MQTT to publish and subscribe over a web socket
class Relay {
  constructor(url, on) { this.on = on; this.ready = false; this.buf = new Uint8Array(0); this.id = 1; this.subs = []; this.dead = false; this.url = url; this.dial() }
  dial() { if (this.dead) return; let s; try { s = this.ws = new WebSocket(this.url, 'mqtt') } catch { return } s.binaryType = 'arraybuffer'; s.onopen = () => this.raw(0x10, [...this.str('MQTT'), 4, 2, 0, 40, ...this.str('wg' + rid(14))]); s.onmessage = e => this.read(new Uint8Array(e.data)); s.onerror = () => {}; s.onclose = () => { if (this.ws !== s) return; this.ready = false; clearInterval(this.ping); if (!this.dead) setTimeout(() => this.dial(), 3000) } }
  str(t) { const b = new TextEncoder().encode(t); return [b.length >> 8, b.length & 255, ...b] }
  raw(type, body) { if (this.ws?.readyState !== 1) return; let n = body.length; const h = [type]; do { let d = n % 128; n = n >> 7; if (n) d |= 128; h.push(d) } while (n); const o = new Uint8Array(h.length + body.length); o.set(h); o.set(body, h.length); this.ws.send(o) }
  sub(t) { this.subs.push(t); if (this.ready) this.raw(0x82, [0, this.id++ & 255 || 1, ...this.str(t), 0]) }
  pub(t, b) { if (!this.ready || this.ws.bufferedAmount > 60000) return false; const h = this.str(t), o = new Uint8Array(h.length + b.length); o.set(h); o.set(b, h.length); this.raw(0x30, o); return true }
  read(b) { const a = new Uint8Array(this.buf.length + b.length); a.set(this.buf); a.set(b, this.buf.length); let p = 0; for (;;) { if (a.length - p < 2) break; let n = 0, m = 1, i = p + 1, d; do { if (i >= a.length) { n = -1; break } d = a[i++]; n += (d & 127) * m; m *= 128 } while (d & 128); if (n < 0 || a.length < i + n) break; const q = a.subarray(i, i + n), t = a[p] >> 4; p = i + n; if (t === 2 && q[1] === 0) { this.ready = true; this.ping = setInterval(() => this.raw(0xc0, []), 20000); const S = this.subs; this.subs = []; S.forEach(x => this.sub(x)); this.on.ready?.() } else if (t === 3) { const l = q[0] << 8 | q[1]; this.on.data(new TextDecoder().decode(q.subarray(2, 2 + l)), q.slice(2 + l)) } } this.buf = a.slice(p) }
  close() { this.dead = true; this.ready = false; clearInterval(this.ping); const s = this.ws; setTimeout(() => s?.close(), 150) }
}
// a room's worth of relay traffic, unreadable without the code
class Lock {
  static async of(code) { const h = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t + ROOM.prefix + code))), l = new Lock(); l.key = await crypto.subtle.importKey('raw', await h('key'), 'AES-GCM', false, ['encrypt', 'decrypt']); l.base = 'wgym/' + [...(await h('topic')).slice(0, 10)].map(x => x.toString(16).padStart(2, '0')).join(''); return l }
  async seal(o) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, new TextEncoder().encode(JSON.stringify(o)))), r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return r }
  async open(b) { try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, this.key, b.slice(12)))) } catch { return null } }
}
// looks like a direct connection to the rest of the code
class Via { constructor(relay, lock, to, me) { Object.assign(this, { relay, lock, to, me, via: 1, open: true, line: Promise.resolve(), sent: {}, n: 0 }) }
  send(m) { if (!this.open) return; if (m.k === 's') { const t = Date.now(); if (t - (this.sent[m.i] || 0) < 130) return; this.sent[m.i] = t } this.line = this.line.then(async () => this.relay.pub(this.lock.base + '/' + this.to, await this.lock.seal({ f: this.me, m }))).catch(() => {}) }
  close() { this.open = false } }

class Link {
  constructor(on) { this.on = on; this.role = 'off'; this.conns = new Map(); this.run = 0; this.me = rid(6); this.peer = null; this.relays = []; this.vias = new Map(); this.how = '';
    setInterval(() => this.beat(), 2000); let hid = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = Date.now(); return } if (hid && Date.now() - hid > 4000 && this.role !== 'off') this.wake(); hid = 0 }); addEventListener('online', () => this.role !== 'off' && this.wake()) }
  // phones pause a page when you switch apps, which quietly drops everyone: on the way back, find the room again
  wake() { if (this.role === 'finding') return this.open(this.code, false); const L = [...this.conns.values()], fresh = L.some(q => q.open && !q.via && q.dataChannel?.readyState === 'open' && Date.now() - q.seen < 4500); if (this.role === 'host' && fresh && !this.peer?.disconnected) return; if (this.role === 'guest' && Date.now() - this.last < 4500) return; this.on.state('again'); this.open(this.code, false) }
  async open(code, first) { const run = ++this.run; this.close(); this.code = code; this.role = 'finding'; this.on.state('finding'); let stuck = 0, off = 0; const t0 = Date.now(); this.lock = await Lock.of(code); if (run !== this.run) return; this.relays = ROOM.relays.map(u => { const r = new Relay(u, { ready: () => r.wake?.(), data: (t, b) => this.heard(r, t, b, run) }); return r });
    for (let n = 0; run === this.run; n++) {
      const claim = first ? n % 2 === 0 : n % 2 === 1, got = await (claim ? this.claim(run) : this.connect(run)); if (run !== this.run || got === 'ok') return; if (got === 'full') return this.stop('full');
      if (got === 'slow') stuck++; if (got === 'offline' && ++off > 4) return this.stop('offline'); if (Date.now() - t0 > 90000) return this.stop('blocked'); if (stuck === 2) this.on.state('stuck');
      await new Promise(f => setTimeout(f, got === 'offline' ? 1200 : 200 + Math.random() * 500)) } }
  stop(s) { this.role = 'off'; this.close(); this.on.state(s) }
  async heard(r, topic, b, run) { const o = await this.lock.open(b); if (!o || run !== this.run || o.f === this.me || !o.m) return; const m = o.m;
    if (m.k === 'beacon') { if (this.role === 'host' && (m.n > this.conns.size || m.n === this.conns.size && o.f < this.me)) { this.on.state('again'); this.open(this.code, false) } return }
    if (this.role === 'host') { const id = r.url + o.f; let q = this.vias.get(id); if (!q) this.vias.set(id, q = new Via(r, this.lock, o.f, this.me)); const now = this.conns.get(o.f); if (m.k === 'hello' && now && !now.via && now.open && Date.now() - now.seen < 4000) return; q.open = true; this.fromGuest(q, m) } else this.reply?.(r, o.f, m) }
  holding(run, peer, how) { this.peer = peer; this.role = 'host'; this.how = how; this.last = Date.now(); for (const r of this.relays) r.sub(this.lock.base + '/h'); this.on.state('host') }
  make(id) { return id ? new Peer(id, ROOM.server) : new Peer(ROOM.server) }
  claim(run) { return new Promise(done => { const p = this.make(ROOM.prefix + this.code); let over = false; const end = v => { if (over) return; over = true; clearTimeout(t); if (v === 'offline' && this.relays.some(r => r.ready) && run === this.run) { p.destroy(); this.holding(run, null, 'relay'); return done('ok') } if (v !== 'ok' || run !== this.run) p.destroy(); done(v) }, t = setTimeout(() => end('offline'), 7000);
    p.on('error', e => { if (this.peer === p) { if (e.type === 'unavailable-id' && run === this.run) { this.on.state('again'); this.open(this.code, false) } return } end(e.type === 'unavailable-id' ? 'taken' : 'offline') });
    p.on('open', () => { if (this.peer === p || over) return; if (run !== this.run) return end('old'); this.holding(run, p, 'direct'); end('ok') });
    p.on('disconnected', () => { if (this.peer === p && !p.destroyed) setTimeout(() => { if (this.peer === p && !p.destroyed && p.disconnected) p.reconnect() }, 1500) });
    p.on('connection', q => { q.on('data', m => this.fromGuest(q, m)); q.on('close', () => this.lost(q)); q.on('error', () => this.lost(q)) }) }) }
  connect(run) { return new Promise(done => { const p = this.make(); let q = null, open = false, over = false, a = null, b = null, began = false; const hello = () => ({ k: 'hello', v: ROOM.version, i: this.me, ...this.on.hello() });
    const end = v => { if (over) return; over = true; clearTimeout(t); clearTimeout(t2); clearTimeout(t3); this.reply = null; for (const r of this.relays) r.wake = null; if (v !== 'ok' || run !== this.run || this.up !== q) p.destroy(); done(v) };
    const both = () => { if (a && b) end(a === 'none' || a === 'offline' && this.relays.some(r => r.ready) ? 'none' : a) }, direct = v => { a ??= v; relay(); both() };
    const joined = (up, m, how) => { if (over || run !== this.run) return; this.peer = how === 'direct' ? p : null; this.up = up; this.role = 'guest'; this.how = how; this.last = Date.now(); if (how !== 'direct') this.reply = null; end('ok'); if (how === 'relay') this.reply = (r, f, x) => { if (r === up.relay && f === up.host) { this.last = Date.now(); if (x.k === 'closed') this.again(); else if (x.k !== 'welcome') this.on.data(x) } }; this.on.state('guest'); this.on.welcome(m) };
    // the relay gets its turn if the direct route has not worked after a moment
    const relay = () => { if (began || over) return; began = true; let i = 0; for (const r of this.relays) { r.sub(this.lock.base + '/' + this.me); r.wake = () => ask(r) } this.reply = (r, f, m) => { if (m.k === 'welcome') joined(Object.assign(new Via(r, this.lock, 'h', this.me), { host: f }), m, 'relay'); else if (m.k === 'full') end('full') }; const asked = new Set(), ask = r => { if (over || asked.has(r) || !r.ready) return; asked.add(r); setTimeout(() => { if (!over) new Via(r, this.lock, 'h', this.me).send(hello()) }, 60 + 1400 * i++) }; this.relays.forEach(ask); clearTimeout(t3); t3 = setTimeout(() => { b = 'none'; both() }, 5200) };
    let t = setTimeout(() => direct(open ? 'slow' : 'offline'), 9000), t2 = setTimeout(relay, 2800), t3 = 0;
    p.on('error', e => { if (this.peer === p || over) return; direct(e.type === 'peer-unavailable' ? 'none' : open ? 'slow' : 'offline') });
    p.on('open', () => { if (this.peer === p || over) return; open = true; q = p.connect(ROOM.prefix + this.code, { serialization: 'json', reliable: true }); q.on('open', () => over || q.send(hello()));
      q.on('data', m => { if (run !== this.run) return; if (m?.k === 'welcome') joined(q, m, 'direct'); else if (m?.k === 'full') end('full'); else if (this.up === q) { this.last = Date.now(); this.on.data(m) } });
      q.on('close', () => { if (this.up === q && run === this.run) this.again(); else direct('slow') }) }) }) }
  again() { if (this.role !== 'guest' && this.role !== 'host') return; this.on.state('again'); const i = this.on.order(), run = this.run; this.role = 'finding'; setTimeout(() => { if (run === this.run) this.open(this.code, i === 0) }, 200 + i * 700) }
  fromGuest(q, m) { if (!m || typeof m !== 'object' || this.role !== 'host') return; q.seen = Date.now();
    if (m.k === 'hello') { if (typeof m.i !== 'string') return; const i = m.i.slice(0, 12); if (i === this.me) return q.close(); if (m.v !== ROOM.version || this.conns.size >= ROOM.max - 1 && !this.conns.has(i)) { q.send({ k: 'full' }); return setTimeout(() => q.close(), 500) } const old = this.conns.get(i), back = !!old; if (old && old !== q) { old.who = null; old.close() } q.who = i; this.conns.set(i, q); q.send({ ...this.on.world(), k: 'welcome' }); this.pass({ ...m, k: 'in', i }, i); return this.on.data({ ...m, k: 'in', i }) }
    if (!q.who) { if (q.via) q.send({ k: 'closed' }); return } if (m.k === 'in' || m.k === 'out' || m.k === 'welcome') return; m.i = q.who; if (m.k === 'h') return; if (m.to && m.to !== this.me) return this.put(this.conns.get(m.to), m); if (!m.to) this.pass(m, q.who); this.on.data(m); if (m.k === 'bye') { this.conns.delete(q.who); q.who = null } }
  lost(q) { const i = q.who; if (!i || this.conns.get(i) !== q) return; this.conns.delete(i); q.who = null; this.pass({ k: 'out', i }); this.on.data({ k: 'out', i }) }
  put(q, m) { if (!q?.open) return; if (m.k === 's' && (q.dataChannel?.bufferedAmount || 0) > 60000) return; try { q.send(m) } catch {} }
  pass(m, but) { for (const [i, q] of this.conns) if (i !== but) this.put(q, m) }
  send(m) { m.i = this.me; if (this.role === 'host') m.to ? this.put(this.conns.get(m.to), m) : this.pass(m); else if (this.role === 'guest') this.put(this.up, m) }
  beat() { const now = Date.now(); if (this.role === 'host') { this.pass({ k: 'h' }); if ((this.tick = (this.tick || 0) + 1) % 3 === 0) for (const r of this.relays) if (r.ready) new Via(r, this.lock, 'h', this.me).send({ k: 'beacon', n: this.conns.size }); for (const q of [...this.conns.values()]) if (now - q.seen > 20000) { q.close(); this.lost(q) } } else if (this.role === 'guest') { this.put(this.up, { k: 'h' }); if (now - this.last > 9000) { this.up?.close(); if (this.role === 'guest') this.again() } } }
  close() { const p = this.peer; this.peer = this.up = this.reply = null; for (const q of this.conns.values()) q.who = null; this.conns.clear(); this.vias.clear(); for (const r of this.relays) { r.on = { data() {} }; r.close() } this.relays = []; p?.destroy() }
  leave() { if (this.role !== 'off') this.send({ k: 'bye' }); this.run++; this.role = 'off'; const R = this.relays; this.relays = []; setTimeout(() => R.forEach(r => r.close()), 300); this.close() }
}
