function e() {
	let t = document.querySelector(".profile-pic-wrapper");
	t ? function(e) {
		import("./cloud.js").then(({ createCloud: t }) => t(e)).catch((e) => {
			console.warn("Portrait effect unavailable", e);
		});
	}(t) : requestAnimationFrame(e);
}
matchMedia("(prefers-reduced-motion: reduce)").matches || e();
