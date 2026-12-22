// Homepage motion: the hero's growth route, cursor depth, scroll-linked pieces and the product tour.
// With reduced motion everything stays still and fully drawn.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // looping animations pause while their block is off screen
  const idle = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('idle', !e.isIntersecting)), { rootMargin: '60px' });
  $$('.hero, .ticker, .ache-card, .venn, .tile, .pipe, .step3, .consult').forEach((el) => idle.observe(el));

  // ---- the growth route: a comet climbs the steps; each piece of work lights up as it arrives ----
  const stage = $('.stage');
  const lit = stage.querySelector('.route-lit');
  const comet = stage.querySelector('.comet');
  const nodes = [...stage.querySelectorAll('.node[data-i]')];
  const labels = [...stage.querySelectorAll('.route-labels text[data-i]')];
  const cards = [...stage.querySelectorAll('.wk')];
  const next = stage.querySelector('.next');
  const L = lit.getTotalLength();

  if (reduce) {
    stage.classList.add('done');
    cards.forEach((c) => c.classList.add('show'));
  } else {
    // where each node sits along the route
    const nearest = (x, y) => {
      let best = 0, bestD = Infinity;
      for (let l = 0; l <= L; l += 2) {
        const p = lit.getPointAtLength(l), d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < bestD) { bestD = d; best = l; }
      }
      return best;
    };
    const stops = nodes.map((n) => nearest(+n.getAttribute('cx'), +n.getAttribute('cy'))).concat(L);
    const TRAVEL = 1150, HOLD = 1400, END = 2300, FADE = 450;
    const phases = stops.map((to, k) => ({ from: k ? stops[k - 1] : 0, to, hold: k < stops.length - 1 ? HOLD : END }));
    const cycle = phases.reduce((t, p) => t + TRAVEL + p.hold, 0);
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    lit.style.strokeDasharray = L + ' ' + L;

    let shown = -1, active = -1, ending = false;
    const paint = (len, act, show, end, fade) => {
      lit.style.strokeDashoffset = L - len;
      lit.style.opacity = 1 - fade;
      const p = lit.getPointAtLength(len);
      comet.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')');
      comet.style.opacity = 1 - fade;
      nodes.forEach((n, i) => n.classList.toggle('on', len >= stops[i] - 1));
      if (act !== active) {
        active = act;
        cards.forEach((c, i) => c.classList.toggle('on', i === act));
        labels.forEach((t, i) => t.classList.toggle('on', i === act));
      }
      if (show !== shown) { shown = show; cards.forEach((c, i) => c.classList.toggle('show', i === show)); }
      if (end !== ending) { ending = end; next.classList.toggle('on', end); }
    };
    const frame = (t) => {
      let k = 0;
      for (; k < phases.length; k++) {
        const ph = phases[k];
        if (t < TRAVEL) return paint(ph.from + (ph.to - ph.from) * ease(t / TRAVEL), -1, Math.min(k, cards.length - 1), false, 0);
        t -= TRAVEL;
        if (t < ph.hold) {
          const last = k === phases.length - 1;
          return paint(ph.to, last ? -1 : k, Math.min(k, cards.length - 1), last, last ? Math.max(0, (t - (ph.hold - FADE)) / FADE) : 0);
        }
        t -= ph.hold;
      }
    };

    let raf = 0, base = 0, offset = 0, visible = true;
    const loop = (now) => { frame((now - base + offset) % cycle); raf = requestAnimationFrame(loop); };
    const run = () => {
      const go = visible && !document.hidden;
      if (go && !raf) { base = performance.now(); raf = requestAnimationFrame(loop); }
      if (!go && raf) { cancelAnimationFrame(raf); raf = 0; offset = (performance.now() - base + offset) % cycle; }
    };
    stage.classList.add('run');
    frame(0);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(stage);
    document.addEventListener('visibilitychange', run);
  }

  // ---- cursor depth: cards drift at different depths, the dot grid lights up under the pointer ----
  const hero = $('.hero');
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let pending = 0, pt;
    hero.addEventListener('pointermove', (e) => {
      pt = e;
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        const r = hero.getBoundingClientRect(), x = pt.clientX - r.left, y = pt.clientY - r.top;
        hero.style.setProperty('--mx', (x / r.width * 2 - 1).toFixed(3));
        hero.style.setProperty('--my', (y / r.height * 2 - 1).toFixed(3));
        hero.style.setProperty('--sx', x + 'px');
        hero.style.setProperty('--sy', y + 'px');
        hero.classList.add('pointer');
      });
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { hero.style.setProperty('--mx', 0); hero.style.setProperty('--my', 0); hero.classList.remove('pointer'); });
  }

  // ---- scroll: reading line, the stage flattens, the approach line fills, the browser frame straightens ----
  const read = $('.read-line');
  const path3 = $('.path3');
  const steps = $$('.step3');
  const browser = $('.browser');
  const clamp = (v) => Math.min(1, Math.max(0, v));
  let queued = false;
  const onScroll = () => {
    queued = false;
    const h = document.documentElement.scrollHeight - innerHeight;
    read.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0).toFixed(4) + ')';
    if (reduce) return;
    stage.style.setProperty('--tilt', Math.max(0, 11 - scrollY / 28).toFixed(2));
    const r = path3.getBoundingClientRect();
    const p = clamp((innerHeight * 0.72 - r.top) / r.height);
    path3.style.setProperty('--p', p.toFixed(3));
    steps.forEach((s, i) => s.classList.toggle('lit', p >= [0.02, 0.36, 0.7][i]));
    const b = browser.getBoundingClientRect();
    browser.style.setProperty('--tilt', (clamp((b.top - innerHeight * 0.2) / (innerHeight * 0.7)) * 16).toFixed(2));
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  if (reduce) steps.forEach((s) => s.classList.add('lit'));
  onScroll();

  // ---- product tour: plays only while in view; with reduced motion it waits for the visitor ----
  const v = $('.browser video');
  if (reduce) v.controls = true;
  else new IntersectionObserver(([e]) => { if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }, { threshold: 0.35 }).observe(v);
})();
