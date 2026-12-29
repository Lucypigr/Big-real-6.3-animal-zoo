"""Import baked GLBs and measure foot joints in metres at authored frames."""
import bpy
import os
import json
from math import dist
from pathlib import Path

folder=Path(os.environ.get('RIG_DIR','public'))
report=[]
for bird in json.loads(Path('src/raptors.json').read_text()).values():
    for lod in ('','-mid','-far'):
        name=bird['asset']+lod+'.glb'
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=24
        bpy.ops.import_scene.gltf(filepath=str((folder/name).resolve()))
        rig=next(o for o in scene.objects if o.type=='ARMATURE')
        def sample(bone,t):
            scene.frame_set(t)
            return tuple(rig.matrix_world @ rig.pose.bones[bone].head)
        def spread(pts):
            return max(dist(a,b) for a in pts for b in pts)
        rest=step=0
        clearance=[]
        for side,start in [('L',30),('R',35)]:
            key='Foot_'+side
            rest=max(rest,spread([sample(key,t) for t in range(29)]))
            pts=[]
            for j in range(6):
                x,y,z=sample(key,start+j)
                pts.append((x+bird['stride']*j/10,y,z))
            step=max(step,spread(pts))
            clearance.append(max(sample(key,t)[2] for t in range(30,41))-pts[0][2])
        shift=spread([sample('hips',t) for t in range(29)])
        row=dict(file=name,stanceMm=round(step*1000,3),idleMm=round(rest*1000,3),
                 hipTravelMm=round(shift*1000,3),swingMm=round(min(clearance)*1000,3))
        report.append(row)
        print('GAIT',row,flush=True)
        if not os.getenv('RIG_DIR'):
            assert step<.001 and rest<.001 and shift>.01 and min(clearance)>.025, row
if os.getenv('REPORT'):
    Path(os.environ['REPORT']).write_text(json.dumps(report,indent=2)+'\n')
