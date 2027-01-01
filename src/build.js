// Сборка своими руками: порядок работы, что уже стоит, что можно ставить сейчас.
import * as THREE from 'three';

// lead — узлы, за которые берутся; along — мелочь, которая встаёт следом сама; need — что должно уже стоять
export const WORK = [
  { id: 'back', lead: ['back'], need: [] },
  { id: 'backbraces', lead: ['backbraces'], need: ['back'] },
  { id: 'label', lead: ['label'], need: ['backbraces'] },
  { id: 'sides', lead: ['sides'], need: ['back'] },
  { id: 'blocks', lead: ['blocks'], need: ['sides'] },
  { id: 'liningback', lead: ['liningback'], need: ['blocks'] },
  { id: 'liningtop', lead: ['liningtop'], need: ['blocks'] },
  { id: 'topbraces', lead: ['topbraces'], need: ['liningback', 'liningtop', 'label'] },
  { id: 'plate', lead: ['plate'], need: ['topbraces'] },
  { id: 'top', lead: ['top'], need: ['plate'] },
  { id: 'purf', name: 'Пёрфлинг', lead: ['purftop', 'purfback'], need: ['top'] },
  { id: 'bind', name: 'Кант', lead: ['bindtop', 'bindback'], need: ['purf'] },
  { id: 'graft', lead: ['graft'], need: ['bind'] },
  { id: 'rosette', lead: ['rosette'], need: ['top'] },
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
  { id: 'bridge', lead: ['bridge'], need: ['top'] },
  { id: 'saddle', lead: ['saddle'], need: ['bridge'] },
  { id: 'buttons', name: 'Кнопки ремня', lead: ['endpin', 'strap'], need: ['graft', 'neck'] },
  { id: 'strings', lead: ['strings'], need: ['frets', 'nut', 'tuners', 'saddle'] },
  { id: 'pins', lead: ['pins'], need: ['strings'] },
];
const METAL = /^(Fret|Tuner|String|Wrap|Bolt|Insert|Truss|Logo)/, FALL = 300, WAY = 1150;

export class Build {
  constructor(stage) { this.s = stage; this.steps = WORK.map(w => Object.assign(Object.create(w), { done: false }));      // названия шагов остаются в общем списке: там их переводят
    this.bind(); }
  /** Разобрать сборки по шагам. Вызывается и после смены раскладки: стоявшее остаётся стоять */
  bind() { if (!this.s.parts) return; for (const w of this.steps) { const has = ids => this.s.parts.filter(p => ids?.includes(p.list[0].userData.group.id) && p.list.some(m => m.visible)); w.parts = [...has(w.lead), ...has(w.along)]; w.skip = !w.parts.length; } }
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
    const rest = w.parts.filter(p => p !== part && p.own > 0), gap = Math.min(110, 1300 / (rest.length || 1)), jobs = [];
    if (near) { part.own = 0; const a = part.w; jobs.push(s.tween('own' + part.list[0].name, FALL, t => { part.w = a * (1 - t); s.moved = true; }, t => t * t).then(() => this.#seat(part, .8))); }
    else jobs.push(this.#fly(part, 0));
    rest.forEach((p, i) => jobs.push(this.#fly(p, (near ? FALL : WAY * .55) + i * gap)));
    s.dispatchEvent(new Event('build')); Promise.all(jobs).then(() => { this.flying--; if (s.build === this) { s.dispatchEvent(new Event('build')); if (this.done) s.dispatchEvent(new Event('built')); } }); return true;
  }
  #fly(p, wait) { const all = wait + WAY, a = p.own; return this.s.tween('own' + p.list[0].name, all, t => { p.own = a * (1 - clamp((t * all - wait) / WAY, 0, 1)); this.s.moved = true; }, t => t).then(() => this.#seat(p, .45)); }
  #seat(p, power) { if (this.s.build !== this) return; p.own = 0; const n = p.list[0].name; this.s.dispatchEvent(new CustomEvent('seat', { detail: { metal: METAL.test(n), size: Math.max(...p.half.map(v => v.length())) * 2, power } })); }
}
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
