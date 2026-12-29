"""Reimport the delivered elephant meshes. Verify the soles, trunk reach and gait at all LODs."""
import bpy, os, json
from pathlib import Path
from mathutils import Vector
folder=Path(os.getenv("MODEL_STAGE","public"))
profiles=json.loads(Path("tools/elephants.json").read_text())
for key in json.loads(os.environ.get("BATCH_ELEPHANTS",json.dumps(list(profiles)))):
    bounds=[]
    for lod in ["","-mid","-far"]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=30
        bpy.ops.import_scene.gltf(filepath=str((folder/(key+lod+'.glb')).resolve()),bone_heuristic='BLENDER')
        rig,=[o for o in scene.objects if o.type=="ARMATURE"]
        skin,=[o for o in scene.objects if o.type=="MESH" and o.vertex_groups]
        assert len(rig.data.bones)==50
        names=[g.name for g in skin.vertex_groups]
        anchors={names[g.group] for v in skin.data.vertices for g in v.groups if g.weight>.15}
        limbs=['fore1','fore-1','hind1','hind-1']
        trunk=["trunk"+str(k) for k in range(12)]
        for name in ['head','mouth','spine_6','tail_1','ear_1_l','ear_1_r','ear_2_l','ear_2_r','tusk_l','tusk_r',*trunk,*(leg+suffix for leg in limbs for suffix in ['Heel','Foot'])]:
            assert name in anchors,(key,lod,name)
        for i in range(1,12):assert rig.data.bones[trunk[i]].parent.name==trunk[i-1]
        bounds.append(tuple(max(v.co[i] for v in skin.data.vertices)-min(v.co[i] for v in skin.data.vertices) for i in range(3)))
        def joint(j):return rig.matrix_world @ rig.pose.bones[j].head
        for start in (0,50):
            tracks=[]
            for f in range(start+1,start+50,4):
                scene.frame_set(f)
                tracks.append([joint(leg+'Foot') for leg in limbs])
            for foot in zip(*tracks):
                assert min(v.z for v in foot)<.17 and max(v.z for v in foot)>.295,(key,lod,'stance',foot)
                assert (foot[0]-foot[-1]).length<.01,(key,lod,'seam')
        scene.frame_set(124)
        mesh=skin.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        for limb in limbs:
            # Test the sole itself rather than the ankle pivot.
            for tag in ['Foot']:
                idx=names.index(limb+tag)
                floor=min((skin.matrix_world@mesh.vertices[v.index].co).z for v in skin.data.vertices if any(g.group==idx and g.weight>.71 for g in v.groups))
                assert -.011<floor<.019,(key,lod,limb,tag,floor)
        levels=[]
        for f in (124,167,187,225):
            scene.frame_set(f)
            pad=rig.pose.bones['trunk11']
            p=Vector((0,-2.891,.089))
            levels.append((rig.matrix_world @ pad.matrix @ pad.bone.matrix_local.inverted() @ p).z)
        print('ELEPHANT',key,lod,'pad',levels,'bounds',bounds[-1],flush=True)
        assert levels[0]>.179 and .061<levels[1]<.177 and levels[2]>1.57 and -.039<levels[3]<.087,levels
    assert max(max(a)-min(a) for a in zip(*bounds))<.121,bounds
