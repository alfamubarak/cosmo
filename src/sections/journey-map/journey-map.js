import { prefersReducedMotion } from '../../core/motion.js';
import { createLoadingStarfield } from '../loading/starfield.js';
import {
  ROUTE,
  MAP_VIEW,
  MAP_PATH,
  RAIL_VIEW,
  RAIL_PATH,
} from '../../core/route.js';
import './journey-map.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attributes = {}) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  return element;
}

function makePath(d, className) {
  const path = svgEl('path', { d, class: className, fill: 'none' });
  return path;
}

/**
 * Stage 1 Journey Map: a dock control, a left-edge route indicator on desktop,
 * and a chart overlay with focusable destination nodes. Active node and
 * travelled path stay in sync with scroll position.
 */
export function initJourneyMap({ scroll } = {}) {
  const opener = document.querySelector('[data-journey-map-open]');
  const overlay = document.querySelector('[data-journey-map]');
  const rail = document.querySelector('[data-journey-rail]');
  if (!opener || !overlay || !rail) return { destroy() {} };

  const backdrop = overlay.querySelector('[data-journey-map-backdrop]');
  const closeButton = overlay.querySelector('[data-journey-map-close]');
  const panel = overlay.querySelector('.journey-map__panel');
  const chart = overlay.querySelector('[data-journey-map-chart]');
  const overlayNodesLayer = overlay.querySelector('[data-journey-map-nodes]');
  const railNodesLayer = rail.querySelector('[data-journey-rail-nodes]');
  const starsCanvas = overlay.querySelector('[data-journey-map-stars]');

  const reduced = prefersReducedMotion();
  const stars = starsCanvas ? createLoadingStarfield(starsCanvas) : null;

  // ---- Build the overlay chart -------------------------------------------
  const mapSvg = svgEl('svg', {
    class: 'journey-map__svg',
    viewBox: `0 0 ${MAP_VIEW.width} ${MAP_VIEW.height}`,
    'aria-hidden': 'true',
    preserveAspectRatio: 'xMidYMid meet',
  });
  const mapTrack = makePath(MAP_PATH, 'journey-map__track');
  const mapProgress = makePath(MAP_PATH, 'journey-map__progress');
  mapSvg.append(mapTrack, mapProgress);
  chart.prepend(mapSvg);

  // ---- Build the left rail (desktop) -------------------------------------
  const railSvg = svgEl('svg', {
    class: 'journey-rail__svg',
    viewBox: `0 0 ${RAIL_VIEW.width} ${RAIL_VIEW.height}`,
    'aria-hidden': 'true',
    preserveAspectRatio: 'none',
  });
  const railTrack = makePath(RAIL_PATH, 'journey-rail__track');
  const railProgress = makePath(RAIL_PATH, 'journey-rail__progress');
  railSvg.append(railTrack, railProgress);
  rail.prepend(railSvg);

  const mapNodes = new Map();
  const railNodes = new Map();

  for (const entry of ROUTE) {
    // Overlay node
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'journey-map__node';
    node.dataset.routeId = entry.id;
    node.style.left = `${(entry.mapX / MAP_VIEW.width) * 100}%`;
    node.style.top = `${(entry.mapY / MAP_VIEW.height) * 100}%`;
    node.setAttribute(
      'aria-label',
      `${entry.index} ${entry.label} — ${entry.coord}`,
    );
    node.innerHTML = `
      <span class="journey-map__node-dot" aria-hidden="true"></span>
      <span class="journey-map__node-text">
        <span class="journey-map__node-index">${entry.index}</span>
        <span class="journey-map__node-label">${entry.label}</span>
        <span class="journey-map__node-coord">${entry.coord}</span>
      </span>
    `;
    overlayNodesLayer.appendChild(node);
    mapNodes.set(entry.id, node);

    // Rail node
    const railNode = document.createElement('button');
    railNode.type = 'button';
    railNode.className = 'journey-rail__node';
    railNode.dataset.routeId = entry.id;
    railNode.style.top = `${(entry.railY / RAIL_VIEW.height) * 100}%`;
    railNode.setAttribute(
      'aria-label',
      `Go to ${entry.index} ${entry.label}`,
    );
    railNode.innerHTML = `
      <span class="journey-rail__dot" aria-hidden="true"></span>
      <span class="journey-rail__label">${entry.index} ${entry.label}</span>
    `;
    railNodesLayer.appendChild(railNode);
    railNodes.set(entry.id, railNode);
  }

  // Path lengths (available once attached to the document).
  const mapLength = mapProgress.getTotalLength();
  const railLength = railProgress.getTotalLength();
  mapProgress.style.strokeDasharray = `${mapLength}`;
  railProgress.style.strokeDasharray = `${railLength}`;

  // ---- Navigation ---------------------------------------------------------
  function goTo(entry) {
    const target = document.getElementById(entry.id);
    if (!target) return;
    if (scroll?.lenis) {
      scroll.lenis.scrollTo(target, { duration: reduced ? 0 : 1.3 });
    } else if (reduced) {
      target.scrollIntoView();
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  // ---- Scroll sync --------------------------------------------------------
  const targets = ROUTE.map((entry) => ({
    entry,
    el: document.getElementById(entry.id),
  }));

  let activeId = ROUTE[0].id;
  let railVisible = false;

  function sync() {
    const viewport = window.innerHeight;
    const marker = window.scrollY + viewport * 0.5;

    let active = ROUTE[0].id;
    for (const target of targets) {
      if (target.el && marker >= target.el.offsetTop) {
        active = target.entry.id;
      }
    }

    const firstTop = targets[0].el?.offsetTop ?? 0;
    const lastEntry = targets[targets.length - 1];
    const lastTop = lastEntry.el?.offsetTop ?? firstTop + viewport;
    const span = Math.max(1, lastTop - firstTop);
    const progress = Math.min(
      1,
      Math.max(0, (window.scrollY - firstTop) / span),
    );

    mapProgress.style.strokeDashoffset = `${mapLength * (1 - progress)}`;
    railProgress.style.strokeDashoffset = `${railLength * (1 - progress)}`;

    if (active !== activeId) {
      activeId = active;
    }
    for (const [id, node] of mapNodes) {
      const isActive = id === activeId;
      node.classList.toggle('is-active', isActive);
      if (isActive) node.setAttribute('aria-current', 'true');
      else node.removeAttribute('aria-current');
    }
    for (const [id, node] of railNodes) {
      const isActive = id === activeId;
      node.classList.toggle('is-active', isActive);
    }

    const shouldShowRail = window.innerWidth > 900 && window.scrollY > viewport * 0.12;
    if (shouldShowRail !== railVisible) {
      railVisible = shouldShowRail;
      rail.classList.toggle('is-visible', railVisible);
    }
  }

  let ticking = false;
  let frameId = 0;
  function requestSync() {
    if (ticking) return;
    ticking = true;
    frameId = requestAnimationFrame(() => {
      ticking = false;
      sync();
    });
  }

  window.addEventListener('scroll', requestSync, { passive: true });
  window.addEventListener('resize', requestSync);

  // ---- Overlay open / close ----------------------------------------------
  let isOpen = false;
  let closeTimer = 0;

  function focusable() {
    return [closeButton, ...mapNodes.values()].filter(Boolean);
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    window.clearTimeout(closeTimer);
    overlay.hidden = false;
    document.documentElement.classList.add('is-map-open');
    scroll?.lenis?.stop?.();
    opener.setAttribute('aria-expanded', 'true');
    rail.classList.remove('is-visible');
    railVisible = false;
    sync();

    requestAnimationFrame(() => {
      overlay.classList.add('is-open');
      const activeNode = mapNodes.get(activeId) ?? mapNodes.values().next().value;
      activeNode?.focus({ preventScroll: true });
    });
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove('is-open');
    document.documentElement.classList.remove('is-map-open');
    scroll?.lenis?.start?.();
    opener.setAttribute('aria-expanded', 'false');
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      if (!isOpen) overlay.hidden = true;
    }, reduced ? 0 : 360);
    if (restoreFocus) opener.focus({ preventScroll: true });
    requestSync();
  }

  function onOpenerClick() {
    open();
  }

  function onCloseClick() {
    close();
  }

  function onBackdropClick(event) {
    if (event.target === backdrop || event.target === overlay) close();
  }

  function onOverlayKeydown(event) {
    if (!isOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== 'Tab') return;
    const items = focusable();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function onNodeClick(entry) {
    return (event) => {
      event.preventDefault();
      close({ restoreFocus: false });
      goTo(entry);
    };
  }

  function onRailNodeClick(entry) {
    return (event) => {
      event.preventDefault();
      goTo(entry);
    };
  }

  const cleanups = [];
  function listen(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  }

  listen(opener, 'click', onOpenerClick);
  listen(closeButton, 'click', onCloseClick);
  listen(backdrop, 'click', onBackdropClick);
  listen(overlay, 'keydown', onOverlayKeydown);
  listen(document, 'keydown', (event) => {
    if (event.key === 'Escape' && isOpen) close();
  });

  for (const entry of ROUTE) {
    listen(mapNodes.get(entry.id), 'click', onNodeClick(entry));
    listen(railNodes.get(entry.id), 'click', onRailNodeClick(entry));
  }

  sync();

  return {
    open,
    close,
    destroy() {
      window.clearTimeout(closeTimer);
      cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', requestSync);
      window.removeEventListener('resize', requestSync);
      for (const cleanup of cleanups) cleanup();
      stars?.destroy();
    },
  };
}
