// Комната: метры, x — от левой стены, t — от двери к окну (мир: z = -t), y — вверх.
// Один и тот же код строит сцену в node (расчёт света, bake.js) и в браузере — порядок вершин обязан совпасть.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = T => factory(T, require('./tovary.json'));
  else root.makeScene = factory(root.THREE, root.TOVARY);
})(typeof self !== 'undefined' ? self : this, function (THREE, TOV) {
  const zl = x => (Math.round(x * 100) / 100).toFixed(2).replace('.00', '').replace('.', ',').replace(/(\d)(?=\d{3}(,|$))/, '$1 ') + ' zł', sum = list => list.reduce((a, [c, q]) => a + TOV.t[c][2] * q, 0);
  const ROOM = { w: 3.6, d: 4.82, h: 2.55, doorX: 1.42, doorW: 0.8, doorH: 2.02, winX: 0.62, winW: 2.35, sill: 0.88, winH: 1.42 };
  const V3 = THREE.Vector3, D2R = Math.PI / 180;
  const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // c — цвет, r — шероховатость, t — фактура (серый множитель), s — метров на повтор, img — картинка, d — двусторонний, em — светится [день, вечер]
  const MATS = {
    wall: { c: '#f5f4f2', r: .95 }, ceil: { c: '#f7f6f5', r: .95 }, tile: { c: '#75716d', r: .42, t: 'tile', s: 1.2 }, skirt: { c: '#3c3a39', r: .5 },
    plastic: { c: '#f2f2f0', r: .35 }, door: { c: '#d9d8d5', r: .5 }, steel: { c: '#b9bbbd', r: .3, m: 1 }, black: { c: '#1d1d1f', r: .5 }, glassBlack: { c: '#0c0d10', r: .08 },
    chrome: { c: '#d4d6d8', r: .12, m: 1 }, brass: { c: '#b8914f', r: .28, m: 1 }, panel: { c: '#ffffff', r: .6, em: [.9, 0] }, panelOn: { c: '#ffffff', r: .6, em: [.9, 1.6] },
    oak: { c: '#d3b48a', r: .5, t: 'wood', s: .9 }, oakDark: { c: '#b48d5f', r: .5, t: 'wood', s: .9 }, walnut: { c: '#7b5437', r: .42, t: 'wood', s: .9 },
    white: { c: '#f0efec', r: .42 }, sage: { c: '#93a38d', r: .55 }, linen: { c: '#d9d2c5', r: .95, t: 'fabric', s: .22 }, linenL: { c: '#eae6dc', r: .95, t: 'fabric', s: .22, d: 1 },
    greyF: { c: '#b4b1a8', r: .95, t: 'fabric', s: .22 }, sageF: { c: '#8b9c84', r: .95, t: 'fabric', s: .22 }, jute: { c: '#c9b48e', r: 1, t: 'jute', s: .3 }, wool: { c: '#e6dfd0', r: 1, t: 'boucle', s: .2 },
    navy: { c: '#1b245f', r: .85 }, navy2: { c: '#22346a', r: .6 }, navyF: { c: '#1b2c60', r: .95, t: 'fabric', s: .22 }, green: { c: '#33c831', r: .7 }, sky: { c: '#0ba1f3', r: .7 },
    greenF: { c: '#4f9a5c', r: .95, t: 'fabric', s: .22 }, skyF: { c: '#4a92c0', r: .95, t: 'fabric', s: .22 }, paleF: { c: '#dfe4ec', r: .95, t: 'fabric', s: .22 }, navyRug: { c: '#2b3c70', r: 1, t: 'boucle', s: .2 },
lagS: { c: '#c9cccd', r: .4 }, lagD: { c: '#eceeef', r: .3 }, knoxD: { c: '#c2a06c', r: .5, t: 'wood', s: .9 }, knoxT: { c: '#c8a176', r: .5, t: 'wood', s: .9 }, tarsO: { c: '#b98e68', r: .5, t: 'wood', s: .9 }, tonO: { c: '#c9a263', r: .5, t: 'wood', s: .9 }, mitT: { c: '#cfb08a', r: .5, t: 'wood', s: .9 }, lavP: { c: '#e8d3ae', r: .55, t: 'wood', s: .9 }, lagO: { c: '#d8c2a4', r: .5, t: 'wood', s: .9 }, kalO: { c: '#ddcdb6', r: .5, t: 'wood', s: .9 }, ravW: { c: '#efe1bd', r: .55, t: 'wood', s: .9 }, lauW: { c: '#c79c6d', r: .5, t: 'wood', s: .9 }, flavL: { c: '#cba473', r: .5, t: 'wood', s: .9 }, dalW: { c: '#2a2a2b', r: .5 }, olov: { c: '#d5d6d0', r: .4 }, mitG: { c: '#8fa797', r: .6 },
    flavN: { c: '#17324f', r: .85, t: 'fabric', s: .3 }, flavB: { c: '#a09080', r: .9, t: 'fabric', s: .25 }, tonS: { c: '#c9c2b6', r: .95, t: 'fabric', s: .2 }, kryF: { c: '#48697b', r: .95, t: 'fabric', s: .18 }, kryL: { c: '#2f6583', r: .5 }, lilleF: { c: '#34609a', r: .95, t: 'boucle', s: .16 }, dyvF: { c: '#c9bca9', r: .95, t: 'boucle', s: .12 }, dyvB: { c: '#a3947f', r: .9 }, gullF: { c: '#64735f', r: .95, t: 'fabric', s: .22 }, saltF: { c: '#a3a29d', r: .95, t: 'fabric', s: .16 }, gloF: { c: '#454648', r: .95, t: 'fabric', s: .2 }, pufF: { c: '#9a9c9d', r: .95, t: 'fabric', s: .14 }, landR: { c: '#39434e', r: 1, t: 'jute', s: .22 }, lohR: { c: '#a18a72', r: 1, t: 'jute', s: .22 }, tipR: { c: '#8d8c88', r: 1, t: 'fabric', s: .16 }, lauA: { c: '#f4f1ea', r: .9, d: 1, em: [0, .9] }, kasG: { c: '#7c8182', r: .75 }, kasB: { c: '#6a5f53', r: .35 }, ginC: { c: '#cfc8b6', r: .95, t: 'fabric', s: .22, d: 1 }, rolW: { c: '#f3f3f1', r: .9 }, chaS: { c: '#b9bbbd', r: .3, m: 1 }, ficL: { c: '#2f4d35', r: .45, d: 1 }, ficL2: { c: '#5a6b3f', r: .45, d: 1 }, strL: { c: '#4d7f43', r: .5, d: 1 }, strS: { c: '#6f8f4e', r: .6 }, fis1: { c: '#ffffff', r: .8, img: 'fis1', avg: '#d9c8a8' }, fis2: { c: '#ffffff', r: .8, img: 'fis2', avg: '#e6dfc4' }, ziel: { c: '#4d7258', r: .92 },
    beigeF: { c: '#c9bba6', r: .95, t: 'fabric', s: .22 }, panG: { c: '#2f4238', r: .95, t: 'fabric', s: .22 }, panS: { c: '#2c5560', r: .95, t: 'fabric', s: .22 },
    clay: { c: '#b4795d', r: .92 }, cognac: { c: '#8a5535', r: .5, t: 'leather', s: .35 }, dark: { c: '#37322d', r: .55 }, rust: { c: '#8c5440', r: .95, t: 'fabric', s: .22 }, ochre: { c: '#bd9850', r: .95, t: 'fabric', s: .22 }, cream: { c: '#ece2cf', r: .95, t: 'boucle', s: .2 },
    forest: { c: '#45604f', r: .92 }, felt: { c: '#2b2a28', r: 1 }, mossF: { c: '#6b7a52', r: .95, t: 'fabric', s: .22 }, beigeB: { c: '#ddd3c1', r: 1, t: 'boucle', s: .2 }, olive: { c: '#59644a', r: .6 },
    leaf: { c: '#3f6b35', r: .6, d: 1 }, leaf2: { c: '#5c8a45', r: .6, d: 1 }, leafDark: { c: '#2d5230', r: .5, d: 1 }, trunk: { c: '#6d5540', r: .9 }, soil: { c: '#3a2c22', r: 1 }, terra: { c: '#b06a48', r: .8 }, potW: { c: '#e8e4dc', r: .6 }, potG: { c: '#6f6f6b', r: .8 },
    paper: { c: '#f6efe0', r: .9, d: 1, em: [0, .9] }, bulb: { c: '#ffe2b0', r: .5, em: [.3, 5] }, shadeB: { c: '#232222', r: .5, d: 1 }, shadeBr: { c: '#b8914f', r: .3, m: 1, d: 1 }, led: { c: '#ffe9c8', r: .5, em: [.6, 3] },
    ceramic: { c: '#efece5', r: .25 }, mug2: { c: '#7f9a94', r: .25 }, book1: { c: '#9c3f2f', r: .8 }, book2: { c: '#2d4a6b', r: .8 }, book3: { c: '#d8c79b', r: .8 }, book4: { c: '#3f5c4a', r: .8 }, book5: { c: '#c98a3c', r: .8 },
    screen: { c: '#ffffff', r: .3, img: 'screen', em: [.55, .55], avg: '#3a4680' }, logo: { c: '#ffffff', r: .8, img: 'logo', avg: '#6a82b0', alpha: 1 },
    cardboard: { c: '#a98a63', r: .9 }, apple: { c: '#b8392d', r: .4 }, lemon: { c: '#e2b93b', r: .5 }, coffee: { c: '#3a2416', r: .3 },
  };

  class Builder {
    constructor() { this.buckets = {}; this.M = new THREE.Matrix4(); this.items = []; this.lights = []; this.layer = ''; this.bb = null; }
    at(x, y, z, ry, fn, rx = 0, rz = 0) {
      const old = this.M;
      this.M = old.clone().multiply(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * D2R, ry * D2R, rz * D2R, 'YXZ')), new V3(1, 1, 1)));
      fn(); this.M = old;
    }
    // позиция в комнате: x от левой стены, t от двери
    put(x, t, ry, fn, y = 0) { this.at(x, y, -t, ry, fn); }
    item(name, dims, note, fn, o = {}) {
      this.bb = new THREE.Box3(); fn();
      this.items.push({ name, dims, note, box: this.bb, solid: o.solid !== false, list: o.list !== false, qty: o.qty || 1, col: o.foot && new THREE.Box3(new V3(o.foot[0] - o.foot[2], 0, -o.foot[1] - o.foot[2]), new V3(o.foot[0] + o.foot[2], 1, -o.foot[1] + o.foot[2])) }); this.bb = null;
    }
    // g: {p:[[x,y,z]..], n:[..], uv:[..], i:[a,b,c..]} — индексная сетка, дробится до ребра L (деление самого длинного ребра, без щелей)
    add(mat, g, L = .1) {
      const key = this.layer + mat, b = this.buckets[key] || (this.buckets[key] = { mat, layer: this.layer, p: [], n: [], uv: [], i: [], r: [] });
      const base = b.p.length / 3, p = g.p.slice(), n = g.n.slice(), uv = g.uv.slice(), mid = new Map(), out = [];
      const L2 = L * L * 1.000001, eps = 1.000001;
      const d2 = (a, c) => { const A = p[a], C = p[c], x = A[0] - C[0], y = A[1] - C[1], z = A[2] - C[2]; return x * x + y * y + z * z; };
      const mp = (a, c) => {
        const k = a < c ? a * 4194304 + c : c * 4194304 + a; let m = mid.get(k);
        if (m === undefined) {
          m = p.length; const A = p[a], C = p[c], N = n[a], O = n[c], U = uv[a], W = uv[c];
          p.push([(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2]);
          let x = N[0] + O[0], y = N[1] + O[1], z = N[2] + O[2]; const l = Math.sqrt(x * x + y * y + z * z) || 1; n.push([x / l, y / l, z / l]);
          uv.push([(U[0] + W[0]) / 2, (U[1] + W[1]) / 2]); mid.set(k, m);
        }
        return m;
      };
      const st = []; for (let k = 0; k < g.i.length; k += 3) st.push(g.i[k], g.i[k + 1], g.i[k + 2]);
      while (st.length) {
        const c = st.pop(), bb = st.pop(), a = st.pop(), ab = d2(a, bb), bc = d2(bb, c), ca = d2(c, a);
        let e = 0, m = ab; if (bc > m * eps) { e = 1; m = bc; } if (ca > m * eps) { e = 2; m = ca; }
        if (m <= L2) out.push(a, bb, c);
        else if (e === 0) { const q = mp(a, bb); st.push(a, q, c, q, bb, c); }
        else if (e === 1) { const q = mp(bb, c); st.push(a, bb, q, a, q, c); }
        else { const q = mp(c, a); st.push(a, bb, q, q, bb, c); }
      }
      const v = new V3(), nm = new THREE.Matrix3().setFromMatrix4(this.M);
      for (let k = 0; k < p.length; k++) {
        v.set(...p[k]).applyMatrix4(this.M); b.p.push(v.x, v.y, v.z); if (this.bb) this.bb.expandByPoint(v);
        v.set(...n[k]).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); b.uv.push(uv[k][0], uv[k][1]);
      }
      const s0 = b.i.length / 3; for (const k of out) b.i.push(base + k); if (this.bb) b.r.push([s0, b.i.length / 3, this.items.length]);
    }
    // товар из каталога: имя, размер, магазин и цена берутся оттуда; codes — из каких строк сметы собран предмет
    tov(code, fn, o = {}) {
      const codes = o.codes || [[code, 1]], one = codes.length === 1 && codes[0][1] === 1, [name, dims, price, shop] = TOV.t[code];
      this.item(o.name || name, o.dims || dims, o.note || `${shop}, ${zl(one ? price : sum(codes))}${one && (o.qty || 1) > 1 ? ' за штуку' : ''}`, fn, o); Object.assign(this.items[this.items.length - 1], { codes, url: TOV.t[code][5] });
    }
    light(x, y, z, rgb, r = .03, eveningOnly = true) { const v = new V3(x, y, z).applyMatrix4(this.M); this.lights.push({ p: [v.x, v.y, v.z], rgb, r, day: !eveningOnly }); }
  }

  // ---------- примитивы ----------
  const G = {
    grid(a, b, c, d, step) {
      const A = new V3(...a), B = new V3(...b), D = new V3(...d), n = B.clone().sub(A).cross(D.clone().sub(A)).normalize(), N = [n.x, n.y, n.z], w = B.distanceTo(A), h = D.distanceTo(A);
      const ks = l => { const e = [0, .012, .03, .06].filter(x => x < l / 2 - .02), o = e.slice(), r = l - 2 * e[e.length - 1], m = Math.max(1, Math.ceil(r / step - 1e-6)); for (let k = 1; k <= m; k++) o.push(e[e.length - 1] + r * k / m); for (let k = e.length - 2; k >= 0; k--) o.push(l - e[k]); return o; };
      const X = ks(w), Y = ks(h), g = { p: [], n: [], uv: [], i: [] }, W = X.length, e1 = B.sub(A).divideScalar(w), e2 = D.sub(A).divideScalar(h);
      for (const y of Y) for (const x of X) { g.p.push([A.x + e1.x * x + e2.x * y, A.y + e1.y * x + e2.y * y, A.z + e1.z * x + e2.z * y]); g.n.push(N); g.uv.push([x, y]); }
      for (let j = 0; j + 1 < Y.length; j++) for (let k = 0; k + 1 < W; k++) { const p = j * W + k; g.i.push(p, p + 1, p + W + 1, p, p + W + 1, p + W); }
      return g;
    },
    quad(a, b, c, d, uvs) {
      const A = new V3(...a), B = new V3(...b), D = new V3(...d), n = B.clone().sub(A).cross(D.clone().sub(A)).normalize(), w = B.distanceTo(A), h = D.distanceTo(A), N = [n.x, n.y, n.z];
      return { p: [a, b, c, d], n: [N, N, N, N], uv: uvs || [[0, 0], [w, 0], [w, h], [0, h]], i: [0, 1, 2, 0, 2, 3] };
    },
    // коробка со скруглением: низ по центру в (0,y0,0)
    rbox(w, h, d, r = .004, s = 1, deform) {
      const H = [w / 2, h / 2, d / 2]; r = Math.min(r, H[0] * .99, H[1] * .99, H[2] * .99);
      const long = w >= h && w >= d ? 0 : h >= d ? 1 : 2, g = { p: [], n: [], uv: [], i: [] };
      const list = k => { const a = []; for (let j = 0; j <= s; j++) a.push(-H[k] + r * (1 - Math.tan((1 - j / s) * Math.PI / 4))); a[0] = -H[k]; const e = []; for (let j = 0; j <= s; j++) e.push(-a[s - j]); if (deform) { const inn = a[s], m = deform.n || 6; for (let j = 1; j < m; j++) a.push(inn + (-inn - inn) * j / m); } return a.concat(e); };
      const Ls = [list(0), list(1), list(2)];
      for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
        const u = (ax + 1) % 3, v = (ax + 2) % 3, A = Ls[u], B = Ls[v], base = g.p.length;
        for (const bv of B) for (const au of A) {
          const p = [0, 0, 0]; p[ax] = sg * H[ax]; p[u] = au; p[v] = bv;
          const q = p.map((x, k) => Math.max(-(H[k] - r), Math.min(H[k] - r, x))), dd = p.map((x, k) => x - q[k]), l = Math.hypot(...dd) || 1;
          const n = dd.map(x => x / l); g.p.push(q.map((x, k) => x + n[k] * r)); g.n.push(n);
          g.uv.push(u === long || (v !== long && u < v) ? [au, bv] : [bv, au]);
        }
        const W = A.length;
        for (let j = 0; j + 1 < B.length; j++) for (let k = 0; k + 1 < W; k++) { const a = base + j * W + k; sg > 0 ? g.i.push(a, a + 1, a + W + 1, a, a + W + 1, a + W) : g.i.push(a, a + W + 1, a + 1, a, a + W, a + W + 1); }
      }
      if (deform) { g.p = g.p.map(p => deform.f(p, H)); normals(g); }
      for (const p of g.p) p[1] += h / 2;
      return g;
    },
    cushion(w, h, d, r, puff) { return G.rbox(w, h, d, r, 3, { n: 5, f: (p, H) => { const k = (1 - (p[0] / H[0]) ** 2) * (1 - (p[2] / H[2]) ** 2); return [p[0], p[1] + (p[1] > 0 ? puff : -puff * .3) * Math.max(0, k) * Math.abs(p[1]) / H[1], p[2]]; } }); },
    pillow(w, h, t) { return G.rbox(w, h, t, t * .45, 3, { n: 6, f: (p, H) => { const u = p[0] / H[0], v = p[1] / H[1], k = Math.max(.18, (1 - u * u * .85) * (1 - v * v * .85)); const q = 1 - .06 * (u * u * (1 - v * v) + v * v * (1 - u * u)) * 0 - .05 * ((1 - u * u) * v * v + (1 - v * v) * u * u); return [p[0] * q, p[1] * q, p[2] * k * 1.25]; } }); },
    lathe(prof, seg = 28) {
      const g = { p: [], n: [], uv: [], i: [] }, m = prof.length, sn = [];
      for (let k = 0; k + 1 < m; k++) { const dx = prof[k + 1][0] - prof[k][0], dy = prof[k + 1][1] - prof[k][1], l = Math.hypot(dx, dy) || 1; sn.push([dy / l, -dx / l]); }
      let len = 0;
      for (let k = 0; k + 1 < m; k++) {
        const N = (a, b) => { if (b < 0 || b >= sn.length) return sn[a]; const dt = sn[a][0] * sn[b][0] + sn[a][1] * sn[b][1]; if (dt < .6) return sn[a]; const x = sn[a][0] + sn[b][0], y = sn[a][1] + sn[b][1], l = Math.hypot(x, y); return [x / l, y / l]; };
        const flat = Math.abs(prof[k + 1][1] - prof[k][1]) < 1e-6, n0 = N(k, k - 1), n1 = N(k, k + 1), sl = Math.hypot(prof[k + 1][0] - prof[k][0], prof[k + 1][1] - prof[k][1]), base = g.p.length, R = Math.max(prof[k][0], prof[k + 1][0]);
        for (const [q, nn, v] of [[prof[k], n0, len], [prof[k + 1], n1, len + sl]]) for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); g.p.push([q[0] * c, q[1], q[0] * s]); g.n.push([nn[0] * c, nn[1], nn[0] * s]); g.uv.push(flat ? [q[0] * c, q[0] * s] : [a * R, v]); }
        for (let j = 0; j < seg; j++) { const a = base + j, b = a + seg + 1; g.i.push(a, b, a + 1, a + 1, b, b + 1); }
        len += sl;
      }
      return g;
    },
    cyl(r1, r2, h, seg = 24, bev = .003) { return G.lathe([[0, 0], [Math.max(0, r1 - bev), 0], [r1, bev], [r2, h - bev], [Math.max(0, r2 - bev), h], [0, h]], seg); },
    ball(r, seg = 16) { const a = []; for (let k = 0; k <= seg / 2; k++) { const t = k / (seg / 2) * Math.PI; a.push([Math.sin(t) * r, r - Math.cos(t) * r]); } return G.lathe(a, seg); },
    rod(a, b, r1, r2 = r1, seg = 12) {
      const A = new V3(...a), B = new V3(...b), dir = B.clone().sub(A), h = dir.length(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir.normalize()), g = G.cyl(r1, r2, h, seg, .001), v = new V3();
      g.p = g.p.map(p => { v.set(...p).applyQuaternion(q).add(A); return [v.x, v.y, v.z]; }); g.n = g.n.map(p => { v.set(...p).applyQuaternion(q); return [v.x, v.y, v.z]; }); return g;
    },
    // параметрическая поверхность f(u,v), u,v∈[0,1]; uv в метрах по su,sv
    sheet(nu, nv, f, su = 1, sv = 1) {
      const g = { p: [], n: [], uv: [], i: [] };
      for (let j = 0; j <= nv; j++) for (let k = 0; k <= nu; k++) { g.p.push(f(k / nu, j / nv)); g.n.push([0, 0, 0]); g.uv.push([k / nu * su, j / nv * sv]); }
      const W = nu + 1; for (let j = 0; j < nv; j++) for (let k = 0; k < nu; k++) { const a = j * W + k; g.i.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
      normals(g, true); return g;
    },
    // оболочка с толщиной
    shell(nu, nv, f, th, su = .5, sv = .9) {
      const a = G.sheet(nu, nv, f, su, sv), W = nu + 1, N = a.p.length, g = { p: a.p.slice(), n: a.n.slice(), uv: a.uv.slice(), i: a.i.slice() };
      a.p.forEach((p, k) => { const n = a.n[k]; g.p.push([p[0] - n[0] * th, p[1] - n[1] * th, p[2] - n[2] * th]); g.n.push([-n[0], -n[1], -n[2]]); g.uv.push(a.uv[k]); });
      for (let k = 0; k < a.i.length; k += 3) g.i.push(N + a.i[k], N + a.i[k + 2], N + a.i[k + 1]);
      const ring = []; for (let k = 0; k < nu; k++) ring.push(k); for (let j = 0; j < nv; j++) ring.push(j * W + nu); for (let k = nu; k > 0; k--) ring.push(nv * W + k); for (let j = nv; j > 0; j--) ring.push(j * W);
      const cx = a.p.reduce((s, p) => [s[0] + p[0] / N, s[1] + p[1] / N, s[2] + p[2] / N], [0, 0, 0]), b0 = g.p.length;
      ring.forEach((r, k) => { for (const o of [0, N]) { const p = g.p[r + o], d = [p[0] - cx[0], p[1] - cx[1], p[2] - cx[2]], nn = a.n[r], dt = d[0] * nn[0] + d[1] * nn[1] + d[2] * nn[2], e = d.map((x, q) => x - nn[q] * dt), l = Math.hypot(...e) || 1; g.p.push(p); g.n.push(e.map(x => x / l)); g.uv.push([k * .02, o ? .02 : 0]); } });
      for (let k = 0; k < ring.length; k++) { const p = b0 + k * 2, q = b0 + ((k + 1) % ring.length) * 2; g.i.push(p, p + 1, q + 1, p, q + 1, q); }
      return g;
    },
    tube(pts, r, n = 24, seg = 8) {
      const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), false, 'catmullrom', .25), t = new THREE.TubeGeometry(c, n, r, seg, false), A = t.attributes, L = c.getLength(), g = { p: [], n: [], uv: [], i: Array.from(t.index.array) };
      for (let k = 0; k < A.position.count; k++) { g.p.push([A.position.getX(k), A.position.getY(k), A.position.getZ(k)]); g.n.push([A.normal.getX(k), A.normal.getY(k), A.normal.getZ(k)]); g.uv.push([A.uv.getX(k) * L, A.uv.getY(k) * r * 6]); } return g;
    },
  };
  function normals(g, bySheet) {
    const key = p => Math.round(p[0] * 2e4 + .317) + '_' + Math.round(p[1] * 2e4 + .317) + '_' + Math.round(p[2] * 2e4 + .317), ids = bySheet ? g.p.map((_, k) => k) : g.p.map(key), acc = {};
    for (let k = 0; k < g.i.length; k += 3) {
      const [A, B, C] = [g.p[g.i[k]], g.p[g.i[k + 1]], g.p[g.i[k + 2]]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (let j = 0; j < 3; j++) { const q = ids[g.i[k + j]], a = acc[q] || (acc[q] = [0, 0, 0]); a[0] += n[0]; a[1] += n[1]; a[2] += n[2]; }
    }
    g.n = g.p.map((_, k) => { const a = acc[ids[k]] || [0, 1, 0], l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; });
  }
  const catmull = (P, t) => { const n = P.length - 1, x = Math.min(n - 1e-9, Math.max(0, t * n)), k = Math.floor(x), f = x - k, g = j => P[Math.max(0, Math.min(n, j))], a = g(k - 1), b = g(k), c = g(k + 1), d = g(k + 2); return b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)); };

  // ---------- мебель (перед — локальный +z, низ y=0) ----------
  const F = {
    box(B, mat, x, y, z, w, h, d, r, s, L) { const q = [w, h, d].sort((a, b) => a - b); B.at(x, y, z, 0, () => B.add(mat, G.rbox(w, h, d, r, s), L || (q[1] < .07 ? .4 : q[2] > 1.2 && q[1] > .25 ? .13 : .15))); },
    legs4(B, mat, w, d, h, r1 = .02, r2 = .012, splay = .04) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add(mat, G.rod([sx * (w / 2 + splay), 0, sz * (d / 2 + splay)], [sx * w / 2, h, sz * d / 2], r2, r1)); },
    chairShell(B, mat, leg) {
      const P = [[.225, .425, .2], [.19, .452, .225], [.05, .442, .235], [-.1, .44, .235], [-.175, .475, .235], [-.215, .57, .232], [-.24, .69, .225], [-.262, .8, .19]];
      B.add(mat, G.shell(10, 18, (u, v) => { const q = catmull(P, v), s = u * 2 - 1, up = Math.max(0, (v - .5) * 2); return [s * q[2], q[1] + (1 - up) * .025 * s * s + (v < .1 ? -.004 * s * s : 0) - up * .02 * s * s * (v > .85 ? 1.5 : 0), q[0] + up * .06 * s * s]; }, .012), .06);
      F.legs4(B, leg, .3, .28, .435, .017, .011, .055);
    },
    chairSoft(B, mat, leg, arm) {
      B.at(0, .4, .01, 0, () => B.add(mat, G.cushion(.48, .085, .47, .035, .02)));
      B.at(0, .5, -.215, 0, () => B.add(mat, G.rbox(.47, .38, .06, .028, 3, { n: 6, f: (p, H) => [p[0], p[1], p[2] + .28 * p[0] * p[0] - .03] })), -8);
      B.add(leg, G.rod([-.15, .42, -.2], [-.15, .56, -.235], .012)); B.add(leg, G.rod([.15, .42, -.2], [.15, .56, -.235], .012));
      F.legs4(B, leg, .34, .34, .42, .017, .012, .04);
    },
    stool(B, seat, leg, h = .66) {
      B.at(0, h - .04, 0, 0, () => B.add(seat, G.lathe([[0, 0], [.15, 0], [.168, .012], [.172, .03], [.15, .045], [0, .04]], 28)));
      F.legs4(B, leg, .2, .2, h - .03, .014, .011, .06); const a = [.145, .22, .145];
      for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) B.add(leg, G.rod([p[0] * a[0], a[1], p[1] * a[2]], [q[0] * a[0], a[1], q[1] * a[2]], .009));
    },
    tableRect(B, w, d, top, leg, style, h = .74) {
      B.at(0, h - .028, 0, 0, () => B.add(top, G.rbox(w, .028, d, .006, 2)));
      if (style === 'frame') for (const s of [-1, 1]) { const x = s * (w / 2 - .18), hh = h - .03; for (const z of [-1, 1]) F.box(B, leg, x, 0, z * (d / 2 - .1), .06, hh, .03, .004); F.box(B, leg, x, 0, 0, .06, .03, d - .2, .004); F.box(B, leg, x, hh - .03, 0, .06, .03, d - .2, .004); }
      else if (style === 'trestle') for (const s of [-1, 1]) { const x = s * (w / 2 - .2); for (const z of [-1, 1]) { B.add(leg, G.rod([x - s * .03, 0, z * (d / 2 - .07)], [x, h - .03, z * .1], .018, .02)); } F.box(B, leg, x, h - .06, 0, .05, .032, d - .25, .004); B.add(leg, G.rod([x - s * .01, .3, -(d / 2 - .2)], [x - s * .01, .3, d / 2 - .2], .013)); }
      else { F.legs4(B, leg, w - .2, d - .18, h - .028, .03, .018, .03); F.box(B, leg, 0, h - .09, 0, w - .28, .06, d - .26, .004); }
    },
    tableRound(B, r, top, leg, h = .74, ped = true) {
      B.at(0, h - .028, 0, 0, () => B.add(top, G.cyl(r, r, .028, 56, .007)));
      if (ped) B.add(leg, G.lathe([[0, 0], [r * .5, 0], [r * .5, .015], [r * .42, .03], [.07, .06], [.05, .12], [.05, h - .12], [.09, h - .05], [.22, h - .03], [0, h - .03]], 32));
      else { for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; B.add(leg, G.rod([Math.cos(a) * r * .82, 0, Math.sin(a) * r * .82], [Math.cos(a) * r * .5, h - .028, Math.sin(a) * r * .5], .011, .015)); } }
    },
    sofa(B, w, d, mat, leg, n, pil) {
      F.box(B, mat, 0, .12, 0, w, .17, d, .03, 2); for (const s of [-1, 1]) F.box(B, mat, s * (w / 2 - .07), .14, 0, .14, .44, d, .05, 3);
      F.box(B, mat, 0, .2, -d / 2 + .1, w - .2, .52, .2, .06, 3); const cw = (w - .28) / n;
      for (let k = 0; k < n; k++) { const x = -w / 2 + .14 + cw * (k + .5); B.at(x, .28, .09, 0, () => B.add(mat, G.cushion(cw - .008, .16, d - .2, .045, .025))); B.at(x, .43, -d / 2 + .27, 0, () => B.add(mat, G.pillow(cw - .02, .38, .15)), -12); }
      (pil || []).forEach((m, k) => B.at((k % 2 ? 1 : -1) * (w / 2 - .34 - (k > 1 ? .28 : 0)), .44, -d / 2 + .42, (k % 2 ? -1 : 1) * 14, () => B.add(m, G.pillow(.42, .4, .13)), -18));
      F.legs4(B, leg, w - .2, d - .18, .13, .018, .013, .01);
    },
    tub(B, mat, leg) {
      const R = .36; B.add(mat, G.shell(24, 8, (u, v) => { const a = (u * 2 - 1) * 2.0 + Math.PI, hh = .6 + .14 * Math.cos((u * 2 - 1) * 1.5); return [Math.sin(a) * (R + .02 * v), .16 + (hh - .16) * v + .0, Math.cos(a) * (R + .02 * v)]; }, .075, 1.4, .6), .07);
      B.at(0, .16, .02, 0, () => B.add(mat, G.lathe([[0, 0], [.3, 0], [.315, .02], [.315, .1], [.3, .13], [0, .14]], 36))); B.at(0, .29, .03, 0, () => B.add(mat, G.lathe([[0, 0], [.27, 0], [.295, .03], [.3, .07], [.27, .115], [.15, .135], [0, .14]], 36)));
      F.legs4(B, leg, .36, .36, .17, .016, .011, .04);
    },
    pouf(B, mat, r = .24, h = .4) { B.add(mat, G.lathe([[0, 0], [r * .9, 0], [r, .05], [r * 1.02, h * .5], [r, h - .05], [r * .88, h], [0, h + .01]], 32)); },
    module(B, mat, back, w = .75) { F.box(B, mat, 0, .04, 0, w - .01, .2, w, .03, 2); B.at(0, .22, back ? .09 : 0, 0, () => B.add(mat, G.cushion(w - .015, .2, back ? w - .18 : w, .06, .03))); if (back) B.at(0, .24, -w / 2 + .1, 0, () => B.add(mat, G.rbox(w - .012, .48, .2, .08, 4)), -4); F.legs4(B, 'black', w - .15, w - .15, .05, .02, .02, 0); },
    ruler(B, mat, w, d, r = 0) { r ? B.add(mat, G.cyl(r, r, .012, 64, .004), .085) : B.add(mat, G.rbox(w, .012, d, .005, 1), .085); },
    tv(B, w = 1.12, h = .64) { F.box(B, 'black', 0, 0, .02, w, h, .035, .004); const x = w / 2 - .008; B.add('screen', G.quad([-x, .012, .0386], [x, .012, .0386], [x, h - .01, .0386], [-x, h - .01, .0386], [[0, 0], [1, 0], [1, 1], [0, 1]])); },
    frame(B, img, w, h, fr = 'oak') { F.box(B, fr, 0, 0, .012, w, h, .022, .002); const x = w / 2 - .016; B.add(img, G.quad([-x, .016, .0236], [x, .016, .0236], [x, h - .016, .0236], [-x, h - .016, .0236], [[0, 0], [1, 0], [1, 1], [0, 1]])); },
    curtain(B, mat, w, h, seed) { const R = rnd(seed), ph = R() * 6; B.add(mat, G.sheet(56, 4, (u, v) => { const k = .75 + .25 * (1 - v); return [(u - .5) * w, v * h, Math.sin(u * w * 62 + ph) * .028 * k + Math.sin(u * w * 23 + ph * 2) * .015 * k]; }, w * 1.6, h), .16); B.add('steel', G.rod([-w / 2 - .02, h, 0], [w / 2 + .02, h, 0], .008)); },
    // кухня: вдоль стены слева направо по +x, глубина d
    front(B, mat, x, y, w, h, z, handle, hm, vert) { F.box(B, mat, x, y + .0015, z, w - .003, h - .003, .019, .003); if (handle === 'bar') vert ? F.box(B, hm, x + vert * (w / 2 - .045), y + h / 2 - .09, z + .024, .01, .18, .014, .003) : F.box(B, hm, x, y + h - .045, z + .024, Math.min(.18, w * .35), .01, .014, .003); else if (handle === 'knob') B.at(x + (vert || 0) * (w / 2 - .05), vert ? (y < .9 ? y + h - .09 : y + .07) : y + h - .07, z + .01, 0, () => B.add(hm, G.lathe([[0, 0], [.008, 0], [.008, .014], [.016, .02], [.016, .028], [0, .03]], 16)), 90); },
    base(B, o, x, w, kind) {
      const d = o.d || .6, f = o.front; F.box(B, 'dark', x, 0, -.03 + d / 2 - d / 2 + d / 2, w, .1, d - .06, .002); F.box(B, f, x, .1, d / 2 - .01, w, .76, d - .022, .002);
      const z = d - .012; if (kind === 'drawers') { F.front(B, f, x, .1, w, .31, z, o.handle, o.hm); F.front(B, f, x, .41, w, .25, z, o.handle, o.hm); F.front(B, f, x, .66, w, .2, z, o.handle, o.hm); } else F.front(B, f, x, .1, w, .76, z, o.handle, o.hm, kind === 'L' ? -1 : 1);
    },
    upper(B, o, x, w, y, h, kind) { const d = .36; F.box(B, o.front, x, y, d / 2 - .01, w, h, d - .022, .002); F.front(B, o.front, x, y, w, h, d - .012, o.handle === 'bar' || o.handle === 'knob' ? o.handle : '', o.hm, kind === 'L' ? -1 : 1); },
    coffeeM(B, body = 'black') { F.box(B, body, 0, 0, 0, .26, .34, .36, .015, 2); F.box(B, 'glassBlack', 0, .2, .181, .2, .11, .004, .001); F.box(B, 'steel', 0, .13, .16, .08, .05, .07, .006); F.box(B, 'steel', 0, 0, .2, .22, .03, .1, .004); B.at(0, .03, .2, 0, () => F.mug(B, 'ceramic')); },
    mug(B, m) { B.add(m, G.lathe([[0, 0], [.032, 0], [.038, .01], [.04, .09], [.036, .09], [.034, .015], [0, .012]], 20)); B.add(m, G.tube([[.038, .07, 0], [.062, .065, 0], [.062, .035, 0], [.038, .025, 0]], .005, 12, 6)); },
    kettle(B, m = 'steel') { B.add(m, G.lathe([[0, 0], [.08, 0], [.085, .02], [.07, .17], [.06, .2], [.02, .205], [.015, .225], [0, .225]], 28)); B.add('black', G.tube([[0, .2, -.06], [0, .22, -.12], [0, .13, -.135], [0, .05, -.1], [0, .05, -.08]], .012, 18)); B.add(m, G.rod([0, .13, .06], [0, .19, .12], .02, .012)); },
    microwave(B) { F.box(B, 'black', 0, 0, 0, .48, .28, .34, .008); F.box(B, 'glassBlack', -.05, .02, .172, .34, .24, .008, .002); F.box(B, 'steel', .16, .03, .176, .016, .22, .016, .004); },
    fruit(B) { B.add('ceramic', G.lathe([[0, 0], [.06, 0], [.07, .012], [.14, .06], [.135, .065], [.06, .022], [0, .02]], 32)); [['apple', .04, .05], ['lemon', -.05, .02], ['apple', -.01, -.06], ['lemon', .05, -.03], ['leaf2', -.02, .03]].forEach(([m, x, z], k) => B.at(x, .03 + (k === 4 ? .05 : 0), z, 0, () => B.add(m, G.ball(.037, 14)))); },
    // растения
    leaf(len, w, bend, droop = 0) { return G.sheet(2, 6, (u, v) => { const s = u * 2 - 1, ww = w * Math.pow(Math.sin(Math.PI * Math.min(.999, .06 + v * .94)), .75); return [s * ww / 2, v * len * .35 + bend * Math.sin(v * 2.2) * len * .3 - droop * v * v * len - Math.abs(s) * ww * -.12, v * len * .92]; }, w, len); },
    pot(B, m, r, h) { B.add(m, G.lathe([[0, 0], [r * .72, 0], [r * .76, .01], [r, h - .012], [r, h], [r * .92, h], [r * .9, h - .04], [0, h - .04]], 32)); B.at(0, h - .045, 0, 0, () => B.add('soil', G.cyl(r * .9, r * .9, .01, 24, .002))); },
    ficus(B, seed, h = 1.6, pot = 'potW') {
      const R = rnd(seed); F.pot(B, pot, .17, .34); const top = h - .35;
      for (let s = 0; s < 3; s++) { const a = s * 2.1 + R(), q = .04 + .1 * R(); const pts = [[Math.cos(a) * .03, .3, Math.sin(a) * .03], [Math.cos(a) * q, .3 + top * .4, Math.sin(a) * q], [Math.cos(a + .4) * q * 2.2, .3 + top * (.8 + .2 * R()), Math.sin(a + .4) * q * 2.2]]; B.add('trunk', G.tube(pts, .011, 12, 6)); for (let k = 0; k < 16; k++) { const t = .35 + .65 * k / 16, c = catmull(pts, t), y = R() * 360; B.at(c[0], c[1], c[2], y, () => B.add(R() > .5 ? 'leaf' : 'leafDark', F.leaf(.2 + .12 * R(), .1 + .05 * R(), .6, .25 + .3 * R()), .12), -10 + 30 * R()); } }
    },
    monstera(B, seed, pot = 'terra', sc = 1) { const R = rnd(seed); F.pot(B, pot, .16 * sc, .28 * sc); for (let k = 0; k < 15; k++) { const a = k * 2.4 + R() * .4, r = (.1 + .28 * Math.sqrt(k / 15)) * sc, h = (.95 - .5 * k / 15 + .1 * R()) * sc, e = [Math.cos(a) * r, .25 * sc + h * .8, Math.sin(a) * r]; B.add('leaf2', G.tube([[0, .22 * sc, 0], [e[0] * .4, .25 * sc + h * .5, e[2] * .4], e], .006, 8, 5)); B.at(e[0], e[1], e[2], 90 - a / D2R, () => B.add(k % 3 ? 'leaf' : 'leaf2', F.leaf(.34 * sc, .28 * sc, .3, .55), .1)); } },
    sanse(B, seed, pot = 'potG', sc = 1) { const R = rnd(seed); F.pot(B, pot, .12 * sc, .2 * sc); for (let k = 0; k < 13; k++) { const a = R() * 6.28, r = .07 * sc * Math.sqrt(R()), h = (.4 + .3 * R()) * sc, tw = R(); B.at(Math.cos(a) * r, .16 * sc, Math.sin(a) * r, R() * 360, () => B.add('leafDark', G.sheet(2, 6, (u, v) => { const s = u * 2 - 1, w = .055 * sc * Math.pow(1 - v, .35) * (.7 + .5 * Math.sin(v * 3)); return [s * w, v * h, s * s * .012 + v * v * .05 + s * v * tw * .02]; }, .1, h), .12)); } },
    pothos(B, seed, pot = 'potW', sc = 1) { const R = rnd(seed); F.pot(B, pot, .09 * sc, .14 * sc); for (let s = 0; s < 8; s++) { const a = s * .785 + R() * .4, L = (.25 + .4 * R()) * sc, q = sc, pts = [[Math.cos(a) * .05 * q, .12 * q, Math.sin(a) * .05 * q], [Math.cos(a) * .14 * q, .15 * q, Math.sin(a) * .14 * q], [Math.cos(a) * .18 * q, .12 * q - L * .5, Math.sin(a) * .18 * q], [Math.cos(a) * .17 * q, .12 * q - L, Math.sin(a) * .17 * q]]; B.add('leaf2', G.tube(pts, .003, 10, 4)); for (let k = 1; k < 9; k++) { const c = catmull(pts, k / 8); B.at(c[0], c[1], c[2], R() * 360, () => B.add(R() > .4 ? 'leaf' : 'leaf2', F.leaf(.085, .07, .3, .7), .08)); } } },
    books(B, seed, w, h = .22) { const R = rnd(seed); let x = -w / 2; while (x < w / 2 - .03) { const t = .018 + .025 * R(), hh = h * (.75 + .25 * R()); F.box(B, 'book' + (1 + Math.floor(R() * 5)), x + t / 2, 0, 0, t - .001, hh, .14 + .03 * R(), .002); x += t; } },
    lampFloor(B, shade, pole, h = 1.55) { B.add(pole, G.cyl(.14, .14, .018, 32)); B.add(pole, G.rod([0, .01, 0], [0, h, 0], .009)); B.at(0, h - .22, 0, 0, () => B.add(shade, G.sheet(32, 2, (u, v) => { const a = -u * Math.PI * 2, r = .2 - .05 * v; return [Math.cos(a) * r, v * .24, Math.sin(a) * r]; }, 1.2, .24))); B.light(0, h - .1, 0, [2.3, 1.55, .85], .05); B.at(0, h - .14, 0, 0, () => B.add('bulb', G.ball(.035, 12))); },
    pendant(B, shade, drop, r = .17) { B.layer = 'top:'; B.add('black', G.rod([0, ROOM.h - drop, 0], [0, ROOM.h, 0], .003, .003, 6)); B.at(0, ROOM.h - .02, 0, 0, () => B.add('black', G.cyl(.05, .05, .02, 20))); B.at(0, ROOM.h - drop - .18, 0, 0, () => { B.add(shade, G.sheet(36, 8, (u, v) => { const a = -u * Math.PI * 2, rr = r * Math.sqrt(Math.max(0, 1 - v ** 2)) + .004; return [Math.cos(a) * rr, v * .18, Math.sin(a) * rr]; }, 1, .2)); B.at(0, .04, 0, 0, () => B.add('bulb', G.ball(.038, 12))); B.light(0, .06, 0, [2.4, 1.6, .9], .035); }); B.layer = ''; },
    hooks(B, mat, w, n) { F.box(B, mat, 0, 1.62, .012, w, .12, .02, .004); for (let k = 0; k < n; k++) { const x = -w / 2 + w * (k + .5) / n; B.add('black', G.tube([[x, 1.7, .02], [x, 1.7, .06], [x, 1.74, .075]], .007, 8, 6)); } },
  };

  // ---------- товары по фото и карточкам (30.11.2026): w — вдоль x, d — вдоль z, лицом к +z; пристенные — от z = 0 ----------
  const rod4 = (B, mat, x, z, h, r1, r2 = r1, dx = 0, dz = 0) => { for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(mat, G.rod([a * (x + dx), 0, b * (z + dz)], [a * x, h, b * z], r1, r2)); };
  const pyat = (B, mat, x, z, h, s) => { for (const a of [-1, 1]) for (const b of [-1, 1]) F.box(B, mat, a * x, 0, b * z, s, h, s, .002); }; // квадратные ножки
  const disk = (B, mat, r, y, h, bev = .006) => B.at(0, y, 0, 0, () => B.add(mat, G.cyl(r, r, h, 48, bev)));
  const M = {
    lagan(B) { F.box(B, 'lagS', 0, .02, .28, .55, .812, .53, .006, 2); F.box(B, 'lagD', 0, .03, .557, .546, .8, .026, .008, 2); F.box(B, 'black', 0, 0, .28, .48, .02, .46, .002); },
    knox(B, dub) { const f = dub ? 'knoxD' : 'white'; F.box(B, 'white', 0, 0, .27, 1.19, .1, .5, .002); F.box(B, 'white', 0, .1, .29, 1.2, .77, .575, .003); F.front(B, f, -.3, .1, .6, .76, .585, '', ''); F.front(B, f, .3, .1, .6, .575, .585, '', ''); F.front(B, 'white', .3, .685, .6, .175, .585, '', ''); for (const [x, y] of [[-.3, .855], [.3, .855], [.3, .67]]) F.box(B, 'lagS', x, y, .596, .56, .008, .012, .001); F.box(B, 'knoxT', 0, .87, .305, 1.2, .04, .61, .003, 1); },
    knox_dub(B) { M.knox(B, true); },
    knox_v(B) { F.box(B, 'white', 0, 0, .146, 1.2, .75, .292, .003); for (const x of [-.3, .3]) F.front(B, 'white', x, 0, .6, .75, .291, '', ''); },
    knox_v60(B) { F.box(B, 'white', 0, 0, .146, .6, .6, .292, .003); F.front(B, 'white', 0, 0, .6, .6, .291, '', ''); },
    mik(B) { F.box(B, 'white', 0, 0, .165, .439, .258, .33, .006); F.box(B, 'glassBlack', -.07, .02, .331, .27, .218, .006, .002); for (const y of [.085, .165]) B.at(.145, y, .33, 0, () => B.add('lagS', G.cyl(.024, .022, .012, 24, .003)), 90); },
    tarsele(B) { F.box(B, 'tarsO', 0, .69, 0, 2, .08, .8, .004, 1); for (const s of [-1, 1]) { F.box(B, 'black', s * .84, 0, 0, .085, .022, .74, .002); F.box(B, 'black', s * .84, .668, 0, .085, .022, .74, .002); for (const z of [-.36, .36]) F.box(B, 'black', s * .84, 0, z, .085, .69, .022, .002); } },
    nasinge(B) { F.box(B, 'white', 0, .722, 0, 1.9, .028, .8, .005, 1); F.box(B, 'white', 0, .635, 0, 1.76, .087, .68, .003); for (const a of [-1, 1]) for (const b of [-1, 1]) B.add('white', G.rod([a * .885, 0, b * .345], [a * .88, .722, b * .34], .026, .04)); },
    vihals(B, w, d) { F.box(B, 'white', 0, .722, 0, w, .028, d, .004, 1); F.box(B, 'white', 0, .672, 0, w - .06, .05, d - .06, .002); pyat(B, 'white', w / 2 - .02, d / 2 - .02, .722, .038); },
    vihals74(B) { M.vihals(B, .74, .74); }, vihals180(B) { M.vihals(B, 1.8, .74); },
    mitzon_sk(B, sl) { if (!sl) F.box(B, 'mitG', 0, .725, 0, 1.4, .025, .7, .006, 1); else B.at(0, .315, .04, 0, () => B.add('mitG', G.rbox(1.4, .7, .025, .006, 2)), -4); for (const x of [-.52, .52]) { F.box(B, 'mitG', x, .1, 0, .065, .62, .045, .004); F.box(B, 'mitG', x, .07, 0, .05, .04, .56, .004); for (const z of [-.26, .26]) { B.at(x, .038, z, 0, () => B.add('black', G.cyl(.038, .038, .022, 18)), 0, 90); F.box(B, 'mitG', x, .05, z, .03, .03, .03, .003); } } F.box(B, 'mitG', 0, .13, 0, 1.0, .05, .03, .003); },
    tonstad(B) { F.box(B, 'tonO', 0, .71, 0, 1.96, .04, .85, .005, 1); F.box(B, 'tonO', 0, .64, 0, 1.84, .07, .73, .003); pyat(B, 'tonO', .945, .39, .71, .065); },
    mitzon105(B) { F.box(B, 'mitT', 0, 1.022, 0, 1.4, .028, 1.08, .004, 1); for (const x of [-1, 1]) { for (const z of [-1, 1]) B.add('black', G.rod([x * .66, 0, z * .5], [x * .58, 1.022, z * .44], .022)); B.add('black', G.rod([x * .637, .3, -.48], [x * .637, .3, .48], .018)); F.box(B, 'black', x * .58, .985, 0, .04, .037, .92, .003); } for (const z of [-.48, .48]) B.add('black', G.rod([-.637, .3, z], [.637, .3, z], .018)); },
    flavio(B, mat) { B.at(0, .4, .03, 0, () => B.add(mat, G.cushion(.47, .085, .46, .04, .015))); B.add(mat, G.shell(18, 12, (u, v) => { const q = 1 - 2 * u; return [q * .237 * (1 - .28 * v * v), .42 + .385 * v - .07 * q ** 4 * v ** 3, -.237 - .04 * v + (.27 * (1 - v) ** 1.6 + .045) * q * q]; }, .032)); rod4(B, 'flavL', .15, .14, .41, .012, .02, .06, .09); },
    flavio_n(B) { M.flavio(B, 'flavN'); }, flavio_b(B) { M.flavio(B, 'flavB'); },
    st_tonstad(B) { F.box(B, 'tonO', 0, .375, .02, .4, .05, .42, .004); B.at(0, .422, .02, 0, () => B.add('tonS', G.cushion(.4, .05, .42, .022, .008))); for (const x of [-.188, .188]) { F.box(B, 'tonO', x, 0, .205, .042, .4, .042, .003); B.add('tonO', G.rod([x, 0, -.225], [x, .42, -.2], .022)); B.add('tonO', G.rod([x, .42, -.2], [x, .88, -.215], .022, .018)); } for (const y of [.6, .71, .81]) F.box(B, 'tonO', 0, y, -.208, .36, .052, .018, .004); },
    st_teodores(B) { B.at(0, .425, .02, 0, () => B.add('white', G.rbox(.41, .022, .41, .01, 3, { n: 7, f: p => [p[0], p[1] + .12 * p[0] * p[0] - .03 * Math.max(0, p[2] - .08) * 4, p[2]] }))); B.at(0, .56, -.215, 0, () => B.add('white', G.rbox(.4, .24, .016, .007, 3, { n: 7, f: p => [p[0], p[1], p[2] + .5 * p[0] * p[0]] })), -6); for (const s of [-1, 1]) { B.add('white', G.rod([s * .22, 0, .255], [s * .19, .42, .17], .011, .012)); B.add('white', G.tube([[s * .22, 0, -.255], [s * .19, .4, -.2], [s * .185, .6, -.2], [s * .18, .78, -.215]], .011, 16, 8)); } },
    st_krylbo(B) { const oval = k => (p, H, a, b) => { const x = p[a] / H[a], y = p[b] / H[b]; p[a] *= Math.sqrt(1 - k * y * y / 2); p[b] *= Math.sqrt(1 - k * x * x / 2); return p; }; B.at(0, .415, .035, 0, () => B.add('kryF', G.rbox(.51, .075, .45, .034, 4, { n: 10, f: (p, H) => oval(.85)(p, H, 0, 2) }))); B.at(0, .46, -.17, 0, () => B.add('kryF', G.rbox(.55, .295, .055, .026, 4, { n: 12, f: (p, H) => { oval(.8)(p, H, 0, 1); p[2] += 1.1 * p[0] * p[0] - .03; return p; } })), -6); for (const s of [-1, 1]) { B.add('kryL', G.rod([s * .25, 0, .235], [s * .19, .42, .17], .011)); B.add('kryL', G.rod([s * .25, 0, -.235], [s * .19, .47, -.18], .011)); } },
    dalfred(B) { disk(B, 'dalW', .15, .71, .03, .008); B.add('black', G.rod([0, .44, 0], [0, .71, 0], .014)); disk(B, 'dalW', .065, .42, .06); for (const a of [-1, 1]) for (const b of [-1, 1]) B.add('dalW', G.rod([a * .23, 0, b * .23], [a * .045, .47, b * .045], .02, .018)); const q = []; for (let k = 0; k <= 24; k++) q.push([Math.cos(k * Math.PI / 12) * .205, .24, Math.sin(k * Math.PI / 12) * .205]); B.add('dalW', G.tube(q, .009, 48, 6)); },
    ravsten(B) { disk(B, 'ravW', .165, .585, .035, .01); F.box(B, 'ravW', 0, .53, 0, .22, .055, .22, .003); rod4(B, 'ravW', .105, .105, .585, .02, .018, .04, .04); for (const s of [-1, 1]) { F.box(B, 'ravW', 0, .16, s * .134, .25, .035, .022, .002); F.box(B, 'ravW', s * .134, .1, 0, .022, .035, .25, .002); } },
    lavka(B) { F.box(B, 'lavP', 0, .42, 0, 2.1, .04, .38, .006); for (const x of [-.82, .82]) F.box(B, 'lavP', x, 0, 0, .06, .42, .34, .004); F.box(B, 'lavP', 0, .34, 0, 1.6, .08, .03, .003); },
    stoyka(B) { F.box(B, 'lagO', 0, .9, 0, 2, .034, .6, .003, 1); for (const x of [-.9, .9]) for (const z of [-.22, .22]) { B.add('olov', G.rod([x, 0, z], [x, .5, z], .02)); B.add('olov', G.rod([x, .5, z], [x, .9, z], .025)); } },
    tv(B) { F.box(B, 'black', 0, 0, .038, 1.11, .644, .076, .004); B.add('screen', G.quad([-.547, .012, .0772], [.547, .012, .0772], [.547, .634, .0772], [-.547, .634, .0772], [[0, 0], [1, 0], [1, 1], [0, 1]])); },
    besta(B) { F.box(B, 'white', 0, 0, .2, 1.2, .38, .4, .003); for (const x of [-.3, .3]) F.front(B, 'white', x, 0, .6, .38, .401, '', ''); },
    kallax(B) { for (const y of [0, .727]) F.box(B, 'kalO', 0, y, .195, 1.465, .038, .39, .002); for (const x of [-.7135, .7135]) F.box(B, 'kalO', x, .038, .195, .038, .69, .39, .002); F.box(B, 'kalO', 0, .375, .195, 1.39, .016, .385, .001); for (const x of [-.348, 0, .348]) F.box(B, 'kalO', x, .038, .195, .016, .69, .385, .001); F.box(B, 'kalO', 0, .03, .006, 1.42, .7, .01, .001); },
    lillesater(B) { const L = [[.02, .26, .3, -.3], [.05, .31, .35, -.35], [.14, .345, .388, -.388], [.24, .35, .395, -.395], [.33, .345, .388, -.395], [.39, .325, .35, -.393], [.418, .305, .28, -.39], [.43, .295, .15, -.387], [.44, .29, 0, -.384], [.462, .287, -.1, -.38], [.52, .283, -.15, -.372], [.59, .262, -.18, -.36], [.65, .22, -.21, -.345], [.69, .15, -.235, -.32], [.706, .08, -.255, -.3], [.71, .001, -.27, -.272]]; B.add('lilleF', G.sheet(48, 60, (u, v) => { const t = v * (L.length - 1), k = Math.min(L.length - 2, t | 0), f = t - k, cr = q => { const a = L[Math.max(0, k - 1)][q], b = L[k][q], c = L[k + 1][q], d = L[Math.min(L.length - 1, k + 2)][q]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }, [y, w, zf, zb] = [0, 1, 2, 3].map(cr), a = (u + .5) * 6.28319, sn = Math.sin(a), cs = Math.cos(a), e = Math.pow(Math.abs(sn) ** 2.3 + Math.abs(cs) ** 2.3, -1 / 2.3); return [w * sn * e, y, (zf + zb) / 2 + (zf - zb) / 2 * cs * e]; }, 8, 3), .07); disk(B, 'black', .25, 0, .02); },
    dyvlinge(B) { for (let k = 0; k < 4; k++) { const a = (k * 90 + 45) * D2R; B.add('chrome', G.rod([0, .075, 0], [Math.cos(a) * .33, .018, Math.sin(a) * .33], .02, .014)); } B.add('chrome', G.rod([0, .06, 0], [0, .22, 0], .028)); B.at(0, .17, .02, 0, () => B.add('dyvF', G.rbox(.58, .15, .6, .04, 3, { n: 6, f: (p, H) => { const k = .72 + .28 * p[1] / H[1]; return [p[0] * k, p[1], p[2] * k]; } }), .07)); B.at(0, .285, .045, 0, () => B.add('dyvF', G.rbox(.63, .15, .66, .07, 5, { n: 6, f: (p, H) => [p[0], p[1] + .02 * (1 - (p[0] / H[0]) ** 2), p[2]] }), .07)); B.at(0, .32, -.215, 0, () => B.add('dyvF', G.rbox(.62, .38, .19, .085, 5, { n: 8, f: (p, H) => [p[0] * (1 - .05 * p[1] / H[1]), p[1], p[2] - .03 * Math.cos(p[0] * 10) * Math.cos(p[1] * 12)] }), .07), -13); for (const x of [-.1, .1]) for (const y of [.47, .59]) B.at(x, y, -.135 - (y - .46) * .23, 0, () => B.add('dyvB', G.ball(.013, 10))); },
    gullvalla(B) { F.box(B, 'gullF', 0, .15, -.01, 1.3, .15, .76, .03, 2); for (const x of [-.301, .301]) B.at(x, .29, .08, 0, () => B.add('gullF', G.cushion(.598, .14, .6, .045, .02))); F.box(B, 'gullF', 0, .2, -.335, 1.3, .5, .15, .06, 4); for (const x of [-.301, .301]) B.at(x, .4, -.2, 0, () => B.add('gullF', G.pillow(.59, .38, .19)), -11); for (const s of [-1, 1]) B.at(s * .64, .16, 0, 0, () => B.add('gullF', G.rbox(.14, .46, .8, .06, 4, { n: 8, f: (p, H) => { const t = (p[2] / H[2] + 1) / 2; return [p[0], p[1] - (p[1] > 0 ? .17 * t ** 1.6 * (p[1] / H[1]) : 0), p[2]]; } }))); rod4(B, 'black', .57, .33, .17, .012, .024, .02, .02); },
    saltmyran(B) { F.box(B, 'saltF', 0, .14, 0, 1.25, .17, .74, .03, 3); F.box(B, 'saltF', 0, .14, -.315, 1.3, .52, .16, .04, 3); B.at(0, .3, .07, 0, () => B.add('saltF', G.cushion(1.21, .13, .62, .045, .015))); B.at(0, .4, -.17, 0, () => B.add('saltF', G.rbox(1.2, .37, .17, .06, 5)), -8); for (const s of [-1, 1]) F.box(B, 'saltF', s * .67, .13, 0, .13, .48, .79, .05, 4); for (const x of [-.66, .66]) for (const z of [-.34, .37]) F.box(B, 'black', x, 0, z, .05, .15, .016, .002); },
    glostad(B) { F.box(B, 'gloF', 0, .23, .02, 1.15, .08, .68, .02, 2); B.at(0, .29, .05, 0, () => B.add('gloF', G.cushion(1.14, .12, .62, .04, .015))); F.box(B, 'gloF', 0, .25, -.33, 1.15, .43, .09, .03, 3); for (const x of [-.285, .285]) B.at(x, .37, -.22, 0, () => B.add('gloF', G.pillow(.55, .33, .16)), -12); for (const s of [-1, 1]) B.at(s * .5875, .18, 0, 0, () => B.add('gloF', G.rbox(.035, .39, .77, .016, 3, { n: 6, f: (p, H) => [p[0], p[1] - (p[1] > 0 ? .05 * Math.max(0, p[2] / H[2]) ** 2 : 0), p[2]] }))); for (const s of [-1, 1]) for (const z of [-.36, .36]) B.add('black', G.rod([s * .585, 0, z], [s * .585, .3, z], .013)); },
    puf(B) { B.at(0, .3, 0, 0, () => B.add('pufF', G.lathe([[0, 0], [.185, 0], [.203, .02], [.205, .07], [.2, .115], [.17, .135], [0, .142]], 40))); rod4(B, 'black', .115, .115, .31, .019, .021, .02, .02); },
    lack(B) { F.box(B, 'kalO', 0, .4, 0, .55, .05, .55, .003, 1); pyat(B, 'kalO', .25, .25, .4, .05); },
    landbana(B) { B.add('landR', G.rbox(1.6, .012, 2.3, .005, 1), .085); }, lohals(B) { B.add('lohR', G.rbox(1.33, .012, 1.95, .005, 1), .085); }, tiphede(B) { B.add('tipR', G.rbox(1.55, .008, 2.2, .003, 1), .085); },
    lauters(B) { for (const a of [90, 210, 330]) { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); B.add('lauW', G.rod([c * .297, 0, s * .297], [c * -.02, .93, s * -.02], .014, .013)); } B.at(0, .78, 0, 0, () => B.add('lauW', G.cyl(.035, .035, .05, 20))); B.add('lauW', G.rod([0, .78, 0], [0, 1.27, 0], .013)); B.at(0, 1.24, 0, 0, () => B.add('lauA', G.sheet(36, 2, (u, v) => { const a = -u * Math.PI * 2, q = .185 - .008 * v; return [Math.cos(a) * q, v * .26, Math.sin(a) * q]; }, 1.2, .26))); B.light(0, 1.36, 0, [2.3, 1.55, .85], .05); B.at(0, 1.34, 0, 0, () => B.add('bulb', G.ball(.035, 12))); },
    nymane(B) { disk(B, 'black', .125, 0, .02); B.add('black', G.rod([0, .01, 0], [0, 1.6, 0], .011)); for (const [y, a] of [[1.53, 10], [1.34, 160], [1.15, 70]]) { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); B.add('black', G.rod([0, y, 0], [c * .07, y, s * .07], .008)); B.add('black', G.rod([c * .06, y + .05, s * .06], [c * .13, y - .05, s * .13], .034, .034, 18)); B.light(c * .18, y - .05, s * .18, [.75, .55, .36], .02); } },
    kryuchki(B) { F.box(B, 'white', 0, 0, .01, .5, .12, .02, .004); for (let k = 0; k < 5; k++) { const x = -.2 + k * .1; B.add('black', G.tube([[x, .085, .02], [x, .09, .05], [x, .12, .068]], .006, 8, 6)); B.add('black', G.tube([[x, .06, .02], [x, .03, .04], [x, .035, .06]], .005, 8, 6)); B.at(x, .115, .066, 0, () => B.add('white', G.ball(.012, 12))); } },
    fiskbo(B) { for (const [k, m] of [[-1, 'fis1'], [1, 'fis2']]) B.at(k * .26, 0, 0, 0, () => F.frame(B, m, .4, .5, 'black')); },
    kashpo32(B) { B.add('kasG', G.lathe([[0, 0], [.135, 0], [.14, .01], [.165, .2], [.17, .31], [.17, .32], [.155, .32], [.15, .28], [0, .28]], 36)); B.at(0, .275, 0, 0, () => B.add('soil', G.cyl(.15, .15, .01, 24, .002))); },
    kashpo24(B) { B.add('kasG', G.lathe([[0, 0], [.105, 0], [.11, .01], [.126, .15], [.13, .23], [.13, .24], [.118, .24], [.115, .21], [0, .21]], 36)); B.at(0, .205, 0, 0, () => B.add('soil', G.cyl(.115, .115, .01, 24, .002))); },
    kashpo15(B) { B.add('kasB', G.lathe([[0, 0], [.085, 0], [.1, .022], [.092, .044], [.1, .066], [.092, .088], [.1, .11], [.092, .132], [.1, .155], [.095, .178], [.085, .18], [.08, .15], [0, .15]], 36)); B.at(0, .145, 0, 0, () => B.add('soil', G.cyl(.08, .08, .01, 20, .002))); },
    ficus(B) { const R = rnd(11); M.kashpo32(B); for (let s = 0; s < 3; s++) { const a = s * 2.1 + .4, q = .06, H = [1.16, 1.04, .92][s], pts = [[Math.cos(a) * .03, .28, Math.sin(a) * .03], [Math.cos(a) * q, .28 + (H - .28) * .5, Math.sin(a) * q], [Math.cos(a) * q * 1.8, H, Math.sin(a) * q * 1.8]]; B.add('trunk', G.tube(pts, .009, 12, 6)); for (let k = 0; k < 10; k++) { const c = catmull(pts, .22 + .78 * k / 10); B.at(c[0], c[1], c[2], k * 137 + s * 60, () => B.add(k % 3 ? 'ficL' : 'ficL2', F.leaf(.24, .13, .9, .1), .1), -28 + 10 * R()); } } },
    strelitzia(B) { const R = rnd(23); M.kashpo32(B); for (let k = 0; k < 11; k++) { const a = k * 2.4, r = .08 + .15 * (k / 11), h = 1.155 - .5 * (k / 11), e = [Math.cos(a) * r, h, Math.sin(a) * r]; B.add('strS', G.tube([[Math.cos(a) * .03, .27, Math.sin(a) * .03], [e[0] * .45, .27 + (h - .27) * .6, e[2] * .45], e], .009, 12, 6)); B.at(e[0], e[1] - .02, e[2], 90 - a / D2R, () => B.add(k % 2 ? 'strL' : 'leaf', F.leaf(.36, .17, .5, .25), .1), -38 + 14 * R()); } },
    monstera(B) { M.kashpo24(B); for (let k = 0; k < 13; k++) { const a = k * 2.4, r = .05 + .17 * Math.sqrt(k / 13), h = .55 - .22 * k / 13, e = [Math.cos(a) * r, h, Math.sin(a) * r]; B.add('leaf2', G.tube([[0, .2, 0], [e[0] * .4, .2 + (h - .2) * .6, e[2] * .4], e], .005, 8, 5)); B.at(e[0], e[1], e[2], 90 - a / D2R, () => B.add(k % 3 ? 'leaf' : 'leaf2', F.leaf(.21, .19, .5, .35), .08), -14); } },
    sanse(B) { const R = rnd(41); M.kashpo15(B); for (let k = 0; k < 12; k++) { const a = R() * 6.28, r = .05 * Math.sqrt(R()), h = .19 + .085 * R(), tw = R(); B.at(Math.cos(a) * r, .14, Math.sin(a) * r, R() * 360, () => B.add(k % 3 ? 'leafDark' : 'leaf2', G.sheet(2, 6, (u, v) => { const s = u * 2 - 1, w = .026 * Math.pow(1 - v, .35) * (.7 + .5 * Math.sin(v * 3)); return [s * w, v * h, s * s * .006 + v * v * .03 + s * v * tw * .01]; }, .06, h), .08)); } },
    chaynik(B) { B.add('chaS', G.lathe([[0, 0], [.08, 0], [.082, .02], [.078, .1], [.066, .19], [.06, .2], [0, .205]], 32)); B.add('black', G.lathe([[0, 0], [.085, 0], [.085, .018], [0, .02]], 28)); B.add('black', G.tube([[0, .19, -.06], [0, .2, -.11], [0, .12, -.12], [0, .05, -.085]], .012, 18, 8)); B.add('chaS', G.rod([0, .17, .055], [0, .195, .095], .022, .012)); },
    kruzhka(B) { B.add('white', G.lathe([[0, 0], [.034, 0], [.04, .012], [.042, .09], [.039, .09], [.036, .012], [0, .01]], 24)); B.add('white', G.tube([[.04, .075, 0], [.065, .07, 0], [.066, .035, 0], [.041, .025, 0]], .005, 14, 6)); },
  };
  // карточка товара, см: [ширина, глубина, высота]; null — не сверяем (мягкая листва, варианты раскладки)
  const KART = { lagan: [55, 57, 83.2], knox: [120, 61, 91], knox_dub: [120, 61, 91], knox_v: [120, 31, 75], knox_v60: [60, 31, 60], mik: [43.9, 34, 25.8], tarsele: [200, 80, 77], nasinge: [190, 80, 75], vihals74: [74, 74, 75], vihals180: [180, 74, 75], mitzon_sk: [140, 70, 75], tonstad: [196, 85, 75], mitzon105: [140, 108, 105], flavio_n: [49, 54, 81], flavio_b: [49, 54, 81], st_tonstad: [42, 48, 88], st_teodores: [46, 54, 80], st_krylbo: [55, 51, 75], dalfred: [50, 50, 74], ravsten: [33, 33, 62], lavka: [210, 38, 46], stoyka: [200, 60, 93.4], tv: [111, 7.6, 64.4], besta: [120, 42, 38], kallax: [146.5, 39, 76.5], lillesater: [70, 79, 71], dyvlinge: [63, 75, 68], gullvalla: [142, 83, 78], saltmyran: [147, 79, 77], glostad: [121, 78, 68], puf: [41, 41, 44], lack: [55, 55, 45], landbana: [160, 230, 1.3], lohals: [133, 195, 1.3], tiphede: [155, 220, .2], lauters: [null, null, 151], nymane: [null, null, 160], kryuchki: [50, 8, 13], ficus: [null, null, 130], strelitzia: [null, null, 140], monstera: [null, null, 65], sanse: [null, null, 40], kashpo32: [34, 34, 32], kashpo24: [26, 26, 24], kashpo15: [20, 20, 18] };
  function razmery() { // измерить каждый предмет отдельно, в начале координат
    return Object.keys(KART).map(c => { const B = new Builder(); B.bb = new THREE.Box3(); M[c](B); const s = B.bb.getSize(new V3()); return [c, KART[c], [s.x, s.z, s.y].map(v => Math.round(v * 1000) / 10)]; });
  }

  // ---------- пустая комната ----------
  function shell(B, o = {}) {
    const { w, d, h, doorX, doorW, doorH, winX, winW, sill, winH } = ROOM, D = -d, L = .055, rev = .16, Z = D - rev, x1 = winX + winW, yt = sill + winH, dx = doorX + doorW;
    const q = (m, a, b, c, e, l = L) => B.add(m, G.grid(a, b, c, e, l), 9);
    q('tile', [0, 0, 0], [w, 0, 0], [w, 0, D], [0, 0, D], .042);
    B.layer = 'top:'; q('ceil', [0, h, D], [w, h, D], [w, h, 0], [0, h, 0], .07); B.layer = '';
    const bands = (list) => list || [[0, h, 'wall']];
    for (const [y0, y1, m] of bands(o.left)) q(m, [0, y0, 0], [0, y0, D], [0, y1, D], [0, y1, 0]);
    for (const [y0, y1, m] of bands(o.right)) q(m, [w, y0, D], [w, y0, 0], [w, y1, 0], [w, y1, D]);
    const fw = o.far || 'wall', nw = o.near || 'wall';
    q(fw, [0, 0, D], [winX, 0, D], [winX, h, D], [0, h, D]); q(fw, [x1, 0, D], [w, 0, D], [w, h, D], [x1, h, D]); q(fw, [winX, 0, D], [x1, 0, D], [x1, sill, D], [winX, sill, D]); q(fw, [winX, yt, D], [x1, yt, D], [x1, h, D], [winX, h, D]);
    q('wall', [winX, sill, D], [winX, sill, Z], [winX, yt, Z], [winX, yt, D]); q('wall', [x1, sill, Z], [x1, sill, D], [x1, yt, D], [x1, yt, Z]); q('wall', [winX, yt, D], [winX, yt, Z], [x1, yt, Z], [x1, yt, D]); q('plastic', [winX, sill, D], [x1, sill, D], [x1, sill, Z], [winX, sill, Z]);
    q(nw, [w, 0, 0], [dx, 0, 0], [dx, h, 0], [w, h, 0]); q(nw, [doorX, 0, 0], [0, 0, 0], [0, h, 0], [doorX, h, 0]); q(nw, [dx, doorH, 0], [doorX, doorH, 0], [doorX, h, 0], [dx, h, 0]);
    // плинтус
    const sk = (a, b, n) => { const [x0, z0] = a, [x, z] = b, o2 = .009; B.add('skirt', G.quad([x0 + n[0] * o2, 0, z0 + n[1] * o2], [x + n[0] * o2, 0, z + n[1] * o2], [x + n[0] * o2, .08, z + n[1] * o2], [x0 + n[0] * o2, .08, z0 + n[1] * o2]), .12); B.add('skirt', G.quad([x0 + n[0] * o2, .08, z0 + n[1] * o2], [x + n[0] * o2, .08, z + n[1] * o2], [x, .08, z], [x0, .08, z0]), .12); };
    sk([0, 0], [0, D], [1, 0]); sk([w, D], [w, 0], [-1, 0]); sk([0, D], [w, D], [0, 1]); sk([doorX - .06, 0], [0, 0], [0, -1]); sk([w, 0], [dx + .06, 0], [0, -1]);
    // окно: рама, импост, створки
    const bar = (x, y, ww, hh, zz = Z + .05, dd = .06) => F.box(B, 'plastic', x, y, zz, ww, hh, dd, .006);
    bar(winX + winW / 2, sill, winW, .06); B.layer = 'cor:'; bar(winX + winW / 2, yt - .06, winW, .06); B.layer = ''; bar(winX + .03, sill, .06, winH); bar(x1 - .03, sill, .06, winH); bar(winX + winW / 2, sill, .09, winH);
    for (const s of [0, 1]) { const cx = winX + .045 + (winW / 2) * (s + .5) - .02 + (s ? -.05 : 0), sw = winW / 2 - .09; bar(cx, sill + .055, sw, .06, Z + .07); B.layer = 'cor:'; bar(cx, yt - .115, sw, .06, Z + .07); B.layer = ''; bar(cx - sw / 2 + .03, sill + .055, .06, winH - .11, Z + .07); bar(cx + sw / 2 - .03, sill + .055, .06, winH - .11, Z + .07); F.box(B, 'plastic', cx + (s ? -1 : 1) * (sw / 2 - .03), sill + .6, Z + .115, .02, .12, .03, .006); }
    F.box(B, 'plastic', winX + winW / 2, sill - .022, D + .025, winW + .1, .022, .1, .006);
    // батарея
    B.at(1.835, .13, D + .075, 0, () => { F.box(B, 'plastic', 0, .0, 0, 1.25, .58, .1, .012, 2); B.add('plastic', G.sheet(216, 1, (u, v) => [(u - .5) * 1.2, .03 + v * .52, .06 + .005 * Math.sin(u * 36 * 6.28319)], 1.2, .52), 9); });
    B.add('steel', G.rod([1.16, .68, D + .08], [1.24, .68, D + .08], .016));
    // розетки
    for (const [x, y, t, ry] of [[.34, .22, d - .006, 0], [3.2, .22, d - .006, 0], [.006, .24, 2.75, 90], [w - .006, .24, 2.92, -90]]) B.put(x, t, ry, () => { for (let k = -1; k <= 1; k++) { F.box(B, 'plastic', k * .08, y, 0, .078, .08, .012, .004); B.at(k * .08, y + .04, .006, 0, () => B.add('plastic', G.cyl(.022, .022, .003, 16)), 90); } });
    for (const [x, t, ry] of [[.006, 2.75, 90], [w - .006, 2.92, -90]]) B.item('Розетки на стене', 'примерно ' + t.toFixed(2).replace('.', ',') + ' м от двери', 'По фото 30.11.2026, погрешность 15 см; обмерить', () => B.put(x, t, ry, () => F.box(B, 'plastic', 0, .235, .001, .24, .09, .006, .002)), { list: false, solid: false });
    // светильники
    B.layer = 'top:'; for (const t of [1.4, 2.65, 3.9]) B.put(1.8, t, 0, () => { F.box(B, 'plastic', 0, h - .055, 0, 1.2, .055, .3, .005); B.add(o.panels ? 'panelOn' : 'panel', G.quad([-.585, h - .0565, -.135], [.585, h - .0565, -.135], [.585, h - .0565, .135], [-.585, h - .0565, .135])); }); B.layer = '';
    // кондиционер над дверью
    B.layer = 'top:'; B.put(1.75, .11, 180, () => { F.box(B, 'plastic', 0, 2.18, 0, .82, .29, .21, .035, 4); F.box(B, 'black', 0, 2.185, .06, .7, .02, .06, .002); }); B.layer = '';
    // дверь
    B.layer = 'cor:';
    for (const x of [doorX - .03, dx + .03]) F.box(B, 'door', x, 0, 0, .06, doorH + .06, .13, .004); F.box(B, 'door', doorX + doorW / 2, doorH, 0, doorW, .06, .13, .004);
    q('wall', [doorX, 0, .12], [doorX, 0, 0], [doorX, doorH, 0], [doorX, doorH, .12]); q('wall', [dx, 0, 0], [dx, 0, .12], [dx, doorH, .12], [dx, doorH, 0]); q('wall', [doorX, doorH, .12], [doorX, doorH, 0], [dx, doorH, 0], [dx, doorH, .12]); q('tile', [doorX, 0, .12], [dx, 0, .12], [dx, 0, 0], [doorX, 0, 0]);
    B.item('Дверь', 'проём 80 × 200 см', 'Открывается внутрь: дуга на плане сверху', () => B.put(doorX + doorW / 2, -.02, 180, () => { F.box(B, 'door', 0, .01, 0, doorW - .004, doorH - .012, .04, .004); B.add('steel', G.rod([-.34, 1.02, .02], [-.34, 1.02, .065], .009)); B.add('steel', G.rod([-.345, 1.02, .065], [-.22, 1.02, .065], .009)); }), { list: false, solid: false }); B.layer = '';
  }

  // кухонный ряд 60+60+60: слева холодильник, дальше ящики, дальше шкаф
  function kitchen(B, o) {
    const d = o.d || .6; let x = 0; o.mods.forEach(m => { F.base(B, o, x + m.w / 2, m.w, m.k); x += m.w; });
    F.box(B, o.top, x / 2, .86, d / 2 + .005, x, .038, d + .015, .004, 1); F.box(B, o.back || o.front, x / 2, .898, .006, x, o.uy - .898, .012, .002);
    x = 0; o.mods.forEach((m, k) => { F.upper(B, o, x + m.w / 2, m.w, o.uy, o.uh, k % 2 ? 'L' : 'R'); x += m.w; });
    F.box(B, 'led', x / 2, o.uy - .008, .3, x - .06, .006, .012, .001); for (let k = 0; k < 4; k++) B.light(x * (k + .5) / 4, o.uy - .03, .28, [.16, .12, .08], .01);
  }
  // фасады высокого шкафа
  function tall(B, o, x, w, h, parts) { const d = .6; F.box(B, 'dark', x, 0, d / 2 - .03, w, .08, d - .06, .002); for (const [y0, y1, k] of parts) { if (k === 'open') { for (const s of [-1, 1]) F.box(B, o.front, x + s * (w / 2 - .009), y0, d / 2, .018, y1 - y0, d - .02, .001); F.box(B, o.inner || o.front, x, y0, .02, w, y1 - y0, .02, .001); F.box(B, o.inner || o.front, x, y0 - .01, d / 2, w, .02, d - .02, .001); F.box(B, o.inner || o.front, x, y1 - .01, d / 2, w, .02, d - .02, .001); } else { F.box(B, o.front, x, y0, d / 2 - .012, w, y1 - y0, d - .024, .002); F.front(B, o.front, x, y0, w, y1 - y0, d - .012, o.handle, o.hm, k === 'L' ? -1 : 1); } } }
  const appl = (B, rows) => { const box = B.items[B.items.length - 1].box; rows.forEach(([name, dims, note, url]) => B.items.push({ name, dims, note, url, box, solid: false, list: true, qty: 1 })); };

  const V = {};
  V.now = B => { shell(B, { panels: true }); return { views: [['От двери', 1.82, .3, 1.8, 4.8, 1.2], ['К двери', 1.0, 4.3, 1.9, 0, 1.2], ['К окну', 2.9, .8, 1.2, 4.8, 1.2]] }; };

  // ---------- общие куски ----------
  // когда сидят: спинка в 42 см от края стола — так же во всех вариантах; центр стула от края = 0,42 − глубина / 2
  const ST = { st_tonstad: .18, st_teodores: .15, st_krylbo: .165, flavio: .15, dalfred: .12 };
  const KOFE = ['Кофемашина', '', 'Ваша, в смету не входит; размер условный'], POSUDA = ['Посуда на шестерых', '', `IKEA, ${zl(sum([['servis', 1], ['kruzhka', 8], ['pribory', 1], ['stakany', 1]]))}: тарелки, кружки, приборы, стаканы`, TOV.t.servis[5]];
  const cena = c => [TOV.t[c][0], TOV.t[c][1], `${TOV.t[c][3]}, ${zl(TOV.t[c][2])}`, TOV.t[c][5]];
  const mesto = (B, code, x, t, ry, o = {}) => B.tov(code, () => B.put(x, t, ry, () => M[o.m || code](B, o.arg), o.y || 0), o);
  const ryad = (B, code, spots, o = {}) => spots.forEach(([x, t, ry], k) => mesto(B, code, x, t, ry, { ...o, list: k === 0, qty: spots.length }));
  const kruzhki = (B, x, t, y, spots) => spots.forEach(([a, b], k) => B.put(x + a, t + b, 40 * k, () => M.kruzhka(B), y));
  // KNOXHULT у левой стены от двери: холодильник 0,55 м, дальше тумба 1,2 м
  function kuhnya(B, dub) {
    mesto(B, 'lagan', 0, .345, 90); mesto(B, dub ? 'knox_dub' : 'knox', 0, 1.24, 90);
    if (!dub) { mesto(B, 'knox_v', 0, 1.24, 90, { y: 1.45, solid: false }); mesto(B, 'knox_v60', 0, .345, 90, { y: 1.6, solid: false }); }
    mesto(B, 'mik', .1, .9, 90, { y: .91, solid: false }); B.item(KOFE[0], KOFE[1], KOFE[2], () => B.put(.26, 1.32, 90, () => F.coffeeM(B), .91), { solid: false }); mesto(B, 'chaynik', .24, 1.6, 60, { y: .91, solid: false });
    kruzhki(B, .28, 1.72, .91, [[0, 0], [-.12, .02]]); appl(B, [POSUDA]);
  }
  const ekran = (B, x, t, ry, y = 1.12) => mesto(B, 'tv', x, t, ry, { y, solid: false, codes: [['tv', 1], ['kronsht', 1], ['hdmi', 1]], name: 'Телевизор Samsung UE50U7022HU, кронштейн, HDMI' });
  const shtory2 = B => B.tov('fridans', () => B.put(1.795, 4.78, 0, () => { for (const x of [-.63, .63]) { B.add('white', G.rod([x - .625, 2.38, 0], [x + .625, 2.38, 0], .022)); F.box(B, 'rolW', x, 2.1, 0, 1.2, .28, .004, .001); F.box(B, 'white', x, 2.08, 0, 1.2, .02, .014, .003); } }), { solid: false, qty: 2 });
  const kovrik = (B, code, x, t, ry = 0) => mesto(B, code, x, t, ry, { solid: false });
  const torsher = (B, x, t, ry = 0) => mesto(B, 'lauters', x, t, ry, { codes: [['lauters', 1], ['e27', 1]] });
  const veshalka = (B, x, t = 0, ry = 180) => mesto(B, 'kryuchki', x, t, ry, { y: 1.6, solid: false });
  const postery = (B, x, t, ry) => mesto(B, 'fiskbo', x, t, ry, { y: 1.35, solid: false });
  const rast = (B, code, x, t, r = .17) => mesto(B, code, x, t, 0, { foot: [x, t, r], codes: [[code, 1], [code === 'monstera' ? 'kashpo24' : 'kashpo32', 1]] });
  const sansev = (B, x, t, y) => mesto(B, 'sanse', x, t, 0, { y, solid: false, codes: [['sanse', 1], ['kashpo15', 1]] });
  const metodDveri = (B, list) => { const o = { front: 'white', handle: '', hm: 'steel', inner: 'white' }; for (const [x, parts] of list) tall(B, o, x, .6, 2.08, parts); };
  const POLN = [[.08, 2.08, 'R']], NISHA = [[.08, .88, 'L'], [.9, 1.3, 'open'], [1.32, 2.08, 'L']];
  const mikV = (B, x) => { F.box(B, 'glassBlack', x, .903, .43, .595, .392, .34, .006); F.box(B, 'steel', x + .26, .93, .6, .016, .33, .012, .004); };
  const ruchki = (B, list) => { for (const [x, y] of list) F.box(B, 'white', x, y, .612, .012, .32, .022, .004); };

  V.v1 = B => {
    shell(B); kuhnya(B);
    mesto(B, 'nasinge', 2.105, 1.97, 90); kruzhki(B, 2.105, 1.97, .75, [[-.2, .4], [.2, -.45]]); ryad(B, 'st_tonstad', [-1, 1].flatMap(q => [-.62, 0, .62].map(z => [2.105 + q * (.4 + ST.st_tonstad), 1.97 + z, q > 0 ? -90 : 90])));
    mesto(B, 'gullvalla', .42, 4.03, 90); mesto(B, 'lack', 1.3, 4.1, 0); mesto(B, 'puf', 2.15, 4.35, 0); mesto(B, 'besta', 3.6, 3.95, -90); ekran(B, 3.6, 3.95, -90, 1.0);
    kovrik(B, 'lohals', 1.4, 4.05, 90); torsher(B, .34, 2.75); rast(B, 'ficus', 2.85, 4.5);
    B.tov('ginstmott', () => { B.put(.4, 4.72, 0, () => F.curtain(B, 'ginC', .58, 2.44, 2)); B.put(3.2, 4.72, 0, () => F.curtain(B, 'ginC', .58, 2.44, 3)); B.add('black', G.rod([.1, 2.46, -4.72], [3.5, 2.46, -4.72], .012)); }, { solid: false, codes: [['ginstmott', 1], ['hugad', 1]], name: 'Шторы GINSTMOTT и карниз HUGAD' });
    veshalka(B, 2.92); postery(B, 0, 4.03, 90);
    return { gaps: [[.61, 1.6, 1.285, 1.6], [2.925, 1.97, 3.6, 1.97], [1.84, .06, 1.84, 1.01]], puti: [['слева от стола', 2.2, 3.5, [2.1, 3.6, 2.15]], ['справа от стола', 2.2, 3.5, [0, 2.1, 2.15]]], views: [['От двери', 1.9, .3, 1.95, 4.8, 1.05], ['За столом', 2.3, 1.15, 2.3, 4.8, 1.0, 1.2], ['С дивана', .55, 3.9, 3.6, 3.6, 1.0, 1.15], ['К двери', 2.95, 4.4, 1.1, 0, 1.0], ['Кухня', 2.4, 1.6, 0, .95, 1.15]] };
  };

  V.v2 = B => {
    shell(B, { right: [[0, ROOM.h, 'navy']] });
    B.tov('metod_lod', () => B.put(0, .06, 90, () => { metodDveri(B, [[.3, POLN], [.9, NISHA], [1.5, NISHA], [2.1, POLN]]); mikV(B, .9); B.at(1.46, .912, .3, 0, () => F.coffeeM(B, 'black')); ruchki(B, [[.555, 1.05], [.645, .5], [.645, 1.4], [1.755, .5], [1.755, 1.4], [1.845, 1.05]]); F.box(B, 'white', 2.406, 0, .31, .012, 2.08, .615, .001); }), { codes: [['metod_lod', 1], ['metod_mik', 2], ['metod_pol', 1], ['panel', 1], ['cokol', 2], ['nozki', 8], ['ruchki', 3], ['petli', 1]], name: 'Шкаф-стена METOD / VALLSTENA', dims: '240 × 62 × 208 см, четыре шкафа с фурнитурой' });
    kruzhki(B, .36, 1.75, .912, [[0, 0], [-.1, .03]]); appl(B, [cena('lagan_v'), cena('mik_v'), KOFE, cena('chaynik'), POSUDA]);
    mesto(B, 'tarsele', 2.11, 2.03, 90); kruzhki(B, 2.11, 2.03, .77, [[.2, -.35], [-.22, .4]]);
    ryad(B, 'flavio_n', [-.64, 0, .64].map(z => [1.56, 2.03 + z, 90])); ryad(B, 'flavio_b', [-.64, 0, .64].map(z => [2.66, 2.03 + z, -90])); ekran(B, 2.94, 0, 180);
    B.put(3.599, 2.03, -90, () => B.at(0, 1.2, 0, 0, () => B.add('logo', G.quad([-.95, 0, .003], [.95, 0, .003], [.95, .757, .003], [-.95, .757, .003], [[0, 0], [1, 0], [1, 1], [0, 1]]))));
    mesto(B, 'lagkapten', 2.6, 4.4, 0, { m: 'stoyka', codes: [['lagkapten', 1], ['olov', 4]], name: 'Стойка: столешница LAGKAPTEN и ножки OLOV', dims: '200 × 60 × 93 см' }); kruzhki(B, 2.5, 4.4, .934, [[0, 0]]); sansev(B, 3.3, 4.5, .934); ryad(B, 'ravsten', [-.65, 0, .62].map(x => [2.6 + x, 4.02, 0]));
    ryad(B, 'lillesater', [[.44, 3.62, 88], [.44, 4.36, 92]]); kovrik(B, 'landbana', .82, 3.63);
    B.tov('panG', () => B.put(0, 3.95, 90, () => ['panG', 'panS', 'panG'].forEach((m, k) => [0, .6].forEach(y => B.at(-.36 + k * .36, 1.02 + y, .022, 0, () => B.add(m, G.rbox(.298, .596, .04, .018, 3)))))), { solid: false, codes: [['panG', 4], ['panS', 2]], name: 'Мягкие панели SIMPLE', dims: '6 шт. по 30 × 60 см' });
    torsher(B, .34, 2.83, 30); shtory2(B); mesto(B, 'nymane', 3.44, 3.42, 0, { codes: [['nymane', 1], ['gu10', 3]] });
    return { gaps: [[.6, 2.03, 1.27, 2.03], [2.95, 2.03, 3.6, 2.03], [2.2, 3.03, 2.2, 3.85], [1.84, .06, 1.84, 1.02]], puti: [['слева от стола', 1.4, 3.6, [2.3, 3.6, 2.15]], ['справа от стола', 1.4, 3.6, [0, 2.1, 2.15]]], views: [['От двери', 1.9, .25, 2.0, 4.8, 1.0], ['За столом', 1.35, 2.6, 3.4, .4, 1.15, 1.2], ['Клиент видит', 1.5, 2.15, 3.6, 2.1, 1.2, 1.2], ['К двери', 2.5, 3.6, 1.6, 0, 1.1], ['Кресла', 2.2, 3.4, 0, 3.8, .9], ['Кухня', 2.75, 1.0, 0, 1.25, 1.1]] };
  };

  V.v3 = B => {
    shell(B); kuhnya(B, true);
    mesto(B, 'lavka', 3.41, 2.5, 90); B.tov('panG', () => B.put(3.6, 2.5, -90, () => [-.9, -.3, .3, .9].forEach(x => B.at(x, .56, .022, 0, () => B.add('panG', G.rbox(.596, .298, .04, .018, 3))))), { solid: false, qty: 4, name: 'Спинка лавки: мягкие панели SIMPLE', dims: '4 шт. по 60 × 30 см' });
    ryad(B, 'vihals74', [1.75, 2.5, 3.25].map(t => [2.91, t, 0])); kruzhki(B, 2.91, 1.75, .75, [[.05, 0], [-.15, .1]]); kruzhki(B, 2.91, 3.2, .75, [[0, .05]]); ryad(B, 'st_tonstad', [1.75, 2.5, 3.25].map(t => [2.54 - ST.st_tonstad, t, 90]));
    mesto(B, 'kallax', 0, 2.72, 90); ekran(B, 0, 2.72, 90, 1.15); mesto(B, 'dyvlinge', .85, 4.32, 110); mesto(B, 'lack', 1.6, 4.35, 0); mesto(B, 'puf', 2.35, 4.45, 0);
    kovrik(B, 'tiphede', 1.25, 4.0, 90); torsher(B, .34, 3.82, 30); rast(B, 'monstera', 3.3, 4.45, .13); sansev(B, 1.0, 4.74, .88); shtory2(B); veshalka(B, 2.92); postery(B, 3.6, 2.5, -90);
    return { gaps: [[.61, 1.75, 2.12, 1.75], [.39, 2.72, 2.12, 2.72], [1.84, .06, 1.84, 1.53]], puti: [['к окну', 1.85, 3.6], ['к креслу', 1.3, 3.45]], views: [['От двери', 1.75, .25, 1.95, 4.8, 1.05], ['На лавке', 3.25, 2.6, 0, 2.6, 1.1, 1.18], ['За столом', 1.7, 1.2, 3.2, 3.6, .95, 1.3], ['Кресло', .75, 3.9, 3.4, 1.2, 1.0, 1.15], ['К двери', 2.1, 4.5, 1.6, 0, 1.0], ['Кухня', 2.3, 1.5, 0, .95, 1.1]] };
  };

  // METOD в два шкафа у двери справа; встреча — столы в ряд, отдых — столы сложены
  function v4(B, rest) {
    shell(B, { left: [[0, ROOM.h, 'ziel']] });
    B.tov('metod_lod', () => B.put(3.6, 0, 180, () => { metodDveri(B, [[.3, POLN], [.9, NISHA]]); mikV(B, .9); ruchki(B, [[.555, 1.05], [.645, .5], [.645, 1.4]]); F.box(B, 'white', 1.206, 0, .31, .012, 2.08, .615, .001); }), { codes: [['metod_lod', 1], ['metod_mik', 1], ['panel', 1], ['cokol', 1], ['nozki', 4], ['ruchki', 2], ['petli', 1]], name: 'Шкаф-кухня METOD / VALLSTENA', dims: '120 × 62 × 208 см' });
    appl(B, [cena('lagan_v'), cena('mik_v'), cena('chaynik'), [KOFE[0], '', 'Ваша, в смету не входит; место — в шкафу или на подоконнике'], POSUDA]);
    if (!rest) {
      ryad(B, 'mitzon_sk', [1.95, 3.35].map(t => [2.2, t, 90])); kruzhki(B, 2.2, 2.1, .75, [[.1, 0], [-.2, .6]]); ryad(B, 'st_teodores', [-1, 1].flatMap(q => [-.85, 0, .85].map(z => [2.2 + q * (.35 + ST.st_teodores), 2.65 + z, q > 0 ? -90 : 90])));
      ryad(B, 'glostad', [1.78, 3.02].map(t => [.39, t, 90])); ryad(B, 'puf', [[.25, 3.88, 0], [.3, 1.0, 0]]);
    } else {
      ryad(B, 'mitzon_sk', [3.28, 3.08].map(x => [x, 1.55, -90]), { arg: true }); [2.75, 3.4].forEach((t, q) => B.tov('st_teodores', () => { for (let k = 0; k < 3; k++) B.put(3.28, t, -90, () => M.st_teodores(B), k * .1); }, { list: q === 0, qty: 6, codes: [['st_teodores', 1]], dims: 'две стопки по три' }));
      ryad(B, 'glostad', [[.39, 2.45, 90], [1.45, 4.3, 0]]); ryad(B, 'puf', [[1.5, 2.9, 0], [2.3, 3.4, 0]]);
    }
    ekran(B, .72, 0, 180); kovrik(B, 'tiphede', 1.6, 2.6); torsher(B, .34, .62, 60); rast(B, 'monstera', .3, 4.5, .13); rast(B, 'strelitzia', 3.3, 4.5); for (const [k, x] of [[0, .9], [1, 1.8], [2, 2.7]]) mesto(B, 'sanse', x, 4.76, 0, { y: .88, solid: false, list: !k, qty: 3, codes: [['sanse', 3], ['kashpo15', 3]] });
    shtory2(B); veshalka(B, 3.6, 4.0, -90);
    return { gaps: rest ? [[.79, 2.0, 2.77, 2.0], [1.84, .06, 1.84, 2.7]] : [[.76, 1.75, 1.44, 1.75], [2.97, 2.65, 3.6, 2.65], [1.84, .06, 1.84, 1.24]], puti: rest ? [['к окну', 2.3, 2.6], ['к дивану', 1.3, 2.2]] : [['слева от стола', 1.1, 4.0, [1.7, 3.6, 2.15]], ['справа от стола', 3.275, 3.6, [0, 2.3, 2.15]]], views: rest ? [['От двери', 1.85, .3, 1.6, 4.8, 1.0], ['С дивана', .6, 2.5, 3.4, 2.4, 1.0, 1.1], ['К двери', 2.4, 4.0, 1.6, 0, 1.0], ['Столы', 1.4, 1.8, 3.5, 1.6, .9]] : [['От двери', 1.7, .3, 1.75, 4.8, 1.05], ['За столом', 1.65, 2.6, 3.4, 2.6, 1.05, 1.2], ['С дивана', .6, 3.0, 3.4, 2.0, 1.0, 1.1], ['К двери', 2.9, 4.2, 1.6, 0, 1.0], ['Кухня', 2.0, 1.9, 3.1, 0, 1.1]] };
  }
  V.v4 = B => v4(B, false); V.v4b = B => v4(B, true);

  // ---------- три варианта без потолка: ничего не вешаем и не проводим ----------
  V.v5 = B => {
    shell(B); kuhnya(B, true);
    mesto(B, 'tonstad', 2.69, 3.2, 90); kruzhki(B, 2.69, 3.0, .75, [[.1, 0], [-.2, .6]]); mesto(B, 'lavka', 3.4, 3.2, 90); ryad(B, 'st_tonstad', [-.62, 0, .62].map(z => [2.265 - ST.st_tonstad, 3.2 + z, 90]));
    mesto(B, 'saltmyran', .4, 3.62, 90); kovrik(B, 'lohals', 1.15, 3.6); mesto(B, 'besta', 2.94, 0, 180); ekran(B, 2.94, 0, 180, 1.05); torsher(B, .34, 2.42, 30); rast(B, 'ficus', .36, 4.58); sansev(B, 3.4, .22, .38); shtory2(B); veshalka(B, .7); postery(B, 0, 3.62, 90);
    return { gaps: [[.8, 3.2, 1.85, 3.2], [.61, 1.4, 3.6, 1.4]], puti: [['к окну', 1.4, 3.9], ['к дивану', 1.3, 3.2], ['к экрану', 2.9, 1.2]], views: [['От двери', 1.85, .3, 1.9, 4.8, 1.0], ['За столом', 1.95, 2.6, 3.5, 4.2, .95, 1.2], ['С дивана', .6, 3.6, 3.5, 2.6, 1.0, 1.1], ['К двери', 1.5, 4.4, 2.2, 0, 1.0], ['Кухня', 2.4, 1.7, 0, 1.0, 1.1]] };
  };

  V.v6 = B => {
    shell(B); kuhnya(B);
    mesto(B, 'mitzon105', 2.08, 2.65, 90); kruzhki(B, 2.08, 2.65, 1.05, [[.2, .3], [-.25, -.3]]); ryad(B, 'dalfred', [[-1, -.33], [-1, .33], [1, -.33], [1, .33]].map(([q, z]) => [2.08 + q * (.54 + ST.dalfred), 2.65 + z, 0]).concat([[2.08, 2.65 - .7 - ST.dalfred, 0], [2.08, 2.65 + .7 + ST.dalfred, 0]]));
    mesto(B, 'glostad', .39, 4.15, 90); mesto(B, 'dyvlinge', 3.1, 4.3, -100); mesto(B, 'lack', 1.4, 4.4, 0); kovrik(B, 'tiphede', 1.75, 4.02, 90); ekran(B, 2.94, 0, 180, 1.2); mesto(B, 'nymane', .2, 3.25, 0, { codes: [['nymane', 1], ['gu10', 3]] }); sansev(B, 2.6, 4.74, .88); shtory2(B); veshalka(B, .7);
    return { gaps: [[2.99, 2.65, 3.6, 2.65], [0, 2.75, 1.17, 2.75]], puti: [['справа от стола', 3.285, 3.4, [0, 2.1, 2.2]], ['слева от стола', .72, 2.85, [2.1, 3.6, 2.2]]], views: [['От двери', 1.85, .3, 1.9, 4.8, 1.0], ['За столом', 1.1, 1.9, 3.2, 3.6, 1.0, 1.45], ['С дивана', .6, 4.1, 3.3, 2.0, 1.0, 1.1], ['К двери', 2.6, 4.3, 1.8, 0, 1.0], ['Кухня', 2.6, 1.5, 0, 1.0, 1.1]] };
  };

  V.v7 = B => {
    shell(B); kuhnya(B);
    mesto(B, 'vihals180', 2.15, 1.85, 90); kruzhki(B, 2.15, 1.85, .75, [[.15, -.3], [-.15, .35]]); ryad(B, 'st_krylbo', [-1, 1].flatMap(q => [-.6, 0, .6].map(z => [2.15 + q * (.37 + ST.st_krylbo), 1.85 + z, q > 0 ? -90 : 90])));
    mesto(B, 'saltmyran', .4, 4.0, 90); ryad(B, 'dyvlinge', [[3.14, 3.72, -90], [3.14, 4.4, -90]]); mesto(B, 'lack', 1.75, 3.95, 0); kovrik(B, 'landbana', 1.8, 3.9, 90); torsher(B, .34, 2.78, 30); rast(B, 'ficus', 1.2, 4.55); ekran(B, 2.94, 0, 180); shtory2(B); veshalka(B, .7); postery(B, 0, 4.0, 90);
    return { gaps: [[.61, 1.5, 1.36, 1.5], [2.94, 1.85, 3.6, 1.85], [2.03, 3.7, 2.76, 3.7]], puti: [['слева от стола', 2.1, 3.25, [2.1, 3.6, 2.15]], ['справа от стола', 2.1, 3.25, [0, 2.1, 2.15]], ['к креслам', 2.4, 3.95]], views: [['От двери', 1.85, .3, 1.9, 4.8, 1.0], ['За столом', 1.5, 1.3, 3.3, 3.4, 1.0, 1.2], ['С дивана', .6, 4.0, 3.4, 2.4, 1.0, 1.1], ['К двери', 2.2, 4.4, 1.8, 0, 1.0], ['Кухня', 2.7, 1.5, 0, 1.0, 1.1]] };
  };

  function build(key) {
    const B = new Builder(), meta = V[key](B);
    const list = Object.values(B.buckets).map(b => ({ mat: b.mat, layer: b.layer, p: new Float32Array(b.p), n: new Float32Array(b.n), uv: new Float32Array(b.uv), i: new Uint32Array(b.i), r: b.r }));
    let h = 0, nv = 0; for (const b of list) { nv += b.p.length / 3; for (let k = 0; k < b.i.length; k++) h = (Math.imul(h, 31) + b.i[k]) | 0; }
    return { list, nv, hash: h >>> 0, items: B.items, lights: B.lights, views: meta.views, gaps: meta.gaps || [], puti: meta.puti || [] };
  }
  return { ROOM, MATS, build, razmery, keys: Object.keys(V) };
});
