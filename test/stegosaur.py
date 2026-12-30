"""Reimport each LOD, measure armor influence, beak reach and support."""
import bpy,json,os
from pathlib import Path
keys=json.loads(os.getenv("BATCH_ARMOR","[]"))
folder=Path(os.getenv("MODEL_STAGE","public"))
for p in json.loads(Path('src/stegosaurs.json').read_text())['species'].values():
    key=p['asset']
    if keys and key not in keys:continue
    for lod in ("","-mid","-far"):
        file=key+lod+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene;scene.render.fps=30
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        obj=next(o for o in scene.objects if o.type=="MESH")
        rig=obj.parent
        assert len(rig.data.bones)==31 and rig.animation_data.action,file
        groups={}
        for v in obj.data.vertices:
            for g in v.groups:
                if g.weight>.71:groups.setdefault(obj.vertex_groups[g.group].name,[]).append(v.index)
        for tag in ["scapula_L","scapula_R","cervical","tail7","head","mandible","atlas","tail4"]:assert len(groups[tag])>9,file
        limbs=["fore1","fore-1","hind1","hind-1"]
        for limb in limbs:assert len(groups[limb+"Digits"])>21
        def pos(frame):
            scene.frame_set(frame)
            m=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            return [v.co.copy() for v in m.data.vertices]
        rest,step,stride,bite,drink=map(pos,[100,0,24,174,224])
        for i in range(2,8):assert rig.data.bones["tail"+str(i)].parent.name=="tail"+str(i-1),file
        end=min(groups["tail7"],key=lambda i:rest[i].x)
        assert abs(step[end].y-stride[end].y)>.027*p["length"],file
        assert max(v.z for v in rest)>.40*p["length"],file
        spines=[v for v in rest if v.x<-.37*p["length"]]
        assert all(max(s*v.y for v in spines)>.07*p["length"] for s in [-1,1]),file
        # Check the actual lateral tip, not just the scapula joint or UI scale.
        if key in ("gigantspinosaurus","bashanosaurus"):
            for sign,side in [(1,"_L"),(-1,"_R")]:
                tip=max((rest[i] for i in groups["scapula"+side]),key=lambda point:sign*point.y)
                x,y=tip.x/p["length"],sign*tip.y/p["length"]
                print(file,side,"normalized shoulder tip",round(x,4),round(y,4))
                if key=="gigantspinosaurus":
                    assert x<-.07 and y>.22,(file,tip)
                else:
                    assert .02<x<.08 and .13<y<.18,(file,tip)
        for frame in [rest,step,stride]:
            assert abs(min(v.z for v in frame))<.007,file
        for limb in limbs:
            def floor(a):return min(a[i].z for i in groups[limb+"Digits"])
            assert abs(floor(step)-floor(stride))>.027*p["length"],file
        tip=max(groups["head"],key=lambda i:rest[i].x)
        assert abs(bite[tip].z-.105)<.022 and abs(drink[tip].z)<.028,(file,bite[tip],drink[tip])
        print(file,"armor, contact, reach OK")
