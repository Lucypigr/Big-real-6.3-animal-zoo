"""Reimport the delivered felid meshes. Verify the paws, jaw and gait at all LODs."""
import bpy, os, json
from pathlib import Path
from mathutils import Vector
folder=Path(os.getenv("MODEL_STAGE","public"))
profiles=json.loads(Path("tools/felids.json").read_text())
for key in json.loads(os.environ.get("BATCH_FELIDS",json.dumps(list(profiles)))):
    bounds=[]
    for lod in ["","-mid","-far"]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=30
        bpy.ops.import_scene.gltf(filepath=str((folder/(key+lod+'.glb')).resolve()),bone_heuristic='BLENDER')
        rig,=[o for o in scene.objects if o.type=="ARMATURE"]
        skin,=[o for o in scene.objects if o.type=="MESH" and o.vertex_groups]
        assert len(rig.data.bones)==59
        names=[g.name for g in skin.vertex_groups]
        anchors={names[g.group] for v in skin.data.vertices for g in v.groups if g.weight>.15}
        for name in ['nose','head','mouth','spine_4','mystacial_l','mystacial_r',*(f'tail_{i}' for i in range(1,9)),*(f'{leg}_leg_foot_{s}' for s in 'lr' for leg in ['front','back'])]:
            assert name in anchors,(key,lod,name)
        bounds.append(tuple(max(v.co[i] for v in skin.data.vertices)-min(v.co[i] for v in skin.data.vertices) for i in range(3)))
        def joint(j):return rig.matrix_world @ rig.pose.bones[j].head
        tracks=[]
        for f in range(1,50,4):
            scene.frame_set(f)
            tracks.append([joint(f'{leg}_leg_tip_{side}') for leg in ['front','back'] for side in 'lr'])
        for foot in zip(*tracks):
            assert min(v.z for v in foot)<.065 and max(v.z for v in foot)>.09,(key,lod,'stance')
            assert (foot[0]-foot[-1]).length<.03,(key,lod,'seam')
        # Extended and gathered suspensions, staggered support, and
        # constant world-space paws during the load-bearing part of stance.
        stride=next(v["gallop"] for v in json.loads(Path("src/felids.json").read_text())["species"].values() if v["asset"]==key)
        race=[]
        for k in range(49):
            scene.frame_set(251+k)
            race.append([joint(f"{leg}_leg_tip_{side}") for leg in ["front","back"] for side in "lr"])
        assert min(v.z for i in (0,24) for v in race[i])>.035,(key,lod,"flight")
        for track,centre in zip(zip(*race),[15,9,33,39]):
            assert (track[0]-track[-1]).length<.003,(key,lod,"gallop seam")
            assert min(p.z for p in track)>0 and max(p.z for p in track)>.22,(key,lod,"clearance")
            plants=[track[k] for k in range(centre-3,centre+4)]
            assert all(.009<v.z<.035 for v in plants),(key,lod,"support",plants)
            lock=[v.x+i*stride/48 for i,v in enumerate(plants)]
            assert max(lock)-min(lock)<.016,(key,lod,"sliding",lock)
        for i in range(2,9):
            assert rig.data.bones["tail_"+str(i)].parent.name=="tail_"+str(i-1)
        trace=[]
        for f in (1,13,25,37,49):
            scene.frame_set(f)
            trace.append(joint("tail_8"))
        assert min(p.z for p in trace)>.045,(key,lod,trace)
        assert (trace[0]-trace[-1]).length<.03 and max((trace[0]-p).length for p in trace)>.07,(key,lod,trace)
        levels=[]
        for f in (125,175,225):
            scene.frame_set(f)
            mouth=rig.pose.bones['mouth']
            p=Vector((0,-1.18-.293*profiles[key]['muzzle'],1.155))
            levels.append((rig.matrix_world @ mouth.matrix @ mouth.bone.matrix_local.inverted() @ p).z)
        print('FELID',key,lod,'mouth',levels,'bounds',bounds[-1],flush=True)
        assert levels[0]>.85 and .18<levels[1]<.39 and -.015<levels[2]<.16,levels
    assert max(max(a)-min(a) for a in zip(*bounds))<.16,bounds
