// Real-time 3D garage. Without WebGL2 the page uses still.js.
import * as T from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js';
import { Reflector } from './vendor/Reflector.js';
import { buildDoorLining } from './doors.js?v=28';
import { buildEngine } from './engine.js?v=28';
import { buildCabin } from './cabin.js?v=28';
import { mountMenu, caption, nextSub } from './catalog.js?v=10';

const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width:700px)').matches;
const V = (x, y, z) => new T.Vector3(x, y, z);

// eye/look: camera for that part (metres, nose at +x). slot: card position as a share of the screen, [wide, phone].
// pin: the line and card shown once you are close.
const PARTS = [
  // the eight catalogue products that can be seen on this car. shut: shown with the car closed. bay/tail/lamps: which light and panel to use.
  { id: 'headlights', name: 'Head lights', fact: 'Lamps and lenses', at: V(2.0, .53, -.72), slot: [[.04, .55], [.05, .6]], shut: 1, lamps: 1, tall: 1.45, eye: V(3.9, .82, -1.5), look: V(1.98, .48, -.62), fov: 26, text: 'Complete head light units and clear replacement lenses.', pin: { at: V(2.0, .53, -.72), slot: [[.7, .2], [.52, .16]] } },
  { id: 'bonnet', name: 'Bonnet and fenders', fact: 'Front body panels', at: V(1.6, .7, 0), slot: [[.04, .36], [.05, .27]], shut: 1, tall: 1.75, eye: V(4.3, 2.1, -1.5), look: V(1.45, .5, -.1), text: 'Bonnets, fenders and the panels that join them.', pin: { at: V(1.6, .7, 0), slot: [[.12, .2], [.05, .16]] } },
  { id: 'brakes', name: 'Brake discs and pads', fact: 'Discs, pads, wear sensors', at: V(1.348, .47, -.95), slot: [[.43, .87], [.4, .665]], eye: V(1.348, .4, -2.75), look: V(1.348, .365, -.9), text: 'Discs, pads and the sensors that warn when pads are worn.', pin: { at: V(1.17, .37, -.86), slot: [[.74, .2], [.52, .15]] } },
  { id: 'struts', name: 'Shock struts', fact: 'Coil spring and damper', at: V(-1.0, .8, -.36), slot: [[.79, .15], [.53, .195]], bay: 1, tall: 1.2, eye: V(-1.5, 2.1, -.62), look: V(-1.0, .6, -.36), text: 'The spring and damper that carry the car and control each wheel.', pin: { at: V(-1.0, .75, -.34), slot: [[.1, .2], [.05, .15]] } },
  { id: 'covers', name: 'Tappet covers', fact: 'Covers and gaskets', at: V(-.8, .84, -.1), slot: [[.6, .07], [.53, .13]], bay: 1, tall: 1.2, eye: V(-1.6, 2.35, 0), look: V(-1.0, .5, 0), text: 'The red covers that seal the top of the engine, with their gaskets.', pin: { at: V(-.93, .58, .165), slot: [[.74, .09], [.56, .15]] } },
  { id: 'interior', name: 'Interior upgrade kit', fact: 'Steering wheel, digital dash', at: V(.42, .72, -.3), slot: [[.07, .2], [.05, .2]], eye: V(-.2, .93, .279), look: V(.5, .69, .279), fov: 47, text: 'Steering wheel, digital dash and buttons, seen from the driver\u2019s seat.', pin: { at: V(.72, .775, .2), slot: [[.12, .16], [.05, .14]] } },
  { id: 'mirrors', name: 'Side mirrors', fact: 'Housings and glass', at: V(.69, 1.9, -.57), slot: [[.25, .09], [.05, .13]], shut: 1, tall: 1.25, eye: V(2.0, 1.3, -2.5), look: V(.52, .82, -.92), fov: 20, text: 'Mirror housings and replacement glass.', pin: { at: V(.6, .88, -1.02), slot: [[.7, .2], [.52, .15]] } },
  { id: 'spoiler', name: 'Spoilers and diffusers', fact: 'Rear body kit', at: V(-2.3, 1.1, -.55), slot: [[.83, .28], [.53, .26]], shut: 1, tail: 1, tall: 2.1, eye: V(-5.2, 1.6, -1.5), look: V(-1.95, .72, 0), text: 'Rear spoilers and the diffuser under the tail.', pin: { at: V(-2.35, 1.09, -.45), slot: [[.7, .16], [.52, .15]] } },
];

const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
// in motion: the screen's own pixels, never fewer than one per CSS pixel. At rest: supersampled.
let ratio = Math.min(devicePixelRatio, 1.5), still = false;
const lowest = Math.min(devicePixelRatio, 1);
const sharp = () => Math.max(ratio, Math.min(2.5, Math.sqrt(9e6 / (innerWidth * innerHeight))));
renderer.setPixelRatio(ratio);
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
const AT = { cabin: V(.12, 1.12, -.5), bay: V(-1.3, 1.95, -.15), tail: V(-3.7, 1.75, -.7), nose: V(2.75, .5, 0) };

// ---------- materials: vertex colour carries baked shadowing, carbon weave is drawn in the shader
function tune(m, weave = 0) {
  m.vertexColors = true;
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vO=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP;varying vec3 vO;
float twill(vec2 p){vec2 c=floor(p),f=fract(p);float w=mod(c.x+c.y,4.);float warp=step(w,1.5);vec2 g=mix(f.yx,f,warp);float r=sin(g.x*3.14159);return mix(.35,1.,r)*mix(.62,1.,warp);}`)
      .replace('#include <color_fragment>', weave === 'tyre' ? `float rr=length(vP.yz),an=atan(vP.y,vP.z),aw=fwidth(rr)*1.2+.0004;
float ring=0.;ring+=smoothstep(aw,0.,abs(rr-.300)-.0012);ring+=smoothstep(aw,0.,abs(rr-.3085)-.0007);ring+=smoothstep(aw,0.,abs(rr-.334)-.0012);
float ser=smoothstep(.3,.7,.5+.5*sin(an*420.))*step(.3105,rr)*step(rr,.3175)*clamp(1.-fwidth(an)*120.,0.,1.);
float tread=step(.3445,rr);float gx=abs(fract((vP.x+1.43)/.055)-.5);float groove=tread*smoothstep(.09,.05,gx);
diffuseColor.rgb*=1.+.9*ring+.7*ser-.8*groove;` : weave ? `vec3 an=abs(normalize(vO));vec2 q=an.y>an.x&&an.y>an.z?vP.xz:(an.z>an.x?vP.xy:vP.zy);q*=${weave.toFixed(1)};
float fade=clamp(1.2-max(fwidth(q.x),fwidth(q.y))*1.6,0.,1.);float tw=mix(.62,twill(q),fade);diffuseColor.rgb*=.35+tw*1.5;` : '')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (weave && weave !== 'tyre' ? '\nroughnessFactor=mix(roughnessFactor,roughnessFactor*(1.35-.6*tw),fade);' : ''))
      .replace('#include <aomap_fragment>', `float ao=vColor.r;float sao=clamp(ao*1.35-.08,0.,1.);float px=length(fwidth(vP));sao*=mix(mix(.1,1.,smoothstep(1.6,5.,.0045/max(px,1e-5))),1.,vColor.g);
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
function concrete() {
  const N = 512, d = new Uint8Array(N * N * 4), R = new Float32Array(65536).map(() => Math.random());
  const n = (x, y, p) => { const i = Math.floor(x), k = Math.floor(y), f = x - i, g = y - k, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), h = (u, v) => R[((u % p + p) % p) * 251 + ((v % p + p) % p) * 13 + p & 65535]; return (h(i, k) * (1 - a) + h(i + 1, k) * a) * (1 - b) + (h(i, k + 1) * (1 - a) + h(i + 1, k + 1) * a) * b; };
  const f = (x, y, p, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n(x * p, y * p, p); p *= 2; a *= .5; } return s; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, q = (y * N + x) * 4; d[q] = f(u, v, 6, 6) * 255; d[q + 1] = f(u, v, 40, 3) * 290; d[q + 2] = Math.random() * 255; d[q + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const grain = { value: concrete() };
const dims = {}, MIRROR = 384; let mirror;
function shell() {
  const floor = new Reflector(new T.PlaneGeometry(30, 22), {
    textureWidth: MIRROR, textureHeight: MIRROR, clipBias: .001, multisample: 0,
    shader: {
      uniforms: { dim: { value: 1 }, fade: { value: 9 }, beam: { value: 0 }, grain: { value: null }, color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: 'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;void main(){vUv=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float dim;uniform float fade;uniform float beam;uniform sampler2D tDiffuse;uniform sampler2D grain;varying vec4 vUv;varying vec3 vW;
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
vec3 o=d*sh*t+s*(.16+.75*fr)*mix(.55,1.,sh);
float f=smoothstep(fade,fade+10.,length(vW-cameraPosition));gl_FragColor=vec4(mix(o,vec3(.0015),f),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    },
  });
  floor.rotation.x = -Math.PI / 2; floor.renderOrder = 2;   // drawn after the car, so hidden floor costs nothing
  // the floor's reflection is soft: in motion, redraw it every other frame
  const reflect = floor.onBeforeRender; let odd = 0;
  floor.onBeforeRender = (...a) => { odd = (odd + 1) % 3; if (still || boot || !odd) reflect.apply(floor, a); }; dims.floor = floor.material.uniforms; dims.floor.grain.value = grain.value;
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
const LAMP = { x: 2.02, y: .53, z: .72 }, glows = [];
const hinge = {}, parts = {};
const toggle = $('#toggle');
async function car() {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('./model/apollo.glb?v=28', import.meta.url).href, e => progress(.12 + .63 * Math.min(1, e.loaded / (e.total || 3977004))));
  const root = new T.Group(), sub = {};
  const grp = (n, x, y, z) => { const p = new T.Group(); p.position.set(x, y, z); root.add(p); const c = new T.Group(); c.position.set(-x, -y, -z); p.add(c); sub[n] = c; hinge[n] = p; };
  grp('body', 0, 0, 0); grp('doorL', 0, 1.13, -.1); grp('doorR', 0, 1.13, .1); grp('cover', -.32, 1.12, 0);
  const wheel = new T.Group(), meshes = [];
  g.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
  for (const o of meshes) {
    let n = o; while (!n.name.includes('.') && !/^(body|door|cover|wheel)/.test(n.name) && n.parent) n = n.parent;
    const [, a, b] = n.name.match(/^(body|doorL|doorR|cover|wheel)\.?(.+)$/);
    const k = b.replace(/_\d+$/, ''); o.material = MATS[k === 'paint' && a.startsWith('door') ? 'doorpaint' : k]; o.frustumCulled = a !== 'body';
    o.renderOrder = o.material.transparent ? 2 : b === 'paint' ? -2 : b === 'trim' || b === 'black' || b === 'metal' ? 0 : -1;
    o.userData.tag = a === 'body' || a === 'wheel' ? k : a + ':' + k;
    if (a === 'body' && /^(trim|black|metal|frit|badge|display|grip|hose|tank|spring|plenum|airbox|mesh)$/.test(b)) o.layers.set(1);
    (a === 'wheel' ? wheel : sub[a]).add(o);
  }
  const lining = new T.MeshPhysicalMaterial({ color: 0x101013, roughness: .9, specularIntensity: .3, sheen: .2, sheenRoughness: .6, sheenColor: new T.Color(0x30303a), side: T.DoubleSide }), thread = new T.MeshStandardMaterial({ color: 0xa50a10, roughness: .7 });
  for (const [d, s] of [['doorL', -1], ['doorR', 1]]) { const l = buildDoorLining(T, s, { lining, stitch: thread }); l.traverse(x => x.userData.tag = 'lining'); sub[d].add(l); }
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
    for (const q of [d, ht, c]) q.traverse(y => y.userData.tag = 'brakes');
    w.position.set(x, .355, z * .97); if (z < 0) w.rotation.y = Math.PI;
    root.add(w);
  }
  const m = o => new T.MeshStandardMaterial(o);
  const v12 = buildEngine(T, {
    cast: m({ color: 0x34363a, metalness: .75, roughness: .55 }), alloy: m({ color: 0x8d9095, metalness: 1, roughness: .33 }), cover: m({ color: 0x7c0b0e, metalness: .35, roughness: .42 }),
    black: m({ color: 0x0d0d0f, roughness: .5 }), accent: m({ color: 0x2b2d31, metalness: .6, roughness: .4 }), bolt: m({ color: 0xc2c5ca, metalness: 1, roughness: .24 }), loom: m({ color: 0x0b0b0c, roughness: .75 }), exhaust: MATS.exhaustPlain,
  });
  v12.traverse(o => { o.layers.set(1); o.userData.tag = 'engine'; }); sub.body.add(v12); parts.v12 = v12;
  await document.fonts?.load('600 40px Saira').catch(() => {});
  const cab = buildCabin(T, {
    leather: new T.MeshPhysicalMaterial({ color: 0xa50a10, roughness: .5, sheen: .4, sheenRoughness: .5, sheenColor: new T.Color(0xff6a60) }), suede: m({ color: 0x0b0b0c, roughness: .95 }), stitch: m({ color: 0x2a0204, roughness: .8 }),
    carbon: phyPlain({ color: 0x121316, metalness: .45, roughness: .42, clearcoat: 1, clearcoatRoughness: .05 }), chrome: m({ color: 0xc9ccd0, metalness: 1, roughness: .2 }), gloss: m({ color: 0x060607, roughness: .15 }), dark: m({ color: 0x0c0c0e, metalness: .4, roughness: .5 }), anod: m({ color: 0xb00c10, metalness: .85, roughness: .24 }),
  });
  cab.traverse(o => { o.layers.set(1); o.userData.tag = 'cabin'; }); sub.body.add(cab); parts.lit = cab.userData.lit.map(x => [x, x.color.clone()]);
  // headlights: glow, and a beam each
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [k, a] of [[0, 1], [.05, .9], [.13, .34], [.32, .1], [.65, .025], [1, 0]]) gr.addColorStop(k, `rgba(226,238,255,${a})`);
  c2.fillStyle = gr; c2.fillRect(0, 0, 256, 256);
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace;
  for (const z of [-1, 1]) {
    const mk = (w, h, y, x) => { const g = new T.Sprite(new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0, fog: false })); g.scale.set(w, h, 1); g.position.set(x, y, z * LAMP.z); g.visible = false; root.add(g); return g; };
    glows.push([mk(1.15, 1.15, LAMP.y, LAMP.x), .95], [mk(3.4, .13, LAMP.y, LAMP.x), .55], [mk(.26, .26, LAMP.y, LAMP.x), 1]);
  }
  scene.add(root); carRoot = root;
  room = scene.children.filter(o => o !== root && !o.isLight && o !== key.target);
  shade = new T.Mesh(new T.PlaneGeometry(5.07 * 1024 / 760, 5.07 * 512 / 760).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.TextureLoader().load(new URL('./img/shadow.webp', import.meta.url).href, wake), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  shade.position.set(-.02, .012, 0); shade.visible = false; scene.add(shade);
}

// ---------- x-ray: the car turns into a glass shell and the chosen product stays solid
let carRoot = null, xray = null, xrayK = 0, xrayLive = null;
const ghost = new T.ShaderMaterial({
  uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide,
  vertexShader: 'varying vec3 vN;varying vec3 vV;void main(){vec4 w=modelViewMatrix*vec4(position,1.);vV=-w.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*w;}',
  fragmentShader: `uniform float k;varying vec3 vN;varying vec3 vV;
void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float rim=pow(f,2.4);
vec3 c=mix(vec3(.07,.075,.085),vec3(.62,.7,.82)*(.35+.9*rim),k);float a=mix(1.,.025+.42*rim,k);gl_FragColor=vec4(c,a);}`,
});
// tags: what stays solid, or null for the car as it is
function glassify(tags) {
  if (!carRoot) return;
  carRoot.traverse(o => {
    if (!o.isMesh) return;
    o.userData.mat ??= o.material;
    o.material = tags && !tags.includes(o.userData.tag) ? ghost : o.userData.mat;
  });
  xrayLive = tags;
}
function setXray(tags) { xray = tags; if (tags && xrayK > 0) glassify(tags); wake(); }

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
      const a = ride[f] ?? g[f], d = g[f] - a, near = f === 'px' || f === 'yaw' ? .05 : f === 'phi' || f === 'roll' ? .02 : .0004;
      if (Math.abs(d) < near || calm) n[f] = g[f]; else { n[f] = a + d * (f === 'y' || f === 'wheel' ? quick : slow); live = true; }
    }
    const lag = LIMIT((g.y - n.y) * 60, 6), pull = LIMIT((g.x - n.x) * -26, 5) - LIMIT((g.wheel - n.wheel) * .9, 1.6);
    n.dip = ride.dip + (lag - ride.dip) * slow; n.lean = ride.lean + (pull - ride.lean) * slow;
    if (Math.abs(n.dip) + Math.abs(n.lean) > .02) live = true;
    n.live = live; ride = n; if (riding && !live) goal = ride;
  }
  const out = ride?.k !== undefined;
  if (out !== !room[0].visible) { for (const o of room) o.visible = !out; shade.visible = out; scene.background = out ? null : DARK; }
  if (out) for (const [s, dir] of spins) s.rotation.z = -dir * ride.wheel / .355;
  const half = out ? ride.px * .62 / vh : 0; if (out) ride.off = ride.k >= 1 && (ride.y < -half || ride.y > 1 + half);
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
  ['Step inside the garage', 'Pick a category to find your part, or keep scrolling.', 'Close the car'],
  ['The interior', 'Red seats fixed to a bare carbon tub, facing a racing wheel.', 'Back to car'],
  ['', '', 'Back to car'],
];
function label() {
  const at = scrub ?? jTo, c = at > 2.5 ? 3 : at > 1.5 ? 2 : at > .5 ? 1 : 0;
  if (c === chapter) return;
  const was = chapter; chapter = c; sync(); toggle.textContent = TEXT[c][2]; document.body.classList.toggle('finale', c === 3);
  const box = $('#intro'), put = () => { box.firstElementChild.textContent = TEXT[c][0]; box.lastElementChild.textContent = TEXT[c][1]; };
  if (was < 0 || calm) return put();
  if (document.body.classList.contains('focus')) return put();
  box.animate([{ opacity: 1 }, { opacity: 0 }], 160).onfinish = () => { if (chapter === c) put(); box.animate([{ opacity: 0 }, { opacity: 1 }], 380); };
}
function go(to, ms) { scrub = null; jFrom = j; jTo = to; j0 = performance.now(); jMs = ms ?? Math.max(1400, Math.abs(to - j) * 2600); label(); wake(); }
// the page scrolls to the stop, and the scroll moves the car
const press = () => (window.garageGo ?? go)(jTo > 0 || j > .5 ? (chapter === 1 ? 0 : 1) : 1);
let pending = null, at = 0, openAt = 0;
function ready() { document.body.classList.add('ready'); sync(); dispatchEvent(new Event('garage-ready')); if (pending !== null) { const v = pending; pending = null; seek(...v); } }
// from the page scroll. v: 0 to 3, blink: 0 to 1, how far the headlights are through their flashes in the dark
export function seek(v, blink = 0) {
  if (!document.body.classList.contains('ready')) { pending = [v, blink]; return; }
  at = v; flashTo = blink;
  if (current) { if (Math.abs(v - openAt) < .3) return; back(); }   // scrolling on leaves the close-up
  scrub = Math.min(3, Math.max(0, calm ? Math.round(v) : v)); jTo = scrub; label(); wake();
}
const BLINK = [[0, 0], [.35, 0], [.38, 1], [.5, 1], [.54, .04], [.72, .04], [.75, 1], [.87, 1], [.92, .04], [1.2, .04], [1.7, 1], [9, 1]];
function lamps(t) { let i = 0; while (i < BLINK.length - 2 && t > BLINK[i + 1][0]) i++; const [a, x] = BLINK[i], [b, y] = BLINK[i + 1]; return x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a))); }
let lit = -1;
function pose(now) {
  const was = j;
  if (scrub !== null) { j += (scrub - j) * (calm ? 1 : 1 - Math.exp(-4.7 * dt)); if (Math.abs(scrub - j) < .0008) j = scrub; }
  else { const t = calm ? 1 : Math.min(1, (now - j0) / jMs); j = jFrom + (jTo - jFrom) * (Math.abs(jTo - jFrom) > 1.01 ? t * t * (3 - 2 * t) : t); }
  flash += (flashTo - flash) * (calm ? 1 : 1 - Math.exp(-9 * dt)); if (Math.abs(flashTo - flash) < .002) flash = flashTo;
  const s = boot ? (now - boot) / 1000 : 9;
  if (boot && !lifted && warm <= 0) { lifted = true; document.body.classList.add('lights'); fly(null, DROP); }
  if (boot && s > DROP / 1000 - .5 && !document.body.classList.contains('ready')) ready();
  if (boot && s > DROP / 1000 + .3) { boot = 0; drawn = false; }
  // blackout and blink are both tied to the scroll
  dark = boot ? 0 : smooth(2.72, 2.96, j) * (1 - (ride?.day ?? 0));
  night = j > 2.93 && !current;
  const L = (ride?.lamps ?? 1) * (boot ? 1 - smooth(1, 2.2, s) : night ? (calm ? 1 : lamps(.3 + 1.4 * flash)) : lampMix * .5), busy = !!boot;
  document.body.classList.toggle('lit', night && (calm || flash > .68));
  if (j === was && !busy && L === lit && drawn) return false;
  drawn = true; lit = L;
  o = j <= 1 ? j : 1 - smooth(2.3, 2.8, j);
  parts.v12.visible = o > .3 || xrayK > 0;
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
// the cover stands fully upright for the engine view so the bay is clear from above
const swing = () => { hinge.cover.rotation.z = -(j > 1 ? o : smooth(.36, 1, o)) * (.8 + .82 * bayMix * bayMix * (3 - 2 * bayMix)); };
let dt = .016;   // seconds since the last frame
const toward = (v, to, s) => calm || Math.abs(to - v) <= dt / s ? to : v + Math.sign(to - v) * dt / s;
let side = 0, drawn = false, tailMix = 0, bayMix = 0, lampMix = 0, boot = 0, lifted = false;
function lightFill() {
  if (dark > .5) { fill.position.copy(AT.nose); fill.intensity = Math.max(0, lit) * 1.6; return; }
  if (tailMix > .5) { fill.position.copy(AT.tail); fill.intensity = (tailMix - .5) * 34 * (1 - dark); return; }
  fill.position.lerpVectors(AT.cabin, AT.bay, bayMix);
  fill.intensity = (smooth(.15, .7, o) * (3 + 1.6 * smooth(1.2, 2, j)) * (1 - bayMix) + smooth(.5, 1, o) * 12 * bayMix) * (1 - dark) * Math.max(0, 1 - tailMix * 2);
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
function partShot(p) {
  const d = p.eye.clone().sub(p.look), f = !narrow() ? 1 : p.tall ?? (p.fov ? 1.05 : 1.28);
  return { eye: p.look.clone().addScaledVector(d, f), look: p.look.clone(), sx: narrow() ? 0 : -.05, sy: narrow() ? .1 : .03, fov: p.fov && (narrow() ? p.fov * 1.25 : p.fov) };
}
function xrayShot(p) {
  const look = V(-.1, .42, 0), rear = p.at.x < -.3, high = p.id === 'interior';
  const dir = high ? V(1.6, 4.2, -5.2) : rear ? V(-4.6, 2.5, -4.2) : V(4.7, 2.4, -4.2);
  const f = narrow() ? 2.1 : Math.max(1.3, 2.05 / (vw / vh));
  return { eye: look.clone().addScaledVector(dir, f), look, sx: narrow() ? 0 : -.07, sy: narrow() ? .14 : .05, fov: 30 };
}
const focusShot = () => focusX ? xrayShot(current) : partShot(current);
const INTERIOR = { eye: V(-.2, .985, .02), look: V(.55, .6, .07), fov: 68 }, NOSE = { eye: V(6.1, .8, -.62), look: V(1.2, .68, 0) };
const DOOR = [V(1.2, 1.25, -3.2), V(.55, 1, -1.1)], OUT = [V(.55, 1, -1.1), V(3.2, 1.2, -4)];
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
function through(a, [c, d], b, e) {
  const u = 1 - e, m = mix(a, b, e);
  m.eye.set(0, 0, 0).addScaledVector(a.eye, u * u * u).addScaledVector(c, 3 * u * u * e).addScaledVector(d, 3 * u * e * e).addScaledVector(b.eye, e * e * e);
  return m;
}
function story() {
  if (ride && ride.k !== undefined) return rideShot(ride);
  if (j <= 1.04) return home();
  // phones widen the lens instead of stepping back: there is a bulkhead behind the seats
  const k = { eye: INTERIOR.eye.clone(), look: INTERIOR.look.clone(), sx: 0, sy: narrow() ? .06 : 0, fov: narrow() ? 88 : INTERIOR.fov }; if (narrow()) k.look.z = .15;
  return j <= 2 ? through(home(), DOOR, k, smooth(1.04, 1.96, j)) : through(k, OUT, nose(), smooth(2.04, 2.86, j));
}
// quick to leave, soft to land
const ease = t => { const u = 1 - (1 - t) ** 1.45; return u * u * u * (u * (u * 6 - 15) + 10); };
// a null target means: follow the scroll
function fly(s, ms) { from = shot; to = s; t0 = performance.now(); dur = calm ? 1 : ms; ty = tp = 0; wake(); }
const sph = new T.Spherical(), tmp = V(0, 0, 0);
function place(now) {
  const t = Math.min(1, (now - t0) / dur), e = ease(t);
  const dest = to ?? story();
  shot = t < 1 && from ? mix(from, dest, e) : dest;
  const look = shot.look; sph.setFromVector3(tmp.copy(shot.eye).sub(look));
  const q = 1 - Math.exp(-7.5 * dt); yaw += (ty - yaw) * q; pitch += (tp - pitch) * q;
  sph.theta += yaw; sph.phi = Math.min(1.53, Math.max(.18, sph.phi + pitch));
  camera.position.copy(look).add(tmp.setFromSpherical(sph));
  camera.position.y = Math.max(.12, camera.position.y);
  camera.lookAt(look); if (shot.roll) camera.rotateZ(shot.roll); camera.fov = shot.fov ?? 30;
  const far = Math.max(9, camera.position.distanceTo(look) + 3); scene.fog.near = far; scene.fog.far = far + 11; if (scene.background === null) { scene.fog.near = 90; scene.fog.far = 99; } dims.floor.fade.value = far;
  camera.setViewOffset(vw, vh, shot.sx * vw, shot.sy * vh, vw, vh);
  return t < 1 || Math.abs(ty - yaw) + Math.abs(tp - pitch) > .0004;
}
function resize() {
  const box = $('#stage'); if (vw === box.clientWidth && vh === box.clientHeight) return;
  vw = box.clientWidth; vh = box.clientHeight; renderer.setSize(vw, vh); camera.aspect = vw / vh; camera.updateProjectionMatrix();
  from = null; to = current ? focusShot() : boot && !lifted ? above() : null; shot = to ?? story(); if (tags[0].el.isConnected) measure(); wake();
}

// ---------- interface
let sub = null, menu = null;
const sync = () => menu?.show(document.body.classList.contains('ready') && chapter === 1 && !current);
function choose(s) { sub = s; menu.mark(s); open(PARTS.find(p => p.id === s.view), s); }
let focusX = null;
function open(p, s = null) {
  focusX = s?.xray ?? null;
  const stop = focusX || p.shut ? 0 : 1; if (jTo !== stop || j !== stop) go(stop, 1000);
  current = p; openAt = at; document.body.classList.add('focus'); sync();
  if (s) caption(s); else { $('#pt').textContent = p.name; $('#pd').textContent = p.text; }
  // the callout on the car names the sub-category
  for (const t of tags) if (t.part === p) { t.el.firstChild.textContent = s?.name ?? p.name; t.el.lastChild.textContent = s?.fact ?? p.fact; t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; }
  history.replaceState(null, '', '#' + (s?.id ?? p.id));
  setXray(focusX);
  fly(focusShot(), Math.abs(j - stop) > .5 ? 1100 : 900);
}
function back() { if (!current) return; current = null; focusX = null; setXray(null); if (jTo !== 1) go(1, 1000); document.body.classList.remove('focus'); sync(); history.replaceState(null, '', location.pathname); fly(null, 950); }
const step = d => sub ? choose(nextSub(sub, d)) : open(PARTS[(PARTS.indexOf(current) + d + PARTS.length) % PARTS.length]);
// callouts: a thin line from the part to a small card
const NS = 'http://www.w3.org/2000/svg', wires = document.createElementNS(NS, 'svg'), tags = [];
wires.id = 'wires'; wires.setAttribute('aria-hidden', 'true');
function callout(d, part, main) {
  const el = document.createElement(main ? 'button' : 'div'); el.className = 'card';
  el.append(Object.assign(document.createElement('b'), { textContent: d.name }), Object.assign(document.createElement('small'), { textContent: d.fact }));
  if (main) el.onclick = () => open(part);
  const g = document.createElementNS(NS, 'g'), l = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle');
  l.setAttribute('pathLength', '1'); c.setAttribute('r', '3.5'); g.append(l, c); wires.append(g);
  tags.push({ ...d, el, g, l, c, part, main });
}
for (const p of PARTS) callout({ ...p, ...p.pin }, p, false);
function measure() { for (const t of tags) { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; } }
function pins(moving) {
  const ready = document.body.classList.contains('ready') && !moving, tall = narrow() || vw <= 700;
  for (const t of tags) {
    const seen = t.main ? !current && j > .95 && j < 1.05 && (t.at.z > -.2 || camera.position.z < .4) : (focusX || t.part.shut ? o < .03 : o > .97) && (current === t.part || (!current && t.part.id === 'interior' && j > 1.95 && j < 2.05));
    const on = ready && seen;
    if (on !== t.on) { t.on = on; t.el.classList.toggle('on', on); t.g.classList.toggle('on', on); if (t.main) t.el.tabIndex = on ? 0 : -1; }
    if (!on) continue;
    tmp.copy(t.at).project(camera);
    const x = (tmp.x + 1) / 2 * vw, y = (1 - tmp.y) / 2 * vh, s = t.slot[tall ? 1 : 0];
    const m = tall ? 14 : 24, cx = Math.min(Math.max(s[0] * vw, m), vw - t.w - m), cy = s[1] * vh;
    t.el.style.transform = `translate(${cx}px,${cy}px)`;
    // leave the card from the edge nearest the part, with one short level run before the diagonal
    let d;
    if (x > cx + t.w + 20 || x < cx - 20) { const right = x > cx, ex = right ? cx + t.w : cx, ey = cy + t.h / 2, k = Math.min(26, Math.abs(x - ex) * .4) * (right ? 1 : -1); d = `M${x} ${y}L${ex + k} ${ey}L${ex} ${ey}`; }
    else { const ex = Math.min(Math.max(x, cx + 18), cx + t.w - 18), up = y < cy; d = `M${x} ${y}L${ex} ${up ? cy : cy + t.h}`; }
    t.l.setAttribute('d', d); t.c.setAttribute('cx', x); t.c.setAttribute('cy', y);
  }
}

let slow = 0, prev = 0, last = 0, idle = 0, warm = 4;
function setRatio(v) { if (renderer.getPixelRatio() !== v) renderer.setPixelRatio(v); }
function frame(now) {
  requestAnimationFrame(frame);
  if (warm > 0 && boot) { warm--; boot = now; }   // the lights wait for the first frames
  // a slow frame pauses the move instead of making it jump
  const gap = prev ? now - prev : 16; prev = now; dt = Math.min(gap, 50) / 1000;
  if (gap > 50 && !boot) { t0 += gap - 34; j0 += gap - 34; }
  settle();
  const b = pose(now) || j !== (scrub ?? jTo) || flash !== flashTo, a = place(now), m = current?.bay ? 1 : 0, k = current?.tail ? 1 : 0, h = current?.lamps ? 1 : 0;
  if (lampMix !== h) { lampMix = toward(lampMix, h, .7); dirty = 2; }
  if (bayMix !== m) { bayMix = toward(bayMix, m, .8); lightFill(); swing(); dirty = 2; }
  if (tailMix !== k) { tailMix = toward(tailMix, k, .8); lightFill(); dirty = 2; }
  const sd = menu?.on ? 1 : 0; if (side !== sd) { side = toward(side, sd, .7); dirty = 2; }
  const xk = xray ? 1 : 0;
  if (xrayK !== xk) { if (xk && !xrayLive) glassify(xray); xrayK = toward(xrayK, xk, .55); ghost.uniforms.k.value = xrayK * xrayK * (3 - 2 * xrayK); if (!xrayK) glassify(null); dirty = 2; }
  if (a || b) dirty = 2;
  if (canvas.getBoundingClientRect().bottom <= 0) { dirty = 2; last = 0; return; }   // scrolled past: nothing to draw
  canvas.style.visibility = ride?.off ? 'hidden' : '';
  if (ride?.off) { last = 0; return; }   // out of sight: nothing to draw
  if (dirty <= 0) {
    // at rest: one supersampled frame, then stop drawing
    last = 0;
    if (ride?.k !== undefined) return;   // over the page nothing is resized: a resize costs a frame when the scroll starts again
    if (!still && ++idle > 1) { still = true; setRatio(sharp()); mirror.setSize(2048, 2048); renderer.render(scene, camera); pins(false); }
    return;
  }
  dirty--; idle = 0;
  if (still) { still = false; mirror.setSize(MIRROR, MIRROR); }
  setRatio(ratio);
  renderer.render(scene, camera);
  pins(now - t0 < dur * .94);
  if (last && now - last < 300) { slow = slow * .92 + (now - last) * .08; if (slow > 21 && ratio > lowest) { ratio = Math.max(lowest, ratio - .25); slow = 16; } }
  last = now;
}

const progress = v => dispatchEvent(new CustomEvent('garage-load', { detail: v }));
export async function start() {
  progress(.12); shell(); await car(); resize(); progress(.8);
  shade.visible = true;   // ready before the car first leaves the room
  await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 6000))]); renderer.initTexture(shade.material.map); shade.visible = false; progress(.94);
  place(performance.now()); renderer.render(scene, camera); progress(1); await new Promise(r => setTimeout(r, 350));
  $('#stage').replaceChildren(canvas); $('#pins').append(wires, ...tags.map(t => t.el)); measure(); document.fonts?.ready.then(() => { measure(); wake(); });
  document.body.classList.add('three');
  menu = mountMenu(choose); toggle.onclick = press; label();
  const stage = $('#stage'); let down = null, moved = false;
  stage.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; moved = false; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true; down.x = e.clientX; down.y = e.clientY;
    const m = current ? .75 : 9; ty = Math.max(-m, Math.min(m, ty - dx / vw * 3.4)); tp = Math.max(-.7, Math.min(.3, tp - dy / vh * 1.6)); wake();
  });
  stage.addEventListener('pointerup', () => { if (down && !moved && !current) press(); down = null; });
  stage.addEventListener('pointercancel', () => { down = null; });
  addEventListener('resize', resize);
  addEventListener('keydown', e => { if (!current) return; if (e.key === 'Escape') back(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  $('#back').onclick = back; $('#next').onclick = () => step(1);
  canvas.addEventListener('webglcontextlost', () => location.replace(location.pathname + '?no3d'));
  if (location.hash) history.replaceState(null, '', location.pathname);
  await window.blinkHold?.();   // hand over while the preloader's headlights are on
  if (calm) { fly(null, 1); ready(); }
  else { from = null; to = shot = above(); dur = 1; boot = performance.now(); drawn = false; pose(boot); place(boot); renderer.render(scene, camera); }
  if (calm) document.body.classList.add('lights');   // otherwise the preloader goes once the view from above has been drawn
  requestAnimationFrame(frame);
}
export const dbg = { T, scene, camera, MATS, renderer, mirror: () => mirror, dims, go, get j() { return j; }, get lit() { return lit; }, grab(x = 2) { setRatio(x); mirror.setSize(2048, 2048); renderer.render(scene, camera); still = true; return new Promise(r => canvas.toBlob(r, 'image/jpeg', .93)); }, set(e, l, k) { j = jFrom = jTo = k ?? j; scrub = null; drawn = false; from = null; to = shot = { eye: V(...e), look: V(...l), sx: 0, sy: 0 }; yaw = pitch = ty = tp = 0; wake(); } };
