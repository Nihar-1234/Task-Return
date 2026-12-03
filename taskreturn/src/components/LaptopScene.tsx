import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { opticalHalo, lightPath } from './opticalEffects';
import { createStudioRenderer } from './studioRenderer';

let introPlayed = false;

function paintDisplay(canvas: HTMLCanvasElement, resumed: boolean) {
  const ctx = canvas.getContext('2d')!;
  const { width, height } = canvas;
  const fill = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  };
  const text = (value: string, x: number, y: number, size: number, color = '#edf3f8', weight = 500) => {
    ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui`; ctx.fillText(value, x, y);
  };
  fill('#101923', 0, 0, width, height);
  fill('#151f2a', 0, 0, width, 70);
  fill('#76dce9', 26, 23, 5, 26);
  text('TaskReturn', 47, 47, 26, '#f0f5fa', 700);
  text('DEMO SESSION', 890, 43, 17, '#93aab6', 650);
  fill('#32414e', 0, 69, width, 1);
  fill('#1b2a37', 30, 105, 684, 459);
  fill('#121f2a', 731, 105, 356, 459);
  text('READING TASK', 58, 151, 18, '#90d9e4', 700);
  text('Gardens Above the Street', 58, 211, 40, '#eef5fa', 700);
  const lines = [
    'Across many cities, unused rooftops are becoming',
    'small gardens. Lightweight soil beds can support',
    'herbs, grasses, and flowering plants.',
    'These gardens create pockets of habitat for bees',
    'and butterflies while shading the surfaces below.',
  ];
  lines.forEach((line, index) => text(line, 59, 274 + index * 39 + (index > 2 ? 19 : 0), 23, '#bac8d4'));
  text('QUESTION 01 / 02', 755, 152, 17, '#90d9e4', 700);
  text('Which benefit is described', 755, 204, 23);
  text('in the passage?', 755, 236, 23);
  ['Habitat for pollinators', 'More street traffic', 'Taller buildings'].forEach((line, index) => {
    fill(resumed && index === 0 ? '#244354' : '#24323d', 753, 270 + index * 62, 310, 46);
    text(line, 769, 300 + index * 62, 19, '#d6e1e9');
  });
  fill('#344552', 32, 620, 1054, 3);
  fill('#78dbe7', 32, 620, resumed ? 526 : 112, 3);
  text(resumed ? 'Task resumed' : 'Reading workspace', 32, 657, 17, '#a2b9c9');
}

export default function LaptopScene({ resumed }: { resumed: boolean }) {
  const mount = useRef<HTMLDivElement>(null);
  const update = useRef<(value: boolean) => void>(() => {});
  const current = useRef(resumed);
  const [failed, setFailed] = useState(false);
  useEffect(() => { current.current = resumed; update.current(resumed); }, [resumed]);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(30, 1, .1, 45);
    const model = new T.Group();
    scene.add(model);
    const aluminum = new T.MeshStandardMaterial({ color: '#516581', metalness: .94, roughness: .23 });
    const chamfer = new T.MeshStandardMaterial({ color: '#c4d0db', metalness: .91, roughness: .21 });
    const graphite = new T.MeshStandardMaterial({ color: '#171e28', metalness: .54, roughness: .44 });
    const keys = new T.MeshStandardMaterial({ color: '#222933', metalness: .13, roughness: .5 });
    function fitted(parent: T.Object3D, material: T.Material, dimensions: [number, number, number], at: [number, number, number], radius: number) {
      const mesh = new T.Mesh(new RoundedBoxGeometry(...dimensions, 2, radius), material);
      mesh.position.set(...at);
      parent.add(mesh);
      return mesh;
    }
    fitted(model, aluminum, [6.42, .18, 4.04], [0, .14, 0], .075);
    fitted(model, chamfer, [6.39, .035, 4.01], [0, .226, 0], .016);
    fitted(model, graphite, [6.30, .055, 3.94], [0, .063, 0], .026);
    fitted(model, graphite, [5.18, .018, 2.13], [0, .249, -.61], .009);
    fitted(model, graphite, [2.48, .012, 1.12], [0, .252, 1.11], .006);
    fitted(model, aluminum, [2.43, .014, 1.072], [0, .259, 1.11], .007);
    fitted(model, graphite, [.66, .035, .08], [0, .205, 2.01], .016);
    for (const x of [-2.36, 2.36]) {
      fitted(model, graphite, [.71, .20, .22], [x, .263, -1.80], .066);
    }
    const keyBank = new T.InstancedMesh(new RoundedBoxGeometry(.32, .046, .29, 2, .021), keys, 84);
    const marks = new T.InstancedMesh(
      new T.BoxGeometry(.079, .002, .014), new T.MeshBasicMaterial({ color: '#a2aeb5' }), 84,
    );
    const point = new T.Object3D();
    for (let index = 0; index < 84; index++) {
      const col = index % 14, row = Math.floor(index / 14);
      point.position.set(-2.36 + col * .363, .277, -1.53 + row * .335);
      point.updateMatrix();
      keyBank.setMatrixAt(index, point.matrix);
      point.position.y += .024;
      point.updateMatrix();
      marks.setMatrixAt(index, point.matrix);
    }
    fitted(model, keys, [1.96, .049, .275], [0, .28, .43], .024);
    model.add(keyBank, marks);
    const speakers = new T.InstancedMesh(new T.CircleGeometry(.015, 6), graphite, 184);
    point.rotation.x = -Math.PI / 2;
    for (let index = 0; index < 184; index++) {
      const side = index < 92 ? -1 : 1, cell = index % 92;
      point.position.set(side * (2.70 + (cell % 4) * .089), .246, -1.57 + Math.floor(cell / 4) * .082);
      point.updateMatrix();
      speakers.setMatrixAt(index, point.matrix);
    }
    model.add(speakers);

    const lid = new T.Group();
    lid.position.set(0, .284, -1.87);
    lid.rotation.x = -.19;
    model.add(lid);
    fitted(lid, aluminum, [6.36, 3.94, .13], [0, 1.97, 0], .062);
    fitted(lid, graphite, [6.28, 3.855, .046], [0, 1.972, .056], .022);
    const display = document.createElement('canvas');
    display.width = 1120; display.height = 690;
    paintDisplay(display, current.current);
    const texture = new T.CanvasTexture(display);
    texture.colorSpace = T.SRGBColorSpace;
    const displayMaterial = new T.MeshBasicMaterial({ map: texture, toneMapped: false, color: '#dddddd' });
    const panel = new T.Mesh(new T.PlaneGeometry(6.04, 3.72), displayMaterial);
    panel.position.set(0, 1.965, .082); lid.add(panel);
    const coating = new T.MeshPhysicalMaterial({
      color: '#bcd7ef', metalness: .72, roughness: .17, clearcoat: 1, transparent: true, opacity: .13, depthWrite: false,
    });
    const glass = new T.Mesh(new T.PlaneGeometry(6.15, 3.76), coating);
    glass.position.set(0, 1.965, .085); lid.add(glass);
    fitted(lid, keys, [.095, .034, .013], [0, 3.875, .083], .006);

    const shadow = new T.Mesh(new T.PlaneGeometry(10.5, 7.1), new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 v; void main(){float r=length((v-.5)*2.); gl_FragColor=vec4(.003,.006,.012,.86*exp(-3.2*r*r)*(1.-smoothstep(.38,1.,r)));}',
    }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = .001; scene.add(shadow);
    scene.add(new T.HemisphereLight('#cfe3f4', '#39414d', 1.55));
    const key = new T.DirectionalLight('#ecf5ff', 2.4); key.position.set(-4, 7, 5); scene.add(key);
    const rim = new T.DirectionalLight('#87c9f4', 2.2); rim.position.set(3, 4, -5); scene.add(rim);
    const fill = new T.DirectionalLight('#f3d3bd', .66); fill.position.set(6, 1, 4); scene.add(fill);

    const cyanMetal = new T.MeshStandardMaterial({color:'#27e6ed',emissive:'#03cbdc',emissiveIntensity:1.8,metalness:.7,roughness:.2});
    fitted(model, cyanMetal, [6.1,.018,.027], [0,.16,2.025], .008);
    const platform = new T.Mesh(new T.CylinderGeometry(4.6,4.8,.16,100), new T.MeshPhysicalMaterial({color:'#09172c',metalness:.65,roughness:.32,clearcoat:1}));
    platform.position.y=-.15; scene.add(platform);
    const tracks: T.Mesh[]=[];
    for(let i=0;i<3;i++) {
      const ring=new T.Mesh(new T.TorusGeometry(4.0+i*.3,.016,8,140,Math.PI*1.7),new T.MeshBasicMaterial({color:['#16e7ef','#6855ff','#ef60df'][i]}));
      ring.rotation.x=Math.PI/2;ring.position.y=-.057;scene.add(ring);tracks.push(ring);
    }
    const particleCount = 260;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);
    const particleSizes = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const a = i * 2.399963;
      const r = 3.1 + (i % 23) * .065;
      particlePositions[i * 3] = Math.cos(a) * r;
      particlePositions[i * 3 + 1] = .35 + (i % 31) * .19;
      particlePositions[i * 3 + 2] = Math.sin(a) * r * .72 - .4;
      const color = new T.Color(['#5fe8ff', '#8e72ff', '#ef75d9', '#70f6c4'][i % 4]);
      color.toArray(particleColors, i * 3);
      particleSizes[i] = i % 19 === 0 ? .16 : .055 + (i % 5) * .012;
    }
    const particleGeometry = new T.BufferGeometry();
    particleGeometry.setAttribute('position', new T.BufferAttribute(particlePositions, 3));
    particleGeometry.setAttribute('color', new T.BufferAttribute(particleColors, 3));
    particleGeometry.setAttribute('size', new T.BufferAttribute(particleSizes, 1));
    const particleMaterial = new T.ShaderMaterial({
      uniforms: { pixels: { value: 420 } },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float size; varying vec3 vColor; uniform float pixels;
        void main(){vColor=color;vec4 mv=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*pixels/-mv.z,1.,18.);}`,
      fragmentShader: `varying vec3 vColor;
        void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
          float glow=exp(-r*r*5.);gl_FragColor=vec4(vColor,glow*.7);}`,
    });
    const particles = new T.Points(particleGeometry, particleMaterial);
    scene.add(particles);
    const beams: T.Mesh[]=[];
    for(let i=0;i<3;i++) {
      const halo=opticalHalo(['#04bbeb','#7041ff','#ef35bb'][i],4.5);
      halo.position.set((i-1)*3,2,-3.4);scene.add(halo);beams.push(halo);
      const lamp=new T.PointLight(['#04ddff','#9952ff','#ff58c9'][i],38,16,2);lamp.position.set((i-1)*4,3,2);scene.add(lamp);
    }
    const cables=[-1,1].map(side=>lightPath([new T.Vector3(side*3.2,.2,.5),new T.Vector3(side*4,.35,1.2),new T.Vector3(side*4.5,.4,-2),new T.Vector3(side*3,3,-3)],side<0?'#13e9ee':'#bb54fa',.025));
    cables.forEach(({mesh})=>scene.add(mesh));
    const signals=cables.map(()=>{const mesh=new T.Mesh(new T.SphereGeometry(.06,12,8),new T.MeshBasicMaterial({color:'#e3fbff'}));scene.add(mesh);return mesh;});
    const panels=new T.Group();scene.add(panels);
    for(let i=0;i<2;i++) {
      const panelGroup=new T.Group();panelGroup.position.set(i?3.5:-3.25,2.6+i*.85,-1.5);panelGroup.rotation.y=i?-.35:.25;
      fitted(panelGroup,new T.MeshPhysicalMaterial({color:i?'#47286d':'#0a5164',metalness:.45,roughness:.18,transparent:true,opacity:.56,clearcoat:1}),[1.5,1.05,.045],[0,0,0],.02);
      for(let row=0;row<5;row++) fitted(panelGroup,row===0?cyanMetal:chamfer,[.45+row*.13,.018,.008],[-.12,.3-row*.15,.028],.003);
      panels.add(panelGroup);
    }
    let ambientTime=0;
    let elapsed = introPlayed ? 3 : 0;
    let orbitX = 0, orbitY = 0, targetX = 0, targetY = 0, fit = 1;
    let studio: ReturnType<typeof createStudioRenderer>;
    try {
      studio = createStudioRenderer(host, scene, camera, (delta, reduced) => {
        elapsed = reduced ? 3 : Math.min(3, elapsed + delta);
        ambientTime += reduced ? 0 : delta;
        tracks.forEach((track,i)=>{track.rotation.z=ambientTime*(i%2?.06:-.04);});
          particles.rotation.y = ambientTime * .018;
          particleMaterial.uniforms.pixels.value = 420 * (host?.clientHeight ?? 600) / 600;
        signals.forEach((signal,i)=>signal.position.copy(cables[i].curve.getPointAt((ambientTime*.12+i*.5)%1)));
        panels.scale.setScalar(reduced?1:T.MathUtils.smoothstep(elapsed,.5,2.4));
        lid.rotation.x=-.19-(1-T.MathUtils.smoothstep(elapsed,0,2.1))*.5;
        const phase = T.MathUtils.smoothstep(elapsed, 0, 2.35);
        const screen = T.MathUtils.smoothstep(elapsed, .28, 1.8);
        if (elapsed === 3) introPlayed = true;
        orbitX = reduced ? 0 : T.MathUtils.damp(orbitX, targetX, 5.2, delta);
        orbitY = reduced ? 0 : T.MathUtils.damp(orbitY, targetY, 5.2, delta);
        model.rotation.y = -.08 - (1 - phase) * .21;
        const drift = Math.sin(ambientTime * 4.8) * .12;
        model.position.x = drift;
        platform.position.x = drift;
        tracks.forEach(track => { track.position.x = drift; });
        key.intensity = .75 + 1.65 * phase;
        displayMaterial.color.setScalar(.23 + .77 * screen);
        camera.position.set((4.6 + orbitX + (1 - phase) * .72) * fit, (4.0 + orbitY) * fit, 10.7 * fit);
        camera.lookAt(0, 1.66, -.14);
        return !reduced;
      }, () => setFailed(true), aspect => { fit = Math.max(1.4, 1.64 / aspect); });
    } catch {
      scene.traverse(object => {
        if (object instanceof T.Mesh) { object.geometry.dispose(); (object.material as T.Material).dispose(); }
      });
      texture.dispose(); setFailed(true); return;
    }
    const room = new RoomEnvironment();
    const pmrem = new T.PMREMGenerator(studio.renderer);
    const environment = pmrem.fromScene(room, .08);
    scene.environment = environment.texture;
    scene.environmentIntensity = .85;
    room.dispose(); pmrem.dispose();

    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      const bounds = host!.getBoundingClientRect();
      targetX = ((event.clientX - bounds.left) / bounds.width - .5) * .86;
      targetY = ((event.clientY - bounds.top) / bounds.height - .5) * .49;
      studio.request();
    }
    function leave() { targetX = 0; targetY = 0; studio.request(); }
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);
    update.current = value => { paintDisplay(display, value); texture.needsUpdate = true; studio.request(); };
    return () => {
      update.current = () => {};
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
      texture.dispose(); environment.dispose(); studio.dispose();
    };
  }, []);

  return <div className={`studio-canvas ${failed ? 'studio-unavailable' : ''}`} ref={mount} aria-hidden="true">
    <div className="studio-fallback"><div><b>TaskReturn</b><strong>Gardens Above the Street</strong><span>Reading task · Question 1 of 2</span></div><i/></div>
  </div>;
}
