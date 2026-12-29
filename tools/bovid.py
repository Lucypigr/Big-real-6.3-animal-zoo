"""Bovid rest sculpture. Transfer CC0 locomotion to a forked hoof and six-link flyswatter chain."""
import json
import bpy as b, math, os, random
from math import pi,cos,sin,exp,sqrt
from mathutils import Vector,Quaternion
from pathlib import Path
b.ops.wm.open_mainfile(filepath=str(Path("generated/equid.blend").resolve()))
key=os.environ['SPECIES']
breed=json.loads(Path("tools/bovids.json").read_text())[key]
scene=b.context.scene
rig=b.data.objects["Equid"]
clips={a.name.split('_')[0]:a for a in b.data.actions}
lod=os.getenv("LOD","near")
level=["near","mid","far"].index(lod)
rng=random.Random(241)

rig.name="Bovid"
b.context.view_layer.objects.active=rig
b.ops.object.mode_set(mode="EDIT")
bones=rig.data.edit_bones
feet=[(.15,-.622,"front_leg_foot"),(.2,.736,"back_leg_toe")]
for side,sign in [("_l",1),("_r",-1)]:
    horn=bones.new("horn"+side)
    horn.parent=bones["head"]
    horn.head=(.072*sign,-1.17,1.846)
    horn.tail=(.097*sign,-1.16,1.96)
    for x,y,parent in feet:
        for sign2 in [-1,1]:
            digit=bones.new(parent+side+("_III" if sign2<0 else "_IV"))
            digit.parent=bones[parent+side]
            digit.head=(sign*(x+.017*sign2),y+.023,.088)
            digit.tail=(sign*(x+.021*sign2),y-.04,.017)
            dew=bones.new(parent+side+("_II" if sign2<0 else "_V"))
            dew.parent=digit.parent
            dew.head=(sign*(x+.019*sign2),y+.05,.127)
            dew.tail=(sign*(x+.023*sign2),y+.078,.092)
def caudal(t):
    return (0,.758+.204*(1-(1-t)**4)+.042*t,1.37-breed["tail"]*t)
for i in range(6):
    name="tail_"+str(i+1)
    joint=bones.get(name) or bones.new(name)
    joint.use_connect=False
    if i>=4:joint.parent=bones["tail_"+str(i)]
    joint.head=caudal(i/6)
    joint.tail=caudal((i+1)/6)
b.ops.object.mode_set(mode="OBJECT")
def clamp(x):return min(1,max(0,x))
def ease(x):
    t=clamp(x)
    return t*t*(3-2*t)
def mix(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
def bell(x):return exp(-x*x)
def blend(a,b,t):
    if t<=0:return a
    if t>=1:return b
    m={k:v*(1-t) for k,v in a.items()}
    for k,v in b.items():m[k]=m.get(k,0)+v*t
    return m
def chain(q,keys):
    for (x,a),(y,d) in zip(keys,keys[1:]):
        if q<=y:return blend({a:1},{d:1},ease((q-x)/(y-x)))
    return {keys[-1][1]:1}
def neck(u):
    return chain(u,[(.45,"spine_3"),(.63,"spine_4"),(.81,"spine_5"),(1.03,"spine_6"),(1.14,"head")])
def skin(x,y,z):
    u=-y
    side="_l" if x>0 else "_r"
    w=chain(u,[(-.42,"hips"),(-.15,"spine_1"),(.2,"spine_2"),(.5,"spine_3")])
    n=neck(.62*u+.38*(z-.63))
    n=blend(n,{"head":1},ease((u-1.01)/.128))
    if u>1.3 and z<1.5:n=blend(n,{"mouth":1},.65*ease((1.45+.65*(1.42-u)-z)/.05))
    w=blend(w,n,ease((z-1.22+(u-.72)*.88)/.31)*ease((u-.32)/.26))
    if u>1.12:return n
    front=u>0
    keys=([(.08,"front_leg_foot"),(.18,"front_leg_ankle"),(.33,"front_leg_lower"),(.495,"front_leg_lower"),(.58,"front_leg_upper"),(.87,"front_leg_upper"),(1.02,"front_humerus"),(1.27,"front_scapula")] if front else
        [(.06,"back_leg_toe"),(.132,"back_leg_foot"),(.21,"back_leg_ankle"),(.49,"back_leg_ankle"),(.595,"back_leg_lower"),(.856,"back_leg_lower"),(.98,"back_leg_upper"),(1.23,"back_leg_pelvis")])
    leg=chain(z,[(v,k+side) for v,k in keys])
    # Keep ventral midline and low barrel on spine through the stride.
    depth=ease((abs(u)-(.34 if front else .255))/.17)
    lateral=ease((abs(x)-.019)/.093)
    mask=depth*lateral*ease((1.35-z)/.49)
    return blend(w,leg,max(mask,depth*ease((.68-z)/.07)))
V=[];F=[];C=[];W=[];textured=[]
def vert(p,c=None,w=None,fur=False):
    V.append(tuple(p))
    if c is not None:
        C.append(c);W.append(w);textured.append(fur)
    return len(V)-1
def loft(rows,axis=2,n=32,paint=None):
    # Cross-sections x,y,z, lateral and sagittal radii.
    start=len(V)
    for i,(x,y,z,r,d) in enumerate(rows):
        for j in range(n):
            a=j*2*pi/n
            p=(x+r*cos(a),y+d*sin(a),z) if axis==2 else (x+r*cos(a),y,z+d*sin(a))
            vert(p,*(paint(i,a,p) if paint else ()))
            if i:
                l=start+(i-1)*n+j;k=start+(i-1)*n+(j+1)%n
                F.append((l,k,k+n,l+n))
    F.extend([tuple(range(start+n-1,start-1,-1)),tuple(range(len(V)-n,len(V)))])
def axial(rows):
    loft([(0,-x,z,w,h) for x,z,w,h in rows],1)

# Tucked flank, raised croup, deep brisket, narrow cervical transition.
axial([(-.879,1.234,.044,.051),(-.814,1.216,.161,.218),(-.655,1.193,.237,.313),(-.515,1.183,.263,.33),(-.32,1.182,.248,.289),(-.16,1.152,.25,.293),(.084,1.119,.284,.35),(.335,1.121,.288,.366),(.494,1.138,.246,.376),(.644,1.144,.231,.341),(.748,1.145,.192,.247),(.842,1.151,.115,.13),(.869,1.18,.043,.05)])
loft([(0,-y,z,w,h) for z,y,w,h in [(1.09,.65,.123,.132),(1.231,.677,.181,.207),(1.335,.69,.187,.229),(1.475,.715,.162,.205),(1.572,.789,.136,.189),(1.716,.942,.108,.157),(1.788,1.027,.092,.124),(1.872,1.123,.064,.071)]])
axial([(1,1.755,.049,.062),(1.074,1.75,.121,.133),(1.17,1.737,.142,.169),(1.235,1.725,.145,.16),(1.296,1.696,.122,.132),(1.355,1.633,.094,.112),(1.425,1.545,.08,.1),(1.488,1.491,.081,.096),(1.539,1.48,.076,.078),(1.577,1.468,.054,.059),(1.598,1.456,.029,.029)])
for side in [-1,1]:
    def limb(rows):
        loft([(side*x,y,z,r*(.77+.15*ease((z-.51)/.49)),d*(.79+.16*ease((z-.55)/.51))) for z,x,y,r,d in rows])
    limb([(.062,.15,-.606,.043,.043),(.105,.15,-.591,.049,.049),(.16,.148,-.57,.042,.047),(.211,.148,-.549,.054,.062),(.271,.15,-.56,.037,.039),(.419,.15,-.584,.038,.047),(.499,.151,-.61,.055,.056),(.555,.152,-.605,.061,.064),(.678,.164,-.604,.078,.083),(.796,.176,-.594,.099,.119),(.915,.187,-.592,.116,.168),(1.05,.175,-.637,.15,.193),(1.19,.163,-.6,.154,.206),(1.37,.182,-.49,.132,.132),(1.477,.155,-.416,.06,.073)])
    limb([(.042,.20,.737,.046,.046),(.097,.20,.747,.046,.047),(.151,.2,.772,.065,.06),(.21,.2,.761,.041,.046),(.425,.197,.734,.043,.05),(.524,.197,.747,.059,.071),(.585,.19,.711,.069,.093),(.693,.188,.629,.087,.121),(.784,.19,.553,.114,.155),(.926,.188,.532,.143,.244),(1.048,.169,.56,.17,.285),(1.19,.174,.565,.175,.264),(1.335,.156,.56,.162,.228),(1.472,.134,.53,.071,.105)])
def make(name):
    m=b.data.meshes.new(name)
    m.from_pydata(V,[],F);m.update()
    o=b.data.objects.new(name,m)
    scene.collection.objects.link(o)
    b.ops.object.select_all(action="DESELECT")
    o.select_set(True);b.context.view_layer.objects.active=o
    return o
sculpt=make("Bovid master")
sculpt.data.remesh_voxel_size=[.012,.017,.024][level]
b.ops.object.voxel_remesh()
sm=sculpt.modifiers.new("Tissue","SMOOTH")
sm.factor=.72;sm.iterations=[8,5,3][level]
b.ops.object.modifier_apply(modifier=sm.name)
dec=sculpt.modifiers.new("Contours","DECIMATE")
dec.ratio=min(1,[28000,11500,4500][level]/(len(sculpt.data.polygons)*2))
b.ops.object.modifier_apply(modifier=dec.name)
V=[];F=[tuple(p.vertices) for p in sculpt.data.polygons]
for v in sculpt.data.vertices:
    x,y,z=v.co;u=-y
    # Scapular groove, triceps and femoral hollow.
    groove=bell((u-.35-.27*(z-1))/.041)*bell((z-1.12)/.29)+.8*bell((u+.34+.25*(z-1))/.052)*bell((z-1.024)/.21)
    # Thigh and shoulder masses, throat hollow and subtle rib sweep.
    inside=bell((u+.51-.32*(z-1.1))/.135)*bell((z-1.09)/.35)
    shoulder=bell((u-.55-.24*(z-1.02))/.113)*bell((z-1.15)/.25)
    crestLine=bell((u-.85-.73*(z-1.52))/.064)*bell((z-1.59)/.235)
    chest=bell((u-.59+.42*(z-.94))/.073)*bell((z-.96)/.175)
    x*=1-.052*groove+.061*inside+.072*shoulder+.035*crestLine-.037*chest

    weights=skin(x,y,z)
    neckmask=ease((u-.46)/.36)*ease((z-1.1)/.29)
    width=breed["rib"]+(breed["neck"]-breed["rib"])*neckmask
    width+=(breed["cheek"]-width)*ease((u-1.02)/.17)
    x*=1+(width-1)*ease((z-.68)/.25)
    z+=.071*bell((u-.482)/.31)*ease((z-1.23)/.22)
    z-=.038*bell((u-.38)/.4)*ease((1.14-z)/.28)*ease((z-.71)/.09)
    ivory=(1,.956,.876)
    dark=(.016,.011,.01)
    rust=(.423,.112,.026)
    flank=z-.938-.061*sin(5*y)
    col=mix(breed["coat"],ivory,ease(-flank/.075)*ease((.67-abs(y))/.15))
    if key=="gemsbok":
        col=mix(col,dark,ease((.081-abs(flank))/.057)*ease((.58-abs(y))/.12))
        col=mix(col,dark,ease((.044-abs(x))/.035)*ease((z-1.28)/.14))
        band=abs(u-.612-.23*(z-1.13)) if u>0 else abs(u+.69+.32*(z-1.13))
        col=mix(col,dark,ease((.094-band)/.052)*ease((1.28-z)/.16))
        if z<.82:col=mix(col,ivory,ease((.814-z)/.11))
        if z<.79:col=mix(col,dark,ease((abs(x)-.174)/.027)*ease((z-.32)/.13))
    elif key=="scimitar":
        col=mix(col,rust,ease((u-.365-.35*(z-1.17))/.196)*ease((z-.775)/.225))
    else:
        col=mix(col,ivory,max(ease((.87-z)/.1),ease((y-.529-.41*(z-1.03))/.15)))
        col=mix(col,(.113,.061,.036),bell((u-.881)/.126)*bell((z-1.349)/.337))
    if u>.91:
        base=ivory if key!="addax" else (.214,.115,.068)
        col=mix(col,base,ease((u-1.06)/.146))
        if key=="addax":
            blaze=abs(u-1.399+.69*abs(x))
            col=mix(col,ivory,ease((.064-blaze)/.04)*ease((z-1.596)/.078))
            col=mix(col,dark,.89*ease((z-1.78)/.063)*ease((u-1.13)/.113))
        else:
            brow=abs(u-1.27+.29*(z-1.76))
            muzzle=abs(u-1.473-.37*(1.565-z))
            mask=max(ease((.053-brow)/.034),ease((.061-muzzle)/.039),ease((.047-abs(x))/.031)*ease((z-1.473)/.08)*ease((u-1.21)/.11))
            col=mix(col,dark if key=="gemsbok" else rust,mask)
        col=mix(col,dark,ease((u-1.529+.35*(z-1.45))/.039))
    shade=1-.24*groove+.09*shoulder+.08*inside-.14*crestLine-.14*chest
    vert((x,y,z),tuple(clamp(q*shade) for q in col),weights,True)
bodyEnd=len(V)
b.data.objects.remove(sculpt,do_unlink=True)
from mathutils.bvhtree import BVHTree
surface=BVHTree.FromPolygons(V,F)
dark=(.018,.009,.006)
for s in [-1,1]:
    end="_l" if s==1 else "_r"

    for x,y,bone in feet:
        for digit in [-1,1]:
            name=bone+end+("_III" if digit<0 else "_IV")
            loft([(s*(x+digit*(r*breed["hoof"]+.002)),y+off,z,r*breed["hoof"],d) for z,off,r,d in [(.003,-.013,.021,.065),(.014,-.015,.024,.067),(.044,-.001,.023,.047),(.079,.019,.018,.037),(.096,.023,.013,.026)]],2,[18,12,8][level],
                lambda i,a,p:(mix(dark,(.14,.092,.063),i/6),{name:1},True))
            dew=bone+end+("_II" if digit<0 else "_V")
            loft([(s*(x+digit*.021),y+off,z,r,r) for z,off,r in [(.091,.078,.002),(.117,.065,.014),(.143,.049,.012)]],2,8,
                 lambda i,a,p:(dark,{dew:1},True))
    def ear(i,a,p):
        tone=mix(dark,(.55,.305,.127),[.58,.89,.76,.19,0][i])
        lining=ease((-sin(a)+s*.22*cos(a)-.44)*2)*[0,.78,1,.68,0][i]
        return mix(tone,(.956,.737,.528),lining),chain(i,[(0,'head'),(1,'ear_1'+end),(3,'ear_2'+end)]),True
    loft([(s*(.082+x*breed["ear"]),-y,1.803+z*breed["ear"],r,d) for x,y,z,r,d in [(0,1.124,0,.04,.032),(.073,1.095,.071,.066,.032),(.151,1.072,.138,.078,.025),(.223,1.043,.203,.043,.017),(.264,1.022,.247,.003,.003)]],2,16,ear)
    # Tapered, annulated sheaths on an arc with optional corkscrew displacement.
    steps=[88,45,18][level]
    n=[14,10,7][level]
    start=len(V)
    def horn(t):
        angle=.397+breed["bend"]*t
        r=breed["horn"]/breed["bend"]
        twist=breed["twist"]*ease(4*t)
        return Vector((s*(.072+(.202 if twist else .13)*t+twist*sin(11*t)),
                       -1.17+r*(cos(.397)-cos(angle))+twist*cos(11*t),
                       1.846+r*(sin(angle)-sin(.397))))
    for i in range(steps+1):
        t=i/steps
        center=horn(t)
        axis=(horn(t+.001)-horn(t-.001)).normalized()
        v=axis.cross(Vector((1,0,0))).normalized()
        h=axis.cross(v)
        ring=0 if level==2 else cos(42*pi*t)*ease((.75-t)*5)
        radius=(.046*(1-t)**.79+.001)*(1+.088*ring)
        for j in range(n):
            a=2*pi*j/n
            tone=mix((.018,.012,.009),(.145,.117,.098),.37+.31*ring+.127*cos(4*a))
            vert(center+(cos(a)*v+sin(a)*h)*radius,tone,{"horn"+end:1},True)
            if i:
                k=start+n*(i-1)+j;l=start+n*(i-1)+(j+1)%n
                F.append((k,l,l+n,k+n))
    F.append(tuple(range(len(V)-n,len(V))))
    # Project raised lids, cornea, pupil and recessed nostril on the same surface as the LOD.
    def patch(y,z,ry,rz,slope,rings):
        n=[28,16,10][level]
        start=len(V)
        for i,(r,h,c) in enumerate(rings):
            for j in range(n):
                a=2*pi*j/n
                u=y+r*ry*cos(a)
                t=z+r*rz*sin(a)*(1-.39*abs(cos(a)) if z>1.7 else 1)+slope*(u-y)
                hit=surface.ray_cast((s,u,t),(-s,0,0))[0]
                assert hit,(u,t)
                vert((hit.x+s*h,u,t),c,{"head":1})
                if i:
                    k=start+(i-1)*n+j;l=start+(i-1)*n+(j+1)%n
                    F.append((k,l,l+n,k+n)[::s])
    black=(.002,.001,.001)
    patch(-1.279,1.753,.034,.019,.23,[(1.64,-.002,(.38,.174,.074)),(1.24,.012,(.083,.049,.023)),(1,.006,black),(.91,.011,dark),(.72,.015,(.055,.018,.006)),(.44,.018,(.028,.012,.004)),(.001,.02,black)])
    patch(-1.279,1.754,.019,.005,.19,[(1,.019,black),(.001,.021,black)])
    patch(-1.291,1.76,.003,.002,0,[(1,.02,(.49,.56,.61)),(.001,.022,(1,1,1))])
    patch(-1.526,1.493,.018,.022,-.49,[(1.4,-.001,(.19,.124,.094)),(1.16,.009,(.104,.072,.057)),(.92,.011,(.047,.034,.029)),(.74,.003,black),(.001,.003,black)])
    patch(-1.509,1.432,.039,.004,.06,[(1.2,.001,(.14,.086,.062)),(.88,.004,dark),(.001,.005,black)])

# Raised mane on the actual LOD's shoulder ridge.
tufts=[]
for j in range(24):
    y=-1.064+.035*j
    z=surface.ray_cast((0,y,3),(0,0,-1))[0].z
    h=breed["mane"]*.212*sin(pi*j/23)
    tufts.append((0,y,z-.009+h*.35,.012+.014*sin(pi*j/23),.024+h*.65))
loft(tufts,1,[14,10,7][level],lambda i,a,p:(dark if key!="scimitar" else rust,skin(*p),True))
def tail(i,a,p):
    tone=mix(dark,breed["coat"],ease((i-7)/3))
    return tone,chain(18-i,[(3*j,"tail_"+str(j+1)) for j in range(6)]),True
loft([(*caudal(j/18),r,r*.81) for j,r in reversed(list(enumerate([.052,.051,.05,.046,.043,.036,.032,.027,.025,.026,.032,.04,.046,.051,.052,.046,.037,.018,.002])))],2,[24,16,10][level],tail)
obj=make(key.title())
def project(y,z):return ((1.13-y)/2.9,z/2.32)
if level==2:
    atlas=b.data.images.load(str(Path(f"generated/dun-color.png").resolve()))
    pixels=atlas.pixels[:]
    for i,(x,y,z) in enumerate(V[:bodyEnd]):
        a,d=project(y,z)
        k=4*(int(a*1024)+1024*int(d*512))
        C[i]=tuple(c*j for c,j in zip(C[i],pixels[k:k+3]))
mesh=obj.data
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(C):attr.data[i].color=(*c,1)
uv=mesh.uv_layers.new(name="Coat")
for l in mesh.loops:
    i=l.vertex_index
    x,y,z=V[i]

    coords=project(y,z) if i<bodyEnd else (.045+.01*sin(13*y),.1+.24*z)
    uv.data[l.index].uv=coords if textured[i] else (.015,.97)
for p in mesh.polygons:p.use_smooth=True
mat=b.data.materials.new('Velvet');mat.use_nodes=True
mesh.materials.append(mat)
nt=mat.node_tree;sh=nt.nodes.get('Principled BSDF')
sh.inputs['Roughness'].default_value=.65
near=not level
asset='dun'
if level<2:
 def texture(suffix):
  img=b.data.images.load(os.path.abspath('generated/'+asset+('-mid-' if not near else '-')+suffix+'.png'));img.colorspace_settings.name='Non-Color'
  node=nt.nodes.new('ShaderNodeTexImage');node.image=img;return node.outputs['Color']
 pigment=texture('color')
 pigment.node.image.colorspace_settings.name='sRGB'
 nt.links.new(pigment,sh.inputs[0])
 normal=nt.nodes.new('ShaderNodeNormalMap')
 nt.links.new(texture('normal'),normal.inputs['Color']);nt.links.new(normal.outputs[0],sh.inputs['Normal'])
 split=nt.nodes.new('ShaderNodeSeparateColor');nt.links.new(texture('orm'),split.inputs[0])
 nt.links.new(split.outputs[1],sh.inputs['Roughness']);nt.links.new(split.outputs[2],sh.inputs['Metallic'])
for bone in rig.data.bones:obj.vertex_groups.new(name=bone.name)
for i,row in enumerate(W):
    top=sorted(row.items(),key=lambda p:-p[1])[:4]
    mass=sum(w for _,w in top)
    for name,w in top:
        if w>0:obj.vertex_groups[name].add([i],w/mass,'REPLACE')
obj.parent=rig
obj.modifiers.new("Skin","ARMATURE").object=rig
rig.rotation_mode="XYZ"
rig.rotation_euler.z=pi/2
rig.scale=(.9,)*3
# Resample source loops into the player timeline before removing source actions.
def sample(name,t):
    action=clips[name]
    rig.animation_data.action=action
    start,last=action.frame_range
    f=start+(last-start)*t
    scene.frame_set(int(f),subframe=f-int(f))
    return [p.matrix_basis.decompose() for p in rig.pose.bones]
frames={}
for i,name in enumerate(["walk","trot","idle","eating","eating"]):
    for k in range(0,49,2):
        t=k/48
        if i<2:t+=breed["cadence"]*sin(4*pi*t)

        pose=sample(name,t%1)
        for j,bone in enumerate(rig.pose.bones):
            loc,q,scale=pose[j]
            if bone.name in {f"tail_{k}" for k in range(1,7)}:
                # Transferred tail motion would swing through the rump.
                q=Quaternion((0,0,1),.065*sin(2*pi*t-int(bone.name[-1])*.54))
                pose[j]=(Vector(),q,scale)
            if bone.name.endswith(("_II","_III","_IV","_V")):
                phase=.5*("_r_" in bone.name)+.24*bone.name.startswith('back')
                flex=.07*(1 if bone.name.endswith(("_IV","_V")) else -1)
                pose[j]=(loc,Quaternion((0,0,1),flex*max(0,cos(2*pi*(t+phase))) if i<2 else 0),scale)
        if i>=3:
            idle=sample("idle",t%1)
            f=ease(min(t,1-t)*5)*(.85 if i==3 else 1)
            pose=[(a.lerp(x,f),bq.slerp(q,f),s) for (a,bq,s),(x,q,_) in zip(idle,pose)]
        frames[i*50+k+1]=pose
rig.animation_data_clear()
for a in list(b.data.actions):b.data.actions.remove(a)
rig.animation_data_create().action=b.data.actions.new("Bovid")
scene.frame_start=1;scene.frame_end=249
for frame,pose in frames.items():
    for p,(loc,rot,scale) in zip(rig.pose.bones,pose):
        p.rotation_mode="QUATERNION"
        p.location=loc
        if frame!=1:rot.make_compatible(p.rotation_quaternion)
        p.rotation_quaternion=rot
        p.keyframe_insert("location",frame=frame)
        p.keyframe_insert("rotation_quaternion",frame=frame)
scene.frame_set(1)
asset=key
b.ops.export_scene.gltf(filepath=os.path.abspath(os.path.join(os.getenv('ASSET_OUT','public'),asset)+('' if near else '-'+lod)+'.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
