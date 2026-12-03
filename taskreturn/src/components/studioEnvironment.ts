import * as T from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export function loadStudioEnvironment(scene: T.Scene, renderer: T.WebGLRenderer, invalidate: () => void) {
  let disposed = false;
  let environment: T.WebGLRenderTarget | undefined;
  new RGBELoader().load('/assets/studio.hdr', texture => {
    if (disposed) { texture.dispose(); return; }
    const generator = new T.PMREMGenerator(renderer);
    environment = generator.fromEquirectangular(texture);
    scene.environment = environment.texture;
    scene.environmentIntensity = .8;
    texture.dispose(); generator.dispose(); invalidate();
  }, undefined, () => {});
  return () => { disposed = true; environment?.dispose(); };
}
