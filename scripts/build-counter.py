import bpy, pathlib, collections, math, re, gzip, sys
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if len(args)!=2:raise SystemExit('Usage: blender -b --python scripts/build-counter.py -- path/to/model.obj public/brands/3d/counter')
SRC=pathlib.Path(args[0]);OUT=pathlib.Path(args[1]);OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
# OBJ is in millimetres and already Y-up. Convert to Blender Z-up and keep drink at origin in horizontal plane.
vs=[]; groups={}; g='';m=''
for line in SRC.open(errors='replace'):
 a=line.split()
 if not a:continue
 if a[0]=='v':vs.append(tuple(map(float,a[1:4])))
 elif a[0]=='g':g=' '.join(a[1:])
 elif a[0]=='usemtl':m=a[1]
 elif a[0]=='f':
  b=groups.setdefault((g,m),[]);b.append(tuple(int(t.split('/')[0])-1 for t in a[1:]))
def color(m,g):
 s=m.lower()
 if m=='mango':return (.96,.43,.015)
 if m=='drink':return (.96,.39,.012)
 if m=='foam':return (.94,.92,.83)
 if m in ['rim','plastic']:return (.88,.83,.7)
 if 'led' in s or 'bulb' in s:return (.95,.92,.85)
 if 'wood' in s or 'pine' in s or '7981' in s:return (.29,.14,.055)
 if 'concrete' in s:return (.19,.18,.17)
 if 'black' in s or 'noir' in s or m in ['Color_M09','Color_M08','TV__1']:return (.035,.036,.037)
 if 'steel' in s or 'alu' in s or 'silver' in s:return (.43,.44,.45)
 if 'glass' in s:return (.16,.17,.18)
 if m=='TV__3':return (.78,.78,.76)
 if m in ['Color_M03','Color_M06']:return (.29,.30,.30)
 if m in ['Color_E01','Color_D01']:return (.7,.69,.66)
 return (.66,.66,.64)
# Exclude furniture outside this part of the shop, hidden refrigerator internals and unnecessary screw detail.
for (g,m),faces in groups.items():
 ids=set(i for f in faces for i in f);lo=[min(vs[i][k] for i in ids) for k in range(3)];hi=[max(vs[i][k] for i in ids) for k in range(3)]
 if hi[2]<-13250 or lo[2]>-6500:continue
 if any(n in g for n in ['Freezer_1200','EQ___ICE_BIN','Chest_Freeze']):continue
 # Fine printed blender details not visible from customer zone.
 if len(faces)<120 and any(n in g for n in ['Boton_de','PIULSE','G_1_1','G_5_1','G_7_','G_6_','G_0_','G_2_','G_3_','G_4_']):continue
 # Skip far furniture, while retaining large architecture.
 if hi[0]<1700 and hi[2]<-11000 and (hi[2]-lo[2])<1500:continue
 ids=sorted(ids);idx={x:i for i,x in enumerate(ids)}
 verts=[((vs[i][0]-3509)/1000,-(vs[i][2]+10436)/1000,vs[i][1]/1000) for i in ids]
 mesh=bpy.data.meshes.new(g);mesh.from_pydata(verts,[],[tuple(idx[i] for i in f) for f in faces]);mesh.update()
 ob=bpy.data.objects.new(g,mesh);bpy.context.collection.objects.link(ob)
 name=m
 mat=bpy.data.materials.get(name)
 if not mat:
  mat=bpy.data.materials.new(name);mat.diffuse_color=(*color(m,g),1);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=mat.diffuse_color;bs.inputs['Roughness'].default_value=.55
 ob.data.materials.append(mat)
 # Triangulate and decimate only high-density objects, preserving silhouette and architectural faces.
 if len(faces)>100:
  bpy.context.view_layer.objects.active=ob;ob.select_set(True)
  dec=ob.modifiers.new('Web simplification','DECIMATE');dec.ratio=max(.08,min(.65,110/max(1,len(faces)))) if 'minuman_mangga' not in g else .65
  try:bpy.ops.object.modifier_apply(modifier=dec.name)
  except:pass
  ob.select_set(False)
# Merge by material to reduce draw calls. Each object above has a single material.
buckets=collections.defaultdict(list)
for ob in list(bpy.context.scene.objects):buckets[ob.data.materials[0].name].append(ob)
for mat,objects in buckets.items():
 bpy.ops.object.select_all(action='DESELECT')
 for ob in objects:ob.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 if len(objects)>1:bpy.ops.object.join()
 bpy.context.object.name=mat
print('Triangles approximate',sum(len(o.data.polygons) for o in bpy.context.scene.objects),'materials',len(buckets))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(OUT/'counter.glb'),export_format='GLB',export_yup=True,export_apply=True,export_normals=True,export_texcoords=False,export_materials='EXPORT')
with open(OUT/'counter.glb','rb') as f, gzip.open(OUT/'counter.glb.gz','wb',compresslevel=9) as g:g.write(f.read())

packed=(OUT/'counter.glb.gz').read_bytes()
for i in range(0,len(packed),360000):
 (OUT/('counter.part'+str(i//360000))).write_bytes(packed[i:i+360000])
print('Packed parts:',math.ceil(len(packed)/360000),'(update loader if count changes)')
(OUT/'counter.glb').unlink();(OUT/'counter.glb.gz').unlink()
