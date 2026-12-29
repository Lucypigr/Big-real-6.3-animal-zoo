"""Skate master, unit length along +X. Export in real metres with five gait windows."""
import bpy as b
import math, os, sys
from math import sin, cos, pi, exp, sqrt
from mathutils import Vector, Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from skates import profiles
from cavity import bake

b.ops.wm.read_factory_settings(use_empty=True)
p=profiles()[os.environ["FISH"]]
asset=p["asset"]
length=p["length"]
lod=os.environ["LOD"]
near,far=lod=="near",lod=="far"
def detail(a,m,f): return a if near else f if far else m
def clamp(x): return min(1,max(0,x))
def smooth(x):
    t=clamp(x)
    return t*t*(3-2*t)
def metric(point): return tuple(v*length for v in point)
def tint(c,k): return tuple(clamp(v*k) for v in c)
def x(u): return .45-u
V,F,C,UV,W=[],[],[],[],[]
neutral=(.985,.5)
if far:
    swatch=b.data.images.load(os.path.abspath("generated/"+asset+"-mid-color.png"))
    pixels=list(swatch.pixels)
def point(point,color,weights,uv=neutral):
    if far and uv!=neutral:
        offset=(min(127,int(uv[1]*128))*256+int(uv[0]*256))*4
        color=tuple(k*v for k,v in zip(color,pixels[offset:offset+3]))
    V.append(metric(point));C.append((*color,1));UV.append(uv);W.append(weights)
def strip(start,n,rows,flip=False):
    for j in range(rows-1):
        for i in range(n-1):
            k=start+j*n+i
            f=(k,k+1,k+1+n,k+n)
            F.append(f[::-1] if flip else f)
def atlas(u,v): return (.003+.95*clamp(u),clamp(v))
# Flat rhombic disc. A Gaussian central keel blends into the two thin
# pectoral fields. Keep the skull and the mobile leading edge independent.
apex,span,eye,end=p["apex"],p["span"],p["eye"],p["disc"]
lip=eye+.011
def width(u):
    if u<apex:
        t=u/apex
        return .001+(span-.001)*(t-.155*sin(pi*t)*(.52+p["rostrum"]*7)+.016*sin(4*pi*t))
    if u<end:
        t=(u-apex)/(end-apex)
        return .024+(span-.024)*(1-t+(.121 if asset=="undulata" else .072)*sin(pi*t))
    return .001+.023*((1-u)/(1-end))**1.65
def surface(u,y,sign=1):
    r=width(u)
    f=sqrt(max(0,1-(y/r)**2))
    mantle=smooth((u-.004)/.108)*smooth((end+.072-u)/.235)
    keel=exp(-(y/.066)**2)
    h=.0017+.004*f+.007*exp(-((u-.25)/.145)**2)
    height=(h+mantle*keel*(.038 if sign>0 else .019))*smooth((end+.068-u)/.125)
    height+=(.00049+.011*((1-u)/(1-end))**1.24)*smooth((u-end+.053)/.078)
    return (.011*mantle+.004*sin(15*u))*smooth(abs(y)/.225)+sign*p['depth']*f*height
links=[("thorax",.361,.161),("waist",.361,.458),("lumbar",.458,.562),("peduncle",.562,.691),("caudal",.691,.794),("fan",.794,.9),("tip",.9,1)]
def axial(u):
    prior="head"
    for name,a,c in links:
        pivot=min(a,c)
        if u<pivot+.038:
            f=smooth((u-pivot+.038)/.076)
            return {prior:1-f,name:f}
        prior=name
    return {"tip":1}
def rod(s,i):
    return f"pectoral{s}" if i==3 else f"radial{s}_{i}"
def weights(u,y,sign):
    a=abs(y)
    if a<.049 or u>end:
        base=axial(u)
        if sign<0 and a<.035 and abs(u-lip)<.026:
            f=smooth((.026-abs(u-lip))/.015)*smooth((.035-a)/.009)
            return {**{k:v*(1-f) for k,v in base.items()},"dentary":f}
        return base
    s=1 if y>0 else -1
    t=clamp((u-.046)/(end-.088))*6
    i=min(int(t),5)
    distal=smooth((a-.132)/.074)
    mix=smooth((a-.049)/.043)
    data={k:v*(1-mix) for k,v in axial(u).items()} if mix<1 else {}
    for j,portion in [(i,1-t+i),(i+1,t-i)]:
        bone=rod(s,j)
        data[bone]=portion*mix*(1-distal)
        if distal:data[bone+"_tip"]=portion*mix*distal
    return data
# Cross sections indexed by a semicircular parameter. The pale ventral
# surface shares its silhouette with the pigmented dorsal atlas.
count=detail(88,52,30)
stations=[]
for a,c,n in [(0,apex,detail(45,25,12)),(apex,end,detail(66,36,18)),(end,1,detail(66,36,18))]:
    stations += [a+(c-a)*j/n for j in range(n)]
stations.append(1)
for sign in (1,-1):
    start=len(V)
    for u in stations:
        for j in range(count+1):
            y=width(u)*sin(pi*(j/count-.5))
            h=surface(u,y,sign)
            uv=atlas(u,.5+y/.78) if sign>0 else neutral
            gain=1-.23*smooth((abs(y)/width(u)-.87)/.13)
            point((x(u),y,h),tint((1,1,1) if sign>0 else (.83,.796,.691),gain),weights(u,y,sign),uv)
    strip(start,count+1,len(stations),sign<0)
# Ring lofts on the dorsal or ventral surface form recessed eyes, a pair
# of spiracles, the ventral jaws, nares, gill slits and dermal thorns.
dark=(.005,.004,.003)
gold=(.32,.185,.058)
ivory=(.64,.56,.41)
def ring(u,y,rx,ry,layers,w,sign=1,bow=0,steps=None):
    n=steps or detail(36,18,9)
    start=len(V)
    for radius,dz,tone in layers:
        for j in range(n+1):
            theta=j*2*pi/n
            v=u+rx*radius*cos(theta)+bow*radius**2*sin(theta)**2
            a=y+ry*radius*sin(theta)
            point((x(v),a,surface(v,a,sign)+sign*dz),tone,w)
    strip(start,n+1,len(layers),sign>0)
ring(lip,0,.0057,.034,[(1.12,-.0003,ivory),(1,.0015,(.39,.282,.21)),(.66,.0019,dark),(.003,.0013,dark)],{"dentary":1},-1,.009)
for s in [-1,1]:
    pos=.031*s
    ring(eye,pos,.0157,.011,[(1.32,-.0001,gold),(1,.007,(.183,.095,.025)),(.83,.01,dark),(.72,.012,(.64,.361,.094)),(.46,.014,gold),(.39,.0144,dark),(.005,.016,dark)],{"head":1})
    ring(eye-.004,pos,.002,.0019,[(1,.015,ivory),(.004,.016,(1,1,1))],{"head":1})
    ring(eye+.031,pos*1.15,.011,.009,[(1.32,-.0003,gold),(1,.004,gold),(.78,.004,dark),(.005,.0001,dark)],{f"spiracle{s}":1})
    ring(lip-.016,pos*.75,.005,.008,[(1,.0001,ivory),(.65,.0016,dark),(.001,.001,dark)],{"head":1},-1)
    for j in range(5):
        ring(lip+.042+.012*j,s*(.04-.002*j),.003,.012,[(1,.0002,ivory),(.6,.0018,(.106,.039,.02)),(.003,.001,dark)],{f"gills{s}":1},-1,.004,detail(16,10,6))
def thorn(u,y,scale):
    n=detail(11,7,4);start=len(V)
    for t,r,tone in [(-.05,1,gold),(.19,.68,ivory),(1,.017,(.346,.201,.081))]:
        for j in range(n+1):
            a=2*pi*j/n
            point((x(u)-scale*(r*cos(a)+1.45*t),y+scale*r*sin(a),surface(u,y)+scale*1.82*t),tone,weights(u,y,1))
    strip(start,n+1,3,True)
for j in range(p["thorn"]):
    u=.156+.684*j/p["thorn"]
    thorn(u,0,.0051 if asset=="clavata" else .0037)
if asset=="clavata":
    for s in [-1,1]:
        for j in range(8):thorn(.21+j*.018,s*(.098+.018*sin(j*1.56)),.0059)
        for j in range(18):thorn(.441+j*.019,s*.72*width(.441+j*.019),.0039)
# A divided pelvic pair for punting and two small dorsal fins near the tail.
for s in (-1,1,0):
    fins=[(end-.073,.082,.063,.087),(end-.029,.091,.046,.055)] if s else [(.836,.072,.032,.032),(.906,.065,.026,.025),(.966,.034,.013,.009)]
    for base,chord,sweep,span2 in fins:
        start=len(V);n=detail(22,14,9);steps=detail(12,7,4)
        for i in range(steps+1):
            t=i/steps
            for j in range(n+1):
                theta=2*pi*j/n
                v=base+sweep*t+chord*(.5+.5*cos(theta))*(1-.96*t**1.57)
                h=sin(theta)*.0041*(1-.864*t)
                y=s*(.013+t*span2) if s else h
                z=h-.007-.007*t if s else .001+t*span2
                point((x(v),y,z),(.94,)*3,{f"pelvic{s}":1} if s else axial(v),atlas(v,.5+y/.78))
        strip(start,n+1,steps+1,s>0)
        F.append(tuple(range(len(V)-n-1,len(V)-1)))
mesh=b.data.meshes.new(asset)
mesh.from_pydata(V,[],F);mesh.update()
obj=b.data.objects.new(asset,mesh);b.context.collection.objects.link(obj)
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(C):attr.data[i].color=c
bake(mesh,attr,.023*length,.68)
uv=mesh.uv_layers.new(name="Denticles")
for l in mesh.loops:uv.data[l.index].uv=UV[l.vertex_index]
for polygon in mesh.polygons:polygon.use_smooth=True
mat=b.data.materials.new("Placoid")
mat.use_nodes=True;mat.use_backface_culling=False
nt=mat.node_tree
shader=nt.nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value=.38
vc=nt.nodes.new("ShaderNodeVertexColor");vc.layer_name="Color"
nt.links.new(vc.outputs[0],shader.inputs[0])
mesh.materials.append(mat)
if not far:
    def texture(suffix):
        path="generated/"+asset+("-" if near else "-mid-")+suffix+".png"
        img=b.data.images.load(os.path.abspath(path))
        img.colorspace_settings.name="sRGB" if suffix=="color" else "Non-Color"
        node=nt.nodes.new("ShaderNodeTexImage")
        node.image=img
        return node.outputs["Color"]
    nt.links.new(texture("color"),shader.inputs[0])
    normal=nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(texture("normal"),normal.inputs["Color"])
    nt.links.new(normal.outputs[0],shader.inputs["Normal"])
    orm=nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(texture("orm"),orm.inputs[0])
    nt.links.new(orm.outputs[1],shader.inputs["Roughness"])
    nt.links.new(orm.outputs[2],shader.inputs["Metallic"])
arm=b.data.armatures.new("Rajidae")
rig=b.data.objects.new("Rajiform",arm)
b.context.collection.objects.link(rig)
b.context.view_layer.objects.active=rig
b.ops.object.mode_set(mode="EDIT")
def add(name,origin,end,parent=None):
    a=arm.edit_bones.new(name);a.head=metric(origin);a.tail=metric(end)
    if parent:a.parent=arm.edit_bones[parent]
    obj.vertex_groups.new(name=name)
for i,(name,a,c) in enumerate(links):
    add(name,(x(a),0,0),(x(c),0,0),links[i-1][0] if i else None)
add("head",(x(.161),0,0),(x(.003),0,0),"thorax")
add("dentary",(x(lip+.023),0,-.012),(x(lip),0,-.021),"head")
for s in (-1,1):
    add(f"gills{s}",(x(lip+.064),s*.026,-.013),(x(lip+.064),s*.047,-.012),"thorax")
    add(f"spiracle{s}",(x(eye+.02),s*.036,.025),(x(eye+.045),s*.036,.027),"head")
    add(f"pelvic{s}",(x(end-.039),s*.012,0),(x(end+.026),s*.093,-.013),"waist")
    for j in range(7):
        u=.046+(end-.088)*j/6
        name=rod(s,j)
        add(name,(x(u),s*.045,0),(x(u),s*.161,0),"thorax")
        add(name+"_tip",(x(u),s*.161,0),(x(u),s*span,0),name)
b.ops.object.mode_set(mode="OBJECT")
for i,weights in enumerate(W):
    for name,k in weights.items():
        if k>0:obj.vertex_groups[name].add([i],k,"REPLACE")
obj.parent=rig
obj.modifiers.new("Skin","ARMATURE").object=rig
def key(name,axis,angle,frame):
    local=arm.bones[name].matrix_local.to_quaternion()
    pose=rig.pose.bones[name]
    pose.rotation_mode="QUATERNION"
    pose.rotation_quaternion=local.inverted()@Quaternion(axis,angle)@local
    pose.keyframe_insert(data_path="rotation_quaternion",frame=frame)
for action,gain in enumerate([.97,1,.114,.35,.615]):
    for k in range(0,49,2):
        phase=k*pi/24
        frame=action*50+k+1
        for i,(name,_,_) in enumerate(links):
            key(name,(0,0,1),gain*(.004+.009*i)*sin(phase-i*.65),frame)
        key("head",(0,1,0),gain*.021*sin(phase),frame)
        key("dentary",(0,1,0),(.174 if action==3 else .025)*(1+sin(phase*2)),frame)
        for s in (-1,1):
            key(f"gills{s}",(1,0,0),-s*.092*(1+sin(2*phase-.53)),frame)
            key(f"spiracle{s}",(0,1,0),.087*(1+sin(2*phase)),frame)
            key(f"pelvic{s}",(0,1,0),.163*sin(phase+.97*s)*gain,frame)
            for i in range(7):
                name=rod(s,i)
                f=phase-i*.863*p["drive"]
                key(name,(1,0,0),s*(gain*.282*sin(f)+.036),frame)
                key(name+"_tip",(1,0,0),s*gain*.251*sin(f-.682),frame)
b.context.scene.frame_end=249
path=os.path.abspath(os.path.join(os.environ["ASSET_OUT"],asset+("" if near else "-"+lod)+".glb"))
b.ops.export_scene.gltf(filepath=path,export_format="GLB",export_yup=True,export_vertex_color="ACTIVE")
