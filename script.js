const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
$('year').textContent = new Date().getFullYear();

/* ---------- Pages: show the one named in the address, such as #about ---------- */
{
  document.documentElement.classList.add('js');
  const views = [...document.querySelectorAll('.view')];
  const show = first => {
    const target = $(decodeURIComponent(location.hash.slice(1))) || $('home');
    const view = target.closest('.view') || $('home');
    const changed = !view.classList.contains('on');
    views.forEach(v => v.classList.toggle('on', v === view));
    document.title = view.dataset.title ? `${view.dataset.title} | FinalStar` : 'FinalStar';
    if (!changed) return; // same page: the browser scrolls there itself
    if (target === view) scrollTo({ top: 0, behavior: 'instant' });
    else target.scrollIntoView({ behavior: 'instant' });
    if (!first && target === view) {
      const h = view.querySelector('h1');
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  };
  $('skip').addEventListener('click', e => { // skip the menu on whichever page is showing
    e.preventDefault();
    const h = document.querySelector('.view.on h1');
    h.tabIndex = -1;
    h.focus();
  });
  addEventListener('hashchange', () => show(false));
  show(true);
}

// Size a canvas to its box, sharp on high-density screens
function fit(canvas) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

// Run draw() every frame, but only while the element is on screen
function whileVisible(el, draw) {
  let on = false;
  const loop = t => { if (on) { draw(t); requestAnimationFrame(loop); } };
  const io = new IntersectionObserver(([e]) => {
    const was = on;
    on = e.isIntersecting;
    if (on && !was) requestAnimationFrame(loop);
  });
  io.observe(el);
}

const clamp = n => Math.max(0, Math.min(1, n));

// 0 as a scene enters the screen, 1 once it fills it
const progress = id => calm ? 1 :
  clamp((innerHeight - $(id).getBoundingClientRect().top) / innerHeight * 1.05 - .05);

/* ---------- Opening scene: still stars ---------- */
{
  const canvas = $('sky');
  const stars = Array.from({ length: 420 }, () => [Math.random(), Math.random(), Math.random()]);
  const draw = () => {
    const { ctx, w, h } = fit(canvas);
    ctx.fillStyle = '#F5F3EE';
    for (const [x, y, s] of stars) {
      ctx.globalAlpha = .15 + s * s * .8;
      ctx.beginPath();
      ctx.arc(x * w, y * h, .4 + s ** 6 * 1.2, 0, 7);
      ctx.fill();
    }
  };
  const skySize = new ResizeObserver(draw);
  skySize.observe(canvas);
}

/* ---------- We start: a lens opens on the star ---------- */
const lens = (() => {
  const R = 172, N = 9;
  $('ticks').innerHTML = Array.from({ length: 72 }, (_, i) =>
    `<line y1="-217" y2="${i % 6 ? -210 : -201}" transform="rotate(${i * 5})"/>`).join('');
  const f = q => q.map(n => n.toFixed(1)).join(' ');
  return p => {
    const r = 8 + p * 112, spin = (1 - p) * 1.5;
    const pts = Array.from({ length: N }, (_, i) => {
      const a = spin + i / N * Math.PI * 2;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    // Where each blade edge, carried on past its corner, meets the ring
    const ends = pts.map((a, i) => {
      const b = pts[(i + 1) % N], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len, m = a[0] * dx + a[1] * dy;
      const k = -m + Math.sqrt(m * m + R * R - r * r);
      return [a[0] + dx * k, a[1] + dy * k];
    });
    $('blades').innerHTML = pts.map((_, i) => {
      const n = (i + 1) % N, a = Math.atan2(ends[i][1], ends[i][0]);
      const g = Math.round(40 + 34 * Math.cos(a + 2.2)); // lit from the top left
      return `<path d="M${f(pts[n])}L${f(ends[i])}A${R} ${R} 0 0 1 ${f(ends[n])}Z" fill="rgb(${g} ${g} ${g - 1})" stroke="#000" stroke-width="1.5"/>`;
    }).join('');
  };
})();

/* ---------- We own: brands in orbit around the star ---------- */
const orbits = (() => {
  const svg = $('orbits'), rings = [[150, 40, 7], [235, 200, 10], [325, 310, 6], [420, 250, 13]];
  svg.innerHTML = '<use href="#star" x="-55" y="-62" width="110" height="121" fill="#F5F3EE"/>'
    + rings.map(([r, , size], i) => `<g><circle r="${r}" fill="none" stroke="#8A8883" stroke-width="1.2"
      stroke-dasharray="${2 * Math.PI * r}" opacity="${1 - i * .17}"/><circle cx="${r}" r="${size}" fill="#F5F3EE"/></g>`).join('');
  const groups = [...svg.querySelectorAll('g')];
  return p => groups.forEach((g, i) => {
    const [r, angle] = rings[i], round = 2 * Math.PI * r;
    g.setAttribute('transform', `rotate(${angle - (1 - p) * (260 - i * 45)})`);
    g.firstChild.setAttribute('stroke-dashoffset', round * (p - 1)); // the line draws itself in behind the dot
  });
})();

/* ---------- We run: a landscape of moving lines ---------- */
{
  const canvas = $('waves'), LINES = 30;
  let view = fit(canvas);
  const draw = t => {
    const { ctx, w, h } = view, p = progress('run'), s = t / 1600;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    const step = Math.max(4, w / 220);
    const mid = w > 760 ? .62 : .5, spread = w > 760 ? .2 : .26;
    for (let i = 0; i < LINES; i++) {
      const k = i / (LINES - 1);
      const base = h * (.24 + k * .62), tall = h * (.05 + k * .13) * p;
      ctx.beginPath();
      ctx.moveTo(-5, base);
      for (let x = 0; x <= w + step; x += step) {
        const u = x / w, d = (u - mid) / spread;
        const near = Math.exp(-d * d);
        const n = Math.sin(u * 34 + i * 1.7 + s) * .5 + Math.sin(u * 71 - i * 2.3 - s * 1.4) * .3
          + Math.sin(u * 13 + i * .9 + s * .6) * .5;
        ctx.lineTo(x, base - near * tall * Math.abs(n) * 1.5);
      }
      ctx.fill(); // hides the waves behind this one
      ctx.strokeStyle = `rgb(245 243 238 / ${(.16 + k * .74).toFixed(2)})`;
      ctx.lineWidth = .8 + k * .9;
      ctx.stroke();
    }
  };
  const waveSize = new ResizeObserver(() => { view = fit(canvas); draw(0); });
  waveSize.observe(canvas);
  if (!calm) whileVisible(canvas, draw);
}

/* ---------- Move the lens and the orbits with the scroll ---------- */
{
  let queued = false;
  const update = () => {
    queued = false;
    lens(progress('start'));
    orbits(progress('own'));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
}
