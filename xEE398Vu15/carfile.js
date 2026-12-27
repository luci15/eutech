// The car file: every corner of the car, packed without losing anything. One function describes the file; it reads it here and writes it in
// model-tools/pack-car.mjs. A corner is told by what is already known: the triangle beside it, the direction of its own surface, its neighbours.
// Only the difference is stored, with the number of bits that difference deserves (adaptive binary range coder).
const STEP = 2 ** -13, Q = 2047, zig = x => x < 0 ? -2 * x - 1 : 2 * x, zag = z => z & 1 ? -(z + 1 >>> 1) : z >>> 1;

export class Reader {
  constructor(bytes, at) { this.d = bytes; this.i = at; this.range = 0xffffffff; this.code = 0; this.p = new Uint16Array(65536).fill(32768); this.s = new Uint16Array(65536).fill(32768); for (let k = 0; k < 5; k++) this.code = (this.code * 256 + this.d[this.i++]) % 4294967296; }
  bit(c) {
    const p = this.p[c], s = this.s[c], b = (this.range >>> 16) * (p + s >>> 1); let r;
    if (this.code < b) { this.range = b; r = 0; this.p[c] = p + (65535 - p >> 4); this.s[c] = s + (65535 - s >> 7); } else { this.code -= b; this.range -= b; r = 1; this.p[c] = Math.max(32, p - (p >> 4)); this.s[c] = Math.max(32, s - (s >> 7)); }
    while (this.range < 16777216) { this.range = this.range * 256; this.code = this.code * 256 + (this.d[this.i++] | 0); }
    return r;
  }
  raw() { const b = (this.range >>> 16) * 32768; let r; if (this.code < b) { this.range = b; r = 0; } else { this.code -= b; this.range -= b; r = 1; } while (this.range < 16777216) { this.range = this.range * 256; this.code = this.code * 256 + (this.d[this.i++] | 0); } return r; }
  num(cls, man) {   // how long the number is, its first three bits, then the rest
    let t = 1; for (let i = 0; i < 5; i++) t = t * 2 + this.bit(cls + t); const n = t - 32; if (!n) return 0;
    let x = 1, m = 1; for (let i = n - 2; i >= 0; i--) { let b; if (n - 2 - i < 3) { b = this.bit(man + n * 8 + m); m = m * 2 + b; } else b = this.raw(); x = x * 2 + b; }
    return x;
  }
}

let free = 0; const ctx = n => { const a = free; free += n; return a; }, many = (n, m = 1) => ({ cls: ctx(32 * n), man: ctx(264 * m) });
const F = { fresh: ctx(16), same: ctx(4), first: ctx(4), second: ctx(4), old: many(3), dup: ctx(16), near: ctx(4), list: many(3), far: many(3), pos: many(27, 9), hit: ctx(4), hitNo: many(1), nrm: many(32, 2), col: many(24, 3), hole: ctx(8) };
export const CONTEXTS = free;

// C reads or writes; when writing, src holds what is to be stored
export function mesh(C, count, corners, src) {
  const q = src ? src.q : new Int32Array(count * 3), nor = src ? src.n : new Int16Array(count * 2), col = src ? src.c : new Uint8Array(count * 2), ix = src ? src.ix : new Uint16Array(corners);
  const id = new Int32Array(count), u = new Int32Array(count * 3); let spots = 0;   // id: which spot in space a corner sits on, u: the spots
  const at = src && new Map();
  let size = 1024; while (size < corners * 2) size *= 2; const eKey = new Uint32Array(size), eVal = new Int32Array(size);   // an edge and the spot opposite to it
  const slot = (a, b) => { const k = a < b ? a * 65536 + b + 1 : b * 65536 + a + 1; let h = Math.imul(k, 0x9E3779B1) >>> 0; h = (h ^ h >>> 15) & size - 1; while (eKey[h] && eKey[h] !== k >>> 0) h = h + 1 & size - 1; eKey[h] = k; return h; };
  const head = new Int32Array(count).fill(-1), next = new Int32Array(corners * 2), who = new Int32Array(corners * 2); let links = 0;   // the spots a spot is joined to, newest first
  const join = (a, b) => { who[links] = b; next[links] = head[a]; head[a] = links++; };
  const top = new Int32Array(count).fill(-1), under = new Int32Array(count);   // the corners on one spot, newest first
  const seenN = new Int32Array(16), T = new Int32Array(3), was = new Int32Array(3), g = new Int32Array(2); let max = -1, done = 0, lastE = 0, lastC = 0, lastP = 0;
  for (let t = 0; t < corners; t += 3) {
    for (let k = 0; k < 3; k++) {
      const fc = F.fresh + k * 4 + (k && T[k - 1] === max ? 1 : 0) + (k > 1 && T[0] === max - 1 ? 2 : 0); let x = src ? ix[t + k] : 0;
      if (C.bit(fc, src && x > max ? 1 : 0)) x = max + 1;
      else {
        const e = src ? was.indexOf(x) : 0;
        if (C.bit(F.same + k, e >= 0 ? 1 : 0)) x = was[C.bit(F.first + k, e ? 1 : 0) ? C.bit(F.second + k, e === 1 ? 0 : 1) ? 2 : 1 : 0];
        else x = max - C.num(F.old.cls + k * 32, F.old.man, src && max - x);
      }
      T[k] = x; ix[t + k] = x; if (x <= max) continue; max = x;
      const a = k ? T[k - 1] : x - 1, b = k > 1 ? T[0] : -1, o = x * 3; let p0 = 0, p1 = 0, p2 = 0, how = 0;
      if (a >= 0) { p0 = q[a * 3]; p1 = q[a * 3 + 1]; p2 = q[a * 3 + 2]; }
      if (b >= 0) {
        const s = id[a] === id[b] ? -1 : slot(id[a], id[b]), v = s < 0 ? 0 : eVal[s];
        if (v) { how = 1; const z = (v - 1) * 3; p0 += q[b * 3] - u[z]; p1 += q[b * 3 + 1] - u[z + 1]; p2 += q[b * 3 + 2] - u[z + 2]; } else { how = 2; if (s >= 0) eKey[s] = 0; p0 = p0 + q[b * 3] >> 1; p1 = p1 + q[b * 3 + 1] >> 1; p2 = p2 + q[b * 3 + 2] >> 1; }
      }
      const key = src && q[o] + ',' + q[o + 1] + ',' + q[o + 2], old = src ? at.get(key) ?? -1 : 0;
      if (C.bit(F.dup + how * 3 + k, old >= 0 ? 1 : 0)) {   // a spot that is known already
        let r = -1, n = 0, place = -1;
        if (a >= 0) for (let l = head[id[a]]; l >= 0 && n < 12; l = next[l]) { const w = who[l]; let dup = false; for (let i = 0; i < n; i++) if (seenN[i] === w) { dup = true; break; } if (dup) continue; if (src && w === old) place = n; seenN[n++] = w; }
        if (C.bit(F.near + k, place >= 0 ? 1 : 0)) r = seenN[C.num(F.list.cls + k * 32, F.list.man, place)];
        else r = spots - 1 - C.num(F.far.cls + k * 32, F.far.man, src && spots - 1 - old);
        id[x] = r; q[o] = u[r * 3]; q[o + 1] = u[r * 3 + 1]; q[o + 2] = u[r * 3 + 2];
      } else {
        const m = how * 3; let e = 0;
        for (let i = 0; i < 3; i++) { const p = i ? i > 1 ? p2 : p1 : p0, h = lastP > 6 ? lastP > 9 ? 2 : 1 : 0, z = C.num(F.pos.cls + (m + i) * 96 + h * 32, F.pos.man + (m + i) * 264, src && zig(q[o + i] - p)); q[o + i] = p + zag(z); e += z; }
        lastP = lastP + (32 - Math.clz32(e)) + 1 >> 1;
        u[spots * 3] = q[o]; u[spots * 3 + 1] = q[o + 1]; u[spots * 3 + 2] = q[o + 2]; if (src) at.set(key, spots); id[x] = spots++;
      }
    }
    const a = T[0], b = T[1], d = T[2], A = id[a], B = id[b], D = id[d];
    if (max >= done) {   // the new corners of this triangle: the way they face, and their light
      const e0 = u[B * 3] - u[A * 3], e1 = u[B * 3 + 1] - u[A * 3 + 1], e2 = u[B * 3 + 2] - u[A * 3 + 2], f0 = u[D * 3] - u[A * 3], f1 = u[D * 3 + 1] - u[A * 3 + 1], f2 = u[D * 3 + 2] - u[A * 3 + 2];
      let x = e1 * f2 - e2 * f1, y = e2 * f0 - e0 * f2, z = e0 * f1 - e1 * f0; const s = Q / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1); x *= s; y *= s;
      if (z < 0) { const v = (Q - Math.abs(y)) * (x >= 0 ? 1 : -1), w = (Q - Math.abs(x)) * (y >= 0 ? 1 : -1); x = v; y = w; } g[0] = Math.round(x); g[1] = Math.round(y);
      let known = -1, n0 = 0; for (let k = 0; k < 3; k++) if (T[k] < done) { known = T[k]; n0++; }
      for (let k = 0; k < 3; k++) {
        const c = T[k]; if (c < done) continue; done = c + 1; const spot = id[c], first = top[spot];
        let hit = -1, n = 0; if (first >= 0) for (let l = first; l >= 0 && n < 4; l = under[l]) { let dup = false; for (let i = 0; i < n; i++) if (nor[seenN[i] * 2] === nor[l * 2] && nor[seenN[i] * 2 + 1] === nor[l * 2 + 1]) { dup = true; break; } if (dup) continue; if (src && hit < 0 && nor[l * 2] === nor[c * 2] && nor[l * 2 + 1] === nor[c * 2 + 1]) hit = n; seenN[n++] = l; }
        if (first >= 0 && C.bit(F.hit + (n > 1 ? 1 : 0), hit >= 0 ? 1 : 0)) { const l = seenN[n > 1 ? C.num(F.hitNo.cls, F.hitNo.man, hit) : 0]; nor[c * 2] = nor[l * 2]; nor[c * 2 + 1] = nor[l * 2 + 1]; }
        else {
          const flat = known >= 0 ? Math.abs(nor[known * 2] - g[0]) + Math.abs(nor[known * 2 + 1] - g[1]) < 3 ? 1 : 0 : 0, h = flat * 8 + Math.min(7, 32 - Math.clz32(lastE)); let p0 = g[0], p1 = g[1];
          const a0 = C.num(F.nrm.cls + h * 64, F.nrm.man, src && zig(nor[c * 2] - p0)), a1 = C.num(F.nrm.cls + h * 64 + 32, F.nrm.man + 264, src && zig(nor[c * 2 + 1] - p1)); nor[c * 2] = p0 + zag(a0); nor[c * 2 + 1] = p1 + zag(a1); lastE = a0 + a1 >> 2;
        }
        const near = known >= 0 ? known : c - 1, l = first >= 0 ? first : near, base = l >= 0 ? col[l * 2] : 0, by = near >= 0 ? col[near * 2] : 0, hc = (first >= 0 ? base === by ? 2 : 1 : 0) * 8 + Math.min(7, 32 - Math.clz32(lastC));
        const w = C.num(F.col.cls + hc * 32, F.col.man + (first >= 0 ? base === by ? 2 : 1 : 0) * 264, src && zig((col[c * 2] - base) << 24 >> 24)); col[c * 2] = base + zag(w); lastC = lastC + w + 1 >> 1;
        const h0 = l >= 0 ? col[l * 2 + 1] : 0; col[c * 2 + 1] = C.bit(F.hole + (h0 ? 1 : 0), src && col[c * 2 + 1] ? 1 : 0) ? 255 : 0;
        under[c] = first; top[spot] = c; known = c;
      }
    }
    if (A !== B) { eVal[slot(A, B)] = D + 1; join(A, B); join(B, A); } if (B !== D) { eVal[slot(B, D)] = A + 1; join(B, D); join(D, B); } if (D !== A) { eVal[slot(D, A)] = B + 1; join(D, A); join(A, D); }
    was[0] = a; was[1] = b; was[2] = d;
  }
  return { q, n: nor, c: col, ix };
}

// the arrays the graphics chip takes: metres, directions in 16 bits, baked light (r and b), open sky (g)
const fr = Math.fround, turn = x => fr(x + 12582912) - 12582912;   // rounds halves to even, as the graphics tools do
export function finish({ q, n, c, ix }) {
  const count = q.length / 3, position = new Float32Array(q.length), normal = new Int16Array(count * 4), color = new Uint8Array(count * 4), box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < q.length; i++) { const v = position[i] = q[i] * STEP, k = i % 3; if (v < box[k]) box[k] = v; if (v > box[k + 3]) box[k + 3] = v; }
  for (let i = 0; i < count; i++) {
    let x = n[i * 2], y = n[i * 2 + 1]; const z = Q - Math.abs(x) - Math.abs(y), t = z >= 0 ? 0 : z; x += x >= 0 ? t : -t; y += y >= 0 ? t : -t;
    const s = fr(32767 / fr(Math.sqrt(x * x + y * y + z * z))); normal[i * 4] = turn(fr(x * s)); normal[i * 4 + 1] = turn(fr(y * s)); normal[i * 4 + 2] = turn(fr(z * s));
    const l = c[i * 2]; color[i * 4] = l; color[i * 4 + 1] = c[i * 2 + 1]; color[i * 4 + 2] = l; color[i * 4 + 3] = 255;
  }
  return { position, normal, color, index: ix, box };
}

export function unpack(buffer) {
  const b = new Uint8Array(buffer), n = b[0] | b[1] << 8, list = JSON.parse(new TextDecoder().decode(b.subarray(2, 2 + n))), C = new Reader(b, 2 + n);
  return list.map(([name, count, corners]) => ({ name, ...finish(mesh(C, count, corners)) }));
}

// tiling concrete for the garage, 512 x 512: r broad cloud, g fine grain, b speckle
export function concrete() {
  const N = 512, d = new Uint8Array(N * N * 4), R = new Float32Array(65536).map(() => Math.random());
  const n = (x, y, p) => { const i = Math.floor(x), k = Math.floor(y), f = x - i, g = y - k, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), h = (u, v) => R[((u % p + p) % p) * 251 + ((v % p + p) % p) * 13 + p & 65535]; return (h(i, k) * (1 - a) + h(i + 1, k) * a) * (1 - b) + (h(i, k + 1) * (1 - a) + h(i + 1, k + 1) * a) * b; };
  const f = (x, y, p, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n(x * p, y * p, p); p *= 2; a *= .5; } return s; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, q = (y * N + x) * 4; d[q] = f(u, v, 6, 6) * 255; d[q + 1] = f(u, v, 40, 3) * 290; d[q + 2] = Math.random() * 255; d[q + 3] = 255; }
  return d;
}

// started as a worker by index.html, so the page stays free meanwhile: the concrete while the car is on its way, then the car
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  onmessage = e => { const car = unpack(e.data); postMessage({ car }, car.flatMap(m => [m.position.buffer, m.normal.buffer, m.color.buffer, m.index.buffer])); };
  const stone = concrete(); postMessage({ stone }, [stone.buffer]);
}
