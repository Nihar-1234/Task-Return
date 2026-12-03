import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { createVfx } from './createVfx';

export default function LaptopScene() {
  const mount = useRef<HTMLDivElement>(null);
  const [unavailable,setUnavailable] = useState(false);
  useEffect(() => {
    const container=mount.current;
    if(!container) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'}); }
    catch { setUnavailable(true); return; }
    let compact=container.clientWidth<650;
    // A slightly lower internal scale plus FXAA is visually indistinguishable
    // here, but removes the GPU spikes that caused intermittent frame jumps.
    let pixelRatio=Math.min(window.devicePixelRatio,compact?1.3:1.7);
    renderer.setPixelRatio(pixelRatio);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.05;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    const scene=new THREE.Scene();scene.background=new THREE.Color('#06101b');
    scene.fog=new THREE.FogExp2('#06111d',.034);
    const camera=new THREE.PerspectiveCamera(34,1,.1,80);
    camera.position.set(4.2,5.1,13.5); camera.lookAt(0,1.55,0);
    const pmrem=new THREE.PMREMGenerator(renderer);
    const room=new RoomEnvironment();
    const env=pmrem.fromScene(room,.04);
    scene.environment=env.texture;
    scene.environmentIntensity=.62;
    room.dispose();
    const model=new THREE.Group(); model.rotation.y=-.12; scene.add(model);
    const metal=new THREE.MeshStandardMaterial({color:'#667d93',metalness:.95,roughness:.24});
    const darkMetal=new THREE.MeshStandardMaterial({color:'#101c2c',metalness:.85,roughness:.3});
    const keyMat=new THREE.MeshStandardMaterial({color:'#071322',metalness:.45,roughness:.35});
    const cyan=new THREE.MeshBasicMaterial({color:new THREE.Color('#67e5ef').multiplyScalar(2.3),toneMapped:false,transparent:true,opacity:.86});
    const blue=new THREE.MeshBasicMaterial({color:'#2d809b',transparent:true,opacity:.55});
    function box(w:number,h:number,d:number,r:number,material:THREE.Material,parent:THREE.Object3D,x=0,y=0,z=0){const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,r),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
    box(6.5,.16,4.1,.075,metal,model,0,.22,0);
    box(6.48,.035,4.08,.017,cyan,model,0,.17,0);
    box(6.32,.08,3.99,.035,darkMetal,model,0,.12,0);
    box(6.15,.02,2.13,.08,darkMetal,model,0,.311,-.54);
    const keyGeometry=new RoundedBoxGeometry(.365,.045,.285,2,.035);
    const keyInstances=new THREE.InstancedMesh(keyGeometry,keyMat,70);
    const dummy=new THREE.Object3D();
    for(let row=0;row<5;row++)for(let col=0;col<14;col++){dummy.position.set(-2.66+col*.41,.342,-1.34+row*.365);dummy.updateMatrix();keyInstances.setMatrixAt(row*14+col,dummy.matrix);}
    keyInstances.castShadow=true;model.add(keyInstances);
    // Fine backlit key legends are geometry, so the entire device remains live rendered.
    const legendGeo=new THREE.BoxGeometry(.085,.004,.009);
    const legends=new THREE.InstancedMesh(legendGeo,blue,70);
    for(let row=0;row<5;row++)for(let col=0;col<14;col++){dummy.position.set(-2.66+col*.41,.367,-1.34+row*.365);dummy.updateMatrix();legends.setMatrixAt(row*14+col,dummy.matrix);}model.add(legends);
    box(2.15,.012,.91,.09,new THREE.MeshStandardMaterial({color:'#607d91',metalness:.85,roughness:.32}),model,0,.311,1.16);
    box(2.19,.007,.95,.09,blue,model,0,.306,1.16);
    box(.86,.025,.07,.025,darkMetal,model,0,.309,2.02);
    [-2.5,2.5].forEach(x=>box(.5,.17,.19,.05,darkMetal,model,x,.35,-1.82));
    const lid=new THREE.Group();lid.position.set(0,.35,-1.84);lid.rotation.x=-.14;model.add(lid);
    box(6.35,3.94,.13,.11,metal,lid,0,1.97,0);
    box(6.38,3.97,.036,.1,cyan,lid,0,1.97,.045);
    box(6.27,3.86,.04,.1,darkMetal,lid,0,1.97,.072);
    const screen=box(6.06,3.64,.012,.07,new THREE.MeshPhysicalMaterial({color:'#0b2237',metalness:.35,roughness:.16,clearcoat:1,clearcoatRoughness:.08,transparent:true,opacity:.52}),lid,0,1.99,.103);
    screen.castShadow=false;
    box(5.96,.023,.014,.006,blue,lid,0,3.65,.12);
    const cameraDot=new THREE.Mesh(new THREE.SphereGeometry(.022,12,8),blue);cameraDot.position.set(0,3.867,.12);lid.add(cameraDot);
    for(let i=0;i<3;i++){const dot=new THREE.Mesh(new THREE.SphereGeometry(.018,8,8),cyan);dot.position.set(2.63+i*.105,3.65,.13);lid.add(dot);}
    const screenRing=new THREE.Group();screenRing.position.set(.05,2.02,.16);lid.add(screenRing);
    const rings:THREE.Mesh[]=[];
    [{r:1.43,start:0,len:2.2},{r:1.6,start:2.6,len:1.8},{r:1.32,start:4,len:1.4},{r:1.72,start:.6,len:1.2}].forEach(({r,start,len},i)=>{const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.009,5,100,len),i%2?blue:cyan);ring.rotation.z=start;screenRing.add(ring);rings.push(ring);});
    const globeGroup=new THREE.Group();globeGroup.position.set(.05,2,.15);lid.add(globeGroup);
    const positions=new Float32Array(1050*3);const colors=new Float32Array(1050*3);
    for(let i=0;i<1050;i++){const phi=Math.acos(1-2*(i+.5)/1050);const theta=Math.PI*(1+Math.sqrt(5))*i;const radius=1.55;positions[i*3]=radius*Math.cos(theta)*Math.sin(phi);positions[i*3+1]=radius*Math.sin(theta)*Math.sin(phi);positions[i*3+2]=radius*Math.cos(phi)*.45;colors[i*3]=.16;colors[i*3+1]=.56+(i%7)*.035;colors[i*3+2]=.85;}
    const globeGeo=new THREE.BufferGeometry();globeGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));globeGeo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    globeGroup.add(new THREE.Points(globeGeo,new THREE.PointsMaterial({size:.016,vertexColors:true,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending})));
    // A low, machined platform anchors the laptop and receives its contact shadow.
    box(9.5,.14,6,.15,new THREE.MeshStandardMaterial({color:'#0a1825',metalness:.8,roughness:.3}),scene,0,-.03,0);
    box(9.25,.017,5.78,.1,new THREE.MeshStandardMaterial({color:'#102132',metalness:.8,roughness:.2}),scene,0,.051,0);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:'#050d17',metalness:.65,roughness:.27}));floor.rotation.x=-Math.PI/2;floor.position.y=-.13;floor.receiveShadow=true;scene.add(floor);
    // Physical cables with restrained cyan/purple connector accents.
    for(let i=0;i<3;i++){const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(4.7,.08,-2.2+i*.38),new THREE.Vector3(4.95,.13,-.8+i*.4),new THREE.Vector3(4.5,.16,1.4+i*.3),new THREE.Vector3(3.9,.15,2.9+i*.23),new THREE.Vector3(1.4,.12,3.1+i*.22),new THREE.Vector3(.7,.04,4.5+i*.2)]);const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,64,.052,8,false),darkMetal);scene.add(tube);const connector=new THREE.Mesh(new THREE.CylinderGeometry(.067,.067,.15,12),i===1?new THREE.MeshStandardMaterial({color:'#8263c3',emissive:'#644ba8',emissiveIntensity:.45,metalness:.8,roughness:.2}):metal);connector.rotation.z=Math.PI/2;connector.position.set(4.7,.11,-2.2+i*.38);scene.add(connector);}
    // Architectural depth dissolves into the atmosphere rather than forming an image backdrop.
    for(let i=0;i<6;i++){box(.32,8,.4,.1,darkMetal,scene,-9+i*3.3,3,-8-(i%2));box(.028,5,.04,.01,blue,scene,-8.8+i*3.3,2.5,-7.77-(i%2));}
    const particlePositions=new Float32Array(100*3);
    for(let i=0;i<100;i++){particlePositions[i*3]=Math.sin(i*73.12)*6;particlePositions[i*3+1]=.8+(Math.sin(i*14.4)+1)*2.6;particlePositions[i*3+2]=Math.cos(i*36.2)*3-1;}
    const particleGeometry=new THREE.BufferGeometry();particleGeometry.setAttribute('position',new THREE.BufferAttribute(particlePositions,3));const particles=new THREE.Points(particleGeometry,new THREE.PointsMaterial({color:'#9beafc',size:.021,transparent:true,opacity:.66,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(particles);
    scene.add(new THREE.AmbientLight('#8aaec7',1));
    const mainLight=new THREE.DirectionalLight('#c3e6ff',4);mainLight.position.set(-3,8,5);mainLight.castShadow=true;mainLight.shadow.mapSize.set(1024,1024);mainLight.shadow.camera.left=-8;mainLight.shadow.camera.right=8;mainLight.shadow.camera.top=8;mainLight.shadow.camera.bottom=-8;mainLight.shadow.bias=-.002;scene.add(mainLight);
    const tealLight=new THREE.PointLight('#31e9ed',45,12,2);tealLight.position.set(-3,2,2);scene.add(tealLight);
    const purpleLight=new THREE.PointLight('#8261ec',38,12,2);purpleLight.position.set(4,2,-1);scene.add(purpleLight);
    const rimLight=new THREE.DirectionalLight('#44c8f2',3);rimLight.position.set(2,5,-6);scene.add(rimLight);
    // Only the brain and graph readouts are screen-bound. The shield, ribbons,
    // dust and orbit effects keep their original free-floating composition.
    const vfx=createVfx(scene,lid,pixelRatio,compact);
    vfx.update(0);
    const composer=new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene,camera));
    const bloom=new UnrealBloomPass(new THREE.Vector2(800,600),.58,.48,1.05);
    composer.addPass(bloom);
    const antialias=new ShaderPass(FXAAShader);composer.addPass(antialias);
    const output=new OutputPass();composer.addPass(output);
    // Cache the static contact shadow once. Updating the same 1024px map on
    // every frame was the largest source of occasional GPU stalls.
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    const resize=new ResizeObserver(()=>{const {width,height}=container.getBoundingClientRect();if(!width||!height)return;compact=width<650;const nextRatio=Math.min(window.devicePixelRatio,compact?1.3:1.7);if(nextRatio!==pixelRatio){pixelRatio=nextRatio;renderer.setPixelRatio(pixelRatio);composer.setPixelRatio(pixelRatio);vfx.setPixelRatio(pixelRatio);}renderer.setSize(width,height,false);composer.setSize(width,height);antialias.uniforms.resolution.value.set(1/(width*pixelRatio),1/(height*pixelRatio));camera.aspect=width/height;camera.updateProjectionMatrix();});resize.observe(container);
    let frame=0;let previousFrame=performance.now();let time=0;let firstFrame=true;let disposed=false;let inViewport=true;
    const pointer={x:0,y:0};const onPointer=(event:PointerEvent)=>{const rect=container.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width-.5)*.2;pointer.y=((event.clientY-rect.top)/rect.height-.5)*.12;};
    const parent=container.parentElement;parent?.addEventListener('pointermove',onPointer);
    const onResume=()=>vfx.recover();parent?.addEventListener('taskreturn:resume',onResume);
    const render=(now:number)=>{if(disposed||document.hidden||!inViewport)return;const delta=Math.min(Math.max((now-previousFrame)/1000,0),1/30);previousFrame=now;time+=delta;
      vfx.update(time);rings.forEach((ring,i)=>{ring.rotation.z+=(i%2?-.002:.0025);});globeGroup.rotation.y=time*.08;particles.position.y=Math.sin(time*.22)*.12;tealLight.intensity=45+Math.sin(time*.6)*1.5;model.rotation.y+=(-.12+pointer.x-model.rotation.y)*.025;camera.position.y+=(5.1-pointer.y-camera.position.y)*.03;camera.lookAt(0,1.55,0);
      composer.render();if(firstFrame){firstFrame=false;container.classList.add('is-rendering');}frame=requestAnimationFrame(render);
    };frame=requestAnimationFrame(render);
    const restart=()=>{cancelAnimationFrame(frame);if(!disposed&&!document.hidden&&inViewport){previousFrame=performance.now();frame=requestAnimationFrame(render);}};
    const onVisibility=()=>restart();
    const onContextLost=(event:Event)=>{event.preventDefault();cancelAnimationFrame(frame);setUnavailable(true);};
    const viewportObserver=new IntersectionObserver(entries=>{inViewport=entries[0]?.isIntersecting??true;restart();},{rootMargin:'160px'});viewportObserver.observe(container);
    document.addEventListener('visibilitychange',onVisibility);renderer.domElement.addEventListener('webglcontextlost',onContextLost);
    return()=>{disposed=true;cancelAnimationFrame(frame);resize.disconnect();viewportObserver.disconnect();document.removeEventListener('visibilitychange',onVisibility);renderer.domElement.removeEventListener('webglcontextlost',onContextLost);parent?.removeEventListener('pointermove',onPointer);parent?.removeEventListener('taskreturn:resume',onResume);scene.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.Points||object instanceof THREE.Line){object.geometry.dispose();const mats=Array.isArray(object.material)?object.material:[object.material];mats.forEach(m=>m.dispose());}});mainLight.shadow.dispose();bloom.dispose();antialias.dispose();output.dispose();composer.dispose();env.dispose();pmrem.dispose();renderer.dispose();renderer.domElement.remove();};
  },[]);
  return <div className="laptop-canvas" ref={mount} aria-hidden="true">{unavailable&&<div className="laptop-fallback"><div className="fallback-screen"/><div className="fallback-base"/></div>}</div>;
}
