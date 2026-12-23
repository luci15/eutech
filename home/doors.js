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
