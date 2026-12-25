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
    color: 0x9aa8bf,
    roughness: 0.9,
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
      scale: THREE.MathUtils.randFloat(0.018, 0.07),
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
    size: 0.14,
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
  const fill = new THREE.DirectionalLight(0xcfdcff, 2.1);
  fill.position.set(-6, 5, 10);
  const ambient = new THREE.AmbientLight(0x3d4f78, 0.9);
  group.add(fill, ambient);

  let index = 0;

  return {
    group,
    setOpacity(value) {
      material.opacity = value * 0.95;
      dustMaterial.opacity = value * 0.75;
      mesh.visible = value > 0.001;
      dust.visible = value > 0.001;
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
      dust.rotation.z += 0.004 * dt;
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
