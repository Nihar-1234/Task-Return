import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { WEBGL_FALLBACK_COPY } from '../../utils/webgl';

export type RecoveryCoreState = 'idle' | 'task-active' | 'tab-hidden' | 'returned' | 'gentle-nudge' | 'time-mirror' | 'self-ghost' | 'micro-mission' | 'recovered' | 'session-completed';

const palette: Record<RecoveryCoreState, number> = {
  idle: 0x65d7df, 'task-active': 0x6af3de, 'tab-hidden': 0x658294,
  returned: 0x8cfff0, 'gentle-nudge': 0x9affed, 'time-mirror': 0x579dff,
  'self-ghost': 0xaa82ff, 'micro-mission': 0x35e0cd, recovered: 0x9effd6,
  'session-completed': 0xb7fff2,
};

// A soft radial point is generated in the fragment shader, with no bitmap assets.
function luminousPoints(positions: Float32Array, colors: Float32Array, sizes: Float32Array, insideGlass = false) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { pixels: { value: 350 }, energy: { value: 1 } },
    vertexShader: `attribute float size; varying vec3 vColor; uniform float pixels;
      void main(){ vColor=color; vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv; gl_PointSize=clamp(size*pixels/-mv.z,1.,48.); }`,
    fragmentShader: `varying vec3 vColor; uniform float energy;
      void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.)discard;
        float glow=exp(-r*r*4.); float hot=exp(-r*r*24.);
        ${insideGlass
          ? 'if(r>.68)discard; gl_FragColor=vec4(vColor*(hot*.85+glow*.2),1.);'
          : 'gl_FragColor=vec4(mix(vColor,vec3(1.),hot*.94),(glow*.48+hot)*energy*(1.-smoothstep(.67,1.,r)));'}
      }`,
    vertexColors: true, transparent: !insideGlass,
    blending: insideGlass ? THREE.NormalBlending : THREE.AdditiveBlending,
    depthWrite: insideGlass,
  });
  return new THREE.Points(geometry, material);
}

export default function RecoveryCore({ state }: { state: RecoveryCoreState }) {
  const host = useRef<HTMLDivElement>(null);
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    const mount = host.current;
    if (!mount) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch { mount.dataset.fallback = 'true'; return; }
    delete mount.dataset.fallback;
    let dpr = Math.min(devicePixelRatio, 1.85);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0, 0);
    renderer.domElement.style.maskImage = 'radial-gradient(ellipse 83% 76% at 50% 48%, #000 54%, transparent 91%)';
    mount.appendChild(renderer.domElement);
    let frame = 0;
    const onContextLost = (event: Event) => { event.preventDefault(); cancelAnimationFrame(frame); mount.dataset.fallback = 'true'; };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, .1, 50);
    camera.position.set(0, 1.25, 8.5);
    // Give transmission a dark studio to sample instead of the render target's
    // pale clear color. The stage mask blends this studio into the workspace.
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShaderMaterial({
      vertexShader: `varying vec3 vPosition;
        void main(){vPosition=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 vPosition;
        void main(){
          vec2 p=vPosition.xy-vec2(.9,-1.8);
          float teal=exp(-dot(p*p,vec2(.25,.68)));
          vec2 q=vPosition.xy-vec2(-.8,-2.4);
          float violet=exp(-dot(q*q,vec2(.47,.83)));
          gl_FragColor=vec4(vec3(.003,.006,.009)+teal*vec3(.004,.027,.025)+violet*vec3(.014,.009,.04),1.);
        }`,
    }));
    backdrop.position.z = -4;
    scene.add(backdrop);

    // Long studio softboxes give the glass and metal legible reflected highlights.
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x02080d);
    const softboxGeometry = new THREE.PlaneGeometry(1, 1);
    const softboxes: THREE.Mesh[] = [];
    const addSoftbox = (color: number, intensity: number, position: [number, number, number], scale: [number, number]) => {
      const panel = new THREE.Mesh(softboxGeometry, new THREE.ShaderMaterial({
        uniforms: { tint: { value: new THREE.Color(color).multiplyScalar(intensity) } },
        vertexShader: `varying vec2 vUv;
          void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 vUv; uniform vec3 tint;
          void main(){vec2 p=abs(vUv*2.-1.);
            float falloff=(1.-smoothstep(.1,1.,p.x))*(1.-smoothstep(.38,1.,p.y));
            gl_FragColor=vec4(tint*falloff,1.);}`,
        side: THREE.DoubleSide,
      }));
      panel.position.set(...position); panel.scale.set(scale[0], scale[1], 1); panel.lookAt(0, 0, 0); studio.add(panel); softboxes.push(panel);
    };
    addSoftbox(0xd7fff7, 5, [-4, 3, 3], [.55, 7]);
    addSoftbox(0x43ead4, 3.8, [3, .8, 3], [2.3, 5.5]);
    addSoftbox(0x8b69ff, 5.2, [1, -2, -3], [1.5, 6]);
    addSoftbox(0xf2ffff, 4, [0, 5, 1], [5, .35]);
    addSoftbox(0x66b7ed, 1.7, [-1, 0, -5], [3, 4]);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environmentTarget = pmrem.fromScene(studio, .025);
    scene.environment = environmentTarget.texture;
    scene.environmentIntensity = .72;
    scene.add(new THREE.AmbientLight(0x72a9b9, .36));
    const key = new THREE.PointLight(0x78fff0, 34, 13, 2); key.position.set(-3, 3.7, 4); scene.add(key);
    const violet = new THREE.PointLight(0x8b6aff, 30, 12, 2); violet.position.set(3, -1, 3); scene.add(violet);
    const white = new THREE.DirectionalLight(0xe4ffff, 2.2); white.position.set(-2, 4, 3); scene.add(white);

    const assembly = new THREE.Group();
    scene.add(assembly);
    const core = new THREE.Group();
    core.position.y = .35;
    assembly.add(core);

    // Opaque details behind the shell enter Three's refraction buffer.
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xb4e6e2, metalness: 0, roughness: .045, clearcoat: .65, clearcoatRoughness: .02,
      transmission: 1, thickness: .32, ior: 1.42, envMapIntensity: 1.45,
      attenuationColor: new THREE.Color(0x42bfae), attenuationDistance: 2.6,
      iridescence: .28, iridescenceIOR: 1.32, iridescenceThicknessRange: [120, 320],
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.2, 96, 64), glass);
    core.add(sphere);
    // A deep, slightly opaque inner volume gives the transparent shell a real
    // centre of mass and makes the silhouette read as a finished 3D object.
    const innerVolume = new THREE.Mesh(new THREE.SphereGeometry(1.105, 80, 56), new THREE.MeshPhysicalMaterial({
      color: 0x03151d, metalness: .04, roughness: .16, clearcoat: 1, clearcoatRoughness: .035,
      transmission: .28, thickness: .62, ior: 1.39, envMapIntensity: 1.55,
      attenuationColor: new THREE.Color(0x063c43), attenuationDistance: 1.55,
    }));
    core.add(innerVolume);
    const innerGlow = new THREE.Mesh(new THREE.SphereGeometry(1.075, 64, 48), new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `varying vec3 vNormal; varying vec3 vEye;
        void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vEye=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float time; varying vec3 vNormal; varying vec3 vEye;
        void main(){vec3 n=normalize(vNormal); float fres=pow(1.-max(dot(n,normalize(vEye)),0.),2.6);
          float top=smoothstep(-.15,.9,n.y); float pulse=.72+.18*sin(time*.72);
          vec3 c=mix(vec3(.005,.035,.05),vec3(.02,.22,.2),top)*pulse;
          gl_FragColor=vec4(c,fres*.34+.035);}`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    core.add(innerGlow);
    const edge = new THREE.Mesh(new THREE.SphereGeometry(1.205, 64, 48), new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(0x61e7d8) } },
      vertexShader: `varying vec3 vNormal; varying vec3 vEye;
        void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vEye=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform vec3 tint;varying vec3 vNormal;varying vec3 vEye;
        void main(){vec3 n=normalize(vNormal);float f=pow(1.-max(dot(n,normalize(vEye)),0.),4.);
          vec3 color=mix(vec3(.42,.18,1.),tint,smoothstep(-.9,.25,n.y));
          gl_FragColor=vec4(color,f*.3);}`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    core.add(edge);

    const bands: THREE.Group[] = [];
    const runners: Array<{ mesh: ReturnType<typeof luminousPoints>; phase: number; direction: number }> = [];
    const highlights: THREE.ShaderMaterial[] = [];
    const ringConfigs = [
      { radius: 1.92, width: .142, height: 0, tilt: [-1.26, .02, -.45], color: 0x68e2c9, light: 0xb7fff0 },
      { radius: 1.99, width: .126, height: .14, tilt: [1.18, -.04, .60], color: 0x879aff, light: 0xc2bbff },
      { radius: 1.24, width: .048, height: -.16, tilt: [-.99, .34, -.83], color: 0xa078f1, light: 0xbd9dfb },
    ];
    ringConfigs.forEach((config, index) => {
      const band = new THREE.Group();
      band.position.y = config.height;
      band.rotation.set(config.tilt[0], config.tilt[1], config.tilt[2], 'ZXY');
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(config.radius, config.width, 24, 224), new THREE.MeshPhysicalMaterial({
        color: config.color, metalness: .02, roughness: .032, clearcoat: 1, clearcoatRoughness: .017,
        transmission: .95, thickness: .12, ior: 1.39,
        iridescence: .55, iridescenceIOR: 1.4, iridescenceThicknessRange: [160, 440], envMapIntensity: 1.65,
      }));
      ribbon.scale.z = .43;
      band.add(ribbon);
      // The polished striations sit inside the ribbon and are visible through it.
      for (let filament = 0; filament < 6; filament += 1) {
        const offset = config.width * (filament / 5 * 1.7 - .85);
        const track = new THREE.Mesh(new THREE.TorusGeometry(config.radius + offset, filament % 3 === 0 ? .013 : .005, 8, 160), new THREE.MeshStandardMaterial({
          color: config.light, metalness: .65, roughness: .11,
          emissive: config.color, emissiveIntensity: filament % 3 === 0 ? .78 : .26,
        }));
        track.position.z = Math.sqrt(config.width ** 2 - offset ** 2) * .39;
        if (filament % 3 === 0) {
          track.position.z *= 1.2;
          track.material.emissiveIntensity = 1.55;
        }
        band.add(track);
      }
      const phase = index === 0 ? 2.65 : index === 1 ? .48 : 4.4;
      const highlight = new THREE.ShaderMaterial({
        uniforms: { phase: { value: phase }, tint: { value: new THREE.Color(config.light) }, energy: { value: 1 } },
        vertexShader: `varying vec2 vUv;
          void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 vUv; uniform float phase; uniform vec3 tint; uniform float energy;
          void main(){float d=1.-cos(vUv.x*6.2831853-phase);
            float streak=exp(-d*18.); float tail=exp(-d*3.5);
            float edge=pow(.5+.5*cos(vUv.y*12.56637),2.);
            gl_FragColor=vec4(mix(tint,vec3(1.),streak*.78),(streak*.57+tail*.13)*edge*energy);}`,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const sheen = new THREE.Mesh(new THREE.TorusGeometry(config.radius, config.width + .009, 16, 160), highlight);
      sheen.scale.z = .44;
      band.add(sheen);
      highlights.push(highlight);

      const count = index === 2 ? 18 : 48;
      const coordinates = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const color = new THREE.Color(config.light);
      for (let i = 0; i < count; i += 1) {
        const t = i / count;
        const angle = (t - .55) * 1.1 + Math.sin(i * 13.3) * .065;
        const radius = config.radius + config.width + .04 + Math.sin(i * 17.3) * .11;
        coordinates[i * 3] = Math.cos(angle) * radius;
        coordinates[i * 3 + 1] = Math.sin(angle) * radius;
        coordinates[i * 3 + 2] = Math.sin(i * 7.2) * .13;
        color.toArray(colors, i * 3);
        sizes[i] = (.052 + (i % 7 === 0 ? .34 : .18) * Math.sin(Math.PI * t)) * (index === 2 ? .48 : 1);
      }
      const runner = luminousPoints(coordinates, colors, sizes);
      band.add(runner);
      runners.push({ mesh: runner, phase, direction: index === 1 ? -1 : 1 });
      core.add(band); bands.push(band);
    });

    const particleCount = 560;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const particleColor = new THREE.Color();
    for (let i = 0; i < particleCount; i += 1) {
      const y = 1 - 2 * (i + .5) / particleCount;
      const radius = .69 + (i * .618034 % 1) * .47;
      const a = i * 2.399963, r = Math.sqrt(1 - y * y) * radius;
      positions[i * 3] = Math.cos(a) * r; positions[i * 3 + 1] = y * radius; positions[i * 3 + 2] = Math.sin(a) * r;
      particleColor.setHex(y < -.28 ? 0xb7aaff : 0x8cf6e5).toArray(colors, i * 3);
      sizes[i] = i % 17 === 0 ? .058 : .022 + (i % 4) * .007;
    }
    const constellation = luminousPoints(positions, colors, sizes, true);
    core.add(constellation);

    const pedestal = new THREE.Group(); pedestal.position.y = -1.43; assembly.add(pedestal);
    const profile = [
      [0, 0], [1.14, 0], [1.22, .018], [1.25, .054], [1.245, .088], [1.21, .125],
      [1.19, .141], [1.18, .164], [1.135, .189], [1.08, .201], [1.06, .217],
      [1.05, .239], [1.02, .255], [.95, .27], [.9, .285], [.84, .292], [0, .292],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const base = new THREE.Mesh(new THREE.LatheGeometry(profile, 128), new THREE.MeshPhysicalMaterial({
      color: 0x354981, metalness: .36, roughness: .07, clearcoat: 1, clearcoatRoughness: .035,
      transmission: .56, thickness: .18, ior: 1.43,
      iridescence: .55, iridescenceThicknessRange: [180, 420], envMapIntensity: 1.9,
    }));
    pedestal.add(base);
    const baseLayers = [[1.22, .038], [1.23, .077], [1.18, .111], [1.16, .143], [1.13, .176], [1.06, .198], [1.03, .233], [.98, .252], [.9, .27]];
    baseLayers.forEach(([radius, height], index) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .012, 8, 128), new THREE.MeshStandardMaterial({
        color: index % 2 ? 0x6c76bd : 0x9cd5de, metalness: .76, roughness: .085,
        emissive: index % 2 ? 0x292555 : 0x1b555a, emissiveIntensity: .55,
      }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = height;
      pedestal.add(ring);
    });
    const contact = new THREE.Mesh(new THREE.SphereGeometry(.48, 48, 24), glass);
    contact.scale.set(1, .29, 1); contact.position.y = .28; pedestal.add(contact);

    const floorUniforms = { time: { value: 0 }, energy: { value: 1 } };

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 6), new THREE.ShaderMaterial({
      uniforms: floorUniforms,
      vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUv; uniform float time; uniform float energy;
        void main(){
          vec2 p=(vUv-.5)*2.;
          vec2 t=p-vec2(.29,.13);
          float teal=exp(-dot(t*t,vec2(8.,9.)));
          vec2 v=p+vec2(.11,-.14);
          float violet=exp(-dot(v*v,vec2(14.,22.)));
          float beam=exp(-abs(p.y-p.x*.36+.08+sin(time*.45)*.023)*19.)
            *exp(-abs(p.x-.36)*2.4)*smoothstep(-.19,.32,p.x);
          float shadow=1.-.94*exp(-dot(p*p,vec2(24.,37.)));
          float fade=(1.-smoothstep(.45,.99,abs(p.x)))*(1.-smoothstep(.46,.99,abs(p.y)));
          vec3 light=vec3(.37,.89,.86)*teal*.68+vec3(.27,.17,.95)*violet*.69+vec3(.55,1.,.95)*beam*.47;
          gl_FragColor=vec4(light*shadow*energy,fade*.86);
        }`,
      transparent: true, depthWrite: false,
    }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.435; assembly.add(floor);

    // Intervention silhouettes share the same scene and lighting as the core.
    // They crossfade rather than mounting separate WebGL canvases.
    const variantGroups: Record<string, THREE.Group> = {};
    const variantMaterials: THREE.Material[] = [];
    const makeVariantMaterial = (color: number, opacity: number) => {
      const material = new THREE.MeshPhysicalMaterial({ color, metalness: .2, roughness: .08, transmission: .55, thickness: .12, emissive: color, emissiveIntensity: .45, transparent: true, opacity, depthWrite: false });
      variantMaterials.push(material); return material;
    };
    const nudgeWave = new THREE.Mesh(new THREE.TorusGeometry(1.4, .014, 8, 128), makeVariantMaterial(0x54f5e2, 0));
    nudgeWave.rotation.x = Math.PI / 2; nudgeWave.position.y = .35; assembly.add(nudgeWave);
    const mirror = new THREE.Group(); mirror.position.set(0, .24, 0); mirror.visible = true; assembly.add(mirror); variantGroups['time-mirror'] = mirror;
    const hourglassMaterial = makeVariantMaterial(0x62dff0, 0);
    const upperChamber = new THREE.Mesh(new THREE.ConeGeometry(.68, 1.16, 64, 1, true), hourglassMaterial); upperChamber.position.y = .62; upperChamber.rotation.z = Math.PI; mirror.add(upperChamber);
    const lowerChamber = new THREE.Mesh(new THREE.ConeGeometry(.68, 1.16, 64, 1, true), hourglassMaterial); lowerChamber.position.y = -.62; mirror.add(lowerChamber);
    const waist = new THREE.Mesh(new THREE.TorusGeometry(.13, .035, 12, 64), makeVariantMaterial(0xa6faff, 0)); waist.rotation.x = Math.PI / 2; mirror.add(waist);
    [upperChamber, lowerChamber].forEach(chamber => { const edge = new THREE.Mesh(new THREE.TorusGeometry(.68, .025, 10, 64), makeVariantMaterial(0x8eefff, 0)); edge.rotation.x = Math.PI / 2; edge.position.y = chamber.position.y + (chamber.position.y > 0 ? .56 : -.56); mirror.add(edge); });
    const ghost = new THREE.Group(); ghost.position.y = .2; assembly.add(ghost); variantGroups['self-ghost'] = ghost;
    const trajectoryMaterials = [makeVariantMaterial(0x56e6e2, 0), makeVariantMaterial(0xa98cff, 0)];
    [[-0.35, 0.1, 0.72], [0.38, -0.05, 0.64]].forEach(([offset, depth, lift], index) => {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.5, -.55 + offset, depth), new THREE.Vector3(-.55, .12 + offset, depth), new THREE.Vector3(.35, -.1 + offset, depth), new THREE.Vector3(1.5, lift + offset, depth)]);
      const trajectory = new THREE.Mesh(new THREE.TubeGeometry(curve, 56, .024, 8, false), trajectoryMaterials[index]); ghost.add(trajectory);
      for (let marker = 0; marker < 4; marker += 1) { const dot = new THREE.Mesh(new THREE.SphereGeometry(.055, 16, 12), trajectoryMaterials[index]); dot.position.copy(curve.getPoint(marker / 3)); ghost.add(dot); }
    });
    const mission = new THREE.Group(); mission.position.y = .25; assembly.add(mission); variantGroups['micro-mission'] = mission;
    [1.35, 1.02, .69].forEach((radius, index) => { const targetRing = new THREE.Mesh(new THREE.TorusGeometry(radius, .018, 8, 96), makeVariantMaterial(index === 1 ? 0x74dfff : 0x4fe9da, 0)); targetRing.rotation.x = Math.PI / 2; targetRing.rotation.z = index * .45; mission.add(targetRing); });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(.34, 2), makeVariantMaterial(0x9cecff, 0)); crystal.position.z = .16; mission.add(crystal);
    const objectiveMarker = new THREE.Mesh(new THREE.TorusGeometry(.46, .016, 8, 64), makeVariantMaterial(0x75a8ff, 0)); objectiveMarker.rotation.y = Math.PI / 2; objectiveMarker.position.z = .2; mission.add(objectiveMarker);

    const clock = new THREE.Clock(); const targetPointer = new THREE.Vector2(); const pointer = new THREE.Vector2();
    const targetColor = new THREE.Color(); let disposed = false; let time = 0; let inViewport = true; let sampledFrames = 0; let sampledSeconds = 0;
    const resize = () => {
      const width = Math.max(mount.clientWidth, 1), height = Math.max(mount.clientHeight, 1);
      renderer.setSize(width, height, false); camera.aspect = width / height;
      // Preserve a margin around every orbit and the base on narrow panels.
      camera.position.z = Math.max(8.25, 8.75 / camera.aspect);
      camera.lookAt(0, -.16, 0);
      camera.updateProjectionMatrix();
      const pixels = height * dpr * .82;
      constellation.material.uniforms.pixels.value = pixels;
      runners.forEach(({ mesh }) => { mesh.material.uniforms.pixels.value = pixels; });
    };
    const observer = new ResizeObserver(resize); observer.observe(mount); resize();
    const onPointer = (event: PointerEvent) => { const rect = mount.getBoundingClientRect(); targetPointer.set(((event.clientX - rect.left) / rect.width - .5) * 2, ((event.clientY - rect.top) / rect.height - .5) * 2); };
    const onLeave = () => targetPointer.set(0,0);
    mount.addEventListener('pointermove', onPointer); mount.addEventListener('pointerleave', onLeave);
    const animate = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), .04); time += delta * (reduced ? 0 : 1);
      if (!reduced && sampledFrames < 120) { sampledFrames += 1; sampledSeconds += delta; if (sampledFrames === 120 && sampledSeconds > 2.75 && dpr > 1.15) { dpr = Math.min(devicePixelRatio, 1.15); renderer.setPixelRatio(dpr); resize(); } }
      const easing = 1 - Math.exp(-delta * 4);
      pointer.lerp(targetPointer, easing);
      assembly.rotation.y = reduced ? 0 : pointer.x * .095;
      assembly.rotation.x = reduced ? 0 : pointer.y * .025;
      core.position.y = .29 + Math.sin(time * .74) * .035;
      const activeVisual = stateRef.current;
      const isMirror = activeVisual === 'time-mirror';
      const isGhost = activeVisual === 'self-ghost';
      const isMission = activeVisual === 'micro-mission';
      const variantScale = isMirror || isGhost || isMission ? .72 : 1;
      core.scale.setScalar(THREE.MathUtils.damp(core.scale.x, variantScale, 5, delta));
      const variantOpacity = (material: THREE.Material, visible: boolean) => { material.opacity = THREE.MathUtils.damp(material.opacity, visible ? 1 : 0, 7, delta); material.transparent = true; };
      variantMaterials.forEach(material => variantOpacity(material, false));
      if (isMirror) mirror.traverse(object => { const mesh = object as THREE.Mesh; if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(material => variantOpacity(material, true)); });
      if (isGhost) ghost.traverse(object => { const mesh = object as THREE.Mesh; if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(material => variantOpacity(material, true)); });
      if (isMission) mission.traverse(object => { const mesh = object as THREE.Mesh; if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(material => variantOpacity(material, true)); });
      variantOpacity((nudgeWave.material as THREE.Material), activeVisual === 'gentle-nudge' || activeVisual === 'returned');
      nudgeWave.scale.setScalar(1 + (activeVisual === 'gentle-nudge' ? .13 + Math.sin(time * 2.4) * .08 : 0));
      mirror.rotation.y = time * .12; mirror.rotation.z = Math.sin(time * .48) * .025;
      ghost.rotation.y = Math.sin(time * .24) * .12; ghost.position.z = Math.sin(time * .32) * .04;
      mission.rotation.y = time * .22; mission.rotation.z = Math.sin(time * .36) * .04; crystal.rotation.y = time * .8; objectiveMarker.rotation.z = time * .65;
      constellation.rotation.y = time * .17;
      bands.forEach((band, i) => {
        const original = ringConfigs[i].tilt;
        band.rotation.x = original[0] + Math.sin(time * .29 + i * 2) * .105;
        band.rotation.y = original[1] + Math.sin(time * .23 + i) * .13;
        band.rotation.z = original[2] + Math.sin(time * .19 + i * 1.8) * .11;
      });
      const active = stateRef.current;
      const nudge = active === 'gentle-nudge' || active === 'returned';
      floorUniforms.time.value = time;
      floorUniforms.energy.value = THREE.MathUtils.damp(floorUniforms.energy.value, nudge ? 1.35 : 1, 2, delta);
      runners.forEach(({ mesh, phase, direction }, index) => {
        const angle = phase + Math.sin(time * .58 + index * .8) * .43 * direction;
        mesh.rotation.z = angle;
        mesh.material.uniforms.energy.value = floorUniforms.energy.value * (.92 + Math.sin(time * 1.8 + index) * .12);
        highlights[index].uniforms.phase.value = angle - .08 * direction;
        highlights[index].uniforms.energy.value = floorUniforms.energy.value;
      });
      // Keep the assembly and the inner volume moving as one optical object.
      // The tiny phase offsets prevent the rotation from ever looking like a
      // flat CSS spin while remaining slow enough to preserve the glass shape.
      const orbit = time * .105;
      core.rotation.y = orbit;
      core.rotation.z = Math.sin(time * .23) * .028;
      sphere.rotation.x = time * .035;
      sphere.rotation.z = -time * .022;
      innerVolume.rotation.y = -time * .048;
      innerGlow.rotation.y = time * .062;
      innerGlow.material.uniforms.time.value = time;
      targetColor.setHex(palette[active]); key.color.lerp(targetColor, easing * .3);
      key.intensity = THREE.MathUtils.damp(key.intensity, nudge ? 47 : 34, 2, delta);
      renderer.render(scene, camera); frame = requestAnimationFrame(animate);
    };
    const restart = () => { cancelAnimationFrame(frame); if (!disposed && !document.hidden && inViewport && mount.dataset.fallback !== 'true') { clock.getDelta(); frame = requestAnimationFrame(animate); } };
    const onVisibility = () => restart();
    const viewportObserver = new IntersectionObserver(entries => { inViewport = entries[0]?.isIntersecting ?? true; restart(); }, { rootMargin: '120px' });
    viewportObserver.observe(mount);
    document.addEventListener('visibilitychange', onVisibility); frame = requestAnimationFrame(animate);
    return () => {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); viewportObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility); mount.removeEventListener('pointermove', onPointer); mount.removeEventListener('pointerleave', onLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
      scene.traverse(object => { const mesh = object as THREE.Mesh; if (mesh.geometry) geometries.add(mesh.geometry); if (Array.isArray(mesh.material)) mesh.material.forEach(material => materials.add(material)); else if (mesh.material) materials.add(mesh.material); });
      geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
      softboxGeometry.dispose(); softboxes.forEach(box => (box.material as THREE.Material).dispose());
      environmentTarget.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);
  return <div className="recovery-core-canvas" ref={host} aria-label="Animated optical glass recovery core with luminous orbital bands"><div className="core-fallback" role="status"><span>{WEBGL_FALLBACK_COPY.core}</span></div></div>;
}
