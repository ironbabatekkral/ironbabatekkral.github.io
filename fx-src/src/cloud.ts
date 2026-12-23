import {
  BufferAttribute,
  BufferGeometry,
  Euler,
  Matrix3,
  Matrix4,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector4,
  WebGLRenderer,
} from 'three';

// World units are CSS pixels, with the origin in the middle of the viewport and y up.

const GRID = 170;
const DISTANCE = 2400;
const MORPH_SECONDS = 0.9;
const TRAVEL_SECONDS = 1.7;
/** A trip that is already out of date finishes this many times faster. */
const HURRY = 3;
const CONTENT_WIDTH = 1064;
/** Side margin from which the face fits beside the content instead of behind it. */
const ROOMY_MARGIN = 110;
const NAV_HEIGHT = 68;

type Side = 'photo' | 'left' | 'right';

/** Where the face waits while each section is on screen. */
const STOPS: readonly (readonly [string, Side])[] = [
  ['about', 'right'],
  ['skills', 'left'],
  ['projects', 'right'],
  ['timeline', 'left'],
  ['contact', 'right'],
];

const vertexShader = /* glsl */ `
  attribute float lumA;
  attribute float lumB;
  attribute vec3 seed;
  uniform float uTime, uMorph, uTravel, uShock, uGlitch, uLag, uDpr;
  uniform vec2 uPointer;
  uniform vec4 uFrom, uTo; // x, y, size, opacity
  uniform mat3 uTurn;
  varying float vLum;
  varying float vHeat;
  varying float vAlpha;

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

  void main() {
    float lum = mix(lumA, lumB, smoothstep(seed.x * 0.4, 0.6 + seed.x * 0.4, uMorph));

    // Points leave one by one, so the face streams across instead of sliding.
    float t = smoothstep(seed.y * 0.5, 0.5 + seed.y * 0.5, uTravel);
    float flight = sin(t * 3.14159);
    vec4 place = mix(uFrom, uTo, t);
    float size = place.z;

    vec3 p = position * size;
    p.z = (lum - 0.35) * size * 0.24;
    vec3 away = normalize(seed - 0.5 + 0.0001);

    // Slices of the image jump sideways.
    float tick = floor(uTime * 14.0);
    float band = floor(position.y * 22.0);
    float jump = step(0.72, hash(band + tick)) * (hash(band * 3.7 + tick) - 0.5) * uGlitch;
    p.x += jump * size * 0.5;

    p += away * (sin(uMorph * 3.14159) * 0.16 + uShock * (0.25 + seed.y * 0.75)) * size;
    p = uTurn * p;
    p.xy += place.xy;

    float swirl = t * 6.0 + seed.x * 6.28;
    p.xy += vec2(cos(swirl), sin(swirl)) * flight * (30.0 + seed.z * 120.0);
    p.y += (seed.x - 0.5) * flight * 160.0;

    // Scrolling pulls loose points along; they catch up when it stops.
    p.y += uLag * seed.z * seed.z;

    vec2 gap = p.xy - uPointer;
    float push = 1.0 - smoothstep(0.0, size * 0.17, length(gap));
    p.xy += normalize(gap + 0.001) * push * push * size * 0.07;
    p.z += push * size * 0.18 * seed.z;

    p.xy += vec2(sin(uTime * 1.1 + seed.x * 40.0), cos(uTime * 0.9 + seed.y * 40.0)) * 0.6;

    vec4 view = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = max(1.0, size / ${GRID}.0 * 1.15) * uDpr * (0.75 + lum * 0.6)
      * ${DISTANCE}.0 / -view.z;

    vLum = lum;
    vHeat = clamp(push * 0.7 + abs(jump) * 3.0 + uShock + flight * 0.7 + abs(uLag) * seed.z * 0.006, 0.0, 1.0);
    vAlpha = smoothstep(0.04, 0.2, lum) * place.w * (1.0 - flight * 0.45);
  }
`;

const fragmentShader = /* glsl */ `
  varying float vLum;
  varying float vHeat;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = vAlpha * (1.0 - smoothstep(0.38, 0.5, d));
    if (alpha < 0.01) discard;
    vec3 blood = vec3(0.62, 0.02, 0.03);
    vec3 bone = vec3(0.96, 0.93, 0.92);
    vec3 color = mix(blood * (0.45 + vLum), bone, smoothstep(0.22, 0.62, vLum));
    color = mix(color, vec3(1.0, 0.16, 0.14), vHeat * 0.75);
    gl_FragColor = vec4(color, alpha);
  }
`;

function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = src;
  return image.decode().then(() => image);
}

/** Brightness per grid cell, contrast-stretched so dark photos still read. */
function sample(image: HTMLImageElement): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = GRID;
  canvas.height = GRID;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  ctx.drawImage(
    image,
    (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side,
    0, 0, GRID, GRID,
  );
  const { data } = ctx.getImageData(0, 0, GRID, GRID);
  const lum = new Float32Array(GRID * GRID);
  for (let i = 0; i < lum.length; i++) {
    lum[i] = (data[i * 4]! * 0.299 + data[i * 4 + 1]! * 0.587 + data[i * 4 + 2]! * 0.114) / 255;
  }
  const sorted = lum.slice().sort();
  const low = sorted[Math.floor(sorted.length * 0.05)]!;
  const high = Math.max(low + 0.05, sorted[Math.floor(sorted.length * 0.98)]!);
  for (let i = 0; i < lum.length; i++) {
    lum[i] = Math.min(1, Math.max(0, (lum[i]! - low) / (high - low)));
  }
  return lum;
}

export function createCloud(host: HTMLElement): void {
  const renderer = new WebGLRenderer({ alpha: true, antialias: false });
  renderer.setClearColor(0, 0);
  const canvas = renderer.domElement;
  canvas.className = 'portrait-cloud';
  canvas.setAttribute('aria-hidden', 'true');

  const style = document.createElement('style');
  style.textContent = `
    .portrait-cloud{position:fixed;top:0;left:0;z-index:-1;pointer-events:none}
    .profile-pic-wrapper.has-cloud .profile-pic{opacity:0!important}
    @media print{.portrait-cloud{display:none}.profile-pic-wrapper.has-cloud .profile-pic{opacity:1!important}}
  `;
  document.head.append(style);
  document.body.append(canvas);

  const count = GRID * GRID;
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    position[i * 3] = ((i % GRID) + 0.5) / GRID - 0.5;
    position[i * 3 + 1] = 0.5 - (Math.floor(i / GRID) + 0.5) / GRID;
    for (let k = 0; k < 3; k++) seed[i * 3 + k] = Math.random();
  }
  const lumA = new BufferAttribute(new Float32Array(count), 1);
  const lumB = new BufferAttribute(new Float32Array(count), 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('seed', new BufferAttribute(seed, 3));
  geometry.setAttribute('lumA', lumA);
  geometry.setAttribute('lumB', lumB);

  const uniforms = {
    uTime: { value: 0 },
    uMorph: { value: 1 },
    uTravel: { value: 1 },
    uShock: { value: 1 },
    uGlitch: { value: 0 },
    uLag: { value: 0 },
    uDpr: { value: 1 },
    uPointer: { value: new Vector2(1e5, 1e5) },
    uFrom: { value: new Vector4() },
    uTo: { value: new Vector4() },
    uTurn: { value: new Matrix3() },
  };
  const points = new Points(geometry, new ShaderMaterial({
    uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false,
  }));
  points.frustumCulled = false;
  const scene = new Scene();
  scene.add(points);
  const camera = new PerspectiveCamera(1, 1, 10, DISTANCE * 3);
  camera.position.z = DISTANCE;
  let width = 0;
  let height = 0;

  function resize(): void {
    width = document.documentElement.clientWidth;
    height = innerHeight;
    uniforms.uDpr.value = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(uniforms.uDpr.value);
    renderer.setSize(width, height);
    // One world unit is one CSS pixel at z = 0.
    camera.fov = (2 * Math.atan(height / 2 / DISTANCE) * 180) / Math.PI;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  /** Fills `out` with the current place of a stop: x, y, size, opacity. */
  function locate(side: Side, out: Vector4): void {
    if (side === 'photo') {
      const box = host.getBoundingClientRect();
      const size = host.querySelector<HTMLElement>('.profile-pic')?.offsetWidth ?? 0;
      out.set(box.left + box.width / 2 - width / 2, height / 2 - box.top - box.height / 2, size, 1);
      return;
    }
    const margin = (width - CONTENT_WIDTH) / 2;
    const roomy = margin >= ROOMY_MARGIN;
    const size = roomy ? Math.min(360, margin * 1.04) : 84;
    const inset = roomy ? margin / 2 : 62;
    const drop = roomy ? Math.max(size / 2 + 16, height * 0.24) : size / 2 + 4;
    const y = height / 2 - NAV_HEIGHT - drop;
    // Without a free margin it sits small and faint above the headings, since text scrolls over it.
    out.set((side === 'left' ? -1 : 1) * (width / 2 - inset), y, size, roomy ? 0.9 : 0.5);
  }

  function wantedStop(): Side {
    const box = host.getBoundingClientRect();
    if (box.top + box.height / 2 > NAV_HEIGHT + 20) return 'photo';
    let side: Side = STOPS[0]![1];
    for (const [id, stop] of STOPS) {
      const section = document.getElementById(id);
      if (section && section.getBoundingClientRect().top < height * 0.55) side = stop;
    }
    return side;
  }

  function mask(lum: Float32Array): Float32Array {
    for (let i = 0; i < count; i++) {
      const r = Math.hypot(position[i * 3]!, position[i * 3 + 1]!);
      lum[i] = lum[i]! * Math.min(1, Math.max(0, (0.5 - r) / 0.05));
    }
    return lum;
  }

  let currentSrc = '';
  async function show(src: string): Promise<void> {
    currentSrc = src;
    try {
      const next = mask(sample(await loadImage(src)));
      if (currentSrc !== src) return;
      lumA.copyArray(lumB.array);
      lumB.copyArray(next);
      lumA.needsUpdate = true;
      lumB.needsUpdate = true;
      uniforms.uMorph.value = 0;
      host.classList.add('has-cloud');
      canvas.hidden = false;
    } catch {
      // A photo that cannot be read is shown as is.
      if (currentSrc !== src) return;
      host.classList.remove('has-cloud');
      canvas.hidden = true;
    }
  }

  function syncPhoto(): void {
    const src = host.querySelector<HTMLImageElement>('.profile-pic')?.src;
    if (src && src !== currentSrc) void show(src);
  }

  const pointer = { x: 0, y: 0, active: false };
  addEventListener('pointermove', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = event.pointerType === 'mouse' || event.buttons > 0;
  }, { passive: true });
  addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'mouse') pointer.active = false;
  });
  addEventListener('pointerdown', (event) => {
    const { uTo, uShock } = uniforms;
    if ((event.target as Element).closest('a,button,input,[class^="snowpack"]')) return;
    const dx = event.clientX - width / 2 - uTo.value.x;
    const dy = height / 2 - event.clientY - uTo.value.y;
    if (Math.hypot(dx, dy) < uTo.value.z / 2) uShock.value = 1;
  });

  const goal = new Vector2();
  const look = new Euler();
  const turn = new Matrix4();
  let from: Side = 'photo';
  let to: Side = 'photo';
  let last = performance.now();
  let lastScroll = scrollY;
  let nextGlitch = 3;

  function frame(now: number): void {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const u = uniforms;
    u.uTime.value += dt;
    u.uMorph.value = Math.min(1, u.uMorph.value + dt / MORPH_SECONDS);
    u.uShock.value *= Math.exp(-dt * 2.6);

    u.uGlitch.value *= Math.exp(-dt * 7);
    if (u.uTime.value > nextGlitch) {
      u.uGlitch.value = 0.5 + Math.random() * 0.5;
      nextGlitch = u.uTime.value + 2.5 + Math.random() * 5;
    }

    const wanted = wantedStop();
    const hurry = wanted === to ? 1 : HURRY;
    u.uTravel.value = Math.min(1, u.uTravel.value + (dt / TRAVEL_SECONDS) * hurry);
    if (u.uTravel.value === 1 && wanted !== to) {
      from = to;
      to = wanted;
      u.uTravel.value = 0;
    }
    locate(from, u.uFrom.value);
    locate(to, u.uTo.value);

    const scrolled = scrollY - lastScroll;
    lastScroll = scrollY;
    const pull = to === 'photo' ? 0 : Math.max(-220, Math.min(220, (scrolled / dt) * 0.09));
    u.uLag.value += (pull - u.uLag.value) * (1 - Math.exp(-dt * 7));

    const px = pointer.x - width / 2;
    const py = height / 2 - pointer.y;
    const target = u.uPointer.value;
    if (!pointer.active) target.set(1e5, 1e5);
    else if (target.x > 9e4) target.set(px, py);
    else target.lerp(goal.set(px, py), 1 - Math.exp(-dt * 14));

    // Looks at the pointer, or towards the page when there is none.
    const place = u.uTo.value;
    const ease = 1 - Math.exp(-dt * 5);
    const sway = Math.sin(u.uTime.value * 0.5) * 0.2;
    const turnY = pointer.active
      ? Math.max(-1, Math.min(1, ((px - place.x) / width) * 2)) * 0.42
      : sway - Math.sign(Math.round(place.x)) * 0.25;
    const turnX = pointer.active ? Math.max(-1, Math.min(1, ((place.y - py) / height) * 2)) * 0.24 : 0;
    look.y += (turnY - look.y) * ease;
    look.x += (turnX - look.x) * ease;
    u.uTurn.value.setFromMatrix4(turn.makeRotationFromEuler(look));
    renderer.render(scene, camera);
  }

  resize();
  addEventListener('resize', resize);
  new MutationObserver(syncPhoto)
    .observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  syncPhoto();
  requestAnimationFrame(frame);
}
