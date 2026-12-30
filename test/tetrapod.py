"""Check exported soles, jaw opening and per-LOD shape on the actual skinned mesh."""
import bpy
import json
import os
import numpy as np
from pathlib import Path

folder=Path(os.environ.get("MODEL_STAGE","public"))
wanted=json.loads(os.environ.get("BATCH_QUADS",'["river","sail"]'))
def attached(mesh,names):
    # glTF splits points along UV seams. Weld identical positions in the
    # test only and follow actual edges from one shin to the other three.
    ids={}
    points=[]
    legs={name:[] for name in names.values() if name.endswith("L")}
    assert len(legs)==4
    for v in mesh.vertices:
        key=tuple(round(c,5) for c in v.co)
        node=ids.setdefault(key,len(ids))
        points.append(node)
        for g in v.groups:
            if names[g.group] in legs and g.weight>.65:
                legs[names[g.group]].append(node)
    graph=[set() for _ in ids]
    for e in mesh.edges:
        a,b=(points[i] for i in e.vertices)
        graph[a].add(b)
        graph[b].add(a)
    assert all(legs.values())
    seen={next(iter(legs.values()))[0]}
    stack=list(seen)
    while stack:
        fresh=graph[stack.pop()]-seen
        seen.update(fresh)
        stack.extend(fresh)
    assert all(set(group)<=seen for group in legs.values()),"detached limb"
    return len(seen)

fossils={p["asset"]:p for p in json.load(open("src/permian.json"))["species"].values()}
def check_hide(data,asset):
    # Sample the arch between the eyes and nares. A single position
    # must never sample different regions on adjacent muzzle facets.
    uv=data.uv_layers.active.data
    arch={}
    polished=set()
    for loop in data.loops:
        x,y,z=data.vertices[loop.vertex_index].co
        u,v=uv[loop.index].uv
        if asset in fossils:
            p=fossils[asset]
            x=1.64-(1.64-x)/p["jaw"]
            z=.34+(z-.34)/p["height"]
        if 1.17<x<1.40 and z>(.525 if asset=="sail" or asset in fossils else .375):
            key=tuple(round(c,6) for c in (x,y,z))
            arch.setdefault(key,set()).add((round(u,5),round(v,5)))
        if x>.88 and abs(u-.513)<.008 and abs(v-.50)<.008:
            polished.add(loop.vertex_index)
    splits=sum(len(values)-1 for values in arch.values())
    assert len(arch)>15 and not splits,(asset,"muzzle UV splits",len(arch),splits)
    assert len(polished)>200,(asset,"missing smooth oral and orbital UVs",len(polished))
    return dict(archPoints=len(arch),archSplits=splits,smoothPoints=len(polished))

croc={v["asset"]:v["stride"] for v in json.load(open("src/crocodilians.json")).values()}
report=[]

for asset in wanted:
    outlines=[]
    stride=fossils[asset]["stride"] if asset in fossils else {"river":.5,"sail":.58,**croc}[asset]
    for lod in ("","-mid","-far"):
        file=asset+lod+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=24
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        obj=next(o for o in scene.objects if o.type=="MESH")
        names={g.index:g.name for g in obj.vertex_groups}
        pads={n:[] for n in names.values() if n.endswith('Foot')}
        assert len(pads)==4
        for v in obj.data.vertices:
            for g in v.groups:
                key=names[g.group]
                if g.weight>.99 and key in pads and v.co.z<.002:
                    pads[key].append(v.index)
        assert min(map(len,pads.values()))>4,(file,pads.keys())
        connected=attached(obj.data,names)
        def coords(t):
            scene.frame_set(t)
            mesh=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            pts=np.empty(len(mesh.data.vertices)*3,dtype=np.float32)
            mesh.data.vertices.foreach_get('co',pts)
            assert np.isfinite(pts).all()
            return pts.reshape(-1,3)
        stance={key:[] for key in pads}
        height={key:[] for key in pads}
        for t in range(0,49,2):
            pts=coords(t)
            for key,ids in pads.items():
                foot=pts[ids]
                y=foot[:,2].min()
                height[key].append(float(y))
                phase=(t-12+(24 if key.startswith("fore")==("-" in key) else 0))%48
                if phase<=24:
                    stance[key].append(foot.mean(axis=0)+[stride*phase/48,0,0])
        slide=max(np.linalg.norm(np.ptp(v,axis=0)) for v in stance.values())
        ground=min(min(v) for v in height.values())
        clearance=min(max(v) for v in height.values())
        if asset in fossils:
            # A world-space slice cuts different jaw rings during the head dip.
            # Follow the same coincident lip vertices through both poses.
            ratio=fossils[asset]["jaw"]
            ring=1.64-.065*ratio
            lip={}
            for v in obj.data.vertices:
                if abs(v.co.x-ring)>.00001 or v.co.y<=0:continue
                for g in v.groups:
                    if g.weight>.99 and names[g.group] in ("mandible","head"):
                        lip.setdefault(tuple(round(q,5) for q in v.co),{})[names[g.group]]=v.index
            pair=next((pair for pair in lip.values() if len(pair)==2),None)
            assert pair,(file,"upper and lower lip landmarks missing")
        def gape(t):
            pts=coords(t)
            if asset in fossils:
                return np.linalg.norm(pts[pair["mandible"]]-pts[pair["head"]])/ratio
            return np.ptp(pts[pts[:,0]>1.54,2])
        opened=gape(162)-gape(150)
        silhouette=[]
        for t in [0,12,24,36,50,62,86,100,150,162,180,220,248]:
            pts=coords(t)
            silhouette.append(np.r_[pts.min(axis=0),pts.max(axis=0)])
        outlines.append(silhouette)
        row=dict(file=file,trunkComponentPoints=connected,slideMm=round(float(slide)*1000,2),lowMm=round(ground*1000,2),
                 liftMm=round(clearance*1000,2),gapeMm=round(float(opened)*1000,2))
        print('TETRAPOD',row,flush=True)
        assert slide<.02 and -.002<ground<.003 and .06<clearance<.15,row
        assert .08<opened<.16,row
        if lod!='-far': row.update(check_hide(obj.data,asset))
        report.append(row)
    delta=np.ptp(np.array(outlines),axis=0).max()
    print('LOD',asset,delta)
    assert delta<.015,(asset,delta)
    for row in report[-3:]:
        row['familyMaxBoundsDeltaMm']=round(float(delta)*1000,2)
if os.getenv("REPORT"):
    Path(os.environ['REPORT']).write_text(json.dumps(report,indent=2)+'\n')
