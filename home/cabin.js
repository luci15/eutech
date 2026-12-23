// Steering wheel and digital dash, modelled here from press photos of the Apollo IE cockpit.
// Drawn in photo pixels around the wheel centre (x right, y up), then scaled to metres.
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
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
  const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 512; const c = cv.getContext('2d');
  const at = [[-174, 136], [-148, 106], [-134, 68], [-132, 30], [-145, -6]];
  c.lineCap = c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const lines = (...L) => { c.beginPath(); for (const l of L) l.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const arrow = d => { c.save(); c.scale(d, 1); lines([[-46, 0], [-4, -40], [-4, -18], [44, -18], [44, 18], [-4, 18], [-4, 40], [-46, 0]]); c.restore(); };
  const letter = t => c.fillText(t, 0, 6);
  const beam = slant => { c.beginPath(); c.arc(8, 0, 34, -Math.PI / 2, Math.PI / 2); c.closePath(); c.stroke(); for (const y of [-24, 0, 24]) lines([[-8, y], [-48, y + slant]]); };
  const icons = [
    () => arrow(1), () => { letter('P'); }, () => { lines([[-44, -20], [-10, -20], [30, -36], [30, 36], [-10, 20], [-44, 20], [-44, -20]]); lines([[46, -14], [46, 14]]); }, () => { c.beginPath(); c.arc(0, 34, 60, -Math.PI * .8, -Math.PI * .2); c.stroke(); lines([[0, 34], [22, -14]]); for (const x of [-26, 0, 26]) lines([[x, -44], [x, -52]]); }, () => letter('R'),
    () => arrow(-1), () => beam(0), () => beam(14), () => { lines([[0, -46], [0, 46]], [[-20, -22], [0, -46], [20, -22]], [[-44, 16], [-16, 16]], [[16, 16], [44, 16]]); }, () => letter('N'),
  ];
  icons.forEach((f, i) => {
    c.save(); c.translate(128 + (i % 5) * 256, 128 + (i > 4) * 256);
    c.fillStyle = '#08080a'; c.beginPath(); c.arc(0, 0, 126, 0, 7); c.fill();
    c.strokeStyle = '#eef2f8'; c.lineWidth = 13; c.beginPath(); c.arc(0, 0, 106, 0, 7); c.stroke();
    c.fillStyle = '#eef2f8'; c.font = '600 104px Saira, sans-serif'; c.lineWidth = 9; f(); c.restore();
  });
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  const face = new T.MeshBasicMaterial({ map: tx, color: 0xb9bcc4 }), faces = [];
  for (let i = 0; i < 10; i++) {
    const s = i < 5 ? 1 : -1, [x, y] = at[i % 5];
    const q = new T.CircleGeometry(.0072, 40), uv = q.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i % 5 + uv.getX(k)) / 5, (i > 4 ? 0 : .5) + uv.getY(k) / 2);
    faces.push(q.translate(x * s * K, y * K, .0163));
    add(new T.CylinderGeometry(.0074, .0078, .0045, 36).rotateX(Math.PI / 2), mat.chrome).position.set(x * s * K, y * K, .0138);
  }
  // hub and column
  add(new T.CylinderGeometry(.03, .036, .05, 36).rotateX(Math.PI / 2), mat.dark, -.024); add(new T.CylinderGeometry(.022, .028, .11, 28).rotateX(Math.PI / 2), mat.dark, -.09);
  const W = new T.Group(); W.position.set(.425, .69, .279); W.rotation.set(0, -Math.PI / 2, 0); g.rotation.x = -.2; W.add(g);
  const badge = add(new T.PlaneGeometry(.03, .032), new T.MeshBasicMaterial({ map: emblem(T), transparent: true, color: 0xd9dbe0, polygonOffset: true, polygonOffsetFactor: -2 }), .0328); badge.position.y = .0065; badge.userData.keep = true;
  const fm = add(mergeGeometries(faces), face); fm.userData.keep = true;
  W.updateMatrixWorld(true);
  const by = new Map();
  W.traverse(o => { if (!o.isMesh || o.userData.keep) return; const k = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); k.clearGroups(); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(k); });
  for (const [m, l] of by) out.add(new T.Mesh(mergeGeometries(l), m));
  for (const o of [badge, fm]) { o.geometry.applyMatrix4(o.matrixWorld); o.position.set(0, 0, 0); out.add(new T.Mesh(o.geometry, o.material)); }

  // digital dash
  const dash = new T.Mesh(new T.PlaneGeometry(.31, .118), new T.MeshBasicMaterial({ map: cluster(T), color: 0xffffff }));
  dash.position.set(.722, .736, .279); dash.rotation.set(0, -Math.PI / 2, 0); out.add(dash);
  out.userData.lit = [face, dash.material, badge.material];
  return out;
}
function emblem(T) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.strokeStyle = '#fff'; c.lineWidth = 13; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(66, 196); c.lineTo(128, 56); c.lineTo(190, 196); c.moveTo(48, 118); c.quadraticCurveTo(128, 176, 208, 118); c.stroke();
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function cluster(T) {
  const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 608; const c = cv.getContext('2d');
  c.fillStyle = '#030304'; c.fillRect(0, 0, 1600, 608);
  const F = (s, w = 500) => { c.font = `${w} ${s}px Saira, sans-serif`; }; c.textAlign = 'center'; c.textBaseline = 'middle';
  // red horizon sweeping up to the gear dial
  const sweep = (dy, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(70, 470 + dy); c.lineTo(430, 448 + dy); c.bezierCurveTo(560, 440 + dy, 600, 210 + dy, 800, 200 + dy); c.bezierCurveTo(1000, 210 + dy, 1040, 440 + dy, 1170, 448 + dy); c.lineTo(1530, 470 + dy); c.stroke(); };
  const gr = c.createLinearGradient(0, 240, 0, 520); gr.addColorStop(0, 'rgba(200,16,20,.5)'); gr.addColorStop(1, 'rgba(120,4,8,.06)');
  c.fillStyle = gr; c.beginPath(); c.moveTo(70, 470); c.lineTo(430, 448); c.bezierCurveTo(560, 440, 600, 210, 800, 200); c.bezierCurveTo(1000, 210, 1040, 440, 1170, 448); c.lineTo(1530, 470); c.lineTo(1530, 510); c.lineTo(70, 510); c.fill();
  sweep(0, 'rgba(255,40,36,.35)', 26); sweep(0, '#ff2f2a', 9);
  for (const [x, a, v, u] of [[400, 'RPM', '0000', 'x1'], [1200, 'SPEED', '000', 'KPH']]) {
    c.strokeStyle = 'rgba(255,45,40,.28)'; c.lineWidth = 34; c.beginPath(); c.arc(x, 210, 146, Math.PI * .8, Math.PI * 2.2); c.stroke();
    c.strokeStyle = '#ff3a34'; c.lineWidth = 7; c.beginPath(); c.arc(x, 210, 166, Math.PI * .8, Math.PI * 2.2); c.stroke();
    for (let i = 0; i <= 28; i++) { const t = Math.PI * (.8 + 1.4 * i / 28), r = i % 4 ? 142 : 130; c.strokeStyle = i % 4 ? '#c22a28' : '#fff'; c.lineWidth = i % 4 ? 3 : 5; c.beginPath(); c.moveTo(x + Math.cos(t) * r, 210 + Math.sin(t) * r); c.lineTo(x + Math.cos(t) * 158, 210 + Math.sin(t) * 158); c.stroke(); }
    c.fillStyle = '#ff6a62'; F(30); c.fillText(a, x, 138); c.fillStyle = '#fff'; F(78, 600); c.fillText(v, x, 214); c.fillStyle = '#c9a5a5'; F(28); c.fillText(u, x, 280);
  }
  const rg = c.createRadialGradient(800, 330, 20, 800, 330, 170); rg.addColorStop(0, '#5a0609'); rg.addColorStop(.7, '#2a0204'); rg.addColorStop(1, '#0a0001');
  c.fillStyle = rg; c.beginPath(); c.arc(800, 330, 158, 0, 7); c.fill(); c.strokeStyle = '#ff3a34'; c.lineWidth = 9; c.stroke(); c.strokeStyle = 'rgba(255,58,52,.4)'; c.lineWidth = 3; c.beginPath(); c.arc(800, 330, 128, 0, 7); c.stroke();
  c.fillStyle = '#fff'; F(150, 600); c.fillText('N', 800, 340);
  for (let i = 0; i < 4; i++) { c.save(); c.translate(800, 330); c.rotate(i * Math.PI / 2); c.beginPath(); c.moveTo(0, -120); c.lineTo(-11, -94); c.lineTo(11, -94); c.fill(); c.restore(); }
  c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(70, 536, 1460, 2); F(27); c.fillStyle = '#d8d9dd';
  for (const [x, t] of [[170, 'OIL 90°C'], [420, 'WATER 84°C'], [1180, 'FUEL 78%'], [1420, 'BAT 13.8V']]) c.fillText(t, x, 568);
  c.fillStyle = '#ff6a62'; F(30, 600); c.fillText('TRACK', 800, 568);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
