/* Wayne's Gym: the weights. Every station that takes a load shows it: plates slide on, pins move, dumbbells grow. */
window.WayneLoads = (c, k) => {
const { T, by, MV, H } = c, { paint, mix, clamp, ss, PI } = k, V = (x, y, z) => new T.Vector3(x, y, z);
// the sleeve plates go on: g moving part (null: bolted to the frame), cx centre, o distance out, y, z; bar: the bar itself weighs 20 kg
const SLEEVE = { bench: { g: 'bar', o: .74, y: 1.15, z: -.32, bar: 1 }, bench2: { g: 'bar', o: .74, y: 1.15, z: -.32, bar: 1 }, ibench: { g: 'bar', o: .74, y: 1.15, z: -.32, bar: 1 }, smith: { g: 'bar', cx: 1.05, o: .95, y: 1.15, z: -.05, bar: 1 },
  tbar: { g: 'arm', o: .055, y: .44, z: .8 }, calf: { g: 'lift', o: .27, y: .72, z: .42 }, hip: { g: 'arm', o: .6, y: .5, z: .22 }, hack: { g: 'sled', o: .56, y: .72, z: -.12 }, legpress: { g: 'sled', o: .46, y: .92, z: -.42 },
  incline: { g: null, o: .56, y: .5, z: -.52 }, row: { g: null, o: .56, y: .5, z: -.52 }, highrow: { g: null, o: .56, y: .62, z: -.38 }, rack: { kit: 1, o: .73, y: 0, z: 0, bar: 1, rest: ['bar', 1.49, 1.38, -.28] }, urack: { kit: 1, o: .73, y: 0, z: 0, bar: 1, rest: ['rackbar', 1.7, 1.38, .46] } };
const blue = paint(0x2456c4, { roughness: .55 }), green = paint(0x1f8f4e, { roughness: .55 }), slat = paint(0x59646c), pinM = paint(0xf0c419), zero = new T.Matrix4().makeScale(0, 0, 0), hid = [];
const perSide = (kg, bar) => { let w = (kg - (bar ? 20 : 0)) / 2; const o = []; while (w >= 20) { o.push(20); w -= 20 } if (w >= 10) o.push(10); return o };
const disc = kg => { const m = new T.Mesh(c.GEO.l, kg === 20 ? blue : green), r = kg === 20 ? .225 : .165; m.scale.set(r, .052, r); m.rotation.z = PI / 2; m.castShadow = true; return m };
const hide = (m, i) => { const o = new T.Matrix4(); m.getMatrixAt(i, o); hid.push([m, i, o]); m.setMatrixAt(i, zero); m.instanceMatrix.needsUpdate = true };
const built = {};
function build(id0) {
  const id = SLEEVE[id0]?.kit ? 'rack' : id0; // both racks hold the same loose bar
  if (built[id] !== undefined) return built[id]; const s = by[id], g = MV[id]?.g, S0 = SLEEVE[id]; let b = null;
  if (S0) { let host; if (S0.kit) { host = c.kit('bar', 1); host.children.forEach(m => { if (m.geometry === c.GEO.l) m.visible = false }) }
    else { host = S0.g ? g[S0.g] : Object.values(g)[0].parent;
      if (S0.g) host.traverse(m => { if (m.isInstancedMesh && (m.geometry === c.GEO.l || m.geometry === c.GEO.o)) for (let i = 0; i < m.count; i++) hide(m, i) });
      else { const inv = MV[id].frame.clone().invert(), a = new T.Matrix4(), p = V(); c.F[s.f].children.forEach(m => { if (!m.isInstancedMesh || m.geometry !== c.GEO.l && m.geometry !== c.GEO.o) return; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, a); p.setFromMatrixPosition(a).applyMatrix4(inv); if (Math.abs(p.y - S0.y) < .06 && Math.abs(p.z - S0.z) < .06 && Math.abs(p.x) < .85) hide(m, i) } }) } }
    const grp = new T.Group(); host.add(grp); b = { ...S0, cx: S0.cx || 0, host, grp, kind: 'plate' } }
  else if (g?.plates) { let ball = null; const M = new T.Matrix4(); g.plates.traverse(m => { if (m.isInstancedMesh && m.geometry === c.GEO.s) { m.getMatrixAt(0, M); ball = V().setFromMatrixPosition(M) } }); if (ball) { g.plates.children.forEach(m => m.visible = false); const up = new T.Group(), down = new T.Group(); g.plates.add(up); g.plates.parent.add(down); const x = ball.x - .2; b = { kind: 'pin', x, z: ball.z, up, down, sg: x > .1 ? -1 : 1 } } }
  return built[id] = b }
const fill = (b, kg) => { b.grp.clear(); perSide(kg, b.bar).forEach((w, i) => { for (const s of [1, -1]) { const m = disc(w); m.position.set(b.cx + s * (b.o + i * .056), b.y, b.z); m.userData = { s, i }; b.grp.add(m) } }) };
const PIN = [11, 9, 7, 5];
function set(id, load, kg) { // puts the chosen weight on, straight away
  const b = build(id); if (!b) return props(load);
  if (b.kind === 'plate') fill(b, kg);
  else { b.up.clear(); b.down.clear(); const n = PIN[load], box = c.box; for (let i = 5; i < 13; i++) for (const s of [1, -1]) { const m = new T.Mesh(box, slat); m.scale.set(.012, .046, .16); m.position.set(b.x + s * .19, .2 + i * .056, b.z); (i >= n ? b.up : b.down).add(m) } const p = new T.Mesh(c.GEO.s, pinM); p.scale.setScalar(.044); p.position.set(b.x + b.sg * .205, .2 + n * .056, b.z); b.up.add(p); b.pin = p }
  props(load) }
// loose weights he holds: heavier ones are bigger
function props(load) { const f = [.78, 1, 1.22, 1.45][load]; for (const t of ['db', 'fixed', 'ez', 'trap', 'kb']) for (const i of t === 'db' ? [1, 2] : [1]) { const g = c.kit(t, i); g.children.forEach((m, j) => { m.userData.s0 ??= m.scale.clone(); const o = m.userData.s0; if (t === 'kb') m.scale.copy(o).multiplyScalar(mix(1, f, .7)); else if (m.geometry === c.GEO.l || t !== 'trap' && j > 0 && Math.abs(m.position.x) > .1) m.scale.set(o.x * f, o.y * (t === 'db' ? mix(1, f, .5) : 1), o.z * f) }) } }
const has = id => !!build(id);
// the loading cutscene: returns how to pose him and where the camera goes, for k from 0 to 1
function scene(id, h, from, to, kgs) {
  let b = build(id); const s = by[id]; if (!b) return null; const M = c.frameOf(s), W = p => V(...p).applyMatrix4(M);
  if (b.kind === 'pin') { if (Math.abs(b.x) < .1) return null; const sg = b.sg, e = c.demo().e, g = MV[id].g, y0 = .2 + PIN[from] * .056, y1 = .2 + PIN[to] * .056, x = b.x + sg * .215; let moved = 0;
    return { dur: 1.7, M, pose(q) { const o = e.f(0, 0, g), y = mix(y0, y1, ss(.35, .7, q)), out = .06 * ss(.18, .3, q) * (1 - ss(.72, .85, q)), hand = [x + sg * (.05 + out), y, b.z]; const i = (o.yaw || 0) > 1 ? (x < o.p[0] ? 0 : 1) : x < o.p[0] ? 1 : 0; o.h = o.h ? [...o.h] : [[o.p[0] + .2, .9, .3], [o.p[0] - .2, .9, .3]]; o.h[i] = hand; o.nod = .25; delete o.props; if (b.pin) { b.pin.position.y = y; b.pin.position.x = x + sg * (out - .01) } if (q > .8 && !moved) { moved = 1; set(id, to, kgs[to]); return Object.assign(o, { hit: 1 }) } return o }, eye: W([x + sg * .5, 1.62, b.z + 1.5]), at: W([x + sg * .2, .82, b.z]), fov: 56 } }
  let tidy = () => {}; if (b.kit) { const [n, cx, y, z] = SLEEVE[id].rest, g = MV[id].g[n]; g.visible = true; g.position.set(0, 0, 0); g.updateMatrix(); const grp = new T.Group(); g.parent.add(grp); c.kit('bar', 1).visible = false; b = { ...b, cx, y, z, grp }; tidy = () => g.parent.remove(grp) }
  const A = perSide(kgs[from], b.bar), B = perSide(kgs[to], b.bar), more = B.length > A.length || (B.length === A.length && kgs[to] > kgs[from]), list = more ? B : A, i = Math.max(0, list.length - 1), sd = side(id, b, M), off = b.o + i * .056, feet = off + .66;
  fill(b, more ? kgs[to] : kgs[from]); const mv = b.grp.children.filter(m => m.userData.i === i); let hit = 0;
  const base = new T.Matrix4().makeRotationY(-sd * PI / 2).setPosition(b.cx + sd * feet, 0, b.z), F = M.clone().multiply(base), low = clamp((b.y - .4) / .6);
  return { dur: 1.8, M: F, pose(q) { const t = more ? ss(.15, .6, q) : 1 - ss(.35, .8, q), d = .36 * (1 - t), free = more ? ss(.68, .85, q) : 0, touch = more ? 1 : ss(.05, .3, q); mv.forEach(m => m.position.x = b.cx + m.userData.s * (off + d)); const z = feet - off - d + .02; let o = { p: [0, mix(.66, .93, low), -.08], lean: mix(.5, .14, low), nod: .2, h: [1, -1].map(s => [s * mix(.33, .2, touch) , mix(b.y, b.y + .02, touch), z - .16 * free - .12 * (1 - touch)]), ax: 'y', ep: [.8, -.5, -.5], f: [[.14, .09, .06], [-.14, .09, -.2]], kp: [.25, 0, 1] }; if (!hit && (more ? q > .6 : q > .35)) { hit = 1; o.hit = 1 } return o }, end() { tidy(); set(id, to, kgs[to]) }, eye: W(b.kit ? [b.cx + sd * .35, b.y + .5, b.z + (id === 'rack' ? 2.3 : 1.9)] : [b.cx + sd * (off + .95), b.y + .62, b.z + 1.45]), at: W([b.cx + sd * (off + .18), b.y + .12, b.z]), fov: 48 } }
// which end of the bar has room to stand
function side(id, b, M) { const ok = s => { const p = V(b.cx + s * (b.o + .75), 0, b.z).applyMatrix4(M); return c.cell(p.x, -p.z, by[id].f) }; return ok(1) >= ok(-1) ? 1 : -1 }
const spot = id => { const b = built[id]; if (!b) return null; const m = b.kind === 'plate' ? b.grp.children.find(m => m.userData.s > 0) : b.pin; return m ? m.getWorldPosition(V()) : null };
function restore() { hid.forEach(([m, i, o]) => { m.setMatrixAt(i, o); m.instanceMatrix.needsUpdate = true }); hid.length = 0; for (const id in built) { const b = built[id]; if (!b) { delete built[id]; continue } if (b.kind === 'plate') { b.host.remove(b.grp); if (b.kit) b.host.children.forEach(m => m.visible = true) } else { b.up.removeFromParent(); b.down.removeFromParent(); MV[id].g.plates.children.forEach(m => m.visible = true) } delete built[id] } props(1) }
return { set, scene, has, spot, restore, perSide } };
