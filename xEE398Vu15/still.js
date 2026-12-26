// The garage without 3D: pictures rendered from the same 3D car, for browsers that block WebGL.
import { mountMenu, caption, nextSub, callout, SUBS } from './catalog.js?v=14';
const HERE = new URL('./views/', import.meta.url), $ = s => document.querySelector(s), body = document.body.classList;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STOPS = { 0: 'closed', 1: 'open', 1.3: 'back', 1.6: 'side', 2: 'inside', 3: 'finale' };
const TEXT = [
  ['Step inside the garage', 'Scroll or press the button to open the car.', 'Open the car'],
  ['Step inside the garage', 'Pick a category on the car, or keep scrolling.', 'Close the car'],
  ['The interior', 'Red seats fixed to a bare carbon tub, facing a racing wheel.', 'Back to car'],
  ['', '', 'Back to car'],
  ['All the way round', 'Keep scrolling to step inside.', 'Back to car'],
];
const stage = $('#stage'), pins = $('#pins'), wires = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
let data, stop = 0, part = null, turn = 0, menu = null;
const W = () => stage.clientWidth, H = () => stage.clientHeight;
const set = () => W() / H() < 1 ? 'tall' : 'wide';
const file = v => new URL(`${set()}-${v}.webp?v=12`, HERE).href;
const listed = () => !part && stop === 1 && !!menu?.cat;   // the parts card is open: on wide screens the car stands further left
const view = () => part ? part.id : listed() && set() === 'wide' ? 'menu' : STOPS[stop];

// pictures are fetched and decoded ahead of time, one after another
const store = new Map();
const get = v => { const u = file(v); if (!store.has(u)) { const i = new Image(); i.src = u; store.set(u, i); } return store.get(u); };
async function picture(words) {
  const mine = ++turn, img = get(view());
  img.alt = part ? `${part.name} on the car` : 'Black carbon Apollo Intensa Emozione in a dark garage';
  img.className = 'still'; await img.decode().catch(() => {});
  if (mine !== turn) return;
  words?.();
  const old = [...stage.querySelectorAll('.still')].filter(o => o !== img); stage.append(img);
  if (!calm && old.length) await img.animate([{ opacity: 0, transform: 'scale(1.035)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,.7,.2,1)' }).finished.catch(() => {});
  old.forEach(o => o.remove());
  if (mine === turn) cards();
}
function cards() {
  const d = data[set()], list = listed() ? [] : d.views[view()].cards, k = Math.max(W() / d.w, H() / d.h);
  const ox = (W() - d.w * k) / 2, oy = (H() - d.h * k) / 2;
  wires.replaceChildren(); pins.replaceChildren(wires);
  for (const c of list) {
    const t = callout(c), el = t.el; pins.append(el); wires.append(t.g);
    if (c.cat) el.onclick = () => menu.open(c.cat);
    const w = el.offsetWidth, h = el.offsetHeight, m = W() <= 700 ? 14 : 24;
    t.lay(ox + c.ax * d.w * k, oy + c.ay * d.h * k, Math.min(Math.max(c.x * W(), m), W() - w - m), Math.min(c.y * H(), H() - h - m), w, h);
    requestAnimationFrame(() => requestAnimationFrame(() => t.on(true)));
  }
}
function show() {
  pins.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
  picture(() => {
    body.toggle('focus', !!part); body.toggle('finale', !part && stop === 3); body.toggle('lit', !part && stop === 3);
    if (part) caption(part);
    menu?.show(!part && stop === 1, !!part);
    const [h, p, b] = TEXT[stop % 1 ? 4 : stop], box = $('#intro'); box.firstElementChild.textContent = h; box.lastElementChild.textContent = p; $('#toggle').textContent = b;
  });
}
let at = 0, openAt = 0, reached = 0, walked = 0;
// the next picture in the category is fetched while this one is being looked at
function choose(s) { part = s; openAt = at; stop = 1; menu.mark(s); show(); get(nextSub(s, 1).id).decode().catch(() => {}); }
function back() { if (part) { part = null; show(); } }
const next = d => part && choose(nextSub(part, d));
// v: 0 to 3, from the page scroll
export function seek(v, blink, round = 0) {
  at = v + round; reached = v; walked = round; if (!body.contains('ready')) return;
  const n = v > .5 && v < 1.5 && round > .5 ? (round > 1.5 ? 1.6 : 1.3) : Math.min(3, Math.max(0, Math.round(v)));
  if (part ? Math.abs(at - openAt) < .3 : n === stop) return;
  part = null; stop = n; show();
}

export async function start() {
  data = await (await fetch(new URL('data.json?v=12', HERE))).json();
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.still{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' }));
  $('#intro').lastElementChild.textContent = TEXT[0][1];
  menu = mountMenu(choose, () => { if (!part && stop === 1) show(); });
  wires.id = 'wires'; wires.setAttribute('aria-hidden', 'true');
  dispatchEvent(new CustomEvent('garage-load', { detail: .5 }));
  await Promise.race([picture(), new Promise(r => setTimeout(r, 8000))]);
  dispatchEvent(new CustomEvent('garage-load', { detail: 1 }));
  await window.blinkHold?.();
  body.add('lights', 'ready'); dispatchEvent(new Event('garage-ready')); seek(reached, 0, walked); menu.show(!part && stop === 1);
  (async () => { for (const v of ['open', 'back', 'side', ...(set() === 'wide' ? ['menu'] : []), 'inside', 'finale', ...(navigator.connection?.saveData ? [] : SUBS.map(s => s.id))]) await get(v).decode().catch(() => {}); })();
  $('#toggle').onclick = () => window.garageGo(stop === 1 ? 0 : 1);
  $('#back').onclick = back; $('#next').onclick = () => next(1);
  addEventListener('keydown', e => {
    if (part) { if (e.key === 'Escape') back(); if (e.key === 'ArrowRight') next(1); if (e.key === 'ArrowLeft') next(-1); }
  });
  let wide = set(); addEventListener('resize', () => { if (set() !== wide) { wide = set(); show(); } else cards(); });
}
