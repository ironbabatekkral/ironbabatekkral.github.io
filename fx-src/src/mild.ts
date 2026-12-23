import { openSky } from './sky';
import type { Sky } from './sky';

interface Climate {
  /** Seconds of rain and of dry weather, each as [min, max]. */
  wet: [number, number];
  dry: [number, number];
  startsWet: boolean;
  lightning: boolean;
  leaves: number;
  leafSize: [number, number];
  leafColors: string[];
  fireflies: number;
}

const CLIMATES: Record<'ilkbahar' | 'yaz' | 'sonbahar', Climate> = {
  ilkbahar: {
    wet: [50, 100], dry: [25, 50], startsWet: true, lightning: false,
    leaves: 16, leafSize: [3.5, 6], leafColors: ['#e8b9bd', '#d98f98', '#f1dadb'], fireflies: 0,
  },
  yaz: {
    wet: [30, 50], dry: [70, 140], startsWet: false, lightning: true,
    leaves: 0, leafSize: [0, 0], leafColors: [], fireflies: 34,
  },
  sonbahar: {
    wet: [40, 80], dry: [35, 70], startsWet: false, lightning: true,
    leaves: 34, leafSize: [6, 12], leafColors: ['#8f1d14', '#b4472a', '#c4873a', '#6a2c1a'], fireflies: 0,
  },
};

interface Drop { x: number; y: number; depth: number }
interface Splash { x: number; y: number; vx: number; vy: number; age: number }
interface Leaf {
  x: number;
  y: number;
  size: number;
  color: string;
  fall: number;
  phase: number;
  turn: number;
  spin: number;
  /** Seconds left lying on a card. */
  rest: number;
}
interface Firefly { x: number; y: number; phase: number; pace: number }
/** Top edge of a card, in document pixels. */
interface Ledge { left: number; right: number; top: number }

const between = ([min, max]: [number, number]): number => min + Math.random() * (max - min);

export function startMild(season: 'ilkbahar' | 'yaz' | 'sonbahar'): void {
  const climate = CLIMATES[season];
  let drops: Drop[] = [];
  let splashes: Splash[] = [];
  let leaves: Leaf[] = [];
  let fireflies: Firefly[] = [];
  let ledges: Ledge[] = [];

  let wet = climate.startsWet;
  let changeIn = wet ? between(climate.wet) : between(climate.dry) * 0.4;
  let rain = 0;
  let flash = 0;
  let flashX = 0;
  let nextFlash = 6;

  function newLeaf(sky: Sky, y: number): Leaf {
    return {
      x: Math.random() * sky.width,
      y,
      size: between(climate.leafSize),
      color: climate.leafColors[Math.floor(Math.random() * climate.leafColors.length)]!,
      fall: 34 + Math.random() * 34,
      phase: Math.random() * 6,
      turn: Math.random() * 6,
      spin: (Math.random() - 0.5) * 2.4,
      rest: 0,
    };
  }

  function findLedges(): void {
    ledges = [];
    for (const card of document.querySelectorAll('.tilt-card:not(.profile-card)')) {
      const box = card.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) continue;
      ledges.push({ left: box.left + scrollX, right: box.right + scrollX, top: box.top + scrollY });
    }
    const footer = document.querySelector('.site-footer')?.getBoundingClientRect();
    if (footer) ledges.push({ left: 0, right: Infinity, top: footer.bottom + scrollY });
  }

  /** The ledge crossed at viewport x while moving from y to nextY, if any. */
  function crossed(x: number, y: number, nextY: number): Ledge | undefined {
    return ledges.find((ledge) => x + scrollX > ledge.left && x + scrollX < ledge.right
      && y + scrollY < ledge.top && nextY + scrollY >= ledge.top);
  }

  function drawRain(ctx: CanvasRenderingContext2D, sky: Sky, time: number, dt: number): void {
    const slant = -0.12 + Math.sin(time / 9) * 0.1;
    const active = Math.round(drops.length * rain);
    ctx.strokeStyle = '#a9bdd4';
    ctx.lineCap = 'round';
    for (let i = 0; i < active; i++) {
      const drop = drops[i]!;
      const speed = 620 + drop.depth * 620;
      const nextY = drop.y + speed * dt;
      const ledge = crossed(drop.x, drop.y, nextY);
      if (ledge && splashes.length < 160) {
        for (let k = 0; k < 2; k++) {
          splashes.push({
            x: drop.x + scrollX,
            y: ledge.top - 1,
            vx: (Math.random() - 0.5) * 90,
            vy: -40 - Math.random() * 70,
            age: 0,
          });
        }
      }
      if (ledge || nextY > sky.height + 30) {
        drop.x = Math.random() * sky.width * 1.2 - sky.width * 0.1;
        drop.y = -30 - Math.random() * 120;
        continue;
      }
      drop.y = nextY;
      drop.x += speed * slant * dt;
      const length = 9 + drop.depth * 17;
      ctx.globalAlpha = 0.12 + drop.depth * 0.3;
      ctx.lineWidth = 0.7 + drop.depth * 0.7;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - length * slant, drop.y - length);
      ctx.stroke();
    }
  }

  function drawSplashes(ctx: CanvasRenderingContext2D, dt: number): void {
    ctx.fillStyle = '#c3d3e6';
    splashes = splashes.filter((splash) => {
      splash.age += dt;
      splash.vy += 520 * dt;
      splash.x += splash.vx * dt;
      splash.y += splash.vy * dt;
      if (splash.age > 0.32) return false;
      ctx.globalAlpha = 0.6 * (1 - splash.age / 0.32);
      ctx.fillRect(splash.x - scrollX, splash.y - scrollY, 1.5, 1.5);
      return true;
    });
  }

  function drawLightning(ctx: CanvasRenderingContext2D, sky: Sky, dt: number): void {
    // One soft glow at a time, never closer than several seconds apart.
    nextFlash -= dt;
    if (nextFlash <= 0 && rain > 0.6) {
      flash = 1;
      flashX = Math.random() * sky.width;
      nextFlash = 10 + Math.random() * 16;
    }
    if (flash < 0.02) return;
    const glow = ctx.createRadialGradient(flashX, -60, 0, flashX, -60, sky.height * 1.1);
    glow.addColorStop(0, 'rgba(196,212,240,.34)');
    glow.addColorStop(1, 'rgba(196,212,240,0)');
    ctx.globalAlpha = flash;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, sky.width, sky.height);
    flash *= Math.exp(-dt * 4);
  }

  function drawLeaves(ctx: CanvasRenderingContext2D, sky: Sky, time: number, dt: number): void {
    const wind = Math.sin(time / 6) * 22 - 10;
    for (let i = 0; i < leaves.length; i++) {
      const leaf = leaves[i]!;
      if (leaf.rest > 0) {
        leaf.rest -= dt;
      } else {
        const nextY = leaf.y + leaf.fall * (1 + rain * 0.6) * dt;
        const ledge = crossed(leaf.x, leaf.y + leaf.size * 0.4, nextY + leaf.size * 0.4);
        leaf.y = nextY;
        leaf.x += (wind + Math.sin(time * 1.3 + leaf.phase) * 34) * dt;
        leaf.turn += (leaf.spin + Math.cos(time * 1.3 + leaf.phase) * 1.2) * dt;
        if (ledge && Math.random() < 0.6) leaf.rest = 4 + Math.random() * 7;
      }
      // Resting leaves scroll away with their card; the rest live in the viewport.
      if (leaf.y > sky.height + 20 || leaf.y < -200 || leaf.x < -40 || leaf.x > sky.width + 40) {
        leaves[i] = newLeaf(sky, -20);
        continue;
      }
      const flip = leaf.rest > 0 ? 0.55 : Math.cos(time * 1.7 + leaf.phase);
      const { size } = leaf;
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.turn);
      ctx.scale(1, 0.25 + Math.abs(flip) * 0.75);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = leaf.color;
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.quadraticCurveTo(-size * 0.1, -size * 0.85, size, 0);
      ctx.quadraticCurveTo(-size * 0.1, size * 0.85, -size, 0);
      ctx.fill();
      if (season === 'sonbahar') {
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = '#120605';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-size * 1.3, 0);
        ctx.lineTo(size * 0.8, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawFireflies(ctx: CanvasRenderingContext2D, sky: Sky, time: number, dt: number): void {
    const calm = 1 - rain;
    if (calm < 0.02) return;
    for (const fly of fireflies) {
      fly.x += Math.cos(time * 0.5 * fly.pace + fly.phase) * 16 * dt;
      fly.y += Math.sin(time * 0.7 * fly.pace + fly.phase * 2) * 13 * dt;
      fly.x = (fly.x + sky.width) % sky.width;
      fly.y = (fly.y + sky.height) % sky.height;
      const pulse = Math.max(0, Math.sin(time * 1.1 * fly.pace + fly.phase * 5)) ** 2;
      const light = calm * pulse;
      if (light < 0.02) continue;
      const glow = ctx.createRadialGradient(fly.x, fly.y, 0, fly.x, fly.y, 13);
      glow.addColorStop(0, 'rgba(255,190,110,.75)');
      glow.addColorStop(0.18, 'rgba(255,160,80,.32)');
      glow.addColorStop(1, 'rgba(255,130,60,0)');
      ctx.globalAlpha = light;
      ctx.fillStyle = glow;
      ctx.fillRect(fly.x - 13, fly.y - 13, 26, 26);
    }
  }

  let lastScroll = scrollY;
  const sky = openSky((size) => {
    const area = size.width * size.height;
    drops = Array.from({ length: Math.round(Math.min(230, Math.max(80, area / 5000))) }, () => ({
      x: Math.random() * size.width,
      y: Math.random() * size.height,
      depth: Math.random(),
    }));
    const crowd = Math.min(1, Math.max(0.45, area / 900000));
    leaves = Array.from({ length: Math.round(climate.leaves * crowd) }, () =>
      newLeaf(size, Math.random() * size.height));
    fireflies = Array.from({ length: Math.round(climate.fireflies * crowd) }, () => ({
      x: Math.random() * size.width,
      y: Math.random() * size.height,
      phase: Math.random() * 6,
      pace: 0.6 + Math.random() * 0.8,
    }));
  }, (ctx, time, dt) => {
    if (sky.still) return;
    changeIn -= dt;
    if (changeIn <= 0) {
      wet = !wet;
      changeIn = between(wet ? climate.wet : climate.dry);
    }
    // Showers fade in and out over a few seconds.
    rain = Math.min(1, Math.max(0, rain + (wet ? dt : -dt) / 5));

    const scrolled = scrollY - lastScroll;
    lastScroll = scrollY;
    if (scrolled !== 0) for (const leaf of leaves) if (leaf.rest > 0) leaf.y -= scrolled;

    if (climate.lightning) drawLightning(ctx, sky, dt);
    drawFireflies(ctx, sky, time, dt);
    if (rain > 0) drawRain(ctx, sky, time, dt);
    drawSplashes(ctx, dt);
    drawLeaves(ctx, sky, time, dt);
  });

  findLedges();
  setInterval(findLedges, 400);
}
