"""Blender 4.3.2, one unit = one metre, nose towards +X."""
import bpy as b, math as m, random, os
from mathutils import Vector
from math import sin,cos,pi
random.seed(17)
b.ops.wm.read_factory_settings(use_empty=True)
V,F,C,W=[],[],[],[]
olive=(.118,.121,.051)
bone=(.74,.63,.39)
dark=(.015,.013,.007)
def point(p,col,w):
 V.append(p); C.append((*col,1)); W.append(w)
def shade(c,k):return tuple(v*k for v in c)
def join(start,n,rings):
 for j in range(rings-1):
  for i in range(n):
   a=start+j*n+i;d=start+j*n+(i+1)%n
   F.append((a,d,d+n,a+n))
def oval(p,r,c,w,n=10):
 start=len(V)
 for j in range(7):
  q=pi*(j/6-.5)
  for i in range(n):
   a=i*2*pi/n
   point((p[0]+r[0]*sin(q),p[1]+r[1]*cos(q)*cos(a),p[2]+r[2]*cos(q)*sin(a)),shade(c,.75+.25*sin(a)),w)
 join(start,n,7)
# axial stations: x, centre of spine, half width and depth
profile=[(-2.35,.16,.002,.004),(-2,.18,.044,.081),(-1.6,.19,.08,.145),(-1.18,.23,.126,.174),(-.81,.265,.21,.20),(-.5,.29,.285,.216),(-.09,.31,.334,.238),(.24,.33,.281,.208),(.52,.34,.21,.187),(.72,.363,.193,.151),(.88,.367,.222,.155),(1.04,.357,.19,.12),(1.14,.338,.15,.092),(1.42,.33,.118,.071),(1.55,.34,.133,.08),(1.61,.34,.097,.061),(1.64,.34,.004,.004)]
def weight(x):
 for name,t,other in [('head',.68,'body'),('body',-.55,'tail1'),('tail1',-1.11,'tail2'),('tail2',-1.7,'tail3')]:
  if x>=t-.16:
   k=min(1,(x-t+.16)/.32)
   return {name:k,other:1-k}
 return {'tail3':1}
def section(x):
 for a,d in zip(profile,profile[1:]):
  if x<=d[0]+1e-8:return [u+(v-u)*(x-a[0])/(d[0]-a[0]) for u,v in zip(a[1:],d[1:])]
def skin(x,a,lift=0):
 z,r,h=section(x)
 return (x,cos(a)*(r+lift),z+sin(a)*(h+lift))
for j in range(201):
 x=-2.35+3.99*j/200
 for i in range(48):
  a=i*pi/24
  c=olive if sin(a)>-.4 else (.38,.312,.166)
  point(skin(x,a,random.uniform(-.003,.003)),shade(c,random.uniform(.68,1.13)*(.64 if sin(13*x)> .64 else 1)),weight(x))
join(0,48,201)
# tiled dorsal osteoderms with swept crests
for j in range(41):
 x=-2.22+j*.076
 z,r,h=section(x)
 for k in range(-6,7):
  a=pi/2+k*.236
  crest=(abs(k)==2 if x> -1.4 else k==0)
  start=len(V)
  for dx,da,t in [(-.039,.124,-.005),(-.034,.11,.012),(-.029,.03,.047 if crest else .019)]:
   for sx,sa in [(-1,-1),(-1,1),(1,1),(1,-1)]:
    xx=x+sx*abs(dx)-(.019 if crest and t>.03 else 0)
    point(skin(xx,a+sa*da,t),shade(olive,random.uniform(.45,1.27)),weight(xx))
  join(start,4,3);F.append(tuple(range(start+8,start+12)))
head={'head':1}
for s in [-1,1]:
 oval((.96,s*.124,.461),(.145,.073,.083),olive,head,24)
 oval((.995,s*.168,.478),(.055,.039,.039),dark,head,24)
 oval((1.007,s*.198,.48),(.03,.011,.028),(.69,.39,.062),head,20)
 oval((1.009,s*.208,.48),(.006,.005,.024),dark,head)
 oval((1.017,s*.211,.492),(.005,.004,.005),(.96,.92,.77),head)
 oval((1.53,s*.055,.412),(.041,.034,.021),olive,head)
 oval((1.541,s*.059,.427),(.021,.016,.009),dark,head)
 for j in range(39):
  x=.95+j*.0174
  z,r,h=section(x)
  z+=.008*sin(35*x)-.019
  oval((x,s*r,z),(.02,.006,.005),dark,head,6)
  if j%2:oval((x,s*(r+.003),z-.007),(.008,.008,.011+.01*(j%6==1)),bone,head,6)
legs={}
for s in [-1,1]:
 for front in [True,False]:
  x=.42 if front else -.56
  name=('fore' if front else 'hind')+str(s)
  hip=Vector((x,.159*s,.31));elbow=Vector((x+(-.14 if front else .16),s*.44,.212))
  ankle=Vector((x+(.018 if front else -.07),.51*s,.052))
  legs[name]=(hip,elbow,ankle)
  for a,d,r,part in [(hip,elbow,.106,name),(elbow,ankle,.077,name+'L')]:
   start=len(V);v=(d-a).normalized();u=v.cross(Vector((0,0,1))).normalized()
   for j in range(15):
    t=j/14
    for i in range(16):
     q=i*pi/8
     point(a.lerp(d,t)+(u*cos(q)+v.cross(u)*sin(q))*r*(.77+.24*sin(t*pi)-.21*t),shade(olive,random.uniform(.52,1.22)),{part:1})
   join(start,16,15)
   oval(d,(r*.65,)*3,olive,{part:1})
  for i in range(-2,3):
   for j in range(6):
    oval(ankle+Vector((.029*j,i*s*(.016+.005*j),-.023)),(.031,.017-j*.001,.019),olive if j<5 else dark,{name+'L':1},6)
mesh=b.data.meshes.new('Dermis');mesh.from_pydata(V,[],F);mesh.update()
obj=b.data.objects.new('River',mesh);b.context.collection.objects.link(obj)
attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C):attr.data[i].color=c
mat=b.data.materials.new('Scales');mat.use_nodes=True
nt=mat.node_tree;sh=nt.nodes.get('Principled BSDF');sh.inputs['Roughness'].default_value=.58
vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Color';nt.links.new(vc.outputs[0],sh.inputs[0]);mesh.materials.append(mat)
for p in mesh.polygons:p.use_smooth=True
arm=b.data.armatures.new('RiverRig');rig=b.data.objects.new('Spine',arm);b.context.collection.objects.link(rig)
b.context.view_layer.objects.active=rig;b.ops.object.mode_set(mode='EDIT')
def add(name,a,d,parent=None):
 e=arm.edit_bones.new(name);e.head=a;e.tail=d
 if parent:e.parent=arm.edit_bones[parent]
 obj.vertex_groups.new(name=name)
add('body',(-.55,0,.26),(.68,0,.35))
add('head',(.68,0,.35),(1.62,0,.35),'body')
for i,(x,y) in enumerate(zip([-.55,-1.11,-1.7],[-1.11,-1.7,-2.35])):
 add('tail'+str(i+1),(x,0,.23),(y,0,.2),'body' if i==0 else 'tail'+str(i))
for name,(a,d,e) in legs.items():
 add(name,a,d,'body');add(name+'L',d,e,name)
b.ops.object.mode_set(mode='OBJECT')
for i,w in enumerate(W):
 for name,k in w.items():obj.vertex_groups[name].add([i],k,'REPLACE')
obj.parent=rig;obj.modifiers.new('Skin','ARMATURE').object=rig
for frame in range(1,50,3):
 phase=(frame-1)*pi/24
 for p in rig.pose.bones:
  p.rotation_mode='XYZ';n=p.name
  if n.startswith('tail'):p.rotation_euler.z=.19*sin(phase-int(n[-1])*.75)
  elif n=='head':p.rotation_euler.x=.065*sin(phase)
  elif n=='body':p.rotation_euler.z=.054*sin(phase)
  else:
   f=phase+(pi if ('fore' in n)==('-' in n) else 0)
   p.rotation_euler.z=(.38*sin(f) if not n.endswith('L') else -.23*sin(f))
   p.rotation_euler.x=.23*max(0,cos(f))
  p.keyframe_insert(data_path='rotation_euler',frame=frame)
b.context.scene.frame_end=49
b.ops.export_scene.gltf(filepath=os.path.abspath('public/river.glb'),export_format='GLB',export_yup=True)
