// The garage without 3D: pictures rendered from the same 3D car, for browsers that block WebGL.
const HERE = new URL('./views/', import.meta.url), $ = s => document.querySelector(s), body = document.body.classList;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PARTS = ['headlights', 'bonnet', 'brakes', 'struts', 'covers', 'interior', 'mirrors', 'spoiler'], STOPS = ['closed', 'open', 'inside', 'finale'];
const TEXT = [
  ['Step inside the garage', 'Scroll or press the button to open the car.', 'Open the car'],
  ['Step inside the garage', 'Pick a card for a closer look, or keep scrolling.', 'Close the car'],
  ['The interior', 'Red seats fixed to a bare carbon tub, facing a racing wheel.', 'Back to car'],
  ['', '', 'Back to car'],
];
const NS = 'http://www.w3.org/2000/svg', stage = $('#stage'), pins = $('#pins'), wires = document.createElementNS(NS, 'svg');
let data, stop = 0, part = null, turn = 0, busy = 0;
const set = () => innerWidth / innerHeight < 1 ? 'tall' : 'wide';
const file = v => new URL(`${set()}-${v}.webp?v=4`, HERE).href;
const view = () => part ?? STOPS[stop];

// pictures are fetched and decoded ahead of time, one after another
const store = new Map();
const get = v => { const u = file(v); if (!store.has(u)) { const i = new Image(); i.src = u; store.set(u, i); } return store.get(u); };
async function picture(words) {
  const mine = ++turn, img = get(view());
  img.alt = part ? `${data[set()].views[part].title} of the Apollo IE` : 'Black carbon Apollo Intensa Emozione in a dark garage';
  img.className = 'still'; await img.decode().catch(() => {});
  if (mine !== turn) return;
  words?.();
  const old = [...stage.querySelectorAll('.still')].filter(o => o !== img); stage.append(img);
  if (!calm && old.length) await img.animate([{ opacity: 0, transform: 'scale(1.035)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,.7,.2,1)' }).finished.catch(() => {});
  old.forEach(o => o.remove());
  if (mine === turn) cards();
}
function cards() {
  const d = data[set()], list = d.views[view()].cards, k = Math.max(innerWidth / d.w, innerHeight / d.h);
  const ox = (innerWidth - d.w * k) / 2, oy = (innerHeight - d.h * k) / 2;
  wires.replaceChildren(); pins.replaceChildren(wires);
  for (const c of list) {
    const el = document.createElement(c.part ? 'button' : 'div'); el.className = 'card';
    el.append(Object.assign(document.createElement('b'), { textContent: c.name }), Object.assign(document.createElement('small'), { textContent: c.fact }));
    if (c.part) el.onclick = () => open(PARTS.find(p => d.views[p].title === c.part));
    pins.append(el);
    const w = el.offsetWidth, h = el.offsetHeight, m = innerWidth <= 700 ? 14 : 24, x = ox + c.ax * d.w * k, y = oy + c.ay * d.h * k;
    const cx = Math.min(Math.max(c.x * innerWidth, m), innerWidth - w - m), cy = Math.min(c.y * innerHeight, innerHeight - h - m);
    el.style.transform = `translate(${cx}px,${cy}px)`;
    let line;
    if (x > cx + w + 20 || x < cx - 20) { const r = x > cx, ex = r ? cx + w : cx, ey = cy + h / 2, q = Math.min(26, Math.abs(x - ex) * .4) * (r ? 1 : -1); line = `M${x} ${y}L${ex + q} ${ey}L${ex} ${ey}`; }
    else { const ex = Math.min(Math.max(x, cx + 18), cx + w - 18); line = `M${x} ${y}L${ex} ${y < cy ? cy : cy + h}`; }
    const g = document.createElementNS(NS, 'g'), l = document.createElementNS(NS, 'path'), o = document.createElementNS(NS, 'circle');
    l.setAttribute('pathLength', '1'); l.setAttribute('d', line); o.setAttribute('r', '3.5'); o.setAttribute('cx', x); o.setAttribute('cy', y); g.append(l, o); wires.append(g);
    requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('on'); g.classList.add('on'); }));
  }
}
function show() {
  pins.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
  picture(() => {
    body.toggle('focus', !!part); body.toggle('finale', !part && stop === 3); body.toggle('lit', !part && stop === 3);
    if (part) { const v = data[set()].views[part]; $('#pt').textContent = v.title; $('#pd').textContent = v.text; }
    const [h, p, b] = TEXT[stop], box = $('#intro'); box.firstElementChild.textContent = h; box.lastElementChild.textContent = p; $('#toggle').textContent = b;
  });
}
function open(p) { part = p; stop = 1; show(); }
function back() { if (part) { part = null; show(); } }
const next = d => open(PARTS[(PARTS.indexOf(part) + d + PARTS.length) % PARTS.length]);
function move(d) {
  const now = performance.now(), to = Math.min(3, Math.max(0, stop + d));
  if (part || to === stop || now < busy || !body.contains('ready')) return;
  busy = now + 750; stop = to; show();
}

export async function start() {
  data = await (await fetch(new URL('data.json?v=4', HERE))).json();
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.still{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' }));
  $('#intro').lastElementChild.textContent = TEXT[0][1];
  wires.id = 'wires'; wires.setAttribute('aria-hidden', 'true');
  dispatchEvent(new CustomEvent('garage-load', { detail: .5 }));
  await Promise.race([picture(), new Promise(r => setTimeout(r, 8000))]);
  dispatchEvent(new CustomEvent('garage-load', { detail: 1 }));
  await window.blinkHold?.();
  body.add('lights', 'ready');
  (async () => { for (const v of ['open', ...PARTS, 'inside', 'finale']) await get(v).decode().catch(() => {}); })();
  $('#toggle').onclick = () => { stop = stop === 1 ? 0 : 1; show(); };
  $('#back').onclick = back; $('#next').onclick = () => next(1);
  let roll = 0, quiet = 0;
  addEventListener('wheel', e => { clearTimeout(quiet); quiet = setTimeout(() => { roll = 0; }, 160); roll += e.deltaY * (e.deltaMode ? 30 : 1); if (Math.abs(roll) > 60) { move(Math.sign(roll)); roll = 0; } }, { passive: true });
  let y0 = null;
  stage.style.touchAction = 'none';
  stage.addEventListener('pointerdown', e => { y0 = e.clientY; });
  stage.addEventListener('pointerup', e => { if (y0 === null) return; const d = y0 - e.clientY; y0 = null; if (Math.abs(d) > 40) move(Math.sign(d)); });
  addEventListener('keydown', e => {
    if (part) { if (e.key === 'Escape') back(); if (e.key === 'ArrowRight') next(1); if (e.key === 'ArrowLeft') next(-1); }
    else if (e.key === 'ArrowDown') move(1); else if (e.key === 'ArrowUp') move(-1);
  });
  let wide = set(); addEventListener('resize', () => { if (set() !== wide) { wide = set(); show(); } else cards(); });
}
