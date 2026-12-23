(() => {
  // Active from 1 December to 7 January, visitor's local time.
  const now = new Date();
  const month = now.getMonth();
  if (month !== 11 && !(month === 0 && now.getDate() <= 7)) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const LEDGES = ".tilt-card:not(.profile-card)";
  const SNOW = "#e9eef5";
  const COL = 4;
  const MAX_DEPTH = 10;
  const CAP_TOP = 14;
  const RADIUS = 10;
  const CAP_HEIGHT = CAP_TOP + RADIUS + 4;

  const style = document.createElement("style");
  style.textContent = `
    .snow-sky{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
    .snow-sky.over-boot{z-index:5001}
    .snow-caps{position:absolute;top:0;left:0;z-index:-1;pointer-events:none}
    .snow-caps canvas{position:absolute;opacity:0;transition:opacity .8s ease .5s}
    .snow-caps canvas.on{opacity:1}
    @media print{.snow-sky,.snow-caps{display:none}}
  `;
  document.head.append(style);

  const sky = document.createElement("canvas");
  sky.className = "snow-sky";
  const capLayer = document.createElement("div");
  capLayer.className = "snow-caps";
  for (const el of [sky, capLayer]) el.setAttribute("aria-hidden", "true");
  document.body.append(sky, capLayer);
  const ctx = sky.getContext("2d");

  let width = 0;
  let height = 0;
  let dpr = 1;
  let flakes = [];

  function spawn(flake, y) {
    const depth = Math.random() ** 1.5;
    flake.x = Math.random() * width;
    flake.y = y;
    flake.r = 1.1 + depth * 2.7;
    flake.speed = 24 + depth * 58;
    flake.sway = 6 + Math.random() * 16;
    flake.phase = Math.random() * Math.PI * 2;
    flake.alpha = 0.3 + depth * 0.55;
    return flake;
  }

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    sky.width = Math.round(width * dpr);
    sky.height = Math.round(height * dpr);
    const count = Math.round(Math.min(160, Math.max(45, (width * height) / 8000)));
    flakes = Array.from({ length: count }, () => spawn({}, Math.random() * height));
  }

  const caps = new Map();
  const visibility = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const cap = caps.get(entry.target);
      if (!cap) continue;
      cap.visible = entry.isIntersecting;
      if (cap.visible) cap.canvas.classList.add("on");
    }
  }, { threshold: 0.2 });

  // Follows the card's rounded top corners.
  function edgeY(x, w) {
    const inset = RADIUS - Math.min(x, w - x);
    return inset > 0 ? RADIUS - Math.sqrt(RADIUS * RADIUS - inset * inset) : 0;
  }

  function drawCap(cap) {
    const { canvas, w, snow } = cap;
    const c = canvas.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, CAP_HEIGHT);
    c.fillStyle = SNOW;
    c.beginPath();
    c.moveTo(0, CAP_TOP + RADIUS);
    for (let i = 0; i < snow.length; i++) {
      const x = Math.min(w, i * COL);
      const taper = Math.min(1, Math.min(x, w - x) / 26);
      c.lineTo(x, CAP_TOP + edgeY(x, w) - snow[i] * Math.sqrt(taper));
    }
    c.lineTo(w, CAP_TOP + RADIUS);
    // Tucked behind the card so hover tilt never opens a gap.
    c.lineTo(w - RADIUS, CAP_HEIGHT);
    c.lineTo(RADIUS, CAP_HEIGHT);
    c.fill();
  }

  function layCap(cap, w) {
    cap.w = w;
    cap.dpr = dpr;
    cap.canvas.width = Math.round(w * dpr);
    cap.canvas.height = Math.round(CAP_HEIGHT * dpr);
    cap.canvas.style.width = `${w}px`;
    cap.canvas.style.height = `${CAP_HEIGHT}px`;
    const a = Math.random() * 6;
    const b = Math.random() * 6;
    cap.snow = Float32Array.from({ length: Math.ceil(w / COL) + 1 }, (_, i) =>
      3.6 + Math.sin(i * 0.09 + a) * 1.3 + Math.sin(i * 0.23 + b) * 0.7);
    drawCap(cap);
  }

  // React may replace cards at any time, so positions are reconciled periodically.
  function syncCaps() {
    for (const [card, cap] of caps) {
      if (card.isConnected) continue;
      visibility.unobserve(card);
      cap.canvas.remove();
      caps.delete(card);
    }
    for (const card of document.querySelectorAll(LEDGES)) {
      const w = card.offsetWidth;
      if (!w) continue;
      // offset* ignores the hover tilt transform, unlike getBoundingClientRect.
      let left = 0;
      let top = 0;
      for (let el = card; el; el = el.offsetParent) {
        left += el.offsetLeft;
        top += el.offsetTop;
      }
      let cap = caps.get(card);
      if (!cap) {
        cap = { canvas: document.createElement("canvas"), visible: false };
        caps.set(card, cap);
        capLayer.append(cap.canvas);
        visibility.observe(card);
      }
      if (cap.w !== w || cap.dpr !== dpr) layCap(cap, w);
      if (cap.left !== left || cap.top !== top) {
        cap.left = left;
        cap.top = top;
        cap.canvas.style.left = `${left}px`;
        cap.canvas.style.top = `${top - CAP_TOP}px`;
      }
    }
  }

  function settle(cap, x, r) {
    const center = Math.round(x / COL);
    for (let d = -4; d <= 4; d++) {
      const i = center + d;
      if (i < 0 || i >= cap.snow.length) continue;
      cap.snow[i] = Math.min(MAX_DEPTH, cap.snow[i] + r * 0.35 * Math.exp((-d * d) / 5));
    }
    drawCap(cap);
  }

  function landed(flake, previousY) {
    const x = flake.x + scrollX;
    for (const cap of caps.values()) {
      if (!cap.visible || x < cap.left || x > cap.left + cap.w) continue;
      const surface = cap.top - scrollY - 4;
      if (previousY < surface && flake.y >= surface) {
        settle(cap, x - cap.left, flake.r);
        return true;
      }
    }
    return false;
  }

  let frameId = 0;
  let last = 0;

  function frame(time) {
    frameId = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (time - last) / 1000);
    last = time;
    const booting = document.querySelector(".boot-screen") !== null;
    sky.classList.toggle("over-boot", booting);

    const wind = Math.sin(time / 7000) * 14;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = SNOW;
    for (const flake of flakes) {
      const previousY = flake.y;
      flake.y += flake.speed * dt;
      flake.x += (wind + Math.sin(time / 1400 + flake.phase) * flake.sway) * dt;
      if (flake.x < -4) flake.x = width + 4;
      else if (flake.x > width + 4) flake.x = -4;
      if (flake.y > height + 4 || (!booting && landed(flake, previousY))) spawn(flake, -4);
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function applyMotion() {
    cancelAnimationFrame(frameId);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, sky.width, sky.height);
    if (reducedMotion.matches) return;
    last = performance.now();
    frameId = requestAnimationFrame(frame);
  }

  addEventListener("resize", () => {
    // Mobile URL bars resize the height while scrolling; keep the flakes then.
    if (innerWidth === width && Math.abs(innerHeight - height) < 120) return;
    resize();
    syncCaps();
  });
  reducedMotion.addEventListener("change", applyMotion);

  resize();
  syncCaps();
  setInterval(syncCaps, 1000);
  applyMotion();
})();
