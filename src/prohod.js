// node prohod.js — проверка всех вариантов: размеры предметов по карточкам (razmery, допуск 2 см), геометрия цела, проходы не уже MIN, когда все сидят, предметы комнаты сходятся со сметой (tovary.json). Код 1, если что-то не так.
const MIN = 60, DIR = process.argv[2] || __dirname, TOV = require(DIR + '/tovary.json'), S = require(DIR + '/scene.js')(require(__dirname + '/three.min.js')), W = 360, H = 482, INF = 1e9;
const DOPUSK = 2, BEZ = ['servis', 'kruzhka', 'pribory', 'stakany', 'chaynik', 'mik_v', 'lagan_v', 'farba_n', 'farba_z']; // в комнате не отдельные предметы
let bad = 0; const fail = m => { console.log('  ✗ ' + m); bad++; };

function occupied(list) { // сетка 1 см по геометрии от 6 см до 1,2 м; ковры и потолок не мешают
  const o = new Uint8Array(W * H);
  for (const b of list) {
    if (b.layer === 'top:') continue;
    for (let t = 0; t < b.i.length; t += 3) {
      const [A, B, C] = [0, 1, 2].map(q => b.p.subarray(b.i[t + q] * 3, b.i[t + q] * 3 + 3));
      if (Math.max(A[1], B[1], C[1]) < .06 || Math.min(A[1], B[1], C[1]) > 1.2) continue;
      const n = Math.ceil(Math.max(Math.hypot(A[0] - B[0], A[2] - B[2]), Math.hypot(B[0] - C[0], B[2] - C[2]), Math.hypot(A[0] - C[0], A[2] - C[2])) / .005) + 1;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
        const a = i / n, c = j / n, e = 1 - a - c, y = a * A[1] + c * B[1] + e * C[1];
        const x = Math.floor((a * A[0] + c * B[0] + e * C[0]) * 100), z = Math.floor(-(a * A[2] + c * B[2] + e * C[2]) * 100);
        if (y > .06 && y < 1.2 && x >= 0 && x < W && z >= 0 && z < H) o[z * W + x] = 1;
      }
    }
  }
  for (let y = 0; y < H; y++) o[y * W] = o[y * W + W - 1] = 1; for (let x = 0; x < W; x++) o[x] = o[(H - 1) * W + x] = 1;
  return o;
}
// квадрат расстояния до ближайшего препятствия (Фельценшвальб, два прохода)
function dist(o) {
  const d = Float64Array.from(o, v => v ? 0 : INF), run = (n, at, set) => {
    const f = [], v = new Int32Array(n), z = new Float64Array(n + 1); for (let q = 0; q < n; q++) f.push(at(q)); let m = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let s; while ((s = (f[q] + q * q - f[v[m]] - v[m] * v[m]) / (2 * q - 2 * v[m])) <= z[m]) m--; v[++m] = q; z[m] = s; z[m + 1] = INF; }
    m = 0; for (let q = 0; q < n; q++) { while (z[m + 1] < q) m++; set(q, (q - v[m]) ** 2 + f[v[m]]); }
  };
  for (let x = 0; x < W; x++) run(H, q => d[q * W + x], (q, v) => d[q * W + x] = v);
  for (let y = 0; y < H; y++) run(W, q => d[y * W + q], (q, v) => d[y * W + q] = v);
  return d;
}
// самое узкое место лучшего пути от двери до (x, t); wall — закрытый отрезок [x0, x1, t], чтобы мерить одну сторону стола
function width(occ, x, t, wall) {
  const o = occ.slice(); if (wall) for (let q = wall[0] * 100 | 0; q < Math.min(W, wall[1] * 100); q++) o[Math.round(wall[2] * 100) * W + q] = 1;
  const d = dist(o), best = new Float64Array(W * H).fill(-1), from = new Int32Array(W * H).fill(-1), B = Array.from({ length: 400 }, () => []), w = i => Math.sqrt(d[i]) * 2, s = 60 * W + 184, put = (i, v) => { best[i] = v; B[Math.min(399, v | 0)].push(i); };
  put(s, w(s));
  for (let q = 399; q >= 0; q--) while (B[q].length) { const i = B[q].pop(); if (Math.min(399, best[i] | 0) !== q) continue; for (const j of [i - 1, i + 1, i - W, i + W]) { const c = Math.min(best[i], w(j)); if (!o[j] && c > best[j] + 1e-9) { from[j] = i; put(j, c); } } }
  const end = Math.round(t * 100) * W + Math.round(x * 100); let m = end; for (let j = end; j >= 0; j = from[j]) if (w(j) <= w(m)) m = j;
  return [Math.round(best[end]), ((m % W) / 100).toFixed(2), ((m / W | 0) / 100).toFixed(2)];
}

console.log('размеры предметов'); for (const [c, kart, est] of S.razmery()) if (kart.some((v, i) => v !== null && Math.abs(est[i] - v) > DOPUSK)) fail(`${c}: карточка ${kart.map(v => v ?? '–').join(' × ')}, в 3D ${est.join(' × ')} см`);
for (const k of S.keys) {
  if (k === 'now') continue; const r = S.build(k), nan = r.list.filter(b => b.p.some(Number.isNaN)).map(b => b.mat); console.log(k);
  if (nan.length) { fail('битая геометрия: ' + nan); continue; }
  const occ = occupied(r.list); if (!r.puti.length) fail('путей нет');
  for (const [name, x, t, wall] of r.puti) { const [v, mx, mt] = width(occ, x, t, wall); console.log(`  ${name}: ${v} см (узко у x ${mx}, от двери ${mt})`); if (v < MIN) fail('уже ' + MIN + ' см'); }
  for (const [x1, t1, x2, t2] of r.gaps) { // подпись на плане = свободное место в полосе 60 см вдоль этой линии
    const hor = t1 === t2, X = Math.round((x1 + x2) * 50), Z = Math.round((t1 + t2) * 50), L = hor ? W : H; if (!hor && x1 !== x2) { fail('подпись на плане наискосок, проверить нечем'); continue; }
    const zan = q => { const p = (hor ? X : Z) + q; if (p < 1 || p >= L - 1) return true; for (let j = -30; j <= 30; j++) { const m = (hor ? Z : X) + j; if (m > 0 && m < (hor ? H : W) - 1 && occ[hor ? m * W + p : p * W + m]) return true; } return false; }; let a = 0, b = 0; while (!zan(a - 1)) a--; while (!zan(b + 1)) b++;
    const est = b - a + 1, pod = Math.round(Math.hypot(x2 - x1, t2 - t1) * 100); if (Math.abs(est - pod) > DOPUSK) fail(`подпись на плане ${pod} см (${hor ? 'от двери ' + t1 : 'x ' + x1}), на деле ${est}: от ${(((hor ? X : Z) + a) / 100).toFixed(2)} до ${(((hor ? X : Z) + b + 1) / 100).toFixed(2)}`);
  }
  if (!TOV.v[k]) continue; // v4b — та же мебель, что v4
  const est = {}, room = {}; for (const sec of Object.values(TOV.v[k])) for (const [c, q] of sec) est[c] = (est[c] || 0) + q;
  for (const i of r.items) if (i.codes && i.list) for (const [c, q] of i.codes) room[c] = (room[c] || 0) + q * (i.codes.length === 1 && q === 1 ? i.qty : 1);
  for (const c of new Set([...Object.keys(est), ...Object.keys(room)])) if (!BEZ.includes(c) && est[c] !== room[c]) fail(`${c}: в смете ${est[c] || 0}, в комнате ${room[c] || 0}`);
}
console.log(bad ? 'ОШИБОК ' + bad : 'всё сходится'); process.exit(bad ? 1 : 0);
