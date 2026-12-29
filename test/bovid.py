"""Round-trip all bovid rigs, including forked digit weights and live feeding motion."""
import bpy,os,json
from pathlib import Path
folder=Path(os.environ.get("MODEL_STAGE","public"))
for key in json.loads(os.environ.get("BATCH_BOVID","[]")) or json.loads(Path("tools/bovids.json").read_text()):
    for suffix in ("","-mid","-far"):
        file=key+suffix+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=30
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        rig=next(o for o in scene.objects if o.type=="ARMATURE")
        mesh=next(o for o in scene.objects if o.type=="MESH")
        assert len(rig.data.bones)==76 and rig.animation_data.action,file
        assigned={mesh.vertex_groups[g.group].name for v in mesh.data.vertices for g in v.groups if g.weight>.5}
        for side in ("l","r"):
            horn="horn_"+side
            assert rig.data.bones[horn].parent.name=="head" and horn in assigned,file
            for foot in ("front_leg_foot_","back_leg_toe_"):
                for digit in ("_II","_III","_IV","_V"):
                    name=foot+side+digit
                    assert name in assigned and rig.data.bones[name].parent.name==foot+side,file
        assert "tail_6" in assigned and rig.data.bones["tail_6"].parent.name=="tail_5",file
        points=[]
        for frame in (1,13,25,37,101,124,150,175,225):
            scene.frame_set(frame)
            points.append({n:(rig.matrix_world@rig.pose.bones[n].head).copy() for n in ("nose","front_leg_foot_l_III")})
        foot=[p["front_leg_foot_l_III"] for p in points[:4]]
        assert max((v-foot[0]).length for v in foot)>.12,file
        assert points[5]["nose"].z-points[8]["nose"].z>.55,file
        print(file,"bovid rig, claws and feeding OK")
