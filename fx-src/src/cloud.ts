import {
  BufferAttribute,
  BufferGeometry,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three';

const GRID = 170;
/** Canvas size relative to the photo, leaving room for points to fly out. */
const SPREAD = 2.1;
const DISTANCE = 900;
const MORPH_SECONDS = 0.9;

const vertexShader = /* glsl */ `
  attribute float lumA;
  attribute float lumB;
  attribute vec3 seed;
  uniform float uTime, uMorph, uScatter, uShock, uGlitch, uSize, uPixel;
  uniform vec2 uPointer;
  varying float vLum;
  varying float vHeat;
  varying float vAlpha;

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

  void main() {
    float lum = mix(lumA, lumB, smoothstep(seed.x * 0.4, 0.6 + seed.x * 0.4, uMorph));
    vec3 p = position * uSize;
    p.z = (lum - 0.35) * uSize * 0.24;
    vec3 away = normalize(seed - 0.5 + 0.0001);

    // Slices of the image jump sideways.
    float tick = floor(uTime * 14.0);
    float band = floor(position.y * 22.0);
    float jump = step(0.72, hash(band + tick)) * (hash(band * 3.7 + tick) - 0.5) * uGlitch;
    p.x += jump * uSize * 0.5;

    vec2 gap = p.xy - uPointer;
    float push = 1.0 - smoothstep(0.0, uSize * 0.17, length(gap));
    p.xy += normalize(gap + 0.001) * push * push * uSize * 0.07;
    p.z += push * uSize * 0.18 * seed.z;

    float burst = sin(uMorph * 3.14159) * 0.16 + uShock * (0.25 + seed.y * 0.75);
    p += away * burst * uSize;

    // Breaks up from the bottom as the page scrolls.
    float loose = smoothstep(0.0, 0.7, uScatter * 1.7 - (position.y + 0.5) * 0.7);
    p += away * loose * uSize * 0.7;
    p.y -= loose * seed.z * uSize * 0.5;

    p.xy += vec2(sin(uTime * 1.1 + seed.x * 40.0), cos(uTime * 0.9 + seed.y * 40.0)) * 0.6;

    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = uPixel * (0.75 + lum * 0.6) * ${DISTANCE}.0 / -view.z;

    vec2 edge = abs(gl_Position.xy / gl_Position.w);
    vLum = lum;
    vHeat = clamp(push * 0.7 + abs(jump) * 3.0 + uShock + loose * 0.6, 0.0, 1.0);
    vAlpha = smoothstep(0.04, 0.2, lum) * (1.0 - loose * 0.85)
      * (1.0 - smoothstep(0.8, 1.0, max(edge.x, edge.y)));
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
    .portrait-cloud{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);pointer-events:none}
    .profile-pic-wrapper.has-cloud .profile-pic{opacity:0!important}
    .profile-pic-wrapper.has-cloud .profile-arrow{z-index:1}
  `;
  document.head.append(style);
  host.append(canvas);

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
    uScatter: { value: 0 },
    uShock: { value: 1 },
    uGlitch: { value: 0 },
    uSize: { value: 1 },
    uPixel: { value: 1 },
    uPointer: { value: new Vector2(1e4, 1e4) },
  };
  const points = new Points(geometry, new ShaderMaterial({
    uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false,
  }));
  points.frustumCulled = false;
  const scene = new Scene();
  scene.add(points);
  const camera = new PerspectiveCamera(1, 1, 10, DISTANCE * 3);
  camera.position.z = DISTANCE;

  function resize(): void {
    const photo = host.querySelector<HTMLElement>('.profile-pic');
    if (!photo) return;
    const size = photo.offsetWidth;
    const extent = Math.round(size * SPREAD);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(extent, extent);
    // One world unit is one CSS pixel at z = 0.
    camera.fov = (2 * Math.atan(extent / 2 / DISTANCE) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    uniforms.uSize.value = size;
    uniforms.uPixel.value = (size / GRID) * 1.15 * dpr;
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
  host.addEventListener('pointerdown', (event) => {
    if (!(event.target as Element).closest('button')) uniforms.uShock.value = 1;
  });

  const goal = new Vector2();
  let frameId = 0;
  let last = 0;
  let nextGlitch = 3;

  function frame(now: number): void {
    frameId = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    const u = uniforms;
    u.uTime.value += dt;
    u.uMorph.value = Math.min(1, u.uMorph.value + dt / MORPH_SECONDS);
    u.uShock.value *= Math.exp(-dt * 2.6);
    u.uScatter.value = Math.min(1, scrollY / (innerHeight * 0.75));

    u.uGlitch.value *= Math.exp(-dt * 7);
    if (u.uTime.value > nextGlitch) {
      u.uGlitch.value = 0.5 + Math.random() * 0.5;
      nextGlitch = u.uTime.value + 2.5 + Math.random() * 5;
    }

    const box = canvas.getBoundingClientRect();
    const px = pointer.x - (box.left + box.width / 2);
    const py = box.top + box.height / 2 - pointer.y;
    const target = u.uPointer.value;
    if (!pointer.active) target.set(1e4, 1e4);
    else if (target.x > 9e3) target.set(px, py);
    else target.lerp(goal.set(px, py), 1 - Math.exp(-dt * 14));

    const ease = 1 - Math.exp(-dt * 5);
    const turnY = pointer.active
      ? Math.max(-1, Math.min(1, (px / innerWidth) * 2)) * 0.3
      : Math.sin(u.uTime.value * 0.5) * 0.2;
    const turnX = pointer.active ? Math.max(-1, Math.min(1, (-py / innerHeight) * 2)) * 0.2 : 0;
    points.rotation.y += (turnY - points.rotation.y) * ease;
    points.rotation.x += (turnX - points.rotation.x) * ease;
    renderer.render(scene, camera);
  }

  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frameId);
    if (!entry!.isIntersecting) return;
    last = performance.now();
    frameId = requestAnimationFrame(frame);
  }).observe(canvas);

  resize();
  addEventListener('resize', resize);
  new MutationObserver(syncPhoto)
    .observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  syncPhoto();
}
