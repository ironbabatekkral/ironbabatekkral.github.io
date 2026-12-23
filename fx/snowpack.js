import { a as e, c as t, d as n, f as r, h as i, i as a, l as o, m as s, n as c, o as l, p as u, r as ee, s as te, t as d, u as f, v as ne, x as p } from "./three.js";
// src/card-motion.ts
var m = 900, h = 95, g = 5.5, _ = .5, v = 60, y = 1.5;
function b(e, t) {
	e.velocity += ((e.target - e.value) * h - e.velocity * g) * t, e.value += e.velocity * t;
}
var re = class {
	card;
	pose = new r();
	x = {
		value: 0,
		velocity: 0,
		target: 0
	};
	y = {
		value: 0,
		velocity: 0,
		target: 0
	};
	turnX = {
		value: 0,
		velocity: 0,
		target: 0
	};
	turnY = {
		value: 0,
		velocity: 0,
		target: 0
	};
	turnZ = {
		value: 0,
		velocity: 0,
		target: 0
	};
	springs = [
		this.x,
		this.y,
		this.turnX,
		this.turnY,
		this.turnZ
	];
	moving = !1;
	downFor = 0;
	hover = "none";
	centerX = 0;
	centerY = 0;
	originX = 0;
	originY = 0;
	w = 1;
	h = 1;
	constructor(e) {
		this.card = e, e.parentElement.style.perspective = `${m}px`;
	}
	place(e, t) {
		let { card: n } = this, r = n.parentElement, i = n.offsetParent === r;
		this.w = n.offsetWidth, this.h = n.offsetHeight, this.centerX = e + this.w / 2, this.centerY = t + this.h / 2, this.originX = e - n.offsetLeft + (i ? 0 : r.offsetLeft) + r.offsetWidth / 2, this.originY = t - n.offsetTop + (i ? 0 : r.offsetTop) + r.offsetHeight / 2;
	}
	contains(e, t, n) {
		return Math.abs(e - this.centerX) < this.w / 2 + n && Math.abs(t - this.centerY) < this.h / 2 + n;
	}
	hit(e, t, n, r, i) {
		let a = Math.max(-1, Math.min(1, (e - this.centerX) / (this.w / 2))), o = Math.max(-1, Math.min(1, (t - this.centerY) / (this.h / 2))), s = Math.min(2.2, (n / 45) ** 1.3 * Math.sqrt(1e5 / (this.w * this.h)));
		this.turnX.velocity -= o * s * 3.4, this.turnY.velocity += a * s * 3.4, this.turnZ.velocity += s * (a * (.9 + i / 1500) - r / 1500 * o), this.x.velocity += s * r * .12, this.y.velocity += s * (150 + i * .15), n >= v && (this.downFor = y, this.y.target = Math.min(120, 30 + n * .7), this.turnZ.target = (a < 0 ? -1 : 1) * (.06 + Math.min(.14, n / 900))), this.moving = !0;
	}
	nudge(e, t) {
		let n = Math.min(1, t / 30);
		this.y.velocity += n * 90, this.turnZ.velocity += n * .5 * Math.max(-1, Math.min(1, (e - this.centerX) / (this.w / 2))), this.moving = !0;
	}
	update(e) {
		let t = getComputedStyle(this.card).transform;
		if (!this.moving && t === this.hover) return !1;
		if (this.hover = t, this.moving) {
			this.downFor > 0 && (this.downFor -= e, this.downFor <= 0 && (this.y.target = 0, this.turnZ.target = 0));
			for (let t of this.springs) b(t, e / 2), b(t, e / 2);
			for (let e of [
				this.turnX,
				this.turnY,
				this.turnZ
			]) e.value = Math.max(-.5, Math.min(_, e.value));
			this.downFor <= 0 && this.springs.every((e) => Math.abs(e.value) < .002 && Math.abs(e.velocity) < .02) && this.rest();
		}
		return this.apply(), !0;
	}
	rest() {
		this.moving = !1, this.downFor = 0;
		for (let e of this.springs) e.value = 0, e.velocity = 0, e.target = 0;
		this.apply();
	}
	apply() {
		let { style: e } = this.card;
		C.set(this.turnX.value, this.turnY.value, this.turnZ.value);
		let t = C.length();
		t > 0 && C.divideScalar(t), this.moving ? (e.translate = `${this.x.value}px ${this.y.value}px`, e.rotate = `${C.x} ${C.y} ${C.z} ${t}rad`) : (e.translate = "", e.rotate = "");
		let { pose: n } = this;
		n.copy(x), n.multiply(S.makeTranslation(this.originX, this.originY, 0)), S.identity().elements[11] = -1 / m, n.multiply(S), n.multiply(S.makeTranslation(this.centerX - this.originX + this.x.value, this.centerY - this.originY + this.y.value, 0)), t > 0 && n.multiply(S.makeRotationAxis(C, t)), this.hover !== "none" && n.multiply(S.fromArray(new DOMMatrix(this.hover).toFloat32Array())), n.multiply(S.makeTranslation(-this.centerX, -this.centerY, 0)), n.multiply(x);
	}
}, x = new r().makeScale(1, -1, 1), S = new r(), C = new p(), ie = ".tilt-card:not(.profile-card)", w = ".site-footer", T = 4, E = 8, D = 10, ae = 160, oe = 950, se = 130, O = 5, ce = 3, le = 260, k = .45, ue = .14, de = 25, et = 68, tt = 34, A = 500, nt = {
	base: 5,
	max: 14,
	rate: .24,
	above: 16,
	below: 8,
	ground: !1
}, rt = {
	base: 38,
	max: 72,
	rate: 1.3,
	above: 54,
	below: 0,
	ground: !0
}, it = .2, at = 2.5;
function ot(e, t) {
	let n = D - Math.min(e, t - e);
	return n > 0 ? D - Math.sqrt(100 - n * n) : 0;
}
function st() {
	let e = new f(1, 1);
	e.deleteAttribute("normal"), e.deleteAttribute("uv");
	let t = d(e), n = t.getAttribute("position");
	for (let e = 0; e < n.count; e++) {
		let t = .68 + Math.random() * .45;
		n.setXYZ(e, n.getX(e) * t, n.getY(e) * t, n.getZ(e) * t);
	}
	let r = t.toNonIndexed();
	return r.computeVertexNormals(), r;
}
function ct() {
	let e = new f(1, 16);
	e.deleteAttribute("normal"), e.deleteAttribute("uv");
	let t = d(e), n = t.getAttribute("position"), r = new p();
	for (let e = 0; e < n.count; e++) {
		r.fromBufferAttribute(n, e);
		let t = Math.sin(r.x * 5 + 1) * Math.sin(r.y * 6 + 2) * Math.sin(r.z * 5) * .07 + Math.sin(r.x * 17 + r.y * 13) * Math.sin(r.z * 19) * .018;
		r.multiplyScalar(1 + t), n.setXYZ(e, r.x, r.y, r.z);
	}
	return t.computeVertexNormals(), t;
}
function j(d) {
	let f = new c({
		alpha: !0,
		antialias: !0
	});
	f.setClearColor(0, 0);
	let m = document.createElement("style");
	m.textContent = "\n    .snowpack{position:absolute;top:0;left:0;width:100%;overflow:clip;z-index:800;pointer-events:none}\n    .snowpack canvas{position:absolute;top:0;left:0;will-change:transform}\n    .snowpack-strip{position:absolute;pointer-events:auto;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}\n    .snowpack-ball{position:absolute;top:0;left:0;border-radius:50%;pointer-events:auto;cursor:grab;touch-action:none}\n    .snowpack-strip:active,.snowpack-ball:active{cursor:grabbing}\n    .snowpack.still .snowpack-strip,.snowpack.still .snowpack-ball,.snowpack.still .snowpack-hint{display:none}\n    .snowpack-hint{position:absolute;transform:translate(-100%,-100%);padding-bottom:20px;white-space:nowrap;font:500 .74rem var(--font-mono);color:var(--text-secondary);transition:opacity .4s ease}\n    .snowpack-hint.done{opacity:0}\n    @media print{.snowpack{display:none}}\n  ", document.head.append(m);
	let h = document.createElement("div");
	h.className = "snowpack", h.setAttribute("aria-hidden", "true");
	let g = document.createElement("span");
	g.className = "snowpack-hint", g.textContent = "karı tut, sürükle, fırlat", h.append(f.domElement, g), document.body.append(h);
	let _ = new ne(), v = new e(0xffffff, 2.1);
	v.position.set(-.45, 1, .65), _.add(new o(0xf2f6ff, 5926290, 1.7), v);
	let y = new i();
	y.near = .1, y.far = 1e3, y.position.z = 500;
	let b = new s({ color: 0xf1f5fb }), x = ct(), S = new n(st(), b, A);
	S.instanceMatrix.setUsage(l), S.frustumCulled = !1, S.count = 0, _.add(S);
	let C = /* @__PURE__ */ new Map(), D = /* @__PURE__ */ new Set(), j = /* @__PURE__ */ new Set(), M = [], N = null, P = d, F = 0, I = !0, L = 0, R = 0, z = NaN, B = NaN, V = new r(), H = new te(), lt = new p(), U = {
		x: 0,
		y: 0
	}, W = [], G = new IntersectionObserver((e) => {
		for (let t of e) {
			let e = C.get(t.target);
			e && (e.visible = t.isIntersecting);
		}
	}, { threshold: .15 });
	function K() {
		L = document.documentElement.clientWidth, R = innerHeight + 320, f.setPixelRatio(Math.min(devicePixelRatio || 1, 2)), f.setSize(L, R), y.left = 0, y.right = L, y.top = 0, y.bottom = -R, y.updateProjectionMatrix(), I = !0;
	}
	function q(e) {
		let t = 0;
		for (let n of e.snow) t += n;
		return e.snow.length ? t / e.snow.length : 0;
	}
	function ut(e, t) {
		let n = Math.ceil(t / T) + 1, r = Math.random() * 6, i = Math.random() * 6;
		e.w = t, e.ripple = Float32Array.from({ length: n }, (e, t) => 1 + Math.sin(t * .19 + r) * .3 + Math.sin(t * .47 + i) * .2);
		let o = e.profile.ground ? .3 : 1, s = P ? e.profile.base : q(e);
		e.drift = Float32Array.from({ length: n }, (e, t) => 1 + Math.sin(t * .09 * o + i) * .32 + Math.sin(t * .23 * o + r) * .18), e.snow = e.drift.map((e) => e * s);
		let c = [];
		for (let e = 0; e < n - 1; e++) for (let t = 0; t < 7; t++) {
			let n = e * E + t;
			c.push(n, n + E, n + 1, n + 1, n + E, n + E + 1);
		}
		e.mesh.geometry.dispose();
		let l = new a();
		l.setAttribute("position", new ee(new Float32Array(n * E * 3), 3)), l.setIndex(c), e.mesh.geometry = l, e.dirty = !0;
	}
	function dt(e) {
		let t = e.mesh.geometry.getAttribute("position"), { ground: n } = e.profile;
		for (let r = 0; r < e.snow.length; r++) {
			let i = Math.min(e.w, r * T), a = n ? 1 : Math.sqrt(Math.min(1, Math.min(i, e.w - i) / 22)), o = e.snow[r] * a, s = n ? 0 : -ot(i, e.w), c = n ? 0 : Math.min(5, o * .75) * e.ripple[r], l = n ? o * .8 : Math.min(9, o * 1.3);
			for (let e = 0; e < E; e++) {
				let n = e / 7 * (Math.PI / 2);
				t.setXYZ(r * E + e, i, s - c + (o + c) * Math.sin(n), l * Math.cos(n));
			}
		}
		t.needsUpdate = !0, e.mesh.geometry.computeVertexNormals(), e.mesh.geometry.computeBoundingSphere(), e.dirty = !1, I = !0;
	}
	function en(e, t) {
		G.unobserve(e), _.remove(t.rig), t.mesh.geometry.dispose(), t.strip.remove(), C.delete(e), I = !0;
	}
	function J() {
		for (let [e, t] of C) e.isConnected || en(e, t);
		h.style.height = `${document.body.offsetHeight}px`;
		let e = null;
		for (let n of document.querySelectorAll(`${ie},${w}`)) {
			let r = n.offsetWidth;
			if (!r) continue;
			let i = n.matches(w) ? rt : nt, o = 0, s = i.ground ? n.offsetHeight : 0;
			for (let e = n; e; e = e.offsetParent) o += e.offsetLeft, s += e.offsetTop;
			let c = C.get(n);
			if (!c) {
				let e = document.createElement("div");
				e.className = "snowpack-strip", e.style.height = `${i.above + i.below}px`, e.addEventListener("pointerdown", sn), h.append(e), c = {
					profile: i,
					motion: i.ground ? null : new re(n),
					rig: new t(),
					mesh: new u(new a(), b),
					strip: e,
					left: NaN,
					top: NaN,
					w: 0,
					snow: /* @__PURE__ */ new Float32Array(),
					ripple: /* @__PURE__ */ new Float32Array(),
					drift: /* @__PURE__ */ new Float32Array(),
					visible: !1,
					dirty: !0
				}, c.rig.matrixAutoUpdate = !1, c.mesh.frustumCulled = !1, c.rig.add(c.mesh), _.add(c.rig), C.set(n, c), G.observe(n);
			}
			c.w !== r && (ut(c, r), c.strip.style.width = `${r}px`), c.motion?.place(o, s), (c.left !== o || c.top !== s) && (c.left = o, c.top = s, c.mesh.position.set(o, -s, 0), c.strip.style.left = `${o}px`, c.strip.style.top = `${s - i.above}px`, I = !0), e ??= c;
		}
		e && (g.style.left = `${e.left + e.w}px`, g.style.top = `${e.top}px`), g.hidden = e === null || q(e) < at;
	}
	function tn(e) {
		for (let t of C.values()) {
			let { rate: n, max: r } = t.profile;
			for (let i = 0; i < t.snow.length; i++) {
				let a = r * Math.min(1, .55 + t.drift[i] * .35), o = Math.max(0, 1 - t.snow[i] / a);
				t.snow[i] = t.snow[i] + n * e * t.drift[i] * o;
			}
			t.dirty = !0;
		}
	}
	function Y(e, t) {
		let n = Math.min(e.snow.length - 1, Math.max(0, Math.round((t - e.left) / T)));
		return e.top - e.snow[n];
	}
	function X(e, t, n) {
		for (let r of C.values()) {
			if (!r.visible || e < r.left || e > r.left + r.w) continue;
			let i = Y(r, e);
			if (t < i && n >= i) return r;
		}
		return null;
	}
	function Z(e, t, n, r) {
		let i = Math.round((t - e.left) / T), a = Math.ceil(r * 2.5);
		for (let t = -a; t <= a; t++) {
			let a = i + t;
			if (a < 0 || a >= e.snow.length) continue;
			let o = 1 - e.snow[a] / e.profile.max;
			e.snow[a] = e.snow[a] + n * o * Math.exp(-t * t / (2 * r * r));
		}
		e.dirty = !0;
	}
	function Q(e) {
		return Math.sqrt(e.area / Math.PI);
	}
	function nn(e, t, n, r, i) {
		for (let a of C.values()) a.visible && a.motion?.contains(e, t, n * .4) && (a.motion.hit(e, t, n, r, i), an(a, Math.min(.75, n / 90)));
		let a = Math.round(9 + n * .12), o = Math.min(A - M.length, a + Math.round(20 + n * 1.4));
		for (let s = 0; s < o; s++) {
			let o = Math.random() * Math.PI * 2, c = s < a, l = Math.random() * n * .7, u = c ? 90 + Math.random() * (90 + n * 2) : 80 + Math.random() * (220 + n * 5);
			M.push({
				tumble: Math.random() * 6 - 3,
				x: e + Math.cos(o) * l,
				y: t + Math.sin(o) * l,
				vx: r * .15 + Math.cos(o) * u,
				vy: i * .1 + Math.sin(o) * u - 90,
				r: c ? n * (.16 + Math.random() * .2) : 1 + Math.random() * (1.5 + n * .06),
				age: 0
			});
		}
	}
	function rn(e, t) {
		for (let n of C.values()) if (n.visible && n.motion?.contains(e, t, 0)) return !0;
		return !1;
	}
	function an(e, t) {
		for (let n = 0; n < e.snow.length; n++) {
			let r = e.snow[n] * t * Math.random();
			e.snow[n] = e.snow[n] - r, r < 1 || Math.random() > .35 || M.length >= A || M.push({
				tumble: Math.random() * 6 - 3,
				x: e.left + n * T,
				y: e.top + 6,
				vx: Math.random() * 80 - 40,
				vy: Math.random() * -120,
				r: 1 + Math.random() * r * .6,
				age: 0
			});
		}
		e.dirty = !0;
	}
	function on(e, n, r) {
		let i = new t(), a = new u(x, b);
		a.scale.set(r * 1.1, r * .95, r * .35), a.rotation.z = Math.random() * 6, i.add(a);
		for (let e = 0; e < 22; e++) {
			let t = Math.random() * Math.PI * 2, n = e < 9, a = r * (n ? .55 + Math.random() * .5 : 1.2 + Math.random() ** 2 * 1.3), o = r * (n ? .35 + Math.random() * .35 : .05 + Math.random() * .11), s = new u(x, b);
			s.position.set(Math.cos(t) * a, Math.sin(t) * a, 0), s.scale.set(o * (n ? 1.2 : 1.7), o, o * .4), s.rotation.z = t, i.add(s);
		}
		i.position.set(e, -n, 12);
		let o = _;
		for (let t of C.values()) t.motion?.contains(e, n, 0) && (o = t.rig);
		o.add(i), j.add({
			group: i,
			y: n,
			age: 0
		});
	}
	function sn(e) {
		if (P || N || e.button !== 0) return;
		let t = new u(x, b), n = document.createElement("div");
		n.className = "snowpack-ball";
		let r = {
			mesh: t,
			handle: n,
			x: e.clientX + scrollX,
			y: e.clientY + scrollY,
			vx: 0,
			vy: 0,
			area: Math.PI * O * O,
			age: 0,
			state: "held"
		};
		n.addEventListener("pointerdown", (e) => cn(r, e)), _.add(t), h.append(n), D.add(r), g.classList.add("done"), cn(r, e);
	}
	function cn(e, t) {
		if (P || N || t.button !== 0 || e.state === "thrown") return;
		t.preventDefault();
		let { handle: n } = e, r = e.x - t.clientX - scrollX, i = e.y - t.clientY - scrollY;
		U.x = t.clientX + r, U.y = t.clientY + i, W = [], e.state = "held", N = e;
		let a = (e) => {
			if (e.pointerId === t.pointerId) for (U.x = e.clientX + r, U.y = e.clientY + i, W.push({
				x: e.clientX,
				y: e.clientY,
				t: e.timeStamp
			}); W.length > 2 && e.timeStamp - W[0].t > 90;) W.shift();
		}, o = (r) => {
			if (r.pointerId !== t.pointerId) return;
			n.removeEventListener("pointermove", a), n.removeEventListener("lostpointercapture", o), N = null, e.state = "resting", e.age = 0;
			let i = W[0], s = W.at(-1);
			if (i && s && s.t > i.t && r.timeStamp - s.t < 90) {
				let t = (s.t - i.t) / 1e3;
				e.vx = (s.x - i.x) / t, e.vy = (s.y - i.y) / t;
				let n = Math.hypot(e.vx, e.vy), r = Math.min(1, 1900 / n);
				e.vx *= r, e.vy *= r, n > le && (e.state = "thrown");
			}
		};
		n.addEventListener("pointermove", a), n.addEventListener("lostpointercapture", o), n.setPointerCapture(t.pointerId);
	}
	function ln(e, t) {
		for (let n of C.values()) if (!(!n.visible || e.x < n.left || e.x > n.left + n.w) && e.y + t >= Y(n, e.x) - 6 && e.y - t <= n.top) return !0;
		return !1;
	}
	function un(e, t) {
		let n = Q(e);
		if (n >= Math.min(se, L * .28)) return;
		let r = Math.max(12, n);
		for (let i of C.values()) {
			if (!i.visible || e.x + r < i.left || e.x - r > i.left + i.w) continue;
			let { ground: a } = i.profile;
			if (e.y < Y(i, e.x) - n - 14 || e.y > i.top + n + 14) continue;
			let o = 1 - Math.exp(-t * (a ? 5 : 12)), s = Math.max(0, Math.ceil((e.x - r - i.left) / T)), c = Math.min(i.snow.length - 1, Math.floor((e.x + r - i.left) / T));
			for (let t = s; t <= c; t++) {
				let n = i.left + t * T - e.x, s = a ? Math.max(0, i.top - e.y - Math.sqrt(Math.max(0, r * r - n * n))) : 0, c = Math.max(0, i.snow[t] - s) * o;
				c < .01 || (i.snow[t] = i.snow[t] - c, e.area += c * T * ce, i.dirty = !0);
			}
		}
	}
	function $(e) {
		_.remove(e.mesh), e.handle.remove(), D.delete(e);
	}
	function dn(e, t) {
		e.age += t;
		let n = Q(e);
		if (e.state === "held") {
			let r = e.x;
			e.x = U.x + scrollX, e.y = U.y + scrollY, ln(e, n) && (e.mesh.rotation.z -= (e.x - r) / n), un(e, t), n = Q(e);
		} else if (e.state === "thrown") {
			let r = e.x + e.vx * t, i = e.y + e.vy * t;
			if (e.x = Math.min(scrollX + L, Math.max(scrollX, r)), e.y = Math.min(scrollY + innerHeight, Math.max(scrollY + et, i)), n *= 1 - .25 * Math.min(1, e.age / k), e.age >= k || e.x !== r || e.y !== i || e.age >= ue && rn(e.x, e.y)) {
				on(e.x, e.y, Math.min(tt, n)), nn(e.x, e.y, n, e.vx, e.vy), $(e);
				return;
			}
		} else if (e.age > de && (e.area *= Math.exp(-t * .6), n < O)) {
			$(e);
			return;
		}
		e.mesh.scale.setScalar(n), e.mesh.position.set(e.x, -e.y, 160);
		let r = Math.max(18, n);
		e.handle.style.width = `${r * 2}px`, e.handle.style.height = `${r * 2}px`, e.handle.style.transform = `translate(${e.x - r}px,${e.y - r}px)`;
	}
	function er(e) {
		M = M.filter((t) => {
			let n = t.y;
			if (t.age += e, t.vy += oe * e, t.x += t.vx * e, t.y += t.vy * e, t.age >= 2) return !1;
			let r = X(t.x, n, t.y);
			return !r || (Z(r, t.x, Math.min(5, t.r * .5), 2), t.r > 7 && r.motion?.nudge(t.x, t.r), !1);
		}), S.count = M.length, M.forEach((e, t) => {
			let n = e.r * Math.min(1, (2 - e.age) * 2), r = e.tumble * (2 + e.age * 1.6);
			H.set(r, r * .7, e.tumble * 2), V.makeRotationFromEuler(H), V.scale(lt.set(n * (1 + e.tumble * .09), n, n)).setPosition(e.x, -e.y, 100), S.setMatrixAt(t, V);
		}), S.instanceMatrix.needsUpdate = !0;
	}
	function tr(e) {
		for (let t of j) {
			t.age += e;
			let n = Math.max(0, t.age - 1.5) / 3.5;
			if (n >= 1) {
				t.group.removeFromParent(), j.delete(t);
				continue;
			}
			let r = Math.min(1, .6 + t.age * 6);
			t.group.scale.setScalar(r * (1 - n ** 2)), t.group.position.y = -(t.y + n * n * 46);
		}
	}
	return f.domElement.addEventListener("webglcontextrestored", () => {
		I = !0;
	}), addEventListener("resize", () => {
		(document.documentElement.clientWidth !== L || Math.abs(innerHeight + 320 - R) >= 120) && K(), J();
	}), h.classList.toggle("still", P), K(), J(), setInterval(J, 1e3), {
		land: function(e, t, n, r) {
			let i = X(e, t, n);
			return i ? (Z(i, e, Math.min(5, r * .5), 2), !0) : !1;
		},
		frame: function(e) {
			if (D.size || M.length || j.size) {
				for (let t of D) dn(t, e);
				er(e), tr(e), I = !0;
			}
			P || (F += e) >= it && (tn(F), F = 0);
			for (let t of C.values()) t.dirty && (t.visible || P) && dt(t), t.visible && !P && t.motion?.update(e) && (t.rig.matrix.copy(t.motion.pose), t.rig.matrixWorldNeedsUpdate = !0, I = !0);
			if (!I && z === scrollX && B === scrollY) return;
			z = scrollX, B = scrollY;
			let t = B - ae;
			f.domElement.style.transform = `translate(${z}px,${t}px)`, y.position.x = z, y.position.y = -t, f.render(_, y), I = !1;
		},
		setStill: function(e) {
			if (P = e, h.classList.toggle("still", e), e) for (let e of C.values()) e.motion?.rest();
		}
	};
}
export { j as createSnowpack };
