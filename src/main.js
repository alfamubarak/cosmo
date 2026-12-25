import './styles/tokens.css';
import './styles/base.css';

import * as THREE from 'three';
import { ThreeApp } from './core/three-app.js';
import { initSmoothScroll } from './core/motion.js';
import { initLoadingScreen } from './sections/loading/loading-screen.js';
import { initNavigation } from './sections/navigation/navigation.js';
import { initJourneyMap } from './sections/journey-map/journey-map.js';
import { initUniverse } from './sections/universe/universe.js';
import { initCosmic } from './sections/cosmic/cosmic.js';
import { initSolar } from './sections/solar/solar.js';
import { loadEarthAssets } from './sections/hero/assets.js';
import { createHero } from './sections/hero/hero.js';

const canvas = document.querySelector('[data-cosmos-canvas]');

document.documentElement.classList.replace('no-js', 'js');

const scroll = initSmoothScroll();
scroll.lenis?.stop();

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 600);
camera.position.set(0, 0, 7);

let app = null;
try {
  app = new ThreeApp({ canvas, camera });
} catch (error) {
  document.documentElement.classList.add('no-webgl');
  console.error('[COSMOS] WebGL is unavailable:', error);
}

let hero = null;
let heroReady = Promise.resolve(null);

if (app) {
  heroReady = loadEarthAssets(app.renderer)
    .then((textures) => {
      hero = createHero({ app, textures });
      return hero;
    })
    .catch((error) => {
      document.documentElement.classList.add('no-webgl');
      console.error('[COSMOS] Earth textures failed to load:', error);
      return null;
    });
}

// Initialised before the loader so it is listening for `cosmos:loaded`.
const navigation = initNavigation();
const journeyMap = initJourneyMap({ scroll });
const universe = initUniverse({ getHero: () => hero });
const cosmic = initCosmic();
const solar = app ? initSolar({ app }) : { destroy() {} };

const loadingScreen = initLoadingScreen({
  tasks: [heroReady],
  onComplete() {
    scroll.lenis?.start();
  },
});

if (app) {
  app.start();
}

// Vite HMR: release GPU resources, tickers and listeners between reloads.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    loadingScreen.destroy();
    navigation.destroy();
    journeyMap.destroy();
    universe.destroy();
    cosmic.destroy();
    solar.destroy();
    hero?.dispose();
    app?.dispose();
    scroll.destroy();
  });
}
