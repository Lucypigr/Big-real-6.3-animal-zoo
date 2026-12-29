"""Plesiosaur master. +X anterior, one unit of axial length before scaling."""
import bpy as b
import math, os, sys
from math import sin, cos, pi, exp, sqrt
from mathutils import Vector, Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from plesiosaurs import profiles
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


# Skull, bowed lower cervical column, broad gastralia and caudal keel.
h,fore,hind=p["skull"],p["shoulder"],p["hip"]
orbit_u=.574*h
r,d,n=p["girth"],p["depth"],p["throat"]
stations=[(0,.0005,.0005,.001),(.029*h,.097*h,.073*h,.002),(.14*h,.146*h,.099*h,.003),
    (.294*h,.151*h,.128*h,.004),(.43*h,.22*h,.199*h,.006),(.58*h,.259*h,.238*h,.009),
    (.712*h,.279*h,.266*h,.011),(.867*h,.25*h,.238*h,.009),(h,.19*h,.213*h,.009),
    (h+.036,.68*n,.72*n,.005),(.225,.77*n,.81*n,-.001),(fore-.152,n,n*1.05,-.007),
    (fore-.082,.4*r,.475*d,-.006),(fore-.037,.635*r,.74*d,-.005),(fore,.816*r,.874*d,-.006),
    (fore+.058,.959*r,.97*d,-.006),((fore+hind)*.5,r,d,-.005),(hind-.055,.934*r,.926*d,-.004),
    (hind,.782*r,.798*d,-.003),(hind+.051,.521*r,.559*d,0),(.866,.024,.03,.001),
    (.913,.015,.018+p["rudder"]*.36,.003),(.961,.007,.01+p["rudder"],.004),
    (.99,.003,.004+p["rudder"]*.35,.005),(1,.0004,.0005,.006)]
def shape(u):
    u=clamp(u)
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

    return curve(1),curve(2),curve(3)

# Head to tail weight field; the six neck links point toward the skull.
junction=(fore+hind)*.5
neck=[h+(fore-h)*i/6 for i in range(7)]
links=[("thorax",junction,fore),("waist",junction,hind),("peduncle",hind,.857),
       ("caudal",.857,.925),("fan",.925,1)]
joints=["head"]+["cervical"+str(i) for i in range(6)]+[v[0] for v in links]
breaks=neck+[junction,hind,.857,.925]
def axial(u):
    for i,pivot in enumerate(breaks):
        half=.014 if not i else .026
        if u<pivot+half:
            w=smooth((u-pivot+half)/(2*half))
            return {joints[i]:1-w,joints[i+1]:w}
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
n=detail(58,36,22)
steps=detail(174,101,54)
rows=sorted(set([u for u,*_ in stations]+[round(i/steps,6) for i in range(steps+1)]))
for u in rows:
    for k in range(n+1):
        a=k*2*pi/n
        margin=cos(a)-.26
        hinge=smooth((h*.839-u)/(.25*h))
        weights=blend(axial(u),"dentary",smooth((margin+.02)/.061)*hinge)
        gain=1-.65*exp(-(margin/.093)**2)*hinge
        gain-=.162*exp(-((u-fore)/.021)**2-((cos(a)-.39)/.38)**2)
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
        ex,ez=(.392*h,.015) if nose else (orbit_u,.014)
        width=.034*h if nose else .091*h
        height=.021*h if nose else width*.965
        iris=(.214,.137,.066)
        rim=tuple((v/255)**2.2 for v in p["ground"])
        rings=[(1.4,1.4,-.08,rim),(1.205,1.21,.114,tint(rim,.55)),(1.041,1.041,.19,(.025,.015,.013)),
               (.928,.928,.25,iris),(.77,.77,.353,tint(iris,1.16)),(.699,.699,.385,(.004,.009,.011)),(.001,.001,.464,(.008,.023,.031))]
        if nose:rings=[rings[0],rings[1],(.867,.83,.164,(.031,.027,.019)),(.001,.001,.054,(.003,.004,.006))]
        steps=detail(36,20,12)
        start=len(V)
        for j,(w,heightRatio,lift,color) in enumerate(rings):
            for k in range(steps+1):
                a=k*2*pi/steps
                u=ex-width*w*cos(a)
                z=ez+height*heightRatio*sin(a)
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
    teeth=detail(16,9,0)
    for lip in (-1,1):
        path=[];weights=[];rads=[]
        for k in range(37):
            u=.003+(h*.764-.005)*k/36
            r,d,z=shape(u)
            path.append((x(u),side*r*.978,z-d*.26+.00091*lip))
            rads.append(.00084+.00063*sin(k*pi/36))
            weights.append(blend({"head":1},"dentary",smooth((h*.764-u)/.014) if lip<0 else 0))
        tube(path,rads,(.041,.028,.024),weights,detail(8,6,4))
        for j in range(teeth):
            u=h*(.067+.542*(j+.34*(lip>0))/teeth)
            r,d,z=shape(u)
            base=Vector((x(u),side*.91*r,z-d*.26))
            a=Vector((-.00057,0,-.0032*lip))
            tube([base-a*.21,base+a],[.00089,.00011],(.74,.657,.453),[{"head" if lip>0 else "dentary":1}]*2,5)
# Foil stations follow a flared upper limb, a slight elbow indentation and
# tapered, swept digits. The thick leading edge rolls into a thin trailing edge.
fins=[]
for side in (-1,1):
    for base,limb,span in [(fore,"pectoral",p["fore"]),(hind,"pelvic",p["hind"])]:
        fins.append((limb+str(side),base,p["chord"]*(1 if base==fore else .92),p["sweep"],span,side))
def centre(base,t,sweep,span,side):
    radius,thick,z=shape(base)
    return Vector((x(base+sweep*(.73*t+.27*t*t)),side*(radius*.74+span*t),z-.29*thick-.032*t+.014*t*t))
for name,base,chord,sweep,span,side in fins:
    steps=detail(38,21,12)
    slices=detail(33,17,10)
    start=len(V)
    for row in range(slices+1):
        t=row/slices
        taper=sqrt(1-.9999*t**3.3)
        k=taper*(.664+.332*sin(t*pi)+.19*exp(-(t/.127)**2)-.173*exp(-((t-.281)/.12)**2))
        c=centre(base,t,sweep,span,side)
        for j in range(steps+1):
            a=j*2*pi/steps
            q=.5-.5*cos(a)
            u=base+chord*(q-.5)*k
            thick=(.009+.011*exp(-((t-.07)/.24)**2))*(1-.52*t)*k
            ridge=.008*sin(q*pi)*sin(t*pi)
            z=sin(a)*thick*(1.4-.916*q)+ridge-.008*q*t*k
            position=c+Vector((base-u,side*.009*sin(q*pi)*t*k,z))
            v=.245+.13*sin(a)+.047*t
            if side<0:v=1-v
            weight=blend(axial(u),name,smooth(t/.249))
            weight=blend(weight,name+"_wrist",smooth((t-.245)/.236))
            weight=blend(weight,name+"_tip",smooth((t-.581)/.234))
            # Finger-aligned keratin ridges on the distal paddle.
            gain=.824+.13*t+.065*sin(a)+.042*sin(31*q)*smooth((t-.36)/.3)
            point(position,(gain,)*3,weight,atlas(u+.12*t,v))
    strip(start,steps+1,slices+1,side<0)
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
mat=b.data.materials.new("Hydrofoil")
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
arm=b.data.armatures.new("Plesiosauria")
rig=b.data.objects.new("Hydrofoil",arm)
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
parent="thorax"
for i in reversed(range(6)):
    name="cervical"+str(i)
    add(name,spine(neck[i+1]),spine(neck[i]),parent)
    parent=name
add("head",spine(h),spine(.005),parent)
add("dentary",(x(h*.764),0,.003),(x(.006),0,0),"head")
for name,base,chord,sweep,span,side in fins:
    parent="thorax" if base==fore else "waist"
    bones=[centre(base,t,sweep,span,side) for t in [0,.36,.691,1]]
    for i,suffix in enumerate(("","_wrist","_tip")):
        add(name+suffix,bones[i],bones[i+1],parent)
        parent=name+suffix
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
    pose.rotation_quaternion=local.inverted()@(axis if angle is None else Quaternion(axis,angle))@local
    pose.keyframe_insert(data_path="rotation_quaternion",frame=frame)

for action,gain in enumerate([.914,1,.117,.251,.503]):
    for k in range(0,49,2):
        phase=k*pi/24
        frame=action*50+k+1
        for i,(name,_,_) in enumerate(links):
            key(name,(0,0,1),gain*(.012,.017,.033,.075,.126)[i]*sin(phase-i*.86),frame)
        for i in range(6):
            wave=phase-.44*(5-i)
            rot=Quaternion((0,0,1),.015*gain*sin(wave))@Quaternion((0,1,0),.008*gain*cos(wave))
            key("cervical"+str(i),rot,None,frame)
        key("head",(0,0,1),-.023*gain*sin(phase+.27),frame)
        key("dentary",(0,1,0),(.133 if action==3 else .011)*(1+sin(phase*2)),frame)
        for name,base,chord,sweep,span,side in fins:
            phi=phase-(p["lag"] if base==hind else 0)
            # Synchronous left/right power stroke, staggered pelvic pair.
            # Roll about the long axis leads the downstroke and reverses on recovery.
            roll=Quaternion((-sweep,side*span,0),side*.372*gain*cos(phi))
            lift=Quaternion((1,0,0),side*(.078+gain*.474*sin(phi)))
            swing=Quaternion((0,0,1),side*.166*gain*cos(phi))
            key(name,swing@lift@roll,None,frame)
            key(name+"_wrist",(1,0,0),side*.139*gain*sin(phi-.66),frame)
            key(name+"_tip",(1,0,0),side*.136*gain*sin(phi-1.03),frame)
b.context.scene.frame_end=249
path=os.path.abspath(os.path.join(os.environ["ASSET_OUT"],asset+("" if near else "-"+lod)+".glb"))
b.ops.export_scene.gltf(filepath=path,export_format="GLB",export_yup=True,export_vertex_color="ACTIVE")
