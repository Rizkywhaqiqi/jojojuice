// One real, UV-mapped room scene with shared light, depth and shadows.
// No room-photo projection or screen-space cup overlay.
export async function createCounterScene({canvas,anchors,onReady,onMotion,onFailure,onProgress=()=>{},signal}){
 let renderer,scene,model,cup,pmrem,environment,roomMaterials,resize,frame=0,disposed=false,returnTimer;
 const listeners=[];
 const listen=(obj,type,fn)=>{obj.addEventListener(type,fn);listeners.push(()=>obj.removeEventListener(type,fn))};
 const disposeModels=(...roots)=>{const geometry=new Set(),materials=new Set(),textures=new Set();for(const root of roots)root?.traverse(o=>{if(o.isMesh){geometry.add(o.geometry);for(const m of [].concat(o.material)){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}}});for(const g of geometry)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose()};
 const clean=()=>{if(disposed)return;disposed=true;cancelAnimationFrame(frame);clearTimeout(returnTimer);resize?.disconnect();for(const off of listeners)off();disposeModels(scene);roomMaterials?.dispose();environment?.dispose();pmrem?.dispose();renderer?.dispose()};
 signal.addEventListener('abort',clean,{once:true});
 try{
  onProgress(3,'Menyiapkan pengalaman JOJO');
  const [THREE,{GLTFLoader},{RoomEnvironment},{makeCounterMaterials}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js'),import('three/addons/environments/RoomEnvironment.js'),import('./jojo-counter-materials.js')]);
  if(disposed)return;
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const compact=matchMedia('(max-width:760px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,compact?1:1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.00;
  renderer.transmissionResolutionScale=compact?.5:.75;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x353638);
  const base='/brands/3d/counter/';
  async function get(url){const r=await fetch(url,{signal});if(!r.ok)throw Error('Aset tidak tersedia: '+url);return r}
  const manifest=await (await get(base+'room.json')).json();
  if(!Array.isArray(manifest.parts)||!manifest.parts.length)throw Error('Invalid room manifest');
  let completed=0;const count=manifest.parts.length+2;
  function done(){onProgress(12+Math.round(++completed/count*60),'Mengunduh aset 3D')}
  const [packed,cupBuffer,photoBlob]=await Promise.all([
   Promise.all(manifest.parts.map(async name=>{const r=await (await get(base+name)).arrayBuffer();done();return r})),
   get('/brands/3d/mango/jojo-mango.glb').then(r=>r.arrayBuffer()).then(r=>{done();return r}),
   get('/brands/jojo-counter-intro.webp').then(r=>r.blob()).then(r=>{done();return r})
  ]);
  if(disposed)return;
  onProgress(76,'Menyiapkan model dan material');
  const buf=await new Response(new Blob(packed).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const loader=new GLTFLoader();
  const [room,product,referenceImage]=await Promise.all([loader.parseAsync(buf,''),loader.parseAsync(cupBuffer,''),createImageBitmap(photoBlob)]);
  if(disposed){disposeModels(room.scene,product.scene);referenceImage.close();return}
  roomMaterials=makeCounterMaterials(THREE,referenceImage);referenceImage.close();
  model=room.scene;scene.add(model);
  model.traverse(o=>{if(!o.isMesh)return;const old=o.material;o.material=roomMaterials.material(old.name);old.dispose();o.castShadow=!/glass_gray|LED_5500k|bulb1|light_bulb|TV__3/i.test(o.material.name);o.receiveShadow=true;});
  // The replacement cup has its own textures but uses the same depth, environment and lights.
  cup=product.scene;const bounds=new THREE.Box3().setFromObject(cup),size=bounds.getSize(new THREE.Vector3()),mid=bounds.getCenter(new THREE.Vector3());
  const scale=.153/size.y;cup.scale.setScalar(scale);cup.position.set(-mid.x*scale,.800-bounds.min.y*scale,-mid.z*scale);
  cup.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;for(const m of [].concat(o.material)){if(m.map)m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(m.isMeshStandardMaterial)m.envMapIntensity=.7;}});
  scene.add(cup);
  pmrem=new THREE.PMREMGenerator(renderer);const roomEnv=new RoomEnvironment();environment=pmrem.fromScene(roomEnv,.04);roomEnv.dispose();scene.environment=environment.texture;scene.environmentIntensity=.43;
  scene.add(new THREE.HemisphereLight(0xf6f3eb,0x67635c,.64));
  const key=new THREE.DirectionalLight(0xfff4dc,1.4);key.position.set(.4,3.9,3.2);key.castShadow=true;
  key.shadow.mapSize.set(compact?512:1024,compact?512:1024);Object.assign(key.shadow.camera,{left:-3.6,right:3.6,top:2.8,bottom:-2.8,near:.1,far:10});key.shadow.normalBias=.012;key.shadow.bias=-.00025;key.shadow.radius=3;
  key.target.position.set(0,.8,-.2);scene.add(key,key.target);
  function point(x,y,z,color,intensity,dist){const l=new THREE.PointLight(color,intensity,dist,2);l.position.set(x,y,z);scene.add(l)}
  // Each modeled lamp now emits actual local light. The counter and wood panel get soft, warm fill.
  for(const x of [-1.24,-.24,.76])point(x,1.69,.02,0xfff2d5,1.8,2.5);
  point(-2.92,1.9,-2.53,0xffedc7,1.8,2);point(-.9,2.1,-1.61,0xffe7b8,1.7,2.2);point(.8,2.1,-1.61,0xffe7b8,1.7,2.2);
  point(0,.38,.29,0xffffff,1.3,1.9);
  // A subtle AO contact decal is created from a radial gradient; the true cup shadow is also rendered.
  const c=document.createElement('canvas');c.width=c.height=64;const cx=c.getContext('2d'),grad=cx.createRadialGradient(32,32,3,32,32,31);grad.addColorStop(0,'rgba(0,0,0,.43)');grad.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=grad;cx.fillRect(0,0,64,64);
  const aoTex=new THREE.CanvasTexture(c);const contact=new THREE.Mesh(new THREE.PlaneGeometry(.16,.13),new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false}));contact.rotation.x=-Math.PI/2;contact.position.set(0,.801,0);scene.add(contact);
  const calibration={fov:35.88437,x:.1086439,y:.9871302,z:3.2236691,rx:.01979571,ry:-.01873679,rz:.00007158,cx:1008.61386,cy:602.96137};
  const camera=new THREE.PerspectiveCamera(calibration.fov,16/9,.035,25);
  const wide=new THREE.Vector3(calibration.x,calibration.y,calibration.z);
  const referenceQuat=new THREE.Quaternion().setFromEuler(new THREE.Euler(-calibration.rx,-calibration.ry,-calibration.rz,'XYZ'));
  function shot(position,target,fov,shift=0){return {position,quaternion:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(position,target,new THREE.Vector3(0,1,0))),fov,shift}}
  // Real camera positions retreat by more than 2 m: display, drink, customer.
  const menuShotPosition=new THREE.Vector3(-.08,1.67,.05);
  const medium=new THREE.Vector3(.065,1.11,1.62);
  const menuShot=shot(menuShotPosition,new THREE.Vector3(-.08,1.71,-1.74),24);
  const drinkShot=shot(medium,new THREE.Vector3(0,.92,0),22);
  const barShot={position:wide,quaternion:referenceQuat,fov:calibration.fov,shift:1};
  const INTRO_DURATION=4900;let lensShift=0;
  function projection(){camera.updateProjectionMatrix();camera.projectionMatrix.elements[8]=(1-2*calibration.cx/2048)*lensShift;camera.projectionMatrix.elements[9]=(2*calibration.cy/1152-1)*lensShift;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()}
  function between(a,b,t){const p=t*t*(3-2*t);camera.position.lerpVectors(a.position,b.position,p);camera.quaternion.slerpQuaternions(a.quaternion,b.quaternion,p);camera.fov=THREE.MathUtils.lerp(a.fov,b.fov,p);lensShift=THREE.MathUtils.lerp(a.shift,b.shift,p);projection()}
  function introPose(t){if(t<700){between(menuShot,menuShot,0);return}if(t<2300){between(menuShot,drinkShot,(t-700)/1600);return}if(t<3000){between(drinkShot,drinkShot,0);return}between(drinkShot,barShot,Math.min(1,(t-3000)/1900))}
  const points={order:new THREE.Vector3(-.74,1.02,.12),menu:new THREE.Vector3(.32,1.71,-1.74),drink:new THREE.Vector3(0,.877,0),story:new THREE.Vector3(.62,1.01,-.06)};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let current=0,desired=0,introStart=0,animating=false,dragging=false,activePointer=null,lastX=0,lastFrame=0;
  function pose(angle=0){between(barShot,barShot,0);const orbit=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle);const center=new THREE.Vector3(.08,.98,0);camera.position.copy(wide).sub(center).applyQuaternion(orbit).add(center);camera.quaternion.copy(orbit).multiply(referenceQuat)}
  function project(){for(const [name,point] of Object.entries(points)){const el=anchors[name];if(!el)continue;const p=point.clone().project(camera);el.style.left=Math.max(.05,Math.min(.87,(p.x+1)/2))*100+'%';el.style.top=Math.max(.12,Math.min(.85,(1-p.y)/2))*100+'%'}}
  function draw(){if(disposed)return;camera.updateMatrixWorld(true);renderer.render(scene,camera);project()}
  function fit(){if(disposed)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;projection();draw()}
  function schedule(){if(!frame)frame=requestAnimationFrame(tick)}
  function tick(now){frame=0;if(disposed)return;if(animating){const elapsed=now-introStart;introPose(elapsed);draw();if(elapsed<INTRO_DURATION){schedule();return}animating=false;onMotion(false);current=desired=0;pose();draw();return}
   const dt=lastFrame?Math.min(.1,(now-lastFrame)/1000):.016;lastFrame=now;current+=(desired-current)*(reduced.matches?1:1-Math.exp(-dt*12));pose(current);draw();if(Math.abs(desired-current)>.0005)schedule();else lastFrame=0}
  function stop(){cancelAnimationFrame(frame);frame=0;if(animating){animating=false;onMotion(false)}current=desired=0;pose();draw()}
  function replay(){if(reduced.matches){stop();return}cancelAnimationFrame(frame);frame=0;animating=true;onMotion(true);introPose(0);draw();introStart=performance.now();schedule()}
  const limit=THREE.MathUtils.degToRad(5);
  function turn(delta){if(animating)stop();desired=THREE.MathUtils.clamp(desired+delta,-limit,limit);schedule()}
  function backLater(){clearTimeout(returnTimer);returnTimer=setTimeout(()=>{if(!dragging){desired=0;schedule()}},3500)}
  function down(e){if(e.button!==0&&e.pointerType==='mouse')return;if(animating)stop();dragging=true;activePointer=e.pointerId;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);clearTimeout(returnTimer)}
  function move(e){if(!dragging||activePointer!==e.pointerId)return;turn((lastX-e.clientX)*.0015);lastX=e.clientX}
  function up(){dragging=false;activePointer=null;backLater()}
  function keydown(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-.045:.045);backLater()}else if(e.key==='Home'){e.preventDefault();stop()}}
  listen(canvas,'pointerdown',down);listen(canvas,'pointermove',move);listen(canvas,'pointerup',up);listen(canvas,'pointercancel',up);listen(canvas,'lostpointercapture',up);listen(canvas,'keydown',keydown);
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();clean();onFailure()});listen(reduced,'change',()=>{if(reduced.matches)stop()});
  // Precompile complete scene before revealing the canvas, including transparent materials.
  onProgress(90,'Menyiapkan cahaya dan kamera');
  pose();renderer.shadowMap.needsUpdate=true;fit();
  if(renderer.compileAsync)await renderer.compileAsync(scene,camera);
  if(disposed)return;
  introPose(2500);draw();introPose(0);draw();if(reduced.matches){pose();draw()}
  renderer.getContext().finish();if(disposed)return;
  resize=new ResizeObserver(fit);resize.observe(canvas);
  onProgress(100,'Siap');onReady({replay,stop,left:()=>{turn(-.055);backLater()},right:()=>{turn(.055);backLater()},reset:stop});
 }catch(error){clean();if(!signal.aborted)onFailure(error)}
}
