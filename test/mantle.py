"""Check the *deformed* outline, not just bind extents or wing-tip joints."""
from pathlib import Path
import bpy
import json
import math
import os

folder=Path(os.environ.get("MODEL_STAGE","public"))
wanted=set(json.loads(os.environ.get("BATCH_BIRDS","[]")))
# Count projected flight-feather intervals at several stations on each
# outer hand. A single unbroken paddle can have a valid wingspan.
def slots(mesh):
    import numpy as np
    points=np.empty(len(mesh.vertices)*3,dtype=np.float32)
    mesh.vertices.foreach_get('co',points)
    vertices=points.reshape((-1,3))
    indices=np.empty(len(mesh.loop_triangles)*3,dtype=np.int32)
    mesh.loop_triangles.foreach_get('vertices',indices)
    triangles=vertices[indices].reshape((-1,3,3))
    result=[]
    for sign in (1,-1):
        x=triangles[:,:,0]*sign
        y=triangles[:,:,1]
        tip=x.max()
        lo,hi=x.min(axis=1),x.max(axis=1)
        counts=[]
        for t in (.865,.89,.915,.94):
            plane=t*tip
            hit=(lo<plane)&(hi>plane)
            a,b=x[hit],y[hit]
            c,d=np.roll(a,1,axis=1),np.roll(b,1,axis=1)
            inside=(a<=plane)!=(c<=plane)
            crossings=(b[inside]+(plane-a[inside])*(d[inside]-b[inside])/(c[inside]-a[inside])).reshape((-1,2))
            end=-float('inf')
            count=0
            for start,stop in sorted(map(tuple,np.sort(crossings,axis=1))):
                if start>end+.006*tip:count+=1
                end=max(end,stop)
            counts.append(count)
        result.append(counts)
    return result

# Root centres use the middle of the individual feather swatch. Measure
# them against the skinned torso (left atlas), not the bind-pose body.
from mathutils.bvhtree import BVHTree
def contours(data):
    uv=data.uv_layers.active.data
    roots={loop.vertex_index for loop in data.loops
           if abs(uv[loop.index].uv.x-.75)<1e-5 and abs(uv[loop.index].uv.y-.11)<1e-5}
    skin=[list(poly.vertices) for poly in data.polygons
          if all(uv[j].uv.x<=.50001 for j in poly.loop_indices)]
    return roots,skin

def root_gap(data,roots,skin):
    coords=[v.co for v in data.vertices]
    tree=BVHTree.FromPolygons(coords,skin,all_triangles=True)
    return max(tree.find_nearest(coords[i])[3] for i in roots)

report=[]
for profile in json.loads(Path("src/raptors.json").read_text()).values():
    key=profile["asset"]
    if wanted and key not in wanted:
        continue
    widths=[]
    for lod in ("","-mid","-far"):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=24
        file=key+lod+".glb"
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        mesh=next(o for o in scene.objects if o.type=="MESH")
        rig=next(o for o in scene.objects if o.type=="ARMATURE")
        keys=mesh.data.shape_keys
        # The importer activates only the skeleton track. Babylon plays both.
        tracks=[a for a in bpy.data.actions if any("Mantle" in f.data_path for f in a.fcurves)]
        assert len(tracks)==1 and rig.animation_data.action, file
        keys.animation_data_create().action=tracks[0]
        samples=[]
        roots,skin=contours(mesh.data)
        assert len(roots)=={"":274,"-mid":69,"-far":0}[lod],(file,len(roots))
        maximum=0
        for t in (0,35,53,68,80,96,112,126,145,160):
            scene.frame_set(t)
            if t in (80,96):
                def point(n):
                    return rig.matrix_world @ rig.pose.bones[n].head
                hip=point('hips')
                aft=point('tail_1')-hip
                scale=aft.length
                for side in ('_L','_R'):
                    pad=point('Foot'+side)
                    toe=point('Toes'+side)
                    tip=point('Toes_tip'+side)
                    assert (pad-hip).dot(aft)>2.4*scale**2 and abs(pad.z-hip.z)<1.25*scale,(file,t,side,pad-hip)
                    assert (toe-pad).dot(aft)>.45*scale**2 and tip.z<toe.z,(file,t,side,tip-toe)
            node=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
            if roots:
                gap=root_gap(node.data,roots,skin)
                maximum=max(maximum,gap)
                assert gap < .008*profile["span"], (file,t,"detached",gap)
            width=node.dimensions.x
            blend=keys.key_blocks["Mantle"].value
            assert all(math.isfinite(x) for x in node.dimensions)
            samples.append(width)
            if t in (0,35,145,160):
                assert blend>.98 and width<profile["span"]*.35,(file,t,blend,width)
            if t==96:
                gaps=slots(node.data)
                assert all(max(side)>=2 and sum(n>=2 for n in side)>=2 for side in gaps),(file,"sealed primary fan",gaps)
                print("SLOTS",file,gaps,flush=True)
                assert blend<.02 and .8*profile["span"]<width<1.16*profile["span"],(file,t,blend,width)
        widths.append(samples)
        report.append(dict(file=file,roots=len(roots),maxGap=round(maximum,6),folded=round(samples[0],4),glide=round(samples[5],4),
                           landed=round(samples[8],4),sections=gaps))
    for frame in zip(*widths):
        assert max(frame)-min(frame)<.08*profile["span"],(key,frame)
assert report and (not wanted or len(report)==3*len(wanted))
print("MANTLE",report)
if os.environ.get("MANTLE_REPORT"):
    Path(os.environ["MANTLE_REPORT"]).write_text(json.dumps(report,indent=2)+"\n")
