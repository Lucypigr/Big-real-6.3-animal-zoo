"""Blender mesh prepass. Short-range, distance-weighted ambient occlusion.

Apply only once to fresh linear vertex colours. No texture or per-frame
cost. Keep the radius shorter than an arm to avoid baking a particular pose.
"""
from math import sin, cos, sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def bake(mesh, color, reach, strength):
    tree = BVHTree.FromPolygons([v.co for v in mesh.vertices],
                                [list(p.vertices) for p in mesh.polygons])
    directions = []
    for i in range(32):
        # Cosine-weighted Fibonacci disc on the local tangent plane.
        r = sqrt((i + 0.5) / 32)
        directions.append((r*cos(i*2.39996323), r*sin(i*2.39996323), sqrt(1-r*r)))
    values = []
    bias = reach * 0.008
    for v in mesh.vertices:
        n = v.normal
        if n.length_squared < 0.5:
            values.append(0.)
            continue
        start = v.co + n*bias
        t = n.orthogonal().normalized()
        b = n.cross(t)
        hits = 0.
        for u,w,h in directions:
            distance = tree.ray_cast(start,t*u+b*w+n*h,reach)[3]
            if distance is not None:
                hits += (1-distance/reach)**2
        values.append(hits / len(directions))
    # Filter sampling noise across mesh edges without crossing disconnected
    # layers (iris vs eyelid, vane vs upper wing, fang vs mandible).
    sums = [0.] * len(values)
    counts = [0] * len(values)
    for edge in mesh.edges:
        a,b = edge.vertices
        sums[a] += values[b]
        sums[b] += values[a]
        counts[a] += 1
        counts[b] += 1
    for i, raw in enumerate(values):
        ao = 0.62*raw + 0.38*sums[i]/max(1,counts[i])
        factor = max(0.32, 1.0-strength*ao)
        r,g,b,a = color.data[i].color
        color.data[i].color = r*factor,g*factor,b*factor,a
    print('Cavity',mesh.name,len(values),round(sum(values)/len(values),5),round(max(values),5))
