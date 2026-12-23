"""Preserve OBJ normals/UVs. Rebuild a local customer-area GLB without photo projection.
Run: blender -b --python scripts/rebuild-counter.py -- source.obj output-directory
"""
import sys, pathlib, struct, json, gzip, collections, math
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
src,out=map(pathlib.Path,sys.argv[sys.argv.index('--')+1:]);out.mkdir(parents=True,exist_ok=True)
pos=[];uv=[];norm=[];groups=collections.defaultdict(list);g=m=''
for line in src.open(errors='replace'):
 a=line.split()
 if not a:continue
 if a[0]=='v':pos.append(((float(a[1])-3509)/1000,float(a[2])/1000,(float(a[3])+10436)/1000))
 elif a[0]=='vt':uv.append((float(a[1]),1-float(a[2])))
 elif a[0]=='vn':norm.append(tuple(map(float,a[1:4])))
 elif a[0]=='g':g=' '.join(a[1:])
 elif a[0]=='usemtl':m=a[1]
 elif a[0]=='f':
  def parse(x):
   v=x.split('/');return tuple(int(v[i])-1 if i<len(v) and v[i] else -1 for i in range(3))
  groups[g,m].append(tuple(map(parse,a[1:])))
pos=np.array(pos,dtype=np.float32);uv=np.array(uv,dtype=np.float32);norm=np.array(norm,dtype=np.float32)
# Remove duplicate (same material or different) coincident triangles and degenerate triangles.
# Keep all foreground appliances, menu letters, pendant lamps and counter geometry.
buckets=collections.defaultdict(list);seen=set();skipped=0;deg=0;dup=0
for (g,m),faces in groups.items():
 ids=list(set(x[0] for f in faces for x in f));xyz=pos[ids];lo=xyz.min(0);hi=xyz.max(0)
 if hi[2]<-3.4 or lo[2]>3.55 or hi[0]<-3.4 or lo[0]>1.92:continue
 if any(n in g for n in ['Freezer_1200','EQ___ICE_BIN','Chest_Freeze','minuman_mangga']):continue
 # Small decorative screws/printed buttons omitted, but actual blender body and glass retained.
 if any(n in g for n in ['Boton_de','PIULSE','Logo_de','G_1_1','G_5_1','G_7_','G_6_','G_0_','G_2_','G_3_','G_4_']):continue
 # Keep actual customer-facing fixtures, omit far tables and chairs outside the camera envelope.
 if ('Terrace_seating' in g or 'Pauchaud_Chair' in g) and (lo[2]>2.0 or hi[2]<-1.5):continue
 # Keep source sign text and lamp bodies; don't duplicate them in JS.
 # Keep architecture groups separate from appliance material names that happen to be shared.
 key=m
 if 'cozinha___liquidificador' in g and m not in ['_Translucent_Glass_Gray_2']:key='blender_'+m
 if 'Mini_lampara_colgante' in g:key='pendant_'+m
 if 'Cup_sealer' in g:key='sealer_'+m
 if 'HALATAVIZE' in g:key='register_'+m
 if 'BOOST_YOUR_ENERG' in g or 'ORDER___PICK_HER' in g:key='sign_letters'
 for f in faces:
  if len(f)<3:continue
  if len(f)==3:ts=[f]
  else:
   # Blender's tessellator returns indices on recent versions, vectors on older ones.
   vec=[Vector(pos[x[0]]) for x in f]
   try:
    tess=tessellate_polygon([vec]);ts=[tuple(f[i] if isinstance(i,int) else f[vec.index(i)] for i in t) for t in tess]
   except:ts=[(f[0],f[i],f[i+1]) for i in range(1,len(f)-1)]
  for t in ts:
   a,b,c=pos[[x[0] for x in t]]
   if np.linalg.norm(np.cross(b-a,c-a))<1e-10:deg+=1;continue
   k=tuple(sorted(tuple(np.round(p*100000).astype(int)) for p in [a,b,c]))
   if k in seen:dup+=1;continue
   seen.add(k);buckets[key].append(t)
# glTF binary: keep UVs and normals, and encode vertex/index buffers compactly.
data=bytearray();views=[];accessors=[];materials=[];meshes=[];nodes=[]
def acc(arr,typ,component,normalized=False,minmax=False,target=34962):
 arr=np.ascontiguousarray(arr)
 stride=None
 if typ=='VEC3' and component==5122:
  arr=np.pad(arr,((0,0),(0,1)));stride=8
 while len(data)%4:data.append(0)
 offset=len(data);raw=arr.tobytes();data.extend(raw)
 views.append({'buffer':0,'byteOffset':offset,'byteLength':len(raw),'target':target})
 if stride:views[-1]['byteStride']=stride
 v={'bufferView':len(views)-1,'componentType':component,'count':len(arr),'type':typ}
 if normalized:v['normalized']=True
 if minmax:v.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
 accessors.append(v);return len(accessors)-1
for name,faces in buckets.items():
 if not faces:continue
 index={};vv=[];uu=[];nn=[];ii=[]
 for t in faces:
  a,b,c=pos[[x[0] for x in t]]
  normal=np.cross(b-a,c-a);normal/=np.linalg.norm(normal)
  for v,u,n in t:
   k=(v,u,n) if n>=0 else (v,u,n,*normal)
   if k not in index:
    index[k]=len(vv);vv.append(pos[v]);uu.append(uv[u] if u>=0 else (0,0));nn.append(norm[n] if n>=0 else normal)
   ii.append(index[k])
 vv=np.rint(np.array(vv,dtype='<f4')*8192)/8192;uu=np.rint(np.array(uu,dtype='<f4')*1024)/1024;nn=np.array(nn,dtype='<f4')
 nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-8)
 nn=np.rint(nn*32767).astype('<i2')
 # Quantized normals retain source direction with 16-bit precision.
 v=acc(vv,'VEC3',5126,minmax=True);u=acc(uu,'VEC2',5126);n=acc(nn,'VEC3',5122,normalized=True)
 wide=len(vv)>65535;ind=acc(np.array(ii,dtype='<u4' if wide else '<u2'),'SCALAR',5125 if wide else 5123,target=34963)
 materials.append({'name':name,'pbrMetallicRoughness':{'baseColorFactor':[.55,.55,.55,1],'metallicFactor':0,'roughnessFactor':.65},'doubleSided':False})
 meshes.append({'name':name,'primitives':[{'attributes':{'POSITION':v,'NORMAL':n,'TEXCOORD_0':u},'indices':ind,'material':len(materials)-1}]});nodes.append({'name':name,'mesh':len(meshes)-1})
j={'asset':{'version':'2.0','generator':'JOJO UV-preserving rebuild'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':materials,'accessors':accessors,'bufferViews':views,'buffers':[{'byteLength':len(data)}]}
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);data+=b'\0'*(-len(data)%4)
raw=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(data))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data
gz=gzip.compress(raw,compresslevel=9,mtime=0)
for old in out.glob('room.part*'):old.unlink()
parts=[]
for i in range(0,len(gz),275000):
 name='room.part'+str(i//275000);(out/name).write_bytes(gz[i:i+275000]);parts.append(name)
(out/'room.json').write_text(json.dumps({'parts':parts,'triangles':sum(map(len,buckets.values())),'meshes':len(meshes),'sourceUV':True,'duplicateTrianglesRemoved':dup,'degenerateTrianglesRemoved':deg,'packedBytes':len(gz)},indent=2)+'\n')
print('REBUILT',len(gz),'bytes',len(parts),'parts',len(meshes),'materials',sum(map(len,buckets.values())),'triangles; duplicate',dup,'degenerate',deg)
