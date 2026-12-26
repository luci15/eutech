// V12 long block. The source model has headers, plenum, gearbox and suspension but no block, so it is modelled here.
import { mergeGeometries } from './vendor/BufferGeometryUtils.js?v=2';
export function buildEngine(T, mat) {
  const g = new T.Group(), Y = .29, TILT = .567, N = 6, X0 = -.665, P = .087, L = P * N + .035, CX = X0 - P * 2.5;
  const add = (geo, m, x = 0, y = 0, z = 0, to = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); to.add(o); return o; };
  const round = (w, h, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  // rounded block: footprint in x/z, height in y
  const slab = (lx, lz, h, r = .012, bev = .006) => new T.ExtrudeGeometry(round(lx - bev * 2, lz - bev * 2, r), { depth: h - bev * 2, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 8 }).rotateX(-Math.PI / 2).translate(0, bev, 0);
  const pipe = (pts, r, m, seg = 40, to = g) => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'centripetal'), seg, r, 14), m, 0, 0, 0, to);
  const bolt = new T.CylinderGeometry(.0042, .0042, .005, 6), washer = new T.CylinderGeometry(.0062, .0062, .0016, 18);

  add(slab(L, .25, .2, .03, .014), mat.cast, CX, .13, 0);
  add(slab(L + .02, .3, .03, .02, .008), mat.cast, CX, .23, 0);
  for (const s of [-1, 1]) {
    const bank = new T.Group(); bank.position.set(CX, Y, 0); bank.rotation.x = s * TILT; g.add(bank);
    add(slab(L, .135, .16, .012, .006), mat.cast, 0, .03, 0, bank);
    for (let i = 0; i <= N; i++) add(slab(.006, .147, .13, .002, .0015), mat.cast, -L / 2 + .012 + i * (L - .024) / N, .045, 0, bank);
    add(slab(L + .008, .158, .075, .014, .007), mat.alloy, 0, .188, 0, bank);           // head
    add(slab(L + .014, .17, .012, .016, .004), mat.alloy, 0, .262, 0, bank);             // cover flange
    for (const c of [-1, 1]) {                                                            // twin cam tunnels
      const t = add(new T.CapsuleGeometry(.036, L - .085, 10, 28).rotateZ(Math.PI / 2), mat.cover, 0, .274, c * .043, bank); t.scale.y = .92;
      for (let i = 0; i < 13; i++) add(new T.TorusGeometry(.0362, .0016, 8, 22, Math.PI).rotateY(Math.PI / 2), mat.cover, -L / 2 + .07 + i * (L - .14) / 12, .274, c * .043, bank).scale.y = .94;
      add(new T.CylinderGeometry(.026, .026, .012, 32).rotateZ(Math.PI / 2), mat.alloy, L / 2 + .002, .274, c * .043, bank);
    }
    add(slab(L - .03, .05, .034, .008, .004), mat.cover, 0, .272, 0, bank);              // spark plug valley
    for (let i = 0; i < N; i++) {
      const x = L / 2 - .06 - i * P;
      add(slab(.034, .036, .02, .006, .003), mat.black, x, .304, 0, bank);               // coil pack
      add(new T.CylinderGeometry(.011, .013, .012, 24), mat.black, x, .328, 0, bank);
      add(slab(.012, .018, .012, .003, .0015), mat.accent, x - .022, .306, 0, bank);     // connector
      add(bolt, mat.bolt, x + .021, .3105, .012, bank);
    }
    for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const x = -L / 2 + .018 + i * (L - .036) / 8; add(washer, mat.bolt, x, .2745, e * .0795, bank); add(bolt, mat.bolt, x, .278, e * .0795, bank); }
    pipe([[L / 2 - .02, .318, .026], [L / 2 - .12, .322, .023], [0, .32, .027], [-L / 2 + .12, .322, .023], [-L / 2 - .01, .31, .03], [-L / 2 - .05, .25, .03]], .0055, mat.loom, 70, bank);
    // inlet runners and fuel rail in the valley
    const zi = s * .052;
    for (let i = 0; i < N; i++) {
      const x = X0 - i * P + .01;
      pipe([[x, .665, zi * .55], [x, .63, zi * .9], [x, .575, s * .072], [x, .525, s * .098]], .0195, mat.alloy, 22);
      add(new T.TorusGeometry(.0205, .0028, 10, 30).rotateX(Math.PI / 2), mat.bolt, x, .628, zi * .9);
      const j = add(new T.CylinderGeometry(.0055, .0045, .034, 16), mat.accent, x - .024, .583, s * .098); j.rotation.x = s * .5;
    }
    const rail = add(new T.CylinderGeometry(.0085, .0085, L - .06, 20).rotateZ(Math.PI / 2), mat.bolt, CX, .603, s * .106); rail.name = 'rail';
    for (const e of [-1, 1]) { add(new T.CylinderGeometry(.011, .011, .014, 6).rotateZ(Math.PI / 2), mat.accent, CX + e * (L / 2 - .024), .603, s * .106); }
    // primaries sweeping back to the headers
    for (let i = 0; i < N; i++) {
      const x = X0 - i * P + .008, k = i < 3 ? 0 : 1, zo = s * (.262 + (i % 3) * .004), end = -1.235, yy = .33 - k * .055 - (i % 3) * .012;
      pipe([[x, .455, s * .215], [x - .006, .442, s * .243], [x - .028, .41 - (i % 3) * .01, zo], [x - .09, yy + .02, zo + s * .004], [Math.min(x - .16, end + .12), yy, s * .235], [end, .33 - k * .05, s * .2]], .0168, mat.exhaust, 46);
      add(slab(.046, .05, .008, .01, .002), mat.exhaust, x, .452, s * .212).rotation.x = s * (TILT + Math.PI / 2);
    }
  }
  // front cover with cam drives
  add(slab(.02, .3, .3, .01, .006), mat.cast, CX + L / 2 + .008, .16, 0);
  // one mesh per material keeps draw calls low
  g.updateMatrixWorld(true);
  const by = new Map(), out = new T.Group();
  g.traverse(o => { if (!o.isMesh) return; const k = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); k.clearGroups(); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(k); });
  for (const [m, l] of by) out.add(new T.Mesh(mergeGeometries(l), m));
  return out;
}
// the same engine as loose pieces, one per material, for the worker (see car3d.js)
export const engineItem = T => ({ id: 'engine', where: 'engine', tag: 'engine', soon: true, build() {
  const mat = new Proxy({}, { get: (t, k) => t[k] ??= new T.MeshBasicMaterial({ name: k }) });
  return buildEngine(T, mat).children.map(o => ({ where: 'engine', tag: 'engine', key: 'engine:' + o.material.name, geo: o.geometry }));
} });
