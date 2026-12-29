"""Shared shoulder and pelvic topology. Ring winding follows the limb axis."""
from mathutils import Vector
from math import pi
from collections import defaultdict

def openings(stations, sides, sail, faces):
    # The trunk spans +X; angle zero is the right flank. Remove skin patches
    # before building the snout so none of their internal faces survive.
    sockets = {}
    cut = set()
    def vid(j,i):
        return j*sides+i%sides
    for side in (-1,1):
        for front in (True,False):
            x = .38 if front else -.51
            width = (.184 if front else .208) * (1 if sail else .88)
            left,right = [min(range(len(stations)),key=lambda j:abs(stations[j]-target))
                          for target in (x-width,x+width)]
            center = 0 if side>0 else sides//2
            lo,hi = (-1.13,.15) if sail else (-.88,.49)
            a,b = sorted(center+round(side*t*sides/(2*pi)) for t in (lo,hi))
            for j in range(left,right):
                for i in range(a,b):
                    cut.add(vid(j,i))
            rim = ([vid(left,i) for i in range(a,b)] +
                   [vid(j,b) for j in range(left,right)] +
                   [vid(right,i) for i in range(b,a,-1)] +
                   [vid(j,a) for j in range(right,left,-1)])
            sockets[side,front] = rim
    faces[:] = [f for f in faces if f[0] not in cut]
    return sockets

def graft(rim, ring, vertices, colors, weights, faces, layers):
    # Use arc length rather than vertex number: samples at the spinal
    # landmarks are not evenly spaced. Minimize twist around the joint.
    edges = [(Vector(vertices[b])-Vector(vertices[a])).length
             for a,b in zip(rim,rim[1:]+rim[:1])]
    total = sum(edges)
    phase = [0.]
    for edge in edges[:-1]:
        phase.append(phase[-1]+edge/total)
    n=len(ring)
    def target(i,shift):
        p = (phase[i]*n+shift)%n
        return ring[int(p)],ring[(int(p)+1)%n],p-int(p)
    def cost(shift):
        error=0.
        for i,v in enumerate(rim):
            a,b,t=target(i,shift)
            error+=(Vector(vertices[v])-Vector(vertices[a]).lerp(Vector(vertices[b]),t)).length_squared
        return error
    shift=min(range(n),key=cost)
    previous=rim
    transition=set(rim+ring)
    first=len(faces)
    for k in range(1,layers+1):
        row=[]
        u=k/(layers+1)
        for i,v in enumerate(rim):
            a,b,t=target(i,shift)
            pos=Vector(vertices[a]).lerp(Vector(vertices[b]),t)
            row.append(len(vertices))
            vertices.append(Vector(vertices[v]).lerp(pos,u))
            colors.append(tuple(x+(y-x)*u for x,y in zip(colors[v],colors[a])))
            w=defaultdict(float)
            for idx,factor in [(v,1-u),(a,u)]:
                for key,value in weights[idx].items():
                    w[key]+=factor*value
            weights.append(dict(w))
        for i in range(len(row)):
            faces.append((previous[i-1],previous[i],row[i],row[i-1]))
        transition.update(row)
        previous=row
    # Zip unequal loop counts without duplicating shared seam vertices.
    i=j=0
    while i<len(rim) or j<n:
        a=previous[i%len(rim)]
        b=ring[(j+shift)%n]
        if i<len(rim) and (j==n or (phase+[1.])[i+1]<=(j+1)/n):
            i+=1
            faces.append((a,previous[i%len(rim)],b))
        else:
            j+=1
            faces.append((a,ring[(j+shift)%n],b))
    # Fair the graft and both boundaries only. Preserve wrist and elbow
    # landmarks, plantar heights and every baked IK target.
    adjacent=defaultdict(set)
    for face in faces:
        for i,v in enumerate(face):
            if v in transition:
                adjacent[v].update((face[i-1],face[(i+1)%len(face)]))
    for iteration in range(layers+3):
        delta={}
        for v,around in adjacent.items():
            mean=sum((Vector(vertices[a]) for a in sorted(around)),Vector())/len(around)
            delta[v]=Vector(vertices[v]).lerp(mean,.52)
        for v,pos in delta.items():
            vertices[v]=pos
    assert all(len(set(f))==len(f) for f in faces[first:])
    return transition

def verify(vertices,faces,seams):
    # An open, doubled or reversed edge at the graft invalidates this batch.
    counts=defaultdict(int)
    for face in faces:
        for a,b in zip(face,face[1:]+face[:1]):
            if a in seams or b in seams:
                assert (Vector(vertices[a])-Vector(vertices[b])).length>1e-6
                counts[a,b]+=1
    assert counts and all(counts[b,a]==v==1 for (a,b),v in list(counts.items()))
    print('Girdle',len(seams),'vertices',len(counts)//2,'paired edges')
