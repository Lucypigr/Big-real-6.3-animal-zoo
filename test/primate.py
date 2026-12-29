"""Reimport the actual cyclic climb and inspect joint trajectories in metres."""
import bpy, os, json
from pathlib import Path
from mathutils import Vector
folder=Path(os.getenv("MODEL_STAGE","public"))
profiles=json.loads(Path("tools/primates.json").read_text())
for key in json.loads(os.environ.get("BATCH_PRIMATES",json.dumps(list(profiles)))):
 bounds=[]
 for lod in ["","-mid","-far"]:
  bpy.ops.wm.read_factory_settings(use_empty=True)
  scene=bpy.context.scene
  scene.render.fps=30
  bpy.ops.import_scene.gltf(filepath=str((folder/(key+lod+'.glb')).resolve()),bone_heuristic='BLENDER')
  rig,=[o for o in scene.objects if o.type=="ARMATURE"]
  skin,=[o for o in scene.objects if o.type=="MESH" and o.vertex_groups]
  assert len(rig.data.bones)==58
  names=[g.name for g in skin.vertex_groups]
  anchors={names[g.group] for v in skin.data.vertices for g in v.groups if g.weight>.15}
  limbs=['fore1','fore-1','hind1','hind-1']
  for name in ['head','mouth','spine_6',*('tail_'+str(j) for j in range(1,9)),*(leg+suffix for leg in limbs for suffix in ['Heel','Foot']+['Digit'+str(k) for k in range(5)])]:
   assert name in anchors,(key,lod,name)
  bounds.append(tuple(max(v.co[i] for v in skin.data.vertices)-min(v.co[i] for v in skin.data.vertices) for i in range(3)))
  def joint(j):return rig.matrix_world @ rig.pose.bones[j].head
  def sample(f):
   scene.frame_set(f)
   return [joint(l+"Foot") for l in limbs]
  for start in (0,50,250):
   tracks=[sample(start+f) for f in range(1,50,2)]
   for foot in zip(*tracks):
    assert (foot[0]-foot[-1]).length<.003,(key,lod,'seam')
    if start==250:
     fingers=[p.x for p in foot]
     assert .285<max(fingers)<.303 and min(fingers)<.22,(key,lod,'contact',fingers)
     assert max(v.z for v in foot)-min(v.z for v in foot)>.24,(key,lod,'rise')
     assert all(abs((b.z-a.z)+.51/24)<.002 for a,b in zip(foot,foot[1:]) if a.x>.291 and b.x>.291)
    else:assert min(v.z for v in foot)<.026 and max(v.z for v in foot)>.051,(key,lod,'step',foot)
   if start==250:
    assert all(sum(v.x>.285 for v in row)>=2 for row in tracks)
    for f in [251,263,275,287]:
     sample(f)
     assert joint('head').z>joint('hips').z+.338
  levels=[]
  for f in (124,167,225):
   scene.frame_set(f)
   pad=rig.pose.bones['head']
   p=Vector((0,-profiles[key]["muzzle"],1.139))*.25
   levels.append((rig.matrix_world @ pad.matrix @ pad.bone.matrix_local.inverted() @ p).z)
  print('PRIMATE',key,lod,'lip',levels,'bounds',bounds[-1],flush=True)
  assert levels[0]>.235 and .09<levels[1]<.122 and .009<levels[2]<.032,levels
 assert max(max(a)-min(a) for a in zip(*bounds))<.072,bounds
