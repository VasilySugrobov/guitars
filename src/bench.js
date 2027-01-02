// Мастерская: верстак, на котором разложены детали, и тёмный фон за ним.
// Кадр верстака: u вправо, w от зрителя, z вверх, ноль в середине столешницы. Единицы — миллиметры.
import * as THREE from 'three';
import { baseName } from './catalog.js';
import { Workshop, BACK, BENCH } from './shop3d.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const num = n => +(n.match(/\d+/)?.[0] || 1), row = (u, w, du, dw = 0, cols = 99) => i => [u + du * (i % cols), w + dw * Math.floor(i / cols)];

export const TOP = { w: 3400, d: 3000, near: { wide: -340, tall: -260 }, mid: V(345, 0, 0) };      // столешница; mid — точка модели над нулём раскладки, near — насколько столешница сдвинута к зрителю
// Места на верстаке: широкий экран и телефон, где верстак стоит к зрителю торцом
const ZONES = {
  wide: { topb: [-820, 192], liningt: [-820, 192], bindt: [-820, 182], purft: [-820, 170], top: [-410, 192], sides: [0, 192], back: [410, 192], backb: [820, 192], liningb: [820, 192], bindb: [820, 182], purfb: [820, 170], long: [-500, -214], wires: [-500, -214], front: [200, -226], metal: [650, -236] },
  // третье число — на какой высоте, четвёртое — на чём лежит: пружины и контробечайки на своих деках, как в гитаре, сами деки изнанкой вверх
  tall: { topb: [-423, -625, 0, 'Top'], liningt: [-423, -625, 3, 'Top'], bindt: [-423, -625], purft: [-423, -625], top: [-423, -625, 0, 'Top'], sides: [0, -625], back: [423, -625, 0, 'Back'], backb: [423, -625, 0, 'Back'], liningb: [423, -625, 3, 'Back'], bindb: [423, -625], purfb: [423, -625], long: [-310, -1036], wires: [-24, -170], front: [342, -1040], metal: [342, -1040] },
};
// На телефоне мелочь лежит теснее: место от середины
const CLOSE = [[/^Bridge$/, [-212, 118]], [/^BridgePlate/, [-28, 118]], [/^HeadOverlay/, [165, 110]], [/^Ros(Ring|Wh|Bl)/, [-230, 12]], [/^Pin/, row(-141, 46, 17)], [/^SaddleBone/, [-98, 6]], [/^Nut/, [-98, -20]], [/^Pickguard/, [12, 8]], [/^Tuner.*Bushing/, row(118, -56, 22, -20, 3)], [/^Tuner/, row(110, 44, 66, -58, 3)], [/^Insert/, row(206, -56, 18, -18, 2)], [/^Label/, [-245, -108]], [/^HeelCap/, [-165, -110]], [/^End(Graft|Lines)/, [-74, -112]], [/^Shim/, row(28, -112, 74)], [/^Bolt/, row(200, -104, 0, -15, 1)], [/^End(Pin|Screw)/, [262, -84]], [/^Strap/, [262, -116]], [/^Logo/, [272, 104]]];
// Где на верстаке собирают гитару своими руками: середина собранной гитары. Она лежит вдоль переднего края, грифом влево
const PAD = 5.2;      // толщина коврика: гитара лежит на нём
const SPOT = { wide: [0, -590], tall: [0, -1400] }, MIDDLE = V(365, 0, 0);
// Порядок строк — порядок, в котором гитару разбирают: [шаблон имени, место, от середины места, поворот: x, y, затем в плоскости стола, на какой высоте лежит, по каким частям делится, свой поворот части, одним рисунком: части лежат так же, как стоят в гитаре]
const LAY = [
  [/^(String|Wrap)/, 'wires', i => [24, -148 - i * 8], [90, 0, 0], 0, n => 's' + num(n)],
  [/^Pin/, 'front', row(-42, 52, 17), [0, 90, 90], 0, n => 'p' + num(n)],
  [/^SaddleBone/, 'front', [0, 12], [0, 90, 90]],
  [/^Pickguard/, 'front', [118, 8], [0, 0, 70]],
  [/^Logo/, 'metal', [-98, 38], [0, 15, 0]],
  [/^Tuner.*Bushing/, 'metal', row(33, 4, 66, -24, 3), [0, 15, 0], 0, n => n.slice(0, 7)],
  [/^Tuner/, 'metal', row(33, 128, 66, -62, 3), [0, 15, 90], 0, n => n.slice(0, 7)],
  [/^HeadOverlay/, 'metal', [-98, 108], [0, 15, 0]],
  [/^Nut/, 'front', [0, -14], [0, 0, 90]],
  [/^Bridge$/, 'front', [-95, 122], [0, 0, 90]],
  [/^Ros(Ring|Wh|Bl)/, 'front', [-115, 8], [0, 0, 0]],
  [/^Strap/, 'metal', [118, -118], [0, 0, 60]],
  [/^Fret/, 'long', i => [-285 + i * 21.5, -62], [0, 0, 0], 0, n => n],
  [/^Dot/, 'long', row(205, -4, 13, -15, 6), [0, 0, 0], 0, n => n],
  [/^SideDot/, 'long', row(205, -44, 11), [0, 0, 0], 0, n => n],
  [/^Fingerboard/, 'long', [-70, 2], [0, 0, 0]],
  [/^Carbon/, 'long', i => [-82, -99 - i * 26], [0, 0, 0], 0, n => n],
  [/^Truss/, 'long', [-82, -112], [0, 0, 0]],
  [/^Insert/, 'metal', row(38, -62, 18, -18, 2), [0, 0, 0], 0, n => n],
  [/^Neck$/, 'long', [0, 92], [90, 0, 0]],
  [/^HeelCap/, 'front', [-5, -112], [0, 0, 90]],
  [/^Shim/, 'metal', row(-136, -22, 76), [0, 0, 0], 0, n => n, n => /Heel/.test(n) ? [0, 90, 0] : null],
  [/^Bolt/, 'metal', row(-100, -92, 0, -16, 1), [0, 0, 0], 0, n => n, n => /Tongue/.test(n) ? [0, 90, 0] : null],
  [/^BindTop/, 'bindt', [0, 0], [0, 0, 90]],
  [/^PurfTop/, 'purft', [0, 0], [0, 0, 90]],
  [/^Top$/, 'top', [0, 0], [0, 0, 90]],
  [/^BridgePlate/, 'front', [95, 122], [0, 0, 90]],
  [/^(UTB|XBrace|ToneBar|Finger\d|Rosette|Pad)/, 'topb', [0, 0], [180, 0, 90], 0, n => n, null, true],
  [/^LiningTop/, 'liningt', [0, 0], [0, 0, 90]],
  [/^End(Pin|Screw)/, 'metal', [48, -118], [0, 0, 20]],
  [/^End(Graft|Lines)/, 'front', [112, -112], [0, 90, 0]],
  [/^NeckBlock/, 'sides', [-58, 30], [0, 0, 90], 0, n => n],
  [/^TailBlock/, 'sides', [62, 10], [0, 90, 20], 0, n => n],
  [/^Side(s$|Brace)/, 'sides', [0, 0], [0, 0, 90]],
  [/^LiningBack/, 'liningb', [0, 0], [0, 0, 90]],
  [/^Label/, 'front', [-115, -112], [0, 0, 90]],
  [/^Back(Brace|Strip$)/, 'backb', [0, 0], [0, 0, 90], 0, n => n, null, true],
  [/^BindBack/, 'bindb', [0, 0], [0, 0, 90]],
  [/^PurfBack/, 'purfb', [0, 0], [0, 0, 90]],
  [/^Back/, 'back', [0, 0], [180, 0, 90]],
  [/./, 'metal', [118, -60], [0, 0, 0]],
];
const SPAN = .32;      // какую часть всего хода занимает путь одной детали
// Лады, точки и пружины встают по одной, начиная с первой: им в общем ходе отведено больше времени (WAIT — во сколько раз), а путь каждой короче.
// Лады снимают сразу за струнами, не дожидаясь колков и порожка: EARLY — когда уходит последний
const TURNS = /^(Fret|Dot|SideDot|UTB|XBrace|ToneBar|Finger\d|Rosette|Pad|Back(Brace|Strip$))/, LONG = [['^Fret', 4], ['^Dot', 6], ['^SideDot', 5], ['^(UTB', 20], ['^Back(Brace', 9]], WAIT = LAY.map(([re]) => LONG.find(([s]) => re.source.startsWith(s))?.[1] || 1), SHORT = .1, EARLY = .03;
const START = WAIT.map((_, i) => WAIT.slice(0, i).reduce((a, b) => a + b, 0)), ALL = START[LAY.length - 2], byNumber = new Intl.Collator('en', { numeric: true }).compare;
// В каком порядке мастер клеит пружины: крест, поперечная, косые, боковые, у розетки; на задней деке сначала полоса по стыку
const GLUE = ['XBrace', 'UTB', 'ToneBar', 'Finger', 'Rosette', 'Pad', 'BackStrip', 'BackBrace'], turnOf = (a, b) => GLUE.findIndex(s => a.startsWith(s)) - GLUE.findIndex(s => b.startsWith(s)) || byNumber(a, b);

/** Разложить детали: сборка = { list, c0 и c1 — середина в гитаре и на столе, q — поворот, pts — углы на столе, late — когда трогается } */
export function plan(meshes, form, frame) {
  const sets = new Map(); frame.updateMatrix();
  for (const m of meshes) { const n = baseName(m.name), i = LAY.findIndex(r => r[0].test(n)), k = i + (LAY[i][5]?.(n) || ''); if (!sets.has(k)) sets.set(k, { i, n, list: [] }); sets.get(k).list.push(m); }
  const seen = [], v = V(), back = frame.quaternion.clone().invert(), turn = form === 'tall' ? -90 : 180;
  const count = i => [...sets.values()].filter(s => s.i === i).length;
  /** Когда деталь трогается при разборке, 0…1. Собирают в обратном порядке, поэтому первый лад уходит последним */
  const late = (i, j, n) => {
    if (!TURNS.test(n)) return clamp(START[i] / ALL + Math.min(j, 20) * .002, 0, 1) * (1 - SPAN);
    const end = (START[i] + WAIT[i]) / ALL * (1 - SPAN), from = n.startsWith('Fret') ? EARLY : START[i] / ALL * (1 - SPAN); return end - (end - from) * (j + 1) / count(i);
  };
  const boxOf = (list, see) => { const b = new THREE.Box3(); for (const m of list) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyQuaternion(see)); } return b; }, whole = new Map();
  return [...sets.values()].sort((a, b) => a.i - b.i || (TURNS.test(a.n) ? turnOf(a.n, b.n) : 0)).map(({ i, n, list }) => {
    const [, zone, at, r0, h = 0, , own, drawn] = LAY[i], [zu, zw, zh = 0, on] = ZONES[form][zone], rot = own?.(n) || r0, j = seen[i] = (seen[i] ?? -1) + 1, spotAt = form === 'tall' && CLOSE.find(([re]) => re.test(n))?.[1] || at, [u, w] = typeof spotAt === 'function' ? spotAt(j) : spotAt, over = on && (n === on || /^Back$|^Top$/.test(n)) ? 180 : 0;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rot[0] + over) * D2R, rot[1] * D2R, (rot[2] + turn) * D2R, 'ZYX')), see = back.clone().multiply(q), b = boxOf(list, see);
    const s = b.getSize(V()), c0 = b.getCenter(V()).applyQuaternion(see.clone().invert()), c = V(zu + u, zw + w, h + zh + s.z / 2), pts = [];
    if (drawn) { if (!whole.has(i)) whole.set(i, boxOf([...sets.values()].filter(x => x.i === i).flatMap(x => x.list), see)); const W = whole.get(i), A = on ? boxOf(meshes.filter(x => baseName(x.name) === on), see) : W, m = A.getCenter(V()), o = b.getCenter(V()); c.set(zu + u + o.x - m.x, zw + w + o.y - m.y, h + o.z - A.min.z); }
    for (let k = 0; k < 8; k++) pts.push(V(c.x + (k & 1 ? .5 : -.5) * s.x, c.y + (k & 2 ? .5 : -.5) * s.y, c.z + (k & 4 ? .5 : -.5) * s.z).applyMatrix4(frame.matrix));
    const turnBack = q.clone().invert().multiply(frame.quaternion), half = [0, 1, 2, 3, 4, 5, 6, 7].map(k => V(k & 1 ? .5 : -.5, k & 2 ? .5 : -.5, k & 4 ? .5 : -.5).multiply(s).applyQuaternion(turnBack));      // углы детали от её середины, в осях модели
    const face = over ? q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI)) : q;      // деки на телефоне лежат изнанкой вверх, а в руки их берут лицом
    const a = { list, zone, q, face, c0, half, c1: c.applyMatrix4(frame.matrix), pts, w: 0, free: { q: new THREE.Quaternion(), c: V(0, 0, 0) }, late: late(i, j, n), span: TURNS.test(n) ? SHORT : SPAN, drag: V(0, 0, 0), dragTo: V(0, 0, 0), from: 0 };
    for (const m of list) m.userData.part = a; return a;
  });
}
const UP = V(0, 0, 1), N = V(), M = V(), over = (a, b) => N.copy(UP).applyQuaternion(a).dot(M.copy(UP).applyQuaternion(b)) < -.5;      // деталь переворачивается лицом вниз
const I = new THREE.Quaternion(), R = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), C = V(), C0 = V(), T = V();
/** Место сборки на переднем крае. k: 0 — гитара там, где обычно, 1 — на месте сборки. -> поворот q и сдвиг p гитары */
export function spot(form, frame, k) {
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), frame.rotation.z * k), to = V(...SPOT[form], 0).applyMatrix4(frame.matrix).setZ(PAD);
  return { k, q, p: MIDDLE.clone().lerp(to, k).sub(MIDDLE.clone().applyQuaternion(q)) };
}
/** Ход E, при котором сборка a прошла долю t своего пути, и наоборот */
export const share = (a, E) => clamp((E - a.late) / a.span, 0, 1);
/** Поставить сборку туда, где она находится при ходе E: сначала вверх, потом вбок с поворотом, потом вниз на стол.
 *  При сборке руками ход у каждой детали свой (own), гитара стоит на месте H, а взятая деталь летит за указателем (free, w) */
export function put(a, E, H) {
  const t = a.own ?? share(a, E), s = smooth((t - .14) / .72), reach = H?.flip ? Math.max(...a.half.map(v => v.length())) * .8 : 0; a.t = Math.max(t, a.w, H?.away || 0);
  C0.copy(a.c0); Q0.copy(I); if (H) { Q0.copy(H.q); C0.applyQuaternion(H.q).add(H.p); }
  const z0 = C0.z, lift = 190 + (reach && over(Q0, a.q) ? reach : 0);
  R.slerpQuaternions(Q0, a.q, s); C.lerpVectors(C0, a.c1, s); C.z = z0 + (a.c1.z - z0) * smooth((t - .4) / .6) + lift * smooth(t / .4) * (1 - smooth((t - .52) / .48));
  C.addScaledVector(a.drag, a.own !== undefined ? s : clamp(1 - Math.abs(E - a.from) / .12, 0, 1)); if (a.w > 0) { const up = reach && over(R, a.free.q) ? reach * Math.sin(Math.PI * a.w) : 0; R.slerp(a.free.q, a.w); C.lerp(a.free.c, a.w); C.z += up; } T.copy(a.c0).applyQuaternion(R); C.sub(T);      // сдвинутая деталь при сборке и разборке возвращается на свой путь
  for (const m of a.list) { m.quaternion.copy(R); m.position.copy(C); }
}

/** Свет мастерской, который отражается в лаке и металле: лампа над столом, окно слева, темнота вокруг. Оси кадра верстака */
function roomLight(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(.05, .047, .043);
  const panel = (c, k, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.up.set(0, 0, 1); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  panel('#ffe3bd', 4, 4.2, 2.2, [1.5, 3.2, 8.5]); panel('#e9f0ff', 3.4, 4.5, 5, [-9, 1, 4.5]); panel('#ffdcb0', 1.5, 9, 6, [3, -8, 7]); panel('#8a7a68', .3, 16, 5, [0, 9.5, 2]); panel('#4a3628', .4, 18, 18, [0, 0, -5]);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .04).texture; g.dispose(); return t;
}

const GRID = [512, 452];
/** Цвет свечения за верстаком, его задаёт тема */
export const haze = { value: new THREE.Vector3(36, 31, 26) };
/** Цвет фона в точке экрана p, 0…1. Второе число — место для мелкой ряби, которая не даёт плавному переходу идти ступенями */
export const GLOW = `uniform vec3 uHaze;vec3 glow(vec2 p,vec2 n){float r=fract(sin(dot(n,vec2(12.9898,78.233)))*43758.5453);return (mix(uHaze,vec3(2.),smoothstep(0.,.72,distance(p,vec2(.5))))+r-.5)/255.;}
`;
export class Bench {
  constructor(renderer) {
    this.renderer = renderer; const F = this.frame = new THREE.Group(); F.visible = false; this.uniforms = { uHaze: haze, uRoom: { value: 0 }, uShade: { value: null }, uView: { value: new THREE.Vector2(1, 1) } };
    this.ready = fetch('assets/model/shapes.json').then(r => r.json()).then(d => { this.mid = { value: new THREE.Vector2(0, TOP.near.wide) }; this.shop = new Workshop({ shade: this.uniforms.uShade, mid: this.mid, turn: this.turn = { value: 0 }, size: new THREE.Vector2(TOP.w, TOP.d), outline: d.outlines.om }); this.shop.position.y = -TOP.near.wide; this.top.add(this.shop); return this.shop.loaded; }).then(() => { this.env = roomLight(renderer); });
    this.top = new THREE.Group(); F.add(this.top);
    // взгляд сверху: по нему считается, на что ложится деталь и где под ней тень
    const cam = this.cam = new THREE.OrthographicCamera(-TOP.w / 2, TOP.w / 2, TOP.d / 2, -TOP.d / 2, 1, 1100); cam.position.z = 1000; cam.layers.set(2); F.add(cam);
    const rt = o => new THREE.WebGLRenderTarget(...GRID, o); this.map = rt({ minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.soft = rt({ minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }); this.uniforms.uShade.value = this.soft.texture;
    const pass = (low, out) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, vertexShader: `varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);h=1000.+p.z;gl_Position=projectionMatrix*p;${low ? 'gl_Position.z=-gl_Position.z;' : ''}}`, fragmentShader: `varying float h;void main(){${out}}` });
    const pack = 'float v=clamp((h+20.)/400.,0.,.9999)*255.;gl_FragColor=vec4(floor(v)/255.,fract(v),0.,1.);'; this.high = pass(false, pack); this.low = pass(true, pack); this.near = pass(true, 'gl_FragColor=vec4(exp(-max(h,0.)/24.));');
    this.#back();
  }
  /** Фон как в рендерах Guitar CAD: почти чёрный, с мягким тёплым свечением посередине экрана */
  #back() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: this.uniforms, vertexShader: 'void main(){gl_Position=vec4(position.xy,.99999,1.);}',
      fragmentShader: `uniform vec2 uView;uniform float uRoom;${GLOW}void main(){gl_FragColor=vec4(glow(gl_FragCoord.xy/uView,gl_FragCoord.xy),uRoom*.8);}` });
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); w.renderOrder = -2e6; w.frustumCulled = false; this.frame.add(w);
  }
  /** form: wide или tall. floor — высота столешницы в осях модели. На телефоне повёрнута карта теней, сам стол стоит так же */
  set(form, floor) {
    this.form = form; this.frame.position.set(TOP.mid.x - (form === 'tall' ? 560 : 0), TOP.mid.y, floor);      // на телефоне собранная гитара лежит перед оснасткой, а не под ней
    this.frame.rotation.z = (form === 'tall' ? 90 : 0) * D2R; this.turned = form === 'tall'; this.top.rotation.z = this.cam.rotation.z = this.turned ? Math.PI / 2 : 0; this.shop.tall(this.turned); this.shop.position.set(0, -TOP.near.wide, 0); this.mid.value.set(0, TOP.near.wide); this.shop.rotation.z = this.turned ? -Math.PI / 2 : 0; this.turn.value = +this.turned; if (this.turned) { const x = BACK - TOP.near.tall; this.shop.position.set(x, 0, 0); this.mid.value.set(-x, 0); } this.shift = TOP.near[form]; this.top.position.y = this.cam.position.y = this.shift; this.frame.updateMatrix();
  }
  /** Где на столе можно класть детали: u от и до, w от и до */
  get range() { return this.turned ? [[-690, 690], [-1570, -300]] : [[BENCH.x0 + 60, BENCH.x1 - 60], [BENCH.y0 + 50, BENCH.y1 - 50]]; }

  #pass(scene, all, list, mat, rt) {
    const r = this.renderer, keep = [r.getRenderTarget(), r.shadowMap.autoUpdate, scene.overrideMaterial]; for (const m of all) m.layers.disable(2); for (const m of list) m.layers.enable(2);
    r.shadowMap.autoUpdate = false; scene.overrideMaterial = mat; r.setRenderTarget(rt); r.clear(); r.render(scene, this.cam); [, r.shadowMap.autoUpdate, scene.overrideMaterial] = keep; r.setRenderTarget(keep[0]);
  }
  /** Мягкая тень там, где детали касаются стола */
  shade(scene, all) { const a = [...all, ...this.shop.solid]; this.#pass(scene, a, a.filter(m => m.visible), this.near, this.soft); }
  #read(scene, all, list, mat) {
    this.#pass(scene, all, list, mat, this.map); const [w, h] = GRID, b = new Uint8Array(w * h * 4), o = new Float32Array(w * h).fill(-1e3); this.renderer.readRenderTargetPixels(this.map, 0, 0, w, h, b);
    for (let i = 0; i < o.length; i++) if (b[i * 4 + 3]) o[i] = (b[i * 4] + b[i * 4 + 1] / 255) / 255 * 400 - 20; return o;
  }
  /** Взяли деталь: запоминаем её низ и всё, на что она может лечь. -> функция: сдвиг по столу, мм -> на сколько её поднять */
  lift(scene, all, part) {
    const mine = part.list.filter(m => m.visible), under = this.#read(scene, all, mine, this.low), on = this.#read(scene, all, all.filter(m => m.visible && !mine.includes(m)), this.high), [w, h] = GRID, cells = [], kx = w / TOP.w, ky = h / TOP.d, v = V(), M = this.frame.matrix.clone().invert(), K = new THREE.Matrix4(); let low = 1e3;
    for (const m of mine) { m.updateMatrix(); K.multiplyMatrices(M, m.matrix); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) low = Math.min(low, v.fromBufferAttribute(p, i).applyMatrix4(K).z); }      // низ по самой детали: струна тоньше клетки
    for (let i = 0; i < under.length; i++) if (under[i] > -900) cells.push(i % w, i / w | 0, under[i]);
    return (u, v) => { if (this.turned) [u, v] = [v, -u]; const dx = Math.round(u * kx), dy = Math.round(v * ky); let z = -low; for (let i = 0; i < cells.length; i += 3) { const x = cells[i] + dx, y = cells[i + 1] + dy; if (x >= 0 && y >= 0 && x < w && y < h) z = Math.max(z, on[y * w + x] - cells[i + 2]); } return z; };
  }
}
