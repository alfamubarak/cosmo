import * as THREE from 'three';

const DESKTOP_COUNT = 2200;
const MOBILE_COUNT = 900;
const SHELL_MIN = 45;
const SHELL_MAX = 170;

function createStarSprite() {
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
  gradient.addColorStop(0.35, 'rgba(244, 246, 250, 0.55)');
  gradient.addColorStop(1, 'rgba(244, 246, 250, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Three star layers at different distances and rotation speeds for depth
 * parallax behind the hero and Departure chapters.
 */
export function createParallaxStars({ isMobile = false } = {}) {
  const sprite = createStarSprite();
  const group = new THREE.Group();
  group.name = 'hero-star-layers';

  const definitions = isMobile
    ? [
        { count: 520, min: 110, max: 230, size: 0.72, speed: 0.0014 },
        { count: 360, min: 50, max: 110, size: 0.58, speed: 0.003 },
        { count: 80, min: 22, max: 46, size: 0.5, speed: 0.006 },
      ]
    : [
        { count: 1400, min: 110, max: 230, size: 0.7, speed: 0.0012 },
        { count: 900, min: 50, max: 110, size: 0.55, speed: 0.0028 },
        { count: 160, min: 24, max: 46, size: 0.5, speed: 0.006 },
      ];

  const layers = definitions.map((definition) => {
    const positions = new Float32Array(definition.count * 3);
    for (let i = 0; i < definition.count; i += 1) {
      const radius = THREE.MathUtils.randFloat(definition.min, definition.max);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(THREE.MathUtils.randFloatSpread(2));
      const sinPhi = Math.sin(phi);
      positions[i * 3] = radius * sinPhi * Math.cos(theta);
      positions[i * 3 + 1] = radius * sinPhi * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0xf4f6fa,
      map: sprite,
      size: definition.size,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      alphaTest: 0.01,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    points.rotation.y = Math.random() * Math.PI * 2;
    points.frustumCulled = false;
    group.add(points);

    return {
      points,
      material,
      geometry,
      speed: definition.speed,
    };
  });

  const materials = layers.map((layer) => layer.material);

  return {
    group,
    layers,
    materials,
    setOpacity(value) {
      for (const material of materials) material.opacity = value;
    },
    dispose() {
      for (const layer of layers) {
        layer.geometry.dispose();
        layer.material.dispose();
      }
      sprite.dispose();
    },
  };
}

export function createHeroStarfield({ isMobile = false } = {}) {
  const count = isMobile ? MOBILE_COUNT : DESKTOP_COUNT;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const radius = THREE.MathUtils.randFloat(SHELL_MIN, SHELL_MAX);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(THREE.MathUtils.randFloatSpread(2));
    const sinPhi = Math.sin(phi);

    positions[i * 3] = radius * sinPhi * Math.cos(theta);
    positions[i * 3 + 1] = radius * sinPhi * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const sprite = createStarSprite();
  const material = new THREE.PointsMaterial({
    color: 0xf4f6fa,
    map: sprite,
    size: 1.55,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    alphaTest: 0.01,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'hero-starfield';
  points.frustumCulled = false;

  return {
    points,
    material,
    dispose() {
      geometry.dispose();
      material.dispose();
      sprite.dispose();
    },
  };
}
