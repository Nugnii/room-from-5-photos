// Расчёт света: node bake.js <three.min.js> <out.bin> [ключи]. Яркость в вершинах: день (небо из окна) и вечер (лампы).
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads'), os = require('os'), fs = require('fs'), path = require('path');
const EMAX = 6, LEAF = 4;
const lin = h => [1, 3, 5].map(k => { const c = parseInt(h.substr(k, 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const sab = (T, n) => new T(new SharedArrayBuffer(n * T.BYTES_PER_ELEMENT));

function buildBVH(P, I) { // I — только непрозрачные треугольники
  const n = I.length / 3, cen = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), ord = new Int32Array(n).map((_, k) => k);
  for (let t = 0; t < n; t++) for (let a = 0; a < 3; a++) { const x = P[I[t * 3] * 3 + a], y = P[I[t * 3 + 1] * 3 + a], z = P[I[t * 3 + 2] * 3 + a]; lo[t * 3 + a] = Math.min(x, y, z); hi[t * 3 + a] = Math.max(x, y, z); cen[t * 3 + a] = (lo[t * 3 + a] + hi[t * 3 + a]) / 2; }
  const nb = sab(Float32Array, n * 2 * 6), nc = sab(Int32Array, n * 2 * 2); let cnt = 1; const st = [[0, 0, n]];
  while (st.length) {
    const [node, s, e] = st.pop(), b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let k = s; k < e; k++) { const t = ord[k] * 3; for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], lo[t + a]); b[a + 3] = Math.max(b[a + 3], hi[t + a]); c[a] = Math.min(c[a], cen[t + a]); c[a + 3] = Math.max(c[a + 3], cen[t + a]); } }
    nb.set(b, node * 6); let best = null;
    if (e - s > LEAF) for (let a = 0; a < 3; a++) {
      const w = c[a + 3] - c[a]; if (w < 1e-7) continue; const K = 12, bins = Array.from({ length: K }, () => [0, 1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
      for (let k = s; k < e; k++) { const t = ord[k] * 3, q = bins[Math.min(K - 1, (cen[t + a] - c[a]) / w * K | 0)]; q[0]++; for (let d = 0; d < 3; d++) { q[1 + d] = Math.min(q[1 + d], lo[t + d]); q[4 + d] = Math.max(q[4 + d], hi[t + d]); } }
      const area = q => { const x = q[4] - q[1], y = q[5] - q[2], z = q[6] - q[3]; return x < 0 ? 0 : x * y + y * z + z * x; }, mg = (p, q) => [p[0] + q[0], Math.min(p[1], q[1]), Math.min(p[2], q[2]), Math.min(p[3], q[3]), Math.max(p[4], q[4]), Math.max(p[5], q[5]), Math.max(p[6], q[6])];
      const R = []; let acc = [0, 1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let k = K - 1; k > 0; k--) { acc = mg(acc, bins[k]); R[k] = acc; } acc = [0, 1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (let k = 0; k < K - 1; k++) { acc = mg(acc, bins[k]); const cost = acc[0] * area(acc) + R[k + 1][0] * area(R[k + 1]); if (acc[0] && R[k + 1][0] && (!best || cost < best.cost)) best = { cost, a, cut: k + 1, w, o: c[a], K }; }
    }
    if (!best) { nc[node * 2] = -s - 1; nc[node * 2 + 1] = e - s; continue; }
    let i = s, j = e - 1; while (i <= j) { const q = Math.min(best.K - 1, (cen[ord[i] * 3 + best.a] - best.o) / best.w * best.K | 0); if (q < best.cut) i++; else { const t = ord[i]; ord[i] = ord[j]; ord[j--] = t; } }
    const l = cnt, r = cnt + 1; cnt += 2; nc[node * 2] = l; nc[node * 2 + 1] = r; st.push([l, s, i], [r, i, e]);
  }
  const O = sab(Int32Array, n); O.set(ord); return { nb, nc, ord: O };
}

if (isMainThread) {
  (async () => {
    const [, , threeP, out, ...only] = process.argv; const S = require('./scene.js')(require(path.resolve(threeP)));
    const head = {}, parts = []; let off = 0;
    for (const key of only.length ? only : S.keys) {
      const t0 = Date.now(), sc = S.build(key), nv = sc.nv, P = sab(Float32Array, nv * 3), N = sab(Float32Array, nv * 3), C = sab(Float32Array, nv * 3), alb = sab(Float32Array, nv * 3), em = sab(Float32Array, nv * 2), dbl = sab(Uint8Array, nv); let base = 0; const idx = [], all = [];
      for (const b of sc.list) {
        const m = S.MATS[b.mat], k = b.p.length / 3; P.set(b.p, base * 3); N.set(b.n, base * 3); const a = lin(m.avg || m.c), skip = ['bulb', 'led', 'paper', 'panel', 'panelOn'].includes(b.mat) || m.alpha;
        for (let v = base; v < base + k; v++) { alb.set(a.map(x => x * (m.t ? .9 : 1) * (m.m ? .6 : 1)), v * 3); if (m.em && b.mat === 'screen') { em[v * 2] = m.em[0]; em[v * 2 + 1] = m.em[1]; } dbl[v] = m.d ? 1 : 0; }
        for (const q of b.i) { all.push(q + base); if (!skip) idx.push(q + base); } base += k;
      }
      const cnt = new Float32Array(nv); for (let t = 0; t < all.length; t += 3) for (let a = 0; a < 3; a++) { const x = (P[all[t] * 3 + a] + P[all[t + 1] * 3 + a] + P[all[t + 2] * 3 + a]) / 3; for (let j = 0; j < 3; j++) { C[all[t + j] * 3 + a] += x; if (!a) cnt[all[t + j]]++; } }
      for (let v = 0; v < nv; v++) for (let a = 0; a < 3; a++) C[v * 3 + a] = P[v * 3 + a] + (C[v * 3 + a] / (cnt[v] || 1) - P[v * 3 + a]) * .12 + N[v * 3 + a] * .0025;
      const I = sab(Int32Array, idx.length); I.set(idx); const bvh = buildBVH(P, I);
      const A = sab(Float32Array, nv * 6), Bf = sab(Float32Array, nv * 6), Dir = sab(Float32Array, nv * 6), ctr = sab(Int32Array, 1);
      const now = key === 'now', wd = { P, N, C, alb, em, dbl, I, ...bvh, A, Bf, Dir, ctr, nv, lights: sc.lights, room: S.ROOM, panel: now ? [1.5, 10] : [1.6, .0] };
      const ws = Array.from({ length: Math.max(2, os.cpus().length - 1) }, () => new Worker(__filename, { workerData: wd }));
      const pass = k => { Atomics.store(ctr, 0, 0); return Promise.all(ws.map(w => new Promise(r => { w.once('message', r); w.postMessage(k); }))); };
      await pass(0); A.set(Dir); for (let k = 1; k <= 4; k++) { await pass(k); A.set(Bf); } ws.forEach(w => w.terminate());
      const o = new Uint8Array(nv * 6); for (let c = 0; c < 6; c++) for (let v = 0; v < nv; v++) o[c * nv + v] = Math.max(0, Math.min(255, Math.round(Math.cbrt(A[v * 6 + c] / EMAX) * 255)));
      head[key] = { nv, hash: sc.hash, off }; off += o.length; parts.push(Buffer.from(o)); console.log(key, 'вершин', nv, 'треуг.', all.length / 3, 'сек', ((Date.now() - t0) / 1000).toFixed(1));
    }
    fs.writeFileSync(out, Buffer.concat(parts)); fs.writeFileSync(out + '.json', JSON.stringify(head));
  })();
} else {
  const { P, N, C, alb, em, dbl, I, nb, nc, ord, A, Bf, Dir, ctr, nv, lights, room, panel } = workerData;
  const st = new Int32Array(128), hit = { t: 0, tri: -1, u: 0, v: 0, back: false };
  function trace(ox, oy, oz, dx, dy, dz, tmax, any) {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0, best = tmax; hit.tri = -1; st[sp++] = 0;
    while (sp) {
      const n = st[--sp], o = n * 6; let a = (nb[o] - ox) * ix, b = (nb[o + 3] - ox) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a; a = (nb[o + 1] - oy) * iy; b = (nb[o + 4] - oy) * iy; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; a = (nb[o + 2] - oz) * iz; b = (nb[o + 5] - oz) * iz; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b;
      if (t1 < 0 || t0 > t1 || t0 > best) continue;
      const l = nc[n * 2]; if (l > 0) {
        const r = nc[n * 2 + 1], ax = Math.abs(dx) > Math.abs(dy) ? (Math.abs(dx) > Math.abs(dz) ? 0 : 2) : (Math.abs(dy) > Math.abs(dz) ? 1 : 2), dd = ax === 0 ? dx : ax === 1 ? dy : dz, cl = nb[l * 6 + ax] + nb[l * 6 + ax + 3], cr = nb[r * 6 + ax] + nb[r * 6 + ax + 3];
        if ((cl < cr) === (dd > 0)) { st[sp++] = r; st[sp++] = l; } else { st[sp++] = l; st[sp++] = r; } continue;
      }
      const s = -l - 1, e = s + nc[n * 2 + 1];
      for (let k = s; k < e; k++) {
        const t = ord[k] * 3, i0 = I[t] * 3, i1 = I[t + 1] * 3, i2 = I[t + 2] * 3, x0 = P[i0], y0 = P[i0 + 1], z0 = P[i0 + 2], e1x = P[i1] - x0, e1y = P[i1 + 1] - y0, e1z = P[i1 + 2] - z0, e2x = P[i2] - x0, e2y = P[i2 + 1] - y0, e2z = P[i2 + 2] - z0;
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-12 && det < 1e-12) continue; const inv = 1 / det, tx = ox - x0, ty = oy - y0, tz = oz - z0, u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const d = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (d > 1e-4 && d < best) { if (any) { hit.tri = t; return true; } best = d; hit.t = d; hit.tri = t; hit.u = u; hit.v = v; hit.back = det < 0; }
      }
    }
    return hit.tri >= 0;
  }
  let seed = 1; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const Zp = -room.d - .155, sky = (y) => { if (y < -.02) return [1.5, 1.45, 1.35]; const k = Math.min(1, Math.max(0, y) * 2.2), lowv = y < .14 ? .6 : 1; return [(8.6 - 2.2 * k) * lowv, (8.5 - 1.2 * k) * lowv, (8.3 + .6 * k) * lowv]; };
  function direct(v) {
    const ox = C[v * 3], oy = C[v * 3 + 1], oz = C[v * 3 + 2], nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2], r = [0, 0, 0, 0, 0, 0]; seed = 13;
    const K = 18, KY = 11, jx = .37, jy = .71;
    for (let a = 0; a < K; a++) for (let b = 0; b < KY; b++) {
      const x = room.winX + room.winW * ((a + (jx + b * .618) % 1) / K), y = room.sill + room.winH * ((b + (jy + a * .618) % 1) / KY); let dx = x - ox, dy = y - oy, dz = Zp - oz; const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d;
      const cs = nx * dx + ny * dy + nz * dz; if (cs <= 0 || dz >= -1e-3) continue; if (trace(ox, oy, oz, dx, dy, dz, d, true)) continue;
      const w = cs * -dz / (d2 + .002) * (room.winW * room.winH / (K * KY)) / Math.PI, L = sky(dy); r[0] += L[0] * w; r[1] += L[1] * w; r[2] += L[2] * w; r[3] += .16 * w; r[4] += .24 * w; r[5] += .42 * w;
    }
    for (const t of [1.4, 2.65, 3.9]) for (let k = 0; k < 16; k++) {
      const x = 1.8 + ((k % 8 + .5) / 8 - .5) * 1.17, z = -t + ((k >> 3) - .5) * .135; let dx = x - ox, dy = room.h - .058 - oy, dz = z - oz; const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d; const cs = nx * dx + ny * dy + nz * dz; if (cs <= 0 || dy <= 0) continue; if (trace(ox, oy, oz, dx, dy, dz, d - .003, true)) continue;
      const w = cs * dy / (d2 + .002) * (.316 / 16) / Math.PI; for (let c = 0; c < 3; c++) { r[c] += panel[0] * w * [1, .98, .94][c]; r[3 + c] += panel[1] * w * [1, .96, .88][c]; }
    }
    for (const l of lights) for (let k = 0; k < 10; k++) {
      let a, b, c; do { a = rnd() * 2 - 1; b = rnd() * 2 - 1; c = rnd() * 2 - 1; } while (a * a + b * b + c * c > 1); let dx = l.p[0] + a * l.r - ox, dy = l.p[1] + b * l.r - oy, dz = l.p[2] + c * l.r - oz; const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d; const cs = nx * dx + ny * dy + nz * dz; if (cs <= 0) continue; if (trace(ox, oy, oz, dx, dy, dz, d - .005, true)) continue; const w = cs / (d2 + .02) / 10;
      for (let q = 0; q < 3; q++) { r[3 + q] += l.rgb[q] * w * (l.day ? .4 : 1); r[q] += l.rgb[q] * w * (l.day ? 1 : .18); }
    }
    Dir.set(r, v * 6);
  }
  function gather(v, pass) {
    const ox = C[v * 3], oy = C[v * 3 + 1], oz = C[v * 3 + 2], nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2], r = [0, 0, 0, 0, 0, 0]; seed = 7;
    const s = nz >= 0 ? 1 : -1, q = -1 / (s + nz), b = nx * ny * q, t1 = [1 + s * nx * nx * q, s * b, -s * nx], t2 = [b, s + ny * ny * q, -ny], K = pass < 4 ? 14 : 24, KP = pass < 4 ? 20 : 32, j1 = rnd(), j2 = rnd();
    for (let a = 0; a < K; a++) for (let c = 0; c < KP; c++) {
      const u1 = (a + (j1 + c * .618) % 1) / K, ph = (c + (j2 + a * .618) % 1) / KP * 6.283185, rr = Math.sqrt(u1), x = rr * Math.cos(ph), y = rr * Math.sin(ph), z = Math.sqrt(1 - u1);
      if (!trace(ox, oy, oz, t1[0] * x + t2[0] * y + nx * z, t1[1] * x + t2[1] * y + ny * z, t1[2] * x + t2[2] * y + nz * z, 20, false)) continue;
      const i0 = I[hit.tri], i1 = I[hit.tri + 1], i2 = I[hit.tri + 2]; if (hit.back && !dbl[i0]) continue; const w0 = 1 - hit.u - hit.v, w1 = hit.u, w2 = hit.v;
      for (let k = 0; k < 6; k++) r[k] += alb[i0 * 3 + k % 3] * ((A[i0 * 6 + k] * w0 + A[i1 * 6 + k] * w1 + A[i2 * 6 + k] * w2) + em[i0 * 2 + (k > 2 ? 1 : 0)]);
    }
    for (let k = 0; k < 6; k++) Bf[v * 6 + k] = Dir[v * 6 + k] + r[k] / (K * KP);
  }
  parentPort.on('message', k => { for (;;) { const s = Atomics.add(ctr, 0, 256); if (s >= nv) break; for (let v = s; v < Math.min(nv, s + 256); v++) k === 0 ? direct(v) : gather(v, k); } parentPort.postMessage(1); });
}
