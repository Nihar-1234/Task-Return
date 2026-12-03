import * as THREE from 'three';

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uEnergy;
  attribute float aSeed;
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vLight;
  void main() {
    vColor = aColor;
    vLight = .55 + .45 * sin(uTime * 1.8 + aSeed * 60.0) + uEnergy;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp((1.6 + aSeed * 2.0) * aSize * uPixelRatio * (12.0 / -mv.z), 1.0, 9.0);
  }
`;
const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord - .5) * 2.0;
    if (d > 1.0) discard;
    float core = exp(-d * d * 20.0);
    float halo = pow(1.0 - d, 2.8) * .4;
    gl_FragColor = vec4(vColor * (1.2 + vLight * 1.8), (core + halo) * (.45 + vLight * .55));
  }
`;

function lightMaterial(color: string, intensity = 2) {
  const c = new THREE.Color(color).multiplyScalar(intensity);
  return new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: .92 });
}

export function createVfx(scene: THREE.Scene, screenParent: THREE.Object3D, pixelRatio: number, compact: boolean) {
  const root = new THREE.Group();
  scene.add(root);
  const screenRoot = new THREE.Group();
  screenRoot.position.z=.19;
  screenParent.add(screenRoot);
  const uniforms = { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio }, uEnergy: { value: 0 } };
  const pointMaterial = new THREE.ShaderMaterial({
    uniforms, vertexShader: vertex, fragmentShader: fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  function cloud(positions: Float32Array, color: string, secondColor: string, parent: THREE.Object3D, size=1) {
    const count = positions.length / 3;
    const seeds = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const a = new THREE.Color(color), b = new THREE.Color(secondColor), mix = new THREE.Color();
    for (let i = 0; i < count; i++) {
      seeds[i] = noise(i + 1);
      mix.copy(a).lerp(b, noise(i + 53));
      colors.set([mix.r, mix.g, mix.b], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geometry.setAttribute('aSize',new THREE.BufferAttribute(new Float32Array(count).fill(size),1));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    const points = new THREE.Points(geometry, pointMaterial);
    parent.add(points);
    return points;
  }

  // Beveled glass shield, drawn as a closed spatial spline with independently lit rims.
  const shield = new THREE.Group();
  shield.position.set(.05, 2.25, -.15);
  shield.rotation.y = .08; shield.scale.set(1.18,1.25,1);
  root.add(shield);
  const outline = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.92, 0), new THREE.Vector3(.83, 1.53, .03),
    new THREE.Vector3(1.58, 1.26, .02), new THREE.Vector3(1.53, .24, .04),
    new THREE.Vector3(1.24, -.72, .08), new THREE.Vector3(.62, -1.37, .12),
    new THREE.Vector3(0, -1.72, .13), new THREE.Vector3(-.62, -1.37, .12),
    new THREE.Vector3(-1.24, -.72, .08), new THREE.Vector3(-1.53, .24, .04),
    new THREE.Vector3(-1.58, 1.26, .02), new THREE.Vector3(-.83, 1.53, .03),
  ], true, 'catmullrom', .22);
  const rim = new THREE.Mesh(new THREE.TubeGeometry(outline, 200, .018, 8, true), lightMaterial('#38ffd5', 3.1));
  shield.add(rim);
  const innerRim = new THREE.Mesh(new THREE.TubeGeometry(outline, 180, .006, 5, true), lightMaterial('#98fff3', 2.8));
  innerRim.scale.set(.94, .94, 1); innerRim.position.z = .035; shield.add(innerRim);
  const outerRim = new THREE.Mesh(new THREE.TubeGeometry(outline, 180, .007, 5, true), lightMaterial('#2bdcf2', 1.3));
  outerRim.scale.set(1.045, 1.045, 1); shield.add(outerRim);
  const contour = outline.getPoints(150);
  const shape = new THREE.Shape(contour.map(p => new THREE.Vector2(p.x, p.y)));
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshPhysicalMaterial({
    color: '#075b60', metalness: .3, roughness: .09, transparent: true, opacity: .10,
    side: THREE.DoubleSide, depthWrite: false, clearcoat: 1,
  }));
  glass.position.z = .02; shield.add(glass);

  const pathSamples = outline.getSpacedPoints(512);
  const sparkCount = compact ? 950 : 1900;
  const sparkPositions = new Float32Array(sparkCount * 3);
  const sparks = cloud(sparkPositions, '#39ffd9', '#6ddcff', shield);
  (sparks.geometry.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  const sparkSeeds = Array.from({ length: sparkCount }, (_, i) => [noise(i + 3), noise(i + 513), noise(i + 1003)]);

  // Rings are real tilted 3D orbits, so strands naturally pass in front of and behind the shield.
  const orbits: { mesh: THREE.Mesh; speed: number; phase: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.76 + i * .075, i === 0 ? .013 : .006, 6, 160, Math.PI * (i === 0 ? 1.6 : .95)),
      lightMaterial(i % 2 ? '#36bfff' : '#70ffe5', i === 0 ? 1.8 : 1.3),
    );
    ring.position.copy(shield.position); ring.position.z -= .18;
    ring.rotation.set(.18 + i * .22, -.35 + i * .16, i * 1.9);
    root.add(ring); orbits.push({ mesh: ring, speed: (i % 2 ? -.12 : .17), phase: i * 1.9 });
  }

  // Sweeping helical light ribbons, each with an actual traveling highlight.
  const ribbons: { material: THREE.ShaderMaterial; mesh: THREE.Mesh; phase: number }[] = [];
  for (let i = 0; i < 3; i++) {
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 150; j++) {
      const a = j / 150 * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * (3.5 + i * .25), .95 + Math.sin(a * 2 + i) * .35, Math.sin(a) * (1.65 + i * .1)));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(['#35e7ff', '#bc5dff', '#ffb54f'][i]) }, uPhase: { value: i * .31 } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float uTime; uniform vec3 uColor; uniform float uPhase; varying vec2 vUv;
        void main(){float t=fract(vUv.x-uTime*.075-uPhase);float pulse=pow(t,18.0);float edge=pow(sin(vUv.y*3.14159),.6);
        gl_FragColor=vec4(uColor*(.7+pulse*4.),(.35+pulse*.65)*edge);}`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, i === 0 ? .012 : .021, 6, true), material);
    mesh.rotation.z = i === 1 ? -.12 : .1; root.add(mesh);
    ribbons.push({ material, mesh, phase: i });
    const fine = new THREE.Mesh(new THREE.TubeGeometry(curve, 150, .004, 4, true), lightMaterial(['#64ffff', '#cd94ff', '#ffe4ad'][i], 1.3));
    fine.position.y = .065; mesh.add(fine);
  }

  // Paired cerebral hemispheres with folded cortical surfaces, a cerebellum, and a brain stem.
  const brain = new THREE.Group();
  brain.position.set(2.15, 2.72, .04); brain.scale.setScalar(.55); brain.rotation.z = -.09;
  screenRoot.add(brain);
  const brainCount = compact ? 2800 : 5200;
  const brainPositions = new Float32Array(brainCount * 3);
  for (let i = 0; i < brainCount; i++) {
    const hemisphere = i % 2 ? 1 : -1;
    const theta = noise(i * 3 + 7) * Math.PI * 2;
    const phi = Math.acos(2 * noise(i * 7 + 11) - 1);
    const fold = 1 + .052 * Math.sin(theta * 14 + Math.sin(phi * 9) * 2) + .035 * Math.sin(phi * 19 + theta * 5);
    let x = hemisphere * (.085 + .82 * Math.abs(Math.sin(phi) * Math.cos(theta))) * fold;
    let y = Math.cos(phi) * .68 * fold;
    let z = Math.sin(phi) * Math.sin(theta) * .72 * fold;
    y += .08 * Math.cos(z * 2);
    if (i > brainCount * .88) {
      x *= .53; y = y * .44 - .65; z = z * .61 - .32;
    }
    if (i > brainCount * .975) { x *= .22; y = -.65 - noise(i) * .55; z = -.2 + z * .25; }
    brainPositions.set([x, y, z], i * 3);
  }
  cloud(brainPositions, '#3ca6ee', '#a04fea', brain,.48);
  // Convoluted cortical ridges keep the silhouette legible as the hemispheres rotate.
  const foldMaterial=new THREE.LineBasicMaterial({color:new THREE.Color('#876adc').multiplyScalar(1.3),transparent:true,opacity:.36,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  for(const side of [-1,1])for(let ridge=0;ridge<8;ridge++){
    const points:THREE.Vector3[]=[];
    const phi=.3+ridge*.34;
    for(let j=0;j<=90;j++){
      const theta=-Math.PI*.5+j/90*Math.PI;
      const p=phi+Math.sin(theta*5+ridge*1.8)*.045;
      const fold=1+.052*Math.sin(theta*14+Math.sin(p*9)*2)+.035*Math.sin(p*19+theta*5);
      points.push(new THREE.Vector3(side*(.085+.82*Math.abs(Math.sin(p)*Math.cos(theta)))*fold,Math.cos(p)*.68*fold+.08*Math.cos(Math.sin(p)*Math.sin(theta)*1.44),Math.sin(p)*Math.sin(theta)*.72*fold));
    }
    brain.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),foldMaterial));
  }
  const connections: number[] = [], progress: number[] = [], phases: number[] = [];
  const nodes = 230;
  for (let i = 0; i < nodes; i++) {
    const a = Math.floor(i / nodes * brainCount) * 3;
    let found = 0;
    for (let j = i + 1; j < nodes && found < 4; j++) {
      const b = Math.floor(j / nodes * brainCount) * 3;
      const dx = brainPositions[a] - brainPositions[b], dy = brainPositions[a + 1] - brainPositions[b + 1], dz = brainPositions[a + 2] - brainPositions[b + 2];
      const distance = dx * dx + dy * dy + dz * dz;
      if (distance < .19 && distance > .025) {
        connections.push(...brainPositions.slice(a, a + 3), ...brainPositions.slice(b, b + 3));
        progress.push(0, 1); phases.push(noise(i + j), noise(i + j)); found++;
      }
    }
  }
  const connectionsGeometry = new THREE.BufferGeometry();
  connectionsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(connections, 3));
  connectionsGeometry.setAttribute('aProgress', new THREE.Float32BufferAttribute(progress, 1));
  connectionsGeometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  const synapseMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'attribute float aProgress;attribute float aPhase;varying float vP;varying float vPhase;void main(){vP=aProgress;vPhase=aPhase;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uTime;varying float vP;varying float vPhase;void main(){float p=fract(vP*.3-uTime*.3+vPhase);float signal=pow(p,22.);vec3 color=mix(vec3(.2,.55,.95),vec3(.8,.45,1.),vPhase);gl_FragColor=vec4(color*(.45+signal*4.),.10+signal*.85);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  brain.add(new THREE.LineSegments(connectionsGeometry, synapseMaterial));
  const brainHalo = new THREE.Mesh(new THREE.TorusGeometry(1.05, .006, 4, 100, Math.PI * 1.45), lightMaterial('#926aff', 1.6));
  brainHalo.rotation.x = Math.PI * .3; brain.add(brainHalo);
  const brainLight = new THREE.PointLight('#9b68ff', 9, 5, 2); brainLight.position.copy(brain.position); screenRoot.add(brainLight);

  // Spatial bar graphs: moving values, glowing wave crests, and depth instead of flat images.
  const graphs = [-1, 1].map((side, graphIndex) => {
    const group = new THREE.Group(); group.position.set(side * 2.02, 1.24, .025); group.scale.setScalar(.72); group.rotation.set(-.025, side * -.055, side * -.035); screenRoot.add(group);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.05, .018), new THREE.MeshPhysicalMaterial({ color: '#153246', metalness: .5, roughness: .15, transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide })); group.add(frame);
    const points = new Float32Array(80 * 3);
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(points, 3).setUsage(THREE.DynamicDrawUsage));
    const color = side < 0 ? '#cf7eff' : '#69e9ff';
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), toneMapped: false })); group.add(line);
    const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(.016, 1, .025), lightMaterial(color, .75), 40); group.add(bars);
    return { group, line, bars, graphIndex };
  });

  const dustCount = compact ? 150 : 350;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) dustPositions.set([(noise(i + 31) - .5) * 10, noise(i + 44) * 5, (noise(i + 91) - .5) * 5], i * 3);
  const dust = cloud(dustPositions, '#8bdfff', '#c6adff', root);
  const matrix = new THREE.Object3D();
  let lastTime=0, recoveredAt=-100;

  return {
    setPixelRatio(value:number){uniforms.uPixelRatio.value=value;},
    recover(){recoveredAt=lastTime;},
    update(time: number) {
      lastTime=time; uniforms.uEnergy.value=Math.exp(-Math.max(0,time-recoveredAt)*2.5)*1.5;
      uniforms.uTime.value = time; synapseMaterial.uniforms.uTime.value = time;
      shield.rotation.y = .08 + Math.sin(time * .32) * .075;
      shield.position.y = 2.25 + Math.sin(time * .65) * .035;
      const scale = 1 + Math.sin(time * .8) * .008; innerRim.scale.set(.94 * scale, .94 * scale, 1);
      for (let i = 0; i < sparkCount; i++) {
        const [a, b, c] = sparkSeeds[i];
        const t = ((a + time * (.04 + b * .018)) % 1) * 512;
        const p = pathSamples[Math.floor(t)];
        const spread = .035 + b * b * .32;
        sparkPositions[i * 3] = p.x + Math.sin(time * .9 + a * 50) * spread;
        sparkPositions[i * 3 + 1] = p.y + Math.cos(time + c * 50) * spread;
        sparkPositions[i * 3 + 2] = .06 + Math.sin(a * 40 + time) * spread * 1.5;
      }
      sparks.geometry.attributes.position.needsUpdate = true;
      for (const { mesh, speed, phase } of orbits) mesh.rotation.z = phase + time * speed;
      for (const { material, mesh, phase } of ribbons) { material.uniforms.uTime.value = time; mesh.rotation.y = Math.sin(time * .13 + phase) * .11; }
      brain.rotation.y = time * .13; brain.rotation.x = Math.sin(time * .19) * .15;
      brain.position.y = 2.72 + Math.sin(time * .7) * .035;
      brainHalo.rotation.z = -time * .22;
      brainLight.intensity = 8 + Math.sin(time * 1.7) * 2;
      dust.rotation.y = time * .013; dust.position.y = Math.sin(time * .2) * .09;
      for (const { line, bars, graphIndex } of graphs) {
        const positions = line.geometry.attributes.position;
        for (let i = 0; i < 80; i++) {
          const x = i / 79;
          const y = waveform(x, time, graphIndex);
          positions.setXYZ(i, (x - .5) * 1.7, y, .06 + Math.sin(x * 8 + time) * .04);
        }
        positions.needsUpdate = true;
        for (let i = 0; i < 40; i++) {
          const x = i / 39, height = waveform(x, time, graphIndex) + .44;
          matrix.position.set((x - .5) * 1.7, -.44 + height * .5, .035);
          matrix.scale.set(1, Math.max(.02, height), 1); matrix.updateMatrix(); bars.setMatrixAt(i, matrix.matrix);
        }
        bars.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

function noise(n: number) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
function waveform(x: number, time: number, index: number) {
  return -.28 + Math.sin(x * 12 - time * 1.5 + index) * .09 + Math.sin(x * 23 + time * 1.1) * .05 + Math.exp(-Math.pow((x - (.5 + Math.sin(time * .45 + index) * .23)) * 8, 2)) * .55;
}
