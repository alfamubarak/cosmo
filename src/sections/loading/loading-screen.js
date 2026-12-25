import { gsap, prefersReducedMotion } from '../../core/motion.js';
import { createLoadingStarfield } from './starfield.js';
import './loading-screen.css';

/**
 * Section 01 — Cinematic Loading / Awakening.
 *
 * Progress is gated by real work: webfonts and the loading background probe
 * (plus any future asset promises). The counter is eased between real states
 * so it never jumps, and the screen cannot finish before the minimum display
 * time — but it also never shows 100% while assets are still pending.
 *
 * Dispatches `cosmos:loaded` on window when the exit begins so later sections
 * (Section 03 hero) can start their entrance on the same frame.
 */

const MIN_DURATION_MS = 1200;
const REDUCED_DURATION_MS = 450;
const MAX_WAIT_MS = 12000;

const BACKGROUND_CANDIDATES = [
  // Preferred: drop the file here (no build step required).
  'assets/loading-bg.webp',
  'assets/loading-bg.png',
  // Convenience during development.
  'src/assets/textures/loading/loading-bg.webp',
  'src/assets/textures/loading/loading-bg.png',
];

function probeBackground(backdrop, overlay) {
  const candidates = BACKGROUND_CANDIDATES.map(
    (path) => new URL(path, document.baseURI).href,
  );

  return new Promise((resolve) => {
    let index = 0;

    const attempt = () => {
      if (index >= candidates.length) {
        overlay.classList.add('is-fallback');
        resolve(null);
        return;
      }

      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        backdrop.style.backgroundImage = `url("${image.src}")`;
        overlay.classList.add('has-image');
        resolve(image.src);
      };
      image.onerror = () => {
        index += 1;
        attempt();
      };
      image.src = candidates[index];
    };

    attempt();
  });
}

export function initLoadingScreen({ tasks = [], onComplete } = {}) {
  const overlay = document.querySelector('[data-loading]');
  if (!overlay) return { destroy() {} };
  if (overlay.dataset.bound === 'true') return { destroy() {} };
  overlay.dataset.bound = 'true';

  const mark = overlay.querySelector('[data-loading-mark]');
  const counterEl = overlay.querySelector('[data-loading-counter]');
  const metaEl = overlay.querySelector('[data-loading-meta]');
  const backdrop = overlay.querySelector('[data-loading-backdrop]');
  const starsCanvas = overlay.querySelector('[data-loading-stars]');
  // Everything that must stay out of the tab order until the loader is gone.
  const lockTargets = document.querySelectorAll(
    '[data-site], [data-site-nav]',
  );

  if (!mark || !counterEl || !metaEl || !backdrop || !starsCanvas) {
    console.warn('[COSMOS] Loading screen markup is incomplete.');
    return { destroy() {} };
  }

  const reduced = prefersReducedMotion();
  const stars = createLoadingStarfield(starsCanvas);
  const startedAt = performance.now();
  const minDuration = reduced ? REDUCED_DURATION_MS : MIN_DURATION_MS;

  document.documentElement.classList.add('is-loading');
  overlay.classList.toggle('is-reduced', reduced);
  lockTargets.forEach((element) => element.setAttribute('inert', ''));

  let value = reduced ? 1 : 0;
  let shownPercent = -1;
  let assetsReady = false;
  let finished = false;
  let timeline = null;
  let maxWaitTimer = 0;

  function paint() {
    const percent = Math.min(100, Math.round(value * 100));

    if (percent !== shownPercent) {
      shownPercent = percent;
      counterEl.textContent = String(percent);
      overlay.setAttribute('aria-valuenow', String(percent));
    }

    mark.style.setProperty('--progress', `${(value * 100).toFixed(2)}%`);
    mark.style.setProperty('--edge-opacity', String(Math.min(1, value * 6)));
  }

  function finish() {
    if (finished) return;
    finished = true;

    window.clearTimeout(maxWaitTimer);
    gsap.ticker.remove(update);

    const unlock = () => {
      document.documentElement.classList.remove('is-loading');
      overlay.setAttribute('aria-hidden', 'true');
      overlay.hidden = true;
      lockTargets.forEach((element) => element.removeAttribute('inert'));

      // Fired only once the overlay is gone, so the hero aperture opens on a
      // clean black stage instead of underneath the fading loader.
      document.documentElement.dataset.cosmosLoaded = 'true';
      window.dispatchEvent(new CustomEvent('cosmos:loaded'));

      onComplete?.();
    };

    if (reduced) {
      timeline = gsap.to(overlay, {
        opacity: 0,
        duration: 0.25,
        ease: 'none',
        onComplete: unlock,
      });
      return;
    }

    const rect = mark.getBoundingClientRect();
    const scale = Math.min(
      4,
      (window.innerWidth / Math.max(rect.width, 1)) * 1.15,
    );

    timeline = gsap
      .timeline({ onComplete: unlock, defaults: { ease: 'none' } })
      .to(metaEl, { opacity: 0, duration: 0.2 })
      .to(
        mark,
        { scale, opacity: 0, duration: 1, ease: 'power2.in' },
        '+=0.05',
      )
      .to(starsCanvas, { scale: 1.08, opacity: 0, duration: 1.2 }, '<')
      .to(backdrop, { opacity: 0, duration: 1.2 }, '<')
      .to(overlay, { opacity: 0, duration: 0.7 }, '-=0.35');
  }

  function update() {
    if (finished) return;

    const elapsed = performance.now() - startedAt;
    const timed = Math.min(1, elapsed / minDuration);
    const eased = 1 - Math.pow(1 - timed, 3);

    // Time-based floor keeps the screen alive; real assets are the ceiling.
    const floor = 0.08 + 0.84 * eased;
    const target = assetsReady ? 1 : Math.min(0.92, floor);

    value += (reduced ? 1 : 0.14) * (target - value);
    if (target === 1 && value > 0.998) value = 1;

    paint();

    if (elapsed >= minDuration && value >= 0.999) {
      finish();
    }
  }

  paint();
  gsap.ticker.add(update);

  const fontsReady = document.fonts?.ready ?? Promise.resolve();
  const backdropReady = probeBackground(backdrop, overlay);
  const prepared = tasks.filter(Boolean);

  Promise.allSettled([fontsReady, backdropReady, ...prepared]).then(() => {
    assetsReady = true;
  });

  // A hung asset must never trap the visitor behind the loader.
  maxWaitTimer = window.setTimeout(() => {
    assetsReady = true;
  }, MAX_WAIT_MS);

  return {
    destroy() {
      gsap.ticker.remove(update);
      window.clearTimeout(maxWaitTimer);
      timeline?.kill();
      stars.destroy();
      overlay.dataset.bound = 'false';
    },
  };
}
