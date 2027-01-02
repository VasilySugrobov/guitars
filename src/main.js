import { Stage } from './stage.js';
import { drawSwatches } from './swatches.js';
import { board } from './materials.js';
import { ICONS } from './icons.js';
import { STEPS, SHAPES, LOOKS, DEFAULTS, GROUPS, PRESETS, SPECIAL, GAUGE } from './catalog.js';
import { WORK } from './build.js';
import { makeProject } from './project.js';
import { THEMES, theme, setTheme, paint, light } from './themes.js';
import { t, lang, setLang, follow, number, low } from './lang.js';
import { pluck, voice, near, prepare, knock, ready, SCALE } from './sound.js';

const $ = id => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const NS = 'http://www.w3.org/2000/svg', svg = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const mm = v => number(v, { maximumFractionDigits: 2 });
const ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12M9.5 3.5 14 8l-4.5 4.5"/></svg>';
const EMPTY = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';

// ---------- выбранная комплектация: живёт в адресе страницы, поэтому переживает обновление ----------
function read() {
  const h = new URLSearchParams(location.hash.slice(1)), c = { ...DEFAULTS };
  for (const s of STEPS) { let v = h.get(s.id); if (v === 'walnut' && s.options?.includes('walnutflame')) v = 'walnutflame'; if (s.options ? s.options.includes(v) : SHAPES.some(x => x.id === v && !x.soon)) c[s.id] = v; }
  // в адресах, сохранённых до разделения, накладка на голове шла вместе с корпусом
  if (!h.has('veneer') && h.has('body') && STEPS.find(s => s.id === 'veneer').options.includes(c.body)) c.veneer = c.body;
  return c;
}
const touch = matchMedia('(hover: none)');
let config = read(), step = 0, stage, info = { outlines: {}, om: null }, chips = new Map(), toastT = 0;
const nameOf = (s, v = config[s.id]) => s.options ? LOOKS[v].name : SHAPES.find(x => x.id === v).name;
const status = s => { $('status').textContent = s; $('status').style.opacity = s ? 1 : 0; };
const toast = (s, ms = 2600) => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); };

// ---------- панель выбора ----------
// первый раздел — готовые сочетания, дальше по одному на каждую деталь
const TABS = [{ id: 'set', tab: 'Сочетания' }, ...STEPS]; follow(TABS, SHAPES, PRESETS, GROUPS, SPECIAL, WORK, Object.values(LOOKS));
const preset = c => PRESETS.find(p => Object.keys(p.set).every(k => p.set[k] === c[k]));
const itemsOf = s => s.id === 'set' ? PRESETS : s.options ? s.options.map(id => ({ id, ...LOOKS[id] })) : SHAPES;
const chosen = s => s.id === 'set' ? preset(config)?.id : config[s.id];
const change = (s, id) => s.id === 'set' ? PRESETS.find(p => p.id === id).set : { [s.id]: id };
const tabs = TABS.map((s, i) => {
  const b = el('button', { type: 'button', id: 'tab-' + s.id, className: s.gap ? 'gap' : '', onclick: () => open(i) }, s.tab, el('span'), el('img', { className: 'mini', alt: '', hidden: true, draggable: false }));
  // наведение на строку подсвечивает деталь на гитаре
  b.onmouseenter = () => stage?.ready && s.options && stage.glow(...GROUPS.filter(g => g.mat === (s.id === 'gear' ? 'tuners' : s.id)).map(g => g.id)); b.onmouseleave = () => stage?.ready && stage.glow();
  const ico = svg('svg', { viewBox: '0 0 32 32', class: 'ico', 'aria-hidden': 'true' }); ico.innerHTML = ICONS[s.id]; b.append(ico);      // на телефоне вместо названия
  b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'options'); return b;
});
$('tabs').append(...tabs);
$('tabs').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); open((step + d + TABS.length) % TABS.length); tabs[step].focus(); } });

function outline(id) {
  const p = info.outlines[id]; const s = svg('svg', { viewBox: '-4 0 48 62', class: 'chip', 'aria-hidden': 'true' }); if (!p) return s;
  const k = 56 / 530, d = p.map(([x, y], i) => `${i ? 'L' : 'M'}${(20 + y * k).toFixed(2)} ${(56 - x * k).toFixed(2)}`).join('') + 'Z';
  s.append(svg('path', { d }), svg('circle', { cx: 20, cy: 56 - 338 * k, r: 5, fill: 'none' })); return s;
}
const plank = (id, cls = 'chip') => el('img', { className: cls + (LOOKS[id].metal !== undefined ? ' metal' : ''), alt: '', src: chips.get(id) || EMPTY, draggable: false });
function chipOf(s, o) {
  if (s.id === 'set') { const c = el('span', { className: 'chip pair' }, plank(o.set.top, ''), plank(o.set.body, '')); return c; }
  if (!s.options) return outline(o.id);
  if (o.kind !== 'none') return plank(o.id);
  const c = svg('svg', { viewBox: '0 0 72 112', class: 'chip', 'aria-hidden': 'true' }); c.append(svg('rect', { x: 1, y: 1, width: 70, height: 110, rx: 3 }), svg('path', { d: 'M1 111 71 1' })); return c;
}
/** Образец: нажали — выбрали, навели — примерили. group — имя набора переключателей */
function swatch(s, o, group = s.id) {
  const input = el('input', { type: 'radio', name: group, value: o.id, checked: chosen(s) === o.id, disabled: !!o.soon, onchange: () => choose(s, o.id) });
  const name = el('span', { className: 'cap', textContent: o.woods || o.name }); if (o.woods) input.ariaLabel = `${o.name}: ${o.woods}`; if (o.soon) name.append(el('small', { textContent: t('Скоро') }));
  const l = el('label', { className: 'swatch' }, input, chipOf(s, o), name);
  if (s.id !== 'shape') { l.onpointerenter = e => e.pointerType === 'mouse' && preview(s, o.id); l.onpointerleave = () => preview(); }
  return l;
}
function open(i) {
  step = i; const s = TABS[i], items = itemsOf(s), n = items.length;
  tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
  $('options').setAttribute('aria-labelledby', 'tab-' + s.id); if (innerWidth > 820) tabs[i].after($('options')); else $('tabs').after($('options'));
  const box = $('swatches'); box.classList.toggle('shapes', s.id === 'shape'); box.style.setProperty('--n', n > 4 ? 3 : 2); box.style.setProperty('--h', n > 2 ? '62px' : '112px');
  box.replaceChildren(...items.map(o => swatch(s, o)));
  box.scrollLeft = 0; note(); now(); tabs[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  if (stage?.ready && s.id === 'gear') for (const o of items) stage.prepare(o.id).catch(() => {});
  if (stage?.ready) for (const o of items) if (o.kind === 'wood') board(o.map).catch(() => {});      // снимки этого шага грузим заранее, чтобы примерка была мгновенной
  $('next').innerHTML = i < TABS.length - 1 ? `${t('Далее')}: ${TABS[i + 1].tab} ${ARROW}` : t('Спецификация');
}
const note = (id = chosen(TABS[step])) => { $('note').textContent = itemsOf(TABS[step]).find(x => x.id === id)?.note || t(touch.matches ? 'Своё сочетание. Нажмите на готовое, чтобы выбрать его.' : 'Своё сочетание. Наведите на готовое, чтобы примерить его.'); };
// Примерка: навели на доску — гитара её показывает, увели — вернулась к выбранному
let trying = 0, tried = false;
// корпус и колки — отдельные файлы с деталями, остальное меняет только материал
const same = c => stage.variant === c.shape && stage.gear === c.gear;
async function show(c, ms) { if (!same(c) || loading) { loading++; try { await stage.load(c); } finally { loading--; } if (!same(c)) return; } return stage.apply(c, ms); }
let loading = 0;
function preview(s, id) {
  clearTimeout(trying); if (!stage?.ready) return;
  trying = setTimeout(() => {
    if (!s) { if (tried) { tried = false; show(config, 260).catch(() => {}); note(); } return; }
    tried = true; show({ ...config, ...change(s, id) }, 260).catch(() => {}); note(id);
  }, s ? 110 : 90);
}
const save = () => { if (stage?.holding.on) queueMicrotask(shop); history.replaceState(null, '', '#' + new URLSearchParams(config)); voice(config.top, config.body); note(); labels(); };
async function choose(s, id) {
  clearTimeout(trying); tried = false; const before = config; config = { ...config, ...change(s, id) }; save(); if (!stage?.ready) return;
  const back = s => { config = before; save(); open(step); show(config).catch(() => {}); toast(s); };
  const what = { shape: 'Этот корпус не загрузился', gear: 'Эти колки не загрузились' }[s.id] || 'Снимок этого дерева не загрузился', mine = config;
  return show(config, s.id === 'shape' ? 0 : 420).catch(() => config === mine && back(`${t(what)}. ${t('Проверьте соединение и выберите ещё раз.')}`));
}
$('next').onclick = () => step < TABS.length - 1 ? open(step + 1) : spec();

// ---------- ракурсы ----------
const VIEWLIST = [['hero', 'Общий'], ['front', 'Спереди'], ['back', 'Сзади'], ['side', 'Сбоку'], ['head', 'Голова'], ['board', 'Накладка'], ['body', 'Корпус'], ['hole', 'Розетка']];
const SHOPVIEWS = [['bench', 'Весь верстак'], ['whole', 'Гитара'], ['above', 'Сверху'], ['plates', 'Деки'], ['frames', 'Каркас'], ['long', 'Гриф'], ['small', 'Мелкие детали']];
// у мастерской свои ракурсы: к местам на верстаке идём только по разложенным деталям
const look = id => { if (!stage?.ready) return; if (stage.laid && !stage.build && !['bench', 'above', 'whole'].includes(id) && stage.explode < .98) stage.setExplode(1, 3000 * (1 - stage.explode)); stage.go(id); };
const buttons = (list, shop) => list.map(([id, s]) => el('button', { type: 'button', textContent: t(s), hidden: shop, onclick: () => look(id) }));
const viewButtons = buttons(VIEWLIST, false), shopButtons = buttons(SHOPVIEWS, true);
$('views').append(...viewButtons, ...shopButtons);
// прозрачность: кнопка включает, ползунок регулирует; в нуле она выключается сама
let glass = .7;
function ghost(v, ms) {
  $('ghost').setAttribute('aria-pressed', v > 0); $('glass').value = v; $('glass').style.setProperty('--p', v * 100 + '%'); $('glass').setAttribute('aria-valuetext', Math.round(v * 100) + ' %');
  if (v > .05) glass = v; stage.setGhost(v, ms);
}
const phone = matchMedia('(max-width: 820px)'), drawer = open => $('glassbox').classList.toggle('open', open);
$('ghost').onclick = () => {
  if (!stage?.ready) return; const on = $('ghost').getAttribute('aria-pressed') === 'true';
  if (!phone.matches) return ghost(on ? 0 : glass, 600);
  // на телефоне первое нажатие выдвигает ползунок, второе убирает его и закрывает корпус
  if ($('glassbox').classList.contains('open')) { drawer(false); ghost(0, 600); } else { drawer(true); if (!on) ghost(glass, 600); }
};
$('stage').addEventListener('pointerdown', () => drawer(false));      // нажали на гитару — ползунок спрятался, выбранное осталось
$('glass').oninput = e => stage?.ready && ghost(+e.target.value, 0);
// звук: струна, которую задели, звучит и дрожит. Лад — то место накладки, где её прижали; за накладкой струна открытая
const fretAt = x => { const f = Math.ceil(-12 * Math.log2(1 - x / SCALE)); return f > 20 ? 0 : f; };
$('share').onclick = async () => { history.replaceState(null, '', '#' + new URLSearchParams(config)); try { await navigator.clipboard.writeText(location.href); toast(t('Ссылка на эту гитару скопирована')); } catch { toast(t('Скопируйте ссылку из адресной строки')); } };
function marks(free) { [[viewButtons, VIEWLIST], [shopButtons, SHOPVIEWS]].forEach(([B, L]) => B.forEach((b, i) => b.setAttribute('aria-pressed', !free && L[i][0] === stage.view))); }

// ---------- подписи с выносными линиями ----------
const LABELS = [
  { step: 'neck', dx: 92, dy: 78, at: [[[205, 25, -5], [0, 1, .1]], [[205, 0, -16], [0, 0, -1]], [[205, -25, -5], [0, -1, 0]]] },
  { step: 'body', dx: -104, dy: 4, at: [[[575, 119, -50], [.1, 1, 0], 110, 84], [[812, -120, -55], [.6, -.8, 0]], [[770, 60, -109], [0, 0, -1]]] },
  { step: 'top', dx: -74, dy: -96, at: [[[745, -140, -5], [0, 0, 1]]] },
];
for (const l of LABELS) { l.el = el('span'); l.path = svg('path', {}); $('callouts').append(l.el); $('leads').append(l.path); }
/** На телефоне над образцами: какой раздел открыт и что в нём выбрано */
const now = () => { $('nowtab').textContent = TABS[step].tab; $('nowis').textContent = tabs[step].children[0].textContent; };
function labels() {
  TABS.forEach((s, i) => { const [v, m] = tabs[i].children, c = s.options && chips.get(config[s.id]); v.textContent = s.id === 'set' ? preset(config)?.name || t('Своё') : nameOf(s); m.hidden = !c; if (c) { m.src = c; m.classList.toggle('metal', LOOKS[config[s.id]].metal !== undefined); } });
  now();
  for (const l of LABELS) { const s = STEPS.find(s => s.id === l.step); l.el.textContent = `${s.tab}: ${low(nameOf(s))}`; l.w = l.el.offsetWidth; } stage?.invalidate();
}
function place() {
  const hero = document.body.dataset.mode === 'config' && stage.explode < .02 && !stage.turned && ['hero', 'front', 'back', 'side'].includes(stage.view), W = innerWidth, edge = $('panel').getBoundingClientRect().right;
  for (const l of LABELS) {
    const c = l.at.map(([p, n, dx = l.dx, dy = l.dy]) => ({ ...stage.project(p, n), dx, dy })).sort((a, b) => b.facing - a.facing)[0], x = c.x + c.dx, y = c.y + c.dy, left = c.dx < 0, tx = left ? x - l.w : x;
    const on = hero && TABS[step].id === l.step && stage.ready && W > 820 && c.facing > .12 && tx > edge + 14 && tx + l.w < W - 110 && y < innerHeight - 24 && y > 80;
    l.el.style.opacity = l.path.style.opacity = on ? 1 : 0; if (!on) continue;
    l.el.style.transform = `translate(${tx.toFixed(1)}px,${(y - 11).toFixed(1)}px)`;
    l.path.setAttribute('d', `M${c.x.toFixed(1)} ${c.y.toFixed(1)}L${(c.x + (x - c.x) * .55).toFixed(1)} ${y.toFixed(1)}H${x.toFixed(1)}`);
  }
}

// ---------- мастерская ----------
const rows = new Map(GROUPS.map(g => {
  const eye = el('button', { type: 'button', className: 'eye', innerHTML: EYE, onclick: () => hide(g.id) });
  const li = el('li', {}, el('button', { type: 'button', className: 'pick', textContent: g.name, onclick: () => take(null, g.id, true), onmouseenter: () => stage.hover(g.id), onmouseleave: () => stage.hover(undefined) }), eye);
  li.eye = eye; $('partlist').append(li); return [g.id, li];
}));
const hide = id => { stage.holding.drop(300); stage.setHidden(id, !stage.groups.get(id).hidden); shop(); };
function material(g) { const s = STEPS.find(x => x.id === g.mat); return s ? nameOf(s) : g.mat; }
function shop() {
  if (!stage?.ready) return; if (stage.holding.on) return card(); if (stage.build) return work();
  for (const [id, li] of rows) {
    const g = stage.groups.get(id); li.classList.toggle('sel', stage.selected === id); li.classList.toggle('hot', stage.over === id); li.classList.toggle('away', g.hidden);
    li.eye.title = t(g.hidden ? 'Показать' : 'Спрятать'); li.eye.setAttribute('aria-label', `${li.eye.title}: ${low(g.name)}`);
  }
  const E = stage.explode; $('explode').value = E; $('explode').style.setProperty('--p', E * 100 + '%'); $('toggle').textContent = t(E > .5 ? 'Собрать' : 'Разобрать'); $('reset').disabled = !stage.touched && E < .001; $('self').disabled = !!stage.starting;
  const g = stage.selected && stage.groups.get(stage.selected);
  if (!g) return $('picked').replaceChildren(el('div', { textContent: `${t('Нажмите на деталь, чтобы взять её в руки. Потяните, и она поедет по столу.')} ${t(touch.matches ? 'Проведите по столу, чтобы повернуть его, двумя пальцами приблизьте.' : 'За пустое место двигается весь стол, нажатым колесом он вращается.')}` }));
  const list = g.meshes.filter(m => m.userData.used), b = list.reduce((a, m) => a.union(m.geometry.boundingBox), list[0].geometry.boundingBox.clone()), s = ['x', 'y', 'z'].map(k => b.max[k] - b.min[k]).sort((p, q) => q - p);
  const text = el('div', {}, el('b', { textContent: g.name }), `${material(g)}. ${t(list.length > 1 ? 'Габарит всех вместе' : 'Габарит')} ${s.map(v => mm(Math.round(v * 10) / 10)).join(' × ')} ${t('мм')}.`);
  const buttons = [act(t(g.hidden ? 'Показать' : 'Спрятать'), () => hide(g.id))]; if (stage.shifted(g.id)) buttons.unshift(act(t('Вернуть на место'), () => { stage.putBack(g.id); shop(); }));
  $('picked').replaceChildren(text, ...buttons);
}
const act = (textContent, onclick, className = 'next') => el('button', { type: 'button', className, textContent, onclick });
/** Что видно в меню мастерской: список деталей, шаги сборки или карточка детали, которую держат в руках */
function face() {
  const hand = stage.holding.on, build = !!stage.build; document.body.classList.toggle('holding', hand); if (document.body.classList.toggle('building', build) !== shop.was) { shop.was = build; if (build) { unfold(true, 500); setTimeout(() => { if (!$('steplist').matches(':hover')) unfold(false); }, 4200); } if (innerWidth <= 820 && document.body.dataset.mode === 'shop') measure(true); }
  $('hand').hidden = !hand; $('work').hidden = hand || !build; $('browse').hidden = hand || build; viewnames();
}
const viewnames = () => shopButtons.forEach((b, i) => { b.hidden = document.body.dataset.mode !== 'shop' || (SHOPVIEWS[i][0] === 'whole' && !stage.build); });

// деталь в руках
let back = null;
/** Взять деталь: part — ту, на которую нажали, иначе первую в узле id. keys — взяли из списка, значит, и вернёмся к нему */
function take(part, id, keys) {
  if (!stage?.ready || !stage.laid || stage.leaving || stage.ending) return; part ??= stage.parts.filter(p => p.list.some(m => m.userData.group.id === id)).sort((a, b) => id === 'tuners' ? b.list.length - a.list.length : 0)[0]; if (!part) return;
  if (stage.groups.get(id).hidden) stage.setHidden(id, false); if (!part.list.some(m => m.visible)) return toast(t('Без пикгарда'));
  back = keys ? document.activeElement : null; stage.select(null); stage.over = undefined; stage.holding.part = null; $('hand').dataset.key = ''; card(part, id); $('hand').hidden = false; $('browse').hidden = $('work').hidden = true;
  const p = $('panel').getBoundingClientRect(), W = innerWidth, H = innerHeight; stage.holding.take(part, id, W <= 820 ? { x: 18, y: 66, w: W - 36, h: p.top - 66 - 18 } : { x: 400, y: 80, w: W - 400 - 130, h: H - 80 - 70 }); if (keys) $('hand').querySelector('button')?.focus({ preventScroll: true });
}
function card(part = stage.holding.part, id = stage.holding.gid) {
  const g = stage.groups.get(id), mine = part.list.filter(m => m.userData.group.id === id), name = (mine[0] || part.list[0]).name, s = STEPS.find(x => x.id === g.mat), opts = (s?.options || []).filter(v => LOOKS[v].kind !== 'none'), w = stage.build?.of(part), key = [name, id, lang, config[s?.id], chips.size, w && stage.build.ready(w), part.own, part.lid].join();
  if ($('hand').dataset.key === key) return; $('hand').dataset.key = key;
  const own = part.lid ? { one: t('Верхняя дека в сборе'), about: t('Дека с пружинами и накладкой под бриджем. Она закрывает корпус.') } : SPECIAL.find(x => x.re.test(name)), n = id === 'strings' && +name.match(/\d/)[0], thick = info.om?.thick[{ top: 0, back: 1, sides: 2 }[id]], size = stage.sizes(part, id).slice(0, id === 'label' || (thick && id !== 'sides') ? 2 : 3).map(v => mm(Math.round(v * 10) / 10)), row = (a, b) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }));
  const box = el('div', { className: 'about' }, el('h2', { textContent: n ? t('Струна {0}', n) : own?.one || g.one || g.name }), el('p', { textContent: own?.about || g.about }), el('dl', {}, row(t('Материал'), material(g)), n ? row(t('Диаметр'), `${number(GAUGE[n - 1], { minimumFractionDigits: 2 })} ${t('мм')}`) : row(t('Размер'), `${size.join(' × ')} ${t('мм')}`), ...(thick ? [row(t('Толщина'), `${mm(thick)} ${t('мм')}`)] : [])));
  const acts = el('div', { className: 'acts' }), put = act(t('Положить'), () => stage.holding.drop(), 'solid'); acts.append(put);
  if (w && part.own > 0) {
    if (stage.build.ready(w)) { put.className = 'next'; acts.prepend(act(t(stage.build.home(part).away ? 'Поставить' : part.lid ? 'Закрыть корпус' : 'Поставить на гитару'), () => { stage.build.put(part, false); stage.holding.drop(900); }, 'solid')); } else box.append(el('p', { className: 'early', textContent: early(w) }));
  } else if (!w) { if (stage.shifted(id)) acts.append(act(t('Вернуть на место'), () => { stage.putBack(id); stage.holding.drop(); })); else acts.append(act(t('Спрятать'), () => hide(id))); }
  const woods = opts.length > 1 ? [el('fieldset', { className: 'swatches', ariaLabel: s.spec }, ...opts.map(v => swatch(s, { id: v, ...LOOKS[v] }, 'hand-' + s.id)))] : []; if (woods[0]) { woods[0].style.setProperty('--n', opts.length === 4 && s.id !== 'tuners' ? 2 : Math.min(4, opts.length)); woods[0].style.setProperty('--h', '62px'); }
  const at = $('hand').querySelector('.swatches')?.scrollLeft || 0, focus = $('hand').contains(document.activeElement) && document.activeElement.value; $('hand').replaceChildren(box, ...woods, acts);
  if (woods[0]) { woods[0].scrollLeft = at; if (focus) woods[0].querySelector(`[value="${focus}"]`)?.focus({ preventScroll: true }); }
}

// сборка своими руками
const workName = w => w.name || stage.groups.get(w.lead[0]).name, early = w => t('Рано. Сначала: {0}.', stage.build.missing(w).map(x => low(workName(x))).join(', '));
function work() {
  const B = stage.build, L = B.list, n = L.filter(w => w.done).length, next = B.next; $('meter').value = n / L.length; $('count').textContent = t('{0} из {1}', n, L.length); $('assist').hidden = B.complete; $('quit').textContent = t(B.complete ? 'Разобрать снова' : 'Выйти');
  const key = L.map(w => +w.done + '' + +B.ready(w)).join() + lang + L.length; if ($('steplist').dataset.key === key && $('worknote').dataset.done === String(B.done)) return; $('steplist').dataset.key = key; $('worknote').dataset.done = B.done;
  $('steplist').replaceChildren(...L.map(w => {
    const now = B.ready(w), b = el('button', { type: 'button', className: 'pick', onclick: () => { const p = B.first(w) || w.parts[0]; take(p, p.list[0].userData.group.id, true); }, onmouseenter: () => stage.hover(w.lead[0]), onmouseleave: () => stage.hover(undefined) });
    b.append(el('span', { textContent: workName(w) })); b.setAttribute('aria-label', `${workName(w)}, ${t(w.done ? 'стоит' : now ? 'можно ставить' : 'пока рано')}`); return el('li', { className: w.done ? 'done' : w === next ? 'ready next-up' : now ? 'ready' : 'later' }, b);
  }));
  const li = $('steplist').querySelector('.next-up'), box = $('steplist'); if (li) box.scrollTo({ top: li.offsetTop - box.offsetTop - box.clientHeight / 2.6, left: li.offsetLeft - box.offsetLeft - 12, behavior: 'smooth' });
  $('worknote').replaceChildren(el('div', {}, el('b', { textContent: next ? t('Дальше: {0}', low(workName(next))) : t('Гитара собрана') }), t(next ? 'Потяните деталь на светящееся место. Если нажать на неё, её можно рассмотреть.' : 'Проведите по струнам: она звучит.')));
}
// компьютер: слева от сборки остаются точки шагов, под указателем из них выезжает список
const rail = $('work'), wide = matchMedia('(min-width: 821px)'); let railT = 0;
const unfold = (on, wait = 0) => { clearTimeout(railT); railT = setTimeout(() => rail.classList.toggle('open', on), wait); };
$('steplist').addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') unfold(true); }); $('steplist').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') unfold(false, 260); });
$('steplist').addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) unfold(true); }); $('steplist').addEventListener('focusout', () => unfold(false, 260));
$('steplist').addEventListener('click', e => { if (e.detail && wide.matches && !rail.classList.contains('open')) { e.stopPropagation(); unfold(true); } }, true);      // пальцем: первое касание раскрывает, второе выбирает
$('stage').addEventListener('pointerdown', () => unfold(false));
$('self').onclick = () => { ready(); stage.startBuild(); };
$('assist').onclick = () => { const B = stage.build, w = B?.next; if (w) B.put(B.first(w), false); };
$('quit').onclick = () => { stage.go('bench', 1600); stage.endBuild(false, 2600); };

let going = false, seen = 0, asked = null;      // asked — куда попросились в последний раз: пока грузится гитара или верстак, можно и передумать
/** Раздел отмечаем сразу по нажатию. Если верстак ещё не готов, свет гаснет и видно, что он готовится */
function head(m, wait) {
  asked = m; document.querySelectorAll('[data-go]').forEach(b => b.dataset.go === m ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const on = !!wait && m === 'shop'; document.body.classList.toggle('waiting', on); $('veiltext').textContent = on ? t('Готовлю верстак…') : '';
}
async function mode(m) {
  if (going) return head(m, true); if (document.body.dataset.mode === m) return head(m); const on = m === 'shop'; going = true; head(m, true);
  if (on) { await new Promise(ok => setTimeout(ok, 40)); try { await stage.readyBench(); } catch { going = false; const sad = asked === 'shop'; head('config'); return sad && toast(t('Мастерская не загрузилась. Проверьте соединение и попробуйте ещё раз.'), 5000); } }      // пауза — чтобы экран успел ответить раньше, чем видеокарта займётся верстаком
  going = false; if (asked !== m) return head(asked); head(m); stage.holding.clear(); document.body.dataset.mode = stage.mode = m;
  $('shop').hidden = !on; $('config').hidden = on; for (const b of viewButtons) b.hidden = on; viewnames(); $('views').scrollLeft = 0; stage.select(null);
  // в мастерской корпус всегда обычный, а выбранное в конфигураторе возвращается вместе с ним
  drawer(false); if (on) { seen = +$('glass').value; if (seen) ghost(0, 500); } else if (seen) ghost(seen, 900);
  // гитара опускается на верстак, и детали по очереди расходятся по своим местам
  measure(); if (on) { stage.enter(true, 900); stage.go('bench', 1400); stage.setExplode(1, 5000); }
  else { if (stage.build) stage.endBuild(true, 1500); else stage.setExplode(0, 1500 * stage.explode); stage.enter(false, 1300); open(step); stage.go('hero', 1500); }
}
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { stage?.ready ? mode(b.dataset.go) : head(b.dataset.go, true); });
$('toggle').onclick = () => { const on = stage.explode <= .5; stage.go(on ? 'bench' : 'whole', on ? 1800 : 5000); stage.setExplode(on ? 1 : 0, on ? 6000 : 8200); };
$('explode').oninput = e => { if (stage.view === 'whole' && !stage.turned && +e.target.value > .04) stage.go('bench', 900); stage.setExplode(+e.target.value); shop(); };
$('reset').onclick = () => { stage.home(); stage.select(null); stage.go('whole', 1200 + 2600 * stage.explode); stage.setExplode(0, 8200 * stage.explode); shop(); };      // камера подходит к собранной гитаре

// ---------- спецификация и снимок ----------
function lines() {
  const r = STEPS.map(s => [s.spec, nameOf(s)]), d = info.om, u = ' ' + t('мм');
  if (d) r.push([t('Мензура'), mm(d.scale) + u], [t('Лады'), t('{0}, до корпуса {1}', d.frets, d.join)], [t('Ширина грифа у порожка'), mm(d.nut) + u], [t('Корпус'), `${mm(d.body[0])} × ${mm(d.body[1])}${u}`], [t('Глубина корпуса'), `${mm(d.depth[0])}–${mm(d.depth[1])}${u}`]);
  return r;
}
function spec() { $('specrows').replaceChildren(...lines().map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))); $('copy').textContent = t('Скопировать'); $('spec').showModal(); $('spec').scrollTop = 0; }
$('openspec').onclick = spec; $('closespec').onclick = () => $('spec').close(); $('spec').onclick = e => e.target === $('spec') && $('spec').close();
$('copy').onclick = async () => { try { await navigator.clipboard.writeText('Vasily Sugrobov\n' + lines().map(l => l.join(': ')).join('\n')); $('copy').textContent = t('Скопировано'); } catch { $('copy').textContent = t('Не удалось скопировать'); } };
// ---------- проект в PDF ----------
let making = false;
async function project() {
  if (!stage?.ready || making || !info.om) return; making = true; const buttons = [$('project'), $('project2')]; clearTimeout(trying); if (tried) { tried = false; await show(config); }
  for (const b of buttons) { b.disabled = true; b.textContent = t('Собираю PDF…'); }
  try {
    await Promise.race([stage.sharp(), new Promise(ok => setTimeout(ok, 9000))]);      // для печати нужны полные снимки дерева
    const blob = await makeProject({ config: { ...config }, d: { ...info.om, outline: info.outlines.om }, stage }), a = el('a', { href: URL.createObjectURL(blob), download: `${t('Гитара {0}', nameOf(STEPS[0]))} ${new Date().toLocaleDateString('sv')}.pdf` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); if ($('spec').open) $('spec').close(); toast(t('Проект готов: PDF в загрузках'));
  } catch (e) { console.error(e); toast(t('Не получилось собрать PDF. Проверьте соединение и попробуйте ещё раз.'), 5000); }
  buttons.forEach(b => { b.disabled = false; b.textContent = t('Создать проект'); }); making = false;
}
$('project').onclick = $('project2').onclick = project;
$('shot').onclick = async () => {
  if (!stage?.ready) return;
  const b = await stage.snapshot(paint);
  const a = el('a', { href: URL.createObjectURL(b), download: `sugrobov-${config.shape}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};

// ---------- раскладка: гитара занимает место между шапкой и панелью. Пересчёт только при смене окна или раздела, чтобы выбор её не двигал ----------
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--pt', e.target.offsetHeight + 'px')).observe($('panel'));
function measure(soft) {
  if (!stage) return; const W = innerWidth, H = innerHeight, p = $('panel').getBoundingClientRect(), x = p.right + 30;
  if (document.body.dataset.mode === 'shop') return stage.resize(W <= 820 ? { x: 10, y: 70, w: W - 20, h: H - 70 - (stage.build ? 178 : 130) } : { x: 40, y: 62, w: W - 40 - 176, h: H - 62 - 92 }, soft === true);
  stage.resize(W <= 820 ? { x: 14, y: 90, w: W - 28, h: p.top - 90 - 34 } : { x, y: 66, w: W - x - 122, h: H - 66 - 64 });
}

// ---------- тема ----------
const thumb = (c, t, w, h) => { c.width = w * 2; c.height = h * 2; paint(c.getContext('2d'), c.width, c.height, theme(t)); return c; };
function sky() { const c = $('sky'), k = Math.min(1.5, devicePixelRatio || 1); c.width = innerWidth * k; c.height = innerHeight * k; paint(c.getContext('2d'), c.width, c.height); c.classList.add('on'); }
const skins = THEMES.map(o => { const i = el('input', { type: 'radio', name: 'theme', value: o.id, onchange: () => dress(o.id) }), c = el('canvas', { className: 'chip' }); return el('label', { className: 'swatch' }, i, c, el('span', { textContent: o.name })); });
$('skins').append(...skins);
function dress(id) { if (id) setTheme(id); const now = theme().id; document.querySelector('meta[name=theme-color]').content = theme().hex[0]; thumb($('skinnow'), now, 22, 22); skins[THEMES.findIndex(o => o.id === now)].firstChild.checked = true; sky(); stage?.tint(light()); }
$('themes').addEventListener('toggle', e => { const on = e.newState === 'open'; $('theme').setAttribute('aria-expanded', on); if (on) { THEMES.forEach((o, i) => { const c = skins[i].children[1]; if (!c.dataset.done) { thumb(c, o.id, 54, 76); c.dataset.done = 1; } }); skins.find(s => s.firstChild.checked).firstChild.focus({ preventScroll: true }); } });
$('stage').addEventListener('pointerdown', () => { if ($('themes').matches(':popover-open')) $('themes').hidePopover(); });
const listed = on => { document.body.classList.toggle('listed', on); $('showlist').setAttribute('aria-expanded', on); };
$('showlist').onclick = () => listed(!document.body.classList.contains('listed'));
// телефон: список закрывает верстак, поэтому прячется, как только выбрали деталь или коснулись мимо
$('partlist').addEventListener('click', () => { if (!wide.matches) listed(false); }); $('stage').addEventListener('pointerdown', () => { if (!wide.matches) listed(false); }); for (const k of ['toggle', 'self']) $(k).addEventListener('click', () => { if (!wide.matches) listed(false); });
let skyT = 0; addEventListener('resize', () => { clearTimeout(skyT); skyT = setTimeout(sky, 160); }); dress();

// ---------- язык ----------
if (!('popover' in HTMLElement.prototype)) $('morebtn').onclick = () => $('more').classList.toggle('shown');      // старый Safari: меню открываем сами
function langButton() { const en = lang === 'en'; Object.assign($('lang'), { textContent: en ? 'Русский' : 'English', title: en ? 'Русский' : 'English' }); $('lang').setAttribute('aria-label', en ? 'Переключить на русский' : 'Switch to English'); $('lang').lang = en ? 'ru' : 'en'; }
$('lang').onclick = () => {
  if (making) return; setLang(lang === 'en' ? 'ru' : 'en'); langButton();
  TABS.forEach((s, i) => { tabs[i].firstChild.data = s.tab; }); viewButtons.forEach((b, i) => { b.textContent = t(VIEWLIST[i][1]); }); shopButtons.forEach((b, i) => { b.textContent = t(SHOPVIEWS[i][1]); });
  for (const g of GROUPS) { rows.get(g.id).querySelector('.pick').textContent = g.name; const s = stage?.groups?.get(g.id); if (s) Object.assign(s, { name: g.name, mat: g.mat, one: g.one, about: g.about }); }
  const at = $('swatches').scrollLeft; open(step); $('swatches').scrollLeft = at; labels(); shop(); if (stage?.build) work();
};
langButton();

async function start() {
  open(0); labels();
  try { stage = new Stage($('stage')); } catch { return status(t('Браузер не смог включить трёхмерную графику. Обновите его или включите WebGL в настройках.')); }
  window.stage = stage; stage.tint(light()); voice(config.top, config.body); stage.config = config; stage.view = 'hero';
  fetch('assets/model/shapes.json', { cache: 'no-cache' }).then(r => r.json()).then(d => { info = d; if (TABS[step].id === 'shape') open(step); }).catch(() => {});
  for (const k of ['top', 'body', 'neck', 'board', 'bridge', 'veneer', 'bind']) { const d = LOOKS[config[k]]; if (d?.kind === 'wood') board(d.map).catch(() => {}); }      // дерево качается вместе с моделью, а не после неё
  try { await stage.load(config); } catch (e) { console.error(e); return status(t('Модель не загрузилась. Проверьте соединение и обновите страницу.')); }
  await stage.apply(config).catch(() => {}); const type = document.fonts.ready; await Promise.race([type, new Promise(ok => setTimeout(ok, 300))]); labels(); measure(); marks();      // шрифты могут идти долго, гитара их не ждёт
  stage.addEventListener('frame', place); stage.addEventListener('view', () => marks()); stage.addEventListener('touch', () => { marks(true); if (stage.view === 'hero' && stage.zoomTo > 1.3) stage.view = 'free'; });
  stage.addEventListener('explode', shop); stage.addEventListener('moved', shop); stage.addEventListener('select', shop);
  stage.addEventListener('hover', e => { const g = stage.groups.get(e.detail); $('stage').classList.toggle('hot', !!g && (stage.mode === 'shop' || STEPS.some(s => s.id === g.mat))); if (stage.mode === 'shop') shop(); });
  stage.addEventListener('tap', e => { if (stage.mode === 'shop') return e.detail && !stage.starting ? take(stage.tapped, e.detail) : stage.select(null); const i = TABS.findIndex(s => s.id === stage.groups.get(e.detail)?.mat); if (i > 0) open(i); });
  stage.addEventListener('string', e => { const { n, x, delay = 0, power = .5 } = e.detail, f = fretAt(x); pluck(n, f, delay, power, f ? 0 : x); stage.pluck(n, delay, power); });
  // на телефоне подсказок с мышью нет, поэтому один раз говорим словами
  if (touch.matches && !localStorage.getItem('strum')) setTimeout(() => { if (stage.mode === 'shop') return; toast(t('Проведите по струнам'), 4000); localStorage.setItem('strum', 1); }, 2600);
  stage.addEventListener('away', () => stage.holding.drop());
  stage.addEventListener('hand', () => { face(); if (stage.holding.on) return card(); shop(); if (back?.isConnected && back.offsetParent) back.focus({ preventScroll: true }); back = null; });
  stage.addEventListener('build', () => { if (!stage.holding.on) { face(); shop(); } else card(); });
  stage.addEventListener('early', e => toast(early(e.detail)));
  stage.addEventListener('seat', e => knock(e.detail));
  stage.addEventListener('built', () => { shop(); stage.select(null); if (stage.holding.on) return; stage.go('whole', 2200); toast(t('Гитара собрана. Проведите по струнам'), 5000); for (let i = 0; i < 6; i++) { pluck(6 - i, 0, .9 + i * .07, .5, 560); stage.pluck(6 - i, .9 + i * .07, .5); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && stage.holding.on && !document.querySelector('dialog[open]')) stage.holding.drop(); });
  stage.addEventListener('near', e => near(fretAt(e.detail)));
  addEventListener('resize', measure);
  status(''); stage.explode = .5; stage.setExplode(0, 1900); type.then(() => { labels(); measure(); });
  stage.ready = true; if (asked === 'shop') mode(asked);      // только теперь: иначе вход в мастерскую перебило бы это первое движение
  // образцы рисуем после первого кадра, чтобы не задерживать гитару
  // потом догружаем то, что понадобится дальше: звук, верстак и полные снимки дерева
  setTimeout(async () => { chips = await drawSwatches(stage, STEPS.flatMap(s => s.options || []).filter((v, i, a) => a.indexOf(v) === i && LOOKS[v].kind !== 'none').map(k => [k, LOOKS[k]])); open(step); labels(); stage.settle().catch(() => {}); Promise.race([stage.bench?.ready, new Promise(ok => setTimeout(ok, 3000))]).catch(() => {}).then(() => prepare()).catch(() => {}); }, 60);
}
addEventListener('hashchange', () => { const c = read(); config = c; voice(c.top, c.body); if (!stage?.ready) return; show(c).then(() => { open(step); labels(); }).catch(() => {}); });
start();
