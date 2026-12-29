"""Ursid master. Z up, rostrum towards negative Y. Full soles, articulated claws."""
from pathlib import Path
import bpy as b, os,json,random
import sys
sys.path.insert(0,os.path.abspath("tools"))
from cavity import bake
from math import sin,cos,pi,asin,atan2
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.fps=30


from mathutils import Matrix
key=os.environ["SPECIES"]
P=json.loads(Path('tools/bears.json').read_text())[key]
profile=next(o for o in json.loads(Path("src/bears.json").read_text())["species"].values() if o["asset"]==key)
level=['near','mid','far'].index(os.environ['LOD'])
bulk,hump,dome,ear,snout,ruff,paw=[P[k] for k in ('bulk','hump','forehead','ear','muzzle','neck','paw')]
bones={}
def link(name,parent,x,y,z):
 bones[name]=(parent,Vector((x,y,z)))
link("root",None,0,0,0)
link("hips","root",0,.64,.92)
link("spine_1","hips",0,.22,1.02)
link("spine_3","spine_1",0,-.31,1.08)
link("spine_5","spine_3",0,-.45,1.01)
link("head","spine_5",0,-.957,1.259)
link("mouth","head",0,-1.183,1.21)
link("nose","head",0,-snout+.073,1.195)
link("tail_1","hips",0,1.069,1.004)
limbs=[]
for s,side in [(1,"l"),(-1,"r")]:
 link("ear_1_"+side,"head",s*.171,-1.026,1.47)
 for fore,x,y in [(True,.247,-.556),(False,.248,.771)]:
  limb=("fore" if fore else "hind")+str(s)
  x*=s
  limbs.append((limb,s,fore,x,y))
  parent="spine_3" if fore else "hips"
  for tag,offset,height in [("Girdle",.04,1.129),("Upper",0,.893),("Lower",.132 if fore else -.149,.571),("Heel",.049 if fore else .126,.207),("Foot",.047,.089)]:
   link(limb+tag,parent,x,y+offset,height)
   parent=limb+tag
  for j in range(5):
   link(limb+"Digit"+str(j),parent,x+s*(j-2)*.052*paw,y-.093,.076)
assert len(bones)==51
arm=b.data.armatures.new("Ursidae")
rig=b.data.objects.new("Ursidae",arm)
scene.collection.objects.link(rig)
b.context.view_layer.objects.active=rig
b.ops.object.mode_set(mode="EDIT")
for name,(parent,v) in bones.items():
 joint=arm.edit_bones.new(name)
 joint.head=v
 joint.tail=v+Vector((0,.07,0))
 if parent:joint.parent=arm.edit_bones[parent]
b.ops.object.mode_set(mode="OBJECT")
rig.select_set(False)

rng=random.Random(483)
def ease(t):
 t=min(1,max(0,t));return t*t*(3-2*t)
def mix(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
def blend(a,b,t):
 w={k:v*(1-t) for k,v in a.items()}
 for k,v in b.items():w[k]=w.get(k,0)+v*t
 return w
def chain(t,rows):
 for (a,u),(d,v) in zip(rows,rows[1:]):
  if t<=d:return blend({u:1},{v:1},ease((t-a)/(d-a)))
 return {rows[-1][1]:1}


def skin(p):
 x,y,z=p
 w=chain(y,[(-.97,'head'),(-.72,'spine_5'),(-.41,'spine_3'),(.2,'spine_1'),(.727,'hips'),(1.231,'tail_1')])
 if y<-.879 and z>1.456:
  w=blend(w,{'ear_1_'+('l' if x>0 else 'r'):1},ease((z-1.476)/.136)*ease((abs(x)-.094)/.067))
 if y<-1.213 and z<1.196:w=blend(w,{'mouth':1},ease((-1.213-y)/.127)*ease((1.193-z)/.055))
 if -.94<y<1.121 and z<1.21:
  l,s,front,xc,yc=limbs[(0 if x>0 else 2)+(0 if y<0 else 1)]
  k=ease((1.183-z)/.511)*ease((abs(y)-.107)/.21)*max(ease((abs(x)-.072)/.086),ease((.559-z)/.12))
  q=chain(z,[(a,l+n) for a,n in [(.094,'Foot'),(.202,'Heel'),(.354,'Lower'),(.483,'Lower'),(.68,'Upper'),(.822,'Upper'),(1.041,'Girdle')]])
  if z<.171 and y<yc-.074:
   j=round(min(4,max(0,2+(x-xc)*s/(.052*paw))))
   q=blend(q,{l+"Digit"+str(j):1},ease((yc-.074-y)/.068))
  w=blend(w,q,k)
 return w

V=[];F=[];C=[];W=[];T=[]
def part(rows,axis='z',segments=28,paint=None):
 base=len(V)
 for i,(x,y,z,r,h) in enumerate(rows):
  for j in range(segments):
   a=j*2*pi/segments
   dx=r*cos(a);dy=h*sin(a)
   v=(x+dx,y+dy,z) if axis=='z' else (x+dx,y,z-dy)
   V.append(v)
   if paint:
    color,weight,hair=paint(i,a,v)
    C.append(color);W.append(weight);T.append(hair)
   if i:
    m=base+(i-1)*segments+j;n=base+(i-1)*segments+(j+1)%segments
    F.append((m,n,n+segments,m+segments))
 F.extend([tuple(range(base+segments-1,base-1,-1)),tuple(range(len(V)-segments,len(V)))])
def ball(x,y,z,r,d,h,paint=None):
 n=[16,12,8][level] if paint else 22
 part([(x,y,z+h*sin(a),r*cos(a),d*cos(a)) for a in [(i/n-.5)*3.12 for i in range(n+1)]],segments=n*2,paint=paint)


# Convex lumbar mass and variable shoulder hump above the forelimb girdle.
part([(0,y,z+hump*c*.47,r*bulk,h*bulk+hump*c*.53) for y,z,r,h,c in [
 (-.878,1.02,.151,.208,.05),(-.716,.992,.329,.414,.54),(-.598,.968,.373,.461,.916),(-.49,.962,.393,.493,1),(-.389,.953,.412,.513,.963),
 (-.29,.938,.423,.511,.79),(-.038,.921,.418,.505,.41),(.21,.925,.406,.481,.21),
 (.451,.942,.391,.457,0),(.67,.96,.403,.474,0),(.862,.979,.37,.431,0),
 (1.03,1.003,.301,.338,0),(1.153,1.009,.18,.217,0),(1.211,1.021,.03,.039,0)]],'y')
part([(0,y,z,r*ruff,h*ruff) for y,z,r,h in [(-1.184,1.24,.121,.188),(-1.016,1.224,.271,.291),(-.849,1.136,.334,.363),(-.721,1.093,.344,.384),(-.459,1.067,.23,.257)]],'y')
ball(0,1.179,1.017,.113,.169,.115)
ball(0,-1.052,1.282,.263*bulk,.272,.246+dome*.61)
ball(0,-1.188,1.343+dome*.32,.196*bulk,.15,.175+dome*.56)
part([(0,-1.184-(snout-1.184)*t,z,r*bulk,h) for t,z,r,h in [(1,1.18,.082,.064),(.936,1.189,.121,.107),(.704,1.196,.142,.131),(.468,1.218,.149,.147),(.231,1.263,.191,.179),(0,1.276,.219,.189)]],'y')
for s in [-1,1]:
 ball(s*.139*bulk,-1.162,1.231,.114,.166,.158)
 ball(s*.19*bulk,-1.042,1.49+.097*ear,.112*ear,.084*ear,.118*ear)
 ball(s*.234,-.494,.922,.211*bulk,.243,.368+hump*.37)
 ball(s*.252,.726,.851,.186*bulk,.322,.378)
for l,s,fore,x,y in limbs:
 # Weight-bearing heel flares into the long hind sole. Elbows trail,
 # knees project forward, the metatarsus stays low throughout stance.
 formlist=[(.083,.024,.111,.164),(.163,.049,.107,.111),(.301,.072,.095,.103),(.49,.104,.117,.132),(.595,.125,.129,.148),(.758,.05,.166,.229),(.907,.019,.187,.246),(1.176,.073,.098,.123)] if fore else [(.066,.057,.093,.142),(.157,.119,.089,.105),(.237,.128,.085,.081),(.375,.028,.117,.127),(.551,-.101,.151,.202),(.717,-.092,.176,.269),(.964,-.038,.186,.247),(1.167,.001,.114,.174)]
 part([(x,y+dy,z,r*(paw if z<.47 else bulk),h) for z,dy,r,h in formlist])
 ball(x,y-(.02 if fore else -.003),.073,.136*paw,.177 if fore else .208,.078)
 for j in range(5):
  ball(x+s*(j-2)*.052*paw,y-.157+.016*abs(j-2.3),.054,.038*paw,.084,.052)

def make(name):
 m=b.data.meshes.new(name);m.from_pydata(V,[],F);m.update()
 obj=b.data.objects.new(name,m);scene.collection.objects.link(obj)
 b.context.view_layer.objects.active=obj;obj.select_set(True);return obj
obj=make('Sculpt')
obj.data.remesh_voxel_size=.0141
b.ops.object.voxel_remesh()
for kind in ['SMOOTH','DECIMATE']:
 mod=obj.modifiers.new('Retopo',kind)
 if kind=='SMOOTH':mod.iterations=4;mod.factor=.55
 else:mod.ratio=min(1,[42100,15800,6850][level]/(len(obj.data.polygons)*2))
 b.ops.object.modifier_apply(modifier=mod.name)
V=[v.co.copy() for v in obj.data.vertices];F=[tuple(f.vertices) for f in obj.data.polygons]
tree=BVHTree.FromPolygons(V,F)
surface=len(F)
b.data.objects.remove(obj,do_unlink=True)
dark=(.012,.008,.006);ink=(.003,.002,.002)
ivory=(.834,.788,.659)


def pelt(p):
 x,y,z=p;u=abs(x)
 grain=.044*sin(35*y+11*sin(8*z))+.041*cos(49*z+28*x)
 sun=ease((z-.857)/.564)
 col=tuple(c*(.42+sun*.81+grain+(.128 if z>.811 else 0)) for c in P['coat'])
 if y<-.966 and z>.863:
  mask=ease((-y-1.214)/.187)*ease((1.378-z)/.122)
  col=mix(col,(.351,.195,.101) if key!="moon-bear" else (.238,.152,.111),mask)
  col=mix(col,dark,ease((z-1.485)/.174)*ease((u-.088)/.061))
 if key=="moon-bear":
  crescent=abs(z-(.83+1.14*u))-.064+.11*u
  col=mix(col,ivory,ease((-y-.681)/.124)*ease((.035+grain*.18-crescent)/.044)*ease((.35-u)/.098))
 else:
  frost=ease((z-1.09)/.446)*ease((.61-y)/.866)*ease((y+1.06)/.536)
  col=mix(col,(.521,.349,.209),(.28 if key=="brown-bear" else .116)*frost)
 shade=.93+.071*sin(172*y+65*z)*cos(111*x)+.078*rng.random()
 return tuple(min(.998,max(.001,c*shade)) for c in col)

for v in V:C.append(pelt(v));W.append(skin(v));T.append(True)
def patch(c,bone='head'):return lambda i,a,p:(c,{bone:1},False)
# Muzzle, nasal plane and two recessed nostrils.


ball(0,-snout+.002,1.236,.089,.061,.055,patch((.014,.011,.009),'nose'))
for s in [-1,1]:
 ball(s*.043,-snout-.047,1.236,.021,.014,.015,patch(ink,'nose'))

 def mask(x,z,r,h,layers,slant=0,earPatch=False):
  n=[28,18,12][level]
  base=len(V)
  for i,(scale,lift,tone) in enumerate(layers):
   for j in range(n):
    a=2*pi*j/n;dz=scale*h*sin(a);dx=scale*r*cos(a)
    xx=s*(x+dx+slant*dz)
    zz=z+dz+(.075*dx if not earPatch else 0)
    hit=tree.ray_cast(Vector((xx,-2,zz)),Vector((0,1,0)))[0]
    if hit is None:raise ValueError((xx,zz))
    V.append((xx,hit.y-lift,zz));C.append(tone);W.append(skin(hit) if earPatch else {'head':1});T.append(False)
    if i:
     k=base+(i-1)*n+j;l=base+(i-1)*n+(j+1)%n
     F.append((k,l,l+n,k+n)[::s])


 eye=.15*bulk
 mask(eye,1.351,.025,.021,[(1.73,-.003,(.135,.074,.046)),(1.26,.006,dark),(1,.009,ink),(.77,.012,(.145,.065,.012)),(.55,.014,(.271,.106,.028)),(.49,.015,dark),(.003,.016,ink)])
 mask(eye-.008,1.36,.005,.004,[(1,.018,(.67,.7,.75)),(.01,.02,(1,1,1))])
 mask(.19*bulk,1.49+.097*ear,.071*ear,.084*ear,[(1,-.002,(.163,.098,.061)),(.79,.004,(.081,.043,.023)),(.54,.007,(.046,.026,.021)),(.001,.009,dark)],.09,True)

 # Lip line follows the lateral muzzle.
 n=22
 for j in range(n):
  t=j/(n-1);y=-1.219-(snout-1.23)*t;z=1.139+.013*t+.009*cos(t*4)
  point=tree.ray_cast(Vector((s*.6,y,z)),Vector((-s,0,0)))[0]
  if point is None:raise ValueError('muzzle')
  for dz in [-.006,.006]:
   v=(point.x+s*.003,y,z+dz);V.append(v);C.append(dark);W.append(skin(v));T.append(False)
  if j:
   m=len(V);F.append((m-4,m-2,m-1,m-3)[::-s])


for l,s,fore,x,y in limbs:
 for j in range(5):
  d=j-2
  reach=P["claw"]*(1 if fore else .68)*(1-.09*abs(d))
  part([(x+s*d*(.052*paw+.008*t),y-.203+.016*abs(d-.3)-reach*t,.071-.044*t*t,r,r*.824) for t,r in [(1,.001),(.81,.007),(.55,.011),(.22,.016),(0,.015)]],'y',[10,7,5][level],patch((.164,.114,.079),l+"Digit"+str(j)))

# Guard hairs lie along the contour, longer at the lower cheeks and on the ruff.
for _ in range([6540,1860,0][level]):
 f=F[rng.randrange(surface)]
 p=sum((V[j] for j in f),Vector())/len(f)
 x,y,z=p
 if z<.48 or y< -1.16 or z>1.49:continue
 n=(V[f[1]]-V[f[0]]).cross(V[f[2]]-V[f[0]]).normalized()
 flow=Vector((.31*x,1 if y>.9 else .55,-.16 if y>.98 else -.68))
 tangent=flow-n*flow.dot(n)
 if tangent.length<.06:continue
 side=n.cross(tangent).normalized()*rng.uniform(.003,.014)
 length=rng.uniform(.023,P['guard'])*bulk
 a=p-n*.003
 m=len(V)
 for point,t in [(a-side,.91),(a+side,.91),(a+tangent.normalized()*length+n*length*.37,1.17)]:
  V.append(tuple(point));W.append(skin(p));T.append(True);C.append(tuple(min(.999,v*t) for v in pelt(p)))
 F.append((m,m+1,m+2))
obj=make(key)
mesh=obj.data
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(C):attr.data[i].color=(*c,1)
bake(mesh,attr,.047,.39)
uv=mesh.uv_layers.new(name="Coat")
for l in mesh.loops:
 i=l.vertex_index;x,y,z=V[i]
 drop=ease((.92-z)/.36)*ease((1-y)/.15)
 flow=.25*sin(y*2.6)*ease((1-y)/.4)
 uv.data[l.index].uv=(y*1.09+x*.51+drop*z,(z+flow)*2.14+x*.8+drop*y*1.31) if T[i] else (.015,.97)
for p in mesh.polygons:p.use_smooth=True
mat=b.data.materials.new('Dun');mat.use_nodes=True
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
rig.scale=(1.,)*3

# Bake absolute stance targets in armature space. Scapulae translate with
# the stride; paws roll from the heel while digits stay flat at toe-off.
from math import hypot
T=Matrix.Translation
def swing(j,angle,axis='X'):
 v=bones[j][1]
 return T(v) @ Matrix.Rotation(angle,4,axis) @ T(-v)
rest={j:T(v) for j,(_,v) in bones.items()}
rig.animation_data_create().action=b.data.actions.new("Plantigrade")
scene.frame_start=1;scene.frame_end=249
for mode in range(5):
 for k in range(0,49,2):
  frame=mode*50+k+1
  t=k/48;a=t*2*pi
  moving=mode<2
  bend=ease(min(t,1-t)*4.4) if mode>=3 else 0.
  roll=.064*sin(a)*moving
  bob=.024*sin(2*a-.334)*moving
  body=T((roll,0,bob))
  thorax=body @ swing("spine_3",.017*sin(a),"Y")
  absPose={"root":Matrix.Identity(4),"hips":body,"spine_1":body,"spine_3":thorax,"tail_1":body@swing("tail_1",.221*sin(a-.93),"Z")}
  # Account for species-specific muzzle reach and world scaling.
  height=(.105 if mode==3 else .016)*2.94/profile["length"]+.009*sin(3*a)
  angle=asin((.875-height)/hypot(snout-.474,.145))+atan2(.145,snout-.474)
  neck=thorax@T((0,-.204*bend,-.135*bend))@swing("spine_5",angle*bend+.037*sin(2*a)*(1-bend))
  head=neck@swing("head",(.058 if moving else .094)*sin(a-.234)*(1-bend),"Z")
  absPose.update(spine_5=neck,head=head,mouth=head@swing("mouth",.091*bend*(.56+.44*cos(a*3))),nose=head@swing("nose",.062*sin(a*4)))
  for side in ["l","r"]:
   j="ear_1_"+side
   absPose[j]=head@swing(j,.12*cos(a*2+(side=="l")),"Z")
  for l,s,fore,x,y in limbs:
   phase=(t+.5*(s==-1)+(.19 if fore else 0)+P["step"])%1
   stance=.65 if not mode else .56
   u=min(1,phase/stance)
   v=max(0,(phase-stance)/(1-stance))
   lift=sin(v*pi)**2*moving
   dy=(u-ease(v)-.5)*profile["stride"]*2.94/profile["length"]*stance*moving
   dz=(.128 if not mode else .185)*lift
   for tag,travel,rise in [("Girdle",.12,.08),("Upper",.31,.27),("Lower",.69,.78),("Heel",1,1),("Foot",1,1)]:
    j=l+tag
    shift=T((roll*(1-travel)+s*.022*lift*travel,dy*travel,dz*rise+bob*(1-travel)))
    absPose[j]=shift@swing(j,(-.287*travel if tag in ("Heel","Foot") else .112)*lift)
   for d in range(5):
    j=l+"Digit"+str(d)
    absPose[j]=absPose[l+"Foot"]@swing(j,(.32+.035*d)*lift)
  for j,(parent,v) in bones.items():
   p=rig.pose.bones[j]
   p.rotation_mode='QUATERNION'
   M=rest[j].inverted()@(absPose[parent].inverted() if parent else Matrix.Identity(4))@absPose[j]@rest[j]
   rot=M.to_quaternion()
   if frame>1:rot.make_compatible(p.rotation_quaternion)
   p.location=M.to_translation();p.rotation_quaternion=rot
   p.keyframe_insert("location",frame=frame);p.keyframe_insert("rotation_quaternion",frame=frame)
scene.frame_set(1)
out=Path(os.environ['ASSET_OUT'])/(key+['','-mid','-far'][level]+'.glb')
b.ops.export_scene.gltf(filepath=str(out.resolve()),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
