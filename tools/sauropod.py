"""Sauropod master with a curved cervical column and counterbalancing tail. Forward -Y."""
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
from sauropods import profiles
P=next(p for name,p in profiles() if p["asset"]==key)
level=['near','mid','far'].index(os.environ['LOD'])
bulk,hump,dome,paw,rise=[P[n] for n in ("bulk","hump","dome","paw","neck")]
H=2.33+rise
bones={}
def link(name,parent,x,y,z):
 bones[name]=(parent,Vector((x,y,z)))
link("root",None,0,0,0)
link("hips","root",0,1.29,2.033)
link("spine_1","hips",0,.38,2.097)
link("spine_3","spine_1",0,-.942,2.26)
link("spine_6","spine_3",0,-1.51,2.372)
def column(u,sink=0,drink=False):
 # Resting crest, low third and a level skull at the water line.
 high=Vector((0,-1.28-2.77*u,2.33+rise*u+.143*sin(pi*u)))
 low=Vector((0,-1.28-(P["reach"]-.713-1.28)*u-.175*sin(pi*u),2.33-(2.011 if drink else 1.93)*u-.259*sin(pi*u)))
 return high.lerp(low,sink)
for i in range(12):link("neck_"+str(i),"neck_"+str(i-1) if i else "spine_6",*column(i/12))
link("head","neck_11",*column(1))
link("mouth","head",0,-4.196,H-.089)
def caudal(u):return Vector((0,1.562+P['tail']*u,2.244-.872*u+.116*sin(2*pi*u)))
for j in range(1,17):link("tail_"+str(j),"tail_"+str(j-1) if j>1 else "hips",*caudal((j-1)/16))
limbs=[]
for s,side in [(1,"l"),(-1,"r")]:
 for fore,x,y in [(True,.506,-1.13),(False,.49,1.33)]:
  limb=("fore" if fore else "hind")+str(s)
  x*=s
  limbs.append((limb,s,fore,x,y))
  parent="spine_3" if fore else "hips"
  for tag,offset,height in [("Girdle",.04,2.337),("Upper",0,1.788),("Lower",.183 if fore else -.163,1.041),("Heel",.114 if fore else .175,.457),("Foot",0,.165)]:
   link(limb+tag,parent,x,y+offset,height)
   parent=limb+tag
assert len(bones)==55

arm=b.data.armatures.new("Sauropoda")
rig=b.data.objects.new("Sauropoda",arm)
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
 w=chain(y,[(-1.478,'spine_6'),(-.937,'spine_3'),(.34,'spine_1'),(1.43,'hips')])
 if y<-3.95:
  w=blend({"head":1},{"mouth":1},ease((-4.153-y)/.181)*ease((H-.057-z)/.08))
 elif y<-1.38 and z>1.79:
  w=chain((-1.28-y)/2.77,[(-.025,"spine_6")]+[((i+.55)/12,"neck_"+str(i)) for i in range(12)]+[(.97,"head")])
 if y>2.21 or y>1.621 and z>1.734:
  w=chain((y-1.562)/P["tail"],[(0,"hips")]+[((i+.5)/16,"tail_"+str(i+1)) for i in range(16)])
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
 n=[9,6,4][level] if paint else 22
 part([(x,y,z+h*sin(a),r*cos(a),d*cos(a)) for a in [(i/n-.5)*3.12 for i in range(n+1)]],segments=n*2,paint=paint)




# Thorax and rear quarters; high shoulders and a sloping back in macronarians.
part([(0,y,z+hump*c*.63,r*bulk,h*bulk+hump*c*.34) for y,z,r,h,c in [
 (-1.872,2.254,.234,.293,0),(-1.592,2.202,.592,.68,.38),(-1.354,2.147,.738,.879,.77),(-1.004,2.135,.826,.986,1),(-.701,2.088,.89,1.022,.877),
 (-.313,2.028,.954,1.033,.457),(.088,2.009,.965,1.021,.063),(.518,2.043,.941,1.007,-.35),(.922,2.076,.876,1.011,-.552),(1.29,2.107,.832,1.019,-.668),
 (1.634,2.114,.759,.918,-.75),(1.933,2.104,.616,.707,-.824),(2.16,2.087,.38,.452,-.88),(2.263,2.099,.059,.097,-.893)]],'y')
# Join neck, trunk and tapered tail in the same voxel remesh to avoid seams.
part([(*column(t),.214+.332*(1-t)**1.74,.242+.369*(1-t)**1.56) for t in [i/43 for i in reversed(range(44))]],"y")
part([(*caudal(t),.018+.504*(1-t)**1.83,.023+.609*(1-t)**1.657) for t in [i/53 for i in range(54)]],"y")
ball(0,-4.188,H,.297,.388,.295+dome)
ball(0,-4.486,H-.037,.231,.297,.202)
ball(0,-4.637,H-.086,.228,.143,.144)
ball(0,-4.417,H-.195,.202,.338,.093)
for s in (-1,1):
 ball(s*.205,-4.26,H+.145,.088,.151,.057)
 ball(s*.49,-1.081,2.082,.412,.508,.731)
 ball(s*.453,1.298,1.896,.438,.634,.854)
for l,s,fore,x,y in limbs:
 shape=[(.009,.01,.247,.243),(.157,.003,.249,.252),(.279,.033,.246,.243),(.451,.077,.236,.234),(.702,.13,.229,.238),(.934,.201,.266,.262),(1.178,.168,.292,.322),(1.48,.071,.348,.429),(1.883,.044,.366,.522),(2.153,.029,.249,.331)]
 formlist=shape if fore else [(.009,.028,.301,.359),(.109,.034,.327,.351),(.283,.089,.241,.253),(.493,.153,.214,.208),(.674,.127,.226,.227),(.858,-.009,.24,.301),(1.067,-.139,.289,.342),(1.367,-.173,.366,.474),(1.664,-.084,.407,.607),(2.031,.011,.272,.451)]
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
 else:mod.ratio=min(1,[52300,21800,9520][level]/(len(obj.data.polygons)*2))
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
 stripe=sin(y*P['band']+1.3*cos(z*3.8)+1.6*abs(x))
 col=mix(col,(.073,.046,.034),ease((stripe-.11)/.84)*.739*ease((z-1.14)/1.178))
 col=mix(col,(.645,.484,.245),.44*ease((1.642-z)/.695)*ease((z-.35)/.857))
 if key=="magyarosaurus":
  col=mix(col,(.847,.621,.238),.537*ease((cos(y*12)*sin(z*11+x*4)-.513)/.467))
 if y<-3.94:col=mix(col,(.673,.486,.257),.65*ease((H-z)/.228))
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
 # Metacarpal arc, single inturned pollex in the non-titanosaurs.
 digits=[] if fore and key=="magyarosaurus" else [-1.11] if fore else [-.793,-.21,.37]
 for a in digits:
  def claw(t):
   return Vector((x+s*paw*(.233*sin(a)+.09*t), y-paw*(.194*cos(a)+(.214 if fore else .27)*t),.174-.139*max(0,t)**1.44))
  cord(claw,lambda u:.076*(1-u)+.011,lambda u,a,p:(mix(dark,(.285,.222,.151),u),{l+"Foot":1},False),[9,6,4][level],[10,7,5][level])
for sign,side in [(1,'l'),(-1,'r')]:
 # Recessed orbital rings follow the exact remeshed surface.
 base=len(V);n=[24,15,9][level]
 for i,(r,lift,color) in enumerate([(1.81,-.004,(.116,.077,.052)),(1.42,.009,(.057,.036,.021)),(1,.012,ink),(.774,.016,(.185,.083,.019)),(.533,.019,dark),(.01,.022,ink)]):
  for j in range(n):
   a=2*pi*j/n;y=-4.266+.049*r*cos(a);z=H+.074+.041*r*sin(a)
   hit=tree.ray_cast(Vector((sign*1.33,y,z)),Vector((-sign,0,0)))[0]
   xx=hit.x+sign*lift
   V.append((xx,y,z));W.append({"head":1});C.append(color);T.append(False)
   if i:
    k=base+(i-1)*n+j;h=base+(i-1)*n+(j+1)%n
    F.append((k,h,h+n,k+n)[::sign])
 ball(sign*(abs(tree.ray_cast(Vector((1.33,-4.281,H+.087)),Vector((-1,0,0)))[0].x)+.023),-4.281,H+.087,.008,.008,.008,patch(ivory))
 ball(sign*.206,-4.585,H+.021,.021,.059,.026,patch(ink))
 def lip(t):return Vector((sign*(.266-.052*t),-4.271-.449*t,H-.105-.044*t+.017*sin(pi*t)))
 cord(lip,lambda u:.012,lambda u,a,p:(dark,{"mouth":1},False),[12,8,4][level],[6,5,4][level])
 if key=="amargasaurus":
  # Paired cervical neural spines, soft tissue extent speculative.
  for i in range(12):
   u=(i+.35)/12
   v=column(u)
   L=.613+.69*sin(pi*(u+.08))
   def spine(t):return v+Vector((sign*(.101+t*.192),t*.37,t*L))
   cord(spine,lambda t:.089*(1-t)**.64+.012,lambda t,a,p:(mix(P["coat"],(.809,.459,.157),t),{"neck_"+str(i):1},True),[12,9,6][level],[12,8,6][level])
# Dorsal scutes follow the surface instead of forming a separate static mesh.
for i in range(27):
 y=-.984+.218*i
 p=tree.ray_cast(Vector((0,y,5)),Vector((0,0,-1)))[0]
 if not p:continue
 r=(.098 if key=="magyarosaurus" else .061)*(.573+.417*sin(i*pi/27))
 ball(0,y,p.z-.013,r,r*1.52,r*1.289,lambda i,a,v:(mix(pelt(p),(.724,.454,.167),.211),skin(p),True))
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
mat=b.data.materials.new('Pebbled skin');mat.use_nodes=True
mesh.materials.append(mat)
nt=mat.node_tree;sh=nt.nodes.get('Principled BSDF')
sh.inputs['Roughness'].default_value=.65
near=not level
asset=key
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
rig.animation_data_create().action=b.data.actions.new("Browse")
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
  absPose["spine_6"]=thorax
  def pose(u):
   v=column(u,bend,mode==4)
   v.x+=.133*sin(a-u*1.71)*u*(1-bend)
   v.z+=.117*cos(a-u*1.91)*u*(1-bend)
   return v
  for i in range(12):
   u=i/12;v=(i+1)/12
   q=(column(v)-column(u)).rotation_difference(pose(v)-pose(u))
   absPose["neck_"+str(i)]=thorax@T(pose(u))@q.to_matrix().to_4x4()@T(-column(u))
  head=thorax@T(pose(1)-column(1))@swing("head",.074*bend+.049*cos(a)*(1-bend))
  absPose.update(head=head,mouth=head@swing("mouth",(.036+.021*sin(a*3))*bend))
  for i in range(1,17):
   j="tail_"+str(i)
   absPose[j]=absPose[bones[j][0]]@swing(j,.039*sin(a-i*.336),"Z")@swing(j,.009*cos(a-i*.29))
  for l,s,fore,x,y in limbs:
   phase=(t+.5*(s==-1)+(P["step"] if fore else 0))%1
   stance=.65 if not mode else .56
   u=min(1,phase/stance)
   v=max(0,(phase-stance)/(1-stance))
   lift=sin(v*pi)**2*moving
   dy=(u-ease(v)-.5)*P["stride"]*11/P["length"]*stance*moving
   dz=(.179 if not mode else .241)*lift
   for tag,travel,footLift in [("Girdle",.12,.08),("Upper",.31,.27),("Lower",.69,.78),("Heel",1,1),("Foot",1,1)]:
    j=l+tag
    shift=T((roll*(1-travel)+s*.022*lift*travel,dy*travel,dz*footLift+bob*(1-travel)))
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

