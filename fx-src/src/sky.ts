export type Draw = (ctx: CanvasRenderingContext2D, time: number, dt: number) => void;

export interface Sky {
  readonly width: number;
  readonly height: number;
  readonly still: boolean;
}

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** A canvas behind the page content that redraws every frame; it stays empty under reduced motion. */
export function openSky(onResize: (sky: Sky) => void, draw: Draw): Sky {
  const style = document.createElement('style');
  style.textContent = `
    .sky{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
    @media print{.sky{display:none}}
  `;
  document.head.append(style);
  const canvas = document.createElement('canvas');
  canvas.className = 'sky';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d')!;

  const sky = { width: 0, height: 0, still: reducedMotion.matches };
  let dpr = 1;

  function resize(): void {
    dpr = Math.min(devicePixelRatio || 1, 2);
    sky.width = innerWidth;
    sky.height = innerHeight;
    canvas.width = Math.round(sky.width * dpr);
    canvas.height = Math.round(sky.height * dpr);
    onResize(sky);
  }

  function clear(): void {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, sky.width, sky.height);
  }

  let last = performance.now();
  function frame(time: number): void {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, time - last) / 1000);
    last = time;
    if (!sky.still) clear();
    draw(ctx, time / 1000, dt);
  }

  addEventListener('resize', () => {
    // Mobile URL bars resize the height while scrolling; keep the particles then.
    if (innerWidth === sky.width && Math.abs(innerHeight - sky.height) < 120) return;
    resize();
  });
  reducedMotion.addEventListener('change', () => {
    sky.still = reducedMotion.matches;
    clear();
  });
  resize();
  requestAnimationFrame(frame);
  return sky;
}
