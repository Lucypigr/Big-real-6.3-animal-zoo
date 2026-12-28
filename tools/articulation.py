"""Blender 4.3.2. Confirm exported clips still animate the intended bones."""
import bpy,json,math,pathlib
report=[]
for species in ['river','sail','koi']:
    baseline=None
    for lod in ['','-mid','-far']:
        filename=species+lod+'.glb'
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=24
        bpy.ops.import_scene.gltf(filepath=str(pathlib.Path('public',filename).resolve()))
        rig=next(o for o in scene.objects if o.type=='ARMATURE')
        bones=rig.pose.bones
        fish=species=='koi'
        jaw='jaw' if fish else 'mandible'
        tail='fan' if fish else 'tail3'
        data=[];sweep=[];gape=[];pectoral=[]
        for clip in range(5):
            frames=[]
            for t in range(0,49,2):
                scene.frame_set(1+50*clip+t)
                pose=[tuple(rig.matrix_world@b.tail) for b in bones]
                frames.append(pose)
                data.extend(pose)
                if clip==1:
                    sweep.append((rig.matrix_world@bones[tail].tail).y)
                    if fish:
                        pectoral.append((rig.matrix_world@bones['pectoral1'].tail).z)
                if clip==3:
                    angle=bones[jaw].matrix_basis.to_quaternion().angle
                    gape.append(math.degrees(min(angle,2*math.pi-angle)))
            assert max(math.dist(a,b) for a,b in zip(frames[0],frames[-1]))<.0001, filename
        assert max(sweep)-min(sweep)>.1
        if fish:assert max(pectoral)-min(pectoral)>.025
        assert max(gape)-min(gape)>5
        if baseline is None:baseline=data
        assert len(data)==len(baseline)
        error=max(math.dist(a,b) for a,b in zip(data,baseline))
        assert error<.0001
        report.append(dict(file=filename,maxJointDiffMm=round(error*1000,4),tailTravelM=round(max(sweep)-min(sweep),4),jawRangeDegrees=round(max(gape)-min(gape),3),finTravelM=round(max(pectoral)-min(pectoral),4) if fish else None))
pathlib.Path('docs/rigs.json').write_text(json.dumps(report,indent=2)+'\n')
