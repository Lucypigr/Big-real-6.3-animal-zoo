"""GLB reimport probe for vertical fluking, paired lobe symmetry and head stability."""
import bpy, os, json
from mathutils import Vector
from pathlib import Path
base=Path(os.getenv("MODEL_STAGE","public"))
shapes=json.loads(Path("tools/cetaceans.json").read_text())
registry=json.loads(Path("src/cetaceans.json").read_text())["species"]
for key in json.loads(os.getenv("BATCH_PODS","[]")) or shapes:
    spec=shapes[key]
    length=next(p["length"] for p in registry.values() if p["asset"]==key)
    for suffix in ("","-mid","-far"):
        file=key+suffix+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=24
        bpy.ops.import_scene.gltf(filepath=str((base/file).resolve()))
        mesh=next(o for o in scene.objects if o.type=="MESH")
        rig=next(o for o in scene.objects if o.type=="ARMATURE")
        bones=rig.data.bones
        assert len(bones)==21 and rig.animation_data.action,file
        assert abs(bones["spiracle"].head_local.x/length-(.442-spec["blow"]))<.001,file
        assigned={mesh.vertex_groups[g.group].name for v in mesh.data.vertices for g in v.groups if g.weight>.55}
        assert set(bones.keys())==assigned,(file,set(bones.keys())-assigned)
        for chain in [
            ["dentary","head","thorax"],["spiracle","head"],["sail","waist"],
            ["fan","caudal","peduncle","caudalRoot","lumbar","waist","thorax"],
            *[[n+"_tip",n+"_wrist",n,"thorax"] for n in ("pectoral1","pectoral-1")],
            *[[n+"_tip",n,"fan"] for n in ("fluke1","fluke-1")]]:
            for joint,parent in zip(chain,chain[1:]):
                assert bones[joint].parent.name==parent,(file,joint)
        assert not any("pelvic" in k for k in assigned),file
        points=[]
        for f in (1,7,13,19,25,31,37,43,49,157,169):
            scene.frame_set(f)
            pose=rig.pose.bones
            pts={name:rig.matrix_world@pose[name].head/length for name in
                 ["caudalRoot","caudal","spiracle","pectoral1_tip","pectoral-1_tip","fan"]}
            for side in (-1,1):
                name="fluke"+str(side)+"_tip"
                v=Vector((-.55,side*spec["fluke"],-.02))*length
                pts[name]=rig.matrix_world@pose[name].matrix@bones[name].matrix_local.inverted()@v/length
            lip=Vector((.444*length,0,0))
            pts["jaw"]=pose["head"].matrix.inverted()@pose["dentary"].matrix@bones["dentary"].matrix_local.inverted()@lip/length
            points.append(pts)
        for k in points[0]:
            assert (points[8][k]-points[0][k]).length<.001,file
        def swing(k):
            z=[p[k].z for p in points[:8]]
            return max(z)-min(z)
        assert swing("fan")>swing("caudal")>swing("caudalRoot"),file
        assert swing("fluke1_tip")>.11 and swing("spiracle")<.016,file
        assert min(swing("pectoral1_tip"),swing("pectoral-1_tip"))>.014,file
        for p in points:
            assert abs(p["fluke1_tip"].z-p["fluke-1_tip"].z)<.001,file
            assert p["fluke1_tip"].y-p["fluke-1_tip"].y>.274,file
        assert (points[9]["jaw"]-points[10]["jaw"]).length>.012,file
        print(file,"paired lobes, blowhole and jaw OK",round(swing("fluke1_tip"),4))
