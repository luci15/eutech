// A trail of dots that follows the mouse. Mouse and pen only, and not for reduced motion.
// The normal cursor stays; the trail is drawn on one canvas that never takes clicks, and stops drawing when it has caught up.
const fine = matchMedia('(hover: hover) and (pointer: fine)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
if (fine.matches && !calm.matches) {
  const N = 14, dots = Array.from({ length: N }, () => ({ x: -99, y: -99 }));
  const cv = Object.assign(document.createElement('canvas'), { ariaHidden: 'true' });
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483000;pointer-events:none';
  document.body.append(cv);
  const g = cv.getContext('2d');
  let mx = -99, my = -99, seen = false, big = 0, bigTo = 0, run = 0, ratio = 1;
  const size = () => { ratio = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * ratio; cv.height = innerHeight * ratio; draw(); };
  // orange at the head, red at the tail
  const mix = t => `${Math.round(238 + (201 - 238) * t)},${Math.round(169 + (64 - 169) * t)},${Math.round(60 + (41 - 60) * t)}`;
  function draw() {
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    if (!seen) return;
    for (let i = N - 1; i >= 0; i--) {
      const t = i / (N - 1), d = dots[i], r = (1 - t) * 4.2 + .8;
      g.beginPath(); g.arc(d.x, d.y, r, 0, 7); g.fillStyle = `rgba(${mix(t)},${.95 - t * .8})`; g.fill();
    }
    if (big > .01) { const d = dots[0]; g.beginPath(); g.arc(d.x, d.y, 6 + big * 12, 0, 7); g.strokeStyle = `rgba(238,169,60,${big * .9})`; g.lineWidth = 1.5; g.stroke(); }
  }
  function tick() {
    let moving = false;
    dots.forEach((d, i) => {
      const tx = i ? dots[i - 1].x : mx, ty = i ? dots[i - 1].y : my, k = i ? .42 : .5;
      d.x += (tx - d.x) * k; d.y += (ty - d.y) * k;
      if (Math.abs(tx - d.x) > .15 || Math.abs(ty - d.y) > .15) moving = true;
    });
    big += (bigTo - big) * .2; if (Math.abs(bigTo - big) > .01) moving = true;
    draw();
    run = moving ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (!run) run = requestAnimationFrame(tick); };
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    mx = e.clientX; my = e.clientY;
    if (!seen) { seen = true; dots.forEach(d => { d.x = mx; d.y = my; }); }
    bigTo = e.target.closest?.('a,button,[role=tab],input,select,textarea,label') ? 1 : 0;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { seen = false; draw(); });
  addEventListener('resize', size);
  calm.addEventListener('change', e => { if (e.matches) cv.remove(); });
  size();
}
