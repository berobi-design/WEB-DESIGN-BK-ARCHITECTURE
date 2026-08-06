(() => {
  'use strict';

  gsap.registerPlugin(ScrollTrigger);

  const lens = document.querySelector('.lens');
  const blueprint = document.querySelector('.blueprint');
  const render = document.querySelector('.lens-render');
  const target = { x: innerWidth * 0.72, y: innerHeight * 0.48 };
  const current = { ...target };
  let freezeLens = false;
  let raf = 0;

  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  let mobileHeroProgress = 0;
  let touchDraggingLens = false;

  // Na mobitelima koristimo nativni scroll zbog pouzdanijeg iOS/Android pinninga.
  // Lenis ostaje aktivan samo na desktopu.
  if (window.Lenis && !isCoarsePointer) {
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  ScrollTrigger.config({ ignoreMobileResize: true });

  function onPointerMove(event) {
    // On touch screens the lens follows the finger only during the interactive
    // opening phase. Vertical swipes remain available for native scrolling.
    if (isCoarsePointer) {
      if (!touchDraggingLens || mobileHeroProgress >= 0.28) return;
      target.x = Math.max(0, Math.min(innerWidth, event.clientX));
      target.y = Math.max(0, Math.min(innerHeight, event.clientY));
      return;
    }

    target.x = event.clientX;
    target.y = event.clientY;
    const nx = (event.clientX / innerWidth - 0.5) * 2;
    const ny = (event.clientY / innerHeight - 0.5) * 2;
    gsap.to(blueprint, {
      rotateY: nx * 3.2,
      rotateX: -ny * 2.4,
      x: nx * 12,
      y: ny * 8,
      duration: 0.9,
      ease: 'power3.out',
      overwrite: 'auto'
    });
  }

  function followLens() {
    const desiredX = freezeLens ? innerWidth * 0.5 : target.x;
    const desiredY = freezeLens ? innerHeight * 0.5 : target.y;
    current.x += (desiredX - current.x) * 0.105;
    current.y += (desiredY - current.y) * 0.105;
    lens.style.setProperty('--x', `${current.x}px`);
    lens.style.setProperty('--y', `${current.y}px`);
    raf = requestAnimationFrame(followLens);
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  if (isCoarsePointer) {
    const stage = document.querySelector('.hero-stage');
    stage.addEventListener('pointerdown', (event) => {
      if (mobileHeroProgress >= 0.28) return;
      touchDraggingLens = true;
      target.x = event.clientX;
      target.y = event.clientY;
    }, { passive: true });
    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerup', () => { touchDraggingLens = false; }, { passive: true });
    stage.addEventListener('pointercancel', () => { touchDraggingLens = false; }, { passive: true });
  }
  followLens();

  const paths = gsap.utils.toArray('.floorplan-svg .plan-lines > *, .floorplan-svg .dimension-lines > *, .floorplan-svg .furniture-lines > *, .floorplan-svg .labels > *');
  paths.forEach((path) => {
    let length = 900;
    try { length = path.getTotalLength(); } catch (_) {}
    gsap.set(path, { strokeDasharray: length, strokeDashoffset: length, opacity: 0 });
  });

  gsap.set(lens, { width: 400, height: 400, scale: 0, opacity: 1, transformOrigin: '50% 50%' });
  gsap.set(render, { scale: 1.12 });
  gsap.set('.final-message', { opacity: 0, y: 30 });
  gsap.set('.final-message .blur-word', { clipPath: 'inset(-20% 100% -22% 0%)', x: -12, opacity: 0.12, filter: 'blur(16px)' });
  gsap.set('.nav, .hero-copy > *, .stats, .scroll-cue', { opacity: 0, y: 24 });

  const intro = gsap.timeline({ defaults: { ease: 'power2.out' } });
  intro
    .to('.nav', { opacity: 1, y: 0, duration: 0.9 }, 0.1)
    .to('.hero-copy > *', { opacity: 1, y: 0, duration: 0.9, stagger: 0.11 }, 0.35)
    .to('.stats, .scroll-cue', { opacity: 1, y: 0, duration: 0.85, stagger: 0.1 }, 0.85)
    .to(paths, { strokeDashoffset: 0, opacity: 1, duration: 4.8, stagger: { each: 0.012, from: 'start' }, ease: 'power1.inOut' }, 0)
    .to(lens, { scale: 1, duration: 5, ease: 'power3.inOut' }, 0)
    .to(render, { scale: 1.03, duration: 5, ease: 'power2.inOut' }, 0);

  const mm = gsap.matchMedia();
  mm.add('(min-width: 821px)', () => {
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '.hero-scroll',
        start: 'top top',
        end: '+=410%',
        scrub: 1.15,
        pin: '.hero-stage',
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => { freezeLens = self.progress >= 0.34; },
        onLeaveBack: () => { freezeLens = false; }
      }
    });

    timeline.to(blueprint, { scale: 1.08, duration: 0.18 }, 0)
      .to(render, { scale: 1.08, duration: 0.22 }, 0)
      .to('.hero-copy', { y: -85, opacity: 0, duration: 0.12 }, 0.18)
      .to('.stats', { y: 75, opacity: 0, duration: 0.12 }, 0.18)
      .to('.scroll-cue', { opacity: 0, duration: 0.08 }, 0.18)
      .to('.floorplan-svg .plan-lines > *, .floorplan-svg .dimension-lines > *, .floorplan-svg .furniture-lines > *, .floorplan-svg .labels > *', {
        x: (index) => index % 2 ? 145 : -145,
        y: (index) => ((index % 5) - 2) * 58,
        rotate: (index) => index % 2 ? 2.4 : -2.4,
        opacity: 0,
        duration: 0.28,
        stagger: { each: 0.0025, from: 'center' }
      }, 0.27)
      .to(blueprint, { scale: 1.22, opacity: 0, filter: 'blur(3px)', duration: 0.30 }, 0.27)
      .to(lens, { width: '64vw', height: '64vw', borderRadius: '50%', duration: 0.25, ease: 'power2.inOut' }, 0.34)
      .to(render, { scale: 1.02, duration: 0.32, ease: 'power2.inOut' }, 0.34)
      .set(lens, { animation: 'none', '--inner-opacity': 0 }, 0.58)
      .to(lens, { '--x': '50vw', '--y': '50vh', width: '100vw', height: '100vh', borderRadius: '0px', borderWidth: 0, boxShadow: 'none', duration: 0.31, ease: 'power3.inOut' }, 0.58)
      .to(render, { scale: 1.12, duration: 0.38, ease: 'power1.inOut' }, 0.62)
      .to('.final-message', { opacity: 1, y: 0, duration: 0.10, ease: 'power2.out' }, 0.79)
      .to('.final-message .blur-word', { clipPath: 'inset(-20% 0% -22% 0%)', x: 0, opacity: 1, filter: 'blur(0px)', duration: 0.14, stagger: 0.035, ease: 'power2.out' }, 0.80)
      .to({}, { duration: 0.12 }, 0.88);
  });

  mm.add('(max-width: 820px)', () => {
    freezeLens = false;
    target.x = innerWidth * 0.5;
    target.y = innerHeight * 0.57;
    current.x = target.x;
    current.y = target.y;

    gsap.set(lens, {
      width: 'min(76vw, 400px)',
      height: 'min(76vw, 400px)',
      borderRadius: '50%',
      borderWidth: 1,
      boxShadow: '0 0 0 10px rgba(190,142,75,.04), 0 20px 55px rgba(0,0,0,.5)',
      '--inner-opacity': 1
    });
    gsap.set('.final-message', { display: 'grid' });

    const mobileTimeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '.hero-scroll',
        start: 'top top',
        end: '+=290%',
        scrub: 0.7,
        pin: '.hero-stage',
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        fastScrollEnd: true,
        onUpdate: (self) => {
          mobileHeroProgress = self.progress;
          freezeLens = self.progress >= 0.28;
          if (freezeLens) touchDraggingLens = false;
        },
        onLeaveBack: () => { mobileHeroProgress = 0; freezeLens = false; }
      }
    });

    mobileTimeline
      .to('.hero-copy', { y: -55, opacity: 0, duration: 0.14 }, 0.13)
      .to('.explore-cta', { opacity: 0, y: 20, duration: 0.10 }, 0.13)
      .to('.scroll-cue', { opacity: 0, duration: 0.08 }, 0.13)
      .to('.floorplan-svg .plan-lines > *, .floorplan-svg .dimension-lines > *, .floorplan-svg .furniture-lines > *, .floorplan-svg .labels > *', {
        x: (index) => index % 2 ? 90 : -90,
        y: (index) => ((index % 5) - 2) * 32,
        rotate: (index) => index % 2 ? 1.8 : -1.8,
        opacity: 0,
        duration: 0.28,
        stagger: { each: 0.002, from: 'center' }
      }, 0.22)
      .to(blueprint, { scale: 1.15, opacity: 0, filter: 'blur(3px)', duration: 0.28 }, 0.22)
      // Krug raste kao krug sve dok rubovi nisu izvan ekrana.
      .to(lens, {
        '--x': '50vw',
        '--y': '50dvh',
        width: '150vmax',
        height: '150vmax',
        borderRadius: '50%',
        borderWidth: 0,
        boxShadow: 'none',
        '--inner-opacity': 0,
        duration: 0.38,
        ease: 'power2.inOut'
      }, 0.33)
      .to(render, { scale: 1.06, duration: 0.38, ease: 'power1.inOut' }, 0.33)
      // Kada je krug već izvan zaslona, maska postaje čisti fullscreen pravokutnik.
      .set(lens, { '--x': '50vw', '--y': '50dvh', width: '100dvw', height: '100dvh', borderRadius: '0px' }, 0.70)
      .to(render, { scale: 1.12, duration: 0.18 }, 0.70)
      .to('.final-message', { opacity: 1, y: 0, duration: 0.10, ease: 'power2.out' }, 0.78)
      .to('.final-message .blur-word', {
        clipPath: 'inset(-20% 0% -22% 0%)',
        x: 0,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.12,
        stagger: 0.025,
        ease: 'power2.out'
      }, 0.79)
      .to({}, { duration: 0.30 }, 0.86);

    return () => { freezeLens = false; };
  });

  gsap.utils.toArray('.blur-scroll-title').forEach((title) => {
    const mobile = window.innerWidth <= 820;
    if (mobile && title.classList.contains('footer-title-desktop')) return;
    if (!mobile && title.classList.contains('footer-title-mobile')) return;
    const words = Array.from(title.querySelectorAll('.blur-word'));
    gsap.set(words, { clipPath: 'inset(-34% 100% -42% 0%)', x: -14, opacity: 0, filter: 'blur(18px)' });
    gsap.to(words, {
      clipPath: 'inset(-34% -12% -42% 0%)',
      x: 0,
      opacity: 1,
      filter: 'blur(0px)',
      stagger: 0.14,
      ease: 'none',
      immediateRender: false,
      scrollTrigger: {
        trigger: title,
        start: () => window.innerWidth <= 820 ? 'top bottom-=100' : 'top bottom-=100',
        end: () => {
          if (window.innerWidth <= 820) return title.closest('footer') ? 'top 52%' : 'top 56%';
          return title.closest('footer') ? 'top 72%' : 'top 42%';
        },
        scrub: 0.85,
        invalidateOnRefresh: true
      }
    });
  });

  // Footer lines are sized responsively in CSS; no transform-based fitting is needed.

  gsap.utils.toArray('.reveal-section').forEach((section) => {
    gsap.from(section.querySelectorAll('.reveal-item:not(.blur-scroll-title)'), {
      y: 58,
      opacity: 0,
      stagger: 0.12,
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: { trigger: section, start: 'top 76%' }
    });
  });

  window.addEventListener('load', () => {
    ScrollTrigger.refresh();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  });
  window.addEventListener('beforeunload', () => cancelAnimationFrame(raf));
})();
