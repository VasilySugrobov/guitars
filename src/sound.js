// Звук струн: щипок рассчитывается по модели Карплуса — Стронга, корпус — резонансами. Это синтез, а не запись:
// он показывает характер дерева (ель ярче кедра, палисандр звенит дольше красного дерева), но не конкретный инструмент.
export const OPEN = [329.63, 246.94, 196, 146.83, 110, 82.41], SCALE = 645.16;      // струны 1…6, мензура в мм
// яркость щипка, длительность, подъём низа и верха, дБ
const TOP = { sitka: [.62, 1, 0, 2.5], cedar: [.44, .92, 2, -1.5] };
const BODY = { brazilian: [.05, 1.18, 3, 3], rosewood: [.03, 1.12, 3.5, 1.5], walnut: [-.02, .95, 1, .5], walnutflame: [-.02, .95, 1, .5], mahogany: [-.04, .86, 0, -1] };
let ctx, out, low, high, tone = { bright: .6, hold: 1 }; const cache = new Map();

function init() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const peak = (f, q, g) => { const n = ctx.createBiquadFilter(); n.type = 'peaking'; n.frequency.value = f; n.Q.value = q; n.gain.value = g; return n; };
  low = ctx.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 260; high = ctx.createBiquadFilter(); high.type = 'highshelf'; high.frequency.value = 2600;
  const chain = [peak(104, 3, 6), peak(208, 2.6, 5), peak(410, 2, 2.5), low, high, ctx.createDynamicsCompressor()]; out = ctx.createGain(); out.gain.value = .5;
  chain.reduce((a, b) => (a.connect(b), b), out).connect(ctx.destination);
}
export function voice(top, body) {
  const t = TOP[top] || TOP.sitka, b = BODY[body] || BODY.rosewood; tone = { bright: t[0] + b[0], hold: t[1] * b[1], low: t[2] + b[2], high: t[3] + b[3] };
}
function string(f) {
  const k = [f.toFixed(1), tone.bright.toFixed(2), tone.hold.toFixed(2)].join(); if (cache.has(k)) return cache.get(k); if (cache.size > 60) cache.clear();
  const R = ctx.sampleRate, n = Math.floor(R * 3), b = ctx.createBuffer(1, n, R), y = b.getChannelData(0), D = R / f - .5, N = Math.floor(D), fr = D - N, C = (1 - fr) / (1 + fr), line = new Float32Array(N);
  let p = 0; for (let i = 0; i < N; i++) { p += (Math.random() * 2 - 1 - p) * tone.bright; line[i] = p; }      // чем мягче дека, тем глуше щипок
  const m = line.reduce((a, v) => a + v, 0) / N, at = Math.floor(N * .18), src = line.map((v, i) => v - m - (line[(i + N - at) % N] - m) * .8), g = .5 ** (1 / (f * (1.5 + 90 / f) * tone.hold)); line.set(src);
  let i = 0, last = 0, ax = 0, ay = 0;
  for (let s = 0; s < n; s++) { const v = line[i], a = (v + last) * .5 * g; last = v; const w = C * a + ax - C * ay; ax = a; ay = w; line[i] = w; i = (i + 1) % N; y[s] = v; }
  let top = 0; for (const v of y) top = Math.max(top, Math.abs(v)); const fade = R * .4; for (let s = 0; s < n; s++) y[s] *= .8 / top * Math.min(1, (n - s) / fade, s / 40);
  cache.set(k, b); return b;
}
const playing = [];
/** Струна 1…6, лад 0…20, через сколько секунд */
export function pluck(n, fret = 0, delay = 0, power = 1) {
  if (!ctx) init(); if (ctx.state !== 'running') ctx.resume();
  low.gain.value = tone.low; high.gain.value = tone.high;
  const t = ctx.currentTime + delay + .01, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = string(OPEN[n - 1] * 2 ** (fret / 12)); g.gain.value = power * (.55 + n * .06); s.connect(g).connect(out); s.start(t);
  const old = playing[n]; if (old) { old.g.gain.setTargetAtTime(0, t, .012); old.s.stop(t + .1); } playing[n] = { s, g };
}
