"""Emydidae. Rigid scutes and plastron, folding neck and independent web rays."""
import bpy as b,sys,os,math,random
from pathlib import Path
from math import sin,cos,pi,exp,sqrt
from mathutils import Vector as V,Matrix,Quaternion
sys.path.insert(0,os.path.abspath("tools"))
from terrapins import profiles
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
pelage=p["shell"]
skin=p["skin"]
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
add("body",None,(-.24,0,.13),(.25,0,.13))
W=p["width"];H=p["height"];accent=p["accent"]
diamond=asset=="diamondback"
# Radial coordinates on nested elliptical rings. Each dorsal plate has a
# raised centre, bevel and its own growth annuli; rim continues below.
def dome(r,a):
    x=.315*r*cos(a)
    y=W*r*sin(a)*(1-p["taper"]*r*cos(a))
    z=.127+H*sqrt(max(0,1-r*r))+.006*cos(a)*r
    z+=p["keel"]*exp(-(y/.027)**2)*(.5+.5*cos(16*pi*x))
    return V((x,y,z))
def patch(n,m,fn,reverse=False):
    start=len(vertices)
    for i in range(n+1):
        for j in range(m+1):
            u,v=i/n,j/m
            point,c=fn(u,v)
            d=min(u,v,1-u,1-v)
            point.z+=.006*smooth(d/.16)
            vert(point,shade(c,.39+.61*smooth(d/.079)),"body",(.02+.466*u,.052+.941*v))
    grid(start,n+1,m+1,reverse)
def centre(u,v,k):
    x=((k+u)/5*2-1)*.866
    y=(v*2-1)*.283*sqrt(1-.92*x*x)
    return dome(math.hypot(x,y),math.atan2(y,x)),pelage
for k in range(5):
    patch(detail(14,9,6),detail(15,10,7),lambda u,v:centre(u,v,k),True)
for s,_ in sideNames:
    def costal(u,v,k):
        x=(1-(k+u)*.5)*.866
        y=.283*sqrt(1-.92*x*x)
        angle=math.atan2(y,x)*(1-v)+v*pi*(k+u)*.25
        r=(1-v)*math.hypot(x,y)+v*.864
        if asset=="redbelly":
            bar=exp(-((u-.38-.1*sin(5*v+k))/.139)**2)*smooth(v/.45)
            return dome(r,s*angle),mix(pelage,accent,.85*bar)
        if asset=="mapturtle":
            line=sin(18*u+3*sin(v*6+k)+1.4*cos(11*v))
            return dome(r,s*angle),mix(pelage,accent,.59*exp(-(line/.36)**2))
        return dome(r,s*angle),mix(pelage,accent,.115*max(0,cos(11*u+6*v)))
    for k in range(4):
        patch(detail(21,13,7),detail(17,10,6),lambda u,v:costal(u,v,k),s<0)
    for k in range(12):
        def rim(u,v):
            a=pi*(k+u)/12
            point=dome(.861+.139*sin(v*1.57),s*a)
            point.x*=1+(.041 if asset=="mapturtle" else .016 if asset=="slider" else .004)*v*sin(u*pi)*max(0,-cos(a))
            c=mix(pelage,accent,.78*exp(-((u-.44)/.19)**2)*v+.19*v)
            return point,c
        patch(detail(11,7,4),detail(8,5,3),rim,s<0)
# Closed body under the scutes. A shallow ventral surface blends into the bridge.
n=detail(112,64,36);m=detail(22,14,9)
start=len(vertices)
for i in range(m+1):
    a=pi*(.001+.998*i/m);r=sin(a)
    for j in range(n+1):
        t=2*pi*j/n
        pt=dome(r,t)
        pt.z=.12+(.057 if i<m/2 else H*.978)*(-cos(a))
        c=mix((.795,.122,.058) if asset=="redbelly" else (.774,.467,.123),pelage,smooth((pt.z-.095)/.052))
        vert(pt,shade(c,1-.45*max(0,cos(29*pt.x))**8),"body",(.51+.48*j/n,.05+.926*i/m))
grid(start,m+1,n+1)
# Three-section retractile neck, orbits, horny beak and lower jaw.
neck=[(.17,0,.131),(.265,0,.14),(.332,0,.18),(.407,0,.209)]
for i in range(3):add("neck"+str(i),"body" if i==0 else "neck"+str(i-1),neck[i],neck[i+1])
add("head","neck2",neck[-1],(.526,0,.198))
add("mandible","head",(.418,0,.184),(.519,0,.166))
width=p["face"]
def wgt(x):return chain(x,[(.175,"body"),(.231,"neck0"),(.308,"neck1"),(.373,"neck2"),(.414,"head")])
n=detail(56,32,18);m=detail(53,31,18)
start=len(vertices)
for j in range(m+1):
    t=j/m;x=.177+.349*t
    broad=exp(-((x-.439)/.05)**2)
    w=(.043+.021*smooth((.31-x)/.11)+(width-.04)*broad)*sqrt(1-smooth((x-.477)/.05))
    z=.134+.076*smooth((x-.222)/.191)-.014*smooth((x-.467)/.055)
    for i in range(n+1):
        a=2*pi*i/n
        stripe=.9*sin(13*a+16*x)+.32*cos(6*a+18*x)
        c=mix(skin,(.825,.645,.172),smooth((stripe-.227)/.39))
        if asset=="mapturtle":
            c=mix(c,accent,exp(-((x-.421)/.023)**4-((cos(a)+.446)/.214)**4))
        if asset=="redbelly":
            c=mix(c,(.811,.656,.168),exp(-((x-.488)/.029)**2-((cos(a)+.936)/.105)**2))
        if asset=="slider":c=mix(c,(.845,.041,.013),exp(-((x-.412)/.039)**4-((cos(a)+.416)/.259)**4))
        if diamond:
            spot=sin(133*x+4*cos(4*a))*cos(13*a+19*x)
            c=mix(skin,black,smooth((spot-.53)/.185))
            c=mix(c,ivory,smooth((cos(a)-.29)/.29))
        h=(.04+.015*broad)*min(1,w/.032)
        vert((x,w*sin(a),z-h*cos(a)),c,wgt(x),(.509+t*.486,.061+.933*i/n))
grid(start,m+1,n+1,True)
tube([(.408,0,.176),(.461,0,.16),(.506,0,.167),(.521,0,.179)],[.023,.031,.017,.003],ivory if diamond else (.492,.361,.14),["mandible"]*4,detail(24,14,8))
def oval(pos,radii,c,joint,n):
    k=len(vertices);m=max(n//2,4)
    for i in range(m+1):
        t=pi*(.0001+.9998*i/m)
        for j in range(n+1):
            a=2*pi*j/n
            vert(pos+V((radii[0]*sin(t)*cos(a),radii[1]*sin(t)*sin(a),radii[2]*cos(t))),shade(c,.89+.105*cos(t)),joint)
    grid(k,m+1,n+1,True)
for s,_ in sideNames:
    eye=V((.471,s*width*.764,.224))
    for j,(r,c) in enumerate([(.018,black),(.0136,(.683,.465,.125)),(.0087,black),(.0026,ivory)]):
        oval(eye+V((.002*j,s*.0043*j,.005 if j==3 else 0)),(r,r*.76,r),c,"head",detail(20,12,8))
    oval(V((.516,s*.012,.213)),(.0045,.003,.003),black,"head",detail(10,8,6))
    tube([(.424,.048*s,.176),(.469,.047*s,.171),(.501,.027*s,.174),(.52,0,.181)],[.001,.0024,.002,.001],black,["head"]*4,6)
for i in range(3):
    a=V((-.21-.088*i,0,.12-.022*i));c=a+V((-.088,0,-.022))
    add("tail"+str(i+1),"body" if i==0 else "tail"+str(i),a,c)
    tube([a,a.lerp(c,.5),c],[.037-i*.012,.031-i*.012,.025-i*.012],skin,["tail"+str(i+1)]*3,detail(18,12,7))
limbs={}
for s,_ in sideNames:
    for fore in [True,False]:
        limb=("fore" if fore else "hind")+str(s)
        f=1 if fore else -1
        points=[V((f*.201,.091*s,.127)),V((f*.159,.228*s,.098)),V((f*.213,.258*s,.026)),V((f*.264,.319*s,.011))]
        limbs[limb]=(s,f,points)
        for j,part in enumerate(["","L","Foot"]):
            add(limb+part,["body",limb,limb+"L"][j],points[j],points[j+1])
        # Wrinkled limb with an uninterrupted elbow rim and striped scales.
        start=len(vertices);n=detail(21,15,9);m=detail(19,13,7)
        for i in range(m+1):
            q=2*i/m;u=min(int(q),1)
            pos=points[u].lerp(points[u+1],q-u)
            axis=(points[u+1]-points[u]).normalized()
            y=axis.cross(V((0,0,1))).normalized();z=axis.cross(y)
            w=chain(q,[(.0,"body"),(.39,limb),(1.28,limb+"L"),(2,limb+"Foot")])
            for j in range(n+1):
                a=2*pi*j/n
                r=(.052-.014*q)*(1+.038*sin(27*q+2*a))
                c=mix(skin,accent,.54*smooth((sin(6*a+q*2)-.46)/.37))
                vert(pos+(y*cos(a)+z*sin(a))*r,c,w,(.514+.48*j/n,.04+.95*i/m))
        grid(start,m+1,n+1)
        wrist=points[2];out=points[3]-wrist
        add(limb+"Inner",limb+"Foot",wrist,points[3]+V((-.047*s,.03*f,.005)))
        add(limb+"Outer",limb+"Foot",wrist,points[3]+V((.047*s,-.03*f,.005)))
        web=[]
        for j in range(5):
            d=(j-2)*.024*p["paddle"]
            tip=wrist+out*(1.18-.061*(j-2)**2)+V((s*d,-.74*f*d,0))
            key=limb+("Inner" if j<2 else "Outer" if j>2 else "Foot")
            web.append((tip,key))
            tube([wrist,wrist.lerp(tip,.6),tip,tip+V((.015*f,.011*s,-.009))],[.014,.01,.007,.001],skin,[limb+"Foot",key,key,key],detail(12,8,5))
            if fore or j<4:
                tube([tip,tip+V((.016*f,.012*s,-.008))],[.0052,.0004],horn,[key,key],6)
        for (a,k),(c,l) in zip(web,web[1:]):
            start=len(vertices)
            for i in range(5):
                for j in range(5):
                    q=j/4
                    vert(wrist.lerp(a.lerp(c,q),.06+.196*i*(1-.174*sin(q*pi))),shade(skin,1.48),weights(k,l,q))
            grid(start,5,5)
mesh=b.data.meshes.new(asset)
mesh.from_pydata(vertices,[],faces);mesh.update()
obj=b.data.objects.new(asset,mesh);scene.collection.objects.link(obj)
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(colors):attr.data[i].color=c
bake(mesh,attr,.013*length,.42)
uv=mesh.uv_layers.new(name="Carapace")
for loop in mesh.loops:uv.data[loop.index].uv=uvs[loop.vertex_index]
for polygon in mesh.polygons:polygon.use_smooth=True
mat=b.data.materials.new("Keratin")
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
arm=b.data.armatures.new("Emydid")
rig=b.data.objects.new("Carapace",arm)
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
    t=min(1,frame%50/48)
    a=2*pi*t
    # Emydids use contralateral strokes; recovery feathers the webbed digits.
    for limb,(s,f,points) in limbs.items():
        phase=a+(pi if s*f<0 else 0)
        A,B,C,E=points
        if window==0:
            stride=p["stride"]/length
            shift=V((stride*.259*cos(phase),.006*s*sin(phase),.042*max(0,-sin(phase))))
            C=C+shift;B=B+shift*.56;E=E+shift
        if window==1:
            shift=V((.104*cos(phase),s*(.05+.063*sin(phase)),.088-.035*cos(phase)))
            B=B+shift*.45;C=C+shift
            E=C+V((-.071+.064*cos(phase),s*(.056+.048*sin(phase)),-.019+.035*sin(phase)))
        D[limb]=deform(limb,A,B)
        D[limb+"L"]=deform(limb+"L",B,C)
        D[limb+"Foot"]=deform(limb+"Foot",C,E)
        for tag,h in [("Inner",-1),("Outer",1)]:
            D[limb+tag]=D[limb+"Foot"]@about(points[2],"Z",h*.17*sin(phase) if window==1 else 0)
    reach=0 if window<3 else sin(pi*smooth(t))**2
    watch=.016*sin(a) if window==2 else 0
    retract=.024*(1-cos(a)) if window==2 else 0
    tips=[V(pt) for pt in neck]
    for i in range(1,4):
        tips[i]+=V((-retract*i/3+.015*reach,watch*i/3,-.113*reach*(i/3)**1.5+.016*(window==1)*i/3))
        D["neck"+str(i-1)]=deform("neck"+str(i-1),tips[i-1],tips[i])
    D["head"]=Matrix.Translation((tips[-1]-V(neck[-1]))*length)@about(neck[-1],"Y",.468*reach-.047*sin(a))
    D["mandible"]=D["head"]@about((.418,0,.184),"Y",reach*(.076+.106*sin(a*2)))
    for i in range(1,4):D["tail"+str(i)]=about((-.216,0,.128),"Z",.056*sin(a)*i)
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
