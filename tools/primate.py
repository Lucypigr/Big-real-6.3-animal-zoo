"""Macaques. Work in quadrants of a metre, forward -Y. Export metres."""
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
P=json.loads(Path('tools/primates.json').read_text())[key]
profile=next(o for o in json.loads(Path("src/primates.json").read_text())["species"].values() if o["asset"]==key)
level=['near','mid','far'].index(os.environ['LOD'])
bulk,ear,snout,ruff,paw=[P[k] for k in ('bulk','ear','muzzle','ruff','paw')]
lion=key=="lion-tailed-macaque"
def tail(u):
 return Vector((0,1.026+P["tail"]*(u-.124*u*u),1.096+P["tail"]*(.132*sin(1.91*pi*u)-.212*u)))
bones={}
def link(name,parent,x,y,z):
 bones[name]=(parent,Vector((x,y,z)))
link("root",None,0,0,0)
link("hips","root",0,.64,.92)
link("spine_1","hips",0,.22,1.02)
link("spine_3","spine_1",0,-.31,1.08)
link("spine_6","spine_3",0,-.45,1.01)
link("head","spine_6",0,-.957,1.259)
link("mouth","head",0,-1.183,1.21)
link("nose","head",0,-snout+.073,1.195)
for k in range(8):link("tail_"+str(k+1),"hips" if not k else "tail_"+str(k),*tail(k/8))
limbs=[]
for s,side in [(1,"l"),(-1,"r")]:
 link("ear_1_"+side,"head",s*.259,-.958,1.282)
 for fore,x,y in [(True,.23,-.534),(False,.203,.692)]:
  limb=("fore" if fore else "hind")+str(s)
  x*=s
  limbs.append((limb,s,fore,x,y))
  parent="spine_3" if fore else "hips"
  for tag,offset,height in [("Girdle",.04,1.052),("Upper",0,.893),("Lower",.133 if fore else -.201,.571),("Heel",.049 if fore else .126,.207),("Foot",.047,.089)]:
   link(limb+tag,parent,x,y+offset,height)
   parent=limb+tag
  for j in range(5):
   link(limb+"Digit"+str(j),parent,x+s*(j-2)*.041*paw,y-.083,.048)
assert len(bones)==58
arm=b.data.armatures.new("Cercopithecidae")
rig=b.data.objects.new("Cercopithecidae",arm)
scene.collection.objects.link(rig)
b.context.view_layer.objects.active=rig
b.ops.object.mode_set(mode="EDIT")
for name,(parent,v) in bones.items():
 joint=arm.edit_bones.new(name)
 joint.head=v*.25
 joint.tail=v*.25+Vector((0,.07,0))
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
 w=chain(y,[(-.97,'head'),(-.72,'spine_6'),(-.41,'spine_3'),(.2,'spine_1'),(.727,'hips'),(1.231,'tail_1')])
 if y<-.831 and z>.87:
  w=blend(w,{"head":1},ease((-y-.831)/.107))
  if z>1.181:w=blend(w,{'ear_1_'+('l' if x>0 else 'r'):1},ease((abs(x)-.201)/.062)*ease((y+1.101)/.074))
 if y<-1.181 and z<1.199:w=blend(w,{'mouth':1},ease((-1.181-y)/.084)*ease((1.198-z)/.052))
 if y>.93 and z>.78:
  w=chain(y,[(.93,"hips")]+[(tail((i+.35)/8).y,"tail_"+str(i+1)) for i in range(8)])
 if -.887<y<1.041 and z<1.117 and not (y>.926 and z>.848):
  l,s,front,xc,yc=limbs[(0 if x>0 else 2)+(0 if y<0 else 1)]
  k=ease((1.147-z)/.427)*ease((abs(y)-.074)/.174)*max(ease((abs(x)-.072)/.086),ease((.559-z)/.12))
  q=chain(z,[(a,l+n) for a,n in [(.061,'Foot'),(.202,'Heel'),(.354,'Lower'),(.483,'Lower'),(.68,'Upper'),(.822,'Upper'),(1.041,'Girdle')]])
  if z<.171 and y<yc-.074:
   j=round(min(4,max(0,2+(x-xc)*s/(.041*paw))))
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


# Slim lower ribcage, sloping shoulder panels, compact ischial seat.
part([(0,y,z,r*bulk,h*bulk) for y,z,r,h in [
 (-.818,1.051,.112,.136),(-.614,1.042,.235,.309),(-.481,1.014,.268,.341),(-.202,.993,.271,.349),(.092,.967,.253,.312),(.354,.986,.227,.289),(.611,.989,.249,.288),(.822,.978,.241,.259),(1.002,1.022,.186,.173),(1.06,1.04,.091,.078)]],"y")
ball(0,-.77,1.109,.224,.341,.247)
ball(0,-.993,1.317,.253,.264,.256)
ball(0,-1.126,1.284,.227,.187,.197)
ball(0,-1.219,1.188,.124,.142,.137)
ball(0,-snout+.109,1.167,.151,.124,.102)
ball(0,-1.062,1.066,.189,.205,.153)
for sign in [-1,1]:
 ball(sign*.112,-1.247,1.378,.118,.048,.049)
 ball(sign*.175,-1.134,1.226,.073,.108,.095)
 ball(sign*.211,-.958,1.278,.131*ear,.061,.118*ear)
 ball(sign*.198,-.987,1.181,ruff*.68+.04,.203,ruff+.139)
 ball(sign*.208,-.523,.979,.112,.185,.238)
 ball(sign*.176,.64,.871,.131*bulk,.228,.276)
 ball(sign*.127,.937,.849,.109,.084,.12)
for l,sign,fore,x,y in limbs:
 shape=[(.047,.049,.067,.069),(.172,.022,.066,.087),(.35,.061,.073,.09),(.549,.139,.095,.117),(.764,.068,.104,.132),(.935,-.007,.118,.169),(1.061,.01,.09,.121)] if fore else [(.07,.107,.072,.071),(.158,.133,.061,.079),(.322,.097,.078,.105),(.468,-.054,.092,.133),(.586,-.178,.129,.165),(.764,-.135,.169,.224),(.961,-.056,.138,.226),(1.066,-.029,.121,.158)]
 part([(x,y+dy,z,r*bulk,h) for z,dy,r,h in shape])
 ball(x,y+.011,.066,.103*paw,.147 if fore else .168,.063)
def make(name):
 m=b.data.meshes.new(name);m.from_pydata(V,[],F);m.update()
 obj=b.data.objects.new(name,m);scene.collection.objects.link(obj)
 b.context.view_layer.objects.active=obj;obj.select_set(True);return obj
obj=make('Sculpt')
obj.data.remesh_voxel_size=.0144
b.ops.object.voxel_remesh()
for kind in ['SMOOTH','DECIMATE']:
 mod=obj.modifiers.new('Retopo',kind)
 if kind=='SMOOTH':mod.iterations=4;mod.factor=.55
 else:mod.ratio=min(1,[39400,14500,5860][level]/(len(obj.data.polygons)*2))
 b.ops.object.modifier_apply(modifier=mod.name)
V=[v.co.copy() for v in obj.data.vertices];F=[tuple(f.vertices) for f in obj.data.polygons]
tree=BVHTree.FromPolygons(V,F)
surface=len(F)
b.data.objects.remove(obj,do_unlink=True)
dark=(.012,.008,.006);ink=(.003,.002,.002)
ivory=(.834,.788,.659)


def pelt(p):
 x,y,z=p;u=abs(x)
 k=.48+.51*ease((z-.491)/.672)+rng.uniform(.012,.147)+.063*cos(z*43+y*18)
 c=tuple(f*k for f in P['coat'])
 c=mix(c,(.518,.453,.399),(.07 if lion else .39)*ease((.91-z)/.203)*ease((.55-abs(y))/.26))
 if y<-.733:
  mane=ease((-y-.738)/.166)*ease((y+1.306)/.172)*ease((1.538-z)/.193)
  c=mix(c,(.634,.582,.514),mane*(.924 if lion else .421))
  face=max(ease((-y-1.112)/.12)*ease((.241-u)/.066)*ease((1.474-z)/.091),ease((u-.252)/.033)*ease((y+1.05)/.056)*ease((z-1.167)/.084))
  c=mix(c,P["face"],face)
  c=mix(c,dark,face*ease((sin(19*z-23.37)+.128)/.723)*.317)
 if y>.91 and z<1.01:c=mix(c,(.612,.114,.1),.66*ease((y-.91)/.104))
 if z<.204:c=mix(c,(.084,.059,.046),ease((.204-z)/.11))
 return c
for v in V:C.append(pelt(v));W.append(skin(v));T.append(True)
def patch(c,bone='head'):return lambda i,a,p:(c,{bone:1},False)
for s in [-1,1]:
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


 eye=.094
 mask(eye,1.314,.046,.034,[(1.58,-.003,(.192,.094,.056)),(1.18,.005,dark),(1,.009,ink),(.867,.014,(.345,.174,.046)),(.584,.017,(.19,.077,.021)),(.502,.018,dark),(.011,.019,ink)])
 mask(eye-.012,1.324,.006,.006,[(1,.021,(.77,.82,.71)),(.01,.023,(1,1,1))])
 mask(.041,1.208,.019,.013,[(1.38,-.002,dark),(1,.006,ink),(.08,.009,ink)],-.21)
 mask(.279,1.282,.044*ear,.069*ear,[(1,-.003,dark),(.844,.007,P['face']),(.56,.009,(.127,.063,.029)),(.012,.011,dark)],.048,True)
 # Lip line follows the lateral muzzle.
 n=22
 for j in range(n):
  t=j/(n-1);y=-1.206-(snout-1.217)*t;z=1.136+.005*t+.017*cos(t*4)
  point=tree.ray_cast(Vector((s*.6,y,z)),Vector((-s,0,0)))[0]
  if point is None:raise ValueError('muzzle')
  for dz in [-.006,.006]:
   v=(point.x+s*.003,y,z+dz);V.append(v);C.append(dark);W.append(skin(v));T.append(False)
  if j:
   m=len(V);F.append((m-4,m-2,m-1,m-3)[::-s])


for l,s,fore,x,y in limbs:
 for j in range(5):
  d=j-2;bone=l+"Digit"+str(j)
  length=(.088 if j==0 else .174-.022*abs(d-.33))*(.914 if fore else 1.03)
  def finger(t):
   return (x+s*paw*(.041*d+(-.052 if j==0 else .004*d)*t),y-.068-length*t+.057*(j==0),.054-.024*t+.012*sin(4.28*t))
  part([(*finger(t),r,r*1.15) for t,r in [(1,.006),(.91,.019),(.61,.019),(.42,.0195),(.31,.019),(0,.024)]],"y",[10,7,5][level],patch((.131,.086,.069),bone))
  xx,yy,zz=finger(.856)
  part([(xx,yy,zz+.018+.006*t,.011*r,.019*r) for t,r in [(0,1),(.67,.857),(1,.17)]],"z",[8,6,4][level],patch((.312,.245,.178),bone))
# Tapered, freely swinging tail. Short in M. fuscata, terminal tuft in M. silenus.
base=len(V)
N,M=[(48,18),(29,12),(16,8)][level]
for i in range(N+1):
 u=i/N;v=tail(u)
 a=(tail(u+.001)-tail(u-.001)).normalized().cross(Vector((1,0,0)))
 r=.076-.047*u+(.057*sin(pi*ease((u-.772)/.268)) if lion else 0)
 r*=max(.081,(1-ease((u-.95)/.05))**.5)
 for j in range(M):
  theta=2*pi*j/M
  pt=v+r*(a*sin(theta)+Vector((cos(theta),0,0)))
  V.append(pt);C.append(tuple(c*(.94-.36*u if lion else .94) for c in P['coat']));W.append(chain(u,[((i+.41)/8,'tail_'+str(i+1)) for i in range(8)]));T.append(True)
  if i:
   k=base+(i-1)*M+j;h=base+(i-1)*M+(j+1)%M
   F.append((k,h,h+M,k+M))
F.append(tuple(range(len(V)-M,len(V))))

# Guard hairs lie along the contour, longer at the lower cheeks and on the ruff.
for _ in range([7550,1844,0][level]):
 f=F[rng.randrange(surface)]
 p=sum((V[j] for j in f),Vector())/len(f)
 x,y,z=p
 if z<.25 or y< -1.181 or y>1.0:continue
 n=(V[f[1]]-V[f[0]]).cross(V[f[2]]-V[f[0]]).normalized()
 flow=Vector((.31*x,1 if y>.9 else .55,-.16 if y>.98 else -.68))
 tangent=flow-n*flow.dot(n)
 if tangent.length<.06:continue
 side=n.cross(tangent).normalized()*rng.uniform(.003,.014)
 length=rng.uniform(.025,ruff if y<-.78 else P['guard'])*bulk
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
for v in mesh.vertices:v.co*=.25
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
rig.animation_data_create().action=b.data.actions.new("Scansorial")
scene.frame_start=1;scene.frame_end=299
for mode in range(6):
 for k in range(0,49,2):
  frame=mode*50+k+1
  t=k/48;a=t*2*pi
  climbing=mode==5
  moving=mode<2 or climbing
  bend=ease(min(t,1-t)*4.35) if mode in [3,4] else 0.
  roll=.061*sin(a)*moving
  bob=.031*sin(2*a-.334)*moving
  body=T((roll,0,bob))
  if climbing:body=body@T((0,-.685,.102))@swing("hips",-1.12)
  thorax=body @ swing("spine_3",.017*sin(a),"Y")
  absPose={"root":Matrix.Identity(4),"hips":body,"spine_1":body,"spine_3":thorax}
  for i in range(1,9):
   j="tail_"+str(i)
   absPose[j]=absPose[bones[j][0]]@swing(j,.077*sin(a-i*.37),"Z")@swing(j,.022*cos(a-i*.46))
  # Bend at the pelvis and share the drop across the shoulder and elbow.
  # A stationary back forced the cervical skin to span the full fall.
  crouch=bend*(.347 if mode==4 else .179)
  if crouch:
   thorax=body@swing("hips",crouch)
   absPose["spine_3"]=thorax
   absPose["spine_1"]=body@swing("hips",crouch*.78)
  shoulder=thorax@swing("spine_6",-.401*climbing+.37*crouch+.036*sin(2*a))
  if climbing:
   shoulder=thorax@swing("spine_6",.604)
  goal=Vector((0,-1.372,(.42 if mode==3 else .074)+.009*sin(3*a)))
  contact=Vector((0,-snout,1.139))
  feed=swing("head",.769)
  feed=T(goal-feed@contact)@feed
  head=(shoulder@swing("head",.534*climbing+.05*cos(a))@swing("head",.132*sin(a),"Z")).lerp(feed,bend)
  absPose.update(spine_6=shoulder,head=head,mouth=head@swing("mouth",.125*bend*(.55+.43*cos(a*3))),nose=head)
  for side in ["l","r"]:
   j="ear_1_"+side
   absPose[j]=head@swing(j,.09*cos(a*2+(side=="l")),"Z")
  for l,s,fore,x,y in limbs:
   phase=(t+.5*(s==-1)+((.5 if climbing else P["step"]) if fore else 0))%1
   stance=.619 if not mode else .565
   u=min(1,phase/stance)
   v=max(0,(phase-stance)/(1-stance))
   lift=sin(v*pi)**2*moving
   advance=(u-ease(v)-.5)*stance*moving
   if not climbing:
    dy=advance*profile["stride"]*4
    dz=(.137 if not mode else .19)*lift
    for tag,travel,up in [("Girdle",.18,.12),("Upper",.34,.31),("Lower",.77,.88),("Heel",1,1),("Foot",1,1)]:
     j=l+tag
     shift=T((roll*(1-travel)+s*.022*lift*travel,dy*travel,dz*up+bob*(1-travel)))
     if crouch and fore:
      if tag in ("Girdle","Upper"):shift=thorax
      elif tag=="Lower":shift=T((0,.458*crouch,-.746*crouch))@shift
     absPose[j]=shift@swing(j,(-.335*travel if tag in ("Heel","Foot") else .138)*lift)
   else:
    # A planted hand recedes by the exact 0.51m rise per cycle. The knee
    # and elbow bow in opposite directions while the fingers release.
    palm=Vector((x+s*.048,-1.165+.371*lift,(2.477 if fore else .887)-advance*2.04))
    base=body@bones[l+"Upper"][1]
    joint=(palm+base)*.5+Vector((s*.148,-.092 if fore else .055,-.227 if fore else .329))
    hinge=palm+Vector((0,.183,-.108))
    absPose[l+"Girdle"]=body
    for start,end,p,q in [("Upper","Lower",base,joint),("Lower","Heel",joint,hinge),("Heel","Foot",hinge,palm)]:
     r=bones[l+start][1]
     R=(bones[l+end][1]-r).rotation_difference(q-p)
     absPose[l+start]=T(p)@R.to_matrix().to_4x4()@T(-r)
    absPose[l+"Foot"]=T(palm-bones[l+"Foot"][1])@swing(l+"Foot",-1.44)
   for d in range(5):
    j=l+"Digit"+str(d)
    absPose[j]=absPose[l+"Foot"]@swing(j,(.28+.038*d)*lift-(.355 if d else .592)*climbing*(1-lift))
  for j,(parent,v) in bones.items():
   p=rig.pose.bones[j]
   p.rotation_mode='QUATERNION'
   M=rest[j].inverted()@(absPose[parent].inverted() if parent else Matrix.Identity(4))@absPose[j]@rest[j]
   rot=M.to_quaternion()
   if frame>1:rot.make_compatible(p.rotation_quaternion)
   p.location=M.to_translation()*.25;p.rotation_quaternion=rot
   p.keyframe_insert("location",frame=frame);p.keyframe_insert("rotation_quaternion",frame=frame)
scene.frame_set(1)
out=Path(os.environ['ASSET_OUT'])/(key+['','-mid','-far'][level]+'.glb')
b.ops.export_scene.gltf(filepath=str(out.resolve()),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
