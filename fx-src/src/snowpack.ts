import {
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  DynamicDrawUsage,
  Euler,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  OrthographicCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { CardMotion } from './card-motion';

// World units are CSS pixels in document space, with y negated because three.js points it up.

const LEDGES = '.tilt-card:not(.profile-card)';
const GROUND = '.site-footer';
const COL = 4;
const ROWS = 8;
const RADIUS = 10;
const OVERSCAN = 160;
const GRAVITY = 950;
const MAX_BALL = 130;
const MIN_BALL = 5;
const PACKING = 3;
const THROW_SPEED = 260;
const FLIGHT_TIME = 0.45;
/** Lets a ball clear the card it was picked up from before cards start to stop it. */
const CLEAR_TIME = 0.14;
const REST_SECONDS = 25;
const NAV_HEIGHT = 68;
const SPLAT_LIFE = 5;
const MAX_SPLAT = 34;
const MAX_CHIPS = 500;

interface Profile {
  /** Typical depth, shown as is under reduced motion. */
  base: number;
  max: number;
  /** Pixels per second that build up while it snows. */
  rate: number;
  /** Grab area above and below the surface's edge. */
  above: number;
  below: number;
  /** Lies along the bottom of the element, instead of on its top edge. */
  ground: boolean;
}

const CARD: Profile = { base: 5, max: 14, rate: 0.24, above: 16, below: 8, ground: false };
const FOOTER: Profile = { base: 38, max: 72, rate: 1.3, above: 54, below: 0, ground: true };
const SNOWFALL_STEP = 0.2;
/** Average card depth from which the hint is worth showing. */
const HINT_DEPTH = 2.5;

interface Cap {
  profile: Profile;
  /** Null for the ground, which does not move. */
  motion: CardMotion | null;
  /** Follows the card; holds its snow and the splats stuck to it. */
  rig: Group;
  mesh: Mesh<BufferGeometry, MeshLambertMaterial>;
  strip: HTMLDivElement;
  left: number;
  top: number;
  w: number;
  snow: Float32Array;
  ripple: Float32Array;
  /** How much of the snowfall each column catches, around 1. */
  drift: Float32Array;
  visible: boolean;
  dirty: boolean;
}

interface Ball {
  mesh: Mesh;
  /** Invisible grab target that follows the ball. */
  handle: HTMLDivElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  area: number;
  age: number;
  state: 'held' | 'resting' | 'thrown';
}

interface Chip {
  tumble: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
}

interface Splat {
  group: Group;
  y: number;
  age: number;
}

export interface Snowpack {
  /** Settles a flake that crossed a snow surface; coordinates are document pixels. */
  land(x: number, previousY: number, y: number, r: number): boolean;
  frame(dt: number): void;
  setStill(still: boolean): void;
}

// Inset of a card's rounded top corners at x.
function edgeY(x: number, w: number): number {
  const inset = RADIUS - Math.min(x, w - x);
  return inset > 0 ? RADIUS - Math.sqrt(RADIUS * RADIUS - inset * inset) : 0;
}

/** An angular broken piece: a coarse ball with jittered corners and flat faces. */
function brokenPiece(): BufferGeometry {
  const source = new IcosahedronGeometry(1, 1);
  source.deleteAttribute('normal');
  source.deleteAttribute('uv');
  const welded = mergeVertices(source);
  const position = welded.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const k = 0.68 + Math.random() * 0.45;
    position.setXYZ(i, position.getX(i) * k, position.getY(i) * k, position.getZ(i) * k);
  }
  const geometry = welded.toNonIndexed();
  geometry.computeVertexNormals();
  return geometry;
}

function lumpyBall(): BufferGeometry {
  const source = new IcosahedronGeometry(1, 16);
  source.deleteAttribute('normal');
  source.deleteAttribute('uv');
  const geometry = mergeVertices(source);
  const position = geometry.getAttribute('position');
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const lump = Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6 + 2) * Math.sin(v.z * 5) * 0.07
      + Math.sin(v.x * 17 + v.y * 13) * Math.sin(v.z * 19) * 0.018;
    v.multiplyScalar(1 + lump);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createSnowpack(startStill: boolean): Snowpack {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0, 0);

  const style = document.createElement('style');
  style.textContent = `
    .snowpack{position:absolute;top:0;left:0;width:100%;overflow:clip;z-index:800;pointer-events:none}
    .snowpack canvas{position:absolute;top:0;left:0;will-change:transform}
    .snowpack-strip{position:absolute;pointer-events:auto;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
    .snowpack-ball{position:absolute;top:0;left:0;border-radius:50%;pointer-events:auto;cursor:grab;touch-action:none}
    .snowpack-strip:active,.snowpack-ball:active{cursor:grabbing}
    .snowpack.still .snowpack-strip,.snowpack.still .snowpack-ball,.snowpack.still .snowpack-hint{display:none}
    .snowpack-hint{position:absolute;transform:translate(-100%,-100%);padding-bottom:20px;white-space:nowrap;font:500 .74rem var(--font-mono);color:var(--text-secondary);transition:opacity .4s ease}
    .snowpack-hint.done{opacity:0}
    @media print{.snowpack{display:none}}
  `;
  document.head.append(style);

  const layer = document.createElement('div');
  layer.className = 'snowpack';
  layer.setAttribute('aria-hidden', 'true');
  const hint = document.createElement('span');
  hint.className = 'snowpack-hint';
  hint.textContent = 'karı tut, sürükle, fırlat';
  layer.append(renderer.domElement, hint);
  document.body.append(layer);

  const scene = new Scene();
  const sun = new DirectionalLight(0xffffff, 2.1);
  sun.position.set(-0.45, 1, 0.65);
  scene.add(new HemisphereLight(0xf2f6ff, 0x5a6d92, 1.7), sun);
  const camera = new OrthographicCamera();
  camera.near = 0.1;
  camera.far = 1000;
  camera.position.z = 500;

  const material = new MeshLambertMaterial({ color: 0xf1f5fb });
  const ballGeometry = lumpyBall();
  const chipMesh = new InstancedMesh(brokenPiece(), material, MAX_CHIPS);
  chipMesh.instanceMatrix.setUsage(DynamicDrawUsage);
  chipMesh.frustumCulled = false;
  chipMesh.count = 0;
  scene.add(chipMesh);

  const caps = new Map<HTMLElement, Cap>();
  const balls = new Set<Ball>();
  const splats = new Set<Splat>();
  let chips: Chip[] = [];
  let held: Ball | null = null;
  let still = startStill;
  let sinceSnowfall = 0;
  let needsRender = true;
  let viewWidth = 0;
  let viewHeight = 0;
  let drawnX = NaN;
  let drawnY = NaN;
  const matrix = new Matrix4();
  const turn = new Euler();
  const size = new Vector3();

  const pointer = { x: 0, y: 0 };
  let trail: { x: number; y: number; t: number }[] = [];

  const visibility = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const cap = caps.get(entry.target as HTMLElement);
      if (cap) cap.visible = entry.isIntersecting;
    }
  }, { threshold: 0.15 });

  function resize(): void {
    viewWidth = document.documentElement.clientWidth;
    viewHeight = innerHeight + OVERSCAN * 2;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(viewWidth, viewHeight);
    camera.left = 0;
    camera.right = viewWidth;
    camera.top = 0;
    camera.bottom = -viewHeight;
    camera.updateProjectionMatrix();
    needsRender = true;
  }

  function averageDepth(cap: Cap): number {
    let sum = 0;
    for (const depth of cap.snow) sum += depth;
    return cap.snow.length ? sum / cap.snow.length : 0;
  }

  function buildCap(cap: Cap, w: number): void {
    const cols = Math.ceil(w / COL) + 1;
    const a = Math.random() * 6;
    const b = Math.random() * 6;
    cap.w = w;
    cap.ripple = Float32Array.from({ length: cols }, (_, i) =>
      1 + Math.sin(i * 0.19 + a) * 0.3 + Math.sin(i * 0.47 + b) * 0.2);
    const stretch = cap.profile.ground ? 0.3 : 1;
    // A resized card keeps the amount of snow it had.
    const depth = still ? cap.profile.base : averageDepth(cap);
    cap.drift = Float32Array.from({ length: cols }, (_, i) =>
      1 + Math.sin(i * 0.09 * stretch + b) * 0.32 + Math.sin(i * 0.23 * stretch + a) * 0.18);
    cap.snow = cap.drift.map((share) => share * depth);

    const index: number[] = [];
    for (let i = 0; i < cols - 1; i++) {
      for (let j = 0; j < ROWS - 1; j++) {
        const p = i * ROWS + j;
        index.push(p, p + ROWS, p + 1, p + 1, p + ROWS, p + ROWS + 1);
      }
    }
    cap.mesh.geometry.dispose();
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(cols * ROWS * 3), 3));
    geometry.setIndex(index);
    cap.mesh.geometry = geometry;
    cap.dirty = true;
  }

  // Each column is a quarter ellipse, from the lip hanging over the card up to the crest.
  // The ground runs off both sides of the page, so it has no lip, corners, or tapered ends.
  function shapeCap(cap: Cap): void {
    const position = cap.mesh.geometry.getAttribute('position') as BufferAttribute;
    const { ground } = cap.profile;
    for (let i = 0; i < cap.snow.length; i++) {
      const x = Math.min(cap.w, i * COL);
      const taper = ground ? 1 : Math.sqrt(Math.min(1, Math.min(x, cap.w - x) / 22));
      const depth = cap.snow[i]! * taper;
      const edge = ground ? 0 : -edgeY(x, cap.w);
      const lip = ground ? 0 : Math.min(5, depth * 0.75) * cap.ripple[i]!;
      const bulge = ground ? depth * 0.8 : Math.min(9, depth * 1.3);
      for (let j = 0; j < ROWS; j++) {
        const angle = (j / (ROWS - 1)) * (Math.PI / 2);
        position.setXYZ(
          i * ROWS + j,
          x,
          edge - lip + (depth + lip) * Math.sin(angle),
          bulge * Math.cos(angle),
        );
      }
    }
    position.needsUpdate = true;
    cap.mesh.geometry.computeVertexNormals();
    cap.mesh.geometry.computeBoundingSphere();
    cap.dirty = false;
    needsRender = true;
  }

  function removeCap(card: HTMLElement, cap: Cap): void {
    visibility.unobserve(card);
    scene.remove(cap.rig);
    cap.mesh.geometry.dispose();
    cap.strip.remove();
    caps.delete(card);
    needsRender = true;
  }

  // React may replace cards at any time, so positions are reconciled periodically.
  function sync(): void {
    for (const [card, cap] of caps) if (!card.isConnected) removeCap(card, cap);

    layer.style.height = `${document.body.offsetHeight}px`;
    let first: Cap | null = null;
    for (const card of document.querySelectorAll<HTMLElement>(`${LEDGES},${GROUND}`)) {
      const w = card.offsetWidth;
      if (!w) continue;
      // offset* ignores the hover tilt transform, unlike getBoundingClientRect.
      const profile = card.matches(GROUND) ? FOOTER : CARD;
      let left = 0;
      let top = profile.ground ? card.offsetHeight : 0;
      for (let el: HTMLElement | null = card; el; el = el.offsetParent as HTMLElement | null) {
        left += el.offsetLeft;
        top += el.offsetTop;
      }
      let cap = caps.get(card);
      if (!cap) {
        const strip = document.createElement('div');
        strip.className = 'snowpack-strip';
        strip.style.height = `${profile.above + profile.below}px`;
        strip.addEventListener('pointerdown', scoop);
        layer.append(strip);
        cap = {
          profile,
          motion: profile.ground ? null : new CardMotion(card),
          rig: new Group(),
          mesh: new Mesh(new BufferGeometry(), material),
          strip,
          left: NaN,
          top: NaN,
          w: 0,
          snow: new Float32Array(),
          ripple: new Float32Array(),
          drift: new Float32Array(),
          visible: false,
          dirty: true,
        };
        cap.rig.matrixAutoUpdate = false;
        cap.mesh.frustumCulled = false;
        cap.rig.add(cap.mesh);
        scene.add(cap.rig);
        caps.set(card, cap);
        visibility.observe(card);
      }
      if (cap.w !== w) {
        buildCap(cap, w);
        cap.strip.style.width = `${w}px`;
      }
      cap.motion?.place(left, top);
      if (cap.left !== left || cap.top !== top) {
        cap.left = left;
        cap.top = top;
        cap.mesh.position.set(left, -top, 0);
        cap.strip.style.left = `${left}px`;
        cap.strip.style.top = `${top - profile.above}px`;
        needsRender = true;
      }
      first ??= cap;
    }
    if (first) {
      hint.style.left = `${first.left + first.w}px`;
      hint.style.top = `${first.top}px`;
    }
    hint.hidden = first === null || averageDepth(first) < HINT_DEPTH;
  }

  /** Every card and the ground whiten while it snows, on screen or not. */
  function accumulate(seconds: number): void {
    for (const cap of caps.values()) {
      const { rate, max } = cap.profile;
      for (let i = 0; i < cap.snow.length; i++) {
        const limit = max * Math.min(1, 0.55 + cap.drift[i]! * 0.35);
        const room = Math.max(0, 1 - cap.snow[i]! / limit);
        cap.snow[i] = cap.snow[i]! + rate * seconds * cap.drift[i]! * room;
      }
      cap.dirty = true;
    }
  }

  function surfaceAt(cap: Cap, x: number): number {
    const i = Math.min(cap.snow.length - 1, Math.max(0, Math.round((x - cap.left) / COL)));
    return cap.top - cap.snow[i]!;
  }

  function capUnder(x: number, previousY: number, y: number): Cap | null {
    for (const cap of caps.values()) {
      if (!cap.visible || x < cap.left || x > cap.left + cap.w) continue;
      const surface = surfaceAt(cap, x);
      if (previousY < surface && y >= surface) return cap;
    }
    return null;
  }

  function settle(cap: Cap, x: number, amount: number, spread: number): void {
    const center = Math.round((x - cap.left) / COL);
    const reach = Math.ceil(spread * 2.5);
    for (let d = -reach; d <= reach; d++) {
      const i = center + d;
      if (i < 0 || i >= cap.snow.length) continue;
      // Slows down near the limit, so heaps stay rounded instead of flattening at it.
      const room = 1 - cap.snow[i]! / cap.profile.max;
      cap.snow[i] = cap.snow[i]! + amount * room * Math.exp((-d * d) / (2 * spread * spread));
    }
    cap.dirty = true;
  }

  function land(x: number, previousY: number, y: number, r: number): boolean {
    const cap = capUnder(x, previousY, y);
    if (!cap) return false;
    settle(cap, x, Math.min(5, r * 0.5), 2);
    return true;
  }

  function radiusOf(ball: Ball): number {
    return Math.sqrt(ball.area / Math.PI);
  }

  function shatter(x: number, y: number, r: number, vx: number, vy: number): void {
    for (const cap of caps.values()) {
      if (!cap.visible || !cap.motion?.contains(x, y, r * 0.4)) continue;
      cap.motion.hit(x, y, r, vx, vy);
      shakeOff(cap, Math.min(0.75, r / 90));
    }
    const chunks = Math.round(9 + r * 0.12);
    const count = Math.min(MAX_CHIPS - chips.length, chunks + Math.round(20 + r * 1.4));
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const chunk = i < chunks;
      const start = Math.random() * r * 0.7;
      const speed = chunk ? 90 + Math.random() * (90 + r * 2) : 80 + Math.random() * (220 + r * 5);
      chips.push({
        tumble: Math.random() * 6 - 3,
        x: x + Math.cos(angle) * start,
        y: y + Math.sin(angle) * start,
        vx: vx * 0.15 + Math.cos(angle) * speed,
        vy: vy * 0.1 + Math.sin(angle) * speed - 90,
        r: chunk ? r * (0.16 + Math.random() * 0.2) : 1 + Math.random() * (1.5 + r * 0.06),
        age: 0,
      });
    }
  }

  function overCard(x: number, y: number): boolean {
    for (const cap of caps.values()) if (cap.visible && cap.motion?.contains(x, y, 0)) return true;
    return false;
  }

  /** Drops part of a card's snow as loose bits. */
  function shakeOff(cap: Cap, share: number): void {
    for (let i = 0; i < cap.snow.length; i++) {
      const lost = cap.snow[i]! * share * Math.random();
      cap.snow[i] = cap.snow[i]! - lost;
      if (lost < 1 || Math.random() > 0.35 || chips.length >= MAX_CHIPS) continue;
      chips.push({
        tumble: Math.random() * 6 - 3,
        x: cap.left + i * COL,
        y: cap.top + 6,
        vx: Math.random() * 80 - 40,
        vy: Math.random() * -120,
        r: 1 + Math.random() * lost * 0.6,
        age: 0,
      });
    }
    cap.dirty = true;
  }

  function splatter(x: number, y: number, r: number): void {
    const group = new Group();
    const core = new Mesh(ballGeometry, material);
    core.scale.set(r * 1.1, r * 0.95, r * 0.35);
    core.rotation.z = Math.random() * 6;
    group.add(core);
    // Large lobes overlap the core into one ragged blob; the small ones fly clear of it.
    for (let i = 0; i < 22; i++) {
      const angle = Math.random() * Math.PI * 2;
      const lobe = i < 9;
      const distance = r * (lobe ? 0.55 + Math.random() * 0.5 : 1.2 + Math.random() ** 2 * 1.3);
      const size = r * (lobe ? 0.35 + Math.random() * 0.35 : 0.05 + Math.random() * 0.11);
      const drop = new Mesh(ballGeometry, material);
      drop.position.set(Math.cos(angle) * distance, Math.sin(angle) * distance, 0);
      drop.scale.set(size * (lobe ? 1.2 : 1.7), size, size * 0.4);
      drop.rotation.z = angle;
      group.add(drop);
    }
    group.position.set(x, -y, 12);
    let parent: Scene | Group = scene;
    for (const cap of caps.values()) if (cap.motion?.contains(x, y, 0)) parent = cap.rig;
    parent.add(group);
    splats.add({ group, y, age: 0 });
  }

  function scoop(event: PointerEvent): void {
    if (still || held || event.button !== 0) return;
    const mesh = new Mesh(ballGeometry, material);
    const handle = document.createElement('div');
    handle.className = 'snowpack-ball';
    const ball: Ball = {
      mesh,
      handle,
      x: event.clientX + scrollX,
      y: event.clientY + scrollY,
      vx: 0,
      vy: 0,
      area: Math.PI * MIN_BALL * MIN_BALL,
      age: 0,
      state: 'held',
    };
    handle.addEventListener('pointerdown', (e) => hold(ball, e));
    scene.add(mesh);
    layer.append(handle);
    balls.add(ball);
    hint.classList.add('done');
    hold(ball, event);
  }

  function hold(ball: Ball, event: PointerEvent): void {
    if (still || held || event.button !== 0 || ball.state === 'thrown') return;
    event.preventDefault();
    const { handle } = ball;
    // Keeps the ball where it is under the pointer instead of snapping its centre there.
    const offsetX = ball.x - event.clientX - scrollX;
    const offsetY = ball.y - event.clientY - scrollY;
    pointer.x = event.clientX + offsetX;
    pointer.y = event.clientY + offsetY;
    trail = [];
    ball.state = 'held';
    held = ball;

    const move = (e: PointerEvent): void => {
      if (e.pointerId !== event.pointerId) return;
      pointer.x = e.clientX + offsetX;
      pointer.y = e.clientY + offsetY;
      trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      while (trail.length > 2 && e.timeStamp - trail[0]!.t > 90) trail.shift();
    };
    // Fires after pointerup and pointercancel alike.
    const release = (e: PointerEvent): void => {
      if (e.pointerId !== event.pointerId) return;
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('lostpointercapture', release);
      held = null;
      ball.state = 'resting';
      ball.age = 0;
      const from = trail[0];
      const to = trail.at(-1);
      if (from && to && to.t > from.t && e.timeStamp - to.t < 90) {
        const seconds = (to.t - from.t) / 1000;
        ball.vx = (to.x - from.x) / seconds;
        ball.vy = (to.y - from.y) / seconds;
        const speed = Math.hypot(ball.vx, ball.vy);
        const limit = Math.min(1, 1900 / speed);
        ball.vx *= limit;
        ball.vy *= limit;
        if (speed > THROW_SPEED) ball.state = 'thrown';
      }
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('lostpointercapture', release);
    handle.setPointerCapture(event.pointerId);
  }

  function touchesSnow(ball: Ball, r: number): boolean {
    for (const cap of caps.values()) {
      if (!cap.visible || ball.x < cap.left || ball.x > cap.left + cap.w) continue;
      if (ball.y + r >= surfaceAt(cap, ball.x) - 6 && ball.y - r <= cap.top) return true;
    }
    return false;
  }

  function gather(ball: Ball, dt: number): void {
    const r = radiusOf(ball);
    // Leaves room to steer on phones.
    if (r >= Math.min(MAX_BALL, viewWidth * 0.28)) return;
    const reach = Math.max(12, r);
    for (const cap of caps.values()) {
      if (!cap.visible || ball.x + reach < cap.left || ball.x - reach > cap.left + cap.w) continue;
      const { ground } = cap.profile;
      if (ball.y < surfaceAt(cap, ball.x) - r - 14 || ball.y > cap.top + r + 14) continue;
      const share = 1 - Math.exp(-dt * (ground ? 5 : 12));
      const from = Math.max(0, Math.ceil((ball.x - reach - cap.left) / COL));
      const to = Math.min(cap.snow.length - 1, Math.floor((ball.x + reach - cap.left) / COL));
      for (let i = from; i <= to; i++) {
        // Card snow is thin enough to scrape off whole; the ground is only carved down to the ball.
        const dx = cap.left + i * COL - ball.x;
        const floor = ground
          ? Math.max(0, cap.top - ball.y - Math.sqrt(Math.max(0, reach * reach - dx * dx)))
          : 0;
        const taken = Math.max(0, cap.snow[i]! - floor) * share;
        if (taken < 0.01) continue;
        cap.snow[i] = cap.snow[i]! - taken;
        ball.area += taken * COL * PACKING;
        cap.dirty = true;
      }
    }
  }

  function removeBall(ball: Ball): void {
    scene.remove(ball.mesh);
    ball.handle.remove();
    balls.delete(ball);
  }

  function stepBall(ball: Ball, dt: number): void {
    ball.age += dt;
    let scale = radiusOf(ball);

    if (ball.state === 'held') {
      const previousX = ball.x;
      ball.x = pointer.x + scrollX;
      ball.y = pointer.y + scrollY;
      // Rolls only while in contact with snow; in the air it keeps its orientation.
      if (touchesSnow(ball, scale)) ball.mesh.rotation.z -= (ball.x - previousX) / scale;
      gather(ball, dt);
      scale = radiusOf(ball);
    } else if (ball.state === 'thrown') {
      // Flies straight, shrinking away from the viewer, and breaks on the page or a screen edge.
      const x = ball.x + ball.vx * dt;
      const y = ball.y + ball.vy * dt;
      ball.x = Math.min(scrollX + viewWidth, Math.max(scrollX, x));
      ball.y = Math.min(scrollY + innerHeight, Math.max(scrollY + NAV_HEIGHT, y));
      scale *= 1 - 0.25 * Math.min(1, ball.age / FLIGHT_TIME);
      if (ball.age >= FLIGHT_TIME || ball.x !== x || ball.y !== y
        || (ball.age >= CLEAR_TIME && overCard(ball.x, ball.y))) {
        splatter(ball.x, ball.y, Math.min(MAX_SPLAT, scale));
        shatter(ball.x, ball.y, scale, ball.vx, ball.vy);
        removeBall(ball);
        return;
      }
    } else if (ball.age > REST_SECONDS) {
      ball.area *= Math.exp(-dt * 0.6);
      if (scale < MIN_BALL) {
        removeBall(ball);
        return;
      }
    }

    ball.mesh.scale.setScalar(scale);
    ball.mesh.position.set(ball.x, -ball.y, 160);
    const grip = Math.max(18, scale);
    ball.handle.style.width = `${grip * 2}px`;
    ball.handle.style.height = `${grip * 2}px`;
    ball.handle.style.transform = `translate(${ball.x - grip}px,${ball.y - grip}px)`;
  }

  function stepChips(dt: number): void {
    chips = chips.filter((chip) => {
      const previousY = chip.y;
      chip.age += dt;
      chip.vy += GRAVITY * dt;
      chip.x += chip.vx * dt;
      chip.y += chip.vy * dt;
      if (chip.age >= 2) return false;
      const cap = capUnder(chip.x, previousY, chip.y);
      if (!cap) return true;
      settle(cap, chip.x, Math.min(5, chip.r * 0.5), 2);
      if (chip.r > 7) cap.motion?.nudge(chip.x, chip.r);
      return false;
    });
    chipMesh.count = chips.length;
    chips.forEach((chip, i) => {
      const r = chip.r * Math.min(1, (2 - chip.age) * 2);
      const angle = chip.tumble * (2 + chip.age * 1.6);
      turn.set(angle, angle * 0.7, chip.tumble * 2);
      matrix.makeRotationFromEuler(turn);
      matrix.scale(size.set(r * (1 + chip.tumble * 0.09), r, r)).setPosition(chip.x, -chip.y, 100);
      chipMesh.setMatrixAt(i, matrix);
    });
    chipMesh.instanceMatrix.needsUpdate = true;
  }

  function stepSplats(dt: number): void {
    for (const splat of splats) {
      splat.age += dt;
      const melt = Math.max(0, splat.age - 1.5) / (SPLAT_LIFE - 1.5);
      if (melt >= 1) {
        splat.group.removeFromParent();
        splats.delete(splat);
        continue;
      }
      const pop = Math.min(1, 0.6 + splat.age * 6);
      splat.group.scale.setScalar(pop * (1 - melt ** 2));
      splat.group.position.y = -(splat.y + melt * melt * 46);
    }
  }

  function frame(dt: number): void {
    if (balls.size || chips.length || splats.size) {
      for (const ball of balls) stepBall(ball, dt);
      stepChips(dt);
      stepSplats(dt);
      needsRender = true;
    }
    if (!still) {
      sinceSnowfall += dt;
      if (sinceSnowfall >= SNOWFALL_STEP) {
        accumulate(sinceSnowfall);
        sinceSnowfall = 0;
      }
    }
    for (const cap of caps.values()) {
      if (cap.dirty && (cap.visible || still)) shapeCap(cap);
      if (cap.visible && !still && cap.motion?.update(dt)) {
        cap.rig.matrix.copy(cap.motion.pose);
        cap.rig.matrixWorldNeedsUpdate = true;
        needsRender = true;
      }
    }
    if (!needsRender && drawnX === scrollX && drawnY === scrollY) return;

    // The canvas scrolls with the page between frames, so snow never slides off its card.
    drawnX = scrollX;
    drawnY = scrollY;
    const top = drawnY - OVERSCAN;
    renderer.domElement.style.transform = `translate(${drawnX}px,${top}px)`;
    camera.position.x = drawnX;
    camera.position.y = -top;
    renderer.render(scene, camera);
    needsRender = false;
  }

  function setStill(value: boolean): void {
    still = value;
    layer.classList.toggle('still', value);
    if (!value) return;
    for (const cap of caps.values()) cap.motion?.rest();
  }

  renderer.domElement.addEventListener('webglcontextrestored', () => { needsRender = true; });
  addEventListener('resize', () => {
    // A growing mobile viewport is covered by the overscan.
    if (document.documentElement.clientWidth !== viewWidth
      || Math.abs(innerHeight + OVERSCAN * 2 - viewHeight) >= 120) resize();
    sync();
  });

  layer.classList.toggle('still', still);
  resize();
  sync();
  setInterval(sync, 1000);
  return { land, frame, setStill };
}
