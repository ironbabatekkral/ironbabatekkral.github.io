(function(e) {
	let t = e.getMonth();
	return t === 11 || t === 0 && e.getDate() <= 7;
})(/* @__PURE__ */ new Date()) && function() {
	let e = matchMedia("(prefers-reduced-motion: reduce)"), t = document.createElement("style");
	t.textContent = "\n    .snow-sky{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}\n    @media print{.snow-sky{display:none}}\n  ", document.head.append(t);
	let n = document.createElement("canvas");
	n.className = "snow-sky", n.setAttribute("aria-hidden", "true"), document.body.append(n);
	let r = n.getContext("2d"), i = 0, a = 0, o = 1, s = [], c = null;
	function l(e) {
		let t = Math.random() ** 1.5;
		return {
			x: Math.random() * i,
			y: e,
			r: 1.1 + t * 2.7,
			speed: 24 + t * 58,
			sway: 6 + Math.random() * 16,
			phase: Math.random() * Math.PI * 2,
			alpha: .3 + t * .55
		};
	}
	function u() {
		o = Math.min(devicePixelRatio || 1, 2), i = innerWidth, a = innerHeight, n.width = Math.round(i * o), n.height = Math.round(a * o);
		let e = Math.round(Math.min(160, Math.max(45, i * a / 8e3)));
		s = Array.from({ length: e }, () => l(Math.random() * a));
	}
	function d(e, t) {
		let n = Math.sin(e / 7e3) * 14;
		r.setTransform(o, 0, 0, o, 0, 0), r.clearRect(0, 0, i, a), r.fillStyle = "#e9eef5";
		for (let o = 0; o < s.length; o++) {
			let u = s[o], d = u.y;
			u.y += u.speed * t, u.x += (n + Math.sin(e / 1400 + u.phase) * u.sway) * t, u.x < -4 ? u.x = i + 4 : u.x > i + 4 && (u.x = -4), c?.land(u.x + scrollX, d + scrollY, u.y + scrollY, u.r) || u.y > a + 4 ? s[o] = l(-4) : (r.globalAlpha = u.alpha, r.beginPath(), r.arc(u.x, u.y, u.r, 0, Math.PI * 2), r.fill());
		}
	}
	let f = performance.now();
	function p(t) {
		requestAnimationFrame(p);
		let n = Math.min(.05, Math.max(0, t - f) / 1e3);
		f = t, e.matches || d(t, n), c?.frame(n);
	}
	addEventListener("resize", () => {
		innerWidth === i && Math.abs(innerHeight - a) < 120 || u();
	}), e.addEventListener("change", () => {
		r.setTransform(1, 0, 0, 1, 0, 0), r.clearRect(0, 0, n.width, n.height), c?.setStill(e.matches);
	}), u(), requestAnimationFrame(p), import("./snowpack.js").then(({ createSnowpack: t }) => {
		c = t(), c.setStill(e.matches);
	}).catch((e) => {
		console.warn("Snowpack unavailable", e);
	});
}();
