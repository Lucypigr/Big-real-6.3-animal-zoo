"""Small odontocete master. +X anterior, one unit of axial length before scaling."""
import bpy as b
import math, os, sys
from math import sin, cos, pi, exp, sqrt
from mathutils import Vector, Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from cetaceans import profiles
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


# Blunt melon above a short beak. Elliptic thorax, then laterally narrowed
# peduncle and horizontal expansion into a bilobed fluke.
h,fore=p["skull"],p["shoulder"]
orbit_u=p["eye"]
r,d,m,n=p["girth"],p["depth"],p["melon"],p["beak"]
stations=[(0,.0006,.0008,.001),(.004,.012,.008,.002),(n,.024,.016,.002),
    (n+.012,.033,.024,.005),(n+.029,m*.763,.042,.014),
    (n+.054,m*.95,.058,.017),(orbit_u+.002,m*1.093,.064,.016),
    (p["blow"],m*1.223,.073,.013),(h,.91*r,.866*d,.009),
    (fore,.96*r,.932*d,.002),(.327,r,d,0),(.414,.981*r,.979*d,0),
    (.491,.932*r,.93*d,.001),(.586,.798*r,.857*d,.003),
    (.684,.548*r,.685*d,.003),(.782,.316*r,.497*d,.001),
    (.853,.206*r,.314*d,.001),(.886,.028,.018,-.001),
    (.932,.032,.009,-.003),(.957,.011,.004,-.005),(.961,.0009,.0005,-.005)]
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

# Stiff neck, flexible lumbar spine, paired flukes.
links=[("thorax",.338,h),("waist",.338,.476),("lumbar",.476,.606),
       ("caudalRoot",.606,.714),("peduncle",.714,.813),
       ("caudal",.813,.882),("fan",.882,.952)]
joints=["head"]+[v[0] for v in links]
breaks=[h,.338,.476,.606,.714,.813,.882]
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
n=detail(68,38,22)
steps=detail(191,105,54)
rows=sorted(set([u for u,*_ in stations]+[round(.961*i/steps,6) for i in range(steps+1)]))
for u in rows:
    for k in range(n+1):
        a=k*2*pi/n
        margin=cos(a)-.286
        hinge=smooth((h*.614-u)/(.25*h))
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
    # Eye in the cheek below the melon, not at the brow.
    def orbit():
        ex,ez=orbit_u,.003
        width=.0093
        height=.0068
        iris=(.214,.137,.066)
        rim=tuple((v/255)**2.2 for v in p["ground"])
        rings=[(1.4,1.4,-.08,rim),(1.205,1.21,.114,tint(rim,.55)),(1.041,1.041,.19,(.025,.015,.013)),
               (.928,.928,.25,iris),(.77,.77,.353,tint(iris,1.16)),(.699,.699,.385,(.004,.009,.011)),(.001,.001,.464,(.008,.023,.031))]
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
        if not far:
            start=len(V)
            for r in (1,.01):
                for k in range(13):
                    a=k*pi/6
                    u=ex-(.11+.087*r*cos(a))*width
                    z=ez+(.3+.087*r*sin(a))*height
                    point((x(u),side*(cheek(u,z)+.53*height),z),(.91,.95,1),{"head":1})
            strip(start,13,2,side>0)

    orbit()
    for lip in (-1,1):
        path=[];weights=[];rads=[]
        for k in range(37):
            u=.003+(h*.539-.005)*k/36
            r,d,z=shape(u)
            path.append((x(u),side*r*.962,z-d*.286+.00081*lip))
            rads.append(.00084+.00063*sin(k*pi/36))
            weights.append(blend({"head":1},"dentary",smooth((h*.539-u)/.014) if lip<0 else 0))
        tube(path,rads,(.041,.028,.024),weights,detail(8,6,4))
# One curved blowhole on the crown with independently animated lips.
dark=tuple((v/255)**2.2 for v in p["ground"])
start=len(V)
steps=detail(40,24,14)
for scale,lift,colour in [(1.42,-.00042,dark),(1.15,.0027,tint(dark,1.16)),(.87,.0023,tint(dark,.36)),(.51,.0011,(.004,.005,.007)),(.001,.0005,(.004,.005,.007))]:
    for j in range(steps+1):
        a=2*pi*j/steps
        u=p["blow"]+.006*scale*cos(a)-.0035*sin(a)**2
        y=.017*scale*sin(a)
        r,d,z=shape(u)
        point((x(u),y,z+d*sqrt(1-(y/r)**2)+lift),colour,{"spiracle":1})
strip(start,steps+1,5)
# Foil stations follow a flared upper limb, a slight elbow indentation and
# tapered, swept digits. The thick leading edge rolls into a thin trailing edge.
fins=[]
for side in (-1,1):
    for base,limb,span in [(fore,"pectoral",p["fore"])]:
        fins.append((limb+str(side),base,p["chord"],p["sweep"],span,side))
def centre(base,t,sweep,span,side):
    radius,thick,z=shape(base)
    return Vector((x(base+sweep*(.73*t+.27*t*t)),side*(radius*.69+span*t),z-.36*thick-.057*t+.011*t*t))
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
            thick=(.009+.012*exp(-((t-.07)/.24)**2))*(1-.52*t)*k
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
            point(position,tint(dark,gain*1.18),weight)
    strip(start,steps+1,slices+1,side<0)
    F.append(tuple(range(len(V)-steps-1,len(V)-1)))
# Dorsal profile spans the triangular porpoise fin through the rounded,
# undercut trailing edge of Hector's dolphin.
start=len(V)
steps=detail(40,21,12)
slices=detail(30,16,9)
for i in range(slices+1):
    t=i/slices
    taper=(1-.99999*t)**(1.13-.79*p["round"])
    for j in range(steps+1):
        a=j*2*pi/steps
        u=p["dorsal"]-.074*taper*cos(a)+p["curve"]*t-.02*sin(pi*t)*(1-cos(a))
        _,depth,z=shape(u)
        pt=(x(u),.012*sin(a)*taper,z+.9*depth+t*(p["height"]+.009))
        point(pt,tint(dark,1+.152*t),blend(axial(u),"sail",smooth(t/.405)))
strip(start,steps+1,slices+1,True)
F.append(tuple(range(len(V)-steps-1,len(V)-1)))
# Two individually banked, swept blades. Root chord retreats slightly to
# leave a notch at the trailing edge where left and right flukes meet.
for side in (-1,1):
    start=len(V)
    steps=detail(36,20,12)
    slices=detail(32,16,9)
    name="fluke"+str(side)
    for i in range(slices+1):
        t=i/slices
        for j in range(steps+1):
            a=j*2*pi/steps
            q=.5-.5*cos(a)
            k=(1-.99999*t**1.75)**.683
            u=.899+.101*t**1.6+p["tail"]*(q-.5)*k+.028*exp(-((t-.17)/.15)**2)*q
            z=-.002+.013*sin(a)*k*(1.38-.84*q)-.018*t*t+.007*t*sin(pi*q)
            wt=blend({"fan":1},name,smooth(t/.38))
            wt=blend(wt,name+"_tip",smooth((t-.384)/.427))
            point((x(u),side*(p["fluke"]*t-.001),z),tint(dark,.85+.17*t),wt)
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
mat=b.data.materials.new("Fluking")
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
arm=b.data.armatures.new("Odontoceti")
rig=b.data.objects.new("Fluking",arm)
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
add("head",spine(h),spine(.005),"thorax")
add("dentary",(x(h*.539),0,-.002),(x(.003),0,-.002),"head")
add("spiracle",(x(p["blow"]+.008),0,.086),(x(p["blow"]-.009),0,.086),"head")
add("sail",(x(p["dorsal"]),0,.084),(x(p["dorsal"]+p["curve"]),0,.084+p["height"]),"waist")
for side in (-1,1):
    name="fluke"+str(side)
    split=(x(.938),side*p["fluke"]*.574,-.005)
    add(name,spine(.899),split,"fan")
    add(name+"_tip",split,(x(1),side*p["fluke"],-.02),name)
for name,base,chord,sweep,span,side in fins:
    parent="thorax"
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
            wave=phase-i*.515
            key(name,(0,1,0),gain*p["drive"]*(.011,.035,.065,.096,.143,.207,.253)[i]*sin(wave),frame)
        key("head",(0,1,0),-.009*gain*sin(phase),frame)
        key("dentary",(0,1,0),(.084 if action==3 else .006)*(1+sin(phase*2)),frame)
        key("spiracle",(0,1,0),.056*(1+sin(phase)),frame)
        key("sail",(1,0,0),.023*gain*cos(phase),frame)
        for name,base,chord,sweep,span,side in fins:
            phi=phase+.41*side
            lift=Quaternion((1,0,0),side*(.071+.163*gain*sin(phi)))
            swing=Quaternion((0,0,1),side*.112*gain*cos(phi))
            key(name,swing@lift,None,frame)
            key(name+"_wrist",(1,0,0),side*.099*gain*sin(phi-.78),frame)
            key(name+"_tip",(1,0,0),side*.079*gain*sin(phi-1.13),frame)
            blade="fluke"+str(side)
            key(blade,(1,0,0),side*.192*gain*sin(phase-3.712),frame)
            key(blade+"_tip",(1,0,0),side*.169*gain*sin(phase-4.31),frame)
b.context.scene.frame_end=249
path=os.path.abspath(os.path.join(os.environ["ASSET_OUT"],asset+("" if near else "-"+lod)+".glb"))
b.ops.export_scene.gltf(filepath=path,export_format="GLB",export_yup=True,export_vertex_color="ACTIVE")
