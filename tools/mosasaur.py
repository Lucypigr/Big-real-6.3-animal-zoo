"""Mosasaur master. +X anterior, one unit of axial length before scaling."""
import bpy as b
import math, os, sys
from math import sin, cos, pi, exp, sqrt
from mathutils import Vector, Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from mosasaurs import profiles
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


# Elongate rostrum, expanded temporal arch and deep laterally compressed trunk.
h,fore,hind=p["skull"],p["shoulder"],p["hip"]
orbit_u=.596*h
r,d,n=p["girth"],p["depth"],p["snout"]
stations=[(0,.0006,.0008,.001),(.026*h,.77*n,.007,.002),(.11*h,n,.009,.002),
    (.237*h,1.17*n,.012,.004),(.41*h,.146*h,.019,.005),(.543*h,.193*h,.026,.009),
    (.657*h,.218*h,.032,.01),(.778*h,.258*h,.034,.009),(.88*h,.265*h,.037,.005),
    (h,.231*h,.035,.001),(h+.036,.604*r,.58*d,-.001),(fore-.022,.731*r,.761*d,-.003),
    (fore,.84*r,.843*d,-.004),(fore+.053,.966*r,.972*d,-.005),(.381,r,d,-.006),
    (.453,.933*r,.964*d,-.004),(hind-.026,.75*r,.847*d,-.002),(hind,.619*r,.736*d,0),
    (.611,.027,.045,.002),(.683,.021,.039,.006),(.744,.016,.032,.009),
    (.795,.012,.026,.007),(.835,.008,.021,-.002),(.877,.004,.012,-.029),(.905,.0007,.001,-.05)]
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

# Two cervicals and a reinforced tail-stock lead to a downturned axial lobe.
junction=.39
neck=[h,(fore+h)*.5,fore]
links=[("thorax",junction,fore),("waist",junction,.479),("lumbar",.479,hind),
       ("caudalRoot",hind,.639),("caudalMid",.639,.719),("peduncle",.719,.781),
       ("caudal",.781,.839),("fan",.839,.9)]
joints=["head","atlas","neckBase"]+[v[0] for v in links]
breaks=neck+[junction,.479,hind,.639,.719,.781,.839]
def axial(u):
    for i,pivot in enumerate(breaks):
        half=.014 if not i else .021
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
rows=sorted(set([u for u,*_ in stations]+[round(.905*i/steps,6) for i in range(steps+1)]))
for u in rows:
    for k in range(n+1):
        a=k*2*pi/n
        margin=cos(a)-.26
        hinge=smooth((h*.862-u)/(.25*h))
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
        ex,ez=(.398*h,.017) if nose else (orbit_u,.014)
        width=.034*h if nose else p["orbit"]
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
    teeth=detail(p["teeth"],9,0)
    for lip in (-1,1):
        path=[];weights=[];rads=[]
        for k in range(37):
            u=.003+(h*.816-.005)*k/36
            r,d,z=shape(u)
            path.append((x(u),side*r*.978,z-d*.26+.00091*lip))
            rads.append(.00084+.00063*sin(k*pi/36))
            weights.append(blend({"head":1},"dentary",smooth((h*.816-u)/.014) if lip<0 else 0))
        tube(path,rads,(.041,.028,.024),weights,detail(8,6,4))
        for j in range(teeth):
            u=h*(.067+.542*(j+.34*(lip>0))/teeth)
            r,d,z=shape(u)
            base=Vector((x(u),side*.91*r,z-d*.26))
            crush=p["blunt"] and u>.265*h
            a=Vector((-.00081,0,-lip*(.0034 if crush else .0057)))
            radius=.00253 if crush else .00141
            # Rounded posterior crushing crowns versus pointed recurved teeth.
            tube([base-a*.21,base+a*.63,base+a],[radius,radius*(.93 if crush else .42),.00019],
                 (.74,.657,.453),[{"head" if lip>0 else "dentary":1}]*3,detail(8,5,4))
# Foil stations follow a flared upper limb, a slight elbow indentation and
# tapered, swept digits. The thick leading edge rolls into a thin trailing edge.
fins=[]
for side in (-1,1):
    for base,limb,span in [(fore,"pectoral",p["fore"]),(hind,"pelvic",p["hind"])]:
        fins.append((limb+str(side),base,p["chord"]*(1 if base==fore else .92),p["sweep"],span,side))
def centre(base,t,sweep,span,side):
    radius,thick,z=shape(base)
    return Vector((x(base+sweep*(.73*t+.27*t*t)),side*(radius*.69+span*t),z-.29*thick-.04*t+.013*t*t))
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
            thick=(.006+.007*exp(-((t-.07)/.24)**2))*(1-.52*t)*k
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
# Asymmetric tail foil. A separate branch stiffens the upper soft tissue;
# two distal vertebral segments carry the longer ventral lobe.
for sign,extent in [(1,p["fluke"]),(-1,p["tip"])]:
    start=len(V)
    steps=detail(30,18,10)
    slices=detail(24,13,7)
    for row in range(slices+1):
        t=row/slices
        taper=(1-.99997*t)**.712
        for j in range(steps+1):
            a=j*2*pi/steps
            centreline=.85+(.111 if sign>0 else .15)*t**1.38
            u=centreline-.054*taper*cos(a)
            z=-.004+sign*extent*t+.007*cos(a)*taper
            y=.012*sin(a)*taper*(1+.273*cos(a))
            w=blend(axial(u),"keel" if sign>0 else "downturn",smooth(t/.34))
            if sign<0:w=blend(w,"flukeTip",smooth((t-.4)/.35))
            point((x(u),y,z),(.93,)*3,w,atlas(u,.23+.173*sign*t+.029*sin(a)))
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
mat=b.data.materials.new("Sculling")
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
arm=b.data.armatures.new("Mosasauridae")
rig=b.data.objects.new("Sculling",arm)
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
add("keel",spine(.85),(x(.961),0,p["fluke"]),"fan")
bend=(x(.907),0,-.58*p["tip"])
add("downturn",spine(.85),bend,"fan")
add("flukeTip",bend,(x(1),0,-p["tip"]),"downturn")
for i,name in [(1,"neckBase"),(0,"atlas")]:
    add(name,spine(neck[i+1]),spine(neck[i]),parent)
    parent=name
add("head",spine(h),spine(.005),parent)
add("dentary",(x(h*.816),0,.003),(x(.006),0,0),"head")
for name,base,chord,sweep,span,side in fins:
    parent="thorax" if base==fore else "lumbar"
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
            wave=phase-i*.468
            key(name,(0,0,1),gain*p["drive"]*(.014,.037,.054,.091,.122,.161,.194,.231)[i]*sin(wave),frame)
        for i,name in enumerate(("neckBase","atlas","head")):
            key(name,(0,0,1),-.021*gain*sin(phase+.44*i),frame)
        key("dentary",(0,1,0),(.122 if action==3 else .007)*(1+sin(phase*2)),frame)
        for i,name in enumerate(("keel","downturn","flukeTip")):
            key(name,(0,0,1),(.176,.159,.117)[i]*gain*sin(phase-3.68-.24*i),frame)
        for name,base,chord,sweep,span,side in fins:
            phi=phase-(1.25 if base==hind else 0)+(.37 if side<0 else 0)
            lift=Quaternion((1,0,0),side*(.045+.169*gain*sin(phi)))
            swing=Quaternion((0,0,1),side*.122*gain*cos(phi))
            key(name,swing@lift,None,frame)
            key(name+"_wrist",(1,0,0),side*.087*gain*sin(phi-.78),frame)
            key(name+"_tip",(1,0,0),side*.072*gain*sin(phi-1.13),frame)
b.context.scene.frame_end=249
path=os.path.abspath(os.path.join(os.environ["ASSET_OUT"],asset+("" if near else "-"+lod)+".glb"))
b.ops.export_scene.gltf(filepath=path,export_format="GLB",export_yup=True,export_vertex_color="ACTIVE")
