"""Przewalski's horse. Metre-scale rest sculpture around the Equid armature."""
import json
import bpy as b, math, os, random
from math import pi,cos,sin,exp,sqrt
from mathutils import Vector,Quaternion
from pathlib import Path
b.ops.wm.open_mainfile(filepath=str(Path("generated/equid.blend").resolve()))
key=os.getenv("SPECIES","takhi")
breed=json.loads(Path("tools/equid/zebras.json").read_text())[key] if key!="takhi" else None
scene=b.context.scene
rig=b.data.objects["Equid"]
clips={a.name.split('_')[0]:a for a in b.data.actions}
lod=os.getenv("LOD","near")
level=["near","mid","far"].index(lod)
rng=random.Random(241)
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
# Pelvic mound, hollow flank, barrel, withers, brisket.
axial([(-.903,1.196,.043,.038),(-.85,1.166,.186,.196),(-.74,1.161,.28,.284),(-.55,1.153,.328,.35),(-.38,1.12,.315,.35),(-.24,1.09,.302,.34),(-.03,1.066,.345,.38),(.15,1.066,.363,.395),(.36,1.11,.35,.397),(.51,1.14,.318,.412),(.654,1.15,.287,.354),(.773,1.15,.224,.256),(.876,1.145,.15,.15),(.908,1.14,.045,.048)])
loft([(0,-y,z,w,h) for z,y,w,h in [(1.05,.645,.152,.16),(1.2,.682,.238,.237),(1.382,.709,.26,.303),(1.498,.737,.236,.293),(1.61,.829,.19,.275),(1.73,.957,.158,.223),(1.804,1.03,.14,.186),(1.878,1.115,.11,.11),(1.915,1.15,.04,.045)]])
# Mandible, brow, narrowing bridge, fleshy muzzle and lower lip.
axial([(.98,1.756,.078,.098),(1.083,1.737,.147,.176),(1.16,1.729,.166,.204),(1.239,1.708,.16,.184),(1.297,1.678,.136,.151),(1.369,1.614,.114,.139),(1.43,1.536,.102,.134),(1.485,1.476,.115,.113),(1.53,1.469,.104,.085),(1.578,1.463,.073,.062),(1.598,1.455,.038,.035)])
for side in [-1,1]:
    def limb(rows):
        loft([(side*x,y,z,r,d) for z,x,y,r,d in rows])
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
sculpt=make("Steppe master")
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
    col=mix((.56,.274,.098),(.935,.772,.465),ease((1.085-z+.041*sin(7*u))/.305)*ease((.61-abs(u))/.24))
    # Countershading follows the arched back rather than a horizontal band.
    col=mix(col,(.127,.047,.018),.75*ease((z-1.056-.07*cos(u*9))/.51))
    if z<.9:
        stripe=.36*bell((z-.624+.043*sin(22*y))/.135)*(.5+.5*sin(92*z-11*y))
        col=mix(col,(.034,.018,.012),clamp(ease((.746-z+.04*sin(12*y))/.316)+stripe))
    if u>.93:
        face=mix((.308,.121,.042),(.667,.367,.167),ease((1.869-z)/.27))
        face=mix(face,(.985,.853,.654),ease((u-z*.53-.538)/.133))
        face=mix(face,(.078,.056,.048),ease((u-.43*z-.77)/.158))
        # Highlight cheekbone and lower orbit; feather colour across the jowl.
        face=mix(face,(.98,.722,.427),.68*bell((u-1.276)/.087)*bell((z-1.726)/.054))
        face=mix(face,(.094,.038,.017),.8*bell((u-1.284)/.055)*bell((z-1.753)/.034))
        face=mix(face,(.277,.126,.067),.51*bell((u-1.32)/.032)*bell((z-1.651)/.054))
        col=mix(col,face,ease((u-.93)/.216))
    if z>1.32 and u<1:
        col=mix(col,(.049,.022,.012),ease((z-1.32)/.12)*bell(x/.032))
    shade=1-.29*groove+.11*shoulder+.085*inside-.14*crestLine-.15*chest
    weights=skin(x,y,z)
    if breed:
        # Preserve bind weights through local changes to muscle and tissue.
        barrel=ease((z-.73)/.24)
        neckmask=ease((u-.46)/.36)*ease((z-1.1)/.29)
        head=ease((u-1.02)/.17)
        width=breed["rib"]+(breed["quarter"]-breed["rib"])*ease((-u-.16)/.32)
        width+=(breed["neck"]-width)*neckmask
        width+=(breed["cheek"]-width)*head
        x*=1+(width-1)*barrel+(breed["stock"]-1)*(1-barrel)*ease((z-.12)/.26)
        z+=breed["tuck"]*bell((u+.13)/.33)*bell((z-.87)/.23)
        z-=breed["dewlap"]*bell(x/.081)*bell((u-.91)/.137)*bell((z-1.33)/.144)
        spine=bell(x/.039)*ease((z-1.29)/.135)*ease((.91-u)/.43)
        col=mix((.99,.985,.98),(.019,.016,.015),spine)
    vert((x,y,z),tuple(clamp(q*shade) if breed else q*shade for q in col),weights,True)
bodyEnd=len(V)
b.data.objects.remove(sculpt,do_unlink=True)
from mathutils.bvhtree import BVHTree
surface=BVHTree.FromPolygons(V,F)
dark=(.018,.009,.006)
for s in [-1,1]:
    end="_l" if s==1 else "_r"
    for x,y,bone in [(.15,-.622,"front_leg_foot"),(.2,.736,"back_leg_toe")]:
        loft([(s*x,y+off,z,r,r*1.26) for z,off,r in [(.004,-.006,.062),(.014,-.006,.071),(.032,-.008,.069),(.086,.018,.054),(.102,.024,.043)]],2,[20,12,8][level],
            lambda i,a,p: (mix((.014,.008,.005),(.093,.063,.039),(.44+.22*cos(18*a)) if i in [1,2,3] else .09),{bone+end:1},True))
    def ear(i,a,p):
        lining=clamp((-sin(a)+s*.26*cos(a)-.58)*4)*[0,.65,1,.78,0][i]
        if breed:
            tone=mix((.84,.78,.66),dark,[.42,.05,.08,.63,1][i])
            return mix(tone,(.23,.141,.116),lining),chain(1.857+(p[2]-1.857)/breed["ear"],[(1.9,'ear_1'+end),(1.99,'ear_2'+end)]),True
        return (mix(mix((.41,.22,.096),dark,i*i/16),(.12,.066,.041),lining),chain(p[2],[(1.9,'ear_1'+end),(1.99,'ear_2'+end)]),True)
    loft([(s*x*(1+.54*(breed["ear"]-1)),-y,1.857+(z-1.857)*breed["ear"],r*(1+(breed["round"]-1)*ease((z-1.857)/.102)),d) if breed else (s*x,-y,z,r,d) for x,y,z,r,d in [(.067,1.172,1.857,.042,.043),(.079,1.189,1.934,.04,.027),(.094,1.207,1.995,.041,.021),(.105,1.222,2.044,.027,.017),(.11,1.24,2.068,.004,.006)]],2,16,ear)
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
    patch(-1.279,1.753,.034,.019,.23,[(1.92,-.002,(.38,.174,.074)),(1.24,.012,(.083,.049,.023)),(1,.006,black),(.91,.011,dark),(.72,.015,(.055,.018,.006)),(.44,.018,(.028,.012,.004)),(.001,.02,black)])
    patch(-1.279,1.754,.019,.005,.19,[(1,.019,black),(.001,.021,black)])
    patch(-1.291,1.76,.003,.002,0,[(1,.02,(.49,.56,.61)),(.001,.022,(1,1,1))])
    patch(-1.526,1.493,.023,.032,-.49,[(1.4,-.001,(.19,.124,.094)),(1.16,.009,(.104,.072,.057)),(.92,.011,(.047,.034,.029)),(.74,.003,black),(.001,.003,black)])
    patch(-1.497,1.419,.056,.004,.06,[(1.2,.001,(.14,.086,.062)),(.88,.004,dark),(.001,.005,black)])
def crest(u):
    pts=[(.39,1.49),(.51,1.546),(.59,1.64),(.739,1.746),(.91,1.837),(1.09,1.923),(1.18,1.934)]
    for (x,z),(y,t) in zip(pts,pts[1:]):
        if u<=y:return z+(t-z)*(u-x)/(y-x)
# Continuous ridge under a graded fringe. Adjacent sections use the same neck weights.
def mane(u):
    # Keep the lower continuous ridge behind the exposed clumps. Use
    # the same crest field at all distances, even with fewer guard hairs.
    height=(.091+.037*sin((u-.4)*4))*ease((u-.39)/.17)*ease((1.18-u)/.16)
    if breed:height*=breed["crest"]
    bundle=sin(83*u+.91*cos(30*u))
    return height*(.96+.081*bundle+.044*cos(154*u)),bundle
count=[64,38,24][level]
for side in [-1,1]:
    start=len(V)
    for j in range(count+1):
        u=.406+.736*j/count
        h,bundle=mane(u)
        z=crest(u)
        for k,(t,width) in enumerate([(-.38,.023),(.12,.052),(.62,.045),(.92,.032),(1,0)]):
            x=side*width*min(1,h/.058)
            base=mix(dark,(.083,.047,.025),.14+.12*rng.random()+.13*t+.11*bundle)
            tone=mix(base,(.244,.111,.042),.64*ease((.33-t+.12*bundle)/.65))
            if breed:tone=mix(dark,(.68,.61,.49),ease(.5-1.5*cos(2*pi*breed["bands"]*.94*(u+.61*(z-1.55)))))
            vert((x,-u+(.032+.008*bundle)*t,z+t*h*.79),tone,neck(u),True)
            if j and k:
                v=len(V)-1
                F.append((v-6,v-1,v,v-5)[::-side])
fringeStart=len(V)
for j in range([364,126,46][level]):
    u=rng.uniform(.415,1.139)
    h,bundle=mane(u)
    x=rng.uniform(-.055,.055)*min(1,h/.058)
    z=crest(u)
    sun=rng.random()
    col=mix(dark,(.166,.09,.045),.12+.56*sun**3+.094*bundle)
    if breed:col=mix(dark,(.82,.73,.61),sun*ease(.5-1.5*cos(2*pi*breed["bands"]*.94*(u+.61*(z-1.55)))))
    lean=rng.uniform(.019,.048)+.019*cos(54*u)+.012*bundle
    tip=rng.uniform(.83,1.18)+.067*sin(109*u)-.21*(abs(x)/.055)**2
    # Tangential fibres break up the seam over the sides of the neck.
    side=1 if x>0 else -1
    fan=sin(93*u+side)*.011
    def bristle(i,a,p):
        root=mix(dark,(.32,.164,.076),.48+.21*bundle)
        return (mix(root if i==0 else dark,col,(.08,.46,1)[i]),neck(u),True)
    loft([(x*(1+.17*t)+fan*t*t,-u+lean*t*(.7+.3*t),z+t*h,r,r*.53)
          for t,r in [(-.23,.0084),(.48,.0054),(tip,.00039)]],2,4,bristle)
tailStart=len(V)
for j in range([96,39,14][level]):
    a=2*pi*rng.random()
    d=rng.random()**.5
    length=rng.uniform(.84,1.16)
    col=mix(dark,(.148,.066,.024),rng.random()**2)
    flyaway = j%3==0
    curl=.025+.035*d
    if breed:curl*=.39;length=.96+.44*(length-1)
    rows=[]
    for i,r in enumerate([.043,.037,.028,.032,.037,.035,.028,.018,.001]):
        t=i/8
        w=d*(.05+.04*t+.02*sin(t*11+a))
        w*=1+t*(.56 if flyaway else -.04)
        r*= (.4 if flyaway else .86)*(1-.24*t)
        if breed:
            tuft=ease((t-.54)/.21)
            w*=.24+.46*tuft
            r*=.5+.46*tuft
        rows.append((w*cos(a)+curl*t*sin(a+6*t),.733+length*t,1.382+w*sin(a)+curl*t*cos(a+9*t),r,r))
    loft(rows[::-1],1,6,lambda i,a,p:(mix(col,(.54,.49,.4) if breed else (.267,.126,.05),ease((1.16-p[1])/.36)),chain(p[1],[(.74,"tail_1"),(1.05,"tail_2"),(1.39,"tail_3"),(1.74,"tail_4")]),True))
obj=make(key.title())
def project(y,z):return ((1.13-y)/2.9,z/2.32)
if breed and level==2:
    atlas=b.data.images.load(str(Path(f"generated/{key}-color.png").resolve()))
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
    # Bend the texture coordinates with the neck and down the shoulder.
    # Blend projections continuously so the brushed grain cannot split at a joint.
    slope=ease((.92-z)/.43)
    flow=(.17*sin(5*y+1.6*z)+.39*ease((-y-.53)/.6)+.24*ease((y-.22)/.55))
    if fringeStart<=i<tailStart:
        coords=(z*1.8,y*3.2+x*.81)
    else:
        coords=(y*1.34+x*.68+slope*z*.63,(z-flow)*2.65+x*.83+slope*y*1.7)
    if breed:coords=project(y,z) if i<bodyEnd else (.045+.01*sin(13*y),.1+.32*z)
    uv.data[l.index].uv=coords if textured[i] else (.015,.97)
for p in mesh.polygons:p.use_smooth=True
mat=b.data.materials.new('Dun');mat.use_nodes=True
mesh.materials.append(mat)
nt=mat.node_tree;sh=nt.nodes.get('Principled BSDF')
sh.inputs['Roughness'].default_value=.65
near=not level
asset='dun'
if level<2:
 def texture(suffix):
  img=b.data.images.load(os.path.abspath('generated/'+(key if breed and suffix=='color' else asset)+('-mid-' if not near else '-')+suffix+'.png'));img.colorspace_settings.name='Non-Color'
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
        if breed and i<2:t+=breed["cadence"]*sin(4*pi*t)
        pose=sample(name,t%1)
        if i>=3:
            idle=sample("idle",t%1)
            f=ease(min(t,1-t)*5)*(.85 if i==3 else 1)
            pose=[(a.lerp(x,f),bq.slerp(q,f),s) for (a,bq,s),(x,q,_) in zip(idle,pose)]
        frames[i*50+k+1]=pose
rig.animation_data_clear()
for a in list(b.data.actions):b.data.actions.remove(a)
rig.animation_data_create().action=b.data.actions.new("Steppe")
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
