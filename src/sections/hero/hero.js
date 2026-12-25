import { gsap, prefersReducedMotion } from '../../core/motion.js';
import { createEarth } from './earth.js';
import { createParallaxStars } from './starfield.js';
import {
  createDebrisField,
  createNebulaBackdrop,
  createNebulaHaze,
} from '../../scene/environment.js';
import './hero.css';

const BASE_FOV = 40;

function smooth01(edge0, edge1, value) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Section 03 — 3D Earth Hero.
 *
 * The hero is built after its textures resolve (the loader waits on this via
 * `tasks`). The loader dispatches `cosmos:loaded` only once its overlay is
 * fully gone, so the aperture reveal starts on a clean black stage.
 */
export function createHero({ app, textures }) {
  const root = document.querySelector('[data-hero]');
  if (!root) return { dispose() {} };

  const iris = root.querySelector('[data-hero-iris]');
  const hitArea = root.querySelector('[data-hero-globe-hit]');
  const scrollCue = root.querySelector('[data-scroll-cue]');
  const reveals = Array.from(root.querySelectorAll('[data-hero-reveal]'));
  const camera = app.camera;
  const scene = app.scene;

  const reduced = prefersReducedMotion();
  const isMobile = window.matchMedia('(max-width: 900px)').matches;

  const earth = createEarth({ textures, isMobile });
  const starfield = createParallaxStars({ isMobile });
  const debris = createDebrisField({ isMobile });
  const haze = createNebulaHaze();
  const nebula = createNebulaBackdrop({ isMobile });
  scene.add(
    nebula.mesh,
    earth.group,
    starfield.group,
    haze.group,
    debris.group,
  );

  camera.fov = BASE_FOV;
  camera.position.set(0, 0, 7);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();

  const BASE_TILT_X = 0.04;
  const startScale = 0.94;
  earth.group.scale.setScalar(startScale);

  let timeline = null;
  let disposed = false;
  let resizeTimer = 0;
  let pointerX = 0;
  let pointerY = 0;
  let smoothX = 0;
  let smoothY = 0;

  // Direct manipulation -----------------------------------------------------
  const DRAG_SENSITIVITY = 0.007;
  const PITCH_SENSITIVITY = 0.0035;
  const PITCH_LIMIT = 0.5;
  const MAX_FLING = 0.16;

  let dragging = false;
  let activePointer = null;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let spinVelocity = 0;
  let pitch = 0;
  let lastInteraction = 0;

  // Journey (Section 04) — the hero's 3D world recedes on scroll.
  let baseCameraZ = 7;
  let baseEarthX = 1.95;
  let baseEarthY = -1.5;
  let baseEarthZ = 0;
  let journeyProgress = 0;
  let atmosphereEngaged = false;
  let journeyCameraX = 0;
  let journeyCameraY = 0;
  let appliedFov = BASE_FOV;

  function layoutHitArea() {
    if (!hitArea) return;

    camera.updateMatrixWorld();
    const center = earth.group.position.clone();
    const projected = center.project(camera);

    const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
    const distance = camera.position.distanceTo(earth.group.position);
    const halfFov = (camera.fov * Math.PI) / 360;
    const radiusPx =
      ((earth.radius * earth.group.scale.x) / distance) *
      (window.innerHeight / (2 * Math.tan(halfFov)));
    const radius = Math.max(70, radiusPx * 1.12);

    hitArea.style.display = 'block';
    hitArea.style.width = `${radius * 2}px`;
    hitArea.style.height = `${radius * 2}px`;
    hitArea.style.left = `${x - radius}px`;
    hitArea.style.top = `${y - radius}px`;
  }

  function syncHitArea() {
    if (!hitArea) return;
    if (journeyProgress > 0.02 || window.scrollY > 2) {
      hitArea.style.display = 'none';
      return;
    }
    layoutHitArea();
  }

  function applyJourney() {
    const p = journeyProgress;
    const arc = Math.sin(Math.PI * p);

    // Curved pull-back: the camera rises and swings left mid-flight, widening
    // slightly, while the Earth drifts lower-right and shrinks.
    journeyCameraX = -1.4 * arc;
    journeyCameraY = 0.9 * arc;
    camera.position.z = baseCameraZ + 10 * p;

    const fov = BASE_FOV + 6 * p;
    if (Math.abs(fov - appliedFov) > 0.005) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
      appliedFov = fov;
    }

    // Drift accelerates late so the Earth stays framed mid-flight and clears
    // the viewport by the time Departure is pinned.
    earth.group.position.set(
      baseEarthX + 2.8 * p + 0.35 * arc,
      baseEarthY - 3.0 * p - 6.2 * p * p * p,
      baseEarthZ,
    );

    if (p > 0.001) atmosphereEngaged = true;
    if (atmosphereEngaged) {
      earth.atmosphereMaterial.opacity = Math.max(0, 1 - p * 1.6);
    }

    // Environments: debris appears as departure begins; haze resolves into
    // the Departure chapter.
    debris.setOpacity(smooth01(0.02, 0.22, p));
    haze.setOpacity(smooth01(0.16, 0.9, p));

    syncHitArea();
  }

  function layout() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / Math.max(height, 1);

    if (width <= 900) {
      // Keeps the horizon below the action row so the secondary link never
      // sits on the lit limb.
      baseEarthX = 0.2;
      baseEarthY = -3.6;
      baseEarthZ = -0.8;
      baseCameraZ = 9.6;
    } else if (aspect < 1.45) {
      baseEarthX = 1.0;
      baseEarthY = -2.0;
      baseEarthZ = -0.3;
      baseCameraZ = 8;
    } else {
      baseEarthX = 1.95;
      baseEarthY = -1.5;
      baseEarthZ = 0;
      baseCameraZ = 7;
    }

    camera.lookAt(0, 0, 0);
    applyJourney();
  }

  layout();

  gsap.set(reveals, { opacity: 0, y: 24 });

  if (reduced) {
    gsap.set(reveals, { opacity: 1, y: 0 });
    earth.group.scale.setScalar(1);
    earth.cloudOpacity.value = 0.92;
    earth.atmosphereMaterial.opacity = 1;
    starfield.setOpacity(0.9);
    if (iris) iris.style.display = 'none';
  } else if (iris) {
    gsap.set(iris, { '--iris-size': '0vmax' });
  }

  function reveal() {
    if (disposed || reduced) return;

    timeline = gsap
      .timeline({ defaults: { ease: 'none' } })
      .to(
        iris,
        { '--iris-size': '170vmax', duration: 2.0, ease: 'power2.inOut' },
        0,
      )
      .to(
        earth.group.scale,
        { x: 1, y: 1, z: 1, duration: 2.1, ease: 'power2.out' },
        0,
      )
      .to(starfield.materials, { opacity: 0.9, duration: 2.4 }, 0.25)
      .to(earth.cloudOpacity, { value: 0.92, duration: 2.2 }, 0.35)
      .to(earth.atmosphereMaterial, { opacity: 1, duration: 2.2 }, 0.35)
      .to(
        reveals,
        {
          opacity: 1,
          y: 0,
          duration: 1.1,
          stagger: 0.12,
          ease: 'power3.out',
        },
        0.95,
      )
      .add(() => {
        if (iris) iris.style.display = 'none';
      });
  }

  function onLoaded() {
    reveal();
  }

  if (document.documentElement.dataset.cosmosLoaded === 'true') {
    requestAnimationFrame(reveal);
  } else {
    window.addEventListener('cosmos:loaded', onLoaded, { once: true });
  }

  function onPointerMove(event) {
    if (event.pointerType === 'touch') return;
    pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    pointerY = (event.clientY / window.innerHeight) * 2 - 1;
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  function onDragStart(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (journeyProgress > 0.02 || window.scrollY > 2) return;
    if (event.target.closest('a, button, .loading')) return;

    dragging = true;
    activePointer = event.pointerId;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    spinVelocity = 0;
    lastInteraction = performance.now();

    root.classList.add('is-dragging');

    gsap.to(earth.group.scale, {
      x: 1.02,
      y: 1.02,
      z: 1.02,
      duration: 0.35,
      ease: 'power2.out',
      overwrite: true,
    });
  }

  function onDragMove(event) {
    if (!dragging || event.pointerId !== activePointer) return;

    const dx = event.clientX - lastPointerX;
    const dy = event.clientY - lastPointerY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastInteraction = performance.now();

    const spinDelta = dx * DRAG_SENSITIVITY;
    earth.earth.rotation.y += spinDelta;
    earth.clouds.rotation.y += spinDelta;
    spinVelocity = Math.max(-MAX_FLING, Math.min(MAX_FLING, spinDelta));

    pitch = Math.max(
      -PITCH_LIMIT,
      Math.min(PITCH_LIMIT, pitch + dy * PITCH_SENSITIVITY),
    );
    earth.group.rotation.x = BASE_TILT_X + pitch;
  }

  function onDragEnd(event) {
    if (!dragging) return;
    if (event && event.pointerId !== activePointer) return;

    dragging = false;
    activePointer = null;
    root.classList.remove('is-dragging');
    lastInteraction = performance.now();

    gsap.to(earth.group.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 0.6,
      ease: 'power2.out',
      overwrite: true,
    });
  }

  root.addEventListener('pointerdown', onDragStart);
  // Tracked on the window so a fast drag that leaves the hero never sticks.
  window.addEventListener('pointermove', onDragMove, { passive: true });
  window.addEventListener('pointerup', onDragEnd);
  window.addEventListener('pointercancel', onDragEnd);
  window.addEventListener('blur', onDragEnd);

  function onResize() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(layout, 150);
  }
  window.addEventListener('resize', onResize);

  function updateScrollCue() {
    if (!scrollCue) return;
    const hidden = window.scrollY > window.innerHeight * 0.12;
    scrollCue.classList.toggle('is-hidden', hidden);
    if (hidden) scrollCue.setAttribute('tabindex', '-1');
    else scrollCue.removeAttribute('tabindex');
  }

  function onScroll() {
    syncHitArea();
    updateScrollCue();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  updateScrollCue();

  const removeUpdate = app.add(({ delta, elapsed }) => {
    if (disposed || reduced) return;

    nebula.update(elapsed);

    for (const layer of starfield.layers) {
      layer.points.rotation.y += layer.speed * delta;
    }
    debris.update(delta);

    if (!dragging) {
      // Fling inertia, then the slow idle spin after a beat.
      if (spinVelocity !== 0) {
        earth.earth.rotation.y += spinVelocity;
        earth.clouds.rotation.y += spinVelocity;
        spinVelocity *= 0.94;
        if (Math.abs(spinVelocity) < 0.00005) spinVelocity = 0;
      }

      const idle = performance.now() - lastInteraction > 2500;
      if (idle) {
        const auto = delta * 0.038;
        earth.earth.rotation.y += auto;
        earth.clouds.rotation.y += auto * 1.18;
      }

      // Tilt is held, then drifts back slowly rather than snapping.
      pitch += (0 - pitch) * 0.008;
    }

    const parallaxX = dragging || journeyProgress > 0.02 ? 0 : pointerX;
    const parallaxY = dragging || journeyProgress > 0.02 ? 0 : pointerY;
    smoothX += (parallaxX - smoothX) * 0.035;
    smoothY += (parallaxY - smoothY) * 0.035;

    // Ambient drift + faint roll so the frame never sits completely still.
    const driftX = Math.sin(elapsed * 0.11) * 0.14;
    const driftY = Math.sin(elapsed * 0.083 + 1.3) * 0.09;
    const roll = Math.sin(elapsed * 0.06 + 0.5) * 0.012;

    camera.position.x = smoothX * 0.22 + journeyCameraX + driftX;
    camera.position.y = -smoothY * 0.16 + journeyCameraY + driftY;
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(0, 0.1, 0);

    earth.group.rotation.x = BASE_TILT_X + pitch + smoothY * 0.03;
  });

  return {
    layout,
    setJourney(progress) {
      journeyProgress = Math.max(0, Math.min(1, progress));
      root.dataset.journey = journeyProgress.toFixed(3);
      applyJourney();
    },
    dispose() {
      disposed = true;
      removeUpdate();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      root.removeEventListener('pointerdown', onDragStart);
      window.removeEventListener('pointermove', onDragMove);
      window.removeEventListener('pointerup', onDragEnd);
      window.removeEventListener('pointercancel', onDragEnd);
      window.removeEventListener('blur', onDragEnd);
      window.removeEventListener('cosmos:loaded', onLoaded);
      window.clearTimeout(resizeTimer);
      timeline?.kill();
      scene.remove(
        nebula.mesh,
        earth.group,
        starfield.group,
        haze.group,
        debris.group,
      );
      nebula.dispose();
      haze.dispose();
      debris.dispose();
      starfield.dispose();
      earth.dispose();
    },
  };
}
