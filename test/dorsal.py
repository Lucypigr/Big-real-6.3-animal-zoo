"""Measure the deformed web on reimport of each GLB, including the reduced rigs."""
import bpy
import json
import os
from pathlib import Path

folder=Path(os.environ.get("MODEL_STAGE","public"))
wanted=set(json.loads(os.environ.get("BATCH_FISH","[]")))
import sys
sys.path.insert(0,os.path.abspath("tools"))
import percids
import cyprinids
profiles=[*cyprinids.profiles().values(),*percids.profiles().values(),{"asset":"koi","length":.789},*json.loads(Path("src/salmonids.json").read_text()).values()]
for profile in profiles:
    key=profile["asset"]
    if wanted and key not in wanted:
        continue
    levels=[]
    for suffix in ("","-mid","-far"):
        file=key+suffix+".glb"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=24
        bpy.ops.import_scene.gltf(filepath=str((folder/file).resolve()))
        mesh=next(o for o in scene.objects if o.type=="MESH")
        rig=next(o for o in scene.objects if o.type=="ARMATURE")
        assert rig.animation_data.action, file
        # Compare actual opposite opercular margins. A change in world
        # position from swimming by itself cannot increase their distance.
        rims=[]
        for side in (-1,1):
            name="operculum"+str(side)
            assert rig.data.bones[name].parent.name=="head",file
            idx=mesh.vertex_groups[name].index
            weights=[(v.index,g.weight) for v in mesh.data.vertices
                     for g in v.groups if g.group==idx and g.weight>.55]
            assert len(weights)>=3,(file,name,len(weights))
            assert all(mesh.data.vertices[i].co.y*side>0 for i,_ in weights),file
            rims.append([i for i,_ in weights])
        widths=[]
        jaw=[]
        for f in (51,57,63,69,75):
            scene.frame_set(f)
            evaluated=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            centres=[sum((evaluated.vertices[i].co for i in rim),
                        evaluated.vertices[0].co*0)/len(rim) for rim in rims]
            widths.append((centres[0]-centres[1]).length/profile["length"])
            jaw.append(rig.pose.bones["jaw"].matrix_basis.to_quaternion().angle)
        assert widths[2]>widths[1]>widths[0] and widths[2]>widths[3]>widths[4],(file,widths)
        assert .006<widths[2]-widths[0]<.035 and abs(widths[0]-widths[-1])<.001,(file,widths)
        assert jaw[1]>jaw[2]>jaw[3],(file,jaw)
        print("GILL",file,*[round(d,5) for d in widths],flush=True)
        groups={mesh.vertex_groups["dorsal_"+str(i)].index for i in range(7)}
        points=[v.index for v in mesh.data.vertices
                if sum(g.weight for g in v.groups if g.group in groups)>.98]
        assert len(points)>=24,(file,len(points))
        # Skinning can look correct even with free-floating rods over the
        # membrane. Require each fin to reimport as one connected web.
        adjacency=[[] for _ in mesh.data.vertices]
        for edge in mesh.data.edges:
            i,j=edge.vertices
            adjacency[i].append(j)
            adjacency[j].append(i)
        # Salmonid adipose lobe is its own unjointed surface. A high sail
        # overlaps its X range, so a height-only check misses a deleted lobe.
        if "split" not in profile and key!="koi" and "carp" not in profile:
            unit=profile["length"]/.789
            candidates={v.index for v in mesh.data.vertices
                        if -.21*unit<v.co.x<-.16*unit and v.co.z>.024*unit
                        and abs(v.co.y)<.006*unit}
            lobes=[]
            while candidates:
                stack=[candidates.pop()]
                component=set(stack)
                while stack:
                    for i in adjacency[stack.pop()]:
                        if i not in component:
                            component.add(i)
                            candidates.discard(i)
                            stack.append(i)
                if len(component)>=24 and all(-.21*unit<mesh.data.vertices[i].co.x<-.16*unit
                        and mesh.data.vertices[i].co.z>.024*unit for i in component):
                    lobes.append(component)
            assert len(lobes)==1,(file,"missing adipose lobe",len(lobes))
        def check_web(label,indices):
            unseen=set(indices)
            assert unseen,(file,label,"missing web")
            stack=[unseen.pop()]
            while stack:
                for i in adjacency[stack.pop()]:
                    if i in unseen:
                        unseen.remove(i)
                        stack.append(i)
            assert not unseen,(file,label,"detached vertices",len(unseen))
        check_web("dorsal", points)
        if "split" in profile:
            soft={mesh.vertex_groups["soft_"+str(i)].index for i in range(7)}
            web=[v.index for v in mesh.data.vertices
                 if sum(g.weight for g in v.groups if g.group in soft)>.98]
            check_web("soft",web)
            assert len(web)>=24 and set(web).isdisjoint(points),file
            assert max(mesh.data.vertices[i].co.x for i in web)<0,file
            for group in soft:
                assert any(w.group==group and w.weight>.1 for i in web
                           for w in mesh.data.vertices[i].groups),file
            for side in (-1,1):
                assert rig.data.bones["pelvic"+str(side)].parent.name=="thorax",file
            angles=[]
            for frame in (51,63,75,87,99):
                scene.frame_set(frame)
                angles.append(rig.pose.bones["soft_3"].matrix_basis.to_quaternion().angle)
            assert max(angles)-min(angles)>.04 and abs(angles[-1]-angles[0])<.001,file
        for label in ("pectoral1","pectoral-1","pelvic1","pelvic-1"):
            idx=mesh.vertex_groups[label].index
            check_web(label,[v.index for v in mesh.data.vertices
                       if any(g.group==idx and g.weight>.98 for g in v.groups)])
        for group in groups:
            assert any(w.group==group and w.weight>.1 for i in points
                       for w in mesh.data.vertices[i].groups), (file,group)
        # In the exported animation the swimming and feeding clips span
        # 51..99 and 151..199. Compare a full stroke and the same phase
        # of a stationary feeding bout, not a change of camera or scale.
        heights=[]
        for offset in (51,151):
            stroke=[]
            for step in (0,12,24,36,48):
                scene.frame_set(offset+step)
                data=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
                stroke.append(max(data.vertices[i].co.z for i in points)/profile["length"])
            assert abs(stroke[-1]-stroke[0])<.001,(file,stroke)
            heights.append(stroke)
        delta=sum(b-a for a,b in zip(*heights))/5
        assert delta>.005,(file,heights)
        assert max(heights[0])-min(heights[0])>.002,(file,heights)
        levels.append(heights)
        print("DORSAL",file,len(points),round(delta,4),flush=True)
    for lod in levels[1:]:
        assert max(abs(a-b) for near,other in zip(levels[0],lod)
                   for a,b in zip(near,other))<.012,(key,levels)
