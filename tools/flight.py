"""Build a reusable action library without importing any donor mesh."""
import bpy as b, json, math
from pathlib import Path

b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(Path("generated/flight.glb").resolve()), bone_heuristic='BLENDER')
rig=next(o for o in b.context.scene.objects if o.type=='ARMATURE')
for o in list(b.context.scene.objects):
    if o!=rig:b.data.objects.remove(o,do_unlink=True)
clips={a.name.split('_')[0]:a for a in b.data.actions}
assert set(clips)=={'flap','glide','idle','walk','take-off','land'}
for a in clips.values():a.use_fake_user=True
rig.animation_data_clear()
rig.animation_data_create()
rig.name='Avian'
assert len(rig.data.bones)==55
scene=b.context.scene
def verify():
    out={}
    for name,action in clips.items():
        rig.animation_data.action=action
        samples=[]
        for t in range(int(action.frame_range[1])+1):
            scene.frame_set(t)
            p=rig.pose.bones
            assert all(math.isfinite(v) for bone in p for v in bone.head)
            left,right=[p['wing_tip_'+s].head for s in 'LR']
            samples.append(((left-right).length, left.z-p['hips'].head.z, p['hips'].head.z,min(p['Toes_'+s].head.z for s in 'LR')))
        out[name]={'frames':len(samples),**{k:[round(min(col),4),round(max(col),4)] for k,col in zip(['span','wingHeight','hipHeight','toeHeight'],zip(*samples))}}
    assert out["flap"]["wingHeight"][1]-out["flap"]["wingHeight"][0]>.3
    rig.animation_data.action=None
    return out
def refit(factor):
    # Scale distances to the shoulder uniformly to preserve joint axes and roll.
    # Rotation keys transfer unchanged. No translated wing tracks are allowed.
    for a in clips.values():
        for curve in a.fcurves:
            if 'wing_' in curve.data_path and curve.data_path.endswith('location'):
                assert all(abs(k.co.y)<.001 for k in curve.keyframe_points)
    b.context.view_layer.objects.active=rig
    rig.select_set(True)
    b.ops.object.mode_set(mode='EDIT')
    bones=rig.data.edit_bones
    for side in ('L','R'):
        pivot=bones['wing_1_'+side].head.copy()
        for j in bones:
            if j.name.startswith('wing_') and j.name.endswith('_'+side):
                start,end=j.head.copy(),j.tail.copy()
                j.head=pivot+(start-pivot)*factor
                j.tail=pivot+(end-pivot)*factor
    b.ops.object.mode_set(mode='OBJECT')

if __name__=="__main__":
    reports={}
    original=rig.data
    for factor in (1,.82,1.12):
        rig.data=original.copy()
        refit(factor)
        reports[str(factor)]=verify()
        if factor==1:
            b.ops.wm.save_as_mainfile(filepath=str(Path("generated/flight.blend").resolve()))
    spans=[reports[str(s)]['glide']['span'][1] for s in (.82,1,1.12)]
    assert spans[0]<spans[1]<spans[2]
    Path('docs/flight.json').write_text(json.dumps(reports,indent=2)+'\n')
