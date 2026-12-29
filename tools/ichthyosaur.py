"""Ichthyosaur master. +X anterior, one unit of axial length before scaling."""
import bpy as b
import math, os, sys
from math import sin, cos, pi, exp, sqrt
from mathutils import Vector, Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from ichthyosaurs import profiles
from cavity import bake

b.ops.wm.read_factory_settings(use_empty=True)
p=dict(profiles())[os.environ["FISH"]]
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


# Rostrum taper, cranial dome, deep ribs, axillary depression and peduncle.
orbit_u=.209*p["rostrum"]
stalk=.852
stations=[(0,.0006,.0009,.002),(.006,.006,.005,.002),(.03,.009,.007,.002),
    (.095,.014,.011,.003),(.131,.022,.017,.005),(.157,.029,.03,.008),
    (.182,.04,.044,.012),(.208,.05,.053,.012),(.239,.056,.058,.009),
    (.27,.057,.061,.004),(.308,.06,.067,0),(.36,.069,.079,-.003),
    (.415,.071,.082,-.004),(.49,.064,.074,-.004),(.568,.05,.06,-.005),
    (.651,.034,.046,-.004),(.72,.021,.03,-.002),(.792,.012,.019,0),
    (.844,.009,.014,-.003),(.869,.005,.008,-.007),(.887,.001,.001,-.011)]
def station(u):
    if u<.239:return u*p["rostrum"]
    if u<=.568:return .239*p["rostrum"]+(u-.239)*(p["waist"]-.239*p["rostrum"])/.329
    return p["waist"]+(u-.568)*(.887-p["waist"])/.319
stations=[(station(u),w,d,z) for u,w,d,z in stations]
def shape(u):
    u=min(.887,clamp(u))
    i=next(i for i,v in enumerate(stations[1:]) if u<=v[0]+1e-7)
    a,c=stations[i:i+2]
    prev=stations[max(i-1,0)]
    after=stations[min(i+2,len(stations)-1)]
    step=c[0]-a[0]
    t=(u-a[0])/step
    def curve(j):
        m=step*(c[j]-prev[j])/(c[0]-prev[0])
        n=step*(after[j]-a[j])/(after[0]-a[0])
        return a[j]+(c[j]-a[j])*smooth(t)+t*(1-t)*(m*(1-t)-n*t)

    trunk=smooth((u-orbit_u)/.134)*smooth((.839-u)/.18)
    return curve(1)*(1+(p["girth"]-1)*trunk),curve(2)*(1+(p["bulk"]-1)*trunk),curve(3)
links=[("thorax",.364,.247),("waist",.364,.465),("lumbar",.465,.594),
       ("peduncle",.594,.714),("caudal",.714,.784),("fan",.784,.846)]
def axial(u):
    joints=[("head","thorax",.247)]
    joints.extend((links[i-1][0],links[i][0],v) for i,(_,v,_) in enumerate(links) if i)
    for a,c,pivot in joints:
        if u<pivot+.041:
            w=smooth((u-pivot+.041)/.082)
            return {a:1-w,c:w}
    return {"fan":1}
def blend(weights,name,k):
    return {**{b:v*(1-k) for b,v in weights.items()},name:k}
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

# Split the two lips ahead of the hinge. The lower half has its own
# rotating skin and the lining closes the underside of the bill.
def body(u,a):
    r,d,z=shape(u)
    return (x(u),r*sin(a),z-d*cos(a))
def cheek(u,z):
    r,d,c=shape(u)
    return r*sqrt(max(0,1-((z-c)/d)**2))
n=detail(68,38,22)
steps=detail(172,90,42)
rows=sorted(set([u for u,*_ in stations]+[round(i*.887/steps,6) for i in range(steps+1)]))
for u in rows:
    for k in range(n+1):
        a=k*2*pi/n
        margin=cos(a)-.26
        hinge=smooth((orbit_u+.022-u)/.068)
        weights=blend(axial(u),"dentary",smooth((margin+.02)/.061)*hinge)
        gain=1-.65*exp(-(margin/.093)**2)*hinge
        gain-=.162*exp(-((u-.306)/.021)**2-((cos(a)-.39)/.38)**2)
        point(body(u,a),(gain,)*3,weights,atlas(u,k/n))
strip(0,n+1,len(rows),True)
F.append(tuple(range(n)))
F.append(tuple(range((len(rows)-1)*(n+1),len(V)-1))[::-1])
def tube(path,rad,color,weights,sides):
    start=len(V)
    for j,v in enumerate(path):
        axis=(Vector(path[min(j+1,len(path)-1)])-Vector(path[max(0,j-1)])).normalized()
        t=axis.cross(Vector((0,0,1)) if abs(axis.z)<.83 else Vector((0,1,0))).normalized()
        for k in range(sides+1):
            a=k*2*pi/sides
            point(Vector(v)+rad[j]*(t*cos(a)+axis.cross(t)*sin(a)),color,weights[j])
    strip(start,sides+1,len(path))


for side in (-1,1):
    # Sclerotic ring, circular pupil, dark cornea and anterior naris.
    for nose in [True,False]:
        ex,ez=(orbit_u*.727,.017) if nose else (orbit_u,.019)
        width=.0092 if nose else .024*p["orbit"]
        height=.0039 if nose else width*.965
        iris=(.214,.137,.066)
        rim=tuple((v/255)**2.2 for v in p["ground"])
        rings=[(1.4,1.4,-.08,rim),(1.205,1.21,.114,tint(rim,.55)),(1.041,1.041,.19,(.025,.015,.013)),
               (.928,.928,.25,iris),(.77,.77,.353,tint(iris,1.16)),(.699,.699,.385,(.004,.009,.011)),(.001,.001,.464,(.008,.023,.031))]
        if nose:rings=[rings[0],rings[1],(.867,.83,.164,(.031,.027,.019)),(.001,.001,.054,(.003,.004,.006))]
        steps=detail(36,20,12)
        start=len(V)
        for j,(w,h,lift,color) in enumerate(rings):
            for k in range(steps+1):
                a=k*2*pi/steps
                u=ex-width*w*cos(a)
                z=ez+height*h*sin(a)
                y=cheek(u,z)+height*(lift+(.11*max(0,sin(a)) if j==1 else 0))
                c=tint(color,.88+.14*cos(18*a)-.13*sin(a)) if j in (3,4) else color
                point((x(u),side*y,z),c,{"head":1})
        strip(start,steps+1,len(rings),side>0)
        if not far and not nose:
            start=len(V)
            for r in (1,.01):
                for k in range(13):
                    a=k*pi/6
                    u=ex-(.11+.087*r*cos(a))*width
                    z=ez+(.3+.087*r*sin(a))*height
                    point((x(u),side*(cheek(u,z)+.53*height),z),(.91,.95,1),{"head":1})
            strip(start,13,2,side>0)

    path=[]
    teeth=detail(23,12,0)
    for lip in (-1,1):
        path=[];weights=[];rads=[]
        for k in range(37):
            u=.003+(orbit_u-.005)*k/36
            r,d,z=shape(u)
            path.append((x(u),side*r*.978,z-d*.26+.00091*lip))
            rads.append(.00084+.00063*sin(k*pi/36))
            weights.append(blend({"head":1},"dentary",smooth((orbit_u-u)/.031) if lip<0 else 0))
        tube(path,rads,(.041,.028,.024),weights,detail(8,6,4))
        for j in range(teeth):
            u=orbit_u*(.05+.72*(j+.34*(lip>0))/teeth)
            r,d,z=shape(u)
            base=Vector((x(u),side*.91*r,z-d*.26))
            a=Vector((-.00057,0,-.0032*lip))
            tube([base-a*.21,base+a],[.00089,.00011],(.74,.657,.453),[{"head" if lip>0 else "dentary":1}]*2,5)
# Distinct four appendages with both proximal and distal excursion.
fins=[]
for side in (-1,1):
    fins.append(("pectoral"+str(side),.271,.092*p["blade"],.086,p["reach"],side))
    fins.append(("pelvic"+str(side),p["waist"]-.031,.063*p["blade"],.056,p["hind"],side))
fins.append(("dorsal",p["dorsal"]-.061,.122,.064,p["crest"],0))
def socket(u,side,span):
    r,d,z=shape(u)
    return (x(u),side*r*.729,z+(.77*d*(1 if span>0 else -1) if not side else -.36*d))
for name,front,chord,sweep,span,side in fins:
    steps=detail(30,17,8)
    slices=detail(18,10,5)
    start=len(V)
    for row in range(slices+1):
        t=row/slices
        k=sqrt(1-.999*t**(3.1 if side else 1.27))
        for j in range(steps+1):
            a=j*2*pi/steps
            q=.5-.5*cos(a)
            base=front+chord*q
            u=front+chord*(.5+(q-.5)*k)+sweep*(t**1.16+.45*t*(1-t)*cos(a))
            h=sin(a)*(.008 if side else .006)*k*(1-.74*t)
            _,y,z=socket(base,side,span)
            if side:
                y+=side*(span*t*(1+.19*sin(q*pi))+.002*sin(t*pi))
                z+=h-.028*t+.011*t*t+.005*sin(pi*q)*sin(pi*t)
            else:
                z+=span*t
                y=h

            v=.244+.164*t+.037*sin(a) if side else .45+.033*t
            if side<0:v=1-v
            weight=blend(axial(base),name,smooth(t/.437))
            if side:weight=blend(weight,name+"_tip",smooth((t-.36)/.341))
            gain=.859+.145*t+.053*sin(a)
            point((x(u),y,z),(gain,)*3,weight,atlas(u,v))
    strip(start,steps+1,slices+1,side<0 if side else span>0)
    F.append(tuple(range(len(V)-steps-1,len(V)-1)))
# A vertical caudal crescent with a ventral vertebral continuation.
for sign,span,bone in [(1,p["fluke"],"epicaudal"),(-1,p["down"],"hypocaudal")]:
    start=len(V)
    steps=detail(28,18,10)
    slices=detail(19,12,6)
    for i in range(slices+1):
        t=i/slices
        k=(1-.9999*t)**.638
        for j in range(steps+1):
            a=2*pi*j/steps
            u=(.855+.039*(1-k)+(.106 if sign<0 else p["sweep"])*t**1.52-.049*k*cos(a))
            z=-.004+sign*t*span
            y=sin(a)*.012*k
            weight=blend({"fan":1},bone,smooth(t/.475))
            v=.23+.173*sign*t+.036*sin(a)
            point((x(u),y,z),(.933,)*3,weight,atlas(u,v))
    strip(start,steps+1,slices+1,sign>0)
    F.append(tuple(range(len(V)-steps-1,len(V)-1)))
mesh=b.data.meshes.new(asset)
mesh.from_pydata(V,[],F);mesh.update()
obj=b.data.objects.new(asset,mesh);b.context.collection.objects.link(obj)
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(C):attr.data[i].color=c
bake(mesh,attr,.023*length,.68)
uv=mesh.uv_layers.new(name="Dermis")
for l in mesh.loops:uv.data[l.index].uv=UV[l.vertex_index]
for polygon in mesh.polygons:polygon.use_smooth=True
mat=b.data.materials.new("Pelagic")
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
arm=b.data.armatures.new("Ichthyosauria")
rig=b.data.objects.new("Pelagic",arm)
b.context.collection.objects.link(rig)
b.context.view_layer.objects.active=rig
b.ops.object.mode_set(mode="EDIT")
def add(name,origin,end,parent=None):
    a=arm.edit_bones.new(name);a.head=metric(origin);a.tail=metric(end)
    if parent:a.parent=arm.edit_bones[parent]
    obj.vertex_groups.new(name=name)

def spine(u):return (x(u),0,0)
for i,(name,start,end) in enumerate(links):
    add(name,spine(start),spine(end),links[i-1][0] if i else None)
add("head",spine(.247),spine(.005),"thorax")
add("dentary",(x(orbit_u),0,-.006),(x(.006),0,-.002),"head")
add("epicaudal",spine(.846),(x(.894+p["sweep"]),0,p["fluke"]),"fan")
add("hypocaudal",spine(.846),(x(1),0,-p["down"]),"fan")
for name,front,chord,sweep,span,side in fins:
    base=front+chord*.5
    pos=Vector(socket(base,side,span))
    target=pos+Vector((-sweep,side*span,-.017 if side else span))
    wrist=pos.lerp(target,.54) if side else target
    add(name,pos,wrist,max(axial(base),key=axial(base).get))
    if side:add(name+"_tip",wrist,target,name)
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

for action,gain in enumerate([.972,1,.153,.284,.496]):
    for k in range(0,49,2):
        phase=k*pi/24
        frame=action*50+k+1
        for i,(name,_,_) in enumerate(links):
            angle=(.026,.064,.094,.144,.224,.299)[i]
            key(name,(0,0,1),gain*p["drive"]*angle*sin(phase-i*.794),frame)
        key("head",(0,0,1),-.029*gain*sin(phase+.27),frame)
        key("dentary",(0,1,0),(.092 if action==3 else .008)*(1+sin(phase*2)),frame)
        for bone,offset in [("epicaudal",0),("hypocaudal",.345)]:
            key(bone,(0,0,1),.152*gain*sin(phase-4.954-offset),frame)
        for i,(name,_,_,_,_,side) in enumerate(fins):
            if side:
                phi=phase-(1.7 if name.startswith("pelvic") else .43)
                key(name,(1,.17,0),side*((.066+.18*gain)*sin(phi)+(.18 if action==3 else 0)),frame)
                key(name+"_tip",(1,.29,0),side*.124*gain*sin(phi-.87),frame)
            else:key(name,(1,.21,0),.035*gain*sin(phase-.87),frame)
b.context.scene.frame_end=249
path=os.path.abspath(os.path.join(os.environ["ASSET_OUT"],asset+("" if near else "-"+lod)+".glb"))
b.ops.export_scene.gltf(filepath=path,export_format="GLB",export_yup=True,export_vertex_color="ACTIVE")
