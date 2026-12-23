import { C as e, _ as t, b as n, f as r, i, n as a, p as o, r as s, s as c, v as l, x as u, y as d } from "./three.js";
// src/cloud.ts
var f = 170, p = 2400, m = .9, h = 1.7, g = 3, _ = 1064, ee = 110, te = 68, v = [
	["about", "right"],
	["skills", "left"],
	["projects", "right"],
	["timeline", "left"],
	["contact", "right"]
], y = `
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
    gl_PointSize = max(1.0, size / ${f}.0 * 1.15) * uDpr * (0.75 + lum * 0.6)
      * ${p}.0 / -view.z;

    vLum = lum;
    vHeat = clamp(push * 0.7 + abs(jump) * 3.0 + uShock + flight * 0.7 + abs(uLag) * seed.z * 0.006, 0.0, 1.0);
    vAlpha = smoothstep(0.04, 0.2, lum) * place.w * (1.0 - flight * 0.45);
  }
`, b = "\n  varying float vLum;\n  varying float vHeat;\n  varying float vAlpha;\n\n  void main() {\n    float d = length(gl_PointCoord - 0.5);\n    float alpha = vAlpha * (1.0 - smoothstep(0.38, 0.5, d));\n    if (alpha < 0.01) discard;\n    vec3 blood = vec3(0.62, 0.02, 0.03);\n    vec3 bone = vec3(0.96, 0.93, 0.92);\n    vec3 color = mix(blood * (0.45 + vLum), bone, smoothstep(0.22, 0.62, vLum));\n    color = mix(color, vec3(1.0, 0.16, 0.14), vHeat * 0.75);\n    gl_FragColor = vec4(color, alpha);\n  }\n";
function x(e) {
	let t = new Image();
	return t.crossOrigin = "anonymous", t.src = e, t.decode().then(() => t);
}
function S(e) {
	let t = document.createElement("canvas");
	t.width = f, t.height = f;
	let n = t.getContext("2d", { willReadFrequently: !0 }), r = Math.min(e.naturalWidth, e.naturalHeight);
	n.drawImage(e, (e.naturalWidth - r) / 2, (e.naturalHeight - r) / 2, r, r, 0, 0, f, f);
	let { data: i } = n.getImageData(0, 0, f, f), a = /* @__PURE__ */ new Float32Array(28900);
	for (let e = 0; e < a.length; e++) a[e] = (i[e * 4] * .299 + i[e * 4 + 1] * .587 + i[e * 4 + 2] * .114) / 255;
	let o = a.slice().sort(), s = o[Math.floor(o.length * .05)], c = Math.max(s + .05, o[Math.floor(o.length * .98)]);
	for (let e = 0; e < a.length; e++) a[e] = Math.min(1, Math.max(0, (a[e] - s) / (c - s)));
	return a;
}
function C(C) {
	let w = new a({
		alpha: !0,
		antialias: !1
	});
	w.setClearColor(0, 0);
	let T = w.domElement;
	T.className = "portrait-cloud", T.setAttribute("aria-hidden", "true");
	let E = document.createElement("style");
	E.textContent = "\n    .portrait-cloud{position:fixed;top:0;left:0;z-index:-1;pointer-events:none}\n    .profile-pic-wrapper.has-cloud .profile-pic{opacity:0!important}\n    @media print{.portrait-cloud{display:none}.profile-pic-wrapper.has-cloud .profile-pic{opacity:1!important}}\n  ", document.head.append(E), document.body.append(T);
	let D = 28900, O = new Float32Array(D * 3), k = new Float32Array(D * 3);
	for (let e = 0; e < D; e++) {
		O[e * 3] = (e % f + .5) / f - .5, O[e * 3 + 1] = .5 - (Math.floor(e / f) + .5) / f;
		for (let t = 0; t < 3; t++) k[e * 3 + t] = Math.random();
	}
	let A = new s(new Float32Array(D), 1), j = new s(new Float32Array(D), 1), M = new i();
	M.setAttribute("position", new s(O, 3)), M.setAttribute("seed", new s(k, 3)), M.setAttribute("lumA", A), M.setAttribute("lumB", j);
	let N = {
		uTime: { value: 0 },
		uMorph: { value: 1 },
		uTravel: { value: 1 },
		uShock: { value: 1 },
		uGlitch: { value: 0 },
		uLag: { value: 0 },
		uDpr: { value: 1 },
		uPointer: { value: new u(1e5, 1e5) },
		uFrom: { value: new e() },
		uTo: { value: new e() },
		uTurn: { value: new r() }
	}, P = new l(M, new n({
		uniforms: N,
		vertexShader: y,
		fragmentShader: b,
		transparent: !0,
		depthWrite: !1
	}));
	P.frustumCulled = !1;
	let F = new d();
	F.add(P);
	let I = new t(1, 1, 10, p * 3);
	I.position.z = p;
	let L = 0, R = 0;
	function z() {
		L = document.documentElement.clientWidth, R = innerHeight, N.uDpr.value = Math.min(devicePixelRatio || 1, 2), w.setPixelRatio(N.uDpr.value), w.setSize(L, R), I.fov = 2 * Math.atan(R / 2 / p) * 180 / Math.PI, I.aspect = L / R, I.updateProjectionMatrix();
	}
	function B(e, t) {
		if (e === "photo") {
			let e = C.getBoundingClientRect(), n = C.querySelector(".profile-pic")?.offsetWidth ?? 0;
			t.set(e.left + e.width / 2 - L / 2, R / 2 - e.top - e.height / 2, n, 1);
			return;
		}
		let n = (L - _) / 2, r = n >= ee, i = r ? Math.min(360, n * 1.04) : 84, a = r ? n / 2 : 62, o = r ? Math.max(i / 2 + 16, R * .24) : i / 2 + 4, s = R / 2 - te - o;
		t.set((e === "left" ? -1 : 1) * (L / 2 - a), s, i, r ? .9 : .5);
	}
	function V() {
		let e = C.getBoundingClientRect();
		if (e.top + e.height / 2 > 88) return "photo";
		let t = v[0][1];
		for (let [e, n] of v) {
			let r = document.getElementById(e);
			r && r.getBoundingClientRect().top < R * .55 && (t = n);
		}
		return t;
	}
	function H(e) {
		for (let t = 0; t < D; t++) {
			let n = Math.hypot(O[t * 3], O[t * 3 + 1]);
			e[t] = e[t] * Math.min(1, Math.max(0, (.5 - n) / .05));
		}
		return e;
	}
	let U = "";
	async function W(e) {
		U = e;
		try {
			let t = H(S(await x(e)));
			if (U !== e) return;
			A.copyArray(j.array), j.copyArray(t), A.needsUpdate = !0, j.needsUpdate = !0, N.uMorph.value = 0, C.classList.add("has-cloud"), T.hidden = !1;
		} catch {
			if (U !== e) return;
			C.classList.remove("has-cloud"), T.hidden = !0;
		}
	}
	function G() {
		let e = C.querySelector(".profile-pic")?.src;
		e && e !== U && W(e);
	}
	let K = {
		x: 0,
		y: 0,
		active: !1
	};
	addEventListener("pointermove", (e) => {
		K.x = e.clientX, K.y = e.clientY, K.active = e.pointerType === "mouse" || e.buttons > 0;
	}, { passive: !0 }), addEventListener("pointerup", (e) => {
		e.pointerType !== "mouse" && (K.active = !1);
	}), addEventListener("pointerdown", (e) => {
		let { uTo: t, uShock: n } = N;
		if (e.target.closest("a,button,input,[class^=\"snowpack\"]")) return;
		let r = e.clientX - L / 2 - t.value.x, i = R / 2 - e.clientY - t.value.y;
		Math.hypot(r, i) < t.value.z / 2 && (n.value = 1);
	});
	let ne = new u(), q = new c(), re = new o(), J = "photo", Y = "photo", X = performance.now(), Z = scrollY, Q = 3;
	function $(e) {
		requestAnimationFrame($);
		let t = Math.min(.05, Math.max(.001, (e - X) / 1e3));
		X = e;
		let n = N;
		n.uTime.value += t, n.uMorph.value = Math.min(1, n.uMorph.value + t / m), n.uShock.value *= Math.exp(-t * 2.6), n.uGlitch.value *= Math.exp(-t * 7), n.uTime.value > Q && (n.uGlitch.value = .5 + Math.random() * .5, Q = n.uTime.value + 2.5 + Math.random() * 5);
		let r = V(), i = r === Y ? 1 : g;
		n.uTravel.value = Math.min(1, n.uTravel.value + t / h * i), n.uTravel.value === 1 && r !== Y && (J = Y, Y = r, n.uTravel.value = 0), B(J, n.uFrom.value), B(Y, n.uTo.value);
		let a = scrollY - Z;
		Z = scrollY;
		let o = Y === "photo" ? 0 : Math.max(-220, Math.min(220, a / t * .09));
		n.uLag.value += (o - n.uLag.value) * (1 - Math.exp(-t * 7));
		let s = K.x - L / 2, c = R / 2 - K.y, l = n.uPointer.value;
		K.active ? l.x > 9e4 ? l.set(s, c) : l.lerp(ne.set(s, c), 1 - Math.exp(-t * 14)) : l.set(1e5, 1e5);
		let u = n.uTo.value, d = 1 - Math.exp(-t * 5), f = Math.sin(n.uTime.value * .5) * .2, p = K.active ? Math.max(-1, Math.min(1, (s - u.x) / L * 2)) * .42 : f - Math.sign(Math.round(u.x)) * .25, _ = K.active ? Math.max(-1, Math.min(1, (u.y - c) / R * 2)) * .24 : 0;
		q.y += (p - q.y) * d, q.x += (_ - q.x) * d, n.uTurn.value.setFromMatrix4(re.makeRotationFromEuler(q)), w.render(F, I);
	}
	z(), addEventListener("resize", z), new MutationObserver(G).observe(C, {
		childList: !0,
		subtree: !0,
		attributes: !0,
		attributeFilter: ["src"]
	}), G(), requestAnimationFrame($);
}
export { C as createCloud };
