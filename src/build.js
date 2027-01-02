// Сборка своими руками: порядок работы, что уже стоит, что можно ставить сейчас.
import * as THREE from 'three';

// lead — узлы, за которые берутся; along — мелочь, которая встаёт следом сама; need — что должно уже стоять; gap — через сколько мс встаёт следующая такая же деталь
export const WORK = [
  { id: 'back', lead: ['back'], need: [] },
  { id: 'backbraces', lead: ['backbraces'], need: ['back'], gap: 260 },
  { id: 'label', lead: ['label'], need: ['backbraces'] },
  { id: 'sides', lead: ['sides'], need: ['back'] },
  { id: 'blocks', lead: ['blocks'], need: ['sides'] },
  { id: 'liningback', lead: ['liningback'], need: ['blocks'] },
  { id: 'liningtop', lead: ['liningtop'], need: ['blocks'] },
  // верхняя дека собирается отдельно, на верстаке рядом с корпусом, изнанкой вверх, и закрывает корпус уже готовой
  { id: 'top', lead: ['top'], need: [] },
  { id: 'topbraces', lead: ['topbraces'], need: ['top'], gap: 230 },
  { id: 'plate', lead: ['plate'], need: ['topbraces'] },
  { id: 'lid', name: 'Дека на обечайки', lead: ['top', 'topbraces', 'plate'], need: ['plate', 'liningback', 'liningtop', 'label'] },
  { id: 'purf', name: 'Пёрфлинг', lead: ['purftop', 'purfback'], need: ['lid'] },
  { id: 'bind', name: 'Кант', lead: ['bindtop', 'bindback'], need: ['purf'] },
  { id: 'graft', lead: ['graft'], need: ['bind'] },
  { id: 'rosette', lead: ['rosette'], need: ['lid'] },
  { id: 'guard', lead: ['guard'], need: ['rosette'] },
  { id: 'neck', lead: ['neck'], along: ['shims', 'inserts', 'bolts', 'heelcap'], need: ['bind'] },
  { id: 'truss', lead: ['truss'], need: ['neck'] },
  { id: 'carbon', lead: ['carbon'], need: ['neck'] },
  { id: 'board', lead: ['board'], need: ['truss', 'carbon'] },
  { id: 'dots', lead: ['dots'], along: ['sidedots'], need: ['board'] },
  { id: 'frets', lead: ['frets'], need: ['board'] },
  { id: 'overlay', lead: ['overlay'], along: ['logo'], need: ['neck'] },
  { id: 'nut', lead: ['nut'], need: ['board', 'overlay'] },
  { id: 'tuners', lead: ['tuners'], need: ['overlay'] },
  { id: 'bridge', lead: ['bridge'], need: ['lid'] },
  { id: 'saddle', lead: ['saddle'], need: ['bridge'] },
  { id: 'buttons', name: 'Кнопки ремня', lead: ['endpin', 'strap'], need: ['graft', 'neck'] },
  { id: 'strings', lead: ['strings'], need: ['frets', 'nut', 'tuners', 'saddle'] },
  { id: 'pins', lead: ['pins'], need: ['strings'] },
];
const METAL = /^(Fret|Tuner|String|Wrap|Bolt|Insert|Truss|Logo)/, FALL = 300, WAY = 1150, LID = 2300;
// Дека в сборе лежит слева от корпуса, там, где потом будет гриф: она раскрыта, как крышка книги, вокруг линии x = HINGE. RISE — насколько её поднимают, когда закрывают корпус, мм
const HINGE = 350, RISE = 370, Y = new THREE.Vector3(0, 1, 0), smooth = t => t * t * (3 - 2 * t);

export class Build {
  constructor(stage) { this.s = stage; this.steps = WORK.map(w => Object.assign(Object.create(w), { done: false }));      // названия шагов остаются в общем списке: там их переводят
    this.bind(); }
  /** Разобрать сборки по шагам. Вызывается и после смены раскладки: стоявшее остаётся стоять */
  bind() { if (!this.s.parts) return; for (const w of this.steps) { const has = ids => this.s.parts.filter(p => ids?.includes(p.list[0].userData.group.id) && p.list.some(m => m.visible)); w.parts = w.id === 'lid' ? this.#lid(has(w.lead), w.done) : [...has(w.lead), ...has(w.along)]; w.skip = !w.parts.length; } }
  /** Дека вместе с пружинами и накладкой под бриджем: её берут и кладут как одну деталь */
  #lid(parts, done) {
    const top = parts.find(p => p.list[0].userData.group.id === 'top'), old = this.lid; if (!top) { this.lid = null; return []; } parts = [top, ...parts.filter(p => p !== top)];
    const list = parts.flatMap(p => p.list), b = list.reduce((a, m) => a.union(m.geometry.boundingBox), new THREE.Box3()), s = b.getSize(new THREE.Vector3()), v = (x, y, z) => new THREE.Vector3(x, y, z);
    this.lid = Object.assign(old || { lid: true, key: 'Lid', own: done ? 0 : 1, w: 0, t: 0, free: { q: new THREE.Quaternion(), c: v() }, drag: v(), dragTo: v() }, { list, parts: new Set(parts), q: top.q, c0: b.getCenter(v()), half: [0, 1, 2, 3, 4, 5, 6, 7].map(k => v(k & 1 ? .5 : -.5, k & 2 ? .5 : -.5, k & 4 ? .5 : -.5).multiply(s)) });      // запись та же самая: её может двигать начатый ход
    return [this.lid];
  }
  /** Место детали: на гитаре или, пока корпус не закрыт, на деке, которая лежит рядом. -> { q, p } */
  home(part) {
    const H = this.s.spot, L = this.lid; if (!H || !L?.parts.has(part)) return H;
    const k = smooth(1 - L.own), turn = Math.PI * (k - 1) * (1 - L.w), F = new THREE.Quaternion().setFromAxisAngle(Y, turn), z = this.s.bench.frame.position.z, c = new THREE.Vector3(HINGE * 2 - L.c0.x, L.c0.y, z - L.c0.z).lerp(L.c0, k); c.z += RISE * Math.sin(Math.PI * k);
    c.applyQuaternion(H.q).add(H.p); if (L.w > 0) { c.lerp(L.free.c, L.w); if (k < .5) c.z += 130 * Math.sin(Math.PI * L.w); }      // в руке переворачивается, не задевая стол
    const q = H.q.clone().multiply(F); return { q, p: c.sub(L.c0.clone().applyQuaternion(q)), away: Math.max(1 - k, L.w), flip: k < .5 };
  }
  /** За что берутся: собранная дека поднимается вся целиком */
  grip(part) { const L = this.lid; return L && part.own === 0 && L.own > 0 && L.parts.has(part) ? L : part; }
  #after(w, id) { return w.need.some(n => n === id || this.#after(this.steps.find(x => x.id === n), id)); }
  get list() { return this.steps.filter(w => !w.skip); }
  of(part) { return this.steps.find(w => w.parts.includes(part)); }
  #ok(id) { const w = this.steps.find(w => w.id === id); return w.done || w.skip; }
  ready(w) { return !!w && !w.done && w.need.every(id => this.#ok(id)); }
  /** Чего не хватает, чтобы поставить w: ближайшие шаги, которые уже можно сделать */
  missing(w) { const out = new Set(), walk = q => { for (const id of q.need) if (!this.#ok(id)) { const n = this.steps.find(x => x.id === id); if (this.ready(n)) out.add(n); else walk(n); } }; walk(w); return [...out]; }
  get next() { return this.steps.find(w => !w.skip && this.ready(w)); }
  get complete() { return this.list.every(w => w.done); }
  get done() { return this.complete && !this.flying; }
  /** Первая деталь шага, которая ещё на столе */
  first(w) { return w.parts.find(p => p.own > 0); }
  /** Поставить деталь; остальные такие же и вся мелочь этого шага встают следом сами. near — деталь уже над своим местом */
  put(part, near) {
    const w = this.of(part), s = this.s; if (!this.ready(w)) return false; w.done = true; this.flying = (this.flying || 0) + 1;
    const now = performance.now(), L = this.lid, left = p => Math.max(0, (p.until || 0) - now), hold = part === L ? Math.max(0, ...[...L.parts].map(left)) : L && this.#after(w, 'lid') ? Math.max(0, left(L) - WAY * .5) : 0;      // деку закрывают, когда на ней всё стоит, а следующие детали ждут её
    const rest = w.parts.filter(p => p !== part && p.own > 0), gap = w.gap || Math.min(110, 2400 / (rest.length || 1)), jobs = [];
    if (near) { part.own = 0; const a = part.w; jobs.push(s.tween('own' + keyOf(part), FALL, t => { part.w = a * (1 - t); s.moved = true; }, t => t * t).then(() => this.#seat(part, .8))); }
    else jobs.push(this.#fly(part, hold));
    rest.forEach((p, i) => jobs.push(this.#fly(p, hold + (near ? FALL : WAY * .55) + i * gap)));
    s.dispatchEvent(new Event('build')); Promise.all(jobs).then(() => { this.flying--; if (s.build === this) { s.dispatchEvent(new Event('build')); if (this.done) s.dispatchEvent(new Event('built')); } }); return true;
  }
  #fly(p, wait) { const way = p.lid ? LID : WAY, all = wait + way, a = p.own; p.until = performance.now() + all; return this.s.tween('own' + keyOf(p), all, t => { p.own = a * (1 - clamp((t * all - wait) / way, 0, 1)); this.s.moved = true; }, t => t).then(() => this.#seat(p, .45)); }
  #seat(p, power) { if (this.s.build !== this) return; p.own = 0; const n = p.list[0].name; this.s.dispatchEvent(new CustomEvent('seat', { detail: { metal: METAL.test(n), size: Math.max(...p.half.map(v => v.length())) * 2, power } })); }
}
/** Имя движения: у деки в сборе оно своё, чтобы не сбить движение самой деки */
export const keyOf = p => p.key || p.list[0].name;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Светящееся место детали на гитаре */
export class Mark extends THREE.Group {
  constructor() {
    super(); this.visible = false; this.u = { uT: { value: 0 }, uOn: { value: 1 } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec3 n,e;uniform float uT,uOn;void main(){float r=1.-abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(vec3(1.,.72,.34)*(.16+.75*r*r)*(.72+.28*sin(uT*5.)),uOn);}' });
  }
  show(part, H) { this.clear(); for (const m of part.list) { const g = new THREE.Mesh(m.geometry, this.mat); g.renderOrder = 1e6; g.frustumCulled = false; this.add(g); } this.quaternion.copy(H.q); this.position.copy(H.p); this.visible = true; }
  hide() { this.visible = false; this.clear(); }
}
