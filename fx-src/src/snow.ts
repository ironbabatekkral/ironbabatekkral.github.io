import { openSky, reducedMotion } from './sky';
import type { Snowpack } from './snowpack';

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
}

export function startSnow(): void {
  let flakes: Flake[] = [];
  let pack: Snowpack | null = null;

  function spawn(width: number, y: number): Flake {
    const depth = Math.random() ** 1.5;
    return {
      x: Math.random() * width,
      y,
      r: 1.1 + depth * 2.7,
      speed: 24 + depth * 58,
      sway: 6 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.3 + depth * 0.55,
    };
  }

  const sky = openSky(({ width, height }) => {
    const count = Math.round(Math.min(160, Math.max(45, (width * height) / 8000)));
    flakes = Array.from({ length: count }, () => spawn(width, Math.random() * height));
  }, (ctx, time, dt) => {
    pack?.frame(dt);
    if (sky.still) return;
    const { width, height } = sky;
    const wind = Math.sin(time / 7) * 14;
    ctx.fillStyle = '#e9eef5';
    for (let i = 0; i < flakes.length; i++) {
      const flake = flakes[i]!;
      const previousY = flake.y;
      flake.y += flake.speed * dt;
      flake.x += (wind + Math.sin(time / 1.4 + flake.phase) * flake.sway) * dt;
      if (flake.x < -4) flake.x = width + 4;
      else if (flake.x > width + 4) flake.x = -4;
      const landed = pack?.land(flake.x + scrollX, previousY + scrollY, flake.y + scrollY, flake.r);
      if (landed || flake.y > height + 4) {
        flakes[i] = spawn(width, -4);
        continue;
      }
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  import('./snowpack').then(({ createSnowpack }) => {
    pack = createSnowpack(sky.still);
    reducedMotion.addEventListener('change', () => pack!.setStill(reducedMotion.matches));
  }).catch((error: unknown) => {
    // No WebGL: the falling snow still works without the 3D snowpack.
    console.warn('Snowpack unavailable', error);
  });
}
