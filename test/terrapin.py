"""Import actual candidates and verify walking, paddling, feeding and shell rigidity."""
import bpy,json,os
from pathlib import Path
keys=json.loads(os.getenv("BATCH_SHELL","[]"))
folder=Path(os.getenv("MODEL_STAGE","public"))
for p in json.loads(Path('src/terrapins.json').read_text())['species'].values():
    key=p['asset']
    if keys and key not in keys:continue
    for lod in ("","-mid","-far"):
        file=key+lod+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene;scene.render.fps=30
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        obj=next(o for o in scene.objects if o.type=="MESH")
        rig=obj.parent
        assert len(rig.data.bones)==29 and rig.animation_data.action,file
        groups={}
        for v in obj.data.vertices:
            for g in v.groups:
                if g.weight>.84:groups.setdefault(obj.vertex_groups[g.group].name,[]).append(v.index)
        assert len(groups["body"])>450
        for limb in ["fore1","fore-1","hind1","hind-1"]:
            for joint in ["Foot","Outer","Inner"]:assert len(groups[limb+joint])>5
        def pos(frame):
            scene.frame_set(frame)
            m=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            return [v.co.copy()/p["length"] for v in m.data.vertices]
        rest,step,swim,bite=map(pos,[100,12,62,174])
        for i in groups["body"][::71]:
            if rest[i].z>.18:assert (rest[i]-swim[i]).length<.002,(file,i)
        for frame in [rest,step]:
            assert abs(min(v.z for v in frame))<.009,file
        for limb in ["fore1","fore-1","hind1","hind-1"]:
            idx=groups[limb+"Foot"]
            assert max(swim[i].z-rest[i].z for i in idx)>.035,file
        assert max(rest[i].z-bite[i].z for i in groups["head"])>.105,file
        print(file,"web, shell, contact, neck OK")
