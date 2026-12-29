"""Duckbill, crest, caudal ridge and load-bearing mitten. Positive X forward, Z vertical."""
import bpy as b,sys,os,math,random
from pathlib import Path
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector as V,Matrix,Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from hadrosaurs import profiles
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
# Bind space follows the shared grazing landmark. Carry the head higher in locomotion.
shoulder=p["fore"]
add("body",None,(-.043,0,A),(.161,0,shoulder))
add("nape","body",(.161,0,shoulder),(.223,0,.231))
add("cervical","nape",(.223,0,.231),(.285,0,.227))
add("atlas","cervical",(.285,0,.227),(.356,0,.218))
add("head","atlas",(.356,0,.218),(.466,0,.177))
add("mandible","head",(.369,0,.193),(.459,0,.176))
def tailZ(x):
    return A-.006-.087*smooth((-x-.061)/.431)
for k in range(9):
    x=-.079-.05*k
    add("tail"+str(k+1),"tail"+str(k) if k else "body",(x,0,tailZ(x)),(x-.05,0,tailZ(x-.05)))
for sign,side in sideNames:
    add("scapula"+side,"body",(.147,.053*sign,shoulder),(.11,.062*sign,shoulder+.051))
add("crest","head",(.38,0,.24),(.352,0,.268))
stations=[
(-.531,.001,.002,tailZ(-.531)),(-.451,.007,.012,tailZ(-.451)),(-.32,.017,.033,tailZ(-.32)),
(-.247,.023,.048,tailZ(-.247)),(-.185,.042,.064,tailZ(-.185)),(-.103,.068,.078,tailZ(-.103)),
(-.04,.078,.093,A-.008),(.035,.083,.101,.5*(A+shoulder)-.008),(.091,.082,.097,shoulder+.01),
(.146,.061,.079,shoulder+.006),(.187,.043,.059,.227),(.228,.032,.043,.229),
(.261,.026,.037,.24),(.299,.023,.033,.242),(.33,.022,.028,.23),
(.353,orbit*.911,.03,.22),(.375,orbit,.035,.217),(.386,orbit,.034,.216),(.402,orbit*.835,.029,.21),
(.425,p["bill"]*.69,.022,.204),(.44,p["bill"]*.79,.016,.195),(.454,p["bill"],.011,.189),
(.465,p["bill"]*.89,.006,.185),(.469,.001,.0008,.18)]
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
    return chain(x,[(-.101-.05*i,"tail"+str(i+1)) for i in range(8,-1,-1)]+[
        (-.042,"body"),(.138,"body"),(.192,"nape"),(.255,"cervical"),(.319,"atlas"),(.366,"head")])
def pattern(x,t):
    dorsal=.65+.15*sin(p["band"]*x*5+2*cos(4*t))+.26*cos(t)
    c=mix(pelage,skin,smooth((x-.192)/.087))
    c=mix(c,(.595,.403,.224),smooth((cos(t)-.31)/.59)*.83)
    c=mix(c,rim,.45*exp(-((x-.398)/.026)**2-((cos(t)+.21)/.35)**2))
    stripe=exp(-((cos(t)+.4+.126*sin(17*x))/.103)**2)*smooth((.336-x)/.05)
    c=mix(c,rim,.69*stripe)
    return shade(c,dorsal+.32)
n=detail(72,40,22);m=detail(202,98,54)
start=len(vertices)
for i in range(m+1):
    x=i/m-.531
    w,h,z=profile(x)
    for j in range(n+1):
        t=2*pi*j/n
        sail=p["fin"]*smooth((x+.52)/.32)*smooth((.21-x)/.162)*exp(-((t-pi)/.184)**2)
        point=(x,w*sin(t),z-h*cos(t)+sail*(1+.11*sin(271*x)))
        c=pattern(x,t)
        if x>.43:c=mix(c,horn,smooth((x-.433)/.016))
        vert(point,c,axial(x),(.038+.757*i/m,.018+.971*j/n))
grid(start,m+1,n+1)
# Broad, flared dentary, keratin clipping edge and small lateral eyes.
start=len(vertices);n=detail(27,15,10);m=detail(26,12,7)
for j in range(m+1):
    u=j/m;x=.335+.129*u
    width=(.011+.012*sin(u*pi))*orbit/.027+p["bill"]*smooth((u-.57)/.36)
    for i in range(n+1):
        t=i*2*pi/n
        z=.189-.009*u+.009*max(0,-cos(t))-(.008+.012*sin(pi*u))*max(0,cos(t))
        vert((x,width*sin(t)*sqrt(1-u**12),z),mix(skin,horn,smooth((u-.76)/.13)),"mandible",(.628+.161*u,.05+.933*i/n))
grid(start,m+1,n+1)
for sign,side in sideNames:
    tube([(.376,sign*orbit*.88,.188),(.411,sign*orbit*.74,.187),(.447,sign*p["bill"]*.85,.182),(.464,0,.18)],[.001,.0016,.0014,.0006],black,["head"]*4,7)
    oval(V((.419,p["bill"]*.628*sign,.212)),(.009,.002,.0038),black,"head",detail(14,10,7))
    eye=V((.386,orbit*.917*sign,.225))
    for j,(r,c) in enumerate([(.008,skin),(.0056,black),(.0049,(.626,.283,.05)),(.0031,black),(.001,ivory)]):
        oval(eye+V((j*.0003,j*.00094*sign,.002 if j==4 else 0)),(r,r*.69,r),c,"head",detail(20,12,8))
    tube([eye+V((-.014,0,.007)),eye+V((-.004,.001*sign,.012)),eye+V((.012,-.003*sign,.005))],[.004,.006,.001],skin,["head"]*3,detail(12,8,6))
    tube([(.107,sign*.031,shoulder+.047),(.135,sign*.046,shoulder+.022),(.146,sign*.049,shoulder-.021)],
         [.016,.019,.018],shade(pelage,.856),["scapula"+side]*3,detail(15,10,6))
    # Thin keratinous bill margin overhanging the rostrum.
    line=[]
    for j in range(13):
        t=j/12
        line.append((.43+.038*sin(t*pi/2),sign*p["bill"]*(.773+.245*sin(4*t))*cos(t**5*pi/2),.187-.007*t+.001*sin(4*t)))
    tube(line,[.0023]*13,shade(horn,.86),["head"]*13,detail(11,8,5))
# Continuous crest sections. The helmet and comb are flattened laterally,
# whereas the paired nasal tube curves far behind the occiput.
M=detail(38,19,11);N=detail(34,19,10)
start=len(vertices)
for i in range(M+1):
    t=i/M
    if p["kind"]=="pipe":
        center=V((.397-p["crest"]*t,0,.226+.079*(1-(1-t)**2)-.023*t*t))
        slope=(.158*(1-t)-.046)/p["crest"]
        width=.0122+.004*cos(1.5*pi*t)
        depth=.011+.014*(1-t)**4
    else:
        comb=p["kind"]=="comb"
        x=.404-(.068 if comb else .084)*t
        center=V((x,0,.23+.018*sin(t*pi)))
        width=(.007 if comb else .012)*(.443+.557*sin(t*pi))
        depth=p["crest"]*(.33+.67*sin(t*pi)**.57)
        slope=.067
    taper=.019+.981*(1-smooth((t-.91)/.09))
    up=V((slope,0,1)).normalized()
    for j in range(N+1):
        u=2*pi*j/N
        v=center+(up*depth*sin(u)+V((0,width*cos(u),0)))*taper
        c=mix(skin,rim,smooth((v.z-.227)/.044))
        if p["kind"]=="pipe":
            c=mix(c,pelage,.72*exp(-((t-.743)/.053)**2))
            c=mix(c,ivory,.63*exp(-((sin(u)+.41)/.144)**2))
        if p["kind"]=="helmet":
            c=mix(c,skin,.66*exp(-((v.z-.291)/.005)**2))
        vert(v,shade(c,.83+.137*sin(u)+.027*cos(7*u)),"crest",(.811+.173*i/M,.04+.911*j/N))
grid(start,M+1,N+1,True)
faces.append(tuple(range(len(vertices)-N-1,len(vertices)-1))[::-1])
# Stout, digitigrade hind legs and narrow forearms. The three central
# manual digits share a load-bearing mitten, digit V is independent.
limbs={}
for s,_ in sideNames:
    for fore in [True,False]:
        limb=("fore" if fore else "hind")+str(s)
        root=V((.154 if fore else -.042,.048*s,(shoulder if fore else A)+.014))
        knee=V((.128 if fore else .008,(.063 if fore else .061)*s,.127 if fore else .167))
        wrist=V((.166 if fore else -.049,(.058 if fore else .061)*s,.026))
        toe=wrist+V((.015 if fore else .031,0,.012-wrist.z))
        end=toe+V((.031,0,-.007))
        limbs[limb]=[root,knee,wrist,toe,end]
        keys=[limb,limb+"L",limb+"Foot",limb+"Digits"]
        for i,key in enumerate(keys):
            add(key,keys[i-1] if i else "body",limbs[limb][i],limbs[limb][i+1])
        heel=V((-.084,.062*s,.079))
        if fore:add(limb+"Fifth",limb+"Foot",wrist,wrist+V((-.019,.013*s,-.005)))
        else:
            add(limb+"Hock",limb+"L",heel,wrist)
            bones[limb+"L"]=(limb,knee,heel)
            bones[limb+"Foot"]=(limb+"Hock",wrist,toe)
        m=detail(34,19,11);n=detail(28,16,9)
        start=len(vertices)
        for i in range(m+1):
            t=2*i/m
            c=root.lerp(knee,t) if t<=1 else knee.lerp(wrist,t-1)
            if not fore and t>1:c=knee.lerp(heel,(t-1)/.65) if t<=1.65 else heel.lerp(wrist,(t-1.65)/.35)
            c.z+=.023*(1-smooth(t/.32))
            r=(.029 if fore else .061)*(1-.52*smooth(t/1.21))*(1-.35*smooth((t-1.39)/.52))
            r*=.971+.109*sin(7*t)+.031*cos(23*t)
            w=chain(t,[(0,"body"),(.48,limb),(1.24,limb+"L"),(2,limb+"Foot")])
            if not fore:
                r*=1-.262*smooth((t-1.5)/.23)
                w=chain(t,[(0,"body"),(.36,limb),(1.09,limb+"L"),(1.688,limb+"Hock"),(2,limb+"Foot")])
            for j in range(n+1):
                a=j*2*pi/n
                pt=c+V((r*cos(a),.786*r*sin(a),.004*cos(2*a)))
                vert(pt,shade(pelage,.627+.23*cos(2*t+a)),w,(.051+.193*i/m,.013+.971*j/n))
        grid(start,m+1,n+1,True)
        oval(wrist+V((.006,0,.017-wrist.z)),(.014 if fore else .026,.014 if fore else .024,.0166),shade(pelage,.39),limb+"Foot",detail(19,14,9))
        if fore:
            oval(toe,(.016,.015,.012),shade(skin,.69),limb+"Digits",detail(17,12,8))
            tube([wrist+V((0,s*.01,.009)),wrist+V((-.014,s*.015,0)),wrist+V((-.024,s*.016,-.009))],
                 [.008,.006,.002],skin,[limb+"Fifth"]*3,detail(11,8,6))
        count=3
        for i in range(count):
            d=i-(count-1)/2
            pos=toe+V((.011-.006*d*d,s*d*(.009 if fore else .015),-.003))
            oval(pos,(.012 if fore else .02,.0065 if fore else .01,.009),shade(skin,.73),limb+"Digits",detail(11,9,6))
            if not fore:
                oval(pos+V((.018,.001*s*d,-.002)),(.01,.0071,.0067),shade(horn,.64),limb+"Digits",detail(10,7,5))
mesh=b.data.meshes.new(asset)
mesh.from_pydata(vertices,[],faces);mesh.update()
obj=b.data.objects.new(asset,mesh);scene.collection.objects.link(obj)
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(colors):attr.data[i].color=c
bake(mesh,attr,.013*length,.42)
uv=mesh.uv_layers.new(name="Bill")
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
arm=b.data.armatures.new("Hadrosauridae")
rig=b.data.objects.new("Bill",arm)
scene.collection.objects.link(rig)
b.context.view_layer.objects.active=rig
b.ops.object.mode_set(mode="EDIT")
for name,(parent,origin,tip) in bones.items():
    joint=arm.edit_bones.new(name);joint.head=origin*length;joint.tail=tip*length

    obj.vertex_groups.new(name=name)
for name,(parent,origin,tip) in bones.items():
    if parent:arm.edit_bones[name].parent=arm.edit_bones[parent]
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
    # Shift the shoulder girdle above the hindlimbs in the alert phase.
    rear=.155*sin(pi*t)**2 if window==2 else 0
    D["body"]=D["body"]@about((-.043,0,A),"Y",-rear)
    # Solve pitch analytically using the beak's distance from shoulder.
    pitch=(math.asin((.238-(.105/length if window==3 else .001))/math.hypot(.308,.058))-math.atan2(.058,.308))*reach
    pitch+=(.025*sin(a)-p["lift"])*(1-reach)
    D["nape"]=D["body"]@about((.161,0,.238),"Y",pitch*.237)
    D["cervical"]=D["body"]@about((.161,0,.238),"Y",pitch*.52)
    D["atlas"]=D["body"]@about((.161,0,.238),"Y",pitch*.78)
    D["head"]=D["body"]@about((.161,0,.238),"Y",pitch)@about((.354,0,.218),"Z",.047*sin(a)*(1-reach))
    D["crest"]=D["head"]
    for s,side in sideNames:D["scapula"+side]=D["body"]@about((.116,.074*s,shoulder+.022),"Y",s*.103*sin(a)*moving)
    D["mandible"]=D["head"]@about((.369,0,.193),"Y",reach*(.032+.029*sin(4*a)))
    for i in range(1,10):
        D["tail"+str(i)]=D["tail"+str(i-1) if i>1 else "body"]@about((-.079-.05*(i-1),0,A),"Z",p["sweep"]*(.031 if moving else .016)*sin(a-.485*i))
    for limb,(root,knee,wrist,toe,end) in limbs.items():
        q=(t-(.74 if limb.startswith("fore")==("-" in limb) else .24)+(.047 if limb.startswith("fore") else 0))%1
        move=(-.25+smooth(2*q-1)-(q-.5)) if q>.5 else .25-q
        dx=p["stride"]/length*move if moving else 0
        lift=.038*sin(pi*(2*q-1))**2 if moving and q>.5 else 0
        shift=V((dx,0,lift))
        fore=limb.startswith("fore")
        R=(D["body"]@(root*length))/length
        if fore:shift+=V((-.173*rear,0,.339*rear))
        K=knee+V((dx*.51+(1 if limb.startswith("hind") else -1)*lift*.52,0,lift*.43))
        if fore: K+=V((-.147*rear,0,.238*rear))
        D[limb]=deform(limb,R,K)
        D[limb+"L"]=deform(limb+"L",K,wrist+shift)
        if not fore:
            heel=bones[limb+"Hock"][1]
            ankle=heel+V((dx*.758,0,lift*.89))
            D[limb+"L"]=deform(limb+"L",K,ankle)
            D[limb+"Hock"]=deform(limb+"Hock",ankle,wrist+shift)
        D[limb+"Foot"]=Matrix.Translation(shift*length)
        if fore:D[limb+"Fifth"]=D[limb+"Foot"]@about(wrist,"X",.2*sin(a)*moving)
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
