// Чтение сеток, которые пишет tools/update_model.py
import * as THREE from 'three';

async function inflate(res) {
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf[0] !== 0x1f || buf[1] !== 0x8b) return buf.buffer;      // сервер уже распаковал сам
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

/** Лента пёрфлинга шириной 3,2 мм: идёт по наружному контуру чёрной полосы модели и повторяет выпуклость деки.
 *  strip — место на ленте в мм: вдоль контура и поперёк от края. Берёт контур из модели, поэтому следует за правками в CAD */
export function purfStrip(parts, width = 3.2) {
  const mid = topLoop(parts.get('PurfTopW')), outer = farEdge(topLoop(parts.get('PurfTopB')), mid), inner = farEdge(topLoop(parts.get('PurfTopB2')), mid); if (!outer || !inner) return null;
  const n = outer.length, P = [], N = [], S = [], I = [];
  let area = 0; for (let i = 0; i < n; i++) { const a = outer[i], b = outer[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const side = Math.sign(area) || 1, open = Math.hypot(outer[0][0] - outer[n - 1][0], outer[0][1] - outer[n - 1][1]) > 12, last = open ? n - 1 : n; let s = 0;      // у грифа полоса прерывается
  const put = (x, y, z, nx, ny, nz, u, v) => { P.push(x, y, z); N.push(nx, ny, nz); S.push(u, v); };
  for (let i = 0; i <= last; i++) {
    const p = outer[i % n], a = outer[(i - 1 + n) % n], b = outer[(i + 1) % n];
    let u1 = unit(p[0] - a[0], p[1] - a[1]), u2 = unit(b[0] - p[0], b[1] - p[1]); if (open && !i) u1 = u2; if (open && i === last) u2 = u1; const t = unit(u1[0] + u2[0], u1[1] + u2[1]), nx = -t[1] * side, ny = t[0] * side, k = 1 / Math.max(.5, nx * -u2[1] * side + ny * u2[0] * side);
    // наклон деки у края — по внутренней кромке соседней полосы
    let q = null, best = 1e9; for (let j = 1; j < inner.length; j++) { const a = inner[j - 1], b = inner[j], X = b[0] - a[0], Y = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * X + (p[1] - a[1]) * Y) / (X * X + Y * Y || 1))), v = a.map((c, k) => c + (b[k] - c) * t), d = (v[0] - p[0]) ** 2 + (v[1] - p[1]) ** 2; if (d < best) { best = d; q = v; } }
    const slope = (q[2] - p[2]) / Math.max(.5, Math.sqrt(best)), x = p[0] + nx * width * k, y = p[1] + ny * width * k, z = p[2] + slope * width, h = .02, up = unit(-slope * nx, -slope * ny, 1);
    if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]);
    put(p[0], p[1], p[2] + h, ...up, s, 0); put(x, y, z + h, ...up, s, width);
    put(p[0], p[1], p[2] + h, -nx, -ny, 0, s, 0); put(p[0], p[1], p[2] - 1.4, -nx, -ny, 0, s, 0); put(x, y, z + h, nx, ny, 0, s, width); put(x, y, z - 1.4, nx, ny, 0, s, width);
    if (i < last) { const o = i * 6, e = o + 6, f = (a, b, c, d) => side > 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); f(o, o + 1, e, e + 1); f(o + 3, o + 2, e + 3, e + 2); f(o + 4, o + 5, e + 4, e + 5); }
  }
  // длина считается от стыка двух половин на хвосте: в одну сторону плюс, в другую минус
  let tail = -1e9, from = 0; for (let i = 0; i < last; i++) { const a = outer[i], b = outer[(i + 1) % n]; if (a[1] * b[1] > 0 || a[1] === b[1]) continue; const t = a[1] / (a[1] - b[1]), x = a[0] + (b[0] - a[0]) * t; if (x > tail) { tail = x; from = S[i * 12] + (S[(i + 1) * 12] - S[i * 12]) * t; } }
  for (let i = 0; i < S.length; i += 2) S[i] -= from;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('strip', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I);
  g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
const unit = (...v) => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };
/** Та часть кромки, что лежит дальше от соседней полосы mid */
function farEdge(loop, mid) {
  if (!loop || !mid) return null; const n = loop.length;
  const far = loop.map(p => { for (let i = 0; i < mid.length; i++) { const a = mid[i], b = mid[(i + 1) % mid.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) < .3) return false; } return true; });
  const from = far.findIndex((v, i) => v && !far[(i - 1 + n) % n]), start = Math.max(0, from), out = [];
  for (let i = 0; i < n && far[(start + i) % n]; i++) out.push(loop[(start + i) % n]);
  return out.length > 20 ? out : null;
}
/** Самая длинная кромка верхней грани детали, замкнутая */
function topLoop(g) {
  if (!g) return null; const p = g.attributes.position, m = g.attributes.normal, idx = g.index.array, ids = new Map(), V = [], E = new Map();
  const id = i => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 50)).join(); if (!ids.has(k)) { ids.set(k, V.length); V.push([p.getX(i), p.getY(i), p.getZ(i)]); } return ids.get(k); };
  for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]]; if (t.some(a => m.getZ(a) < .7)) continue; const v = t.map(id); for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if (a !== b) { if (E.get(b + '_' + a)) E.delete(b + '_' + a); else E.set(a + '_' + b, [a, b]); } } }
  const next = new Map([...E.values()]), loops = [];
  while (next.size) { const [s] = next.keys(), l = []; let v = s; while (next.has(v)) { l.push(V[v]); const w = next.get(v); next.delete(v); v = w; } let L = 0; for (let i = 1; i < l.length; i++) L += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (l.length > 20) loops.push([L, l]); }
  loops.sort((a, b) => b[0] - a[0]); return loops[0]?.[1];
}

/** -> Map имя детали -> BufferGeometry в мм системы модели */
export async function loadParts(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const buf = await inflate(res), n = new DataView(buf).getUint32(0, true), bytes = new Uint8Array(buf);
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))), base = 4 + n, out = new Map();
  for (const p of head.parts) {
    let at = base + p.at;
    const col = k => {                       // младшие байты, старшие байты, разности
      const r = new Uint16Array(k); let v = 0;
      for (let i = 0; i < k; i++) { v = (v + bytes[at + i] + (bytes[at + k + i] << 8)) & 65535; r[i] = v; }
      at += 2 * k; return r;
    };
    const q = [col(p.v), col(p.v), col(p.v)], a = col(p.v), b = col(p.v), idx = col(p.i);
    const P = new Float32Array(p.v * 3), N = new Float32Array(p.v * 3);
    for (let i = 0, j = 0; i < p.v; i++, j += 3) {
      for (let k = 0; k < 3; k++) P[j + k] = head.min[k] + q[k][i] * head.step;
      let x = a[i] / 2047.5 - 1, y = b[i] / 2047.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (t >= 0 ? 1 : -1); y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1); }
      const l = Math.hypot(x, y, z); N[j] = x / l; N[j + 1] = y / l; N[j + 2] = z / l;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingBox(); g.computeBoundingSphere(); out.set(p.name, g);
  }
  return out;
}
