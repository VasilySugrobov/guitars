// Темы сайта. Цвета лежат в начале style.css, отсюда их берут фон, снимок, PDF и подсветка гитары. Выбор запоминает короткий скрипт в index.html.
import { Color } from 'three';

// mesh — мягкие пятна, waves — волны из бумаги, night — первое оформление сайта
export const THEMES = [['sand', 'Sand', 'mesh'], ['ember', 'Ember', 'mesh'], ['dusk', 'Dusk', 'mesh'], ['rose', 'Rose', 'mesh'], ['citrus', 'Citrus', 'mesh'], ['peach', 'Peach', 'mesh'], ['cherry', 'Cherry', 'mesh'], ['neon', 'Neon', 'mesh'],
  ['sunset', 'Sunset', 'waves'], ['shine', 'Shine', 'waves'], ['night', 'Night', 'night']].map(([id, name, kind]) => ({ id, name, kind }));
const root = document.documentElement, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Тема целиком: id, имя, вид фона и пять цветов от тёмного к светлому */
export function theme(id = root.dataset.theme) {
  const t = THEMES.find(x => x.id === id) || THEMES[0]; if (t.c) return t;
  const e = document.createElement('i'); e.dataset.theme = t.id; root.append(e); const s = getComputedStyle(e); t.hex = [0, 1, 2, 3, 4].map(i => s.getPropertyValue('--c' + i).trim()); e.remove(); t.c = t.hex.map(rgb); return t;
}
export function setTheme(id) { root.dataset.theme = id; try { localStorage.setItem('theme', id); } catch { /* память браузера закрыта */ } }

const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = v => Math.exp(-v * v);
/** Первое оформление: почти чёрный фон, свечение слева внизу и сверху */
function dark(g, w, h, [base, left, top]) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (const [x, y, r, c] of [[0, .8, .6, left], [.77, 0, .4, top]]) { const a = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * r); a.addColorStop(0, c); a.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = a; g.fillRect(0, 0, w, h); }
}
/** Фон темы на холсте w × h: как на обоях, из которых взяты цвета */
export function paint(g, w, h, t = theme()) {
  if (t.kind === 'night') return dark(g, w, h, ['#030407', '#03204d', '#3b2a1d']);
  const k = Math.min(1, (t.kind === 'mesh' ? 1100 : 1600) / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), c = document.createElement('canvas'); c.width = W; c.height = H;
  const q = c.getContext('2d'), im = q.createImageData(W, H), D = im.data, [c0, c1, c2, c3, c4] = t.c, X = new Float32Array(W * 5), wide = w > h; let seed = 7;
  const noise = () => ((seed = seed * 16807 % 2147483647) / 2147483647 - .5) * 5;      // зерно: без него на плавных переходах видны полосы
  if (t.kind === 'mesh') {
    for (let x = 0; x < W; x++) { const u = x / W, o = x * 5; X[o] = step(.1, .95, u); X[o + 1] = bell((u - .02) / .46); X[o + 2] = (u - .82) / .62; X[o + 3] = bell((u - .44) / .62); }
    for (let y = 0, i = 0; y < H; y++) {
      const v = y / H, a = bell(v / .5), f = (v - 1.04) / .56, band = bell((v - .5) / .15) * .72, low = step(.45, 1, v) * .45;
      for (let x = 0; x < W; x++, i += 4) {
        const o = x * 5, m = Math.min(1, X[o] + low), d = Math.min(1, X[o + 1] * a * 1.25), r = X[o + 2], e = r * r + f * f, s = e < 1 ? 1 - step(.35, 1, Math.sqrt(e)) : 0, b = X[o + 3] * band * (1 - d), n = noise();
        for (let j = 0; j < 3; j++) { let z = c1[j] + (c2[j] - c1[j]) * m; z += (c3[j] - z) * s; z += (c0[j] - z) * d; z += (c4[j] - z) * b; D[i + j] = z + n; } D[i + 3] = 255;
      }
    }
  } else {
    // листы лежат друг на друге, край каждого изогнут и отбрасывает тень на нижний
    const N = wide ? 8 : 10, ramp = [c4, c3, c2, c1, c0], px = N * 1.35 / H;
    for (let x = 0; x < W; x++) { const u = x / W; X[x] = .34 * Math.tanh((u - .5) * 3.2) + .05 * Math.sin(u * 9); }
    const sheet = (l, j) => { const e = Math.min(3.999, Math.max(0, l / (N - 1) * 4)), a = e | 0; return ramp[a][j] + (ramp[a + 1][j] - ramp[a][j]) * (e - a); };
    const tone = Array.from({ length: N + 6 }, (_, l) => [0, 1, 2].map(j => sheet(l - 3, j)));
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const v = y / H, f = (v * 1.12 + X[x] - .06) * N, l = Math.floor(f), p = f - l, A = tone[Math.min(N + 5, Math.max(0, l + 3))], B = tone[Math.min(N + 5, Math.max(0, l + 2))], e = Math.min(1, p / px), s = 1 - .34 * Math.exp(-p * 4.5), n = noise(), L = 1 + .1 * p;
      for (let j = 0; j < 3; j++) D[i + j] = (A[j] * s * e + B[j] * 1.1 * (1 - e)) * L + n; D[i + 3] = 255;
    }
  }
  q.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h);
}
const mix = (a, b, k) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
/** Тёмный лист для PDF в цветах темы: на нём читается белый текст */
export function night(g, w, h) { const { kind, c } = theme(); dark(g, w, h, kind === 'night' ? ['#030407', '#03204d', '#3b2a1d'] : [mix(c[0], [0, 0, 0], .6), mix(c[0], c[1], .8), mix(c[0], c[1], .55)]); }
export const sheet = () => { const { kind, c } = theme(); return kind === 'night' ? { base: '#030407', accent: '#1f62e0' } : { base: mix(c[0], [0, 0, 0], .6), accent: mix(c[1], c[2], .35) }; };

/** Свет студии в цветах темы: контровой слева, тёплый справа, полоса в лаке, добавка к тени и свечение мастерской. Добавка слабая и почти серая, чтобы дерево не меняло цвет */
export function light() {
  const { kind, hex, c } = theme(); if (kind === 'night') return { rim: '#4a80ff', warm: '#ffb070', pane: '#5b8dff', tint: [.04, .17, 1], haze: [36, 31, 26] };
  const q = new Color(hex[2]).lerp(new Color('#8a8078'), .6), top = Math.max(q.r, q.g, q.b), lum = (q.r * .21 + q.g * .72 + q.b * .07) / top, k = Math.min(1, .15 / lum) / top, m = Math.max(...c[2]);
  return { rim: mix(c[2], c[3], .5), warm: mix(mix(c[3], c[4], .6).match(/\w\w/g).map(v => parseInt(v, 16)), [255, 176, 112], .5), pane: hex[3], tint: [q.r * k, q.g * k, q.b * k], haze: c[2].map((v, i) => v / m * 36 * .6 + [36, 31, 26][i] * .4) };
}
