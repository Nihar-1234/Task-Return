import * as T from 'three';

/** Analytic light falloff avoids a full-screen bloom pass. */
export function opticalHalo(color: string, radius: number) {
  return new T.Mesh(new T.PlaneGeometry(radius * 2, radius * 2), new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(color) } },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 tint;varying vec2 v;void main(){float r=length((v-.5)*2.);float a=exp(-r*r*10.)*(1.-smoothstep(.6,1.,r));gl_FragColor=vec4(tint,a*.48);}',
  }));
}

export function lightPath(points: T.Vector3[], color: string, radius = .016) {
  const curve = new T.CatmullRomCurve3(points);
  const mesh = new T.Mesh(new T.TubeGeometry(curve, 100, radius, 8), new T.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 2, metalness: .5, roughness: .19,
  }));
  return { mesh, curve };
}
