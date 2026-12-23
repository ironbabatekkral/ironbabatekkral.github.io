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

// 1 December to 7 January, visitor's local time.
function inSeason(date: Date): boolean {
  const month = date.getMonth();
  return month === 11 || (month === 0 && date.getDate() <= 7);
}

function start(): void {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const style = document.createElement('style');
  style.textContent = `
    .snow-sky{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
    @media print{.snow-sky{display:none}}
  `;
  document.head.append(style);

  const sky = document.createElement('canvas');
  sky.className = 'snow-sky';
  sky.setAttribute('aria-hidden', 'true');
  document.body.append(sky);
  const ctx = sky.getContext('2d')!;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let flakes: Flake[] = [];
  let pack: Snowpack | null = null;

  function spawn(y: number): Flake {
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

  function resize(): void {
    dpr = Math.min(devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    sky.width = Math.round(width * dpr);
    sky.height = Math.round(height * dpr);
    const count = Math.round(Math.min(160, Math.max(45, (width * height) / 8000)));
    flakes = Array.from({ length: count }, () => spawn(Math.random() * height));
  }

  function drawSky(time: number, dt: number): void {
    const wind = Math.sin(time / 7000) * 14;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#e9eef5';
    for (let i = 0; i < flakes.length; i++) {
      const flake = flakes[i]!;
      const previousY = flake.y;
      flake.y += flake.speed * dt;
      flake.x += (wind + Math.sin(time / 1400 + flake.phase) * flake.sway) * dt;
      if (flake.x < -4) flake.x = width + 4;
      else if (flake.x > width + 4) flake.x = -4;
      const landed = pack?.land(flake.x + scrollX, previousY + scrollY, flake.y + scrollY, flake.r);
      if (landed || flake.y > height + 4) {
        flakes[i] = spawn(-4);
        continue;
      }
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  let last = performance.now();
  function frame(time: number): void {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, time - last) / 1000);
    last = time;
    if (!reducedMotion.matches) drawSky(time, dt);
    pack?.frame(dt);
  }

  addEventListener('resize', () => {
    // Mobile URL bars resize the height while scrolling; keep the flakes then.
    if (innerWidth === width && Math.abs(innerHeight - height) < 120) return;
    resize();
  });
  reducedMotion.addEventListener('change', () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, sky.width, sky.height);
    pack?.setStill(reducedMotion.matches);
  });

  resize();
  requestAnimationFrame(frame);

  import('./snowpack').then(({ createSnowpack }) => {
    pack = createSnowpack();
    pack.setStill(reducedMotion.matches);
  }).catch((error: unknown) => {
    // No WebGL: the falling snow still works without the 3D snowpack.
    console.warn('Snowpack unavailable', error);
  });
}

if (inSeason(new Date())) start();
