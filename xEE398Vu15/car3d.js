// Real-time 3D garage. Without WebGL2 the page uses still.js.
import * as T from 'three';
import { Reflector } from './vendor/Reflector.js?v=2';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js?v=2';
import { buildDoorLining, buildMirrorGlass, mirrorMaterial, mirrorSpot, buildLock, takeLock, takeMirror } from './doors.js?v=36';
import { engineItem } from './engine.js?v=30';
import { buildCabin, labelled } from './cabin.js?v=33';
import { buildExtras } from './extras.js?v=59';
import { weld } from './weld.js?v=1';
import { mountMenu, caption, nextSub, callout, CATS, SUBS } from './catalog.js?v=15';
import { SHOTS, CAT_AT } from './shots.js?v=61';

const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width:700px)').matches;
const V = (x, y, z) => new T.Vector3(x, y, z);

// one camera and pointer per sub-category, from shots.js
const PARTS = SUBS.map(c => { const p = SHOTS[c.id]; return { ...p, id: c.id, name: c.name, fact: c.fact, eye: V(...p.eye), look: V(...p.look), at: V(...p.at) }; });

const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', ...window.garageGL })   // index.html has already opened the canvas;
renderer.capabilities.getMaxAnisotropy();   // asked once here, while the chip is idle: later the page would have to wait for the answer
// The drawing surface keeps one size: resizing it stalls the graphics chip for up to half a second. In motion a share of it is
// drawn and stretched (share), at rest several slightly shifted frames are averaged into one sharp picture (see refine).
// It matches the screen one for one. A larger one slows every frame, even when little of it is used, so it only grows while the reader has zoomed in.
const roomy = (navigator.deviceMemory ?? 8) > 4 && (navigator.hardwareConcurrency ?? 8) > 4;
const fits = (r, most) => Math.min(r, Math.max(Math.min(devicePixelRatio, 1), Math.sqrt(most / (innerWidth * innerHeight))));
const plain = () => fits(Math.min(roomy ? Math.max(devicePixelRatio, 1.25) : devicePixelRatio, 2.5), roomy ? 5e6 : 4e6);
let zoom = 1; const full = () => zoom > 1.1 ? Math.max(plain(), fits(devicePixelRatio * zoom, roomy ? 6e6 : 4e6)) : plain();
// How many of them are used while things move: 0 all, 1 one for one with the screen, 2 and 3 fewer, for weak devices. The garage starts at 1, the car alone at 0.
// It drops a step only after a second of slow frames and climbs only on a fast device, never back and forth. At rest it is always the full sharp picture.
const pace = { garage: { step: 1, slow: 22, stuck: false }, road: { step: 0, slow: 22, stuck: false } };
let still = false, share = 1, now3d = pace.garage;
const ratioOf = p => Math.min(plain(), p.step ? Math.min(devicePixelRatio, 1.5) * [1, 1, .85, .75][p.step] : 9);
function judge(p, ms) {
  p.slow = p.slow * .97 + Math.min(ms, 60) * .03;
  if (p.slow > 34 && p.step < 3) { p.step++; p.stuck = true; p.slow = 22; }
  else if (p.slow < 18 && p.step && !p.stuck) { p.step--; p.slow = 22; }
}
const detail = { value: 1 };   // finer carbon weave while refining
renderer.setPixelRatio(full());
renderer.debug.checkShaderErrors = location.search.includes('debug');   // reading the shader log stalls the first use of each shader
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;
const canvas = renderer.domElement;
canvas.id = 'gl';
canvas.setAttribute('role', 'img');
canvas.setAttribute('aria-label', '3D model of a black carbon Apollo Intensa Emozione in a dark garage');
const scene = new T.Scene();
scene.background = new T.Color(0x050506);
scene.fog = new T.Fog(0x050506, 9, 20);
const camera = new T.PerspectiveCamera(30, 1, .05, 60);
camera.layers.enable(1);

// ---------- light: a studio of soft strips, baked once into an environment map
function studio() {
  const s = new T.Scene(), box = (w, h, d, x, y, z, i, c = 0xffffff) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) }));
    m.position.set(x, y, z); m.lookAt(0, .5, 0); s.add(m);
  };
  s.add(new T.Mesh(new T.BoxGeometry(24, 12, 24), new T.MeshBasicMaterial({ color: 0x0b0c0f, side: T.BackSide })));
  const fl = new T.Mesh(new T.BoxGeometry(22, .1, 22), new T.MeshBasicMaterial({ color: 0x060607 })); fl.position.y = -1; s.add(fl);
  const tube = (x, z, len, i) => { const m = new T.Mesh(new T.BoxGeometry(len, .06, .22), new T.MeshBasicMaterial({ color: new T.Color(0xf4f7ff).multiplyScalar(i) })); m.position.set(x, 4.2, z); s.add(m); };
  tube(1.2, -2.6, 7, 24); tube(-1.2, 1.8, 7, 20); tube(0, 0, 6, 10);
  box(11, 2.2, .1, 1, 2.6, -9, 2.1, 0xe6ecff); box(7, 1.3, .1, 9.5, 3.1, 0, 2.2, 0xe8eeff); box(7, 1.5, .1, -9.5, 2.9, 0, 3.2, 0xf4efe9); box(6, .5, .1, -3, 1.2, -9, 1.2);
  const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, .004).texture; g.dispose(); return t;
}
scene.environment = studio();
const key = new T.SpotLight(0xf2f5ff, 60, 14, .85, .9, 1.7); key.position.set(1.5, 4.4, -3); key.target.position.set(.2, .5, 0); scene.add(key, key.target);
const fill = new T.PointLight(0xf6f7ff, 0, 3.6, 1.55); scene.add(fill);
const AT = { cabin: V(.12, 1.12, -.5), tail: V(-3.7, 1.75, -.7), back: V(-2.5, 2.5, 0), nose: V(2.75, .5, 0) };

// ---------- materials: vertex colour carries baked shadowing, carbon weave is drawn in the shader
function tune(m, weave = 0) {
  m.vertexColors = true;
  m.onBeforeCompile = s => {
    s.uniforms.detail = detail;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vO=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP;varying vec3 vO;uniform float detail;
float twill(vec2 p){vec2 c=floor(p),f=fract(p);float w=mod(c.x+c.y,4.);float warp=step(w,1.5);vec2 g=mix(f.yx,f,warp);float r=sin(g.x*3.14159);return mix(.35,1.,r)*mix(.62,1.,warp);}`)
      .replace('#include <color_fragment>', weave === 'tyre' ? `float rr=length(vP.yz),an=atan(vP.y,vP.z),aw=fwidth(rr)*1.2+.0004;
float ring=0.;ring+=smoothstep(aw,0.,abs(rr-.300)-.0012);ring+=smoothstep(aw,0.,abs(rr-.3085)-.0007);ring+=smoothstep(aw,0.,abs(rr-.334)-.0012);
float ser=smoothstep(.3,.7,.5+.5*sin(an*420.))*step(.3105,rr)*step(rr,.3175)*clamp(1.-fwidth(an)*120.,0.,1.);
float tread=step(.3445,rr);float gx=abs(fract((vP.x+1.43)/.055)-.5);float groove=tread*smoothstep(.09,.05,gx);
diffuseColor.rgb*=1.+.9*ring+.7*ser-.8*groove;` : weave ? `vec3 an=abs(normalize(vO));vec2 q=an.y>an.x&&an.y>an.z?vP.xz:(an.z>an.x?vP.xy:vP.zy);q*=${weave.toFixed(1)};
float fade=clamp(1.2-max(fwidth(q.x),fwidth(q.y))*1.6*detail,0.,1.);float tw=mix(.62,twill(q),fade);diffuseColor.rgb*=.35+tw*1.5;` : '')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (weave && weave !== 'tyre' ? '\nroughnessFactor=mix(roughnessFactor,roughnessFactor*(1.35-.6*tw),fade);' : ''))
      .replace('#include <aomap_fragment>', `float ao=vColor.r;float sao=clamp(ao*1.35-.08,0.,1.);float px=length(fwidth(vP))*detail;sao*=mix(mix(.1,1.,smoothstep(1.6,5.,.0045/max(px,1e-5))),1.,vColor.g);
reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=mix(.35,1.,ao);reflectedLight.indirectSpecular*=sao;reflectedLight.directSpecular*=sao;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=sao;clearcoatSpecularDirect*=sao;
#endif`);
  };
  m.customProgramCacheKey = () => 'w' + weave;
  return m;
}
const std = (o, w) => tune(new T.MeshStandardMaterial({ side: T.DoubleSide, ...o }), w);
const phy = (o, w) => tune(new T.MeshPhysicalMaterial({ side: T.DoubleSide, ...o }), w);
// same weave for parts without baked shadowing
const phyPlain = o => { const m = phy(o, 420), f = m.onBeforeCompile; m.vertexColors = false; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('float ao=vColor.r;', 'float ao=1.;').replace('1.,vColor.g)', '1.,1.)'); }; m.customProgramCacheKey = () => 'plain'; return m; };
const MATS = {
  paint: phy({ color: 0x17181b, metalness: .55, roughness: .42, clearcoat: 1, clearcoatRoughness: .035 }, 210),
  carbon: phy({ color: 0x141517, metalness: .45, roughness: .5, clearcoat: .55, clearcoatRoughness: .22 }, 210),
  doorcard: phy({ color: 0x101013, metalness: 0, roughness: .86, specularIntensity: .3 }),
  trim: std({ color: 0x1d1e22, metalness: .15, roughness: .62 }, 210),
  black: std({ color: 0x0c0c0e, metalness: .1, roughness: .7 }),
  red: std({ color: 0x9c0a10, metalness: 0, roughness: .62 }),
  grip: std({ color: 0x0b0b0c, roughness: .85 }),
  display: std({ color: 0x1b1c1f, metalness: .5, roughness: .4 }),
  airbox: phy({ color: 0x16171a, metalness: .5, roughness: .4, clearcoat: .8, clearcoatRoughness: .1 }, 210),
  exhaust: std({ color: 0xa88f78, metalness: 1, roughness: .27 }),
  metal: std({ color: 0x85888d, metalness: .95, roughness: .36 }),
  chrome: std({ color: 0x9a9da2, metalness: 1, roughness: .22 }),
  mesh: std({ color: 0x0a0a0b, metalness: .4, roughness: .6 }),
  badge: std({ color: 0xc9ccd0, metalness: 1, roughness: .25 }),
  glass: phy({ color: 0x06080a, metalness: 0, roughness: .03, clearcoat: 1, transparent: true, opacity: .42, depthWrite: false }),
  frit: phy({ color: 0x050607, roughness: .1, transparent: true, opacity: .12, depthWrite: false }),
  clear: phy({ color: 0x20242a, emissive: 0xcfe0ff, emissiveIntensity: 0, roughness: .02, clearcoat: 1, transparent: true, opacity: .3, depthWrite: false }),
  lamp: std({ color: 0xffffff, emissive: 0xdfeaff, emissiveIntensity: 2.4, roughness: .3 }),
  tail: std({ color: 0x5a0306, emissive: 0xff1410, emissiveIntensity: .7, roughness: .25 }),
  redglass: phy({ color: 0x5c0508, emissive: 0x9c0504, emissiveIntensity: .35, roughness: .08, clearcoat: 1 }),
  spring: std({ color: 0xa50d10, metalness: .35, roughness: .34 }),
  hose: std({ color: 0x1b1c1f, metalness: .35, roughness: .5 }),
  tank: std({ color: 0x1a1b1e, metalness: .25, roughness: .48 }),
  plenum: phy({ color: 0x16171a, metalness: .5, roughness: .4, clearcoat: .9, clearcoatRoughness: .08 }, 210),
  tyre: std({ color: 0x131314, roughness: .74 }, 'tyre'),
  rim: phy({ color: 0x17181a, metalness: .85, roughness: .34, clearcoat: .6, clearcoatRoughness: .15 }),
  nut: std({ color: 0xa50c10, metalness: .7, roughness: .32 }),
};

// doors: carbon outside, dark fabric on the inner face
MATS.doorpaint = phy({ color: 0x17181b, metalness: .55, roughness: .42, clearcoat: 1, clearcoatRoughness: .035 }, 210);
{
  const f = MATS.doorpaint.onBeforeCompile;
  MATS.doorpaint.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', 'if(!gl_FrontFacing){diffuseColor.rgb=vec3(.0045,.0045,.0052);metalnessFactor=0.;roughnessFactor=.92;}\n#include <lights_physical_fragment>\nif(!gl_FrontFacing){material.clearcoat=0.;material.specularColor*=.22;material.specularF90=.25;}'); };
  MATS.doorpaint.customProgramCacheKey = () => 'doorpaint';
}
MATS.exhaustPlain = new T.MeshStandardMaterial({ color: 0xa88f78, metalness: 1, roughness: .27 });

// ---------- garage shell
// tiling concrete texture, made once: r broad cloud, g fine grain, b speckle
function concrete() {   // the numbers come from carfile.js, made beside the page
  const t = new T.DataTexture(null, 512, 512); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; return t;
}
const stone = async () => { const d = await carFile.stone ?? (await import('./carfile.js?v=1')).concrete(); grain.value.image = { data: d, width: 512, height: 512 }; grain.value.needsUpdate = true; };
const grain = { value: concrete() };
const dims = {}, MIRROR = 512; let mirror, redraw = true;
function shell() {
  const floor = new Reflector(new T.PlaneGeometry(30, 22), {
    textureWidth: MIRROR, textureHeight: MIRROR, clipBias: .001, multisample: 0,
    shader: {
      uniforms: { dim: { value: 1 }, shine: { value: 1 }, fade: { value: 9 }, beam: { value: 0 }, grain: { value: null }, color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: 'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;void main(){vUv=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float dim;uniform float shine;uniform float fade;uniform float beam;uniform sampler2D tDiffuse;uniform sampler2D grain;varying vec4 vUv;varying vec3 vW;
void main(){vec2 p=vW.xz;vec3 gr=texture2D(grain,p*.2).rgb;float c=gr.r,g=texture2D(grain,p*.31).g,sp=texture2D(grain,p*.9).b;
vec3 d=vec3(.020,.0205,.022)*(.55+.9*c)*(.8+.35*g)*(.92+.16*sp);
float pool=exp(-dot(p*vec2(.24,.34),p*vec2(.24,.34)));d*=.35+2.3*pool;
vec3 v=normalize(cameraPosition-vW);float fr=.05+.95*pow(1.-max(v.y,0.),4.);
vec2 uv=vUv.xy/vUv.w;float r=.0016+.0075*smoothstep(.35,.7,c);vec3 s=vec3(0.);float W=0.;float lod=log2(float(textureSize(tDiffuse,0).x)*r*2.1);
for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++){float w=exp(-float(i*i)*.5-float(k*k)*.4);s+=min(textureLod(tDiffuse,uv+vec2(float(i)*1.6,float(k)*2.6)*r,lod).rgb,vec3(3.))*w;W+=w;}
s/=W;
// soft contact shadow under the car and tyres
vec2 e=abs(p)-vec2(2.1,.72);float sd=length(max(e,0.))+min(max(e.x,e.y),0.);float sh=1.-.93*smoothstep(.55,-.25,sd);
vec2 w=abs(p)-vec2(1.348,.86);float t=1.-.75*exp(-dot(w*vec2(5.,6.),w*vec2(5.,6.)));
d*=dim;for(int i=0;i<2;i++){vec2 b=p-vec2(2.35,i==0?.7:-.7);float a=max(b.x,0.);float wd=.22+a*.34;d+=beam*vec3(.80,.9,1.)*.16*smoothstep(0.,.9,b.x)*exp(-a*.55)*exp(-b.y*b.y/(wd*wd))*(.7+.5*c);}
vec3 o=d*sh*t+shine*s*(.16+.75*fr)*mix(.55,1.,sh);
float f=smoothstep(fade,fade+10.,length(vW-cameraPosition));gl_FragColor=vec4(mix(o,vec3(.0015),f),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    },
  });
  floor.rotation.x = -Math.PI / 2; floor.renderOrder = 2;   // drawn after the car, so hidden floor costs nothing
  // the floor's reflection is soft: it is redrawn on every third frame
  const reflect = floor.onBeforeRender;
  floor.onBeforeRender = (...a) => { if (redraw) reflect.apply(floor, a); }; dims.floor = floor.material.uniforms; dims.floor.grain.value = grain.value;
  mirror = floor.getRenderTarget(); mirror.texture.generateMipmaps = true; mirror.texture.minFilter = T.LinearMipmapLinearFilter;
  scene.add(floor);
  const wall = new T.ShaderMaterial({
    uniforms: { dim: { value: 1 }, grain },
    vertexShader: 'varying vec3 vW;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float dim;uniform sampler2D grain;varying vec3 vW;varying vec2 vU;
void main(){vec2 p=vec2(vW.x+vW.z,vW.y);float c=texture2D(grain,p*vec2(.11,.17)).r,g=texture2D(grain,p*.2).g;
vec2 q=abs(fract(p/vec2(2.4,1.6))-.5);float j=smoothstep(.5,.494,q.x)*smoothstep(.5,.491,q.y);
float l=exp(-pow((vW.y-2.4)*.85,2.))*.9+.12;
vec3 o=vec3(.034,.036,.041)*(.45+1.*c)*(.8+.4*g)*mix(.35,1.,j)*l*exp(-abs(vW.x)*.13);
gl_FragColor=vec4(o*dim,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  dims.wall = wall.uniforms;
  for (const [z, ry] of [[4.6, Math.PI], [-9, 0]]) { const w = new T.Mesh(new T.PlaneGeometry(26, 4.6), wall); w.position.set(0, 2.3, z); w.rotation.y = ry; w.renderOrder = 1; scene.add(w); }
  for (const x of [-9, 10]) { const w = new T.Mesh(new T.PlaneGeometry(14, 4.6), wall); w.position.set(x, 2.3, -2.2); w.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; w.renderOrder = 1; scene.add(w); }
  const tube = new T.MeshBasicMaterial({ color: new T.Color(0xeef3ff).multiplyScalar(5), fog: false }), rail = new T.MeshStandardMaterial({ color: 0x08080a, roughness: .7 });
  dims.tube = tube;
  for (const [x, z] of [[2.7, 4.35], [-2.7, 4.35]]) {
    const t = new T.Mesh(new T.CapsuleGeometry(.022, 3.6, 4, 10), tube); t.rotation.z = Math.PI / 2; t.position.set(x, 2.36, z);
    const r = new T.Mesh(new T.BoxGeometry(3.9, .07, .13), rail); r.position.set(x, 2.42, z); scene.add(t, r);
  }
  // tool cabinet
  const steel = new T.MeshStandardMaterial({ color: 0x15161a, metalness: .6, roughness: .42 }), lip = new T.MeshStandardMaterial({ color: 0x6d7076, metalness: 1, roughness: .3 });
  const cab = new T.Group(), b = (w, h, d, x, y, z, m) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), m); k.position.set(x, y, z); cab.add(k); };
  for (let i = 0; i < 2; i++) { b(1.25, 1.02, .55, i * 1.3, .6, 0, steel); for (let r = 0; r < 5; r++) { b(1.17, .165, .02, i * 1.3, .2 + r * .19, -.28, steel); b(1.0, .014, .03, i * 1.3, .26 + r * .19, -.297, lip); } }
  b(2.65, .05, .6, .65, 1.14, 0, lip); cab.position.set(3.6, 0, 4.1); scene.add(cab);
}

// ---------- car
// one mesh per material and tag: every separate mesh costs processor time on every frame
function pack(group) {
  group.updateMatrixWorld(true);
  const back = group.matrixWorld.clone().invert(), by = new Map();
  group.traverse(o => {
    if (!o.isMesh || o.userData.own || o.userData.keep) return;
    for (let p = o; p !== group; p = p.parent) if (p === parts.v12 || spins.some(([t]) => t === p)) return;
    const g = o.geometry, k = [o.material.uuid, o.userData.tag, o.userData.under, o.layers.mask, o.renderOrder, !!g.index, Object.entries(g.attributes).map(([n, a]) => n + a.itemSize + a.array.constructor.name + a.normalized).sort()].join();
    (by.get(k) || by.set(k, []).get(k)).push(o);
  });
  for (const l of by.values()) {
    if (l.length < 2) continue;
    const geo = mergeGeometries(l.map(o => { const g = o.geometry.clone().applyMatrix4(back.clone().multiply(o.matrixWorld)); g.clearGroups(); return g; }));
    if (!geo) continue;
    const m = new T.Mesh(geo, l[0].material); Object.assign(m.userData, l[0].userData); m.visible = l[0].visible; m.layers.mask = l[0].layers.mask; m.renderOrder = l[0].renderOrder;
    for (const o of l) { o.removeFromParent(); for (const c of [...o.children]) if (c.isMesh && !l.includes(c)) group.attach(c); }
    group.add(m);
  }
}
const LAMP = { x: 2.02, y: .53, z: .72 }, glows = [];
const lockFinish = {   // the lock on the door sill
  plate: new T.MeshPhysicalMaterial({ color: 0x8e070c, metalness: .8, roughness: .38, clearcoat: .35, clearcoatRoughness: .22 }), bolt: new T.MeshStandardMaterial({ color: 0xc6c9ce, metalness: 1, roughness: .24 }), steel: new T.MeshStandardMaterial({ color: 0x9a9da3, metalness: 1, roughness: .32 }),
  dark: new T.MeshStandardMaterial({ color: 0x0b0b0d, metalness: .3, roughness: .6 }), grip: phyPlain({ color: 0x17181b, metalness: .45, roughness: .4, clearcoat: 1, clearcoatRoughness: .06 }), tray: phyPlain({ color: 0x25262a, metalness: .4, roughness: .45, clearcoat: .8, clearcoatRoughness: .1 }), line: new T.MeshStandardMaterial({ color: 0xc40c12, roughness: .45 }),
};
const indoors = [];   // cabin detail nobody can see while the car is shut
const hinge = {}, parts = {}, sub3d = {};
const toggle = $('#toggle');
// a worker draws the steering wheel and dash while the page does the rest, and the hidden parts once it is told to go on (see prepare)
let crew = null; const cabinMade = new Promise(done => {
  try { crew = new Worker(new URL('./parts-worker.js?v=7', import.meta.url), { type: 'module' }); } catch { return done(null); }
  const none = () => { crew = null; done(null); }; crew.onerror = none; const late = setTimeout(() => { crew?.terminate(); none(); }, 12000); crew.onmessage = e => { clearTimeout(late); done(e.data.cabin); };
});
function cabinFrom(list, mats) {
  if (!list) return buildCabin(T, mats);
  const g = new T.Group(), lit = {};
  for (const p of list) {
    const geo = new T.BufferGeometry(); for (const [n, a, size] of p.attributes) geo.setAttribute(n, new T.BufferAttribute(a, size)); if (p.index) geo.setIndex(new T.BufferAttribute(p.index, 1));
    const m = mats[p.key] ?? (lit[p.key] = labelled(T, p.key)), o = new T.Mesh(geo, m); o.position.fromArray(p.at); o.quaternion.fromArray(p.turn); if (p.keep) o.userData.keep = true; g.add(o);
  }
  g.userData.lit = [lit.face, lit.dash, lit.badge]; return g;
}
const breath = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });   // lets the page breathe between two pieces of work
async function car() {
  // everything the file does not hold is made while it is on its way
  // index.html starts this download first thing and looks after it; a worker unpacks it (carfile.js)
  carFile.on = f => progress(.12 + .6 * f); const file = carFile.done;
  file.catch(() => {});
  const root = new T.Group(), sub = sub3d;
  const grp = (n, x, y, z) => { const p = new T.Group(); p.position.set(x, y, z); root.add(p); const c = new T.Group(); c.position.set(-x, -y, -z); p.add(c); sub[n] = c; hinge[n] = p; };
  grp('body', 0, 0, 0); grp('doorL', 0, 1.13, -.1); grp('doorR', 0, 1.13, .1); grp('cover', -.32, 1.12, 0);
  const lining = new T.MeshPhysicalMaterial({ color: 0x101013, roughness: .9, specularIntensity: .3, sheen: .2, sheenRoughness: .6, sheenColor: new T.Color(0x30303a), side: T.DoubleSide }), thread = new T.MeshStandardMaterial({ color: 0xa50a10, roughness: .7 });
  for (const [d, s] of [['doorL', -1], ['doorR', 1]]) { const l = buildDoorLining(T, s, { lining, stitch: thread }); l.traverse(x => x.userData.tag = 'lining'); sub[d].add(l); }
  const m = o => new T.MeshStandardMaterial(o);
  const metals = {
    cast: m({ color: 0x34363a, metalness: .75, roughness: .55 }), alloy: m({ color: 0x8d9095, metalness: 1, roughness: .33 }), cover: m({ color: 0x7c0b0e, metalness: .35, roughness: .42 }),
    black: m({ color: 0x0d0d0f, roughness: .5 }), accent: m({ color: 0x2b2d31, metalness: .6, roughness: .4 }), bolt: m({ color: 0xc2c5ca, metalness: 1, roughness: .24 }), loom: m({ color: 0x0b0b0c, roughness: .75 }), exhaust: MATS.exhaustPlain,
  };
  parts.v12 = new T.Group(); sub.body.add(parts.v12);
  await breath();
  const cabinMats = {
    leather: new T.MeshPhysicalMaterial({ color: 0xa50a10, roughness: .5, sheen: .4, sheenRoughness: .5, sheenColor: new T.Color(0xff6a60) }), suede: m({ color: 0x0b0b0c, roughness: .95 }), stitch: m({ color: 0x2a0204, roughness: .8 }),
    carbon: phyPlain({ color: 0x121316, metalness: .45, roughness: .42, clearcoat: 1, clearcoatRoughness: .05 }), chrome: m({ color: 0xc9ccd0, metalness: 1, roughness: .2 }), gloss: m({ color: 0x060607, roughness: .15 }), dark: m({ color: 0x0c0c0e, metalness: .4, roughness: .5 }), anod: m({ color: 0xb00c10, metalness: .85, roughness: .24 }),
  };
  const more = buildExtras(T, phyPlain({ color: 0x121316, metalness: .45, roughness: .42, clearcoat: 1, clearcoatRoughness: .05 }));
  for (const k of ['body', 'doorL', 'doorR']) sub[k].add(more[k]);
  hidden.of = k => k.startsWith('engine:') ? metals[k.slice(7)] : more.materialOf(k); hidden.left = [engineItem(T), ...more.later];
  await breath(); const cab = cabinFrom(await cabinMade, cabinMats); cab.traverse(o => { o.layers.set(1); o.userData.tag = 'cabin'; }); sub.body.add(cab);
  parts.lit = [...cab.userData.lit, ...more.lit].map(x => [x, x.color.clone()]);
  const silver = mirrorMaterial(T); parts.lit.push([silver, silver.color.clone()]);
  for (const [d, s] of [['doorL', -1], ['doorR', 1]]) { const l = buildMirrorGlass(T, s, silver); l.userData = { own: true, tag: 'mirror' }; l.position.set(...mirrorSpot(s)); sub.body.add(l); }
  for (const z of [-1, 1]) for (const m of [...buildLock(T, z, lockFinish).children]) { m.userData = { own: true, tag: 'handles' }; m.layers.set(1); sub.body.add(m); }
  await breath();
  for (const k of ['body', 'doorL', 'doorR']) pack(sub[k]);
  root.traverse(o => { if (o.isMesh && !o.userData.own) o.geometry = weld(T, o.geometry); if (o.isMesh && /^(vents|switches|cups|lining)$/.test(o.userData.tag)) indoors.push(o); });
  const quiet = p => p.catch(() => {}); quiet(renderer.compileAsync(root, camera, scene)); renderer.setRenderTarget(mirror); quiet(renderer.compileAsync({ traverse: f => root.traverse(x => { if (x.layers.mask & 1) f(x); }), traverseVisible() {} }, camera, scene)); renderer.setRenderTarget(null);
  await stone(); const list = await file;
  const wheel = new T.Group(), meshes = [];
  const coverLining = phyPlain({ color: 0x1b1d20, roughness: .72, metalness: .15 });   // the lining under the raised cover, without the baked shadow: that is patchy
  for (const p of list) {
    const g = new T.BufferGeometry(), box = new T.Box3(new T.Vector3(...p.box), new T.Vector3(...p.box.slice(3))), o = new T.Mesh(g); o.name = p.name; meshes.push(o);
    g.setAttribute('position', new T.BufferAttribute(p.position, 3)); g.setAttribute('normal', new T.BufferAttribute(p.normal, 4, true)); g.setAttribute('color', new T.BufferAttribute(p.color, 4, true)); g.setIndex(new T.BufferAttribute(p.index, 1));
    g.boundingBox = box; g.boundingSphere = new T.Sphere(box.getCenter(new T.Vector3()), box.min.distanceTo(box.max) / 2);
  }
  for (const o of meshes) {
    let n = o; while (!n.name.includes('.') && !/^(body|door|cover|wheel)/.test(n.name) && n.parent) n = n.parent;
    const [, a, b] = n.name.match(/^(body|doorL|doorR|cover|wheel)\.?(.+)$/);
    o.userData.own = true; const k = b.replace(/_\d+$/, ''); o.material = MATS[k === 'paint' && a.startsWith('door') ? 'doorpaint' : k]; o.frustumCulled = a !== 'body';
    o.renderOrder = o.material.transparent ? 2 : b === 'paint' ? -2 : b === 'trim' || b === 'black' || b === 'metal' ? 0 : -1;
    o.userData.tag = a === 'body' || a === 'wheel' ? k : a + ':' + k;
    if (a === 'body' && /^(trim|black|metal|frit|badge|display|grip|hose|tank|spring|plenum|airbox|mesh)$/.test(b)) o.layers.set(1);
    if (a === 'cover' && k === 'carbon') {
      o.material = coverLining;
      // the right half of the plate behind the engine came attached to the cover and swung up with it: it goes back on the body, like the left half
      const g = o.geometry, q = g.attributes.position, count = g.index ? g.index.count : q.count, stay = [], plate = [], at = i => g.index ? g.index.getX(i) : i;
      for (let i = 0; i < count; i += 3) { const t = [at(i), at(i + 1), at(i + 2)]; (t.every(v => Math.abs(q.getX(v) + .37) < .015) ? plate : stay).push(...t); }
      if (plate.length) {
        const half = new T.BufferGeometry(); for (const n in g.attributes) half.setAttribute(n, g.attributes[n].clone()); half.setIndex(plate); g.setIndex(stay);
        const c = half.attributes.color; if (c) for (let i = 0; i < c.count; i++) { c.setX(i, .12); c.setY(i, 0); }
        const m = new T.Mesh(half, MATS.metal); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.userData = { own: true, tag: 'metal' }; m.layers.set(1); sub.body.add(m);
      }
    }
    if (a === 'body' && k === 'metal') {   // the plate behind the engine: its baked highlight mask is patchy, keep it evenly dark
      const c = o.geometry.attributes.color, q = o.geometry.attributes.position;
      if (c) for (let i = 0; i < c.count; i++) if (q.getX(i) > -.62 && q.getX(i) < -.36 && q.getY(i) > .6 && Math.abs(q.getZ(i)) > .12) { c.setX(i, .12); c.setY(i, 0); }
    }
    if (o.material === MATS.doorpaint) {   // the side mirrors stay on the car when the doors go up
      const s = a === 'doorL' ? -1 : 1, { mirror: m, cap } = takeMirror(T, o, s);
      m.userData = { own: true, tag: 'mirror' }; m.position.set(...mirrorSpot(s)); m.renderOrder = o.renderOrder; sub.body.add(m);
      cap.userData = { own: true, tag: o.userData.tag }; cap.renderOrder = o.renderOrder; sub[a].add(cap);
    }
    if (a === 'body' && /^(trim|black|carbon)$/.test(k)) { const r = takeLock(T, o); if (r) { const m = new T.Mesh(r, lockFinish.bolt); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.layers.set(1); m.userData = { own: true, tag: 'handles' }; sub.body.add(m); } }
    (a === 'wheel' ? wheel : sub[a]).add(o);
  }
  list.length = 0;   // the arrays live in the car now
  // brake: drilled disc, hat and caliper
  const disc = new T.MeshStandardMaterial({ color: 0x77797d, metalness: .8, roughness: .36 }), cal = new T.MeshPhysicalMaterial({ color: 0xa3070c, roughness: .35, clearcoat: 1 }), dark = new T.MeshStandardMaterial({ color: 0x0a0a0b });
  const sh = new T.Shape().absarc(0, 0, .218, 0, Math.PI * 2), hole = (r, a, q, n = 10) => sh.holes.push(new T.Path(Array.from({ length: n }, (_, i) => new T.Vector2(Math.cos(a) * r + Math.cos(-i / n * Math.PI * 2) * q, Math.sin(a) * r + Math.sin(-i / n * Math.PI * 2) * q))));
  hole(0, 0, .1, 48); for (let i = 0; i < 48; i++) hole(.132 + (i % 4) * .021, i * Math.PI / 24, .0042);
  const dg = new T.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false, curveSegments: 48 }), hat = new T.CylinderGeometry(.1, .1, .04, 40).rotateX(Math.PI / 2);
  const cs = new T.Shape(); cs.absarc(0, 0, .238, -.6, .6); cs.absarc(0, 0, .15, .56, -.56, true);
  const cg = new T.ExtrudeGeometry(cs, { depth: .085, bevelSize: .011, bevelThickness: .011, bevelSegments: 5, curveSegments: 28 });
  const pc = new T.CylinderGeometry(.021, .023, .012, 32).rotateX(Math.PI / 2), pn = new T.CylinderGeometry(.007, .007, .008, 6).rotateX(Math.PI / 2);
  for (const [x, z] of [[1.348, 1], [1.348, -1], [-1.348, 1], [-1.348, -1]]) {
    const w = new T.Group(), k = wheel.clone(), hold = new T.Group();
    k.position.x = 1.305; hold.add(k); hold.rotation.y = -Math.PI / 2; const turn = new T.Group(); turn.add(hold); w.add(turn); spins.push([turn, z < 0 ? -1 : 1]);
    const d = new T.Mesh(dg, disc), ht = new T.Mesh(hat, dark), c = new T.Mesh(cg, cal);
    for (const a of [-.36, 0, .36]) { const q = new T.Mesh(pc, cal); q.position.set(Math.cos(a) * .197, Math.sin(a) * .197, .1); c.add(q); }
    for (const a of [-.54, .54]) { const q = new T.Mesh(pn, disc); q.position.set(Math.cos(a) * .197, Math.sin(a) * .197, .099); c.add(q); }
    const back = new T.Mesh(new T.CircleGeometry(.215, 48), dark); back.position.z = -.14; w.add(back);
    d.position.z = -.135; ht.position.z = -.115; c.position.z = -.165; c.rotation.z = (x > 0) === (z > 0) ? Math.PI * .95 : .05; w.add(d, ht, c);
    for (const q of [d, ht, c]) q.traverse(y => y.userData.tag = 'brake-' + (x > 0 ? 'f' : 'r') + (z < 0 ? 'l' : 'r'));
    pack(w); w.position.set(x, .355, z * .97); if (z < 0) w.rotation.y = Math.PI;
    root.add(w);
  }
  root.traverse(o => { if (o.isMesh && !o.userData.own) o.geometry = weld(T, o.geometry); });
  // headlights: glow, and a beam each
  const glow = new Uint8Array(256 * 256 * 4), stops = [[0, 1], [.05, .9], [.13, .34], [.32, .1], [.65, .025], [1, 0]];
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const r = Math.min(1, Math.hypot(x - 127.5, y - 127.5) / 128), i = Math.min(4, stops.filter(q => q[0] <= r).length - 1), [a, u] = stops[i], [b, v] = stops[i + 1];
    glow.set([226, 238, 255, Math.round(255 * (u + (v - u) * (r - a) / (b - a)))], (y * 256 + x) * 4);
  }
  const map = new T.DataTexture(glow, 256, 256); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true; map.colorSpace = T.SRGBColorSpace;
  for (const z of [-1, 1]) {
    const mk = (w, h, y, x) => { const g = new T.Sprite(new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0, fog: false })); g.scale.set(w, h, 1); g.position.set(x, y, z * LAMP.z); g.visible = false; root.add(g); return g; };
    glows.push([mk(1.15, 1.15, LAMP.y, LAMP.x), .95], [mk(3.4, .13, LAMP.y, LAMP.x), .55], [mk(.26, .26, LAMP.y, LAMP.x), 1]);
  }
  scene.add(root); carRoot = root;
  room = scene.children.filter(o => o !== root && !o.isLight && o !== key.target);
  shade = new T.Mesh(new T.PlaneGeometry(5.07 * 1024 / 760, 5.07 * 512 / 760).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.TextureLoader().load(new URL('./img/shadow.webp', import.meta.url).href, wake), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  shade.position.set(-.02, .012, 0); shade.visible = false; scene.add(shade);
}

// ---------- parts nobody can see at first. What sits under the bodywork shows in its own see-through view only; the engine and the
// cabin detail show once the doors open. A worker draws them while the car arrives; one that is asked for earlier is built on the spot.
const hidden = { left: [], of: null, ready: [], started: false, worker: false }, SOON = ['engine', 'vents', 'switches', 'cups'];
function fit(p) {
  const under = p.tag.startsWith('x:'), o = new T.Mesh(p.geo, hidden.of(p.key)); o.userData = { tag: p.tag, under }; o.visible = !under; o.layers.set(1); o.renderOrder = o.material.transparent ? 2 : 0;
  (p.where === 'engine' ? parts.v12 : sub3d[p.where]).add(o);
  if (!under && p.where !== 'engine') { indoors.push(o); o.visible = indoors[0].visible; }
  if (xrayLive) glassify(xrayLive);
  if (xrayLive || (o.visible && (p.where !== 'engine' || parts.v12.visible))) dirty = 2;   // a part nobody can see must not disturb the sharp picture
  return o;
}
// ready its programs beside the page, then hand its surface over in a quiet moment
function shelve(o) { if (o.material.map?.image) renderer.initTexture(o.material.map); renderer.compileAsync(o, camera, scene).catch(() => {}).then(() => { queue.unshift([o]); if (!o.userData.under) queue.push([o, true]); }); }
// the parts a view is about to show
function need(tags) {
  const due = hidden.ready.filter(p => tags.includes(p.tag)), late = hidden.left.filter(l => tags.includes(l.tag) && !(l.soon && hidden.worker));   // the worker is about to bring those
  if (!due.length && !late.length) return;
  hidden.ready = hidden.ready.filter(p => !due.includes(p)); hidden.left = hidden.left.filter(l => !late.includes(l));
  for (const p of due) fit(p); for (const l of late) for (const p of l.build()) fit(p);
}
function prepare() {
  if (hidden.started) return; hidden.started = true;
  const w = crew; if (!w) return;
  const end = () => { hidden.worker = false; w.terminate(); if (o > 0 || current) need(SOON); };
  hidden.worker = true; w.onerror = end; setTimeout(() => { if (hidden.worker) end(); }, 20000);
  w.onmessage = ({ data: d }) => {
    if (!d) return end();
    const l = hidden.left.find(l => l.id === d.id); if (!l) return;   // already built on request
    hidden.left = hidden.left.filter(x => x !== l);
    for (const p of d.pieces) {
      const geo = new T.BufferGeometry(); for (const [n, a, size] of p.attributes) geo.setAttribute(n, new T.BufferAttribute(a, size)); if (p.index) geo.setIndex(new T.BufferAttribute(p.index, 1));
      const piece = { where: l.where, tag: l.tag, key: p.key, geo }; if (l.soon) shelve(fit(piece)); else hidden.ready.push(piece);
    }
  }; w.postMessage('go');
}

// ---------- x-ray: the car turns into a glass shell and the chosen product stays solid
let glassOnly = null;   // tags that turn to glass when only a panel should, not the whole car
let carRoot = null, xray = null, xrayK = 0, xrayLive = null;
const ghost = new T.ShaderMaterial({
  uniforms: { k: { value: 0 }, thin: { value: 1 } }, blending: T.CustomBlending, depthWrite: false, side: T.DoubleSide,
  vertexShader: 'varying vec3 vN;varying vec3 vV;void main(){vec4 w=modelViewMatrix*vec4(position,1.);vV=-w.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*w;}',
  fragmentShader: `uniform float k;uniform float thin;varying vec3 vN;varying vec3 vV;
void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float rim=pow(f,2.4);
vec3 c=mix(vec3(.07,.075,.085),vec3(.62,.7,.82)*(.35+.9*rim),k);float a=mix(1.,(.014+.3*rim)*thin,k);gl_FragColor=vec4(c,a);}`,
});
// tags: what stays solid, or null for the car as it is
function glassify(tags) {
  if (!carRoot) return;
  carRoot.traverse(o => {
    if (!o.isMesh) return;
    const u = o.userData; u.mat ??= o.material; u.ro ??= o.renderOrder;
    const solid = !tags || (glassOnly ? !glassOnly.includes(u.tag) : tags.includes(u.tag));
    o.material = solid ? u.mat : ghost;
    o.renderOrder = !tags ? u.ro : solid ? (u.mat.transparent ? 6 : 5) : 3;
    if (u.under) o.visible = !!tags?.includes(u.tag);
  });
  xrayLive = tags;
}
function setXray(tags) { if (tags) need(tags); xray = tags; if (tags && xrayK > 0) glassify(tags); wake(); }

// ---------- the ride: past the garage the room goes and the car alone floats over the page
// r: { k: 0 nose-on in the garage to 1 on its way, yaw, phi, roll (degrees), px: length of the car on screen, x, y: its centre as a share of the screen, day, lamps, floor }
let ride = null, goal = null, room = null, shade = null; const DARK = scene.background, RIDE_FOV = 24, MID = V(-.02, .5, 0);
export function travel(r) {
  if (!room) return;
  if (r?.k !== undefined && current) back();   // leaving the garage ends the close-up and the x-ray
  goal = r; wake();
}
const spins = [], LIMIT = (v, m) => Math.max(-m, Math.min(m, v));
// the car has weight: it eases towards where the page wants it, and leans a little while it catches up
function settle() {
  if (goal === ride && !ride?.live) return;
  const riding = goal?.k !== undefined, was = ride?.k !== undefined;
  if (!riding && (!was || ride.k < .004)) ride = goal;
  else {
    const g = riding ? goal : { ...ride, k: 0, day: 0, lamps: 1, floor: 1 };
    if (!was) ride = { ...g, k: goal.k < 1 ? 0 : 1, day: goal.k < 1 ? 0 : 1, lean: 0, dip: 0 };
    const slow = 1 - Math.exp(-6.5 * dt), quick = 1 - Math.exp(-15 * dt), n = { ...g }; let live = false;
    for (const f of ['k', 'yaw', 'phi', 'roll', 'px', 'x', 'y', 'day', 'lamps', 'wheel']) {
      const a = ride[f] ?? g[f], d = g[f] - a, near = f === 'px' ? .4 : f === 'yaw' ? .08 : f === 'phi' || f === 'roll' ? .04 : .0006;
      if (Math.abs(d) < near || calm) n[f] = g[f]; else { n[f] = a + d * (f === 'y' || f === 'wheel' ? quick : slow); live = true; }
    }
    const lag = LIMIT((g.y - n.y) * 60, 6), pull = LIMIT((g.x - n.x) * -26, 5) - LIMIT((g.wheel - n.wheel) * .9, 1.6);
    n.dip = ride.dip + (lag - ride.dip) * slow; n.lean = ride.lean + (pull - ride.lean) * slow;
    if (Math.abs(n.dip) + Math.abs(n.lean) > .05) live = true;
    n.live = live; ride = n; if (riding && !live) goal = ride;
  }
  const out = ride?.k !== undefined;
  if (out !== !room[0].visible) { for (const o of room) o.visible = !out; shade.visible = out; scene.background = out ? null : DARK; }
  if (out) for (const [s, dir] of spins) s.rotation.z = -dir * ride.wheel / .355;
  const half = out ? ride.px * .62 / vh : 0; if (out) ride.off = ride.k >= 1 && (ride.y < -half || ride.y > 1 + half || ride.x > 1 + ride.px * .56 / vw);
  drawn = false; wake();
}
function rideShot(r) {
  const rad = Math.PI / 180, d = 5.07 * vh / (2 * Math.tan(RIDE_FOV * rad / 2) * r.px), eye = MID.clone().add(V(0, 0, 0).setFromSphericalCoords(d, LIMIT(r.phi + r.dip - 48, 42) * rad + 48 * rad, (r.k < 1 ? r.home : r.yaw) * rad));
  const to = { eye, look: MID.clone(), sx: .5 - r.x, sy: .5 - r.y, fov: RIDE_FOV, roll: (r.roll + r.lean) * rad };
  if (r.k >= 1) return to;
  const s = mix(nose(), to, r.k), a = new T.Spherical().setFromVector3(s.eye.clone().sub(s.look)); a.theta += r.k * Math.PI * 2; s.eye.setFromSpherical(a).add(s.look); return s;
}

// ---------- the scroll: 0 closed, 1 open, 2 interior, 3 nose-on in the dark
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10); };
let j = 0, jFrom = 0, jTo = 0, j0 = 0, jMs = 2600, scrub = null, o = 0, dirty = 3, dark = 0, night = false, chapter = -1, flash = 0, flashTo = 0;
const wake = () => { dirty = 3; };
const TEXT = [
  ['Step inside the garage', 'Scroll to open the car and look around, or drag to turn it.', 'Open the car'],
  ['Step inside the garage', 'Pick a category on the car, or keep scrolling.', 'Close the car'],
  ['The interior', 'Red seats fixed to a bare carbon tub, facing a racing wheel.', 'Back to car'],
  ['', '', 'Back to car'],
  ['All the way round', 'Keep scrolling to step inside.', 'Back to car'],
];
function label() {
  const at = scrub ?? jTo, c = at > 2.5 ? 3 : at > 1.5 ? 2 : at > .5 ? walkTo > .25 && !current ? 4 : 1 : 0;
  if (c === chapter) return;
  const was = chapter; chapter = c; sync(); toggle.textContent = TEXT[c][2]; document.body.classList.toggle('finale', c === 3);
  const box = $('#intro'), put = () => { box.firstElementChild.textContent = TEXT[c][0]; box.lastElementChild.textContent = TEXT[c][1]; };
  if (was < 0 || calm) return put();
  if (document.body.classList.contains('focus')) return put();
  box.animate([{ opacity: 1 }, { opacity: 0 }], 160).onfinish = () => { if (chapter === c) put(); box.animate([{ opacity: 0 }, { opacity: 1 }], 380); };
}
// the walk round the open car before it is entered: 0 front, 1 back, 2 side
let walk = 0, walkTo = 0;
function go(to, ms) { if (to > 0) need(SOON); scrub = null; if (!current) walkTo = to > 1 ? 2 : 0; jFrom = j; jTo = to; j0 = performance.now(); jMs = ms ?? Math.max(1400, Math.abs(to - j) * 2600); label(); wake(); }
// the page scrolls to the stop, and the scroll moves the car
const press = () => (window.garageGo ?? go)(jTo > 0 || j > .5 ? (chapter === 1 ? 0 : 1) : 1);
let pending = null, at = 0, openAt = 0;
function ready() { document.body.classList.add('ready'); sync(); dispatchEvent(new Event('garage-ready')); if (pending !== null) { const v = pending; pending = null; seek(...v); } }
// from the page scroll. v: 0 to 3, blink: 0 to 1, how far the headlights are through their flashes in the dark
export function seek(v, blink = 0, round = v > 1 ? 2 : 0) {
  if (v > .02 && carRoot) need(SOON);
  if (!document.body.classList.contains('ready')) { pending = [v, blink, round]; return; }
  at = v + round; flashTo = blink;
  if (current) { if (Math.abs(at - openAt) < .3) return; back(); }   // scrolling on leaves the close-up
  scrub = Math.min(3, Math.max(0, calm ? Math.round(v) : v)); jTo = scrub; walkTo = calm ? Math.round(round) : round; label(); wake();
}
const BLINK = [[0, 0], [.35, 0], [.38, 1], [.5, 1], [.54, .04], [.72, .04], [.75, 1], [.87, 1], [.92, .04], [1.2, .04], [1.7, 1], [9, 1]];
function lamps(t) { let i = 0; while (i < BLINK.length - 2 && t > BLINK[i + 1][0]) i++; const [a, x] = BLINK[i], [b, y] = BLINK[i + 1]; return x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a))); }
let lit = -1;
function pose(now) {
  const was = j, stood = walk;
  walk += (walkTo - walk) * (calm ? 1 : 1 - Math.exp(-6 * dt)); if (Math.abs(walkTo - walk) < .0008) walk = walkTo;
  if (scrub !== null) { j += (scrub - j) * (calm ? 1 : 1 - Math.exp(-6 * dt)); if (Math.abs(scrub - j) < .0008) j = scrub; }
  else { const t = calm ? 1 : Math.min(1, Math.max(0, (now - j0) / jMs)); j = jFrom + (jTo - jFrom) * (Math.abs(jTo - jFrom) > 1.01 ? t * t * (3 - 2 * t) : t); }
  flash += (flashTo - flash) * (calm ? 1 : 1 - Math.exp(-9 * dt)); if (Math.abs(flashTo - flash) < .002) flash = flashTo;
  const s = boot ? (now - boot) / 1000 : 9;
  if (boot && !lifted && warm <= 0) { lifted = true; document.body.classList.add('lights'); fly(null, DROP); }
  if (boot && s > DROP / 1000 - .04 && !document.body.classList.contains('ready')) ready();
  if (boot && s > DROP / 1000 + .3) { boot = 0; drawn = false; }
  // blackout and blink are both tied to the scroll
  dark = boot ? 0 : smooth(2.72, 2.96, j) * (1 - (ride?.day ?? 0));
  night = j > 2.93 && !current;
  const L = (ride?.lamps ?? 1) * (boot ? 1 - smooth(1, 2.2, s) : night ? (calm ? 1 : lamps(.3 + 1.4 * flash)) : lampMix * .5), busy = !!boot;
  document.body.classList.toggle('lit', night && (calm || flash > .68));
  if (j === was && walk === stood && !busy && L === lit && drawn) return false;
  drawn = true; lit = L;
  o = j <= 1 ? j : 1 - smooth(2.3, 2.8, j);
  hinge.doorL.rotation.x = (j > 1 ? o : smooth(0, .66, o)) * 1.36;
  hinge.doorR.rotation.x = -(j > 1 ? o : smooth(.1, .76, o)) * 1.36;
  swing();
  const day = 1 - dark;
  scene.environmentIntensity = .012 + .988 * day + L * .035;
  key.intensity = 70 * day;
  lightFill();
  dims.floor.dim.value = .02 + .98 * day; dims.floor.beam.value = L * (1 - (ride?.floor ?? 0)); dims.wall.dim.value = .015 + .985 * day;
  dims.tube.color.set(0xeef3ff).multiplyScalar(5 * day * day);
  MATS.lamp.emissiveIntensity = 2.4 * day + 14 * L; MATS.clear.emissiveIntensity = L * 1.1; MATS.tail.emissiveIntensity = .7 * day; MATS.redglass.emissiveIntensity = .35 * day;
  for (const [m, c] of parts.lit) m.color.copy(c).multiplyScalar(day);
  for (const [g, k] of glows) { g.visible = L > .01; g.material.opacity = L * k; }
  return true;
}
const swing = () => { hinge.cover.rotation.z = -(j > 1 ? o : smooth(.36, 1, o)) * .8; };
let dt = .016;   // seconds since the last frame
const toward = (v, to, s) => calm || Math.abs(to - v) <= dt / s ? to : v + Math.sign(to - v) * dt / s;
let side = 0, drawn = false, tailMix = 0, litMix = 0, spot = null, lampMix = 0, boot = 0, lifted = false;
function lightFill() {
  if (dark > .5) { fill.position.copy(AT.nose); fill.intensity = Math.max(0, lit) * 1.6; return; }
  if (tailMix > .5) { fill.position.copy(current ? AT.tail : AT.back); fill.intensity = (tailMix - .5) * (current ? 34 : 90) * (1 - dark); return; }
  if (spot && litMix > .5) { fill.position.set(...spot); fill.intensity = (litMix - .5) * 2 * spot[3] * (1 - dark); return; }
  fill.position.copy(AT.cabin);
  fill.intensity = smooth(.15, .7, o) * (3 + 1.6 * smooth(1.2, 2, j)) * (1 - dark) * Math.max(0, 1 - Math.max(tailMix, litMix) * 2);
}

// ---------- camera: target point + orbit, eased between shots
let vw, vh, current = null, t0 = 0, dur = 1, from, to, shot, yaw = 0, pitch = 0, ty = 0, tp = 0, settled = false;
const HOME = { eye: V(3.75, 1.42, -5.5), look: V(-.02, .62, 0) };
const HOME_TALL = { eye: V(5.35, 1.75, -3.7), look: V(-.02, .62, 0) };
const narrow = () => vw / vh < 1;
function home() {
  // step back until the whole car fits
  const H = narrow() ? HOME_TALL : HOME, d = H.eye.clone().sub(H.look), f = Math.max(1, (narrow() ? 1.26 : 1.52) / (vw / vh)) * (1 + (narrow() || vw <= 700 ? 0 : side * .2));
  return { eye: HOME.look.clone().addScaledVector(d, f), look: HOME.look.clone().add(V(0, narrow() ? .1 : .02, 0)), sx: narrow() || vw <= 700 ? 0 : side * .1, sy: narrow() ? -.03 : 0 };
}
// the two other sides: straight behind, and level with the open door
function stand(eye, look, need) {
  const f = Math.max(1, need / (vw / vh)), open = narrow() || vw <= 700 ? 0 : side;
  return { eye: look.clone().addScaledVector(eye.clone().sub(look), f * (1 + open * .2)), look: look.clone(), sx: open * .1, sy: narrow() ? -.03 : 0 };
}
const BACK = [V(-6.05, 4.15, 0), V(-1.15, .74, 0), .86], SIDE = [V(.75, 1.75, -6.75), V(-.05, .82, 0), 1.56];
const glide = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
function round() {
  if (walk <= 0) return home();
  if (walk >= 2) return stand(...SIDE);
  const wider = (s, by) => { if (narrow()) s.eye.sub(s.look).multiplyScalar(1 + by).add(s.look); return s; };
  if (walk > 1) { const e = glide(walk - 1); return wider(mix(stand(...BACK), stand(...SIDE), e), .22 * Math.sin(Math.PI * e)); }
  // front to back over the roof, so the side is kept for later
  const e = glide(walk), s = mix(home(), stand(...BACK), e), a = new T.Spherical().setFromVector3(s.eye.clone().sub(s.look));
  a.phi -= .8 * Math.sin(Math.PI * e); s.eye.setFromSpherical(a).add(s.look); return wider(s, .5 * Math.sin(Math.PI * e));
}
function partShot(p) {
  if (narrow() && p.phone) p = { ...p, ...p.phone, eye: V(...p.phone.eye), look: V(...p.phone.look) };
  const d = p.eye.clone().sub(p.look), aspect = vw / vh, L = d.length(), tan = Math.tan(p.fov * Math.PI / 360), over = p.w / (2 * tan * aspect * L);
  const s = { eye: p.eye.clone(), look: p.look.clone(), sx: narrow() || vw <= 700 ? 0 : p.sx ?? (p.inside ? -.03 : -.08), sy: narrow() ? (p.inside ? .07 : .11) : .03, fov: p.fov, inside: !!p.inside };
  // too narrow for the part: step back, or widen the lens where there is a seat behind
  if (over > 1) { if (p.inside) s.fov = Math.min(96, Math.atan(tan * over) * 360 / Math.PI); else s.eye.copy(p.look).addScaledVector(d, over); }
  return s;
}
const focusShot = () => partShot(current);
const INTERIOR = { eye: V(-.2, .985, .02), look: V(.55, .6, .07), fov: 68 }, NOSE = { eye: V(6.1, .8, -.62), look: V(1.2, .68, 0) };
const DOOR = [V(.2, 1.08, -3.4), V(.1, .93, -1.15)], OUT = [V(.55, 1, -1.1), V(3.2, 1.2, -4)];
const wide = p => { const f = narrow() ? 1.2 : 1; return { eye: p.look.clone().add(p.eye.clone().sub(p.look).multiplyScalar(f)), look: p.look.clone(), sx: 0, sy: 0, fov: p.fov }; };
function mix(a, b, e) {
  const look = a.look.clone().lerp(b.look, e), fov = (a.fov ?? 30) + ((b.fov ?? 30) - (a.fov ?? 30)) * e, A = new T.Spherical().setFromVector3(a.eye.clone().sub(a.look)), B = new T.Spherical().setFromVector3(b.eye.clone().sub(b.look));
  let dt = B.theta - A.theta; dt = Math.atan2(Math.sin(dt), Math.cos(dt));
  return { look, fov, roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * e, eye: look.clone().add(V(0, 0, 0).setFromSphericalCoords(A.radius * (B.radius / A.radius) ** e, A.phi + (B.phi - A.phi) * e, A.theta + dt * e)), sx: a.sx + (b.sx - a.sx) * e, sy: a.sy + (b.sy - a.sy) * e };
}
function nose() {
  const n = wide(NOSE), f = Math.max(1, .95 / (vw / vh)); n.eye.sub(n.look).multiplyScalar(f / (narrow() ? 1.2 : 1)).add(n.look); n.sy = narrow() ? -.05 : -.09; return n;
}
// the opening shot: straight above the car, which lies along the longer side of the screen
const DROP = 2600;
function above() {
  const tall = narrow(), look = V(-.02, .5, 0), h = 5.6, need = tall ? Math.max(5.7, 2.9 / (vw / vh)) : Math.max(3.1, 6.2 / (vw / vh));
  return { look, eye: look.clone().add(V(0, 0, 0).setFromSphericalCoords(h, .19, tall ? Math.PI / 2 : Math.PI)), sx: 0, sy: 0, fov: 2 * Math.atan(need / 2 / (h - .5)) * 180 / Math.PI };
}
// in and out through the open door along a curve, so the camera never crosses the bodywork wherever the scroll stops
function through(a, [c, d], b, e, lead = 1) {
  const u = 1 - e, m = mix(a, b, e);
  m.eye.set(0, 0, 0).addScaledVector(a.eye, u * u * u).addScaledVector(c, 3 * u * u * e).addScaledVector(d, 3 * u * e * e).addScaledVector(b.eye, e * e * e);
  // the head turns evenly from one direction to the other. Following a point instead would whip round as the camera passes it
  const A = a.look.clone().sub(a.eye), B = b.look.clone().sub(b.eye), la = A.length(), lb = B.length(), ya = Math.atan2(A.x, A.z), pa = Math.asin(A.y / la), pb = Math.asin(B.y / lb), k = lead < 0 ? e ** -lead : 1 - (1 - e) ** lead;   // lead: turn early, or late when below zero
  let turn = Math.atan2(B.x, B.z) - ya; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  const y = ya + turn * k, p = pa + (pb - pa) * k; m.look.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)).multiplyScalar(la * (lb / la) ** e).add(m.eye);
  return m;
}
function story() {
  if (ride && ride.k !== undefined) return rideShot(ride);
  if (j <= 1.04) return round();
  // phones widen the lens instead of stepping back: there is a bulkhead behind the seats
  const k = { eye: INTERIOR.eye.clone(), look: INTERIOR.look.clone(), sx: 0, sy: narrow() ? .06 : 0, fov: narrow() ? 88 : INTERIOR.fov }; if (narrow()) k.look.z = .15;
  return j <= 2 ? through(round(), DOOR, k, glide((j - 1.04) / .92), -3) : through(k, OUT, nose(), glide((j - 2.02) / .94), 1.75);
}
// quick to leave, soft to land
const ease = t => { const u = 1 - (1 - t) ** 1.45; return u * u * u * (u * (u * 6 - 15) + 10); };
// a null target means: follow the scroll
function fly(s, ms) { from = shot; to = s; t0 = performance.now(); dur = calm ? 1 : ms; ty = tp = 0; wake(); }
const sph = new T.Spherical(), tmp = V(0, 0, 0);
function place(now) {
  const t = Math.min(1, (now - t0) / dur), e = ease(t);
  const dest = to ?? story();
  const gate = t < 1 && from && !!from.inside !== !!dest.inside && j <= 1.04;
  shot = t >= 1 || !from ? dest : gate ? through(from, dest.inside ? DOOR : [DOOR[1], DOOR[0]], dest, e, dest.inside ? -1.9 : 1.9) : mix(from, dest, e);
  const look = shot.look; sph.setFromVector3(tmp.copy(shot.eye).sub(look));
  const q = 1 - Math.exp(-7.5 * dt); yaw += (ty - yaw) * q; pitch += (tp - pitch) * q;
  sph.theta += yaw; sph.phi = shot.inside || current?.inside ? Math.min(2.9, Math.max(.18, sph.phi + pitch)) : Math.min(1.53, Math.max(.18, sph.phi + pitch));
  camera.position.copy(look).add(tmp.setFromSpherical(sph));
  camera.position.y = Math.max(.12, camera.position.y);
  camera.lookAt(look); if (shot.roll) camera.rotateZ(shot.roll); camera.fov = shot.fov ?? 30;
  const far = Math.max(9, camera.position.distanceTo(look) + 3); scene.fog.near = far; scene.fog.far = far + 11; if (scene.background === null) { scene.fog.near = 90; scene.fog.far = 99; } dims.floor.fade.value = far;
  camera.setViewOffset(vw, vh, shot.sx * vw, shot.sy * vh, vw, vh);
  return t < 1 || Math.abs(ty - yaw) + Math.abs(tp - pitch) > .0004;
}
function resize(force) {
  const box = $('#stage'); if (force !== true && vw === box.clientWidth && vh === box.clientHeight) return;
  vw = box.clientWidth; vh = box.clientHeight; if (renderer.getPixelRatio() !== full()) renderer.setPixelRatio(full()); renderer.setSize(vw, vh); share = 0; setShare(1); average.fit(); camera.aspect = vw / vh; camera.updateProjectionMatrix();
  from = null; to = current ? focusShot() : boot && !lifted ? above() : null; shot = to ?? story(); if (tags[0].el.isConnected) measure(); wake();
}

// ---------- interface
let sub = null, menu = null;
const sync = () => menu?.show(document.body.classList.contains('ready') && chapter === 1 && !current, !!current);
function choose(s) { sub = s; menu.mark(s); open(PARTS.find(p => p.id === s.id), s); }
function open(p, s) {
  if (p.inside || p.solid) need(SOON);
  const was = current; current = p; walk = walkTo = 0; openAt = at; document.body.classList.add('focus'); sync(); caption(s);
  history.replaceState(null, '', '#' + p.id);
  // parts are shown with the car closed; on the way into the cabin the doors wait until the camera is through
  // ajar: a part that only shows with the doors up
  const up = p.ajar ? 1 : 0; if (jTo !== up || j !== up) { go(up, p.inside ? 700 : 1000); if (p.inside && !was && !up) j0 += 650; }
  glassOnly = p.panel ?? null; setXray(p.solid ?? null);
  fly(focusShot(), was ? (was.inside === p.inside ? 900 : 1150) : p.inside ? 1300 : 1050);
}
function back() { if (!current) return; const was = current; current = null; walk = walkTo = 0; setXray(null); if (jTo !== 1) go(1, was.inside ? 650 : 1000); document.body.classList.remove('focus'); sync(); history.replaceState(null, '', location.pathname); fly(null, was.inside ? 1250 : 950); }
const step = d => choose(nextSub(sub, d));
// callouts: a thin line from the part to a small card. The three categories point at the open car, the parts at their own view.
const wires = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), tags = [];
wires.id = 'wires'; wires.setAttribute('aria-hidden', 'true');
const tag = (d, part, cat) => { const t = { ...callout(d), at: d.at, slot: d.slot, part, cat, up: false }; wires.append(t.g); tags.push(t); return t; };
for (const p of PARTS) tag(p, p);
for (const c of CATS) { const s = CAT_AT[c.id], t = tag({ cat: c.id, name: c.name, fact: c.fact, at: V(...s.at), slot: s.slot }, null, c); t.door = s.door; t.el.onclick = () => menu.open(c.id); }
function measure() { for (const t of tags) { if (t.cat) t.el.firstElementChild.textContent = narrow() || vw <= 700 ? t.cat.short : t.cat.name; t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; } }
function pins(moving) {
  const ready = document.body.classList.contains('ready') && !moving, tall = narrow() || vw <= 700;
  for (const t of tags) {
    const seen = t.cat ? !current && !!menu?.on && !menu.cat && o > .9 && j < 1.05 && walk < .03 : current ? current === t.part && (t.part.ajar ? o > .97 : o < .03) : t.part.id === 'upgrade-kits' && j > 1.95 && j < 2.05;
    const on = ready && seen;
    if (on !== t.up) { t.up = on; t.on(on); }
    if (!on) continue;
    tmp.copy(t.at); if (t.door) sub3d.doorL.localToWorld(tmp); tmp.project(camera);
    const x = (tmp.x + 1) / 2 * vw, y = (1 - tmp.y) / 2 * vh, s = t.slot[tall ? 1 : 0], m = tall ? 14 : 24;
    t.lay(x, y, Math.min(Math.max(s[0] * vw, m), vw - t.w - m), s[1] * vh, t.w, t.h);
  }
}

// share of the drawing surface in use. It is drawn from the lower left corner and stretched over the stage, so changing it costs nothing
function setShare(v) {
  if (v === share) return; share = v;
  renderer.setViewport(0, 0, vw * v, vh * v); renderer.setScissor(0, 0, vw * v, vh * v); renderer.setScissorTest(v < 1);
  canvas.style.transformOrigin = '0 100%'; canvas.style.transform = v < 1 ? `scale(${1 / v})` : '';
}
// the sharp picture: N frames, each shifted by part of a pixel, added up and shown as their average. One a frame, so it never stalls
const average = (() => {
  const N = 8, H = (i, b) => { let f = 1, x = 0; while (i) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; };
  const quad = blend => new T.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, depthTest: false, depthWrite: false, transparent: blend, blending: blend ? T.CustomBlending : T.NoBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=texture2D(t,u)*k;}' });
  const add = quad(true), show = quad(false), mesh = new T.Mesh(new T.PlaneGeometry(2, 2), add), s = new T.Scene(), c = new T.Camera(), size = new T.Vector2(); mesh.frustumCulled = false; s.add(mesh);
  let tex = null, sum = null, n = 0;
  const put = () => { mesh.material = show; show.uniforms.t.value = sum.texture; show.uniforms.k.value = 1 / n; renderer.render(s, c); };
  return {
    fit() { tex?.dispose(); sum?.dispose(); tex = sum = null; n = 0; },
    build() {
      const o = new T.Mesh(mesh.geometry, show); s.add(o); const l = [renderer.compileAsync(s, c)];
      const t = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, depthBuffer: false }); renderer.setRenderTarget(t); l.push(renderer.compileAsync(s, c)); renderer.setRenderTarget(null); s.remove(o); return Promise.all(l);
    },
    reset() { n = 0; }, get done() { return n >= N; }, put,
    step() {
      if (!tex) { renderer.getDrawingBufferSize(size); tex = new T.FramebufferTexture(size.x, size.y); sum = new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); }
      const pr = renderer.getPixelRatio(); detail.value = Math.min(1, pr / 2.5); redraw = n % 3 === 0;
      camera.setViewOffset(vw, vh, shot.sx * vw + (H(n + 1, 2) - .5) / pr, shot.sy * vh + (H(n + 1, 3) - .5) / pr, vw, vh);
      renderer.render(scene, camera); renderer.copyFramebufferToTexture(tex);
      renderer.setRenderTarget(sum); renderer.autoClear = n === 0; mesh.material = add; add.uniforms.t.value = tex; renderer.render(s, c);
      renderer.setRenderTarget(null); renderer.autoClear = true; n++; put(); detail.value = 1;
      camera.setViewOffset(vw, vh, shot.sx * vw, shot.sy * vh, vw, vh);
    },
  };
})();
// Surfaces that show up later are handed to the graphics chip in advance, a few in each frame: drawn once, two pixels wide, right before the real picture.
const queue = [], WARM = 6, peek = camera.clone(); peek.layers.set(WARM); key.layers.enable(WARM); fill.layers.enable(WARM);
function line() {   // what the closed car does not show first, then everything see-through
  const all = []; carRoot.traverse(x => { if (x.isMesh) all.push(x); });
  const v12 = new Set(); parts.v12.traverse(x => v12.add(x));
  queue.push(...all.filter(x => indoors.includes(x) || v12.has(x)).map(x => [x]), ...all.map(x => [x, true]));
}
function warmUp() {
  let room = 24000, n = 0;
  renderer.setViewport(0, 0, 2, 2); renderer.setScissor(0, 0, 2, 2); renderer.setScissorTest(true); peek.position.copy(camera.position); peek.quaternion.copy(camera.quaternion);
  while (queue.length && room > 0 && n < [6, 6, 3, 2][now3d.step]) {
    const [x, glass] = queue.shift(), was = [x.layers.mask, x.visible, x.frustumCulled, x.material], up = [];
    if (glass && x.userData.warm) { continue; } if (glass) x.userData.warm = true;
    for (let q = x.parent; q; q = q.parent) if (!q.visible) { up.push(q); q.visible = true; }
    x.layers.set(WARM); x.visible = true; x.frustumCulled = false; if (glass) x.material = ghost;
    renderer.render(scene, peek);
    [x.layers.mask, x.visible, x.frustumCulled, x.material] = was; for (const q of up) q.visible = false;
    room -= (x.geometry.index ?? x.geometry.attributes.position).count / (glass ? 6 : 3); n++;
  }
  share = 0;   // the next picture sets its own size again
}

let inView = true, prev = 0, last = 0, idle = 0, warm = 4, turnNo = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (warm > 0 && boot) { warm--; boot = now; }   // the lights wait for the first frames
  // a slow frame pauses the move instead of making it jump
  const gap = prev ? now - prev : 16; prev = now; dt = Math.min(gap, 50) / 1000;
  if (gap > 50) { t0 += gap - 34; j0 += gap - 34; if (boot && lifted) boot += gap - 34; }
  settle();
  const seen = xrayLive && !glassOnly ? false : o > .004 || !!current?.inside || (!!from?.inside && now - t0 < dur); if (indoors.length && indoors[0].visible !== seen) for (const m of indoors) m.visible = seen;
  parts.v12.visible = o > .3 || (!!xrayLive && !glassOnly);
  const b = pose(now) || j !== (scrub ?? jTo) || walk !== walkTo || flash !== flashTo, a = place(now), m = current?.light ? 1 : 0, k = current?.tail || (!current && j < 1.5 && walk > .5 && walk < 1.5) ? 1 : 0, h = current?.lamps ? 1 : 0;
  if (lampMix !== h) { lampMix = toward(lampMix, h, .7); dirty = 2; }
  if (litMix !== m || (current?.light && spot !== current.light)) {   // moving between two lamps: out, then in
    const same = !current?.light || spot === current.light || litMix <= .5; if (same && current?.light) spot = current.light;
    litMix = toward(litMix, same ? m : .5, .7); lightFill(); dirty = 2;
  }
  if (tailMix !== k) { tailMix = toward(tailMix, k, .8); lightFill(); dirty = 2; }
  const sd = menu?.on && menu.cat ? 1 : 0; if (side !== sd) { side = toward(side, sd, .7); dirty = 2; }
  const xk = xray ? 1 : 0;
  if (xrayK !== xk) { if (xk && !xrayLive) glassify(xray); xrayK = toward(xrayK, xk, .55); ghost.uniforms.k.value = xrayK * xrayK * (3 - 2 * xrayK); dims.floor.shine.value = glassOnly ? 1 : 1 - ghost.uniforms.k.value; if (!xrayK) glassify(null); dirty = 2; }
  if (a || b) dirty = 2;
  if (!inView) { dirty = 2; last = 0; return; }   // scrolled past: nothing to draw
  canvas.style.visibility = ride?.off ? 'hidden' : '';
  if (ride?.off) { last = 0; return; }   // out of sight: nothing to draw
  if (dirty <= 0) {
    last = 0;
    if (++idle < 2) return;
    if (!average.done) { if (!still) { still = true; average.reset(); setShare(1); pins(false); } average.step(); }
    else if (!boot || lifted) {
      if (!queue.length) { if (hidden.ready.length) shelve(fit(hidden.ready.shift())); }
      else { warmUp(); setShare(1); average.put(); }
    }
    return;
  }
  dirty--; idle = 0;
  if (still) { still = false; average.reset(); }
  if (queue.length && (!boot || lifted)) warmUp();
  now3d = room[0].visible ? pace.garage : pace.road; setShare(Math.min(1, ratioOf(now3d) / renderer.getPixelRatio())); redraw = ++turnNo % [3, 3, 5, 8][now3d.step] === 0;
  renderer.render(scene, camera);
  pins(now - t0 < dur * .94);
  if (last && now - last < 120 && !boot && !queue.length) {   // loading work says nothing about the device
    judge(now3d, now - last); }
  last = now;
}

// the graphics chip starts on the paint, carbon and glass programs right away: it works beside the page while the car is put together
function early() {
  const g = new T.BufferGeometry(), box = new T.Group(); for (const [n, k] of [['position', 3], ['normal', 3], ['color', 4]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(k * 3), k));
  for (const m of Object.values(MATS)) box.add(new T.Mesh(g, m)); box.add(new T.Mesh(g, ghost));
  const quiet = p => p.catch(() => {}); quiet(renderer.compileAsync(box, camera, scene)); renderer.setRenderTarget(mirror); quiet(renderer.compileAsync(box, camera, scene)); renderer.setRenderTarget(null); quiet(average.build());
}
let shownTo = 0; const progress = v => dispatchEvent(new CustomEvent('garage-load', { detail: shownTo = Math.max(shownTo, v) }));
export async function start() {
  progress(.12); shell(); early(); await car(); resize(); progress(.8);
  shade.visible = true;   // ready before the car first leaves the room
  // every shader is prepared here, for the screen and for the floor's reflection, so none is built during a move
  const spare = new T.Mesh(new T.PlaneGeometry(.001, .001), ghost); spare.frustumCulled = false; spare.position.y = 9; scene.add(spare);
  const built = [renderer.compileAsync(scene, camera)]; renderer.setRenderTarget(mirror); built.push(renderer.compileAsync({ traverse: f => scene.traverse(x => { if (x.layers.mask & 1 && !x.userData.under) f(x); }), traverseVisible() {} }, camera, scene)); renderer.setRenderTarget(null); built.push(average.build());
  await Promise.race([Promise.all(built), new Promise(r => setTimeout(r, 9000))]); renderer.initTexture(shade.material.map); shade.visible = false; progress(.94);
  line(); scene.remove(spare); place(performance.now()); renderer.render(scene, camera); progress(1); await new Promise(r => setTimeout(r, 40));
  $('#stage').replaceChildren(canvas); $('#pins').append(wires, ...tags.map(t => t.el)); measure(); document.fonts?.ready.then(() => { measure(); wake(); });
  document.body.classList.add('three');
  menu = mountMenu(choose, wake); toggle.onclick = press; label();
  const stage = $('#stage'); let down = null, moved = false;
  new IntersectionObserver(l => { inView = l.at(-1).isIntersecting; }, { rootMargin: '80px' }).observe(stage);
  stage.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; moved = false; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true; down.x = e.clientX; down.y = e.clientY;
    const m = current?.inside ? .3 : current ? .75 : 9; ty = Math.max(-m, Math.min(m, ty - dx / vw * 3.4)); tp = Math.max(current?.inside ? -.2 : -.7, Math.min(current?.inside ? .2 : .3, tp - dy / vh * 1.6)); wake();
  });
  stage.addEventListener('pointerup', () => { if (down && !moved && !current) press(); down = null; });
  stage.addEventListener('pointercancel', () => { down = null; });
  addEventListener('resize', resize);
  let zoomed = 0; window.visualViewport?.addEventListener('resize', () => {   // two fingers apart: once they stop, the car is drawn again as sharp as the zoom asks for
    clearTimeout(zoomed); zoomed = setTimeout(() => { const z = Math.round(visualViewport.scale * 4) / 4; if (z === zoom) return; const was = full(); zoom = z; if (Math.abs(full() - was) > .05) { resize(true); wake(); } }, 260);
  }); addEventListener('garage-draw', wake);
  addEventListener('keydown', e => { if (!current) return; if (e.key === 'Escape') back(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  $('#back').onclick = back; $('#next').onclick = () => step(1);
  canvas.addEventListener('webglcontextlost', () => location.replace(location.pathname + '?no3d'));
  if (location.hash) history.replaceState(null, '', location.pathname);
  await window.blinkHold?.(); prepare();   // hand over while the preloader's headlights are on
  if (calm) { fly(null, 1); ready(); }
  else { from = null; to = shot = above(); dur = 1; boot = performance.now(); drawn = false; pose(boot); place(boot); renderer.render(scene, camera); }
  if (calm) document.body.classList.add('lights');   // otherwise the preloader goes once the view from above has been drawn
  requestAnimationFrame(frame);
}
export const dbg = { pick: id => choose(SUBS.find(x => x.id === id)), T, scene, camera, MATS, renderer, mirror: () => mirror, dims, go, get j() { return j; }, get weak() { return now3d.step; }, set quality(v) { now3d.step = v; now3d.stuck = true; now3d.slow = 22; }, get state() { return { dirty, ride: ride && { ...ride }, idle, still, inView, share, ratio: ratioOf(now3d), step: now3d.step, slow: now3d.slow, boot: !!boot, lifted, queue: queue.length, ready: hidden.ready.length, left: hidden.left.length, xrayK, side, lampMix, litMix, tailMix, j, walk, walkTo }; }, get waiting() { return hidden.left.length + hidden.ready.length + queue.length; }, get worker() { return hidden.worker; }, get lit() { return lit; }, get crisp() { return still && average.done; }, grab() { setShare(1); redraw = true; renderer.render(scene, camera); still = true; return new Promise(r => canvas.toBlob(r, 'image/jpeg', .93)); }, xr: (t, g) => { glassOnly = g ?? null; setXray(t); xrayK = t ? .99 : .01; }, get root() { return carRoot; }, set(e, l, k, fov) { j = jFrom = jTo = k ?? j; scrub = null; drawn = false; from = null; to = shot = { eye: V(...e), look: V(...l), sx: 0, sy: 0, fov }; yaw = pitch = ty = tp = 0; wake(); } };
