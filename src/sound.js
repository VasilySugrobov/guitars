// Звук струн: живые записи акустической гитары. Каждая струна записана отдельно на каждом ладу,
// открытые струны — с тремя силами щипка. Источник и лицензия в assets/sound/ИСТОЧНИКИ.md.
export const SCALE = 645.16;      // мензура, мм
const FRETS = 20, GRID = [4, 9, 14, 19], LIMIT = 64;      // GRID — лады, которые загружаются заранее: пока нужный в пути, звучит соседний
const missing = (n, f) => n === 6 && f === 7;      // этой ноты в записях нет, её заменяет соседний лад
// Записана одна гитара. Породы меняют её звук слегка: подъём низа и верха, дБ
const TOP = { sitka: [0, 1], cedar: [1.2, -1.5] };
const BODY = { brazilian: [1.2, 1], rosewood: [1, .5], walnut: [.2, 0], walnutflame: [.2, 0], mahogany: [-.6, -.8] };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), notes = new Map(), playing = [];
let ctx, out, tone = [1, 1], sleep;

// ---------- записи ----------
const decoder = () => decoder.ctx ??= new OfflineAudioContext(1, 1, 48000);      // разбирает файлы ещё до первого нажатия
function load(n, f, v) {
  const k = `${n}-${f}-${v}`; let s = notes.get(k);
  if (s) { notes.delete(k); notes.set(k, s); return s.ready; }      // недавно звучавшие остаются в памяти дольше
  s = { n, f, v }; notes.set(k, s);
  s.ready = fetch(`assets/sound/${k}.m4a`).then(r => { if (!r.ok) throw Error(k); return r.arrayBuffer(); }).then(b => decoder().decodeAudioData(b)).then(b => {
    // некоторые браузеры добавляют в начало тишину кодека: ищем сам щипок
    const x = b.getChannelData(0); let top = 0, i = 0; for (let j = 0; j < 9600 && j < x.length; j++) top = Math.max(top, Math.abs(x[j])); while (i < x.length && Math.abs(x[i]) < top * .03) i++;
    s.from = Math.max(0, i / b.sampleRate - .002); s.buffer = b; return s;
  }).catch(() => { notes.delete(k); });
  if (notes.size > LIMIT) for (const [q, o] of notes) if (o.f && o.buffer) { notes.delete(q); break; }
  return s.ready;
}
/** Загрузить лад на всех струнах: указатель уже рядом */
export function near(fret) { if (fret > 0 && fret <= FRETS) for (let n = 1; n <= 6; n++) if (!missing(n, fret)) load(n, fret, 2); }
/** Открытые струны, затем опорные лады. Вызывается, когда гитара уже показана */
export async function prepare() {
  await Promise.all([1, 2, 3, 4, 5, 6].map(n => load(n, 0, 2))); await Promise.all([1, 2, 3, 4, 5, 6].flatMap(n => [load(n, 0, 1), load(n, 0, 3)]));
  if (!navigator.connection?.saveData) for (const f of GRID) { near(f); await Promise.all([...notes.values()].map(s => s.ready)); }
}
/** Ближайшая загруженная запись той же струны */
function closest(n, f, v) {
  let best, d = 1e9; for (const s of notes.values()) { const e = Math.abs(s.f - f) * 4 + Math.abs(s.v - v); if (s.n === n && s.buffer && e < d) { best = s; d = e; } } return best;
}

// ---------- выход ----------
/** Цепочка от струн к динамику. Отдельно, чтобы её можно было проверить без динамика */
export function chain(c) {
  const shelf = (type, f) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; return n; }, o = { in: c.createGain(), low: shelf('lowshelf', 220), high: shelf('highshelf', 3000) };
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .18; o.in.gain.value = 1.35;
  const end = c.createGain(); end.gain.value = .8;      // запас, чтобы самый сильный бой не хрипел
  o.in.connect(o.low).connect(o.high).connect(lim).connect(end).connect(c.destination); return o;
}
function wake() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* старый браузер */ }      // иначе iPhone молчит, когда включён беззвучный режим
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); out = chain(ctx);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  clearTimeout(sleep); sleep = setTimeout(() => ctx.suspend(), 25000);      // отыграли — отпускаем звук устройства
}
// Телефон разрешает звук, только когда палец отпустил экран. До этого струны ждут: первый бой прозвучит сразу после него, дальше всё вовремя
const UNLOCK = ['pointerup', 'touchend'], unlock = () => { for (const t of UNLOCK) removeEventListener(t, unlock, true); wake(); };
const waitTouch = () => { for (const t of UNLOCK) addEventListener(t, unlock, { capture: true, passive: true }); };

/** Породы гитары */
export function voice(top, body) { const a = TOP[top] || TOP.sitka, b = BODY[body] || BODY.rosewood; tone = [a[0] + b[0], a[1] + b[1]]; }

/** Одна струна в цепочке o. s — запись, t — когда, power — сила 0…1, x — место щипка от порожка, мм */
export function strike(c, o, s, fret, t, power, x) {
  const src = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(), soft = s.v === 2 ? power : { 1: power + .3, 3: power - .3 }[s.v];      // у записей разной силы разный и тембр, остаток добираем громкостью
  src.buffer = s.buffer; src.playbackRate.value = 2 ** ((fret - s.f) / 12 + (Math.random() - .5) / 400); b.type = 'highshelf'; b.frequency.value = 2200;
  b.gain.value = (x ? clamp((x - 540) / 28, -4, 4) : 0) + (s.f ? (power - .5) * 7 : (soft - .5) * 4);      // у подставки звонче, у грифа мягче
  g.gain.value = 10 ** (((power - .5) * 14 + Math.random() - .5) / 20); src.connect(b).connect(g).connect(o.in); src.start(t, s.from); return { src, g };
}
/** Струна 1…6, лад 0…20, через сколько секунд, сила 0…1, место щипка */
export async function pluck(n, fret = 0, delay = 0, power = .5, x = 0) {
  const due = performance.now() + delay * 1000; wake(); const v = fret ? 2 : power < .34 ? 1 : power > .72 ? 3 : 2;
  let s = missing(n, fret) ? null : notes.get(`${n}-${fret}-${v}`); if (!s?.buffer) { const w = missing(n, fret) ? load(n, 8, 2) : load(n, fret, v); s = await Promise.race([w, new Promise(r => setTimeout(r, closest(n, fret, v) ? 40 : 1500))]) || closest(n, fret, v); }
  else load(n, fret, v);
  if (!s?.buffer) return;
  // пока звук не разрешён, часы стоят: сохраняем промежутки между струнами, и бой прозвучит, как только палец отпустит экран
  const now = performance.now(); if (ctx.state === 'running') pluck.zero = null; else { pluck.zero ??= now; waitTouch(); }
  const t = ctx.currentTime + Math.max(0, due - (pluck.zero ?? now)) / 1000 + .003, old = playing[n];
  if (old) { old.g.gain.setTargetAtTime(0, t, .012); old.src.stop(t + .1); }      // на одной струне одна нота
  playing[n] = strike(ctx, out, s, fret, t, power, x); out.low.gain.value = tone[0]; out.high.gain.value = tone[1];
}

/** Стук детали, вставшей на место. size — её размер, мм: чем больше, тем ниже тон */
export function knock({ metal, size, power = .5 }) {
  wake(); if (ctx.state !== 'running') return; const now = ctx.currentTime; if (now - (knock.last || -1) < .035) return; knock.last = now;      // от одновременных ударов остаётся один
  const f = (metal ? 1900 : 210) * (metal ? 30 / clamp(size, 12, 60) : 500 / clamp(size, 20, 900)) ** (metal ? .3 : .5) * (.96 + Math.random() * .08), out = ctx.createGain(); out.gain.value = power * .5; out.connect(ctx.destination);
  for (const [k, a, d] of metal ? [[1, .22, .05], [2.76, .12, .03], [5.4, .06, .015]] : [[1, .8, .045], [2.3, .35, .022], [4.1, .18, .01]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * k * 1.06, now); o.frequency.exponentialRampToValueAtTime(f * k, now + .02); g.gain.setValueAtTime(a, now); g.gain.setTargetAtTime(0, now, d); o.connect(g).connect(out); o.start(now); o.stop(now + d * 9); }
  const n = Math.round(ctx.sampleRate * .012), b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(); s.buffer = b; l.type = 'lowpass'; l.frequency.value = metal ? 7000 : 2600; s.connect(l).connect(out); s.start(now);
}
/** Включить звук заранее: вызывается по нажатию */
export const ready = () => wake();
