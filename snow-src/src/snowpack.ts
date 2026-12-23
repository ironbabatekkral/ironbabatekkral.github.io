import {
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  DynamicDrawUsage,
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

// World units are CSS pixels in document space, with y negated because three.js points it up.

const LEDGES = '.tilt-card:not(.profile-card)';
const GROUND = '.site-footer';
const COL = 4;
const ROWS = 8;
const RADIUS = 10;
const OVERSCAN = 160;
const GRAVITY = 1700;
const MAX_BALL = 42;
const MIN_BALL = 5;
const PACKING = 1.8;
const THROW_SPEED = 260;
const FLIGHT_TIME = 0.5;
const SPLAT_LIFE = 5;
const MAX_CHIPS = 240;

interface Profile {
  /** Resting snow depth. */
  base: number;
  max: number;
  /** Grab area above and below the surface's edge. */
  above: number;
  below: number;
  /** Lies along the bottom of the element, instead of on its top edge. */
  ground: boolean;
}

const CARD: Profile = { base: 5, max: 14, above: 16, below: 8, ground: false };
const FOOTER: Profile = { base: 38, max: 72, above: 54, below: 0, ground: true };

interface Cap {
  profile: Profile;
  mesh: Mesh<BufferGeometry, MeshLambertMaterial>;
  strip: HTMLDivElement;
  left: number;
  top: number;
  w: number;
  snow: Float32Array;
  ripple: Float32Array;
  grow: number;
  visible: boolean;
  dirty: boolean;
}

interface Ball {
  mesh: Mesh;
  x: number;
  y: number;
  vx: number;
  vy: number;
  area: number;
  age: number;
  state: 'held' | 'dropped' | 'thrown';
}

interface Chip {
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

function lumpyBall(): BufferGeometry {
  const source = new IcosahedronGeometry(1, 6);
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

export function createSnowpack(): Snowpack {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0, 0);

  const style = document.createElement('style');
  style.textContent = `
    .snowpack{position:absolute;top:0;left:0;width:100%;overflow:clip;z-index:800;pointer-events:none}
    .snowpack canvas{position:absolute;top:0;left:0;will-change:transform}
    .snowpack-strip{position:absolute;pointer-events:auto;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
    .snowpack-strip:active{cursor:grabbing}
    .snowpack.still .snowpack-strip,.snowpack.still .snowpack-hint{display:none}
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
  const chipMesh = new InstancedMesh(new IcosahedronGeometry(1, 1), material, MAX_CHIPS);
  chipMesh.instanceMatrix.setUsage(DynamicDrawUsage);
  chipMesh.frustumCulled = false;
  chipMesh.count = 0;
  scene.add(chipMesh);

  const caps = new Map<HTMLElement, Cap>();
  const balls = new Set<Ball>();
  const splats = new Set<Splat>();
  let chips: Chip[] = [];
  let held: Ball | null = null;
  let still = false;
  let needsRender = true;
  let viewWidth = 0;
  let viewHeight = 0;
  let drawnX = NaN;
  let drawnY = NaN;
  const matrix = new Matrix4();
  const spinAxis = new Vector3();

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

  function buildCap(cap: Cap, w: number): void {
    const cols = Math.ceil(w / COL) + 1;
    const a = Math.random() * 6;
    const b = Math.random() * 6;
    cap.w = w;
    cap.ripple = Float32Array.from({ length: cols }, (_, i) =>
      1 + Math.sin(i * 0.19 + a) * 0.3 + Math.sin(i * 0.47 + b) * 0.2);
    const stretch = cap.profile.ground ? 0.3 : 1;
    cap.snow = Float32Array.from({ length: cols }, (_, i) =>
      cap.profile.base
        * (1 + Math.sin(i * 0.09 * stretch + b) * 0.32 + Math.sin(i * 0.23 * stretch + a) * 0.18));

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
      const depth = cap.snow[i]! * cap.grow * taper;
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
    scene.remove(cap.mesh);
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
        strip.addEventListener('pointerdown', grab);
        layer.append(strip);
        cap = {
          profile,
          mesh: new Mesh(new BufferGeometry(), material),
          strip,
          left: NaN,
          top: NaN,
          w: 0,
          snow: new Float32Array(),
          ripple: new Float32Array(),
          grow: still ? 1 : 0,
          visible: false,
          dirty: true,
        };
        scene.add(cap.mesh);
        caps.set(card, cap);
        visibility.observe(card);
      }
      if (cap.w !== w) {
        buildCap(cap, w);
        cap.strip.style.width = `${w}px`;
      }
      if (cap.left !== left || cap.top !== top) {
        cap.left = left;
        cap.top = top;
        cap.mesh.position.set(left, -top, 0);
        cap.strip.style.left = `${left}px`;
        cap.strip.style.top = `${top - profile.above}px`;
        needsRender = true;
      }
      first ??= cap;

      // Dug-out snow slowly returns.
      if (!still && cap.visible) {
        for (let i = 0; i < cap.snow.length; i++) {
          if (cap.snow[i]! >= profile.base * 0.5) continue;
          cap.snow[i] = cap.snow[i]! + profile.base * 0.024;
          cap.dirty = true;
        }
      }
    }
    if (first) {
      hint.style.left = `${first.left + first.w}px`;
      hint.style.top = `${first.top}px`;
    }
    hint.hidden = first === null;
  }

  function surfaceAt(cap: Cap, x: number): number {
    const i = Math.min(cap.snow.length - 1, Math.max(0, Math.round((x - cap.left) / COL)));
    return cap.top - cap.snow[i]! * cap.grow;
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
    settle(cap, x, r * 0.5, 2);
    return true;
  }

  function radiusOf(ball: Ball): number {
    return Math.sqrt(ball.area / Math.PI);
  }

  function burst(x: number, y: number, r: number, vx: number, vy: number): void {
    const count = Math.min(MAX_CHIPS - chips.length, Math.round(8 + r * 0.9));
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * (110 + r * 5);
      chips.push({
        x,
        y,
        vx: vx * 0.12 + Math.cos(angle) * speed,
        vy: vy * 0.08 + Math.sin(angle) * speed - 90,
        r: 1 + Math.random() * r * 0.14,
        age: 0,
      });
    }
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
    scene.add(group);
    splats.add({ group, y, age: 0 });
  }

  function grab(event: PointerEvent): void {
    if (still || held || event.button !== 0) return;
    event.preventDefault();
    const strip = event.currentTarget as HTMLDivElement;
    const mesh = new Mesh(ballGeometry, material);
    scene.add(mesh);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    trail = [];
    const ball: Ball = {
      mesh,
      x: pointer.x + scrollX,
      y: pointer.y + scrollY,
      vx: 0,
      vy: 0,
      area: Math.PI * MIN_BALL * MIN_BALL,
      age: 0,
      state: 'held',
    };
    held = ball;
    balls.add(ball);
    hint.classList.add('done');

    const move = (e: PointerEvent): void => {
      if (e.pointerId !== event.pointerId) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      while (trail.length > 2 && e.timeStamp - trail[0]!.t > 90) trail.shift();
    };
    // Fires after pointerup, pointercancel, and removal of the strip alike.
    const release = (e: PointerEvent): void => {
      if (e.pointerId !== event.pointerId) return;
      strip.removeEventListener('pointermove', move);
      strip.removeEventListener('lostpointercapture', release);
      held = null;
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
        ball.state = speed > THROW_SPEED ? 'thrown' : 'dropped';
      } else {
        ball.state = 'dropped';
      }
      ball.age = 0;
    };
    strip.addEventListener('pointermove', move);
    strip.addEventListener('lostpointercapture', release);
    strip.setPointerCapture(event.pointerId);
  }

  function gather(ball: Ball, dt: number): void {
    const r = radiusOf(ball);
    if (r >= MAX_BALL) return;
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
    balls.delete(ball);
  }

  function stepBall(ball: Ball, dt: number): void {
    const previousX = ball.x;
    const previousY = ball.y;
    ball.age += dt;
    let scale = radiusOf(ball);

    if (ball.state === 'held') {
      ball.x = pointer.x + scrollX;
      ball.y = pointer.y + scrollY;
      gather(ball, dt);
      scale = radiusOf(ball);
    } else {
      ball.vy += GRAVITY * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.state === 'thrown') {
        // Shrinks as it flies away from the viewer, then hits the page.
        scale *= 1 - 0.35 * Math.min(1, ball.age / FLIGHT_TIME);
        if (ball.age >= FLIGHT_TIME) {
          splatter(ball.x, ball.y, scale);
          burst(ball.x, ball.y, scale, ball.vx, ball.vy);
          removeBall(ball);
          return;
        }
      } else {
        const cap = capUnder(ball.x, previousY + scale, ball.y + scale);
        if (cap) {
          settle(cap, ball.x, Math.min(cap.profile.max, scale * 0.6), Math.max(2, scale / COL));
          burst(ball.x, ball.y + scale * 0.5, scale, 0, 0);
          removeBall(ball);
          return;
        }
        if (ball.y - scrollY > innerHeight + OVERSCAN) {
          removeBall(ball);
          return;
        }
      }
    }

    const dx = ball.x - previousX;
    const dy = ball.y - previousY;
    const distance = Math.hypot(dx, dy);
    if (distance > 0) {
      spinAxis.set(dy / distance, dx / distance, 0);
      ball.mesh.rotateOnWorldAxis(spinAxis, distance / scale);
    }
    ball.mesh.scale.setScalar(scale);
    ball.mesh.position.set(ball.x, -ball.y, 60);
  }

  function stepChips(dt: number): void {
    chips = chips.filter((chip) => {
      const previousY = chip.y;
      chip.age += dt;
      chip.vy += GRAVITY * 0.55 * dt;
      chip.x += chip.vx * dt;
      chip.y += chip.vy * dt;
      return chip.age < 2 && !land(chip.x, previousY, chip.y, chip.r);
    });
    chipMesh.count = chips.length;
    chips.forEach((chip, i) => {
      const r = chip.r * Math.min(1, (2 - chip.age) * 2);
      matrix.makeScale(r, r, r).setPosition(chip.x, -chip.y, 40);
      chipMesh.setMatrixAt(i, matrix);
    });
    chipMesh.instanceMatrix.needsUpdate = true;
  }

  function stepSplats(dt: number): void {
    for (const splat of splats) {
      splat.age += dt;
      const melt = Math.max(0, splat.age - 1.5) / (SPLAT_LIFE - 1.5);
      if (melt >= 1) {
        scene.remove(splat.group);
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
    for (const cap of caps.values()) {
      if (cap.visible && cap.grow < 1) {
        cap.grow = Math.min(1, cap.grow + dt / 2.5);
        cap.dirty = true;
      }
      if (cap.dirty && (cap.visible || still)) shapeCap(cap);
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
    for (const cap of caps.values()) {
      cap.grow = 1;
      cap.dirty = true;
    }
  }

  renderer.domElement.addEventListener('webglcontextrestored', () => { needsRender = true; });
  addEventListener('resize', () => {
    // A growing mobile viewport is covered by the overscan.
    if (document.documentElement.clientWidth !== viewWidth
      || Math.abs(innerHeight + OVERSCAN * 2 - viewHeight) >= 120) resize();
    sync();
  });

  resize();
  sync();
  setInterval(sync, 1000);
  return { land, frame, setStill };
}
