import * as THREE from 'three';

const INNER_RADIUS = 6.45;
const OUTER_RADIUS = 7.15;

/**
 * Asteroid belt between Mars (6.0) and Jupiter (7.6): instanced low-poly
 * fragments tumbling slowly in orbit, plus a fine dust ring for depth.
 */
export function createAsteroidBelt({ isMobile = false } = {}) {
  const count = isMobile ? 170 : 520;
  const group = new THREE.Group();
  group.name = 'asteroid-belt';

  const geometry = new THREE.IcosahedronGeometry(1, 0);
  const material = new THREE.MeshStandardMaterial({
    color: 0x8f8474,
    roughness: 0.95,
    metalness: 0.04,
    flatShading: true,
  });

  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = 'asteroid-instances';
  mesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const rocks = [];

  for (let i = 0; i < count; i += 1) {
    const radius = INNER_RADIUS + Math.random() * (OUTER_RADIUS - INNER_RADIUS);
    const angle = Math.random() * Math.PI * 2;
    rocks.push({
      radius,
      angle,
      y: (Math.random() - 0.5) * 0.5,
      scale: 0.005 + Math.pow(Math.random(), 2.2) * 0.03,
      // Inner fragments orbit slightly faster.
      speed: 0.155 * Math.pow(6.8 / radius, 1.5),
      rotation: new THREE.Euler(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
      ),
      spinX: (Math.random() - 0.5) * 0.7,
      spinY: (Math.random() - 0.5) * 0.9,
    });
  }

  function writeInstance(index, rock) {
    dummy.position.set(
      Math.cos(rock.angle) * rock.radius,
      rock.y,
      Math.sin(rock.angle) * rock.radius,
    );
    dummy.rotation.copy(rock.rotation);
    dummy.scale.setScalar(rock.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  }

  rocks.forEach((rock, index) => writeInstance(index, rock));
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);

  // Fine dust ring for depth between the larger fragments.
  const dustCount = isMobile ? 150 : 420;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    const radius =
      INNER_RADIUS - 0.06 + Math.random() * (OUTER_RADIUS - INNER_RADIUS + 0.12);
    const angle = Math.random() * Math.PI * 2;
    dustPositions[i * 3] = Math.cos(angle) * radius;
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 0.28;
    dustPositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(dustPositions, 3),
  );
  const dustMaterial = new THREE.PointsMaterial({
    color: 0xb7ad9d,
    size: 0.045,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  dust.name = 'asteroid-dust';
  dust.frustumCulled = false;
  group.add(dust);

  return {
    group,
    update(delta, speedScale) {
      if (speedScale <= 0) return;
      const dt = Math.min(delta, 0.05);
      for (let i = 0; i < rocks.length; i += 1) {
        const rock = rocks[i];
        rock.angle += rock.speed * dt * speedScale;
        rock.rotation.x += rock.spinX * dt * speedScale;
        rock.rotation.y += rock.spinY * dt * speedScale;
        writeInstance(i, rock);
      }
      mesh.instanceMatrix.needsUpdate = true;
      dust.rotation.y += 0.02 * dt * speedScale;
    },
    setDimmed(dimmed) {
      material.transparent = dimmed;
      material.opacity = dimmed ? 0.25 : 1;
      material.needsUpdate = true;
      dustMaterial.opacity = dimmed ? 0.14 : 0.45;
    },
  };
}
