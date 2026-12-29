"""Original long-tailed pterosaur, +X forward. The trailing web is skinned
to its own tension controls, independent of the fourth digit and manus."""
import bpy as b,sys,os,math,random
from pathlib import Path
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector as V,Matrix,Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from pterosaurs import profiles
from cavity import bake
p=dict(profiles())[os.environ["BIRD"]]
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
asset=p["asset"]
length=p["span"]/3.5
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
    return {a:1-t,b:t}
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
pelage=p["pelt"]
skin=p["membrane"]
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
# Continuous thorax, pycnofibre mantle, elevated cervical and rounded orbit.
tail=p["tail"]
end=.846+.152*p["bill"]*.89
stations=[(-tail,.004,.004,.44),(-.76,.012,.014,.43),(-.32,.021,.024,.42),(-.21,.033,.036,.409),(-.114,.086,.085,.384),(.034,.125,.118,.366),(.184,.147,.141,.363),(.305,.141,.145,.377),(.398,.111,.117,.396),(.486,.071,.088,.434),(.59,.059,.065,.488),(.664,.061,.067,.539),(.727,.094,.098,.571),(.789,.111,.116,.571),(.831,.102,.104,.566),(.887,.065,.068,.546),(.925,.035,.039,.535),(.948,.006,.007,.529)]
def contour(t):
    j=next((j for j in range(len(stations)-1) if stations[j+1][0]>=t),len(stations)-2)
    s0,s1=stations[j:j+2]
    prev,nxt=stations[max(0,j-1)],stations[min(j+2,len(stations)-1)]
    d=s1[0]-s0[0]
    q=(t-s0[0])/d
    def curve(k):
        m=(s1[k]-prev[k])*d/(s1[0]-prev[0])
        n=(nxt[k]-s0[k])*d/(nxt[0]-s0[0])
        return s0[k]+(s1[k]-s0[k])*smooth(q)+q*(1-q)*((1-q)*m-q*n)
    girth=1+(p["torso"]-1)*smooth((t+.313)/.28)*smooth((.538-t)/.162)
    return curve(1)*girth,curve(2)*girth,curve(3)
def axial(x):
    return chain(x,[(-.79,"tail_3"),(-.498,"tail_2"),(-.199,"tail_1"),(-.038,"hips"),(.161,"spine_0"),(.356,"spine_1"),(.503,"spine_2"),(.626,"spine_3"),(.701,"head")])
def surface(x,a):
    w,h,z=contour(x)
    return V((x,w*sin(a),z-h*cos(a)))
def coat(x,a):
    t=smooth((x-.565)/.162)
    c=mix(pelage,p["head"],t)
    c=mix(c,ivory,smooth((cos(a)-.336)/.601)*smooth((x+.375)/.26))
    mask=exp(-((x-.8)/.12)**2-((cos(a)+.215)/.263)**2)
    return shade(c,1-.78*mask+.084*sin(25*x+3*a))
n=detail(48,32,18)
steps=detail(143,86,52)
rows=sorted(set([v[0] for v in stations]+[-tail+(.948+tail)*i/steps for i in range(steps)]))
for x in rows:
    for j in range(n+1):
        a=j*2*pi/n
        vert(surface(x,a),coat(x,a),axial(x),(.032+.437*(x+tail)/(.96+tail),.042+.942*j/n))
grid(0,len(rows),n+1)
# Fine, tapered, swept-back body filaments break the silhouette.
for j in range(detail(486,144,28)):
    t=rng.uniform(-.158,.747)
    a=rng.uniform(0,2*pi)
    pos=surface(t,a)
    v=V((0,sin(a),-cos(a)))
    tone=shade(coat(t,a),rng.uniform(.76,1.25))
    tube([pos-v*.004,pos+v*.011-V((.031,0,0)),pos+v*.012-V((.061,0,0))],[.0048,.0041,.00036],tone,[axial(t)]*3,3)
# Separate upper and lower dental arcades with a projecting toothless tip.
def snout(t):
    return .857+(end-.857)*t,.529-.071*t+p["crest"]*sin(pi*t),.055*(1-t)**.661+.001
for jaw in [-1,1]:
    name="mouth_upper" if jaw==1 else "mouth_lower"
    start=len(vertices)
    steps=detail(34,20,14)
    n=detail(22,16,10)
    for j in range(steps+1):
        t=j/steps
        x,z,r=snout(t)
        h=p["height"]*(1-t)**.811*(1 if jaw==1 else .595)+.001
        for k in range(n+1):
            a=2*pi*k/n
            color=mix(horn,ivory,.09+.34*t)
            if cos(a)*jaw<-.88:color=black
            vert((x,r*sin(a),z+.52*(jaw+cos(a))*h+jaw*.003),color,name)
    grid(start,steps+1,n+1,True)
    for s,_ in sideNames:
        for j in range(p["teeth"]):
            t=.105+.739*(j+.45*(jaw>0))/p["teeth"]
            x,z,r=snout(t)
            tall=p["tooth"]*(.327+.673*smooth((t-.513)/.235))
            if asset=="eudimorphodon" and t<.58:
                for off in [-.004, .004]:
                    tube([(x+off,s*r,z+jaw*.011),(x+off,s*r,z-jaw*tall*.78)],[.0029,.00031],ivory,[name]*2,4)
            tube([(x,s*r,z+jaw*.011),(x+tall*.362,s*(r+.003),z),(x+tall*.642,s*(r+.004),z-jaw*tall)],[.0043,.0035,.00024],ivory,[name]*3,detail(8,6,4))
for s,_ in sideNames:
    # Orbital rings and nostrils. Reproject each sample on the facial section.
    for eye in [True,False]:
        start=len(vertices)
        steps=detail(36,22,14)
        rings=[(1.31,.0,p["head"]),(1.09,.007,horn),(.94,.008,black),(.87,.012,(.55,.302,.042)),(.655,.014,(.241,.119,.031)),(.557,.017,black),(.001,.019,black)]
        for i,(r,lift,col) in enumerate(rings):
            for k in range(steps+1):
                angle=k*2*pi/steps
                if eye:
                    x=.818+.028*r*cos(angle)
                    z=.586+.027*r*sin(angle)
                    w,h,mid=contour(x)
                    y=w*sqrt(max(0,1-((z-mid)/h)**2))+lift
                    c=(.93,.908,.81) if i==5 and .632<angle<1.122 else shade(col,.83+.135*cos(17*angle))
                    vert((x,y*s,z),c,"head")
                else:
                    x,z,w=snout(.292+.057*r*cos(angle))
                    vert((x,s*(w+.004+lift*.41),z+.014+.005*r*sin(angle)),horn if i<2 else black,"mouth_upper")
        grid(start,len(rings),steps+1,s>0)
# Distal tail vane in the sagittal plane. A stiff rod transmits turns.
for s in [-1,1]:
    start=len(vertices)
    count=detail(26,15,8)
    for j in range(count+1):
        t=j/count
        w=p["vane"]*sin(t*pi)**1.49
        for k in range(7):
            v=k/3-1
            vert((-tail+.298*t,s*.004*(1-v*v),.44+v*w),mix(pelage,skin,1-abs(v)**3),"tail_3",(.526+.423*t,.587+.392*v))
    grid(start,count+1,7,s<0)
# Bind skeleton. The dorsal finger and trailing membrane form a two-sided
# strip. Folding moves the control rows together instead of scaling the animal.
bones={}
def add(name,parent,a,c):
    bones[name]=(parent,V(a),V(c))
add("hips",None,(-.057,0,.386),(.06,0,.38))
for i,(a,c) in enumerate([(.057,.21),(.21,.392),(.392,.539),(.539,.709)]):
    add("spine_"+str(i),"hips" if i==0 else "spine_"+str(i-1),(a,0,contour(a)[2]),(c,0,contour(c)[2]))
add("head","spine_3",(.709,0,.562),(.856,0,.563))
for sign,k in [(1,"mouth_upper"),(-1,"mouth_lower")]:
    add(k,"head",(.846,0,.525),(end,0,.459+sign*.006))
for i,(a,c) in enumerate([(-.057,-.33),(-.33,-.745),(-.745,-tail)]):
    add("tail_"+str(i+1),"hips" if i==0 else "tail_"+str(i),(a,0,.41),(c,0,.44))
stations_y=[.108,.364,.65,.71,1.054,1.332,1.56,1.75]
def spread(s):
    return [V((x,s*y,.433+.036*sin(pi*y/1.75))) for x,y in zip([.326,.238,.369,.4,.382,.271,.19,.158-p["sweep"]],stations_y)]
def edge(s):
    return [q+V((-p["chord"]*w,0,-.034*(1-i/7))) for i,(q,w) in enumerate(zip(spread(s),[.487,.367,.45,.463,.361,.246,.121,.001]))]
def leader(i):return "wing_"+str(i+1) if i<6 else "wing_tip"
for s,suf in sideNames:
    front=spread(s);aft=edge(s)
    for i in range(7):
        add(leader(i)+suf,leader(i-1)+suf if i else "spine_1",front[i],front[i+1])
        add("web_"+str(i)+suf,leader(i)+suf,aft[i],aft[i+1])
    for i in range(7):
        bone=leader(i)+suf
        tube([front[i],front[i].lerp(front[i+1],.48),front[i+1]],[.039-.0046*i,.03-.004*i,.035-.00465*i],shade(skin,.69),[bone,bone,leader(i+1)+suf if i<6 else bone],detail(12,9,6))
    # Three short supporting fingers, distinct from the extended fourth.
    add("manus"+suf,"wing_3"+suf,front[2],front[2]+V((.089,0,-.051)))
    for k in range(3):
        root=front[2]+V((.004,.021*s*(k-1),0))
        joint=root+V((.061,.045*s*(k-1),-.019))
        point=joint+V((.028,.006*s,-.032))
        tube([root,joint,point,point+V((-.014,0,-.009))],[.011,.009,.006,.00063],horn,["manus"+suf]*4,detail(9,7,5))
    def rowbones(i,tip):
        return ("web_"+str(i) if tip else leader(i))+suf
    count=detail(15,9,5)
    segments=detail(19,12,7)
    start=len(vertices)
    for j in range(7*count+1):
        idx=min(6,j//count)
        a=j/count-idx
        L=front[idx].lerp(front[idx+1],a)
        R=aft[idx].lerp(aft[idx+1],a)
        for k in range(segments+1):
            q=k/segments
            pos=L.lerp(R,q)
            pos.z+=sin(pi*q)*(.087*(1-j/(7*count))+.0019*sin(j*pi*.6))
            def rowweight(t):
                return chain(j/count,[(i+.48,rowbones(i,t)) for i in range(7)])
            w=combine(rowweight(False),rowweight(True),q)
            color=mix(skin,pelage,.262+.38*q**6)
            vert(pos,shade(color,1-.116*cos(14*pi*a)),w,(.51+.485*j/(7*count),.025+.973*q))
    grid(start,7*count+1,segments+1,s>0)
    # Femur, tibia, plantigrade metatarsus and four forward toes.
    leg=[V((-.036,.073*s,.365)),V((.053,.156*s,.193)),V((-.123,.129*s,.047)),V((-.039,.125*s,.019)),V((.073,.128*s,.011))]
    for i,k in enumerate(["femur","tibia","Foot","Toes"]):
        name=k+suf
        add(name,"hips" if i==0 else ["femur","tibia","Foot"][i-1]+suf,leg[i],leg[i+1])
        if i<3:
            w=[.058,.032,.021][i]
            tube([leg[i],leg[i].lerp(leg[i+1],.43),leg[i+1]],[w,w*.873,w*.61],pelage,[name,name,["tibia","Foot","Toes"][i]+suf],detail(15,11,8))
    for k in range(4):
        tip=leg[4]+V((-.007*(k-2)**2,.022*s*(k-1.5),0))
        tube([leg[3],tip,tip+V((.009,0,-.009))],[.011,.007,.0009],horn,["Toes"+suf]*3,detail(8,6,4))
mesh=b.data.meshes.new(asset)
mesh.from_pydata(vertices,[],faces);mesh.update()
obj=b.data.objects.new(asset,mesh);scene.collection.objects.link(obj)
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(colors):attr.data[i].color=c
bake(mesh,attr,.031*length,.42)
uv=mesh.uv_layers.new(name="Patagium")
for loop in mesh.loops:uv.data[loop.index].uv=uvs[loop.vertex_index]
for polygon in mesh.polygons:polygon.use_smooth=True
mat=b.data.materials.new("Pycnofibre")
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
arm=b.data.armatures.new("Pterosauria")
rig=b.data.objects.new("Patagium",arm)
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
for frame in range(173):
    D={name:Matrix.Identity(4) for name in bones}
    walk=30<=frame<=40
    cycle=(frame-30)*pi/5 if walk else 0
    fly=smooth((frame-50)/16)*smooth((126-frame)/17)
    fold=smooth((frame-47)/19)*smooth((130-frame)/22)
    flap=sin((frame-76)*2*pi/13)*smooth((91-frame)/5)+.38*sin((frame-105)*pi/8)*smooth((frame-105)/7)
    peck=(sin(pi*(frame-148)/24)**2 if frame>=148 else 0)
    breath=sin(2*pi*frame/28)*.031 if frame<=28 else 0
    bow=math.asin(.447/sqrt((end-.392)**2+.068**2))+math.atan2(.068,end-.392)-.106
    tilt=about((.392,0,.396),"Y",bow*peck+breath+.117*fly)
    for name in ("spine_2","spine_3","head","mouth_upper","mouth_lower"):
        D[name]=tilt
    D["mouth_lower"]=tilt@about((.845,0,.525),"Y",.069*peck)
    for i in range(1,4):
        D["tail_"+str(i)]=about((-.06,0,.408),"Y",.075*fly+.046*sin(frame*pi/14))
    for s,suf in sideNames:
        phase=cycle+(pi if s<0 else 0)
        # Alternate diagonal contacts. Front wrist and opposite foot bear load.
        dx=.11*sin(phase) if walk else 0
        dz=.048*max(0,cos(phase)) if walk else 0
        hand=V((.305+dx,.222*s,.066+dz))
        origin=V((.326,.108*s,.433))
        elbow=V((.092,.25*s,.296+dz*.46))
        folded=[origin,elbow,hand,hand+V((-.032,.031*s,.087))]
        for i in range(4):
            folded.append(folded[-1]+V(([-.29,-.284,-.237,-.169][i],-.012*s,[.195,.169,.12,.079][i])))
        inner=[V((-.117,.107*s,.311)),V((-.079,.145*s,.286)),V((-.055,.134*s,.254)),V((-.065,.146*s,.273))]
        for i in range(4,8):
            inner.append(folded[i]+V((-.101*(7-i)/3,-.023*s,-.099*(7-i)/3)))
        def beat(point,i):
            phi=p["stroke"]*(.155+.564*flap)-.072*(i/7)**2
            if i>2:phi-=.128*(i-2)/5*cos((frame-76)*2*pi/13)
            q=point-origin
            return origin+Quaternion((1,0,0),s*phi)@q
        leading=[v.lerp(beat(q,i),fold) for i,(v,q) in enumerate(zip(folded,spread(s)))]
        trailing=[v.lerp(beat(q,i),fold) for i,(v,q) in enumerate(zip(inner,edge(s)))]
        for i in range(7):
            for name,row in [(leader(i)+suf,leading),("web_"+str(i)+suf,trailing)]:
                D[name]=deform(name,row[i],row[i+1])
        contact=V((.079,0,-.057)).lerp(V((.089,0,-.051)),fold)
        D["manus"+suf]=deform("manus"+suf,leading[2],leading[2]+contact)
        hind=[bones[k+suf][1] for k in ["femur","tibia","Foot","Toes"]]+[bones["Toes"+suf][2]]
        rear=V((-dx,0,.046*max(0,-cos(phase)) if walk else 0))
        goals=[hind[0],hind[1]+rear*.55,*[pt+rear for pt in hind[2:]]]
        for i,pt in enumerate(goals):
            goals[i]=pt.lerp(V((-.047-.124*i,s*(.081+.039*i),.36+.007*i)),fly)
        for i,key in enumerate(["femur","tibia","Foot","Toes"]):
            name=key+suf
            D[name]=deform(name,goals[i],goals[i+1])
    for name,(parent,_,_) in bones.items():
        local=bind[name].inverted()@(D[parent].inverted() if parent else Matrix.Identity(4))@D[name]@bind[name]
        pos,rot,_=local.decompose()
        joint=rig.pose.bones[name]
        joint.rotation_mode="QUATERNION"
        if frame:rot.make_compatible(joint.rotation_quaternion)
        joint.location=pos;joint.rotation_quaternion=rot
        for path in ("location","rotation_quaternion"):joint.keyframe_insert(path,frame=frame)
scene.frame_start=0;scene.frame_end=172;scene.frame_set(0)
path=Path(os.environ["ASSET_OUT"])/(asset+("" if not level else "-"+lod)+".glb")
b.ops.export_scene.gltf(filepath=str(path.resolve()),export_format="GLB",export_yup=True,export_vertex_color="ACTIVE")
