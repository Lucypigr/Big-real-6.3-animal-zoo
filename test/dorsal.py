"""Measure the deformed web on reimport of each GLB, including the reduced rigs."""
import bpy
import json
import os
from pathlib import Path

folder=Path(os.environ.get("MODEL_STAGE","public"))
wanted=set(json.loads(os.environ.get("BATCH_FISH","[]")))
profiles=[{"asset":"koi","length":.789},*json.loads(Path("src/salmonids.json").read_text()).values()]
for profile in profiles:
    key=profile["asset"]
    if wanted and key not in wanted:
        continue
    levels=[]
    for suffix in ("","-mid","-far"):
        file=key+suffix+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=24
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        mesh=next(o for o in scene.objects if o.type=="MESH")
        rig=next(o for o in scene.objects if o.type=="ARMATURE")
        assert rig.animation_data.action, file
        groups={mesh.vertex_groups["dorsal_"+str(i)].index for i in range(7)}
        points=[v.index for v in mesh.data.vertices
                if sum(g.weight for g in v.groups if g.group in groups)>.98]
        assert len(points)>=24,(file,len(points))
        for group in groups:
            assert any(w.group==group and w.weight>.1 for i in points
                       for w in mesh.data.vertices[i].groups), (file,group)
        # In the exported animation the swimming and feeding clips span
        # 51..99 and 151..199. Compare a full stroke and the same phase
        # of a stationary feeding bout, not a change of camera or scale.
        heights=[]
        for offset in (51,151):
            stroke=[]
            for step in (0,12,24,36,48):
                scene.frame_set(offset+step)
                data=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
                stroke.append(max(data.vertices[i].co.z for i in points)/profile["length"])
            assert abs(stroke[-1]-stroke[0])<.001,(file,stroke)
            heights.append(stroke)
        delta=sum(b-a for a,b in zip(*heights))/5
        assert delta>.005,(file,heights)
        assert max(heights[0])-min(heights[0])>.002,(file,heights)
        levels.append(heights)
        print("DORSAL",file,len(points),round(delta,4),flush=True)
    for lod in levels[1:]:
        assert max(abs(a-b) for near,other in zip(levels[0],lod)
                   for a,b in zip(near,other))<.012,(key,levels)
