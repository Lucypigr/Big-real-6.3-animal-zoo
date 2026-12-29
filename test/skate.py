"""Check actual deformed skate surfaces after Blender round trip."""
import bpy
import json
import os
import sys
from pathlib import Path
sys.path.insert(0,os.path.abspath("tools"))
from skates import profiles
folder=Path(os.environ.get("MODEL_STAGE","public"))
selected=set(json.loads(os.environ.get("BATCH_SKATES","[]")))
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
        assert len(rig.data.bones)==43 and rig.animation_data.action,file
        assert rig.data.bones["tip"].parent.name=="fan",file
        assert rig.data.bones["dentary"].parent.name=="head",file
        groups={g.index:[] for g in mesh.vertex_groups}
        for v in mesh.data.vertices:
            for g in v.groups:
                if g.weight>.36:groups[g.group].append(v.index)
        def patch(name):
            indices=groups[mesh.vertex_groups[name].index]
            assert len(indices)>=3,(file,name)
            return indices
        def heights(name):
            return [mesh.data.vertices[i].co.z for i in patch(name)]
        for s in (-1,1):
            for j in range(7):
                name=f"pectoral{s}" if j==3 else f"radial{s}_{j}"
                assert rig.data.bones[name+"_tip"].parent.name==name
            assert min(heights(f"spiracle{s}"))>0,file
            assert max(heights(f"gills{s}"))<0,file
            for part in ["pelvic","pectoral"]:
                assert all(mesh.data.vertices[i].co.y*s>0 for i in patch(f"{part}{s}")),(file,part)
        assert max(heights("dentary"))<0,file
        fins=[patch(k) for k in ("pectoral1_tip","pectoral-1_tip","radial1_4_tip")]
        traces=[];jaw=[];spiracle=[]
        for f in (51,63,75,87,99,151,157,163,169,175):
            scene.frame_set(f)
            posed=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            traces.append([sum(posed.vertices[i].co.z for i in part)/len(part)/p["length"] for part in fins])
            jaw.append(rig.pose.bones["dentary"].matrix_basis.to_quaternion().angle)
            spiracle.append(rig.pose.bones["spiracle1"].matrix_basis.to_quaternion().angle)
        a,b,c=zip(*traces[:5])
        print(file,"wing",round(max(a)-min(a),4),"L-R",max(abs(l-r) for l,r in zip(a,b)),flush=True)
        assert abs(a[0]-a[4])<.001 and max(a)-min(a)>.084,(file,a)
        assert max(abs(l-r) for l,r in zip(a,b))<.012,(file,a,b)
        assert max(abs(l-r) for l,r in zip(a,c))>.019,(file,a,c)
        assert max(jaw[5:])>max(jaw[:5])+.17,(file,jaw)
        assert max(spiracle)-min(spiracle)>.12,(file,spiracle)
