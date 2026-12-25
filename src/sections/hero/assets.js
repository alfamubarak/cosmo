import * as THREE from 'three';

const DESKTOP = {
  day: new URL('../../assets/textures/earth/earth-day.jpg', import.meta.url)
    .href,
  night: new URL(
    '../../assets/textures/earth/earth-night.jpg',
    import.meta.url,
  ).href,
  clouds: new URL(
    '../../assets/textures/earth/earth-clouds.jpg',
    import.meta.url,
  ).href,
};

const MOBILE = {
  day: new URL(
    '../../assets/textures/earth/earth-day-mobile.jpg',
    import.meta.url,
  ).href,
  night: new URL(
    '../../assets/textures/earth/earth-night-mobile.jpg',
    import.meta.url,
  ).href,
  clouds: new URL(
    '../../assets/textures/earth/earth-clouds-mobile.jpg',
    import.meta.url,
  ).href,
};

function loadTexture(loader, url, renderer) {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.anisotropy = Math.min(
          8,
          renderer?.capabilities?.getMaxAnisotropy?.() ?? 1,
        );
        resolve(texture);
      },
      undefined,
      reject,
    );
  });
}

/**
 * Loads the three equirectangular Earth maps.
 * Rejects if any map fails — the hero is not shown half-dressed.
 */
export function loadEarthAssets(renderer) {
  const loader = new THREE.TextureLoader();
  const mobile = window.matchMedia('(max-width: 900px)').matches;
  const urls = mobile ? MOBILE : DESKTOP;

  return Promise.all([
    loadTexture(loader, urls.day, renderer),
    loadTexture(loader, urls.night, renderer),
    loadTexture(loader, urls.clouds, renderer),
  ]).then(([day, night, clouds]) => ({
    day,
    night,
    clouds,
  }));
}
