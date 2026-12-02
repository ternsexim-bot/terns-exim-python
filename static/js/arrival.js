// The Arrival: decorative homepage scene. No libraries, no wheel/touch listeners, scrolling is never intercepted.
// CSS scroll timelines drive the scene where supported; otherwise one passive rAF-throttled scroll listener
// sets --p and seeks the same paused CSS animations. This file also fires the one-off impact flash and shake,
// and runs the small ember/spray canvas. Nothing here runs under prefers-reduced-motion (static poster instead).
(() => {
  const root = document.querySelector('.arrival');
  if (!root || !('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const stage = root.querySelector('.arr-stage');
  const scene = root.querySelector('.arr-scene');
  const mobile = matchMedia('(max-width: 640px)').matches;
  const timelines = !!(window.CSS && CSS.supports('animation-timeline: view()'));

  new IntersectionObserver((entries, io) => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); init(); }
  }, { rootMargin: '800px 0px' }).observe(root);

  function init() {
    let inView = false, hit = false, glory = false, resolve = false, lastFx = 0, raf = 0, last = 0, frame = null;

    // phase sentinels at p = .35, .5, .8: an observer whose root is a zero-height line at the top of the viewport
    const mark = {};
    const phases = new IntersectionObserver(entries => entries.forEach(entry => {
      const name = entry.target.dataset.k;
      mark[name] = entry.boundingClientRect.top <= 0;
      hit = mark.a; glory = mark.b; resolve = mark.c;
      if (name === 'a' && mark.a && !mark.b && inView) impact();
    }), { rootMargin: '0px 0px -100% 0px' });
    ['a', 'b', 'c'].forEach((k, i) => {
      const s = document.createElement('div');
      s.className = 'arr-s arr-s' + (i + 1);
      s.dataset.k = k;
      root.appendChild(s);
      phases.observe(s);
    });

    new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
      root.classList.toggle('is-off', !inView);
      inView ? start() : stop();
    }).observe(stage);
    document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });

    // 2 to 3 frame white flash, then one ink-dark frame, a 300 ms shake. At most once every 2.5 s.
    function impact() {
      const now = performance.now();
      if (now - lastFx < 2500) return;
      lastFx = now;
      const f = (sel, frames) => stage.querySelector(sel).animate(frames, { duration: 270 });
      f('.arr-flash', [{ opacity: .5, offset: 0, easing: 'step-end' }, { opacity: 0, offset: .34 }, { opacity: 0, offset: 1 }]);
      f('.arr-ink', [{ opacity: 0, offset: 0, easing: 'step-end' }, { opacity: .45, offset: .34, easing: 'step-end' }, { opacity: 0, offset: .67 }, { opacity: 0, offset: 1 }]);
      if (!mobile) {
        stage.querySelector('.arr-shake').animate([
          { transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(-2px,1px,0)' }, { transform: 'translate3d(2px,-2px,0)' },
          { transform: 'translate3d(-1px,2px,0)' }, { transform: 'translate3d(1px,-1px,0)' }, { transform: 'translate3d(0,0,0)' }
        ], { duration: 300 });
      }
    }

    // browsers without scroll timelines: seek the paused 1 s CSS animations by scroll progress
    if (!timelines) {
      const seek = stage.getAnimations({ subtree: true }).filter(a => {
        const t = a.effect.getTiming();
        return t.duration === 1000 && t.iterations === 1;
      });
      seek.forEach(a => { a.effect.updateTiming({ delay: 0 }); a.pause(); });
      let queued = false;
      const place = () => {
        queued = false;
        const r = root.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / (r.height - stage.clientHeight)));
        root.style.setProperty('--p', p.toFixed(4));
        seek.forEach(a => { a.currentTime = p * 1000; });
      };
      const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
      addEventListener('scroll', onScroll, { passive: true });
      addEventListener('resize', onScroll, { passive: true });
      place();
    }

    // particles: embers and sea spray, 60 max (none on phones), 30 fps, DPR capped at 1.5, only while visible
    const canvas = stage.querySelector('.arr-fx');
    if (mobile || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const MAX = 60;
    const parts = [];
    let W = 0, H = 0, S = 1, box = null;
    const fit = () => {
      S = Math.min(devicePixelRatio || 1, 1.5);
      W = stage.clientWidth; H = stage.clientHeight;
      canvas.width = W * S; canvas.height = H * S;
      ctx.setTransform(S, 0, 0, S, 0, 0);
      const r = scene.getBoundingClientRect(), s = stage.getBoundingClientRect();
      box = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
    };
    fit();
    addEventListener('resize', fit, { passive: true });
    const sx = x => box.x + box.w * x / 1600, sy = y => box.y + box.h * y / 900;
    const spawn = () => {
      if (parts.length >= MAX) return;
      if (glory && !resolve && Math.random() < .6) {
        parts.push({ k: 0, x: sx(560 + Math.random() * 520), y: sy(500 + Math.random() * 90), vx: (Math.random() - .3) * 14, vy: -(14 + Math.random() * 34), life: 0, max: 3 + Math.random() * 2.5, r: .8 + Math.random() * 1.6 });
      } else if (hit && !resolve) {
        parts.push({ k: 1, x: sx(1100 + Math.random() * 40), y: sy(585 + Math.random() * 20), vx: 30 + Math.random() * 70, vy: -(30 + Math.random() * 60), life: 0, max: .8 + Math.random() * .7, r: .7 + Math.random() * 1.2 });
      }
    };
    frame = now => {
      raf = requestAnimationFrame(frame);
      if (now - last < 33) return;
      const dt = Math.min((now - last) / 1000, .1);
      last = now;
      if (hit && !resolve) { spawn(); spawn(); }
      ctx.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i];
        q.life += dt;
        if (q.life >= q.max) { parts.splice(i, 1); continue; }
        if (q.k) q.vy += 140 * dt; else q.vx += (Math.random() - .5) * 20 * dt;
        q.x += q.vx * dt; q.y += q.vy * dt;
        const a = 1 - q.life / q.max;
        ctx.globalAlpha = q.k ? a * .7 : a * .9;
        ctx.fillStyle = q.k ? '#e9f2ff' : (q.r > 1.7 ? '#ffd08a' : '#ffb347');
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.2832); ctx.fill();
      }
    };
    function start() { if (frame && !raf && inView && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    start();
  }
})();
