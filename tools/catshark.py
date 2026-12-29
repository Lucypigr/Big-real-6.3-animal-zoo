"""Catshark master, unit length along +X. Export in real metres with five gait windows."""
import bpy as b
import math, os, sys
from math import sin, cos, pi, exp, sqrt
from mathutils import Vector, Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from catsharks import profiles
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

# Stations measured from snout to tip. The upper lobe carries the spine through
# the caudal fin. A lower web, subterminal notch and terminal flap share the keel.
stations=[
    (0,.00045,.00025,-.009),(.002,.009,.004,-.009),(.01,.021,.009,-.008),
    (.027,.031,.015,-.006),(.053,.038,.022,-.003),(.085,.042,.03,0),
    (.123,.043,.033,0),(.169,.04,.034,0),(.216,.043,.041,.002),
    (.283,.042,.044,.004),(.36,.038,.041,.004),(.438,.031,.034,.003),
    (.529,.026,.029,.003),(.611,.021,.025,.003),(.697,.015,.019,.003),
    (.756,.011,.017,.003),(.775,.009,.018,.004),(.79,.008,.024,.002),
    (.83,.006,.034,-.002),(.862,.005,.031,.006),(.903,.004,.024,.019),
    (.934,.003,.018,.028),(.943,.0027,.013,.035),(.95,.0025,.015,.036),
    (.971,.002,.013,.042),(.992,.0013,.007,.05),(1,.00045,.0004,.054)]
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
    face=smooth((.215-u)/.16)
    tail=smooth((u-.705)/.13)
    width=curve(1)*(p["girth"]*(1-face)+p["snout"]*face)
    depth=curve(2)*(p["bulk"]*(1-tail)+p["tail"]*tail)
    return width,depth,curve(3)*(1+(p["tail"]-1)*tail)

# Articulated axial chain and ten independently pulsating gill slits.
links=[("thorax",.322,.183),("waist",.322,.427),("lumbar",.427,.53),
       ("peduncle",.53,.644),("caudal",.644,.756),("fan",.756,.856),
       ("subterminal",.856,.94),("tip",.94,1)]
def axial(u):
    joints=[("head","thorax",.183)]
    joints.extend((links[i-1][0],links[i][0],v) for i,(_,v,_) in enumerate(links) if i)
    for a,c,pivot in joints:
        if u<pivot+.041:
            w=smooth((u-pivot+.041)/.082)
            return {a:1-w,c:w}
    return {"tip":1}
def blend(weights,name,k):
    return {**{b:v*(1-k) for b,v in weights.items()},name:k}
def gill(j,theta):
    return .147+.0106*j+.008*sin(theta)+.007*cos(3*theta)
def slit(side,j):return f"branchial_{side}_{j}"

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
def radii(u,a):
    r,d,z=shape(u)
    # Widen the ventral disc while retaining the convex crown.
    return r*(1-.095*cos(a)*smooth((.235-u)/.16)),d,z
def body(u,a,lift=0):
    r,d,z=radii(u,a)
    return (x(u),(r+lift)*sin(a),z-(d+lift)*cos(a))
def cheek(u,h):
    r,d,z=shape(u)
    theta=math.acos(max(-1,min(1,(z-h)/d)))
    return body(u,theta)[1]
def ventral(u,y):
    r,d,z=shape(u)
    return z-d*sqrt(max(0,1-(y/(.933*r))**2))
def jaw_weight(u,y):
    width=shape(u)[0]
    margin=.056+.034*(y/.029)**2
    return smooth((u-margin+.006)/.012)*smooth((.129-u)/.036)*smooth((width*.96-abs(y))/.012)
n=detail(60,32,16)
steps=detail(182,82,30)
rows=sorted(set([i[0] for i in stations]+[round(k/steps,6) for k in range(steps+1)]+
    [round(.139+j*.0106+k*.0025,6) for j in range(6) for k in ([-1,0,1] if near else [0])]))
for u in rows:
    for k in range(n+1):
        a=k*2*pi/n
        theta=math.asin(-cos(a))
        weights=axial(u)
        side=1 if sin(a)>0 else -1
        y=body(u,a)[1]
        lift=0
        gain=1
        if u<.135 and cos(a)>0:
            weights=blend(weights,"dentary",jaw_weight(u,y)*smooth(cos(a)*3))
        if .136<u<.213 and -.74<theta<.56:
            active=smooth((theta+.74)*7)*smooth((.56-theta)*7)
            j=min(range(5),key=lambda j:abs(gill(j,theta)-u))
            distance=u-gill(j,theta)
            ridge=exp(-((distance-.002)/.0026)**2)
            groove=exp(-((distance+.0009)/.0016)**2)
            lift=(.0016*ridge-.00135*groove)*active
            gain=1-.59*groove*active
            weights=blend(weights,slit(side,j),active*ridge)
        # A low paired ridge where the pectoral girdle meets the flank.
        lift+=.002*exp(-((u-.217)/.039)**2-((theta+.34)/.29)**2)
        point(body(u,a,lift),(gain,)*3,weights,atlas(u,k/n))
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
    # Glossy horizontal eye with a vertical pupil, raised brow and spiracle.
    for spiral in (False,True):
        ex,ez=(.1155,.013) if spiral else (.084,.011)
        width=(.0053 if spiral else .0122)*p["orbit"]
        height=(.0031 if spiral else .0078)*p["orbit"]
        iris=(.59,.411,.139)
        rim=tuple((v/255)**2.2 for v in p["ground"])
        rings=[(1.42,1.48,-.18,rim),(1.21,1.21,.11,tint(rim,.55)),(.95,.92,.21,(.028,.018,.012)),
              (.83,.78,.29,iris),(.61,.69,.38,tint(iris,1.24)),(.16,.64,.435,(.005,.009,.006)),(.001,.001,.50,(.004,.006,.003))]
        if spiral:rings=[rings[0],rings[1],(.8,.65,.18,(.045,.026,.012)),(.001,.001,.083,(.009,.006,.003))]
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
        if not far and not spiral:
            start=len(V)
            for r in (1,.01):
                for k in range(13):
                    a=k*pi/6
                    u=ex-(.11+.087*r*cos(a))*width
                    z=ez+(.3+.087*r*sin(a))*height
                    point((x(u),side*(cheek(u,z)+.53*height),z),(.91,.95,1),{"head":1})
            strip(start,13,2,side>0)
    # Five distinct openings, weighed to separate cartilage arches, never an operculum.
    for j in range(5):
        coords=detail(14,9,6)
        path=[];rads=[]
        for k in range(coords+1):
            t=k/coords
            theta=-.72+t*(1.26-.042*j)
            u=gill(j,theta)
            path.append(body(u,side*(theta+pi/2),.00046))
            rads.append(.00025+.00099*sin(pi*t))
        tube(path,rads,(.056,.024,.015),[{slit(side,j):1}]*len(path),detail(6,5,4))
    # Nasal openings and the sensory barbels peculiar to Poroderma.
    path=[]
    for k in range(15):
        a=k*pi/7
        u=.029+.004*cos(a)
        y=(.017+.006*sin(a))*p["snout"]
        path.append((x(u),side*y,ventral(u,y)-.00035))
    tube(path,[.00136]*len(path),(.097,.043,.026),[{"head":1}]*len(path),detail(6,5,4))
    if p["alar"]:
        path=[];rads=[]
        for k in range(13):
            t=k/12;u=.033+p["alar"]*t
            y=(.018+.004*sin(t*pi))*p["snout"]
            path.append((x(u),side*y,ventral(.033,y)-.014*sin(t*1.9)-.009*t))
            rads.append(.0029-.0026*t)
        tube(path,rads,(.66,.56,.413),[{"head":1}]*len(path),detail(7,5,4))
# Horseshoe-shaped ventral lips are articulated separately from the nasal region.
for lip in (-1,1):
    path=[];weights=[];rads=[]
    for k in range(33):
        q=(k-16)/16
        u=.056+.034*q*q+lip*.0021*(1-q*q)
        y=.029*q
        path.append((x(u),y,ventral(u,y)-.001))
        rads.append(.00135+.00072*(1-q*q))
        weights.append(blend({"head":1},"dentary",max(0,lip)*(1-q*q)))
    tube(path,rads,(.121,.053,.036) if lip<0 else (.49,.305,.205),weights,detail(8,6,4))
# Fleshy lobes lofted through curved elliptical sections. Blend the inset
# two rows with the moving trunk before the distal freedom of the fin.
fins=[]
for side in (-1,1):
    fins.append(("pectoral"+str(side),.19,.112,.099*p["lobe"],.079,side))
    fins.append(("pelvic"+str(side),.438,.078,.05*p["lobe"],.048,side))
fins.extend([("sickle",p["first"],.092,.048,.063*p["height"],0),
             ("rear",p["second"],.071,.033,.04*p["height"],0),
             ("anal",.61,.102,.047,-.038*p["height"],0)])
def socket(u,side,span):
    r,d,z=shape(u)
    return (x(u),side*r*.64,z+(.77*d*(1 if span>0 else -1) if not side else -.45*d))
for name,front,chord,sweep,span,side in fins:
    steps=detail(30,17,8)
    slices=detail(18,10,5)
    start=len(V)
    for row in range(slices+1):
        t=row/slices
        k=sqrt(1-.999*t**3)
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
            # Advance the fin UV with height instead of stretching one flank
            # texel from socket to tip. Longitudinal pyjama bands end on the flank.
            v=.23+.13*t+.059*sin(a) if side else .44+.109*t+.026*sin(a) if span>0 else .16+.035*sin(a)
            if p["style"]=="band" and not side and span>0:
                v=.465+.019*t+.009*sin(a)
            if side<0:v=1-v
            weight=blend(axial(base),name,smooth(t/.48))
            gain=.87+.11*sin(a)+.16*t
            point((x(u),y,z),(gain,)*3,weight,atlas(u,v))
    strip(start,steps+1,slices+1,side<0 if side else span>0)
    F.append(tuple(range(len(V)-steps-1,len(V)-1)))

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
arm=b.data.armatures.new("Scyliorhinidae")
rig=b.data.objects.new("Benthic",arm)
b.context.collection.objects.link(rig)
b.context.view_layer.objects.active=rig
b.ops.object.mode_set(mode="EDIT")
def add(name,origin,end,parent=None):
    a=arm.edit_bones.new(name);a.head=metric(origin);a.tail=metric(end)
    if parent:a.parent=arm.edit_bones[parent]
    obj.vertex_groups.new(name=name)
def spine(u):return (x(u),0,max(0,u-.765)*.232*p["tail"])
for i,(name,start,end) in enumerate(links):
    add(name,spine(start),spine(end),links[i-1][0] if i else None)
add("head",spine(.183),spine(.005),"thorax")
add("dentary",(x(.104),0,-.016),(x(.056),0,-.024),"head")
for side in (-1,1):
    for j in range(5):
        u=gill(j,0)
        r=shape(u)[0]
        add(slit(side,j),(x(u-.007),side*.92*r,0),(x(u+.006),side*r,0),"head")
for name,front,chord,sweep,span,side in fins:
    base=front+chord*.5
    pos=socket(base,side,span)
    target=(pos[0]-sweep,pos[1]+side*span,pos[2]+(-.017 if side else span))
    add(name,pos,target,max(axial(base),key=axial(base).get))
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
for action,gain in enumerate([.96,1,.084,.27,.37]):
    for k in range(0,49,2):
        phase=k*pi/24
        frame=action*50+k+1
        for i,(name,_,_) in enumerate(links):
            angle=(.079,.098,.152,.201,.247,.251,.240,.189)[i]
            key(name,(0,0,1),gain*p["drive"]*angle*sin(phase-i*.79),frame)
        key("head",(0,0,1),-.051*gain*sin(phase+.32),frame)
        key("dentary",(0,1,0),(.125 if action==3 else .017)*(1+sin(phase*2)),frame)
        for side in (-1,1):
            for j in range(5):
                key(slit(side,j),(0,0,1),-side*.089*(1+sin(phase*2-.62-j*.32)),frame)
        for i,(name,_,_,_,_,side) in enumerate(fins):
            if side:
                key(name,(1,.18,0),side*((.05+.139*gain)*sin(phase-i*.32)+(.163 if action==3 else 0)),frame)
            else:
                key(name,(1,.43,0),.093*gain*sin(phase-i*.85),frame)
b.context.scene.frame_end=249
path=os.path.abspath(os.path.join(os.environ["ASSET_OUT"],asset+("" if near else "-"+lod)+".glb"))
b.ops.export_scene.gltf(filepath=path,export_format="GLB",export_yup=True,export_vertex_color="ACTIVE")
