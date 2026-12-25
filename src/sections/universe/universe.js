import { gsap, prefersReducedMotion } from '../../core/motion.js';
import './universe.css';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Smoothstep — 0 below edge0, 1 above edge1. */
function smooth(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Section 04 — Universe Introduction / Earth Transition.
 *
 * Progress is derived directly from scroll position rather than only from
 * ScrollTrigger callbacks: a direct anchor jump lands exactly on a boundary,
 * which does not always emit an update. The CSS sticky stage does the pinning.
 */
export function initUniverse({ getHero } = {}) {
  const section = document.querySelector('[data-universe]');
  if (!section) return { destroy() {} };

  const backdrop = section.querySelector('[data-universe-backdrop]');
  const points = Array.from(
    section.querySelectorAll('[data-universe-point]'),
  );
  const heroEl = document.querySelector('[data-hero]');
  const reduced = prefersReducedMotion();

  if (!backdrop) return { destroy() {} };

  if (reduced) {
    section.classList.add('is-static');
    return { destroy() {} };
  }

  let ticking = false;
  let frameId = 0;
  let alive = true;

  gsap.set(backdrop, { opacity: 0.22 });
  gsap.set(points, { opacity: 0, y: 26 });

  function updateUniverse(progress) {
    section.classList.toggle(
      'is-pinned',
      window.scrollY >= section.offsetTop - 2,
    );

    const nebula = smooth(0, 0.35, progress);
    backdrop.style.opacity = String(0.22 + 0.78 * nebula);
    backdrop.style.transform = `scale(${(1.06 - 0.06 * nebula).toFixed(4)})`;

    for (let index = 0; index < points.length; index += 1) {
      const start = 0.45 + index * 0.09;
      const t = smooth(start, start + 0.14, progress);
      points[index].style.opacity = String(t);
      points[index].style.transform = `translate3d(0, ${(
        26 *
        (1 - t)
      ).toFixed(2)}px, 0)`;
    }
  }

  function update() {
    if (!alive) return;

    const heroHeight = heroEl?.offsetHeight || window.innerHeight;
    const heroProgress = clamp(window.scrollY / Math.max(heroHeight, 1), 0, 1);
    getHero()?.setJourney?.(heroProgress);

    const runway = Math.max(1, section.offsetHeight - window.innerHeight);
    const progress = clamp(
      (window.scrollY - section.offsetTop) / runway,
      0,
      1,
    );
    updateUniverse(progress);
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    frameId = requestAnimationFrame(() => {
      ticking = false;
      update();
    });
  }

  update();

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);

  function onLoaded() {
    update();
  }
  if (document.documentElement.dataset.cosmosLoaded === 'true') {
    onLoaded();
  } else {
    window.addEventListener('cosmos:loaded', onLoaded, { once: true });
  }

  return {
    destroy() {
      alive = false;
      cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
      window.removeEventListener('cosmos:loaded', onLoaded);
    },
  };
}
