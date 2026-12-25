import * as THREE from 'three';

const MAX_PIXEL_RATIO = 2;

/**
 * Minimal Three.js runtime shared by every COSMOS scene.
 *
 * Responsibilities:
 *  - renderer / camera setup
 *  - a single requestAnimationFrame loop
 *  - resize handling via ResizeObserver
 *  - pausing when the tab is hidden
 *  - deterministic GPU cleanup
 *
 * Scenes register an update callback with add() and never start their own
 * render loop.
 */
export class ThreeApp {
  constructor({ canvas, scene, camera, onResize } = {}) {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new TypeError('ThreeApp: a <canvas> element is required.');
    }

    this.canvas = canvas;
    this.scene = scene ?? new THREE.Scene();
    this.camera =
      camera ?? new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
    this.onResize = onResize;

    this.clock = new THREE.Clock();
    this.updaters = new Set();
    this.running = false;
    this.shouldRun = false;
    this.frameId = 0;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x03050b, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);

    this.handleVisibility = () => {
      if (document.hidden) {
        this.stop();
      } else if (this.shouldRun) {
        this.start();
      }
    };
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.resize();
  }

  /** Register a per-frame callback. Returns an unsubscribe function. */
  add(callback) {
    this.updaters.add(callback);
    return () => this.updaters.delete(callback);
  }

  /**
   * Render a different scene/camera without starting a second loop.
   * Sections swap in when they enter the viewport and restore on exit.
   */
  setRenderTarget(scene, camera) {
    if (scene) this.scene = scene;
    if (camera) {
      this.camera = camera;
      if (this.camera.isPerspectiveCamera) {
        this.camera.aspect =
          window.innerWidth / Math.max(window.innerHeight, 1);
        this.camera.updateProjectionMatrix();
      }
    }
  }

  start() {
    this.shouldRun = true;
    if (this.running) return;
    this.running = true;
    this.clock.start();
    this.frameId = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.frameId);
  }

  tick = () => {
    if (!this.running) return;
    this.frameId = requestAnimationFrame(this.tick);

    const delta = this.clock.getDelta();
    const elapsed = this.clock.elapsedTime;

    for (const update of this.updaters) {
      update({ delta, elapsed });
    }

    this.renderer.render(this.scene, this.camera);
  };

  resize = () => {
    // Measure the canvas's own CSS box (fixed, full viewport). Measuring the
    // parent <body> returned the whole document height once sections were
    // added, stretching the drawing buffer far beyond the visible viewport.
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO),
    );
    this.renderer.setSize(width, height, false);

    if (this.camera.isPerspectiveCamera) {
      this.camera.aspect = width / Math.max(height, 1);
      this.camera.updateProjectionMatrix();
    }

    this.onResize?.({ width, height });
  };

  dispose() {
    this.stop();
    this.shouldRun = false;
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.resizeObserver.disconnect();
    this.updaters.clear();

    this.scene.traverse((object) => {
      object.geometry?.dispose?.();

      const material = object.material;
      if (!material) return;

      const materials = Array.isArray(material) ? material : [material];
      for (const entry of materials) {
        for (const value of Object.values(entry)) {
          if (value?.isTexture) value.dispose();
        }
        entry.dispose?.();
      }
    });

    this.scene.clear();
    this.renderer.dispose();
  }
}
