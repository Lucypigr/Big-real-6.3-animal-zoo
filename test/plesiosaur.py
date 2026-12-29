"""Evaluate the imported glTF joint chain, paired strokes and jaw in each LOD."""
import bpy, os, json
from mathutils import Vector
from pathlib import Path
base=Path(os.getenv("MODEL_STAGE","public"))
shapes=json.loads(Path("tools/plesiosaurs.json").read_text())
registry=json.loads(Path("src/plesiosaurs.json").read_text())["species"]
for key in json.loads(os.getenv("BATCH_PADDLES","[]")) or shapes:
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
        assert len(bones)==25 and rig.animation_data.action,file
        assert abs(bones["dentary"].head_local.x/length-(.45-spec["skull"]*.764))<.001,file
        assigned={mesh.vertex_groups[g.group].name for v in mesh.data.vertices for g in v.groups if g.weight>.55}
        assert set(bones.keys())==assigned,(file,set(bones.keys())-assigned)
        neck=["dentary","head"]+["cervical"+str(i) for i in range(6)]+["thorax"]
        for joint,parent in zip(neck,neck[1:]):
            assert bones[joint].parent.name==parent,(file,joint)
        arms=["pectoral1","pectoral-1","pelvic1","pelvic-1"]
        for arm in arms:
            assert bones[arm+"_tip"].parent.name==arm+"_wrist" and bones[arm+"_wrist"].parent.name==arm
        points=[]
        for f in (1,7,13,19,25,31,37,43,49,157,169):
            scene.frame_set(f)
            pose=rig.pose.bones
            pts={arm:rig.matrix_world@pose[arm+"_tip"].head/length for arm in arms}
            pts["skull"]=rig.matrix_world@pose["head"].head/length
            # Jaw excursion in the local frame of the moving skull.
            lip=Vector((.444*length,0,0))
            pts["jaw"]=pose["head"].matrix.inverted()@pose["dentary"].matrix@bones["dentary"].matrix_local.inverted()@lip/length
            points.append(pts)
        for k in points[0]:
            assert (points[8][k]-points[0][k]).length<.001,file
        for arm in arms:
            levels=[p[arm].z for p in points[:8]]
            assert max(levels)-min(levels)>.102,(file,arm,levels)
        for p in points:
            for pair in ("pectoral","pelvic"):
                assert abs(p[pair+"1"].z-p[pair+"-1"].z)<.001,(file,pair)
        assert max(abs(p["pectoral1"].z-p["pelvic1"].z) for p in points[:8])>.052,file
        assert max((p["skull"]-points[0]["skull"]).length for p in points[:8])>.009,file
        assert (points[9]["jaw"]-points[10]["jaw"]).length>.011,file
        print(file,"cervical chain, bilateral phase, staggered girdles, gape and cycle OK")
