"""Extract CC0 horse clips and estimate stance, body scale and hoof drift in Blender."""
import bpy
from pathlib import Path
import json, math
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
bpy.ops.import_scene.gltf(filepath=str(Path("generated/equid.glb").resolve()), bone_heuristic='BLENDER')
rig, = [ob for ob in scene.objects if ob.type=='ARMATURE']
clips = {a.name.split('_')[0]:a for a in bpy.data.actions}
assert len(rig.data.bones)==56 and len(clips)==9
rig.animation_data_clear()
rig.animation_data_create()
rig.name="Equid"
feet=[f"{end}_leg_leaf_{side}" for end in ("front","back") for side in "lr"]
def track(action):
    rig.animation_data.action=action
    action.use_fake_user=True
    frames=[]
    for frame in range(round(action.frame_range[0]),round(action.frame_range[1])+1):
        scene.frame_set(frame)
        row={b.name:rig.matrix_world @ b.head for b in rig.pose.bones}
        assert all(math.isfinite(x) for p in row.values() for x in p)
        frames.append(row)
    return frames
# In-place clips. Estimate distance per cycle from median rearward velocity of
# low hoof endpoints, not the length of the longest airborne step.
from statistics import median
def limits(xs):
    return [round(min(xs),4),round(max(xs),4)]
def audit(name, frames):
    assert len(frames)>1
    out={"frames":len(frames),
         "mouthZ":limits([row["mouth_tip"].z for row in frames]),
         "hoofZ":limits([row[j].z for row in frames for j in feet]),
         "hipZ":limits([row["hips"].z for row in frames])}
    if name in ("walk","trot","run"):
        samples=[]
        stance={}
        for hoof in feet:
            low=min(row[hoof].z for row in frames)+.035
            stance[hoof]=[i for i,row in enumerate(frames) if row[hoof].z<low]
            for a,b in zip(frames,frames[1:]):
                if max(a[hoof].z,b[hoof].z)<low:
                    samples.append(b[hoof]-a[hoof])
        assert samples, name
        speed=median(v.y for v in samples)
        assert speed>0, name
        drift=[math.hypot(v.x,v.y-speed) for v in samples]
        out.update(stance=stance,pairs=len(samples),cycleMetres=round(speed*(len(frames)-1),4),
                   maxResidualMm=round(1000*max(drift),2),
                   medianResidualMm=round(1000*median(drift),2),
                   seamMm=round(1000*max((frames[0][j]-frames[-1][j]).length for j in feet),2))
    forward=frames[0]["head"]-frames[0]["hips"]
    out["initialYawDeg"]=round(math.degrees(math.atan2(forward.x,-forward.y)),2)
    return out
if __name__=="__main__":
    expected={"walk","trot","run","turn-left","turn-right","idle","sleep","lay-to-idle","eating"}
    assert set(clips)==expected
    report={key:audit(key,track(action)) for key,action in clips.items()}
    assert report["eating"]["mouthZ"][1]<report["idle"]["mouthZ"][0]
    assert report["sleep"]["hipZ"][1]<report["idle"]["hipZ"][0]
    rig.animation_data.action=None
    bpy.ops.wm.save_as_mainfile(filepath=str(Path("generated/equid.blend").resolve()))
    Path("docs/equid-0167.json").write_text(json.dumps({"fps":scene.render.fps,"actions":report},indent=2)+"\n")
