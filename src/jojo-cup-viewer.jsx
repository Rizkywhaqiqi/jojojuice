import {useEffect,useRef,useState} from "react";
import "./jojo-cup-viewer.css";

const asset="/brands/3d/mango/jojo-mango.glb";
const preview="/brands/3d/mango/jojo-mango-preview.webp";
export default function CupViewer(){
 const canvas=useRef(null), section=useRef(null), api=useRef(null);
 const [status,setStatus]=useState("idle");
 useEffect(()=>{
  let disposed=false,observer,resize,cleanup=()=>{};
  const el=canvas.current;
  const onLost=event=>{event.preventDefault();if(!disposed)setStatus("fallback")};
  el.addEventListener("webglcontextlost",onLost);
  async function load(){
   try{
    setStatus("loading");
    const [THREE,{GLTFLoader},{OrbitControls},{RoomEnvironment}]=await Promise.all([
     import("three"),import("three/addons/loaders/GLTFLoader.js"),
     import("three/addons/controls/OrbitControls.js"),import("three/addons/environments/RoomEnvironment.js")
    ]);
    if(disposed)return;
    const renderer=new THREE.WebGLRenderer({canvas:el,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.setClearColor(0,0);
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(37,1,.05,100);
    const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.05);
    scene.environment=env.texture;scene.environmentIntensity=.55;room.dispose();pmrem.dispose();
    const key=new THREE.DirectionalLight(0xfff4df,1.7);key.position.set(-3,4,5);scene.add(key);
    const fill=new THREE.DirectionalLight(0xdcefff,.55);fill.position.set(3,1,2);scene.add(fill);
    const rim=new THREE.DirectionalLight(0xffffff,1.2);rim.position.set(0,4,-3);scene.add(rim);
    scene.add(new THREE.HemisphereLight(0xffffff,0xdab984,.45));
    const controls=new OrbitControls(camera,el);controls.enablePan=false;controls.enableDamping=false;controls.enableZoom=false;
    controls.minPolarAngle=.02;controls.maxPolarAngle=Math.PI-.02;controls.minDistance=2.65;controls.maxDistance=6.5;
    let model=null;let initialDistance=4.15;
    function draw(){if(!disposed)renderer.render(scene,camera)}
    function fit(){
     const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
     renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();
    }
    function reset(){
     camera.position.set(initialDistance*.16,initialDistance*.20,initialDistance*.96);
     controls.target.set(0,0,0);controls.update();draw();
    }
    function rotate(angle,pitch=0){
     const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
     s.theta+=angle;s.phi=Math.max(.03,Math.min(Math.PI-.03,s.phi+pitch));camera.position.setFromSpherical(s).add(controls.target);controls.update();draw();
    }
    function zoom(factor){
     const dir=camera.position.clone().sub(controls.target);dir.setLength(Math.max(controls.minDistance,Math.min(controls.maxDistance,dir.length()*factor)));
     camera.position.copy(controls.target).add(dir);controls.update();draw();
    }
    cleanup=()=>{resize?.disconnect();controls.dispose();env.dispose();model?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}}});renderer.dispose();api.current=null};
    const gltf=await new GLTFLoader().loadAsync(asset);
    if(disposed){gltf.scene.traverse(o=>{if(o.isMesh)o.geometry?.dispose()});return}
    model=gltf.scene;const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    model.position.sub(center);model.scale.setScalar(2.15/Math.max(size.x,size.y,size.z));model.position.multiplyScalar(model.scale.x);scene.add(model);
    controls.addEventListener("change",draw);resize=new ResizeObserver(fit);resize.observe(el);
    api.current={reset,rotate,zoom};reset();fit();setStatus("ready");
   }catch(error){if(!disposed){cleanup();setStatus("fallback")}}
  }
  if("IntersectionObserver" in window){observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){observer.disconnect();load()}},{rootMargin:"220px"});observer.observe(section.current)}else load();
  return()=>{disposed=true;observer?.disconnect();el.removeEventListener("webglcontextlost",onLost);cleanup()};
 },[]);
 const enabled=status==="ready";
 function key(event){
  if(!enabled)return;
  const actions={ArrowLeft:()=>api.current?.rotate(-.22),ArrowRight:()=>api.current?.rotate(.22),ArrowUp:()=>api.current?.rotate(0,-.18),ArrowDown:()=>api.current?.rotate(0,.18),"+":()=>api.current?.zoom(.85),"-":()=>api.current?.zoom(1.18),Home:()=>api.current?.reset()};
  if(actions[event.key]){event.preventDefault();actions[event.key]()}
 }
 return <section className="jojo-cup-section cup-section" id="model-3d" ref={section}>
  <div className="cup-copy"><p className="jojo-editorial-kicker jojo-cup-kicker">MODEL 3D</p><h2>Segarnya <em>mangga.</em></h2><p>Geser untuk putar gelas dan lihat topping mangga dari berbagai sudut.</p><p className="cup-model-note">Visualisasi konsep produk.</p></div>
  <div className="cup-panel">
   <div className="cup-stage">
    <div className="cup-shadow" aria-hidden="true"/>
    <img className="cup-fallback" src={preview} alt="Pratinjau model 3D jus mangga" loading="lazy" hidden={enabled}/>
    <canvas ref={canvas} className={"cup-canvas"+(enabled?" is-ready":"")} tabIndex={enabled?0:-1} aria-label="Model jus mangga 3D, geser atau gunakan tombol panah untuk memutar" onKeyDown={key}/>
   </div>
   <div className="cup-controls" aria-label="Kontrol model 3D">
    <button type="button" disabled={!enabled} aria-label="Putar kiri" onClick={()=>api.current?.rotate(-.35)}>←</button>
    <button type="button" disabled={!enabled} aria-label="Putar kanan" onClick={()=>api.current?.rotate(.35)}>→</button>
    <button type="button" disabled={!enabled} aria-label="Perkecil" onClick={()=>api.current?.zoom(1.18)}>−</button>
    <button type="button" disabled={!enabled} aria-label="Perbesar" onClick={()=>api.current?.zoom(.85)}>+</button>
    <button type="button" disabled={!enabled} className="cup-reset" onClick={()=>api.current?.reset()}>Reset</button>
   </div>
   {status==="fallback"&&<p className="cup-status">Perangkat ini menampilkan pratinjau gambar karena WebGL tidak tersedia.</p>}
  </div>
 </section>;
}
