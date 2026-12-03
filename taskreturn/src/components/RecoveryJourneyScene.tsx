import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { SessionResultEvent } from '../types/results';

const colors: Record<string, string> = {
  launch: '#44cfff', hidden: '#a75bff', returned: '#457dff', resumed: '#48ffd1',
  answer: '#ffc283', completion: '#78ffc6', nudge: '#5ceff3',
  'time-mirror': '#ffc987', 'self-ghost': '#be95ff', 'micro-mission': '#54d9ff',
};

export function stationType(event: SessionResultEvent) {
  if (event.label === 'Reminder displayed' && event.interventionType) return event.interventionType;
  if (event.label === 'Tab hidden') return 'hidden';
  if (event.label === 'Tab returned') return 'returned';
  if (event.label === 'Task resumed') return 'resumed';
  if (event.kind === 'answer') return 'answer';
  if (event.label === 'Task completed' || event.label === 'Session ended') return 'completion';
  return event.label === 'Session started' ? 'launch' : 'activity';
}

export const stationColor = (event: SessionResultEvent) => colors[stationType(event)] ?? '#91a8ce';

export function intervalAt(events: SessionResultEvent[], time: number) {
  if (events.some(event => event.label === 'Tab returned' && event.durationSeconds !== undefined &&
    time >= event.elapsedSeconds - event.durationSeconds && time < event.elapsedSeconds)) return 'hidden';
  if (events.some(event => event.label === 'Task resumed' && event.durationSeconds !== undefined &&
    time >= event.elapsedSeconds - event.durationSeconds && time < event.elapsedSeconds)) return 'resumed';
  return 'launch';
}

function createGeometry() {
  return {
    deck: new T.CylinderGeometry(1, 1.08, .23, 64),
    cap: new T.CylinderGeometry(1, 1, .075, 64),
    rim: new T.TorusGeometry(1, .016, 8, 80),
    segment: new T.TorusGeometry(1, .025, 10, 44, Math.PI * .39),
    orb: new T.SphereGeometry(1, 28, 20),
    crystal: new T.IcosahedronGeometry(1, 0),
    document: new T.BoxGeometry(1, 1, 1),
    glassCone: new T.ConeGeometry(1, 1, 42, 1, true),
    glow: new T.PlaneGeometry(1, 1),
  };
}

type Geometry = ReturnType<typeof createGeometry>;

function createMaterials(color: string) {
  return {
    steel: new T.MeshPhysicalMaterial({ color: '#172a4c', metalness: .83, roughness: .24, clearcoat: .8 }),
    glass: new T.MeshPhysicalMaterial({ color: new T.Color(color).multiplyScalar(.26), metalness: .33, roughness: .12, transparent: true, opacity: .57, depthWrite: false, clearcoat: 1, iridescence: .5, emissive: color, emissiveIntensity: .10 }),
    light: new T.MeshPhysicalMaterial({ color: new T.Color(color).multiplyScalar(.2), metalness: .62, roughness: .25, emissive: color, emissiveIntensity: .84 }),
    halo: new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { tint: { value: new T.Color(color) } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vUv; uniform vec3 tint; void main(){float r=length(vUv-.5)*2.;float a=pow(max(0.,1.-r),2.4)*.46;gl_FragColor=vec4(tint,a);}',
    }),
  };
}

type Materials = ReturnType<typeof createMaterials>;

function Monument({ type, g, m }: { type: string; g: Geometry; m: Materials }) {
  const ring = g.rim;
  if (type === 'answer') return <group rotation={[.12, -.32, -.16]}>
    <mesh geometry={g.document} material={m.glass} scale={[.66, .9, .095]} />
    {[-.22, 0, .22].map((y, i) => <mesh key={y} geometry={g.document} material={m.light} scale={[.38 - i * .035, .027, .016]} position={[-.04, y, .055]} />)}
  </group>;
  if (type === 'time-mirror') return <group>
    {[-1, 1].map(side => <group key={side} position-y={side * .26} rotation-z={side === 1 ? Math.PI : 0}>
      <mesh geometry={g.glassCone} material={m.glass} scale={[.33, .5, .33]} />
      <mesh geometry={ring} material={m.light} rotation-x={Math.PI / 2} position-y={-.25} scale={.34} />
    </group>)}
    <mesh geometry={g.crystal} material={m.light} scale={.1} />
  </group>;
  if (type === 'self-ghost') return <group rotation-y={.32}>
    {[-1, 1].map(side => <group key={side} position-x={side * .24} rotation-z={side * .42}>
      <mesh geometry={ring} material={side === 1 ? m.glass : m.light} scale={[.26, .58, 1]} />
      <mesh geometry={g.crystal} material={m.glass} position-y={side * .28} scale={.16} />
    </group>)}
  </group>;
  if (type === 'hidden' || type === 'returned') return <group rotation-y={-.24}>
    {[0, 1, 2, 3].map(i => <mesh key={i} geometry={g.segment} material={i % 2 ? m.glass : m.light} rotation-z={i * Math.PI / 2} scale={.56} />)}
    <mesh geometry={ring} material={m.glass} scale={.45} />
    <mesh geometry={ring} material={m.light} scale={.62} position-z={-.12} />
    {type === 'returned' && [-1, 1].map(x => <mesh key={x} geometry={g.document} material={m.steel} position={[x * .5, -.29, -.08]} scale={[.14, .77, .2]} />)}
  </group>;
  if (type === 'micro-mission' || type === 'resumed') return <group rotation={type === 'resumed' ? [1.15, 0, 0] : [.1, -.18, 0]}>
    {[.2, .39, .58].map((size, i) => <mesh key={size} geometry={ring} material={i === 1 ? m.glass : m.light} scale={size} position-z={i * -.1} />)}
    <mesh geometry={g.crystal} material={m.light} scale={.12} />
  </group>;
  if (type === 'launch') return <group>
    <mesh geometry={g.crystal} material={m.light} scale={[.14, .54, .14]} />
    <mesh geometry={g.cap} material={m.glass} scale={[.28, 10, .28]} />
    {[-.29, -.02, .24].map((y, index) => <mesh key={y} geometry={ring} material={m.light}
      rotation-x={Math.PI / 2} position-y={y} scale={.46 - index * .08} />)}
  </group>;
  if (type === 'completion') return <group>
    <mesh geometry={g.crystal} material={m.glass} scale={[.47, .69, .47]} />
    <mesh geometry={g.crystal} material={m.light} scale={[.22, .41, .22]} />
    <mesh geometry={ring} material={m.light} rotation-x={Math.PI / 2} scale={.64} />
  </group>;
  return <group>
    <mesh geometry={g.orb} material={m.glass} scale={.38} />
    <mesh geometry={g.crystal} material={m.light} scale={.17} />
    <mesh geometry={ring} material={m.light} rotation={[1.06, .38, .58]} scale={.54} />
    <mesh geometry={ring} material={m.glass} rotation={[.65, -.65, -.4]} scale={.62} />
  </group>;
}

function Exhibit({ events, cursor, selected, reset, reduced }: {
  events: SessionResultEvent[]; cursor: number; selected: number; reset: number; reduced: boolean;
}) {
  const { camera, gl, scene, size, invalidate, setDpr } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const landmarks = useRef<(T.Group | null)[]>([]);
  const pulse = useRef<T.Mesh>(null);
  const active = useRef<{ index: number; elapsed: number }>({ index: -1, elapsed: 0 });
  const frameBudget = useRef({ frames: 0, time: 0 });
  const layout = useMemo(() => {
    const columns = Math.min(6, Math.max(2, Math.ceil(Math.sqrt(events.length * 2))));
    const rows = Math.ceil(events.length / columns);
    const nodes = events.map((_, index) => {
      const row = Math.floor(index / columns);
      const count = Math.min(columns, events.length - row * columns);
      const column = row % 2 ? columns - 1 - (index % columns) : index % columns;
      const x = (rows === 1 ? column - (count - 1) / 2 : column - (columns - 1) / 2) * 2.65;
      return new T.Vector3(x, .03, (row - (rows - 1) / 2) * 3.15 + (column % 2 ? -.38 : .38));
    });
    const routes = nodes.slice(1).map((end, i) => {
      const start = nodes[i];
      const direction = end.clone().sub(start).setY(0).normalize();
      const lateral = new T.Vector3(-direction.z, 0, direction.x);
      const points = [start, start.clone().lerp(end, .37).addScaledVector(lateral, .24), start.clone().lerp(end, .66).addScaledVector(lateral, .24), end];
      const center = new T.CatmullRomCurve3(points);
      const rail = (offset: number, height: number, width: number) => new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map(point => point.clone().addScaledVector(lateral, offset).add(new T.Vector3(0, height, 0)))),
        28, width, 8, false,
      );
      return { center, deck: rail(0, -.07, .17), left: rail(-.19, .02, .021), right: rail(.19, .02, .021) };
    });
    return { nodes, routes };
  }, [events]);
  const geometry = useMemo(createGeometry, []);
  const materials = useMemo(() => Object.fromEntries(Object.entries({ ...colors, activity: '#839cc0' }).map(([key, color]) => [key, createMaterials(color)])), []);
  useEffect(() => () => {
    Object.values(geometry).forEach(value => value.dispose());
    Object.values(materials).forEach(set => Object.values(set).forEach(material => material.dispose()));
  }, [geometry, materials]);
  useEffect(() => () => layout.routes.forEach(({ deck, left, right }) => { deck.dispose(); left.dispose(); right.dispose(); }), [layout]);

  useEffect(() => {
    const room = new RoomEnvironment();
    const generator = new T.PMREMGenerator(gl);
    const reflection = generator.fromScene(room, .09);
    scene.environment = reflection.texture;
    scene.environmentIntensity = .9;
    room.dispose();
    generator.dispose();
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.enablePan = false;
    orbit.minPolarAngle = .3;
    orbit.maxPolarAngle = 1.2;
    orbit.addEventListener('change', () => invalidate());
    controls.current = orbit;
    return () => { orbit.dispose(); scene.environment = null; reflection.dispose(); };
  }, [camera, gl, scene, invalidate]);
  useEffect(() => {
    if (!(camera instanceof T.OrthographicCamera)) return;
    const target = new T.Vector3(0, .32, 0);
    camera.position.set(2.9, 11, 13);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const bounds = new T.Box3();
    layout.nodes.forEach(node => {
      for (const x of [-1.21, 1.21]) for (const z of [-1.2, 1.2]) for (const y of [-.45, 1.87]) {
        bounds.expandByPoint(new T.Vector3(node.x + x, y, node.z + z).applyMatrix4(camera.matrixWorldInverse));
      }
    });
    const zoom = Math.min(size.width / Math.max(4, bounds.getSize(new T.Vector3()).x * 1.12),
      size.height / Math.max(3.2, bounds.getSize(new T.Vector3()).y * 1.16));
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    if (controls.current) {
      controls.current.target.copy(target);
      controls.current.minZoom = zoom * .77;
      controls.current.maxZoom = zoom * 1.85;
      controls.current.update();
    }
    invalidate();
  }, [camera, layout, size, reset, invalidate]);

  useEffect(() => { invalidate(); }, [cursor, selected, invalidate]);
  useFrame((state, dt) => {
    if (active.current.index !== selected) active.current = { index: selected, elapsed: 0 };
    active.current.elapsed += dt;
    landmarks.current.forEach((item, index) => {
      if (!item) return;
      item.position.y = .83 + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 1.3 + index) * .075);
      item.rotation.y = reduced ? .12 : Math.sin(state.clock.elapsedTime * .53 + index * .6) * .42;
    });
    if (pulse.current) {
      pulse.current.scale.setScalar(reduced ? 1.09 : 1.06 + .20 * Math.min(1, active.current.elapsed * 1.6));
    }
    const budget = frameBudget.current;
    if (!reduced && dt < .2 && budget.frames < 90) {
      budget.frames++;
      budget.time += dt;
      if (budget.frames === 90 && budget.time > 1.95) setDpr(Math.min(devicePixelRatio, 1.15));
    }
  });

  const next = events.findIndex(event => event.elapsedSeconds > cursor);
  const from = next === -1 ? events.length - 1 : Math.max(0, next - 1);
  const route = layout.routes[from];
  const fraction = route && next > 0 ? (cursor - events[from].elapsedSeconds) / (events[next].elapsedSeconds - events[from].elapsedSeconds) : 0;
  const head = next > 0 && route ? route.center.getPoint(T.MathUtils.clamp(fraction, 0, 1)) : layout.nodes[from];
  const particles = useMemo(() => {
    const array = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) {
      array[i * 3] = Math.sin(i * 81.15) * 12;
      array[i * 3 + 1] = .11 + (Math.cos(i * 41.3) + 1) * 1.55;
      array[i * 3 + 2] = Math.sin(i * 29.57) * 8;
    }
    return array;
  }, []);
  return <>
    <hemisphereLight args={['#aadaff', '#21243b', .62]} />
    <directionalLight position={[-5, 8, 4]} color="#8aefff" intensity={2.25} />
    <directionalLight position={[6, 4, 1]} color="#588dff" intensity={1.1} />
    <directionalLight position={[0, 3, -6]} color="#b583ff" intensity={1.95} />
    <gridHelper args={[38, 76, '#1b3154', '#111c33']} position-y={-.48} />
    <points>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[particles, 3]} /></bufferGeometry>
      <pointsMaterial color="#92c9ff" size={.035} transparent opacity={.46} depthWrite={false} />
    </points>
    {layout.routes.map((item, index) => {
      const kind = intervalAt(events, (events[index].elapsedSeconds + events[index + 1].elapsedSeconds) / 2);
      return <group key={events[index].id}>
        <mesh geometry={item.deck} material={materials.launch.steel} />
        <mesh geometry={item.left} material={materials[kind].light} />
        <mesh geometry={item.right} material={materials[kind].glass} />
        {[.34, .43, .52, .61, .70].map(t => {
          const position = item.center.getPoint(t);
          const tangent = item.center.getTangent(t);
          return <mesh key={t} geometry={geometry.document} material={materials[kind].steel}
            position={[position.x, position.y - .14, position.z]}
            rotation-y={-Math.atan2(tangent.z, tangent.x)} scale={[.085, .15, .61]} />;
        })}
      </group>;
    })}
    {layout.nodes.map((position, index) => {
      const type = stationType(events[index]);
      const m = materials[type];
      return <group key={events[index].id} position={position}>
        <mesh geometry={geometry.glow} material={m.halo} rotation-x={-Math.PI / 2} position-y={-.45} scale={4} />
        <mesh geometry={geometry.deck} material={m.steel} position-y={-.13} scale={[.92, 1, .92]} />
        <mesh geometry={geometry.deck} material={m.steel} position-y={-.02} scale={[.77, .8, .77]} />
        <mesh geometry={geometry.cap} material={m.glass} position-y={.075} scale={[.81, 1, .81]} />
        <mesh geometry={geometry.rim} material={m.light} rotation-x={Math.PI / 2} position-y={.04} scale={.86} />
        <mesh geometry={geometry.rim} material={m.glass} rotation-x={Math.PI / 2} position-y={-.16} scale={.96} />
        <mesh geometry={geometry.rim} material={m.light} rotation-x={Math.PI / 2} position-y={-.21} scale={.93} />
        <mesh geometry={geometry.rim} material={m.glass} rotation-x={Math.PI / 2} position-y={.12} scale={.65} />
        <mesh geometry={geometry.glow} material={m.halo} rotation-x={-Math.PI / 2} position-y={.122} scale={1.62} />
        {Array.from({ length: 4 }, (_, i) => <mesh key={i} geometry={geometry.segment} material={m.light}
          rotation={new T.Euler(-Math.PI / 2, 0, i * Math.PI / 2)} position-y={.17} scale={1.04} />)}
        {selected === index && <mesh ref={pulse} geometry={geometry.rim} material={m.light} rotation-x={Math.PI / 2} position-y={.29} />}
        <group ref={item => { landmarks.current[index] = item; }} position-y={.83}><Monument type={type} g={geometry} m={m} /></group>
      </group>;
    })}
    {head && <group position={[head.x, head.y + .35, head.z]}>
      <mesh geometry={geometry.orb} material={materials.launch.glass} scale={.19} />
      <mesh geometry={geometry.crystal} material={materials.launch.light} scale={.11} />
      <mesh geometry={geometry.rim} material={materials.launch.light} rotation-x={1.1} scale={.24} />
    </group>}
  </>;
}

function CanvasMonitor({ lost }: { lost: MutableRefObject<() => void> }) {
  const gl = useThree(state => state.gl);
  useEffect(() => {
    const onLost = () => lost.current();
    gl.domElement.addEventListener('webglcontextlost', onLost);
    return () => gl.domElement.removeEventListener('webglcontextlost', onLost);
  }, [gl, lost]);
  return null;
}

export default function RecoveryJourneyScene({ onUnavailable, animate, ...props }: Parameters<typeof Exhibit>[0] & { onUnavailable: () => void; animate: boolean }) {
  const lost = useRef(onUnavailable);
  return <Canvas orthographic camera={{ near: .1, far: 100 }} dpr={[1, 1.65]}
    frameloop={props.reduced || !animate ? 'demand' : 'always'} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    fallback={<p className="journey-fallback">Use the event timeline to explore this session.</p>}>
    <CanvasMonitor lost={lost} />
    <Exhibit {...props} />
  </Canvas>;
}
