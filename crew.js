/* Wayne's Gym: the other members, and the things Wayne can wear.
   game.js calls WayneCrew(c, k): c is what index.html shares, k is what game.js shares. */
window.WayneCrew = (c, k) => {
const { T, S, by, H, scene, MV, EX, me } = c, { clamp, mix, bump, turn, paint, PI, TAU } = k, V = (x, y, z) => new T.Vector3(x, y, z);
const ball = new T.SphereGeometry(.5, 20, 14), box = new T.BoxGeometry(), tube = new T.CylinderGeometry(.5, .5, 1, 24);
const add = (g, geo, m, p, s, r = [0, 0, 0]) => { const q = new T.Mesh(geo, m); q.position.set(...p); q.scale.set(...s); q.rotation.set(...r); q.castShadow = true; g.add(q); return q };

/* ---------- who trains here (all made up) ---------- */
const FOLK = [
  { id: 'baz', n: 'Baz', tall: 1.07, shirt: 0x2a2c31, skin: 0xffe3d2, hair: 0x2a1d15, look: 'bald', beard: 1, build: { Arms: .95, Chest: .9, Back: .9, Shoulders: .9, Legs: .6, belly: .25 }, f: 0, use: ['chest', 'incline', 'row', 'highrow', 'shoulder', 'hack'],
    say: ['I don’t skip leg day. Leg day skips me.', 'Moustache is looking strong, mate.', 'I ate eleven eggs this morning.', 'One of us is the biggest bloke in here. It’s me.'] },
  { id: 'kev', n: 'Kev', tall: 1.02, shirt: 0xffc21f, skin: 0xffd9c8, hair: 0xa8471b, look: 'band', beard: 1, build: { Legs: .55 }, f: 0, use: ['tread', 'stairs', 'spin', 'ellip', 'upright'],
    say: ['I’ve run 14 k and I’m still in the building.', 'Stairs are just angry floors.', 'My watch says I’m asleep.', 'Hydrate or evaporate.'] },
  { id: 'rosa', n: 'Rosa', tall: .9, shirt: 0x8a4fc4, skin: 0xf5cdb4, hair: 0xc9c9c9, look: 'bun', build: { Arms: .35, Shoulders: .3 }, f: 0, use: ['legpressh', 'mrow', 'fly', 'legext', 'tripress', 'abduct'],
    say: ['I’m 74. What’s your excuse?', 'You are too skinny. Have a pie.', 'I warmed up with your max, darling.', 'Sit up straight, Wayne.'] },
  { id: 'mel', n: 'Mel', tall: .96, shirt: 0x16a08c, skin: 0x9a6a4c, hair: 0x17110e, look: 'tail', build: { Arms: .3, Legs: .35, Back: .25 }, f: 1, use: ['echo', 'dip', 'bag', 'soft'],
    say: ['Upstairs is where the fun lives.', 'The bag started it.', 'There’s a shaker up here somewhere. I keep kicking it.', 'Try the lockers downstairs. Someone left a cape.'] }
];
// Wayne or Liam, whichever one the player isn't
const PALS = ['pal', 'pal2'].map((id, slot) => ({ id, slot, n: 'Liam', tall: 1, pal: 1, f: 0, use: slot ? ['shoulder', 'mrow', 'hack', 'seatedcurl', 'highrow', 'tread'] : ['chest', 'row', 'legpressh', 'incline', 'tripress'] }));
const NAMES = ['wayne', 'liam', 'chris'], cap = s => s[0].toUpperCase() + s.slice(1);
// their own shirts, before any shopping
const TEE = { wayne: [1, 1, 1], liam: [1.42, 1.45, 1.5], chris: [.165, .155, .115] };
const TALK = { chris: ['Three soft serves is one serve each. For me.', 'I came for the parma. I stayed for the pump.', 'Hat hair. Don’t look.', 'Did someone say snacks?', 'I’ll be on the bike. Near the vending machine.'], liam: ['Massive.', 'Just one more set. I say that every set.', 'I hate golf. I love this.', 'Reckon I can lift more than you.', 'I’ll spot you. Probably.'], wayne: ['The moustache does half the lifting.', '3,876 kilos today. Not that I’m counting.', 'Three records. In one arvo.', 'You bring the snacks, I’ll bring the plates.', 'Incline first. Always incline first.'] };
// a sculpted head from its own file: photo skin, hair and eyes
function headFrom(pieces, face) {
  const { J } = c.bones(), raw = (t, A) => new A(Uint8Array.from(atob(t), x => x.charCodeAt(0)).buffer), g = new T.Group(), std = o => new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, ...o });
  const M = { hair: std({ roughness: .7, envMapIntensity: .35 }), eye: std({ roughness: .12, envMapIntensity: .55 }), skin: new T.MeshStandardMaterial({ map: face, color: 0xd8c4b8, roughness: .62, envMapIntensity: .4 }) };
  for (const q of pieces) { const P = raw(q.p, Uint16Array), N = raw(q.n, Int8Array), C = raw(q.c, Uint8Array), p = new Float32Array(P.length), nn = new Float32Array(P.length), cc = new Float32Array(P.length), b = new T.BufferGeometry(); for (let i = 0; i < P.length; i++) { const k = i % 3; p[i] = q.lo[k] + P[i] / 65535 * q.size[k] - J.hea[k]; nn[i] = N[i] / 127; cc[i] = (C[i] / 255) ** 2 }
    b.setAttribute('position', new T.BufferAttribute(p, 3)); b.setAttribute('normal', new T.BufferAttribute(nn, 3)); b.setAttribute('color', new T.BufferAttribute(cc, 3)); b.setIndex(new T.BufferAttribute(raw(q.i, Uint16Array), 1)); if (q.uv) b.setAttribute('uv', new T.BufferAttribute(raw(q.uv, Uint16Array), 2, true));
    const m = new T.Mesh(b, M[q.mat]); m.castShadow = q.mat === 'skin'; m.receiveShadow = true; g.add(m) } return g }
const twin = g => { const q = new T.Group(); g.forEach(m => { const e = new T.Mesh(m.geometry, m.material); e.castShadow = m.castShadow; e.receiveShadow = true; e.position.copy(m.position); q.add(e) }); return q };
const heads = {}; let wayneHead = [], who = 'wayne', print = null; // print: the words on Liam's shirt
function load(lite, name) { return Promise.all([fetch(`${name}${lite}.json`).then(r => { if (!r.ok) throw r.status; return r.json() }), new Promise((ok, no) => new T.TextureLoader().load(`${name}-skin${lite}.jpg`, ok, undefined, no))]).then(([p, f]) => { own(); f.encoding = T.sRGBEncoding; f.flipY = false; f.anisotropy = 8; const g = headFrom(p, f); g.visible = false; g.userData.head = 1; c.bone.hea.add(g); heads[name] = g; [...people || [], ...guests].forEach(q => { if (q.pal) { const t = q.heads[name] = twin(g.children); t.visible = q.guest && q.who === name; if (t.visible) q.heads.wayne.visible = false; q.B.hea.add(t) } }) }) }
const ready = n => n === 'wayne' || !!heads[n];
function shirtPrint() { // lies on the front of the shirt, and grows with it
  const { J } = c.bones(), t = c.skins.find(m => m.geometry.attributes.position.count > 7000).geometry.attributes.position, F = []; for (let i = 0; i < t.count; i++) if (t.getZ(i) > .02 && Math.abs(t.getX(i)) < .12) F.push([t.getX(i), t.getY(i), t.getZ(i)]);
  const g = new T.PlaneGeometry(.21, .05, 16, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 1.315; let z = 0, w = 0; for (const f of F) { const d = 1 / ((f[0] - x) ** 2 + (f[1] - y) ** 2 + 2e-5) ** 2; w += d; z += d * f[2] } p.setXYZ(i, x - J.che[0], y - J.che[1], z / w + .0035 - J.che[2]) } g.computeVertexNormals();
  const q = document.createElement('canvas'); q.width = 1024; q.height = 246; const x = q.getContext('2d'); x.fillStyle = '#17181a'; x.font = '900 124px Archivo,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('I HATE GOLF', 512, 128); const tx = new T.CanvasTexture(q); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8;
  print = new T.Mesh(g, new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: .9, envMapIntensity: .3, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })); print.userData.o = J.che; print.userData.print = 1; c.bone.che.add(print); return print }
const own = () => { if (!wayneHead.length) wayneHead = c.bone.hea.children.filter(m => m.isMesh && !m.userData.wear) };
function be(name) { // swaps who the player is; the other two train alongside
  own(); who = name; wayneHead.forEach(m => m.visible = who === 'wayne'); for (const n in heads) heads[n].visible = who === n; k.forms().forEach(q => { if (q.logo) q.m.visible = q.m === print ? who === 'liam' : who === 'wayne' });
  const rest = NAMES.filter(n => n !== who && ready(n)); people?.forEach(p => { if (!p.pal) return; const n = rest[p.slot]; p.gone = !n || hush; if (p.gone) { if (p.s) settle(p.s); p.s = p.path = p.next = null; p.still = 0; p.follow = false } if (!n) return; p.who = n; p.n = cap(n); p.say = TALK[n]; for (const m in p.heads) p.heads[m].visible = m === n; reshape(p, k.BASE[n]); p.shirtMat.color.setRGB(...TEE[n]); p.marks.forEach(m => m.visible = m.userData.print ? n === 'liam' : n === 'wayne'); p.build = k.BASE[n] }) }
const undo = () => { wayneHead.forEach(m => m.visible = true); for (const n in heads) heads[n].visible = false; k.forms()?.forEach(q => { if (q.logo) q.m.visible = q.m !== print }) };
function reshape(p, b) { for (const { g, q } of p.shapes) { const a = g.attributes.position.array; a.set(q.base); for (const n in b) { const d = q.d[n]; for (let j = 0; j < a.length; j++) a[j] += d[j] * b[n] } g.attributes.position.needsUpdate = true } }
function head(o, col) {
  const g = new T.Group(), sk = paint(0xffffff, { roughness: .62 }), hr = paint(o.hair, { roughness: .8 }), wh = paint(0xf6f4f0, { roughness: .2 }), dk = paint(0x17120f, { roughness: .25 }); sk.color.copy(col);
  add(g, ball, sk, [0, .16, .005], [.16, .205, .195]); add(g, ball, sk, [0, .09, .03], [.122, .13, .14]);
  for (const s of [1, -1]) { add(g, ball, sk, [s * .081, .145, 0], [.022, .055, .036]); add(g, ball, wh, [s * .032, .165, .088], [.03, .02, .02]); add(g, ball, dk, [s * .032, .165, .096], [.013, .015, .01]); add(g, box, hr, [s * .034, .188, .097], [.036, .008, .012], [0, 0, s * -.1]) }
  add(g, ball, sk, [0, .135, .105], [.03, .052, .036]); add(g, box, paint(0x8a3f35), [0, .083, .098], [.042, .006, .008]);
  if (o.beard) { add(g, ball, hr, [0, .06, .038], [.126, .09, .138]); add(g, ball, hr, [0, .101, .1], [.07, .02, .024]); add(g, box, paint(0x8a3f35), [0, .083, .112], [.036, .007, .006]) }
  if (o.look !== 'bald') { add(g, ball, hr, [0, .195, -.014], [.172, .16, .196]); }
  if (o.look === 'band') add(g, tube, paint(0xd9261c), [0, .205, .002], [.176, .024, .204]);
  if (o.look === 'bun') { add(g, ball, hr, [0, .285, -.05], [.085, .08, .085]); for (const s of [1, -1]) add(g, new T.TorusGeometry(.5, .06, 8, 20), dk, [s * .034, .163, .104], [.046, .046, .046]) }
  if (o.look === 'tail') { add(g, ball, hr, [0, .205, -.02], [.186, .165, .205]); add(g, ball, hr, [0, .2, -.115], [.05, .05, .05]); add(g, ball, hr, [0, .11, -.14], [.055, .2, .055], [.2, 0, 0]) }
  return g }

let people = null, hush = false; const guests = [];
// each person reuses the sculpted body with their own build, colours and head
function make() {
  own(); people = [...FOLK, ...PALS].map(body); people.forEach((p, i) => { sit(p, free(p)); p.left = 12 + i * 9 }); be(who) }
function body(o, i) {
    const { J, BN } = c.bones(), forms = k.forms();
    const root = new T.Group(), B = {}, bones = BN.map(n => { const b = B[n] = new T.Bone(); b.position.set(...J[n]); root.add(b); return b }); root.updateMatrixWorld(true); const sk = new T.Skeleton(bones), mats = new Map(), shapes = [], marks = []; let shirtMat = null;
    let tone = null;
    const mat = (m, shirt) => { const key = m.uuid + (shirt ? 's' : ''); if (mats.has(key)) return mats.get(key); const q = m.clone(); if (shirt) { shirtMat = q; if (!o.pal) q.color.set(o.shirt).convertSRGBToLinear().multiplyScalar(1.35) } mats.set(key, q); return q };
    const flesh = m => { const q = mat(m); if (o.pal) return q; if (!tone) tone = new T.Color(0xd8c4b8).multiply(new T.Color(o.skin).convertSRGBToLinear()); q.color.copy(tone); return q };
    let col = null; const isFlesh = m => m.vertexColors && m.side === T.FrontSide && !m.map;
    for (const q of forms) { if (q.logo) { if (o.pal) { const g = q.m.geometry.clone(), e = new T.Mesh(g, q.mat0); e.userData = { ...q.m.userData }; g.setAttribute('position', new T.BufferAttribute(q.base.slice(), 3)); B.che.add(e); shapes.push({ g, q }); marks.push(e) } continue } const g = q.m.geometry.clone(), a = q.base.slice(); for (const n in o.build || {}) { const d = q.d[n]; for (let j = 0; j < a.length; j++) a[j] += d[j] * o.build[n] } g.setAttribute('position', new T.BufferAttribute(a, 3)); shapes.push({ g, q });
      const fl = isFlesh(q.mat0); if (fl && !col) { const v = g.attributes.color.array; col = [0, 0, 0]; for (let j = 0; j < v.length; j++) col[j % 3] += v[j] / (v.length / 3) }
      const e = new T.SkinnedMesh(g, fl ? flesh(q.mat0) : mat(q.mat0, q.shirt)); e.bind(sk, new T.Matrix4()); e.frustumCulled = false; e.castShadow = e.receiveShadow = true; root.add(e) }
    for (const n of BN) if (n !== 'hea') for (const e of c.bone[n].children) { if (!e.isMesh || e.userData.o || e.userData.wear) continue; const q = new T.Mesh(e.geometry, isFlesh(e.material) ? flesh(e.material) : e.material); q.castShadow = true; B[n].add(q) }
    let hs = null; if (o.pal) { hs = { wayne: twin(wayneHead) }; for (const n in heads) hs[n] = twin(heads[n].children); for (const n in hs) B.hea.add(hs[n]) } else B.hea.add(head(o, new T.Color(...(col || [.7, .5, .4])).multiply(tone || new T.Color(1, 1, 1))));
    if (matchMedia('(pointer:coarse)').matches) root.traverse(m => m.castShadow = false); // phones: their shadows cost more than they add
    scene.add(root); const p = { ...o, root, B, i, shapes, marks, shirtMat, heads: hs, s: null, t: i * 3, left: 0, path: null, d: 0, x: 0, y: 0, h: o.f ? H : 0, face: 0, line: i, M: new T.Matrix4(), size: o.tall, still: 0, wave: 0 }; return p }
const taken = id => guests.some(q => q.mach?.id === id) || people?.some(q => q.s?.id === id || q.next?.id === id) || c.demo()?.s.id === id;
const free = p => { const L = p.use.filter(id => !taken(id) && id !== p.last); return by[L[Math.random() * L.length | 0] || p.use.find(id => !taken(id)) || p.use[0]] };
function sit(p, s) { p.s = s; p.last = s.id; p.next = null; p.path = null; p.left = 25 + Math.random() * 25; const d = c.door(s); [p.x, p.y] = d; p.h = s.f ? H : 0; p.M = c.frameOf(s) }
const settle = s => { const g = MV[s.id]?.g; if (!g || c.demo()?.s === s) return; for (const n in g) { g[n].position.set(0, 0, 0); g[n].quaternion.identity(); g[n].visible = true; g[n].updateMatrix() } };
function up(p, to) { if (p.s) settle(p.s); p.s = null; p.next = to || free(p); p.path = c.leg({ p: [p.x, p.y], f: p.f }, { p: c.door(p.next), f: p.f }); p.d = 0; p.still = 0 }
// training partner: jogs after you, then stands by and cheers
function trot(p, dt, clock, far) {
  if (p.s) { settle(p.s); p.s = null } const tx = me.position.x, ty = -me.position.z, tf = me.position.y > H * .6 ? 1 : 0, stairs = me.position.y > .05 && me.position.y < H - .05; p.re = (p.re || 0) - dt;
  const gap = Math.hypot(p.x - tx, p.y - ty) + Math.abs(p.h - me.position.y) * 2, busy = k.busy(); if (gap > (busy ? 1.9 : 1.7) + (p.slot || 0) * .9 && !p.path && !stairs && p.re <= 0) { p.re = .7; p.path = k.out?.() ? [[p.x, p.y, 0], [tx, ty, 0]] : c.leg({ p: [p.x, p.y], f: p.h > H * .6 ? 1 : 0 }, { p: [tx, ty], f: tf }); p.d = 0 }
  if (p.path) { const L = c.len(p.path); p.d += dt * (gap > 6 ? 5.6 : 4.2); const q = c.along(p.path, p.d), z = c.along(p.path, p.d + .3); p.x = q.p.x; p.y = -q.p.z; p.h = q.h ?? q.p.y; if (z.p.distanceTo(q.p) > .02) p.face += turn(Math.atan2(z.p.x - q.p.x, z.p.z - q.p.z) - p.face) * Math.min(1, dt * 10); p.go = (p.go || 0) + dt * 4.2; p.f = p.h > H * .6 ? 1 : 0; if (p.d >= L || Math.hypot(p.x - tx, p.y - ty) < 1.3 + (p.slot || 0) * .8 && Math.abs(p.h - me.position.y) < .3) p.path = null; if (p.re <= 0 && gap > 2 && !stairs && p.h < .05 | p.h > H - .05) p.path = null; return k.strideO(p.go, 4.2, p.build, 1) }
  for (const q of people) if (q !== p && q.pal && q.follow && !q.path) { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); if (d < .75) { const a = d > .02 ? Math.atan2(dy, dx) : p.slot * 2, s = .5 * dt, nx = p.x + Math.cos(a) * s, ny = p.y + Math.sin(a) * s; if (!k.cell || k.cell(nx, ny, p.f) > .5) { p.x = nx; p.y = ny } } }
  p.face += turn(Math.atan2(tx - p.x, -(ty - p.y)) - p.face) * Math.min(1, dt * 6); if (p.cheer > 0) { p.cheer -= dt; const o = k.idleO(clock, p.build), u = Math.abs(Math.sin(clock * 9)); o.h = [[.2, 1.28 + .05 * u, .36], [-.2 + .12 * u, 1.28 + .05 * u, .38]]; return o } return k.idleO(clock + 2, p.build) }
function place(p) { const g = p.root, q = V(p.x, p.h, -p.y), s = p.s || p.exact ? 1 : p.size; g.scale.setScalar(s); g.position.set(q.x * (1 - s), q.y * (1 - s), q.z * (1 - s)); if (!p.s && !p.exact) p.M.makeRotationY(p.face).setPosition(q) }
let n = 0;
function update(dt, clock, party, lite) {
  if (!people) return; n++;
  for (const p of people) {
    const far = Math.hypot(p.x - me.position.x, -p.y - me.position.z), hide = !!k.out?.() !== (p.x < -.4 || p.y < -.5) || p.f === 1 && !c.F[1].visible && !k.out?.() || lite && far > (p.pose ? 60 : 13); p.root.visible = !hide && !p.gone; p.wave = Math.max(0, p.wave - dt); p.t += dt; let o = null;
    if (p.pose) o = p.pose(clock);
    else if (p.follow) o = trot(p, dt, clock, far);
    else if (p.s) { // training
      p.left -= dt; if (p.left <= 0 && far > 1.5) up(p); else if (p.s) { const s = p.s, e = EX[s.id], g = MV[s.id]?.g || {}, u = c.beat(s.id, e, p.t); if (!hide && !(lite && far > 7 && (n + p.i) % 2)) { o = e.f(u, p.t, g); if (g.plates) c.slide(g.plates, 0, .36 * u, 0); for (const q in g) g[q].updateMatrix() } } }
    else if (p.still > 0) { p.still -= dt; const a = Math.atan2(me.position.x - p.x, me.position.z + p.y); p.face += turn(a - p.face) * Math.min(1, dt * 7) }
    else if (p.path) { // walking to the next machine, politely stopping for Wayne
      const q = c.along(p.path, p.d), near = Math.hypot(q.p.x - me.position.x, q.p.z - me.position.z) < .75 && Math.abs(p.h - me.position.y) < 1; if (!near) p.d += dt * 1.5; const z = c.along(p.path, p.d + .25); if (z.p.distanceTo(q.p) > .02) p.face += turn(Math.atan2(z.p.x - q.p.x, z.p.z - q.p.z) - p.face) * Math.min(1, dt * 8); p.x = q.p.x; p.y = -q.p.z; p.speed = near ? 0 : 1.5; if (p.d >= c.len(p.path)) { if (taken2(p)) up(p); else sit(p, p.next) } }
    if (hide) continue; place(p); if (!p.s && !o) { const mv = p.path && !(p.still > 0) && p.speed; o = party > 0 && !mv ? k.danceO(clock + p.i * .13, p.i % 3, p.build) : mv ? k.strideO(p.d, 1.5, p.build, p.size) : k.idleO(clock + p.i, p.build); if (p.wave > 0) o.h[1] = [-.3, 1.62 + .03 * Math.sin(clock * 14), .3] }
    if (o) c.poseInto(p.M, o, p.B) } }
const taken2 = p => guests.some(q => q.mach?.id === p.next.id) || c.demo()?.s.id === p.next.id || people.some(q => q !== p && q.s?.id === p.next.id);
const spot = p => { const b = p.B.hea; return V(b.position.x, b.position.y + .42, b.position.z).multiplyScalar(p.root.scale.x).add(p.root.position) };

/* ---------- things to wear ---------- */
// a Christmas shirt: snowflakes, candy canes and baubles, wrapped on from the front and back
let xmas = null; const festive = () => { if (xmas) return xmas; const q = document.createElement('canvas'); q.width = q.height = 512; const g = q.getContext('2d'); g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round';
  const at = (x, y, a, f) => { for (const dx of [0, 512, -512]) for (const dy of [0, 512, -512]) { g.save(); g.translate(x + dx, y + dy); g.rotate(a); f(); g.restore() } };
  const flake = col => () => { g.strokeStyle = col; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 40); g.moveTo(-11, 34); g.lineTo(0, 23); g.lineTo(11, 34); g.stroke() } };
  const cane = () => { const p = () => { g.beginPath(); g.moveTo(0, 48); g.lineTo(0, -14); g.arc(17, -14, 17, PI, TAU) ; g.stroke() }; g.strokeStyle = '#d9261c'; g.lineWidth = 17; p(); g.strokeStyle = '#fff'; g.lineWidth = 17; g.setLineDash([9, 14]); g.lineCap = 'butt'; p(); g.setLineDash([]); g.lineCap = 'round' };
  const bauble = col => () => { g.fillStyle = col; g.beginPath(); g.arc(0, 6, 26, 0, TAU); g.fill(); g.fillStyle = '#e8b21a'; g.fillRect(-8, -27, 16, 11); g.fillStyle = '#ffffffb0'; g.fillRect(-25, 1, 50, 6) };
  [[70, 80, .2, flake('#2b62e0')], [230, 60, .4, cane], [400, 110, 0, bauble('#1f8f4e')], [120, 240, -.5, bauble('#d9261c')], [300, 220, .3, flake('#d9261c')], [450, 290, -.4, cane], [60, 410, .5, cane], [220, 380, .1, flake('#2b62e0')], [360, 420, 0, bauble('#2b62e0')], [470, 470, .3, flake('#d9261c')]].forEach(a => at(...a));
  xmas = new T.CanvasTexture(q); xmas.encoding = T.sRGBEncoding; xmas.wrapS = xmas.wrapT = T.RepeatWrapping; xmas.anisotropy = 8; const f = k.forms().find(q => q.shirt), n = f.p.count, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = (f.base[i * 3] + (f.base[i * 3 + 2] < 0 ? .37 : 0)) * 4.2; uv[i * 2 + 1] = f.base[i * 3 + 1] * 4.2 } f.m.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2)); return xmas };
const SHIRTS = { grey: null, xmas: 0xffffff, red: 0xd9261c, black: 0x2b2c30, blue: 0x2b62e0, pink: 0xff5aa5, gold: 0xf2b21c };
const wearing = {}; let shirt = null, tint = null;
const sweat = v => { if (shirt && tint) shirt.color.copy(tint).multiplyScalar(1 - .34 * v) };
let gear = null; function dress(w) { // builds each thing once, on the bone it belongs to
  const G = (bone, id, fn) => { if (!wearing[id]) { const g = wearing[id] = new T.Group(); g.userData.wear = 1; fn(g); g.traverse(q => q.userData.wear = 1); c.bone[bone].add(g) } return wearing[id] };
  const gold = { metalness: .85, roughness: .25 };
  const set = { band: () => G('hea', 'band', g => { add(g, tube, paint(0xd9261c), [0, .213, .003], [.178, .03, .22]) }),
    party: () => G('hea', 'party', g => { add(g, new T.ConeGeometry(.5, 1, 20), paint(0x2b62e0), [0, .365, -.01], [.125, .2, .125]); add(g, ball, paint(0xffcb2e), [0, .47, -.01], [.04, .04, .04]); for (let i = 0; i < 3; i++) add(g, new T.TorusGeometry(.5, .07, 8, 20), paint(0xffffff), [0, .29 + i * .05, -.01], [.12 - i * .03, .12 - i * .03, .12], [PI / 2, 0, 0]) }),
    cowboy: () => G('hea', 'cowboy', g => { const m = paint(0x8a5a2c, { roughness: .8 }); add(g, tube, m, [0, .245, 0], [.36, .014, .42]); for (const s of [1, -1]) add(g, box, m, [s * .19, .268, 0], [.075, .012, .3], [0, 0, s * .75]); add(g, ball, m, [0, .27, -.005], [.19, .2, .22]); add(g, tube, paint(0x1d1512), [0, .262, -.004], [.196, .026, .226]) }),
    crown: () => G('hea', 'crown', g => { const m = paint(0xf2b21c, gold); add(g, tube, m, [0, .262, 0], [.185, .055, .21]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; add(g, new T.ConeGeometry(.5, 1, 4), m, [Math.sin(a) * .083, .318, Math.cos(a) * .094], [.045, .075, .045]); add(g, ball, paint(i % 2 ? 0xd9261c : 0x2b62e0, { roughness: .15 }), [Math.sin(a) * .093, .262, Math.cos(a) * .105], [.02, .02, .02]) } }),
    shades: () => G('hea', 'shades', g => { const m = paint(0x0a0a0c, { roughness: .08, metalness: .4 }); for (const s of [1, -1]) { add(g, box, m, [s * .037, .158, .103], [.06, .038, .012], [0, s * .22, 0]); add(g, box, m, [s * .078, .163, .04], [.006, .008, .125]) } add(g, box, m, [0, .168, .108], [.03, .008, .01]) }),
    chain: () => G('che', 'chain', g => { const m = paint(0xf2b21c, gold); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, y = .335 - .07 * Math.cos(a); add(g, ball, m, [Math.sin(a) * .105, y, .028 + Math.cos(a) * .1 + .012], [.02, .02, .02]) } const d = add(g, tube, m, [0, .245, .142], [.05, .012, .05], [PI / 2, 0, 0]); g.userData.medal = d }),
    cape: () => G('che', 'cape', g => { const p = new T.PlaneGeometry(.52, .86, 10, 12); p.translate(0, -.43, 0); g.userData.flap = p; g.userData.rest = p.attributes.position.array.slice(); const m = new T.Mesh(p, paint(0xd9261c, { side: T.DoubleSide, roughness: .8 })); m.position.set(0, .36, -.128); m.castShadow = true; g.add(m) }) };
  gear = set; const on = [w.hat, w.eyes, w.neck, w.back].filter(Boolean); for (const id in wearing) wearing[id].visible = false; for (const id of on) set[id]().visible = true;
  const q = k.forms().find(q => q.shirt); if (!shirt) { shirt = q.mat0.clone(); } const hex = SHIRTS[w.shirt]; if (!hex) shirt.color.setRGB(...TEE[who]); if (hex) shirt.color.set(hex).convertSRGBToLinear().multiplyScalar(1.4); const map = w.shirt === 'xmas' ? festive() : null; if (shirt.map !== map) { shirt.map = map; shirt.needsUpdate = true } if (hex && w.shirt === 'gold') { shirt.metalness = .5; shirt.roughness = .4 } else { shirt.metalness = 0; shirt.roughness = .94 } tint = shirt.color.clone(); k.forms().forEach(f => { if (f.logo) f.m.visible = w.shirt === 'grey' && (f.m === print ? who === 'liam' : who === 'wayne') }); q.m.material = shirt }
const undress = () => { for (const id in wearing) wearing[id].visible = false; const q = k.forms().find(q => q.shirt); q.m.material = q.mat0 };
function flutter(clock, speed, back) { const g = wearing.cape; if (g?.visible) { const a = g.userData.flap.attributes.position, r = g.userData.rest, w = clamp(speed / 5); for (let i = 0; i < a.count; i++) { const x = r[i * 3], y = r[i * 3 + 1], d = -y / .86; a.array[i * 3] = x * (.62 + .5 * d); a.array[i * 3 + 1] = y * (1 - .28 * w * d); a.array[i * 3 + 2] = -(d * (.08 + .52 * w)) - .045 * d * Math.sin(clock * (4 + 7 * w) - d * 5 + x * 6) } a.needsUpdate = true } if (wearing.chain) wearing.chain.position.z = back.chest || 0 }
/* ---------- friends from other devices ---------- */
function guest(id) { const p = body({ id, n: '', guest: 1, pal: 1, tall: 1, f: 0, use: [], say: [] }, 9 + guests.length); p.size = 1; p.gone = true; p.root.visible = false; p.wore = {}; p.props = new T.Group(); scene.add(p.props); guests.push(p); return p }
function outfit(p, name, w, b) {
  p.who = ready(name) ? name : 'wayne'; for (const m in p.heads) p.heads[m].visible = m === p.who; reshape(p, p.build = b); const hex = SHIRTS[w.shirt], m = p.shirtMat, map = w.shirt === 'xmas' ? festive() : null;
  if (map) { const f = k.forms().find(q => q.shirt); p.shapes.find(q => q.q === f).g.setAttribute('uv', f.m.geometry.attributes.uv) } if (hex) m.color.set(hex).convertSRGBToLinear().multiplyScalar(1.4); else m.color.setRGB(...TEE[p.who]); if (m.map !== map) { m.map = map; m.needsUpdate = true } m.metalness = w.shirt === 'gold' ? .5 : 0; m.roughness = w.shirt === 'gold' ? .4 : .94;
  p.marks.forEach(e => e.visible = !hex && (e.userData.print ? p.who === 'liam' : p.who === 'wayne'));
  if (!gear) return; for (const id in p.wore) p.wore[id].visible = false; for (const id of [w.hat, w.eyes, w.neck, w.back]) if (gear[id]) { if (!p.wore[id]) { const was = wearing[id], g = gear[id](); if (!was) g.visible = false; p.wore[id] = g.clone(); (id === 'chain' || id === 'cape' ? p.B.che : p.B.hea).add(p.wore[id]) } p.wore[id].visible = true } }
function unguest(p) { scene.remove(p.root); scene.remove(p.props); p.shapes.forEach(q => q.g.dispose()); guests.splice(guests.indexOf(p), 1) }
return { guest, outfit, unguest, guests, alone(v) { hush = v; be(who); if (!v) people?.forEach(p => { if (p.pal && !p.gone && !p.s) sit(p, free(p)) }) }, load, be, undo, shirtPrint, sweat, trot, get who() { return who }, ready, NAMES, make, update, up, sit, spot, dress, undress, flutter, settle, get people() { return people }, show(v) { people?.forEach(p => { p.root.visible = v; if (!v && p.s) settle(p.s) }) } } };
