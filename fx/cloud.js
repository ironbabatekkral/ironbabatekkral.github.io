import { C as e, _ as t, b as n, f as r, i, n as a, p as o, r as s, s as c, v as l, x as u, y as d } from "./three.js";
// src/cloud.ts
var f = 170, p = 2400, m = .9, h = 1.7, ee = 3, g = 1064, _ = 110, v = 68, y = 58, b = 150, x = 10, S = 220, C = 64, w = "\"JetBrains Mono\", monospace", te = 5.5, ne = 2.2, T = {
	id: "hero",
	side: "photo",
	lines: [
		"çok mu ilgini çekti?",
		"bakma öyle",
		"tıklasana",
		"hâlâ bakıyorsun",
		"aşağı in, gelirim"
	]
}, E = [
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
], D = [
	"acıdı",
	"yapma",
	"toplanıyorum",
	"bir daha dene"
], O = `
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
      * ${p}.0 / -view.z);

    vLum = lum;
    vHeat = clamp(push * 0.7 + abs(jump) * 3.0 + uShock + flight * 0.7 + abs(uLag) * seed.z * 0.006, 0.0, 1.0);
    vAlpha = smoothstep(0.04, 0.2, lum) * place.w * (1.0 - flight * 0.45);
  }
`, k = "\n  varying float vLum;\n  varying float vHeat;\n  varying float vAlpha;\n\n  void main() {\n    float d = length(gl_PointCoord - 0.5);\n    float alpha = vAlpha * (1.0 - smoothstep(0.38, 0.5, d));\n    if (alpha < 0.01) discard;\n    vec3 blood = vec3(0.62, 0.02, 0.03);\n    vec3 bone = vec3(0.96, 0.93, 0.92);\n    vec3 color = mix(blood * (0.45 + vLum), bone, smoothstep(0.22, 0.62, vLum));\n    color = mix(color, vec3(1.0, 0.16, 0.14), vHeat * 0.75);\n    gl_FragColor = vec4(color, alpha);\n  }\n";
function re(e) {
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
function ie(e, t) {
	let n = document.createElement("canvas");
	n.width = S, n.height = C;
	let r = n.getContext("2d", { willReadFrequently: !0 }), i = [e];
	if (t && e.includes(" ")) {
		let t = e.length / 2, n = -1;
		for (let r = e.indexOf(" "); r !== -1; r = e.indexOf(" ", r + 1)) (n === -1 || Math.abs(r - t) < Math.abs(n - t)) && (n = r);
		i.splice(0, 1, e.slice(0, n), e.slice(n + 1));
	}
	r.font = `700 100px ${w}`;
	let a = Math.max(...i.map((e) => r.measureText(e).width)), o = Math.min(26, 214 / a * 100);
	r.font = `700 ${o}px ${w}`, r.textAlign = "center", r.textBaseline = "middle", r.fillStyle = "#fff", i.forEach((e, t) => {
		r.fillText(e, S / 2, C / 2 + (t - (i.length - 1) / 2) * o * 1.2);
	});
	let { data: s } = r.getImageData(0, 0, S, C);
	return Float32Array.from({ length: 14080 }, (e, t) => s[t * 4 + 3] / 255);
}
var A = class {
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
			vertexShader: O,
			fragmentShader: k,
			transparent: !0,
			depthWrite: !1
		})), this.points.frustumCulled = !1;
	}
	become(e) {
		this.lumA.copyArray(this.lumB.array), e ? this.lumB.copyArray(e) : this.lumB.array.fill(0), this.lumA.needsUpdate = !0, this.lumB.needsUpdate = !0, this.uniforms.uMorph.value = 0;
	}
};
function j(e) {
	let n = new a({
		alpha: !0,
		antialias: !1
	});
	n.setClearColor(0, 0);
	let r = n.domElement;
	r.className = "portrait-cloud", r.setAttribute("aria-hidden", "true");
	let i = document.createElement("style");
	i.textContent = "\n    .portrait-cloud{position:fixed;top:0;left:0;z-index:-1;pointer-events:none}\n    .portrait-cloud.in-bar{z-index:901}\n    .has-cloud .profile-pic,.has-cloud+.profile-photo-caption{opacity:0}\n    @media print{.portrait-cloud{display:none}.has-cloud .profile-pic,.has-cloud+.profile-photo-caption{opacity:1}}\n  ", document.head.append(i), document.body.append(r);
	let s = new A(f, f, 22), l = new A(S, C, 60);
	s.uniforms.uShock.value = 1;
	let O = e.querySelector(".profile-pic"), k = e.nextElementSibling, j = new d();
	j.add(s.points, l.points);
	let M = new t(1, 1, 10, p * 3);
	M.position.z = p;
	let N = 0, P = 0, F = 0, I = !0, L = document.querySelector(".nav-logo");
	function R() {
		N = document.documentElement.clientWidth, P = innerHeight, F = (N - g) / 2, I = F >= _, r.classList.toggle("in-bar", !I);
		let e = Math.min(devicePixelRatio || 1, 2);
		s.uniforms.uDpr.value = e, l.uniforms.uDpr.value = e, n.setPixelRatio(e), n.setSize(N, P), M.fov = 2 * Math.atan(P / 2 / p) * 180 / Math.PI, M.aspect = N / P, M.updateProjectionMatrix();
	}
	function z({ side: e }, t, n) {
		if (e === "photo") {
			let e = O.getBoundingClientRect(), r = k.getBoundingClientRect(), i = e.left + e.width / 2 - N / 2;
			t.set(i, P / 2 - e.top - e.height / 2, O.offsetWidth, 1), n.set(i, P / 2 - r.top - r.height / 2, Math.min(380, N - 40), 1);
			return;
		}
		let r = e === "left" ? -1 : 1;
		if (I) {
			let e = Math.min(360, F * 1.04), i = r * (N / 2 - F / 2), a = P / 2 - v - Math.max(e / 2 + 16, P * .24);
			t.set(i, a, e, .9), n.set(i, a - e * .57, e, .95);
			return;
		}
		let i = L.getBoundingClientRect(), a = N;
		for (let e = L.nextElementSibling; e; e = e.nextElementSibling) {
			let t = e.getBoundingClientRect();
			t.width > 0 && (a = Math.min(a, t.left));
		}
		let o = i.right + x;
		a -= x;
		let s = Math.max(0, Math.min(b, a - o - y - x)), c = r < 0 ? o + y / 2 : a - y / 2, l = P / 2 - i.top - i.height / 2;
		t.set(c - N / 2, l, y, 1), n.set(c - N / 2 - r * (39 + s / 2), l, s, +(s > 90));
	}
	function B() {
		let t = e.getBoundingClientRect();
		if ((I ? t.top + t.height / 2 - 20 : t.top) > v) return T;
		let n = E[0];
		for (let e of E) {
			let t = document.getElementById(e.id);
			t && t.getBoundingClientRect().top < P * .55 && (n = e);
		}
		return n;
	}
	let V = 0, H = !1, U = 1.6;
	function W(e) {
		l.become(ie(e, Y.side !== "photo")), H = !0, U = te;
	}
	function ae(e) {
		for (let t = 0; t < e.length; t++) {
			let n = Math.hypot(t % f + .5 - f / 2, Math.floor(t / f) + .5 - f / 2) / f;
			e[t] = e[t] * Math.min(1, Math.max(0, (.5 - n) / .05));
		}
		return e;
	}
	let G = {
		x: 0,
		y: 0,
		active: !1
	};
	addEventListener("pointermove", (e) => {
		G.x = e.clientX, G.y = e.clientY, G.active = e.pointerType === "mouse" || e.buttons > 0;
	}, { passive: !0 }), addEventListener("pointerup", (e) => {
		e.pointerType !== "mouse" && (G.active = !1);
	}), addEventListener("pointerdown", (e) => {
		let { uTo: t, uShock: n } = s.uniforms;
		if (e.target.closest("a,button,input,[class^=\"snowpack\"]")) return;
		let r = e.clientX - N / 2 - t.value.x, i = P / 2 - e.clientY - t.value.y;
		Math.hypot(r, i) > t.value.z / 2 || (n.value = 1, W(D[Math.floor(Math.random() * D.length)]));
	});
	let oe = new u(), K = new c(), q = new o(), J = T, Y = T, X = performance.now(), Z = scrollY, Q = 3;
	function $(e) {
		requestAnimationFrame($);
		let t = Math.min(.05, Math.max(.001, (e - X) / 1e3));
		X = e;
		let r = s.uniforms, i = l.uniforms;
		r.uTime.value += t, r.uMorph.value = Math.min(1, r.uMorph.value + t / m), i.uMorph.value = Math.min(1, i.uMorph.value + t / m), r.uShock.value *= Math.exp(-t * 2.6), r.uGlitch.value *= Math.exp(-t * 7), r.uTime.value > Q && (r.uGlitch.value = .5 + Math.random() * .5, Q = r.uTime.value + 2.5 + Math.random() * 5);
		let a = B(), o = a === Y ? 1 : ee;
		r.uTravel.value = Math.min(1, r.uTravel.value + t / h * o), r.uTravel.value === 1 && a !== Y && (J = Y, Y = a, r.uTravel.value = 0, H && l.become(null), H = !1, V = 0, U = h * .8), z(J, r.uFrom.value, i.uFrom.value), z(Y, r.uTo.value, i.uTo.value), function(e) {
			(U -= e) > 0 || (H ? (l.become(null), H = !1, U = ne) : (W(Y.lines[V % Y.lines.length]), V++));
		}(t);
		let c = scrollY - Z;
		Z = scrollY;
		let u = Y === T ? 0 : I ? 220 : 26, d = Math.max(-u, Math.min(u, c / t * .09));
		r.uLag.value += (d - r.uLag.value) * (1 - Math.exp(-t * 7));
		let f = G.x - N / 2, p = P / 2 - G.y, g = r.uPointer.value;
		G.active ? g.x > 9e4 ? g.set(f, p) : g.lerp(oe.set(f, p), 1 - Math.exp(-t * 14)) : g.set(1e5, 1e5);
		let _ = r.uTo.value, v = 1 - Math.exp(-t * 5), y = Math.sin(r.uTime.value * .5) * .2, b = G.active ? Math.max(-1, Math.min(1, (f - _.x) / N * 2)) * .42 : y - Math.sign(Math.round(_.x)) * .25, x = G.active ? Math.max(-1, Math.min(1, (_.y - p) / P * 2)) * .24 : 0;
		K.y += (b - K.y) * v, K.x += (x - K.x) * v, r.uTurn.value.setFromMatrix4(q.makeRotationFromEuler(K)), i.uTime.value = r.uTime.value, i.uTravel.value = r.uTravel.value, i.uGlitch.value = r.uGlitch.value * .4, i.uLag.value = r.uLag.value, i.uPointer.value.copy(g), i.uTurn.value.copy(r.uTurn.value), n.render(j, M);
	}
	R(), addEventListener("resize", R);
	let se = [T, ...E].flatMap((e) => e.lines).concat(D).join("");
	Promise.all([function(e) {
		let t = new Image();
		return t.crossOrigin = "anonymous", t.src = e, t.decode().then(() => t);
	}(O.src), document.fonts.load(`700 26px ${w}`, se)]).then(([t]) => {
		s.become(ae(re(t))), e.classList.add("has-cloud"), X = performance.now(), requestAnimationFrame($);
	});
}
export { j as createCloud };
