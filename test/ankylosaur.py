"""Reimport each LOD, measure armor influence, beak reach and support."""
import bpy,json,os
from pathlib import Path
keys=json.loads(os.getenv("BATCH_CLUB","[]"))
folder=Path(os.getenv("MODEL_STAGE","public"))
for p in json.loads(Path('src/ankylosaurs.json').read_text())['species'].values():
    key=p['asset']
    if keys and key not in keys:continue
    for lod in ("","-mid","-far"):
        file=key+lod+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene;scene.render.fps=30
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        obj=next(o for o in scene.objects if o.type=="MESH")
        rig=obj.parent
        assert len(rig.data.bones)==34 and rig.animation_data.action,file
        groups={}
        for v in obj.data.vertices:
            for g in v.groups:
                if g.weight>.71:groups.setdefault(obj.vertex_groups[g.group].name,[]).append(v.index)
        for tag in ["scapula_L","scapula_R","cervical","handle","club","squamosal_L","squamosal_R","yoke_L","yoke_R","head","mandible","atlas","tail4"]:assert len(groups[tag])>9,file
        limbs=["fore1","fore-1","hind1","hind-1"]
        for limb in limbs:assert len(groups[limb+"Digits"])>21
        def pos(frame):
            scene.frame_set(frame)
            m=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            return [v.co.copy() for v in m.data.vertices]
        rest,step,stride,bite,drink=map(pos,[100,0,24,174,224])
        for i in range(2,5):assert rig.data.bones["tail"+str(i)].parent.name=="tail"+str(i-1),file
        end=min(groups["club"],key=lambda i:rest[i].x)
        assert abs(step[end].y-stride[end].y)>.027*p["length"],file
        assert rig.data.bones["club"].parent.name=="handle" and rig.data.bones["handle"].parent.name=="tail4",file
        assert .3*p["length"]<max(v.z for v in rest)<.386*p["length"],file
        knob=[rest[i] for i in groups["club"]]
        # Idle is a moving pose. Measure both sides in the handle's own frame.
        scene.frame_set(100)
        root=rig.pose.bones["club"].head
        axis=(root-rig.pose.bones["handle"].head).normalized()
        lateral=[axis.x*(v.y-root.y)-axis.y*(v.x-root.x) for v in knob]
        assert all(max(s*y for y in lateral)>.04*p["length"] for s in [-1,1]),(file,min(lateral),max(lateral))
        # The overlapping distal vertebrae form a handle. Test its length under side loads.
        pivot=max(groups["handle"],key=lambda i:rest[i].x)
        assert max(abs((sample[end]-sample[pivot]).length - (rest[end]-rest[pivot]).length) for sample in (step,stride,bite,drink))<.002*p["length"],file
        for frame in [rest,step,stride]:
            assert abs(min(v.z for v in frame))<.007,file
        for limb in limbs:
            def floor(a):return min(a[i].z for i in groups[limb+"Digits"])
            assert abs(floor(step)-floor(stride))>.027*p["length"],file
        tip=max(groups["head"],key=lambda i:rest[i].x)
        assert abs(bite[tip].z-.105)<.022 and abs(drink[tip].z)<.028,(file,bite[tip],drink[tip])
        print(file,"armor, contact, reach OK")
