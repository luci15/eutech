// Draws parts away from the page, so nothing stutters while they are made: the steering wheel and dash at once, the parts under the bodywork when told to go on. Used by car3d.js.
const [T, { buildExtras }, { engineItem }, { weld }, { buildCabin }] = await Promise.all([import('./vendor/three.module.min.js'), import('./extras.js?v=59'), import('./engine.js?v=30'), import('./weld.js?v=1'), import('./cabin.js?v=33')]);
const go = new Promise(r => { onmessage = r; });
{
  const move = [], seen = new Map(), mats = new Proxy({}, { get: (_, k) => { if (!seen.has(k)) seen.set(k, new T.MeshBasicMaterial({ name: k })); return seen.get(k); } }), g = buildCabin(T, mats), [face, dash, badge] = g.userData.lit, names = new Map([[face, 'face'], [dash, 'dash'], [badge, 'badge']]);
  const cabin = g.children.map(o => {
    const attributes = Object.entries(o.geometry.attributes).map(([n, a]) => (move.push(a.array.buffer), [n, a.array, a.itemSize])), index = o.geometry.index?.array ?? null; if (index) move.push(index.buffer);
    return { key: names.get(o.material) ?? o.material.name, attributes, index, at: o.position.toArray(), turn: o.quaternion.toArray(), keep: !!o.userData.keep };
  });
  postMessage({ cabin }, move);
}
await go;
const { later } = buildExtras(T, new T.MeshBasicMaterial(), true);
for (const l of [engineItem(T), ...later].sort((a, b) => !!b.soon - !!a.soon)) {
  const move = [], pieces = l.build().map(p => {
    const g = weld(T, p.geo), attributes = Object.entries(g.attributes).map(([n, a]) => (move.push(a.array.buffer), [n, a.array, a.itemSize])), index = g.index?.array ?? null; if (index) move.push(index.buffer);
    return { key: p.key, attributes, index };
  });
  postMessage({ id: l.id, pieces }, move);
}
postMessage(null);
