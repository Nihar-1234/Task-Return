import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Participant, StudySession } from '../engine/researchRepository';
import { WEBGL_FALLBACK_COPY } from '../utils/webgl';

const colors = ['#5ee5ff', '#a797ff', '#47f3c3', '#638dff'];
type Props = { participants: Participant[]; onParticipant: (code: string) => void; onSession: (session: StudySession) => void };

class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p className="rc-empty">{WEBGL_FALLBACK_COPY.constellation}</p> : this.props.children; }
}

function Cosmos({ participants, onParticipant, onSession, reduced, onLost }: Props & { reduced: boolean; onLost: () => void }) {
  const { camera, size, scene, gl, invalidate, setDpr } = useThree();
  const sculpture = useRef<T.Group>(null);
  const budget = useRef({ frames: 0, elapsed: 0 });
  const [hover, setHover] = useState<string>();
  const resources = useMemo(() => {
    const pixel = new Uint8Array(64 * 64 * 4);
    for (let i = 0; i < pixel.length / 4; i++) {
      const radius = Math.hypot((i % 64 - 31.5) / 31.5, (Math.floor(i / 64) - 31.5) / 31.5);
      pixel.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - radius) ** 3.4)], i * 4);
    }
    const glow = new T.DataTexture(pixel, 64, 64);
    glow.needsUpdate = true;
    return {
      glow,
      ball: new T.IcosahedronGeometry(1, 2),
      gem: new T.OctahedronGeometry(1),
      ring: new T.TorusGeometry(1, .013, 8, 92),
      shell: new T.IcosahedronGeometry(1, 1),
      palette: colors.map(color => new T.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: .44, metalness: .68, roughness: .25, clearcoat: 1 })),
      pending: new T.MeshPhysicalMaterial({ color: '#4d587d', emissive: '#25395d', emissiveIntensity: .4, wireframe: true }),
      glass: new T.MeshPhysicalMaterial({ color: '#467ead', metalness: .65, roughness: .12, transparent: true, opacity: .40, depthWrite: false, clearcoat: 1, iridescence: .64 }),
    };
  }, []);

  const nodes = useMemo(() => participants.map((participant, index) => {
    // Angles encode assignment order in this diagram only.
    const angle = index / participants.length * Math.PI * 2 + .21;
    const radius = index % 2 ? 5.8 : 4.02;
    const position = new T.Vector3(Math.cos(angle) * radius, (index % 3 - 1) * .31, Math.sin(angle) * radius * .78);
    return { participant, position };
  }), [participants]);
  const stars = useMemo(() => Float32Array.from({ length: 2700 }, (_, i) => {
    const r = Math.sin(i * 75.24) * Math.cos(i * .011);
    return r * (i % 3 === 1 ? 5 : 14);
  }), []);

  useEffect(() => () => {
    const { glow, ball, gem, ring, shell, palette, pending, glass } = resources;
    [glow, ball, gem, ring, shell, ...palette, pending, glass].forEach(item => item.dispose());
  }, [resources]);
  useEffect(() => {
    const room = new RoomEnvironment();
    const pmrem = new T.PMREMGenerator(gl);
    const map = pmrem.fromScene(room, .1);
    scene.environment = map.texture;
    room.dispose();
    pmrem.dispose();
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = .32;
    controls.maxPolarAngle = 1.25;
    controls.addEventListener('change', () => invalidate());
    gl.domElement.addEventListener('webglcontextlost', onLost);
    return () => {
      gl.domElement.removeEventListener('webglcontextlost', onLost);
      controls.dispose(); scene.environment = null; map.dispose();
    };
  }, [camera, scene, gl, invalidate, onLost]);
  useEffect(() => {
    const distance = Math.max(.79, 1.21 / (size.width / Math.max(1, size.height)));
    camera.position.set(3.8 * distance, 9.3 * distance, 13.6 * distance);
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [camera, size, invalidate]);
  useFrame((_, delta) => {
    if (reduced) return;
    if (sculpture.current) sculpture.current.rotation.y += Math.min(delta, .05) * .23;
    const stats = budget.current;
    if (stats.frames < 100 && delta < .13) {
      stats.frames++;
      stats.elapsed += delta;
      if (stats.frames === 100 && stats.elapsed > 2.2) setDpr(1);
    }
  });
  return <>
    <ambientLight intensity={.7} />
    <directionalLight position={[3, 5, 5]} intensity={2.9} color="#b3ecff" />
    <directionalLight position={[-5, 3, -5]} intensity={2.75} color="#967bff" />
    <points>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[stars, 3]} /></bufferGeometry>
      <pointsMaterial color="#97baff" size={.042} transparent opacity={.43} depthWrite={false} />
    </points>
    <group position-y={-.62}>
      {[2.95, 4.0, 5.18, 6.06].map((radius, index) => <mesh key={radius} geometry={resources.ring} rotation-x={Math.PI / 2} scale={[radius, radius * .78, 1]}>
        <meshBasicMaterial color={colors[index]} transparent opacity={.17} />
      </mesh>)}
    </group>
    <group ref={sculpture}>
      <mesh geometry={resources.shell} material={resources.glass} scale={1.27} />
      <mesh geometry={resources.gem} material={resources.palette[0]} scale={.57} />
      <mesh geometry={resources.shell} material={resources.pending} scale={1.29} />
      <sprite scale={5.4}><spriteMaterial map={resources.glow} color="#45a4ff" transparent opacity={.59} blending={T.AdditiveBlending} depthWrite={false} /></sprite>
      {colors.map((color, index) => <group key={color} rotation={[.79 + index * .83, index * .62, index * .28]}>
        <mesh geometry={resources.ring} material={resources.palette[index]} scale={1.35 + index * .14} />
        <mesh geometry={resources.ring} scale={1.42 + index * .14}><meshBasicMaterial color={color} transparent opacity={.33}/></mesh>
        <sprite position={[1.35 + index * .14, 0, 0]} scale={.84}>
          <spriteMaterial map={resources.glow} color={color} transparent opacity={.8} blending={T.AdditiveBlending} depthWrite={false}/>
        </sprite>
      </group>)}
    </group>
    {nodes.map(({ participant, position }, i) => <group key={participant.code} position={position}>
      <mesh position={position.clone().multiplyScalar(-.45)} quaternion={new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), position.clone().normalize())}>
        <cylinderGeometry args={[.01, .01, position.length() * .67, 4]} /><meshBasicMaterial color={colors[i % 4]} transparent opacity={.4} />
      </mesh>
      <sprite scale={hover === participant.code ? 2.5 : 1.75}><spriteMaterial map={resources.glow} color={colors[i % 4]} transparent opacity={.7} blending={T.AdditiveBlending} depthWrite={false} /></sprite>
      <mesh geometry={resources.ball} material={resources.palette[i % 4]} scale={hover === participant.code ? .42 : .34}
        onPointerOver={event => { event.stopPropagation(); setHover(participant.code); }}
        onPointerOut={() => setHover(undefined)} onClick={event => { event.stopPropagation(); onParticipant(participant.code); }} />
      <mesh geometry={resources.ring} material={resources.palette[i % 4]} scale={.49} rotation-x={1.13} />
      {participant.sessions.map((session, j) => {
        const a = j * Math.PI / 2 + i * .65;
        const x = Math.cos(a) * .94, z = Math.sin(a) * .94, y = j % 2 ? .22 : -.12;
        const color = colors['ABCD'.indexOf(session.condition ?? '')] ?? colors[0];
        const completed = session.status === 'completed';
        return <group key={session.id}>
          <mesh position={[x / 2, y / 2, z / 2]} quaternion={new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, y, z).normalize())}>
            <cylinderGeometry args={[.014, .014, Math.hypot(x, y, z), 5]} /><meshBasicMaterial color={color} transparent opacity={.65} />
          </mesh>
          <group position={[x, y, z]}>
            <mesh geometry={resources.gem} material={completed ? resources.palette['ABCD'.indexOf(session.condition ?? '')] ?? resources.palette[0] : resources.pending}
              scale={hover === session.id ? .27 : .18} onPointerOver={event => { event.stopPropagation(); setHover(session.id); }}
              onPointerOut={() => setHover(undefined)} onClick={event => { event.stopPropagation(); onSession(session); }} />
            <mesh geometry={resources.ring} rotation-x={Math.PI / 2} scale={.24}><meshBasicMaterial color={color} transparent opacity={completed ? .8 : .45} /></mesh>
            {completed && <sprite scale={.82}><spriteMaterial map={resources.glow} color={color} transparent opacity={.55} blending={T.AdditiveBlending} depthWrite={false} /></sprite>}
          </group>
        </group>;
      })}
    </group>)}
  </>;
}

export default function ResearchConstellation(props: Props) {
  const [lost, setLost] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const onLost = useMemo(() => () => setLost(true), []);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  if (lost) return <p className="rc-empty">{WEBGL_FALLBACK_COPY.constellation}</p>;
  return <CanvasBoundary><Canvas camera={{ fov: 40, near: .1, far: 100 }} dpr={[1, 1.55]}
    gl={{ antialias: true, alpha: true }} frameloop={reduced ? 'demand' : 'always'} aria-hidden="true"
    fallback={<p className="rc-empty">Explore the study using the participant and session controls below.</p>}>
    <Cosmos {...props} reduced={reduced} onLost={onLost}/>
  </Canvas></CanvasBoundary>;
}
