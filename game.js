/* Wayne's Gym: the game that runs inside the 3D floor guide.
   index.html builds the room, the machines and Wayne, then calls WayneGame(c) with everything the game needs.
   Plan coordinates are metres [x, y] on the floor, h is height. In three.js that point is (x, h, -y). */
window.WayneGame = c => {
const {T, S, by, HEVY, H, OUT, MEZ, BLOCK, W, D, G, scene, cam, R, ctl, me, rig, ring, sun, F, hits, MV, EX, VIEW} = c;
const $ = i => document.getElementById(i), body = document.body;
const esc = s => String(s).replace(/[&<>"']/g, q => '&#' + q.charCodeAt(0) + ';');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) };
const bump = (x, m, w) => Math.exp(-(((x - m) / w) ** 2));
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const cap = s => s[0].toUpperCase() + s.slice(1), me1 = () => net?.name || cap(st.who), rest3 = () => ['wayne', 'liam', 'chris'].filter(n => n !== st.who);
const kgText = n => Math.round(n).toLocaleString('en-AU') + ' kg';

/* ---------- saved progress ---------- */
const PARTS = ['Arms', 'Chest', 'Back', 'Shoulders', 'Legs', 'Core'];
const fresh = () => ({ v: 1, xp: 0, lvl: 1, coins: 6, energy: 70, belly: 0, part: Object.fromEntries(PARTS.map(p => [p, 0])),
  kg: 0, run: 0, ate: 0, cardio: 0, sets: {}, used: [], shakers: [], tidy: [], stairs: 0, mirror: 0, sizes: [], done: [], track: null, load: 1, sound: true, music: true, tune: 0, who: 'wayne', own: ['grey'], wear: { shirt: 'grey', hat: '', eyes: '', neck: '', back: '' }, met: [], duels: 0, lvlBaz: 0, races: 0, best: 0, perf: 0, reps: 0, sweat: 0, day: null, streak: 0, seen: 0, goals: 0, wipes: 0, golf: 0, trip: 0, ny: 0, fuel: 60, lap: 0, laps: 0, kwins: 0, kraces: 0, pb: {}, tries: 0, goods: 0 });
let st = fresh();
const adopt = o => { if (o && o.v === 1) { const f = fresh(); st = { ...f, ...o, part: { ...f.part, ...o.part }, wear: { ...f.wear, ...o.wear } } } };
const SITE = !!window.WayneNet; let slot = 'wf-game';
const loadSlot = who => { slot = 'wf-' + who; st = fresh(); try { const own = localStorage.getItem(slot), old = JSON.parse(localStorage.getItem('wf-game')); if (own) adopt(JSON.parse(own)); else if (old?.who === who) adopt(old) } catch {} st.who = who };
if (!SITE) try { adopt(JSON.parse(localStorage.getItem('wf-game'))) } catch {}
adopt(window.claude?.hot?.data?.wf);
let played = st.run > 5 || st.xp > 0, dirtySave = 0;
const save = () => { dirtySave = 0; try { localStorage.setItem(slot, JSON.stringify(st)) } catch {} };
window.claude?.hot?.snapshot?.(() => ({ wf: st }));

/* ---------- sound: all made here with Web Audio ---------- */
let ac = null, out = null, mus = null, nz = null, beatAt = 0, beatN = 0;
function audio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try { ac = new A() } catch { return }
  out = ac.createGain(); mus = ac.createGain(); const lim = ac.createDynamicsCompressor(); mus.connect(out); out.connect(lim); lim.connect(ac.destination);
  nz = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const q = nz.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1;
  levels();
}
function levels() { if (!ac) return; out.gain.value = st.sound ? .8 : 0; mus.gain.value = st.music ? (party > 0 ? .5 : .24) : 0 }
function tone(f, d, { v = .2, type = 'sine', at = 0, to = 0, bus = out } = {}) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(bus); o.start(t); o.stop(t + d + .02);
}
function hiss(d, { v = .2, f = 1500, q = 1, type = 'bandpass', at = 0, bus = out } = {}) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter();
  s.buffer = nz; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(b).connect(g).connect(bus); s.start(t, Math.random() * .5, d + .02);
}
const sfx = {
  step: () => hiss(.07, { v: size > 1.3 ? .5 : .1, f: size > 1.3 ? 130 : 420 }),
  stomp: () => { tone(70, .22, { v: .4, to: 38 }) },
  clank: () => { for (const f of [1180, 1770, 2630]) tone(f, .16, { v: .05, type: 'triangle' }); hiss(.06, { v: .2, f: 2600 }) },
  perfect: () => { sfx.clank(); tone(784, .16, { v: .13, type: 'triangle' }); tone(1175, .22, { v: .13, type: 'triangle', at: .07 }) },
  miss: () => tone(190, .28, { v: .16, type: 'sawtooth', to: 90 }),
  tap: () => hiss(.05, { v: .16, f: 900 }), punch: () => { tone(120, .13, { v: .35, to: 50 }); hiss(.06, { v: .25, f: 700 }) },
  coin: () => { tone(988, .07, { v: .1, type: 'square' }); tone(1319, .2, { v: .1, type: 'square', at: .07 }) },
  set: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { v: .13, type: 'triangle', at: i * .08 })),
  win: () => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .4, { v: .14, type: 'triangle', at: i * .09 })); hiss(1.6, { v: .13, f: 1300, q: .4, at: .3 }) },
  vend: () => { hiss(.5, { v: .07, f: 240 }); tone(150, .14, { v: .4, to: 60, at: .55 }); hiss(.1, { v: .3, f: 500, at: .55 }) },
  bite: () => [0, .22, .44].forEach(t => hiss(.08, { v: .2, f: 1900, at: t })), jump: () => tone(230, .16, { v: .09, to: 480, type: 'triangle' }),
  grow: () => tone(110, .9, { v: .2, to: 660, type: 'sawtooth' }), shrink: () => tone(880, .8, { v: .16, to: 130, type: 'triangle' }),
  huff: () => hiss(.4, { v: .16, f: 620, q: .8 }), heart: () => { tone(62, .16, { v: .5, to: 40 }); tone(55, .18, { v: .4, to: 36, at: .2 }) }, beep: hi => tone(hi ? 1200 : 640, hi ? .5 : .16, { v: .16, type: 'square' }), cheer: () => { hiss(1.3, { v: .2, f: 1200, q: .4 }); hiss(1, { v: .14, f: 2100, q: .6, at: .1 }) }, plate: () => { sfx.clank(); tone(210, .2, { v: .2, type: 'triangle', to: 120 }) }, pin: () => { tone(2100, .05, { v: .12, type: 'square' }); tone(900, .08, { v: .16, type: 'triangle', at: .05 }) },
  pick: () => tone(660, .12, { v: .12, to: 990, type: 'triangle' })
};
// a small 117 bpm loop: 117 was Wayne's average heart rate
const TUNES = [{ n: 'Pump', r: [55, 55, 65.4, 49], b: [0, 3, 6, 10, 11, 14], w: 'sawtooth', l: [12, 15, 19, 22, 24] }, { n: 'Disco', r: [58.3, 49, 51.9, 65.4], b: [0, 2, 4, 6, 8, 10, 12, 14], w: 'square', l: [12, 16, 19, 23, 24] }, { n: 'Chill', r: [43.7, 55, 49, 41.2], b: [0, 7, 10], w: 'triangle', l: [12, 14, 19, 21, 26] }];
function music() {
  if (!ac || !st.music || !st.sound || ac.state !== 'running') { beatAt = 0; return }
  const s16 = 60 / 117 / 4; if (!beatAt || beatAt < ac.currentTime - .3) { beatAt = ac.currentTime + .06 }
  while (beatAt < ac.currentTime + .25) {
    const at = Math.max(0, beatAt - ac.currentTime), n = beatN++ % 64, k = n % 16, bar = n >> 4, root = TUNES[st.tune].r[bar], o = { at, bus: mus };
    if (st.tune === 2 ? k === 0 || k === 10 : k % 4 === 0) tone(135, .2, { ...o, v: .75, to: 42 });
    if (k % 8 === 4) hiss(.13, { ...o, v: .3, f: 1700, q: .7 });
    if (k % 4 === 2) hiss(.04, { ...o, v: .13, f: 8000, type: 'highpass' });
    const U = TUNES[st.tune]; if (U.b.includes(k)) tone(root * (st.tune === 1 ? k % 4 === 2 ? 2 : 1 : k === 11 ? 2 : 1), st.tune === 2 ? .5 : .17, { ...o, v: .4, type: U.w });
    if (busy() || party > 0) { const m = U.l[(n * 7 + bar) % 5]; if (k % 3 === 0) tone(root * 2 ** (m / 12) * 2, .13, { ...o, v: .07, type: 'square' }) }
    beatAt += s16;
  }
}
setInterval(() => { if (on && !document.hidden) music() }, 90);

/* ---------- where he can walk ---------- */
let lot = null, lotOn = false; const isLot = (x, y) => x < -.4 || y < -.5; // out: he is in the car park
const cell = (g, x, y) => { // smooth reading of the walkable grid, so walls feel straight
  if (lotOn && lot) return g === c.reach[0] ? lot.free(x, y) : 0; const a = x / G, b = y / G, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; if (i < 0 || j < 0 || i >= W - 1 || j >= D - 1) return 0;
  const k = j * W + i; return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + W] * (1 - u) + g[k + W + 1] * u) * v };
const within = (x, y, a, b, p, q) => x >= a && x <= b && y >= p && y <= q;
// every height you could stand at above [x, y]
function heights(x, y) {
  const o = [];
  if (cell(c.reach[0], x, y) > .5) o.push(0); if (cell(c.reach[1], x, y) > .5) o.push(H);
  if (within(x, y, 6.6, 10.05, 7.6, 8.5)) o.push(clamp((x - 7.1) / 3) * H / 2);
  if (within(x, y, 10.05, 11.75, 6.3, 8.45)) o.push(H / 2);
  if (within(x, y, 7.4, 10.05, 6.25, 7.12)) o.push(H / 2 + clamp((10.1 - x) / 2.6) * H / 2);
  if (within(x, y, 6.2, 7.5, 5.2, 7.12)) o.push(H);
  return o }
const stand = (x, y, h) => { let b = null; for (const q of heights(x, y)) if (Math.abs(q - h) < .4 && (b === null || Math.abs(q - h) < Math.abs(b - h))) b = q; return b };
const floorOf = h => h > H * .6 ? 1 : 0;

/* ---------- game pieces in the room ---------- */
const box = new T.BoxGeometry(), paint = (hex, o = {}) => new T.MeshStandardMaterial({ color: new T.Color(hex).convertSRGBToLinear(), roughness: .5, ...o });
const block = (g, m, x, y, z, w, h, d) => { const q = new T.Mesh(box, m); q.position.set(x, y, z); q.scale.set(w, h, d); q.castShadow = q.receiveShadow = true; g.add(q); return q };
const world = new T.Group(); world.visible = false; scene.add(world);
const plan = s => { if (lotOn && lot) return lot.near(s[0], s[1]); const k = c.near(s, c.reach[s[2] || 0]); return c.at(k) };
const VEND = { x: 5.95, y: 5.98, p: plan([5.95, 6.8]) };
{ // the vending machine stands where the fridge is
  const g = new T.Group(), coal = paint(0x1a1b1e), red = paint(0xc41f17); g.position.set(VEND.x, 0, -VEND.y);
  block(g, coal, 0, .95, 0, 1.06, 1.9, .62);
  const q = document.createElement('canvas'); q.width = 512; q.height = 900; const k = q.getContext('2d');
  k.fillStyle = '#c41f17'; k.fillRect(0, 0, 512, 900); k.fillStyle = '#fff'; k.font = '900 92px Archivo,system-ui,sans-serif'; k.textAlign = 'center'; k.fillText('FUEL', 256, 104);
  k.fillStyle = '#e9f3f7'; k.fillRect(28, 136, 356, 600);
  const cols = ['#ffcb2e', '#2b5fd0', '#1f9a5a', '#d9261c', '#7a4a2a', '#16171a', '#f08a24', '#5fc7e8'];
  for (let r = 0; r < 5; r++) { k.fillStyle = '#9fb0b8'; k.fillRect(28, 246 + r * 120, 356, 10); for (let i = 0; i < 6; i++) { k.fillStyle = cols[(r * 5 + i * 3) % 8]; k.beginPath(); k.roundRect(44 + i * 56, 166 + r * 120, 40, 80, r % 2 ? 5 : 16); k.fill(); k.fillStyle = '#ffffff90'; k.fillRect(44 + i * 56, 196 + r * 120, 40, 15) } }
  k.fillStyle = '#16171a'; k.fillRect(404, 180, 86, 210); k.fillStyle = '#8df0ac'; k.fillRect(416, 194, 62, 40); k.fillStyle = '#d5d6d9'; for (let i = 0; i < 9; i++) k.fillRect(416 + i % 3 * 22, 254 + (i / 3 | 0) * 26, 17, 18);
  k.fillStyle = '#0c0d0e'; k.fillRect(60, 770, 300, 90);
  const t = new T.CanvasTexture(q); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
  const f = new T.Mesh(new T.PlaneGeometry(1, 1.8), new T.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .55, roughness: .3 })); f.position.set(0, .96, -.315); f.rotation.y = PI; g.add(f);
  world.add(g) }
VEND.hit = new T.Mesh(box, new T.MeshBasicMaterial({ visible: false })); VEND.hit.scale.set(1.1, 2, .8); VEND.hit.position.set(VEND.x, 1, -VEND.y); VEND.hit.userData = { vend: 1 }; world.add(VEND.hit);

const O = new T.Object3D();
const glowRing = new T.RingGeometry(.2, .27, 28).rotateX(-PI / 2), yel = new T.MeshBasicMaterial({ color: new T.Color(0xffcb2e).convertSRGBToLinear(), side: T.DoubleSide, toneMapped: false });
const shakerBody = new T.CylinderGeometry(.075, .06, .22, 18), shakerLid = new T.CylinderGeometry(.079, .079, .06, 18), white = paint(0xf3f1ec), lid = paint(0xd9261c), clear = paint(0xffcb2e);
function shaker() { const g = new T.Group(), a = new T.Mesh(shakerBody, white), b = new T.Mesh(shakerLid, lid), d = new T.Mesh(shakerBody, clear); d.scale.set(1.02, .4, 1.02); d.position.y = -.05; b.position.y = .14; g.add(a, b, d); return g }
// lost shakers: six downstairs, one on the stairs, three upstairs
const SHAKERS = [[1.1, 9.1], [3.2, 24.2], [8.4, 16.9], [12.6, 14.2], [20.2, 9.2], [31, .9], [11, 7.5, 2], [2.4, 3.2, 1], [13, 2.9, 1], [29.6, 1.3, 1]].map((q, i) => {
  const p = q[2] === 2 ? [q[0], q[1]] : plan(q), h = q[2] === 2 ? H / 2 : q[2] ? H : 0, g = new T.Group(), s = shaker(), r = new T.Mesh(glowRing, yel); r.position.y = .035; g.add(s, r); g.position.set(p[0], h, -p[1]); world.add(g); return { i, p, h, g, s } });
// dumbbells somebody left out
const RACK = c.door(by.db);
const BELLS = [[6, 14.8], [10.8, 15.9], [16.2, 10.4], [22.9, 6.6], [3.6, 11]].map((q, i) => { const p = plan(q), k = c.kit('db', 90), g = k.clone(); k.visible = false; g.visible = true; g.position.set(p[0], .09, -p[1]); g.rotation.y = i * 1.3; const w = new T.Group(), r = new T.Mesh(glowRing, yel); r.position.set(p[0], .035, -p[1]); w.add(g, r); world.add(w); return { i, p, g, w } });
let carrying = null, snack = null;
lot = window.WayneLot?.(c, { paint, mix, clamp, ss, PI, TAU }) || null;
const held = new T.Group(); scene.add(held); held.visible = false;
const showProps = () => { SHAKERS.forEach(s => s.g.visible = !st.shakers.includes(s.i)); BELLS.forEach(b => b.w.visible = !st.tidy.includes(b.i) && carrying !== b) };

// balls to kick about, and a goal by the front door
const NET = { x: .42, y: 11.55, w: 1.5, h: 1.05 }, BALLS = [[3.4, 11.4, .17], [7.9, 10.6, .3], [12.4, 15.4, .3]].map(([x, y, rad], i) => {
  const q = document.createElement('canvas'); q.width = 256; q.height = 128; const g = q.getContext('2d'); g.fillStyle = ['#f6f4ef', '#2b62e0', '#d9261c'][i]; g.fillRect(0, 0, 256, 128); g.fillStyle = i ? '#ffffff' : '#16171a'; if (i) for (let k = 0; k < 4; k++) g.fillRect(0, 18 + k * 28, 256, 3); else for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) { g.beginPath(); g.arc(a * 43 + (b % 2) * 21, 24 + b * 40, 11, 0, 7); g.fill() }
  const t = new T.CanvasTexture(q); t.encoding = T.sRGBEncoding; const m = new T.Mesh(new T.SphereGeometry(rad, 28, 20), new T.MeshStandardMaterial({ map: t, roughness: .45 })); m.castShadow = m.receiveShadow = true; const s = plan([x, y]); m.position.set(s[0], rad, -s[1]); world.add(m); return { m, p: m.position, v: V(0, 0, 0), r: rad, home: s } });
{ const g = new T.Group(), wh = paint(0xffffff), bar = (x, y, z, w, hh, d) => block(g, wh, x, y, z, w, hh, d), net = new T.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .4 }); for (const s of [1, -1]) bar(0, NET.h / 2, s * NET.w / 2, .06, NET.h, .06); bar(0, NET.h, 0, .06, .06, NET.w + .06); const n = new T.Mesh(new T.PlaneGeometry(NET.w, NET.h, 12, 8), net); n.rotation.y = PI / 2; n.position.set(-.3, NET.h / 2, 0); g.add(n); g.position.set(NET.x, 0, -NET.y); world.add(g) }
function kickabout(dt) {
  for (const b of BALLS) { const { p, v, r: R0 } = b; if (ph < .3 && !ex && !cut && !seat) { const dx = p.x - px, dz = p.z + py, d = Math.hypot(dx, dz), re = R0 + (ride ? .75 : .27 * size); if (d < re && p.y < ph + jy + 1.2 * size) { const k = Math.max(1.2, speed * 1.55) * Math.sqrt(size), f = V(Math.sin(face), 0, Math.cos(face)), n = V(dx / (d || 1), 0, dz / (d || 1)).lerp(f, speed > 1 ? .6 : 0).normalize(); if (v.x * n.x + v.z * n.z < k * .6) { v.x = n.x * k; v.z = n.z * k; v.y = Math.max(v.y, speed > 3 ? 1.7 + R0 * 2 : .5); b.by = null; sfx.punch() } p.x = px + dx / (d || 1) * re; p.z = -py + dz / (d || 1) * re } }
    if (v.lengthSq() < .002 && p.y <= R0 + .002) continue; v.y -= 9.8 * dt; const fr = Math.exp(-(p.y < R0 + .02 ? .9 : .15) * dt); v.x *= fr; v.z *= fr; const nx = p.x + v.x * dt, nz = p.z + v.z * dt, open = (x, z) => cell(c.reach[0], x, -z) > .42 || p.y > 1.15 && c.inside([x, -z], OUT) && c.edge([x, -z], OUT) > R0 && !(-z < 5.8 + R0 && x < 18.7);
    if (open(nx, nz)) { p.x = nx; p.z = nz } else { const hit = Math.hypot(v.x, v.z); if (open(nx, p.z)) { p.x = nx; v.z *= -.65 } else if (open(p.x, nz)) { p.z = nz; v.x *= -.65 } else { v.x *= -.65; v.z *= -.65; if (!open(p.x, p.z)) { const q = plan([p.x, -p.z]), l = Math.hypot(q[0] - p.x, -q[1] - p.z) || 1; v.x = (q[0] - p.x) / l * 1.6; v.z = (-q[1] - p.z) / l * 1.6; p.x += v.x * dt; p.z += v.z * dt } } if (hit > 2) sfx.tap() }
    p.y += v.y * dt; if (p.y < R0) { p.y = R0; if (v.y < -1) { if (v.y < -2.2) sfx.tap(); v.y *= -.62 } else v.y = 0 } const l = Math.hypot(v.x, v.z); if (l > .02) { O.quaternion.setFromAxisAngle(V(v.z / l, 0, -v.x / l), l * dt / R0); b.m.quaternion.premultiply(O.quaternion) }
    if (p.x < NET.x + .38 && Math.abs(-p.z - NET.y) < NET.w / 2 && p.y < NET.h && !b.in && !b.by) { b.in = 1; net?.goal(); st.goals++; st.coins += 1; gain(5); sfx.cheer(); burst(); shout('Goal', '$1'); check(); setTimeout(() => { b.in = 0; p.set(b.home[0], 1.4, -b.home[1]); v.set(0, 0, 0) }, 1300) } } }

// the arrows on the floor towards the current activity
const chev = new T.ShapeGeometry(new T.Shape([[-.2, -.16], [0, .02], [.2, -.16], [.2, .02], [0, .2], [-.2, .02]].map(p => new T.Vector2(...p)))).rotateX(-PI / 2);
const trail = Array.from({ length: 14 }, () => { const m = new T.Mesh(chev, yel); m.visible = false; world.add(m); return m });
let way = null, wayAt = null, wayFor = '', wayT = 0;

// confetti
const CN = 170, conf = new T.InstancedMesh(new T.PlaneGeometry(.075, .05), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), CN); conf.frustumCulled = false; conf.visible = false; scene.add(conf);
{ const C = [0xd9261c, 0xffffff, 0xffcb2e, 0x2b5fd0, 0x1f9a5a]; for (let i = 0; i < CN; i++) conf.setColorAt(i, new T.Color(C[i % 5]).convertSRGBToLinear()) }
let bits = [], bitT = 0;
function burst() { if (calm.matches) return; const p = me.position; bitT = 4.2; conf.visible = true; bits = Array.from({ length: CN }, (_, i) => { const a = Math.random() * TAU, v = 1 + Math.random() * 2.3; return { x: p.x, y: p.y + 1.2 * size, z: p.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 3 + Math.random() * 3.4, r: Math.random() * 9 } }) }
function confetti(dt) { if (bitT <= 0) return; bitT -= dt; const f = me.position.y; bits.forEach((b, i) => { const k = Math.exp(-1.6 * dt); b.vx *= k; b.vz *= k; b.vy = Math.max(-1.5, b.vy - 7 * dt); b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(f + .03, b.y + b.vy * dt); if (b.y > f + .04) b.r += dt * 8; O.position.set(b.x, b.y, b.z); O.rotation.set(b.r, b.r * .7, i); O.scale.setScalar(bitT < .6 ? bitT / .6 : 1); O.updateMatrix(); conf.setMatrixAt(i, O.matrix) }); conf.instanceMatrix.needsUpdate = true; if (bitT <= 0) conf.visible = false }

/* ---------- food in, muscle on: eat and lift heavy to grow; run out of food, or stop lifting, and he slowly shrinks ---------- */
const FOOD = { Water: 0, Banana: 25, 'Protein shake': 45, 'Meat pie': 40, 'Soft serve': 12, 'Chicken parma': 75, 'Energy drink': 6, 'Mystery can': 10 }, THIN = -35;
let idleT = 0, growT = 0, hungry = false;
const muscle = () => PARTS.reduce((t, p) => t + st.part[p], 0) / PARTS.length;
function body2(dt) { idleT += dt; growT = Math.max(0, growT - dt); st.fuel = Math.max(0, st.fuel - dt * (ex ? .3 : .2)); const h = st.fuel <= 0; if (h && !hungry) say2('Out of food. Eat something or you’ll shrink'); hungry = h; const s = h ? .045 : idleT > 150 ? .015 : 0; if (s) for (const p of PARTS) st.part[p] = Math.max(THIN, st.part[p] - s * dt); if (h) st.belly = Math.max(0, st.belly - .05 * dt) }
const trend = () => growT > 0 && st.fuel > 0 ? 'Growing' : st.fuel <= 0 ? 'Shrinking' : idleT > 150 ? 'Shrinking, go and lift' : st.fuel < 25 ? 'Eat soon' : 'Ready to grow';

/* ---------- Wayne's body: muscles and belly push the sculpt outwards ---------- */
// what each of them starts out like
const BASE = { wayne: {}, liam: { Chest: .28, Back: .42, Arms: .38, Shoulders: .28, Legs: .32, belly: .3 }, chris: { Arms: .16, Shoulders: .2, Chest: .1, Legs: .15 } };
const KEYS = [...PARTS, 'belly'], shapeNow = Object.fromEntries(KEYS.map(k => [k, 0])); let skins = null;
function measure() {
  const { J, LA, LL, BN } = c.bones();
  skins = c.skins.map(m => {
    // the logo on his shirt is a rigid piece on the chest bone, the rest is skinned
    const p = m.geometry.attributes.position, off = m.userData.o ? [m.userData.o[0], m.userData.o[1], m.userData.o[2]] : null, logo = !!off, si = m.geometry.attributes.skinIndex?.array, sw = m.geometry.attributes.skinWeight?.array, n = p.count, shirt = n > 7000, base = p.array.slice(), d = Object.fromEntries(KEYS.map(k => [k, new Float32Array(n * 3)]));
    for (let i = 0; i < n; i++) {
      const w = logo ? { che: 1 } : {}; if (!logo) for (let k = 0; k < 4; k++) { const b = BN[si[i * 4 + k]]; w[b] = (w[b] || 0) + sw[i * 4 + k] }
      const x = base[i * 3] + (off?.[0] || 0), y = base[i * 3 + 1] + (off?.[1] || 0), z = base[i * 3 + 2] + (off?.[2] || 0), put = (k, a, b, e) => { const q = d[k]; q[i * 3] += a; q[i * 3 + 1] += b; q[i * 3 + 2] += e };
      const body = (w.che || 0) + (w.pel || 0) + (w.ua1 || 0) + (w['ua-1'] || 0), ax = Math.abs(x), sx = Math.sign(x) || 1;
      for (const s of [1, -1]) {
        const limb = (o, dir, sg) => { const a = J[o + s], v = [sg * dir[0], dir[1], 0], t = (x - a[0]) * v[0] + (y - a[1]) * v[1] + z * -a[2]; return { t, r: [x - a[0] - v[0] * t, y - a[1] - v[1] * t, z - a[2]] } };
        const wa = (w['ua' + s] || 0) + (w['fa' + s] || 0), wl = (w['th' + s] || 0) + (w['sh' + s] || 0);
        if (wa > .01) { const { t, r } = limb('ua', LA, s), k = wa * (.55 * bump(t, .1, .08) + .75 * bump(t, .22, .075) + .75 * bump(t, .37, .07)); put('Arms', r[0] * k, r[1] * k, r[2] * k) }
        if (wl > .01) { const { t, r } = limb('th', LL, s), k = wl * (.4 * bump(t, .24, .11) * ss(.05, .2, t) + .6 * bump(t, .55, .08)); put('Legs', r[0] * k * (r[0] * s < 0 ? .4 : 1), r[1] * k, r[2] * k) }
        { const a = J['ua' + s], q = [x - a[0], y - a[1] + .02, z], l = Math.hypot(...q) || 1, k = .032 * bump(l, .06, .08) * clamp(l / .03) * (wa + (w.che || 0)) * ss(-.02, .06, q[0] * s + .03); put('Shoulders', q[0] / l * k, q[1] / l * k * .7, q[2] / l * k) }
      }
      if (body > .01) {
        const f = ss(-.02, .06, z), b = ss(.02, -.05, z), arm = 1 - .8 * ss(.17, .27, ax); if (shirt) put('Legs', x * .16 * bump(y, .88, .07), 0, z * .3 * bump(y, .88, .07));
        put('Chest', sx * .03 * bump(y, 1.36, .1) * ss(.03, .13, ax) * arm * body, 0, .036 * bump(y, 1.35, .085) * (.72 + .28 * bump(ax, .09, .07)) * (1 - .35 * bump(ax, 0, .022)) * f * body);
        put('Back', sx * .05 * bump(y, 1.29, .12) * ss(.05, .14, ax) * arm * body, 0, -.035 * bump(y, 1.32, .11) * b * body);
        put('Core', -x * .13 * bump(y, 1.09, .07) * body, 0, -z * .12 * bump(y, 1.09, .07) * body);
        const u = bump(y, 1.07, .115); put('belly', x * .34 * u * body, 0, (.16 * ss(-.05, .09, z) * (1 - .35 * ss(.05, .16, ax)) + z * .15) * u * body);
      }
    }
    return { p, base, d, m, mat0: m.material, shirt, logo } }) }
function shapeUp(dt) {
  let ch = false; for (const k of KEYS) { const b0 = BASE[st.who][k] || 0, v0 = (k === 'belly' ? st.belly : st.part[k]) / 100, g = b0 + (v0 < 0 ? v0 : (1 - b0) * v0), q = shapeNow[k]; if (Math.abs(g - q) > .002) { shapeNow[k] = Math.abs(g - q) < .006 ? g : mix(q, g, 1 - Math.exp(-3 * dt)); ch = true } }
  if (!ch || !skins) return;
  for (const { p, base, d } of skins) { const a = p.array; a.set(base); for (const k of KEYS) { const v = shapeNow[k], q = d[k]; if (Math.abs(v) > .001) for (let i = 0; i < a.length; i++) a[i] += q[i] * v } p.needsUpdate = true } }
// whole-body size, for the mystery can
let size = 1, sizeT = 0, sizeTo = 1;
function resize(dt) { if (sizeT > 0 && !ex) { sizeT -= dt; if (sizeT <= 0) { sizeTo = 1; say2('Back to normal'); sizeTo > size ? sfx.grow() : sfx.shrink() } } const g = ex ? 1 : sizeTo; size = Math.abs(size - g) < .004 ? g : mix(size, g, 1 - Math.exp(-5 * dt)); const p = me.position; rig.scale.setScalar(size); rig.position.set(p.x * (1 - size), p.y * (1 - size), p.z * (1 - size)); ring.scale.setScalar(size) }

/* ---------- state while playing ---------- */
let net = null, on = false, playing = false, panel = null, ex = null, party = 0, boost = 0, dbl = 0, act = null, actT = 0, clock = 0;
let px = 2, py = 10.1, ph = 0, jy = 0, vy = 0, air = false, face = PI / 2, gait = 0, speed = 0, footN = 0, lastFloor = 0, high = false;
let yaw = -2, pitch = .26, dist = 3.9, distNow = 3.9, dragAt = -9, shake = 0, auto = null;
const keys = new Set(), stick = { x: 0, y: 0, id: null }, busy = () => !!ex;
const sync = () => { me.position.set(px, ph + jy, -py); me.rotation.y = face; me.updateMatrix() };

/* ---------- activities ---------- */
const setsOf = (id, h) => st.sets[id + ':' + h] || 0, stationSets = id => Object.entries(st.sets).reduce((t, [k, n]) => t + (k.split(':')[0] === id ? n : 0), 0);
const TODAY = [['ibench', 194], ['lat', 37], ['bicep', 233]], LEGS = ['rack', 'legpress', 'calf'], st0 = id => ({ p: c.door(by[id]), f: by[id].f });
const nearest = a => a.reduce((b, q) => { const d = Math.hypot(q.p[0] - px, q.p[1] - py) + (q.f !== floorOf(ph) ? 30 : 0); return !b || d < b.d ? { ...q, d } : b }, null);
const QUESTS = [
  { id: 'walk', n: 'Find your feet', d: 'Run a lap: 40 metres anywhere in the gym', goal: 40, v: () => st.run, unit: ' m', pay: 2 },
  { id: 'fuel', n: 'Fuel up', d: 'Get something from the vending machine', goal: 1, v: () => st.ate, pay: 3, to: () => ({ p: VEND.p, f: 0 }) },
  { id: 'today', n: 'Wayne’s real workout', d: '3 sets each: incline bench, lat pulldown, biceps curl', goal: 9, v: () => TODAY.reduce((t, [a, h]) => t + Math.min(3, setsOf(a, h)), 0), pay: 15, to: () => { const q = TODAY.find(([a, h]) => setsOf(a, h) < 3); return q && st0(q[0]) }, party: 1 },
  { id: 'shake', n: 'Lost shakers', d: 'Find the 10 protein shakers people left behind', goal: 10, v: () => st.shakers.length, pay: 12 },
  { id: 'tidy', n: 'Rack your weights', d: 'Carry 5 loose dumbbells back to the dumbbell rack', goal: 5, v: () => st.tidy.length, pay: 10, to: () => carrying ? { p: RACK, f: 0 } : nearest(BELLS.filter(b => !st.tidy.includes(b.i)).map(b => ({ p: b.p, f: 0 }))) },
  { id: 'legs', n: 'Never skip leg day', d: 'One set each: squat rack, 45° leg press, calf raise', goal: 3, v: () => LEGS.filter(stationSets).length, pay: 10, to: () => { const q = LEGS.find(a => !stationSets(a)); return q && st0(q) } },
  { id: 'cardio', n: 'Big engine', d: 'Hold a good pace for 90 seconds on any cardio', goal: 90, v: () => st.cardio, unit: ' s', pay: 8, to: () => nearest(['tread', 'spin', 'stairs', 'ellip', 'rower', 'echo', 'ski'].map(st0)) },
  { id: 'bag', n: 'Bag work', d: 'Go upstairs and finish a round on the heavy bag', goal: 1, v: () => stationSets('bag'), pay: 6, to: () => st0('bag') },
  { id: 'mirror', n: 'Mirror check', d: 'Flex in front of the mirrors by the dumbbells', goal: 1, v: () => st.mirror, pay: 4, to: () => ({ p: plan(c.wall(11.4, 2)), f: 0 }) },
  { id: 'size', n: 'Mystery flavour', d: 'Be a giant, then be tiny. Try the mystery can', goal: 2, v: () => st.sizes.length, pay: 10, to: () => ({ p: VEND.p, f: 0 }) },
  { id: 'crew', n: 'Meet the regulars', d: 'Talk to five people training here', goal: 5, v: () => st.met.length, pay: 6, to: () => folk(q => !st.met.includes(q.id)) },
  { id: 'duel', n: 'Beat Baz', d: 'Win a lift-off against the biggest bloke in the gym', goal: 1, v: () => st.duels, pay: 12, to: () => folk(q => q.id === 'baz') },
  { id: 'race', n: 'Fastest lap', d: 'Finish Kev’s race around both floors', goal: 1, v: () => st.races, pay: 12, to: () => folk(q => q.id === 'kev') },
  { id: 'goal', n: 'Top bins', d: 'Kick a ball into the goal by the front door, 3 times', goal: 3, v: () => st.goals, pay: 8, to: () => { const b = BALLS[0].p; return { p: plan([b.x, -b.z]), f: 0 } } },
  { id: 'golf', n: 'I hate golf', d: 'Drive the golf buggy 200 metres. Indoors', goal: 200, v: () => st.golf, unit: ' m', pay: 10, to: () => ride ? null : { p: plan([cart.x, cart.y]), f: 0 } },
  { id: 'karts', n: 'Car park grand prix', d: 'Go out the front door and finish a kart race', goal: 1, v: () => st.kraces, pay: 15, to: () => ({ p: plan([1.2, 10.1]), f: 0 }) },
  { id: 'hotlap', n: 'Hot lap', d: 'Do a clean kart lap in under 21 seconds', goal: 1, v: () => st.lap && st.lap < 21 ? 1 : 0, pay: 20, to: () => ({ p: plan([1.2, 10.1]), f: 0 }) },
  { id: 'trip', n: 'Road trip', d: 'Ask both mates to train with you, then drive the buggy together', goal: 1, v: () => st.trip, pay: 12, to: () => { const m = mates().find(p => !p.gone && !p.follow); return m ? { p: [m.x, m.y], f: m.f || 0 } : { p: plan([cart.x, cart.y]), f: 0 } } },
  { id: 'drip', n: 'Get some drip', d: 'Buy something to wear from the lockers', goal: 1, v: () => st.own.length - 1, pay: 5, to: () => ({ p: LOCK.p, f: 0 }) },
  { id: 'kg', n: 'Beat the real Wayne', d: 'Lift more than the 3,876 kg he moved in one workout', goal: 3877, v: () => st.kg, unit: ' kg', pay: 20 },
  { id: 'all', n: 'Every machine', d: 'Finish a set at every station in the gym', goal: S.length, v: () => st.used.length, pay: 50, party: 1, to: () => nearest(S.filter(s => !st.used.includes(s.id)).map(s => st0(s.id))) }
];
const folk = f => { const q = crew.people?.filter(p => !p.gone && f(p)).map(p => ({ p: plan([p.x, p.y, p.f]), f: p.f })); return q?.length ? nearest(q) : null };
const current = () => QUESTS.find(q => q.id === st.track && !st.done.includes(q.id)) || QUESTS.find(q => !st.done.includes(q.id));
function check() {
  for (const q of QUESTS) if (!st.done.includes(q.id) && q.v() >= q.goal) { st.done.push(q.id); if (st.track === q.id) st.track = null; st.coins += q.pay; gain(40); sfx.win(); burst(); shout(q.id === 'today' ? 'Massive' : q.n, `Activity done. You earned $${q.pay}`); if (q.party) { party = 24; levels() } wayFor = '' }
  today(); hud(); dirtySave = dirtySave || 1 }
const need = () => 40 + st.lvl * 25;
function gain(n) { st.xp += n; while (st.xp >= need()) { st.xp -= need(); st.lvl++; st.coins += 4; st.energy = 100; shout('Level ' + st.lvl, 'Full energy and $4'); sfx.set() } }

/* ---------- words on screen ---------- */
let toasts = [], toastT = 0;
const shout = (a, b = '') => { toasts.push([a, b, 2.1]) }, say2 = b => { toasts = toasts.filter(q => q[0]); toasts.push(['', b, 1.8]) };
function toast(dt) { if (toastT > 0) { toastT -= dt; if (toastT > 0) return; $('toast').innerHTML = '' } if (toasts.length) { const [a, b, t] = toasts.shift(); toastT = t; $('toast').innerHTML = (a ? `<div class="wide">${esc(a)}</div>` : '') + (b ? `<span>${esc(b)}</span>` : '') } }
function pop(t, big) { const e = document.createElement('div'), p = (c.now.hea?.[0] || me.position).clone(); p.y += .35; p.project(cam); const r = $('stage'); e.className = 'pop wide' + (big ? ' big' : ''); e.textContent = t; e.style.left = clamp((p.x + 1) / 2 * r.clientWidth - 50 + Math.random() * 50, 8, r.clientWidth - 190) + 'px'; e.style.top = clamp((1 - p.y) / 2 * r.clientHeight, 90, r.clientHeight - 260) + 'px'; $('game').append(e); setTimeout(() => e.remove(), 950) }
const put = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t };
function hud() {
  put('lvl', String(st.lvl)); $('lvl').style.setProperty('--xp', st.xp / need() * 100 + '%'); put('coins', '$' + st.coins);
  put('fs', trend()); $('fd').firstElementChild.style.width = st.fuel + '%'; $('fd').classList.toggle('low', st.fuel < 20);
  $('en').firstElementChild.style.width = st.energy + '%'; $('en').classList.toggle('low', st.energy < 20);
  if (lotOn && kartHud()) return; $('stop').hidden = !race; if (race) { put('qn', race.go > 0 ? 'Get ready' : 'Lap time ' + race.t.toFixed(1) + ' s'); put('qd', `Gate ${race.i + 1} of ${GATES.length}. Gold is ${PAR[0]} s${st.best ? ', your best is ' + st.best.toFixed(1) + ' s' : ''}`); $('qb').style.width = race.i / GATES.length * 100 + '%' }
  const q = race ? null : current(); if (!race) put('qn', q ? q.n : 'Gym complete'); const v = q && Math.min(q.goal, q.v());
  if (!race) put('qd', q ? q.d + (q.goal > 1 ? ` (${Math.floor(v).toLocaleString('en-AU')} of ${q.goal.toLocaleString('en-AU')}${q.unit || ''})` : '') : 'Every activity done. The gym is yours'); if (!race) $('qb').style.width = q ? v / q.goal * 100 + '%' : '100%';
  const f = [[flying, 'Flying'], [boost, 'Fast feet'], [dbl, 'Double gains'], [sizeT, sizeTo > 1 ? 'Giant' : 'Tiny'], [party, 'Gym party'], [ex && ex.combo > 1 ? ex.combo : 0, 'COMBO']].filter(x => x[0] > 0).map(([t, n]) => n === 'COMBO' ? `<span>${t} in a row, x${(1 + .1 * Math.min(10, t)).toFixed(1)}</span>` : `<span>${n} ${Math.ceil(t)} s</span>`).join(''); if ($('fx').innerHTML !== f) $('fx').innerHTML = f }

/* ---------- map ---------- */
let mapK = 0;
function drawMap() {
  if (lotOn) return drawLot();
  const m = $('map'), w = m.clientWidth, h = m.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!w) return; if (m.width !== w * r) { m.width = w * r; m.height = h * r }
  const g = m.getContext('2d'), k = Math.min((w - 16) / 33, (h - 16) / 25), f = floorOf(ph), X = x => 8 + x * k, Y = y => h - 8 - y * k; mapK += .2; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
  const poly = (p, c1) => { g.fillStyle = c1; g.beginPath(); p.forEach(q => g.lineTo(X(q[0]), Y(q[1]))); g.closePath(); g.fill() };
  poly(OUT, f ? '#232529' : '#3a3d43'); if (f) poly(MEZ, '#4a4e55'); else poly(BLOCK, '#1f2023');
  for (const s of S) if (s.f === f) { g.save(); g.translate(X(s.x), Y(s.y)); g.rotate(-s.a * PI / 180 + PI / 2); g.fillStyle = st.used.includes(s.id) ? '#5fce85' : '#c9cbd0'; g.fillRect(-s.w * k / 2, -s.d * k / 2, s.w * k, s.d * k); g.restore() }
  if (!f) { g.fillStyle = '#ff5a4d'; g.fillRect(X(VEND.x) - 4, Y(VEND.y) - 4, 8, 8) }
  if (!f) { g.fillStyle = '#4cbcff'; g.fillRect(X(LOCK.x) - 4, Y(LOCK.y) - 3, 8, 6) }
  for (const p of crew.people || []) if (p.f === f && !p.gone) { g.fillStyle = p.pal ? '#fff' : '#ff9d3c'; g.beginPath(); g.arc(X(p.x), Y(p.y), 2.6, 0, TAU); g.fill() }
  if (!f) { g.fillStyle = '#5fe08a'; g.fillRect(X(cart.x) - 3, Y(cart.y) - 3, 6, 6); g.fillStyle = '#fff'; g.fillRect(X(NET.x) - 1, Y(NET.y) - 4, 2, 8); for (const b of BALLS) { g.beginPath(); g.arc(X(b.p.x), Y(-b.p.z), 1.8, 0, TAU); g.fill() } }
  if (net) for (const p of net.people) if (!p.gone && (p.h > H * .6 ? 1 : 0) === f) { g.fillStyle = '#ff5aa5'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(X(p.x), Y(p.y), 4, 0, TAU); g.fill(); g.stroke() }
  const t = goalSpot(); if (t) { const q = t.f === f ? t.p : [7, 7.4]; g.strokeStyle = '#ffcb2e'; g.lineWidth = 2.5; g.beginPath(); g.arc(X(q[0]), Y(q[1]), 5 + 2 * Math.sin(mapK * 4), 0, TAU); g.stroke() }
  g.save(); g.translate(X(px), Y(py)); g.rotate(-face + PI); g.fillStyle = '#fff'; g.strokeStyle = '#16171a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke(); g.restore() }
const goalSpot = () => { if (race) return race.go > 0 ? null : GATES[race.i]; const q = current(); return (q && q.to && q.to()) || null };
function guide(dt) { if (lotOn) { way = null; wayFor = ''; trail.forEach(m => m.visible = false); return } wayT -= dt; const t = ex ? null : goalSpot(), key = t ? t.f + ':' + t.p : ''; const onStairs = ph > .05 && ph < H - .05;
  if (!t || Math.hypot(t.p[0] - px, t.p[1] - py) < 1.2 && t.f === floorOf(ph)) { way = null; wayFor = '' }
  else if (!onStairs && wayT <= 0 && (key !== wayFor || Math.hypot(wayAt[0] - px, wayAt[1] - py) > .9)) { wayT = .35; wayFor = key; wayAt = [px, py]; way = c.leg({ p: [px, py], f: floorOf(ph) }, { p: t.p, f: t.f }) }
  let n = 0; if (way) { let run = 0, next = .9 + (.8 - clock * .9 % .8); for (let i = 1; i < way.length && n < trail.length; i++) { const a = way[i - 1], b = way[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; while (next < run + l && n < trail.length) { const k = (next - run) / l, m = trail[n++]; m.visible = true; m.position.set(mix(a[0], b[0], k), mix(a[2], b[2], k) + .06, -mix(a[1], b[1], k)); m.rotation.y = Math.atan2(-(b[0] - a[0]), b[1] - a[1]); m.rotation.x = 0; next += .8 } run += l } }
  for (; n < trail.length; n++) trail[n].visible = false }

/* ---------- things within reach ---------- */
function around() {
  const f = floorOf(ph); let b = null; const see = (o, d, x, y) => { const q = d - .3 * Math.cos(turn(Math.atan2(x - px, -(y - py)) - face)); if (!b || q < b.q) b = { ...o, q } };
  if (!f && Math.hypot(VEND.x - px, VEND.y - py) < 1.5) see({ k: 'vend', n: 'Vending machine', a: 'Buy' }, .1, VEND.x, VEND.y);
  if (!f && Math.hypot(LOCK.x - px, LOCK.y - py) < 1.5) see({ k: 'lock', n: 'Lockers', a: 'Dress' }, .2, LOCK.x, LOCK.y);
  if (!f && !race && Math.hypot(cart.x - px, cart.y - py) < 1.6) see({ k: 'cart', n: lotOn ? 'Golf kart' : 'Golf buggy', a: net?.driver ? 'Ride along' : 'Drive' }, .1, cart.x, cart.y);
  if (!carrying && !race && net) for (const p of net.people) if (!p.gone && !p.seat && Math.abs(p.h - ph) < .5) { const d = Math.hypot(p.x - px, p.y - py); if (d < 1.5) see({ k: 'mate', n: p.n, a: 'Hey', p }, p.mach ? .3 : -.3, p.x, p.y) }
  if (!carrying && !race) for (const p of crew.people || []) if (!p.gone && Math.abs(p.h - ph) < .5) { const x = p.s ? p.s.x : p.x, y = p.s ? p.s.y : p.y, d = Math.hypot(x - px, y - py); if (d < (p.s ? 1.7 : 1.35)) see({ k: 'talk', n: p.n, a: 'Talk', p }, p.s ? .25 : p.follow ? .5 : -.4, x, y) }
  if (lot && !carrying && !race && !f) { if (!lotOn && px < 2 && py > 8.7 && py < 11.6) see({ k: 'door', n: 'Car park', a: 'Go out' }, -.2, .3, 10.1); if (lotOn && px > -3.4 && py > 8.2 && py < 12) see({ k: 'door', n: 'Gym', a: 'Go in' }, -.2, 0, 10.1) }
  if (carrying) { if (!f) { const s = by.db, t = s.a * PI / 180, dx = px - s.x, dy = py - s.y, d = Math.hypot(Math.max(0, Math.abs(dx * Math.cos(t) + dy * Math.sin(t)) - s.d / 2), Math.max(0, Math.abs(dx * Math.sin(t) - dy * Math.cos(t)) - s.w / 2)); if (d < 1.4) return { k: 'rack', n: 'Dumbbell rack', a: 'Rack it' } } return { k: 'drop', n: 'Carrying a dumbbell', a: 'Drop' } }
  if (!f) for (const q of BELLS) if (!st.tidy.includes(q.i)) { const d = Math.hypot(q.p[0] - px, q.p[1] - py); if (d < .9) see({ k: 'bell', n: 'Loose dumbbell', a: 'Pick up', bell: q }, d - .6, ...q.p) }
  if (ph < .05 || ph > H - .05) for (const s of S) if (s.f === f) { const t = s.a * PI / 180, dx = px - s.x, dy = py - s.y, d = Math.hypot(Math.max(0, Math.abs(dx * Math.cos(t) + dy * Math.sin(t)) - s.d / 2), Math.max(0, Math.abs(dx * Math.sin(t) - dy * Math.cos(t)) - s.w / 2)); if (d < .85) see({ k: 'use', n: s.name, a: 'Use', s }, d, s.x, s.y) }
  return b }
let close = null;
function use() {
  if (!playing || panel) return; if (cut) return skip(); if (ride) return hopOff(); if (ex) return pressLift(); const q = close; if (!q) return; auto = null;
  if (q.k === 'door') return through(); if (q.k === 'mate') return net.greet(q.p); if (q.k === 'cart') return net?.driver ? net.ride() : hopOn(); if (q.k === 'vend') openVend(); else if (q.k === 'lock') openShop(); else if (q.k === 'talk') talk(q.p); else if (q.k === 'use') begin(q.s.id);
  else if (q.k === 'bell') { carrying = q.bell; sfx.pick(); held.clear(); const g = q.bell.g.clone(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); held.add(g); held.visible = true; showProps() }
  else if (q.k === 'rack') { st.tidy.push(carrying.i); carrying = null; held.visible = false; sfx.clank(); st.coins += 1; gain(8); pop('Racked, $1'); showProps(); check() }
  else if (q.k === 'drop') { const b = carrying; b.p = plan([px + Math.sin(face) * .5, py - Math.cos(face) * .5]); b.w.children.forEach(o => { o.position.x = b.p[0]; o.position.z = -b.p[1] }); carrying = null; held.visible = false; sfx.clank(); showProps() } }

/* ---------- training ---------- */
const groupOf = h => Object.keys(c.GROUPS).find(g => c.GROUPS[g].some(k => String(k) === String(h))) || 'Core';
const LOADS = [['Light', 20, .36, 1.5, .8, 1.7], ['Medium', 40, .26, 2.1, 1.25, 1.45], ['Heavy', 60, .17, 2.8, 2, 1.2], ['Beast', 100, .11, 3.6, 3.3, 1.05]], KGS = LOADS.map(l => l[1]), REPS = 6, HOLD = 15;
const optionsFor = id => by[id].s0 ??= by[id].h.filter(h => c.can(id, h));
function begin(id, h) {
  if (lotOn) return;
  landNow();
  if (ride) hopOff();
  const s = by[id], o = optionsFor(id); if (!o.length) return say2('Nothing to do here yet'); if (carrying) return say2('Put the dumbbell away first'); if (race) return say2('Finish the race first'); if (st.energy < 4) { sfx.miss(); return say2('Too tired. Try the vending machine') }
  if (h == null) h = (TODAY.find(q => q[0] === id && o.some(k => String(k) === String(q[1]))) || [0, o[0]])[1];
  if (Math.abs(size - 1) > .05) say2('Shrink wore off. Machines are one size');
  if (sizeTo !== 1) { sizeT = 0; sizeTo = 1; say2('Back to normal size to fit the machine') }
  const busy = net?.using(c.demoOf(id, h).s.id); if (busy) { sfx.miss(); return say2(`${busy} is on that one`) }
  const real = c.demoOf(id, h).s, was = crew.people?.find(p => p.s === real); if (was) { crew.up(was); bubble(was, ['All yours, mate.', 'Just finished. Go for it.', 'Wiped it down for you.'][Math.random() * 3 | 0]) }
  if (!ex) ex = {}; me.updateMatrix(); if (!c.perform(id, h, false)) { ex = null; return }
  const g = groupOf(h); ex = { id, h, o, g, real: real.id, combo: 0, cardio: g === 'Cardio' && String(h) !== '223', key: c.demo().key, n: 0, set: 0, m: 0, dir: 1, zc: .5, rep: null, pace: 0, t: 0, hold: 0, u: 0, fail: 0 };
  if (!ex.cardio) loads.set(real.id, st.load, KGS[st.load]); newZone(); c.act(0, 0); const [a, tilt] = VIEW[ex.key] || [.8, .3]; yaw = c.demo().face + a; pitch = tilt > .4 ? tilt : .24; dist = 4.5; dragAt = clock; swoop = calm.matches ? 0 : 1; $('game').classList.add('busy'); $('work').hidden = false; workUI(); wayFor = ''; $('near').hidden = true; if (document.activeElement !== body) document.activeElement?.blur() }
function newZone() { const w = ex.duel ? .24 : LOADS[st.load][2]; ex.zc = .25 + Math.random() * .5; $('zone').style.left = (ex.zc - w / 2) * 100 + '%'; $('zone').style.width = w * 100 + '%' }
function workUI() {
  if (ex.duel) { put('wn', me1() + ' v ' + ex.duel.p.n); put('lift', 'Lift'); $('swap').hidden = $('loads').hidden = true; $('pips').innerHTML = Array.from({ length: 10 }, () => '<i></i>').join(''); newZone(); return pips() } $('loads').hidden = false; put('wn', HEVY[ex.h][0]); put('ws', ex.cardio ? 'Tap to keep the marker in the green' : 'Tap when the marker is in the green');
  $('swap').hidden = ex.o.length < 2; put('lift', ex.cardio ? (ex.id === 'bag' ? 'Punch' : 'Push') : 'Lift'); $('pips').innerHTML = Array.from({ length: ex.cardio ? 5 : REPS }, () => '<i></i>').join('');
  $('loads').hidden = ex.cardio; $('loads').innerHTML = LOADS.map(([n, k], i) => i === 3 && st.lvl < 3 ? `<button disabled>${n}<br>Level 3</button>` : `<button data-l="${i}" aria-pressed="${i === st.load}">${n}<br>${k} kg</button>`).join(''); if (ex.cardio) { $('zone').style.left = '48%'; $('zone').style.width = '34%' } else newZone(); pips() }
const pips = () => { const n = ex.cardio ? Math.floor(ex.hold / HOLD * 5) : ex.n; [...$('pips').children].forEach((e, i) => e.classList.toggle('y', i < n)) };
function pressLift() {
  if (!ex || panel) return; audio(); if (cut) return skip(); if (ex.duel?.go > 0 || ex.duel?.over) return;
  if (ex.cardio) { ex.pace = Math.min(1, ex.pace + .13); st.sweat = Math.min(1, st.sweat + .006); ex.id === 'bag' ? sfx.punch() : sfx.tap(); return }
  if (ex.rep) return; const L = ex.duel ? ['', 0, .24, 0, 0, 1.5] : LOADS[st.load], d = Math.abs(ex.m - ex.zc), good = d < L[2] / 2, top = d < L[2] * .13;
  if (st.energy < L[3]) { sfx.miss(); say2('Out of energy'); return leave() }
  st.energy -= L[3]; ex.rep = { t: 0, good, top }; ex.combo = good ? ex.combo + 1 : 0; st.reps++; if (!ex.duel) { ex.tries = (ex.tries || 0) + 1; st.tries++; if (good) st.goods++ } if (top) st.perf++; st.sweat = Math.min(1, st.sweat + .03); sfx.huff(); if (good && !ex.duel) cinema(top);
  if (good) { const k = L[4] * (top ? 1.6 : 1) * (dbl > 0 ? 2 : 1) * (1 + .1 * Math.min(10, ex.combo - 1)) * (1 + .2 * (net?.room ? net.near() : squad().length)); if (st.part[ex.g] != null) st.part[ex.g] = Math.min(100, st.part[ex.g] + 1.5 * k * (st.fuel > 0 ? 1.15 : .25)); idleT = 0; growT = 6; st.fuel = Math.max(0, st.fuel - .5 * L[4]); st.belly = Math.max(0, st.belly - .25); st.kg += L[1]; gain(top ? 4 : 2); pop(ex.combo > 3 && ex.combo % 4 === 0 ? ex.combo + ' in a row' : top ? 'Perfect' : ['Up', 'Easy', 'Strong', 'Nice', 'Solid'][ex.n % 5], top); if (top) { sfx.perfect(); shake = .5 } else sfx.clank() } else { sfx.miss(); pop('Too ' + (ex.m < ex.zc === ex.dir > 0 ? 'early' : 'late')) }
  hud() }
function finishSet() {
  const k = ex.id + ':' + ex.h; st.sets[k] = (st.sets[k] || 0) + 1; { const b = st.pb[ex.h] ||= [0, 0, 0, 0], kg = ex.cardio ? 0 : KGS[st.load], acc = ex.cardio ? 0 : Math.round(REPS / Math.max(REPS, ex.tries || REPS) * 100); if (kg > b[0] || kg === b[0] && acc > b[1]) { b[0] = kg; b[1] = acc } b[2] += ex.cardio ? HOLD : kg * REPS; b[3]++; net?.set(ex.h, kg, acc, b); ex.tries = 0 } ex.set++; ex.n = 0; ex.hold = 0; const first = !st.used.includes(ex.id); if (first) st.used.push(ex.id); st.coins += first ? 3 : 2; gain(first ? 18 : 10); sfx.set(); sfx.coin();
  shout('Set done', `$${first ? 3 : 2}${first ? ', new machine' : ''}. ${ex.g === 'Cardio' ? 'Fitter' : ex.g + ' up'}`); pips(); check(); if (squad().length) { squad().forEach(p => p.cheer = 2.5); sfx.cheer(); if (Math.random() < .6) bubble(squad()[Math.random() * squad().length | 0], ['Massive!', 'Too easy.', 'One more set!', 'That was all you.'][Math.random() * 4 | 0]) } else rest() }
function train(dt) {
  if (cut) return; if (ex.duel) return duel(dt);
  const L = LOADS[st.load];
  if (ex.cardio) {
    ex.pace = Math.max(0, ex.pace - dt * (.3 + .32 * ex.pace)); const ok = ex.pace > .48 && ex.pace < .82; $('mark').style.left = ex.pace * 100 + '%'; ex.t += dt * mix(.12, 2, ex.pace); c.act(ex.t);
    if (ex.id === 'tread') { ex.hot = ex.pace > .9 ? (ex.hot || 0) + dt : 0; if (ex.hot > .9 && !calm.matches) return wipeout() }
    if (ex.pace > .1) st.energy -= dt * (ex.pace > .82 ? 2.2 : 1.1);
    if (ok) { ex.hold += dt; st.cardio += dt; if (st.belly > 0) st.belly = Math.max(0, st.belly - 1.5 * dt * (dbl > 0 ? 2 : 1)); else for (const p of PARTS) if (p !== 'Legs' && p !== 'Core') st.part[p] = Math.max(0, st.part[p] - .12 * dt); st.part.Core = Math.min(100, st.part.Core + .35 * dt); if (ex.hold >= HOLD) finishSet(); pips(); hudT = Math.min(hudT, .2) }
    if (st.energy <= 0) { st.energy = 0; say2('Out of energy. Try the vending machine'); leave() } return }
  if (ex.rep) { const r = ex.rep; if (cine) { cine.t += dt; if ((cine.b -= dt) <= 0) { cine.b = .75; sfx.heart() } } r.t += dt * (cine ? .4 : 1); const T0 = r.good ? .95 : .8, k = r.t / T0; ex.u = r.good ? (k < .36 ? ss(0, .36, k) : k < .46 ? 1 : 1 - ss(.46, 1, k)) : .42 * Math.sin(PI * clamp(k)) + .03 * Math.sin(r.t * 50) * (1 - k);
    if (k >= 1) { ex.rep = null; ex.u = 0; endCine(); if (r.good) { ex.n++; pips(); if (ex.n >= REPS) finishSet() } if (ex) newZone() } }
  else { ex.m += ex.dir * dt / (L[5] * mix(1, .8, ex.n / REPS)) * 1.25; if (ex.m > 1) { ex.m = 2 - ex.m; ex.dir = -1 } if (ex.m < 0) { ex.m = -ex.m; ex.dir = 1 } $('mark').style.left = ex.m * 100 + '%' }
  if (ex && !cut) c.act(clock, ex.u + .015 * Math.sin(clock * 3) * (ex.rep ? 0 : 1)) }
function leave() {
  if (!ex) return; if (ex.duel) return endDuel(); if (cut) skip(1); endCine(); const s = c.demo()?.s || by[ex.id]; c.quit(); ex = null; $('game').classList.remove('busy'); $('work').hidden = true; const p = c.door(s); px = p[0]; py = p[1]; ph = s.f ? H : 0; face = Math.atan2(s.x - px, py - s.y); jy = 0; air = false; speed = 0; dist = 3.9; close = null; sync(); hud(); dirtySave = 1 }

/* ---------- vending machine ---------- */
const can = (a, b, t) => `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M25 14l5-6h20l5 6v54l-5 5H30l-5-5z" fill="${a}"/><path d="M30 8h20l5 6H25z" fill="#b9bdc1"/><path d="M25 30h30v24H25z" fill="${b}"/>${t}</svg>`;
const ITEMS = [
  { n: 'Water', d: 'A little energy', $: 0, e: 18, col: 0x5fc7e8, svg: '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M35 6h10v8c0 5 8 8 8 16v38c0 4-3 6-6 6H33c-3 0-6-2-6-6V30c0-8 8-11 8-16z" fill="#8bd6ef"/><path d="M34 4h12v8H34z" fill="#2b5fd0"/><path d="M27 38h26v16H27z" fill="#2b5fd0"/></svg>' },
  { n: 'Banana', d: 'Good energy', $: 2, e: 38, col: 0xffcb2e, svg: '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M58 8c4 26-8 50-42 54-5 1-5 8 1 9 40 4 60-26 49-62z" fill="#ffcb2e"/><path d="M57 9l1-7 7 1 1 7zM13 63l5-1 1 9-5-1z" fill="#6b4a1f"/><path d="M61 12c5 27-10 50-41 55" fill="none" stroke="#d99a13" stroke-width="2.5"/></svg>' },
  { n: 'Protein shake', d: 'Double gains for 60 seconds', $: 4, e: 25, col: 0xf3f1ec, fx() { dbl = 60 }, svg: '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M23 24h34l-4 46c0 3-3 4-5 4H32c-3 0-5-1-5-4z" fill="#f0e3cf"/><path d="M20 14h40v11H20z" fill="#d9261c"/><path d="M42 5h11v10H42z" fill="#a3170f"/><path d="M25 42h30l-2 18H27z" fill="#d9261c"/></svg>' },
  { n: 'Meat pie', d: 'Huge energy. Bigger belly', $: 4, e: 75, belly: 24, col: 0xc98a3c, svg: '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M8 40h64l-9 26H17z" fill="#b9bdc1"/><path d="M5 40c0-16 16-24 35-24s35 8 35 24c0 6-70 6-70 0z" fill="#c98a3c"/><path d="M28 28l5 7M40 25v9M52 28l-5 7" stroke="#7a4a1c" stroke-width="3" stroke-linecap="round"/><path d="M34 16c-6-9 16-9 13 0 7 3-1 8-6 6-7 2-13-2-7-6z" fill="#d9261c"/></svg>' },
  { n: 'Soft serve', d: 'Good energy, a bit of belly', $: 2, e: 32, belly: 7, col: 0xf6efdf, shape: 'cone', svg: '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M26 42h28L44 76h-8z" fill="#d69a4e"/><path d="M30 50l18 14M50 50L33 64" stroke="#a86f2b" stroke-width="2.5"/><path d="M22 42c-3-9 6-11 8-13-1-8 6-9 8-11 0-7 6-8 4-15 9 5 10 12 7 17 5 3 5 8 3 11 6 2 9 7 6 11z" fill="#fffaf0"/><path d="M27 34c8 4 18 3 25-3M33 23c6 2 11 1 15-3" fill="none" stroke="#dccfb6" stroke-width="2.5"/></svg>' },
  { n: 'Chicken parma', d: 'Massive energy, bigger belly', $: 6, e: 100, belly: 30, col: 0xb8562a, shape: 'parma', svg: '<svg viewBox="0 0 80 80" aria-hidden="true"><ellipse cx="40" cy="48" rx="37" ry="22" fill="#fff"/><ellipse cx="40" cy="46" rx="30" ry="16" fill="#e2ddd2"/><path d="M14 44c2-14 20-17 34-13 12 3 14 14 4 18-13 6-39 7-38-5z" fill="#c07a34"/><path d="M19 42c4-9 18-11 28-8 8 3 8 9 1 12-10 4-29 4-29-4z" fill="#c8321f"/><path d="M23 40c5-6 15-7 21-4 4 3 2 7-3 8-8 2-19 2-18-4z" fill="#f7dc7c"/><path d="M52 52l16-3M54 56l13-1M50 48l15-6" stroke="#e8b84a" stroke-width="4" stroke-linecap="round"/></svg>' },
  { n: 'Energy drink', d: 'Fast feet for 45 seconds', $: 3, e: 25, col: 0x1f9a5a, fx() { boost = 45 }, svg: can('#16171a', '#1f9a5a', '<path d="M43 31L32 45h7l-3 10 12-14h-7z" fill="#ffcb2e"/>') },
  { n: 'Mystery can', d: 'Giant or tiny? Drink it and see', $: 5, e: 15, col: 0x7b3fc4, fx() { const giant = !st.sizes.includes('giant') || st.sizes.includes('tiny') && Math.random() < .5; sizeTo = giant ? 1.75 : .38; sizeT = 40; const k = giant ? 'giant' : 'tiny'; if (!st.sizes.includes(k)) st.sizes.push(k); giant ? sfx.grow() : sfx.shrink(); shout((giant ? 'Giant ' : 'Tiny ') + me1(), '40 seconds') }, svg: can('#d9261c', '#16171a', '<text x="40" y="50" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="900" font-size="22" fill="#fff">?</text>') }
];
function openVend() { if (ride) hopOff(); open('vend'); $('vl').innerHTML = ITEMS.map((q, i) => `<button data-v="${i}" ${q.$ > st.coins ? 'disabled' : ''}>${q.svg}<b>${q.n}</b><span>${q.d}</span><em>${q.$ ? '$' + q.$ : 'Free'}</em></button>`).join(''); put('vc', 'You have $' + st.coins) }
function buy(i) { const q = ITEMS[i]; if (!q || q.$ > st.coins) return; st.coins -= q.$; shut(); sfx.vend(); face = PI; yaw = PI + .45; dragAt = clock; act = 'eat'; actT = 2.4; snack = q; held.clear(); const m = q.shape ? foodie(q.shape) : new T.Mesh(q.n === 'Meat pie' ? new T.CylinderGeometry(.075, .055, .05, 18) : q.n === 'Banana' ? new T.TorusGeometry(.09, .022, 8, 14, 2.1) : new T.CylinderGeometry(.036, .036, .16, 16), paint(q.col)); held.add(m); held.visible = true; hud() }
function foodie(s) { const g = new T.Group(), put = (geo, col, p, k = [1, 1, 1], r = 0) => { const m = new T.Mesh(geo, paint(col)); m.position.set(...p); m.scale.set(...k); m.rotation.x = r; g.add(m) }; if (s === 'cone') { put(new T.ConeGeometry(.034, .12, 18), 0xd69a4e, [0, 0, 0], [1, 1, 1], PI); for (let i = 0; i < 4; i++) put(new T.SphereGeometry(.04 - i * .009, 16, 10), 0xfffaf0, [i % 2 ? .006 : -.006, .068 + i * .026, 0], [1, .55, 1]) } else { put(new T.CylinderGeometry(.13, .1, .015, 28), 0xffffff, [0, 0, 0]); put(new T.SphereGeometry(.075, 18, 10), 0xc07a34, [-.02, .015, 0], [1.1, .3, .8]); put(new T.SphereGeometry(.062, 18, 10), 0xc8321f, [-.02, .024, 0], [1.05, .28, .75]); put(new T.SphereGeometry(.046, 18, 10), 0xf7dc7c, [-.02, .034, 0], [1, .25, .75]); for (let i = 0; i < 6; i++) put(new T.BoxGeometry(.05, .01, .01), 0xe8b84a, [.075, .014 + i % 2 * .01, -.045 + i * .018]) } return g }
function swallow() { const q = snack; snack = null; held.visible = false; held.clear(); st.energy = Math.min(100, st.energy + q.e); st.belly = Math.min(100, st.belly + (q.belly || 0)); st.fuel = Math.min(100, st.fuel + (FOOD[q.n] || 0)); st.ate++; if (q.shape === 'cone' && st.who === 'chris') { boost = Math.max(boost, 20); say2('Chris’s favourite: fast feet'); } pop('+' + q.e + ' energy'); q.fx?.(); gain(3); check() }

/* ---------- panels ---------- */
let opener = null;
function open(id) { shut(); panel = id; keys.clear(); opener = document.activeElement; $(id).hidden = false; $(id).firstElementChild.focus(); $(id).firstElementChild.scrollTop = 0 }
function shut() { if (!panel) return; $(panel).hidden = true; panel = null; if (opener?.isConnected && opener !== body && opener.offsetParent) opener.focus({ preventScroll: true }); $('sure').hidden = true }
function openMenu() {
  open('menu'); const cur = current();
  $('ql').innerHTML = QUESTS.map(q => { const d = st.done.includes(q.id), v = d ? q.goal : Math.min(q.goal, Math.floor(q.v())); return `<div><div><b>${esc(q.n)}</b><span>${esc(q.d)}</span></div>${d ? '<em>Done</em>' : `<button data-q="${q.id}" class="${q === cur ? 'go' : 'quiet'}">${q === cur ? 'Following' : 'Follow, $' + q.pay}</button>`}<div class="bar" role="img" aria-label="${v} of ${q.goal}"><i style="width:${v / q.goal * 100}%"></i></div></div>` }).join('');
  $('bl').innerHTML = [...PARTS.map(p => [p, st.part[p]]), ['Belly', st.belly]].map(([n, v]) => `<div><span>${n}<b>${v < -3 ? 'Shrinking, ' : ''}${Math.round(v)}%</b></span><div class="bar"><i style="width:${Math.max(0, v)}%"></i></div></div>`).join('');
  $('dl').innerHTML = days().map(q => { const v = Math.min(q.goal, Math.floor(q.v())), d = st.day.got.includes(q.id); return `<div><div><b>${q.n}</b><span>${q.goal > 1 ? v.toLocaleString('en-AU') + ' of ' + q.goal.toLocaleString('en-AU') + (q.u || '') : d ? 'Finished' : 'Not yet'}</span></div><em>${d ? 'Done' : '$5'}</em><div class="bar"><i style="width:${v / q.goal * 100}%"></i></div></div>` }).join(''); put('ds', st.streak > 1 ? `Today, day ${st.streak} in a row` : 'Today'); put('bh', me1() + '’s build');
  put('tot', `${kgText(st.kg)} lifted, ${Math.round(st.run).toLocaleString('en-AU')} m covered, ${st.used.length} of ${S.length} stations used. Eat, then lift heavy, to get bigger. Run out of food or stop lifting and you slowly shrink. Pies grow the belly and cardio slims it down.`); toggles() }
const toggles = () => { put('sSound', st.sound ? 'Sound is on' : 'Sound is off'); put('sMusic', st.music ? 'Music is on' : 'Music is off'); put('sTune', 'Track: ' + TUNES[st.tune].n); rest3().forEach((n, i) => { const b = $(i ? 'sWho2' : 'sWho'); b.textContent = 'Play as ' + cap(n); b.dataset.n = n; b.hidden = !crew.ready(n) }); $('sParty').hidden = !newYear() };

/* ---------- controls ---------- */
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (!on || !playing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Escape') { e.preventDefault(); return photo ? snap(false) : panel ? shut() : cut ? skip() : ex ? leave() : openMenu() }
  if (panel) { if (e.code === 'Tab') { const f = [...$(panel).querySelectorAll('button:not(:disabled),input')].filter(b => b.offsetParent), a = f[0], z = f[f.length - 1]; if (e.shiftKey ? document.activeElement === a || !$(panel).contains(document.activeElement) || document.activeElement === $(panel).firstElementChild : document.activeElement === z) { e.preventDefault(); (e.shiftKey ? z : a)?.focus() } } return }
  const btn = document.activeElement?.tagName === 'BUTTON' && document.activeElement.matches(':focus-visible');
  if ((e.code === 'Space' || e.code === 'Enter') && btn && document.activeElement.id !== 'lift') return;
  if (flying > 0 && (e.code === 'Space' || e.code === 'KeyF')) { e.preventDefault(); keys.add(e.code); return }
  if (e.code === 'Space' && ride && lotOn) { e.preventDefault(); keys.add('Space'); return }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) cut ? skip() : ex ? pressLift() : jump() }
  else if (e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) use() }
  else if (e.code === 'KeyF') { if (!e.repeat && !ex) flex() }
  else if (e.code === 'KeyM') { if (!e.repeat) openMenu() }
  else if (MOVE[e.code]) { e.preventDefault(); if (ex) { if (!e.repeat && !cut && !ex.duel) leave() } keys.add(e.code); setTouch(false) } else if (e.key === 'Shift') keys.add('Shift') });
addEventListener('keyup', e => { keys.delete(e.code); if (e.key === 'Shift') keys.delete('Shift') });
addEventListener('blur', () => { keys.clear(); stick.x = stick.y = 0; stick.id = null });
document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) { if (playing) save(); ac?.suspend() } else ac?.resume() }); addEventListener('pagehide', () => playing && save());
let touch = matchMedia('(pointer:coarse)').matches; const setTouch = t => { touch = t; $('game').classList.toggle('touch', t) };
let flying = 0, hops = 0, hopAt = -9, upHeld = false, downHeld = false;
const jump = () => { if (cut) return skip(); if (ride && lotOn) return; if (flying > 0) return; if (ride) { tone(420, .3, { v: .16, type: 'square' }); tone(530, .3, { v: .12, type: 'square' }); return } if (!air && !act && !ex && playing) { vy = 3.9 * Math.sqrt(size); air = true; sfx.jump(); hops = clock - hopAt < 1.9 ? hops + 1 : 1; hopAt = clock; if (hops >= 3 && st.wear.back === 'cape' && !carrying && !race && size > .9) takeOff() } };
const mirrored = () => { const f = floorOf(ph); if (f) return py < 2.4 && (px > 2.6 && px < 7.6 || px > 12 && px < 21.6); const a = c.wall(4.6, 0), b = c.wall(24.6, 0), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, t = (px - a[0]) * ux + (py - a[1]) * uy; return t > 0 && t < L && Math.abs((px - a[0]) * uy - (py - a[1]) * ux) < 3.4 };
function takeOff() { flying = 60; hops = 0; air = false; auto = null; vy = 0; jy = Math.max(jy, .3); st.flew = (st.flew || 0) + 1; shout('You can fly', touch ? 'Hold Up and Down' : 'Hold Space to climb, F to drop'); sfx.grow(); burst(); shake = .6; put('jump', 'Up'); put('flex', 'Down'); close = { n: 1 } }
function landNow() { if (!flying) return; flying = 0; upHeld = downHeld = false; const f = floorOf(ph); if (stand(px, py, ph) === null) { const q = plan([px, py, f]); px = q[0]; py = q[1] } ph = f ? H : 0; if (jy > .1) { air = true; vy = 0 } put('jump', 'Jump'); put('flex', 'Flex'); close = { n: 1 }; sync() }
function flyMove(dt) { const w = wanted(dt), climb = (upHeld || keys.has('Space') ? 1 : 0) - (downHeld || keys.has('KeyF') ? 1 : 0); auto = null; flying -= dt; speed += ((w ? (w.run ? 7.5 : 3.5) * mix(.5, 1, w.l) : 0) - speed) * Math.min(1, dt * 3); vy += (climb * 3 - vy) * Math.min(1, dt * 5); let z = ph + jy; if (w) face += turn(Math.atan2(w.dx, -w.dy) - face) * Math.min(1, dt * 5);
  const f0 = (x, y, h) => lotOn ? 0 : h > H - .1 && c.inside([x, y], MEZ) ? 1 : 0, ok = (x, y, h) => { const f = f0(x, y, h); return open3(x, h + .3, -y) && open3(x, h + 1.3, -y) && (h - (f ? H : 0) > 2.25 || cell(c.reach[f], x, y) > .45) }, s = speed * dt, dx = Math.sin(face) * s, dy = -Math.cos(face) * s;
  if (ok(px + dx, py + dy, z)) { px += dx; py += dy } else if (ok(px + dx, py, z)) px += dx; else if (ok(px, py + dy, z)) py += dy; else speed *= .8; const f = f0(px, py, z), nz = clamp(z + vy * dt, f ? H : 0, lotOn ? 16 : 4.15); if (nz > z ? ok(px, py, nz) : lotOn ? open3(px, nz + .2, -py) && (nz > 2.25 || cell(c.reach[0], px, py) > .4) : nz - (f ? H : 0) > 2.25 || cell(c.reach[f], px, py) > .4) z = nz; else { vy = 0; if (climb < 0) { const q = plan([px, py, f]), l = Math.hypot(q[0] - px, q[1] - py) || 1, m = Math.min(l, 2.5 * dt); px += (q[0] - px) / l * m; py += (q[1] - py) / l * m } } ph = f ? H : 0; jy = Math.max(0, z - ph); gait += s; if (climb < 0 && jy < .02 || flying <= 0) { if (flying <= 0) say2('Back to earth'); landNow(); flying = 0 } sync() }
const flyO = () => { const k = clamp(speed / 5), w = Math.sin(clock * 2.2) * .02, q = (a, b) => a.map((v, i) => mix(v, b[i], k)); return { p: [0, .95 + w, 0], pitch: 1.32 * k, lean: .02, nod: mix(-.05, -.75, k), twist: .15 * k, h: [q([.5, 1.12, .12], [.2, 1.12 + w, 1.12]), q([-.5, 1.12, .12], [-.3, .82, .05])], ep: [.8, -.5, -.3], ax: 'z', f: [q([.1, .12, -.06], [.09, .9, -.86]), q([-.1, .2, -.16], [-.1, .86, -.8])], kp: [.1, mix(.1, -1, k), mix(1, .1, k)], toe: mix(.5, 1.4, k) } };
let moveN = 0; const MOVES = ['flex', 'side', 'disco', 'robot'];
function flex() { if (ride || flying > 0 || cut || ex || act || air || carrying) return; act = MOVES[moveN++ % 4]; actT = act === 'flex' || act === 'side' ? 2.2 : 3.6; auto = null; yaw = face + .35; dragAt = clock; sfx.set(); if (mirrored()) { st.mirror++; pop('Looking good', 1); gain(2); check() } }
const el = R.domElement, look = {};
el.addEventListener('pointerdown', e => {
  if (!on || !playing || panel) return; audio(); if (cut) return skip(); document.activeElement?.blur?.(); if (e.pointerType !== 'mouse') setTouch(true); el.setPointerCapture(e.pointerId);
  const o = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0 };
  if (e.pointerType !== 'mouse' && !ex && stick.id === null && e.clientX < innerWidth * .46 && e.clientY > innerHeight * .4) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; o.stick = 1; const s = $('stick').style; s.left = e.clientX - 62 + 'px'; s.bottom = 'auto'; s.top = e.clientY - 62 + 'px' }
  look[e.pointerId] = o });
el.addEventListener('pointermove', e => { const o = look[e.pointerId]; if (!on || !o) return; const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY; o.far = Math.max(o.far, Math.hypot(o.x - o.x0, o.y - o.y0));
  if (o.stick) { let x = (e.clientX - stick.ox) / 46, y = (stick.oy - e.clientY) / 46, l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } stick.x = x; stick.y = y; $('stick').firstElementChild.style.transform = `translate(${x * 40}px,${-y * 40}px)` }
  else if (o.far > 5) { const k = e.pointerType === 'mouse' ? .0052 : .0078; yaw -= dx * k; pitch = clamp(pitch + dy * k * .8, -.12, 1.2); dragAt = clock } });
const lift = e => { const o = look[e.pointerId]; if (!o) return; delete look[e.pointerId]; if (o.stick) { stick.id = null; stick.x = stick.y = 0; $('stick').firstElementChild.style.transform = ''; const s = $('stick').style; s.left = s.top = s.bottom = '' } if (on && playing && e.type === 'pointerup' && o.far < 8 && !ex && !panel && !photo) tapAt(e) };
el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift);
el.addEventListener('wheel', e => { if (!on || !playing) return; e.preventDefault(); dist = clamp(dist * (1 + Math.sign(e.deltaY) * .1), 1.8, 7) }, { passive: false });
// tap a machine and he walks there and starts; tap the floor and he walks there
const ray = new T.Raycaster();
function tapAt(e) {
  if (lotOn) return;
  const q = el.getBoundingClientRect(), f = floorOf(ph); ray.setFromCamera({ x: (e.clientX - q.left) / q.width * 2 - 1, y: 1 - (e.clientY - q.top) / q.height * 2 }, cam);
  const hit = ray.intersectObjects([...hits.filter(m => m.userData.f === f), VEND.hit, LOCK.hit])[0], u = hit?.object.userData;
  if (u?.vend) return goTo(VEND.p, 0, () => { face = 0; openVend() }); if (u?.lock) return goTo(LOCK.p, 0, openShop); if (u) return goTo(c.door(u), u.f, () => begin(u.id));
  const p = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), -(f ? H : 0)), V()); if (p && p.distanceTo(cam.position) < 26 && c.inside([p.x, -p.z], f ? MEZ : OUT)) goTo(plan([p.x, -p.z, f]), f) }
function goTo(p, f, then) { if (ride) return; if (carrying && then && f === 0 && Math.hypot(p[0] - RACK[0], p[1] - RACK[1]) < 1) then = use; if (ph > .05 && ph < H - .05) return say2('Finish the stairs first'); const r = c.leg({ p: [px, py], f: floorOf(ph) }, { p, f }); auto = { r, i: 1, then, t: 0 }; if (r.length < 2) { auto = null; then?.() } }

/* ---------- moving ---------- */
function wanted(dt) {
  let x = stick.x, y = stick.y, l = Math.hypot(x, y), run = l > .72; if (l < .16) x = y = l = 0;
  let kx = 0, ky = 0; for (const k of keys) if (MOVE[k]) { kx += MOVE[k][0]; ky += MOVE[k][1] } if (kx || ky) { l = Math.hypot(kx, ky); x = kx / l; y = ky / l; l = 1; run = !keys.has('Shift') }
  if (l) { auto = null; const s = Math.sin(yaw), k = Math.cos(yaw); return { dx: -s * y + k * x, dy: k * y + s * x, l: Math.min(1, l), run } }
  if (auto) { const a = auto; a.t += dt; while (a.i < a.r.length && Math.hypot(a.r[a.i][0] - px, a.r[a.i][1] - py) < .16) { a.i++; a.t = 0 } if (a.i >= a.r.length) { auto = null; a.then?.(); return null } if (a.t > 7) { auto = null; return null } const q = a.r[a.i], d = Math.hypot(q[0] - px, q[1] - py); return { dx: (q[0] - px) / d, dy: (q[1] - py) / d, l: 1, run: true, max: d } }
  return null }
function move(dt) {
  if (flying > 0) return flyMove(dt); if (ride) return seat ? along2(dt) : drive(dt);
  const w = act || panel || cut || race?.go > 0 ? null : wanted(dt); if (ex || panel) return; // reaching a machine can start a set or open the vending machine
  const tired = st.energy < 5, top = (w ? (w.run ? 5 : 2.1) * mix(.6, 1, w.l) * (boost > 0 ? 1.6 : 1) * (tired ? .5 : 1) * (carrying ? .8 : 1) * Math.pow(size, .55) : 0); speed += (top - speed) * Math.min(1, dt * (w ? 9 : 13)); if (speed < .04) speed = 0;
  if (w) { const to = Math.atan2(w.dx, -w.dy); face += turn(to - face) * Math.min(1, dt * 13); let d = Math.min(speed * dt, w.max ?? 9), done = 0;
    for (const a of [0, .45, -.45, .9, -.9, 1.3, -1.3]) { const k = d * Math.cos(a), s = Math.sin(a), q = Math.cos(a), nx = px + (w.dx * q - w.dy * s) * k, ny = py + (w.dx * s + w.dy * q) * k, h = stand(nx, ny, ph); if (h !== null) { px = nx; py = ny; ph = mix(ph, h, 1); done = k; break } }
    gait += done; if (!done) speed *= .5; if (!air) st.run += done; if (boost <= 0 && !race) st.energy = Math.max(0, st.energy - done * .035); }
  else st.energy = Math.min(Math.max(st.energy, 35), st.energy + dt * 1.2);
  if (air) { vy -= 10.5 * dt; jy += vy * dt; if (jy <= 0) { jy = 0; air = false; vy = 0; size > 1.3 ? (sfx.stomp(), shake = 1) : sfx.step() } }
  const fl = Math.floor(gait / (speed > 3.2 ? 1.2 : .74) / Math.sqrt(size)); if (fl !== footN) { footN = fl; if (speed > .5 && !air) { sfx.step(); if (size > 1.3) { sfx.stomp(); shake = Math.max(shake, .45) } } }
  if (ph > H - .06 && !high) { high = true; st.stairs++ } else if (ph < .05) high = false;
  for (const s of SHAKERS) if (!st.shakers.includes(s.i) && Math.abs(s.h - ph) < .6 && Math.hypot(s.p[0] - px, s.p[1] - py) < .65) { st.shakers.push(s.i); s.g.visible = false; sfx.pick(); sfx.coin(); st.coins += 1; gain(6); pop('Shaker ' + st.shakers.length + ' of 10', 1); check() }
  for (const p of crew.people || []) if (!p.s && !p.gone && Math.abs(p.h - ph) < .5) { const d = Math.hypot(p.x - px, p.y - py); if (d < .5 && d > .01 && !p.path) { const nx = p.x + (px - p.x) / d * .5, ny = p.y + (py - p.y) / d * .5, h = stand(nx, ny, ph); if (h !== null) { px = nx; py = ny; ph = h } } }
  if (ph < .3 && jy < .4) { const d = Math.hypot(cart.x - px, cart.y - py), m = .8; if (d < m && d > .01) { const nx = cart.x + (px - cart.x) / d * m, ny = cart.y + (py - cart.y) / d * m, h = stand(nx, ny, ph); if (h !== null) { px = nx; py = ny } } }
  st.sweat = Math.max(0, st.sweat - dt * .008); sync() }
const LRs = f => [f(1), f(-1)], wide = p => .27 + .07 * (p.Arms || 0) + .045 * (p.Back || 0) + .05 * (p.belly || 0);
function strideO(gait, speed, p, size) { const hx = wide(p), r = ss(2.4, 4.2, speed), cyc = mix(1.45, 2.4, r) * Math.sqrt(size), a = clamp(speed / 1.6, .35, 1), q = gait / cyc, len = mix(.72, .84, r) * a, up = mix(.16, .34, r) * a, sp = mix(.5, .36, r), g = [c.step(q, len, up, sp), c.step(q + .5, len, up, sp)], sw = Math.sin(q * TAU);
  const o = { p: [0, mix(.915, .9, r) + mix(.02, .06, r) * Math.abs(Math.cos(q * TAU)), 0], lean: mix(.07, .24, r), twist: -mix(.1, .16, r) * sw, nod: -.02, f: g.map((k, i) => [(i ? -1 : 1) * (.09 + .03 * (p.Legs || 0)), .09 + k[1], k[0] - .05 * r]), toe: g.map(k => k[1] * 2.3 - (k[0] > .2 ? .22 : 0)), h: LRs(s => [s * (hx - .03 * r), mix(1.02, 1.17, r) + .05 * Math.abs(sw), .12 + .05 * r - s * sw * mix(.24, .3, r)]), ax: 'z' }; if (r > .5) o.ep = [.4, -.5, -1]; return o }
function idleO(z, p) { const b = Math.sin(z * 1.9) * .006, hx = wide(p); return { p: [0, .94 + b, 0], h: LRs(s => [s * hx, .85 + b, .05]), ax: 'z', nod: .03 * Math.sin(z * .6), twist: .03 * Math.sin(z * .5), f: LRs(s => [s * (.11 + .02 * (p.Legs || 0)), .09, 0]) } }
// 0 double biceps to the beat, 1 most muscular, 2 disco, 3 and 4 held flexes, 5 side chest, 6 robot
function danceO(z, n) { const b = z * 117 / 60, k = Math.exp(-(b % 1) * 4.5), hop = n > 2 && n < 6 ? 0 : .05 * Math.abs(Math.sin(b * PI)), sw = n > 2 && n < 6 ? 0 : Math.sin(b * PI);
  if (n === 1 || n === 3) return { p: [0, .92 + hop * .6, 0], lean: .06, twist: .25 * sw, nod: -.05, h: LRs(s => [s * .34, 1.14 - .04 * k, .3]), ep: [1, .1, -.2], ax: 'y', f: LRs(s => [s * .19, .09, 0]), kp: [.3, 0, 1] };
  if (n === 2) { const up = Math.floor(b / 2) % 2, q = ss(0, .3, b % 1); return { p: [.05 * sw, .9 + hop, 0], lean: .04, twist: .2 * sw, h: up ? [[mix(.2, .5, q), mix(1.1, 1.78, q), .16], [-.27, .98, .12]] : [[.27, .98, .12], [-mix(.2, .5, q), mix(1.1, 1.78, q), .16]], ep: [.8, -.6, -.2], ax: 'z', f: [[.16, .09 + .1 * Math.max(0, sw), 0], [-.16, .09 + .1 * Math.max(0, -sw), 0]], kp: [.4, 0, 1] } }
  if (n === 5) return { p: [0, .92, 0], lean: -.02, twist: .75, nod: -.02, h: [[.16, 1.16, .26], [.1, 1.15, .24]], ep: [1, -.2, -.1], ax: 'y', f: [[.12, .09, .08], [-.12, .09, -.04]], kp: [.25, 0, 1] };
  if (n === 6) { const s = Math.floor(b) % 4, j = ss(0, .14, b % 1), A = [[.42, 1.2, .3], [.42, .95, .3], [.42, 1.55, .2], [.42, 1.2, .3]], B = [[-.42, .95, .3], [-.42, 1.55, .2], [-.42, 1.2, .3], [-.42, .95, .3]], m = (a, q) => a.map((v, i) => mix(v, q[i], j)); return { p: [0, .93, 0], twist: mix([.3, -.3, 0, .3][s], [-.3, 0, .3, .3][s], j), nod: 0, h: [m(A[(s + 3) % 4], A[s]), m(B[(s + 3) % 4], B[s])], ep: [1, -.3, 0], ax: 'z', f: LRs(q => [q * .14, .09, 0]) } }
  return { p: [0, .925 + hop * .5, 0], lean: -.04, twist: .12 * sw, nod: .02, h: LRs(s => [s * .42, 1.74 + .04 * k, .02]), ep: [1, -.25, -.1], ax: 'z', f: LRs(s => [s * .17, .09, 0]), kp: [.25, 0, 1] } }
// how he stands, walks, runs, jumps, eats, flexes and dances
function pose(dt) {
  if (ride) { me.updateMatrix(); c.posed(me.matrix, seat ? rideO[seat - 1](clock) : seatO()); return }
  if (flying > 0) { me.updateMatrix(); c.posed(me.matrix, flyO()); return }
  if (photo && !speed) { me.updateMatrix(); c.posed(me.matrix, POSES[posing]()); return }
  const p = shapeNow, hx = wide(p), L = f => [f(1), f(-1)], z = clock; me.updateMatrix(); let o;
  if (MOVES.includes(act) || party > 0 && !speed && !act && !air) o = act === 'flex' ? danceO(z, actT < 1.1 ? 3 : 4, p) : act === 'side' ? danceO(z, 5, p) : act === 'disco' ? danceO(z, 2, p) : act === 'robot' ? danceO(z, 6, p) : danceO(z, Math.floor(z * 117 / 240) % 3, p);
  else if (act === 'eat') { const e = actT > 1.7 ? 0 : ss(1.7, 1.35, actT) * ss(0, .3, actT), hy = mix(1.12, 1.55, e), hz = mix(.36, .19, e); o = { p: [0, .935, 0], nod: -.12 * e, h: [[hx, .86, .05], [-.05 - .03 * (1 - e), hy, hz]], ep: [.9, -.7, -.1], ax: 'z', f: L(s => [s * .11, .09, 0]) } }
  else if (air) { const k = clamp(jy / .4); o = { p: [0, .95, 0], lean: .12, h: L(s => [s * (hx + .12), mix(.95, 1.45, k), .22]), ax: 'z', nod: -.05, f: [[.11, .09 + .2 * k, .12], [-.11, .09 + .08 * k, -.16]], toe: .4 * k } }
  else { o = speed > .05 ? strideO(gait, speed, p, size) : idleO(z, p); if (carrying) o.h[1] = [-.31, .88, .06] }
  c.posed(me.matrix, o);
  if (held.visible && c.now['ha-1']) { const [q, r] = c.now['ha-1']; held.position.copy(V(0, -.075, .02).applyQuaternion(r).add(q)); held.position.sub(me.position).multiplyScalar(size).add(me.position); held.quaternion.copy(me.quaternion); held.scale.setScalar(size) } }
// every machine joins in when a big activity is finished
function dance() { if (party <= 0) return; const b = clock * 117 / 60, u = .5 - .5 * Math.cos(b * TAU); for (const s of S) { const g = MV[s.id]?.g, e = EX[s.id]; if (!g || !e || c.demo()?.s === s || ['store', 'soft', 'box'].includes(s.id)) continue; try { e.f(s.id.charCodeAt(0) % 2 ? u : 1 - u, clock, g) } catch {} for (const n in g) g[n].updateMatrix() } sun.color.setHSL(b * .125 % 1, .75, .68) }
function calmDown() { for (const s of S) { const g = MV[s.id]?.g; if (!g || c.demo()?.s === s || crew.people?.some(p => p.s === s)) continue; for (const n in g) { g[n].position.set(0, 0, 0); g[n].quaternion.identity(); g[n].visible = true; g[n].updateMatrix() } } sun.color.set(0xfff6ea); levels() }

/* ---------- camera ---------- */
const eye = V(), tgt = V(), look3 = V(); let tgtSet = false, camOn = false, swoop = 0;
const open3 = (x, h, z) => { if (lotOn) return lot.open(x, h, z); const p = [x, -z]; if (h < .12 || h > 6.2 || !c.inside(p, OUT) || c.edge(p, OUT) < .16) return false; if (h < H && (c.inside(p, BLOCK) || p[0] < 18.6 && p[1] < 5.72)) return false; if (h > H - .36 && h < H + .12 && c.inside(p, MEZ)) return false; return true };
function camera(dt) {
  const v = cut?.cam ? cut.cam(clamp(cut.t / cut.dur)) : cine ? cine.cam(cine.t) : null; if (v) { const [e, a, f, soft] = v; if (soft && camOn) { eye.lerp(e, 1 - Math.exp(-6 * dt)); look3.lerp(a, 1 - Math.exp(-8 * dt)) } else { eye.copy(e); look3.copy(a) } camOn = true; cam.position.copy(eye); cam.lookAt(look3); const q = f * (cam.aspect < 1 ? 1.28 : 1); if (Math.abs(cam.fov - q) > .1 || cam.near !== .05) { cam.fov = q; cam.near = .05; cam.updateProjectionMatrix() } ctl.target.copy(look3); cam.updateMatrixWorld(); tgtSet = false; return } camOn = false;
  const q = c.now.pel?.[0], t = ex?.duel ? ex.duel.mid : ex && q ? V(q.x, (by[ex.id].f || c.demo()?.s.f ? H : 0) + 1.12, q.z) : V(px, ph + jy * (flying > 0 ? .95 : .5) + 1.32 * size, -py); if (!tgtSet || tgt.distanceTo(t) > 5) { tgt.copy(t); tgtSet = true } else tgt.lerp(t, 1 - Math.exp(-(ex ? 7 : 14) * dt));
  if (!ex && speed > .5 && clock - dragAt > 1.1) { const d = turn(face + PI - yaw); if (Math.abs(d) < 2.5) yaw += d * Math.min(1, dt * (touch ? 1.7 : 1.3)); pitch += ((ride ? .46 : .26) - pitch) * Math.min(1, dt * .8) }
  const portrait = cam.aspect < 1, want = dist * (ex ? 1 : mix(.55, 1, clamp(size)) * (size > 1 ? 1.08 : 1)) * (portrait ? 1.12 : 1), cp = Math.cos(pitch), sy = yaw + swoop * .9, dir = V(Math.sin(sy) * cp, Math.sin(pitch), Math.cos(sy) * cp); if (swoop) swoop = swoop < .004 ? 0 : swoop * Math.exp(-3.2 * dt); let ok = .5; for (let d = .3; d <= want + .15; d += .14) { if (!ex && !open3(tgt.x + dir.x * d, tgt.y + dir.y * d, tgt.z + dir.z * d)) break; ok = d }
  const g = Math.min(want, Math.max(.7, ok - .1)); distNow = g < distNow ? mix(distNow, g, 1 - Math.exp(-16 * dt)) : mix(distNow, g, 1 - Math.exp(-3 * dt)); eye.copy(tgt).addScaledVector(dir, distNow);
  if (shake > 0) { shake = Math.max(0, shake - dt * 3); if (!calm.matches) { eye.x += (Math.random() - .5) * .05 * shake; eye.y += (Math.random() - .5) * .07 * shake } }
  const fov = (portrait ? 62 : 50) + (boost > 0 && speed > 5 ? 6 : 0) + (lotOn && ride ? clamp((speed - 5) / 9) * 15 : 0); if (Math.abs(cam.fov - fov) > .1) { cam.fov = mix(cam.fov, fov, Math.min(1, dt * 6)); cam.updateProjectionMatrix() }
  if (cam.near !== .12) { cam.near = .12; cam.updateProjectionMatrix() }
  const aimAt = tgt.clone(); if (ex) { if (innerHeight < 480) aimAt.addScaledVector(V(Math.cos(yaw), 0, -Math.sin(yaw)), ex.duel ? 1.6 : .95), aimAt.y -= .1; else aimAt.y -= portrait ? .55 : .42 } cam.position.copy(eye); cam.lookAt(aimAt); ctl.target.copy(tgt); cam.updateMatrixWorld() }
function titleCam(dt) { const a = 5.98 + .1 + .28 * Math.sin(clock * .25), p = cam.aspect < 1, d = p ? 6.2 : 4.7; tgt.set(5, 1.02, -10.2); const t = tgt.clone(); cam.fov = p ? 48 : 36; cam.near = .12; const s = V(Math.cos(a), 0, -Math.sin(a)); t.addScaledVector(s, p ? 0 : -1.05); if (p) t.y -= .72; cam.position.set(tgt.x + Math.sin(a) * d, 1.25, tgt.z + Math.cos(a) * d); cam.lookAt(t); cam.updateProjectionMatrix(); ctl.target.copy(tgt) }

/* ---------- the other people, clothes and weights ---------- */
const LOCK = { x: 13.7, y: 5.75, p: plan([13.7, 6.6]) }; LOCK.hit = new T.Mesh(box, new T.MeshBasicMaterial({ visible: false })); LOCK.hit.scale.set(3.6, 1.9, .5); LOCK.hit.position.set(13.7, .95, -5.75); LOCK.hit.userData = { lock: 1 }; world.add(LOCK.hit);
const kitOf = { clamp, mix, bump, ss, turn, paint, PI, TAU, BASE, strideO, idleO, danceO, forms: () => skins, busy: () => !!ex, out: () => lotOn };
const crew = window.WayneCrew(c, kitOf), loads = window.WayneLoads(Object.assign(Object.create(c), { box, cell: (x, y, f) => cell(c.reach[f], x, y) }), kitOf), mates = () => (crew.people || []).filter(p => p.pal), squad = () => mates().filter(p => p.follow && !p.gone);
function setup() { if (skins) return; crew.shirtPrint && c.skins.push(crew.shirtPrint()); measure(); crew.make() }
function wearNow() { crew.be(st.who); crew.dress(st.wear); mates().forEach(p => p.follow = false) }
function names() { for (const n of ['wayne', 'liam', 'chris']) { const b = $('play_' + n); b.disabled = !c.ready() || !crew.ready(n); if (!b.dataset.bad) b.textContent = b.disabled ? cap(n) + '…' : cap(n) } net?.names() }
const SHOP = [['red', 'shirt', 'Red tee', 6, '#d9261c'], ['black', 'shirt', 'Black tee', 6, '#2b2c30'], ['blue', 'shirt', 'Blue tee', 6, '#2b62e0'], ['pink', 'shirt', 'Hot pink tee', 8, '#ff5aa5'], ['gold', 'shirt', 'Gold tee', 40, '#f2b21c'], ['xmas', 'shirt', 'Christmas shirt', 15, '#d9f0e0'], ['band', 'hat', 'Headband', 8, '#d9261c'], ['party', 'hat', 'Party hat', 12, '#2b62e0'], ['cowboy', 'hat', 'Cowboy hat', 20, '#8a5a2c'], ['cap', 'hat', 'Out Of Office cap', 45, '#7a3a22'], ['crown', 'hat', 'Crown', 60, '#f2b21c'], ['shades', 'eyes', 'Shades', 12, '#0a0a0c'], ['chain', 'neck', 'Gold chain', 25, '#f2b21c'], ['cape', 'back', 'Cape', 35, '#d9261c']];
const PIC = { cap: 'M12 42C12 20 26 10 42 10s28 11 28 30c4 6 8 11 9 17-14-9-36-11-52-8-8 1-15-1-15-7zM39 5h7v6h-7z', shirt: 'M22 12l12-5q6 6 12 0l12 5 10 14-11 7-3-4v41H26V29l-3 4-11-7z', band: 'M12 32h56v14H12z', party: 'M40 6l20 60H20zM40 2l5 6-5 5-5-5z', cowboy: 'M4 48q14 12 36 12t36-12q-10 0-16-4-2-26-20-26T20 44q-6 4-16 4z', crown: 'M12 62V22l14 16L40 14l14 24 14-16v40z', shades: 'M6 30h68v6l-4 2q-2 16-15 16-12 0-13-14h-4q-1 14-13 14-13 0-15-16l-4-2z', chain: 'M14 8q2 36 26 46 24-10 26-46h-7q-2 28-19 38-17-10-19-38zM40 50a11 11 0 100 22 11 11 0 000-22z', cape: 'M28 8h24l14 62q-13 6-26 0-13 6-26 0z' };
function openShop() { open('shop'); drawShop() }
function drawShop() { const it = (id, slot, n, $$, col) => { const own = st.own.includes(id) || id === 'grey', on = st.wear[slot] === id; return `<button data-w="${id}" ${!own && $$ > st.coins ? 'disabled' : ''} aria-pressed="${on}"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="${PIC[slot === 'shirt' ? 'shirt' : id]}" fill="${col}" stroke="#16171a" stroke-width="2" stroke-linejoin="round"/></svg><b>${n}</b><em>${on ? slot === 'shirt' ? 'Wearing' : 'Take off' : own ? 'Put on' : '$' + $$}</em></button>` }; $('sl').innerHTML = it('grey', 'shirt', { liam: 'I Hate Golf tee', wayne: 'Wayne’s own tee', chris: 'Chris’s khaki tee' }[st.who], 0, { liam: '#ffffff', wayne: '#d3ccc0', chris: '#5a5848' }[st.who]) + SHOP.map(q => it(...q)).join(''); put('sc', 'You have $' + st.coins) }
function shop(id) { const q = SHOP.find(q => q[0] === id) || ['grey', 'shirt', '', 0]; if (!st.own.includes(id)) { if (q[3] > st.coins) return; st.coins -= q[3]; st.own.push(id); sfx.coin(); st.wear[q[1]] = id; check() } else st.wear[q[1]] = st.wear[q[1]] === id && q[1] !== 'shirt' ? '' : id; crew.dress(st.wear); sfx.pick(); drawShop(); hud(); save() }

/* ---------- talking ---------- */
let lastWow = -9, bub = null, talkDo = [];
function bubble(p, t) { bub = { p, t: 2.8 }; $('bubble').textContent = t; $('bubble').hidden = false; p.wave = p.s || p.follow ? 0 : 1 }
function bubbles(dt) { if (!bub) return; bub.t -= dt; const q = crew.spot(bub.p).project(cam), r = $('stage'); if (bub.t <= 0 || q.z > 1 || cut?.cam) { $('bubble').hidden = true; if (bub.t <= 0) bub = null; return } $('bubble').hidden = false; $('bubble').style.transform = `translate(${clamp((q.x + 1) / 2 * r.clientWidth, 130, r.clientWidth - 130)}px,${clamp((1 - q.y) / 2 * r.clientHeight, 150, r.clientHeight - 200)}px) translate(-50%,-100%)` }
function talk(p) {
  if (!st.met.includes(p.id)) { st.met.push(p.id); gain(5); check() } p.still = 4; const line = p.say[p.line++ % p.say.length], A = [];
  if (p.pal) { A.push([p.follow ? 'Do your own thing' : 'Train with me', () => { p.follow = !p.follow; if (!p.follow) { p.path = null; crew.up(p) } bubble(p, p.follow ? 'Let’s go.' : 'Catch you later.'); if (p.follow) say2(`Training squad: ${20 * squad().length}% more gains`) }]); A.push(['Lift-off', () => duelStart(p)]) }
  if (p.id === 'baz') A.push([st.lvlBaz ? 'Rematch' : 'Lift-off', () => duelStart(p)]);
  if (p.id === 'kev') A.push(['Race a lap', () => net?.others ? net.race() : raceStart()]);
  if (p.id === 'rosa') A.push(['High five', () => { if (clock - (p.five ?? -99) > 90) { p.five = clock; st.energy = Math.min(100, st.energy + 30); sfx.set(); pop('+30 energy', 1); bubble(p, 'Strong hands. Good boy.') } else bubble(p, 'One is enough. Go and lift.') }]);
  if (!A.length) return bubble(p, line); open('talk'); put('tn', p.n); put('tl', line); talkDo = A.map(a => a[1]); $('tb').innerHTML = A.map((a, i) => `<button data-t="${i}" class="go">${a[0]}</button>`).join('') + `<button data-t="${A.length}" class="quiet">See ya</button>` }

/* ---------- lift-off: first to ten clean and presses ---------- */
const ARENA = (() => { let b = null; for (let x = 4; x < 27; x += .4) for (let y = 7; y < 21; y += .4) { let r = 0; while (r < 2.2) { let ok = 1; for (let a = 0; a < 12; a++) if (cell(c.reach[0], x + Math.cos(a * TAU / 12) * (r + .2), y + Math.sin(a * TAU / 12) * (r + .2)) < .5) { ok = 0; break } if (!ok) break; r += .2 } if (!b || r > b.r + .01) b = { x, y, r } } { // face the way with the longest clear view
  let v = -1; for (let i = 0; i < 24; i++) { const f = i / 24 * TAU, sx = Math.cos(f), sy = Math.sin(f), free = (x, y) => cell(c.reach[0], x, y) > .5; if (!free(b.x + sx * .95, b.y + sy * .95) || !free(b.x - sx * .95, b.y - sy * .95)) continue; let n = 0; for (let d = .4; d < 5; d += .2) { for (const s of [-.7, 0, .7]) if (free(b.x + Math.sin(f) * d + sx * s, b.y - Math.cos(f) * d + sy * s)) n++; else if (d < 3.4) n -= 2 } if (n > v) { v = n; b.f = f } } b.f ??= 2.2 }
  return b })();
const bars = [0, 1].map(() => { const g = new T.Group(); for (const m of c.kit('bar', 1).children) { const q = m.clone(); g.add(q) } g.visible = false; scene.add(g); return g }); c.kit('bar', 1).visible = false;
const pressO = (u, p) => { const y = u < .5 ? mix(.84, 1.4, ss(0, .5, u)) : mix(1.4, 1.98, ss(.5, 1, u)), z = mix(.26, .1, ss(.2, 1, u)) + .03, d = bump(u, .12, .12) + .7 * bump(u, .5, .08); return { p: [0, .93 - .1 * d, -.04 * d], lean: .22 * (1 - ss(0, .3, u)) + .1 * d, nod: -.1 * ss(.5, 1, u), h: LRs(s => [s * .31, y, z]), ep: u < .3 ? [.5, -.4, -.7] : [.6, -1, .3], ax: 'in', f: LRs(s => [s * .17, .09, 0]), kp: [.3, 0, 1], y, z } };
function duelStart(p, side = 1) {
  landNow();
  if (ride) hopOff(); if (ex) leave(); if (carrying) return say2('Put the dumbbell away first'); if (lotOn) return p.guest ? 0 : bubble(p, 'Inside, by the racks.'); if (floorOf(ph)) return bubble(p, 'Meet me downstairs, on the open floor.');
  const A = ARENA, lv = p.pal ? st.duels : st.lvlBaz, f = A.f, sx = Math.cos(f), sz = -Math.sin(f), pos = s => V(A.x + sx * s * .95, 0, -A.y + sz * s * .95);
  if (p.s) crew.settle(p.s); p.s = null; p.path = null; p.follow = false; p.exact = true; const a = pos(side), b = pos(-side); px = a.x; py = -a.z; ph = jy = 0; air = false; speed = 0; face = f; sync(); p.x = b.x; p.y = -b.z; p.h = 0; p.face = f; p.M.makeRotationY(f).setPosition(b);
  c.quit(); ex = { duel: { p, net: p.guest, mine: 0, theirs: 0, go: 3.2, t: 0, u: 0, every: Math.max(1.55, (p.pal ? 2.7 : 3) - .22 * lv), mid: V(A.x, 1.05, -A.y) }, n: 0, m: 0, dir: 1, zc: .5, rep: null, u: 0, combo: 0, o: [], id: null, h: null };
  bars.forEach(q => q.visible = true); if (!p.guest) p.pose = () => { const o = pressO(ex?.duel?.u || 0); return o }; yaw = f; pitch = .16; dist = cam.aspect < 1 ? 5.4 : 4; swoop = calm.matches ? 0 : 1; tgtSet = false; dragAt = clock; $('game').classList.add('busy'); $('work').hidden = false; $('near').hidden = true; workUI(); put('ws', 'First to 10'); shout('Lift-off', me1() + ' v ' + p.n); sfx.beep() }
function duel(dt) {
  const D = ex.duel; if (D.go > 0) { const was = Math.ceil(D.go); D.go -= dt; if (Math.ceil(D.go) !== was) D.go > 0 ? (sfx.beep(), pop(String(Math.ceil(D.go)), 1)) : (sfx.beep(1), pop('Go', 1)) }
  else if (!D.over) {
    D.t += dt; if (!D.net) { const q = D.t % D.every / D.every; D.u = q < .35 ? ss(0, .35, q) : q < .45 ? 1 : 1 - ss(.45, .85, q); const n = Math.floor(D.t / D.every + .55); if (n > D.theirs) { D.theirs = n; sfx.tap(); duelUI() } }
    if (ex.rep) { const r = ex.rep; r.t += dt; const k = r.t / (r.good ? .85 : .75); ex.u = r.good ? (k < .4 ? ss(0, .4, k) : k < .5 ? 1 : 1 - ss(.5, 1, k)) : .46 * Math.sin(PI * clamp(k)); if (k >= 1) { ex.rep = null; ex.u = 0; if (r.good) { D.mine++; if (D.net) net.rep(D.p, D.mine); duelUI() } newZone() } }
    else { ex.m += ex.dir * dt / 1.12; if (ex.m > 1) { ex.m = 2 - ex.m; ex.dir = -1 } if (ex.m < 0) { ex.m = -ex.m; ex.dir = 1 } $('mark').style.left = ex.m * 100 + '%' }
    if (D.mine >= 10 || D.theirs >= 10) { D.over = 3; D.win = D.mine >= 10; if (D.win) { st.duels++; if (D.p.id === 'baz') st.lvlBaz++; st.coins += 8; gain(30); sfx.win(); burst(); shout(me1() + ' wins', '$8, and bragging rights'); if (!D.net) D.p.pose = () => crew.people && { ...idleO(clock, D.p.build), nod: .35, h: LRs(s => [s * .16, 1.02, .2]) } } else { sfx.miss(); shout(D.p.n + ' wins', 'So close. Go again'); if (!D.net) D.p.pose = () => danceO(clock, 0) } bars.forEach((b, i) => { b.position.y = .225 }) } }
  else { D.over -= dt; c.posed(me.matrix, D.win ? danceO(clock, 0) : { ...idleO(clock, shapeNow), nod: .35 }); if (D.over <= 0) { const p = D.p, w = D.win; endDuel(); if (!p.guest) bubble(p, w ? ['Fair play. Massive.', 'I had a big lunch.', 'Again. Now.'][st.duels % 3] : ['Eat a pie. Come back.', 'Better luck next arvo.'][clock % 2 | 0]); check() } return }
  const o = pressO(ex.u + .01 * Math.sin(clock * 3)); c.posed(me.matrix, o); if (D.net) net.bar(D.p, bars[1]); [[me.matrix, o], [D.p.M, pressO(D.u)]].slice(0, D.net ? 1 : 2).forEach(([M, q], i) => { bars[i].position.set(0, q.y, q.z).applyMatrix4(M); bars[i].quaternion.setFromRotationMatrix(M) }) }
const duelUI = () => { const D = ex.duel; put('ws', `${me1()} ${D.mine}, ${D.p.n} ${D.theirs}`); [...$('pips').children].forEach((e, i) => { e.classList.toggle('y', i < D.mine); e.classList.toggle('r', i < D.theirs) }) };
function endDuel() { const p = ex.duel.p; if (p.guest && !ex.duel.over) net.quitDuel(p); p.pose = null; p.exact = false; ex = null; bars.forEach(b => b.visible = false); $('game').classList.remove('busy'); $('work').hidden = true; if (!p.guest) { crew.up(p); p.still = 3 } dist = 3.9; pitch = .26; close = null; sync(); hud(); dirtySave = 1 }

/* ---------- the golf buggy ---------- */
const KCOL = [0x1f6b45, 0xd9261c, 0x2456c4, 0xf2b21c, 0xff5aa5, 0x7b3fc4], KNAME = ['Green', 'Red', 'Blue', 'Yellow', 'Pink', 'Purple'];
const kartShape = hex => { const P = [], b = (col, x, y, z, w, hh, d, rx = 0, rz = 0) => P.push({ geo: box, c: col, p: [x, y, z], s: [w, hh, d], r: [rx, 0, rz] }), W1 = 0xf4f2ec, K = 0x1b1c1f, S1 = 0xcfc6b0, M1 = 0xaab0b6;
  b(K, 0, .24, 0, .95, .1, 1.75); b(hex, 0, .43, .68, .92, .34, .42); b(W1, 0, .62, .6, .84, .08, .22); b(hex, 0, .33, .9, .94, .1, .06); b(S1, 0, .5, -.22, .88, .14, .46); b(S1, 0, .84, -.46, .88, .46, .1); b(W1, 0, .42, -.62, .92, .3, .42); b(hex, 0, 1.92, -.02, 1.08, .06, 1.6); for (const s of [1, -1]) { b(hex, s * .465, .4, -.05, .03, .16, 1.1); for (const z of [.62, -.7]) b(M1, s * .43, 1.25, z, .035, 1.32, .035); b(0xfff6d0, s * .32, .45, .9, .14, .1, .03); b(0xb5231c, s * .36, .46, -.84, .12, .1, .02) }
  b(K, .22, .84, .42, .03, .34, .03, -.7); for (let i = 0; i < 4; i++) { b(M1, -.18 + i * .12, 1.05, -.86, .014, .62, .014, 0, (i - 1.5) * .07); b(i % 2 ? K : M1, -.18 + i * .12 - (i - 1.5) * .02, 1.38, -.87, .07, .06, .045) } b(hex, 0, .74, -.86, .44, .5, .2); return P };
const joined = lot ? lot.merged : window.WayneMerge;
const wheelM = joined([{ geo: new T.CylinderGeometry(.2, .2, .15, 22), c: 0x1b1c1f, p: [0, 0, 0], r: [0, 0, PI / 2] }, { geo: new T.CylinderGeometry(.1, .1, .16, 5), c: 0xaab0b6, p: [0, 0, 0], r: [0, 0, PI / 2] }]);
const carts = KCOL.slice(0, lot ? 6 : 1).map((hex, i) => { const g = new T.Group(), body = joined(kartShape(hex)), wheels = []; g.add(body); for (const s of [1, -1]) for (const z of [.6, -.6]) { const q = wheelM.clone(); q.position.set(s * .45, .2, z); g.add(q); wheels.push(q) } const w = new T.Mesh(new T.TorusGeometry(.15, .016, 8, 26), paint(0x1b1c1f)); w.position.set(.22, .98, .3); w.rotation.x = -.9; g.add(w); g.visible = false; scene.add(g); const p0 = i ? [lot.GRID[i - 1].x, lot.GRID[i - 1].y] : plan([4.6, 8.9]); return { i, g, body, wheels, wheel: w, x: p0[0], y: p0[1], a: i ? 0 : PI, m: 0, v: 0, s: 0, roll: 0, home: p0 } });
let cart = carts[0];
let ride = false, seat = 0, seatK = 0, honk = 0, bumpT = 0;
const park = (k = cart) => { k.g.position.set(k.x, 0, -k.y); k.g.rotation.y = k.a }; carts.forEach(k => park(k));
const kartHome = () => carts.forEach(k => { [k.x, k.y] = k.home; k.a = k.i ? 0 : PI; k.v = k.s = 0; k.who = null; park(k) });
// mates training with you ride along: one in the passenger seat, one hanging off the back
let riders = []; const rideO = [z => ({ ...seatO(), p: [-.22, .66, -.2], twist: .1 * Math.sin(z), nod: -.05, h: [[-.02, .72, .06], [-.34, .74, .12]], ep: [.7, -.8, -.3], f: [[-.13, .38, .36], [-.31, .38, .34]], kp: [-.15, 1, .4] }), z => ({ p: [0, 1.27 + .015 * Math.sin(z * 9) * Math.min(1, speed), -1.14], lean: .05, nod: -.1 + .05 * Math.sin(z), h: [[.43, 1.62, -.72], [-.43, 1.62, -.72]], ep: [.8, -.6, -.4], f: [[.17, .38, -1.12], [-.17, .38, -1.12]], kp: [.1, .6, 1] })];
function board() { if (net?.room) return; riders = squad().slice(0, 2); riders.forEach((p, i) => { if (p.s) crew.settle(p.s); p.s = null; p.path = null; p.exact = true; p.h = 0; p.pose = z => { cart.g.updateMatrix(); p.M.copy(cart.g.matrix); p.x = cart.x; p.y = cart.y; return rideO[i](z) } }); if (riders.length === 2) { st.trip = 1; check() } if (riders.length) setTimeout(() => { if (ride && riders[0]) bubble(riders[0], ['Shotgun!', 'Do you even have a licence?', 'Snack run?'][Math.random() * 3 | 0]) }, 500) }
function alight() { riders.forEach((p, i) => { const s = i ? 0 : 1, q = plan([cart.x - Math.cos(cart.a) * s - Math.sin(cart.a) * (1 - s) * 1.4, cart.y - Math.sin(cart.a) * s + Math.cos(cart.a) * (1 - s) * 1.4]); p.pose = null; p.exact = false; p.x = q[0]; p.y = q[1]; p.h = 0; p.face = cart.a; if (!p.follow) { crew.up(p); p.still = 1 } }); riders = [] }
function hopOn(n = 0) { landNow(); if (carrying) return say2('Put the dumbbell away first'); if (size !== 1 || sizeTo !== 1) { sizeT = 0; sizeTo = 1; size = 1 } ride = true; seat = n; seatK = cart.i; if (kart && !kart.go) kart = null; auto = null; act = null; air = false; jy = 0; speed = 0; cart.v = 0; px = cart.x; py = cart.y; ph = 0; face = cart.a; yaw = face + PI; dist = 5.6; pitch = .46; sfx.beep(1); say2(n ? 'Hold on' : lotOn ? touch ? 'Hold Drift in the corners' : 'Hold Space to drift' : st.who === 'liam' ? 'I hate golf' : 'Fore!'); $('act').disabled = false; put('act', 'Get out'); put('jump', lotOn ? 'Drift' : 'Honk'); $('flex').hidden = true; board() }
function hopOff() { if (!ride) return; if (kart && kart.go !== undefined && !kart.done && !seat) kartQuit(); tt.on = false; ride = false; alight(); put('jump', 'Jump'); $('flex').hidden = false; dist = 3.9; pitch = .26; const sd = seat === 1 ? -.95 : .95, q = plan(seat === 2 ? [cart.x - Math.sin(cart.a) * 1.5, cart.y + Math.cos(cart.a) * 1.5] : [cart.x + Math.cos(cart.a) * sd, cart.y + Math.sin(cart.a) * sd]); if (!seat) { cart.v = 0; net?.parked() } seat = 0; [px, py] = q; ph = 0; speed = 0; face = cart.a; close = { n: 1 }; sync() }
const roomy = (x, y, a) => { const sx = Math.sin(a), sy = -Math.cos(a); for (const f of [.42, 0, -.42]) if (cell(c.reach[0], x + sx * f, y + sy * f) < .45) return false; return true };
function along2(dt) { px = cart.x; py = cart.y; face = cart.a; speed = Math.abs(cart.v); hudT = Math.min(hudT, .2); sync(); if (!net?.driver) hopOff() }
const turnWheels = (k = cart) => { k.wheels.forEach((w, i) => { w.rotation.set(k.roll, i % 2 ? 0 : -k.s * .45, 0, 'YXZ') }); k.wheel.rotation.z = -k.s * 1.6 };
function drive(dt) {
  if (lotOn) return race2(dt);
  let x = stick.x, y = stick.y; for (const k of keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1] } if (Math.hypot(x, y) < .15) x = y = 0; x = clamp(x, -1, 1); y = clamp(y, -1, 1); const C = cart, top = boost > 0 ? 9 : 6;
  C.v += (y * (y < 0 ? 2.6 : top) - C.v) * Math.min(1, dt * (y ? 1.5 : 1.1)); if (Math.abs(C.v) < .02 && !y) C.v = 0; C.s = mix(C.s, x, Math.min(1, dt * 7)); const da = -C.s * clamp(C.v / 1.6, -1, 1) * 1.75 * dt, nx = C.x + Math.sin(C.a + da) * C.v * dt, ny = C.y - Math.cos(C.a + da) * C.v * dt; bumpT -= dt;
  // glancing off a wall steers you along it instead of stopping you
  let ax = nx, ay = ny, aa = C.a + da; if (!roomy(nx, ny, aa) && roomy(C.x, C.y, C.a)) for (const k of [.06, -.06, .14, -.14, .3, -.3]) { const q = C.a + da * .3 + k, x2 = C.x + Math.sin(q) * C.v * dt * .8, y2 = C.y - Math.cos(q) * C.v * dt * .8; if (roomy(x2, y2, q)) { ax = x2; ay = y2; aa = q; break } }
  if (roomy(ax, ay, aa) || !roomy(C.x, C.y, C.a) && cell(c.reach[0], ax, ay) >= cell(c.reach[0], C.x, C.y)) { st.golf += Math.abs(C.v) * dt; C.roll += C.v * dt / .2; C.x = ax; C.y = ay; C.a = aa } else { if (Math.abs(C.v) > 1.4 && bumpT <= 0) { bumpT = .5; shake = .8; sfx.plate(); pop(['Fore!', 'Bogey', 'Insurance job', 'In the rough'][Math.random() * 4 | 0], 1) } C.v *= -.38; if (roomy(C.x, C.y, C.a + da * 2)) C.a += da * 2 }
  px = C.x; py = C.y; face = C.a; speed = Math.abs(C.v); gait += speed * dt; hudT = Math.min(hudT, .2); park(); C.wheels.forEach((w, i) => { w.rotation.set(C.roll, i % 2 ? 0 : -C.s * .45, 0, 'YXZ') }); C.wheel.rotation.z = -C.s * 1.6; if ((honk -= dt) <= 0 && speed > .4) { honk = .16; tone(70 + speed * 16, .15, { v: .05, type: 'sawtooth' }) }
  for (const p of crew.people || []) if (!p.gone && !p.s && !p.pose && p.h < .3) { const d = Math.hypot(p.x - px, p.y - py); if (d < 1.25 && speed > .8) { const sd = Math.sign((p.x - px) * Math.cos(C.a) + (p.y - py) * Math.sin(C.a)) || 1, q = plan([p.x + Math.cos(C.a) * sd * 1.1, p.y + Math.sin(C.a) * sd * 1.1]); p.x = q[0]; p.y = q[1]; p.path = null; p.still = 1.5; if (!bub) bubble(p, ['Oi!', 'Watch it!', 'This is a GYM.', 'Fore? FORE?!'][Math.random() * 4 | 0]); if (!p.follow) setTimeout(() => { if (on && !p.s && !p.path && !p.follow && !p.pose) crew.up(p) }, 1600) } }
  net?.bump();
  for (const s of SHAKERS) if (!st.shakers.includes(s.i) && s.h < .3 && Math.hypot(s.p[0] - px, s.p[1] - py) < .9) { st.shakers.push(s.i); s.g.visible = false; sfx.coin(); st.coins += 1; gain(6); pop('Shaker ' + st.shakers.length + ' of 10', 1); check() }
  sync() }
const seatO = (cart = carts[seatK]) => ({ p: [.22, .66, -.2], lean: .06 - .02 * cart.v / 6, twist: -.12 * cart.s, nod: -.03, h: [[.22 + .15 * Math.cos(cart.s * 1.6), .98 + .1 * Math.sin(cart.s * 1.6), .24], [.22 - .15 * Math.cos(cart.s * 1.6), .98 - .1 * Math.sin(cart.s * 1.6), .24]], ep: [.7, -.7, -.4], ax: 'z', f: [[.31, .38, .34], [.13, .38, .36]], kp: [.15, 1, .4] });

/* ---------- the car park: karts, time trials and races ---------- */
const INSIDE = [], fade = $('fade'); let hid = null, sunny = null, crossT = 0;
const isIn = o => o === me || o === rig || o === held || o === conf || o === fw || o === lot.g || o.isLight || carts.some(k => k.g === o) || crew.people?.some(p => p.root === o) || crew.guests.some(p => p.root === o || p.props === o) || o === sun.target || o === ghostM;
function setOut(v, quiet) { if (!lot || v === lotOn) return; lotOn = v; lot.g.visible = v; c.R.shadowMap.needsUpdate = true;
  if (v) { hid = scene.children.filter(o => o.visible && !isIn(o)); hid.forEach(o => o.visible = false); sunny ??= { i: sun.intensity, b: scene.background }; sun.intensity = 1.05 } else { hid?.forEach(o => o.visible = true); hid = null; if (sunny) sun.intensity = sunny.i; lights(dark); if (kart) kart = null; tt.on = false } lights(dark);
  tgtSet = false; distNow = 2; wayFor = ''; close = { n: 1 }; if (!quiet) { put('jump', ride ? (lotOn ? 'Drift' : 'Honk') : 'Jump'); fade.classList.remove('go'); void fade.offsetWidth; fade.classList.add('go') } }
function through() { landNow(); const to = !lotOn; setOut(to); const q = to ? [-5.4, 10] : plan([1.6, 10.1]); [px, py] = q; ph = jy = 0; air = false; speed = 0; face = to ? -PI / 2 : PI / 2; yaw = face + PI; auto = null; crossT = 1; if (ride && !seat) { cart.x = to ? -6 : q[0]; cart.y = 10; cart.a = cart.m = face; cart.v = 0; px = cart.x; py = cart.y; park() } sync(); squad().forEach((p, i) => { p.path = null; const b = to ? lot.near(-4.4, 10 + (i ? -1.4 : 1.4)) : plan([1.6, 10 + (i ? -1.2 : 1.2)]); p.x = b[0]; p.y = b[1]; p.h = 0 }); if (to && !st.laps) say2('Karts are on the start line'); hud() }
// a friend's kart, or mates following, can take him across too
const bestLap = () => { let b = st.lap ? { t: st.lap, n: me1(), g: ghosts[st.who], me: 1 } : null; for (const p of net?.people || []) if (p.lap && (!b || p.lap.t < b.t)) b = { ...p.lap, n: p.n }; return b };
const ghosts = {}; let ghostM = null; const loadGhost = w => { try { ghosts[w] = JSON.parse(localStorage.getItem('wf-ghost-' + w)) || null } catch {} return ghosts[w] };
const tt = { on: false, t: 0, pen: 0, rec: [], rt: 0, last: 0, o: { i: 0, d: 0 }, lap0: 0, ghost: null }, lapText = t => t.toFixed(2) + ' s';
let kart = null, slideT = 0, turbo = 0, bumpK = 0;
function seek(o, k) { let b = 1e9; lot.TRK.forEach((p, i) => { const d = (p.x - k.x) ** 2 + (p.y - k.y) ** 2; if (d < b) { b = d; o.i = i } }); o.d = 0; o.base = ((o.i - lot.START) % lot.N + lot.N) % lot.N; if (o.base > lot.N * .75) o.base -= lot.N; return o }
const prog = o => o.base + o.d;
function race2(dt) { // arcade kart handling: slides on a held drift, and a clean drift pays lotOn as a boost
  let x = stick.x, y = stick.y; for (const k of keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1] } if (Math.hypot(x, y) < .15) x = y = 0; x = clamp(x, -1, 1); y = clamp(y, -1, 1); const C = cart, hold = kart && kart.go > 0; if (stick.id !== null && Math.abs(x) > .3 && y > -.35) y = Math.max(y, .85); if (hold || kart?.done) y = kart?.done ? 0 : 0;
  const dr = (upHeld || keys.has('Space')) && C.v > 4 && Math.abs(x) > .15 && !hold; turbo = Math.max(0, turbo - dt); const top = 11 + (turbo > 0 ? 4 : 0) + (boost > 0 ? 2 : 0);
  C.v += (y * (y < 0 ? (C.v > 1 ? 9 : 3.4) : top) - C.v) * Math.min(1, dt * (y < 0 && C.v > 1 ? 1.6 : y ? turbo > 0 ? 2.4 : 1.05 : .8)); if (hold) C.v = 0; C.s = mix(C.s, x, Math.min(1, dt * 8)); const sp = Math.abs(C.v);
  C.a += -C.s * Math.sign(C.v) * clamp(sp / 3.2) * mix(2.35, 1.75, clamp(sp / 12)) * (dr ? 1.42 : 1) * dt; C.m ??= C.a; C.m += turn(C.a - C.m) * Math.min(1, dt * (dr ? 2.5 : 9)); const slip = turn(C.a - C.m); C.v *= 1 - Math.min(.5, Math.abs(Math.sin(slip)) * dt * .75);
  if (dr && Math.abs(slip) > .12) { slideT += dt; if (frameN % 3 === 0) for (const s of [.42, -.42]) lot.puff(C.x - Math.sin(C.a) * .6 + Math.cos(C.a) * s, C.y + Math.cos(C.a) * .6 + Math.sin(C.a) * s, .12, slideT > 1.3 ? 0xff7a2a : slideT > .6 ? 0x4cbcff : 0xdddddd); if ((skid -= dt) <= 0) { skid = .11; hiss(.13, { v: .09, f: 1500, q: 3 }) } } else { if (slideT > .6 && sp > 3) { turbo = slideT > 1.3 ? 1.5 : .8; pop(slideT > 1.3 ? 'Super boost' : 'Boost', 1); sfx.grow() } slideT = 0 } if (turbo > 0 && frameN % 2 === 0) lot.puff(C.x - Math.sin(C.a) * .95, C.y + Math.cos(C.a) * .95, .4, 0xff8a2a);
  const step = C.v * dt, n = Math.max(1, Math.ceil(Math.abs(step) / .25)); bumpT -= dt; for (let q = 0; q < n; q++) { const nx = C.x + Math.sin(C.m) * step / n, ny = C.y - Math.cos(C.m) * step / n; if (roomy(nx, ny, C.a) || !roomy(C.x, C.y, C.a) && lot.gap(nx, ny) >= lot.gap(C.x, C.y)) { C.x = nx; C.y = ny; continue }
    // off the wall: keep the speed that runs along it
    const e = .15, gx = lot.gap(nx + e, ny) - lot.gap(nx - e, ny), gy = lot.gap(nx, ny + e) - lot.gap(nx, ny - e), l = Math.hypot(gx, gy) || 1, ux = gx / l, uy = gy / l, vx = Math.sin(C.m), vy2 = -Math.cos(C.m), into = vx * ux + vy2 * uy, hard = Math.abs(into) * sp; const tx = vx - ux * into * 1.25, ty = vy2 - uy * into * 1.25; C.x += ux * .05; C.y += uy * .05; C.m = Math.atan2(tx, -ty); if (C.v > 0) C.a += turn(C.m - C.a) * .35; C.v *= 1 - clamp(Math.abs(into)) * .55; if (hard > 3 && bumpT <= 0) { bumpT = .4; shake = Math.min(1, hard / 8); sfx.plate() } break }
  for (const k of carts) if (k !== C && k.g.visible) { const dx = C.x - k.x, dy = C.y - k.y, d = Math.hypot(dx, dy); if (d < 1.2 && d > .01) { const p = (1.2 - d), nx = C.x + dx / d * p, ny = C.y + dy / d * p; if (lot.free(nx, ny) > .4) { C.x = nx; C.y = ny } if (!k.who && !k.ai && lot.free(k.x - dx / d * p, k.y - dy / d * p) > .4) { k.x -= dx / d * p; k.y -= dy / d * p; park(k) } if ((bumpK -= dt) <= 0 && sp > 2) { bumpK = .5; C.v *= .86; sfx.punch(); shake = .4 } } }
  const cn = lot.hitCones(C.x, C.y, C.a, C.v); if (cn) { sfx.tap(); C.v *= .93; if (tt.on) { tt.pen += cn; pop('+' + cn + ' s', 0) } }
  C.roll += C.v * dt / .2; px = C.x; py = C.y; face = C.a; speed = sp; st.golf += sp * dt; hudT = Math.min(hudT, .1); park(); turnWheels(); if ((honk -= dt) <= 0 && sp > .4) { honk = .13; tone(66 + sp * 13 + (turbo > 0 ? 40 : 0), .13, { v: .05, type: 'sawtooth' }) } laps(dt); sync() }
let skid = 0;
function laps(dt) { const o = tt.o, C = cart; if (tt.k !== C.i) { tt.k = C.i; seek(o, C); tt.on = false; tt.lap0 = Math.floor(prog(o) / lot.N) } lot.track(o, C.x, C.y); const L = Math.floor(prog(o) / lot.N);
  if (tt.on) { tt.t += dt; if ((tt.rt -= dt) <= 0) { tt.rt += .1; tt.rec.push(Math.round(C.x * 100), Math.round(C.y * 100), Math.round(turn(C.a) * 100)) } if (tt.t > 180) tt.on = false }
  if (L > tt.lap0) { tt.lap0 = L; if (tt.on) { const t = tt.t + tt.pen; tt.last = t; st.laps++; const b = !st.lap || t < st.lap, was = bestLap(); if (b) { st.lap = t; ghosts[st.who] = tt.rec.slice(0, 5400); try { localStorage.setItem('wf-ghost-' + st.who, JSON.stringify(ghosts[st.who])) } catch {} net?.lap(t, ghosts[st.who]); st.coins += 3; gain(10) } if (!kart) { sfx.win(); shout(b ? 'Best lap' : lapText(t), b ? lapText(t) + (was && !was.me ? t < was.t ? `. You beat ${was.n}` : `. ${was.n} has ${lapText(was.t)}` : '') : `${(t - st.lap).toFixed(2)} s off your best${tt.pen ? `, ${tt.pen} s for cones` : ''}`) } check(); dirtySave = 1 } else sfx.beep(1); tt.on = true; tt.t = tt.pen = 0; tt.rec = []; tt.rt = 0; tt.ghost = kart ? null : bestLap() }
  if (kart && !kart.go && kart.laps && !kart.done) { kart.p = prog(o); if (L >= kart.laps) kartDone() } }
/* races: three laps against friends in the room, or against the mates when he is alone */
function kartGo(names, slot, laps3 = 3) { landNow(); if (ex) leave(); if (carrying) return say2('Put the dumbbell away first'); if (ride) hopOff(); race = null; if (!lotOn) { setOut(true) } const G2 = lot.GRID, n = names.length; carts.forEach((k, i) => { const p = i ? G2[i - 1] : { x: k.home[0], y: k.home[1], a: PI }; k.x = p.x; k.y = p.y; k.a = k.m = p.a; k.v = k.s = 0; k.ai = null; park(k) }); if (n > 5 && slot === 5) { carts[0].x = G2[5].x; carts[0].y = G2[5].y; carts[0].a = 0; park(carts[0]) }
  cart = carts[slot === 5 ? 0 : 1 + slot]; px = cart.x; py = cart.y; hopOn(); kart = { go: 3.6, t: 0, laps: laps3, names, slot, p: 0, fin: [], done: 0 }; tt.k = -1; tt.on = false; yaw = face + PI; tgtSet = false; toasts = []; toastT = 0; shout('Kart race', `${laps3} laps. ${touch ? 'Hold Drift' : 'Hold Space'} in the corners`); hud() }
function kartAll() { if (!lot) return; if (net?.others) return net.kart(); const M = mates().filter(p => !p.gone && !p.pose), names = [me1(), ...M.map(p => p.n)]; const slot = M.length; kartGo(names, slot); if (!kart) return; // he starts at the back
  kart.ai = M.map((p, i) => { const k = carts[1 + i]; if (p.s) crew.settle(p.s); p.s = p.path = null; p.exact = true; p.h = 0; k.ai = { p, side: (i % 2 ? 1 : -1) * 1.1, sk: .9 + .045 * i + Math.random() * .03, d: 0, v: 0 }; const o = seek({}, k); k.ai.d0 = o.i; k.ai.base = o.base; k.ai.d = o.i; p.pose = () => { k.g.updateMatrix(); p.M.copy(k.g.matrix); p.x = k.x; p.y = k.y; return seatO(k) }; return k }) }
function aiDrive(k, dt) { const A = k.ai, me2 = kart ? kart.p : 0, mine = A.base + A.d - A.d0, look2 = [2, 5, 8].reduce((m, j) => Math.max(m, lot.at(A.d + j).bend), 0), rub = clamp(1 + (me2 - mine) * .0035, .9, 1.12), top = Math.min(11.6 * A.sk, 1.75 / Math.max(.05, look2) + 3.2) * rub; if (kart?.go > 0) return; A.v += (top - A.v) * Math.min(1, dt * (top < A.v ? 3 : 1)); if (A.fin) A.v *= 1 - Math.min(1, dt * .9); const jam = carts.some(q => q !== k && q.g.visible && Math.hypot(q.x - k.x - Math.sin(k.a) * 1.3, q.y - k.y + Math.cos(k.a) * 1.3) < .9); if (jam) { A.v *= 1 - Math.min(1, dt * 2); A.side += (A.side > 0 ? -1 : 1) * dt * 1.5 } A.side = clamp(A.side, -1.2, 1.2); A.d += A.v * dt / (lot.LEN / lot.N); const p = lot.at(A.d, A.side * (look2 > .12 ? .3 : 1)), q = lot.at(A.d + 1.5, A.side * (look2 > .12 ? .3 : 1)); k.x = mix(k.x, p.x, Math.min(1, dt * 9)); k.y = mix(k.y, p.y, Math.min(1, dt * 9)); const to = Math.atan2(q.x - k.x, -(q.y - k.y)); k.s = clamp(-turn(to - k.a) * 2.2, -1, 1); k.a += turn(to - k.a) * Math.min(1, dt * 8); k.v = A.v; k.roll += k.v * dt / .2; park(k); turnWheels(k); lot.hitCones(k.x, k.y, k.a, k.v); if (kart && !A.fin && mine >= kart.laps * lot.N) { A.fin = kart.t; kart.fin.push([A.p.n, kart.t]); if (!kart.done) say2(`${A.p.n} finished`) } }
const standing = () => { if (!kart) return [1, 1]; const L = kart.ai ? kart.ai.map(k => k.ai.fin ? 1e6 - k.ai.fin : k.ai.base + k.ai.d - k.ai.d0) : (net?.people || []).filter(p => p.kp !== undefined && p.kp !== null).map(p => p.kfin ? 1e6 - p.kfin : p.kp), m = kart.done ? 1e6 - kart.done : kart.p; return [1 + L.filter(x => x > m).length, L.length + 1] };
const nth = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
function kartDone() { kart.done = kart.t; const [p, n] = standing(); st.kraces++; if (p === 1 && n > 1) st.kwins++; const pay = p === 1 ? 20 : p === 2 ? 12 : 8; st.coins += pay; gain(30); net?.kfin(kart.t); sfx.win(); if (p === 1) burst(); toasts = []; toastT = 0; shout(nth(p) + (n > 1 ? ' place' : ''), `${lapText(kart.t)} for ${kart.laps} laps. $${pay}`); check(); dirtySave = 1; kart.post = 0 }
function endKart() { const K = kart; kart = null; tt.on = false; freeAI(); if (K?.done) say2('Keep driving for a time trial') }
function freeAI() { for (const k of carts) if (k.ai) { const p = k.ai.p; k.ai = null; k.v = 0; p.pose = null; p.exact = false; p.follow = true; p.path = null; const q = lot.near(k.x + Math.cos(k.a), k.y + Math.sin(k.a)); p.x = q[0]; p.y = q[1]; p.h = 0 } }
function kartQuit() { net?.kquit(); kart = null; tt.on = false; freeAI(); say2('Race stopped') }
function lotFrame(dt) { if (!lot) { cart.g.visible = !cut && !ex?.duel; return } crossT -= dt; const side = isLot(px, py); if (side !== lotOn && !cut) setOut(side);
  if (!ride) { let b = 1e9; for (const k of carts) { const d = Math.hypot(k.x - px, k.y - py); if (isLot(k.x, k.y) === lotOn && d < b && !k.ai) { b = d; cart = k } } }
  for (const k of carts) k.g.visible = !cut && !ex?.duel && isLot(k.x, k.y) === lotOn; if (ride && !seat && crossT < 0 && Math.abs(cart.v) > .3) { const s = Math.sin(cart.a); if (!lotOn && px < 1.5 && py > 8.7 && py < 11.6 && s < -.4 || lotOn && px > -2.3 && py > 8.3 && py < 12 && s > .4) through() }
  if (!lotOn) { for (const k of carts) if (k.ai) freeAI(); if (ghostM) ghostM.visible = false; return } lot.sky.position.set(cam.position.x, 0, cam.position.z); lot.update(dt); for (const k of carts) if (k.ai) aiDrive(k, dt);
  if (kart?.done && (kart.post += dt) > 7) endKart();
  if (kart) { if (kart.go > 0) { const w = Math.ceil(kart.go); kart.go -= dt; if (Math.ceil(kart.go) !== w) kart.go > 0 ? (toasts = [], toastT = 0, shout(String(Math.ceil(kart.go))), sfx.beep()) : (kart.go = 0, toasts = [], toastT = 0, shout('Go'), sfx.beep(1)) } else kart.t += dt }
  const g2 = tt.on && ride && !seat && !kart ? tt.ghost : null; if (g2?.g?.length > 6) { if (!ghostM) { ghostM = new T.Mesh(carts[0].body.geometry, new T.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: .3, depthWrite: false })); scene.add(ghostM) } const f = tt.t * 10, i = Math.floor(f), A = g2.g, n = A.length / 3; ghostM.visible = i < n - 1 && Math.hypot(A[i * 3] / 100 - px, A[i * 3 + 1] / 100 - py) > 1; if (ghostM.visible) { const q = f - i, a = A[i * 3 + 2] / 100; ghostM.position.set(mix(A[i * 3], A[i * 3 + 3], q) / 100, .01, -mix(A[i * 3 + 1], A[i * 3 + 4], q) / 100); ghostM.rotation.y = a + turn(A[i * 3 + 5] / 100 - a) * q } } else if (ghostM) ghostM.visible = false }
function kartHud() { if (!ride || seat) { if (!kart) { put('qn', 'Car park'); put('qd', st.lap ? `Your best lap is ${lapText(st.lap)}. Hop in a kart` : 'Hop in a kart. Cross the start line to time a lap'); $('qb').style.width = '0%' } $('stop').hidden = true; return true }
  $('stop').hidden = !kart || !!kart.done; const f = ((prog(tt.o) % lot.N) + lot.N) % lot.N / lot.N; if (kart) { const [p, n] = standing(); put('qn', kart.done ? nth(p) + ' place' : `${nth(p)} of ${n}, lap ${clamp(Math.floor(kart.p / lot.N) + 1, 1, kart.laps)} of ${kart.laps}`); put('qd', kart.go > 0 ? 'Get ready' : lapText(kart.done || kart.t)) } else { const b = tt.ghost || bestLap(); put('qn', tt.on ? 'Lap ' + (tt.t + tt.pen).toFixed(1) + ' s' : 'Time trial'); put('qd', tt.on || tt.last ? `${st.lap ? 'Your best ' + lapText(st.lap) : 'First lap'}${tt.last ? '. Last ' + lapText(tt.last) : ''}${b && !b.me ? `. ${b.n} has ${lapText(b.t)}` : ''}` : 'Cross the start line to begin') } $('qb').style.width = f * 100 + '%'; return true }
function drawLot() { const m = $('map'), w = m.clientWidth, h = m.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!w) return; if (m.width !== w * r) { m.width = w * r; m.height = h * r } const g = m.getContext('2d'), k = Math.min((w - 14) / 66, (h - 14) / 60), X = x => 7 + (x + 21) * k, Y = y => 7 + (27 - y) * k; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = '#4a4e55'; g.fillRect(X(0), Y(25), 32 * k, 25 * k); g.fillStyle = '#7a2a26'; g.fillRect(X(0), Y(0), 32 * k, 21 * k); g.fillStyle = '#5b5850'; g.fillRect(X(-5), Y(-31.5), 48 * k, 3); lot.map(g, X, Y);
  const dot = (x, y, col, s = 4) => { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.arc(X(x), Y(y), s, 0, TAU); g.fill(); g.stroke() }; for (const q of carts) if (isLot(q.x, q.y)) dot(q.x, q.y, '#' + new T.Color(KCOL[q.i]).getHexString(), q.ai || q.who ? 4 : 2.4); for (const p of net?.people || []) if (!p.gone && isLot(p.x, p.y) && !p.drive) dot(p.x, p.y, '#ff5aa5', 3); g.save(); g.translate(X(px), Y(py)); g.rotate(-face + PI); g.fillStyle = '#fff'; g.strokeStyle = '#16171a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke(); g.restore() }

/* ---------- New Year's ---------- */
const newYear = () => { const d = new Date(); return d.getMonth() === 11 && d.getDate() === 31 || d.getMonth() === 0 && d.getDate() === 1 };
const FN = 1200, fwPos = new Float32Array(FN * 3), fwCol = new Float32Array(FN * 3), fwVel = new Float32Array(FN * 3), fwT = new Float32Array(FN); fwPos.fill(-99);
const fwGeo = new T.BufferGeometry(); fwGeo.setAttribute('position', new T.BufferAttribute(fwPos, 3)); fwGeo.setAttribute('color', new T.BufferAttribute(fwCol, 3)); const spark = (() => { const q = document.createElement('canvas'); q.width = q.height = 32; const g = q.getContext('2d'), d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(.3, '#fffc'); d.addColorStop(1, '#fff0'); g.fillStyle = d; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(q) })(); const fw = new T.Points(fwGeo, new T.PointsMaterial({ size: .2, map: spark, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); fw.frustumCulled = false; fw.visible = false; scene.add(fw);
let dark = 0; const lights = v => { dark = v; c.R.toneMappingExposure = mix(lotOn ? .74 : 1.02, lotOn ? .16 : .3, v) };
let fwN = 0, fwShow = 0, fwNext = 0, count = 0;
function shell() { const a = yaw + PI + (Math.random() - .5) * 1.1, d = 5 + Math.random() * 5, x = lotOn ? tgt.x + Math.sin(a) * d * 2.4 : clamp(tgt.x + Math.sin(a) * d, 1.5, 24), z = lotOn ? tgt.z + Math.cos(a) * d * 2.4 : clamp(tgt.z + Math.cos(a) * d, -20, -7), y = lotOn ? 7 + Math.random() * 6 : (ph > 1 ? H : 0) + 3.4 + Math.random() * 1.9, col = new T.Color([0xff4433, 0xffcb2e, 0x4cbcff, 0x5fe08a, 0xff7ad0, 0xffffff][Math.random() * 6 | 0]); sfx.stomp(); hiss(.9, { v: .16, f: 2600, q: .5, at: .05 }); for (let i = 0; i < 170; i++) { const j = fwN++ % FN, u = Math.random() * 2 - 1, t = Math.random() * TAU, s = Math.sqrt(1 - u * u), v = 2.1 + Math.random() * 1.1; fwPos.set([x, y, z], j * 3); fwVel.set([s * Math.cos(t) * v, u * v, s * Math.sin(t) * v], j * 3); fwCol.set([col.r, col.g, col.b], j * 3); fwT[j] = 1.7 } }
function sparks(dt) { if (count > 0) { const w = Math.ceil(count); count -= dt; if (Math.ceil(count) !== w) { const n = Math.ceil(count); if (n > 0) { toasts = []; toastT = 0; shout(String(n)); sfx.beep() } else { toasts = []; toastT = 0; const d = new Date(), y = d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); shout('Happy New Year', String(y)); sfx.win(); sfx.cheer(); burst(); party = 30; levels(); fwShow = calm.matches ? 0 : 26; st.ny++; for (const p of crew.people || []) p.wave = 6; check() } } }
  { const to = fwShow > 1 || count > 0 && count < 4 && !calm.matches ? 1 : 0; if (dark !== to) lights(Math.abs(to - dark) < .01 ? to : dark + (to - dark) * Math.min(1, dt * 2)) }
  if (fwShow > 0) { fwShow -= dt; fw.visible = true; if ((fwNext -= dt) <= 0) { fwNext = .3 + Math.random() * .5; shell() } } if (!fw.visible) return; let live = 0; for (let i = 0; i < FN; i++) if (fwT[i] > 0) { live++; fwT[i] -= dt; const j = i * 3, k = Math.exp(-1.5 * dt); fwVel[j] *= k; fwVel[j + 1] = fwVel[j + 1] * k - 1.5 * dt; fwVel[j + 2] *= k; fwPos[j] += fwVel[j] * dt; fwPos[j + 1] += fwVel[j + 1] * dt; fwPos[j + 2] += fwVel[j + 2] * dt; const q = Math.exp(-1.6 * dt); fwCol[j] *= q; fwCol[j + 1] *= q; fwCol[j + 2] *= q; if (fwT[i] <= 0) fwPos[j + 1] = -99 } fwGeo.attributes.position.needsUpdate = fwGeo.attributes.color.needsUpdate = true; if (!live && fwShow <= 0) fw.visible = false }
for (const [i, f] of [['jump', v => upHeld = v], ['flex', v => downHeld = v]]) { $(i).addEventListener('pointerdown', () => f(true)); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $(i).addEventListener(t, () => f(false)) }
function countdown(far) { if (count > 0 || fwShow > 0) return; if (far !== 1) net?.party(); count = 10.99; toasts = []; toastT = 0; shout('10'); sfx.beep() }
setInterval(() => { const d = new Date(); if (on && playing && !panel && !cut && !ex && d.getMonth() === 11 && d.getDate() === 31 && d.getHours() === 23 && d.getMinutes() === 59 && d.getSeconds() === 49) countdown() }, 500);

/* ---------- Kev's race ---------- */
const GATES = [[3.6, 13], [3.6, 21.9], [8.4, 20.6], [11, 15.6], [16.4, 10.4], [24.6, 6.4], [13, 7.4], [2.6, 3.3, 1], [14, 3, 1], [25.4, 3.3, 1], [6.6, 9.4]].map(q => ({ p: plan(q), f: q[2] || 0 }));
let race = null; const PAR = (() => { let t = 0; for (let i = 1; i < GATES.length; i++) t += c.len(c.leg(GATES[i - 1], GATES[i])); t = t / 5; return [1.12, 1.35, 1.8].map(k => Math.round(t * k)) })();
const gate = new T.Group(); { const m = new T.Mesh(new T.TorusGeometry(.85, .05, 10, 40), yel); m.position.y = .95; gate.add(m); gate.visible = false; world.add(gate) }
function raceStart() { landNow(); if (lotOn) setOut(false); if (ex) leave(); if (ride) hopOff(); if (carrying) return say2('Put the dumbbell away first'); st.energy = Math.max(st.energy, 60); const s = GATES[0], a = plan([5.2, 10.4]); px = a[0]; py = a[1]; ph = jy = 0; face = Math.atan2(s.p[0] - px, py - s.p[1]); yaw = face + PI; pitch = .26; tgtSet = false; auto = null; sync(); race = { i: 0, t: 0, go: 3 }; wayFor = ''; shout('Two floors, 11 gates', 'Follow the arrows'); sfx.beep(); hud() }
function lap(dt) {
  const r = race; if (r.go > 0) { const w = Math.ceil(r.go); r.go -= dt; if (Math.ceil(r.go) !== w) r.go > 0 ? (sfx.beep(), pop(String(Math.ceil(r.go)), 1)) : (sfx.beep(1), pop('Go', 1)) } else r.t += dt;
  const g = GATES[r.i]; gate.visible = true; gate.position.set(g.p[0], g.f ? H : 0, -g.p[1]); gate.rotation.y = Math.atan2(px - g.p[0], g.p[1] - py); if (hudT > .1) hudT = .1;
  if (floorOf(ph) === g.f && Math.abs(ph - (g.f ? H : 0)) < .3 && Math.hypot(g.p[0] - px, g.p[1] - py) < 1.05) { r.i++; sfx.pick(); wayFor = ''; if (r.i >= GATES.length) { const t = r.t, m = t <= PAR[0] ? 'Gold' : t <= PAR[1] ? 'Silver' : t <= PAR[2] ? 'Bronze' : 'Finished', $$ = { Gold: 15, Silver: 10, Bronze: 6, Finished: 3 }[m], b = !st.best || t < st.best; st.races++; net?.fin(t); if (b) st.best = t; st.coins += $$; gain(25); race = null; gate.visible = false; sfx.win(); burst(); shout(m === 'Finished' ? m : m + ' medal', `${t.toFixed(1)} s${b ? ', your best yet' : ''}. $${$$}`); check() } } }

/* ---------- three small goals a day ---------- */
const POOL = [['kg', 'Lift 800 kg', 800, () => st.kg, ' kg'], ['run', 'Run 300 m', 300, () => st.run, ' m'], ['cardio', '40 seconds of good cardio', 40, () => st.cardio, ' s'], ['perf', '8 perfect reps', 8, () => st.perf], ['duels', 'Win a lift-off', 1, () => st.duels], ['races', 'Finish a race', 1, () => st.races], ['ate', 'Have two snacks', 2, () => st.ate], ['sets', 'Finish 6 sets', 6, () => Object.values(st.sets).reduce((a, b) => a + b, 0)], ['stairs', 'Climb the stairs 3 times', 3, () => st.stairs]];
function days() { const d = new Date(), key = [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'), n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); if (st.day?.key !== key) { st.streak = st.day?.n === n - 1 ? st.streak + 1 : 1; let r = n * 7919 % 9973; const ids = []; while (ids.length < 3) { r = (r * 131 + 17) % 9973; const i = r % POOL.length; if (!ids.includes(i)) ids.push(i) } st.day = { key, n, ids, base: ids.map(i => POOL[i][3]()), got: [] } } return st.day.ids.map((i, j) => ({ id: POOL[i][0], n: POOL[i][1], goal: POOL[i][2], u: POOL[i][4], v: () => POOL[i][3]() - st.day.base[j] })) }
function today() { for (const q of days()) if (!st.day.got.includes(q.id) && q.v() >= q.goal) { st.day.got.push(q.id); st.coins += 5; gain(15); sfx.set(); shout('Daily done', q.n + '. $5'); if (st.day.got.length === 3) { st.coins += 10; shout('Daily sweep', 'All three. $10 bonus') } } }

/* ---------- photo mode ---------- */
let photo = false, posing = 0;
function snap(v) { photo = v; $('game').classList.toggle('shoot', v); $('photo').hidden = !v; if (v) { shut(); act = null; posing = 0; yaw = face + .35; pitch = .08; dist = 3; dragAt = clock + 1e6; toasts = []; toastT = 0; $('toast').innerHTML = '' } else { dragAt = clock; dist = 3.9; pitch = .26 } }
const POSES = [() => idleO(clock, shapeNow), () => danceO(clock, 3), () => danceO(clock, 4), () => danceO(clock, 5), () => danceO(clock, 2), () => danceO(clock, 6)];

/* ---------- cutscenes ---------- */
let cut = null, cine = null; const bars2 = v => $('game').classList.toggle('cine', v);
function play(s) { cut = { t: 0, ...s }; bars2(true); $('near').hidden = true }
function skip(now) { if (!cut) return; const q = cut; cut = null; bars2(false); q.end?.(); tgtSet = false; if (!now) c.blend(1) }
function runCut(dt) { cut.t += dt; cut.run(clamp(cut.t / cut.dur), dt); if (cut && cut.t >= cut.dur) skip() }
// he gets up and changes the weight himself
function swapLoad(from) {
  const id = ex.real, to = st.load, q = calm.matches ? null : loads.scene(id, ex.h, from, to, KGS); if (!q || !q.dur) { loads.set(id, to, KGS[to]); sfx.plate(); pop(KGS[to] + ' kg', 1); return }
  const pin = q.dur < 1.75, e = q.eye, a = q.at, start = e.clone().sub(a).multiplyScalar(1.12).add(a); if (!pin) { const g = MV[id]?.g; for (const n in g) { g[n].position.set(0, 0, 0); g[n].quaternion.identity(); g[n].updateMatrix() } }
  play({ dur: q.dur, run(k) { const o = q.pose(k); if (o.hit) { pin ? sfx.pin() : sfx.plate(); shake = .5; pop(KGS[to] + ' kg', 1) } c.blend(1); c.posed(q.M, o) }, cam: k => [start.clone().lerp(e, ss(0, 1, k)), a, q.fov], end() { q.end?.(); loads.set(id, to, KGS[to]); if (ex) c.act(clock, 0) } }) }
// now and then a rep goes slow and the camera moves in; the last rep of a set usually does
function cinema(top) {
  if (calm.matches || cine || ex.cardio) return; const last = ex.n === REPS - 1; if (Math.random() > (last ? .7 : top && ex.combo > 2 ? .22 : .05)) return;
  const n = Math.random() * 4 | 0, fc = c.demo().face, s = Math.random() < .5 ? 1 : -1, P = () => c.now.pel[0].clone(), Hd = () => c.now.hea[0].clone().add(V(0, .14, 0).applyQuaternion(c.now.hea[1])), at = (p, a, r, y) => p.clone().add(V(Math.sin(fc + a) * r, y, Math.cos(fc + a) * r)), w = loads.spot(ex.real);
  const shots = [t => [at(P(), s * (.5 + .1 * t), 1.75, -.35 + .05 * t), P().add(V(0, .32, 0)), 46], t => { const f = V(0, 0, 1).applyQuaternion(c.now.hea[1]), r = V(1, 0, 0).applyQuaternion(c.now.hea[1]); return [Hd().addScaledVector(f, .72 - .05 * t).addScaledVector(r, s * .24).add(V(0, .05, 0)), Hd(), 34, 1] }, t => [at(P(), s * (1.4 - .15 * t), 2.3, .35), P().add(V(0, .3, 0)), 42], t => { const m = loads.spot(ex.real) || P(); return [at(m, s * .5, 1.15, .3), m.lerp(Hd(), .35), 46, 1] }];
  cine = { t: 0, b: .1, cam: shots[n === 3 && !w ? 0 : n] }; bars2(true); if (last) shout('Last one'); mus && (mus.gain.value *= .25) }
function endCine() { if (!cine) return; cine = null; bars2(false); levels(); tgtSet = false }
// push the treadmill too hard and it wins
function wipeout() {
  const s = c.demo().s, M = c.frameOf(s), W = p => V(...p).applyMatrix4(M); st.wipes++; let hit = 0; say2('Too fast'); sfx.shrink();
  play({ dur: 3, run(k) { const a = ss(0, .3, k), t = clamp(k / .3), z = mix(.12, 1.95, 1 - (1 - t) ** 1.6), y = mix(1.05, .17, ss(.35, 1, t)) + .35 * Math.sin(PI * t), pi = mix(.1, -1.5, a), up = ss(.72, .95, k), w = Math.sin(clock * 16) * (1 - ss(.3, .4, k)); if (t >= 1 && !hit) { hit = 1; shake = 1; sfx.stomp(); hiss(.3, { v: .4, f: 300 }); shout('Wiped out', ['Treadmill 1, ' + me1() + ' 0', 'Nobody saw that', 'Everybody saw that'][st.wipes % 3]); for (const p of crew.people || []) if (p.f === 0 && p.id === 'kev') bubble(p, 'You right, mate?') }
    const o = { p: [.475, mix(y, .3, up), z], yaw: PI, pitch: mix(pi, -.55, up), nod: mix(.2, .5, up), h: LRs(q => [.475 - q * mix(.62, .3, up), mix(y + .1 + .35 * w * q, .1, up), z + mix(.35, .42, up)]), ep: [1, -.2, -.2], f: LRs(q => [.475 - q * .16, mix(y + .15 + .2 * Math.abs(w), .1, ss(.32, .5, k)), z - .78]), kp: [.2, 1, .1], kq: 1 }; c.blend(1); c.posed(M, o) },
    cam: k => [W([mix(1.6, 1.3, k), mix(2.4, 2.7, k), mix(2.9, 3, k)]), W([.475, mix(.95, .4, ss(0, .35, k)), mix(.5, 1.6, ss(0, .35, k))]), 48], end() { st.energy = Math.max(12, st.energy - 10); gain(4); leave() } }) }
// a breather between sets
function rest() {
  if (calm.matches || !ex || ex.duel || Math.random() > .45) return; const s = c.demo().s, id = ex.id, h0 = ex.h, d = c.door(s), n = Math.random() * 3 | 0, F = Math.atan2(d[0] - s.x, s.y - d[1]), y = s.f ? H : 0, W2 = new T.Matrix4().makeRotationY(F).setPosition(d[0], y, -d[1]), keep = { ...ex }; c.quit(); let done = 0;
  const say = ['', 'One down', 'Hydrate'][n]; if (n === 2) { held.clear(); const q = shaker(); q.scale.setScalar(.75); held.add(q); held.visible = true }
  play({ dur: 2.6, run(k) { let o; if (n === 0) { const w = Math.sin(k * TAU * 1.5); o = { ...idleO(clock, shapeNow), nod: .12, h: [[wide(shapeNow), .86, .05], [-.06 + .05 * w, 1.66, .17]], ep: [.9, -.2, .1] } } else if (n === 1) o = danceO(clock, k < .5 ? 4 : 3); else { const e = ss(.15, .35, k) * (1 - ss(.7, .85, k)); o = { ...idleO(clock, shapeNow), nod: -.2 * e, h: [[wide(shapeNow), .86, .05], [-.06, mix(1.1, 1.6, e), mix(.34, .2, e)]], ep: [.9, -.7, -.1] }; if (k > .4 && !done) { done = 1; sfx.bite(); st.energy = Math.min(100, st.energy + 6); pop('+6 energy') } }
    c.blend(1); c.posed(W2, o); if (held.visible && c.now['ha-1']) { const [q, r] = c.now['ha-1']; held.position.copy(V(0, -.075, .02).applyQuaternion(r).add(q)); held.quaternion.setFromRotationMatrix(W2); held.scale.setScalar(1) } if (k === 0 && say) say2(say) },
    cam: k => [V(d[0] + Math.sin(F + .55 - .35 * k) * 2.3, y + 1.2, -d[1] + Math.cos(F + .55 - .35 * k) * 2.3), V(d[0], y + 1.28, -d[1]), 44], end() { held.visible = false; held.clear(); if (ex) { c.perform(id, h0, false); ex = { ...keep, rep: null, u: 0 }; newZone(); c.act(clock, 0); me.position.set(px, ph, -py) } } }) }
// the first time in: through the front door
function walkIn(then) { const a = [1, 10.1], b = [4.4, 10]; let g = 0; play({ dur: 3.6, run(k, dt) { const q = Math.min(1, k * 1.15); px = mix(a[0], b[0], q); py = mix(a[1], b[1], q); face = PI / 2; const sp = q < 1 ? 1.4 : 0; g += sp * dt; gait = g; speed = sp; sync(); c.posed(me.matrix, sp ? strideO(g, 1.4, shapeNow, 1) : danceO(clock, 4)); const f = Math.floor(g / .72); if (f !== footN) { footN = f; sfx.step() } }, cam: k => [V(px + mix(2.5, 2.1, k), mix(.55, 1.35, ss(.2, .9, k)), -py + mix(.9, -.5, k)), V(px, mix(1.05, 1.35, k), -py), 46], end() { [px, py] = plan(b); speed = 0; sync(); yaw = face + PI; then() } }) }

/* ---------- every frame ---------- */
let hudT = 0, slowN = 0, slowT = 0, tier = 0, frameN = 0;
// when a device struggles, redraw shadows less often before dropping sharpness
function pace(dt) { slowT += dt; if (++slowN < 40) return; const m = slowT / slowN; slowT = slowN = 0; if (m > .03 && tier < 3) { tier++; if (tier === 3) { R.setPixelRatio(Math.max(.8, R.getPixelRatio() * .72)); c.size() } } }
function frame(dt0) {
  const dt = Math.min(.05, dt0); if (!panel) clock += dt; confetti(dt); toast(dt); frameN++;
  if (c.blend() < 1) c.blend(Math.min(1, c.blend() + dt / .3));
  if (!playing) { if (c.ready()) { if (!skins && crew.ready('liam') && crew.ready('chris')) setup(); if (st.who !== 'wayne') { st.who = 'wayne'; if (skins) wearNow() } const n = skins ? 1 + mates().filter(p => !p.gone).length : 1, all = skins ? 1 : 0; px = 5 - .47 * (n - 1); py = 10.2; ph = 0; face = 5.98 + (n > 1 ? .12 : 0); sync(); shapeUp(all ? 1 : 0); c.posed(me.matrix, danceO(clock, Math.floor(clock / 2.4) % 2 ? 3 : 4)); resize(1); if (all) { crew.people.forEach(q => q.root.visible = false); mates().filter(p => !p.gone).forEach((p, i) => { p.exact = true; p.s = null; p.path = null; p.root.visible = true; p.root.scale.setScalar(1); p.root.position.set(0, 0, 0); p.M.makeRotationY(5.92 - i * .1).setPosition(px + .94 * (i + 1), 0, -10.2 + (i ? 0 : -.12)); c.poseInto(p.M, danceO(clock, Math.floor(clock / 2.4 + .5) % 2 ? 4 - i : 5 + i), p.B) }) } }
    titleCam(dt); return c.render(true) }
  if (!panel) {
    for (const s of SHAKERS) if (s.g.visible) { s.s.position.y = .42 + .06 * Math.sin(clock * 2.4 + s.i); s.s.rotation.y = clock * 1.6 }
    if (party > 0) { party -= dt; dance(); if (party <= 0) calmDown() }
    if (!cut) body2(dt); boost = Math.max(0, boost - dt); dbl = Math.max(0, dbl - dt); if (act) { actT -= dt; if (act === 'eat' && snack && actT < .35) swallow(); if (act === 'eat' && Math.abs(actT - 1.2) < dt) sfx.bite(); if (actT <= 0) act = null }
    kickabout(dt); if (cut) runCut(dt); else if (ex) train(dt); else move(dt); if (!ex && !panel && !cut) pose(dt); if (race) lap(dt); resize(dt); shapeUp(dt);
    const f = ex && !ex.duel ? by[c.demo()?.s.id || ex.id].f : floorOf(ph); if (f !== lastFloor) { lastFloor = f; c.setFloor(f, false) } F[1].visible = f === 1 || (ph > .4 || !touch) && !(ex && cam.position.y > H - .3);
    if (size > 1.4 && !bub && !race && clock - lastWow > 7) { const p = crew.people?.find(p => !p.gone && Math.abs(p.h - ph) < 1 && Math.hypot(p.x - px, p.y - py) < 5); if (p) { lastWow = clock; bubble(p, ['He’s MASSIVE.', 'What did you put in that can?', 'Watch the ceiling!', 'I’ll have what he’s having.'][Math.random() * 4 | 0]) } }
    ring.visible = false; lotFrame(dt); sparks(dt); guide(dt); crew.update(dt, clock, party, touch); crew.sweat(st.sweat); crew.flutter(clock, speed, { chest: .036 * shapeNow.Chest }); bubbles(dt);
    if (!ex) { const n = ride ? { n: 'Get out', a: 'Get out', k: 'out' } : act || cut || flying > 0 ? null : around(); if (n?.n + n?.a !== close?.n + close?.a) { $('near').hidden = !n; if (n) $('near').innerHTML = `<kbd>E</kbd>${touch ? esc(n.n) : esc(n.k === 'out' ? (lotOn ? 'Get out of the kart' : 'Get out of the buggy') : n.k === 'drop' ? 'Drop the dumbbell' : n.k === 'talk' ? 'Talk to ' + n.n : n.k === 'lock' ? 'Open the lockers' : n.k === 'cart' ? (n.a === 'Drive' ? 'Drive the kart' : 'Ride along') : n.k === 'door' ? (lotOn ? 'Go into the gym' : 'Go out to the car park') : n.k === 'mate' ? 'Say hey to ' + n.n : n.a + ': ' + n.n)}`; $('act').disabled = !n; put('act', n ? n.a : 'Use') } close = n }
    if ((hudT -= dt) <= 0) { hudT = .25; hud(); if (current()?.id === 'walk' || current()?.id === 'kg' || current()?.id === 'cardio') check(); drawMap(); if (dirtySave && (dirtySave += .25) > 3) save(); dirtySave = dirtySave || 1 } }
  net?.frame(dt0); camera(dt); pace(dt0); c.render(tier === 0 || tier === 1 && frameN % 2 === 0 || tier > 1 && frameN % 5 === 0) }

/* ---------- starting and stopping ---------- */
function enter(title) {
  on = true; body.classList.add('game'); c.enter(); lastFloor = 0; world.visible = true; ring.visible = false; me.visible = rig.visible = true; $('title').hidden = !title; $('game').classList.toggle('wait', title); playing = false; setTouch(touch); names(); if (!title) start() }
function start(who) {
  if (!c.ready()) return; audio(); setup(); who = crew.ready(who) ? who : 'wayne'; if (SITE) loadSlot(who); st.who = who; loadGhost(who); wearNow(); $('title').hidden = true; for (const k of KEYS) shapeNow[k] = -1; shapeUp(9); crew.show(true); mates().forEach((p, i) => { p.exact = false; if (!p.s) crew.sit(p, by[i ? 'mrow' : 'shoulder']) }); days(); playing = true; played = true; $('title').hidden = true; $('game').classList.remove('wait'); act = null; ex = null; carrying = null; held.visible = false; ride = false; cart = carts[0]; setOut(false, 1); kartHome(); size = 1; sizeTo = 1; sizeT = 0; toasts = []; [px, py] = plan([4.4, 10]); ph = 0; jy = 0; face = PI / 2; yaw = face + PI; pitch = .26; dist = 3.9; distNow = 1.6; tgtSet = false; close = { n: 1 }; wayFor = ''; showProps(); sync(); c.blend(1); hud(); const hi = () => shout(st.run > 5 ? 'Welcome back' : 'Go, ' + me1(), touch ? 'Left thumb moves, right thumb looks' : 'WASD to move, drag to look around'); if (!st.seen && !calm.matches) walkIn(hi); else hi(); st.seen = 1; if (newYear()) setTimeout(() => { if (on && playing && !race && !ex) say2('New Year’s party: start the countdown in the menu') }, 9000); if (document.activeElement !== body) document.activeElement?.blur(); net?.started() }
function exit() { shut(); landNow(); net?.leave(); if (ride) hopOff(); fw.visible = false; setOut(false, 1); carts.forEach(k => k.g.visible = false); kart = null; tt.on = false; ghostM && (ghostM.visible = false); fwShow = count = 0; lights(0); if (photo) snap(false); if (cut) skip(1); if (ex) leave(); race = null; gate.visible = false; bub = null; $('bubble').hidden = true; loads.restore(); if (skins) { crew.show(false); crew.undress(); crew.undo() } save(); if (party > 0) { party = 0; calmDown() } on = playing = false; act = null; size = sizeTo = 1; rig.scale.setScalar(1); rig.position.set(0, 0, 0); world.visible = held.visible = conf.visible = false; ring.scale.setScalar(1); if (skins) for (const { p, base } of skins) { p.array.set(base); p.needsUpdate = true } for (const k of KEYS) shapeNow[k] = 0; ac?.suspend(); body.classList.remove('game'); c.exit() }
for (const n of ['wayne', 'liam', 'chris']) $('play_' + n).onclick = () => net ? net.pick(n) : start(n); $('bPhoto').onclick = () => { shut(); if (ex) leave(); snap(true) }; $('phDone').onclick = () => snap(false); $('phPose').onclick = () => { posing = (posing + 1) % POSES.length; sfx.pick() };
$('stop').onclick = () => { if (kart) { kartQuit(); return hud() } race = null; gate.visible = false; hud(); say2('Race stopped') }; $('toGuide').onclick = exit; $('bGuide').onclick = exit; $('bPlay').onclick = () => enter(true);
$('bMenu').onclick = $('quest').onclick = openMenu; $('act').onclick = use; $('jump').onclick = jump; $('flex').onclick = flex; $('done').onclick = leave;
$('lift').addEventListener('pointerdown', e => { e.preventDefault(); pressLift() }); $('lift').addEventListener('click', e => { if (e.detail === 0) pressLift() });
$('swap').onclick = () => { const i = ex.o.findIndex(h => String(h) === String(ex.h)); begin(ex.id, ex.o[(i + 1) % ex.o.length]) };
$('loads').onclick = e => { const l = e.target.closest('button')?.dataset.l; if (l == null || ex.rep || cut || +l === st.load) return; const from = st.load; st.load = +l; workUI(); swapLoad(from) };
$('sTune').onclick = () => { st.tune = (st.tune + 1) % TUNES.length; st.music = true; audio(); levels(); toggles(); save() }; $('sKart').onclick = () => { shut(); kartAll() }; $('sParty').onclick = () => { shut(); if (ex) leave(); countdown() }; $('sWho').onclick = $('sWho2').onclick = e => { const n = e.currentTarget.dataset.n; shut(); if (ex) leave(); if (ride) hopOff(); if (SITE) { save(); loadSlot(n); days(); showProps(); wayFor = '' } st.who = n; loadGhost(n); wearNow(); net?.changed(); sfx.set(); burst(); shout(me1(), 'You’re up'); save() };
$('sl').onclick = e => { const i = e.target.closest('button')?.dataset.w; if (i) shop(i) }; $('tb').onclick = e => { const i = e.target.closest('button')?.dataset.t; if (i != null) { const f = talkDo[+i]; shut(); f?.() } };
$('vl').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v != null) buy(+v) };
$('ql').onclick = e => { const q = e.target.closest('button')?.dataset.q; if (q) { st.track = q; wayFor = ''; shut(); hud(); sfx.pick() } };
document.querySelectorAll('#game [data-shut]').forEach(b => b.onclick = shut); for (const i of ['menu', 'vend', 'shop', 'talk']) $(i).addEventListener('pointerdown', e => { if (e.target === $(i)) shut() });
$('sSound').onclick = () => { st.sound = !st.sound; audio(); levels(); toggles(); save() }; $('sMusic').onclick = () => { st.music = !st.music; audio(); levels(); toggles(); save() };
$('bReset').onclick = () => $('sure').hidden = false; $('bNo').onclick = () => $('sure').hidden = true; $('bYes').onclick = () => { const s = { sound: st.sound, music: st.music, who: st.who, seen: 1 }; st = { ...fresh(), ...s }; net?.changed(); carrying = null; held.visible = false; save(); shut(); wearNow(); showProps(); wayFor = ''; hud(); shout('Fresh start') };
if (SITE) net = window.WayneNet({ T, c, crew, loads, by, BASE, KEYS, PARTS, H, KGS, REPS, HOLD, $, esc, put, cap, shout, say2, sfx, open, shut, start, save, hud, burst, muscle, clamp, mix, turn, V, get cart() { return cart }, set cart(v) { cart = v }, get kart() { return kart }, get out() { return lotOn }, ghost: () => ghosts[st.who], park, turnWheels, rideO, seatO, hopOn, hopOff, carts, lot, kartGo, setOut, bestLap, BALLS, duelStart, duelUI, raceStart, countdown, leave, plan, kgText, calm, shapeNow, cam,
  get st() { return st }, get ex() { return ex }, get ride() { return ride }, get seat() { return seat }, get cut() { return cut }, get race() { return race }, get playing() { return playing }, get panel() { return panel }, get clock() { return clock }, get touch() { return touch }, get size() { return size }, get carrying() { return carrying }, pos: () => [px, py, ph + jy, face, speed],
  knock(dx, dy) { if (ex || cut || ride || flying > 0) return; const q = plan([px + dx * 1.2, py + dy * 1.2]); px = q[0]; py = q[1]; vy = 3.4; air = true; shake = 1; auto = null; sfx.stomp(); sync() }, peek(who) { try { const o = JSON.parse(localStorage.getItem('wf-' + who)); if (o) return o; const g = JSON.parse(localStorage.getItem('wf-game')); return g?.who === who ? g : null } catch { return null } } });
return { get on() { return on }, get net() { return net }, frame, enter, ready() { if (on && !playing) names(); for (const n of ['liam', 'chris']) crew.load(touch ? '-lite' : '', n).then(() => { names(); if (skins) { const w = st.who; if (playing) { crew.be(w); crew.dress(st.wear); mates().forEach((p, i) => { if (!p.gone && !p.s && !p.follow && !p.path) crew.sit(p, by[i ? 'mrow' : 'shoulder']) }) } else crew.be('wayne') } }, () => { const b = $('play_' + n); b.dataset.bad = 1; b.textContent = cap(n) + ' didn’t load' }) }, failed() { $('play_wayne').dataset.bad = 1; $('play_wayne').textContent = 'Didn’t load. Reload the page' },
  test: { takeOff, get flying() { return flying }, cell: (x, y) => cell(c.reach[0], x, y), get st() { return st }, get ex() { return ex }, get pos() { return [px, py, ph, face, speed] }, put(x, y, h, f = 0) { px = x; py = y; ph = h; face = f; yaw = f + PI; auto = null; tgtSet = false; sync() }, begin, leave, use, buy, stand, check, openVend, openMenu, shut, flex, QUESTS, SHAKERS, BELLS, VEND, get close() { return close }, get panel() { return panel }, frame, view(y, p, d) { yaw = y; pitch = p; dist = d; distNow = d; dragAt = clock }, party() { party = 20 }, goTo, crew, loads, duelStart, raceStart, talk, openShop, shop, swapLoad, start, snap, wipeout, BALLS, NET, kickabout, get cart() { return cart }, set cart(v) { cart = v }, carts, lot, through, kartAll, kartGo, tt, get kart() { return kart }, get out() { return lotOn }, hopOn, hopOff, countdown, mates, get ride() { return ride }, get party2() { return fwShow }, get cut() { return cut }, get cine() { return cine }, get race() { return race }, GATES, cinema, rest, skip } };
};
