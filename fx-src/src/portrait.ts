// Turns the hero photo into a 3D point cloud. Without WebGL, or with reduced motion, the photo stays.

const HOST = '.profile-pic-wrapper';

function start(host: HTMLElement): void {
  import('./cloud').then(({ createCloud }) => createCloud(host)).catch((error: unknown) => {
    console.warn('Portrait effect unavailable', error);
  });
}

function waitForHost(): void {
  const host = document.querySelector<HTMLElement>(HOST);
  if (host) start(host);
  else requestAnimationFrame(waitForHost);
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) waitForHost();
