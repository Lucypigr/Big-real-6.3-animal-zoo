"""Paired osteoderms and articulated thagomizer. Positive X forward, Z vertical."""
import bpy as b,sys,os,math,random
from pathlib import Path
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector as V,Matrix,Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from stegosaurs import profiles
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
# The beak preserves the project's grazing landmark but the skull is short,
# carried by a long sloping cervical series ahead of the low forelimbs.
shoulder=p["fore"]
add("body",None,(-.107,0,A),(.161,0,shoulder))
add("nape","body",(.161,0,shoulder),(.223,0,.231))
add("cervical","nape",(.223,0,.231),(.285,0,.227))
add("atlas","cervical",(.285,0,.227),(.356,0,.218))
add("head","atlas",(.356,0,.218),(.466,0,.177))
add("mandible","head",(.369,0,.193),(.459,0,.176))
def tailZ(x):
    return A+.01-.107*smooth((-x-.105)/.396)+.026*smooth((-x-.364)/.156)
for k in range(7):
    x=-.116-.059*k
    add("tail"+str(k+1),"tail"+str(k) if k else "body",(x,0,tailZ(x)),(x-.059,0,tailZ(x-.059)))
for sign,side in sideNames:
    add("scapula"+side,"body",(.108,.069*sign,shoulder-.023),(.116,.074*sign,shoulder+.071))
stations=[
(-.531,.001,.002,tailZ(-.531)),(-.473,.011,.013,tailZ(-.473)),(-.363,.021,.025,tailZ(-.363)),
(-.247,.037,.043,tailZ(-.247)),(-.164,.074,.077,A+.011),(-.095,.099,.105,A+.012),
(-.031,.112,.127,A-.012),(.046,.113,.124,.5*(A+shoulder)-.013),
(.112,.092,.102,shoulder+.011),(.165,.067,.077,shoulder+.009),
(.202,.048,.058,.237),(.246,.036,.045,.231),(.298,.031,.034,.22),
(.347,orbit*.85,.031,.214),(.374,orbit*.999,.039,.214),(.397,orbit*.918,.037,.213),
(.423,.026,.028,.207),(.438,.022,.024,.202),(.451,.024,.018,.198),(.465,.016,.012,.191),(.469,.001,.0008,.18)]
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
    return chain(x,[(-.146-.059*i,"tail"+str(i+1)) for i in range(6,-1,-1)]+[
        (-.077,"body"),(.138,"body"),(.192,"nape"),(.255,"cervical"),(.319,"atlas"),(.366,"head")])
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
# Narrow dentary, keratin clipping edge and small lateral eyes.
start=len(vertices);n=detail(27,15,10);m=detail(26,12,7)
for j in range(m+1):
    u=j/m;x=.335+.129*u
    width=(.017+.014*sin(u*pi)**.682)*orbit/.035
    for i in range(n+1):
        t=i*2*pi/n
        z=.189-.009*u+.009*max(0,-cos(t))-(.013+.009*sin(pi*u))*max(0,cos(t))
        vert((x,width*sin(t)*sqrt(1-u**4),z),mix(skin,horn,smooth((u-.76)/.13)),"mandible",(.628+.161*u,.05+.933*i/n))
grid(start,m+1,n+1)
for sign,side in sideNames:
    tube([(.376,sign*orbit*.88,.188),(.411,sign*.027,.187),(.447,sign*.019,.182),(.464,0,.18)],[.001,.0016,.0014,.0006],black,["head"]*4,7)
    oval(V((.442,.019*sign,.214)),(.005,.003,.0038),black,"head",detail(14,10,7))
    eye=V((.396,orbit*.894*sign,.227))
    for j,(r,c) in enumerate([(.0105,skin),(.0076,black),(.0067,(.626,.283,.05)),(.0037,black),(.0012,ivory)]):
        oval(eye+V((j*.0003,j*.00132*sign,.002 if j==4 else 0)),(r,r*.69,r),c,"head",detail(20,12,8))
    tube([eye+V((-.014,0,.007)),eye+V((-.004,.001*sign,.012)),eye+V((.012,-.003*sign,.005))],[.004,.006,.001],skin,["head"]*3,detail(12,8,6))
    # Independent lateral projection, rearward sweep and basal width of the parascapular spine.
    root=V((.108,.077*sign,shoulder+.052))
    name="scapula"+side
    oval(root,(.033,.019,.041),shade(pelage,.84),name,detail(21,13,8))
    if p["shoulder"]:
        line=[root+V((-p.get("scapularReach",.059)*t*t,p["shoulder"]*t*sign,.031*t+.019*t*t)) for t in [j/12 for j in range(13)]]
        tube(line,[p.get("rootWidth",.023)*(1-j/12)**.95+.00036 for j in range(13)],rim,[name]*13,detail(18,10,6))
    # Two paramedian rows. Elliptical sections retain a thick median keel
    # while the trailing edge flares out. Rigid osteoderms travel with the
    # local spinal segment and are never animated as independent feathers.
    for i in range(p["pairs"]):
        t=i/(p["pairs"]-1)
        x=.307-.642*t
        w,h,z=profile(x)
        isSpine=smooth((i-p["spines"]+1.5)/2)
        breadth=p["blade"]*(.51+.51*sin(pi*t))*(1-.58*isSpine)
        height=p["plate"]*(.24+.76*sin(t*2.39)**1.13)
        start=len(vertices);m=detail(15,9,5);n=detail(16,10,6)
        y=min(.025,w*.47)
        anchor=axial(x)
        for row in range(m+1):
            u=row/m
            taper=.001+(1-u**1.39)**.79
            width=breadth*taper*(1+.5*(1-isSpine)*sin(1.7*pi*u))
            thick=(.006+.004*isSpine+.003*(asset=="chungkingosaurus")+p.get("keel",0)*(1-u)**2)*taper
            for j in range(n+1):
                a=j*2*pi/n
                ridge=1+.4*exp(-18*cos(a)**2)+.056*sin(11*a+.42*u)
                pos=(x+width*cos(a)-(.017+.048*isSpine)*u**1.47,
                     sign*(y+.013*u+.048*isSpine*u*u)+thick*sin(a)*ridge,
                     z+h*.76+height*u)
                c=mix(pelage,rim,smooth((u-.06)/.58))
                c=mix(c,ivory,.68*smooth((u-.71)/.28))
                vert(pos,shade(c,.88+.111*cos(9*a)+.061*sin(u*15)),anchor,(.817+.17*j/n,.062+.914*u))
        grid(start,m+1,n+1)
        faces.append(tuple(range(start,start+n))[::-1])
        faces.append(tuple(range(len(vertices)-n-1,len(vertices)-1)))
    for j in range(p["terminal"]):
        final=p["terminal"]==3 and j==2
        x=-.389-.051*j
        joint=axial(x)
        n=detail(18,11,7)
        base=V((x,.008*sign,tailZ(x)))
        tip=V((-.057 if final else -.049,sign*(.115+.012*j)*p["sweep"],.012 if final else .091-.013*j))
        # Long terminal pair sweeps caudolaterally in the Chongqing form.
        line=[base+tip*t+V((.009*sin(t*pi),0,.012*sin(t*pi))) for t in [i/n for i in range(n+1)]]
        tube(line,[(.013 if final else .018)*(1-i/n)**.889+.00029 for i in range(n+1)],shade(rim,1.19),[joint]*(n+1),detail(21,13,8))
        oval(base,(.025,.015,.019),skin,joint,detail(14,10,6))
    for j in range(14):
        x=.155-.021*j
        w,h,z=profile(x)
        oval(V((x,sign*w*.856,z+.493*h)),(.009,.005,.008),mix(pelage,rim,.14),axial(x),detail(12,8,5))
# Columnar hindlimbs carry the pelvis. Slightly abducted elbows bracket
# the chest. Front manus has five digits but only two projecting nails.
limbs={}
for s,_ in sideNames:
    for fore in [True,False]:
        limb=("fore" if fore else "hind")+str(s)
        root=V((.124 if fore else -.108,.062*s,(shoulder if fore else A)+.014))
        knee=V((.088 if fore else -.071,(.098 if fore else .092)*s,.123 if fore else .159))
        wrist=V((.134 if fore else -.113,(.09 if fore else .092)*s,.026))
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
            r=(.047 if fore else .067)*(1-.52*smooth(t/1.21))*(1-.35*smooth((t-1.39)/.52))
            r*=.971+.109*sin(7*t)+.031*cos(23*t)
            w=chain(t,[(0,"body"),(.48,limb),(1.24,limb+"L"),(2,limb+"Foot")])
            for j in range(n+1):
                a=j*2*pi/n
                pt=c+V((r*cos(a),.786*r*sin(a),.004*cos(2*a)))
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
uv=mesh.uv_layers.new(name="Armor")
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
arm=b.data.armatures.new("Stegosauria")
rig=b.data.objects.new("Armor",arm)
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
    D["nape"]=D["body"]@about((.161,0,.238),"Y",pitch*.237)
    D["cervical"]=D["body"]@about((.161,0,.238),"Y",pitch*.52)
    D["atlas"]=D["body"]@about((.161,0,.238),"Y",pitch*.78)
    D["head"]=D["body"]@about((.161,0,.238),"Y",pitch)@about((.354,0,.218),"Z",.047*sin(a)*(1-reach))
    for s,side in sideNames:D["scapula"+side]=D["body"]@about((.116,.074*s,shoulder+.022),"Y",s*.103*sin(a)*moving)
    D["mandible"]=D["head"]@about((.369,0,.193),"Y",reach*(.032+.029*sin(4*a)))
    for i in range(1,8):
        D["tail"+str(i)]=D["tail"+str(i-1) if i>1 else "body"]@about((-.116-.059*(i-1),0,A),"Z",p["sweep"]*(.048 if moving else .018)*sin(a-.485*i))
    for limb,(root,knee,wrist,toe,end) in limbs.items():
        q=(t-(.74 if limb.startswith("fore")==("-" in limb) else .24)+(.047 if limb.startswith("fore") else 0))%1
        move=(-.25+smooth(2*q-1)-(q-.5)) if q>.5 else .25-q
        dx=p["stride"]/length*move if moving else 0
        lift=.038*sin(pi*(2*q-1))**2 if moving and q>.5 else 0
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
