"""Reimport each LOD, measure crest influence, beak reach and support."""
import bpy,json,os
from pathlib import Path
keys=json.loads(os.getenv("BATCH_BILL","[]"))
folder=Path(os.getenv("MODEL_STAGE","public"))
for p in json.loads(Path('src/hadrosaurs.json').read_text())['species'].values():
    key=p['asset']
    if keys and key not in keys:continue
    for lod in ("","-mid","-far"):
        file=key+lod+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene;scene.render.fps=30
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        obj=next(o for o in scene.objects if o.type=="MESH")
        rig=obj.parent
        assert len(rig.data.bones)==38 and rig.animation_data.action,file
        groups={}
        for v in obj.data.vertices:
            for g in v.groups:
                if g.weight>.71:groups.setdefault(obj.vertex_groups[g.group].name,[]).append(v.index)
        for tag in ["scapula_L","scapula_R","cervical","fore1Fifth","fore-1Fifth","hind1Hock","hind-1Hock","crest","tail9","head","mandible","atlas","tail4"]:assert len(groups[tag])>9,file
        limbs=["fore1","fore-1","hind1","hind-1"]
        for limb in limbs:assert len(groups[limb+"Digits"])>21
        def pos(frame):
            scene.frame_set(frame)
            m=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            return [v.co.copy() for v in m.data.vertices]
        rest,step,stride,bite,drink=map(pos,[100,0,24,174,224])
        for i in range(2,10):assert rig.data.bones["tail"+str(i)].parent.name=="tail"+str(i-1),file
        end=min(groups["tail9"],key=lambda i:rest[i].x)
        assert abs(step[end].y-stride[end].y)>.027*p["length"],file
        assert rig.data.bones["crest"].parent.name=="head",file
        assert rig.data.bones["hind1Foot"].parent.name=="hind1Hock",file
        assert rig.data.bones["fore1Fifth"].parent.name=="fore1Foot",file
        alert=pos(124)
        assert min(alert[i].z for i in groups["fore1Digits"])>.04*p["length"],file
        assert abs(min(alert[i].z for i in groups["hind1Digits"]))<.007,file
        for frame in [rest,step,stride]:
            assert abs(min(v.z for v in frame))<.007,file
        for limb in limbs:
            def floor(a):return min(a[i].z for i in groups[limb+"Digits"])
            assert abs(floor(step)-floor(stride))>.027*p["length"],file
        tip=max(groups["head"],key=lambda i:obj.data.vertices[i].co.x)
        assert abs(bite[tip].z-.105)<.022 and abs(drink[tip].z)<.028,(file,bite[tip],drink[tip])
        print(file,"crest, contact, reach OK")
