// Door lining. The source model's door panel stops half way, so the rear half and the lower edge are modelled here.
export function buildDoorLining(T, side, mat) {
  const g = new T.Group(), smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
  // rows from under the window down and round the lower edge: height, depth at the panel, where the rear edge meets the door skin (x, depth)
  const R = [[.797, -.714, -.36, -.724], [.788, -.672, -.355, -.728], [.765, -.655, -.345, -.738], [.72, -.668, -.31, -.742], [.68, -.683, -.26, -.742], [.64, -.692, -.23, -.742], [.6, -.7, -.2, -.748], [.56, -.698, -.175, -.75], [.52, -.682, -.15, -.762], [.48, -.658, -.125, -.79], [.44, -.63, -.115, -.835], [.415, -.622, -.11, -.862], [.4, -.645, -.105, -.875], [.391, -.72, -.1, -.89], [.386, -.8, -.095, -.9], [.384, -.885, -.09, -.908]];
  const row = new T.CatmullRomCurve3(R.map(r => new T.Vector3(r[0], r[1], 0)), false, 'centripetal'), rear = new T.CatmullRomCurve3(R.map(r => new T.Vector3(r[0], r[2], r[3])), false, 'centripetal');
  const at = (u, v, lift = 0) => {
    const a = row.getPoint(v), b = rear.getPoint(v), x = .2 + (b.y - .2) * u;
    return new T.Vector3(x, a.x + (b.x - a.x) * u, side * -(a.y + (b.z - a.y) * smooth(u ** 1.15) + lift));
  };
  const sheet = (f, nu, nv, m) => {
    const p = [], ix = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv).toArray());
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; if (side < 0) ix.push(a, b, a + 1, b, b + 1, a + 1); else ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); g.add(new T.Mesh(q, m));
  };
  sheet(at, 40, 90, mat.lining);
  // lower edge under the front half, from the panel out to the door skin
  sheet((u, v) => { const x = .2 + .37 * v, y = .412 + .016 * v * v; return new T.Vector3(x, y - .026 * u * (1 - .6 * v), side * -(-.64 - .245 * u + .05 * u * v * v)); }, 10, 16, mat.lining);
  // twin row of stitching that follows the rear edge
  for (const u of [.9, .925]) {
    const n = 46; for (let i = 0; i < n; i++) { const v = .1 + .62 * i / n, a = at(u, v, .0015), b = at(u, v + .62 * .62 / n, .0015); const t = new T.Mesh(new T.CapsuleGeometry(.0011, a.distanceTo(b), 2, 6), mat.stitch); t.position.copy(a).lerp(b, .5); t.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(t); }
  }
  return g;
}

// mirror glass. The car model only has a flat painted face inside each side mirror: this lies just in front of it, a little curved and
// a little smaller, so a thin black edge stays. The outline is that face, in metres, measured on the right side; side -1 is the left one.
const FACE = [[.6616, .8218], [.6756, .8240], [.6952, .8289], [.7119, .8357], [.7295, .8456], [.7459, .8564], [.7614, .8715], [.7712, .8826], [.7726, .8872], [.7693, .8915], [.7541, .8974], [.7298, .8995], [.7110, .8986], [.6909, .8968], [.6698, .8936], [.6496, .8891], [.6356, .8851], [.6232, .8796], [.6115, .8727], [.6007, .8650], [.5980, .8609], [.6008, .8567], [.6149, .8433], [.6300, .8326], [.6399, .8272], [.6506, .8235]];
export function buildMirrorGlass(T, side, mat) {
  const N = new T.Vector3(-.95015, .012, -.31155), U = new T.Vector3(-.31157, 0, .95022), W = new T.Vector3(.0114, .99993, .00374), H = -.90303;
  const AROUND = 96, RINGS = 14, EDGE = .0032, CURVE = 1.1;   // black edge and radius of the glass, metres
  const line = new T.CatmullRomCurve3(FACE.map(q => new T.Vector3(...q, 0)), true, 'centripetal').getSpacedPoints(AROUND).slice(0, AROUND), mid = new T.Vector3();
  for (const q of line) mid.addScaledVector(q, 1 / AROUND);
  const rim = line.map((q, i) => { const t = line[(i + 1) % AROUND].clone().sub(line[(i + AROUND - 1) % AROUND]).normalize(); return new T.Vector3(q.x - t.y * EDGE, q.y + t.x * EDGE, 0); });
  const pos = [], nor = [], idx = [], v = new T.Vector3(), n = new T.Vector3();
  const put = (x, y, tilt) => {
    const a = x - mid.x, b = y - mid.y, h = H + .0042 - (a * a + b * b) / (2 * CURVE) - (tilt ? .0016 : 0);
    v.set(0, 0, 0).addScaledVector(U, x).addScaledVector(W, y).addScaledVector(N, h);
    n.copy(N).addScaledVector(U, a / CURVE).addScaledVector(W, b / CURVE); if (tilt) n.addScaledVector(U, a * 12).addScaledVector(W, b * 12); n.normalize();
    pos.push(v.x, v.y, v.z * side); nor.push(n.x, n.y, n.z * side);
  };
  for (let r = 0; r <= RINGS; r++) for (const q of rim) { const t = r / RINGS; put(mid.x + (q.x - mid.x) * t, mid.y + (q.y - mid.y) * t); }
  for (const q of line) { const k = .4; put(q.x * k + rim[line.indexOf(q)].x * (1 - k), q.y * k + rim[line.indexOf(q)].y * (1 - k), true); }   // ground edge
  for (let r = 0; r <= RINGS; r++) for (let i = 0; i < AROUND; i++) {
    const a = r * AROUND + i, b = r * AROUND + (i + 1) % AROUND, c = a + AROUND, d = b + AROUND;
    if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return Object.assign(new T.Mesh(g, mat), { name: 'mirrorglass' });
}
// What the glass shows: the room behind the car as a mirror sees it, with the car's own flank along the inner edge. It is laid out on the
// glass and slides with the view, so there is something to see from every side; the baked surroundings are dark there and would look like a
// black hole. The page dims it through color.
export function mirrorMaterial(T) {
  const tint = new T.Color(1, 1, 1);
  const m = new T.ShaderMaterial({
    uniforms: { tint: { value: tint } },
    vertexShader: 'varying vec3 vN;varying vec3 vW;varying vec2 vG;void main(){vG=vec2((.935-abs(position.z))/.085,(position.y-.855)/.04);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform vec3 tint;varying vec3 vN;varying vec3 vW;varying vec2 vG;
void main(){
  vec3 r=reflect(normalize(vW-cameraPosition),normalize(vN));
  float up=vG.y*.09+clamp(r.y,-.4,.4)*.22+.045,in_=vG.x+clamp(-atan(r.z,-r.x)*sign(vW.z),-1.,1.)*.22;   // height over the horizon; how far towards the car
  vec3 floorC=mix(vec3(.05,.054,.062),vec3(.17,.185,.21),smoothstep(-.13,0.,up)),wallC=mix(vec3(.56,.60,.66),vec3(.24,.26,.30),smoothstep(0.,.17,up));
  vec3 c=mix(floorC,wallC,smoothstep(-.004,.004,up));
  float a=smoothstep(.052,.055,up)*(1.-smoothstep(.066,.069,up)),g=(up+.05)/.014;
  c+=vec3(.9,.95,1.05)*a+vec3(.16,.17,.19)*exp(-g*g);   // a light strip, and the same one soft in the floor
  float edge=in_-.62-vG.y*.22;c=mix(c,vec3(.028,.030,.034),smoothstep(-.012,.012,edge));c+=vec3(.45,.47,.52)*smoothstep(.06,.08,edge)*(1.-smoothstep(.10,.13,edge));
  gl_FragColor=vec4(c*tint,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  m.color = tint; return m;
}

// The car model has each side mirror and its arm in one piece with the door, so they swung up with it. This takes them off, covers the spot
// on the door and returns the mirror, to be fixed to the front wing instead: far enough forward for the door to pass. side as above.
export const mirrorSpot = side => [.16, .0225, .04 * side];
export function takeMirror(T, door, side) {
  const g = door.geometry, q = g.attributes.position, ix = g.index, key = v => `${Math.round(q.getX(v) * 1e4)},${Math.round(q.getY(v) * 1e4)},${Math.round(q.getZ(v) * 1e4)}`;
  const door_ = v => q.getY(v) < .7295 + (q.getX(v) - .655) * .24 || q.getX(v) < .58 || q.getZ(v) * side < .79;   // at or below the foot of the arm
  const near = [], edges = new Map(), rest = [];
  for (let i = 0; i < ix.count; i += 3) {
    const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
    if (!t.some(v => q.getX(v) > .55 && q.getY(v) > .7 && q.getZ(v) * side > .77)) { rest.push(...t); continue; }
    const n = near.push({ t, k: t.map(key), off: t.every(door_), mine: false }) - 1;
    for (let e = 0; e < 3; e++) { const a = near[n].k[e], b = near[n].k[(e + 1) % 3], id = a < b ? a + '|' + b : b + '|' + a; (edges.get(id) ?? edges.set(id, []).get(id)).push(n); near[n]['e' + e] = id; }
  }
  const todo = []; near.forEach((x, i) => { if (x.t.every(v => q.getY(v) > .82 && q.getZ(v) * side > .86)) { x.mine = true; todo.push(i); } });
  while (todo.length) { const x = near[todo.pop()]; for (let e = 0; e < 3; e++) for (const n of edges.get(x['e' + e])) if (!near[n].mine && !near[n].off) { near[n].mine = true; todo.push(n); } }
  const own = [], foot = new Map();
  for (const x of near) { (x.mine ? own : rest).push(...x.t); if (!x.mine) for (let e = 0; e < 3; e++) if (edges.get(x['e' + e]).some(n => near[n].mine)) for (const c of [e, (e + 1) % 3]) foot.set(x.k[c], x.t[c]); }
  const ring = [...foot.values()], mid = ring.reduce((m, v) => m.add(new T.Vector3().fromBufferAttribute(q, v)), new T.Vector3()).divideScalar(ring.length || 1);
  const mirror = new T.Mesh(new T.BufferGeometry(), door.material); for (const n in g.attributes) mirror.geometry.setAttribute(n, g.attributes[n]); mirror.geometry.setIndex(own); mirror.geometry.computeBoundingSphere();
  g.setIndex(rest);
  ring.sort((a, b) => Math.atan2(q.getZ(a) - mid.z, q.getX(a) - mid.x) - Math.atan2(q.getZ(b) - mid.z, q.getX(b) - mid.x));
  const pos = [mid.x, mid.y, mid.z], idx = []; ring.forEach((v, i) => { pos.push(q.getX(v), q.getY(v), q.getZ(v)); idx.push(0, 1 + (i + 1) % ring.length, 1 + i); });
  const cap = new T.BufferGeometry(); cap.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); cap.setIndex(idx); cap.computeVertexNormals();
  const c = g.attributes.color; if (c) cap.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * c.itemSize).fill(1), c.itemSize));
  return { mirror, cap: new T.Mesh(cap, door.material), count: own.length / 3, foot: ring.length };
}

// The door lock on the sill. takeLock takes the car file's rough one out of the big body meshes (its two small rings go back as they are);
// buildLock draws it anew after photos of the real car: bolted red anodised plate, carbon tray in the window, release handle and catch.
export function takeLock(T, o) {
  o.updateMatrix(); const g = o.geometry, q = g.attributes.position, ix = g.index, n = q.count, P = new Float32Array(n * 3), v = new T.Vector3(), near = new Uint8Array(n); if (!ix) return null;
  const inside = (x, y, z) => x > .17 && x < .49 && y > .372 && y < .49 && Math.abs(z) > .585 && Math.abs(z) < .76;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrix); P.set([v.x, v.y, v.z], i * 3); near[i] = inside(v.x, v.y, v.z) ? 1 : 0; }
  const ids = new Map(), up = [], bad = [], find = x => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; };
  const id = i => { const k = [0, 1, 2].map(a => Math.round(P[i * 3 + a] * 5000)).join(); let r = ids.get(k); if (r === undefined) { r = up.length; up.push(r); bad.push(!near[i]); ids.set(k, r); } return r; };
  const tris = [], rest = [], rings = [];
  for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (!t.some(i => near[i])) { rest.push(...t); continue; } const r = t.map(id); tris.push([t, r[0]]); for (const b of [r[1], r[2]]) { const A = find(r[0]), B = find(b); if (A !== B) { up[B] = A; bad[A] = bad[A] || bad[B]; } } }
  const by = new Map(); for (const [t, r] of tris) { const k = find(r); if (bad[k]) rest.push(...t); else (by.get(k) || by.set(k, []).get(k)).push(...t); }
  for (const l of by.values()) { let a = 9, b = -9; for (const i of l) { a = Math.min(a, P[i * 3]); b = Math.max(b, P[i * 3]); } if (b - a > .02 && b - a < .03) rings.push(...l); }
  if (by.size) g.setIndex(rest);
  if (!rings.length) return null;
  const geo = new T.BufferGeometry(); for (const a in g.attributes) geo.setAttribute(a, g.attributes[a]); geo.setIndex(rings); geo.computeBoundingSphere(); return geo;
}
// M: plate, bolt, dark, tray, grip, steel, line
export function buildLock(T, side, M) {
  const L = .272, W = .112, V = (x, y, z) => new T.Vector3(x, y, z), A = V(.1915, .405, -.724), B = V(.4635, .4135, -.71), C = V(.193, .417, -.607), D = V(.4635, .4235, -.612);   // the four bolts
  const X = B.clone().sub(A).add(D).sub(C).normalize(), N = C.clone().sub(A).add(D).sub(B).cross(X).normalize(), Y = N.clone().cross(X), p = V(0, 0, 0), a = V(0, 0, 0), group = new T.Group();
  if (Y.dot(C.clone().sub(A)) < 0) Y.negate();
  const all = new Map();
  // local: x along the sill, y from the outside in, z up from the plate. The plate follows the four bolts
  const put = (geo, m, at = [0, 0, 0], r = [0, 0, 0]) => {
    geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(new T.Matrix4().compose(V(...at), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(1, 1, 1)));
    const q = geo.attributes.position, n = geo.attributes.normal;
    for (let i = 0; i < q.count; i++) {
      const u = q.getX(i) / L, v = q.getY(i) / W; p.copy(A).lerp(B, u); a.copy(C).lerp(D, u); p.lerp(a, v).addScaledVector(N, q.getZ(i) + .0008);
      q.setXYZ(i, p.x, p.y, p.z * -side); a.fromBufferAttribute(n, i); p.set(0, 0, 0).addScaledVector(X, a.x).addScaledVector(Y, a.y).addScaledVector(N, a.z).normalize(); n.setXYZ(i, p.x, p.y, p.z * -side);
    }
    if (side < 0) for (const t of [q, n]) for (let i = 0; i < t.count; i += 3) { p.fromBufferAttribute(t, i + 1); a.fromBufferAttribute(t, i + 2); t.setXYZ(i + 1, a.x, a.y, a.z); t.setXYZ(i + 2, p.x, p.y, p.z); }
    (all.get(m) || all.set(m, []).get(m)).push(geo);
  };
  const round = (pts, r, steps = 9) => { const o = [], n = pts.length; pts.forEach(([x, y], i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], c = new T.Vector2(x, y), u = new T.Vector2(...a).sub(c), w = new T.Vector2(...b).sub(c), k = Math.min(r, u.length() / 2, w.length() / 2); u.setLength(k).add(c); w.setLength(k).add(c); for (let j = 0; j <= steps; j++) { const t = j / steps; o.push(new T.Vector2((1 - t) ** 2 * u.x + 2 * t * (1 - t) * x + t * t * w.x, (1 - t) ** 2 * u.y + 2 * t * (1 - t) * y + t * t * w.y)); } }); return o; };
  const solid = (s, depth, b, top, seg = 4) => new T.ExtrudeGeometry(s, { depth: depth - 2 * b, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 14 }).translate(0, 0, top - depth + b);
  const box = (w, h, d, r, b) => solid(new T.Shape(round([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r)), d, b, d / 2);
  const hole = grow => round([[.046 - grow, .006 - grow], [.219 + grow, .006 - grow], [.219 + grow, .046 + grow], [.182 + grow, .046 + grow], [.182 + grow, .092 + grow], [.046 - grow, .092 + grow]], .0095);
  const plate = new T.Shape(round([[-.0125, -.0125], [L + .0135, -.0125], [L + .0135, W + .0125], [-.0125, W + .0125]], .021, 14)); plate.holes.push(new T.Path(hole(0).reverse())); put(solid(plate, .0065, .0014, .0035), M.plate);
  // tray: walls and floor under the window
  const wall = new T.Shape(hole(.0025)); wall.holes.push(new T.Path(hole(-.0004).reverse())); put(new T.ExtrudeGeometry(wall, { depth: .024, bevelEnabled: false }).translate(0, 0, -.0235), M.dark); put(new T.ShapeGeometry(new T.Shape(hole(.002))).translate(0, 0, -.0185), M.tray);
  for (const x of [0, L]) for (const y of [0, W]) { put(new T.CylinderGeometry(.0062, .0068, .0032, 32).rotateX(Math.PI / 2), M.bolt, [x, y, .0048]); put(new T.CylinderGeometry(.0031, .0031, .0006, 6).rotateX(Math.PI / 2), M.dark, [x, y, .0063]); }
  // release handle: a bridge to put the fingers under
  const h = new T.Shape(), hx = .112, hy = .052; h.moveTo(-.052, -.017); h.lineTo(-.047, -.002); h.bezierCurveTo(-.042, .0135, -.036, .0185, -.022, .0195); h.lineTo(.022, .0195); h.bezierCurveTo(.036, .0185, .042, .0135, .047, -.002); h.lineTo(.052, -.017); h.lineTo(.0385, -.017); h.bezierCurveTo(.035, .004, .03, .0095, .02, .0095); h.lineTo(-.02, .0095); h.bezierCurveTo(-.03, .0095, -.035, .004, -.0385, -.017); h.closePath();
  put(solid(h, .03, .0042, .015, 6).rotateX(Math.PI / 2), M.grip, [hx, hy, 0]); put(box(.046, .0035, .0012, .0017, .0004), M.line, [hx, hy, .0197]);
  for (const d of [-.0455, .0455]) { put(box(.02, .04, .006, .005, .0012), M.steel, [hx + d, hy, -.0152]); for (const e of [-.0155, .0155]) put(new T.CylinderGeometry(.0024, .0024, .002, 16).rotateX(Math.PI / 2), M.bolt, [hx + d * 1.06, hy + e * .98, -.0116]); }
  // catch: the jaw that holds the door's pin
  put(box(.03, .03, .012, .005, .0016), M.steel, [.2, .0255, -.0125]); put(box(.0075, .02, .004, .003, .001), M.dark, [.2, .0255, -.0058]); put(new T.CylinderGeometry(.0032, .0032, .026, 24), M.bolt, [.2, .0255, -.0035]); for (const e of [-.0115, .0115]) put(box(.011, .004, .012, .0016, .0008), M.steel, [.2, .0255 + e, -.0035]);
  for (const [m, l] of all) { let n = 0; for (const g of l) n += g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let k = 0; for (const g of l) { pos.set(g.attributes.position.array, k); nor.set(g.attributes.normal.array, k); k += g.attributes.position.array.length; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); group.add(new T.Mesh(g, m)); }
  return group;
}
