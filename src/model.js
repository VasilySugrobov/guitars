// Чтение сеток, которые пишет tools/update_model.py
import * as THREE from 'three';

async function inflate(res) {
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf[0] !== 0x1f || buf[1] !== 0x8b) return buf.buffer;      // сервер уже распаковал сам
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

/** Лента пёрфлинга шириной 3,2 мм: её внутренний край — кромка деки у канавки, наружный лежит у канта. Высота продолжает выпуклость деки.
 *  strip — место на ленте в мм: вдоль контура и поперёк от края. Контур берётся из модели, поэтому лента следует за правками в CAD */
export function purfStrip(parts, width = 3.2) {
  const edge = parts.has('Top') && parts.has('PurfTopB') && run(topLoops(parts.get('Top')).find(l => l.some(p => p[2] > -.3)), rim(parts.get('PurfTopB'))); if (!edge) return null;
  const { pts, open } = edge, n = pts.length, last = open ? n - 1 : n, P = [], N = [], S = [], I = []; let area = 0, s = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const side = Math.sign(area) || 1, out = [], put = (x, y, z, nx, ny, nz, u, v) => { P.push(x, y, z); N.push(nx, ny, nz); S.push(u, v); };      // у грифа лента прерывается
  for (let i = 0; i <= last; i++) {
    const p = pts[i % n], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    let u1 = unit(p[0] - a[0], p[1] - a[1]), u2 = unit(b[0] - p[0], b[1] - p[1]); if (open && !i) u1 = u2; if (open && i === last) u2 = u1;
    const t = unit(u1[0] + u2[0], u1[1] + u2[1]), nx = t[1] * side, ny = -t[0] * side, k = 1 / Math.max(.5, nx * u2[1] * side - ny * u2[0] * side);      // nx, ny — наружу, к канту
    const up = unit(p[3], p[4], p[5]), x = p[0] + nx * width * k, y = p[1] + ny * width * k, h = .02, z = p[2] - (up[0] * (x - p[0]) + up[1] * (y - p[1])) / up[2];
    if (i) s += Math.hypot(x - out[i - 1][0], y - out[i - 1][1]); out.push([x, y, s]);
    put(x, y, z + h, ...up, s, 0); put(p[0], p[1], p[2] + h, ...up, s, width);
    put(x, y, z + h, nx, ny, 0, s, 0); put(x, y, z - 1.4, nx, ny, 0, s, 0); put(p[0], p[1], p[2] + h, -nx, -ny, 0, s, width); put(p[0], p[1], p[2] - 1.4, -nx, -ny, 0, s, width);
    if (i < last) { const o = i * 6, e = o + 6, f = (a, b, c, d) => side > 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); f(o, o + 1, e, e + 1); f(o + 3, o + 2, e + 3, e + 2); f(o + 4, o + 5, e + 4, e + 5); }
  }
  // длина считается от стыка двух половин на хвосте: в одну сторону плюс, в другую минус
  let tail = -1e9, from = 0; for (let i = 0; i < last; i++) { const a = out[i], b = out[i + 1]; if (a[1] * b[1] > 0 || a[1] === b[1]) continue; const t = a[1] / (a[1] - b[1]), x = a[0] + (b[0] - a[0]) * t; if (x > tail) { tail = x; from = a[2] + (b[2] - a[2]) * t; } }
  for (let i = 0; i < S.length; i += 2) S[i] -= from;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('strip', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I);
  g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
/** Среднее кольцо розетки одной деталью: узор на нём рисует шейдер, а тонкие кольца по сторонам остаются из модели. -> [сетка, имена вошедших деталей] */
export function rosetteRing(parts, [cx, r0, r1] = ROSETTE) {
  const names = [...parts.keys()].filter(n => { if (!/^Ros(Black|White)/.test(n)) return false; const b = parts.get(n).boundingBox, r = b.max.y; return r > r0 && r < r1; }); if (!names.length) return null;
  const P = [], N = [], I = []; for (const n of names) { const g = parts.get(n), o = P.length / 3; for (const v of g.attributes.position.array) P.push(v); for (const v of g.attributes.normal.array) N.push(v); for (const v of g.index.array) I.push(v + o); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeBoundingBox(); g.computeBoundingSphere(); return [g, names];
}
/** Кнопка ремня на пятке: головка как у кнопки на хвосте, вместо конуса шуруп. В CAD её пока нет, место ищется по поверхности грифа.
 *  Точка выбрана между футорками пятки, чтобы шуруп шёл в цельное дерево. -> { StrapPin, StrapScrew } */
export function strapButton(parts, x = 344, z = -46, length = 20) {
  const neck = parts.get('Neck'), pin = parts.get('EndPin'); if (!neck || !pin) return null;
  const hit = new THREE.Raycaster(new THREE.Vector3(x, 60, z), new THREE.Vector3(0, -1, 0)).intersectObject(new THREE.Mesh(neck))[0]; if (!hit) return null;
  const p = pin.attributes.position, src = pin.index.array, b = pin.boundingBox, mid = (b.min.z + b.max.z) / 2, I = []; let face = 1e9;
  for (let i = 0; i < p.count; i++) if (Math.hypot(p.getY(i), p.getZ(i) - mid) > 6) face = Math.min(face, p.getX(i));      // плоскость, которой кнопка прижата к дереву
  for (let i = 0; i < src.length; i += 3) if ([0, 1, 2].every(k => p.getX(src[i + k]) > face - .05)) I.push(src[i], src[i + 1], src[i + 2]);
  const turn = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), hit.normal)).setPosition(hit.point.addScaledVector(hit.normal, -.5));
  const done = g => { g.applyMatrix4(turn); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
  const head = pin.clone().setIndex(I).translate(-face, 0, -mid), screw = new THREE.LatheGeometry([[0, -length], [1.2, 3 - length], [1.75, 6 - length], [1.75, -.1], [4.2, 0], [4.2, .3], [0, .3]].map(q => new THREE.Vector2(...q)), 32).rotateZ(-Math.PI / 2);
  return { StrapPin: done(head), StrapScrew: done(screw) };
}
const ROSETTE = [503.67, 56.6, 62.6];      // центр отверстия по x и границы среднего кольца, мм
const unit = (...v) => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };
/** Кромки верхних граней: направленные рёбра, у которых нет пары */
function edges(g) {
  const p = g.attributes.position, m = g.attributes.normal, idx = g.index.array, ids = new Map(), V = [], E = new Map();
  const id = i => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 50)).join(); if (!ids.has(k)) { ids.set(k, V.length); V.push([p.getX(i), p.getY(i), p.getZ(i), m.getX(i), m.getY(i), m.getZ(i)]); } return ids.get(k); };
  for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]]; if (t.some(a => m.getZ(a) < .7)) continue; const v = t.map(id); for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if (a !== b) { if (E.get(b + '_' + a)) E.delete(b + '_' + a); else E.set(a + '_' + b, [a, b]); } } }
  return [V, [...E.values()]];
}
const rim = g => { const [V, E] = edges(g); return E.map(([a, b]) => [V[a], V[b]]); };
/** Замкнутые кромки, от длинной к короткой */
function topLoops(g) {
  const [V, E] = edges(g), next = new Map(E), loops = [];
  while (next.size) { const [s] = next.keys(), l = []; let v = s; while (next.has(v)) { l.push(V[v]); const w = next.get(v); next.delete(v); v = w; } let L = 0; for (let i = 1; i < l.length; i++) L += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (l.length > 20) loops.push([L, l]); }
  return loops.sort((a, b) => b[0] - a[0]).map(l => l[1]);
}
/** Самый длинный участок кромки, который прилегает к отрезкам near */
function run(loop, near, gap = .3) {
  if (!loop) return null; const n = loop.length;
  const ok = loop.map(p => near.some(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) < gap; }));
  if (ok.every(Boolean)) return { pts: loop, open: false };
  let best = []; for (let i = 0; i < n; i++) if (ok[i] && !ok[(i - 1 + n) % n]) { const l = []; for (let k = 0; k < n && ok[(i + k) % n]; k++) l.push(loop[(i + k) % n]); if (l.length > best.length) best = l; }
  return best.length > 20 ? { pts: best, open: true } : null;
}

/** -> Map имя детали -> BufferGeometry в мм системы модели */
export async function loadParts(url) {
  const res = await fetch(url, { cache: 'no-cache' });      // сверяется с сервером: новый код не должен получить старую модель из памяти браузера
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
