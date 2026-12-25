const MAX_PIXEL_RATIO = 2;
const MOBILE_WIDTH = 720;

/**
 * Procedural fallback sky for the loading screen.
 *
 * Drawn once to a 2D canvas (no animation loop). Used while the user-supplied
 * loading background is absent, and kept faintly behind it once it is present.
 */
export function createLoadingStarfield(canvas) {
  const context = canvas.getContext('2d');
  if (!context) {
    return { destroy() {} };
  }

  let resizeTimer = 0;

  function draw() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = '100%';
    canvas.style.height = '100%';

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const span = Math.max(width, height);

    // Faint nebulae — violet upper right, blue lower left, deep blue centre.
    context.globalCompositeOperation = 'lighter';
    const clouds = [
      [0.74, 0.32, 0.5, 'rgba(122, 86, 200, 0.17)'],
      [0.24, 0.64, 0.46, 'rgba(56, 86, 170, 0.15)'],
      [0.52, 0.5, 0.78, 'rgba(28, 38, 86, 0.22)'],
    ];

    for (const [x, y, radius, color] of clouds) {
      const gradient = context.createRadialGradient(
        x * width,
        y * height,
        0,
        x * width,
        y * height,
        radius * span,
      );
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
    }
    context.globalCompositeOperation = 'source-over';

    const count = width < MOBILE_WIDTH ? 240 : 520;

    for (let i = 0; i < count; i += 1) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const radius = Math.random() * 0.9 + 0.25;
      const alpha = Math.random() * 0.65 + 0.2;

      context.beginPath();
      context.fillStyle = `rgba(244, 246, 250, ${alpha.toFixed(3)})`;
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();

      // A sparse set of brighter anchors keeps the field from reading flat.
      if (i % 47 === 0) {
        const glow = context.createRadialGradient(
          x,
          y,
          0,
          x,
          y,
          radius * 9,
        );
        glow.addColorStop(0, 'rgba(117, 191, 255, 0.32)');
        glow.addColorStop(1, 'rgba(117, 191, 255, 0)');
        context.fillStyle = glow;
        context.beginPath();
        context.arc(x, y, radius * 9, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function scheduleDraw() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(draw, 160);
  }

  draw();
  window.addEventListener('resize', scheduleDraw);

  return {
    destroy() {
      window.removeEventListener('resize', scheduleDraw);
      window.clearTimeout(resizeTimer);
    },
  };
}
