// Материалы. Дерево — фотографии настоящих досок. Снимок ложится на деталь в натуральную величину: шейдер берёт
// координаты детали в миллиметрах и делит их на размер доски, поэтому рисунок нигде не растягивается.
import * as THREE from 'three';

const AXIS = { x: 0, xb: 1, y: 2, z: 3, p: 4, ring: 5, strip: 6, turn: 7 }, INSIDE = { none: 0, all: 1, sides: 2, top: 3, back: 4, thin: 5 };
// Программ всего несколько: дерево, узоры и всё остальное. Чем они отличаются внутри, задают числа, а не новая сборка шейдера: она останавливает страницу
const FAMILY = { plain: 0, wood: 1, art: 2 }, familyOf = kind => kind === 'wood' ? FAMILY.wood : ['plain', 'none', 'shot'].includes(kind) ? FAMILY.plain : FAMILY.art;
const KIND = { wood: 0, tort: 2, abalone: 3, nacre: 4, plain: 5, none: 5, lines: 6, herring: 7, shell: 8, rosherring: 9, rosrings: 10, aba: 11, label: 12 };

// uOpen: 0 — корпус закрыт, внутри темно; 1 — открыт. uGhost: 0…1 — насколько прозрачна гитара; на 1 оболочка исчезает совсем. uArc: длина обечайки от хвоста, мм, через каждые 1/64 оборота
export const shared = { uOpen: { value: 0 }, uRoom: { value: 0 }, uPx: { value: .5 }, uCool: { value: new THREE.Vector4(0, 0, 0, 0) }, uGhost: { value: 0 }, uPluck: { value: new Float32Array(6) }, uEye: { value: 2600 }, uMatte: { value: 0 }, uTint: { value: new THREE.Vector3(.04, .17, 1) }, uArc: { value: Float32Array.from({ length: 65 }, (_, i) => Math.abs(i - 32) * 18) } };

// ---------- фотографии ----------
// Сначала приходит снимок вдвое меньше: для всей гитары на экране его хватает. Полный приходит следом, он нужен только вблизи
const boards = new Map(), small = Math.min(screen.width, screen.height) < 600, WHOLE = ['label', 'nacre'], queue = []; let working = null, quiet = null;
const read = async n => { const r = await fetch(`assets/textures/${n}.webp`); if (!r.ok) throw new Error(`${n}: ${r.status}`); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
/** Доска по имени файла. mini — вырезка для образца */
export function board(name, mini = false) {
  const k = mini ? name + '-s' : name, whole = mini || WHOLE.includes(name);
  if (!boards.has(k)) boards.set(k, read(whole ? k : k + '-m').then(img => {
    const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  }).catch(e => { boards.delete(k); throw e; }));
  return boards.get(k);
}
/** Эта доска стоит на гитаре: ей понадобится полный снимок. Тем, что только показаны на выбор, он не нужен */
function want(k, t) { if (small || WHOLE.includes(k) || t.want) return; t.want = true; queue.push([k, t]); if (quiet) sharpen(); }
/** Заменить снимки полными, по одному. calm — обещание, что сейчас ничего не движется: загрузка снимка в видеокарту занимает кадр-другой */
export function sharpen(calm = quiet) {
  quiet = calm; return working ??= (async () => {
    while (queue.length) { const [k, t] = queue.shift(); try { const img = await read(k); await quiet(); t.dispose(); t.image.close?.(); t.image = img; t.needsUpdate = true; } catch { /* останется уменьшенный */ } }
  })().finally(() => { working = null; quiet(); });
}
const blank = new THREE.DataTexture(new Uint8Array([90, 70, 55, 255]), 1, 1); blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true;

const NOISE = /* glsl */`
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
float gr(ivec3 i,vec3 f){vec3 g=vec3(pcg(uvec3(i+32768))>>8u)*(2./16777215.)-1.;return dot(g,f);}
float gn(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  return .5+.62*mix(mix(mix(gr(i,f),gr(i+ivec3(1,0,0),f-vec3(1,0,0)),u.x),mix(gr(i+ivec3(0,1,0),f-vec3(0,1,0)),gr(i+ivec3(1,1,0),f-vec3(1,1,0)),u.x),u.y),
    mix(mix(gr(i+ivec3(0,0,1),f-vec3(0,0,1)),gr(i+ivec3(1,0,1),f-vec3(1,0,1)),u.x),mix(gr(i+ivec3(0,1,1),f-vec3(0,1,1)),gr(i+ivec3(1,1,1),f-vec3(1,1,1)),u.x),u.y),u.z);}
// то же самое, когда третья координата целая: соседний слой не участвует, поэтому счёта вдвое меньше
float gr2(ivec2 i,int k,vec2 f){vec2 g=vec2(pcg(uvec3(ivec3(i,k)+32768)).xy>>8u)*(2./16777215.)-1.;return dot(g,f);}
float gn2(vec2 p,int k){ivec2 i=ivec2(floor(p));vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  return .5+.62*mix(mix(gr2(i,k,f),gr2(i+ivec2(1,0),k,f-vec2(1,0)),u.x),mix(gr2(i+ivec2(0,1),k,f-vec2(0,1)),gr2(i+ivec2(1,1),k,f-vec2(1,1)),u.x),u.y);}
float fbm(vec3 p,int n,float r){float a=1.,s=0.,t=0.;for(int k=0;k<n;k++){s+=a*gn(p);t+=a;a*=r;p=p*2.+17.3;}return s/t;}
`;
const PATTERN = /* glsl */`
uniform mat3 normalMatrix;uniform int uKind,uAxis,uInside;uniform float uShell,uLacquer,uMini;uniform vec3 uC[4];uniform sampler2D uMapA,uMapB;uniform vec2 uSizeA,uSizeB,uFrom,uDir;uniform vec4 uToneA,uToneB;uniform float uMix,uOpen,uGlow,uGhost,uArc[65];uniform vec4 uCool,uFig;uniform vec3 uTint;uniform float uEye,uMatte,uRoom;
varying vec3 vRest,vRN;varying vec2 vStrip;
#if FAMILY>0
${NOISE}
#endif
#if FAMILY==1
vec3 gFib=vec3(1.,0.,0.);float gTilt=0.;      // направление волокон и их наклон к поверхности, радианы
// Пламя (волна поперёк волокон): узкие неровные полосы, длинные поперёк доски, местами сливаются и пропадают. -1…1
float curl(vec2 p){
  float y=(p.y+7.*gn2(p*vec2(.016,.007),21)+1.3*gn2(p*vec2(.09,.03),23))/uFig.y;
  float t=2.3*(gn2(vec2(p.x*.020,y*1.05),3)-.5)+1.7*(gn2(vec2(p.x*.045,y*1.9),5)-.5)+.8*(gn2(vec2(p.x*.10,y*3.9),8)-.5);
  return clamp(t*mix(.55,1.5,gn2(p*vec2(.018,.012),11)),-1.,1.);
}
// p — место на доске в мм: поперёк волокон и вдоль них; gx и gy — как оно меняется к соседней точке экрана
vec3 board(vec2 p,vec2 gx,vec2 gy){
  vec3 a=pow(textureGrad(uMapA,p/uSizeA,gx/uSizeA,gy/uSizeA).rgb,vec3(uToneA.w))*uToneA.rgb;if(uMix<=0.)return a;
  return mix(a,pow(textureGrad(uMapB,p/uSizeB,gx/uSizeB,gy/uSizeB).rgb,vec3(uToneB.w))*uToneB.rgb,uMix);
}
// Волокна в доске идут не строго вдоль поверхности. uFig: x — сила пламени, y — шаг его полос в мм, z — сила продольных лент, w — сила перелива
vec3 cut(vec2 p,vec2 gx,vec2 gy){
  gTilt=uFig.z*(2.4*(gn2(p*vec2(.085,.0035),7)-.5)+1.1*(gn2(p*vec2(.4,.016),9)-.5));
  if(uFig.x<=.001)return board(p,gx,gy);
  float c=curl(p);gTilt+=uFig.x*c;      // на каждой волне волокно чуть изломано, а где оно ныряет вглубь, дерево темнее
  return board(p+vec2(1.6*uFig.x*c,0.),gx,gy)*exp(uFig.x*c*vec3(1.05,1.3,1.6));
}
vec3 wood(){
  vec3 q=vRest,n=abs(vRN);vec2 p,gx,gy,p2,hx,hy;float k=0.,bend=0.;      // p — место на доске; на ребре, где сходятся два бока детали, к нему примешивается второе, p2, с долей k
  if(uAxis==1){      // две половины раскрыты книжкой от средней линии
    float s=q.y<0.?-1.:1.;vec2 m=vec2(s,1.);p=vec2(abs(q.y),q.x-340.);gx=m*dFdx(q.yx);gy=m*dFdy(q.yx);bend=.075*s;
  }else if(uAxis==4){
    gFib=normalize(vec3(-vRN.y,vRN.x,1e-4));float a=(atan(q.y,q.x-600.)/6.2831853+.5)*64.;int i=int(min(a,63.));p=vec2(-q.z,mix(uArc[i],uArc[i+1],a-float(i)));gx=dFdx(p);gy=dFdy(p);
  }else{
    if(uAxis==7){vec2 d=uDir;gFib=vec3(d,0.);q=vec3(dot(q.xy,d),dot(q.xy,vec2(-d.y,d.x)),q.z);n=abs(vec3(dot(vRN.xy,d),dot(vRN.xy,vec2(-d.y,d.x)),vRN.z));}      // косая пружина: волокна вдоль неё самой
    vec3 w=vec3(q.y,q.z,q.x+170.);k=n.y-n.z;      // поперёк, поперёк с другого бока, вдоль волокон
    if(uAxis==2){gFib=vec3(0.,1.,0.);w=q.xzy;k=n.x-n.z;}else if(uAxis==3){gFib=vec3(0.,0.,1.);w=q.yxz;k=n.y-n.x;}
    k=smoothstep(-.12,.12,k);p=w.xz;p2=vec2(w.y+60.,w.z);gx=dFdx(p);gy=dFdy(p);hx=dFdx(p2);hy=dFdy(p2);
    if(k>.5){vec2 v=p;p=p2;p2=v;v=gx;gx=hx;hx=v;v=gy;gy=hy;hy=v;k=1.-k;}
  }
  vec3 c;float g;
  for(int i=0;i<2;i++){vec3 o=cut(p+uFrom,gx,gy);if(i==0){c=o;g=gTilt+bend;if(k<=0.)break;p=p2;gx=hx;gy=hy;}else c=mix(c,o,k);}
  gTilt=g;return c;
}
#endif
#if FAMILY==2
// перелив перламутра: оттенок зависит от того, под каким углом смотрят
vec3 hue(vec3 c,float a){float s=sin(a),k=cos(a);vec3 w=vec3(.57735);return max(vec3(0.),c*k+cross(w,c)*s+w*dot(w,c)*(1.-k));}
vec3 rnd3(int i){return vec3(pcg(uvec3(uint(i+900),17u,5u))>>8u)/16777215.;}
// один кусочек раковины, p — место на нём в мм
vec3 shard(vec2 p,int j){
  vec3 k=rnd3(j+1200),m=rnd3(j+2400);
  float t=(k.z-.5)*2.6+.9,c=cos(t),s=sin(t);vec3 v=normalize(vViewPosition)*normalMatrix;
  vec2 q=mat2(c,s,-s,c)*p;q+=.5*sin(q.yx*vec2(.55,.8)+k.xy*6.28);      // слои раковины изгибаются
  vec3 g=pow(texture2D(uMapA,q/uSizeA+k.xy).rgb,vec3(uToneA.w))*uToneA.rgb;
  float d=dot(v,vec3(sin(k.x*6.28),cos(k.x*6.28),0.));      // каждый кусочек ловит свет со своей стороны
  g=hue(g,(m.x-.5)*1.1+d*1.9);float l=dot(g,vec3(.3,.55,.15));g=mix(vec3(l)*vec3(.94,1.,.95),g,.72+.5*m.y);
  g*=mix(vec3(1.),m.z<.5?vec3(.62,1.12,1.02):m.z<.72?vec3(.72,.95,1.25):vec3(1.12,.96,.92),.75)*(.72+.6*abs(sin(d*3.+m.x*6.28)));
  return g;
}
// Кольцо набрано из 12 изогнутых полосок по 31 мм, каждая склеена из двух-трёх кусочков раковины с косыми стыками.
// st — вдоль полосы и поперёк от её середины, мм
vec3 paua(vec2 st){
  const float P=31.206;float i=floor(st.x/P),f=st.x-i*P;vec3 h=rnd3(int(i)),h1=rnd3(int(i)+300);
  float s1=(h.z-.5)*3.,s2=(h1.z-.5)*3.,a=(f-P*(.22+.24*h.x)-s1*st.y)/sqrt(1.+s1*s1),b=(f-P*(h1.x<.3?2.:.58+.24*h.y)-s2*st.y)/sqrt(1.+s2*s2),px=fwidth(st.x);
  int j=int(i)*3+int(step(0.,a)+step(0.,b));
  vec3 g=shard(vec2(f,st.y),j);
  float e=min(min(abs(a),abs(b))*1.4,min(f,P-f));return max(vec3(0.),g)*mix(.35,1.,smoothstep(.02,.07+px*.7,e));
}
// ёлочка: светлые косые брусочки двух половин сходятся к середине стрелкой. x — расстояние от середины, мм
vec3 arrows(float s,float x,float e,vec3 K,vec3 W){
  float u=(s+x*1.1)/2.72,d=max(fwidth(s)/2.72,1e-4),q=abs(fract(u)-.5);
  return mix(K,W,mix(.46,smoothstep(.27-d*.7,.27+d*.7,q),1.-smoothstep(.45,1.1,d))*smoothstep(0.,.05+e,x));
}
// Полосы пёрфлинга поперёк, мм от внешнего края: чёрная, белая, рисунок, белая, чёрная
vec3 purfling(vec2 st){
  const vec3 K=vec3(.006,.005,.0045),W=vec3(.80,.72,.56);
  float x=abs(st.y-1.6),e=max(fwidth(st.y),1e-4)*.7;
  #define LINE(a) smoothstep(a-e,a+e,x)
  vec3 c,pa;if(uKind==3||uKind==8)pa=paua(uKind==3?st:vec2(st.x,st.y-1.6));
  if(uKind==6){c=mix(W,K,LINE(.45));c=mix(c,W,LINE(.8));return mix(c,K,LINE(1.25));}
  if(uKind==9||uKind==3||uKind==10){      // среднее кольцо розетки шириной 5,6 мм
    x=abs(st.y);if(uKind==10)c=mix(K,W,LINE(.25));else c=uKind==3?pa:arrows(-st.x,x,e,K,W);
    c=mix(c,K,LINE(uKind==10?1.35:uKind==3?1.75:1.4));c=mix(c,W,LINE(2.05));return mix(c,K,LINE(2.5));
  }
  if(uKind==7){
    c=mix(arrows(abs(st.x),x,e,K,W),K,LINE(1.08));c=mix(c,W,LINE(1.24));return mix(c,K,LINE(1.42));
  }
  c=mix(pa,K,LINE(.96));c=mix(c,W,LINE(1.16));return mix(c,K,LINE(1.38));
}
#endif
vec3 pattern(){
  #if FAMILY==1
  return wood();
  #elif FAMILY==2
  vec3 q=vRest;
  if(uKind==2){      // целлулоид под черепаху: тёмные наплывы с неровным краем в янтарной толще
    vec3 p=vec3(q.xy*.055,q.z*.05),w=vec3(gn(p*1.7+4.),gn(p*1.7+9.),0.)-.5;float n=fbm(p*vec3(.8,1.5,1.)+w*2.2,5,.55),m=fbm(p*vec3(3.,5.,1.)+w*3.+31.,4,.55);
    float a=smoothstep(.60,.67,n+.10*(m-.5)),b=smoothstep(.655,.70,m);vec3 c=mix(uC[0],uC[1],smoothstep(.50,.62,n));c=mix(c,mix(uC[2],uC[3],smoothstep(.4,.6,m)),max(a,b*.85));return c;
  }
  if(uKind==4){      // белый перламутр точек на накладке: у каждой точки свой кусок, границы кусков проходят между ними
    vec3 v=normalize(vViewPosition)*normalMatrix;vec3 w=rnd3(int(floor((q.x-11.0)/29.0)*7.+floor(q.y/14.+.5)));vec2 e=vec2(cos(w.x*3.14),sin(w.x*3.14));float n=.55*gn2(vec2(dot(q.xy,e)*.22,dot(q.xy,vec2(-e.y,e.x))*2.6),1)+.45*gn2(q.xy*.2,4);
    return uC[0]*(.52+.72*n)*(1.+.20*cos(6.2831853*(n*1.9+w.z+dot(v,vec3(.8,.5,0.))+vec3(0.,.33,.67))));
  }
  if(uKind==11)return shard(q.xy,int(floor(q.x/9.)*5.+floor(q.y/9.+.5))+4000);      // кусочки раковины абалон
  if(uKind==12){      // наклейка внутри корпуса: напечатана с одной стороны, верх к грифу
    if(vRN.z<0.)return vec3(.60,.50,.36);return texture2D(uMapA,vec2(q.y,q.x-503.67)/uSizeA*.992+.5).rgb;
  }
  if(uKind>5||uKind==3){
    bool ring=uKind==3||uKind>8;vec2 st=vStrip;float out_=-1.;
    if(uMini>0.){st=ring?vec2(q.y,q.x+114.)*.17+vec2(330.,0.):vec2(q.y,q.x+114.)*.115+vec2(330.,1.6);out_=ring?abs(st.y)-2.8:max(-st.y,st.y-3.2);}
    else if(ring){vec2 r=q.xy-vec2(503.67,0.);st=vec2(atan(r.y,r.x)*59.6,length(r)-59.6);}
    return mix(purfling(st),uC[0],step(0.,out_));
  }
  #endif
  return uC[0];
}
// Студийные окна, которые отражаются в лаке: чёткий край, как на фотографии. P — точка сцены, R — отражённый взгляд
float box(vec3 P,vec3 R,vec3 C,vec2 size,float soft){
  vec3 n=normalize(C),u=normalize(cross(vec3(0.,1.,0.),n)),v=cross(n,u);float k=dot(R,n);if(k<=.05)return 0.;
  vec3 h=P+R*(dot(C-P,n)/k)-C;vec2 q=vec2(dot(h,u),dot(h,v))/size;float d=max(abs(q.x),abs(q.y)),e=soft+fwidth(d);
  e=mix(e,.9,uMatte*uLacquer);      // матовый лак размывает край окна
  return (1.-smoothstep(1.-e,1.+e,d))*(.82+.18*q.y);
}
float windows(vec3 P,vec3 R){
  float s=0.;for(int i=0;i<3;i++)s+=i==0?box(P,R,vec3(-1280.,1400.,650.),vec2(470.,400.),.012):i==1?box(P,R,vec3(-1090.,640.,1450.),vec2(430.,420.),.012):.5*box(P,R,vec3(-880.,-930.,1100.),vec2(300.,300.),.45);return s;
}
float shade(){
  float in_=0.;
  if(uInside==1)in_=1.;
  else if(uInside==2)in_=step(dot(vRN.xy,vec2(vRest.x-600.,vRest.y)),0.)*step(abs(vRN.z),.7);
  else if(uInside==3)in_=step(vRN.z,-.3);
  else if(uInside==4)in_=step(.3,vRN.z);
  // под резонаторным отверстием светлее, к краям корпуса темнее
  float lit=mix(.26,.04,smoothstep(30.,190.,length(vRest.xy-vec2(505.,0.))));
  if(uKind==12)lit=.62;      // наклейка светлая и лежит прямо под отверстием: её освещает то, что в него попало
  return mix(1.,mix(lit,1.,max(uOpen,min(1.,uGhost*2.))),in_);
}
`;

const lin = h => new THREE.Color(h);

/** Материал и его подсвеченный двойник: программы и значения общие, отличается только свечение. shell — деталь оболочки, которая становится прозрачной */
export function createLook(axis = 'x', inside = 'none', { shell = 0, from = [0, 0], mini = false, satin = false, coat = 1, lacquer = false, turn: lie = 0 } = {}) {
  const u = {
    uKind: { value: 5 }, uC: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uFig: { value: new THREE.Vector4(0, 8, 0, 0) },
    uMapA: { value: blank }, uMapB: { value: blank }, uSizeA: { value: new THREE.Vector2(1, 1) }, uSizeB: { value: new THREE.Vector2(1, 1) }, uToneA: { value: new THREE.Vector4(1, 1, 1, 1) }, uToneB: { value: new THREE.Vector4(1, 1, 1, 1) },
    uMix: { value: 0 }, uFrom: { value: new THREE.Vector2(...from) }, uOpen: shared.uOpen, uGhost: shared.uGhost, uArc: shared.uArc, uAxis: { value: AXIS[axis] }, uDir: { value: new THREE.Vector2(Math.cos(lie * Math.PI / 180), Math.sin(lie * Math.PI / 180)) }, uInside: { value: INSIDE[inside] }, uShell: { value: shell }, uMini: { value: mini ? 1 : 0 }, uLacquer: { value: lacquer ? 1 : 0 },
  };
  const make = glow => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#fff', clearcoat: 1, clearcoatRoughness: .05, roughness: .4 });
    m.defines = { ...m.defines, FAMILY: FAMILY.plain };
    m.blending = THREE.NoBlending;      // и у закрытой, и у просвечивающей гитары программа одна: three.js не собирает её заново
    if (axis === 'strip') { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -6; }      // лента лежит на деке вровень, поэтому рисуется чуть ближе
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, { uPx: shared.uPx, uCool: shared.uCool, uTint: shared.uTint, uEye: shared.uEye, uMatte: shared.uMatte, uRoom: shared.uRoom, uPluck: shared.uPluck, uGlow: { value: glow } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest,vRN;varying vec2 vStrip;uniform float uPx,uPluck[6];uniform int uInside;\n#if FAMILY==2\nattribute vec2 strip;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;vRN=normal;vStrip=vec2(0.);\n#if FAMILY==2\nvStrip=strip;\n#endif\nif(uInside==5){transformed+=normal*max(0.,uPx*.55-.2);\nif(position.x>0.&&position.x<645.){int n=int(clamp(floor(3.-2.5*position.y/mix(18.3,27.6,position.x/645.)),0.,5.));transformed.y+=uPluck[n]*sin(3.14159*position.x/645.);}}');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PATTERN)
        .replace('#include <color_fragment>', 'diffuseColor.rgb=pattern();')
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
          #ifdef USE_CLEARCOAT
            {float dull=uMatte*uLacquer*step(.001,material.clearcoat);material.clearcoatRoughness=mix(material.clearcoatRoughness,.46,dull);material.roughness=mix(material.roughness,.62,dull);}      // металл и внутренности без лака, их покрытие не касается
          #endif`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          // Свет, отражённый самими волокнами под лаком: он уходит конусом вокруг волокна, поэтому при повороте гитары доска переливается
          #if FAMILY==1
          if(uFig.w>0.){
            vec3 N=nonPerturbedNormal,T=normalize(normalMatrix*gFib+N*gTilt),V=normalize(vViewPosition),I=vec3(.34,.50,.80);
            vec3 a=(I-N*dot(I,N))/1.5,b=(V-N*dot(V,N))/1.5;a+=N*sqrt(max(0.,1.-dot(a,a)));b+=N*sqrt(max(0.,1.-dot(b,b)));
            float g=(asin(clamp(dot(a,T),-1.,1.))+asin(clamp(dot(b,T),-1.,1.)))/.30;
            reflectedLight.directDiffuse*=1.+uFig.w*(1.7*exp(-.5*g*g)-.62);reflectedLight.indirectDiffuse*=max(.4,1.+uFig.w*1.5*gTilt);
          }
          #endif`)
        .replace('#include <opaque_fragment>', `// подсветка слева в цвете темы: только рассеянная, чтобы на лаке не было точечного блика
          if(uCool.w>0.){vec3 l=uCool.xyz+vViewPosition;float d=length(l);outgoingLight+=diffuseColor.rgb*(1.-metalnessFactor)*uTint*uCool.w*max(0.,dot(normal,l)/d)/(d*d);}
          #ifdef USE_CLEARCOAT
            if(uRoom<1.&&uMini==0.&&material.clearcoat>.001){vec3 E=normalize(vViewPosition),N=nonPerturbedNormal;float f=.04+.96*pow(1.-clamp(dot(N,E),0.,1.),5.);
            float w=clamp(windows(vec3(-vViewPosition.xy,uEye-vViewPosition.z),reflect(-E,N))*f*4.6,0.,.34)*(1.-uRoom);      // студийных окон в мастерской нет
            w*=1.-.72*uMatte*uLacquer;
            outgoingLight=outgoingLight*(1.-w*.6)+vec3(.80,.87,1.)*w;}
          #endif
          outgoingLight*=shade();
          float rim=1.-abs(dot(nonPerturbedNormal,normalize(vViewPosition)));
          if(uGlow>0.)outgoingLight+=mix((uTint+.06)*(.035+1.3*rim*rim),vec3(1.,.74,.42)*(.05+.8*rim*rim*rim*rim),uRoom)*uGlow;
          #ifndef OPAQUE
            diffuseColor.a=uShell>0.?mix(1.,uShell+.5*rim*rim*rim,min(1.,uGhost/.8))*(1.-smoothstep(.8,1.,uGhost)):1.;      // к краям плотнее, поэтому форма читается; в конце хода оболочка исчезает
          #endif
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'look';
    return m;
  };
  const base = make(0), hot = make(1);
  let raf = 0, turn = 0;
  const tone = d => { const t = d.tone || [1, 1, 1, 1]; return new THREE.Vector4(...t); };
  return {
    base, hot, u, shell,
    /** Поставить вид из каталога: сначала грузится снимок, потом старый перетекает в новый за ms */
    async set(d, ms = 0, tick = () => {}) {
      const mine = ++turn, plank = d.kind === 'wood', map = d.map ? await board(d.map, mini && plank) : null; if (mine !== turn) return; if (map && !mini) want(d.map, map);
      cancelAnimationFrame(raf);
      const was = u.uKind.value, family = familyOf(d.kind); u.uKind.value = KIND[d.kind];
      for (const m of [base, hot]) {
        if (m.defines.FAMILY !== family) { m.defines.FAMILY = family; m.needsUpdate = true; }
        const metal = d.metal !== undefined;
        m.metalness = metal ? 1 : 0; m.roughness = metal ? d.metal : d.gloss ? .14 : .4;
        m.clearcoat = metal || satin || inside === 'all' || d.matte ? 1e-6 : coat;      // не ноль: с нулём three.js собрал бы ещё одну программу
        if (satin) m.roughness = .34; if (inside === 'all') m.roughness = .65;
      }
      if (map) {
        if (u.uMix.value > .5) for (const k of ['uMap', 'uSize', 'uTone']) u[k + 'A'].value = u[k + 'B'].value;
        const to = was === 0 && plank && ms ? 'B' : 'A'; u['uMap' + to].value = map; u['uSize' + to].value = new THREE.Vector2(...(mini && plank ? [64, 112] : d.size)); u['uTone' + to].value = tone(d); u.uMix.value = 0;
      }
      const from = u.uC.value.map(c => c.clone()), to = (d.c || ['#000', '#000', '#000', '#000']).map(lin), t0 = performance.now(), fade = plank && was === 0 && ms;
      const fig = u.uFig.value, f0 = fig.clone(), f1 = new THREE.Vector4(...(d.fig || [0, 0, 0, 0])); if (!f0.x) f0.y = f1.y; if (!f1.x) f1.y = f0.y;
      const step = () => {
        const t = ms ? Math.min(1, (performance.now() - t0) / ms) : 1, e = t * (2 - t);
        u.uC.value.forEach((c, i) => c.lerpColors(from[i], to[i], e)); fig.lerpVectors(f0, f1, e); if (fade) u.uMix.value = e; tick();
        if (t < 1) raf = requestAnimationFrame(step);
      };
      step();
    },
  };
}
