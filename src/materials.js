// Материалы. Дерево — фотографии настоящих досок. Снимок ложится на деталь в натуральную величину: шейдер берёт
// координаты детали в миллиметрах и делит их на размер доски, поэтому рисунок нигде не растягивается.
import * as THREE from 'three';

const AXIS = { x: 0, xb: 1, y: 2, z: 3, p: 4, ring: 5, strip: 6 }, INSIDE = { none: 0, all: 1, sides: 2, top: 3, back: 4, thin: 5 };
const KIND = { wood: 0, tort: 2, abalone: 3, nacre: 4, plain: 5, none: 5, lines: 6, herring: 7, shell: 8, rosherring: 9, rosrings: 10, aba: 11, label: 12 };

// uOpen: 0 — корпус закрыт, внутри темно; 1 — открыт. uGhost: 0…1 — насколько прозрачна гитара; на 1 оболочка исчезает совсем. uArc: длина обечайки от хвоста, мм, через каждые 1/64 оборота
export const shared = { uOpen: { value: 0 }, uRoom: { value: 0 }, uPx: { value: .5 }, uCool: { value: new THREE.Vector4(0, 0, 0, 0) }, uGhost: { value: 0 }, uPluck: { value: new Float32Array(6) }, uEye: { value: 2600 }, uMatte: { value: 0 }, uTint: { value: new THREE.Vector3(.04, .17, 1) }, uArc: { value: Float32Array.from({ length: 65 }, (_, i) => Math.abs(i - 32) * 18) } };

// ---------- фотографии ----------
const boards = new Map(), loader = new THREE.ImageBitmapLoader(), small = Math.min(screen.width, screen.height) < 600;
/** Доска по имени файла. На телефоне картинка уменьшается вдвое сразу при чтении. mini — вырезка для образца */
export function board(name, mini = false) {
  const k = mini ? name + '-s' : name;
  if (!boards.has(k)) boards.set(k, new Promise((ok, no) => {
    loader.setOptions({ colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    loader.load(`assets/textures/${k}.webp`, async img => {
      if (small && !mini) img = await createImageBitmap(img, { resizeWidth: img.width >> 1, resizeHeight: img.height >> 1, resizeQuality: 'high' }).catch(() => img);
      const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; ok(t);
    }, undefined, no);
  }).catch(e => { boards.delete(k); throw e; }));
  return boards.get(k);
}
const blank = new THREE.DataTexture(new Uint8Array([90, 70, 55, 255]), 1, 1); blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true;

const NOISE = /* glsl */`
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
float gr(ivec3 i,vec3 f){vec3 g=vec3(pcg(uvec3(i+32768))>>8u)*(2./16777215.)-1.;return dot(g,f);}
float gn(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  return .5+.62*mix(mix(mix(gr(i,f),gr(i+ivec3(1,0,0),f-vec3(1,0,0)),u.x),mix(gr(i+ivec3(0,1,0),f-vec3(0,1,0)),gr(i+ivec3(1,1,0),f-vec3(1,1,0)),u.x),u.y),
    mix(mix(gr(i+ivec3(0,0,1),f-vec3(0,0,1)),gr(i+ivec3(1,0,1),f-vec3(1,0,1)),u.x),mix(gr(i+ivec3(0,1,1),f-vec3(0,1,1)),gr(i+ivec3(1,1,1),f-vec3(1,1,1)),u.x),u.y),u.z);}
float fbm(vec3 p,int n,float r){float a=1.,s=0.,t=0.;for(int k=0;k<n;k++){s+=a*gn(p);t+=a;a*=r;p=p*2.+17.3;}return s/t;}
`;
const PATTERN = /* glsl */`
uniform mat3 normalMatrix;uniform int uKind;uniform vec3 uC[4];uniform sampler2D uMapA,uMapB;uniform vec2 uSizeA,uSizeB,uFrom;uniform vec4 uToneA,uToneB;uniform float uMix,uOpen,uGlow,uGhost,uArc[65];uniform vec4 uCool,uFig;uniform vec3 uTint;uniform float uEye,uMatte,uRoom;
varying vec3 vRest,vRN;varying vec2 vStrip;
vec3 gFib=vec3(1.,0.,0.);float gTilt=0.;      // направление волокон и их наклон к поверхности, радианы
${NOISE}
// Пламя (волна поперёк волокон): узкие неровные полосы, длинные поперёк доски, местами сливаются и пропадают. -1…1
float curl(vec2 p){
  float y=(p.y+7.*gn(vec3(p.x*.016,p.y*.007,21.))+1.3*gn(vec3(p.x*.09,p.y*.03,23.)))/uFig.y;
  float t=2.3*(gn(vec3(p.x*.020,y*1.05,3.))-.5)+1.7*(gn(vec3(p.x*.045,y*1.9,5.))-.5)+.8*(gn(vec3(p.x*.10,y*3.9,8.))-.5);
  return clamp(t*mix(.55,1.5,gn(vec3(p.x*.018,p.y*.012,11.))),-1.,1.);
}
// Волокна в доске идут не строго вдоль поверхности. uFig: x — сила пламени, y — шаг его полос в мм, z — сила продольных лент, w — сила перелива
float fibre(vec2 p){
  float t=uFig.z*(2.4*(gn(vec3(p.x*.085,p.y*.0035,7.))-.5)+1.1*(gn(vec3(p.x*.4,p.y*.016,9.))-.5));
  return uFig.x>.001?t+uFig.x*curl(p):t;
}
// p — место на доске в мм: поперёк волокон и вдоль них
vec3 board(vec2 p){
  vec3 a=pow(texture2D(uMapA,p/uSizeA).rgb,vec3(uToneA.w))*uToneA.rgb;if(uMix<=0.)return a;
  return mix(a,pow(texture2D(uMapB,p/uSizeB).rgb,vec3(uToneB.w))*uToneB.rgb,uMix);
}
vec3 plank(vec2 p){
  if(uFig.x<=.001)return board(p);
  float c=curl(p);vec3 a=board(p+vec2(1.6*uFig.x*c,0.));      // на каждой волне волокно чуть изломано, а где оно ныряет вглубь, дерево темнее
  return a*exp(uFig.x*c*vec3(1.05,1.3,1.6));
}
vec3 cut(vec2 p){gTilt=fibre(p);return plank(p);}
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
  vec3 c;
  if(uKind==6){c=mix(W,K,LINE(.45));c=mix(c,W,LINE(.8));return mix(c,K,LINE(1.25));}
  if(uKind==9||uKind==3||uKind==10){      // среднее кольцо розетки шириной 5,6 мм
    x=abs(st.y);if(uKind==10)c=mix(K,W,LINE(.25));else c=uKind==3?paua(st):arrows(-st.x,x,e,K,W);
    c=mix(c,K,LINE(uKind==10?1.35:uKind==3?1.75:1.4));c=mix(c,W,LINE(2.05));return mix(c,K,LINE(2.5));
  }
  if(uKind==7){
    c=mix(arrows(abs(st.x),x,e,K,W),K,LINE(1.08));c=mix(c,W,LINE(1.24));return mix(c,K,LINE(1.42));
  }
  c=mix(paua(vec2(st.x,st.y-1.6)),K,LINE(.96));c=mix(c,W,LINE(1.16));return mix(c,K,LINE(1.38));
}
vec3 wood(){
  vec3 q=vRest,n=abs(vRN);float L,u,v,k;      // L вдоль волокон, u и v поперёк; k — какой из двух боков детали перед нами
  #if AXIS==0||AXIS>4
    L=q.x+170.;u=q.y;v=q.z;k=n.y-n.z;
  #elif AXIS==1
    vec3 c=cut(vec2(abs(q.y),q.x-340.)+uFrom);gTilt+=q.y>0.?.075:-.075;return c;      // две половины раскрыты книжкой от средней линии
  #elif AXIS==2
    gFib=vec3(0.,1.,0.);L=q.y;u=q.x;v=q.z;k=n.x-n.z;
  #elif AXIS==3
    gFib=vec3(0.,0.,1.);L=q.z;u=q.y;v=q.x;k=n.y-n.x;
  #else
    gFib=normalize(vec3(-vRN.y,vRN.x,1e-4));float a=(atan(q.y,q.x-600.)/6.2831853+.5)*64.;int i=int(min(a,63.));return cut(vec2(-q.z,mix(uArc[i],uArc[i+1],a-float(i)))+uFrom);
  #endif
  k=smoothstep(-.12,.12,k);vec2 A=vec2(u,L)+uFrom,B=vec2(v+60.,L)+uFrom;
  gTilt=fibre(k>.5?B:A);return mix(plank(A),plank(B),k);
}
vec3 pattern(){
  if(uKind==0)return wood();
  vec3 q=vRest;
  if(uKind==2){      // целлулоид под черепаху: тёмные наплывы с неровным краем в янтарной толще
    vec3 p=vec3(q.xy*.055,q.z*.05),w=vec3(gn(p*1.7+4.),gn(p*1.7+9.),0.)-.5;float n=fbm(p*vec3(.8,1.5,1.)+w*2.2,5,.55),m=fbm(p*vec3(3.,5.,1.)+w*3.+31.,4,.55);
    float a=smoothstep(.60,.67,n+.10*(m-.5)),b=smoothstep(.655,.70,m);vec3 c=mix(uC[0],uC[1],smoothstep(.50,.62,n));c=mix(c,mix(uC[2],uC[3],smoothstep(.4,.6,m)),max(a,b*.85));return c;
  }
  if(uKind==4){      // белый перламутр точек на накладке: у каждой точки свой кусок, границы кусков проходят между ними
    vec3 v=normalize(vViewPosition)*normalMatrix;vec3 w=rnd3(int(floor((q.x-11.0)/29.0)*7.+floor(q.y/14.+.5)));vec2 e=vec2(cos(w.x*3.14),sin(w.x*3.14));float n=.55*gn(vec3(dot(q.xy,e)*.22,dot(q.xy,vec2(-e.y,e.x))*2.6,1.))+.45*gn(vec3(q.xy*.2,4.));
    return uC[0]*(.52+.72*n)*(1.+.20*cos(6.2831853*(n*1.9+w.z+dot(v,vec3(.8,.5,0.))+vec3(0.,.33,.67))));
  }
  if(uKind==11)return shard(q.xy,int(floor(q.x/9.)*5.+floor(q.y/9.+.5))+4000);      // кусочки раковины абалон
  if(uKind==12){      // наклейка внутри корпуса: напечатана с одной стороны, верх к грифу
    if(vRN.z<0.)return vec3(.60,.50,.36);return texture2D(uMapA,vec2(q.y,q.x-503.67)/uSizeA*.992+.5).rgb;
  }
  if(uKind>5||uKind==3){
    #ifdef MINI
      if(uKind==3||uKind>8){vec2 t=vec2(q.y,q.x+114.)*.17+vec2(330.,0.);return mix(purfling(t),uC[0],step(2.8,abs(t.y)));}
      vec2 st=vec2(q.y,q.x+114.)*.115+vec2(330.,1.6);float o=max(-st.y,st.y-3.2);
      return mix(purfling(st),uC[0],step(0.,o));
    #else
      if(uKind==3||uKind>8){vec2 r=q.xy-vec2(503.67,0.);return purfling(vec2(atan(r.y,r.x)*59.6,length(r)-59.6));}
      return purfling(vStrip);
    #endif
  }
  return uC[0];
}
// Студийные окна, которые отражаются в лаке: чёткий край, как на фотографии. P — точка сцены, R — отражённый взгляд
float box(vec3 P,vec3 R,vec3 C,vec2 size,float soft){
  vec3 n=normalize(C),u=normalize(cross(vec3(0.,1.,0.),n)),v=cross(n,u);float k=dot(R,n);if(k<=.05)return 0.;
  vec3 h=P+R*(dot(C-P,n)/k)-C;vec2 q=vec2(dot(h,u),dot(h,v))/size;float d=max(abs(q.x),abs(q.y)),e=soft+fwidth(d);
  #ifdef LACQUER
    e=mix(e,.9,uMatte);      // матовый лак размывает край окна
  #endif
 
  return (1.-smoothstep(1.-e,1.+e,d))*(.82+.18*q.y);
}
float windows(vec3 P,vec3 R){return box(P,R,vec3(-1280.,1400.,650.),vec2(470.,400.),.012)+box(P,R,vec3(-1090.,640.,1450.),vec2(430.,420.),.012)+.5*box(P,R,vec3(-880.,-930.,1100.),vec2(300.,300.),.45);}
float shade(){
  float in_=0.;
  #if INSIDE==1
    in_=1.;
  #elif INSIDE==2
    in_=step(dot(vRN.xy,vec2(vRest.x-600.,vRest.y)),0.)*step(abs(vRN.z),.7);
  #elif INSIDE==3
    in_=step(vRN.z,-.3);
  #elif INSIDE==4
    in_=step(.3,vRN.z);
  #endif
  // под резонаторным отверстием светлее, к краям корпуса темнее
  float lit=mix(.26,.04,smoothstep(30.,190.,length(vRest.xy-vec2(505.,0.))));
  if(uKind==12)lit=.62;      // наклейка светлая и лежит прямо под отверстием: её освещает то, что в него попало
  return mix(1.,mix(lit,1.,max(uOpen,min(1.,uGhost*2.))),in_);
}
`;

const lin = h => new THREE.Color(h);

/** Материал и его подсвеченный двойник: программы и значения общие, отличается только свечение. shell — деталь оболочки, которая становится прозрачной */
export function createLook(axis = 'x', inside = 'none', { shell = 0, from = [0, 0], mini = false, satin = false, coat = 1, lacquer = false } = {}) {
  const u = {
    uKind: { value: 5 }, uC: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uFig: { value: new THREE.Vector4(0, 8, 0, 0) },
    uMapA: { value: blank }, uMapB: { value: blank }, uSizeA: { value: new THREE.Vector2(1, 1) }, uSizeB: { value: new THREE.Vector2(1, 1) }, uToneA: { value: new THREE.Vector4(1, 1, 1, 1) }, uToneB: { value: new THREE.Vector4(1, 1, 1, 1) },
    uMix: { value: 0 }, uFrom: { value: new THREE.Vector2(...from) }, uOpen: shared.uOpen, uGhost: shared.uGhost, uArc: shared.uArc,
  };
  const make = glow => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#fff', clearcoat: 1, clearcoatRoughness: .05, roughness: .4 });
    m.defines = { ...m.defines, AXIS: AXIS[axis], INSIDE: INSIDE[inside], ...(mini && { MINI: 1 }), ...(lacquer && { LACQUER: 1 }) };
    if (axis === 'strip') { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -6; }      // лента лежит на деке вровень, поэтому рисуется чуть ближе
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, { uPx: shared.uPx, uCool: shared.uCool, uTint: shared.uTint, uEye: shared.uEye, uMatte: shared.uMatte, uRoom: shared.uRoom, uPluck: shared.uPluck, uGlow: { value: glow } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest,vRN;varying vec2 vStrip;uniform float uPx,uPluck[6];\n#if AXIS==6\nattribute vec2 strip;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;vRN=normal;vStrip=vec2(0.);\n#if AXIS==6\nvStrip=strip;\n#endif\n#if INSIDE==5\ntransformed+=normal*max(0.,uPx*.55-.2);\nif(position.x>0.&&position.x<645.){int n=int(clamp(floor(3.-2.5*position.y/mix(18.3,27.6,position.x/645.)),0.,5.));transformed.y+=uPluck[n]*sin(3.14159*position.x/645.);}\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PATTERN)
        .replace('#include <color_fragment>', 'diffuseColor.rgb=pattern();')
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
          #if defined(USE_CLEARCOAT)&&defined(LACQUER)
            material.clearcoatRoughness=mix(material.clearcoatRoughness,.46,uMatte);material.roughness=mix(material.roughness,.62,uMatte);
          #endif`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          // Свет, отражённый самими волокнами под лаком: он уходит конусом вокруг волокна, поэтому при повороте гитары доска переливается
          if(uFig.w>0.){
            vec3 N=nonPerturbedNormal,T=normalize(normalMatrix*gFib+N*gTilt),V=normalize(vViewPosition),I=vec3(.34,.50,.80);
            vec3 a=(I-N*dot(I,N))/1.5,b=(V-N*dot(V,N))/1.5;a+=N*sqrt(max(0.,1.-dot(a,a)));b+=N*sqrt(max(0.,1.-dot(b,b)));
            float g=(asin(clamp(dot(a,T),-1.,1.))+asin(clamp(dot(b,T),-1.,1.)))/.30;
            reflectedLight.directDiffuse*=1.+uFig.w*(1.7*exp(-.5*g*g)-.62);reflectedLight.indirectDiffuse*=max(.4,1.+uFig.w*1.5*gTilt);
          }`)
        .replace('#include <opaque_fragment>', `// подсветка слева в цвете темы: только рассеянная, чтобы на лаке не было точечного блика
          {vec3 l=uCool.xyz+vViewPosition;float d=length(l);outgoingLight+=diffuseColor.rgb*(1.-metalnessFactor)*uTint*uCool.w*max(0.,dot(normal,l)/d)/(d*d);}
          #if defined(USE_CLEARCOAT)&&!defined(MINI)
            {vec3 E=normalize(vViewPosition),N=nonPerturbedNormal;float f=.04+.96*pow(1.-clamp(dot(N,E),0.,1.),5.);
            float w=clamp(windows(vec3(-vViewPosition.xy,uEye-vViewPosition.z),reflect(-E,N))*f*4.6,0.,.34)*(1.-uRoom);      // студийных окон в мастерской нет
            #ifdef LACQUER
              w*=1.-.72*uMatte;
            #endif
            outgoingLight=outgoingLight*(1.-w*.6)+vec3(.80,.87,1.)*w;}
          #endif
          outgoingLight*=shade();
          float rim=1.-abs(dot(nonPerturbedNormal,normalize(vViewPosition)));
          if(uGlow>0.)outgoingLight+=mix((uTint+.06)*(.035+1.3*rim*rim),vec3(1.,.74,.42)*(.05+.8*rim*rim*rim*rim),uRoom)*uGlow;
          #ifndef OPAQUE
            diffuseColor.a=mix(1.,${shell.toFixed(2)}+.5*rim*rim*rim,min(1.,uGhost/.8))*(1.-smoothstep(.8,1.,uGhost));      // к краям плотнее, поэтому форма читается; в конце хода оболочка исчезает
          #endif
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => axis + inside + shell + mini + lacquer;
    return m;
  };
  const base = make(0), hot = make(1);
  let raf = 0, turn = 0;
  const tone = d => { const t = d.tone || [1, 1, 1, 1]; return new THREE.Vector4(...t); };
  return {
    base, hot, u, shell,
    /** Поставить вид из каталога: сначала грузится снимок, потом старый перетекает в новый за ms */
    async set(d, ms = 0, tick = () => {}) {
      const mine = ++turn, plank = d.kind === 'wood', map = d.map ? await board(d.map, mini && plank) : null; if (mine !== turn) return;
      cancelAnimationFrame(raf);
      const was = u.uKind.value; u.uKind.value = KIND[d.kind];
      for (const m of [base, hot]) {
        const metal = d.metal !== undefined;
        m.metalness = metal ? 1 : 0; m.roughness = metal ? d.metal : d.gloss ? .14 : .4;
        m.clearcoat = metal || satin || inside === 'all' || d.matte ? 0 : coat; if (satin) m.roughness = .34; if (inside === 'all') m.roughness = .65;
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
