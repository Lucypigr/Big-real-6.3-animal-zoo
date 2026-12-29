"""Measure tail propulsion on exported joint chains rather than source keyframes."""
import bpy, os, json
from mathutils import Vector
from pathlib import Path
base=Path(os.getenv("MODEL_STAGE","public"))
shapes=json.loads(Path("tools/mosasaurs.json").read_text())
registry=json.loads(Path("src/mosasaurs.json").read_text())["species"]
for key in json.loads(os.getenv("BATCH_SCULLERS","[]")) or shapes:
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
        assert len(bones)==27 and rig.animation_data.action,file
        assert abs(bones["dentary"].head_local.x/length-(.45-spec["skull"]*.816))<.001,file
        assigned={mesh.vertex_groups[g.group].name for v in mesh.data.vertices for g in v.groups if g.weight>.55}
        assert set(bones.keys())==assigned,(file,set(bones.keys())-assigned)
        for chain in [
            ["dentary","head","atlas","neckBase","thorax"],
            ["flukeTip","downturn","fan","caudal","peduncle","caudalMid","caudalRoot","lumbar","waist","thorax"],
            ["keel","fan"]]:
            for joint,parent in zip(chain,chain[1:]):
                assert bones[joint].parent.name==parent,(file,joint)
        arms=["pectoral1","pectoral-1","pelvic1","pelvic-1"]
        for arm in arms:
            assert bones[arm+"_tip"].parent.name==arm+"_wrist" and bones[arm+"_wrist"].parent.name==arm
        assert abs(bones["flukeTip"].head_local.z/length+.58*spec["tip"])<.001,file
        points=[]
        for f in (1,7,13,19,25,31,37,43,49,157,169):
            scene.frame_set(f)
            pose=rig.pose.bones
            pts={name:rig.matrix_world@pose[name].head/length for name in
                 ["caudalRoot","caudal","flukeTip","head"]+[arm+"_tip" for arm in arms]}
            # Infer terminal lobe vertices because imported glTF omits bone tails.
            for name,u,z in [("keel",.961,spec["fluke"]),("flukeTip",1,-spec["tip"])]:
                v=Vector((.45-u,0,z))*length
                pts[name+"End"]=rig.matrix_world@pose[name].matrix@bones[name].matrix_local.inverted()@v/length
            lip=Vector((.444*length,0,0))
            pts["jaw"]=pose["head"].matrix.inverted()@pose["dentary"].matrix@bones["dentary"].matrix_local.inverted()@lip/length
            points.append(pts)
        for k in points[0]:
            assert (points[8][k]-points[0][k]).length<.001,file
        for arm in arms:
            levels=[p[arm+"_tip"].z for p in points[:8]]
            assert max(levels)-min(levels)>.014,(file,arm,levels)
        def swing(k):
            y=[p[k].y for p in points[:8]]
            return max(y)-min(y)
        assert swing("flukeTipEnd")>swing("caudal")>swing("caudalRoot"),file
        assert swing("flukeTipEnd")>.14 and swing("keelEnd")>.085,file
        assert swing("head")<.026,file
        assert all(p["flukeTipEnd"].z<0<p["keelEnd"].z for p in points),file
        assert (points[9]["jaw"]-points[10]["jaw"]).length>.015,file
        print(file,"neck, jaw, limbs, tail wave and return OK")
