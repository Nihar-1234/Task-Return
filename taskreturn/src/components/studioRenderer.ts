import * as T from 'three';

export function createStudioRenderer(
  mount: HTMLElement,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  draw: (delta: number, reduced: boolean) => boolean,
  onLost: () => void,
  fit?: (aspect: number) => void,
) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const canvas = renderer.domElement;
  mount.appendChild(canvas);
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true, lost = false, frame = 0, previous = 0, samples = 0, total = 0, quality = 1.5;
  let width = 0, height = 0;

  function size() {
    width = mount.clientWidth;
    height = mount.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 520 ? 1.25 : quality, quality));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    fit?.(camera.aspect);
    camera.updateProjectionMatrix();
  }
  function request() {
    if (!frame && !lost && visible && !document.hidden) frame = requestAnimationFrame(render);
  }
  function render(now: number) {
    frame = 0;
    if (lost || document.hidden || !visible || !width || !height) return;
    const elapsed = previous ? (now - previous) / 1000 : 0;
    if (elapsed > 0 && elapsed < .12 && samples < 60) {
      total += elapsed;
      if (++samples === 60 && total > 1.55) { quality = 1; size(); }
    }
    previous = now;
    const continueRendering = draw(Math.min(elapsed || 1 / 60, .05), media.matches);
    renderer.render(scene, camera);
    mount.dataset.ready = 'true';
    if (continueRendering) request();
    else previous = 0;
  }
  function sync() { previous = 0; request(); }
  function contextLost(event: Event) { event.preventDefault(); lost = true; onLost(); }
  const resize = new ResizeObserver(() => { size(); request(); });
  const viewport = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  resize.observe(mount);
  viewport.observe(mount);
  canvas.addEventListener('webglcontextlost', contextLost);
  document.addEventListener('visibilitychange', sync);
  media.addEventListener('change', sync);
  size();
  request();

  return {
    renderer, request,
    dispose() {
      lost = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      viewport.disconnect();
      canvas.removeEventListener('webglcontextlost', contextLost);
      document.removeEventListener('visibilitychange', sync);
      media.removeEventListener('change', sync);
      const geometries = new Set<T.BufferGeometry>();
      const materials = new Set<T.Material>();
      scene.traverse(object => {
        if (!(object instanceof T.Mesh || object instanceof T.Points)) return;
        geometries.add(object.geometry);
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
        if (object instanceof T.InstancedMesh) object.dispose();
      });
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      renderer.dispose();
      canvas.remove();
      delete mount.dataset.ready;
    },
  };
}
