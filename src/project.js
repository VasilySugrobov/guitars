// Проект гитары в PDF: пять листов A4 с рендерами выбранной комплектации, чертежом 1:5 и полной спецификацией.
import { Pdf } from './pdf.js';
import { drawSwatches } from './swatches.js';
import { STEPS, SHAPES, LOOKS } from './catalog.js';
import { t, lang, number, date, low } from './lang.js';

const INK = '#0b0d12', DIM = '#626775', RULE = '#d5d9e2', BLUE = '#1f62e0', W = 297, H = 210;
const mm = v => number(Math.round(v * 100 + 1e-6) / 100, { maximumFractionDigits: 2 }), pause = () => new Promise(r => setTimeout(r, 30));
/** Тёмный фон сайта со свечением: для снимка и тёмных листов */
export function backdrop(g, w, h) {
  g.fillStyle = '#030407'; g.fillRect(0, 0, w, h);
  for (const [x, y, r, c] of [[0, .8, .6, '#03204d'], [.77, 0, .4, '#3b2a1d']]) { const a = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * r); a.addColorStop(0, c); a.addColorStop(1, 'transparent'); g.fillStyle = a; g.fillRect(0, 0, w, h); }
}
const white = (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); };
const font = u => fetch(new URL('../assets/fonts/pdf/' + u, import.meta.url)).then(r => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); });

/** Образец материала плашкой w × h мм: дерево лежит вдоль, металл шариком */
async function chip(url, look, w, h) {
  const k = 12, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w * k; c.height = h * k; g.fillStyle = '#eceef3'; g.fillRect(0, 0, c.width, c.height);
  if (!url) { g.strokeStyle = '#9aa0ae'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, c.height); g.lineTo(c.width, 0); g.stroke(); return c; }
  const i = new Image(); i.src = url; await i.decode(); g.translate(c.width / 2, c.height / 2);
  if (look.metal !== undefined) { const s = c.height * .82; g.drawImage(i, -s / 2, -s / 2, s, s); return c; }
  const lay = look.kind === 'wood' && look.finish === undefined; if (lay) g.rotate(Math.PI / 2); const [a, b] = lay ? [c.height, c.width] : [c.width, c.height], s = Math.max(a / i.width, b / i.height); g.drawImage(i, -i.width * s / 2, -i.height * s / 2, i.width * s, i.height * s); return c;
}

/** config — выбор, d — размеры модели, stage — сцена. -> Blob */
export async function makeProject({ config, d, stage }) {
  const shape = SHAPES.find(s => s.id === config.shape), cut = config.shape === 'om-cut', of = id => LOOKS[config[id]], opts = STEPS.filter(s => s.options), looks = opts.filter(s => s.id !== 'gear');
  const [r, b, chips] = await Promise.all([font('Onest-400.ttf'), font('Onest-600.ttf'), drawSwatches(looks.map(s => config[s.id]).filter((v, i, a) => a.indexOf(v) === i && LOOKS[v].kind !== 'none').map(k => [k, LOOKS[k]]), 2)]);
  const doc = new Pdf({ title: t('Проект гитары {0}', shape.name), lang, width: W, height: H, fonts: { r, b } }), logo = document.querySelector('#logo path').getAttribute('d');
  const small = Math.min(screen.width, screen.height) < 600 ? .6 : 1, px = v => Math.round(v * 9.5 * small);      // около 240 точек на дюйм
  const shot = async (view, w, h, o = {}) => { await pause(); return stage.render(view, px(w), px(h), { paint: backdrop, ...o }); };
  const mark = (x, y, color, k = .42) => doc.path(logo, x, y, k, color);
  const title = s => { doc.text(s, 16, 26, { size: 24, font: 'b', color: INK }); mark(W - 16 - 26 * .36, 14.5, INK, .36); };

  // 1. Обложка
  doc.page(); doc.image(await shot('hero', W, H, { free: [.04, .03, .93, .84] }), 0, 0, W, H); mark(16, 14, '#ffffff', .62);
  doc.text(t('Гитара {0}', shape.name), 16, 183, { size: 34, font: 'b', color: '#ffffff' });
  doc.text(`${of('top').name}, ${low(of('body').name)}, ${low(of('finish').name)}`, 16, 193.5, { size: 13, color: '#c3c6cf' });
  doc.text(date(new Date()), W - 16, 193.5, { size: 13, color: '#c3c6cf', align: 1 });

  // 2. Виды
  doc.page(); doc.rect(0, 0, W, H, '#030407'); const L = 184, R = W - L - 1, half = (H - 1) / 2;
  const plate = async (view, x, y, w, h, name, o) => { doc.image(await shot(view, w, h, o), x, y, w, h); doc.text(name, x + 8, y + h - 7, { size: 10.5, color: '#ffffff' }); };
  await plate({ pose: 'rear', at: [590, 0, -60], span: [450, 540] }, 0, 0, L, H, t('Вид сзади')); await plate('hole', L + 1, 0, R, half, t('Розетка')); await plate('head', L + 1, half + 1, R, half, t('Голова'), { free: [.05, .04, .9, .92] });

  // 3. Материалы
  doc.page(); title(t('Материалы')); const cw = 61, gap = (W - 32 - cw * 4) / 3;
  for (const [i, s] of looks.entries()) {
    const o = of(s.id), x = 16 + i % 4 * (cw + gap), y = 38 + Math.floor(i / 4) * 56; doc.image(await chip(chips.get(config[s.id] + '@2'), o, cw, 25), x, y, cw, 25, 1.5);
    doc.text(s.spec, x, y + 30.5, { size: 8.5, color: DIM }); doc.text(o.name, x, y + 35.7, { size: 11.5, font: 'b', color: INK }); doc.text(o.note, x, y + 40.4, { size: 8.5, color: DIM, wrap: cw });
  }

  // 4. Чертёж 1:5: 1 мм на листе — 5 мм гитары
  doc.page(); title(t('Размеры')); const join = d.scale * (1 - 2 ** (-d.join / 12)), tail = join + d.body[0], mid = (tail - 164) / 2, X = x => W / 2 + (mid - x) / 5, F = 92, S = 157;
  doc.image(await shot({ pose: 'flat', at: [mid, 0, 0], span: [W * 5, 82 * 5] }, W, 82, { paint: white, lens: 16, plain: true }), 0, F - 41, W, 82);
  doc.image(await shot({ pose: 'edge', at: [mid, 0, -45], span: [W * 5, 36 * 5] }, W, 36, { paint: white, lens: 16, plain: true }), 0, S - 9, W, 36);
  const tick = (x, y, v) => v ? doc.line(x - 1.1, y, x + 1.1, y, BLUE, .3) : doc.line(x, y - 1.1, x, y + 1.1, BLUE, .3);
  const across = (x, y1, y2, label, up = true) => { doc.line(x, y1, x, y2, BLUE, .22); tick(x, y1, true); tick(x, y2, true); doc.text(label, x, up ? y1 - 2.4 : y2 + 5, { size: 9, font: 'b', color: BLUE, align: .5 }); };
  const along = (a, c, y, label) => { doc.line(X(a), y, X(c), y, BLUE, .22); tick(X(a), y); tick(X(c), y); const w = doc.fonts.b.width(label, 9) + 3, m = (X(a) + X(c)) / 2; doc.rect(m - w / 2, y - 2, w, 4, '#ffffff'); doc.text(label, m, y + 1.15, { size: 9, font: 'b', color: BLUE, align: .5 }); };
  // где корпус шире и уже всего — из контура модели
  const side = d.outline.slice(0, d.outline.length / 2), widest = side.reduce((p, q) => q[1] > p[1] ? q : p), peak = (f, from, to) => side.filter(p => p[0] > from && p[0] < to).reduce((p, q) => f(q[1], p[1]) ? q : p);
  const fromTail = widest[0] < d.body[0] / 2, at = p => fromTail ? tail - p[0] : join + p[0], [w1, w3] = fromTail ? [widest, peak((a, c) => a > c, 300, 480)] : [widest, peak((a, c) => a > c, 5, 190)], [n0, n1] = [w1[0], w3[0]].sort((a, c) => a - c), w2 = peak((a, c) => a < c, n0, n1);
  [[w1, d.body[1]], [w2, d.body[2]], [w3, d.body[3]]].forEach(([p, v]) => across(X(at(p)), F - v / 10, F + v / 10, mm(v)));
  across(X(0), F - d.nut / 10, F + d.nut / 10, mm(d.nut)); along(tail, join, 139, t('Корпус') + ' ' + mm(d.body[0])); along(d.scale, 0, 145.5, t('Мензура') + ' ' + mm(d.scale));
  const z = v => S + 9 + (v - 45) / 5; across(X(tail - 5), z(0), z(d.depth[1]), mm(d.depth[1]), false); across(X(join + 5), z(0), z(d.depth[0]), mm(d.depth[0]), false);
  doc.text(t('Миллиметры. Масштаб 1:5 при печати на A4 в размере 100 %.') + (cut ? ' ' + t('Ширина верха указана без учёта выреза.') : ''), 16, 199, { size: 8.5, color: DIM });

  // 5. Спецификация
  doc.page(); const PW = 92; doc.image(await shot({ pose: 'up', at: [600, 0, -30], span: [400, 520] }, PW, H, { ghost: .72 }), 0, 0, PW, H);
  const x0 = PW + 14, col = (W - 16 - x0 - 12) / 2; doc.text(t('Спецификация'), x0, 26, { size: 24, font: 'b', color: INK }); mark(W - 16 - 26 * .36, 14.5, INK, .36);
  const table = (x, y, name, rows) => {
    doc.text(name, x, y, { size: 12, font: 'b', color: INK }); y += 2.6;
    for (const [k, v] of rows) { doc.line(x, y, x + col, y, RULE, .18); y += 4.6; const w = doc.fonts.r.width(k, 8.8); doc.text(k, x, y, { size: 8.8, color: DIM }); const end = doc.text(v, x + w + 4, y, { size: 8.8, font: 'b', color: INK, wrap: 0 }); doc.ops.pop(); doc.text(v, x + col, y, { size: 8.8, font: 'b', color: INK, align: 1 }); y = end - 8.8 * 1.38 / 72 * 25.4 + 2; }
    return y + 9;
  };
  const u = ' ' + t('мм');
  let y = table(x0, 41, t('Комплектация'), [[t('Форма корпуса'), shape.name], ...opts.map(s => [s.spec, of(s.id).name])]);
  table(x0, y, t('Голова'), [[t('Длина'), mm(d.head[0]) + u], [lang === 'en' ? t('Ширина головы вверху') : 'Ширина вверху', mm(d.head[1]) + u], [t('Толщина'), t('{0} мм и накладка 2 мм', mm(d.head[2]))], [t('Угол'), mm(d.head[3]) + '°']]);
  y = table(x0 + col + 12, 41, t('Гриф'), [[t('Мензура'), mm(d.scale) + u], [t('Лады'), t('{0}, до корпуса {1}', d.frets, d.join)], [t('Ширина у порожка'), mm(d.nut) + u], [t('Ширина на 12-м ладу'), mm(d.w12) + u], [t('Толщина, 1-й и 9-й лад'), t('{0} и {1} мм', mm(Math.round(d.neck[0] * 10) / 10), mm(Math.round(d.neck[1] * 10) / 10))], [t('Радиус накладки'), mm(d.radius) + u], [t('Крепление'), t('болты M6, без клея')]]);
  table(x0 + col + 12, y, t('Корпус'), [[t('Длина'), mm(d.body[0]) + u], [t('Ширина внизу'), mm(d.body[1]) + u], [t('Ширина в талии'), mm(d.body[2]) + u], [t('Ширина вверху'), mm(d.body[3]) + u], [t('Глубина у пятки'), mm(d.depth[0]) + u], [t('Глубина у хвоста'), mm(d.depth[1]) + u], [t('Толщина деки'), mm(d.thick[0]) + u], [t('Толщина дна'), mm(d.thick[1]) + u], [t('Толщина обечаек'), mm(d.thick[2]) + u], [t('Радиус деки'), mm(Math.round(d.dome[0])) + u], [t('Радиус дна'), mm(Math.round(d.dome[1])) + u], [t('Резонаторное отверстие'), mm(d.hole) + u], [t('Разнос струн на бридже'), mm(d.spread) + u], [t('Кнопки ремня'), t('на хвосте и на пятке')]]);
  return doc.blob();
}
