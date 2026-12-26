// Catalogue parts the source model does not have, modelled here and fixed to measured points on the car.
// Metres, nose at +x, y up, driver at +z. Returns groups for the body and the two doors.
// Tags starting with "x:" sit under the bodywork, so they are only drawn in their own see-through view.
import { mergeGeometries } from './vendor/BufferGeometryUtils.js?v=2';
import { label } from './cabin.js?v=32';
// Those are returned in `later`, not built: see car3d.js and parts-worker.js.
export function buildExtras(T, carbon, onlyLater = false) {
  const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z);
  const std = (color, metalness, roughness, o = {}) => new T.MeshStandardMaterial({ color, metalness, roughness, ...o });
  const M = {
    carbon, black: std(0x0e0e10, .1, .6), rubber: std(0x131315, 0, .82), gloss: std(0x08080a, .2, .16), satin: std(0x2a2c30, .7, .38),
    alloy: std(0x9a9da3, 1, .32), cast: std(0x5d6066, .85, .5), steel: std(0xc6c9ce, 1, .2), red: std(0xa00a10, .25, .42), leather: std(0xa50a10, 0, .55), brass: std(0xb98a45, 1, .3),
    bottle: new T.MeshPhysicalMaterial({ color: 0xd9dcd6, roughness: .35, transparent: true, opacity: .55, depthWrite: false }), coolant: std(0xd0246a, 0, .25, { emissive: 0x4a0420 }), paper: std(0xd8c49a, 0, .85),
    white: new T.MeshBasicMaterial({ color: 0xd4d8df }), redlit: new T.MeshBasicMaterial({ color: 0xff2a22 }), amber: new T.MeshBasicMaterial({ color: 0xffa51e }),
  };
  const lit = [M.white, M.redlit, M.amber];
  M.panel = new T.MeshBasicMaterial({ map: onlyLater ? null : label(T, 'panel') }); lit.push(M.panel);
  M.shell = std(0x55565c, .1, .6, { side: T.DoubleSide });
  M.cup = std(0x1b1c1f, .5, .5, { side: T.DoubleSide });

  // ---------- helpers. A part is drawn into `cur`, then packed into one mesh per material
  let cur;
  // turned (lathe) parts are drawn from both sides
  const both = new Map(), sided = m => { if (m.side === T.DoubleSide) return m; if (!both.has(m)) { const c = m.clone(); c.side = T.DoubleSide; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; both.set(m, c); } return both.get(m); };
  const add = (geo, m, p = [0, 0, 0], r = [0, 0, 0], to = cur) => { if (geo.type === 'LatheGeometry') m = sided(m); const o = new T.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); to.add(o); return o; };
  const sub = (p = [0, 0, 0], r = [0, 0, 0], f) => { const g = new T.Group(), was = cur; g.position.set(...p); g.rotation.set(...r); was.add(g); cur = g; f(g); cur = was; return g; };
  const rr = (w, h, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, PI * 1.5); return s; };
  const ex = (s, d, b = .002, seg = 3, curve = 14) => new T.ExtrudeGeometry(s, { depth: d - b * 2, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: b < .0015 ? 1 : Math.min(seg, 3), curveSegments: curve }).translate(0, 0, -d / 2 + b);
  // block: x by y by z, rounded in the x/y outline
  const block = (x, y, z, r = .008, b = .003) => ex(rr(x, y, r), z, b, 3, r < .0025 ? 2 : r < .006 ? 5 : 10);   // small corners need few steps
  const cyl = (r, h, axis = 'y', r2 = r, n = 40) => { const g = new T.CylinderGeometry(r2, r, h, n); if (axis === 'x') g.rotateZ(-PI / 2); if (axis === 'z') g.rotateX(PI / 2); return g; };
  const ring = (r, t, axis = 'y', n = 48) => { const g = new T.TorusGeometry(r, t, t < .0015 ? 7 : 12, n); if (axis === 'x') g.rotateY(PI / 2); if (axis === 'y') g.rotateX(PI / 2); return g; };
  const pipe = (pts, r, m, seg = 60) => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), seg, r, r < .004 ? 8 : 14), m);
  const rod = (a, b, r, m, n = 18) => { const A = V(...a), B = V(...b), o = add(new T.CylinderGeometry(r, r, A.distanceTo(B), n), m); o.position.copy(A).lerp(B, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); return o; };
  const lathe = (pts, n = 56) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
  const bolt = (p, r = [0, 0, 0], s = .006) => add(new T.CylinderGeometry(s, s, s * 1.1, 6), M.steel, p, r);
  const gear = (r, n, w) => { const s = new T.Shape(), d = r * 2.4 / n; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, q = PI / n; [[-.95, r - d], [-.45, r + d * .8], [.45, r + d * .8], [.95, r - d]].forEach(([k, R], j) => { const x = Math.cos(a + k * q) * R, y = Math.sin(a + k * q) * R; i || j ? s.lineTo(x, y) : s.moveTo(x, y); }); } s.closePath(); s.holes.push(new T.Path().absarc(0, 0, r * .3, 0, PI * 2, true)); return ex(s, w, .0012, 1).rotateY(PI / 2); };
  const out = { body: new T.Group(), doorL: new T.Group(), doorR: new T.Group(), lit, later: [] };
  // materials by name, so a part drawn in the worker finds its own here. '+' marks the two-sided copy
  const nameOf = m => { const k = Object.keys(M).find(k => M[k] === m); if (k) return k; for (const [a, b] of both) if (b === m) return '+' + nameOf(a); };
  out.materialOf = k => k[0] === '+' ? sided(M[k.slice(1)]) : M[k];
  function part(where, tag, f) {
    const soon = /^(vents|switches|cups|handles)$/.test(tag);   // seen once the doors open
    if (soon || tag.startsWith('x:')) { const id = out.later.length; out.later.push({ id, where, tag, soon, build: () => draw(f).map(([m, geo]) => ({ where, tag, key: nameOf(m), geo })) }); return; }
    if (onlyLater) return;
    for (const [m, geo] of draw(f)) { const o = new T.Mesh(geo, m); o.userData.tag = tag; o.layers.set(1); o.renderOrder = m.transparent ? 2 : 0; out[where].add(o); }
  }
  function draw(f) {
    const g = cur = new T.Group(); f(); g.updateMatrixWorld(true);
    const by = new Map();
    g.traverse(o => { if (!o.isMesh) return; const k = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); k.clearGroups(); for (const n of Object.keys(k.attributes)) if (!/^(position|normal|uv)$/.test(n)) k.deleteAttribute(n); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(k); });
    return [...by].map(([m, l]) => [m, mergeGeometries(l)]);
  }

  // ---------- cabin: AC vents. Turbine outlets, two either side of the dash screen and two for the passenger
  const vent = (p, turn, R = .036) => sub(p, [0, -PI / 2 + turn, 0], () => {   // local z points at the seats
    add(lathe([[R * .98, -.075], [R * 1.02, -.01], [R * 1.2, .004], [R * 1.24, .01], [R * 1.16, .0155], [R * 1.02, .013], [R * .97, .004], [R * .94, -.05]]).rotateX(PI / 2), M.carbon);
    add(ring(R * 1.0, .0021, 'z'), M.red, [0, 0, .0135]);
    add(new T.CircleGeometry(R, 40), M.black, [0, 0, -.042]);
    for (let i = 0; i < 12; i++) sub([0, 0, -.006], [0, 0, i * PI / 6], () => add(ex(rr(R * .72, R * .3, .003), .0024, .0008, 2), M.satin, [R * .6, 0, 0], [.72, 0, 0]));
    for (const k of [.56, .8]) add(ring(R * k, .0011, 'z'), M.alloy, [0, 0, .0045]);
    add(lathe([[0, .012], [R * .16, .0115], [R * .25, .007], [R * .27, -.012]]).rotateX(PI / 2), M.gloss); add(ring(R * .2, .0009, 'z', 28), M.red, [0, 0, .0108]);
    add(block(.004, .011, .004, .0015, .001), M.steel, [0, R * 1.12, .015]);
  });
  part('body', 'vents', () => { vent([.65, .752, .064], .12); vent([.65, .74, .53], -.12); vent([.648, .632, -.25], -.05); vent([.69, .632, -.47], -.2); });

  // ---------- cabin: switch panel on the centre stack
  part('body', 'switches', () => {
    rod([.55, .56, .03], [.5, .36, .012], .014, M.satin); rod([.62, .62, .045], [.68, .69, .06], .011, M.satin);
    sub([.53, .545, .032], [0, -PI / 2, 0], () => sub([0, 0, 0], [-.62, 0, 0], () => {   // local x to the driver, y up the panel, z at the seats
      add(block(.142, .2, .022, .016, .004), M.carbon); add(block(.13, .188, .004, .012, .001), M.satin, [0, 0, .011]);
      for (const x of [-.06, .06]) for (const y of [-.088, .088]) add(cyl(.0034, .003, 'z', .0034, 6), M.steel, [x, y, .0135]);
      // start button in a machined collar
      add(cyl(.0215, .012, 'z', .0195), M.alloy, [-.036, .052, .016]); add(cyl(.0168, .012, 'z', .0158), M.red, [-.036, .052, .021]); add(ring(.0186, .0012, 'z'), M.redlit, [-.036, .052, .0224]);
      // rotary dial with grip ribs
      add(cyl(.0205, .006, 'z'), M.satin, [.034, .052, .015]); add(cyl(.0155, .018, 'z', .014), M.gloss, [.034, .052, .024]);
      for (let i = 0; i < 20; i++) { const a = i * PI / 10; add(block(.0016, .0016, .016, .0006, .0004), M.satin, [.034 + Math.cos(a) * .0154, .052 + Math.sin(a) * .0154, .0235]); }
      add(block(.0022, .011, .002, .0008, .0005), M.white, [.034, .0585, .0335]);
      for (let i = 0; i < 9; i++) { const a = -PI * .75 + i * PI * 1.5 / 8 + PI / 2; add(new T.CircleGeometry(.0011, 10), i > 5 ? M.redlit : M.white, [.034 + Math.cos(a) * .0245, .052 + Math.sin(a) * .0245, .0134]); }
      // guarded toggles
      for (let i = 0; i < 4; i++) {
        const x = -.045 + i * .03; add(cyl(.0062, .004, 'z', .0062, 6), M.alloy, [x, .004, .0145]); add(cyl(.0024, .02, 'z', .0034, 16), M.steel, [x, .004 + (i % 2 ? .003 : -.003), .0235], [i % 2 ? -.35 : .35, 0, 0]);
        add(new T.CircleGeometry(.0017, 12), i % 2 ? M.amber : M.white, [x, .0195, .0134]);
      }
      for (let i = 0; i < 5; i++) { const x = -.06 + i * .03; pipe([[x, -.011, .012], [x, -.009, .027], [x, .004, .033], [x, .017, .027], [x, .019, .012]], .0016, M.alloy, 26); }
      // lit push buttons
      const face = M.panel;
      for (let i = 0; i < 6; i++) {
        const x = -.041 + i % 3 * .041, y = -.041 - (i > 2) * .029; add(block(.037, .025, .01, .004, .0015), M.gloss, [x, y, .016]);
        const g = new T.PlaneGeometry(.033, .0205), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (i % 3 + u.getX(k)) / 3, (i > 2 ? 0 : .5) + u.getY(k) / 2); add(g, face, [x, y, .0213]);
      }
    }));
  });

  // ---------- cabin: cup holders and roller trim on the tunnel
  part('body', 'cups', () => sub([.165, .462, 0], [0, 0, -.12], () => {
    const top = rr(.35, .128, .03); for (const x of [-.115, -.022]) top.holes.push(new T.Path().absarc(x, 0, .0385, 0, PI * 2, true)); const slot = new T.Path(); slot.moveTo(.036, -.042); slot.lineTo(.036, .042); slot.lineTo(.15, .042); slot.lineTo(.15, -.042); slot.closePath(); top.holes.push(slot);
    add(ex(top, .01, .002).rotateX(-PI / 2), M.carbon, [0, .032, 0]);
    add(ex((() => { const s = rr(.342, .12, .028); s.holes.push(rr(.334, .112, .026)); return s; })(), .07, .001, 1).rotateX(-PI / 2), M.black);
    for (const x of [-.115, -.022]) {
      add(lathe([[0, -.024], [.031, -.024], [.0345, -.02], [.0375, .033], [.0385, .0375], [.0415, .0395], [.0435, .0375]]), M.cup, [x, 0, 0]);
      add(ring(.0412, .0016), M.red, [x, .0395, 0]); add(cyl(.0305, .002), M.rubber, [x, -.0225, 0]); for (const r of [.01, .019, .027]) add(ring(r, .0009), M.black, [x, -.021, 0]);
      for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + .5; add(block(.01, .024, .009, .003, .0015), M.rubber, [x + Math.cos(a) * .0335, .008, Math.sin(a) * .0335], [0, -a, 0]); }
    }
    for (let i = 0; i < 12; i++) add(cyl(.0052, .083, 'z', .0052, 14).scale(1, .62, 1), i % 2 ? M.gloss : M.satin, [.0405 + i * .0094, .0315, 0]);   // roller slats
    add(block(.012, .008, .05, .003, .0015), M.alloy, [.045, .0385, 0]); for (const z of [-.0445, .0445]) add(block(.118, .004, .004, .001, .0008), M.alloy, [.093, .0375, z]);
  }));

  // ---------- doors: release handle, lock and switches on the inner panel; window lifter inside the door
  for (const [door, s] of [['doorL', -1], ['doorR', 1]]) {
    const inward = f => sub([0, 0, 0], [0, 0, 0], g => { f(); if (s > 0) { g.traverse(o => { if (o.isMesh) o.geometry = o.geometry.clone(); }); g.scale.z = -1; } });
    const flip = f => inward(f);   // drawn for the -z door, mirrored for the other
    part(door, 'handles', () => flip(() => {
      sub([.185, .567, -.692], [-.1, 0, 0], () => {   // local z points into the cabin
        add(block(.2, .068, .014, .03, .004), M.carbon); add(block(.128, .046, .004, .02, .0015), M.black, [-.022, 0, .0075]);
        pipe([[-.078, 0, .006], [-.07, .001, .024], [-.03, .002, .031], [.012, .002, .029], [.03, 0, .018]], .0062, M.steel, 50); add(cyl(.0095, .016, 'z'), M.alloy, [.03, 0, .012]); add(cyl(.0055, .004, 'z', .0055, 6), M.steel, [.03, 0, .021]);
        add(ring(.0135, .0016, 'z'), M.red, [.072, 0, .0085]); add(cyl(.0118, .01, 'z', .0105), M.gloss, [.072, 0, .011]); add(block(.004, .015, .008, .0015, .001), M.steel, [.072, 0, .018]);
        for (const x of [-.09, .09]) add(cyl(.0032, .003, 'z', .0032, 6), M.steel, [x, 0, .0082]);
      });
      sub([.475, .575, -.668], [-.12, -.06, 0], () => { add(block(.1, .05, .012, .014, .003), M.carbon); for (const x of [-.024, .024]) { add(block(.038, .03, .01, .006, .002), M.gloss, [x, 0, .008], [x > 0 ? .1 : -.06, 0, 0]); add(block(.012, .002, .001, .0008, .0003), M.white, [x, .008, .0137]); } });
      // latch and striker on the rear edge of the door
      sub([-.235, .6, -.775], [0, .5, 0], () => { add(block(.06, .1, .03, .01, .003), M.cast); add(block(.012, .05, .012, .004, .002), M.steel, [-.008, 0, .018]); for (const y of [-.038, .038]) add(cyl(.0045, .004, 'z', .0045, 6), M.steel, [.012, y, .017]); });
    }));
    part(door, 'x:lift', () => flip(() => {
      const Z = -.772, rail = x => { add(block(.026, .4, .006, .004, .0015), M.alloy, [x, .6, Z]); for (const d of [-.0125, .0125]) add(block(.003, .4, .013, .001, .0008), M.alloy, [x + d, .6, Z + .006]); for (const y of [.425, .5, .7, .775]) add(cyl(.005, .005, 'z', .005, 6), M.steel, [x, y, Z + .006]); };
      rail(.08); rail(.43);
      for (const [x, y] of [[.08, .795], [.08, .405], [.43, .795], [.43, .405]]) { add(cyl(.021, .009, 'z'), M.black, [x, y, Z + .012]); add(ring(.0195, .0022, 'z'), M.satin, [x, y, Z + .012]); add(cyl(.006, .014, 'z', .006, 6), M.steel, [x, y, Z + .014]); }
      const c = (...p) => pipe(p, .0024, M.steel, 70), q = Z + .013;   // steel cables crossing between the rails
      c([.101, .795, q], [.101, .6, q], [.101, .405, q]); c([.409, .795, q], [.409, .6, q], [.409, .405, q]); c([.08, .816, q], [.18, .74, q], [.33, .5, q], [.43, .384, q]); c([.43, .816, q], [.34, .74, q + .008], [.24, .56, q + .008], [.215, .49, q]); c([.08, .384, q], [.13, .4, q], [.2, .45, q]);
      for (const x of [.08, .43]) { add(block(.075, .05, .016, .008, .003), M.red, [x, .69, Z + .02]); add(block(.05, .035, .02, .006, .003), M.black, [x, .725, Z + .022]); for (const d of [-.024, .024]) add(cyl(.006, .006, 'z', .006, 6), M.steel, [x + d, .688, Z + .031]); }
      // motor and gearbox
      add(cyl(.045, .03, 'z', .042), M.cast, [.225, .47, Z + .018]); for (let i = 0; i < 6; i++) { const a = i * PI / 3; add(cyl(.0042, .005, 'z', .0042, 6), M.steel, [.225 + Math.cos(a) * .036, .47 + Math.sin(a) * .036, Z + .034]); } add(cyl(.02, .012, 'z', .018), M.black, [.225, .47, Z + .036]);
      sub([.29, .452, Z + .02], [0, 0, -.27], () => { add(cyl(.025, .1, 'x'), M.alloy, [.03, 0, 0]); add(cyl(.0255, .012, 'x'), M.black, [-.012, 0, 0]); add(cyl(.0215, .012, 'x', .015), M.alloy, [.085, 0, 0]); add(block(.03, .026, .03, .005, .002), M.black, [-.03, .02, .006]); });
      pipe([[.265, .49, Z + .03], [.29, .53, Z + .04], [.36, .56, Z + .03], [.53, .56, Z + .02], [.6, .6, Z + .02]], .0045, M.rubber, 50);
      add(new T.BoxGeometry(.44, .055, .004), M.bottle, [.255, .752, Z + .022]); add(block(.46, .012, .012, .003, .002), M.rubber, [.255, .782, Z + .024]);
    }));
  }

  // ---------- under the skin: cooling pack in the nose
  const fins = onlyLater ? new T.Texture() : label(T, 'fins');
  fins.wrapS = fins.wrapT = T.RepeatWrapping; const core = M.core = std(0xffffff, .55, .45, { map: fins });
  const coreBox = (h, w, d) => { const g = new T.BoxGeometry(d, h, w), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w * 7, u.getY(i) * h * 7); return g; };
  const fan = (p, R, n = 9) => sub(p, [0, 0, 0], () => {
    add(lathe([[R, -.016], [R * 1.05, -.016], [R * 1.05, .016], [R, .016], [R, -.016]]).rotateZ(-PI / 2), M.black); add(cyl(R * .3, .03, 'x', R * .27), M.black); add(cyl(R * .17, .006, 'x'), M.satin, [.017, 0, 0]);
    for (let i = 0; i < n; i++) sub([0, 0, 0], [i * PI * 2 / n, 0, 0], () => { const s = new T.Shape(); s.moveTo(-.014, R * .26); s.quadraticCurveTo(-.03, R * .7, -.034, R * .95); s.quadraticCurveTo(.004, R * 1.0, .03, R * .93); s.quadraticCurveTo(.02, R * .6, .014, R * .26); add(ex(s, .003, .0008, 1), M.satin, [0, 0, 0], [0, 1.0, 0]); });
    for (let i = 0; i < 4; i++) rod([-.018, Math.cos(i * PI / 2 + .4) * R * .2, Math.sin(i * PI / 2 + .4) * R * .2], [-.018, Math.cos(i * PI / 2 + .4) * R * 1.03, Math.sin(i * PI / 2 + .4) * R * 1.03], .004, M.black);
  });
  part('body', 'x:cool', () => {
    sub([1.74, .42, 0], [0, 0, .32], () => {
      add(coreBox(.32, .74, .045), core); for (const z of [-.395, .395]) { add(block(.07, .35, .06, .016, .006), M.black, [0, 0, z]); for (let y = -.15; y < .16; y += .03) add(block(.074, .006, .064, .002, .001), M.satin, [0, y, z]); } for (const y of [-.17, .17]) add(block(.055, .016, .76, .004, .002), M.alloy, [0, y, 0]);
      const plate = rr(.72, .315, .02); for (const z of [-.18, .18]) plate.holes.push(new T.Path().absarc(z, 0, .143, 0, PI * 2, true)); add(ex(plate, .008, .002).rotateY(PI / 2), M.black, [.036, 0, 0]); fan([.05, 0, -.18], .138); fan([.05, 0, .18], .138);
    });
    // expansion tank
    sub([1.36, .57, .3], [0, 0, 0], () => { add(block(.15, .12, .13, .035, .014), M.bottle); add(block(.136, .06, .116, .02, .01), M.coolant, [0, -.025, 0]); add(cyl(.028, .02), M.bottle, [.02, .068, 0]); add(cyl(.033, .024, 'y', .031), M.red, [.02, .088, 0]); for (let i = 0; i < 12; i++) { const a = i * PI / 6; add(block(.005, .022, .005, .001, .0008), M.red, [.02 + Math.cos(a) * .033, .088, Math.sin(a) * .033]); } });
    // water pump with pulley and thermostat elbow
    sub([1.42, .36, -.27], [0, -.35, 0], () => { add(lathe([[0, -.03], [.062, -.03], [.07, -.02], [.07, .012], [.055, .028], [0, .028]]).rotateZ(-PI / 2), M.cast); add(cyl(.05, .024, 'x'), M.alloy, [.055, 0, 0]); for (const x of [.046, .055, .064]) add(ring(.05, .0028, 'x'), M.black, [x, 0, 0]); add(cyl(.014, .03, 'x'), M.steel, [.066, 0, 0]); for (let i = 0; i < 5; i++) { const a = i * PI * .4; add(cyl(.006, .01, 'x', .006, 6), M.steel, [.03, Math.cos(a) * .056, Math.sin(a) * .056]); } pipe([[-.01, .05, 0], [-.01, .1, 0], [-.04, .13, 0], [-.09, .135, 0]], .021, M.alloy); add(ring(.024, .004, 'x'), M.steel, [-.085, .135, 0]); });
    // oil cooler
    sub([1.3, .56, -.24], [0, -.3, 0], () => { for (let i = 0; i < 9; i++) add(block(.05, .008, .2, .003, .002), i % 2 ? M.satin : M.alloy, [0, i * .012 - .048, 0]); for (const z of [-.08, .08]) { add(cyl(.013, .03), M.red, [0, .068, z]); add(cyl(.016, .012, 'y', .016, 6), M.steel, [0, .06, z]); } });
    pipe([[1.7, .56, -.395], [1.6, .6, -.4], [1.48, .56, -.36], [1.4, .49, -.27]], .02, M.rubber); pipe([[1.78, .27, .395], [1.68, .22, .37], [1.55, .24, .1], [1.45, .3, -.22]], .02, M.rubber); pipe([[1.36, .5, .3], [1.36, .4, .28], [1.4, .3, .1], [1.42, .33, -.2]], .013, M.rubber); pipe([[1.68, .57, .37], [1.58, .64, .37], [1.46, .63, .33]], .008, M.rubber); pipe([[1.3, .63, -.16], [1.3, .7, -.1], [1.24, .68, .02], [1.12, .5, .06], [.95, .28, .1], [.7, .2, .12]], .009, M.red); pipe([[1.3, .63, -.32], [1.26, .7, -.36], [1.13, .55, -.36], [.98, .3, -.34], [.7, .2, -.32]], .009, M.red);
    for (const p of [[1.665, .575, -.4], [1.43, .53, -.3]]) add(ring(.0215, .003, 'x'), M.steel, p, [0, 0, .5]);
  });

  // ---------- air conditioning: condenser, compressor, blower and the lines between them
  part('body', 'x:ac', () => {
    sub([1.78, .42, 0], [0, 0, .32], () => { add(coreBox(.3, .72, .022), core); for (const z of [-.372, .372]) add(cyl(.017, .33), M.alloy, [0, 0, z]); for (const y of [-.158, .158]) add(block(.03, .012, .74, .003, .002), M.alloy, [0, y, 0]); add(cyl(.027, .27), M.satin, [.0, 0, .43]); for (const y of [-.09, .09]) add(block(.02, .02, .06, .004, .002), M.alloy, [0, y, .4]); });
    sub([1.36, .36, -.24], [0, -.5, 0], () => {   // compressor, clutch pulley facing forward
      add(cyl(.066, .17, 'x', .066), M.alloy); add(cyl(.072, .02, 'x'), M.cast, [.075, 0, 0]); add(cyl(.072, .02, 'x'), M.cast, [-.03, 0, 0]); add(lathe([[0, -.115], [.045, -.11], [.063, -.085]]).rotateZ(-PI / 2), M.cast); for (let i = 0; i < 8; i++) { const a = i * PI / 4; rod([-.09, Math.cos(a) * .066, Math.sin(a) * .066], [.08, Math.cos(a) * .066, Math.sin(a) * .066], .0045, M.steel); }
      add(cyl(.072, .034, 'x'), M.black, [.112, 0, 0]); for (let i = 0; i < 5; i++) add(ring(.072, .0026, 'x'), M.satin, [.1 + i * .006, 0, 0]); add(cyl(.05, .008, 'x'), M.steel, [.132, 0, 0]); add(cyl(.018, .014, 'x', .018, 6), M.red, [.138, 0, 0]); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; add(cyl(.006, .008, 'x'), M.satin, [.138, Math.cos(a) * .035, Math.sin(a) * .035]); }
      add(block(.07, .04, .05, .008, .004), M.cast, [-.02, .082, 0]); for (const x of [-.036, -.002]) add(cyl(.012, .03), M.brass, [x, .11, 0]); });
    sub([1.27, .5, .22], [0, -.35, 0], () => {   // blower: scroll housing, squirrel cage and outlet
      const s = new T.Shape(); for (let i = 0; i <= 60; i++) { const a = i / 60 * PI * 1.75, r = .1 + .045 * i / 60; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.lineTo(.19, -.12); s.lineTo(.19, -.02); s.lineTo(.1, 0); const h = new T.Path().absarc(0, 0, .076, 0, PI * 2, true); s.holes.push(h);
      add(ex(s, .1, .006).rotateY(PI / 2), M.black); add(new T.CircleGeometry(.076, 40).rotateY(PI / 2), M.gloss, [-.035, 0, 0]); add(ring(.079, .005, 'x'), M.satin, [.052, 0, 0]);
      for (let i = 0; i < 34; i++) { const a = i / 34 * PI * 2; add(block(.075, .0024, .012, .0008, .0006), M.alloy, [.008, Math.cos(a) * .066, Math.sin(a) * .066], [-a + .7, 0, 0]); } for (const x of [-.028, .046]) add(ring(.067, .0028, 'x'), M.alloy, [x, 0, 0]); add(lathe([[0, .03], [.02, .028], [.03, .01], [.032, -.03]]).rotateZ(-PI / 2), M.red); });
    pipe([[1.36, .48, -.23], [1.42, .56, -.26], [1.58, .58, -.34], [1.7, .56, -.372]], .009, M.alloy); pipe([[1.82, .28, .372], [1.7, .22, .4], [1.5, .26, .38], [1.35, .36, .3], [1.27, .42, .28]], .007, M.alloy); pipe([[1.25, .62, .18], [1.27, .68, .05], [1.32, .6, -.12], [1.34, .49, -.22]], .013, M.rubber); for (const p of [[1.5, .572, -.3], [1.6, .234, .4]]) { add(cyl(.013, .018, 'x', .013, 6), M.brass, p, [0, .3, 0]); }
  });

  // ---------- fuel, air and filters above the engine's left bank
  part('body', 'x:fuel', () => {
    sub([-.62, .8, -.36], [0, 0, 0], () => { add(cyl(.082, .016), M.red, [0, .085, 0]); add(cyl(.082, .016), M.red, [0, -.085, 0]); for (let i = 0; i < 56; i++) { const a = i / 56 * PI * 2; add(new T.BoxGeometry(.016, .155, .0026), M.paper, [Math.cos(a) * .069, 0, Math.sin(a) * .069], [0, -a + .35, 0]); } add(cyl(.061, .155), M.satin); for (const y of [-.05, 0, .05]) add(ring(.0785, .0014), M.alloy, [0, y, 0]); add(cyl(.02, .012, 'y', .018, 6), M.steel, [0, .098, 0]); });   // air filter element
    sub([-.86, .77, -.4], [0, 0, 0], () => { add(cyl(.043, .13), M.alloy); add(lathe([[.043, 0], [.036, .014], [0, .02]]), M.alloy, [0, .065, 0]); add(lathe([[.043, 0], [.036, -.014], [0, -.02]]), M.alloy, [0, -.065, 0]); add(cyl(.0436, .05), M.white, [0, .005, 0]); add(cyl(.0439, .012), M.red, [0, .034, 0]); add(cyl(.009, .05), M.brass, [0, .1, 0]); add(cyl(.009, .05), M.brass, [0, -.1, 0]); add(ring(.045, .004), M.black, [0, -.045, 0]); });   // inline fuel filter
    sub([-1.06, .74, -.38], [0, 0, 0], () => { add(cyl(.052, .11), M.black); add(lathe([[.052, 0], [.048, .012], [.03, .018], [0, .018]]), M.black, [0, .055, 0]); for (let i = 0; i < 18; i++) { const a = i * PI / 9; add(block(.005, .03, .005, .0015, .001), M.black, [Math.cos(a) * .052, .045, Math.sin(a) * .052]); } add(cyl(.054, .012), M.alloy, [0, -.056, 0]); add(cyl(.0523, .03), M.red, [0, -.008, 0]); });   // spin-on oil filter
    sub([-.84, .8, -.13], [0, 0, 0], () => { add(cyl(.034, .16, 'x'), M.alloy); add(cyl(.036, .02, 'x'), M.red, [-.075, 0, 0]); add(cyl(.036, .02, 'x'), M.red, [.075, 0, 0]); add(cyl(.013, .03, 'x', .013, 6), M.steel, [.1, 0, 0]); add(cyl(.013, .03, 'x', .013, 6), M.steel, [-.1, 0, 0]); add(block(.022, .02, .03, .004, .002), M.black, [-.04, .036, 0]); for (const x of [-.045, .045]) add(ring(.0365, .003, 'x'), M.black, [x, 0, 0]); });   // fuel pump
    add(block(.6, .026, .012, .006, .002), M.satin, [-.84, .71, -.315]); for (const x of [-.62, -.86, -1.06]) { add(block(.03, .05, .05, .006, .003), M.satin, [x, .71, -.335]); bolt([x + .05, .71, -.324], [PI / 2, 0, 0], .005); } for (const x of [-.6, -1.08]) rod([x, .71, -.315], [x, .6, -.21], .008, M.satin);
    pipe([[-.95, .8, -.13], [-1.0, .82, -.18], [-.96, .9, -.32], [-.86, .895, -.4]], .0085, M.red); pipe([[-.73, .8, -.13], [-.68, .82, -.12], [-.62, .74, -.1], [-.66, .62, -.1]], .0085, M.red); pipe([[-.86, .64, -.4], [-.84, .6, -.36], [-.76, .6, -.2], [-.72, .605, -.11]], .0085, M.rubber); pipe([[-1.06, .68, -.38], [-1.06, .62, -.34], [-1.0, .55, -.25]], .011, M.rubber);
    for (const p of [[-.955, .802, -.135], [-.725, .802, -.13]]) add(cyl(.0125, .016, 'x', .0125, 6), M.brass, p);
  });

  // ---------- front suspension and steering: coil strut on one side, air strut on the other
  part('body', 'x:susp', () => {
    for (const s of [-1, 1]) {
      const at = (x, y, z) => [x, y, z * s];
      rod(at(1.2, .22, .3), at(1.345, .2, .74), .015, M.satin); rod(at(1.5, .22, .3), at(1.355, .2, .74), .015, M.satin); rod(at(1.25, .215, .46), at(1.45, .215, .46), .01, M.satin); for (const x of [1.2, 1.5]) { add(cyl(.025, .05, 'x'), M.black, at(x, .22, .3)); add(cyl(.015, .056, 'x'), M.steel, at(x, .22, .3)); } add(new T.SphereGeometry(.024, 24, 16), M.steel, at(1.35, .21, .745)); add(cyl(.028, .02), M.black, at(1.35, .196, .745));
      rod(at(1.24, .5, .36), at(1.345, .53, .71), .012, M.satin); rod(at(1.46, .5, .36), at(1.355, .53, .71), .012, M.satin); for (const x of [1.24, 1.46]) add(cyl(.021, .044, 'x'), M.black, at(x, .5, .36)); add(new T.SphereGeometry(.019, 22, 14), M.steel, at(1.35, .53, .72));
      rod(at(1.35, .21, .75), at(1.35, .53, .73), .02, M.cast); add(cyl(.062, .05, 'z'), M.cast, at(1.348, .355, .755)); add(block(.09, .1, .03, .02, .006), M.cast, at(1.348, .4, .75));
      rod(at(1.51, .33, .27), at(1.47, .33, .72), .0095, M.steel); rod(at(1.47, .33, .72), at(1.36, .34, .745), .013, M.cast); add(new T.SphereGeometry(.018, 20, 14), M.brass, at(1.47, .33, .72));   // tie rod
      const A = V(...at(1.35, .235, .6)), B = V(...at(1.35, .73, .43)), L = A.distanceTo(B), g = new T.Group(), was = cur; g.position.copy(A); g.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); was.add(g); cur = g;
      add(cyl(.02, .04, 'x'), M.black, [0, 0, 0]); add(cyl(.026, L * .5), M.alloy, [0, L * .27, 0]); add(cyl(.0105, L * .6), M.steel, [0, L * .68, 0]); add(cyl(.05, .018, 'y', .056), M.cast, [0, L - .012, 0]); add(cyl(.036, .02), M.rubber, [0, L + .006, 0]); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; add(cyl(.005, .03), M.steel, [Math.cos(a) * .04, L + .014, Math.sin(a) * .04]); }
      if (s < 0) { add(cyl(.05, .012), M.red, [0, L * .3, 0]); const h = [], n = 6.5; for (let i = 0; i <= 200; i++) { const a = i / 200 * n * PI * 2; h.push(V(Math.cos(a) * .047, L * .325 + i / 200 * (L * .63), Math.sin(a) * .047)); } add(new T.TubeGeometry(new T.CatmullRomCurve3(h), 260, .0078, 12), M.red); add(cyl(.029, .03), M.red, [0, L * .5, 0]); }
      else { const p = [[.03, L * .36]]; for (let i = 0; i <= 48; i++) { const k = i / 48; p.push([.052 + .011 * Math.abs(Math.sin(k * PI * 3)), L * .38 + k * L * .5]); } p.push([.03, L * .9]); add(lathe(p), M.rubber); for (const k of [.375, .885]) add(ring(.05, .005), M.alloy, [0, L * k, 0]); pipe([[.04, L * .92, 0], [.09, L * .95, 0], [.12, L * .8, .02], [.12, L * .55, .04]], .005, M.black); }
      cur = was;
    }
    // steering rack
    add(cyl(.025, .5, 'z'), M.alloy, [1.51, .33, 0]); for (const z of [-1, 1]) { const p = []; for (let i = 0; i <= 40; i++) p.push([.018 + .009 * Math.abs(Math.sin(i / 40 * PI * 6)) + .004 * i / 40, i / 40 * .1]); add(lathe(p).rotateX(PI / 2 * z), M.rubber, [1.51, .33, z * .245 - 0]); } sub([1.5, .36, .12], [0, 0, .5], () => { add(cyl(.026, .11), M.cast); add(cyl(.012, .1), M.steel, [0, .09, 0]); add(cyl(.02, .02, 'y', .02, 8), M.red, [0, .06, 0]); });
    sub([1.51, .39, -.1], [0, 0, 0], () => { add(cyl(.036, .14, 'z'), M.satin); add(cyl(.0375, .02, 'z'), M.black, [0, 0, .055]); add(block(.05, .03, .06, .006, .003), M.black, [0, .036, -.02]); });
  });

  // ---------- brakes: pads, hub bearing and wheel speed sensor behind the front left wheel
  part('body', 'x:brake', () => {
    sub([1.348, .355, -.878], [0, PI, 0], () => {
      add(cyl(.062, .055, 'z'), M.steel, [0, 0, -.022]); add(ring(.05, .0065, 'z'), M.satin, [0, 0, .012]); add(ring(.03, .005, 'z'), M.brass, [0, 0, .01]); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; add(new T.SphereGeometry(.0068, 16, 12), M.steel, [Math.cos(a) * .04, Math.sin(a) * .04, .009]); } add(cyl(.02, .07, 'z', .02, 24), M.alloy, [0, 0, -.018]); add(cyl(.016, .02, 'z', .016, 6), M.red, [0, 0, .016]);
    });
  });
  part('body', 'x:brake', () => {
    // pads each side of the disc, drawn as the caliper sits: behind the axle
    for (const z of [-.874, -.826]) for (const [k, m, d] of [[.79, M.cast, .006], [.75, M.brass, .009]]) { const s = new T.Shape(), c = PI + .05; s.absarc(0, 0, .213, c - k, c + k); s.absarc(0, 0, .152, c + k, c - k, true); add(ex(s, d, .0015), m, [1.348, .355, z + (m === M.cast ? .005 : -.003) * (z < -.85 ? -1 : 1)]); }
    rod([1.42, .46, -.78], [1.4, .42, -.8], .011, M.black); add(cyl(.013, .03, 'z', .013), M.black, [1.4, .415, -.81]); add(cyl(.0075, .012, 'z'), M.brass, [1.4, .415, -.83]); pipe([[1.42, .465, -.775], [1.46, .54, -.72], [1.46, .62, -.62], [1.4, .66, -.5]], .005, M.rubber); add(block(.03, .022, .02, .004, .002), M.black, [1.46, .6, -.65]);
    pipe([[1.16, .42, -.79], [1.12, .5, -.74], [1.12, .6, -.62], [1.18, .64, -.5]], .0055, M.red); add(cyl(.009, .02, 'x', .009, 6), M.brass, [1.155, .425, -.79]);
  });

  // ---------- gearbox with the case opened over its gears, and the clutch between it and the engine
  part('body', 'x:trans', () => {
    sub([-1.36, .33, 0], [0, 0, 0], () => {   // clutch: flywheel, friction disc, pressure plate
      add(gear(.142, 78, .014), M.satin, [.052, 0, 0]); add(cyl(.12, .012, 'x'), M.brass, [.034, 0, 0]); add(ring(.128, .008, 'x'), M.cast, [.034, 0, 0]);
      add(lathe([[.14, .012], [.146, 0], [.14, -.016], [.105, -.036], [.1, -.03], [.128, -.008], [.13, .012]]).rotateZ(-PI / 2), M.red); for (let i = 0; i < 18; i++) sub([0, 0, 0], [i * PI / 9, 0, 0], () => add(block(.004, .066, .017, .001, .0008), M.steel, [-.03, .066, 0], [0, 0, .12])); add(ring(.032, .008, 'x'), M.steel, [-.04, 0, 0]); for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9; add(cyl(.0065, .008, 'x', .0065, 6), M.steel, [-.012, Math.cos(a) * .134, Math.sin(a) * .134]); }
    });
    const X = -1.72, half = new T.Shape(); half.absarc(0, 0, .148, PI, PI * 2); half.lineTo(.17, 0); half.lineTo(.17, .012); half.lineTo(.135, .012); half.lineTo(.135, 0); half.absarc(0, 0, .135, 0, -PI, true); half.lineTo(-.135, .012); half.lineTo(-.17, .012); half.lineTo(-.17, 0); half.lineTo(-.148, 0);
    add(ex(half, .46, .002, 1).rotateY(PI / 2), M.cast, [X, .33, 0]); for (let i = 0; i < 8; i++) { const r = new T.Shape(); r.absarc(0, 0, .162, PI + .05, PI * 2 - .05); r.absarc(0, 0, .146, PI * 2 - .05, PI + .05, true); add(ex(r, .008, .001, 1).rotateY(PI / 2), M.cast, [X - .2 + i * .057, .33, 0]); } for (const z of [-.155, .155]) for (let i = 0; i < 7; i++) add(cyl(.0062, .009, 'y', .0062, 6), M.steel, [X - .2 + i * .066, .347, z]);
    for (const x of [X - .235, X + .235]) { const e = new T.Shape(); e.absarc(0, 0, .155, 0, PI * 2); e.holes.push(new T.Path().absarc(0, .045, .026, 0, PI * 2, true)); add(ex(e, .02, .003).rotateY(PI / 2), M.cast, [x, .33, 0]); add(ring(.034, .007, 'x'), M.steel, [x, .375, 0]); }
    add(cyl(.0165, .66, 'x'), M.steel, [X + .1, .375, -.045]); add(cyl(.0165, .5, 'x'), M.steel, [X, .355, .062]);
    [[.05, .058], [.058, .05], [.066, .042], [.043, .065], [.072, .036]].forEach(([a, b], i) => { const x = X + .17 - i * .084; add(gear(a, Math.round(a * 520), .03), i % 2 ? M.alloy : M.steel, [x, .375, -.045]); add(gear(b, Math.round(b * 520), .03), i % 2 ? M.steel : M.alloy, [x, .355, .062]); if (i < 4) { add(cyl(.036, .016, 'x'), M.brass, [x - .042, .375, -.045]); add(ring(.037, .003, 'x'), M.red, [x - .042, .375, -.045]); } });
    rod([X + .2, .45, .02], [X - .2, .45, .02], .0085, M.steel); for (const d of [.085, -.082]) { add(block(.02, .06, .012, .005, .002), M.brass, [X + d + .002, .432, 0], [.5, 0, 0]); }
    for (const z of [-.2, .2]) { add(cyl(.05, .06, 'z'), M.cast, [X - .16, .27, z * .92]); add(cyl(.036, .03, 'z', .036, 8), M.steel, [X - .16, .27, z * 1.13]); }
  });

  // ---------- engine front: crank damper, cam drive and belt
  part('body', 'x:timing', () => {
    const X = -.555, pul = (y, z, r, m = M.satin) => { add(cyl(r, .028, 'x'), m, [X, y, z]); for (const d of [-.008, 0, .008]) add(ring(r, .002, 'x'), M.black, [X + d, y, z]); add(cyl(r * .3, .01, 'x', r * .3, 6), M.steel, [X + .018, y, z]); if (r > .035) for (let i = 0; i < 6; i++) { const a = i * PI / 3; add(cyl(r * .13, .004, 'x'), M.black, [X + .0145, y + Math.cos(a) * r * .64, z + Math.sin(a) * r * .64]); } };
    pul(.2, 0, .07, M.cast); add(ring(.057, .004, 'x'), M.red, [X + .014, .2, 0]); pul(.53, -.165, .046, M.alloy); pul(.53, .165, .046, M.alloy); pul(.35, -.13, .03); pul(.35, .13, .03); pul(.44, 0, .036, M.red);
    const loop = [[.13, 0], [.165, -.062], [.34, -.162], [.5, -.207], [.565, -.193], [.572, -.15], [.48, -.02], [.476, .02], [.572, .15], [.565, .193], [.5, .207], [.34, .162], [.165, .062]].map(([y, z]) => V(X, y, z)), c = new T.CatmullRomCurve3(loop, true, 'centripetal'), p = c.getSpacedPoints(160), P = [], I = []; p.forEach((q, i) => { for (const d of [-.0125, .0125]) P.push(q.x + d, q.y, q.z); if (i < 160) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(P.map(() => 0).slice(0, P.length / 3 * 2), 2)); b.setIndex(I); b.computeVertexNormals(); M.belt ??= M.shell; add(b, M.belt);
  });

  // ---------- sensors and electrics around the engine
  part('body', 'x:sens', () => {
    sub([-.68, .78, -.33], [0, .1, .06], () => {   // control unit
      add(block(.2, .034, .15, .008, .003), M.alloy); for (let i = 0; i < 9; i++) add(block(.17, .01, .005, .002, .001), M.alloy, [0, .021, -.052 + i * .013]); add(block(.05, .03, .12, .005, .002), M.black, [-.115, 0, 0]); for (const z of [-.032, .032]) add(block(.02, .038, .045, .004, .002), M.red, [-.145, 0, z]); for (const x of [-.09, .09]) for (const z of [-.064, .064]) bolt([x, .019, z], [0, 0, 0], .005); });
    sub([-.98, .74, -.36], [0, -.1, .06], () => {   // fuse and relay box
      add(block(.17, .04, .15, .012, .004), M.black); const col = [M.red, M.amber, M.white, M.brass]; for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) { add(block(.018, .016, .007, .002, .001), col[(i + k) % 4], [-.06 + i * .024, .026, -.05 + k * .02]); } for (let i = 0; i < 4; i++) add(block(.03, .034, .03, .004, .002), i % 2 ? M.satin : M.gloss, [-.056 + i * .037, .034, .032]); });
    const wire = (...p) => pipe(p, .0052, M.rubber), probe = (p, r) => sub(p, r, () => { add(cyl(.0075, .035), M.alloy, [0, -.018, 0]); add(cyl(.0125, .014, 'y', .0125, 6), M.steel, [0, .005, 0]); add(cyl(.008, .034), M.steel, [0, .028, 0]); add(cyl(.0065, .02), M.black, [0, .054, 0]); });
    probe([-1.26, .4, -.19], [-.6, 0, 0]); probe([-1.26, .4, .19], [.6, 0, 0]); wire([-1.26, .45, -.225], [-1.24, .54, -.27], [-1.16, .64, -.33], [-1.06, .73, -.35]); wire([-1.26, .45, .225], [-1.26, .6, .2], [-1.2, .7, -.05], [-1.06, .74, -.3]);
    sub([-.92, .72, -.02], [0, 0, 0], () => { add(cyl(.045, .09, 'x'), M.black); for (const x of [-.045, .045]) add(ring(.045, .004, 'x'), M.alloy, [x, 0, 0]); add(block(.045, .03, .035, .005, .002), M.black, [0, .052, 0]); add(block(.02, .02, .024, .003, .002), M.red, [.026, .056, 0]); add(new T.CircleGeometry(.04, 30).rotateY(-PI / 2), M.gloss, [-.044, 0, 0]); for (let i = -3; i < 4; i++) { add(new T.BoxGeometry(.002, .076, .0014), M.steel, [-.0455, 0, i * .01]); add(new T.BoxGeometry(.002, .0014, .076), M.steel, [-.0455, i * .01, 0]); } });   // air mass sensor
    wire([-.83, .78, -.34], [-.86, .79, -.35], [-.9, .76, -.36]); wire([-.83, .78, -.3], [-.88, .82, -.2], [-.9, .8, -.06], [-.895, .776, -.02]); wire([-.83, .775, -.31], [-.84, .74, -.24], [-.8, .64, -.19], [-.72, .57, -.17]);
    sub([-1.13, .56, -.31], [.4, 0, 0], () => { add(cyl(.012, .05), M.black); add(cyl(.016, .012, 'y', .016, 6), M.brass, [0, -.03, 0]); add(block(.02, .02, .024, .003, .002), M.black, [0, .034, 0]); }); wire([-1.13, .6, -.33], [-1.1, .66, -.36], [-1.05, .72, -.36]);
  });
  return out;
}
