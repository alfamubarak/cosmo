import * as THREE from 'three';

const RADIUS = 2.5;
// Raking light from the upper left: terminator crosses the visible face and
// the lower-right falls into night, where the city lights sit.
const SUN_DIRECTION = new THREE.Vector3(-0.9, 0.32, 0.05).normalize();

const commonVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const earthFragment = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform vec3 uSunDirection;
  uniform float uNightIntensity;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 normal = normalize(vWorldNormal);
    float sun = dot(normal, normalize(uSunDirection));

    vec3 dayColor = texture2D(uDayMap, vUv).rgb;
    vec3 nightColor = texture2D(uNightMap, vUv).rgb;

    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float rim = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);

    vec3 lit = dayColor * (0.05 + 1.05 * max(sun, 0.0));
    lit += dayColor * rim * 0.28;

    vec3 lights = nightColor * vec3(1.0, 0.82, 0.56) * uNightIntensity;

    float dayAmount = smoothstep(-0.06, 0.24, sun);
    // Reverse ramp written correctly: reversed smoothstep edges are undefined.
    float nightAmount = 1.0 - smoothstep(-0.12, 0.16, sun);

    vec3 color = lit * dayAmount + lights * nightAmount + dayColor * 0.012;

    gl_FragColor = vec4(color, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const cloudFragment = /* glsl */ `
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDirection;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    float rawCloud = texture2D(uCloudMap, vUv).r;
    float cloud = pow(rawCloud, 0.8) * 1.15;

    vec3 normal = normalize(vWorldNormal);
    float sun = dot(normal, normalize(uSunDirection));
    float light = 0.05 + 1.1 * max(sun, 0.0);

    gl_FragColor = vec4(vec3(1.0) * light, cloud * uOpacity);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Soft atmospheric halo on a camera-facing sprite. A shell mesh produced a
 * hard-edged grey tube; a radial gradient behind the globe fades out cleanly
 * and is occluded by the Earth itself.
 */
function createAtmosphereTexture() {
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

  // Earth's silhouette sits at ~0.71 of the sprite radius.
  gradient.addColorStop(0.0, 'rgba(30, 90, 220, 0)');
  gradient.addColorStop(0.6, 'rgba(40, 110, 255, 0)');
  gradient.addColorStop(0.705, 'rgba(126, 184, 255, 0.55)');
  gradient.addColorStop(0.76, 'rgba(72, 142, 255, 0.3)');
  gradient.addColorStop(0.88, 'rgba(40, 90, 220, 0.07)');
  gradient.addColorStop(1.0, 'rgba(30, 60, 180, 0)');

  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createEarth({ textures, isMobile = false }) {
  const segments = isMobile ? 64 : 96;
  const group = new THREE.Group();
  group.name = 'earth-group';

  const earthGeometry = new THREE.SphereGeometry(
    RADIUS,
    segments,
    segments,
  );
  const earthMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uDayMap: { value: textures.day },
      uNightMap: { value: textures.night },
      uSunDirection: { value: SUN_DIRECTION.clone() },
      uNightIntensity: { value: 2.6 },
    },
    vertexShader: commonVertex,
    fragmentShader: earthFragment,
  });
  const earthMesh = new THREE.Mesh(earthGeometry, earthMaterial);
  earthMesh.name = 'earth';
  group.add(earthMesh);

  const cloudGeometry = new THREE.SphereGeometry(
    RADIUS * 1.012,
    segments,
    segments,
  );
  const cloudUniforms = {
    uCloudMap: { value: textures.clouds },
    uSunDirection: { value: SUN_DIRECTION.clone() },
    uOpacity: { value: 0 },
  };
  const cloudMaterial = new THREE.ShaderMaterial({
    uniforms: cloudUniforms,
    vertexShader: commonVertex,
    fragmentShader: cloudFragment,
    transparent: true,
    depthWrite: false,
  });
  const cloudMesh = new THREE.Mesh(cloudGeometry, cloudMaterial);
  cloudMesh.name = 'earth-clouds';
  group.add(cloudMesh);

  const atmosphereTexture = createAtmosphereTexture();
  const atmosphereMaterial = new THREE.SpriteMaterial({
    map: atmosphereTexture,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const atmosphere = new THREE.Sprite(atmosphereMaterial);
  atmosphere.name = 'earth-atmosphere';
  atmosphere.scale.setScalar(RADIUS * 2 * 1.4);
  group.add(atmosphere);

  // Static axial tilt; the spin happens on the meshes, not the group.
  group.rotation.z = -0.16;
  group.rotation.x = 0.04;
  earthMesh.rotation.y = 1.25;
  cloudMesh.rotation.y = 1.25;

  return {
    group,
    radius: RADIUS,
    earth: earthMesh,
    clouds: cloudMesh,
    atmosphere,
    atmosphereMaterial,
    cloudOpacity: cloudUniforms.uOpacity,
    sunDirection: SUN_DIRECTION,
    dispose() {
      earthGeometry.dispose();
      cloudGeometry.dispose();
      earthMaterial.dispose();
      cloudMaterial.dispose();
      atmosphereMaterial.dispose();
      atmosphereTexture.dispose();
      textures.day.dispose();
      textures.night.dispose();
      textures.clouds.dispose();
    },
  };
}
