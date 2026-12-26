// shares corners that are identical, so the graphics chip works each one out once instead of up to six times
export function weld(T, g) {
  const names = Object.keys(g.attributes), A = names.map(n => g.attributes[n]), count = A[0].count;
  if (g.index || count < 600 || A.some(a => a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array))) return g;
  const width = A.reduce((n, a) => n + a.itemSize, 0), q = new Int32Array(count * width); let w = 0;
  A.forEach((a, k) => { const f = names[k] === 'position' ? 2e5 : names[k] === 'normal' ? 500 : 2e4, z = a.itemSize; for (let i = 0; i < count; i++) for (let c = 0; c < z; c++) q[i * width + w + c] = Math.round(a.array[i * z + c] * f); w += z; });
  let size = 1024; while (size < count * 2) size *= 2;
  const table = new Int32Array(size).fill(-1), index = new Uint32Array(count), first = new Uint32Array(count); let n = 0;
  for (let i = 0; i < count; i++) {
    let h = 0; for (let c = 0; c < width; c++) h = Math.imul(h ^ q[i * width + c], 0x9E3779B1) ^ h >>> 15;
    h = (h ^ h >>> 13) & size - 1;
    for (; ; h = h + 1 & size - 1) {
      const e = table[h]; if (e < 0) { table[h] = n; first[n] = i; index[i] = n++; break; }
      let same = true; for (let c = 0, a = first[e] * width, b = i * width; c < width; c++) if (q[a + c] !== q[b + c]) { same = false; break; }
      if (same) { index[i] = e; break; }
    }
  }
  const out = new T.BufferGeometry();
  A.forEach((a, k) => { const z = a.itemSize, d = new Float32Array(n * z); for (let i = 0; i < n; i++) for (let c = 0; c < z; c++) d[i * z + c] = a.array[first[i] * z + c]; out.setAttribute(names[k], new T.BufferAttribute(d, z, a.normalized)); });
  out.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(index) : index, 1)); return out;
}
