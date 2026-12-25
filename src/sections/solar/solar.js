import * as THREE from 'three';
import { prefersReducedMotion } from '../../core/motion.js';
import { createHeroStarfield } from '../hero/starfield.js';
import { PLANETS } from './data.js';
import './solar.css';

const TEXTURE_FILES = {
  mercury: 'mercury.jpg',
  mercuryBump: 'mercury-bump.jpg',
  venusSurface: 'venus-surface.jpg',
  venusAtmosphere: 'venus-atmosphere.jpg',
  mars: 'mars.jpg',
  marsBump: 'mars-bump.jpg',
  jupiter: 'jupiter.jpg',
  saturn: 'saturn.jpg',
  saturnRing: 'saturn-ring.png',
  uranus: 'uranus.jpg',
  neptune: 'neptune.jpg',
};

const url = (folder, file) =>
  new URL(`../../assets/textures/${folder}/${file}`, import.meta.url).href;

const EARTH_URLS = {
  map: url('earth', 'earth-day-mobile.jpg'),
  clouds: url('earth', 'earth-clouds-mobile.jpg'),
};

const OVERVIEW_POSITION = new THREE.Vector3(0, 8.5, 18);
const MOBILE_OVERVIEW_POSITION = new THREE.Vector3(0, 14, 30);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0);

const AXIAL_TILT = {
  mercury: 0.001,
  venus: 0.05,
  earth: 0.41,
  mars: 0.44,
  jupiter: 0.05,
  saturn: 0.47,
  uranus: 1.71,
  neptune: 0.49,
};

function loadTexture(loader, source, anisotropy) {
  return new Promise((resolve) => {
    loader.load(
      source,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.anisotropy = anisotropy;
        resolve(texture);
      },
      undefined,
      () => resolve(null),
    );
  });
}

function createSunTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d');

  context.fillStyle = '#ffb347';
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 260; i += 1) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const radius = 12 + Math.random() * 70;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    const warm = Math.random() > 0.45;
    gradient.addColorStop(
      0,
      warm ? 'rgba(255, 226, 150, 0.22)' : 'rgba(255, 138, 42, 0.2)',
    );
    gradient.addColorStop(1, 'rgba(255, 180, 70, 0)');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function createGlowTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, 'rgba(255, 214, 140, 0.7)');
  gradient.addColorStop(0.28, 'rgba(255, 176, 70, 0.32)');
  gradient.addColorStop(0.55, 'rgba(255, 140, 40, 0.1)');
  gradient.addColorStop(1, 'rgba(255, 120, 20, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Section 06 — Interactive Solar System.
 *
 * Lazy: textures and geometry are created the first time the section nears
 * the viewport. It renders through the existing ThreeApp loop by swapping the
 * render target, so there is still exactly one renderer and one rAF loop.
 */
export function initSolar({ app } = {}) {
  const section = document.querySelector('[data-solar]');
  if (!section || !app) return { destroy() {} };

  const reduced = prefersReducedMotion();
  const panel = document.querySelector('[data-solar-panel]');
  // The dock lives at a higher root stacking level than the section. Move the
  // drawer to the body so it can sit above the dock on mobile.
  if (panel) document.body.appendChild(panel);
  const status = section.querySelector('[data-solar-status]');
  const hoverLabel = section.querySelector('[data-solar-hover-label]');
  const pauseButton = section.querySelector('[data-solar-pause]');
  const railButtons = Array.from(
    section.querySelectorAll('[data-solar-select]'),
  );

  const homeScene = app.scene;
  const homeCamera = app.camera;

  let ready = false;
  let started = false;
  let active = false;
  let paused = reduced;
  let selected = null;
  let sectionVisible = false;
  // Chosen once per selection; recomputing it every frame made the camera
  // flip between the two sides of the planet and visibly shake.
  let focusSide = 1;

  let scene = null;
  let camera = null;
  let sun = null;
  let glow = null;
  let starfield = null;
  let bodies = [];
  let hitMeshes = [];
  let orbitLines = [];
  let textures = [];
  let sunTexture = null;
  let glowTexture = null;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const lookTarget = new THREE.Vector3().copy(OVERVIEW_TARGET);
  const desiredPosition = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();

  let preloadObserver = null;
  let viewObserver = null;
  let removeUpdate = null;

  function setStatus(text, visible = true) {
    if (!status) return;
    status.textContent = text;
    status.hidden = !visible;
  }

  function setPanelOpen(open) {
    if (!panel) return;
    panel.classList.toggle('is-open', open);
    panel.setAttribute('aria-hidden', String(!open));
  }

  function populatePanel(body) {
    if (!panel) return;
    const fields = {
      name: body.data.name,
      type: body.data.type,
      diameter: body.data.diameter,
      temperature: body.data.temperature,
      distance: body.data.distance,
      moons: body.data.moons,
      rotation: body.data.rotation,
      orbit: body.data.orbit,
      fact: body.data.fact,
    };
    for (const [key, value] of Object.entries(fields)) {
      const node = panel.querySelector(`[data-field="${key}"]`);
      if (node) node.textContent = value;
    }
  }

  function updateRail() {
    for (const button of railButtons) {
      const key = button.dataset.solarSelect;
      if (selected && key === selected.data.key) {
        button.setAttribute('aria-current', 'true');
      } else {
        button.removeAttribute('aria-current');
      }
    }
  }

  function applyFocusDimming() {
    for (const body of bodies) {
      const isSelected = selected && body.data.key === selected.data.key;
      for (const material of body.materials) {
        const base = material.userData.base;
        if (!base) continue;
        if (selected && !isSelected) {
          material.transparent = true;
          material.opacity = base.opacity * 0.22;
        } else {
          material.transparent = base.transparent;
          material.opacity = base.opacity;
        }
        material.depthWrite = base.depthWrite;
        material.needsUpdate = true;
      }
    }
  }

  function chooseFocusSide(body) {
    const position = body.holder.position;
    const radial = position.clone().normalize();
    const tangent = new THREE.Vector3(-radial.z, 0, radial.x);
    const isPhone = window.innerWidth <= 900;
    const distance = isPhone
      ? Math.max(3.6, body.data.radius * 10)
      : Math.max(2.8, body.data.radius * 9);

    let bestSide = 1;
    let bestAngle = -1;

    for (const side of [1, -1]) {
      const offset = radial
        .clone()
        .multiplyScalar(0.35)
        .addScaledVector(tangent, 0.95 * side)
        .normalize()
        .multiplyScalar(distance);
      const candidate = position
        .clone()
        .add(offset)
        .add(new THREE.Vector3(0, distance * 0.3, 0));
      const viewDirection = position.clone().sub(candidate).normalize();
      const sunDirection = candidate.clone().negate().normalize();
      const angle = Math.acos(
        Math.min(1, Math.max(-1, viewDirection.dot(sunDirection))),
      );
      if (angle > bestAngle) {
        bestAngle = angle;
        bestSide = side;
      }
    }

    focusSide = bestSide;
  }

  function select(key) {
    if (!ready) return;
    const body = bodies.find((entry) => entry.data.key === key);
    if (!body) return;
    chooseFocusSide(body);
    selected = body;
    section.classList.add('is-focused');
    hideHoverLabel();
    populatePanel(body);
    updateRail();
    applyFocusDimming();
    setPanelOpen(true);
  }

  function clearSelection() {
    selected = null;
    section.classList.remove('is-focused');
    updateRail();
    applyFocusDimming();
    setPanelOpen(false);
  }

  function step(direction) {
    if (!ready) return;
    const index = selected
      ? bodies.findIndex((entry) => entry.data.key === selected.data.key)
      : -1;
    const next =
      (index + direction + bodies.length) % bodies.length;
    select(bodies[next].data.key);
  }

  function updatePause() {
    if (!pauseButton) return;
    pauseButton.textContent = paused ? 'Resume' : 'Pause';
    pauseButton.setAttribute('aria-pressed', String(paused));
  }

  function togglePause() {
    paused = !paused;
    updatePause();
  }

  function resizeCamera() {
    if (!camera) return;
    camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    camera.updateProjectionMatrix();
  }

  function activate() {
    if (active || !scene || !camera) return;
    active = true;
    resizeCamera();
    app.setRenderTarget(scene, camera);
  }

  function deactivate() {
    if (!active) return;
    active = false;
    homeCamera.aspect =
      window.innerWidth / Math.max(window.innerHeight, 1);
    homeCamera.updateProjectionMatrix();
    app.setRenderTarget(homeScene, homeCamera);
    section.classList.remove('is-hovering-planet');
    hideHoverLabel();
    if (selected) clearSelection();
  }

  function onPointerDown(event) {
    if (!active || !ready) return;
    if (event.target.closest('button, a, .solar__panel')) return;

    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(hitMeshes, false)[0];
    if (hit) select(hit.object.userData.key);
  }

  function hideHoverLabel() {
    if (!hoverLabel) return;
    hoverLabel.classList.remove('is-visible');
  }

  function showHoverLabel(name, event) {
    if (!hoverLabel) return;
    hoverLabel.textContent = name;
    hoverLabel.classList.add('is-visible');

    const width = hoverLabel.offsetWidth;
    const height = hoverLabel.offsetHeight;
    const x = Math.max(
      12,
      Math.min(event.clientX + 16, window.innerWidth - width - 12),
    );
    const y = Math.max(
      12,
      Math.min(event.clientY + 18, window.innerHeight - height - 12),
    );
    hoverLabel.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  function onPointerMove(event) {
    if (!active || !ready) return;
    if (event.pointerType === 'touch') return;
    if (event.target.closest('button, a, .solar__panel')) {
      section.classList.remove('is-hovering-planet');
      hideHoverLabel();
      return;
    }

    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(hitMeshes, false)[0];

    section.classList.toggle('is-hovering-planet', Boolean(hit));

    if (hit) {
      const body = bodies.find(
        (entry) => entry.data.key === hit.object.userData.key,
      );
      if (body) showHoverLabel(body.data.name, event);
    } else {
      hideHoverLabel();
    }
  }

  function onPointerLeave() {
    section.classList.remove('is-hovering-planet');
    hideHoverLabel();
  }

  function onKeyDown(event) {
    if (!active) return;
    if (event.key === 'Escape') clearSelection();
    if (event.key === 'ArrowRight') step(1);
    if (event.key === 'ArrowLeft') step(-1);
  }

  function buildScene(loaded) {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      400,
    );
    camera.position.copy(
      window.innerWidth <= 900
        ? MOBILE_OVERVIEW_POSITION
        : OVERVIEW_POSITION,
    );
    camera.lookAt(lookTarget);

    scene.add(new THREE.AmbientLight(0x3a4c78, 0.9));

    const sunLight = new THREE.PointLight(0xfff0d0, 320, 0, 2);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    // Camera-side fill so the night hemispheres still show their maps. The
    // point light alone leaves every planet facing the viewer as a silhouette.
    const fill = new THREE.DirectionalLight(0x9db8ff, 1.5);
    fill.position.set(0, 8, 14);
    scene.add(fill);

    // Travels with the camera so a focused planet is never a silhouette.
    const focusLight = new THREE.PointLight(0xa9c4ff, 24, 0, 2);
    camera.add(focusLight);
    scene.add(camera);

    // Sun -----------------------------------------------------------------
    sunTexture = createSunTexture();
    glowTexture = createGlowTexture();
    textures.push(sunTexture, glowTexture);

    sun = new THREE.Mesh(
      new THREE.SphereGeometry(2.0, 64, 64),
      new THREE.MeshBasicMaterial({ map: sunTexture }),
    );
    sun.name = 'sun';
    scene.add(sun);

    glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.scale.setScalar(16);
    scene.add(glow);

    // Star field ----------------------------------------------------------
    starfield = createHeroStarfield({
      isMobile: window.innerWidth <= 900,
    });
    starfield.material.opacity = 0.7;
    starfield.material.size = 0.55;
    scene.add(starfield.points);

    // Planets -------------------------------------------------------------
    const isMobile = window.innerWidth <= 900;

    for (const data of PLANETS) {
      const holder = new THREE.Group();
      holder.name = data.key;

      const geometry = new THREE.SphereGeometry(
        data.radius,
        isMobile ? 32 : 48,
        isMobile ? 32 : 48,
      );

      const mapKey =
        data.key === 'venus'
          ? 'venusSurface'
          : data.key;
      const map = loaded[mapKey] ?? null;
      const bumpMap =
        data.key === 'mercury'
          ? loaded.mercuryBump
          : data.key === 'mars'
            ? loaded.marsBump
            : null;

      const material = new THREE.MeshStandardMaterial({
        color: map ? 0xffffff : data.color,
        map: map ?? null,
        bumpMap: bumpMap ?? null,
        bumpScale: bumpMap ? 0.025 : 0,
        roughness: 0.95,
        metalness: 0,
      });

      material.userData.base = {
        opacity: material.opacity,
        transparent: material.transparent,
        depthWrite: material.depthWrite,
      };

      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.key = data.key;
      mesh.rotation.y = Math.random() * Math.PI * 2;

      const materials = [material];

      const tilt = new THREE.Group();
      tilt.rotation.z = AXIAL_TILT[data.key] ?? 0;
      tilt.add(mesh);
      holder.add(tilt);

      if (data.key === 'venus' && loaded.venusAtmosphere) {
        const shell = new THREE.Mesh(
          new THREE.SphereGeometry(data.radius * 1.03, 32, 32),
          new THREE.MeshBasicMaterial({
            map: loaded.venusAtmosphere,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          }),
        );
        shell.material.userData.base = {
          opacity: shell.material.opacity,
          transparent: shell.material.transparent,
          depthWrite: shell.material.depthWrite,
        };
        materials.push(shell.material);
        mesh.add(shell);
      }

      if (data.key === 'earth' && loaded.earthClouds) {
        const shell = new THREE.Mesh(
          new THREE.SphereGeometry(data.radius * 1.02, 32, 32),
          new THREE.MeshBasicMaterial({
            alphaMap: loaded.earthClouds,
            color: 0xffffff,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          }),
        );
        shell.material.userData.base = {
          opacity: shell.material.opacity,
          transparent: shell.material.transparent,
          depthWrite: shell.material.depthWrite,
        };
        materials.push(shell.material);
        mesh.add(shell);
      }

      if (data.key === 'saturn' && loaded.saturnRing) {
        const inner = data.radius * 1.35;
        const outer = data.radius * 2.25;
        const ringGeometry = new THREE.RingGeometry(inner, outer, 128, 1);

        // RingGeometry's default UVs wrap the texture around a square; remap
        // them radially so a horizontal ring strip reads correctly.
        const positions = ringGeometry.attributes.position;
        const uvs = ringGeometry.attributes.uv;
        for (let i = 0; i < positions.count; i += 1) {
          const x = positions.getX(i);
          const y = positions.getY(i);
          const radius = Math.hypot(x, y);
          uvs.setXY(i, (radius - inner) / (outer - inner), 0.5);
        }
        uvs.needsUpdate = true;

        const ring = new THREE.Mesh(
          ringGeometry,
          new THREE.MeshBasicMaterial({
            map: loaded.saturnRing,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
          }),
        );
        ring.material.userData.base = {
          opacity: ring.material.opacity,
          transparent: ring.material.transparent,
          depthWrite: ring.material.depthWrite,
        };
        materials.push(ring.material);
        ring.rotation.x = -Math.PI / 2;
        tilt.add(ring);
      }

      // Enlarged invisible target for touch.
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(data.radius * 1.8, 12, 12),
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      hit.userData.key = data.key;
      holder.add(hit);
      hitMeshes.push(hit);

      holder.position.set(
        Math.cos(data.angle) * data.orbitRadius,
        0,
        Math.sin(data.angle) * data.orbitRadius,
      );
      scene.add(holder);

      bodies.push({
        data,
        holder,
        mesh,
        materials,
        angle: data.angle,
      });

      // Orbit line
      const points = [];
      const segments = 128;
      for (let i = 0; i < segments; i += 1) {
        const a = (i / segments) * Math.PI * 2;
        points.push(
          new THREE.Vector3(
            Math.cos(a) * data.orbitRadius,
            0,
            Math.sin(a) * data.orbitRadius,
          ),
        );
      }
      const orbitGeometry = new THREE.BufferGeometry().setFromPoints(points);
      const orbit = new THREE.LineLoop(
        orbitGeometry,
        new THREE.LineBasicMaterial({
          color: 0x75bfff,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        }),
      );
      scene.add(orbit);
      orbitLines.push(orbit);
    }

    removeUpdate = app.add(({ delta }) => {
      if (!active || !ready) return;

      const dt = Math.min(delta, 0.05);

      // While a planet is focused the system keeps a slow orbital drift —
      // enough to feel alive without swinging the data view around.
      if (!paused) {
        const speedScale = selected ? 0.15 : 1;
        for (const body of bodies) {
          body.angle += body.data.orbitSpeed * dt * speedScale;
          body.holder.position.set(
            Math.cos(body.angle) * body.data.orbitRadius,
            0,
            Math.sin(body.angle) * body.data.orbitRadius,
          );
        }
      }

      for (const body of bodies) {
        body.mesh.rotation.y += body.data.spinSpeed * dt;
      }

      if (sun) sun.rotation.y += 0.015 * dt;

      if (selected) {
        const position = selected.holder.position;
        const radial = position.clone().normalize();
        const tangent = new THREE.Vector3(-radial.z, 0, radial.x);
        const isPhone = window.innerWidth <= 900;
        const distance = isPhone
          ? Math.max(3.6, selected.data.radius * 10)
          : Math.max(2.8, selected.data.radius * 9);

        const offset = radial
          .clone()
          .multiplyScalar(0.35)
          .addScaledVector(tangent, 0.95 * focusSide)
          .normalize()
          .multiplyScalar(distance);

        desiredPosition
          .copy(position)
          .add(offset)
          .add(new THREE.Vector3(0, distance * 0.3, 0));
        desiredTarget.copy(position);

        // On phones the data panel is a bottom sheet; frame the planet in the
        // upper half so it stays visible above it.
        if (isPhone) {
          desiredTarget.y -= distance * 0.22;
        }
      } else {
        const mobile = window.innerWidth <= 900;
        desiredPosition.copy(
          mobile ? MOBILE_OVERVIEW_POSITION : OVERVIEW_POSITION,
        );
        desiredTarget.copy(OVERVIEW_TARGET);
      }

      const ease = reduced ? 1 : 1 - Math.exp(-3.5 * dt);
      camera.position.lerp(desiredPosition, ease);
      // The target tracks instantly: lerping it too makes a fast-orbiting
      // planet drift off-centre while the camera catches up.
      lookTarget.copy(desiredTarget);
      camera.lookAt(lookTarget);
    });
  }

  function ensureReady() {
    if (started) return;
    started = true;
    setStatus('Initialising system', true);
    section.classList.add('is-loading');

    const loader = new THREE.TextureLoader();
    const maxAnisotropy = Math.min(
      8,
      app.renderer?.capabilities?.getMaxAnisotropy?.() ?? 1,
    );

    const requests = Object.entries(TEXTURE_FILES).map(
      ([key, file]) =>
        loadTexture(loader, url('planets', file), maxAnisotropy).then(
          (texture) => [key, texture],
        ),
    );
    requests.push(
      loadTexture(loader, EARTH_URLS.map, maxAnisotropy).then((texture) => [
        'earth',
        texture,
      ]),
    );
    requests.push(
      loadTexture(loader, EARTH_URLS.clouds, maxAnisotropy).then((texture) => [
        'earthClouds',
        texture,
      ]),
    );

    Promise.all(requests)
      .then((entries) => {
        const loaded = Object.fromEntries(entries);
        for (const texture of Object.values(loaded)) {
          if (texture) textures.push(texture);
        }

        buildScene(loaded);
        ready = true;
        section.classList.remove('is-loading');
        section.classList.add('is-ready');
        setStatus('', false);
        updatePause();

        if (sectionVisible) activate();
      })
      .catch((error) => {
        console.error('[COSMOS] Solar system failed to initialise:', error);
        section.classList.remove('is-loading');
        setStatus('System unavailable', true);
      });
  }

  preloadObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) ensureReady();
    },
    { rootMargin: '120% 0px' },
  );
  preloadObserver.observe(section);

  viewObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      sectionVisible =
        entry.isIntersecting && entry.intersectionRatio >= 0.55;
      if (sectionVisible) {
        ensureReady();
        if (ready) activate();
      } else if (entry.intersectionRatio < 0.3) {
        deactivate();
      }
    },
    { threshold: [0, 0.3, 0.35, 0.55, 0.75, 1] },
  );
  viewObserver.observe(section);

  // UI ---------------------------------------------------------------------
  for (const button of railButtons) {
    button.addEventListener('click', () => {
      select(button.dataset.solarSelect);
    });
  }

  const onPause = () => togglePause();
  const onOverview = () => clearSelection();
  const onClose = () => clearSelection();
  const onPrev = () => step(-1);
  const onNext = () => step(1);

  pauseButton?.addEventListener('click', onPause);
  section.querySelector('[data-solar-overview]')?.addEventListener('click', onOverview);
  panel?.querySelector('[data-solar-close]')?.addEventListener('click', onClose);
  panel?.querySelector('[data-solar-prev]')?.addEventListener('click', onPrev);
  panel?.querySelector('[data-solar-next]')?.addEventListener('click', onNext);

  section.addEventListener('pointerdown', onPointerDown);
  section.addEventListener('pointermove', onPointerMove);
  section.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', resizeCamera);

  updatePause();

  // Warm the section up shortly after the loader clears, so arriving via the
  // dock CTA does not wait on 3.7 MB of maps.
  let warmupHandle = 0;
  function warmUp() {
    if ('requestIdleCallback' in window) {
      warmupHandle = window.requestIdleCallback(ensureReady, {
        timeout: 4000,
      });
    } else {
      warmupHandle = window.setTimeout(ensureReady, 2500);
    }
  }
  if (document.documentElement.dataset.cosmosLoaded === 'true') {
    warmUp();
  } else {
    window.addEventListener('cosmos:loaded', warmUp, { once: true });
  }

  return {
    destroy() {
      if ('cancelIdleCallback' in window) {
        window.cancelIdleCallback(warmupHandle);
      }
      window.clearTimeout(warmupHandle);
      window.removeEventListener('cosmos:loaded', warmUp);
      preloadObserver?.disconnect();
      viewObserver?.disconnect();
      removeUpdate?.();
      if (active) app.setRenderTarget(homeScene, homeCamera);
      section.removeEventListener('pointerdown', onPointerDown);
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', resizeCamera);
      pauseButton?.removeEventListener('click', onPause);
      section.querySelector('[data-solar-overview]')?.removeEventListener('click', onOverview);
      panel?.querySelector('[data-solar-close]')?.removeEventListener('click', onClose);
      panel?.querySelector('[data-solar-prev]')?.removeEventListener('click', onPrev);
      panel?.querySelector('[data-solar-next]')?.removeEventListener('click', onNext);
      for (const texture of textures) texture?.dispose?.();
      starfield?.dispose();
      scene?.traverse((object) => {
        object.geometry?.dispose?.();
        const material = object.material;
        if (!material) return;
        const list = Array.isArray(material) ? material : [material];
        for (const entry of list) entry.dispose?.();
      });
    },
  };
}
