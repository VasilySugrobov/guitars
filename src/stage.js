// Сцена: гитара, свет, вращение, разборка.
// Единицы — миллиметры модели: x вдоль струн от порожка к хвосту, y к дискантам, z от деки к зрителю.
import * as THREE from 'three';
import { loadParts, purfStrip, rosetteRing } from './model.js';
import { createLook, shared, sharpen } from './materials.js';
import { Bench, plan, put, spot, share, haze, TOP } from './bench.js';
import { Hand } from './hand.js';
import { Build, Mark, keyOf } from './build.js';
import { LOOKS, FIXED, GROUPS, lookOf, baseName, offsetOf, shellOf, cutOf } from './catalog.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const inOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const STRINGS = [8, .0054];      // плоскость струн: высота у порожка и наклон к подставке
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/** Поворот, при котором направления модели right и up смотрят на экране вправо и вверх; затем доворот по осям экрана, градусы */
function pose(right, up, rx = 0, ry = 0, rz = 0) {
  const r = V(...right), u = V(...up), m = new THREE.Matrix4().makeBasis(r, u, r.clone().cross(u)).transpose();
  const q = new THREE.Quaternion().setFromRotationMatrix(m), t = (a, d) => q.premultiply(new THREE.Quaternion().setFromAxisAngle(a, d * D2R));
  t(Z, rz); t(Y, ry); t(X, rx); return q;
}
// span — сколько миллиметров помещается в кадр по ширине и высоте; без него видна вся гитара
// UP — гитара стоит вертикально, головой вверх
const UP = [[0, 1, 0], [-1, 0, 0]], FRONT = [[-1, 0, 0], [0, -1, 0]], BACK = [[-1, 0, 0], [0, 1, 0]], SIDE = [[-1, 0, 0], [0, 0, 1]], MID = [345, 0, -50];
export const VIEWS = {
  hero: { q: pose(...FRONT, -17, -21, 28), at: MID },
  front: { q: pose(...FRONT), at: MID },
  back: { q: pose(...BACK, 15, -24, 23), at: MID },
  side: { q: pose(...SIDE, 8, 0, 0), at: MID },
  head: { q: pose(...UP, 0, -9), at: [-72, 0, -8], span: [170, 236] },
  board: { q: pose(...UP, 0, -9), at: [228, 0, 0], span: [170, 500] },
  body: { q: pose(...UP, 0, -9), at: [600, 0, -30], span: [440, 540] },
  hole: { q: pose(...UP, 0, -9), at: [508, 0, 0], span: [380, 300] },
};
// ракурсы мастерской: наклон взгляда к столу и места на верстаке, которые должны попасть в кадр; без них виден весь верстак. whole — собранная гитара
const ROOM = { bench: { tilt: 31 }, whole: { tilt: 36, built: true }, work: { tilt: 38 }, above: { tilt: 84 }, plates: { tilt: 45, zones: ['top', 'back'] }, frames: { tilt: 42, zones: ['topb', 'sides', 'backb', 'liningt', 'liningb', 'bindt', 'bindb'] }, long: { tilt: 44, zones: ['long'] }, small: { tilt: 50, zones: ['front', 'metal'] } };
const LAMP = [330, 560, 2350], FOV = 24, WIDE = 33;
const lerp = (a, b, t) => a + (b - a) * t;
/** Под каким углом к оси гитары лежит длинная деталь, градусы: направление, вдоль которого её вершины разбросаны сильнее всего */
function lean(g) {
  const p = g.attributes.position, n = p.count; let x = 0, y = 0, a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { x += p.getX(i) / n; y += p.getY(i) / n; }
  for (let i = 0; i < n; i++) { const u = p.getX(i) - x, v = p.getY(i) - y; a += u * u; b += v * v; c += u * v; } return Math.round(Math.atan2(2 * c, a - b) * 90 / Math.PI * 2) / 2;
}

/** Студия, которая отражается в лаке: тёплый свет справа, полоса в цвете темы слева, мягкое окно сверху */
export function studio(renderer, pane = '#5b8dff') {
  const s = new THREE.Scene(); s.background = new THREE.Color(.045, .048, .06);
  const panel = (c, k, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  panel('#fff4e6', 9, 7, 3, [1.5, 8, 3]);
  panel('#ffd3a0', 7, 2.4, 7, [9, 2, 1.5]);
  panel(pane, 4.5, 1.3, 8, [-9, .5, -1.5]);
  panel('#e8eeff', .3, 7, 5, [-7.5, 8, 7]);
  panel('#fff0dc', .42, 14, 9, [2, -2, 12]);
  panel('#5a4a44', 1.9, 12, 12, [0, -9, 0]);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .05).texture; g.dispose(); return t;
}

const AMBER = new THREE.Color('#ffefdc'), DAWN = new THREE.Color('#d9c4ae');
// ракурсы без наклона: для чертежа и листа с внутренностями
const POSES = { rear: pose([0, -1, 0], [-1, 0, 0], 11, 15), flat: pose(...FRONT), edge: pose(...SIDE), up: pose(...UP) };

// Слои собранной гитары. По серединам деталей их не упорядочить: накладка грифа длинная, и её середина часто дальше от камеры, чем середина деки, на которой она лежит.
// Сначала мелкие детали, они пишут глубину и поэтому не просвечивают друг сквозь друга, потом большие плиты корпуса, от дальних к ближним
const PLATE = /^(Top|Sides|Back(StripeB?)?)$/, NEAR = [/^Neck$/, /^HeadOverlay/, /^HeelCap/, /^End/, /^Bind/, /^Purf\w+B$/, /^Purf/, /^Pickguard/, /^Bridge$/, /^Fingerboard/];
/** Место детали в этом порядке. c — камера в осях модели. Деки выгнуты, поэтому при скользящем взгляде они остаются за обечайками */
function layer(name, c) {
  if (!PLATE.test(name)) return NEAR.findIndex(r => r.test(name));
  const far = Math.hypot(c.x - 600, c.y), top = c.z > -5 + far * .03, back = c.z < -95 - far * .08, n = name === 'Top' ? (top ? 9 : 1) : name === 'Sides' ? 5 : back ? 6 : 2; return 20 + n + (name === 'Back' ? .5 : 0);
}

/** Внутренние грани обечаек рисуются раньше наружных: иначе сквозь ближнюю стенку проступала бы дальняя. Порядок граней в сетке меняется один раз */
function inFirst(geo) {
  const I = geo.index, P = geo.attributes.position, N = geo.attributes.normal; if (!I) return; const a = [], b = [];
  for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], k = t.reduce((s, v) => s + N.getX(v) * (P.getX(v) - 600) + N.getY(v) * P.getY(v), 0); (k < 0 ? a : b).push(...t); }
  I.array.set(a.concat(b)); I.needsUpdate = true;
}

export class Stage extends EventTarget {
  constructor(canvas) {
    super();
    this.canvas = canvas; this.mode = 'config'; this.free = { x: 0, y: 0, w: 1, h: 1 };
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor(0, 0);
    r.debug.checkShaderErrors = false;      // проверка ждёт каждую программу по очереди и задерживает первый кадр
    r.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z);      // от ближних к дальним: закрытое ими не раскрашивается
    this.dpr = clamp(devicePixelRatio || 1, 1.5, 2); this.motion = this.dpr; this.times = []; this.easy = this.before = this.rest = 0;
    this.scene = new THREE.Scene(); this.scene.environment = studio(r); this.scene.environmentIntensity = .62;
    this.camera = new THREE.PerspectiveCamera(24, 1, 50, 12000);
    this.root = new THREE.Group(); this.rig = new THREE.Group(); this.root.add(this.rig); this.scene.add(this.root);
    const key = this.key = new THREE.SpotLight('#fff1df', 3.9, 0, .5, 1, 0); key.position.set(430, 640, 1000); key.target.position.set(40, 60, 0); this.scene.add(key.target); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .6; key.shadow.radius = 3; key.shadow.intensity = .85; this.scene.add(key);
    const rim = this.rim = new THREE.DirectionalLight('#4a80ff', 1.0); rim.position.set(-1500, 150, -350); this.scene.add(rim);
    const warm = this.warm = new THREE.DirectionalLight('#ffb070', .9); warm.position.set(1500, 100, 200); this.scene.add(warm);
    this.#wall();
    this.scene.add(this.sky = new THREE.HemisphereLight('#c9d6ff', '#7a675c', .32)); this.studio = this.scene.environment;
    this.q = VIEWS.hero.q.clone(); this.pivot = V(...MID); this.zoom = this.zoomTo = 1; this.pan = new THREE.Vector2(); this.roll = new THREE.Vector2(); this.explode = 0; this.room = 0; this.yaw = 0; this.tilt = 31; this.spin = new THREE.Vector3(); this.ghost = 0;
    this.looks = {}; this.meshes = []; this.groups = new Map(); this.sets = {}; this.tweens = new Map(); this.view = 'hero'; this.ray = new THREE.Raycaster();
    this.holding = new Hand(this); this.#input(); this.resize();
    // три программы на всю гитару: дерево, узоры, остальное. Они собираются, пока качается модель
    const first = new THREE.Group(); this.first = ['wood', 'tort', 'plain'].map(kind => { const l = createLook(); l.set({ kind }); first.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), l.base)); return l; }); this.#compile(first);
  }

  /** Стена за гитарой: сама невидима, на ней лежит только мягкая тень. Цвет стены рисует фон страницы */
  #wall() {
    const m = new THREE.ShadowMaterial({ color: '#1a0f07', opacity: .62, depthWrite: false });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('void main() {', `float soft(){ vec4 c=vSpotLightCoord[0]; float a=0.,r=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
      for(int i=0;i<24;i++){ float k=sqrt((float(i)+.5)/24.),t=float(i)*2.39996+r; vec4 q=c; q.xy+=vec2(cos(t),sin(t))*k*.03*c.w; a+=getShadow(spotShadowMap[0],vec2(2048.),1.,-.0004,1.,q); } return a/24.; }
      void main() {`).replace('getShadowMask()', 'soft()'); };
    const w = this.wall = new THREE.Mesh(new THREE.PlaneGeometry(9000, 7000), m); w.position.z = -430; w.receiveShadow = true; w.renderOrder = -3e6; this.scene.add(w);
  }
  // ---------- модель ----------
  /** Загрузить набор деталей заранее, не показывая */
  prepare(k) { return this.sets[k] ??= loadParts(`assets/model/${k}.bin${window.VER || ''}`).then(p => this.#add(k, p)).catch(e => { delete this.sets[k]; throw e; }); }
  /** Корпус и колки. Колки идут вместе с грифом и накладкой головы: у каждой модели свои отверстия */
  async load({ shape: variant, gear }) {
    const mine = this.turn = (this.turn || 0) + 1;
    await Promise.all(['common', variant, gear].map(k => this.prepare(k)));
    await Promise.all(this.fresh || []); this.fresh = null;      // снимки дерева приходят вместе с деталями
    if (mine !== this.turn) return;      // пока грузилось, выбрали другое
    this.variant = variant; this.gear = gear; this.#measureSides(variant);
    for (const m of this.meshes) m.userData.used = ['common', variant, gear].includes(m.userData.set);
    if (this.parts) this.was = this.parts; this.parts = null; this.#visible(); if (this.laid) this.#plan(); if (!this.compiled) { this.#visible(); await this.#compile(this.scene); this.compiled = true; } this.invalidate();
  }
  /** Собрать шейдеры заранее: видеокарта делает это сама по себе, страница в это время живая */
  #compile(what) { return Promise.race([this.renderer.compileAsync(what, this.camera, this.scene).catch(() => {}), new Promise(ok => setTimeout(ok, 10000))]); }
  /** Дождаться, пока всё остановится */
  calm() { return new Promise(ok => { const t0 = performance.now(), look = () => this.tweens.size || this.held || this.raf && performance.now() - t0 < 3000 ? setTimeout(look, 120) : (this.invalidate(), this.holding.dirty = true, ok()); look(); }); }
  /** Когда гитара уже на экране: шейдеры верстака, чтобы вход в мастерскую не задумывался, и полные снимки дерева */
  async settle() { await this.readyBench(true).catch(() => {}); await this.#warmGlass(); return this.sharp(); }
  /** Полные снимки дерева вместо уменьшенных */
  sharp() { return sharpen(() => this.calm()); }
  /** Видеокарта готовит смешивание прозрачных деталей при первом показе. Показываем их заранее, по одной и в том же кадре закрываем обычным: этого не видно */
  async #warmGlass() {
    const seen = new Set(), list = this.meshes.filter(m => { const l = m.userData.look, k = l.base.defines.FAMILY; return m.visible && l.shell && !seen.has(k) && seen.add(k); });
    for (const m of list) {
      await this.calm(); if (this.ghost || this.laid) return; const on = this.meshes.filter(o => o.visible), R = this.renderer, l = m.userData.look;
      for (const o of on) o.visible = o === m; l.base.transparent = true; l.base.blending = THREE.NormalBlending; l.base.depthWrite = false; shared.uGhost.value = .01;
      R.render(this.scene, this.camera); l.base.transparent = false; l.base.blending = THREE.NoBlending; l.base.depthWrite = true; for (const o of on) o.visible = true; this.draw();
    }
  }
  /** То же для стола мастерской. После этого вход в неё не ждёт видеокарту. calm — сначала дождаться, пока гитара остановится */
  async readyBench(calm) {
    await (this.table ??= this.prepareBench().then(() => this.#compile(this.bench.frame)).catch(e => { this.table = null; throw e; }));
    if (calm) await this.calm(); if (this.warmed || this.laid) return; this.warmed = true; const on = this.meshes.filter(o => o.visible), F = this.bench.frame;
    for (const o of on) o.visible = false; F.visible = true; this.renderer.render(this.scene, this.camera); F.visible = false; for (const o of on) o.visible = true;
    this.bench.shade(this.scene, on.slice(0, 1)); this.draw();
  }
  /** Настоящая длина обечайки от хвоста: без неё рисунок на талии и боках растягивался бы */
  #measureSides(variant) {
    const m = this.meshes.find(m => m.name === 'Sides' && m.userData.set === variant); if (!m) return;
    const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, P = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) - 600, y = p.getY(i); if (Math.abs(n.getZ(i)) < .5 && n.getX(i) * x + n.getY(i) * y > 0) P.push([Math.atan2(y, x), x, y]); }
    // у края обечайки есть уступ под кант: в каждом секторе берём самую дальнюю точку, то есть саму поверхность
    const S = []; for (const v of P) { const i = Math.floor(v[0] / .02), r = v[1] * v[1] + v[2] * v[2]; if (!S[i + 400] || S[i + 400][3] < r) S[i + 400] = [...v, r]; }
    const Q = S.filter(Boolean).map(v => [v[0], v[1], v[2], 0]);
    for (let i = 1; i < Q.length; i++) Q[i][3] = Q[i - 1][3] + Math.hypot(Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]);
    const at = a => { let i = Q.findIndex(v => v[0] >= a); if (i < 0) i = Q.length - 1; if (!i) i = 1; const u = Q[i - 1], v = Q[i]; return u[3] + (v[3] - u[3]) * (a - u[0]) / (v[0] - u[0]); }, zero = at(0);
    for (let i = 0; i <= 64; i++) shared.uArc.value[i] = Math.abs(at((i / 64 - .5) * 2 * Math.PI) - zero);
  }
  #look(slot, axis, inside = 'none', shell = 0, turn = 0) {
    const k = [slot, axis, inside, shell, turn].join();
    if (!this.looks[k]) {
      const l = this.looks[k] = createLook(axis, inside, { shell, turn, from: cutOf(slot, axis), satin: ['board', 'bridge', 'bone'].includes(slot), coat: slot === 'veneer' ? .3 : 1, lacquer: slot !== 'guard' && slot !== '@ebony' }); l.slot = slot;
      const d = slot[0] === '@' ? LOOKS[slot.slice(1)] : FIXED[slot] || LOOKS[this.config?.[slot]];
      if (d) (this.fresh ??= []).push(l.set(d));
    }
    return this.looks[k];
  }
  #add(set, parts) {
    for (const g of GROUPS) if (!this.groups.has(g.id)) this.groups.set(g.id, { ...g, meshes: [], hidden: false });
    // узор пёрфлинга и розетки рисует сайт: лента лежит на чёрной подложке из модели, среднее кольцо собрано в одну деталь
    const strip = purfStrip(parts); if (strip) parts.set('PurfTopStrip', strip);
    const ring = rosetteRing(parts); if (ring) { ring[1].forEach(n => parts.delete(n)); parts.set('RosRing', ring[0]); }
    const reach = Math.max(...GROUPS.map(g => Math.hypot(...g.to)));
    for (const [name, geo] of parts) {
      if (name === 'Sides') inFirst(geo);
      const [, slot, axis, inside] = lookOf(name), def = GROUPS.find(g => g.re.test(baseName(name)));
      const g = this.groups.get(def ? def.id : 'blocks'), shell = shellOf(name), look = this.#look(slot, axis, inside, shell, axis === 'turn' ? lean(geo) : 0), m = new THREE.Mesh(geo, look.base), to = V(...offsetOf(name, g));
      m.castShadow = m.receiveShadow = true; m.name = name; m.visible = false;
      // дальние слои трогаются первыми, поэтому детали не проходят друг сквозь друга
      m.userData = { set, look, shell, mid: geo.boundingSphere.center, group: g, to, inner: inside === 'all', late: .45 * (1 - to.length() / reach) }; g.meshes.push(m); this.meshes.push(m); this.rig.add(m);
    }
  }
  #visible() { for (const m of this.meshes) { const d = m.userData; m.visible = d.used && !d.group.hidden && !(d.group.id === 'guard' && this.config?.guard === 'none'); } this.holding.dirty = this.moved = true; if (this.build && !this.frame) this.build.bind(); }

  apply(config, ms = 0) {
    const old = this.config || {}; this.config = { ...config };
    const jobs = Object.values(this.looks).filter(l => config[l.slot] && old[l.slot] !== config[l.slot]).map(l => l.set(LOOKS[config[l.slot]], reduced.matches ? 0 : ms, () => { this.holding.dirty = true; this.invalidate(); }));
    const f0 = shared.uMatte.value, f1 = LOOKS[config.finish].finish; if (this.finish !== f1) this.finish = f1, this.tween('finish', ms, t => { shared.uMatte.value = f0 + (f1 - f0) * t; this.holding.dirty = true; });
    this.#visible(); this.invalidate(); return Promise.all(jobs);
  }

  // ---------- движение ----------
  tween(key, ms, fn, ease = inOut) {
    if (reduced.matches) ms = 0;
    let w; const end = new Promise(done => { this.tweens.get(key)?.done(); w = { t0: null, ms, fn, ease, done }; }); w.end = end; this.tweens.set(key, w); this.invalidate(); return end;
  }
  // ---------- мастерская ----------
  /** Загрузить верстак заранее */
  prepareBench() { return (this.bench ??= new Bench(this.renderer)).ready.then(() => { if (!this.bench.frame.parent) { this.rig.add(this.bench.frame, this.mark = new Mark()); } this.bench.shop.glue(this.meshes); }, e => { this.bench = null; throw e; }); }
  #plan() {
    const form = this.free.h > this.free.w * 1.05 ? 'tall' : 'wide', used = this.meshes.filter(m => m.userData.used); if (this.parts && this.bench.form === form) return;
    const old = new Map((this.parts || this.was || []).map(p => [p.list[0].name, p])); this.holding.clear();
    this.tidy = null; this.bench.set(form, Math.min(...used.map(m => m.geometry.boundingBox.min.z))); this.parts = plan(used, form, this.bench.frame); this.moved = true; this.bench.shop.ready(spot(form, this.bench.frame, 1), this.meshes);
    if (this.build) { for (const p of this.parts) p.own = (old.get(p.list[0].name)?.own ?? 1) < 1 ? 0 : 1; this.spot = spot(form, this.bench.frame, 1); this.build.bind(); for (const w of this.build.steps) if (w.done) for (const p of w.parts) p.own = 0; this.mark.hide(); this.dispatchEvent(new Event('build')); }
  }
  /** Войти в мастерскую и выйти из неё: гитара остаётся той же, вокруг появляется верстак */
  async enter(on, ms) {
    const R0 = this.room, go = this.tween('room', ms, t => { this.room = lerp(R0, on ? 1 : 0, t); }, t => t * t * (3 - 2 * t)); this.leaving = !on;
    this.holding.clear(); if (on) { this.#noBuild(); this.laid = true; this.parts = null; this.#plan(); } else this.home();
    await go; if (this.leaving && this.laid) { await this.tweens.get('explode')?.end; if (this.leaving) { this.laid = false; this.parts = null; for (const m of this.meshes) m.quaternion.identity(); this.invalidate(); } }
  }
  #noBuild() { if (!this.build) return; this.build = this.spot = null; for (const p of this.parts) { p.own = undefined; p.w = 0; } this.mark.hide(); this.moved = true; this.dispatchEvent(new Event('build')); }
  /** Сборка своими руками: детали лежат на столе, а гитару собирают на его переднем крае */
  async startBuild() {
    if (!this.laid || this.build || this.starting) return; this.starting = true; this.holding.clear(); this.home(); this.select(null); this.dispatchEvent(new Event('build'));
    try { if (this.explode < 1) { this.go('bench', 1500); await this.setExplode(1, 600 + 2400 * (1 - this.explode)); } } finally { this.starting = false; }
    if (!this.laid || this.leaving || this.explode < 1) return this.dispatchEvent(new Event('build'));
    for (const p of this.parts) { p.own = 1; p.w = 0; } this.spot = spot(this.bench.form, this.bench.frame, 1); this.build = new Build(this); this.select(null); this.go('work', 1500); this.dispatchEvent(new Event('build'));
  }
  /** Закончить её: детали возвращаются на верстак или, если home, гитара собирается и встаёт на обычное место */
  endBuild(home, ms) {
    if (!this.build) return Promise.resolve(); const P = this.parts.map(p => [p, p.own]); this.mark.hide(); this.holding.clear(); for (const k of [...this.tweens.keys()]) if (/^(own|free)/.test(k)) this.tweens.delete(k); const W = this.parts.map(p => p.w), form = this.bench.form, L = this.build.lid, l0 = L?.own, lw = L?.w; this.ending = true;
    return this.tween('explode', ms, t => {
      P.forEach(([p, a], i) => { const x = share(p, home ? 1 - t : t); p.own = home ? Math.min(a, x) : Math.max(a, x); p.w = W[i] * (1 - clamp(t * 4, 0, 1)); }); this.moved = true;
      if (L) { L.w = lw * (1 - clamp(t * 4, 0, 1)); if (home) L.own = l0 * (1 - inOut(t)); }
      if (home) { this.spot = spot(form, this.bench.frame, 1 - inOut(t)); this.explode = 1 - t; }
      if (t === 1) { this.ending = false; this.#noBuild(); this.dispatchEvent(new Event('explode')); }
    }, t => t);
  }
  /** Как лежащая на столе деталь видна с высоты: поворот для рук */
  facing(yaw, tilt) { return this.#orbit(yaw, tilt); }
  /** Размеры узла id в сборке, мм, от большего к меньшему */
  sizes(part, id) {
    const q = this.bench.frame.quaternion.clone().invert().multiply(part.q), b = new THREE.Box3(), v = V(), own = part.list.filter(m => m.userData.group.id === id);
    if (/braces$/.test(id)) {      // пружина лежит наискось: меряем вдоль неё самой
      const P = []; for (const m of own) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) P.push(v.fromBufferAttribute(p, i).applyQuaternion(q).clone()); } let best;
      for (let d = 0; d < 180; d += .5) { const c = Math.cos(d * D2R), s = Math.sin(d * D2R); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P) { const x = p.x * c + p.y * s, y = p.y * c - p.x * s; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (!best || (x1 - x0) * (y1 - y0) < best[0] * best[1]) best = [x1 - x0, y1 - y0]; }
      const z = P.map(p => p.z); return [...best, Math.max(...z) - Math.min(...z)].sort((a, b) => b - a);
    }
    for (const m of own.length ? own : part.list) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyQuaternion(q)); }
    return b.getSize(v).toArray().sort((a, b) => b - a);
  }
  #orbit(yaw = this.yaw, tilt = this.tilt) { return this.bench?.form === 'tall' ? pose([0, 1, 0], [-1, 0, 0], tilt - 90, 0, yaw) : pose([1, 0, 0], [0, 1, 0], tilt - 90, 0, yaw); }
  /** Ракурс с поправкой на экран: в вертикальном кадре гитара стоит круче и занимает его целиком */
  at(name) {
    if (name === 'work') name = 'bench';      // собирают в том же ракурсе, в каком смотрят на весь верстак
    const o = ROOM[name]; if (o) {
      const H = this.spot, list = this.parts.filter(p => !o.zones || o.zones.includes(p.zone)), whole = () => this.meshes.filter(m => m.userData.used).flatMap(({ geometry: { boundingBox: { min: a, max: b } } }) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const v = V(i & 1 ? a.x : b.x, i & 2 ? a.y : b.y, i & 4 ? a.z : b.z); return H ? v.applyQuaternion(H.q).add(H.p) : v; }));
      const pts = o.built ? whole() : list.flatMap(p => p.pts); if (name === 'bench' && this.bench.form === 'tall') pts.push(...[-545, 490].map(u => V(u, -1520, 0).applyMatrix4(this.bench.frame.matrix)));      // коврик виден над кнопками
      // на экране целиком гитара, её детали и место сборки, а инструмент может уходить за край
      if (this.bench.form === 'wide' && (name === 'bench' || name === 'above')) pts.push(...[-555, 477].map(u => V(u, -770, 0).applyMatrix4(this.bench.frame.matrix)));
      const b = new THREE.Box3().setFromPoints(pts), at = o.zones || o.built ? b.getCenter(V()).toArray() : this.bench.frame.position.toArray();
      const tilt = o.tilt + (this.bench.form === 'tall' ? { whole: -7 }[name] || 0 : 0); return { ...o, tilt, q: this.#orbit(0, tilt), at, pts, fov: WIDE };
    }
    const v = VIEWS[name], tall = clamp((this.free.h / this.free.w - .8) / .3, 0, 1); if (!['hero', 'back'].includes(name) || !tall) return v;
    return { ...v, q: new THREE.Quaternion().setFromAxisAngle(Z, 26 * tall * D2R).multiply(v.q) };
  }
  go(name, ms = 1100) {
    const v = this.at(name); this.view = name; this.turned = false; this.spin.set(0, 0, 0); this.roll.set(0, 0);
    const q0 = this.q.clone(), p0 = this.pivot.clone(), z0 = this.zoom, n0 = this.pan.clone(), p1 = V(...v.at), dist0 = this.dist, to = this.fit(v), fov = this.camera.fov, fov1 = v.fov || FOV; if (v.tilt) { this.yaw = 0; this.tilt = v.tilt; }
    this.home2 = to.pan; this.focus = null; this.back = false; this.dispatchEvent(new Event('view'));
    return this.tween('view', ms, t => {
      this.q.slerpQuaternions(q0, v.q, t); this.pivot.lerpVectors(p0, p1, t); this.pan.lerpVectors(n0, to.pan, t);
      this.zoom = this.zoomTo = z0 ** (1 - t); this.dist = dist0 * (to.dist / dist0) ** t; this.camera.fov = lerp(fov, fov1, t);
    });
  }
  setExplode(v, ms = 0) {
    const a = this.explode; if (!ms) { this.tweens.delete('explode'); this.explode = v; this.moved = true; this.invalidate(); return Promise.resolve(); }
    return this.tween('explode', ms, t => { this.explode = a + (v - a) * t; this.moved = true; if (t === 1 && v === 0) for (const p of this.parts || []) { p.drag.set(0, 0, 0); p.dragTo.set(0, 0, 0); } this.dispatchEvent(new Event('explode')); }, t => t);
  }
  #glass(on) { for (const l of Object.values(this.looks)) if (l.shell && l.base.transparent !== on) for (const m of [l.base, l.hot]) { m.transparent = on; m.depthWrite = !on || !['top', 'body'].includes(l.slot); m.blending = on ? THREE.NormalBlending : THREE.NoBlending; } }
  /** Прозрачность, 0…1: видно пружины, клоцы, контробечайки, анкер и болты */
  setGhost(v, ms = 0) {
    const a = this.ghost, glass = on => this.#glass(on);
    if (v > 0) glass(true);
    return this.tween('ghost', ms, t => { this.ghost = a + (v - a) * t; }).then(() => { if (!this.ghost) { glass(false); this.invalidate(); } });
  }
  home() { for (const p of this.parts || []) p.dragTo.set(0, 0, 0); for (const g of this.groups.values()) g.hidden = false; this.#visible(); this.invalidate(); }
  setHidden(id, hidden) { this.groups.get(id).hidden = hidden; this.#visible(); this.invalidate(); }
  /** Вернуть на место детали узла id */
  putBack(id) { for (const p of this.parts || []) if (p.list[0].userData.group.id === id) p.dragTo.set(0, 0, 0); this.invalidate(); }
  shifted(id) { return (this.parts || []).some(p => p.dragTo.lengthSq() > 1 && (!id || p.list[0].userData.group.id === id)); }
  get touched() { return [...this.groups.values()].some(g => g.hidden) || this.shifted(); }

  /** Расстояние камеры, при котором гитара в ракурсе v занимает свободное место экрана */
  fit(v) {
    const c = V(), at = V(...v.at), H = this.frame?.h || this.canvas.clientHeight || 1, fov = this.frame ? this.camera.fov : v.fov || FOV, k = Math.tan(fov * D2R / 2) * 2 / H;
    if (v.span) return { dist: Math.max(v.span[0] / (this.free.w * k), v.span[1] / (this.free.h * k)), pan: new THREE.Vector2() };
    // подбираем расстояние и сдвиг так, чтобы края гитары легли на края свободного места
    let d = 3000 * 24 / fov; const pan = new THREE.Vector2(), P = [];
    if (v.pts) for (const p of v.pts) P.push(p.clone().sub(at).applyQuaternion(v.q)); else for (const m of this.meshes) {
      if (!m.userData.used) continue; const b = m.geometry.boundingBox;
      for (let i = 0; i < 8; i++) {
        c.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(at).applyQuaternion(v.q);
        P.push(c.clone());
      }
    }
    for (let i = 0; i < 12 && P.length; i++) {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const p of P) { const s = 1 / (d - p.z), x = (p.x + pan.x) * s, y = (p.y + pan.y) * s; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      pan.x -= (x0 + x1) / 2 * d; pan.y -= (y0 + y1) / 2 * d; d *= Math.max((x1 - x0) / (this.free.w * k), (y1 - y0) / (this.free.h * k)) * .7 + .3;
    }
    return { dist: d, pan };
  }
  /** soft: свободное место сменилось, пока окно то же. Стол не прыгает, а плавно переезжает */
  resize(free, soft) {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1, a = this.free; if (free) this.free = free;
    if (soft && free && this.laid) {
      const u = this.#unit(); this.pan.x -= (free.x + free.w / 2 - a.x - a.w / 2) * u; this.pan.y += (free.y + free.h / 2 - a.y - a.h / 2) * u;
      this.camera.setViewOffset(w, h, w / 2 - (free.x + free.w / 2), h / 2 - (free.y + free.h / 2), w, h); this.go(ROOM[this.view] && !(this.view === 'whole' && !this.build) ? this.view : 'bench', 1500); return this.invalidate();
    }
    this.holding.clear();
    this.#sharp(this.dpr); this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    this.camera.setViewOffset(w, h, w / 2 - (this.free.x + this.free.w / 2), h / 2 - (this.free.y + this.free.h / 2), w, h);
    if (this.laid) this.#plan();
    const v = this.at(this.view), f = this.fit(v); if (!this.tweens.has('view')) { this.camera.fov = v.fov || FOV; if (!this.turned) this.q.copy(v.q); }
    this.dist = f.dist; this.home2 = f.pan; if (!this.turned) this.pan.copy(f.pan); this.invalidate();
  }

  invalidate() { if (this.compiled) this.raf ??= requestAnimationFrame(t => this.#frame(t)); }
  /** Ошибка в одном кадре не должна останавливать начатое движение */
  #frame(now) {
    this.raf = null; try { this.#step(now); this.bad = 0; } catch (e) { console.error(e); if (this.tweens.size && (this.bad = (this.bad || 0) + 1) < 20) this.invalidate(); }
  }
  #step(now) {
    const gap = this.last ? now - this.last : 0; if (gap > 250) for (const w of this.tweens.values()) if (w.t0 && !w.slid) { w.slid = true; w.t0 += gap - 16; }      // страница замерла: движение продолжается с того же места, а не перескакивает
    const dt = Math.min(.05, (now - (this.last || now - 16)) / 1000); let busy = false;
    for (const [k, w] of [...this.tweens]) {
      w.t0 ??= now; const t = w.ms ? clamp((now - w.t0) / w.ms, 0, 1) : 1; w.fn(w.ease(t));
      if (t >= 1) { if (this.tweens.get(k) === w) this.tweens.delete(k); w.done(); } else busy = true;
    }
    if (this.plucks) { let live = false; for (let i = 0; i < 6; i++) { const p = this.plucks[i], t = p ? (now - p) / 1000 : 9, on = t < 1.8; shared.uPluck.value[i] = on && t >= 0 ? this.force[i] * Math.exp(-t * 2.6) * Math.sin(t * 95 + i) : 0; live ||= on; } if (live) busy = true; else this.plucks = null; }
    if (!this.held && this.spin.lengthSq() > 1e-3) { this.#turn(this.spin.x * dt, this.spin.y * dt, 0); this.spin.multiplyScalar(Math.exp(-dt * 4.5)); busy = true; }
    const f = 1 - Math.exp(-dt * 13);
    if (this.roll.lengthSq() > 1e-7) { const r = reduced.matches ? 1 : f; this.#turn(this.roll.x * r, this.roll.y * r, 0); this.roll.multiplyScalar(1 - r); busy = true; }      // шаг колеса доезжает плавно
    if (this.holding.step(f)) busy = true;
    if (Math.abs(this.zoomTo / this.zoom - 1) > .001) { const u = this.#unit(); this.zoom *= (this.zoomTo / this.zoom) ** f; if (this.focus && !this.back) this.#keep(this.focus, u); busy = true; } else this.zoom = this.zoomTo;
    if (this.back) { const d = this.home2.distanceTo(this.pan); if (d > .5) { this.pan.lerp(this.home2, f * .6); busy = true; } else this.back = false; }      // отдалили целиком — гитара возвращается на середину
    for (const g of this.parts || []) if (g.drag.distanceToSquared(g.dragTo) > .01) { g.drag.lerp(g.dragTo, reduced.matches ? 1 : f); busy = this.moved = true; } else if (!g.drag.equals(g.dragTo)) { g.drag.copy(g.dragTo); this.moved = true; }
    if (this.mark?.visible) { this.mark.u.uT.value = reduced.matches ? 0 : now / 1000; busy = true; }
    if (busy) this.#pace(dt, true); this.draw(); if (!busy) this.#pace(dt, false);
    this.last = busy ? now : 0; this.dispatchEvent(new Event('frame'));
    if (busy) this.invalidate();
  }
  /** Если видеокарта не успевает, на время движения немного снижаем чёткость, а когда успевает, возвращаем. Остановившаяся гитара всегда рисуется с полной.
   *  Судим по середине из 24 кадров: одна заминка ничего не значит */
  #pace(dt, busy) {
    if (!busy) { this.times.length = this.before = 0; if (this.shown !== this.dpr) { this.#sharp(this.dpr); this.draw(); } return; }
    if (this.last) this.times.push(dt);
    if (this.times.length >= 24) {
      const m = this.times.sort((a, b) => a - b)[12], low = this.dpr * .7, was = this.before; this.times.length = 0; this.before = 0;
      if (was && m > was * .94) { this.motion = this.dpr; this.rest = 12; }      // не помогло: занят процессор, а не видеокарта, и терять чёткость незачем
      else if (this.rest > 0) this.rest--;
      else if (m > .021 && this.motion > low) { this.before = m; this.motion = Math.max(low, this.motion * .84); }
      else if (m < .0175 && this.motion < this.dpr && ++this.easy > 1) { this.easy = 0; this.motion = Math.min(this.dpr, this.motion * 1.1); }
    }
    if (this.shown !== this.motion) this.#sharp(this.motion);
  }
  #sharp(v) { this.shown = v; this.renderer.setPixelRatio(v); }
  draw() {
    const E = this.frame ? 0 : this.explode, R = this.frame ? 0 : this.room, laid = this.laid && !this.frame, F = this.bench?.frame;
    if (laid) for (const p of this.parts) put(p, E, this.build ? this.build.home(p) : this.spot); else for (const m of this.meshes) if (m.visible) { m.position.copy(m.userData.to).multiplyScalar(smooth(E * 1.45 - m.userData.late)); if (this.laid) m.quaternion.identity(); }
    const off = id => { const g = this.groups.get(id), p = laid && g?.meshes.find(m => m.userData.used)?.userData.part; return !g ? 0 : g.hidden ? 1 : p ? clamp(p.t * 5 + p.drag.length() / 130, 0, 1) : clamp(E * 2, 0, 1); };
    const open = shared.uOpen.value = Math.max(off('top'), off('back')), G = shared.uGhost.value = this.ghost, mid = V(), eye = G && !laid && E < .002 && (mid.set(-this.pan.x, -this.pan.y, this.dist / this.zoom).applyQuaternion(this.q.clone().invert()).add(this.pivot));
    for (const m of this.meshes) if (m.userData.inner) { m.castShadow = open > 0 || G > 0; m.renderOrder = open || G ? 0 : 1; }      // в закрытом корпусе их тени не видны
      else if (m.userData.shell) { m.castShadow = G < .3; m.renderOrder = !G ? 0 : eye ? layer(baseName(m.name), eye) : mid.copy(m.userData.mid).applyQuaternion(m.quaternion).add(m.position).applyQuaternion(this.q).z; }      // прозрачные детали рисуются от дальних к ближним
    this.root.quaternion.copy(this.q); this.rig.position.copy(this.pivot).negate(); this.root.position.set(this.pan.x, this.pan.y, 0);
    const hand = laid && this.holding.part ? this.holding : null;
    this.camera.position.set(0, 0, this.dist / this.zoom); this.camera.near = Math.max(20, this.dist / this.zoom - 1500); this.camera.far = this.dist / this.zoom + (R ? 7000 : 2500); this.camera.updateProjectionMatrix();
    // тень покрывает только то, что видно: вблизи она остаётся чёткой
    const near = this.dist / this.zoom / 2600 * this.camera.fov / 24, k = clamp(near, .55, 1.15) * (1 + .75 * E);
    this.key.angle = .52 * Math.min(1.35, k * (1 + .2 * E)); this.key.position.set(430, 640, 1000).multiplyScalar(k); this.key.shadow.camera.near = 150 * k; this.key.shadow.camera.far = 3200 * k;
    if (F) this.#lights(R, F, k); const tidy = this.build ? this.build.steps.some(w => w.id === 'neck' && w.done) ? 2 : 1 : this.laid && !this.frame && this.explode < .25 ? 3 : 0; if (this.bench?.shop && this.tidy !== tidy) { this.tidy = tidy; this.bench.shop.clear(tidy > 0, tidy === 3); this.bench.shop.hold(tidy === 2 ? this.spot : tidy === 3 && { q: new THREE.Quaternion(), p: V() }, this.meshes); this.moved = true; } if (tidy === 3) this.bench.shop.raise((.25 - this.explode) / .06); this.wall.visible = R < .5 && !this.frame; this.wall.material.opacity = .62 * (1 - 2 * R) * (1 - this.ghost * .7);
    shared.uRoom.value = R; shared.uEye.value = this.camera.position.z; shared.uCool.value.set(-640 * k, -140 * k, 260 * k - this.camera.position.z, this.plain ? 0 : 1.15e5 * k * k * (1 - R));
    shared.uPx.value = 2 * Math.tan(this.camera.fov * D2R / 2) * this.dist / this.zoom / (this.frame?.h || this.canvas.clientHeight * this.shown);
    if (hand) { hand.place(); if (this.moved) hand.dirty = true; if (hand.was !== hand.h) { this.moved = true; if (hand.h === 1) hand.dirty = true; } hand.was = hand.h; }      // тень на столе уходит вместе с деталью
    this.root.updateMatrixWorld(); const moved = this.moved || R < 1 || this.frame; if (R && this.moved) { this.moved = false; this.bench.shade(this.scene, this.meshes); }
    // лампа стоит на столе: пока на нём ничего не сдвинулось, тень та же, и рисовать её заново незачем
    const map = this.renderer.shadowMap, still = !moved && !hand && this.cast; map.autoUpdate = !still; if (R) this.key.shadow.camera.up.set(0, 1, 0).applyQuaternion(this.q); else this.key.shadow.camera.up.copy(Y); this.cast = R === 1 && !hand && !this.frame;
    if (still) { this.key.updateMatrixWorld(); this.key.target.updateMatrixWorld(); this.key.shadow.updateMatrices(this.key); }
    if (hand) hand.draw(); else this.renderer.render(this.scene, this.camera); map.autoUpdate = true;
  }
  /** Студийный свет сменяется лампой над верстаком. Она стоит на месте относительно стола, поэтому тени при вращении не бегут */
  #lights(R, F, k) {
    const s = this.scene, key = this.key, e = 1 - R; F.visible = R > 0; this.bench.uniforms.uRoom.value = R; this.renderer.getDrawingBufferSize(this.bench.uniforms.uView.value);
    this.rim.intensity = e; this.warm.intensity = .9 * e; this.sky.intensity = lerp(.32, .4, R); this.sky.color.set('#c9d6ff').lerp(DAWN, R); key.intensity = lerp(3.9, 7.4, R); key.color.set('#fff1df').lerp(AMBER, R); key.penumbra = 1;
    const dark = R > .5, dip = Math.abs(R * 2 - 1); s.environment = dark ? this.bench.env : this.studio; s.environmentIntensity = this.plain ? 1.35 : (dark ? .95 : .62) * lerp(.35, 1, dip); s.environmentRotation.set(0, 0, 0); this.renderer.toneMappingExposure = lerp(1, 1.12, R); if (!R) { key.target.position.set(40, 60, 0); return; }
    if (dark) { s.environmentRotation.setFromQuaternion(this.q.clone().multiply(F.quaternion)); }
    const see = p => p.applyMatrix4(F.matrix).sub(this.pivot).applyQuaternion(this.q).add(this.root.position), lamp = see(this.bench.turned ? V(LAMP[0], LAMP[1] - 800, LAMP[2]) : V(...LAMP)), on = see(V(0, this.bench.turned ? -900 : -120, 0));
    key.position.lerp(lamp, R); key.target.position.set(40, 60, 0).lerp(on, R); key.angle = lerp(key.angle, this.bench.turned ? .56 : .5, R); key.shadow.camera.near = lerp(150 * k, 500, R); key.shadow.camera.far = lerp(3200 * k, 3600, R); key.shadow.normalBias = lerp(.6, 1, R);
  }
  /** Подсветка в цветах темы */
  tint({ rim, warm, pane, tint, haze: h }) {
    this.rim.color.set(rim); this.warm.color.set(warm); shared.uTint.value.set(...tint); haze.value.set(...h); const old = this.studio; this.studio = studio(this.renderer, pane);
    if (this.scene.environment === old) this.scene.environment = this.studio; old.dispose(); if (this.holding.part) this.holding.dirty = true; this.invalidate();
  }
  /** Дрожание струны 1…6 */
  pluck(n, delay = 0, power = .5) { if (reduced.matches) return; (this.plucks ??= [])[n - 1] = performance.now() + delay * 1000; (this.force ??= [])[n - 1] = .7 + power * 1.4; this.invalidate(); }
  /** Точка модели -> экран. facing > 0, если поверхность с нормалью n повёрнута к зрителю */
  project(p, n) {
    const w = V(...p).sub(this.pivot).applyQuaternion(this.q).add(this.root.position), s = w.clone().project(this.camera), v = this.camera.position.clone().sub(w).normalize();
    return { x: (s.x + 1) / 2 * this.canvas.clientWidth, y: (1 - s.y) / 2 * this.canvas.clientHeight, facing: V(...n).applyQuaternion(this.q).dot(v) };
  }
  /** Нарисовать что-то постороннее в размере w × h: fn получает рендер. Экран в том же кадре рисуется заново, поэтому этого не видно */
  aside(w, h, fn) {
    const R = this.renderer, lit = R.toneMappingExposure; R.setPixelRatio(1); R.setSize(w, h, false); R.toneMappingExposure = 1;
    try { fn(R); } finally { R.toneMappingExposure = lit; this.#sharp(this.shown); R.setSize(this.canvas.clientWidth || 1, this.canvas.clientHeight || 1, false); this.holding.dirty = this.moved = true; if (this.compiled) this.draw(); }
  }
  /** Кадр w × h точек для проекта, экран при этом не меняется. view — имя ракурса или { pose, at, span }, free — место для гитары в долях кадра, lens — во сколько раз длиннее объектив: у чертежа перспективы почти нет */
  render(view, w, h, { paint, free = [.06, .06, .88, .88], lens = 1, ghost = 0, plain = false } = {}) {
    const v = typeof view === 'string' ? VIEWS[view] : { ...view, q: POSES[view.pose] }, cam = this.camera, R = this.renderer, keep = {}; if (v.span) free = [0, 0, 1, 1];
    for (const k of ['q', 'pivot', 'pan', 'zoom', 'zoomTo', 'dist', 'explode', 'ghost', 'free', 'lit', 'shown']) keep[k] = this[k];
    this.plain = plain; const fov = cam.fov, env = this.scene.environmentIntensity, hid = [...this.groups.values()].map(g => [g, g.hidden]), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; paint(g, w, h);
    try {
      this.frame = { w, h }; this.free = { x: free[0] * w, y: free[1] * h, w: free[2] * w, h: free[3] * h }; cam.fov = FOV / lens; cam.aspect = w / h;
      cam.setViewOffset(w, h, w / 2 - (this.free.x + this.free.w / 2), h / 2 - (this.free.y + this.free.h / 2), w, h); R.setPixelRatio(1); R.setSize(w, h, false);
      for (const [q] of hid) q.hidden = false; this.#visible(); for (const m of this.meshes) m.material = m.userData.look.base;
      this.explode = 0; this.ghost = ghost; this.#glass(ghost > 0); shared.uPluck.value.fill(0); const f = this.fit(v); Object.assign(this, { q: v.q.clone(), pivot: V(...v.at), pan: f.pan, dist: f.dist, zoom: 1, zoomTo: 1 });
      if (plain) { this.rim.visible = false; this.scene.environmentIntensity = 1.35; }
      this.draw(); g.drawImage(R.domElement, 0, 0);
    } finally {
      this.moved = true;
      this.frame = null; this.plain = false; this.rim.visible = true; this.scene.environmentIntensity = env; cam.fov = fov; for (const [q, hidden] of hid) q.hidden = hidden; Object.assign(this, keep); this.#visible(); this.#glass(this.ghost > 0);
      this.lit = null; this.glow(...(keep.lit || '').split(',')); const W = this.canvas.clientWidth || 1, H = this.canvas.clientHeight || 1; this.#sharp(keep.shown); R.setSize(W, H, false); cam.aspect = W / H;
      cam.setViewOffset(W, H, W / 2 - (this.free.x + this.free.w / 2), H / 2 - (this.free.y + this.free.h / 2), W, H); this.draw();
    }
    return c;
  }
  snapshot(paint) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), G = this.renderer.domElement; this.#sharp(this.dpr); this.draw(); c.width = G.width; c.height = G.height; paint(g, c.width, c.height); g.drawImage(G, 0, 0);
    return new Promise(r => c.toBlob(r, 'image/png'));
  }

  // ---------- мышь, пальцы, клавиши ----------
  /** То же для пальца: тонкую деталь на столе он берёт и тогда, когда попал рядом с ней */
  #reach(e) {
    let hit = this.pick(e); if (hit || e.pointerType === 'mouse' || this.mode !== 'shop' || this.holding.part) return hit;
    for (const r of [9, 17]) for (let i = 0; i < 6; i++) { const a = (i + r / 20) * Math.PI / 3; if (hit = this.pick({ clientX: e.clientX + r * Math.cos(a), clientY: e.clientY + r * Math.sin(a) })) return hit; }
  }
  pick(e) {
    const r = this.canvas.getBoundingClientRect(), p = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    this.ray.setFromCamera(p, this.camera); const hits = this.ray.intersectObjects((this.holding.part?.list || this.meshes).filter(m => m.visible), false);
    const hit = hits[0];
    if (!hit) return; const o = hit.object, at = this.#strings(e), n = at && Math.round(at.u), free = at && at.ray <= hit.distance + 3;      // перед струнами ничего нет
    const string = free && n > 0 && n < 7 && Math.abs(at.u - n) < .3 ? { n, x: at.x } : null;
    return { group: o.userData.group, part: o.userData.part, point: hit.point, string, strings: free ? at : null };
  }
  /** Где указатель пересекает плоскость струн: u — номер струны с долями, x — место вдоль неё. Сзади и у разобранной гитары струн нет */
  #strings(e) {
    const H = this.spot; if (!(this.laid ? this.build?.done && !this.ending : this.explode < .02) || this.groups.get('strings')?.hidden) return null;
    const c = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((e.clientX - c.left) / c.width * 2 - 1, 1 - (e.clientY - c.top) / c.height * 2), this.camera);
    const o = this.rig.worldToLocal(this.ray.ray.origin.clone()), d = this.ray.ray.direction.clone().applyQuaternion(this.q.clone().invert()), [z, k] = STRINGS; if (H) { const r = H.q.clone().invert(); o.sub(H.p).applyQuaternion(r); d.applyQuaternion(r); }
    const t = (z + k * o.x - o.z) / (d.z - k * d.x); if (d.z > -.15 || t < 0) return null;
    const x = o.x + d.x * t, y = o.y + d.y * t, half = 18.3 + 9.3 * x / 645; return x > 0 && x < 640 ? { u: 3.5 - 2.5 * y / half, x, y, ray: t, gap: half / 2.5 / this.#unit() } : null;      // gap — точек экрана между струнами
  }
  /** Бой: указатель прошёл поперёк струн от a до b за dt секунд */
  #strum(s, b, dt, late) {
    const a = s.at, px = Math.abs(b.u - a.u) * b.gap, v = px / Math.max(.004, dt); s.v = s.v ? s.v + (v - s.v) * .5 : v;
    for (let i = 1; i <= 6; i++) { const n = b.u > a.u ? i : 7 - i, side = Math.sign(b.u - n); if (Math.abs(b.u - n) < .12 || side === s.side[n]) continue;      // дрожь пальца на одной струне её не повторяет
      s.side[n] = side; const f = clamp((n - a.u) / (b.u - a.u || 1), 0, 1), now = performance.now(), at = Math.max(now + (late + f * dt) * 1000, (s.next || 0)); s.next = at + 9;      // и самый быстрый бой слышен по струнам
      this.dispatchEvent(new CustomEvent('string', { detail: { n, x: a.x + (b.x - a.x) * f, delay: (at - now) / 1000, power: clamp(.2 + .24 * Math.log2(1 + s.v / 130), .2, .95) } })); }
    s.at = b;
  }
  glow(...ids) { const s = ids.filter(Boolean).join(); if (s === this.lit) return; this.lit = s; for (const m of this.meshes) { const l = m.userData.look; m.material = ids.includes(m.userData.group.id) ? l.hot : l.base; } this.invalidate(); }
  /** Что подсвечено: под указателем, выбранное и, при сборке, следующая деталь */
  #shine() { const n = this.build && !this.ending && !this.mark.visible && this.build.next; this.glow(...new Set([this.over, this.selected, ...(n ? n.lead : [])])); }
  hover(id) { if (id !== this.over) { this.over = id; this.#shine(); this.dispatchEvent(new CustomEvent('hover', { detail: id })); } }
  select(id) { this.selected = id; this.#shine(); this.dispatchEvent(new CustomEvent('select', { detail: id })); }

  #turn(ax, ay, az) {
    if (this.holding.part) return this.holding.turn(ax, ay, az);
    // верстак вращается только вокруг вертикали и наклоняется к зрителю: стол не переворачивается
    if (this.laid && !this.leaving) { this.yaw += (ax + az) / D2R; this.tilt = clamp(this.tilt + ay / D2R, 13, 89.5); this.q.copy(this.#orbit()); return; }
    const t = (a, v) => v && this.q.premultiply(new THREE.Quaternion().setFromAxisAngle(a, v)); t(Y, ax); t(X, ay); t(Z, az); this.q.normalize(); }
  #level() { const n = Z.clone().applyQuaternion(this.q), r = this.#orbit(0, 90).invert().premultiply(this.q), x = X.clone().applyQuaternion(r); this.tilt = clamp(Math.asin(clamp(n.z, -1, 1)) / D2R, 13, 89.5); if (Math.hypot(x.x, x.y) > .05 && n.y > -.2) this.yaw = Math.atan2(x.y / Math.max(.15, n.z), x.x) / D2R; }
  #stop() { if (this.holding.part) return; if (this.tweens.has('view')) { this.tweens.get('view').done(); this.tweens.delete('view'); if (this.laid && !this.leaving) this.#level(); } this.turned = true; this.dispatchEvent(new Event('touch')); }
  #unit() { return 2 * Math.tan(this.camera.fov * D2R / 2) * this.dist / this.zoom / this.canvas.clientHeight; }      // мм в пикселе
  /** k — во сколько раз ближе, at — точка экрана от середины, которая остаётся на месте */
  #zoomBy(k, at = null) {
    this.#stop(); this.focus = at; this.zoomTo = clamp(this.zoomTo * k, this.laid ? .72 : .45, 14); this.back = k < 1 && this.zoomTo < 1.08;
    if (this.back) this.#pivotTo(this.#middle()); this.invalidate();
  }
  /** Масштаб изменился: сдвигаем так, чтобы под точкой at осталось то же место. u — прежние миллиметры в пикселе */
  #keep(at, u, from = at) { const v = this.#unit(); this.pan.x += at.x * v - from.x * u; this.pan.y -= at.y * v - from.y * u; }
  #middle() { return V(...(ROOM[this.view] || VIEWS[this.view] ? this.at(this.view).at : this.laid ? this.at('bench').at : MID)); }
  /** Новая точка вращения; картинка при этом не меняется */
  #pivotTo(p) {
    const o = p.clone().sub(this.pivot).applyQuaternion(this.q), d = this.dist / this.zoom, k = d / (d - o.z); if (!(k > .2 && k < 5)) return;
    this.pivot.copy(p); this.pan.x += o.x; this.pan.y += o.y; this.zoom *= k; this.zoomTo *= k;
  }
  /** Вблизи гитара вращается и приближается вокруг места под указателем, издалека вращается вокруг своей середины */
  #anchor(points, near = this.#unit() * this.free.h < 560) {
    if (!near) return this.#pivotTo(this.#middle());
    this.draw(); for (const e of points) { const h = this.pick(e); if (h) return this.#pivotTo(this.rig.worldToLocal(h.point.clone())); const f = this.laid && this.#floor(e); if (f) return this.#pivotTo(f); }
  }
  /** Где указатель пересекает плоскость стола на высоте up: точка модели */
  #floor(e, up = 0) {
    const r = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.camera);
    const o = this.rig.worldToLocal(this.ray.ray.origin.clone()), d = this.ray.ray.direction.clone().applyQuaternion(this.q.clone().invert()), t = (this.bench.frame.position.z + up - o.z) / d.z; if (!(t > 0) || d.z > -.02) return null;
    const p = o.addScaledVector(d, t); return Math.hypot(p.x - this.bench.frame.position.x, p.y) < 1700 ? p : null;
  }
  #from(e) { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left - this.free.x - this.free.w / 2, y: e.clientY - r.top - this.free.y - this.free.h / 2 }; }      // от середины свободного места: туда смотрит камера
  /** Точка экрана от середины того места, где держат деталь */
  #inHand(p) { const a = this.holding.free, b = this.free; return new THREE.Vector2(p.x + b.x + b.w / 2 - a.x - a.w / 2, p.y + b.y + b.h / 2 - a.y - a.h / 2); }
  /** Коротко подсветить узел */
  flash(id) { this.glow(id); clearTimeout(this.flashT); this.flashT = setTimeout(() => this.holding.part && this.glow(), 650); }
  /** Сборка: деталь летит за указателем над столом, разворачивается так, как встанет, и у своего места садится */
  #carry(g, e, moved) {
    const p = g.part, H = this.build.home(p), touch = e.pointerType !== 'mouse', w = this.build.of(p), home = p.c0.clone().applyQuaternion(H.q).add(H.p), free = p.free, top = home.z - this.bench.frame.position.z + 55;
    if (!g.fly) {
      g.fly = true; g.ready = this.build.ready(w); this.canvas.classList.add('grabbing'); p.from = 1; p.dragTo.set(0, 0, 0); free.q.copy(H.q); free.c.copy(p.c0).applyQuaternion(p.list[0].quaternion).add(p.list[0].position);
      const at = this.#floor({ clientX: g.x, clientY: g.y }, g.up); g.off = at ? free.c.clone().sub(at).setZ(0) : V(0, 0, 0); const a = p.w; this.tween('free' + keyOf(p), p.lid || (H.flip && p.list[0].name === 'Top') ? 650 : 300, t => { p.w = lerp(a, 1, t); this.moved = true; });
      if (g.ready) { this.mark.show(p, H); this.#shine(); } else this.dispatchEvent(new CustomEvent('early', { detail: w }));
    }
    const k = clamp(1 - moved / 140, 0, 1), q = { clientX: e.clientX, clientY: e.clientY - (touch ? 44 * (1 - k) : 0) }, near = (at, r) => 1 - clamp(Math.hypot(at.x - home.x, at.y - home.y) / r, 0, 1);
    let at = this.#floor(q, top); if (!at) return; const up = top + 70 * (1 - near(at, 320)); at = this.#floor(q, up) || at;      // вдали от места деталь выше, чтобы не задевать лежащее
    free.c.copy(at).addScaledVector(g.off, k); this.moved = true; if (!g.ready || moved < 30) return;
    const a = this.project(free.c.toArray(), [0, 0, 1]), b = this.project([home.x, home.y, at.z], [0, 0, 1]);
    if (Math.hypot(a.x - b.x, a.y - b.y) < (touch ? 30 : 24) || Math.hypot(free.c.x - home.x, free.c.y - home.y) < 26) { g.fly = false; g.spent = true; this.canvas.classList.remove('grabbing'); this.mark.hide(); this.tweens.delete('free' + keyOf(p)); this.build.put(p, true); this.#shine(); }
  }
  #return(p) { const a = p.w; this.tween('free' + keyOf(p), p.lid ? 800 : 420, t => { p.w = lerp(a, 0, t); this.moved = true; }); }
  #calm() { return clamp(Math.sqrt(this.#unit() * this.free.h / 850), .35, 1); }      // вблизи вращение медленнее
  #input() {
    const c = this.canvas, P = new Map(); let moved = 0, grab = null, pan = false, prev = null, tapT = 0, tapId = null, turning = false, twist = 0, strum = null;
    const center = () => ({ clientX: this.free.x + this.free.w / 2, clientY: this.free.y + this.free.h / 2 });
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('pointerdown', e => {
      c.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.held = true; this.spin.set(0, 0, 0); this.roll.set(0, 0); this.back = false; this.zoomTo = this.zoom; prev = null; turning = false; twist = 0;
      if (P.size > 1) { if (grab?.fly) cancel(); moved = 99; grab = strum = null; return; }
      if (this.holding.part) { moved = 0; grab = strum = null; pan = e.pointerType === 'mouse' && e.button === 0 && !e.shiftKey; return; }
      moved = 0; pan = e.pointerType === 'mouse' && e.button === 0 && !e.shiftKey; const hit = e.button === 0 && !e.shiftKey && this.#reach(e), held = hit && (this.build ? this.build.grip(hit.part) : hit.part);
      // начали на струнах или рядом с ними: поперёк — играем, вдоль — гитара двигается как обычно
      const s = (this.mode !== 'shop' || this.build?.done) && e.button === 0 && !e.shiftKey && (hit ? hit.strings : this.#strings(e)), edge = s && (e.pointerType === 'mouse' ? 12 : 16) / s.gap;
      strum = s && s.u > 1 - edge && s.u < 6 + edge ? { at: s, from: s, t: e.timeStamp, side: [0, 1, 2, 3, 4, 5, 6].map(n => Math.sign(s.u - n) || 1) } : null; if (strum) this.dispatchEvent(new CustomEvent('near', { detail: s.x }));
      grab = this.mode === 'shop' && this.laid && !this.leaving && !this.ending && hit && held.own !== 0 ? { g: hit.group, part: held, up: this.rig.worldToLocal(hit.point.clone()).z - this.bench.frame.position.z, x: e.clientX, y: e.clientY } : null;
    });
    c.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse' && !this.wait) { this.wait = true; requestAnimationFrame(() => { this.wait = false; if (!P.size && !this.tweens.size && !this.holding.part) this.hover(this.pick(e)?.group.id); }); } return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (P.size === 2) {
        const [a, b] = [...P.values()], n = { ...this.#from({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }), d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) };
        if (this.holding.part) {
          if (prev) { this.holding.move(n.x - prev.x, n.y - prev.y); this.holding.pinch(n.d / prev.d, this.#inHand(n)); let t = prev.a - n.a; if (Math.abs(t) > 3) t = 0; if (Math.abs(twist) < .22) twist += t; else this.holding.turn(0, 0, t); }
          prev = n; this.invalidate(); return;
        }
        if (prev) {
          this.#stop(); const u = this.#unit(); this.zoomTo = this.zoom = clamp(this.zoom * n.d / prev.d, this.laid ? .72 : .45, 14); this.#keep(n, u, prev);
          let t = prev.a - n.a; if (Math.abs(t) > 3) t = 0; if (Math.abs(twist) < .22) twist += t; else this.#turn(0, 0, t);      // лёгкий перекос пальцев при щипке гитару не закручивает
        } else this.#anchor([{ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }], true);
        prev = n; this.invalidate(); return;
      }
      if (moved < (strum ? 3 : 5)) return;
      if (strum) {
        const at = this.#strings(e); if (strum.on === undefined && at) strum.on = Math.abs(at.y - strum.from.y) > Math.abs(at.x - strum.from.x) * .8;
        if (strum.on) {
          const E = e.getCoalescedEvents?.() || [], list = E.length ? E : [e], t0 = strum.t; moved = 99; c.classList.add('strumming');
          for (const q of list) { const b = this.#strings(q); if (b) this.#strum(strum, b, clamp((q.timeStamp - strum.t) / 1000, 0, .05), clamp((strum.t - t0) / 1000, 0, .05)); strum.t = q.timeStamp; }
          return;
        }
        strum = null;
      }
      if (this.holding.part) {
        // деталь в руках слушается так же, как гитара в конфигураторе: левая кнопка двигает, нажатое колесо, правая кнопка или палец вращают
        c.classList.add('grabbing'); if (pan) this.holding.move(dx, dy); else { const k = e.pointerType === 'mouse' ? .0046 : .006, s = Math.max(8, e.timeStamp - (p.t || 0)) / 1000; this.holding.turn(dx * k, dy * k, 0); if (s < .1) this.spin.lerp(V(dx * k / s, dy * k / s, 0), .35); }
        p.t = e.timeStamp; this.invalidate(); return;
      }
      if (grab?.spent) return;
      if (grab && this.build) { this.#carry(grab, e, moved); this.invalidate(); return; }
      if (grab) {
        const p = grab.part, B = this.bench;
        if (!grab.on) {
          grab.on = true; this.select(grab.g.id); c.classList.add('grabbing'); p.drag.multiplyScalar(clamp(1 - Math.abs(this.explode - p.from) / .12, 0, 1)); p.from = this.explode; p.dragTo.copy(p.drag); this.draw();
          grab.from = p.drag.clone(); grab.at = this.#floor({ clientX: grab.x, clientY: grab.y }, grab.up); grab.lift = B.lift(this.scene, this.meshes, p); grab.c = p.list[0].userData.mid.clone().applyQuaternion(p.list[0].quaternion).add(p.list[0].position).applyMatrix4(B.frame.matrix.clone().invert());
        }
        const at = grab.at && this.#floor(e, grab.up);
        if (at) {
          // деталь едет по столу: приподнята над всем, что под ней, и за край не уходит
          const d = at.sub(grab.at), [[u0, u1], [w0, w1]] = B.range, f = d.applyQuaternion(B.frame.quaternion.clone().invert()); f.x = clamp(grab.c.x + f.x, u0, u1) - grab.c.x; f.y = clamp(grab.c.y + f.y, w0, w1) - grab.c.y;
          grab.z = grab.lift(f.x, f.y); f.z = 0; p.dragTo.copy(grab.from).add(f.applyQuaternion(B.frame.quaternion)); p.dragTo.z = grab.from.z + grab.z + 16; this.dispatchEvent(new Event('moved'));
        }
      } else {
        this.#stop(); c.classList.add('grabbing');
        if (pan) { const u = this.#unit(); this.pan.x += dx * u; this.pan.y -= dy * u; }
        else { if (!turning) { turning = true; this.#anchor(e.pointerType === 'mouse' ? [e, center()] : [center(), e]); } const k = (e.pointerType === 'mouse' ? .0042 : .005) * this.#calm(); this.#turn(dx * k, dy * k, 0); const s = Math.max(8, e.timeStamp - (p.t || 0)) / 1000; if (s < .1) this.spin.lerp(V(dx * k / s, dy * k / s, 0), .35); }
        p.t = e.timeStamp;
      }
      this.invalidate();
    });
    const cancel = () => { if (grab?.fly) { this.#return(grab.part); this.mark.hide(); this.#shine(); } grab = null; };
    const up = e => {
      const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); prev = null; c.classList.remove('grabbing', 'strumming'); const played = strum?.on; strum = null;
      if (P.size) return; this.held = false;
      if (e.timeStamp - (p.t || 0) > 60 || pan || reduced.matches) this.spin.set(0, 0, 0); this.spin.clampLength(0, 2.6);
      if (grab?.fly || grab?.spent) cancel(); else if (grab?.on) { const p = grab.part, d = p.dragTo; if (grab.at && grab.z !== undefined) d.z = grab.from.z + grab.z; if (Math.hypot(d.x, d.y) < 9) d.set(0, 0, 0); this.dispatchEvent(new Event('moved')); }      // почти на месте — встаёт на место
      else if (this.holding.part) {
        if (moved < 5 && e.type === 'pointerup') { this.spin.set(0, 0, 0); const hit = this.pick(e); if (!hit) this.dispatchEvent(new Event('away')); else if (hit.group.id !== this.holding.gid) { this.holding.gid = hit.group.id; this.flash(hit.group.id); this.dispatchEvent(new Event('hand')); } }
      }
      else if (!played && moved < 5 && e.type === 'pointerup') {
        const at = this.#reach(e), id = at?.group.id || null, twice = this.mode === 'config' && id && id === tapId && e.timeStamp - tapT < 350; tapId = id; tapT = e.timeStamp; this.tapped = at?.part;
        if (at?.string && (this.mode === 'config' || this.build?.done)) this.dispatchEvent(new CustomEvent('string', { detail: at.string })); else
        this.dispatchEvent(new CustomEvent(twice ? 'twice' : 'tap', { detail: id }));
      }
      grab = null; this.invalidate();
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => P.size || this.hover(undefined));
    // Прокрутка приближает, левая кнопка двигает, нажатое колесо и правая кнопка вращают. На трекпаде вращает прокрутка с Cmd
    c.addEventListener('wheel', e => {
      e.preventDefault(); const d = v => clamp(v * (e.deltaMode ? 16 : 1), -80, 80), fresh = e.timeStamp - wheelT > 300; wheelT = e.timeStamp;
      if (this.holding.part) { if (e.metaKey) { this.roll.x -= d(e.deltaX) * .004; this.roll.y -= d(e.deltaY) * .004; this.invalidate(); } else this.holding.zoomBy(Math.exp(-d(e.deltaY) * (e.ctrlKey ? .01 : .0018)), this.#inHand(this.#from(e))); return; }
      if (!e.metaKey) { if (fresh && e.deltaY < 0) this.#anchor([e], true); return this.#zoomBy(Math.exp(-d(e.deltaY) * (e.ctrlKey ? .01 : .0014)), this.#from(e)); }
      if (fresh) this.#anchor([e, center()]); const k = .0028 * this.#calm(); this.#stop(); this.spin.set(0, 0, 0); this.roll.x -= d(e.deltaX) * k; this.roll.y -= d(e.deltaY) * k; this.invalidate();
    }, { passive: false });
    c.addEventListener('mousedown', e => e.button === 1 && e.preventDefault());      // иначе Windows включает автопрокрутку
    let gs = 1, wheelT = -1e9;      // щипок на трекпаде в Safari
    c.addEventListener('gesturestart', e => { e.preventDefault(); gs = 1; if (!P.size && !this.holding.part) this.#anchor([e], true); });
    c.addEventListener('gesturechange', e => { e.preventDefault(); if (P.size) return; if (this.holding.part) this.holding.pinch(e.scale / gs, this.#inHand(this.#from(e))), this.invalidate(); else this.#zoomBy(e.scale / gs, this.#from(e)); gs = e.scale; });
    c.addEventListener('keydown', e => {
      const a = .1, m = { ArrowLeft: [-a, 0], ArrowRight: [a, 0], ArrowUp: [0, -a], ArrowDown: [0, a] }[e.key];
      if (m) { this.#stop(); this.#turn(m[0], m[1], 0); this.invalidate(); } else if ((this.mode !== 'shop' || this.build?.done) && !e.metaKey && !e.ctrlKey && e.key >= '1' && e.key <= '6') { if (!e.repeat) this.dispatchEvent(new CustomEvent('string', { detail: { n: +e.key, x: 560 } })); } else if ('+=-'.includes(e.key)) { const k = e.key === '-' ? 1 / 1.2 : 1.2; if (this.holding.part) this.holding.zoomBy(k, null); else this.#zoomBy(k); } else return; e.preventDefault();
    });
  }
}
