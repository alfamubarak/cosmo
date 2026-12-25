import { prefersReducedMotion } from '../../core/motion.js';
import { createLoadingStarfield } from '../loading/starfield.js';
import './cosmic.css';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function smooth(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

const asset = (file) =>
  new URL(`../../assets/textures/cosmic/${file}`, import.meta.url).href;

const DESKTOP_IMAGES = [
  asset('cosmic-nebulae.jpg'),
  asset('cosmic-galaxies.jpg'),
  asset('cosmic-deep-space.jpg'),
];

const MOBILE_IMAGES = [
  asset('cosmic-nebulae-mobile.jpg'),
  asset('cosmic-galaxies-mobile.jpg'),
  asset('cosmic-deep-space-mobile.jpg'),
];

// Scatter offsets for the word-assembly reveal (px, degrees).
const SCATTER = [
  { x: -44, y: 54, r: -11 },
  { x: 32, y: 38, r: 8 },
  { x: 54, y: -30, r: -8 },
  { x: -28, y: 60, r: 10 },
  { x: 18, y: -42, r: 12 },
  { x: -50, y: -26, r: -6 },
];

/**
 * Section 05 — Cosmic Journey.
 *
 * Progress is derived from the scroll position directly (same pattern as
 * Section 04): the sticky stage pins while three regions pass through.
 */
export function initCosmic() {
  const section = document.querySelector('[data-cosmic]');
  if (!section) return { destroy() {} };

  const stops = Array.from(section.querySelectorAll('[data-cosmic-stop]'));
  const tints = Array.from(section.querySelectorAll('[data-cosmic-tint]'));
  const images = Array.from(section.querySelectorAll('[data-cosmic-image]'));
  const starsCanvas = section.querySelector('[data-cosmic-stars]');
  const reduced = prefersReducedMotion();

  const mobile = window.matchMedia('(max-width: 900px)').matches;
  const sources = mobile ? MOBILE_IMAGES : DESKTOP_IMAGES;
  images.forEach((image, index) => {
    if (sources[index]) image.src = sources[index];
  });

  if (reduced) {
    section.classList.add('is-static');
    return { destroy() {} };
  }

  const stars = starsCanvas
    ? createLoadingStarfield(starsCanvas)
    : { destroy() {} };

  // Split each headline into animatable words.
  const words = stops.map((stop, stopIndex) => {
    const headline = stop.querySelector('[data-cosmic-headline]');
    if (!headline) return [];
    const text = headline.textContent.trim().replace(/\s+/g, ' ');
    const parts = text.split(' ');
    headline.textContent = '';

    return parts.map((part, index) => {
      const span = document.createElement('span');
      span.className = 'cosmic__word';
      span.textContent = part;
      headline.appendChild(span);
      if (index < parts.length - 1) {
        headline.appendChild(document.createTextNode(' '));
      }
      return span;
    });
  });

  const figures = stops.map((stop) => stop.querySelector('.cosmic__frame'));
  const details = stops.map((stop) =>
    Array.from(stop.querySelectorAll('.cosmic__copy, .cosmic__meta')),
  );
  const indexes = stops.map((stop) => stop.querySelector('.cosmic__index'));

  let alive = true;
  let ticking = false;
  let frameId = 0;

  function update() {
    if (!alive) return;

    const runway = Math.max(
      1,
      section.offsetHeight - window.innerHeight,
    );
    const progress = clamp(
      (window.scrollY - section.offsetTop) / runway,
      0,
      1,
    );
    const raw = progress * stops.length;

    for (let i = 0; i < stops.length; i += 1) {
      const local = raw - i;
      const isLast = i === stops.length - 1;

      // Stops hand off rather than overlap: the outgoing stop fades fully to
      // zero at the boundary while the incoming one is already present as a
      // scattered word cloud. Copy/meta wait until the words have assembled.
      const entry = smooth(0.02, 0.26, local);
      const exit = isLast ? 0 : smooth(0.76, 1.0, local);
      const visibility =
        local < 0 ? 0 : (0.45 + 0.55 * entry) * (1 - exit);

      const stop = stops[i];
      stop.style.opacity = visibility.toFixed(3);
      stop.style.visibility = visibility <= 0.002 ? 'hidden' : 'visible';
      stop.style.transform = `translate3d(0, ${(
        18 * (1 - entry) -
        28 * exit
      ).toFixed(1)}px, 0)`;

      const scatter = 1 - entry;
      const stopWords = words[i];
      for (let w = 0; w < stopWords.length; w += 1) {
        const preset = SCATTER[w % SCATTER.length];
        const direction = i % 2 === 0 ? 1 : -1;
        stopWords[w].style.transform = `translate3d(${(
          preset.x *
          scatter *
          direction
        ).toFixed(1)}px, ${(preset.y * scatter).toFixed(1)}px, 0) rotate(${(
          preset.r * scatter
        ).toFixed(1)}deg)`;
      }

      const detailOpacity = (
        smooth(0.6, 0.95, entry) *
        (1 - exit)
      ).toFixed(3);
      for (const detail of details[i]) {
        detail.style.opacity = detailOpacity;
      }

      if (indexes[i]) {
        indexes[i].style.opacity = (
          (0.55 + 0.45 * entry) *
          (1 - exit)
        ).toFixed(3);
      }

      const figure = figures[i];
      if (figure) {
        const drift = (local - 0.5) * 14;
        figure.style.transform = `translate3d(0, ${(
          (1 - entry) * 48 -
          exit * 48 +
          drift
        ).toFixed(1)}px, 0) scale(${(
          1.06 -
          0.06 * entry +
          0.03 * exit
        ).toFixed(4)})`;
      }

      const tint = tints[i];
      if (tint) tint.style.opacity = visibility.toFixed(3);
    }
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
      stars.destroy();
    },
  };
}
