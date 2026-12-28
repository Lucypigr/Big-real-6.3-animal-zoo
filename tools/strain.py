"""Inspect exported blended elbow and knee skin throughout each walk and swim."""
import bpy, json, pathlib, os
report=[]
for species in ['river','sail']:
    for lod in ['', '-mid', '-far']:
        file=species+lod+'.glb'
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        scene.render.fps=24
        bpy.ops.import_scene.gltf(filepath=str(pathlib.Path('public',file).resolve()))
        mesh=next(o for o in scene.objects if o.type=='MESH')
        legs=['fore-1','hind-1','fore1','hind1']
        groups=[{mesh.vertex_groups[g.group].name for g in v.groups if g.weight>.001}
                for v in mesh.data.vertices]
        joints=[{i for i,g in enumerate(groups) if limb in g and limb+'L' in g}
                for limb in legs]
        assert all(joints),file
        mixed=set.union(*joints)
        edges=[]
        for edge in mesh.data.edges:
            a,b=edge.vertices
            if a in mixed or b in mixed:
                length=(mesh.data.vertices[a].co-mesh.data.vertices[b].co).length
                if length>.0001:edges.append((a,b,length))
        assert edges
        for clip in range(1 if species=='sail' else 2):
            low,high=1,1
            worst=[]
            for f in range(1+clip*50,50+clip*50):
                scene.frame_set(f)
                skin=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices
                ratios=[(skin[a].co-skin[b].co).length/length for a,b,length in edges]
                low=min(low,min(ratios))
                high=max(high,max(ratios))
                worst.append((min(ratios),f))
            row=dict(file=file,clip=['walk','swim'][clip],mixed=[len(j) for j in joints],
                     edgeCount=len(edges),frames=len(worst),minRatio=round(low,4),
                     maxRatio=round(high,4),minFrame=min(worst)[1])
            print('STRAIN',row)
            report.append(row)
            # Guard against the folded swim pose and grossly stretched seams.
            assert low>.45 and high<2, row
pathlib.Path(os.getenv('OUT','docs/strain.json')).write_text(json.dumps(report,indent=2)+'\n')
