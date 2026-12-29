"""Validate actual folded and flying patagium deformation after GLB import."""
from pathlib import Path
import bpy,os,json
profiles=json.loads(Path("src/pterosaurs.json").read_text())["species"]
folder=Path(os.getenv("MODEL_STAGE","public"))
keys=json.loads(os.getenv("BATCH_PTERO","[]"))
for p in profiles.values():
    key=p["asset"]
    if keys and key not in keys:continue
    span=p["span"]
    for lod in ("","-mid","-far"):
        file=key+lod+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene;scene.render.fps=24
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        mesh=next(o for o in scene.objects if o.type=="MESH")
        rig=next(o for o in scene.objects if o.type=="ARMATURE")
        bones=rig.data.bones
        weighted={mesh.vertex_groups[g.group].name for v in mesh.data.vertices for g in v.groups if g.weight>.42}
        assert len(bones)==49 and rig.animation_data.action,file
        for side in ("_L","_R"):
            assert bones["manus"+side].parent.name=="wing_3"+side
            for tag in ["Foot","Toes","manus","wing_tip","wing_3","web_1","web_4","web_6"]:
                assert tag+side in weighted,(file,tag)
        levels={}
        for t in [0,50,58,80,85,100,126,146,160]:
            scene.frame_set(t)
            obj=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
            pts=[v.co.copy() for v in obj.data.vertices]
            width=max(v.y for v in pts)-min(v.y for v in pts)
            z=min(v.z for v in pts)
            if t in (0,50,126,146):
                assert abs(z)<.009*span,(file,t,z)
                assert width<.51*span,(file,t,width)
            if t==100:assert abs(width/span-1)<.048 and z>.036*span,(file,width,z)
            levels[t]=max(v.z for v in pts)
        assert levels[80]-levels[85]>.103*span,(file,levels)
        print(file,"wrist, fly, fold, land OK")
