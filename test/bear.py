"""Reimport the delivered bear meshes. Verify the paws, jaw and gait at all LODs."""
import bpy, os, json
from pathlib import Path
from mathutils import Vector
folder=Path(os.getenv("MODEL_STAGE","public"))
profiles=json.loads(Path("tools/bears.json").read_text())
for key in json.loads(os.environ.get("BATCH_BEARS",json.dumps(list(profiles)))):
    bounds=[]
    for lod in ["","-mid","-far"]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=30
        bpy.ops.import_scene.gltf(filepath=str((folder/(key+lod+'.glb')).resolve()),bone_heuristic='BLENDER')
        rig,=[o for o in scene.objects if o.type=="ARMATURE"]
        skin,=[o for o in scene.objects if o.type=="MESH" and o.vertex_groups]
        assert len(rig.data.bones)==51
        names=[g.name for g in skin.vertex_groups]
        anchors={names[g.group] for v in skin.data.vertices for g in v.groups if g.weight>.15}
        limbs=['fore1','fore-1','hind1','hind-1']
        for name in ['nose','head','mouth','spine_5','tail_1','ear_1_l','ear_1_r',*(leg+suffix for leg in limbs for suffix in ['Heel','Foot','Digit0','Digit1','Digit2','Digit3','Digit4'])]:
            assert name in anchors,(key,lod,name)
        bounds.append(tuple(max(v.co[i] for v in skin.data.vertices)-min(v.co[i] for v in skin.data.vertices) for i in range(3)))
        def joint(j):return rig.matrix_world @ rig.pose.bones[j].head
        for start in (0,50):
            tracks=[]
            for f in range(start+1,start+50,4):
                scene.frame_set(f)
                tracks.append([joint(leg+'Foot') for leg in limbs])
            for foot in zip(*tracks):
                assert min(v.z for v in foot)<.092 and max(v.z for v in foot)>.171,(key,lod,'stance',foot)
                assert (foot[0]-foot[-1]).length<.01,(key,lod,'seam')
        scene.frame_set(124)
        mesh=skin.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        for limb in limbs:
            # The weight-bearing heel, not just the toes, must reach the floor.
            for tag in ['Foot','Digit2']:
                idx=names.index(limb+tag)
                floor=min((skin.matrix_world@mesh.vertices[v.index].co).z for v in skin.data.vertices if any(g.group==idx and g.weight>.71 for g in v.groups))
                assert -.011<floor<.019,(key,lod,limb,tag,floor)
        levels=[]
        for f in (124,174,224):
            scene.frame_set(f)
            mouth=rig.pose.bones['head']
            p=Vector((0,-profiles[key]['muzzle']+.024,1.155))
            levels.append((rig.matrix_world @ mouth.matrix @ mouth.bone.matrix_local.inverted() @ p).z)
        print('BEAR',key,lod,'mouth',levels,'bounds',bounds[-1],flush=True)
        assert levels[0]>.97 and .083<levels[1]<.232 and -.018<levels[2]<.052,levels
    assert max(max(a)-min(a) for a in zip(*bounds))<.1,bounds
