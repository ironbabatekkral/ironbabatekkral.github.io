import { _ as e, b as t, g as n, i as r, n as i, r as a, v as o, y as s } from "./three.js";
// src/cloud.ts
var c = 170, l = 2.1, u = 900, d = .9, f = `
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
    gl_PointSize = uPixel * (0.75 + lum * 0.6) * ${u}.0 / -view.z;

    vec2 edge = abs(gl_Position.xy / gl_Position.w);
    vLum = lum;
    vHeat = clamp(push * 0.7 + abs(jump) * 3.0 + uShock + loose * 0.6, 0.0, 1.0);
    vAlpha = smoothstep(0.04, 0.2, lum) * (1.0 - loose * 0.85)
      * (1.0 - smoothstep(0.8, 1.0, max(edge.x, edge.y)));
  }
`, p = "\n  varying float vLum;\n  varying float vHeat;\n  varying float vAlpha;\n\n  void main() {\n    float d = length(gl_PointCoord - 0.5);\n    float alpha = vAlpha * (1.0 - smoothstep(0.38, 0.5, d));\n    if (alpha < 0.01) discard;\n    vec3 blood = vec3(0.62, 0.02, 0.03);\n    vec3 bone = vec3(0.96, 0.93, 0.92);\n    vec3 color = mix(blood * (0.45 + vLum), bone, smoothstep(0.22, 0.62, vLum));\n    color = mix(color, vec3(1.0, 0.16, 0.14), vHeat * 0.75);\n    gl_FragColor = vec4(color, alpha);\n  }\n";
function m(e) {
	let t = new Image();
	return t.crossOrigin = "anonymous", t.src = e, t.decode().then(() => t);
}
function h(e) {
	let t = document.createElement("canvas");
	t.width = c, t.height = c;
	let n = t.getContext("2d", { willReadFrequently: !0 }), r = Math.min(e.naturalWidth, e.naturalHeight);
	n.drawImage(e, (e.naturalWidth - r) / 2, (e.naturalHeight - r) / 2, r, r, 0, 0, c, c);
	let { data: i } = n.getImageData(0, 0, c, c), a = /* @__PURE__ */ new Float32Array(28900);
	for (let e = 0; e < a.length; e++) a[e] = (i[e * 4] * .299 + i[e * 4 + 1] * .587 + i[e * 4 + 2] * .114) / 255;
	let o = a.slice().sort(), s = o[Math.floor(o.length * .05)], l = Math.max(s + .05, o[Math.floor(o.length * .98)]);
	for (let e = 0; e < a.length; e++) a[e] = Math.min(1, Math.max(0, (a[e] - s) / (l - s)));
	return a;
}
function g(g) {
	let _ = new i({
		alpha: !0,
		antialias: !1
	});
	_.setClearColor(0, 0);
	let v = _.domElement;
	v.className = "portrait-cloud", v.setAttribute("aria-hidden", "true");
	let y = document.createElement("style");
	y.textContent = "\n    .portrait-cloud{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);pointer-events:none}\n    .profile-pic-wrapper.has-cloud .profile-pic{opacity:0!important}\n    .profile-pic-wrapper.has-cloud .profile-arrow{z-index:1}\n  ", document.head.append(y), g.append(v);
	let b = 28900, x = new Float32Array(b * 3), S = new Float32Array(b * 3);
	for (let e = 0; e < b; e++) {
		x[e * 3] = (e % c + .5) / c - .5, x[e * 3 + 1] = .5 - (Math.floor(e / c) + .5) / c;
		for (let t = 0; t < 3; t++) S[e * 3 + t] = Math.random();
	}
	let C = new a(new Float32Array(b), 1), w = new a(new Float32Array(b), 1), T = new r();
	T.setAttribute("position", new a(x, 3)), T.setAttribute("seed", new a(S, 3)), T.setAttribute("lumA", C), T.setAttribute("lumB", w);
	let E = {
		uTime: { value: 0 },
		uMorph: { value: 1 },
		uScatter: { value: 0 },
		uShock: { value: 1 },
		uGlitch: { value: 0 },
		uSize: { value: 1 },
		uPixel: { value: 1 },
		uPointer: { value: new t(1e4, 1e4) }
	}, D = new e(T, new s({
		uniforms: E,
		vertexShader: f,
		fragmentShader: p,
		transparent: !0,
		depthWrite: !1
	}));
	D.frustumCulled = !1;
	let O = new o();
	O.add(D);
	let k = new n(1, 1, 10, u * 3);
	k.position.z = u;
	function A() {
		let e = g.querySelector(".profile-pic");
		if (!e) return;
		let t = e.offsetWidth, n = Math.round(t * l), r = Math.min(devicePixelRatio || 1, 2);
		_.setPixelRatio(r), _.setSize(n, n), k.fov = 2 * Math.atan(n / 2 / u) * 180 / Math.PI, k.updateProjectionMatrix(), E.uSize.value = t, E.uPixel.value = t / c * 1.15 * r;
	}
	function j(e) {
		for (let t = 0; t < b; t++) {
			let n = Math.hypot(x[t * 3], x[t * 3 + 1]);
			e[t] = e[t] * Math.min(1, Math.max(0, (.5 - n) / .05));
		}
		return e;
	}
	let M = "";
	async function N(e) {
		M = e;
		try {
			let t = j(h(await m(e)));
			if (M !== e) return;
			C.copyArray(w.array), w.copyArray(t), C.needsUpdate = !0, w.needsUpdate = !0, E.uMorph.value = 0, g.classList.add("has-cloud"), v.hidden = !1;
		} catch {
			if (M !== e) return;
			g.classList.remove("has-cloud"), v.hidden = !0;
		}
	}
	function P() {
		let e = g.querySelector(".profile-pic")?.src;
		e && e !== M && N(e);
	}
	let F = {
		x: 0,
		y: 0,
		active: !1
	};
	addEventListener("pointermove", (e) => {
		F.x = e.clientX, F.y = e.clientY, F.active = e.pointerType === "mouse" || e.buttons > 0;
	}, { passive: !0 }), addEventListener("pointerup", (e) => {
		e.pointerType !== "mouse" && (F.active = !1);
	}), g.addEventListener("pointerdown", (e) => {
		e.target.closest("button") || (E.uShock.value = 1);
	});
	let I = new t(), L = 0, R = 0, z = 3;
	function B(e) {
		L = requestAnimationFrame(B);
		let t = Math.min(.05, Math.max(0, e - R) / 1e3);
		R = e;
		let n = E;
		n.uTime.value += t, n.uMorph.value = Math.min(1, n.uMorph.value + t / d), n.uShock.value *= Math.exp(-t * 2.6), n.uScatter.value = Math.min(1, scrollY / (innerHeight * .75)), n.uGlitch.value *= Math.exp(-t * 7), n.uTime.value > z && (n.uGlitch.value = .5 + Math.random() * .5, z = n.uTime.value + 2.5 + Math.random() * 5);
		let r = v.getBoundingClientRect(), i = F.x - (r.left + r.width / 2), a = r.top + r.height / 2 - F.y, o = n.uPointer.value;
		F.active ? o.x > 9e3 ? o.set(i, a) : o.lerp(I.set(i, a), 1 - Math.exp(-t * 14)) : o.set(1e4, 1e4);
		let s = 1 - Math.exp(-t * 5), c = F.active ? Math.max(-1, Math.min(1, i / innerWidth * 2)) * .3 : Math.sin(n.uTime.value * .5) * .2, l = F.active ? Math.max(-1, Math.min(1, -a / innerHeight * 2)) * .2 : 0;
		D.rotation.y += (c - D.rotation.y) * s, D.rotation.x += (l - D.rotation.x) * s, _.render(O, k);
	}
	new IntersectionObserver(([e]) => {
		cancelAnimationFrame(L), e.isIntersecting && (R = performance.now(), L = requestAnimationFrame(B));
	}).observe(v), A(), addEventListener("resize", A), new MutationObserver(P).observe(g, {
		childList: !0,
		subtree: !0,
		attributes: !0,
		attributeFilter: ["src"]
	}), P();
}
export { g as createCloud };
