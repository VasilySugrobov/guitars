// Темы сайта. Цвета лежат в начале style.css, отсюда их берут фон, снимок, PDF и подсветка гитары. Выбор запоминает короткий скрипт в index.html.
import { Color } from 'three';

export const THEMES = [['sand', 'Sand'], ['ember', 'Ember'], ['dusk', 'Dusk'], ['rose', 'Rose'], ['citrus', 'Citrus'], ['peach', 'Peach'], ['cherry', 'Cherry'], ['neon', 'Neon'],
  ['sunset', 'Sunset'], ['shine', 'Shine'], ['night', 'Night']].map(([id, name]) => ({ id, name }));
const root = document.documentElement, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Тема целиком: id, имя и пять цветов от тёмного к светлому */
export function theme(id = root.dataset.theme) {
  const t = THEMES.find(x => x.id === id) || THEMES[0]; if (t.c) return t;
  const e = document.createElement('i'); e.dataset.theme = t.id; root.append(e); const s = getComputedStyle(e); t.hex = [0, 1, 2, 3, 4].map(i => s.getPropertyValue('--c' + i).trim()); e.remove(); t.c = t.hex.map(rgb); return t;
}
export function setTheme(id) { root.dataset.theme = id; try { localStorage.setItem('theme', id); } catch { /* память браузера закрыта */ } }

/** Тёмный лист: почти чёрный фон, свечение слева внизу и сверху */
function dark(g, w, h, [base, left, top]) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (const [x, y, r, c] of [[0, .8, .6, left], [.77, 0, .4, top]]) { const a = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * r); a.addColorStop(0, c); a.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = a; g.fillRect(0, 0, w, h); }
}
const NIGHT = ['#030407', '#051226', '#0e2850', '#2a4a7c'].map(rgb), lum = c => c.reduce((a, v, i) => a + (v / 255) ** 2.2 * [.21, .72, .07][i], 0);
/** Фон темы на холсте w × h: штукатуренная стена, на которую сбоку падает тёплый свет */
export function paint(g, w, h, t = theme()) {
  const k = Math.min(1, 1500 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k), c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'), im = q.createImageData(W, H), D = im.data, [c0, c1, c2, c3] = t.id === 'night' ? NIGHT : t.c, wide = w > h;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, N = 96, L = Array.from({ length: N * N }, rnd), at = (x, y) => L[(y & N - 1) % N * N + (x & N - 1) % N];
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return at(i, j) * (1 - a) * (1 - b) + at(i + 1, j) * a * (1 - b) + at(i, j + 1) * (1 - a) * b + at(i + 1, j + 1) * a * b; };
  const cx = wide ? .66 : .56, cy = wide ? .40 : .34, rx = wide ? .62 : .95, ry = wide ? .86 : .62, S = 1 / (Math.max(W, H) / 1500);
  const lo = c0.map((v, j) => v * .8 + c1[j] * .2), mid = c1.map((v, j) => v * .62 + c2[j] * .38), top = c2.map((v, j) => v * .55 + c3[j] * .45), calm = t.id === 'sand' ? 1 : Math.min(1, (.27 / lum(top)) ** (1 / 2.2)), hi = top.map(v => v * calm);      // светлое пятно не ярче, чем нужно белым надписям
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const u = (x / W - cx) / rx, v = (y / H - cy) / ry, d = Math.hypot(u + v * .18, v), p = Math.exp(-d * d * 2.1), X = x * S, Y = y * S;
    const m = (vn(X / 210, Y / 120) - .5) * .11 + (vn(X / 46 + 9, Y / 30) - .5) * .05 + (vn(X / 5, Y / 4) - .5) * .018 + (rnd() - .5) * .02, l = Math.max(0, p * (1 + m * 1.2) + m * .25);
    for (let j = 0; j < 3; j++) D[i + j] = l < .5 ? lo[j] + (mid[j] - lo[j]) * l * 2 : mid[j] + (hi[j] - mid[j]) * (l - .5) * 2; D[i + 3] = 255;
  }
  q.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h);
}
const mix = (a, b, k) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
/** Тёмный лист для PDF в цветах темы: на нём читается белый текст */
export function night(g, w, h) { const { id, c } = theme(); dark(g, w, h, id === 'night' ? ['#030407', '#03204d', '#3b2a1d'] : [mix(c[0], [0, 0, 0], .6), mix(c[0], c[1], .8), mix(c[0], c[1], .55)]); }
export const sheet = () => { const { id, c } = theme(); return id === 'night' ? { base: '#030407', accent: '#1f62e0' } : { base: mix(c[0], [0, 0, 0], .6), accent: mix(c[1], c[2], .35) }; };

/** Свет студии в цветах темы: контровой слева, тёплый справа, полоса в лаке, добавка к тени и свечение мастерской. Добавка слабая и почти серая, чтобы дерево не меняло цвет */
export function light() {
  const { id, hex, c } = theme(); if (id === 'night') return { rim: '#4a80ff', warm: '#ffb070', pane: '#5b8dff', tint: [.04, .17, 1], haze: [36, 31, 26] };
  const q = new Color(hex[2]).lerp(new Color('#8a8078'), .6), top = Math.max(q.r, q.g, q.b), lum = (q.r * .21 + q.g * .72 + q.b * .07) / top, k = Math.min(1, .15 / lum) / top, m = Math.max(...c[2]);
  return { rim: mix(c[2], c[3], .5), warm: mix(mix(c[3], c[4], .6).match(/\w\w/g).map(v => parseInt(v, 16)), [255, 176, 112], .5), pane: hex[3], tint: [q.r * k, q.g * k, q.b * k], haze: c[2].map((v, i) => v / m * 36 * .6 + [36, 31, 26][i] * .4) };
}
