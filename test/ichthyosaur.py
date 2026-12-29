"""Read all exported reconstructions, including animated wrist and caudal branches."""
import bpy, os, json
from mathutils import Vector
from pathlib import Path
base=Path(os.getenv("MODEL_STAGE","public"))
for key in json.loads(os.getenv("BATCH_MARINE","[]")) or json.loads(Path("tools/ichthyosaurs.json").read_text()):
    for suffix in ("","-mid","-far"):
        file=key+suffix+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=24
        bpy.ops.import_scene.gltf(filepath=str((base/file).resolve()))
        mesh=next(o for o in scene.objects if o.type=="MESH")
        rig=next(o for o in scene.objects if o.type=="ARMATURE")
        bones=rig.data.bones
        assert len(bones)==19 and rig.animation_data.action,file
        spec=json.loads(Path("tools/ichthyosaurs.json").read_text())[key]
        length=next(p["length"] for p in json.loads(Path("src/ichthyosaurs.json").read_text())["species"].values() if p["asset"]==key)
        # Guard the orbital station and hinge against loop variables overwriting
        # the cranial landmark. The eyes must not migrate to the rostrum tip.
        orbit_x=.45-.209*spec["rostrum"]
        assert abs(bones["dentary"].head_local.x/length-orbit_x)<.001,file
        counts=[0,0]
        uv=mesh.data.uv_layers.active.data
        for loop in mesh.data.loops:
            if abs(uv[loop.index].uv.x-.985)>.0001:continue
            x,y,z=mesh.data.vertices[loop.vertex_index].co/length
            if abs(x-orbit_x)<.018 and abs(z-.019)<.016 and abs(y)>.045:counts[int(y>0)]+=1
        assert min(counts)>5,(file,counts)
        assigned={mesh.vertex_groups[g.group].name for v in mesh.data.vertices for g in v.groups if g.weight>.55}
        assert not any("branchial" in name or "operculum" in name for name in bones.keys()),file
        for bone,parent in [("dentary","head"),("epicaudal","fan"),("hypocaudal","fan")]+[(j+"_tip",j) for j in ("pectoral1","pectoral-1","pelvic1","pelvic-1")]:
            assert bones[bone].parent.name==parent and bone in assigned,(file,bone)
        assert bones["epicaudal"].tail_local.z>0>bones["hypocaudal"].tail_local.z,file
        points=[]
        for f in (1,13,25,37,49,151,157,169):
            scene.frame_set(f)
            # glTF stores joint origins only. Blender infers an arbitrary tail
            # length for terminal bones, so sample the reconstructed lower lip.
            pose=rig.pose.bones
            lip=Vector((.444*length,0,-.002*length))
            points.append({k:rig.matrix_world@pose[k].tail for k in
                           ("epicaudal","hypocaudal","pectoral1_tip","pelvic-1_tip")})
            points[-1]["dentary"]=rig.matrix_world@pose["dentary"].matrix@bones["dentary"].matrix_local.inverted()@lip
        for k in points[0]:
            if k=="dentary":assert (points[6][k]-points[7][k]).length>.012,(file,k)
            else:assert max((p[k]-points[0][k]).length for p in points[:4])>.009,(file,k)
            assert (points[4][k]-points[0][k]).length<.001,file
        print(file,"paddle strokes, flukes and gape OK")
