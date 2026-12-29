"""Reimport each LOD, measure frill influence, beak reach and support."""
import bpy,json,os
from pathlib import Path
keys=json.loads(os.getenv("BATCH_FRILL","[]"))
folder=Path(os.getenv("MODEL_STAGE","public"))
for p in json.loads(Path('src/ceratopsians.json').read_text())['species'].values():
    key=p['asset']
    if keys and key not in keys:continue
    for lod in ("","-mid","-far"):
        file=key+lod+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene;scene.render.fps=30
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        obj=next(o for o in scene.objects if o.type=="MESH")
        rig=obj.parent
        assert len(rig.data.bones)==27 and rig.animation_data.action,file
        groups={}
        for v in obj.data.vertices:
            for g in v.groups:
                if g.weight>.71:groups.setdefault(obj.vertex_groups[g.group].name,[]).append(v.index)
        for tag in ["squamosal_L","squamosal_R","head","mandible","atlas","tail4"]:assert len(groups[tag])>9,file
        limbs=["fore1","fore-1","hind1","hind-1"]
        for limb in limbs:assert len(groups[limb+"Digits"])>21
        def pos(frame):
            scene.frame_set(frame)
            m=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            return [v.co.copy() for v in m.data.vertices]
        rest,step,stride,bite,drink=map(pos,[100,0,24,174,224])
        for frame in [rest,step,stride]:
            assert abs(min(v.z for v in frame))<.007,file
        for limb in limbs:
            def floor(a):return min(a[i].z for i in groups[limb+"Digits"])
            assert abs(floor(step)-floor(stride))>.027*p["length"],file
        tip=max(groups["head"],key=lambda i:rest[i].x)
        assert abs(bite[tip].z-.105)<.022 and abs(drink[tip].z)<.028,(file,bite[tip],drink[tip])
        print(file,"frill, contact, reach OK")
