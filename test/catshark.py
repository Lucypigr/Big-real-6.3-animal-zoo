"""Check actual deformed catshark surfaces after Blender round trip."""
import bpy
import json
import os
import sys
from pathlib import Path
sys.path.insert(0,os.path.abspath("tools"))
from catsharks import profiles
folder=Path(os.environ.get("MODEL_STAGE","public"))
selected=set(json.loads(os.environ.get("BATCH_SHARKS","[]")))
for p in profiles().values():
    key=p["asset"]
    if selected and key not in selected:continue
    for suffix in ("","-mid","-far"):
        file=key+suffix+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=24
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        mesh=next(o for o in scene.objects if o.type=="MESH")
        rig=next(o for o in scene.objects if o.type=="ARMATURE")
        assert len(rig.data.bones)==27 and rig.animation_data.action,file
        assert rig.data.bones["tip"].parent.name=="subterminal",file
        assert rig.data.bones["subterminal"].parent.name=="fan",file
        assert rig.data.bones["dentary"].parent.name=="head",file
        groups={g.index:[] for g in mesh.vertex_groups}
        for v in mesh.data.vertices:
            for g in v.groups:
                if g.weight>.56:groups[g.group].append(v.index)
        def patch(name):
            indices=groups[mesh.vertex_groups[name].index]
            assert len(indices)>=3,(file,name)
            return indices
        for side in (-1,1):
            for j in range(5):
                name=f"branchial_{side}_{j}"
                assert all(mesh.data.vertices[i].co.y*side>0 for i in patch(name)),(file,name)
        for n in ("sickle","rear","anal","pectoral1","pectoral-1","pelvic1","pelvic-1"):patch(n)
        tip=patch("tip")
        jaw=patch("dentary")
        assert max(mesh.data.vertices[i].co.z for i in tip)>.04*p["length"],file
        assert max(mesh.data.vertices[i].co.z for i in jaw)<0,file
        positions=[];opening=[];ventilation=[]
        for f in (51,63,75,87,99,151,157,163,169,175):
            scene.frame_set(f)
            posed=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            positions.append(sum(posed.vertices[i].co.y for i in tip)/len(tip)/p["length"])
            opening.append(rig.pose.bones["dentary"].matrix_basis.to_quaternion().angle)
            ventilation.append(rig.pose.bones["branchial_1_4"].matrix_basis.to_quaternion().angle)
        assert abs(positions[0]-positions[4])<.001,(file,positions)
        assert max(positions[:5])-min(positions[:5])>.084,(file,positions)
        assert max(opening[5:])>max(opening[:5])+.115,(file,opening)
        assert max(ventilation)-min(ventilation)>.09,(file,ventilation)
        print(file,"stroke",round(max(positions[:5])-min(positions[:5]),3),"jaw",round(max(opening[5:]),3))
