"""Small feathered dromaeosaurs. Positive X forward, Z vertical."""
import bpy as b,sys,os,math,random
from pathlib import Path
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector as V,Matrix,Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from dromaeosaurs import profiles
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
hip=p["hip"];orbit=p["orbit"];depth=p["skull"];vane=p["vane"]
add("body",None,(-.056,0,hip),(.072,0,hip))
add("thorax","body",(.072,0,hip),(.156,0,.285))
add("nape","thorax",(.156,0,.285),(.214,0,.282))
add("axis","nape",(.214,0,.282),(.253,0,.335))
add("atlas","axis",(.253,0,.335),(.302,0,.356))
add("head","atlas",(.302,0,.356),(.439,0,.342))
add("mandible","head",(.304,0,.334),(.436,0,.334))
for k in range(5):
    x=-.049-k*.102
    add("tail"+str(k+1),"tail"+str(k) if k else "body",(x,0,hip),(x-.102,0,hip))
def axial(x):
    return chain(x,[(-.494,"tail5"),(-.394,"tail4"),(-.291,"tail3"),(-.192,"tail2"),(-.092,"tail1"),(-.019,"body"),(.041,"body"),(.134,"thorax"),(.189,"nape"),(.24,"axis"),(.276,"atlas"),(.308,"head")])
nose=.337+p["snout"]
stations=[(-.56,.001,.001,hip-.007),(-.497,.006,.008,hip-.003),(-.381,.009,.011,hip+.016),(-.279,.014,.016,hip+.027),(-.184,.022,.023,hip+.027),(-.099,.038,.039,hip+.019),(-.035,.061,.059,hip+.005),(.034,.065,.068,hip+.002),(.087,.062,.073,hip-.003),(.142,.055,.064,.27),(.176,.043,.05,.268),(.209,.031,.047,.284),(.235,.027,.049,.311),(.258,.025,.039,.341),(.278,.026,.028,.36),(.305,orbit*.94,depth,.361),(.329,orbit,depth,.359),(.355,orbit*.812,depth*.79,.356),(.389,orbit*.603,depth*.565,.349+p["snout"]*.31),(.418,orbit*.527,depth*.511,nose+.008),(.434,.012,.014,nose+.007),(.44,.001,.001,nose+.005)]
def profile(x):
    i=next((i for i in range(len(stations)-1) if x<=stations[i+1][0]),len(stations)-2)
    a,c=stations[i:i+2];d,e=stations[max(0,i-1)],stations[min(i+2,len(stations)-1)]
    t=(x-a[0])/(c[0]-a[0])
    def cubic(k):
        left=(c[k]-d[k])/(c[0]-d[0])
        right=(e[k]-a[k])/(e[0]-a[0])
        return a[k]+(c[k]-a[k])*smooth(t)+t*(1-t)*(c[0]-a[0])*(left*(1-t)-right*t)
    girth=1+(p["girth"]-1)*smooth((x+.18)/.133)*smooth((.213-x)/.068)
    return cubic(1)*girth,cubic(2)*girth,cubic(3)
n=detail(42,27,17);m=detail(103,66,43)
start=len(vertices)
for i in range(m+1):
    x=i/m-.56
    w,h,z=profile(x)
    for j in range(n+1):
        a=2*pi*j/n
        angle=cos(a)
        pt=V((x,w*sin(a),z-h*angle))
        c=mix(pelage,skin,smooth((x-.273)/.029))
        c=mix(c,(.656,.492,.331),.84*smooth((angle-.18)/.68))
        c=mix(c,vane,.54*smooth((-angle-.52)/.3))
        c=mix(c,vane,.68*exp(-((x-.317)/.049)**2-((angle+.19)/.257)**2))
        vert(pt,c,axial(x),(.027+.463*i/m,.033+.958*j/n))
grid(start,m+1,n+1)
# Dentary contour and tooth line follow the gently recurved snout.
start=len(vertices);m=detail(23,14,9);n=detail(22,15,10)
for i in range(m+1):
    t=i/m;x=.305+.131*t
    for j in range(n+1):
        a=2*pi*j/n
        y=orbit*(.794-.394*t)*sin(a)*sqrt(1-t**9)
        z=.334+p["snout"]*t**3-depth*(.315-.179*t)*cos(a)
        vert((x,y,z),mix(skin,(.66,.539,.357),.69*max(0,cos(a))),"mandible",(.385+.091*t,.035+.942*j/n))
grid(start,m+1,n+1)
def feather(base,tip,width,dir,c,joint,n,m,reverse=False):
    begin=len(vertices)
    for i in range(n+1):
        t=i/n
        for j in range(m+1):
            q=2*j/m-1
            r=width*(.043+sin(pi*t)**.64)*(1-.146*q)
            pt=base.lerp(tip,t)+dir*r*q
            pt.z+=width*(.29*sin(pi*t)-.113*q*q)
            color=mix(c,(.565,.417,.235),.42*smooth((t-.7)/.16)*smooth((.99-t)/.08))
            vert(pt,shade(color,.84+.175*(1-abs(q))),joint,(.514+.472*j/m,.054+.93*t))
    grid(begin,n+1,m+1,reverse)
for s,side in sideNames:
    eye=V((.333,s*orbit*.893,.367))
    for i,(r,c) in enumerate([(.012,skin),(.0094,black),(.0073,(.79,.363,.051)),(.0048,black),(.0015,ivory)]):
        oval(eye+V((i*.00081,i*s*.00173,.003 if i==4 else 0)),(r,r*.724,r),c,"head",detail(19,12,7))
    oval(V((.418,s*orbit*.476,nose+.014)),(.005,.0023,.0031),black,"head",detail(12,9,6))
    line=[V((.313+.12*u,s*orbit*(.86-.448*u),.336+p["snout"]*u**3)) for u in [i/10 for i in range(11)]]
    tube(line,[.0023]*11,black,["head"]*11,detail(7,6,4))
    for i in range(10 if level<2 else 5):
        t=(i+.45)/(10 if level<2 else 5)
        a=V((.328+.101*t,s*orbit*(.717-.341*t),.34+p["snout"]*t**3))
        tube([a,a+V((-.001,0,-.005)),a+V((-.003,0,-.008))],[.00187,.00145,.00017],(.485,.361,.228),["head"]*3,detail(6,5,4))
    # Feathered tail edges. Long vanes in Zhenyuanlong, shorter on other forms.
    for k in range(18):
        t=k/17;x=-.163-.308*t
        z=profile(x)[2]
        feather(V((x,s*.004,z)),V((x-.079,s*(.012+p["fan"]*sin(pi*t)**.56),z-.018)),.017,V((0,s,.326)),vane,axial(x-.03),detail(9,6,4),detail(5,4,3),s<0)
    # Scapular coverts and overlapping nape feathers interrupt the dorsal edge.
    for k in range(detail(24,15,9)):
        x=-.118+.397*k/detail(24,15,9)
        w,h,z=profile(x)
        feather(V((x,s*w*.15,z+.82*h)),V((x-.054,s*w*.48,z+h+.006)),.015,V((.46,.78*s,.22)),shade(pelage,.56+.18*sin(71*x)),axial(x),6,4,s<0)
    arm=p["arm"];origin=V((.148,.042*s,.277))
    elbow=origin+V((-.48*arm,s*.043,-.82*arm))
    wrist=elbow+V((.96*arm,s*.004,.134*arm))
    hand=wrist+V((-.31*arm,s*.008,-.617*arm))
    finger=hand+V((-.063,.009*s,-.027))
    for k,(a,c) in enumerate([(origin,elbow),(elbow,wrist),(wrist,hand),(hand,finger)]):
        name=["humerus","ulna","wrist","manus"][k]+side
        add(name,["thorax","humerus"+side,"ulna"+side,"wrist"+side][k],a,c)
        r=[.021,.015,.012,.007][k]
        tube([a,a.lerp(c,.49),c],[r,r*.94,r*.57],shade(pelage,.61),[name]*3,detail(16,11,8))
    add("quills"+side,"wrist"+side,wrist,wrist+V((-.13,.002*s,-.03)))
    for j in range(3):
        q=finger+V((.008*(j-1)**2,s*.008*(j-1),.012*(j-1)))
        tube([hand,q,q+V((-.013,-.006*s,-.012)),q+V((-.011,-.013*s,-.021))],[.0053,.004,.003,.0002],horn,["manus"+side]*4,detail(9,6,4))
    for row in range(3 if level<2 else 2):
        count=17-row*3
        for i in range(count):
            t=i/(count-1)
            base=origin.lerp(elbow,t*2) if t<.5 else elbow.lerp(wrist,t*2-1)
            base.y+=s*.013*row;base.z+=.01*row
            spread=p["quill"]*(1-.245*row)
            tip=base+V((-spread*(.48+.53*sin(pi*t*.68)),s*(.023+p["spread"]*.042*t),-.031-.056*t))
            feather(base,tip,.019,V((.19,.16*s,.975)),mix(vane,pelage,row*.344),"quills"+side,detail(11,7,4),detail(6,4,3),s<0)
# Digitigrade legs. Digits III and IV bear weight; the recurved second stays raised.
legs={}
for s,side in sideNames:
    tag="hind"+str(s)
    pts=list(map(V,[(0,.042*s,hip),(.082,.061*s,.18),(-.032,.062*s,.105),(.004,.057*s,.015),(.061,.061*s,.007),(.085,.062*s,.002)]))
    legs[tag]=pts
    keys=[tag,tag+"L",tag+"Metatarsus",tag+"Foot",tag+"Digits"]
    for i in range(5):add(keys[i],keys[i-1] if i else "body",pts[i],pts[i+1])
    k=len(vertices);n=detail(22,15,11);m=detail(38,25,16)
    for i in range(m+1):
        t=3*i/m;idx=min(2,int(t))
        c=pts[idx].lerp(pts[idx+1],t-idx)
        c.z+=.031*smooth(1-t/.4)
        r=.009+.036*(1-smooth(t/1.21))+.011*exp(-((t-1.43)/.41)**2)
        w=chain(t,[(0,"body"),(.36,tag),(1.27,tag+"L"),(2.24,tag+"Metatarsus"),(3,tag+"Foot")])
        for j in range(n+1):
            a=2*pi*j/n
            pt=c+V((r*cos(a),.678*r*sin(a),.0027*sin(3*a)))
            vert(pt,mix(pelage,skin,smooth(t-1.4)),w,(.361+.129*t/3,.04+.94*j/n))
    grid(k,m+1,n+1,True)
    for q in [-1,1]:
        toe=pts[4]+V((-.006*q,.01*s*q,.001))
        tube([pts[3],pts[3].lerp(toe,.61),toe],[.011,.008,.0067],skin,[tag+"Foot",tag+"Foot",tag+"Digits"],detail(14,9,7))
        tube([toe,toe+V((.013,0,-.001)),toe+V((.023,.004*s*q,-.0075))],[.0052,.004,.00041],black,[tag+"Digits"]*3,detail(11,8,5))
    tube([pts[3]+V((0,0,.015)),pts[3]+V((-.025,-.005*s,.002)),pts[3]+V((-.031,-.008*s,-.008))],[.005,.004,.001],horn,[tag+"Foot"]*3,detail(9,6,4))
    base=pts[3]+V((.013,-.018*s,.007))
    high=base+V((.006,0,.036))
    add(tag+"Sickle",tag+"Foot",base,high)
    tube([pts[3],base,high],[.009,.009,.008],skin,[tag+"Foot",tag+"Sickle",tag+"Sickle"],detail(14,10,7))
    claw=[high+V((p["claw"]*sin(a),0,p["claw"]*(cos(a)-.89)*.735)) for a in [1.94*j/10 for j in range(11)]]
    tube(claw,[.008*(1-i/10)+.00027 for i in range(11)],black,[tag+"Sickle"]*11,detail(12,9,6))
mesh=b.data.meshes.new(asset)
mesh.from_pydata(vertices,[],faces);mesh.update()
obj=b.data.objects.new(asset,mesh);scene.collection.objects.link(obj)
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(colors):attr.data[i].color=c
bake(mesh,attr,.013*length,.42)
uv=mesh.uv_layers.new(name="Plume")
for loop in mesh.loops:uv.data[loop.index].uv=uvs[loop.vertex_index]
for polygon in mesh.polygons:polygon.use_smooth=True
mat=b.data.materials.new("Contour")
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
arm=b.data.armatures.new("Dromaeosauridae")
rig=b.data.objects.new("Plume",arm)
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
# Solve head reach by rotating chest and neck separately. Keep the shoulder
# high enough to clear the ground while the arms fold back for drinking.
for frame in range(249):
    D={name:Matrix.Identity(4) for name in bones}
    window=frame//50
    t=min(1,frame%50/48);a=2*pi*t
    walk=window in (0,1)
    reach=smooth(t/.33)*smooth((1-t)/.33) if window>=3 else 0
    sway=.008*cos(a) if walk else 0
    lift=.007*(1-cos(2*a)) if walk else .003*sin(a)*(1-reach)
    body=Matrix.Translation(V((0,sway,lift))*length)@about((0,0,hip),"Y",.331*reach+.015*sin(a)*(1-reach))
    D["body"]=body
    D["thorax"]=body
    def lower(k):
        return body@about((.156,0,.285),"Y",k)@about((.304,0,.356),"Y",-.48*k)
    lo=0;hi=1.72
    target=.105 if window==3 else .012
    for _ in range(15):
        mid=(lo+hi)*.5
        point=lower(mid)@(V((.436,0,nose))*length)
        if point.z>target:lo=mid
        else:hi=mid
    angle=reach*(lo+hi)*.5+.034*sin(a)*(1-reach)
    D["nape"]=body@about((.156,0,.285),"Y",angle*.74)
    D["axis"]=body@about((.156,0,.285),"Y",angle)
    D["atlas"]=lower(angle*.941)
    D["head"]=lower(angle)@about((.304,0,.356),"Z",.056*sin(a)*(1-reach))
    D["mandible"]=D["head"]@about((.304,0,.334),"Y",reach*(.068+.047*sin(4*a)))
    for i in range(1,6):
        previous=D["body" if i==1 else "tail"+str(i-1)]
        pivot=(-.049-.102*(i-1),0,hip)
        D["tail"+str(i)]=previous@about(pivot,"Y",-.041*reach)@about(pivot,"Z",(.048 if walk else .015)*sin(a-.31*i))
    for s,side in sideNames:
        wing=body@about((.148,.042*s,.277),"Y",.59*reach+.109*s*sin(a))@about((.148,.042*s,.277),"X",s*(.17*reach+.073*sin(a)))
        for name in ("humerus","ulna","wrist","manus","quills"):D[name+side]=wing
        D["quills"+side]=wing@about(bones["quills"+side][1],"X",s*.062*sin(a-.39))
        tag="hind"+str(s);root,knee,ankle,foot,toe,tip=legs[tag]
        phase=(t-(.75 if s>0 else .25))%1
        dx=p["stride"]/length*(.25-phase+smooth(2*phase-1)) if walk else 0
        step=.038*sin(pi*(2*phase-1))**2 if walk and phase>.5 else 0
        shift=V((dx,0,step))
        R=root+V((0,sway,lift));K=knee+V((dx*.61+step*.57,0,step*.66))
        A=ankle+V((dx*.82,0,step*.78))
        D[tag]=deform(tag,R,K)
        D[tag+"L"]=deform(tag+"L",K,A)
        D[tag+"Metatarsus"]=deform(tag+"Metatarsus",A,foot+shift)
        D[tag+"Foot"]=Matrix.Translation(shift*length)
        D[tag+"Digits"]=D[tag+"Foot"]@about(toe,"Y",step*2.44)
        D[tag+"Sickle"]=D[tag+"Foot"]@about(foot,"Y",-.124*step/.038)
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
