"""Compact horned quadruped. Positive X forward, Z vertical."""
import bpy as b,sys,os,math,random
from pathlib import Path
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector as V,Matrix,Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from ceratopsians import profiles
from cavity import bake
p=dict(profiles())[os.environ["BIRD"]]
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
asset=p["asset"]
length=p["length"]
lod=os.environ["LOD"]
level=["near","mid","far"].index(lod)
rng=random.Random(p["seed"])
def detail(a,b,c):return [a,b,c][level]
def smooth(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)
def shade(c,k):return tuple(min(1,max(0,x*k)) for x in c)
def mix(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
def weights(a,b,t):
    return {a:1} if a==b else {a:1-t,b:t}
def chain(q,keys):
    for (u,a),(v,c) in zip(keys,keys[1:]):
        if q<=v:return weights(a,c,smooth((q-u)/(v-u)))
    return {keys[-1][1]:1}
def combine(a,c,t):
    d={k:w*(1-t) for k,w in a.items()}
    for k,w in c.items():d[k]=d.get(k,0)+w*t
    return d
black=(.007,.005,.003)
horn=(.115,.062,.033)
ivory=(.829,.738,.539)
pelage=p["coat"]
skin=p["face"]
sideNames=[(1,"_L"),(-1,"_R")]
vertices=[];faces=[];uvs=[];colors=[];groups=[]
neutral=(.006,.012)
if level==2:
    image=b.data.images.load(os.path.abspath("generated/"+asset+"-mid-color.png"))
    pixels=image.pixels[:]
def vert(point,color,joint,uv=neutral):
    if level==2 and uv!=neutral:
        k=4*(int(uv[0]*256)+256*int(uv[1]*128))
        color=tuple(c*v for c,v in zip(color,pixels[k:k+3]))
    vertices.append(V(point)*length)
    groups.append({joint:1} if isinstance(joint,str) else joint)
    colors.append((*color,1))
    uvs.append(uv)
def grid(start,rows,cols,reverse=False):
    for j in range(rows-1):
        for i in range(cols-1):
            a=start+j*cols+i
            f=(a,a+1,a+1+cols,a+cols)
            faces.append(f[::-1] if reverse else f)
def tube(points,radii,color,joints,n=9):
    start=len(vertices)
    pts=list(map(V,points))
    for j,point in enumerate(pts):
        axis=(pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)]).normalized()
        y=axis.cross(V((0,0,1)) if abs(axis.z)<.87 else V((0,1,0))).normalized()
        z=axis.cross(y)
        for k in range(n+1):
            a=k*2*pi/n
            vert(point+(y*cos(a)+z*sin(a))*radii[j],shade(color,.783+.165*cos(a)),joints[j])
    grid(start,len(pts),n+1)
    faces.append(tuple(range(start,start+n))[::-1])
    faces.append(tuple(range(len(vertices)-n-1,len(vertices)-1)))
bones={}
def add(name,parent,a,c):
    bones[name]=(parent,V(a),V(c))
def oval(pos,radii,c,joint,n):
    k=len(vertices);m=max(n//2,4)
    for i in range(m+1):
        t=pi*(.0001+.9998*i/m)
        for j in range(n+1):
            a=2*pi*j/n
            vert(pos+V((radii[0]*sin(t)*cos(a),radii[1]*sin(t)*sin(a),radii[2]*cos(t))),shade(c,.89+.105*cos(t)),joint)
    grid(k,m+1,n+1,True)
A=p["ankle"];rim=p["rim"];orbit=p["orbit"]
add("body",None,(-.125,0,A),(.153,0,A))
add("nape","body",(.131,0,A),(.215,0,.25))
add("atlas","nape",(.215,0,.25),(.275,0,.264))
add("head","atlas",(.275,0,.264),(.466,0,.177))
add("mandible","head",(.297,0,.218),(.455,0,.172))
for k in range(4):
    x=-.134-.099*k
    add("tail"+str(k+1),"tail"+str(k) if k>0 else "body",(x,0,A+.032),(x-.099,0,A+.032))
# C1 section loft from tail through muzzle. Separate horn sheath and movable dentary.
stations=[
(-.531,.001,.002,A-.077),(-.473,.009,.014*p["tail"],A-.059),(-.358,.021,.026*p["tail"],A-.019),
(-.242,.039,.044,A+.011),(-.168,.071,.067,A+.022),(-.102,.096,.091,A+.026),
(-.014,.108,.108,A+.008),(.06,.107,.108,A-.001),(.125,.088,.097,A-.011),
(.167,.072,.077,A-.008),(.213,.058,.066,.243),(.249,.063,.067,.255),
(.283,orbit*1.06,.079,.26),(.321,orbit,.085,.254),(.354,orbit*.85,.068,.247),
(.389,.047,.048,.244),(.416,.037,.041,.236),(.443,.033,.033,.219),(.461,.022,.022,.204),(.469,.001,.004,.179)]
def profile(x):
    i=next((i for i in range(len(stations)-1) if x<=stations[i+1][0]),len(stations)-2)
    a,c=stations[i:i+2];d,e=stations[max(0,i-1)],stations[min(i+2,len(stations)-1)]
    t=(x-a[0])/(c[0]-a[0])
    def cubic(k):
        left=(c[k]-d[k])/(c[0]-d[0])
        right=(e[k]-a[k])/(e[0]-a[0])
        return a[k]+(c[k]-a[k])*smooth(t)+t*(1-t)*(c[0]-a[0])*(left*(1-t)-right*t)
    girth=1+(p["girth"]-1)*smooth((x+.26)/.133)*smooth((.213-x)/.068)
    return cubic(1)*girth,cubic(2)*girth,cubic(3)
def axial(x):
    return chain(x,[(-.469,"tail4"),(-.375,"tail3"),(-.279,"tail2"),(-.18,"tail1"),(-.086,"body"),(.115,"body"),(.183,"nape"),(.24,"atlas"),(.285,"head")])
def pattern(x,t):
    dorsal=.65+.15*sin(p["band"]*x*5+2*cos(4*t))+.26*cos(t)
    c=mix(pelage,skin,smooth((x-.192)/.087))
    c=mix(c,(.595,.403,.224),smooth((cos(t)-.31)/.59)*.83)
    c=mix(c,rim,.45*exp(-((x-.336)/.051)**2-((cos(t)+.21)/.35)**2))
    return shade(c,dorsal+.32)
n=detail(52,31,20);m=detail(115,75,49)
start=len(vertices)
for i in range(m+1):
    x=i/m-.531
    w,h,z=profile(x)
    for j in range(n+1):
        t=2*pi*j/n
        point=(x,w*sin(t),z-h*cos(t))
        c=pattern(x,t)
        if x>.43:c=mix(c,horn,smooth((x-.433)/.016))
        vert(point,c,axial(x),(.038+.757*i/m,.018+.971*j/n))
grid(start,m+1,n+1)
# Beak, deep tooth-bearing cheeks and ventral throat pouch.
start=len(vertices);n=detail(26,18,12);m=detail(24,15,10)
for j in range(m+1):
    u=j/m;x=.264+.199*u
    width=(.023+.031*sin(u*pi)**.682)*(.86+.24*p["jaw"])
    bottom=.031*p["jaw"]*(.64+.79*sin(u*pi))
    for i in range(n+1):
        t=i*2*pi/n
        k=.89+.11*sin(18*u)
        z=.205-.024*u+.014*max(0,-cos(t))-bottom*max(0,cos(t))
        vert((x,width*sin(t)*sqrt(1-u**4),z),shade(mix(skin,horn,smooth((u-.76)/.13)),k),"mandible",(.628+.161*u,.05+.933*i/n))
grid(start,m+1,n+1)
for s,side in sideNames:
    tube([(.363,s*.051,.197),(.401,s*.038,.19),(.441,s*.024,.185),(.462,0,.18)],[.0017,.0023,.002,.001],black,["head"]*4,7)
    oval(V((.422,.031*s,.25)),(.008,.005,.006),black,"head",detail(12,9,7))
    eye=V((.343,orbit*.888*s,.276))
    for j,(r,c) in enumerate([(.018,skin),(.013,black),(.0104,(.525,.216,.037)),(.0065,black),(.0019,ivory)]):
        oval(eye+V((j*.00087,j*.00251*s,.004 if j==4 else 0)),(r,r*.715,r),c,"head",detail(19,13,8))
    tube([eye+V((-.022,0,.012)),eye+V((-.006,.003*s,.022)),eye+V((.022,-.004*s,.01))],[.008,.012,.002],skin,["head"]*3,detail(14,9,6))
    tube([(.289,.048*s,.223),(.284,s*(orbit+.009),.206),(.269,s*(orbit+p["cheek"]),.195)],[.021,.016,.001],shade(ivory,.55),["head"]*3,detail(16,11,7))
    if p["brow"]:
        points=[(.316+.087*u*u,s*(.041+u*.027),.308+p["brow"]*u) for u in [j/12 for j in range(13)]]
        tube(points,[.026*(1-j/12)**.8+.00045 for j in range(13)],(.528,.409,.266),["head"]*13,detail(20,14,9))
    # A continuous thick frill cross section, mirrored about the midline.
    name="squamosal"+side
    add(name,"head",(.267,0,.281),(.175,s*p["flare"],.284+p["frill"]))
    m=detail(31,18,11);n=detail(17,11,7)
    start=len(vertices)
    for i in range(m+1):
        u=i/m;a=1.89*u
        for j in range(n*2+1):
            v=sin(j*pi/(2*n))
            h=cos(j*pi/(2*n))
            curve=1+.07*sin(7*a)*sin(2*a)+.019*cos(33*a)
            z=.27+(.049+(p["frill"]-.019)*v)*cos(a)*curve
            x=.284-(.093+.29*p["frill"])*v+.023*u+.016*h
            y=s*sin(a)*(.059+(p["flare"]-.059)*v)*curve
            w=weights("head",name,smooth(v/.83)*smooth(u/.2))
            mark=exp(-((u-.381)/.139)**2-((v-.739)/.144)**2)
            c=mix(skin,rim,.12+.6*mark+.28*smooth((v-.81)/.18))
            vert((x,y,z),shade(c,.946+.114*cos(17*a)) ,w,(.807+.186*u,.047+.943*v))
    grid(start,m+1,2*n+1,s<0)
if p["nose"]:
    tube([(.388,0,.273),(.391,0,.287),(.394,0,.279+p["nose"])],[.018,.014,.006],skin,["head"]*3,detail(17,12,8))
# Columnar hindlimbs carry the pelvis. Slightly abducted elbows bracket
# the chest. Front manus has five digits but only three projecting nails.
limbs={}
for s,_ in sideNames:
    for fore in [True,False]:
        limb=("fore" if fore else "hind")+str(s)
        root=V((.127 if fore else -.119,.062*s,A+.014))
        knee=V((.085 if fore else -.067,(.114 if fore else .089)*s,.141))
        wrist=V((.137 if fore else -.144,(.106 if fore else .086)*s,.052/length))
        toe=wrist+V((.03,0,.012-wrist.z))
        end=toe+V((.031,0,-.007))
        limbs[limb]=[root,knee,wrist,toe,end]
        keys=[limb,limb+"L",limb+"Foot",limb+"Digits"]
        for i,key in enumerate(keys):
            add(key,keys[i-1] if i else "body",limbs[limb][i],limbs[limb][i+1])
        m=detail(26,16,10);n=detail(23,15,9)
        start=len(vertices)
        for i in range(m+1):
            t=2*i/m
            c=root.lerp(knee,t) if t<=1 else knee.lerp(wrist,t-1)
            c.z+=.047*(1-smooth(t/.4))
            r=(.058 if fore else .072)*(1-.52*smooth(t/1.21))*(1-.35*smooth((t-1.39)/.52))
            r*=.971+.109*sin(7*t)+.031*cos(23*t)
            w=chain(t,[(0,"body"),(.48,limb),(1.24,limb+"L"),(2,limb+"Foot")])
            for j in range(n+1):
                a=j*2*pi/n
                pt=c+V((r*cos(a),.786*r*sin(a),.004*cos(2*a)))
                vert(pt,shade(pelage,.627+.23*cos(2*t+a)),w,(.051+.193*i/m,.013+.971*j/n))
        grid(start,m+1,n+1,True)
        oval(wrist+V((.015,0,.015-wrist.z)),(.043,.029,.0144),shade(pelage,.59),limb+"Foot",detail(19,14,9))
        count=5 if fore else 4
        for i in range(count):
            d=i-(count-1)/2
            pos=toe+V((.011-.006*d*d,s*d*.012,-.003))
            oval(pos,(.022,.008,.009),skin,limb+"Digits",detail(11,9,6))
            if not fore or i<3:
                oval(pos+V((.018,.001*s*d,-.002)),(.009,.0071,.0067),horn,limb+"Digits",detail(10,7,5))
mesh=b.data.meshes.new(asset)
mesh.from_pydata(vertices,[],faces);mesh.update()
obj=b.data.objects.new(asset,mesh);scene.collection.objects.link(obj)
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(colors):attr.data[i].color=c
bake(mesh,attr,.013*length,.42)
uv=mesh.uv_layers.new(name="Crown")
for loop in mesh.loops:uv.data[loop.index].uv=uvs[loop.vertex_index]
for polygon in mesh.polygons:polygon.use_smooth=True
mat=b.data.materials.new("Scales")
mat.use_nodes=True;mat.use_backface_culling=False
nt=mat.node_tree
shader=nt.nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value=.62
vc=nt.nodes.new("ShaderNodeVertexColor");vc.layer_name="Color"
nt.links.new(vc.outputs[0],shader.inputs[0])
mesh.materials.append(mat)
if level<2:
    def texture(suffix):
        path="generated/"+asset+("-" if not level else "-mid-")+suffix+".png"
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
arm=b.data.armatures.new("Neoceratopsia")
rig=b.data.objects.new("Crown",arm)
scene.collection.objects.link(rig)
b.context.view_layer.objects.active=rig
b.ops.object.mode_set(mode="EDIT")
for name,(parent,origin,tip) in bones.items():
    joint=arm.edit_bones.new(name);joint.head=origin*length;joint.tail=tip*length
    if parent:joint.parent=arm.edit_bones[parent]
    obj.vertex_groups.new(name=name)
b.ops.object.mode_set(mode="OBJECT")
for j,w in enumerate(groups):
    for key,value in w.items():
        if value>0:obj.vertex_groups[key].add([j],value,"REPLACE")
obj.parent=rig
obj.modifiers.new("Skin","ARMATURE").object=rig
# Build every pose in anatomical space, then solve hierarchy-local transforms.
bind={n:a.matrix_local.copy() for n,a in arm.bones.items()}
def deform(name,a,c):
    _,root,tip=bones[name]
    q=(tip-root).rotation_difference(c-a)
    return Matrix.Translation(a*length)@q.to_matrix().to_4x4()@Matrix.Translation(-root*length)
def about(point,axis,angle):
    center=V(point)*length
    return Matrix.Translation(center)@Matrix.Rotation(angle,4,axis)@Matrix.Translation(-center)
scene.render.fps=30
for frame in range(249):
    D={name:Matrix.Identity(4) for name in bones}
    window=frame//50
    t=min(1,frame%50/48); a=2*pi*t
    moving=window in [0,1]
    chew=window>=3
    reach=(smooth(t/.331)*smooth((1-t)/.345) if chew else 0)
    sway=.006*sin(a) if moving else 0
    bounce=.005*(1-cos(2*a)) if moving else .0027*sin(a)
    D["body"]=Matrix.Translation(V((0,sway,bounce))*length)
    # Solve pitch analytically using the beak's distance from shoulder.
    pitch=(math.acos(0) - math.acos((.238-(.105/length if window==3 else .004))/.311)-.193)*reach
    pitch+=.025*sin(a)*(1-reach)
    D["nape"]=D["body"]@about((.161,0,.238),"Y",pitch*.41)
    D["atlas"]=D["body"]@about((.161,0,.238),"Y",pitch*.78)
    D["head"]=D["body"]@about((.161,0,.238),"Y",pitch)@about((.283,0,.263),"Z",.047*sin(a)*(1-reach))
    for _,side in sideNames:D["squamosal"+side]=D["head"]
    D["mandible"]=D["head"]@about((.298,0,.209),"Y",reach*(.032+.029*sin(4*a)))
    for i in range(1,5):
        D["tail"+str(i)]=D["tail"+str(i-1) if i>1 else "body"]@about((-.134-.099*(i-1),0,A),"Z",(.052 if moving else .026)*sin(a-.63*i))
    for limb,(root,knee,wrist,toe,end) in limbs.items():
        q=(t-(.75 if limb.startswith("fore")==("-" in limb) else .25))%1
        move=(-.25+smooth(2*q-1)-(q-.5)) if q>.5 else .25-q
        dx=p["stride"]/length*move if moving else 0
        lift=.047*sin(pi*(2*q-1))**2 if moving and q>.5 else 0
        shift=V((dx,0,lift))
        R=root+V((0,sway,bounce))
        K=knee+V((dx*.51+(1 if limb.startswith("hind") else -1)*lift*.52,0,lift*.43))
        D[limb]=deform(limb,R,K)
        D[limb+"L"]=deform(limb+"L",K,wrist+shift)
        D[limb+"Foot"]=Matrix.Translation(shift*length)
        D[limb+"Digits"]=D[limb+"Foot"]@about(toe,"Y",lift*3.94)
    for name,(parent,_,_) in bones.items():
        local=bind[name].inverted()@(D[parent].inverted() if parent else Matrix.Identity(4))@D[name]@bind[name]
        pos,rot,_=local.decompose()
        joint=rig.pose.bones[name]
        joint.rotation_mode="QUATERNION"
        if frame:rot.make_compatible(joint.rotation_quaternion)
        joint.location=pos;joint.rotation_quaternion=rot
        for path in ("location","rotation_quaternion"):joint.keyframe_insert(path,frame=frame)
scene.frame_start=0;scene.frame_end=248;scene.frame_set(0)
path=Path(os.environ["ASSET_OUT"])/(asset+("" if not level else "-"+lod)+".glb")
b.ops.export_scene.gltf(filepath=str(path.resolve()),export_format="GLB",export_yup=True,export_vertex_color="ACTIVE")
