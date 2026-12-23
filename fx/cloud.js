import { C as e, _ as t, b as n, f as r, i, n as a, p as o, r as s, s as c, v as l, x as u, y as d } from "./three.js";
// src/cloud.ts
var f = 170, p = 2400, m = .9, h = 1.7, g = 3, _ = 1064, v = 110, y = 68, b = 220, x = 64, S = "\"JetBrains Mono\", monospace", ee = 5.5, C = 2.2, w = {
	id: "hero",
	side: "photo",
	lines: [
		"çok mu ilgini çekti?",
		"bakma öyle",
		"tıklasana",
		"hâlâ bakıyorsun",
		"aşağı in, gelirim"
	]
}, T = [
	{
		id: "about",
		side: "right",
		lines: ["peşindeyim", "okuyor musun gerçekten?"]
	},
	{
		id: "skills",
		side: "left",
		lines: ["burada da varım", "say bakalım"]
	},
	{
		id: "projects",
		side: "right",
		lines: ["üçünü göremezsin", "kodu kurcala"]
	},
	{
		id: "timeline",
		side: "left",
		lines: ["geçmişi mi kurcalıyorsun?", "karta tıkla"]
	},
	{
		id: "contact",
		side: "right",
		lines: ["yazacak mısın?", "buraya kadar geldin"]
	}
], E = [
	"acıdı",
	"yapma",
	"toplanıyorum",
	"bir daha dene"
], D = `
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
    gl_PointSize = max(1.0, size / uCols * 1.15) * uDpr * (0.75 + lum * 0.6)
      * ${p}.0 / -view.z;

    vLum = lum;
    vHeat = clamp(push * 0.7 + abs(jump) * 3.0 + uShock + flight * 0.7 + abs(uLag) * seed.z * 0.006, 0.0, 1.0);
    vAlpha = smoothstep(0.04, 0.2, lum) * place.w * (1.0 - flight * 0.45);
  }
`, O = "\n  varying float vLum;\n  varying float vHeat;\n  varying float vAlpha;\n\n  void main() {\n    float d = length(gl_PointCoord - 0.5);\n    float alpha = vAlpha * (1.0 - smoothstep(0.38, 0.5, d));\n    if (alpha < 0.01) discard;\n    vec3 blood = vec3(0.62, 0.02, 0.03);\n    vec3 bone = vec3(0.96, 0.93, 0.92);\n    vec3 color = mix(blood * (0.45 + vLum), bone, smoothstep(0.22, 0.62, vLum));\n    color = mix(color, vec3(1.0, 0.16, 0.14), vHeat * 0.75);\n    gl_FragColor = vec4(color, alpha);\n  }\n";
function k(e) {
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
function A(e, t) {
	let n = document.createElement("canvas");
	n.width = b, n.height = x;
	let r = n.getContext("2d", { willReadFrequently: !0 }), i = [e];
	if (t && e.includes(" ")) {
		let t = e.length / 2, n = -1;
		for (let r = e.indexOf(" "); r !== -1; r = e.indexOf(" ", r + 1)) (n === -1 || Math.abs(r - t) < Math.abs(n - t)) && (n = r);
		i.splice(0, 1, e.slice(0, n), e.slice(n + 1));
	}
	r.font = `700 100px ${S}`;
	let a = Math.max(...i.map((e) => r.measureText(e).width)), o = Math.min(26, 214 / a * 100);
	r.font = `700 ${o}px ${S}`, r.textAlign = "center", r.textBaseline = "middle", r.fillStyle = "#fff", i.forEach((e, t) => {
		r.fillText(e, b / 2, x / 2 + (t - (i.length - 1) / 2) * o * 1.2);
	});
	let { data: s } = r.getImageData(0, 0, b, x);
	return Float32Array.from({ length: 14080 }, (e, t) => s[t * 4 + 3] / 255);
}
var j = class {
	uniforms = {
		uTime: { value: 0 },
		uMorph: { value: 1 },
		uTravel: { value: 1 },
		uShock: { value: 0 },
		uGlitch: { value: 0 },
		uLag: { value: 0 },
		uDpr: { value: 1 },
		uCols: { value: 1 },
		uBands: { value: 1 },
		uPointer: { value: new u(1e5, 1e5) },
		uFrom: { value: new e() },
		uTo: { value: new e() },
		uTurn: { value: new r() }
	};
	points;
	lumA;
	lumB;
	constructor(e, t, r) {
		let a = e * t, o = new Float32Array(a * 3), c = new Float32Array(a * 3);
		for (let n = 0; n < a; n++) {
			o[n * 3] = (n % e + .5) / e - .5, o[n * 3 + 1] = (t / 2 - Math.floor(n / e) - .5) / e;
			for (let e = 0; e < 3; e++) c[n * 3 + e] = Math.random();
		}
		this.lumA = new s(new Float32Array(a), 1), this.lumB = new s(new Float32Array(a), 1);
		let u = new i();
		u.setAttribute("position", new s(o, 3)), u.setAttribute("seed", new s(c, 3)), u.setAttribute("lumA", this.lumA), u.setAttribute("lumB", this.lumB), this.uniforms.uCols.value = e, this.uniforms.uBands.value = r, this.points = new l(u, new n({
			uniforms: this.uniforms,
			vertexShader: D,
			fragmentShader: O,
			transparent: !0,
			depthWrite: !1
		})), this.points.frustumCulled = !1;
	}
	become(e) {
		this.lumA.copyArray(this.lumB.array), e ? this.lumB.copyArray(e) : this.lumB.array.fill(0), this.lumA.needsUpdate = !0, this.lumB.needsUpdate = !0, this.uniforms.uMorph.value = 0;
	}
};
function M(e) {
	let n = new a({
		alpha: !0,
		antialias: !1
	});
	n.setClearColor(0, 0);
	let r = n.domElement;
	r.className = "portrait-cloud", r.setAttribute("aria-hidden", "true");
	let i = document.createElement("style");
	i.textContent = "\n    .portrait-cloud{position:fixed;top:0;left:0;z-index:-1;pointer-events:none}\n    .has-cloud .profile-pic,.has-cloud+.profile-photo-caption{opacity:0}\n    @media print{.portrait-cloud{display:none}.has-cloud .profile-pic,.has-cloud+.profile-photo-caption{opacity:1}}\n  ", document.head.append(i), document.body.append(r);
	let s = new j(f, f, 22), l = new j(b, x, 60);
	s.uniforms.uShock.value = 1;
	let D = e.querySelector(".profile-pic"), O = e.nextElementSibling, M = new d();
	M.add(s.points, l.points);
	let N = new t(1, 1, 10, p * 3);
	N.position.z = p;
	let P = 0, F = 0;
	function I() {
		P = document.documentElement.clientWidth, F = innerHeight;
		let e = Math.min(devicePixelRatio || 1, 2);
		s.uniforms.uDpr.value = e, l.uniforms.uDpr.value = e, n.setPixelRatio(e), n.setSize(P, F), N.fov = 2 * Math.atan(F / 2 / p) * 180 / Math.PI, N.aspect = P / F, N.updateProjectionMatrix();
	}
	function L({ side: e }, t, n) {
		if (e === "photo") {
			let e = D.getBoundingClientRect(), r = O.getBoundingClientRect(), i = e.left + e.width / 2 - P / 2;
			t.set(i, F / 2 - e.top - e.height / 2, D.offsetWidth, 1), n.set(i, F / 2 - r.top - r.height / 2, Math.min(380, P - 40), 1);
			return;
		}
		let r = (P - _) / 2, i = r >= v, a = i ? Math.min(360, r * 1.04) : 84, o = i ? r / 2 : 62, s = i ? Math.max(a / 2 + 16, F * .24) : a / 2 + 4, c = F / 2 - y - s, l = (e === "left" ? -1 : 1) * (P / 2 - o);
		t.set(l, c, a, i ? .9 : .5), n.set(l, c - a * .57, a, i ? .95 : 0);
	}
	function R() {
		let t = e.getBoundingClientRect();
		if (t.top + t.height / 2 > 88) return w;
		let n = T[0];
		for (let e of T) {
			let t = document.getElementById(e.id);
			t && t.getBoundingClientRect().top < F * .55 && (n = e);
		}
		return n;
	}
	let z = 0, B = !1, V = 1.6;
	function H(e) {
		l.become(A(e, Y.side !== "photo")), B = !0, V = ee;
	}
	function U(e) {
		for (let t = 0; t < e.length; t++) {
			let n = Math.hypot(t % f + .5 - f / 2, Math.floor(t / f) + .5 - f / 2) / f;
			e[t] = e[t] * Math.min(1, Math.max(0, (.5 - n) / .05));
		}
		return e;
	}
	let W = {
		x: 0,
		y: 0,
		active: !1
	};
	addEventListener("pointermove", (e) => {
		W.x = e.clientX, W.y = e.clientY, W.active = e.pointerType === "mouse" || e.buttons > 0;
	}, { passive: !0 }), addEventListener("pointerup", (e) => {
		e.pointerType !== "mouse" && (W.active = !1);
	}), addEventListener("pointerdown", (e) => {
		let { uTo: t, uShock: n } = s.uniforms;
		if (e.target.closest("a,button,input,[class^=\"snowpack\"]")) return;
		let r = e.clientX - P / 2 - t.value.x, i = F / 2 - e.clientY - t.value.y;
		Math.hypot(r, i) > t.value.z / 2 || (n.value = 1, H(E[Math.floor(Math.random() * E.length)]));
	});
	let G = new u(), K = new c(), q = new o(), J = w, Y = w, X = performance.now(), Z = scrollY, Q = 3;
	function $(e) {
		requestAnimationFrame($);
		let t = Math.min(.05, Math.max(.001, (e - X) / 1e3));
		X = e;
		let r = s.uniforms, i = l.uniforms;
		r.uTime.value += t, r.uMorph.value = Math.min(1, r.uMorph.value + t / m), i.uMorph.value = Math.min(1, i.uMorph.value + t / m), r.uShock.value *= Math.exp(-t * 2.6), r.uGlitch.value *= Math.exp(-t * 7), r.uTime.value > Q && (r.uGlitch.value = .5 + Math.random() * .5, Q = r.uTime.value + 2.5 + Math.random() * 5);
		let a = R(), o = a === Y ? 1 : g;
		r.uTravel.value = Math.min(1, r.uTravel.value + t / h * o), r.uTravel.value === 1 && a !== Y && (J = Y, Y = a, r.uTravel.value = 0, B && l.become(null), B = !1, z = 0, V = h * .8), L(J, r.uFrom.value, i.uFrom.value), L(Y, r.uTo.value, i.uTo.value), function(e) {
			(V -= e) > 0 || (B ? (l.become(null), B = !1, V = C) : (H(Y.lines[z % Y.lines.length]), z++));
		}(t);
		let c = scrollY - Z;
		Z = scrollY;
		let u = Y === w ? 0 : Math.max(-220, Math.min(220, c / t * .09));
		r.uLag.value += (u - r.uLag.value) * (1 - Math.exp(-t * 7));
		let d = W.x - P / 2, f = F / 2 - W.y, p = r.uPointer.value;
		W.active ? p.x > 9e4 ? p.set(d, f) : p.lerp(G.set(d, f), 1 - Math.exp(-t * 14)) : p.set(1e5, 1e5);
		let _ = r.uTo.value, v = 1 - Math.exp(-t * 5), y = Math.sin(r.uTime.value * .5) * .2, b = W.active ? Math.max(-1, Math.min(1, (d - _.x) / P * 2)) * .42 : y - Math.sign(Math.round(_.x)) * .25, x = W.active ? Math.max(-1, Math.min(1, (_.y - f) / F * 2)) * .24 : 0;
		K.y += (b - K.y) * v, K.x += (x - K.x) * v, r.uTurn.value.setFromMatrix4(q.makeRotationFromEuler(K)), i.uTime.value = r.uTime.value, i.uTravel.value = r.uTravel.value, i.uGlitch.value = r.uGlitch.value * .4, i.uLag.value = r.uLag.value, i.uPointer.value.copy(p), i.uTurn.value.copy(r.uTurn.value), n.render(M, N);
	}
	I(), addEventListener("resize", I);
	let te = [w, ...T].flatMap((e) => e.lines).concat(E).join("");
	Promise.all([function(e) {
		let t = new Image();
		return t.crossOrigin = "anonymous", t.src = e, t.decode().then(() => t);
	}(D.src), document.fonts.load(`700 26px ${S}`, te)]).then(([t]) => {
		s.become(U(k(t))), e.classList.add("has-cloud"), X = performance.now(), requestAnimationFrame($);
	});
}
export { M as createCloud };
