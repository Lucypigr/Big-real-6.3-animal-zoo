"""Proboscidean master. Z up, forward -Y. Distributed ear and trunk deformation."""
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
P=json.loads(Path('tools/elephants.json').read_text())[key]
profile=next(o for o in json.loads(Path("src/elephants.json").read_text())["species"].values() if o["asset"]==key)
level=['near','mid','far'].index(os.environ['LOD'])


bulk,hump,dome,ear,paw,wool=[P[n] for n in ("bulk","hump","dome","ear","paw","wool")]
adult=profile["length"]/5.9
bones={}
def link(name,parent,x,y,z):
 bones[name]=(parent,Vector((x,y,z)))
link("root",None,0,0,0)
link("hips","root",0,1.29,2.033)
link("spine_1","hips",0,.38,2.097)
link("spine_3","spine_1",0,-.942,2.26)
link("spine_6","spine_3",0,-1.51,2.372)
link("head","spine_6",0,-1.865,2.443)
link("mouth","head",0,-2.051,2.135)
link("nose","head",0,-2.471,2.562)
def trunk(u):
 return Vector((0,-2.558-.333*u-.097*sin(pi*u),2.432-2.29*u))
for i in range(12):link("trunk"+str(i),"trunk"+str(i-1) if i else "nose",*trunk(i/12))
def caudal(u):return Vector((0,2.091+.39*sin(u*1.72),2.517-1.732*u))
for j in range(1,5):link("tail_"+str(j),"tail_"+str(j-1) if j>1 else "hips",*caudal((j-1)/4))
limbs=[]
for s,side in [(1,"l"),(-1,"r")]:
 link("ear_1_"+side,"head",s*.484,-1.939,2.645)
 link("ear_2_"+side,"ear_1_"+side,s*(.484+.41*ear),-1.532,2.54)
 link("tusk_"+side,"head",s*.309,-2.304,2.169)
 for fore,x,y in [(True,.506,-1.13),(False,.49,1.33)]:
  limb=("fore" if fore else "hind")+str(s)
  x*=s
  limbs.append((limb,s,fore,x,y))
  parent="spine_3" if fore else "hips"
  for tag,offset,height in [("Girdle",.04,2.337),("Upper",0,1.788),("Lower",.183 if fore else -.163,1.041),("Heel",.114 if fore else .175,.457),("Foot",0,.165)]:
   link(limb+tag,parent,x,y+offset,height)
   parent=limb+tag
assert len(bones)==50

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
 w=chain(y,[(-1.994,'head'),(-1.53,'spine_6'),(-.937,'spine_3'),(.34,'spine_1'),(1.43,'hips')])
 if y<-2.097 and z<2.12:w=blend(w,{"mouth":1},ease((2.128-z)/.174))
 if -1.76<y<1.953 and z<2.356:
  l,s,fore,xc,yc=limbs[(0 if x>0 else 2)+(0 if y<0 else 1)]
  k=ease((2.362-z)/.957)*ease((abs(y)-.417)/.34)*max(ease((abs(x)-.12)/.264),ease((1.34-z)/.262))
  q=chain(z,[(a,l+n) for a,n in [(.199,'Foot'),(.412,'Heel'),(.736,'Lower'),(1.019,'Lower'),(1.316,'Upper'),(1.705,'Upper'),(2.04,'Girdle')]])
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




# Thorax and rear quarters; high shoulders and a sloping back in Mammuthus.
part([(0,y,z+hump*c*.51,r*bulk,h*bulk+hump*c*.49) for y,z,r,h,c in [
 (-1.872,2.254,.234,.293,0),(-1.592,2.202,.592,.68,.38),(-1.354,2.147,.738,.879,.77),(-1.004,2.135,.826,.986,1),(-.701,2.088,.89,1.022,.877),
 (-.313,2.028,.954,1.033,.457),(.088,2.009,.965,1.021,.063),(.518,2.043,.941,1.007,-.35),(.922,2.076,.876,1.011,-.552),(1.29,2.107,.832,1.019,-.668),
 (1.634,2.114,.759,.918,-.75),(1.933,2.104,.616,.707,-.824),(2.16,2.087,.38,.452,-.88),(2.263,2.099,.059,.097,-.893)]],'y')
ball(0,-1.636,2.396,.677,.632,.645)
ball(0,-2.046,2.524,.609,.634,.646+dome*.67)
ball(0,-2.278,2.493,.562,.469,.504)
ball(0,-2.193,2.092,.404,.418,.313)
for s in (-1,1):
 ball(s*.307,-2.361,2.176,.224,.317,.201)
 ball(s*.421,-2.237,2.605,.152,.294,.121)
 if key=="asian-elephant":ball(s*.247,-2.142,2.986,.318,.398,.364)
 ball(s*.49,-1.081,2.082,.412,.508,.731)
 ball(s*.453,1.298,1.896,.438,.634,.854)
for l,s,fore,x,y in limbs:
 shape=[(.009,.01,.318,.363),(.157,.003,.334,.364),(.279,.033,.297,.313),(.451,.077,.236,.234),(.702,.13,.229,.238),(.934,.201,.266,.262),(1.178,.168,.292,.322),(1.48,.071,.348,.429),(1.883,.044,.366,.522),(2.153,.029,.249,.331)]
 formlist=shape if fore else [(.009,.028,.274,.326),(.109,.034,.291,.341),(.283,.089,.241,.253),(.493,.153,.214,.208),(.674,.127,.226,.227),(.858,-.009,.24,.301),(1.067,-.139,.289,.342),(1.367,-.173,.366,.474),(1.664,-.084,.407,.607),(2.031,.011,.272,.451)]
 part([(x,y+dy,z,r*paw,h*paw) for z,dy,r,h in formlist])

def make(name):
 m=b.data.meshes.new(name);m.from_pydata(V,[],F);m.update()
 obj=b.data.objects.new(name,m);scene.collection.objects.link(obj)
 b.context.view_layer.objects.active=obj;obj.select_set(True);return obj
obj=make('Sculpt')
obj.data.remesh_voxel_size=.03
b.ops.object.voxel_remesh()
for kind in ['SMOOTH','DECIMATE']:
 mod=obj.modifiers.new('Retopo',kind)
 if kind=='SMOOTH':mod.iterations=4;mod.factor=.55
 else:mod.ratio=min(1,[36300,13300,5210][level]/(len(obj.data.polygons)*2))
 b.ops.object.modifier_apply(modifier=mod.name)
V=[v.co.copy() for v in obj.data.vertices];F=[tuple(f.vertices) for f in obj.data.polygons]
tree=BVHTree.FromPolygons(V,F)
surface=len(F)
b.data.objects.remove(obj,do_unlink=True)
dark=(.012,.008,.006);ink=(.003,.002,.002)
ivory=(.834,.788,.659)




def pelt(p):
 x,y,z=p
 k=.624+.33*ease((z-.163)/2.428)+.043*sin(17*y+13*z)*sin(15*x+2.64*z)+.058*rng.random()
 col=tuple(v*k for v in P["coat"])
 if wool:col=mix(col,(.346,.155,.059),.443*ease((z-2.348)/.953))
 if key=="asian-elephant" and y<-2.346:
  col=mix(col,(.553,.303,.207),.68*ease((sin(38*x+14*y)+cos(51*z)-.938)/.834))
 return col
for v in V:C.append(pelt(v));W.append(skin(v));T.append(True)
def patch(c,bone='head'):return lambda i,a,p:(c,{bone:1},False)
# Slender appendages use tube sections perpendicular to their own tangents.
def cord(path,radius,paint,n,m):
 base=len(V)
 for i in range(n+1):
  u=i/n
  v=path(u)
  d=(path(u+.0001)-path(u-.0001)).normalized()
  across=d.cross(Vector((1,0,0))).normalized()
  lateral=d.cross(across)
  for j in range(m):
   a=2*pi*j/m
   pt=v+radius(u)*(across*cos(a)+lateral*sin(a))
   col,w,fibre=paint(u,a,pt)
   V.append(pt);W.append(w);C.append(col);T.append(fibre)
   if i:
    k=base+(i-1)*m+j;h=base+(i-1)*m+(j+1)%m
    F.append((k,h,h+m,k+m))
 F.extend([tuple(range(base+m-1,base-1,-1)),tuple(range(len(V)-m,len(V)))])
for l,s,fore,x,y in limbs:
 count=P["fore" if fore else "hind"]
 for j in range(count):
  a=(j/(count-1)-.5)*2.29
  ball(x+s*(.321 if fore else .277)*paw*sin(a),y+(.009 if fore else .036)-(.354 if fore else .331)*paw*cos(a),.093,.082*paw,.051*paw,.078,patch((.367,.286,.202),l+'Foot'))
for sign,side in [(1,'l'),(-1,'r')]:
 # Vertical, flexing ear fan with a folded rim and warmer inner face.
 base=len(V)
 n,m=[(15,40),(10,23),(6,14)][level]
 for i in range(n+1):
  u=i/n
  for j in range(m):
   a=2*pi*j/m
   q=sin(pi*u)
   w=.176*ear*q**.66
   h=.786*ear*q**.57
   pos=Vector((sign*(.473+w*cos(a)*.49+u*ear*.643),-2.012+1.021*u*ear-w*cos(a)*.38,2.614+h*sin(a)-.277*u*ear+.059*q*cos(a*5)))
   pos.x+=sign*.078*sin(4*a)*q*q
   V.append(pos);W.append(blend({'ear_1_'+side:1},{'ear_2_'+side:1},ease((u-.356)/.48)))
   C.append(mix(pelt(pos),(.301,.156,.102),.196+.135*cos(a*3)));T.append(True)
   if i:
    k=base+(i-1)*m+j;h1=base+(i-1)*m+(j+1)%m
    F.append((k,h1,h1+m,k+m)[::-sign])
 # Teeth grow from the premaxilla. Last third of mammoth ivory curves inward.
 def tusk(t):
  R=P["rake"]
  x=.309+t*.268+R*.265*sin(pi*t)-(.427 if wool else .076)*t*t
  return Vector((sign*x,-2.329-P["tusk"]*(t-(.365 if wool else .075)*t**3),2.113-.894*t-1.449*R*t*(1-t)+1.025*R*t**3))
 cord(tusk,lambda u:.122*bulk*(1-u**1.42)+.004,lambda u,a,p:(mix((.356,.236,.134),ivory,.265+.72*ease(u*2.91)),{"tusk_"+side:1},False),[41,23,14][level],[16,11,7][level])
 # Recessed orbital rings follow the exact remeshed surface.
 base=len(V);n=[24,15,9][level]
 for i,(r,lift,color) in enumerate([(1.81,-.004,(.116,.077,.052)),(1.42,.009,(.057,.036,.021)),(1,.012,ink),(.774,.016,(.185,.083,.019)),(.533,.019,dark),(.01,.022,ink)]):
  for j in range(n):
   a=2*pi*j/n;y=-2.422+.086*r*cos(a);z=2.517+.048*r*sin(a)
   hit=tree.ray_cast(Vector((sign*1.33,y,z)),Vector((-sign,0,0)))[0]
   xx=hit.x+sign*lift
   V.append((xx,y,z));W.append({"head":1});C.append(color);T.append(False)
   if i:
    k=base+(i-1)*n+j;h=base+(i-1)*n+(j+1)%n
    F.append((k,h,h+n,k+n)[::sign])
 ball(sign*(abs(tree.ray_cast(Vector((1.33,-2.437,2.529)),Vector((-1,0,0)))[0].x)+.023),-2.437,2.529,.011,.013,.013,patch(ivory))
def noseTint(t,a,v):
 col=pelt(v)
 return tuple(c*(.844+.113*sin(68*pi*t)) for c in col),chain(12*t-.5,[(i,"trunk"+str(i)) for i in range(12)]),True
cord(trunk,lambda t:(.26-.158*t)*(.98+.031*sin(t*68*pi)),noseTint,[104,57,29][level],[22,16,11][level])
for s in [-1,1]:
 ball(s*.041,-2.891,.139,.03,.042,.009,patch(ink,"trunk11"))
 if s<0 or key=="savanna-elephant":
  ball(0,-2.891+.078*s,.134,.061,.036,.054,patch(P["coat"],"trunk11"))
cord(caudal,lambda t:.071-.044*t+.046*ease((t-.8)/.134),lambda u,a,v:(pelt(v) if u<.821 else dark,chain(4*u-.5,[(i,"tail_"+str(i+1)) for i in range(4)]),True),[27,18,10][level],[10,8,5][level])

# Guard hairs lie along the contour, longer at the lower cheeks and on the ruff.
for _ in range([9300,2310,0][level] if wool else [870,270,0][level]):
 f=F[rng.randrange(surface)]
 p=sum((V[j] for j in f),Vector())/len(f)
 x,y,z=p
 if z<.52 or y< -2.222:continue
 n=(V[f[1]]-V[f[0]]).cross(V[f[2]]-V[f[0]]).normalized()
 flow=Vector((.31*x,1 if y>.9 else .55,-.16 if y>.98 else -.68))
 tangent=flow-n*flow.dot(n)
 if tangent.length<.06:continue
 side=n.cross(tangent).normalized()*(rng.uniform(.004,.028) if wool else .003)
 length=rng.uniform(.056,wool)*bulk if wool else .024
 a=p-n*.003
 m=len(V)
 for point,t in [(a-side,.91),(a+side,.91),(a+tangent.normalized()*length+n*length*.258,1.17)]:
  V.append(tuple(point));W.append(skin(p));T.append(True);C.append(tuple(min(.999,v*t) for v in pelt(p)))
 F.append((m,m+1,m+2))
obj=make(key)
mesh=obj.data
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(C):attr.data[i].color=(*c,1)
bake(mesh,attr,.087,.437)
uv=mesh.uv_layers.new(name="Coat")
for l in mesh.loops:
 i=l.vertex_index;x,y,z=V[i]
 drop=ease((.92-z)/.36)*ease((1-y)/.15)
 flow=.25*sin(y*2.6)*ease((1-y)/.4)
 uv.data[l.index].uv=(y*1.09+x*.51+drop*z,(z+flow)*2.14+x*.8+drop*y*1.31) if T[i] else (.015,.97)
for p in mesh.polygons:p.use_smooth=True
mat=b.data.materials.new('Steppe coat' if wool else 'Fissured hide');mat.use_nodes=True
mesh.materials.append(mat)
nt=mat.node_tree;sh=nt.nodes.get('Principled BSDF')
sh.inputs['Roughness'].default_value=.65
near=not level
asset='dun' if wool else 'wrinkle'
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
rig.animation_data_create().action=b.data.actions.new("Proboscis")
scene.frame_start=1;scene.frame_end=249
for mode in range(5):
 for k in range(0,49,2):
  frame=mode*50+k+1
  t=k/48;a=t*2*pi
  moving=mode<2
  bend=ease(min(t,1-t)*4.4) if mode>=3 else 0.
  roll=.086*sin(a)*moving
  bob=.024*sin(2*a-.334)*moving
  body=T((roll,0,bob))
  thorax=body @ swing("spine_3",.017*sin(a),"Y")


  absPose={"root":Matrix.Identity(4),"hips":body,"spine_1":body,"spine_3":thorax}
  neck=thorax@swing("spine_6",.034*sin(a)*(1-bend))
  head=neck@swing("head",.044*cos(a)*(1-bend),"Z")
  absPose.update(spine_6=neck,head=head,nose=head,mouth=head@swing("mouth",.148*bend))
  for i in range(1,5):
   j="tail_"+str(i)
   absPose[j]=absPose[bones[j][0]]@swing(j,.158*sin(a-i*.396),"Y")
  for sign,side in [(-1,"r"),(1,"l")]:
   j="ear_1_"+side
   absPose[j]=head@swing(j,.164*sign*(.33+cos(a)),"Z")
   absPose["ear_2_"+side]=absPose[j]@swing("ear_2_"+side,.196*sign*sin(a-.49),"Z")
   absPose["tusk_"+side]=head
  # Feed contact, then lift in a loop towards the lower lip.
  lift=ease((t-.42)/.304)*ease((1-t)/.19) if mode==3 else 0
  def pose(u):
   v=trunk(u)
   curve=Vector((.115*sin(a-u*2.526)*u,-.389*sin(a-u*.741)*u**2,.361*u**3+.159*u**3*cos(a)))
   v+=(1-bend)*curve
   v.z+=bend*(.163 if mode==3 else .089)*u-.142*bend*u
   target=Vector((.094*sin(pi*u),-2.558-.779*sin(pi*u)+.177*u,2.432-.742*sin(pi*u)-.548*u))
   return v.lerp(target,lift)
  for i in range(12):
   u=i/12;v=(i+1)/12
   q=(trunk(v)-trunk(u)).rotation_difference(pose(v)-pose(u))
   absPose["trunk"+str(i)]=head@T(pose(u))@q.to_matrix().to_4x4()@T(-trunk(u))

  for l,s,fore,x,y in limbs:
   phase=(t+.5*(s==-1)+(.19 if fore else 0)+P["step"])%1
   stance=.65 if not mode else .56
   u=min(1,phase/stance)
   v=max(0,(phase-stance)/(1-stance))
   lift=sin(v*pi)**2*moving
   dy=(u-ease(v)-.5)*profile["stride"]*5.9/profile["length"]*stance*moving
   dz=(.179 if not mode else .241)*lift
   for tag,travel,rise in [("Girdle",.12,.08),("Upper",.31,.27),("Lower",.69,.78),("Heel",1,1),("Foot",1,1)]:
    j=l+tag
    shift=T((roll*(1-travel)+s*.022*lift*travel,dy*travel,dz*rise+bob*(1-travel)))
    absPose[j]=shift@swing(j,(-.162*travel if tag in ("Heel","Foot") else .112)*lift)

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

