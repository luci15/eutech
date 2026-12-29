// The parts catalogue in three categories. A sub-category opens the car at the view that shows it.
// The camera, light and pointer for each one are in shots.js, under the same id. Sub-categories follow the 2026 product catalogue.
export const CATS = [
  { id: 'mechanical', name: 'Mechanical Spare Parts', short: 'Mechanical', fact: 'Engine, cooling, suspension, brakes', subs: [
    { id: 'engine', name: 'Engine', fact: 'Manifolds, covers, timing, turbos', text: 'Intake manifolds, tappet covers and packings, timing kits and tensioners, damper crank pulleys, oil chambers, EGR valves, turbos and actuators, engine mountings.' },
    { id: 'cooling', name: 'Cooling', fact: 'Pumps, tanks, radiators', text: 'Water pumps, auxiliary coolant pumps, coolant tanks, thermostat elbows, oil coolers, radiator fans, return and overflow pipes.' },
    { id: 'ac', name: 'Air conditioning', fact: 'Compressors, condensers, blowers', text: 'AC compressors, radiator condensers and cooling coils, fan blowers.' },
    { id: 'fuel', name: 'Fuel, air and filters', fact: 'Fuel supply, hoses, filters', text: 'Fuel supply systems, air, coolant and fuel hoses, and all types of filters.' },
    { id: 'suspension', name: 'Suspension and steering', fact: 'Struts, air suspension, arms', text: 'Shock struts, Airmatic struts, bellow balloons, air pumps and valve blocks, strut mounts and kits, lower arms, links, tie rod ends, ball joints, bushings, power steering racks, spiral cables.' },
    { id: 'brakes', name: 'Brakes and wheel bearings', fact: 'Pads, discs, sensors, bearings', text: 'Brake pads and discs, wear pad sensors, ABS wheel speed sensors, parking brake motors, wheel bearings.' },
    { id: 'transmission', name: 'Transmission', fact: 'Gearbox parts, clutch sets', text: 'Transmission parts, gear select modules, clutch sets.' },
    { id: 'sensors', name: 'Sensors and electrics', fact: 'Sensors, coils, modules', text: 'O2, NOx, EGT and lambda sensors, air mass (MAF) sensors, TPMS and parking sensors, heater plugs and ignition coils, modules, fuses and relays.' },
  ] },
  { id: 'interior', name: 'Interior Cosmetic Parts', short: 'Interior', fact: 'Upgrade kits, vents, switches, trims', subs: [
    { id: 'upgrade-kits', name: 'Interior upgrade kits', fact: 'Wheel, digital dash', text: 'Interior upgrade kits: steering wheels, digital dashboards and trims.' },
    { id: 'ac-vents', name: 'AC vents', fact: 'Vents and bezels', text: 'AC vents and their trims.' },
    { id: 'switches', name: 'Switches and buttons', fact: 'Panels and buttons', text: 'Switches, switch panels and buttons.' },
    { id: 'door-handles', name: 'Door handles and locks', fact: 'Handles, locks, latches', text: 'Door handles, locks and latches.' },
    { id: 'window-lifters', name: 'Window lifters', fact: 'Regulators and motors', text: 'Window lifters for doors.' },
    { id: 'trims', name: 'Cup holders and roller trims', fact: 'Console trims', text: 'Cup holders and roller trims for the centre console.' },
  ] },
  { id: 'exterior', name: 'Exterior Body Parts', short: 'Exterior', fact: 'Lights, panels, bumpers, body kits', subs: [
    { id: 'head-lights', name: 'Head lights', fact: 'Units, lenses, bulbs', text: 'Head lights, head light glass lenses, reflectors, fog covers, DRLs, halogen and LED bulbs.' },
    { id: 'tail-lights', name: 'Tail lights', fact: 'Complete units', text: 'Tail lights for the rear of the car.' },
    { id: 'bonnets', name: 'Bonnets and fenders', fact: 'Panels, grilles, lifters', text: 'Bonnets and fenders, bonnet hood grilles, fender and body shields, bonnet and boot lifters.' },
    { id: 'bumpers', name: 'Bumpers and grilles', fact: 'Bumpers, brackets, chrome', text: 'Bumpers and brackets, bumper chrome, show grilles, tie member supports, washer and tow caps.' },
    { id: 'mirrors', name: 'Side mirrors', fact: 'Housings and glass', text: 'Side mirrors, mirror housings and glass.' },
    { id: 'body-kits', name: 'Spoilers and body kits', fact: 'Spoilers, diffusers, kits', text: 'Spoilers and diffusers, and premium upgrade body kits for ultra premium cars.' },
    { id: 'wheel-arches', name: 'Wheel arches and trims', fact: 'Arches, flaps, wipers', text: 'Wheel arches and fuel flaps, mud flaps, wheel nuts and bolts, wipers and washers.' },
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
 #cats .l2 ul{display:flex;flex-wrap:wrap;gap:5px}
 #cats .l2 li button{grid-template-columns:1fr;padding:6px 10px}#cats .l2 li small,#cats .l2 li i,#cats .l2 li em{display:none}#cats .l2 li b{font-size:13px;font-weight:500}
 .menu #intro .sub{display:none}
}
@media(prefers-reduced-motion:reduce){#cats .lvl{animation:none}}
button.card{visibility:hidden;color:inherit;font:inherit;text-align:left;cursor:pointer}button.card.on{visibility:visible}
@media(max-width:700px){button.card{min-height:44px}}
`;

const NS = 'http://www.w3.org/2000/svg';
// one callout: a card, and the thin line from it to a dot on the part. A category's card is a button.
export function callout(d) {
  const el = document.createElement(d.cat ? 'button' : 'div'), g = document.createElementNS(NS, 'g'), l = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle');
  el.className = 'card'; el.append(Object.assign(document.createElement('b'), { textContent: d.name }), Object.assign(document.createElement('small'), { textContent: d.fact }));
  l.setAttribute('pathLength', '1'); c.setAttribute('r', '3.5'); g.append(l, c);
  if (d.cat) { el.type = 'button'; el.dataset.cat = d.cat; }
  return { el, g,
    on(v) { el.classList.toggle('on', v); g.classList.toggle('on', v); },
    // x, y: the part. cx, cy, w, h: the card. The line leaves the card from the edge nearest the part, with one short level run before the diagonal
    lay(x, y, cx, cy, w, h) {
      el.style.transform = `translate(${cx}px,${cy}px)`;
      let nx, ny, end = '';
      if (x > cx + w + 20 || x < cx - 20) { const right = x > cx, ex = right ? cx + w : cx; ny = cy + h / 2; nx = ex + Math.min(26, Math.abs(x - ex) * .4) * (right ? 1 : -1); end = `L${ex} ${ny}`; }
      else { nx = Math.min(Math.max(x, cx + 18), cx + w - 18); ny = y < cy ? cy : cy + h; }
      l.setAttribute('d', `M${x} ${y}L${nx} ${ny}${end}`); c.setAttribute('cx', x); c.setAttribute('cy', y);
    } };
}

// the parts card. The three categories are pointers on the car; one of them opens the card with its parts.
// pick(sub) opens the car at that sub-category. changed() runs when the card opens or closes.
export function mountMenu(pick, changed) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const box = Object.assign(document.createElement('nav'), { id: 'cats' });
  box.setAttribute('aria-label', 'Parts in this category'); box.inert = true;
  document.querySelector('#pane').append(box);
  let cat = null, chosen = null, on = false, held = false;
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const item = (n, name, fact, onclick, current) => {
    const b = el('button', { type: 'button', onclick }, el('i', { textContent: String(n).padStart(2, '0') }), el('span', {}, el('b', { textContent: name }), el('small', { textContent: fact })), el('em', { textContent: '\u2192', ariaHidden: 'true' }));
    if (current) b.setAttribute('aria-current', 'true');
    return el('li', {}, b);
  };
  function draw() {
    const v = on && !!cat; box.inert = !v; document.body.classList.toggle('menu', v);
    if (v) box.replaceChildren(el('div', { className: 'lvl l2' },
      el('button', { type: 'button', className: 'up', textContent: '\u2190 All categories', onclick: () => set(null) }),
      el('h3', { textContent: cat.name }),
      el('ul', {}, ...cat.subs.map((s, i) => item(i + 1, s.name, s.fact, () => { chosen = SUBS.find(x => x.id === s.id); pick(chosen); }, chosen?.id === s.id)))));
  }
  function set(id) {
    const was = cat; cat = CATS.find(c => c.id === id) ?? null; draw(); changed();
    if (cat) box.querySelector('li button')?.focus({ preventScroll: true });
    else if (was) setTimeout(() => document.querySelector(`[data-cat="${was.id}"].card`)?.focus({ preventScroll: true }), 700);
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && on && cat) set(null); });
  // a category picked further down the page opens here
  addEventListener('garage-sub', e => { const s = SUBS.find(x => x.id === e.detail); if (s) { chosen = s; cat = s.cat; pick(s); } });
  addEventListener('garage-cat', e => { cat = CATS.find(x => x.id === e.detail) ?? cat; if (on) { draw(); changed(); } else held = true; });
  return {
    open: set,
    // on while the car stands open and no part is in focus. keep: a part is in focus, so its category stays open behind it
    show(v, keep) { if (v === on) return; on = v; if (v) held = false; else if (!keep && !held) cat = null; draw(); },
    get on() { return on; }, get cat() { return cat; },
    // keep the card on the category of the part last opened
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
