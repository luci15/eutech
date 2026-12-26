// Draws the parts under the bodywork away from the page, so nothing stutters while they are made. Used by car3d.js.
const [T, { buildExtras }, { engineItem }, { weld }] = await Promise.all([import('./vendor/three.module.min.js'), import('./extras.js?v=57'), import('./engine.js?v=30'), import('./weld.js?v=1')]);
const { later } = buildExtras(T, new T.MeshBasicMaterial(), true);
for (const l of [engineItem(T), ...later].sort((a, b) => !!b.soon - !!a.soon)) {
  const move = [], pieces = l.build().map(p => {
    const g = weld(T, p.geo), attributes = Object.entries(g.attributes).map(([n, a]) => (move.push(a.array.buffer), [n, a.array, a.itemSize])), index = g.index?.array ?? null; if (index) move.push(index.buffer);
    return { key: p.key, attributes, index };
  });
  postMessage({ id: l.id, pieces }, move);
}
postMessage(null);
