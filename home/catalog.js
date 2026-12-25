// The parts catalogue in three categories. A sub-category opens the car at the view that shows it.
// view: a camera view id from car3d.js PARTS / views/data.json. xray: mesh tags kept solid while the rest of the car turns to glass (3D only). Sub-categories follow the 2026 product catalogue.
export const CATS = [
  { id: 'mechanical', name: 'Mechanical Spare Parts', short: 'Mechanical', fact: 'Engine, cooling, suspension, brakes', subs: [
    { id: 'engine', xray: ['engine', 'plenum', 'airbox', 'exhaust'], name: 'Engine', view: 'covers', fact: 'Manifolds, covers, timing, turbos', text: 'Intake manifolds, tappet covers and packings, timing kits and tensioners, damper crank pulleys, oil chambers, EGR valves, turbos and actuators, engine mountings.' },
    { id: 'cooling', xray: ['tank', 'cover:tank', 'hose'], name: 'Cooling', view: 'covers', fact: 'Pumps, tanks, radiators', text: 'Water pumps, auxiliary coolant pumps, coolant tanks, thermostat elbows, oil coolers, radiator fans, return and overflow pipes.' },
    { id: 'ac', xray: ['tank', 'cover:tank', 'hose'], name: 'Air conditioning', view: 'bonnet', fact: 'Compressors, condensers, blowers', text: 'AC compressors, radiator condensers and cooling coils, fan blowers.' },
    { id: 'fuel', xray: ['hose', 'airbox', 'plenum'], name: 'Fuel, air and filters', view: 'covers', fact: 'Fuel supply, hoses, filters', text: 'Fuel supply systems, air, coolant and fuel hoses, and all types of filters.' },
    { id: 'suspension', xray: ['spring', 'brakes', 'nut'], name: 'Suspension and steering', view: 'struts', fact: 'Struts, air suspension, arms', text: 'Shock struts, Airmatic struts, bellow balloons, air pumps and valve blocks, strut mounts and kits, lower arms, links, tie rod ends, ball joints, bushings, power steering racks, spiral cables.' },
    { id: 'brakes', xray: ['brakes', 'nut'], name: 'Brakes and wheel bearings', view: 'brakes', fact: 'Pads, discs, sensors, bearings', text: 'Brake pads and discs, wear pad sensors, ABS wheel speed sensors, parking brake motors, wheel bearings.' },
    { id: 'transmission', xray: ['engine', 'exhaust'], name: 'Transmission', view: 'covers', fact: 'Gearbox parts, clutch sets', text: 'Transmission parts, gear select modules, clutch sets.' },
    { id: 'sensors', xray: ['engine', 'brakes'], name: 'Sensors and electrics', view: 'covers', fact: 'Sensors, coils, modules', text: 'O2, NOx, EGT and lambda sensors, air mass (MAF) sensors, TPMS and parking sensors, heater plugs and ignition coils, modules, fuses and relays.' },
  ] },
  { id: 'interior', name: 'Interior Cosmetic Parts', short: 'Interior', fact: 'Upgrade kits, vents, switches, trims', subs: [
    { id: 'upgrade-kits', xray: ['cabin', 'red', 'doorL:red', 'doorR:red', 'doorL:doorcard', 'doorR:doorcard', 'lining'], name: 'Interior upgrade kits', view: 'interior', fact: 'Wheel, digital dash', text: 'Interior upgrade kits: steering wheels, digital dashboards and trims.' },
    { id: 'ac-vents', xray: ['cabin', 'red', 'doorL:red', 'doorR:red', 'doorL:doorcard', 'doorR:doorcard', 'lining'], name: 'AC vents', view: 'interior', fact: 'Vents and bezels', text: 'AC vents and their trims.' },
    { id: 'switches', xray: ['cabin', 'red', 'doorL:red', 'doorR:red', 'doorL:doorcard', 'doorR:doorcard', 'lining'], name: 'Switches and buttons', view: 'interior', fact: 'Panels and buttons', text: 'Switches, switch panels and buttons.' },
    { id: 'door-handles', xray: ['cabin', 'red', 'doorL:red', 'doorR:red', 'doorL:doorcard', 'doorR:doorcard', 'lining'], name: 'Door handles and locks', view: 'interior', fact: 'Handles, locks, latches', text: 'Door handles, locks and latches.' },
    { id: 'window-lifters', xray: ['cabin', 'red', 'doorL:red', 'doorR:red', 'doorL:doorcard', 'doorR:doorcard', 'lining'], name: 'Window lifters', view: 'interior', fact: 'Regulators and motors', text: 'Window lifters for doors.' },
    { id: 'trims', xray: ['cabin', 'red', 'doorL:red', 'doorR:red', 'doorL:doorcard', 'doorR:doorcard', 'lining'], name: 'Cup holders and roller trims', view: 'interior', fact: 'Console trims', text: 'Cup holders and roller trims for the centre console.' },
    { id: 'sunroof', xray: ['cabin', 'red', 'doorL:red', 'doorR:red', 'doorL:doorcard', 'doorR:doorcard', 'lining'], name: 'Sunroof parts', view: 'interior', fact: 'Sunroof accessories', text: 'Sunroof parts and accessories.' },
  ] },
  { id: 'exterior', name: 'Exterior Body Parts', short: 'Exterior', fact: 'Lights, panels, bumpers, body kits', subs: [
    { id: 'head-lights', name: 'Head lights', view: 'headlights', fact: 'Units, lenses, bulbs', text: 'Head lights, head light glass lenses, reflectors, fog covers, DRLs, halogen and LED bulbs.' },
    { id: 'tail-lights', name: 'Tail lights', view: 'spoiler', fact: 'Complete units', text: 'Tail lights for the rear of the car.' },
    { id: 'bonnets', name: 'Bonnets and fenders', view: 'bonnet', fact: 'Panels, grilles, lifters', text: 'Bonnets and fenders, bonnet hood grilles, fender and body shields, bonnet and boot lifters.' },
    { id: 'bumpers', name: 'Bumpers and grilles', view: 'headlights', fact: 'Bumpers, brackets, chrome', text: 'Bumpers and brackets, bumper chrome, show grilles, tie member supports, washer and tow caps.' },
    { id: 'mirrors', name: 'Side mirrors', view: 'mirrors', fact: 'Housings and glass', text: 'Side mirrors, mirror housings and glass.' },
    { id: 'body-kits', name: 'Spoilers and body kits', view: 'spoiler', fact: 'Spoilers, diffusers, kits', text: 'Spoilers and diffusers, and premium upgrade body kits for ultra premium cars.' },
    { id: 'wheel-arches', name: 'Wheel arches and trims', view: 'brakes', fact: 'Arches, flaps, wipers', text: 'Wheel arches and fuel flaps, mud flaps, wheel nuts and bolts, wipers and washers.' },
  ] },
];
export const SUBS = CATS.flatMap(c => c.subs.map(s => ({ ...s, cat: c })));
// the next or previous sub-category within the same category
export const nextSub = (s, d) => { const l = s.cat.subs, i = l.findIndex(x => x.id === s.id); return SUBS.find(x => x.id === l[(i + d + l.length) % l.length].id); };

const CSS = `
#cats{position:absolute;z-index:4;pointer-events:none;right:clamp(20px,4vw,56px);top:50%;width:clamp(280px,25vw,350px);padding:18px;border-radius:8px;background:rgba(10,10,11,.78);border:1px solid var(--line);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);opacity:0;visibility:hidden;transform:translate(16px,-50%);transition:opacity .45s var(--ease),transform .6s var(--ease),visibility 0s .6s}
.menu #cats{pointer-events:auto;opacity:1;visibility:visible;transform:translate(0,-50%);transition-delay:.15s,.15s,0s}
#cats .eye{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--orange);margin-bottom:12px}
#cats ul{list-style:none;padding:0;display:grid;gap:5px}
#cats li button{width:100%;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;text-align:left;padding:9px 12px;border-radius:6px;border:1px solid transparent;background:rgba(255,255,255,.035);transition:border-color .25s,background .25s}
#cats li button:hover,#cats li button:focus-visible,#cats li button[aria-current]{border-color:var(--orange);background:rgba(238,169,60,.08)}
#cats li i{font-style:normal;font-size:12px;color:var(--mute);font-variant-numeric:tabular-nums}
#cats li b{display:block;font-size:15px;font-weight:600;line-height:1.25}
#cats li small{display:block;margin-top:2px;font-size:12.5px;line-height:1.35;color:#a9a49d}
#cats li em{font-style:normal;color:var(--orange);transition:transform .3s var(--ease)}#cats li button:hover em{transform:translateX(3px)}
#cats .up{display:flex;align-items:center;gap:8px;margin:-4px 0 10px -4px;padding:6px 4px;font-size:13px;color:var(--mute)}#cats .up:hover{color:var(--ink)}
#cats h3{font-family:var(--head);font-style:italic;font-weight:900;font-size:20px;letter-spacing:-.01em;line-height:1.15;margin-bottom:12px}
#cats{max-height:calc(100% - 230px);overflow-y:auto;scrollbar-width:thin}
#cats .l2 li small{display:none}#cats .l2 li button{padding:10px 12px}
#cats .lvl{animation:catIn .45s var(--ease)}@keyframes catIn{from{opacity:0;transform:translateX(10px)}}
#part .eye{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--orange);margin-bottom:8px}
@media(max-width:700px),(max-aspect-ratio:1/1){
 #cats{left:14px;right:14px;top:auto;bottom:calc(100lvh - 100svh + max(150px,env(safe-area-inset-bottom) + 130px));width:auto;padding:12px;transform:translateY(12px)}
 .menu #cats{transform:none}
 #cats .eye{margin-bottom:8px}#cats h3{font-size:16px;margin-bottom:8px}
 #cats .l1 ul{grid-template-columns:repeat(3,minmax(0,1fr))}
 #cats .l1 li button{grid-template-columns:1fr;gap:2px;padding:10px 8px;text-align:center}
 #cats .l1 li i,#cats .l1 li small,#cats .l1 li em{display:none}
 #cats .l2 ul{display:flex;flex-wrap:wrap;gap:5px}
 #cats .l2 li button{grid-template-columns:1fr;padding:6px 10px}#cats .l2 li small,#cats .l2 li i,#cats .l2 li em{display:none}#cats .l2 li b{font-size:13px;font-weight:500}
 .menu #intro .sub{display:none}
}
@media(prefers-reduced-motion:reduce){#cats .lvl{animation:none}}
`;

// the menu over the garage. pick(sub) opens the car at that sub-category.
export function mountMenu(pick) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const box = Object.assign(document.createElement('nav'), { id: 'cats' });
  box.setAttribute('aria-label', 'Part categories'); box.inert = true;
  document.querySelector('#pane').append(box);
  let cat = null, chosen = null;
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const item = (n, name, fact, onclick, current) => {
    const b = el('button', { type: 'button', onclick }, el('i', { textContent: String(n).padStart(2, '0') }), el('span', {}, el('b', { textContent: name }), el('small', { textContent: fact })), el('em', { textContent: '\u2192', ariaHidden: 'true' }));
    if (current) b.setAttribute('aria-current', 'true');
    return el('li', {}, b);
  };
  function draw(focus) {
    let lvl;
    if (!cat) lvl = el('div', { className: 'lvl l1' }, el('p', { className: 'eye', textContent: 'Find your part' }),
      el('ul', {}, ...CATS.map((c, i) => item(i + 1, innerWidth <= 700 || innerWidth < innerHeight ? c.short : c.name, c.fact, () => { cat = c; draw(true); }, chosen?.cat === c))));
    else lvl = el('div', { className: 'lvl l2' },
      el('button', { type: 'button', className: 'up', textContent: '\u2190 All categories', onclick: () => { cat = null; draw(true); } }),
      el('h3', { textContent: cat.name }),
      el('ul', {}, ...cat.subs.map((s, i) => item(i + 1, s.name, s.fact, () => { chosen = SUBS.find(x => x.id === s.id); pick(chosen); }, chosen?.id === s.id))));
    box.replaceChildren(lvl);
    if (focus) box.querySelector('li button')?.focus({ preventScroll: true });
  }
  draw();
  // a category picked further down the page opens here
  addEventListener('garage-cat', e => { const c = CATS.find(x => x.id === e.detail); if (c) { cat = c; draw(); } });
  let on = false, wide = innerWidth <= 700 || innerWidth < innerHeight;
  addEventListener('resize', () => { const w = innerWidth <= 700 || innerWidth < innerHeight; if (w !== wide) { wide = w; draw(); } });
  return {
    // shown while the car stands open and no part is in focus
    show(v) { if (v === on) return; on = v; box.inert = !v; document.body.classList.toggle('menu', v); if (v) draw(); },
    get on() { return on; },
    // keep the menu on the category of the part last opened
    mark(s) { chosen = s; cat = s.cat; },
  };
}

// the heading over a sub-category: category name above, sub-category text below
export function caption(s) {
  const pt = document.querySelector('#pt'), part = document.querySelector('#part');
  let eye = part.querySelector('.eye'); if (!eye) { eye = Object.assign(document.createElement('p'), { className: 'eye' }); part.prepend(eye); }
  eye.textContent = s.cat.name; pt.textContent = s.name; document.querySelector('#pd').textContent = s.text;
  document.querySelector('#next').textContent = 'Next in ' + s.cat.short;
}
