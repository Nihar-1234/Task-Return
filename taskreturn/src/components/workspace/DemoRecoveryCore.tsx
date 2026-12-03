import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { loadStudioEnvironment } from '../studioEnvironment';
import type { RecoveryCoreState } from './RecoveryCore';
import { opticalHalo } from '../opticalEffects';
import { createStudioRenderer } from '../studioRenderer';

type Shape = 'instrument' | 'time-mirror' | 'self-ghost' | 'micro-mission';
type Progress = { current: number; earlier: number; total: number };
type Props = { state: RecoveryCoreState; progress?: Progress };

function addMesh(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function profile(points: [number, number][]) {
  return new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 72);
}

function pathShape(offset: number) {
  return new T.CatmullRomCurve3(Array.from({ length: 16 }, (_, index) => {
    const t = index / 15;
    return new T.Vector3((t - .5) * 3.7, offset + (t - .5) * .97 + Math.sin(t * Math.PI * 1.5) * .22, Math.sin(t * Math.PI * 1.18) * .50 - .26);
  }));
}

export default function DemoRecoveryCore({ state, progress }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const input = useRef({ state, progress });
  const renderNext = useRef(() => {});
  const [failed, setFailed] = useState(false);
  useEffect(() => { input.current = { state, progress }; renderNext.current(); }, [state, progress]);

  useEffect(() => {
    const mount = host.current;
    if (!mount) return;
    const scene = new T.Scene();
    scene.background = new T.Color('#071120');
    const camera = new T.PerspectiveCamera(34, 1, .1, 40);
    const objects = new T.Group();
    scene.add(objects, new T.HemisphereLight('#bfd6ee', '#241c40', .7));
    const softbox = new T.DirectionalLight('#b9eaff', .92); softbox.position.set(-4, 7, 6); scene.add(softbox);
    const rim = new T.DirectionalLight('#b17cfa', 1.2); rim.position.set(4, 3, -4); scene.add(rim);
    const steel = new T.MeshStandardMaterial({ color: '#142c46', roughness: .46, metalness: .56, envMapIntensity: .24 });
    const black = new T.MeshStandardMaterial({ color: '#111b2a', roughness: .42, metalness: .66 });
    const cyan = new T.MeshStandardMaterial({ color: '#12edd8', emissive: '#05dba8', emissiveIntensity: .65, roughness: .26, metalness: .55 });
    const gold = cyan.clone(); gold.color.set('#ffc266'); gold.emissive.set('#ef820b');
    const violet = cyan.clone(); violet.color.set('#b34aff'); violet.emissive.set('#9c15ed');
    const glass = new T.MeshPhysicalMaterial({
      color: '#86b5c7', metalness: .20, roughness: .14, clearcoat: 1, clearcoatRoughness: .08,
      iridescence: 1, iridescenceIOR: 1.4, transparent: true, opacity: .24, depthWrite: false, side: T.DoubleSide,
    });
    const torus = new T.TorusGeometry(1, .026, 10, 112);

    const dot = new T.SphereGeometry(.085, 16, 12);
    const flat = Math.PI / 2;

    addMesh(scene, profile([[0,-1.43],[1.53,-1.43],[1.67,-1.35],[1.67,-1.24],[1.56,-1.2],[0,-1.2]]), black);
    addMesh(scene, profile([[0,-1.22],[1.53,-1.22],[1.58,-1.18],[1.58,-1.105],[1.48,-1.04],[0,-1.04]]), steel);
    const baseLight = addMesh(scene, torus, cyan, 0, -1.105);
    baseLight.rotation.x = flat; baseLight.scale.setScalar(1.48);
    addMesh(scene, profile([[0,-1.04],[1.25,-1.04],[1.29,-1.01],[1.25,-.978],[0,-.978]]), black);
    for (const radius of [.40, .78, 1.12]) {
      const engraved = addMesh(scene, torus, radius === .78 ? cyan : steel, 0, -.971);
      engraved.rotation.x = flat;
      engraved.scale.set(radius, radius, .52);
    }
    const floor = addMesh(scene, new T.PlaneGeometry(11, 8), new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 v; void main(){float d=length((v-.5)*2.); gl_FragColor=vec4(.004,.008,.014,.82*(1.-smoothstep(.15,.78,d)));}',
    }), 0, -1.448);
    floor.rotation.x = -flat;

    const shapes: Record<Shape, T.Group> = {
      instrument: new T.Group(), 'time-mirror': new T.Group(), 'self-ghost': new T.Group(), 'micro-mission': new T.Group(),
    };
    const optics = shapes.instrument;
    const crystal = new T.MeshPhysicalMaterial({
      color: '#3498a8', metalness: .06, roughness: .25, transmission: .34,
      thickness: .24, ior: 1.3, iridescence: .58, iridescenceIOR: 1.31,
      clearcoat: .72, clearcoatRoughness: .14, emissive: '#087485', emissiveIntensity: .19,
      envMapIntensity: .42, attenuationColor: new T.Color('#42d9d2'), attenuationDistance: .78,
    });
    const petalShape = new T.Shape();
    petalShape.moveTo(0,-.65);petalShape.bezierCurveTo(.65,-.1,.58,.6,0,1.15);petalShape.bezierCurveTo(-.58,.6,-.65,-.1,0,-.65);
    const petalGeometry=new T.ExtrudeGeometry(petalShape,{depth:.11,bevelEnabled:true,bevelThickness:.09,bevelSize:.06,bevelSegments:3,steps:1,curveSegments:18});
    const petals=Array.from({length:6},(_,index)=>{
      const pivot=new T.Group();pivot.rotation.z=index*Math.PI/3;
      const petal=addMesh(pivot,petalGeometry,crystal,0,.38);petal.rotation.x=.34;optics.add(pivot);return pivot;
    });
    const pulse=addMesh(optics,new T.IcosahedronGeometry(.39,1),cyan,0,0,.16);
    const nucleus=addMesh(optics,new T.OctahedronGeometry(.53,0),crystal,0,0,.18);
    const innerBand=addMesh(optics,new T.TorusGeometry(.57,.018,8,90),gold,0,0,.13);
    innerBand.rotation.x=.35;
    const mirror = shapes['time-mirror'];
    const chamberProfile = new T.SplineCurve([
      [.79,-1],[.79,-.84],[.72,-.62],[.53,-.4],[.27,-.19],[.115,0],[.27,.19],[.53,.4],[.72,.62],[.79,.84],[.79,1],
    ].map(([x,y]) => new T.Vector2(x,y)));
    const chamber = new T.LatheGeometry(chamberProfile.getPoints(56), 64);
    addMesh(mirror, chamber, crystal);
    const mountDisk = new T.CylinderGeometry(.82, .88, .115, 72);
    for (const y of [-1, 1]) {
      addMesh(mirror, mountDisk, steel, 0, y);
      const accent = addMesh(mirror, torus, gold, 0, y * .9); accent.rotation.x = flat; accent.scale.setScalar(.78);
    }
    addMesh(mirror, new T.ConeGeometry(.60, .34, 56), gold, 0, -.76);
    const grain = addMesh(mirror, dot, gold); grain.scale.set(.35, 2.2, .35);
    for (const x of [-.95, .95]) addMesh(mirror, new T.CylinderGeometry(.027, .027, 2.02, 12), steel, x);

    const ghost = shapes['self-ghost'];
    const paths = [pathShape(.29), pathShape(-.40)];
    const markers = paths.map((curve, index) => {
      const material = index ? violet : cyan;
      addMesh(ghost, new T.TubeGeometry(curve, 96, .026, 8), material);
      addMesh(ghost, new T.TubeGeometry(curve, 96, .11, 12), crystal);
      for(let segment=0;segment<30;segment++){
        const position=curve.getPoint(segment/29);
        const collar=addMesh(ghost,new T.TorusGeometry(.115,.008,6,20),segment%5?steel:material,position.x,position.y,position.z);
        collar.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),curve.getTangent(segment/29));
      }
      for (const t of [0, .25, .5, .75, 1]) {
        const point = curve.getPoint(t);
        addMesh(ghost, dot, steel, point.x, point.y, point.z).scale.setScalar(.65);
      }
      return addMesh(ghost, dot, material);
    });
    ghost.rotation.y = -.20;

    const target = shapes['micro-mission'];
    const blades = Array.from({length:6},(_,index)=>{
      const assembly = new T.Group(); assembly.rotation.z=index*Math.PI/3;
      const blade=addMesh(assembly,petalGeometry,index%2?steel:crystal,0,.4,-.1);blade.scale.set(.4,.5,.8);blade.rotation.z=.6;
      target.add(assembly);return assembly;
    });
    const rings = [1.10, .80, .48].map((radius, index) =>
      addMesh(target, new T.TorusGeometry(radius, .07, 14, 100, index === 0 ? Math.PI * 1.78 : Math.PI * 2), index === 1 ? cyan : steel, 0, 0, index * .16));
    addMesh(target, new T.CylinderGeometry(.28, .28, .12, 48), glass, 0, 0, .43).rotation.x = flat;
    addMesh(target, dot, cyan, 0, 0, .55).scale.setScalar(1.7);
    const glow=opticalHalo('#17f7c5',2.7);glow.position.z=-.4;optics.add(glow);
    const timeGlow=opticalHalo('#ffad37',2.1);timeGlow.position.z=-.2;mirror.add(timeGlow);
    const missionGlow=opticalHalo('#b627ff',2.4);missionGlow.position.z=-.4;target.add(missionGlow);
    rings[0].material=violet;rings[2].material=gold;
    const sand=new T.InstancedMesh(new T.SphereGeometry(.018,6,5),gold,72);mirror.add(sand);
    const sandTransform=new T.Object3D();
    for(const [color,x] of [['#06cfff',-3],['#c72bff',3]] as const){const lamp=new T.PointLight(color,18,12);lamp.position.set(x,2,3);scene.add(lamp);}
    objects.add(...Object.values(shapes));
    const shapeFor = (value: RecoveryCoreState): Shape => value === 'time-mirror' || value === 'self-ghost' || value === 'micro-mission' ? value : 'instrument';
    let active = shapeFor(input.current.state), nextSize = .24, timer = 0, intro = 0, fit = 1;
    for (const [name, group] of Object.entries(shapes)) group.visible = name === active;
    let studio: ReturnType<typeof createStudioRenderer>;
    try {
      studio = createStudioRenderer(mount, scene, camera, (delta, reduced) => {
        const requested = shapeFor(input.current.state);
        if (requested !== active && (reduced || nextSize < .16)) {
          shapes[active].visible = false;
          active = requested;
          shapes[active].visible = true;
          timer = 0;
        }
        intro = Math.min(2, intro + delta);
        timer += delta;
        const standing = input.current.state === 'task-active' || input.current.state === 'tab-hidden';
        const steady = standing ? .86 : 1;
        const destination = requested === active ? steady : .07;
        nextSize = reduced ? destination : T.MathUtils.damp(nextSize, destination, requested === active ? 7.5 : 14.5, delta);
        const phase = reduced ? 0 : timer;
        nucleus.rotation.set(phase*.12,phase*.24,0);
        blades.forEach((blade,index)=>{blade.rotation.z=index*Math.PI/3+.14*Math.sin(phase*.7);blade.position.z=Math.sin(phase*.7+index)*.06;});
        petals.forEach((petal,index)=>{petal.rotation.y=Math.sin(phase*.42+index*Math.PI/3)*.12;});
        for(let i=0;i<72;i++){const t=(phase*.3+i/72)%1;const radius=.48*Math.pow(Math.abs(t-.5)*2,1.6);sandTransform.position.set(Math.cos(i*2.4)*radius,.85-t*1.7,Math.sin(i*2.4)*radius);sandTransform.scale.setScalar(Math.sin(t*Math.PI));sandTransform.updateMatrix();sand.setMatrixAt(i,sandTransform.matrix);}sand.instanceMatrix.needsUpdate=true;
        shapes[active].scale.setScalar(nextSize);
        shapes[active].position.y = .23 + (standing ? 0 : Math.sin(phase * .8) * .048);
        optics.rotation.set(-.13, standing ? -.25 : -.22 + Math.sin(phase * .47) * .24, -.18);
        pulse.scale.setScalar(.78 + (input.current.state === 'gentle-nudge' ? Math.sin(Math.min(timer, 1.3) / 1.3 * Math.PI) * .18 : 0));
        mirror.rotation.y = .23 + Math.sin(phase * .46) * .22;
        grain.position.y = reduced ? 0 : .44 - (phase % 1.4) * .65;
        for (let index = 0; index < rings.length; index++) rings[index].rotation.set(Math.sin(phase * .6 + index) * .19, -.19 + index * .16, phase * (index ? .14 : -.16));
        const record = input.current.progress;
        markers.forEach((marker, index) => {
          marker.visible = Boolean(record?.total);
          if (record?.total) marker.position.copy(paths[index].getPoint(T.MathUtils.clamp((index ? record.earlier : record.current) / record.total, 0, 1)));
        });
        camera.position.set(2.7 * fit, 2.0 * fit, 7.1 * fit);
        camera.lookAt(0, -.23, 0);
        return !reduced && (intro < 1.15 || !standing || Math.abs(nextSize - destination) > .002);
      }, () => setFailed(true), aspect => { fit = Math.max(1, 1.18 / aspect); });
    } catch {
      const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>();
      scene.traverse(object => {
        if (object instanceof T.Mesh) { geometries.add(object.geometry); materials.add(object.material as T.Material); }
      });
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      setFailed(true); return;
    }
    const releaseEnvironment=loadStudioEnvironment(scene,studio.renderer,studio.request);
    studio.renderer.toneMappingExposure=.9;
    renderNext.current = studio.request;
    return () => {
      renderNext.current = () => {};
      releaseEnvironment();
      studio.dispose();
    };
  }, []);

  const label = { 'gentle-nudge': 'The Nudge', 'time-mirror': 'Time Mirror', 'self-ghost': 'Self-Ghost', 'micro-mission': 'Micro Mission' }[state as string] ?? 'Recovery Core';
  return <div className={`recovery-core-canvas precision-core ${failed ? 'studio-unavailable' : ''}`} ref={host} role="img" aria-label={`${label} 3D preview`}>
    <div className="precision-fallback" data-shape={state}><i/><i/><i/></div>
  </div>;
}
