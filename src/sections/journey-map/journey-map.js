import { prefersReducedMotion } from '../../core/motion.js';
import { createLoadingStarfield } from '../loading/starfield.js';
import { ROUTE, MAP_VIEW, RAIL_VIEW } from '../../core/route.js';
import './journey-map.css';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attributes = {}) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  return element;
}

/** Catmull-Rom spline through [x, y] points as a smooth cubic Bezier SVG path. */
function curvePath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;

  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/**
 * Journey Map: dock control, left-edge route indicator on desktop, and a chart
 * overlay. Nodes for built sections are live destinations; nodes whose
 * sections do not exist yet render as locked "planned" markers.
 */
export function initJourneyMap({ scroll } = {}) {
  const opener = document.querySelector('[data-journey-map-open]');
  const overlay = document.querySelector('[data-journey-map]');
  const rail = document.querySelector('[data-journey-rail]');
  if (!opener || !overlay || !rail) return { destroy() {} };

  const backdrop = overlay.querySelector('[data-journey-map-backdrop]');
  const closeButton = overlay.querySelector('[data-journey-map-close]');
  const chart = overlay.querySelector('[data-journey-map-chart]');
  const overlayNodesLayer = overlay.querySelector('[data-journey-map-nodes]');
  const railNodesLayer = rail.querySelector('[data-journey-rail-nodes]');
  const starsCanvas = overlay.querySelector('[data-journey-map-stars]');

  const reduced = prefersReducedMotion();
  const stars = starsCanvas ? createLoadingStarfield(starsCanvas) : null;

  const entries = ROUTE.map((entry) => ({
    entry,
    el: document.getElementById(entry.id),
    planned: !document.getElementById(entry.id),
  }));
  const builtEntries = entries.filter((item) => !item.planned);

  // ---- Overlay chart -------------------------------------------------------
  const mapSvg = svgEl('svg', {
    class: 'journey-map__svg',
    viewBox: `0 0 ${MAP_VIEW.width} ${MAP_VIEW.height}`,
    'aria-hidden': 'true',
    preserveAspectRatio: 'xMidYMid meet',
  });
  const mapTrack = svgEl('path', {
    d: curvePath(entries.map(({ entry }) => [entry.mapX, entry.mapY])),
    class: 'journey-map__track',
    fill: 'none',
  });
  const mapProgress = svgEl('path', {
    d: curvePath(
      builtEntries.map(({ entry }) => [entry.mapX, entry.mapY]),
    ),
    class: 'journey-map__progress',
    fill: 'none',
  });
  mapSvg.append(mapTrack, mapProgress);
  chart.prepend(mapSvg);

  // ---- Left rail (desktop) -------------------------------------------------
  const railSvg = svgEl('svg', {
    class: 'journey-rail__svg',
    viewBox: `0 0 ${RAIL_VIEW.width} ${RAIL_VIEW.height}`,
    'aria-hidden': 'true',
    preserveAspectRatio: 'none',
  });
  const railTrack = svgEl('path', {
    d: curvePath(entries.map(({ entry }) => [entry.railX, entry.railY])),
    class: 'journey-rail__track',
    fill: 'none',
  });
  const railProgress = svgEl('path', {
    d: curvePath(
      builtEntries.map(({ entry }) => [entry.railX, entry.railY]),
    ),
    class: 'journey-rail__progress',
    fill: 'none',
  });
  railSvg.append(railTrack, railProgress);
  rail.prepend(railSvg);

  const mapNodes = new Map();
  const railNodes = new Map();

  for (const item of entries) {
    const { entry, planned } = item;

    const node = document.createElement('button');
    node.type = 'button';
    node.className = `journey-map__node${planned ? ' is-planned' : ''}`;
    node.dataset.routeId = entry.id;
    node.style.left = `${(entry.mapX / MAP_VIEW.width) * 100}%`;
    node.style.top = `${(entry.mapY / MAP_VIEW.height) * 100}%`;
    node.disabled = planned;
    node.setAttribute(
      'aria-label',
      planned
        ? `${entry.index} ${entry.label} — planned chapter`
        : `${entry.index} ${entry.label} — ${entry.coord}`,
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

    const railNode = document.createElement('button');
    railNode.type = 'button';
    railNode.className = `journey-rail__node${planned ? ' is-planned' : ''}`;
    railNode.dataset.routeId = entry.id;
    railNode.style.top = `${(entry.railY / RAIL_VIEW.height) * 100}%`;
    railNode.style.left = `${(entry.railX / RAIL_VIEW.width) * 100}%`;
    railNode.disabled = planned;
    railNode.setAttribute(
      'aria-label',
      planned
        ? `${entry.index} ${entry.label} — planned chapter`
        : `Go to ${entry.index} ${entry.label}`,
    );
    railNode.innerHTML = `
      <span class="journey-rail__dot" aria-hidden="true"></span>
      <span class="journey-rail__label">${entry.index} ${entry.label}</span>
    `;
    railNodesLayer.appendChild(railNode);
    railNodes.set(entry.id, railNode);
  }

  const mapLength = mapProgress.getTotalLength();
  const railLength = railProgress.getTotalLength();
  mapProgress.style.strokeDasharray = `${mapLength}`;
  railProgress.style.strokeDasharray = `${railLength}`;

  // ---- Navigation -----------------------------------------------------------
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

  // ---- Scroll sync ----------------------------------------------------------
  let activeId = builtEntries[0]?.entry.id ?? ROUTE[0].id;
  let railVisible = false;

  function sync() {
    const viewport = window.innerHeight;
    const marker = window.scrollY + viewport * 0.5;

    let active = activeId;
    for (const item of builtEntries) {
      if (item.el && marker >= item.el.offsetTop) {
        active = item.entry.id;
      }
    }
    if (builtEntries.length && active === activeId && window.scrollY === 0) {
      active = builtEntries[0].entry.id;
    }
    activeId = active;

    const firstTop = builtEntries[0]?.el?.offsetTop ?? 0;
    const lastItem = builtEntries[builtEntries.length - 1];
    const lastTop = lastItem?.el?.offsetTop ?? firstTop + viewport;
    const span = Math.max(1, lastTop - firstTop);
    const progress = Math.min(
      1,
      Math.max(0, (window.scrollY - firstTop) / span),
    );

    mapProgress.style.strokeDashoffset = `${mapLength * (1 - progress)}`;
    railProgress.style.strokeDashoffset = `${railLength * (1 - progress)}`;

    for (const [id, node] of mapNodes) {
      const isActive = id === activeId;
      node.classList.toggle('is-active', isActive);
      if (isActive) node.setAttribute('aria-current', 'true');
      else node.removeAttribute('aria-current');
    }
    for (const [id, node] of railNodes) {
      node.classList.toggle('is-active', id === activeId);
    }

    const shouldShowRail =
      window.innerWidth > 900 && window.scrollY > viewport * 0.12;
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

  // ---- Overlay open / close -------------------------------------------------
  let isOpen = false;
  let closeTimer = 0;

  function focusable() {
    return [closeButton, ...mapNodes.values()].filter(
      (element) => element && !element.disabled,
    );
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
      const activeNode =
        mapNodes.get(activeId) ?? mapNodes.values().next().value;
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

  const cleanups = [];
  function listen(target, type, handler, options) {
    if (!target) return;
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  }

  listen(opener, 'click', open);
  listen(closeButton, 'click', () => close());
  listen(backdrop, 'click', (event) => {
    if (event.target === backdrop || event.target === overlay) close();
  });
  listen(overlay, 'keydown', (event) => {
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
  });

  for (const item of builtEntries) {
    listen(mapNodes.get(item.entry.id), 'click', (event) => {
      event.preventDefault();
      close({ restoreFocus: false });
      goTo(item.entry);
    });
    listen(railNodes.get(item.entry.id), 'click', (event) => {
      event.preventDefault();
      goTo(item.entry);
    });
  }

  const cta = overlay.querySelector('[data-journey-map-cta]');
  listen(cta, 'click', (event) => {
    event.preventDefault();
    close({ restoreFocus: false });
    const target =
      builtEntries.find((item) => item.entry.id === 'cosmos-journey') ??
      builtEntries[1] ??
      builtEntries[0];
    if (target) goTo(target.entry);
  });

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
