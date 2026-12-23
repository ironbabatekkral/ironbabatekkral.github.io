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
/** Face size in the top bar, where it goes when there is no free margin. */
const BAR_FACE = 58;
const BAR_TEXT = 150;
const BAR_GAP = 10;

const TEXT_COLS = 220;
const TEXT_ROWS = 64;
const TEXT_FONT = '"JetBrains Mono", monospace';
/** Seconds a line stays up, and the pause before the next one. */
const TEXT_SHOWN = 5.5;
const TEXT_PAUSE = 2.2;

interface Stop {
  /** Section id. */
  id: string;
  side: 'photo' | 'left' | 'right';
  lines: string[];
}

const HOME: Stop = {
  id: 'hero',
  side: 'photo',
  lines: ['çok mu ilgini çekti?', 'bakma öyle', 'tıklasana', 'hâlâ bakıyorsun', 'aşağı in, gelirim'],
};
/** Where the face waits while each section is on screen, and what it says there. */
const STOPS: readonly Stop[] = [
  { id: 'about', side: 'right', lines: ['peşindeyim', 'okuyor musun gerçekten?'] },
  { id: 'skills', side: 'left', lines: ['burada da varım', 'say bakalım'] },
  { id: 'projects', side: 'right', lines: ['üçünü göremezsin', 'kodu kurcala'] },
  { id: 'timeline', side: 'left', lines: ['geçmişi mi kurcalıyorsun?', 'karta tıkla'] },
  { id: 'contact', side: 'right', lines: ['yazacak mısın?', 'buraya kadar geldin'] },
];
const HIT_LINES = ['acıdı', 'yapma', 'toplanıyorum', 'bir daha dene'];

const vertexShader = /* glsl */ `
  attribute float lumA;
  attribute float lumB;
  attribute vec3 seed;
  uniform float uTime, uMorph, uTravel, uShock, uGlitch, uLag, uDpr, uCols, uBands;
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
    float band = floor(position.y * uBands);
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
    // Down to one device pixel, so a small face keeps its eyes.
    gl_PointSize = max(1.0, size / uCols * 1.15 * uDpr * (0.75 + lum * 0.6)
      * ${DISTANCE}.0 / -view.z);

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

/** Brightness per grid cell of a short text, on two lines when `wrap` is set. */
function drawText(text: string, wrap: boolean): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = TEXT_COLS;
  canvas.height = TEXT_ROWS;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const lines = [text];
  if (wrap && text.includes(' ')) {
    // Breaks at the space nearest the middle.
    const middle = text.length / 2;
    let split = -1;
    for (let i = text.indexOf(' '); i !== -1; i = text.indexOf(' ', i + 1)) {
      if (split === -1 || Math.abs(i - middle) < Math.abs(split - middle)) split = i;
    }
    lines.splice(0, 1, text.slice(0, split), text.slice(split + 1));
  }
  ctx.font = `700 100px ${TEXT_FONT}`;
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
  const size = Math.min(26, ((TEXT_COLS - 6) / widest) * 100);
  ctx.font = `700 ${size}px ${TEXT_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  lines.forEach((line, i) => {
    ctx.fillText(line, TEXT_COLS / 2, TEXT_ROWS / 2 + (i - (lines.length - 1) / 2) * size * 1.2);
  });
  const { data } = ctx.getImageData(0, 0, TEXT_COLS, TEXT_ROWS);
  return Float32Array.from({ length: TEXT_COLS * TEXT_ROWS }, (_, i) => data[i * 4 + 3]! / 255);
}

/** A grid of points that takes the shape of a brightness map and can dissolve into another one. */
class Swarm {
  readonly uniforms = {
    uTime: { value: 0 },
    uMorph: { value: 1 },
    uTravel: { value: 1 },
    uShock: { value: 0 },
    uGlitch: { value: 0 },
    uLag: { value: 0 },
    uDpr: { value: 1 },
    uCols: { value: 1 },
    uBands: { value: 1 },
    uPointer: { value: new Vector2(1e5, 1e5) },
    uFrom: { value: new Vector4() },
    uTo: { value: new Vector4() },
    uTurn: { value: new Matrix3() },
  };
  readonly points: Points;
  private readonly lumA: BufferAttribute;
  private readonly lumB: BufferAttribute;

  constructor(cols: number, rows: number, bands: number) {
    const count = cols * rows;
    const position = new Float32Array(count * 3);
    const seed = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      position[i * 3] = ((i % cols) + 0.5) / cols - 0.5;
      position[i * 3 + 1] = (rows / 2 - Math.floor(i / cols) - 0.5) / cols;
      for (let k = 0; k < 3; k++) seed[i * 3 + k] = Math.random();
    }
    this.lumA = new BufferAttribute(new Float32Array(count), 1);
    this.lumB = new BufferAttribute(new Float32Array(count), 1);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('seed', new BufferAttribute(seed, 3));
    geometry.setAttribute('lumA', this.lumA);
    geometry.setAttribute('lumB', this.lumB);
    this.uniforms.uCols.value = cols;
    this.uniforms.uBands.value = bands;
    this.points = new Points(geometry, new ShaderMaterial({
      uniforms: this.uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false,
    }));
    this.points.frustumCulled = false;
  }

  /** Takes the shape of a new brightness map; null dissolves into nothing. */
  become(lum: Float32Array | null): void {
    this.lumA.copyArray(this.lumB.array);
    if (lum) this.lumB.copyArray(lum);
    else this.lumB.array.fill(0);
    this.lumA.needsUpdate = true;
    this.lumB.needsUpdate = true;
    this.uniforms.uMorph.value = 0;
  }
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
    .portrait-cloud.in-bar{z-index:901}
    .has-cloud .profile-pic,.has-cloud+.profile-photo-caption{opacity:0}
    @media print{.portrait-cloud{display:none}.has-cloud .profile-pic,.has-cloud+.profile-photo-caption{opacity:1}}
  `;
  document.head.append(style);
  document.body.append(canvas);

  const face = new Swarm(GRID, GRID, 22);
  const text = new Swarm(TEXT_COLS, TEXT_ROWS, 60);
  face.uniforms.uShock.value = 1;
  const photo = host.querySelector<HTMLImageElement>('.profile-pic')!;
  const caption = host.nextElementSibling as HTMLElement;
  const scene = new Scene();
  scene.add(face.points, text.points);
  const camera = new PerspectiveCamera(1, 1, 10, DISTANCE * 3);
  camera.position.z = DISTANCE;
  let width = 0;
  let height = 0;
  let margin = 0;
  /** Beside the content if it fits there, otherwise in the top bar. */
  let roomy = true;
  const logo = document.querySelector<HTMLElement>('.nav-logo')!;

  function resize(): void {
    width = document.documentElement.clientWidth;
    height = innerHeight;
    margin = (width - CONTENT_WIDTH) / 2;
    roomy = margin >= ROOMY_MARGIN;
    canvas.classList.toggle('in-bar', !roomy);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    face.uniforms.uDpr.value = dpr;
    text.uniforms.uDpr.value = dpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    // One world unit is one CSS pixel at z = 0.
    camera.fov = (2 * Math.atan(height / 2 / DISTANCE) * 180) / Math.PI;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  /** Fills in where the face and its text belong at a stop: x, y, size, opacity. */
  function locate({ side }: Stop, out: Vector4, textOut: Vector4): void {
    if (side === 'photo') {
      const box = photo.getBoundingClientRect();
      const below = caption.getBoundingClientRect();
      const x = box.left + box.width / 2 - width / 2;
      out.set(x, height / 2 - box.top - box.height / 2, photo.offsetWidth, 1);
      textOut.set(x, height / 2 - below.top - below.height / 2, Math.min(380, width - 40), 1);
      return;
    }
    const sign = side === 'left' ? -1 : 1;
    if (roomy) {
      const size = Math.min(360, margin * 1.04);
      const x = sign * (width / 2 - margin / 2);
      const y = height / 2 - NAV_HEIGHT - Math.max(size / 2 + 16, height * 0.24);
      out.set(x, y, size, 0.9);
      textOut.set(x, y - size * 0.57, size, 0.95);
      return;
    }
    // The free stretch of the bar runs from the logo to the links or the menu button.
    const bar = logo.getBoundingClientRect();
    let end = width;
    for (let el = logo.nextElementSibling; el; el = el.nextElementSibling) {
      const box = el.getBoundingClientRect();
      if (box.width > 0) end = Math.min(end, box.left);
    }
    const start = bar.right + BAR_GAP;
    end -= BAR_GAP;
    const words = Math.max(0, Math.min(BAR_TEXT, end - start - BAR_FACE - BAR_GAP));
    const x = sign < 0 ? start + BAR_FACE / 2 : end - BAR_FACE / 2;
    const y = height / 2 - bar.top - bar.height / 2;
    out.set(x - width / 2, y, BAR_FACE, 1);
    textOut.set(x - width / 2 - sign * (BAR_FACE / 2 + BAR_GAP + words / 2), y, words, words > 90 ? 1 : 0);
  }

  function wantedStop(): Stop {
    const box = host.getBoundingClientRect();
    // In front of the bar it has to leave before the photo slides over the logo.
    if ((roomy ? box.top + box.height / 2 - 20 : box.top) > NAV_HEIGHT) return HOME;
    let wanted = STOPS[0]!;
    for (const stop of STOPS) {
      const section = document.getElementById(stop.id);
      if (section && section.getBoundingClientRect().top < height * 0.55) wanted = stop;
    }
    return wanted;
  }

  let line = 0;
  let speaking = false;
  let nextWords = 1.6;

  function say(words: string): void {
    text.become(drawText(words, to.side !== 'photo'));
    speaking = true;
    nextWords = TEXT_SHOWN;
  }

  function talk(dt: number): void {
    nextWords -= dt;
    if (nextWords > 0) return;
    if (speaking) {
      text.become(null);
      speaking = false;
      nextWords = TEXT_PAUSE;
    } else {
      say(to.lines[line % to.lines.length]!);
      line++;
    }
  }

  /** Fades the square photo out towards a circle. */
  function mask(lum: Float32Array): Float32Array {
    for (let i = 0; i < lum.length; i++) {
      const r = Math.hypot((i % GRID) + 0.5 - GRID / 2, Math.floor(i / GRID) + 0.5 - GRID / 2) / GRID;
      lum[i] = lum[i]! * Math.min(1, Math.max(0, (0.5 - r) / 0.05));
    }
    return lum;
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
    const { uTo, uShock } = face.uniforms;
    if ((event.target as Element).closest('a,button,input,[class^="snowpack"]')) return;
    const dx = event.clientX - width / 2 - uTo.value.x;
    const dy = height / 2 - event.clientY - uTo.value.y;
    if (Math.hypot(dx, dy) > uTo.value.z / 2) return;
    uShock.value = 1;
    say(HIT_LINES[Math.floor(Math.random() * HIT_LINES.length)]!);
  });

  const goal = new Vector2();
  const look = new Euler();
  const turn = new Matrix4();
  let from = HOME;
  let to = HOME;
  let last = performance.now();
  let lastScroll = scrollY;
  let nextGlitch = 3;

  function frame(now: number): void {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const u = face.uniforms;
    const t = text.uniforms;
    u.uTime.value += dt;
    u.uMorph.value = Math.min(1, u.uMorph.value + dt / MORPH_SECONDS);
    t.uMorph.value = Math.min(1, t.uMorph.value + dt / MORPH_SECONDS);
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
      // Falls silent for the trip and speaks up on arrival.
      if (speaking) text.become(null);
      speaking = false;
      line = 0;
      nextWords = TRAVEL_SECONDS * 0.8;
    }
    locate(from, u.uFrom.value, t.uFrom.value);
    locate(to, u.uTo.value, t.uTo.value);
    talk(dt);

    const scrolled = scrollY - lastScroll;
    lastScroll = scrollY;
    const reach = to === HOME ? 0 : roomy ? 220 : 26;
    const pull = Math.max(-reach, Math.min(reach, (scrolled / dt) * 0.09));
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
    t.uTime.value = u.uTime.value;
    t.uTravel.value = u.uTravel.value;
    t.uGlitch.value = u.uGlitch.value * 0.4;
    t.uLag.value = u.uLag.value;
    t.uPointer.value.copy(target);
    t.uTurn.value.copy(u.uTurn.value);
    renderer.render(scene, camera);
  }

  resize();
  addEventListener('resize', resize);
  // Canvas text needs the web font up front, Turkish letters included.
  const letters = [HOME, ...STOPS].flatMap((stop) => stop.lines).concat(HIT_LINES).join('');
  void Promise.all([
    loadImage(photo.src),
    document.fonts.load(`700 26px ${TEXT_FONT}`, letters),
  ]).then(([image]) => {
    face.become(mask(sample(image)));
    host.classList.add('has-cloud');
    last = performance.now();
    requestAnimationFrame(frame);
  });
}
