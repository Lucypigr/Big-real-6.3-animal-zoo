"""Broad armoured torso, mobile caudal base, interlocked handle and club. Positive X forward, Z vertical."""
import bpy as b,sys,os,math,random
from pathlib import Path
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector as V,Matrix,Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from ankylosaurs import profiles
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
# Keep the shared feeding landmark. Short neck tucked between cervical half-rings.
shoulder=p["fore"]
add("body",None,(-.107,0,A),(.161,0,shoulder))
add("nape","body",(.161,0,shoulder),(.223,0,.231))
add("cervical","nape",(.223,0,.231),(.285,0,.227))
add("atlas","cervical",(.285,0,.227),(.356,0,.218))
add("head","atlas",(.356,0,.218),(.466,0,.177))
add("mandible","head",(.369,0,.193),(.459,0,.176))
def tailZ(x):
    return A-.012-.086*smooth((-x-.127)/.262)
for k in range(4):
    x=-.129-.043*k
    add("tail"+str(k+1),"tail"+str(k) if k else "body",(x,0,tailZ(x)),(x-.043,0,tailZ(x-.043)))
add("handle","tail4",(-.301,0,tailZ(-.301)),(-.438,0,tailZ(-.438)))
add("club","handle",(-.438,0,tailZ(-.438)),(-.531,0,tailZ(-.531)))
for sign,side in sideNames:
    add("scapula"+side,"body",(.139,.1*sign,shoulder),(.136,.129*sign,shoulder+.064))
    add("yoke"+side,"nape",(.247,0,.266),(.247,.093*sign,.232))
    add("squamosal"+side,"head",(.379,.036*sign,.231),(.342,.071*sign,.248))
stations=[
(-.531,.002,.002,tailZ(-.531)),(-.506,.025,.021,tailZ(-.506)),(-.48,.036,.025,tailZ(-.48)),
(-.442,.018,.018,tailZ(-.442)),(-.375,.014,.017,tailZ(-.375)),(-.298,.025,.031,tailZ(-.298)),
(-.24,.047,.049,tailZ(-.24)),(-.191,.081,.069,A-.011),(-.13,.124,.085,A-.004),
(-.052,.154,.096,A-.009),(.064,.167,.103,.5*(A+shoulder)-.007),
(.144,.145,.095,shoulder+.003),(.205,.111,.083,shoulder+.015),(.233,.092,.068,.219),
(.27,.079,.061,.217),(.31,.069,.049,.211),(.34,.061,.043,.208),
(.362,orbit,.044,.213),(.397,orbit*.928,.038,.213),(.422,orbit*.799,.034,.208),
(.443,.034,.027,.203),(.455,.031,.021,.198),(.466,.023,.014,.192),(.469,.001,.0008,.18)]
def profile(x):
    i=next((i for i in range(len(stations)-1) if x<=stations[i+1][0]),len(stations)-2)
    a,c=stations[i:i+2];d,e=stations[max(0,i-1)],stations[min(i+2,len(stations)-1)]
    t=(x-a[0])/(c[0]-a[0])
    def cubic(k):
        left=(c[k]-d[k])/(c[0]-d[0])
        right=(e[k]-a[k])/(e[0]-a[0])
        return a[k]+(c[k]-a[k])*smooth(t)+t*(1-t)*(c[0]-a[0])*(left*(1-t)-right*t)
    girth=1+(p["girth"]-1)*smooth((x+.26)/.133)*smooth((.213-x)/.068)
    return cubic(1)*girth,cubic(2)*(1+.43*(girth-1)),cubic(3)
def axial(x):
    return chain(x,[(-.441,"club"),(-.406,"handle"),(-.322,"handle"),(-.286,"tail4"),
        (-.237,"tail3"),(-.194,"tail2"),(-.15,"tail1"),(-.105,"body"),(.16,"body"),
        (.231,"nape"),(.279,"cervical"),(.321,"atlas"),(.352,"head")])
def pattern(x,t):
    dorsal=.65+.15*sin(p["band"]*x*5+2*cos(4*t))+.26*cos(t)
    c=mix(pelage,skin,smooth((x-.192)/.087))
    c=mix(c,(.595,.403,.224),smooth((cos(t)-.31)/.59)*.83)
    c=mix(c,rim,.45*exp(-((x-.398)/.026)**2-((cos(t)+.21)/.35)**2))
    return shade(c,dorsal+.32)
n=detail(56,32,20);m=detail(161,86,50)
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
# Wide dentary, keratin clipping edge and small lateral eyes.
start=len(vertices);n=detail(27,15,10);m=detail(26,12,7)
for j in range(m+1):
    u=j/m;x=.335+.129*u
    width=(.038+.017*sin(u*pi)**.682)*orbit/.061
    for i in range(n+1):
        t=i*2*pi/n
        z=.189-.009*u+.009*max(0,-cos(t))-(.013+.009*sin(pi*u))*max(0,cos(t))
        vert((x,width*sin(t)*sqrt(1-u**4),z),mix(skin,horn,smooth((u-.76)/.13)),"mandible",(.628+.161*u,.05+.933*i/n))
grid(start,m+1,n+1)
for sign,side in sideNames:
    tube([(.376,sign*orbit*.88,.188),(.411,sign*orbit*.87,.187),(.447,sign*.032,.182),(.464,0,.18)],[.001,.0016,.0014,.0006],black,["head"]*4,7)
    oval(V((.442,.032*sign,.214)),(.005,.003,.0038),black,"head",detail(14,10,7))
    eye=V((.397,orbit*.893*sign,.226))
    for j,(r,c) in enumerate([(.009,skin),(.0064,black),(.0054,(.626,.283,.05)),(.0031,black),(.0012,ivory)]):
        oval(eye+V((j*.0003,j*.00132*sign,.002 if j==4 else 0)),(r,r*.69,r),c,"head",detail(20,12,8))
    tube([eye+V((-.014,0,.007)),eye+V((-.004,.001*sign,.012)),eye+V((.012,-.003*sign,.005))],[.004,.006,.001],skin,["head"]*3,detail(12,8,6))
    # Upper and lower temporal horns project caudally from a wide skull.
    for low in (False,True):
        hornRoot=V((.375,sign*.047,.193 if low else .236))
        axis=V((-p["cheek"]*(.54 if low else 1),sign*(.023 if low else .028),-.021 if low else .008))
        tube([hornRoot+axis*t for t in (0,.31,.68,1)],[.021,.016,.009,.00041],shade(rim,.57),["squamosal"+side]*4,detail(16,11,7))

    # The knob is a pair of asymmetric broad, low osteoderms, fused on the midline.
    n=detail(25,16,10);m=detail(17,11,7)
    start=len(vertices)
    for j in range(m+1):
        angle=pi*(.001+.998*j/m)
        x=-.48+p["shank"]*cos(angle)
        for i in range(n+1):
            u=i*2*pi/n
            radial=sin(angle)**(.65 if asset=="ankylosaurus" else .92)
            ridge=1+.089*cos(4*u)+.044*sin(9*angle+2*u)
            pt=(x,sign*p["club"]*(.382+.611*radial*cos(u)*ridge),
                tailZ(x)+.03*radial*sin(u)*ridge)
            vert(pt,shade(rim,.581+.208*sin(u)+.071*sin(12*angle)),"club",(.825+.158*j/m,.07+.89*i/n))
    grid(start,m+1,n+1,sign<0)

# Scutes lofted on a tangent frame at each section. A central longitudinal
# keel rises above a lower scalloped base and inclines toward the tail.
def scute(x,y,z,angle,rx,ry,height,lean,joint,tint):
    start=len(vertices)
    normal=V((0,sin(angle),cos(angle)))
    tangent=V((0,cos(angle),-sin(angle)))
    center=V((x,y,z))
    n=detail(12,8,6);m=detail(6,4,3)
    for i in range(m+1):
        t=i/m
        radius=.022+(1-t**1.98)**.717
        for j in range(n+1):
            u=j*2*pi/n
            circ=radius*(.962+.054*cos(6*u))
            keel=1-.47*abs(sin(u))*radius
            point=center+V((rx*circ*cos(u)-lean*t,0,0))+tangent*(ry*circ*sin(u))+normal*(height*keel*t-.003)
            c=mix(pelage,rim,smooth(t)*.91)
            vert(point,shade(c,tint*(.89+.081*cos(5*u)+.055*sin(12*t))),joint,(.824+.164*j/n,.059+.907*t))
    grid(start,m+1,n+1)
    faces.append(tuple(range(start,start+n))[::-1])
    faces.append(tuple(range(len(vertices)-n-1,len(vertices)-1)))
for sign,side in sideNames:
    for i in range(4):
        x=.361+i*.02
        w,h,z=profile(x)
        for j in range(2):
            a=sign*(.259+j*.612)
            scute(x,w*sin(a),z+h*cos(a),a,.014,.016,.012,.005,"head",.86)
    # Two cervical half-rings. Each lateral half follows the turn of the neck.
    for i,x in enumerate([.246,.291]):
        w,h,z=profile(x)
        band="yoke"+side if not i else "cervical"
        arc=[V((x,sign*w*sin(j*.14),z+h*cos(j*.14))) for j in range(13)]
        tube(arc,[.011]*13,shade(pelage,1.17),[band]*13,detail(14,9,6))
        for j in range(3):
            a=sign*(.271+.531*j)
            scute(x,w*sin(a),z+h*cos(a),a,.022,.026,p["keel"]+.014,.014,band,1.031)
    for i in range(p["rows"]):
        x=.197-.376*i/(p["rows"]-1)
        w,h,z=profile(x)
        for j in range(5):
            a=sign*(.151+.291*j+.043*(i%2))
            edge=j==4
            joint="scapula"+side if edge and .094<x<.184 else axial(x)
            offset=(.013*(j%2)+.004*sin(j*4+i*3))*sin(pi*i/(p["rows"]-1))
            w,h,z=profile(x+offset)
            scute(x+offset,w*sin(a),z+h*cos(a),a,(.199+.022*cos(j+i))/p["rows"],.019+.006*cos(a),
                  p["thorn"]+.012 if edge else p["keel"]*(1+.19*sin(i*1.31)+.21*cos(4*j)),
                  p["thorn"]*.82 if edge else .009,joint,rng.uniform(.749,1.127))
    # Lateral ridges on the handle remain rigid as the mobile tail base swings.
    for i in range(9):
        x=-.206-.026*i
        w,h,z=profile(x)
        for j in range(2 if i<4 else 1):
            a=sign*(1.37 if not j else .544)
            scute(x,w*sin(a),z+h*cos(a),a,.015,.009,p["fin"]*(1-.039*i),.015,axial(x),1.04)
# Low, widely planted stance, large lateral elbow and a short metatarsus.
limbs={}
for s,_ in sideNames:
    for fore in [True,False]:
        limb=("fore" if fore else "hind")+str(s)
        root=V((.168 if fore else -.118,.091*s,(shoulder if fore else A)+.014))
        knee=V((.123 if fore else -.091,(.128 if fore else .126)*s,.106 if fore else .131))
        wrist=V((.174 if fore else -.128,(.113 if fore else .118)*s,.026))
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
            r=(.058 if fore else .071)*(1-.52*smooth(t/1.21))*(1-.35*smooth((t-1.39)/.52))
            r*=.971+.109*sin(7*t)+.031*cos(23*t)
            w=chain(t,[(0,"body"),(.48,limb),(1.24,limb+"L"),(2,limb+"Foot")])
            for j in range(n+1):
                a=j*2*pi/n
                pt=c+V((r*cos(a),.882*r*sin(a),.004*cos(2*a)))
                vert(pt,shade(pelage,.627+.23*cos(2*t+a)),w,(.051+.193*i/m,.013+.971*j/n))
        grid(start,m+1,n+1,True)
        oval(wrist+V((.006,0,.017-wrist.z)),(.029,.025,.0166),shade(pelage,.39),limb+"Foot",detail(19,14,9))
        count=5 if fore else 3
        for i in range(count):
            d=i-(count-1)/2
            pos=toe+V((.011-.006*d*d,s*d*(.011 if fore else .015),-.003))
            oval(pos,(.018,.0075 if fore else .009,.009),shade(skin,.73),limb+"Digits",detail(11,9,6))
            if not fore or i<2:
                oval(pos+V((.018,.001*s*d,-.002)),(.01,.0071,.0067),shade(horn,.64),limb+"Digits",detail(10,7,5))
mesh=b.data.meshes.new(asset)
mesh.from_pydata(vertices,[],faces);mesh.update()
obj=b.data.objects.new(asset,mesh);scene.collection.objects.link(obj)
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(colors):attr.data[i].color=c
bake(mesh,attr,.013*length,.42)
uv=mesh.uv_layers.new(name="Club")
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
arm=b.data.armatures.new("Ankylosauridae")
rig=b.data.objects.new("Club",arm)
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
    pitch=(math.asin((.238-(.105/length if window==3 else .002))/math.hypot(.308,.058))-math.atan2(.058,.308))*reach
    pitch+=.025*sin(a)*(1-reach)
    D["nape"]=D["body"]@about((.161,0,.238),"Y",pitch*.237)
    D["cervical"]=D["body"]@about((.161,0,.238),"Y",pitch*.52)
    D["atlas"]=D["body"]@about((.161,0,.238),"Y",pitch*.78)
    D["head"]=D["body"]@about((.161,0,.238),"Y",pitch)@about((.354,0,.218),"Z",.047*sin(a)*(1-reach))
    for s,side in sideNames:D["scapula"+side]=D["body"]@about((.116,.074*s,shoulder+.022),"Y",s*.103*sin(a)*moving)
    for sign,side in sideNames:
        D["squamosal"+side]=D["head"]
        D["yoke"+side]=D["body"]@about((.161,0,.238),"Y",pitch*.43)
    D["mandible"]=D["head"]@about((.369,0,.193),"Y",reach*(.032+.029*sin(4*a)))
    for i in range(1,5):
        D["tail"+str(i)]=D["tail"+str(i-1) if i>1 else "body"]@about((-.129-.043*(i-1),0,A),"Z",p["sweep"]*(.069 if moving else .024)*sin(a-.63*i))
    D["handle"]=D["tail4"]@about((-.301,0,tailZ(-.301)),"Z",.013*sin(a-2.5))
    D["club"]=D["handle"]
    for limb,(root,knee,wrist,toe,end) in limbs.items():
        q=(t-(.74 if limb.startswith("fore")==("-" in limb) else .24)+(.038 if limb.startswith("fore") else 0))%1
        move=(-.25+smooth(2*q-1)-(q-.5)) if q>.5 else .25-q
        dx=p["stride"]/length*move if moving else 0
        lift=.036*sin(pi*(2*q-1))**2 if moving and q>.5 else 0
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
