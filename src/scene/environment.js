import * as THREE from 'three';

function createDustSprite() {
  const size = 32;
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
  gradient.addColorStop(0, 'rgba(220, 230, 255, 0.9)');
  gradient.addColorStop(1, 'rgba(220, 230, 255, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Stage 1 environment — near-Earth debris (slowly tumbling fragments) plus a
 * light dust layer that the camera travels through on the way out.
 * Everything floats in a corridor the hero camera passes through.
 */
export function createDebrisField({ isMobile = false } = {}) {
  const count = isMobile ? 16 : 34;
  const dustCount = isMobile ? 70 : 150;

  const geometry = new THREE.IcosahedronGeometry(1, 0);
  const material = new THREE.MeshStandardMaterial({
    color: 0x6f7c92,
    roughness: 0.92,
    metalness: 0.05,
    flatShading: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = 'near-earth-debris';

  const dummy = new THREE.Object3D();
  const rocks = [];

  for (let i = 0; i < count; i += 1) {
    // The camera pulls back from z≈7 to z≈17 looking toward the origin, so
    // fragments live in z 3.5–10.5 — ahead of the camera for the whole flight
    // and never closer than ~1.5 units.
    const z = THREE.MathUtils.randFloat(3.5, 10.5);
    const depth = 16 - z;
    const spreadX = 0.8 + depth * 0.34;
    const spreadY = 0.5 + depth * 0.21;
    rocks.push({
      x: THREE.MathUtils.randFloatSpread(spreadX * 2),
      y: 0.4 + THREE.MathUtils.randFloatSpread(spreadY * 2),
      z,
      scale: THREE.MathUtils.randFloat(0.012, 0.05),
      rotation: new THREE.Euler(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
      ),
      spinX: THREE.MathUtils.randFloat(-0.18, 0.18),
      spinY: THREE.MathUtils.randFloat(-0.22, 0.22),
      driftX: THREE.MathUtils.randFloat(-0.03, 0.03),
    });
  }

  function applyInstance(rock) {
    dummy.position.set(rock.x, rock.y, rock.z);
    dummy.rotation.copy(rock.rotation);
    dummy.scale.setScalar(rock.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(rocks.indexOf(rock), dummy.matrix);
  }
  rocks.forEach(applyInstance);
  mesh.instanceMatrix.needsUpdate = true;

  // Fine dust through the same corridor.
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    const z = THREE.MathUtils.randFloat(3, 11);
    const depth = 16 - z;
    dustPositions[i * 3] = THREE.MathUtils.randFloatSpread(
      2 * (0.8 + depth * 0.3),
    );
    dustPositions[i * 3 + 1] =
      0.4 + THREE.MathUtils.randFloatSpread(2 * (0.5 + depth * 0.2));
    dustPositions[i * 3 + 2] = z;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(dustPositions, 3),
  );
  const dustSprite = createDustSprite();
  const dustMaterial = new THREE.PointsMaterial({
    color: 0xbfd0f5,
    map: dustSprite,
    size: 0.09,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  dust.name = 'near-earth-dust';
  dust.frustumCulled = false;

  const group = new THREE.Group();
  group.name = 'debris-field';
  group.add(mesh, dust);

  // The hero scene's Earth is a custom unlit shader, so the debris brings its
  // own fill light rather than relying on scene-wide lights.
  const fill = new THREE.DirectionalLight(0xcfdcff, 1.5);
  fill.position.set(-6, 5, 10);
  const ambient = new THREE.AmbientLight(0x3d4f78, 0.9);
  group.add(fill, ambient);

  let index = 0;

  return {
    group,
    setOpacity(value) {
      material.opacity = value * 0.95;
      // A faint dust floor keeps the flight alive even at rest in the hero.
      dustMaterial.opacity = value * 0.75 + 0.16;
      mesh.visible = value > 0.001;
      dust.visible = true;
    },
    update(delta) {
      const dt = Math.min(delta, 0.05);
      index = 0;
      for (const rock of rocks) {
        rock.rotation.x += rock.spinX * dt;
        rock.rotation.y += rock.spinY * dt;
        rock.x += rock.driftX * dt;
        dummy.position.set(rock.x, rock.y, rock.z);
        dummy.rotation.copy(rock.rotation);
        dummy.scale.setScalar(rock.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
        index += 1;
      }
      mesh.instanceMatrix.needsUpdate = true;
      dust.rotation.z += 0.014 * dt;
      dust.rotation.y += 0.006 * dt;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      dustGeometry.dispose();
      dustMaterial.dispose();
      dustSprite.dispose();
    },
  };
}

function createHazeTexture(inner, outer) {
  const size = 256;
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
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.55, outer);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const NEBULA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NEBULA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorDeep;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < OCTAVES; i++) {
      value += amplitude * noise(p);
      p = rot * p * 2.03;
      amplitude *= 0.5;
    }
    return value;
  }

  void main() {
    float t = uTime * 0.018;
    vec2 p = vec2(vUv.x * 3.2, vUv.y * 2.0);

    float n1 = fbm(p + vec2(t, -t * 0.55));
    float n2 = fbm(p * 1.7 + vec2(-t * 0.8, t * 0.35) + n1 * 1.1);
    float clouds = smoothstep(0.42, 1.02, n1 * 0.62 + n2 * 0.62);

    vec3 color = mix(uColorDeep, uColorA, smoothstep(0.15, 0.8, n2));
    color = mix(color, uColorB, smoothstep(0.4, 0.95, n1) * 0.65);

    // Stronger across the upper frame so the nebula reads behind the Earth
    // rim; the copy side is protected by each section's scrim.
    float bias = 0.34 + 0.66 * smoothstep(0.08, 0.88, vUv.x * 0.38 + vUv.y * 0.74);

    gl_FragColor = vec4(color * clouds * bias * uIntensity, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Always-on animated nebula: a camera-facing plane far behind the scene whose
 * fractal clouds drift and evolve with time. This is the layer that makes the
 * backdrop feel alive even when the visitor is not scrolling.
 */
const HERO_PALETTE = {
  deep: [0.07, 0.05, 0.2],
  a: [0.42, 0.26, 0.9],
  b: [0.12, 0.38, 0.82],
  intensity: 1.4,
};

export function createNebulaBackdrop({ isMobile = false, palette } = {}) {
  const initial = { ...HERO_PALETTE, ...(palette ?? {}) };
  let baseIntensity = (isMobile ? 0.85 : 1) * initial.intensity;
  let opacity = 1;

  const geometry = new THREE.PlaneGeometry(240, 140);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: Math.random() * 40 },
      uIntensity: { value: baseIntensity },
      uColorDeep: { value: new THREE.Color(...initial.deep) },
      uColorA: { value: new THREE.Color(...initial.a) },
      uColorB: { value: new THREE.Color(...initial.b) },
    },
    defines: { OCTAVES: isMobile ? 2 : 4 },
    vertexShader: NEBULA_VERTEX,
    fragmentShader: NEBULA_FRAGMENT,
    transparent: true,
    // Depth-tested so the Earth (which writes depth) occludes the clouds.
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'nebula-backdrop';
  mesh.position.set(0, 0, -120);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;

  return {
    mesh,
    material,
    update(elapsed) {
      material.uniforms.uTime.value = elapsed;
    },
    setOpacity(value) {
      opacity = value;
      material.uniforms.uIntensity.value = baseIntensity * opacity;
    },
    /** Blend to a new palette: { deep:[r,g,b], a:[r,g,b], b:[r,g,b], intensity }. */
    setPalette(next) {
      const p = { ...HERO_PALETTE, ...next };
      material.uniforms.uColorDeep.value.setRGB(...p.deep);
      material.uniforms.uColorA.value.setRGB(...p.a);
      material.uniforms.uColorB.value.setRGB(...p.b);
      baseIntensity = (isMobile ? 0.85 : 1) * p.intensity;
      material.uniforms.uIntensity.value = baseIntensity * opacity;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Soft nebula washes that sit far behind the Departure chapter and fade up
 * as the Earth recedes.
 */
export function createNebulaHaze() {
  const violetTexture = createHazeTexture(
    'rgba(138, 106, 232, 0.55)',
    'rgba(110, 78, 200, 0.2)',
  );
  const blueTexture = createHazeTexture(
    'rgba(72, 132, 232, 0.5)',
    'rgba(50, 92, 190, 0.18)',
  );

  const makeSprite = (texture, scale, position) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sprite.scale.set(scale[0], scale[1], 1);
    sprite.position.set(position[0], position[1], position[2]);
    return sprite;
  };

  const violet = makeSprite(violetTexture, [130, 88], [-18, 10, -55]);
  const blue = makeSprite(blueTexture, [100, 70], [22, -12, -48]);

  const group = new THREE.Group();
  group.name = 'departure-haze';
  group.add(violet, blue);

  return {
    group,
    setOpacity(value) {
      violet.material.opacity = value * 0.6;
      blue.material.opacity = value * 0.5;
    },
    dispose() {
      violetTexture.dispose();
      blueTexture.dispose();
      violet.material.dispose();
      blue.material.dispose();
    },
  };
}
