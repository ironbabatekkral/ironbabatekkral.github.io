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
}, x = new r().makeScale(1, -1, 1), S = new r(), C = new p(), ie = ".tilt-card:not(.profile-card)", w = ".site-footer", T = 4, E = 8, D = 10, ae = 160, O = 950, oe = 130, k = 5, se = 3, ce = 260, A = .45, le = .14, ue = 25, de = 68, et = 34, j = 500, tt = {
	base: 5,
	max: 14,
	above: 16,
	below: 8,
	ground: !1
}, nt = {
	base: 38,
	max: 72,
	above: 54,
	below: 0,
	ground: !0
};
function rt(e, t) {
	let n = D - Math.min(e, t - e);
	return n > 0 ? D - Math.sqrt(100 - n * n) : 0;
}
function it() {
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
function at() {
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
function M() {
	let d = new c({
		alpha: !0,
		antialias: !0
	});
	d.setClearColor(0, 0);
	let f = document.createElement("style");
	f.textContent = "\n    .snowpack{position:absolute;top:0;left:0;width:100%;overflow:clip;z-index:800;pointer-events:none}\n    .snowpack canvas{position:absolute;top:0;left:0;will-change:transform}\n    .snowpack-strip{position:absolute;pointer-events:auto;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}\n    .snowpack-ball{position:absolute;top:0;left:0;border-radius:50%;pointer-events:auto;cursor:grab;touch-action:none}\n    .snowpack-strip:active,.snowpack-ball:active{cursor:grabbing}\n    .snowpack.still .snowpack-strip,.snowpack.still .snowpack-ball,.snowpack.still .snowpack-hint{display:none}\n    .snowpack-hint{position:absolute;transform:translate(-100%,-100%);padding-bottom:20px;white-space:nowrap;font:500 .74rem var(--font-mono);color:var(--text-secondary);transition:opacity .4s ease}\n    .snowpack-hint.done{opacity:0}\n    @media print{.snowpack{display:none}}\n  ", document.head.append(f);
	let m = document.createElement("div");
	m.className = "snowpack", m.setAttribute("aria-hidden", "true");
	let h = document.createElement("span");
	h.className = "snowpack-hint", h.textContent = "karı tut, sürükle, fırlat", m.append(d.domElement, h), document.body.append(m);
	let g = new ne(), _ = new e(0xffffff, 2.1);
	_.position.set(-.45, 1, .65), g.add(new o(0xf2f6ff, 5926290, 1.7), _);
	let v = new i();
	v.near = .1, v.far = 1e3, v.position.z = 500;
	let y = new s({ color: 0xf1f5fb }), b = at(), x = new n(it(), y, j);
	x.instanceMatrix.setUsage(l), x.frustumCulled = !1, x.count = 0, g.add(x);
	let S = /* @__PURE__ */ new Map(), C = /* @__PURE__ */ new Set(), D = /* @__PURE__ */ new Set(), M = [], N = null, P = !1, F = !0, I = 0, L = 0, R = NaN, z = NaN, B = new r(), V = new te(), ot = new p(), H = {
		x: 0,
		y: 0
	}, U = [], W = new IntersectionObserver((e) => {
		for (let t of e) {
			let e = S.get(t.target);
			e && (e.visible = t.isIntersecting);
		}
	}, { threshold: .15 });
	function G() {
		I = document.documentElement.clientWidth, L = innerHeight + 320, d.setPixelRatio(Math.min(devicePixelRatio || 1, 2)), d.setSize(I, L), v.left = 0, v.right = I, v.top = 0, v.bottom = -L, v.updateProjectionMatrix(), F = !0;
	}
	function st(e, t) {
		let n = Math.ceil(t / T) + 1, r = Math.random() * 6, i = Math.random() * 6;
		e.w = t, e.ripple = Float32Array.from({ length: n }, (e, t) => 1 + Math.sin(t * .19 + r) * .3 + Math.sin(t * .47 + i) * .2);
		let o = e.profile.ground ? .3 : 1;
		e.snow = Float32Array.from({ length: n }, (t, n) => e.profile.base * (1 + Math.sin(n * .09 * o + i) * .32 + Math.sin(n * .23 * o + r) * .18));
		let s = [];
		for (let e = 0; e < n - 1; e++) for (let t = 0; t < 7; t++) {
			let n = e * E + t;
			s.push(n, n + E, n + 1, n + 1, n + E, n + E + 1);
		}
		e.mesh.geometry.dispose();
		let c = new a();
		c.setAttribute("position", new ee(new Float32Array(n * E * 3), 3)), c.setIndex(s), e.mesh.geometry = c, e.dirty = !0;
	}
	function ct(e) {
		let t = e.mesh.geometry.getAttribute("position"), { ground: n } = e.profile;
		for (let r = 0; r < e.snow.length; r++) {
			let i = Math.min(e.w, r * T), a = n ? 1 : Math.sqrt(Math.min(1, Math.min(i, e.w - i) / 22)), o = e.snow[r] * e.grow * a, s = n ? 0 : -rt(i, e.w), c = n ? 0 : Math.min(5, o * .75) * e.ripple[r], l = n ? o * .8 : Math.min(9, o * 1.3);
			for (let e = 0; e < E; e++) {
				let n = e / 7 * (Math.PI / 2);
				t.setXYZ(r * E + e, i, s - c + (o + c) * Math.sin(n), l * Math.cos(n));
			}
		}
		t.needsUpdate = !0, e.mesh.geometry.computeVertexNormals(), e.mesh.geometry.computeBoundingSphere(), e.dirty = !1, F = !0;
	}
	function lt(e, t) {
		W.unobserve(e), g.remove(t.rig), t.mesh.geometry.dispose(), t.strip.remove(), S.delete(e), F = !0;
	}
	function K() {
		for (let [e, t] of S) e.isConnected || lt(e, t);
		m.style.height = `${document.body.offsetHeight}px`;
		let e = null;
		for (let n of document.querySelectorAll(`${ie},${w}`)) {
			let r = n.offsetWidth;
			if (!r) continue;
			let i = n.matches(w) ? nt : tt, o = 0, s = i.ground ? n.offsetHeight : 0;
			for (let e = n; e; e = e.offsetParent) o += e.offsetLeft, s += e.offsetTop;
			let c = S.get(n);
			if (!c) {
				let e = document.createElement("div");
				e.className = "snowpack-strip", e.style.height = `${i.above + i.below}px`, e.addEventListener("pointerdown", Z), m.append(e), c = {
					profile: i,
					motion: i.ground ? null : new re(n),
					rig: new t(),
					mesh: new u(new a(), y),
					strip: e,
					left: NaN,
					top: NaN,
					w: 0,
					snow: /* @__PURE__ */ new Float32Array(),
					ripple: /* @__PURE__ */ new Float32Array(),
					grow: +!!P,
					visible: !1,
					dirty: !0
				}, c.rig.matrixAutoUpdate = !1, c.mesh.frustumCulled = !1, c.rig.add(c.mesh), g.add(c.rig), S.set(n, c), W.observe(n);
			}
			if (c.w !== r && (st(c, r), c.strip.style.width = `${r}px`), c.motion?.place(o, s), (c.left !== o || c.top !== s) && (c.left = o, c.top = s, c.mesh.position.set(o, -s, 0), c.strip.style.left = `${o}px`, c.strip.style.top = `${s - i.above}px`, F = !0), e ??= c, !P && c.visible) for (let e = 0; e < c.snow.length; e++) c.snow[e] >= i.base * .5 || (c.snow[e] = c.snow[e] + i.base * .024, c.dirty = !0);
		}
		e && (h.style.left = `${e.left + e.w}px`, h.style.top = `${e.top}px`), h.hidden = e === null;
	}
	function q(e, t) {
		let n = Math.min(e.snow.length - 1, Math.max(0, Math.round((t - e.left) / T)));
		return e.top - e.snow[n] * e.grow;
	}
	function J(e, t, n) {
		for (let r of S.values()) {
			if (!r.visible || e < r.left || e > r.left + r.w) continue;
			let i = q(r, e);
			if (t < i && n >= i) return r;
		}
		return null;
	}
	function Y(e, t, n, r) {
		let i = Math.round((t - e.left) / T), a = Math.ceil(r * 2.5);
		for (let t = -a; t <= a; t++) {
			let a = i + t;
			if (a < 0 || a >= e.snow.length) continue;
			let o = 1 - e.snow[a] / e.profile.max;
			e.snow[a] = e.snow[a] + n * o * Math.exp(-t * t / (2 * r * r));
		}
		e.dirty = !0;
	}
	function X(e) {
		return Math.sqrt(e.area / Math.PI);
	}
	function ut(e, t, n, r, i) {
		for (let a of S.values()) a.visible && a.motion?.contains(e, t, n * .4) && (a.motion.hit(e, t, n, r, i), en(a, Math.min(.75, n / 90)));
		let a = Math.round(9 + n * .12), o = Math.min(j - M.length, a + Math.round(20 + n * 1.4));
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
	function dt(e, t) {
		for (let n of S.values()) if (n.visible && n.motion?.contains(e, t, 0)) return !0;
		return !1;
	}
	function en(e, t) {
		for (let n = 0; n < e.snow.length; n++) {
			let r = e.snow[n] * t * Math.random();
			e.snow[n] = e.snow[n] - r, r < 1 || Math.random() > .35 || M.length >= j || M.push({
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
	function tn(e, n, r) {
		let i = new t(), a = new u(b, y);
		a.scale.set(r * 1.1, r * .95, r * .35), a.rotation.z = Math.random() * 6, i.add(a);
		for (let e = 0; e < 22; e++) {
			let t = Math.random() * Math.PI * 2, n = e < 9, a = r * (n ? .55 + Math.random() * .5 : 1.2 + Math.random() ** 2 * 1.3), o = r * (n ? .35 + Math.random() * .35 : .05 + Math.random() * .11), s = new u(b, y);
			s.position.set(Math.cos(t) * a, Math.sin(t) * a, 0), s.scale.set(o * (n ? 1.2 : 1.7), o, o * .4), s.rotation.z = t, i.add(s);
		}
		i.position.set(e, -n, 12);
		let o = g;
		for (let t of S.values()) t.motion?.contains(e, n, 0) && (o = t.rig);
		o.add(i), D.add({
			group: i,
			y: n,
			age: 0
		});
	}
	function Z(e) {
		if (P || N || e.button !== 0) return;
		let t = new u(b, y), n = document.createElement("div");
		n.className = "snowpack-ball";
		let r = {
			mesh: t,
			handle: n,
			x: e.clientX + scrollX,
			y: e.clientY + scrollY,
			vx: 0,
			vy: 0,
			area: Math.PI * k * k,
			age: 0,
			state: "held"
		};
		n.addEventListener("pointerdown", (e) => Q(r, e)), g.add(t), m.append(n), C.add(r), h.classList.add("done"), Q(r, e);
	}
	function Q(e, t) {
		if (P || N || t.button !== 0 || e.state === "thrown") return;
		t.preventDefault();
		let { handle: n } = e, r = e.x - t.clientX - scrollX, i = e.y - t.clientY - scrollY;
		H.x = t.clientX + r, H.y = t.clientY + i, U = [], e.state = "held", N = e;
		let a = (e) => {
			if (e.pointerId === t.pointerId) for (H.x = e.clientX + r, H.y = e.clientY + i, U.push({
				x: e.clientX,
				y: e.clientY,
				t: e.timeStamp
			}); U.length > 2 && e.timeStamp - U[0].t > 90;) U.shift();
		}, o = (r) => {
			if (r.pointerId !== t.pointerId) return;
			n.removeEventListener("pointermove", a), n.removeEventListener("lostpointercapture", o), N = null, e.state = "resting", e.age = 0;
			let i = U[0], s = U.at(-1);
			if (i && s && s.t > i.t && r.timeStamp - s.t < 90) {
				let t = (s.t - i.t) / 1e3;
				e.vx = (s.x - i.x) / t, e.vy = (s.y - i.y) / t;
				let n = Math.hypot(e.vx, e.vy), r = Math.min(1, 1900 / n);
				e.vx *= r, e.vy *= r, n > ce && (e.state = "thrown");
			}
		};
		n.addEventListener("pointermove", a), n.addEventListener("lostpointercapture", o), n.setPointerCapture(t.pointerId);
	}
	function nn(e, t) {
		for (let n of S.values()) if (!(!n.visible || e.x < n.left || e.x > n.left + n.w) && e.y + t >= q(n, e.x) - 6 && e.y - t <= n.top) return !0;
		return !1;
	}
	function rn(e, t) {
		let n = X(e);
		if (n >= Math.min(oe, I * .28)) return;
		let r = Math.max(12, n);
		for (let i of S.values()) {
			if (!i.visible || e.x + r < i.left || e.x - r > i.left + i.w) continue;
			let { ground: a } = i.profile;
			if (e.y < q(i, e.x) - n - 14 || e.y > i.top + n + 14) continue;
			let o = 1 - Math.exp(-t * (a ? 5 : 12)), s = Math.max(0, Math.ceil((e.x - r - i.left) / T)), c = Math.min(i.snow.length - 1, Math.floor((e.x + r - i.left) / T));
			for (let t = s; t <= c; t++) {
				let n = i.left + t * T - e.x, s = a ? Math.max(0, i.top - e.y - Math.sqrt(Math.max(0, r * r - n * n))) : 0, c = Math.max(0, i.snow[t] - s) * o;
				c < .01 || (i.snow[t] = i.snow[t] - c, e.area += c * T * se, i.dirty = !0);
			}
		}
	}
	function $(e) {
		g.remove(e.mesh), e.handle.remove(), C.delete(e);
	}
	function an(e, t) {
		e.age += t;
		let n = X(e);
		if (e.state === "held") {
			let r = e.x;
			e.x = H.x + scrollX, e.y = H.y + scrollY, nn(e, n) && (e.mesh.rotation.z -= (e.x - r) / n), rn(e, t), n = X(e);
		} else if (e.state === "thrown") {
			let r = e.x + e.vx * t, i = e.y + e.vy * t;
			if (e.x = Math.min(scrollX + I, Math.max(scrollX, r)), e.y = Math.min(scrollY + innerHeight, Math.max(scrollY + de, i)), n *= 1 - .25 * Math.min(1, e.age / A), e.age >= A || e.x !== r || e.y !== i || e.age >= le && dt(e.x, e.y)) {
				tn(e.x, e.y, Math.min(et, n)), ut(e.x, e.y, n, e.vx, e.vy), $(e);
				return;
			}
		} else if (e.age > ue && (e.area *= Math.exp(-t * .6), n < k)) {
			$(e);
			return;
		}
		e.mesh.scale.setScalar(n), e.mesh.position.set(e.x, -e.y, 160);
		let r = Math.max(18, n);
		e.handle.style.width = `${r * 2}px`, e.handle.style.height = `${r * 2}px`, e.handle.style.transform = `translate(${e.x - r}px,${e.y - r}px)`;
	}
	function on(e) {
		M = M.filter((t) => {
			let n = t.y;
			if (t.age += e, t.vy += O * e, t.x += t.vx * e, t.y += t.vy * e, t.age >= 2) return !1;
			let r = J(t.x, n, t.y);
			return !r || (Y(r, t.x, Math.min(5, t.r * .5), 2), t.r > 7 && r.motion?.nudge(t.x, t.r), !1);
		}), x.count = M.length, M.forEach((e, t) => {
			let n = e.r * Math.min(1, (2 - e.age) * 2), r = e.tumble * (2 + e.age * 1.6);
			V.set(r, r * .7, e.tumble * 2), B.makeRotationFromEuler(V), B.scale(ot.set(n * (1 + e.tumble * .09), n, n)).setPosition(e.x, -e.y, 100), x.setMatrixAt(t, B);
		}), x.instanceMatrix.needsUpdate = !0;
	}
	function sn(e) {
		for (let t of D) {
			t.age += e;
			let n = Math.max(0, t.age - 1.5) / 3.5;
			if (n >= 1) {
				t.group.removeFromParent(), D.delete(t);
				continue;
			}
			let r = Math.min(1, .6 + t.age * 6);
			t.group.scale.setScalar(r * (1 - n ** 2)), t.group.position.y = -(t.y + n * n * 46);
		}
	}
	return d.domElement.addEventListener("webglcontextrestored", () => {
		F = !0;
	}), addEventListener("resize", () => {
		(document.documentElement.clientWidth !== I || Math.abs(innerHeight + 320 - L) >= 120) && G(), K();
	}), G(), K(), setInterval(K, 1e3), {
		land: function(e, t, n, r) {
			let i = J(e, t, n);
			return i ? (Y(i, e, Math.min(5, r * .5), 2), !0) : !1;
		},
		frame: function(e) {
			if (C.size || M.length || D.size) {
				for (let t of C) an(t, e);
				on(e), sn(e), F = !0;
			}
			for (let t of S.values()) t.visible && t.grow < 1 && (t.grow = Math.min(1, t.grow + e / 2.5), t.dirty = !0), t.dirty && (t.visible || P) && ct(t), t.visible && !P && t.motion?.update(e) && (t.rig.matrix.copy(t.motion.pose), t.rig.matrixWorldNeedsUpdate = !0, F = !0);
			if (!F && R === scrollX && z === scrollY) return;
			R = scrollX, z = scrollY;
			let t = z - ae;
			d.domElement.style.transform = `translate(${R}px,${t}px)`, v.position.x = R, v.position.y = -t, d.render(g, v), F = !1;
		},
		setStill: function(e) {
			if (P = e, m.classList.toggle("still", e), e) for (let e of S.values()) e.motion?.rest(), e.grow = 1, e.dirty = !0;
		}
	};
}
export { M as createSnowpack };
