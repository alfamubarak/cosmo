import * as THREE from 'three';
import { createParallaxStars } from '../hero/starfield.js';
import { createNebulaBackdrop } from '../../scene/environment.js';

/** Per-stop colour fields blended as the journey moves between regions. */
const PALETTES = [
  // Nebulae — warm amber and violet, echoing the Pillars of Creation.
  {
    deep: [0.09, 0.05, 0.1],
    a: [0.85, 0.42, 0.16],
    b: [0.48, 0.22, 0.8],
    intensity: 1.3,
  },
  // Galaxies — cool blue-white.
  {
    deep: [0.03, 0.05, 0.12],
    a: [0.22, 0.42, 0.85],
    b: [0.55, 0.66, 0.95],
    intensity: 0.95,
  },
  // Deep Space — near-black, restrained cool light.
  {
    deep: [0.015, 0.02, 0.06],
    a: [0.1, 0.16, 0.38],
    b: [0.2, 0.26, 0.5],
    intensity: 0.55,
  },
];

function createSoftSprite() {
  const size = 64;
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
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildPoints({
  sprite,
  count,
  size,
  baseOpacity,
  place,
  colors,
  rotationSpeed,
}) {
  const positions = new Float32Array(count * 3);
  const colorArray = new Float32Array(count * 3);
  const color = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const position = place(i);
    positions[i * 3] = position[0];
    positions[i * 3 + 1] = position[1];
    positions[i * 3 + 2] = position[2];

    const palette = colors[i % colors.length];
    color.setRGB(palette[0], palette[1], palette[2]);
    colorArray[i * 3] = color.r;
    colorArray[i * 3 + 1] = color.g;
    colorArray[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));

  const material = new THREE.PointsMaterial({
    map: sprite,
    size,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    vertexColors: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;

  return {
    points,
    material,
    geometry,
    baseOpacity,
    rotationSpeed,
  };
}

/**
 * Section 05 — Cosmic Journey environment.
 *
 * A dedicated Three.js scene rendered through the shared ThreeApp via render
 * target switching. One backdrop plane blends between three colour fields and
 * three stop-specific particle systems crossfade with scroll progress, while
 * ambient drift and rotation keep it alive at rest.
 */
export function createCosmicEnvironment({ isMobile = false } = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / Math.max(window.innerHeight, 1),
    0.1,
    400,
  );
  camera.position.set(0, 0, 14);

  const backdrop = createNebulaBackdrop({ isMobile });
  scene.add(backdrop.mesh);

  const stars = createParallaxStars({ isMobile });
  stars.setOpacity(0.72);
  scene.add(stars.group);

  const sprite = createSoftSprite();
  const random = (min, max) => min + Math.random() * (max - min);

  // 01 Nebulae — large soft amber/violet gas puffs.
  const nebulae = buildPoints({
    sprite,
    count: isMobile ? 22 : 46,
    size: 9,
    baseOpacity: 0.16,
    colors: [
      [0.9, 0.48, 0.18],
      [0.62, 0.3, 0.86],
      [0.78, 0.36, 0.56],
      [0.45, 0.3, 0.9],
    ],
    place: () => [random(-26, 26), random(-14, 14), random(-18, 2)],
    rotationSpeed: 0.012,
  });

  // 02 Galaxies — clustered distant galaxy specks.
  const clusters = [
    [-11, 4, -6],
    [10, -3, -10],
    [2, 8, -14],
  ];
  const galaxies = buildPoints({
    sprite,
    count: isMobile ? 110 : 260,
    size: 0.36,
    baseOpacity: 0.92,
    colors: [
      [0.72, 0.82, 1.0],
      [0.5, 0.66, 1.0],
      [1.0, 0.86, 0.68],
      [0.86, 0.9, 1.0],
    ],
    place: (index) => {
      if (index % 4 === 0) {
        return [random(-32, 32), random(-18, 18), random(-24, 0)];
      }
      const center = clusters[index % clusters.length];
      return [
        center[0] + random(-5, 5),
        center[1] + random(-4, 4),
        center[2] + random(-4, 4),
      ];
    },
    rotationSpeed: -0.008,
  });

  // 03 Deep Space — sparse, dim, tiny specks across a wide volume.
  const deepSpace = buildPoints({
    sprite,
    count: isMobile ? 75 : 170,
    size: 0.45,
    baseOpacity: 0.75,
    colors: [
      [0.62, 0.72, 0.95],
      [0.45, 0.54, 0.82],
      [0.85, 0.78, 0.7],
    ],
    place: () => [random(-42, 42), random(-22, 22), random(-28, 0)],
    rotationSpeed: 0.006,
  });

  const stops = [nebulae, galaxies, deepSpace];
  for (const stop of stops) scene.add(stop.points);

  let palette = {
    deep: [...PALETTES[0].deep],
    a: [...PALETTES[0].a],
    b: [...PALETTES[0].b],
    intensity: PALETTES[0].intensity,
  };

  function blendPalette(weights) {
    const total = weights.reduce((sum, value) => sum + value, 0);
    if (total <= 0.0001) return;

    const out = { deep: [0, 0, 0], a: [0, 0, 0], b: [0, 0, 0], intensity: 0 };
    for (let i = 0; i < PALETTES.length; i += 1) {
      const w = (weights[i] ?? 0) / total;
      if (w <= 0) continue;
      const source = PALETTES[i];
      for (let c = 0; c < 3; c += 1) {
        out.deep[c] += source.deep[c] * w;
        out.a[c] += source.a[c] * w;
        out.b[c] += source.b[c] * w;
      }
      out.intensity += source.intensity * w;
    }
    palette = out;
  }

  return {
    scene,
    camera,
    resize() {
      camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      camera.updateProjectionMatrix();
    },
    update({ elapsed, delta, visibility = [1, 0, 0] }) {
      const dt = Math.min(delta, 0.05);

      backdrop.update(elapsed);
      // Nudge the scroll visibility into a blend used only if something is
      // visible; otherwise keep the last palette.
      if (visibility.some((value) => value > 0.001)) {
        blendPalette(visibility);
      }
      backdrop.setPalette(palette);
      backdrop.setOpacity(1);

      for (const layer of stars.layers) {
        layer.points.rotation.y += layer.speed * dt * 1.4;
      }

      for (let i = 0; i < stops.length; i += 1) {
        const stop = stops[i];
        const visible = visibility[i] ?? 0;
        stop.points.visible = visible > 0.003;
        stop.material.opacity = visible * stop.baseOpacity;
        stop.points.rotation.y += stop.rotationSpeed * dt;
        stop.points.rotation.z += stop.rotationSpeed * dt * 0.35;
      }

      camera.position.x = Math.sin(elapsed * 0.09) * 0.45;
      camera.position.y = Math.sin(elapsed * 0.07 + 1.2) * 0.25;
      camera.position.z = 14 + Math.sin(elapsed * 0.05) * 0.4;
      camera.lookAt(0, 0, 0);
    },
    dispose() {
      backdrop.dispose();
      stars.dispose();
      for (const stop of stops) {
        stop.geometry.dispose();
        stop.material.dispose();
      }
      sprite.dispose();
      scene.clear();
    },
  };
}
