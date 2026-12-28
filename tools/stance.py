"""Import actual GLBs and sample the ankle joint against straight root motion."""
import bpy, json, pathlib
from mathutils import Vector
from math import dist
results=[]
for name,stride in [('river',.50),('sail',.58)]:
 for suffix in ['', '-mid', '-far']:
  bpy.ops.wm.read_factory_settings(use_empty=True)
  scene=bpy.context.scene
  scene.render.fps=24
  file=name+suffix+'.glb'
  bpy.ops.import_scene.gltf(filepath=str(pathlib.Path('public',file).resolve()))
  rig=next(o for o in scene.objects if o.type=='ARMATURE')
  drift={}
  for bone in rig.pose.bones:
   if not bone.name.endswith('Foot'):continue
   start=36 if ('fore' in bone.name)==('-' in bone.name) else 12
   pts=[]
   for k in range(25):
    scene.frame_set(1+(start+k)%48)
    pt=rig.matrix_world@bone.head+Vector((stride*k/48,0,0))
    pts.append(tuple(pt))
   drift[bone.name]=round(1000*max(dist(p,q) for p in pts for q in pts),3)
  assert len(drift)==4
  results.append(dict(file=file,ankleDriftMm=drift))
print('STANCE',json.dumps(results))
assert max(max(row['ankleDriftMm'].values()) for row in results)<1.0, 'foot slides during flat straight stance'
