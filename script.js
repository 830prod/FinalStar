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

// 0 as a company enters the screen, 1 once it fills it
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

/* ---------- NintenTunes: sound waves, one behind another ---------- */
{
  const canvas = $('waves'), LINES = 30;
  let view = fit(canvas);
  const draw = t => {
    const { ctx, w, h } = view, p = progress('nintentunes'), s = t / 1600;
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

/* ---------- 830 Productions: the lens opens ---------- */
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

/* ---------- Bombastic Whips: the whip unrolls and cracks ---------- */
const whip = (() => {
  const svg = $('whip');
  const add = (d, color, width) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    e.setAttribute('d', d);
    e.setAttribute('stroke', color);
    e.setAttribute('stroke-width', width);
    svg.append(e);
    return e;
  };
  const guide = add('M905 760C850 560 960 330 760 270C560 215 470 420 610 480C760 540 800 210 560 130C400 80 250 120 120 230', 'none', 0);
  const total = guide.getTotalLength(), steps = 100;
  const at = k => { const q = guide.getPointAtLength(total * k); return [q.x, q.y]; };
  const pieces = Array.from({ length: steps }, (_, i) => {
    const a = at(i / steps), b = at((i + 1) / steps), grip = i < 14;
    const w = grip ? 34 : 21 * (1 - i / steps) + 3;
    const k = w / Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = -(b[1] - a[1]) * k, ny = (b[0] - a[0]) * k;
    const side = (p, m) => `${p[0] + nx * m} ${p[1] + ny * m}`;
    const set = [
      add(`M${a}L${b}`, '#4A4947', w),
      add(`M${side(a, .2)}L${side(b, .2)}`, grip ? '#C9C7C1' : '#F5F3EE', w * (grip ? .14 : .34))
    ];
    if (!grip && i < 82) set.push(add(`M${side(a, .42)}L${side(b, -.42)}`, '#000', 2.2));
    return set;
  });
  const tip = at(1);
  const burst = add(Array.from({ length: 13 }, (_, i) => {
    const a = i / 13 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), far = i % 2 ? 58 : 96;
    return `M${tip[0] + c * 26} ${tip[1] + s * 26}L${tip[0] + c * far} ${tip[1] + s * far}`;
  }).join(''), '#F5F3EE', 3);
  return p => {
    pieces.forEach((set, i) => set.forEach(e => { e.style.opacity = i <= p * 1.12 * steps ? 1 : 0; }));
    burst.style.opacity = p > .92 ? 1 : 0;
  };
})();

/* ---------- Move the lens and the whip with the scroll ---------- */
{
  let queued = false;
  const update = () => {
    queued = false;
    lens(progress('830-productions'));
    whip(progress('bombastic-whips'));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
}
