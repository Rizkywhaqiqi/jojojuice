import {useEffect,useRef,useState} from "react";
import "./jojo-cup-viewer.css";

const initial={yaw:-.35,pitch:.32,zoom:1};
const colors={Color_B05:[.93,.11,.14],_Color_A07_1:[.90,.90,.90],White:[.99,.99,.99]};
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));

// SketchUp OBJ: preserve geometry, normals and material groups; material colors are
// provisional because the companion MTL was not supplied.
function parseOBJ(text){
 const vertices=[],normals=[],faces=[];let color=colors.White;
 for(const line of text.split(/\r?\n/)){
  const t=line.trim().split(/\s+/);
  if(t[0]==="v")vertices.push(t.slice(1,4).map(Number));
  else if(t[0]==="vn")normals.push(t.slice(1,4).map(Number));
  else if(t[0]==="usemtl")color=colors[t[1]]||colors.White;
  else if(t[0]==="f"){
   const refs=t.slice(1).map(x=>x.split("/").map(Number));
   for(let i=1;i<refs.length-1;i++)faces.push({refs:[refs[0],refs[i],refs[i+1]],color});
  }
 }
 if(!vertices.length||!faces.length)throw Error("Model 3D tidak valid");
 const lo=[0,1,2].map(i=>Math.min(...vertices.map(v=>v[i])));
 const hi=[0,1,2].map(i=>Math.max(...vertices.map(v=>v[i])));
 const center=lo.map((v,i)=>(v+hi[i])/2),scale=2/Math.max(...hi.map((v,i)=>v-lo[i]));
 const buffer=[];
 for(const face of faces){
  const ps=face.refs.map(ref=>vertices[ref[0]-1].map((v,i)=>(v-center[i])*scale));
  const a=ps[1].map((v,i)=>v-ps[0][i]),b=ps[2].map((v,i)=>v-ps[0][i]);
  const flat=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  for(let i=0;i<3;i++){const n=normals[face.refs[i][2]-1]||flat;buffer.push(...ps[i],...n,...face.color)}
 }
 return new Float32Array(buffer);
}
const vertexSource=`
 attribute vec3 position,normal,color;
 uniform float yaw,pitch,aspect,zoom;
 varying vec3 vNormal,vColor,vPoint;
 vec3 rotate(vec3 p) {
  float c=cos(yaw),s=sin(yaw);
  vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
  c=cos(pitch);s=sin(pitch);
  return vec3(q.x,c*q.y-s*q.z,s*q.y+c*q.z);
 }
 void main(){
  vec3 p=rotate(position);
  vNormal=rotate(normal);vColor=color;vPoint=p;
  float d=3.8-p.z*zoom;
  gl_Position=vec4(p.x*2.5*zoom/aspect,p.y*2.5*zoom,1.025*d-.203,d);
 }
`;
const fragmentSource=`
 precision mediump float;
 varying vec3 vNormal,vColor,vPoint;
 void main(){
  vec3 n=normalize(vNormal);
  float key=max(dot(n,normalize(vec3(-.55,.85,1.0))),0.);
  float fill=max(dot(n,normalize(vec3(.85,.2,-.4))),0.);
  float spec=pow(max(dot(n,normalize(vec3(-.25,.45,1.))),0.),24.);
  vec3 rgb=vColor*(.59+key*.55+fill*.17)+vec3(.09*spec);
  gl_FragColor=vec4(clamp(rgb,0.,1.),1.);
 }
`;
function createRenderer(canvas,mesh){
 const gl=canvas.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:false});
 if(!gl)throw Error("WebGL tidak tersedia");
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const vs=compile(gl.VERTEX_SHADER,vertexSource),fs=compile(gl.FRAGMENT_SHADER,fragmentSource);
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
 for(const [name,offset] of [["position",0],["normal",12],["color",24]]){const id=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,3,gl.FLOAT,false,36,offset)}
 const uniforms=Object.fromEntries(["yaw","pitch","aspect","zoom"].map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 return {draw(view){
  const ratio=Math.min(window.devicePixelRatio||1,1.75),w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
  if(!w||!h)return;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform1f(uniforms.yaw,view.yaw);gl.uniform1f(uniforms.pitch,view.pitch);gl.uniform1f(uniforms.aspect,w/h);gl.uniform1f(uniforms.zoom,view.zoom);
  gl.drawArrays(gl.TRIANGLES,0,mesh.length/9);
 },dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs)}};
}

export default function CupViewer(){
 const canvas=useRef(null),section=useRef(null),renderer=useRef(null),view=useRef({...initial}),pointer=useRef(null);
 const [status,setStatus]=useState("idle");
 const draw=()=>renderer.current?.draw(view.current);
 function update(changes){Object.assign(view.current,changes);draw()}
 function reset(){view.current={...initial};draw()}
 useEffect(()=>{
  let disposed=false,observer,resize;const controller=new AbortController();
  const el=canvas.current;
  const lost=event=>{event.preventDefault();setStatus("fallback")};
  const restored=()=>{if(!disposed){renderer.current?.dispose();renderer.current=null;load()}};
  el.addEventListener("webglcontextlost",lost);el.addEventListener("webglcontextrestored",restored);
  async function load(){
   try{
    setStatus("loading");
    const res=await fetch("/brands/3d/cup.obj",{signal:controller.signal});if(!res.ok)throw Error("Model tidak ditemukan");
    const mesh=parseOBJ(await res.text());
    if(disposed)return;
    renderer.current=createRenderer(el,mesh);
    setStatus("ready");renderer.current.draw(view.current);
    resize?.disconnect();resize=new ResizeObserver(()=>renderer.current?.draw(view.current));resize.observe(el);
   }catch(err){if(!disposed&&err.name!=="AbortError")setStatus("fallback")}
  }
  if("IntersectionObserver" in window){observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){observer.disconnect();load()}},{rootMargin:"250px"});observer.observe(section.current)}else load();
  return()=>{disposed=true;controller.abort();observer?.disconnect();resize?.disconnect();el.removeEventListener("webglcontextlost",lost);el.removeEventListener("webglcontextrestored",restored);renderer.current?.dispose();renderer.current=null};
 },[]);
 const enabled=status==="ready";
 function key(event){
  if(!enabled)return;
  const {yaw,pitch,zoom}=view.current;
  const actions={ArrowLeft:{yaw:yaw-.22},ArrowRight:{yaw:yaw+.22},ArrowUp:{pitch:clamp(pitch-.17,-1.5,1.5)},ArrowDown:{pitch:clamp(pitch+.17,-1.5,1.5)},"+":{zoom:clamp(zoom+.15,.65,1.35)},"-":{zoom:clamp(zoom-.15,.65,1.35)}};
  if(event.key==="Home"){event.preventDefault();reset()}else if(actions[event.key]){event.preventDefault();update(actions[event.key])}
 }
 return <section className="jojo-cup-section cup-section" id="model-3d" ref={section}>
  <div className="cup-copy" ><p className="jojo-editorial-kicker jojo-cup-kicker">MODEL 3D</p><h2>Lihat dari <em>setiap sisi.</em></h2><p>Geser gelas untuk melihat bentuknya dari berbagai sudut.</p><p className="cup-model-note">Visualisasi konsep kemasan JOJO.</p></div>
  <div className="cup-panel">
   <div className="cup-stage">
    <div className="cup-shadow" aria-hidden="true"/>
    <img className="cup-fallback" src="/brands/3d/cup-preview.webp" alt="Pratinjau model gelas 3D" loading="lazy" hidden={enabled}/>
    <canvas ref={canvas} className={"cup-canvas"+(enabled?" is-ready":"")} tabIndex={enabled?0:-1} aria-label="Model gelas 3D, gunakan tombol panah atau geser untuk memutar" onKeyDown={key}
      onPointerDown={e=>{if(!enabled||e.button!==0)return;pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{const last=pointer.current;if(!last||last.id!==e.pointerId)return;update({yaw:view.current.yaw+(e.clientX-last.x)*.012,pitch:clamp(view.current.pitch+(e.clientY-last.y)*.012,-1.5,1.5)});pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY}}}
      onPointerUp={()=>{pointer.current=null}} onPointerCancel={()=>{pointer.current=null}} onLostPointerCapture={()=>{pointer.current=null}}/>
   </div>
   <div className="cup-controls" aria-label="Kontrol model 3D">
    <button type="button" disabled={!enabled} aria-label="Putar kiri" onClick={()=>update({yaw:view.current.yaw-.35})}>←</button>
    <button type="button" disabled={!enabled} aria-label="Putar kanan" onClick={()=>update({yaw:view.current.yaw+.35})}>→</button>
    <button type="button" disabled={!enabled} aria-label="Perkecil" onClick={()=>update({zoom:clamp(view.current.zoom-.15,.65,1.35)})}>−</button>
    <button type="button" disabled={!enabled} aria-label="Perbesar" onClick={()=>update({zoom:clamp(view.current.zoom+.15,.65,1.35)})}>+</button>
    <button type="button" disabled={!enabled} className="cup-reset" onClick={reset}>Reset</button>
   </div>
   {status==="fallback"&&<p className="cup-status">Perangkat ini menampilkan pratinjau statis karena WebGL tidak tersedia.</p>}
  </div>
 </section>;
}
