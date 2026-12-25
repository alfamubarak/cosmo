import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const reducedMotionQuery = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
);

/** True when the visitor has asked the OS to reduce motion. */
export function prefersReducedMotion() {
  return reducedMotionQuery.matches;
}

/**
 * Single scroll-animation pipeline for the whole site:
 * Lenis drives scroll, GSAP's ticker drives Lenis (one rAF source),
 * and ScrollTrigger reads Lenis' smoothed scroll position.
 *
 * Disabled entirely for prefers-reduced-motion — native scrolling remains.
 */
export function initSmoothScroll() {
  if (prefersReducedMotion()) {
    return {
      lenis: null,
      destroy() {},
    };
  }

  const lenis = new Lenis({
    duration: 1.05,
    smoothWheel: true,
    anchors: true,
  });

  const raf = (time) => lenis.raf(time * 1000);

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  return {
    lenis,
    destroy() {
      gsap.ticker.remove(raf);
      gsap.ticker.lagSmoothing(500, 33);
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      lenis.destroy();
    },
  };
}

export { gsap, ScrollTrigger };
