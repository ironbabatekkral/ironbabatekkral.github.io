// src/sky.ts
var e = matchMedia("(prefers-reduced-motion: reduce)");
function t(t, n) {
	let r = document.createElement("style");
	r.textContent = "\n    .sky{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}\n    @media print{.sky{display:none}}\n  ", document.head.append(r);
	let i = document.createElement("canvas");
	i.className = "sky", i.setAttribute("aria-hidden", "true"), document.body.append(i);
	let a = i.getContext("2d"), o = {
		width: 0,
		height: 0,
		still: e.matches
	}, s = 1;
	function c() {
		s = Math.min(devicePixelRatio || 1, 2), o.width = innerWidth, o.height = innerHeight, i.width = Math.round(o.width * s), i.height = Math.round(o.height * s), t(o);
	}
	function l() {
		a.setTransform(s, 0, 0, s, 0, 0), a.globalAlpha = 1, a.clearRect(0, 0, o.width, o.height);
	}
	let u = performance.now();
	function d(e) {
		requestAnimationFrame(d);
		let t = Math.min(.05, Math.max(0, e - u) / 1e3);
		u = e, o.still || l(), n(a, e / 1e3, t);
	}
	return addEventListener("resize", () => {
		innerWidth === o.width && Math.abs(innerHeight - o.height) < 120 || c();
	}), e.addEventListener("change", () => {
		o.still = e.matches, l();
	}), c(), requestAnimationFrame(d), o;
}
// src/mild.ts
var n = {
	ilkbahar: {
		wet: [50, 100],
		dry: [25, 50],
		startsWet: !0,
		lightning: !1,
		leaves: 16,
		leafSize: [3.5, 6],
		leafColors: [
			"#e8b9bd",
			"#d98f98",
			"#f1dadb"
		],
		fireflies: 0
	},
	yaz: {
		wet: [30, 50],
		dry: [70, 140],
		startsWet: !1,
		lightning: !0,
		leaves: 0,
		leafSize: [0, 0],
		leafColors: [],
		fireflies: 34
	},
	sonbahar: {
		wet: [40, 80],
		dry: [35, 70],
		startsWet: !1,
		lightning: !0,
		leaves: 34,
		leafSize: [6, 12],
		leafColors: [
			"#8f1d14",
			"#b4472a",
			"#c4873a",
			"#6a2c1a"
		],
		fireflies: 0
	}
}, r = ([e, t]) => e + Math.random() * (t - e), i = [
	"kis",
	"kis",
	"ilkbahar",
	"ilkbahar",
	"ilkbahar",
	"yaz",
	"yaz",
	"yaz",
	"sonbahar",
	"sonbahar",
	"sonbahar",
	"kis"
], a = new URLSearchParams(location.search).get("mevsim"), o = i.find((e) => e === a) ?? i[(/* @__PURE__ */ new Date()).getMonth()];
o === "kis" ? function() {
	let n = [], r = null;
	function i(e, t) {
		let n = Math.random() ** 1.5;
		return {
			x: Math.random() * e,
			y: t,
			r: 1.1 + n * 2.7,
			speed: 24 + n * 58,
			sway: 6 + Math.random() * 16,
			phase: Math.random() * Math.PI * 2,
			alpha: .3 + n * .55
		};
	}
	let a = t(({ width: e, height: t }) => {
		let r = Math.round(Math.min(160, Math.max(45, e * t / 8e3)));
		n = Array.from({ length: r }, () => i(e, Math.random() * t));
	}, (e, t, o) => {
		if (r?.frame(o), a.still) return;
		let { width: s, height: c } = a, l = Math.sin(t / 7) * 14;
		e.fillStyle = "#e9eef5";
		for (let a = 0; a < n.length; a++) {
			let u = n[a], d = u.y;
			u.y += u.speed * o, u.x += (l + Math.sin(t / 1.4 + u.phase) * u.sway) * o, u.x < -4 ? u.x = s + 4 : u.x > s + 4 && (u.x = -4), r?.land(u.x + scrollX, d + scrollY, u.y + scrollY, u.r) || u.y > c + 4 ? n[a] = i(s, -4) : (e.globalAlpha = u.alpha, e.beginPath(), e.arc(u.x, u.y, u.r, 0, Math.PI * 2), e.fill());
		}
	});
	import("./snowpack.js").then(({ createSnowpack: t }) => {
		r = t(a.still), e.addEventListener("change", () => r.setStill(e.matches));
	}).catch((e) => {
		console.warn("Snowpack unavailable", e);
	});
}() : function(e) {
	let i = n[e], a = [], o = [], s = [], c = [], l = [], u = i.startsWet, d = u ? r(i.wet) : r(i.dry) * .4, f = 0, p = 0, m = 0, h = 6;
	function g(e, t) {
		return {
			x: Math.random() * e.width,
			y: t,
			size: r(i.leafSize),
			color: i.leafColors[Math.floor(Math.random() * i.leafColors.length)],
			fall: 34 + Math.random() * 34,
			phase: Math.random() * 6,
			turn: Math.random() * 6,
			spin: (Math.random() - .5) * 2.4,
			rest: 0
		};
	}
	function _() {
		l = [];
		for (let e of document.querySelectorAll(".tilt-card:not(.profile-card)")) {
			let t = e.getBoundingClientRect();
			t.bottom < 0 || t.top > innerHeight || l.push({
				left: t.left + scrollX,
				right: t.right + scrollX,
				top: t.top + scrollY
			});
		}
		let e = document.querySelector(".site-footer")?.getBoundingClientRect();
		e && l.push({
			left: 0,
			right: 1e400,
			top: e.bottom + scrollY
		});
	}
	function v(e, t, n) {
		return l.find((r) => e + scrollX > r.left && e + scrollX < r.right && t + scrollY < r.top && n + scrollY >= r.top);
	}
	function y(e, t, n, r) {
		let i = -.12 + Math.sin(n / 9) * .1, s = Math.round(a.length * f);
		e.strokeStyle = "#a9bdd4", e.lineCap = "round";
		for (let n = 0; n < s; n++) {
			let s = a[n], c = 620 + s.depth * 620, l = s.y + c * r, u = v(s.x, s.y, l);
			if (u && o.length < 160) for (let e = 0; e < 2; e++) o.push({
				x: s.x + scrollX,
				y: u.top - 1,
				vx: (Math.random() - .5) * 90,
				vy: -40 - Math.random() * 70,
				age: 0
			});
			if (u || l > t.height + 30) {
				s.x = Math.random() * t.width * 1.2 - t.width * .1, s.y = -30 - Math.random() * 120;
				continue;
			}
			s.y = l, s.x += c * i * r;
			let d = 9 + s.depth * 17;
			e.globalAlpha = .12 + s.depth * .3, e.lineWidth = .7 + s.depth * .7, e.beginPath(), e.moveTo(s.x, s.y), e.lineTo(s.x - d * i, s.y - d), e.stroke();
		}
	}
	function b(e, t) {
		e.fillStyle = "#c3d3e6", o = o.filter((n) => (n.age += t, n.vy += 520 * t, n.x += n.vx * t, n.y += n.vy * t, n.age > .32 ? !1 : (e.globalAlpha = .6 * (1 - n.age / .32), e.fillRect(n.x - scrollX, n.y - scrollY, 1.5, 1.5), !0)));
	}
	function x(e, t, n) {
		if ((h -= n) <= 0 && f > .6 && (p = 1, m = Math.random() * t.width, h = 10 + Math.random() * 16), p < .02) return;
		let r = e.createRadialGradient(m, -60, 0, m, -60, t.height * 1.1);
		r.addColorStop(0, "rgba(196,212,240,.34)"), r.addColorStop(1, "rgba(196,212,240,0)"), e.globalAlpha = p, e.fillStyle = r, e.fillRect(0, 0, t.width, t.height), p *= Math.exp(-n * 4);
	}
	function S(t, n, r, i) {
		let a = Math.sin(r / 6) * 22 - 10;
		for (let o = 0; o < s.length; o++) {
			let c = s[o];
			if (c.rest > 0) c.rest -= i;
			else {
				let e = c.y + c.fall * (1 + f * .6) * i, t = v(c.x, c.y + c.size * .4, e + c.size * .4);
				c.y = e, c.x += (a + Math.sin(r * 1.3 + c.phase) * 34) * i, c.turn += (c.spin + Math.cos(r * 1.3 + c.phase) * 1.2) * i, t && Math.random() < .6 && (c.rest = 4 + Math.random() * 7);
			}
			if (c.y > n.height + 20 || c.y < -200 || c.x < -40 || c.x > n.width + 40) {
				s[o] = g(n, -20);
				continue;
			}
			let l = c.rest > 0 ? .55 : Math.cos(r * 1.7 + c.phase), { size: u } = c;
			t.save(), t.translate(c.x, c.y), t.rotate(c.turn), t.scale(1, .25 + Math.abs(l) * .75), t.globalAlpha = .85, t.fillStyle = c.color, t.beginPath(), t.moveTo(-u, 0), t.quadraticCurveTo(-u * .1, -u * .85, u, 0), t.quadraticCurveTo(-u * .1, u * .85, -u, 0), t.fill(), e === "sonbahar" && (t.globalAlpha = .35, t.strokeStyle = "#120605", t.lineWidth = .8, t.beginPath(), t.moveTo(-u * 1.3, 0), t.lineTo(u * .8, 0), t.stroke()), t.restore();
		}
	}
	function C(e, t, n, r) {
		let i = 1 - f;
		if (!(i < .02)) for (let a of c) {
			a.x += Math.cos(n * .5 * a.pace + a.phase) * 16 * r, a.y += Math.sin(n * .7 * a.pace + a.phase * 2) * 13 * r, a.x = (a.x + t.width) % t.width, a.y = (a.y + t.height) % t.height;
			let o = i * Math.max(0, Math.sin(n * 1.1 * a.pace + a.phase * 5)) ** 2;
			if (o < .02) continue;
			let s = e.createRadialGradient(a.x, a.y, 0, a.x, a.y, 13);
			s.addColorStop(0, "rgba(255,190,110,.75)"), s.addColorStop(.18, "rgba(255,160,80,.32)"), s.addColorStop(1, "rgba(255,130,60,0)"), e.globalAlpha = o, e.fillStyle = s, e.fillRect(a.x - 13, a.y - 13, 26, 26);
		}
	}
	let w = scrollY, T = t((e) => {
		let t = e.width * e.height;
		a = Array.from({ length: Math.round(Math.min(230, Math.max(80, t / 5e3))) }, () => ({
			x: Math.random() * e.width,
			y: Math.random() * e.height,
			depth: Math.random()
		}));
		let n = Math.min(1, Math.max(.45, t / 9e5));
		s = Array.from({ length: Math.round(i.leaves * n) }, () => g(e, Math.random() * e.height)), c = Array.from({ length: Math.round(i.fireflies * n) }, () => ({
			x: Math.random() * e.width,
			y: Math.random() * e.height,
			phase: Math.random() * 6,
			pace: .6 + Math.random() * .8
		}));
	}, (e, t, n) => {
		if (T.still) return;
		(d -= n) <= 0 && (u = !u, d = r(u ? i.wet : i.dry)), f = Math.min(1, Math.max(0, f + (u ? n : -n) / 5));
		let a = scrollY - w;
		if (w = scrollY, a !== 0) for (let e of s) e.rest > 0 && (e.y -= a);
		i.lightning && x(e, T, n), C(e, T, t, n), f > 0 && y(e, T, t, n), b(e, n), S(e, T, t, n);
	});
	_(), setInterval(_, 400);
}(o);
