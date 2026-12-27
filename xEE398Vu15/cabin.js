// Steering wheel and digital dash, modelled here from press photos of the Apollo IE cockpit.
// Drawn in photo pixels around the wheel centre (x right, y up), then scaled to metres.
import { mergeGeometries } from './vendor/BufferGeometryUtils.js?v=2';
export function buildCabin(T, mat) {
  const K = .000517, out = new T.Group(), g = new T.Group();
  const V = (x, y, z = 0) => new T.Vector3(x * K, y * K, z);
  const add = (geo, m, z = 0, to = g) => { const o = new T.Mesh(geo, m); o.position.z = z; to.add(o); return o; };
  // smooth closed outline; mirrored when s is -1
  const shape = (pts, s = 1, t = .5) => { const p = pts.map(([x, y]) => new T.Vector3(x * s * K, y * K, 0)); if (s < 0) p.reverse(); return new T.Shape(new T.CatmullRomCurve3(p, true, 'catmullrom', t).getPoints(pts.length * 10).slice(0, -1).map(v => new T.Vector2(v.x, v.y))); };
  const solid = (sh, depth, bev, seg = 6) => new T.ExtrudeGeometry(sh, { depth, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: seg, curveSegments: 12 });

  // leather grips with a suede outer band
  const grip = [[-183, 206], [-222, 208], [-256, 190], [-281, 140], [-297, 70], [-296, -20], [-281, -85], [-240, -140], [-200, -178], [-166, -194], [-160, -168], [-163, -122], [-186, -78], [-198, -38], [-186, -6], [-164, 18], [-166, 40], [-204, 52], [-222, 78], [-219, 122], [-196, 166]];
  const rim = [[-226, 207], [-262, 186], [-287, 140], [-303, 70], [-302, -20], [-287, -87], [-246, -143], [-206, -182], [-170, -203]];
  for (const s of [1, -1]) {
    add(solid(shape(grip, s), .012, .0095, 9), mat.leather, -.006);
    const c = new T.CatmullRomCurve3(rim.map(([x, y]) => V(x * s, y, .001)));
    const band = new T.TubeGeometry(c, 90, .0125, 18); band.scale(1, 1, 1.15); add(band, mat.suede);
    const seam = new T.CatmullRomCurve3([[-207, 190], [-238, 176], [-262, 130], [-276, 66], [-275, -18], [-262, -76], [-226, -124], [-188, -160]].map(([x, y]) => V(x * s, y, .0162))); add(new T.TubeGeometry(seam, 120, .0006, 6), mat.stitch);
    // shift paddle behind the grip
    add(solid(shape([[-150, 176], [-196, 214], [-226, 190], [-236, 110], [-226, 40], [-176, 24], [-160, 70]], s, .3), .003, .0012, 2), mat.leather, -.034);
    add(new T.CylinderGeometry(.006, .006, .03, 16).rotateX(Math.PI / 2), mat.dark, -.018).position.set(-.088 * s, .052, -.018);
  }
  // carbon Y: button wings, stem, flat base
  const wing = [[-190, 180], [-168, 178], [-134, 140], [-108, 112], [-92, 66], [-66, 6], [-34, -44], [0, -62], [34, -44], [66, 6], [92, 66], [108, 112], [134, 140], [168, 178], [190, 180], [203, 152], [186, 104], [168, 62], [160, 20], [166, -20], [168, -52], [134, -84], [88, -98], [56, -96], [44, -128], [34, -196], [-34, -196], [-44, -128], [-56, -96], [-88, -98], [-134, -84], [-168, -52], [-166, -20], [-160, 20], [-168, 62], [-186, 104], [-203, 152]];
  add(solid(shape(wing, 1, .35), .007, .004), mat.carbon, .001);
  add(solid(shape([[-168, -146], [-90, -158], [0, -162], [90, -158], [168, -146], [166, -190], [90, -208], [0, -212], [-90, -208], [-166, -190]], 1, .3), .008, .004), mat.carbon, -.002);
  for (const s of [1, -1]) add(new T.TubeGeometry(new T.CatmullRomCurve3([[-176, 176], [-120, 122], [-94, 62], [-66, 2], [-32, -46], [-26, -90], [-24, -188]].map(([x, y]) => V(x * s, y, .0125))), 60, .0022, 8), mat.carbon);
  // centre pad and shield
  add(solid(shape([[-94, 122], [0, 126], [94, 122], [93, 96], [78, 34], [58, -4], [20, -38], [0, -42], [-20, -38], [-58, -4], [-78, 34], [-93, 96]], 1, .4), .012, .009, 9), mat.leather, .008);
  const shield = (w, h) => { const s = new T.Shape(); s.moveTo(-w, h); s.quadraticCurveTo(0, h * 1.18, w, h); s.lineTo(w, -h * .1); s.quadraticCurveTo(w * .9, -h * .7, 0, -h * 1.05); s.quadraticCurveTo(-w * .9, -h * .7, -w, -h * .1); s.closePath(); return s; };
  add(solid(shield(35 * K, 36 * K), .002, .001, 3), mat.chrome, .0285).position.y = .0065;
  add(solid(shield(31 * K, 32 * K), .0022, .0006, 2), mat.gloss, .0292).position.y = .0065;
  // red rotary knobs
  for (const s of [1, -1]) {
    const k = add(new T.CylinderGeometry(.0072, .0078, .014, 32).rotateX(Math.PI / 2), mat.anod, .018); k.position.set(-101 * K * s, -57 * K, .018);
    const c = add(new T.TorusGeometry(.0068, .0012, 10, 32), mat.anod, .025); c.position.set(-101 * K * s, -57 * K, .0248);
    add(new T.CylinderGeometry(.0095, .0095, .003, 32).rotateX(Math.PI / 2), mat.dark).position.set(-101 * K * s, -57 * K, .0125);
  }
  // lit buttons
  const at = [[-174, 136], [-148, 106], [-134, 68], [-132, 30], [-145, -6]];
  const face = labelled(T, 'face'), faces = [];
  for (let i = 0; i < 10; i++) {
    const s = i < 5 ? 1 : -1, [x, y] = at[i % 5];
    const q = new T.CircleGeometry(.0072, 40), uv = q.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i % 5 + uv.getX(k)) / 5, (i > 4 ? 0 : .5) + uv.getY(k) / 2);
    faces.push(q.translate(x * s * K, y * K, .0163));
    add(new T.CylinderGeometry(.0074, .0078, .0045, 36).rotateX(Math.PI / 2), mat.chrome).position.set(x * s * K, y * K, .0138);
  }
  // hub and column
  add(new T.CylinderGeometry(.03, .036, .05, 36).rotateX(Math.PI / 2), mat.dark, -.024); add(new T.CylinderGeometry(.022, .028, .11, 28).rotateX(Math.PI / 2), mat.dark, -.09);
  const W = new T.Group(); W.position.set(.425, .69, .279); W.rotation.set(0, -Math.PI / 2, 0); g.rotation.x = -.2; W.add(g);
  const badge = add(new T.PlaneGeometry(.03, .032), labelled(T, 'badge'), .0328); badge.position.y = .0065; badge.userData.keep = true;
  const fm = add(mergeGeometries(faces), face); fm.userData.keep = true;
  W.updateMatrixWorld(true);
  const by = new Map();
  W.traverse(o => { if (!o.isMesh || o.userData.keep) return; const k = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); k.clearGroups(); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(k); });
  for (const [m, l] of by) out.add(new T.Mesh(mergeGeometries(l), m));
  for (const o of [badge, fm]) { o.geometry.applyMatrix4(o.matrixWorld); o.position.set(0, 0, 0); out.add(new T.Mesh(o.geometry, o.material)); }

  // digital dash
  const dash = new T.Mesh(new T.PlaneGeometry(.31, .118), labelled(T, 'dash'));
  dash.position.set(.722, .736, .279); dash.rotation.set(0, -Math.PI / 2, 0); out.add(dash);
  out.userData.lit = [face, dash.material, badge.material];
  return out;
}
// what carries a painted label
export const labelled = (T, k) => k === 'face' ? new T.MeshBasicMaterial({ map: label(T, 'keys'), color: 0xb9bcc4 }) : k === 'badge' ? new T.MeshBasicMaterial({ map: label(T, 'emblem'), transparent: true, color: 0xd9dbe0, polygonOffset: true, polygonOffsetFactor: -2 }) : new T.MeshBasicMaterial({ map: label(T, 'dash'), color: 0xffffff });
// labels and dials are painted by model-tools/label-painters and kept as pictures. They wait until the car file is in: nobody sees them before the doors open
export function label(T, name) { const t = new T.Texture(); if (typeof document === 'undefined') return t; const load = () => new T.ImageLoader().load(new URL(`./img/cabin/${name}.webp?v=1`, import.meta.url).href, i => { t.image = i; t.needsUpdate = true; dispatchEvent(new Event('garage-draw')); }); globalThis.carFile ? carFile.got.then(load, load) : load(); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
