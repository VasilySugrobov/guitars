// Языки сайта. Исходный текст русский и стоит прямо в коде, здесь его английский перевод: ключ — русская фраза.
// Новая надпись: напишите её по-русски через t('…') и добавьте строку сюда. Без перевода останется русская.
const EN = {
  // шапка и управление
  'Разделы': 'Sections', 'Конфигуратор': 'Configurator', 'Мастерская': 'Workshop', 'Скопировать ссылку на эту гитару': 'Copy a link to this guitar', 'Сохранить снимок': 'Save a picture',
  'Спецификация': 'Specification', 'Создать проект': 'Create project', 'Собрать PDF с рендерами и полной спецификацией': 'Make a PDF with renders and the full specification',
  'Трёхмерная модель гитары. Нажатое колесо мыши и стрелки вращают, левая кнопка перемещает, прокрутка, плюс и минус меняют масштаб. Движение поперёк струн и клавиши от 1 до 6 играют на них.': 'Three-dimensional guitar model. Hold the mouse wheel or use the arrow keys to rotate, hold the left button to move, scroll or press plus and minus to zoom. Drag across the strings or press keys 1 to 6 to play them.',
  'Загружаем модель…': 'Loading the model…', 'Ракурс': 'View', 'Насколько видно, что внутри': 'How much of the inside is visible', 'Показать, что внутри': 'Show the inside',
  'Управление мышью': 'Mouse controls', 'Играть': 'Play', 'Двигать': 'Move', 'Вращать': 'Rotate', 'Приближать': 'Zoom', 'Что выбираем': 'What to choose', 'Далее': 'Next',
  'Собрать': 'Assemble', 'Разобрать': 'Take apart', 'Всё на место': 'Reset all', 'Насколько разобрана гитара': 'How far the guitar is taken apart', 'Детали гитары': 'Guitar parts',
  'Снимок пау-ферро:': 'Pau ferro photo:', '. Снимок перламутра:': '. Abalone photo:', '. Оба обрезаны и перекрашены. Звук струн: записи': '. Both cropped and recoloured. String sound: recordings from', 'Закрыть': 'Close', 'Скопировать': 'Copy',
  'Скопировано': 'Copied', 'Не удалось скопировать': 'Could not copy', 'Скоро': 'Coming soon', 'Своё': 'Custom', 'Проведите по струнам': 'Strum the strings',
  'Общий': 'Overview', 'Спереди': 'Front', 'Сзади': 'Back', 'Сбоку': 'Side', 'Показать': 'Show', 'Спрятать': 'Hide', 'Вернуть на место': 'Put back',
  'Весь верстак': 'Whole bench', 'Сверху': 'From above', 'Дека и дно': 'Top and back', 'Каркас': 'Framework', 'Мелкие детали': 'Small parts', 'Готовлю верстак…': 'Setting up the bench…', 'Мастерская не загрузилась. Проверьте соединение и попробуйте ещё раз.': 'The workshop did not load. Check your connection and try again.',
  ', CC0. Стена мастерской, обстановка старой фабрики Martin на North Street:': ', CC0. Workshop wall, furnishings of the old Martin factory on North Street:', ', снимок обрезан, размыт и перекрашен.': ', photo cropped, blurred and recoloured.',
  'Своё сочетание. Нажмите на готовое, чтобы выбрать его.': 'Your own combination. Tap a ready-made one to choose it.', 'Своё сочетание. Наведите на готовое, чтобы примерить его.': 'Your own combination. Point at a ready-made one to try it on.',
  'Двигайте детали по верстаку, их можно класть друг на друга. Двойное нажатие возвращает деталь на место.': 'Slide the parts around the bench, you can stack them. Double-click puts a part back.',
  'Двигайте детали по верстаку пальцем. Двойное нажатие возвращает деталь на место.': 'Slide the parts around the bench with your finger. Double-tap puts a part back.',
  'Проведите по столу, чтобы повернуть его, двумя пальцами приблизьте.': 'Swipe the bench to rotate it, pinch to zoom.', 'За пустое место двигается весь стол, нажатым колесом он вращается.': 'Drag an empty spot to move the whole bench, hold the wheel to rotate it.',
  'Габарит всех вместе': 'Overall size together', 'Габарит': 'Overall size', 'мм': 'mm',
  // сообщения
  'Ссылка на эту гитару скопирована': 'Link to this guitar copied', 'Скопируйте ссылку из адресной строки': 'Copy the link from the address bar',
  'Этот корпус не загрузился': 'This body did not load', 'Эти колки не загрузились': 'These tuners did not load', 'Снимок этого дерева не загрузился': 'The photo of this wood did not load', 'Проверьте соединение и выберите ещё раз.': 'Check your connection and choose again.',
  'Браузер не смог включить трёхмерную графику. Обновите его или включите WebGL в настройках.': 'Your browser could not start 3D graphics. Update it or turn on WebGL in its settings.', 'Модель не загрузилась. Проверьте соединение и обновите страницу.': 'The model did not load. Check your connection and reload the page.',
  'Собираю PDF…': 'Making the PDF…', 'Проект готов: PDF в загрузках': 'Your project is ready: the PDF is in Downloads', 'Не получилось собрать PDF. Проверьте соединение и попробуйте ещё раз.': 'The PDF could not be made. Check your connection and try again.',
  // разделы выбора
  'Сочетания': 'Combinations', 'Форма': 'Shape', 'Форма корпуса': 'Body shape', 'Дека': 'Top', 'Верхняя дека': 'Top', 'Корпус': 'Body', 'Дно и обечайки': 'Back and sides', 'Гриф': 'Neck', 'Накладка': 'Fingerboard', 'Накладка грифа': 'Fingerboard', 'Бридж': 'Bridge',
  'Голова': 'Headstock', 'Накладка на голове': 'Headstock overlay', 'Кант': 'Binding', 'Пёрфлинг': 'Purfling', 'Розетка': 'Rosette', 'Пикгард': 'Pickguard', 'Колки': 'Tuners', 'Цвет колков': 'Tuner finish', 'Покрытие': 'Finish',
  'Классика': 'Classic', 'Ель и индийский палисандр: ровный звук с долгим послезвучием.': 'Spruce and Indian rosewood: an even sound with long sustain.',
  'Редкая': 'Rare', 'Бразильский палисандр, волнистый клён и перламутр по краю деки.': 'Brazilian rosewood, curly maple and abalone around the top.',
  'Тёплая': 'Warm', 'Кедр и орех: мягкий отклик для игры пальцами.': 'Cedar and walnut: a soft response for fingerstyle.', 'Простая': 'Simple', 'Ель и красное дерево, чёрный кант. Сухой, собранный звук.': 'Spruce and mahogany with black binding. A dry, focused sound.',
  'Orchestra Model, 14 ладов до корпуса. Симметричный корпус с узкой талией.': 'Orchestra Model, 14 frets to the body. A symmetrical body with a narrow waist.', 'OM с вырезом': 'OM cutaway', 'Та же OM с венецианским вырезом: до верхних ладов дотянуться проще.': 'The same OM with a Venetian cutaway: the upper frets are easier to reach.', 'Дредноут': 'Dreadnought', 'Классическая': 'Classical',
  // материалы
  'Ситхинская ель': 'Sitka spruce', 'Прочная и упругая: держит и тихую, и громкую игру.': 'Strong and springy: handles both quiet and loud playing.', 'Канадский кедр': 'Western red cedar', 'Мягче ели и темнее. Звучит тепло уже на новой гитаре.': 'Softer and darker than spruce. Sounds warm even on a new guitar.',
  'Бразильский палисандр': 'Brazilian rosewood', 'Рыже-шоколадный, с тёмной паутиной слоёв. Самый редкий и ценный.': 'Reddish chocolate with a dark web of grain. The rarest and most prized.', 'Индийский палисандр': 'Indian rosewood', 'Тёмный и плотный, с прямыми полосами. Классика акустических гитар.': 'Dark and dense with straight stripes. A classic for acoustic guitars.',
  'Тёмный орех': 'Walnut', 'Шоколадный, с мягкими волнами. По звуку ближе к красному дереву.': 'Chocolate brown with soft waves. Close to mahogany in sound.', 'Пламенный тёмный орех': 'Flamed walnut', 'Тёмный орех с поперечным пламенем: полосы вспыхивают и гаснут, когда гитара поворачивается.': 'Walnut with cross-grain flame: the stripes light up and fade as the guitar turns.',
  'Красное дерево': 'Mahogany', 'Лёгкое и устойчивое, с ровным спокойным рисунком.': 'Light and stable with an even, calm grain.', 'Клён': 'Maple', 'Светлый и плотный, с чётким звуком.': 'Pale and dense with a clear sound.',
  'Волнистый клён': 'Curly maple', 'Светлый кант с живой поперечной волной, она переливается при повороте гитары.': 'Pale binding with a lively cross-grain curl that shimmers as the guitar turns.', 'Палисандр': 'Rosewood', 'Тёмный деревянный кант из индийского палисандра.': 'Dark wooden binding in Indian rosewood.',
  'Испанский кедр': 'Spanish cedar', 'Легче красного дерева. Привычный материал для грифов классических гитар.': 'Lighter than mahogany. A familiar choice for classical guitar necks.', 'Чёрное дерево': 'Ebony', 'Самое плотное и гладкое, почти без рисунка.': 'The densest and smoothest, with almost no visible grain.',
  'Макассар': 'Macassar ebony', 'Полосатое чёрное дерево с коричневыми прожилками.': 'Striped ebony with brown streaks.', 'Пау-ферро': 'Pau ferro', 'Гладкая и плотная, по тону между палисандром и чёрным деревом.': 'Smooth and dense, between rosewood and ebony in tone.',
  'Белый ABS': 'White ABS', 'Чистый белый кант, самый заметный контур корпуса.': 'Clean white binding, the boldest outline for the body.', 'Чёрный ABS': 'Black ABS', 'Строгий тёмный кант, контур держит только пёрфлинг.': 'Plain dark binding that leaves the outline to the purfling.',
  'Чёрно-белые полоски': 'Black and white lines', 'Тонкие чёрные и белые полосы по краю деки, всего семь.': 'Thin black and white lines around the top, seven in all.', 'Ёлочка': 'Herringbone', 'Косые чёрные и белые брусочки, как на довоенных Martin.': 'Slanted black and white blocks, as on pre-war Martins.',
  'Перламутр': 'Abalone', 'Полоски раковины между чёрно-белыми линиями, в пару к розетке.': 'Strips of shell between black and white lines, to match the rosette.', 'Кольцо из 12 изогнутых полосок раковины между чёрно-белыми линиями.': 'A ring of 12 curved strips of shell between black and white lines.',
  'Светлые стрелки на чёрном кольце, по сторонам тонкие чёрно-белые линии.': 'Pale arrows on a black ring with thin black and white lines on both sides.', 'Тонкие кольца': 'Thin rings', 'Одни чёрно-белые линии в три группы, как на Martin OM-28.': 'Just black and white lines in three groups, as on the Martin OM-28.',
  'Черепаховый': 'Tortoiseshell', 'Почти чёрный, с рыжими искрами в глубине.': 'Almost black, with amber sparks deep inside.', 'Чёрный': 'Black', 'Глянцевый чёрный пикгард.': 'Glossy black pickguard.', 'Без пикгарда': 'No pickguard', 'Дека остаётся открытой целиком. Подойдёт, если играете пальцами.': 'The whole top stays open. Good if you play fingerstyle.',
  'Открытые: видно шестерню и червяк, как на довоенных гитарах.': 'Open-gear: the gear and worm are visible, as on pre-war guitars.', 'Закрытые, в гладком литом корпусе. Механизм защищён от пыли.': 'Sealed in a smooth cast housing that keeps dust out.',
  'Хром': 'Chrome', 'Холодный зеркальный блеск.': 'A cool mirror shine.', 'Никель': 'Nickel', 'Теплее и мягче хрома.': 'Warmer and softer than chrome.', 'Золото': 'Gold', 'Тёплый акцент на голове грифа.': 'A warm accent on the headstock.', 'Чёрные колки, на тёмной голове почти незаметны.': 'Black tuners, almost invisible on a dark headstock.',
  'Глянцевый лак': 'Gloss lacquer', 'Зеркальный блеск: дерево темнее и глубже, свет отражается с чётким краем.': 'A mirror shine: the wood looks darker and deeper, with crisp reflections.', 'Матовый лак': 'Matte lacquer', 'Мягкий шелковистый отсвет без бликов. Накладка, бридж и пикгард остаются прежними.': 'A soft silky sheen without glare. The fingerboard, bridge and pickguard stay as they are.',
  // детали
  'Струны': 'Strings', 'Бронза и сталь': 'Bronze and steel', 'Пины': 'Bridge pins', 'Кость': 'Bone', 'Косточка': 'Saddle', 'Накладка под бриджем': 'Bridge plate', 'Кант деки': 'Top binding', 'Пёрфлинг деки': 'Top purfling', 'Пружины деки': 'Top braces', 'Верхняя контробечайка': 'Top lining',
  'Кнопка ремня на хвосте': 'End pin', 'Кнопка ремня на пятке': 'Heel strap button', 'Чёрное дерево, шуруп': 'Ebony with a screw', 'Вставка на хвосте': 'End graft', 'Клоцы': 'Blocks', 'Обечайки': 'Sides', 'Нижняя контробечайка': 'Back lining', 'Пружины дна': 'Back braces', 'Кант дна': 'Back binding', 'Пёрфлинг дна': 'Back purfling', 'Две полосы по 0,5 мм': 'Two 0.5 mm lines', 'Дно': 'Back',
  'Лады': 'Frets', 'Нейзильбер': 'Nickel silver', 'Ромбики на накладке': 'Fingerboard diamonds', 'Раковина абалон': 'Abalone shell', 'Боковые точки': 'Side dots', 'Белый пластик': 'White plastic', 'Порожек': 'Nut', 'Анкер': 'Truss rod', 'Сталь': 'Steel', 'Знак SV': 'SV logo', 'Золотистый': 'Gold-coloured', 'Накладка пятки': 'Heel cap',
  'Футорки': 'Threaded inserts', 'Латунь': 'Brass', 'Прокладки': 'Shims', 'Задают угол грифа': 'Set the neck angle', 'Болты грифа': 'Neck bolts', 'Сталь, M6': 'Steel, M6',
  // спецификация и PDF
  'Мензура': 'Scale length', '{0}, до корпуса {1}': '{0}, {1} to the body', 'Ширина грифа у порожка': 'Nut width', 'Глубина корпуса': 'Body depth', 'Гитара {0}': '{0} guitar', 'Проект гитары {0}': '{0} guitar project', 'Вид сзади': 'Back view', 'Материалы': 'Materials', 'Размеры': 'Dimensions',
  'Миллиметры. Масштаб 1:5 при печати на A4 в размере 100 %.': 'Millimetres. Scale 1:5 when printed on A4 at 100%.', 'Ширина верха указана без учёта выреза.': 'The upper bout width ignores the cutaway.',
  'Комплектация': 'Build', 'Длина': 'Length', 'Ширина вверху': 'Upper bout', 'Ширина головы вверху': 'Width at the top', 'Толщина': 'Thickness', '{0} мм и накладка 2 мм': '{0} mm plus 2 mm overlay', 'Угол': 'Angle', 'Ширина у порожка': 'Width at the nut', 'Ширина на 12-м ладу': 'Width at the 12th fret', 'Толщина, 1-й и 9-й лад': 'Thickness, 1st and 9th fret', '{0} и {1} мм': '{0} and {1} mm',
  'Радиус накладки': 'Fingerboard radius', 'Крепление': 'Joint', 'болты M6, без клея': 'M6 bolts, no glue', 'Ширина внизу': 'Lower bout', 'Ширина в талии': 'Waist', 'Глубина у пятки': 'Depth at the heel', 'Глубина у хвоста': 'Depth at the tail', 'Толщина деки': 'Top thickness', 'Толщина дна': 'Back thickness', 'Толщина обечаек': 'Side thickness',
  'Радиус деки': 'Top radius', 'Радиус дна': 'Back radius', 'Резонаторное отверстие': 'Soundhole', 'Разнос струн на бридже': 'String spread at the bridge', 'Кнопки ремня': 'Strap buttons', 'на хвосте и на пятке': 'at the tail and the heel',
};

// язык выбирает короткий скрипт в начале index.html: из ссылки, из прошлого выбора или из настроек браузера
export let lang = document.documentElement.lang === 'en' ? 'en' : 'ru';
/** Фраза на выбранном языке; {0}, {1} — подстановки */
export const t = (s, ...a) => ((lang === 'en' && EN[s]) || s).replace(/\{(\d)\}/g, (_, i) => a[i]);
export const number = (v, o) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'ru', o);
export const date = d => d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'ru', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '');
/** Название внутри фразы: с маленькой буквы, кроме имён собственных */
export const low = s => /^(Sitka|Indian|Brazilian|Western|Spanish|Macassar|Gotoh|OM|ABS|SV)\b/.test(s) ? s : s[0].toLowerCase() + s.slice(1);

// надписи, записанные прямо в index.html
const fixed = [], RU = /[а-яё]/i;
for (const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT); w.nextNode();) {
  const n = w.currentNode; if (n.nodeType === 1) { for (const a of ['aria-label', 'title']) if (RU.test(n.getAttribute(a) || '')) fixed.push([n.getAttribute(a), () => n.getAttribute(a), v => n.setAttribute(a, v)]); continue; }
  const p = n.parentNode, s = n.data.trim(); if (!RU.test(s) || p.tagName === 'SCRIPT') continue;
  if (p.childNodes.length === 1) fixed.push([s, () => p.textContent.trim(), v => { p.textContent = v; }]); else { const [, a, b] = n.data.match(/^(\s*)[^]*?(\s*)$/); fixed.push([s, () => n.data.trim(), v => { n.data = a + v + b; }]); }
}
// разделы, материалы и детали: их поля хранят фразу на выбранном языке
const fields = [];
export function follow(...lists) { for (const o of lists.flat()) for (const k of ['name', 'note', 'tab', 'spec', 'mat']) if (RU.test(o[k] || '')) { fields.push([o, k, o[k]]); o[k] = t(o[k]); } }
function write() { for (const [s, get, set] of fixed) { const now = get(); if (now === s || now === EN[s]) set(t(s)); } for (const [o, k, s] of fields) o[k] = t(s); document.documentElement.classList.remove('wait'); }
write();
export function setLang(v) { lang = document.documentElement.lang = v; try { localStorage.setItem('lang', v); } catch { /* память браузера закрыта */ } write(); }
