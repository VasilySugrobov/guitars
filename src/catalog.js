// Каталог: что можно выбрать и из каких деталей состоит гитара.
// Новая порода: положить снимок доски в assets/textures, добавить строку в LOOKS и ключ в нужный раздел STEPS.

// Дерево: map — снимок, size — сколько миллиметров настоящей доски на нём (поперёк и вдоль волокон),
// tone — множители красного, зелёного, синего и гамма: сырое дерево под лаком темнее и теплее.
// fig — ход волокон: сила поперечной волны, её шаг в мм, сила продольных лент, сила перелива при повороте.
const wood = (map, size, tone, fig = [0, 8, .10, .30]) => ({ kind: 'wood', map, size, tone, fig });
const plain = (c, o = {}) => ({ kind: 'plain', c: [c, c, c, c], ...o });

// Раковина галиотиса: снимок шириной 24 мм
const SHELLFISH = { map: 'nacre', size: [24, 15.9], tone: [1.5, 1.95, 1.75, 1.75] };

export const LOOKS = {
  sitka: { name: 'Ситхинская ель', note: 'Прочная и упругая: держит и тихую, и громкую игру.', ...wood('sitka', [205, 600], [0.97, 0.94, 0.88, 1.0], [0, 8, .05, .32]) },
  cedar: { name: 'Канадский кедр', note: 'Мягче ели и темнее. Звучит тепло уже на новой гитаре.', ...wood('cedar', [205, 600], [0.83, 0.69, 0.58, 1.0], [0, 8, .06, .26]) },

  brazilian: { name: 'Бразильский палисандр', note: 'Рыже-шоколадный, с тёмной паутиной слоёв. Самый редкий и ценный.', ...wood('brazilian', [202.5, 810], [1.06, 1.63, 5.07, 1.12], [0, 8, .16, .34]) },
  rosewood: { name: 'Индийский палисандр', note: 'Тёмный и плотный, с прямыми полосами. Классика акустических гитар.', ...wood('rosewood', [205, 600], [2.18, 1.66, 2.13, 1.05], [0, 8, .14, .34]) },
  walnut: { name: 'Тёмный орех', note: 'Шоколадный, с мягкими волнами. По звуку ближе к красному дереву.', ...wood('walnut', [205, 800], [0.49, 0.42, 0.4, 1.45], [.05, 14, .16, .40]) },
  walnutflame: { name: 'Пламенный тёмный орех', note: 'Тёмный орех с поперечным пламенем: полосы вспыхивают и гаснут, когда гитара поворачивается.', ...wood('walnut', [205, 800], [0.45, 0.38, 0.36, 1.45], [.33, 10, .10, .66]) },
  mahogany: { name: 'Красное дерево', note: 'Лёгкое и устойчивое, с ровным спокойным рисунком.', ...wood('mahogany', [205, 600], [1.04, 0.72, 2.14, 1.2], [.03, 16, .26, .46]) },

  maple: { name: 'Клён', note: 'Светлый и плотный, с чётким звуком.', ...wood('maple', [205, 800], [1.12, 1.02, 0.93, 1.5], [.05, 9, .10, .34]) },
  curly: { name: 'Волнистый клён', note: 'Светлый кант с живой поперечной волной, она переливается при повороте гитары.', ...wood('maple', [205, 800], [1.12, 1.02, 0.93, 1.5], [.36, 6, .05, .72]) },
  bindrose: { name: 'Палисандр', note: 'Тёмный деревянный кант из индийского палисандра.', ...wood('rosewood', [205, 600], [2.18, 1.66, 2.13, 1.05], [0, 8, .14, .34]) },
  spanishcedar: { name: 'Испанский кедр', note: 'Легче красного дерева. Привычный материал для грифов классических гитар.', ...wood('spanishcedar', [205, 600], [2.22, 1.98, 4.29, 1.25]) },
  ebony: { name: 'Чёрное дерево', note: 'Самое плотное и гладкое, почти без рисунка.', ...wood('ebony', [205, 600], [1.86, 1.31, 1.92, 1.0]) },
  macassar: { name: 'Макассар', note: 'Полосатое чёрное дерево с коричневыми прожилками.', ...wood('macassar', [205, 600], [3.2, 2.1, 3.63, 1.05]) },
  pauferro: { name: 'Пау-ферро', note: 'Гладкая и плотная, по тону между палисандром и чёрным деревом.', ...wood('pauferro', [205, 600], [0.4, 0.61, 1.44, 1.2]) },

  white: { name: 'Белый ABS', note: 'Чистый белый кант, самый заметный контур корпуса.', ...plain('#f1efe9') },
  black: { name: 'Чёрный ABS', note: 'Строгий тёмный кант, контур держит только пёрфлинг.', ...plain('#0d0b0b') },

  lines: { name: 'Чёрно-белые полоски', note: 'Тонкие чёрные и белые полосы по краю верхней деки, всего семь.', kind: 'lines', c: ['#d9b878', '#000', '#000', '#000'] },
  herring: { name: 'Ёлочка', note: 'Косые чёрные и белые брусочки, как на довоенных Martin.', kind: 'herring', c: ['#d9b878', '#000', '#000', '#000'] },
  shell: { name: 'Перламутр', note: 'Полоски раковины между чёрно-белыми линиями, в пару к розетке.', kind: 'shell', ...SHELLFISH, c: ['#d9b878', '#000', '#000', '#000'] },

  rosshell: { name: 'Перламутр', note: 'Кольцо из 12 изогнутых полосок раковины между чёрно-белыми линиями.', kind: 'abalone', ...SHELLFISH, c: ['#d9b878', '#000', '#000', '#000'] },
  rosherring: { name: 'Ёлочка', note: 'Светлые стрелки на чёрном кольце, по сторонам тонкие чёрно-белые линии.', kind: 'rosherring', c: ['#d9b878', '#000', '#000', '#000'] },

  rosrings: { name: 'Тонкие кольца', note: 'Одни чёрно-белые линии в три группы, как на Martin OM-28.', kind: 'rosrings', c: ['#d9b878', '#000', '#000', '#000'] },

  tortoise: { name: 'Черепаховый', note: 'Почти чёрный, с рыжими искрами в глубине.', kind: 'tort', c: ['#0a0403', '#1d0905', '#a8420c', '#e07a24'], gloss: true },
  pickblack: { name: 'Чёрный', note: 'Глянцевый чёрный пикгард.', ...plain('#0a0909'), gloss: true },
  none: { name: 'Без пикгарда', note: 'Верхняя дека остаётся открытой целиком. Подойдёт, если играете пальцами.', kind: 'none', c: ['#000', '#000', '#000', '#000'] },

  se770: { name: 'Gotoh SE770', note: 'Открытые: видно шестерню и червяк, как на довоенных гитарах.', kind: 'shot', src: 'assets/tuners/se770.jpg' },
  sg360: { name: 'Gotoh SG360', note: 'Закрытые, в гладком литом корпусе. Механизм защищён от пыли.', kind: 'shot', src: 'assets/tuners/sg360.jpg' },

  chrome: { name: 'Хром', note: 'Холодный зеркальный блеск.', ...plain('#d9dbdd'), metal: .08 },
  nickel: { name: 'Никель', note: 'Теплее и мягче хрома.', ...plain('#c4bfb2'), metal: .24 },
  gold: { name: 'Золото', note: 'Тёплый акцент на голове грифа.', ...plain('#e0ad4e'), metal: .16 },
  blackhw: { name: 'Чёрный', note: 'Чёрные колки, на тёмной голове почти незаметны.', ...plain('#3b3b40'), metal: .3 },
};

// Покрытие: лак ложится на дерево, кант, пёрфлинг и розетку. finish: 0 — зеркальный, 1 — матовый
LOOKS.gloss = { ...LOOKS.rosewood, name: 'Глянцевый лак', note: 'Зеркальный блеск: дерево темнее и глубже, свет отражается с чётким краем.', finish: 0 };
LOOKS.matte = { ...LOOKS.rosewood, name: 'Матовый лак', note: 'Мягкий шелковистый отсвет без бликов. Накладка, бридж и пикгард остаются прежними.', finish: 1 };

// Постоянные материалы, которые не выбираются
export const FIXED = {
  black: plain('#0c0a09'), white: plain('#eee3c8'), bone: plain('#efe7d2'), pearl: { kind: 'nacre', c: ['#e6e7df', '#000', '#000', '#000'] }, shim: plain('#c2a83a'),
  aba: { kind: 'aba', ...SHELLFISH, c: ['#000', '#000', '#000', '#000'] }, goldleaf: plain('#c9a052', { metal: .34 }), dot: plain('#efece2'),
  label: { kind: 'label', map: 'label', size: [84, 54.5], c: ['#d2b281', '#000', '#000', '#000'] },
  carbon: plain('#1b1d21'), steel: plain('#c9ccce', { metal: .18 }), fret: plain('#c9c8c4', { metal: .2 }), bronze: plain('#b3834f', { metal: .32 }), brass: plain('#b98f42', { metal: .3 }),
};

export const SHAPES = [
  { id: 'om', name: 'OM', note: 'Orchestra Model, 14 ладов до корпуса. Симметричный корпус с узкой талией.' },
  { id: 'om-cut', name: 'OM с вырезом', note: 'Та же OM с венецианским вырезом: до верхних ладов дотянуться проще.' },
  { id: 'dreadnought', name: 'Дредноут', soon: true },
  { id: 'grand_auditorium', name: 'Grand Auditorium', soon: true },
  { id: 'classical', name: 'Классическая', soon: true },
];

// Шаги конфигуратора
export const STEPS = [
  { id: 'shape', tab: 'Форма', spec: 'Форма корпуса' },
  { id: 'top', gap: true, tab: 'Верхняя дека', spec: 'Верхняя дека', options: ['sitka', 'cedar'] },
  { id: 'body', tab: 'Корпус', spec: 'Задняя дека и обечайки', options: ['brazilian', 'rosewood', 'walnutflame', 'mahogany'] },
  { id: 'neck', tab: 'Гриф', spec: 'Гриф', options: ['mahogany', 'maple', 'walnut', 'spanishcedar'] },
  { id: 'board', tab: 'Накладка', spec: 'Накладка грифа', options: ['ebony', 'rosewood', 'macassar', 'pauferro'] },
  { id: 'bridge', tab: 'Бридж', spec: 'Бридж', options: ['rosewood'] },
  { id: 'veneer', tab: 'Голова', spec: 'Накладка на голове', options: ['brazilian', 'rosewood', 'walnutflame', 'mahogany', 'ebony', 'maple'] },
  { id: 'bind', gap: true, tab: 'Кант', spec: 'Кант', options: ['curly', 'bindrose', 'white', 'black'] },
  { id: 'purf', tab: 'Пёрфлинг', spec: 'Пёрфлинг', options: ['lines', 'herring', 'shell'] },
  { id: 'ros', tab: 'Розетка', spec: 'Розетка', options: ['rosshell', 'rosherring', 'rosrings'] },
  { id: 'guard', tab: 'Пикгард', spec: 'Пикгард', options: ['tortoise', 'pickblack', 'none'] },
  { id: 'gear', tab: 'Колки', spec: 'Колки', options: ['se770', 'sg360'] },
  { id: 'tuners', tab: 'Цвет колков', spec: 'Цвет колков', options: ['chrome', 'nickel', 'gold', 'blackhw'] },
  { id: 'finish', tab: 'Покрытие', spec: 'Покрытие', options: ['gloss', 'matte'] },
];
// Готовые сочетания (woods — подпись под картинкой, верхняя дека и корпус): форму, модель колков и покрытие они не меняют
export const PRESETS = [
  { id: 'classic', name: 'Классика', woods: 'Ель, индийский палисандр', note: 'Ель и индийский палисандр: ровный звук с долгим послезвучием.', set: { top: 'sitka', body: 'rosewood', neck: 'mahogany', board: 'ebony', bridge: 'rosewood', veneer: 'rosewood', bind: 'white', purf: 'herring', ros: 'rosshell', guard: 'tortoise', tuners: 'chrome' } },
  { id: 'rare', name: 'Редкая', woods: 'Ель, бразильский палисандр', note: 'Бразильский палисандр, волнистый клён и перламутр по краю верхней деки.', set: { top: 'sitka', body: 'brazilian', neck: 'mahogany', board: 'ebony', bridge: 'rosewood', veneer: 'brazilian', bind: 'curly', purf: 'shell', ros: 'rosshell', guard: 'none', tuners: 'gold' } },
  { id: 'warm', name: 'Тёплая', woods: 'Кедр, пламенный орех', note: 'Кедр и орех: мягкий отклик для игры пальцами.', set: { top: 'cedar', body: 'walnutflame', neck: 'walnut', board: 'pauferro', bridge: 'rosewood', veneer: 'walnutflame', bind: 'curly', purf: 'lines', ros: 'rosherring', guard: 'none', tuners: 'nickel' } },
  { id: 'plain', name: 'Простая', woods: 'Ель, красное дерево', note: 'Ель и красное дерево, чёрный кант. Сухой, собранный звук.', set: { top: 'sitka', body: 'mahogany', neck: 'mahogany', board: 'rosewood', bridge: 'rosewood', veneer: 'mahogany', bind: 'black', purf: 'lines', ros: 'rosherring', guard: 'pickblack', tuners: 'blackhw' } },
];
export const DEFAULTS = { shape: 'om', top: 'sitka', body: 'rosewood', neck: 'mahogany', board: 'ebony', bridge: 'rosewood', veneer: 'rosewood', bind: 'white', purf: 'herring', ros: 'rosshell', guard: 'tortoise', gear: 'se770', tuners: 'chrome', finish: 'gloss' };

// ---------- детали ----------
// Каждая сетка из CAD попадает в первую подходящую строку: [шаблон имени, материал, направление волокон, что внутри корпуса].
// Материал — раздел конфигуратора или имя из FIXED. Волокна: x вдоль грифа, xb то же с зеркальной половинкой, y поперёк, z вверх, p по периметру.
const LOOK = [
  [/^Top$/, 'top', 'xb', 'top'], [/^Back(StripeB?)?$/, 'body', 'xb', 'back'],      // полосы по стыку задней деки нет: её канавку заполняет то же дерево
  [/^Sides$/, 'body', 'p', 'sides'],
  [/^EndGraft$/, 'bind', 'z'], [/^HeelCap$/, 'bind', 'x'], [/^HeadOverlay$/, 'veneer', 'x'], [/^Neck$/, 'neck', 'x'],
  [/^Fingerboard$/, 'board', 'x'], [/^Bridge$/, 'bridge', 'y'],
  [/^Bind/, 'bind', 'p'], [/^EndLines$/, 'black', 'z'], 
  [/^Pickguard$/, 'guard', 'x'], [/^(Tuner|EndPin|EndScrew|Strap)/, 'tuners', 'x'],
  [/^(NeckBlock|TailBlock)/, '@mahogany', 'z', 'all'], [/^Lining/, '@mahogany', 'p', 'all'], [/^BridgePlate/, '@mahogany', 'y', 'all'],
  [/^RosRing$/, 'ros', 'x'], [/^RosWhite/, 'white', 'x'], [/^RosBlack/, 'black', 'x'],
  [/^PurfTopStrip$/, 'purf', 'strip'], [/^Purf(Top|Back)W/, 'white', 'x'], [/^Purf/, 'black', 'x'],
  [/^PinDot/, 'black', 'x'], [/^(Pin|Nut|SaddleBone)/, 'bone', 'x'], [/^Dot/, 'pearl', 'x'], [/^SideDot/, 'dot', 'x'], [/^Logo/, 'goldleaf', 'x'],
  [/^Fret\d/, 'fret', 'x'], [/^String[12]$/, 'steel', 'x', 'thin'], [/^String/, 'bronze', 'x', 'thin'], [/^Wrap[12]T_\d$/, 'steel', 'x'], [/^Wrap/, 'bronze', 'x'],
  [/^Label$/, 'label', 'x', 'all'], [/^Shim/, 'shim', 'x'], [/^Insert/, 'brass', 'x'], [/^(Bolt|Truss)/, 'steel', 'x'], [/^Carbon/, 'carbon', 'x'],
  [/^(BackBrace|UTB|Pad)/, '@sitka', 'y', 'all'], [/^SideBrace/, '@sitka', 'z', 'all'], [/^(XBrace|ToneBar|Finger|Rosette[TB]$)/, '@sitka', 'turn', 'all'], [/./, '@sitka', 'x', 'all'],
];
// Оболочка: всё, за чем спрятаны внутренности. Она становится прозрачной. Число — сколько от неё остаётся, 0…1
const SHELL = [[/^Top$/, .12], [/^(Back(StripeB?)?|Sides)$/, .22], [/^Pickguard$/, .10], [/^Bind/, .42], [/^(Purf|EndLines)/, .28], [/^EndGraft$/, .2], [/^(Neck|HeelCap)$/, .24], [/^(Fingerboard|HeadOverlay|Bridge)$/, .3]];
export const shellOf = n => SHELL.find(r => r[0].test(baseName(n)))?.[1] || 0;
// Из какого места доски вырезана деталь, мм: у соседних деталей рисунок не должен совпадать
const CUT = { neck: [70, 30], board: [95, 180], bridge: [40, 260], veneer: [100, 60], bind: [20, 0], '@sitka': [30, 90], '@mahogany': [20, 50], '@maple': [60, 40], '@ebony': [60, 10] };
export const cutOf = (slot, axis) => axis === 'xb' ? [0, 0] : slot === 'body' ? (axis === 'p' ? [48, 20] : [90, 210]) : CUT[slot] || [0, 0];
export const baseName = n => n.replace(/(\.\d+| \(\d+\))+$/, '');
export const lookOf = n => LOOK.find(r => r[0].test(baseName(n)));

const HN = [-Math.sin(Math.PI / 12), 0, Math.cos(Math.PI / 12)];      // нормаль лица головы: она отклонена на 15°
const NK = [-150, 0, 40], add = (a, b) => a.map((v, i) => v + b[i]), nk = (x, y, z) => add(NK, [x, y, z]), hn = (k, y = 0) => add(NK, [HN[0] * k, y, HN[2] * k]);

// Узлы гитары: за них деталь берут мышью. to — куда уходит при разборке, мм. Порядок важен: берётся первое совпадение.
export const GROUPS = [
  { id: 'strings', name: 'Струны', re: /^(String|Wrap)/, to: [-75, 0, 385], mat: 'Бронза и сталь' },
  { id: 'pins', name: 'Пины', re: /^Pin(Dot)?\d/, to: [0, 0, 352], mat: 'Кость' },
  { id: 'saddle', name: 'Косточка', re: /^SaddleBone/, to: [0, 0, 318], mat: 'Кость' },
  { id: 'guard', name: 'Пикгард', re: /^Pickguard/, to: [0, 40, 262], mat: 'guard' },
  { id: 'plate', name: 'Накладка под бриджем', re: /^BridgePlate/, to: [0, 0, 95], mat: 'Красное дерево' },
  { id: 'bridge', name: 'Бридж', re: /^Bridge$/, to: [0, 0, 275], mat: 'bridge' },
  { id: 'rosette', name: 'Розетка', re: /^Ros(Ring|Wh|Bl)/, to: [0, 0, 256], mat: 'ros' },
  { id: 'bindtop', name: 'Кант верхней деки', re: /^BindTop/, to: [0, 0, 252], mat: 'bind' },
  { id: 'purftop', name: 'Пёрфлинг верхней деки', re: /^PurfTop/, to: [0, 0, 228], mat: 'purf' },
  { id: 'top', name: 'Верхняя дека', re: /^Top$/, to: [0, 0, 200], mat: 'top' },
  { id: 'topbraces', name: 'Пружины верхней деки', re: /^(UTB|XBrace|ToneBar|Finger\d|Rosette|Pad)/, to: [0, 0, 135], mat: 'Ситхинская ель' },
  { id: 'liningtop', name: 'Верхняя контробечайка', re: /^LiningTop/, to: [0, 0, 45], mat: 'Красное дерево' },
  { id: 'endpin', name: 'Кнопка ремня на хвосте', re: /^End(Pin|Screw)/, to: [95, 0, 0], mat: 'tuners' },
  { id: 'strap', name: 'Кнопка ремня на пятке', re: /^Strap/, to: nk(-28, 47, -13), mat: 'tuners' },
  { id: 'graft', name: 'Вставка на хвосте', re: /^End(Graft|Lines)/, to: [40, 0, 0], mat: 'bind' },
  { id: 'blocks', name: 'Клоцы', re: /^(NeckBlock|TailBlock)/, to: [0, 0, 0], mat: 'Красное дерево' },
  { id: 'sides', name: 'Обечайки', re: /^Side(s$|Brace)/, to: [0, 0, 0], mat: 'body' },
  { id: 'liningback', name: 'Нижняя контробечайка', re: /^LiningBack/, to: [0, 0, -45], mat: 'Красное дерево' },
  { id: 'label', name: 'Наклейка', re: /^Label/, to: [0, 0, -85], mat: 'Бумага' },
  { id: 'backbraces', name: 'Пружины задней деки', re: /^Back(Brace|Strip$)/, to: [0, 0, -125], mat: 'Ситхинская ель' },
  { id: 'bindback', name: 'Кант задней деки', re: /^BindBack/, to: [0, 0, -215], mat: 'bind' },
  { id: 'purfback', name: 'Пёрфлинг задней деки', re: /^PurfBack/, to: [0, 0, -255], mat: 'Две полосы по 0,5 мм' },
  { id: 'back', name: 'Задняя дека', re: /^Back/, to: [0, 0, -300], mat: 'body' },
  { id: 'frets', name: 'Лады', re: /^Fret/, to: nk(0, 0, 150), mat: 'Нейзильбер' },
  { id: 'dots', name: 'Точки на накладке', re: /^Dot/, to: nk(0, 0, 122), mat: 'Перламутр, 6 мм' },
  { id: 'sidedots', name: 'Боковые точки', re: /^SideDot/, to: nk(0, -28, 100), mat: 'Белый пластик' },
  { id: 'board', name: 'Накладка грифа', re: /^Fingerboard/, to: nk(0, 0, 100), mat: 'board' },
  { id: 'nut', name: 'Порожек', re: /^Nut/, to: nk(-12, 0, 80), mat: 'Кость' },
  { id: 'truss', name: 'Анкер', re: /^Truss/, to: nk(0, 0, 48), mat: 'Сталь' },
  { id: 'carbon', name: 'Карбоновые стержни', re: /^Carbon/, to: nk(0, 0, 68), mat: 'Карбон, 3,18 × 8,26 мм' },
  { id: 'logo', name: 'Знак SV', re: /^Logo/, to: hn(95), mat: 'Золотистый' },
  { id: 'overlay', name: 'Накладка на голове', re: /^HeadOverlay/, to: hn(55), mat: 'veneer' },
  { id: 'tuners', name: 'Колки', re: /^Tuner/, to: hn(-70), mat: 'tuners' },
  { id: 'neck', name: 'Гриф', re: /^Neck/, to: NK, mat: 'neck' },
  { id: 'heelcap', name: 'Накладка пятки', re: /^HeelCap/, to: nk(0, 0, -50), mat: 'bind' },
  { id: 'inserts', name: 'Футорки', re: /^Insert/, to: nk(0, 0, -45), mat: 'Латунь' },
  { id: 'shims', name: 'Прокладки', re: /^Shim/, to: [0, 0, 26], mat: 'Задают угол грифа' },
  { id: 'bolts', name: 'Болты грифа', re: /^Bolt/, to: [60, 0, 0], mat: 'Сталь, M6' },
];
// Что рассказать о детали, когда её взяли в руки: one — название одной штуки, about — зачем она нужна
const ABOUT = {
  strings: { one: 'Струна', about: 'Все шесть вместе тянут гриф и бридж с силой около 75 кг.' },
  pins: { one: 'Пин', about: 'Клин, который прижимает шарик на конце струны к накладке под бриджем.' },
  saddle: { about: 'Передаёт колебания струн бриджу. Её высотой настраивают, насколько высоко струны стоят над ладами.' },
  guard: { about: 'Бережёт верхнюю деку от медиатора и ногтей.' },
  plate: { about: 'Лежит с изнанки верхней деки под бриджем. В неё упираются шарики струн, иначе они разбили бы мягкую деку.' },
  bridge: { about: 'Приклеен к верхней деке: через него она получает и колебания струн, и всё их натяжение.' },
  rosette: { about: 'Кольца врезаны в верхнюю деку вокруг отверстия. Это украшение, но заодно оно помогает краю не растрескаться.' },
  bindtop: { about: 'Закрывает край верхней деки от ударов и влаги.' },
  purftop: { about: 'Тонкая полоса между кантом и верхней декой, украшает край.' },
  top: { about: 'Главный голос гитары: тонкая дека колеблется вместе со струнами. Две её половины раскрыты из одной доски, как книга.' },
  topbraces: { one: 'Пружина верхней деки', about: 'Рёбра крест-накрест держат верхнюю деку под натяжением струн и разводят по ней колебания.' },
  liningtop: { about: 'Полоска с пропилами по краю обечаек: к ней приклеивается верхняя дека.' },
  endpin: { about: 'За неё цепляют ремень. Gotoh, 14 × 9 мм, на шурупе.' },
  strap: { about: 'Вторая точка для ремня. Такая же Gotoh, шуруп идёт в цельное дерево пятки.' },
  graft: { about: 'Закрывает стык двух обечаек на хвосте.' },
  blocks: { one: 'Клоц', about: 'Брусок внутри корпуса, который соединяет обечайки.' },
  sides: { about: 'Две тонкие дощечки, выгнутые с нагревом. Задают форму и глубину корпуса.' },
  liningback: { about: 'Полоска с пропилами по краю обечаек: к ней приклеивается задняя дека.' },
  label: { about: 'Имя мастера видно через резонаторное отверстие.' },
  backbraces: { one: 'Пружина задней деки', about: 'Поперечные рёбра держат выпуклость задней деки, полоса посередине укрепляет стык его половин.' },
  bindback: { about: 'Закрывает край задней деки от ударов и влаги.' },
  purfback: { about: 'Тонкие линии между кантом и задней декой.' },
  back: { about: 'Отражает звук к отверстию. Две его половины раскрыты из одной доски, как книга.' },
  frets: { one: 'Лад', about: 'Каждый следующий лад повышает ноту на полтона.' },
  dots: { one: 'Точка', about: 'Отмечает лад, чтобы рука не сбивалась.' },
  sidedots: { one: 'Боковая точка', about: 'Та же метка на боку накладки: её видит сам гитарист.' },
  board: { about: 'К ней прижимают струны, поэтому дерево берут твёрдое. Лицо чуть выпуклое, чтобы было удобнее брать аккорды.' },
  nut: { about: 'Здесь начинается звучащая часть струны. Пропилы держат расстояние между струнами.' },
  carbon: { one: 'Карбоновый стержень', about: 'Два стержня вклеены в гриф по бокам от анкера. С ними он жёстче и меньше гнётся от струн и погоды.' },
  truss: { about: 'Стальной стержень внутри грифа. Его подтягивают, если гриф прогнулся под струнами.' },
  logo: { about: 'Знак мастера на голове грифа.' },
  overlay: { about: 'Тонкая дощечка, лицо головы грифа.' },
  tuners: { one: 'Колок', about: 'Червяк вращает шестерню, а та натягивает струну. Сама струна раскрутить его не может.' },
  neck: { about: 'Держится на болтах, без клея: его можно снять и поправить угол.' },
  heelcap: { about: 'Закрывает торец пятки грифа.' },
  inserts: { one: 'Футорка', about: 'Резьбовая втулка в грифе, в неё вкручивается болт.' },
  shims: { one: 'Прокладка', about: 'Тонкая пластинка в стыке грифа с корпусом. Ею подбирают угол грифа.' },
  bolts: { one: 'Болт грифа', about: 'Притягивает гриф к корпусу.' },
};
for (const g of GROUPS) Object.assign(g, ABOUT[g.id]);
// Детали, о которых рассказ отличается от остальных в узле
export const SPECIAL = [
  { re: /^BackStrip/, one: 'Полоса по стыку задней деки', about: 'Тонкая полоса изнутри укрепляет стык двух половин задней деки.' },
  { re: /^Pad/, one: 'Накладка у пятки грифа', about: 'Тонкая дощечка укрепляет верхнюю деку рядом с вырезом под гриф.' },
  { re: /^NeckBlock/, one: 'Верхний клоц', about: 'Брусок внутри корпуса. К нему болтами притянут гриф.' },
  { re: /^TailBlock/, one: 'Нижний клоц', about: 'Соединяет обечайки на хвосте и держит кнопку ремня.' },
  { re: /^Tuner.*Bushing/, one: 'Втулка колка', about: 'Направляет ось колка на лице головы.' },
];
export const GAUGE = [.30, .41, .61, .81, 1.07, 1.35];      // диаметр струн от первой к шестой, мм: generator/bridges.py в Guitar CAD

// Внутри одного узла некоторые детали расходятся дальше остальных
export function offsetOf(n, g) {
  const b = baseName(n), y = n[6] === 'T' ? 1 : -1;
  if (b.startsWith('Tuner')) return b.includes('Bushing') ? hn(120) : b.includes('Post') ? hn(165) : hn(-70, y * (b.includes('Button') ? 48 : 10));
  if (b === 'EndLines') return [30, 0, 0];
  if (b.startsWith('InsertHeel')) return nk(60, 0, 0);
  if (b === 'ShimHeel') return [-45, 0, 0];
  if (b.startsWith('BoltTongue')) return [0, 0, -50];
  return g.to;
}
