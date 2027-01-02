// Деталь в руках: она поднимается со стола к камере, а стол за ней размывается и тонет в темноте.
// Пока деталь в руках, стол не движется, поэтому он рисуется один раз: снимок экрана уменьшается и размывается.
import * as THREE from 'three';
import { shared } from './materials.js';
import { GLOW, haze } from './bench.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const LAMP = V(-.95, 1.05, .8).normalize(), FINE = .045;      // откуда светит лампа на деталь в руках; FINE — миллиметров в точке экрана, ближе деталь не подносим
const quad = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader, ...o });

export class Hand {
  constructor(stage) {
    this.s = stage; this.part = null; this.h = 0; this.turned = new THREE.Quaternion(); this.C = V(); this.pan = new THREE.Vector2(); this.size = new THREE.Vector2();
    this.u = { uHaze: haze, uFrom: { value: null }, uPx: { value: new THREE.Vector2() }, uSoft: { value: null }, uOn: { value: 0 }, uR: { value: new THREE.Vector2() } };
    this.small = quad(this.u, 'varying vec2 v;uniform sampler2D uFrom;uniform vec2 uPx;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++)c+=texture2D(uFrom,v+uPx*(vec2(float(i),float(j))*2.-3.)).rgb;gl_FragColor=vec4(c/16.,1.);}');
    // размытие как у объектива: точки по спирали внутри круга
    this.soft = quad(this.u, `varying vec2 v;uniform sampler2D uSoft;uniform vec2 uR;uniform float uOn;${GLOW}
      void main(){vec3 c=vec3(0.);float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2831853;for(int i=0;i<28;i++){float f=float(i)+.5;c+=texture2D(uSoft,v+uR*sqrt(f/28.)*vec2(cos(f*2.39996+a*.16),sin(f*2.39996+a*.16))).rgb;}
      c/=28.;gl_FragColor=vec4(c*.3+glow(v,gl_FragCoord.xy)*.75,uOn);}`, { transparent: true });
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.soft); this.plane.frustumCulled = false; this.view = new THREE.Scene(); this.view.add(this.plane); this.flat = new THREE.Camera();
  }
  /** part — сборка с верстака, gid — узел, о котором рассказывает карточка, free — свободное место экрана, в середине которого её держат */
  take(part, gid, free) {
    const s = this.s; if (this.part && this.part !== part) this.clear(); const back = this.part === part; this.part = part; this.gid = gid; this.leaving = false; this.free = free; this.dirty = true; this.zoom = this.zoomTo = 1; this.pan.set(0, 0);
    this.turned.copy(s.facing(14, 60)).multiply(part.face || part.q); this.r = Math.max(...part.half.map(v => v.length()));
    const b = new THREE.Box3().setFromPoints(part.half.map(v => v.clone().applyQuaternion(this.turned))), u = this.#unit1(); this.gap = Math.max((b.max.x - b.min.x) / (free.w * u), (b.max.y - b.min.y) / (free.h * u), FINE / u) * 1.16; s.spin.set(0, 0, 0); s.roll.set(0, 0);
    s.glow(); this.#tell(); const a = this.h; return s.tween('hand', back ? 400 : 760, t => { this.h = lerp(a, 1, t); });
  }
  /** Положить обратно: туда, где деталь лежала, или на её место в гитаре */
  drop(ms = 620) {
    if (!this.part || this.leaving) return Promise.resolve(); const s = this.s, a = this.h, p = this.part; this.leaving = true; s.spin.set(0, 0, 0); s.roll.set(0, 0); this.#tell();
    return s.tween('hand', ms, t => { this.h = lerp(a, 0, t); if (t === 1 && this.part === p && this.leaving) this.clear(); });
  }
  clear() { const on = this.part && !this.leaving; this.part = null; this.h = 0; this.leaving = false; this.s.tweens.delete('hand'); this.s.moved = true; if (on) this.#tell(); this.s.invalidate(); }
  #tell() { this.s.dispatchEvent(new Event('hand')); }
  get on() { return !!this.part && !this.leaving; }
  #unit1() { return 2 * Math.tan(this.s.camera.fov * D2R / 2) / (this.s.canvas.clientHeight || 1); }      // мм в точке экрана на расстоянии 1 мм
  #front(q) { let z = 0; for (const v of this.part.half) z = Math.max(z, T.copy(v).applyQuaternion(q).z); return z; }      // насколько деталь выступает к зрителю: при вращении она не задевает камеру
  turn(ax, ay, az) { const k = 1 / Math.sqrt(this.zoom), t = (a, v) => v && this.turned.premultiply(Q.setFromAxisAngle(a, v)); t(Y, ax * k); t(X, ay * k); t(Z, az); this.turned.normalize(); this.s.invalidate(); }
  /** Приблизить: точка экрана at (от середины свободного места) остаётся под указателем */
  zoomBy(k, at) { this.zoomTo = clamp(this.zoomTo * k, .6, 9); this.at = at; if (reduced.matches) this.#zoom(this.zoomTo); this.s.invalidate(); }
  #zoom(z) { const f = this.#front(this.turned), a = f + this.gap / this.zoom, b = f + this.gap / z, k = a / b; this.zoom = z; if (this.at) { this.pan.sub(this.at).multiplyScalar(k).add(this.at); } if (b > a && z < 1.08) this.pan.multiplyScalar(.9); this.#keep(); }      // отдалили целиком — деталь возвращается на середину
  move(dx, dy) { this.pan.x += dx; this.pan.y += dy; this.#keep(); this.s.invalidate(); }
  #keep() { const m = Math.max(0, this.zoom - 1) * Math.max(this.free.w, this.free.h) * .6 + Math.min(this.free.w, this.free.h) * .5; this.pan.clampLength(0, m); }
  /** Плавный ход масштаба. -> надо ли рисовать дальше */
  step(f) { if (!this.part || Math.abs(this.zoomTo / this.zoom - 1) < .001) return false; this.#zoom(this.zoom * (this.zoomTo / this.zoom) ** f); return true; }
  pinch(k, at) { this.at = at; this.#zoom(this.zoomTo = clamp(this.zoom * k, .6, 9)); }

  /** Поставить деталь между столом и руками. Вызывается после того, как сборки стоят на своих местах */
  place() {
    const s = this.s, p = this.part, m = p.list[0], e = this.h, cam = s.camera.position.z, root = s.root.position, back = B.copy(s.q).invert(), u = this.#unit1();
    const c = T.copy(p.c0).applyQuaternion(m.quaternion).add(m.position).sub(s.pivot).applyQuaternion(s.q).add(root), d0 = cam - c.z, d1 = this.#front(this.turned) + this.gap / this.zoom, d = Math.exp(lerp(Math.log(d0), Math.log(d1), e));
    const ox = this.free.x + this.free.w / 2 - s.free.x - s.free.w / 2 + this.pan.x, oy = this.free.y + this.free.h / 2 - s.free.y - s.free.h / 2 + this.pan.y;
    this.C.set(lerp(c.x / d0, ox * u, e) * d, lerp(c.y / d0, -oy * u, e) * d, cam - d); this.d = d;
    R.copy(s.q).multiply(m.quaternion).slerp(this.turned, e).premultiply(back); c.copy(this.C).sub(root).applyQuaternion(back).add(s.pivot).sub(W.copy(p.c0).applyQuaternion(R));
    for (const m of p.list) { m.quaternion.copy(R); m.position.copy(c); } p.t = Math.max(p.t, e);
  }
  /** Нарисовать кадр: стол, размытый снимок поверх него и сама деталь под своим светом */
  draw() {
    const s = this.s, r = s.renderer, cam = s.camera, e = this.h, mine = this.part.list.filter(m => m.visible), key = [...s.q, ...s.pivot, ...s.pan, s.zoom, s.dist, s.explode, s.room, s.ghost].join(); r.getDrawingBufferSize(this.size);
    const w = this.size.x, h = this.size.y; if (this.copy?.image.width !== w || this.copy.image.height !== h) { this.copy?.dispose(); this.rt?.dispose(); this.copy = new THREE.FramebufferTexture(w, h); this.copy.minFilter = this.copy.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(Math.ceil(w / 8), Math.ceil(h / 8), { depthBuffer: false }); this.dirty = true; }
    if (this.dirty || key !== this.key) {
      this.key = key; this.dirty = false; for (const m of mine) m.visible = false; r.render(s.scene, cam); for (const m of mine) m.visible = true;
      r.copyFramebufferToTexture(this.copy); this.u.uFrom.value = this.copy; this.u.uPx.value.set(1 / w, 1 / h); this.plane.material = this.small; r.setRenderTarget(this.rt); r.render(this.view, this.flat); r.setRenderTarget(null);
    }
    const f = clamp(e / .6, 0, 1), R0 = Math.min(w, h) * .017; if (f < 1) r.render(s.scene, cam);      // деталь в пути: её тень на столе уходит вместе с ней
    this.u.uSoft.value = this.rt.texture; this.u.uOn.value = f * f * (3 - 2 * f); this.u.uR.value.set(R0 / w, R0 / h); this.plane.material = this.soft;
    r.autoClear = false; r.render(this.view, this.flat); r.clearDepth();
    const rest = s.meshes.filter(m => m.visible && !mine.includes(m)), F = s.bench.frame, keep = [cam.near, cam.far, shared.uPx.value, shared.uOpen.value, s.mark?.visible]; for (const m of rest) m.visible = false; F.visible = false; if (s.mark) s.mark.visible = false;
    this.#light(e); cam.near = Math.max(this.d * .04, this.d - this.r * 1.3); cam.far = this.d + this.r * 1.3; cam.updateProjectionMatrix(); shared.uPx.value = 1.8 * this.#unit1() * s.canvas.clientHeight * this.d / h;      // струну издалека видно, вблизи она настоящей толщины
    shared.uOpen.value = 1;
    try { r.render(s.scene, cam); } finally { r.autoClear = true; for (const m of rest) m.visible = true; F.visible = true; [cam.near, cam.far, shared.uPx.value, shared.uOpen.value] = keep; if (s.mark) s.mark.visible = keep[4]; cam.updateProjectionMatrix(); }
  }
  /** Лампа у самой детали: тень считается только по ней, поэтому остаётся чёткой и на пине, и на обечайках */
  #light(e) {
    const s = this.s, k = s.key, r = this.r, L = r * 7; k.position.lerp(T.copy(LAMP).multiplyScalar(L).add(this.C), e); k.target.position.lerp(this.C, e); k.angle = lerp(k.angle, Math.atan(1.7 / 7), e); k.penumbra = lerp(1, .4, e);
    k.shadow.camera.near = lerp(k.shadow.camera.near, L - r * 1.4, e); k.shadow.camera.far = lerp(k.shadow.camera.far, L + r * 1.4, e); k.shadow.normalBias = lerp(1, r * .005, e); k.intensity = lerp(k.intensity, 2.55, e); k.color.lerp(WARM, e);
    s.warm.intensity = .75 * e; const on = e > .5; if (on) { s.scene.environment = s.studio; s.scene.environmentRotation.set(0, 0, 0); } s.scene.environmentIntensity = (on ? .46 : .8) * lerp(.3, 1, Math.abs(e * 2 - 1)); s.sky.intensity = .3;      // в металле и лаке отражаются студийные окна: по ним видна форма
    s.renderer.toneMappingExposure = 1.12;
  }
}
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), T = V(), W = V(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), B = new THREE.Quaternion(), WARM = new THREE.Color('#fff5ea'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
