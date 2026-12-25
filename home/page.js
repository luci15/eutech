// Page scroll for the home page. Lenis smooths it, GSAP ties it to the garage and the text, Motion handles the header and buttons.
const { gsap, ScrollTrigger, SplitText, Lenis, Motion } = window;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
gsap.registerPlugin(ScrollTrigger, SplitText);

let lenis = null;
if (!calm) {
  lenis = new Lenis({ anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

// the page stays on the garage until the loader has handed over (index.html sets `hold` before the first paint)
const root = document.documentElement;
const release = () => { root.classList.remove('hold'); lenis?.start(); };
if (root.classList.contains('hold')) { scrollTo(0, 0); lenis?.stop(); }
addEventListener('garage-ready', release); addEventListener('garage-fail', release);
document.querySelector('.skip').addEventListener('click', release);

// share of the garage scroll -> stop (0 closed, 1 open, 2 interior, 3 headlights). Flat stretches let each stop hold; the first is over half a screen, so the closed car stays put after the loader.
const MAP = [[0, 0], [.13, 0], [.33, 1], [.43, 1], [.6, 2], [.69, 2], [.85, 3], [1, 3]], STOPS = [0, .38, .645, .95], BLINK = [.86, .94];
const stopAt = p => { let i = 0; while (i < MAP.length - 2 && p > MAP[i + 1][0]) i++; const [a, x] = MAP[i], [b, y] = MAP[i + 1]; return x + (y - x) * (p - a) / (b - a); };

let seek = null;
const garage = ScrollTrigger.create({ trigger: '#garage', start: 'top top', end: 'bottom bottom', onUpdate: s => show(s.progress) });
const show = p => seek?.(stopAt(p), Math.min(1, Math.max(0, (p - BLINK[0]) / (BLINK[1] - BLINK[0]))));
export function drive(car) {
  seek = car.seek; show(garage.progress);
  if (car.travel && !calm) { document.documentElement.classList.add('ride'); travel = car.travel; addEventListener('garage-load', e => { if (e.detail === 1) move(); }); ScrollTrigger.refresh(); }
}
// the garage buttons scroll the page to a stop
window.garageGo = n => {
  const y = garage.start + (garage.end - garage.start) * STOPS[n];
  if (lenis) lenis.scrollTo(y, { duration: 1.8, easing: t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2 }); else scrollTo(0, y);
};

// ---------- the ride: one car for the whole page. It leaves the garage, turns once on the way to each section and parks there.
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const part = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a))), lerp = (a, b, t) => a + (b - a) * t, inOut = t => t * t * (3 - 2 * t);
let travel = null, docks = [], W = 0, H = 0, strip = null;
const words = $('.drive ul'), lane = $('.lane i');
const stage = $('#stage'), pane = $('#pane');
// page position of an element, without the transforms and stickiness of the moment
const topOf = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
function measure() {
  W = stage.clientWidth; H = stage.clientHeight; const view = innerHeight; let yaw = null;
  docks = $$('.dock').filter(d => d.offsetWidth).map(el => {
    const d = el.dataset, stick = el.closest('.stick') ?? (el.parentElement.matches('.rail') ? el : null), box = el.getBoundingClientRect(), h = el.offsetHeight, w = el.offsetWidth, o = { x: (box.left + w / 2) / W, px: w * d.size, phi: +d.phi, roll: +d.roll, lamps: +(d.lamps ?? 0) };
    if (stick) {   // pinned: the car holds still while the section runs past
      const top = parseFloat(getComputedStyle(stick).top), run = stick.parentElement, y0 = topOf(run), mid = box.top + h / 2 - stick.getBoundingClientRect().top;
      o.a = y0 - top; o.b = y0 + run.offsetHeight - stick.offsetHeight - top; o.y = y => top + mid - Math.max(0, y - o.b) + Math.max(0, o.a - y);
      if (stick !== el) { strip = { a: o.a, b: o.b, px: o.px, len: W * 1.02 + words.scrollWidth }; o.b -= H * .1; }
    }
    else { const c = topOf(el) + h / 2; o.a = c - view * .6; o.b = c - view * .42; o.y = y => c - y; }
    // always turn the same way, about one full turn between two sections
    o.home = +d.yaw; o.yaw = +d.yaw; if (yaw === null) yaw = o.yaw; else { while (Math.abs(o.yaw + 360 - yaw - 330) < Math.abs(o.yaw - yaw - 330)) o.yaw += 360; yaw = o.yaw; } return o;
  });
}
function move() {
  if (!travel || !docks.length) return;
  const y = scrollY, end = garage.end, fade = part(y, end - H * .3, end), away = y >= end;
  document.documentElement.classList.toggle('away', away); pane.style.setProperty('--veil', 1 - fade);
  if (!away) return travel(fade > 0 ? { floor: fade } : null);
  let i = docks.findIndex(d => y < d.a); if (i < 0) i = docks.length;
  const next = docks[i], prev = docks[i - 1], small = W <= 760;
  // on phones the car lets the reader read: it flies in for the last stretch before each stop
  const off = prev && next ? (small ? Math.max(prev.b, next.a - H * 1.5) : prev.b) : 0, from = prev && y > off ? prev : null;
  // the drive: how far the road has run, in pixels and then in metres for the wheels
  const run = strip ? part(y, strip.a, strip.b) * strip.len : 0, wheel = y / H * 2.4 + (strip ? run / (strip.px / 5.07) : 0);
  if (strip) { words.style.transform = `translate3d(${W * 1.02 - run}px,0,0)`; lane.style.transform = `translate3d(${-(run * 1.35 % 400)}px,0,0)`; }
  let r;
  if (prev && (!next || !from)) r = { k: 1, yaw: prev.yaw, phi: prev.phi, roll: prev.roll, px: prev.px, x: prev.x, y: prev.y(y) / H, lamps: prev.lamps, day: 1 };
  else if (!prev) { const t = inOut(part(y, end, next.a)); r = { k: t, home: next.home, yaw: next.yaw, phi: next.phi, roll: next.roll, px: next.px, x: next.x, y: next.y(Math.max(y, lerp(end, next.a, .5))) / H, lamps: 1, day: part(t, .05, .6) }; }
  else {
    const t = part(y, off, next.a), e = inOut(t);   // follows the section it leaves, then the one it is heading for
    r = { k: 1, yaw: lerp(prev.yaw, next.yaw, e), phi: lerp(prev.phi, next.phi, e), roll: lerp(prev.roll, next.roll, e), px: lerp(prev.px, next.px, e), x: lerp(prev.x, next.x, e), y: lerp(Math.max(prev.y(y), -prev.px * .4), next.y(y), e) / H, lamps: lerp(prev.lamps, next.lamps, e), day: 1 };
  }
  r.home = docks[0].home; r.wheel = wheel; travel(r);
}
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: move, onRefresh: () => { measure(); move(); } });

if (!calm) {
  // headlines rise line by line out of a mask as the car arrives, with the scroll
  $$('.rise').forEach(el => SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true, onSplit: s => gsap.from(s.lines, { yPercent: 125, stagger: .25, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 95%', end: 'clamp(top 55%)', scrub: .4 } }) }));
  $$('.fam>ul>li').forEach(li => gsap.from(li.children, { y: 60, opacity: 0, stagger: .1, ease: 'power2.out', scrollTrigger: { trigger: li, start: 'top bottom', end: 'top 72%', scrub: .4 } }));
  $$('.vals span').forEach((el, i) => gsap.fromTo(el, { xPercent: [-30, 0, 30][i], opacity: .1 }, { xPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 45%', scrub: true } }));
  gsap.fromTo('.photo', { scale: .86 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.photo', start: 'top bottom', end: 'top 30%', scrub: true } });
  gsap.fromTo('.de path', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '#family', start: 'top 60%', end: 'clamp(bottom bottom)', scrub: true } });
}

// header: past the garage it steps aside going down and returns going up
const header = document.querySelector('header'); let hidden = false;
const hide = v => { if (v === hidden) return; hidden = v; header.inert = v; Motion.animate(header, { y: v ? -90 : 0 }, calm ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 32 }); };
// black lettering while the section behind it is white or orange
const under = $$('.sec, .drive').map(e => [e, getComputedStyle(e).backgroundColor]);
const ink = () => {
  const hit = under.find(([e]) => { const r = e.getBoundingClientRect(); return r.top < 30 && r.bottom > 50; });
  header.classList.toggle('ink', !!hit?.[0].matches('[data-ink]')); header.style.backgroundColor = hit ? hit[1] : '';
};
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => { ink(); hide(s.direction > 0 && s.scroll() > garage.end + 40); } });

if (!calm) {
  const spring = { type: 'spring', stiffness: 420, damping: 24 };
  Motion.hover('.btn', el => { Motion.animate(el, { scale: 1.015 }, spring); return () => Motion.animate(el, { scale: 1 }, spring); });
  Motion.press('.btn', el => { Motion.animate(el, { scale: .98 }, spring); return () => Motion.animate(el, { scale: 1 }, spring); });
}

// ---------- nav: the phone menu covers the page and holds the scroll
const burger = $('.burger'), sheet = $('#menu');
const setMenu = v => { burger.setAttribute('aria-expanded', v); document.body.classList.toggle('nav-open', v); sheet.inert = !v; if (v) lenis?.stop(); else lenis?.start(); };
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
sheet.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('nav-open')) { setMenu(false); burger.focus(); } });
matchMedia('(min-width:901px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

// ---------- products: "See it on the car" drives back to the garage with that category open
$$('[data-cat]').forEach(b => b.addEventListener('click', () => { window.garageGo(1); dispatchEvent(new CustomEvent('garage-cat', { detail: b.dataset.cat })); }));

// ---------- contact: the enquiry opens the reader's email app, filled in
const form = $('#enquiry');
form?.addEventListener('submit', e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form)), need = ['name', 'email', 'car', 'part'];
  let bad = null;
  for (const k of need) { const el = form.elements[k], miss = !String(f[k] ?? '').trim() || (k === 'email' && !el.checkValidity()); el.classList.toggle('bad', miss); el.setAttribute('aria-invalid', miss); if (miss && !bad) bad = el; }
  const note = $('.note', form);
  if (bad) { note.textContent = 'Please fill in the highlighted fields.'; bad.focus(); return; }
  const subject = `Enquiry: ${f.part} for ${f.car}`;
  const body = [`Name: ${f.name}`, `Email: ${f.email}`, `Car: ${f.car}`, `Category: ${f.cat}`, `Part: ${f.part}`, '', f.msg || ''].join('\n');
  location.href = `mailto:info@eutechgermany.de?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  note.textContent = 'Your email app should open now. If it does not, write to info@eutechgermany.de.';
});

