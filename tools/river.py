"""Blender 4.3.2, one unit = one metre, nose towards +X."""
import bpy as b, math as m, random, os
from mathutils import Vector
from math import sin,cos,pi
far=os.getenv("RIVER_LOD")=="far"
mid=os.getenv("RIVER_LOD")=="mid"
sail=os.getenv("SPECIES")=="sail"
random.seed(17)
b.ops.wm.read_factory_settings(use_empty=True)
V,F,C,W=[],[],[],[]
olive=(.118,.121,.051)
if sail:olive=(.222,.12,.051)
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
 steps=3 if far else 6
 if far:n=5
 if mid:steps=4;n=min(n,10)
 for j in range(steps+1):
  q=pi*(j/steps-.5)
  for i in range(n):
   a=i*2*pi/n
   point((p[0]+r[0]*sin(q),p[1]+r[1]*cos(q)*cos(a),p[2]+r[2]*cos(q)*sin(a)),shade(c,.75+.25*sin(a)),w)
 join(start,n,steps+1)
# axial stations: x, centre of spine, half width and depth
profile=[(-2.35,.16,.002,.004),(-2,.18,.044,.081),(-1.6,.19,.08,.145),(-1.18,.23,.126,.174),(-.81,.265,.21,.20),(-.5,.29,.285,.216),(-.09,.31,.334,.238),(.24,.33,.281,.208),(.52,.34,.21,.187),(.72,.363,.193,.151),(.88,.367,.222,.155),(1.04,.357,.19,.12),(1.14,.338,.15,.092),(1.42,.33,.118,.071),(1.55,.34,.133,.08),(1.61,.34,.097,.061),(1.64,.34,.004,.004)]
if sail:
 profile=[(-2.35,.175,.002,.004),(-2,.199,.045,.036),(-1.6,.23,.075,.068),(-1.18,.294,.114,.098),(-.8,.38,.19,.182),(-.55,.404,.289,.268),(-.17,.396,.36,.316),(.18,.413,.322,.286),(.46,.445,.236,.268),(.68,.464,.158,.168),(.82,.49,.149,.154),(.96,.506,.203,.227),(1.077,.51,.194,.228),(1.21,.474,.169,.199),(1.37,.45,.136,.181),(1.5,.423,.122,.145),(1.575,.39,.097,.094),(1.617,.367,.068,.066),(1.64,.343,.004,.008)]
def smooth(t):
 t=min(1,max(0,t))
 return t*t*(3-2*t)
def mix(a,b,k):
 return tuple(v+(w-v)*k for v,w in zip(a,b))
def pigment(x,a):
 # Pigment follows the axial rings and both jaw arches through articulation.
 # The speculated markings are symmetric about the sagittal plane.
 up=sin(a)
 throat=smooth((-.21-up+.08*sin(16*x+2*up))/.52)
 umber=mix(olive,(.089,.047,.026),.53*smooth((up+.25)*1.4))
 bar=.5+.5*sin(17*x+2.2*up+.73*cos(19*up+9*x))
 shadeMask=.28*smooth((bar-.46)*3)*smooth((up+.46)*2.6)
 c=mix(umber,(.036,.016,.007),shadeMask)
 c=mix(c,(.42,.285,.143),.69*throat)
 if x>.73:
  stripe=smooth((x-.73)*6)*smooth((1.53-x)*5)
  c=mix(c,(.037,.018,.012),stripe*.76*smooth(1-abs(up-.33-.10*sin(10*x))/.27))
  c=mix(c,(.49,.284,.113),stripe*.34*smooth(1-abs(up-.65)/.21))
 return c
def weight(x):
 if sail and x>=.43:
  k=smooth((x-.43)/.50)
  return {'head':k,'body':1-k}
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
# Split the snout along an undulating lip line, with separate upper palate
# and mandibular arch. Cross sections share the hinge perimeter.
hinge=.88 if not sail else .94
def lip(x):
 z,r,h=section(x)
 return z+(-.041-.019*min(1,max(0,(x-1.3)/.18))+.012*sin(x*28) if sail else -.019+.008*sin(35*x))*min(1,h/.06)
def jawWeight(x):
 k=min(1,max(0,(x-hinge)/.09))
 return {'head':1-k,'mandible':k}
rings,sides=(38,12) if far else (70,20) if mid else (164,48)
# Pin axial samples at changes in anatomical curvature.
stations=sorted(set([round(-2.35+(hinge+2.35)*j/rings,6) for j in range(rings+1)]+[p[0] for p in profile if p[0]<hinge]))
for x in stations:
 for i in range(sides):
  a=i*2*pi/sides
  c=pigment(x,a) if sail else (olive if sin(a)>-.4 else (.38,.312,.166))
  shift=m.asin((lip(x)-section(x)[0])/section(x)[2])*max(0,min(1,(x-hinge+.16)/.16))
  displacement=random.uniform(-.003,.003) if x<hinge else 0
  tint=random.uniform(.68,1.13)
  point(skin(x,a+shift*cos(a),displacement),shade(c,tint if sail else tint*(.64 if sin(13*x)> .64 else 1)),weight(x))
join(0,sides,len(stations))
ns=12 if far else 25 if mid else 53
snout=sorted(set([round(hinge+(1.64-hinge)*j/ns,6) for j in range(ns+1)]+[p[0] for p in profile if p[0]>hinge]))
for lower in [False,True]:
 start=len(V);n=sides//2
 for x in snout:
  z,r,h=section(x)
  shift=m.asin((lip(x)-z)/h)
  w=jawWeight(x) if lower else {'head':1}
  for i in range(n+1):
   a=pi*(i/n+int(lower))
   c=shade(olive,.72+.25*sin(13*x)) if not lower else (.24,.197,.104)
   if sail:c=pigment(x,a)
   point(skin(x,a+shift*cos(a)),shade(c,random.uniform(.8,1.1)),w)
  for t in [-.8,0,.8]:
   point((x,t*r*cos(shift)*(-1 if lower else 1),lip(x)+(-1 if lower else 1)*.011*(1-abs(t))),(.195,.061,.048),w)
 join(start,n+4,len(snout))
 F.append(tuple(range(len(V)-n-4,len(V))))
# Each tooth tapers to a fine tip. The lower row travels with the jaw.
def tooth(x,s,lower,length):
 z,r,h=section(x)
 y=s*r*m.sqrt(1-((lip(x)-z)/h)**2)
 start=len(V);n=4 if mid else 7
 for t in [0,.46,1]:
  for k in range(n):
   a=k*2*pi/n;radius=(.011 if sail else .007)*(1.01-t)
   point((x+radius*cos(a)-t*t*.005,y+radius*sin(a)+s*.002,lip(x)+(1 if lower else -1)*length*t),shade(bone,.65+.31*t),jawWeight(x) if lower else {'head':1})
 join(start,n,3)
# tiled dorsal osteoderms with swept crests
for j in range(0 if sail else 41):
 x=-2.22+j*.076
 z,r,h=section(x)
 for k in range(-6,7):
  a=pi/2+k*.236
  crest=(abs(k)==2 if x> -1.4 else k==0)
  if (far or (mid and abs(k)>3)) and not crest:continue
  start=len(V)
  for dx,da,t in [(-.039,.124,-.005),(-.034,.11,.012),(-.029,.03,.047 if crest else .019)]:
   for sx,sa in [(-1,-1),(-1,1),(1,1),(1,-1)]:
    xx=x+sx*abs(dx)-(.019 if crest and t>.03 else 0)
    point(skin(xx,a+sa*da,t),shade(olive,random.uniform(.45,1.27)),weight(xx))
  join(start,4,3);F.append(tuple(range(start+8,start+12)))
# Permian dorsal fan. Heights, pigmentation and soft tissue are conjectural.
if sail:
 count=35 if far else 54 if mid else 139
 for side in [-1,1]:
  start=len(V)
  for j in range(count):
   t=j/(count-1)
   x=-.96+t*1.65
   z,r,h=section(x)
   crest=.98*sin(t*pi)**.61*(.94+.12*t)
   for i in range(13):
    v=i/12
    rib=cos(2*pi*t*17)
    px=x+(t-.46)*v*.24
    py=side*((.024+.02*(1-v))*(1+.23*rib))
    pz=z+h*.75+v*(crest+h*.25)+v*.013*rib
    c=(.38,.084,.022) if v>.43+.12*sin(t*14) else (.19,.097,.034)
    if v>.87:c=(.042,.026,.017)
    if .65<v<.79 and sin(t*41)>.18:c=(.52,.29,.086)
    point((px,py,pz),shade(c,(1+.24*rib)*random.uniform(.88,1.13)),weight(x))
  for j in range(count-1):
   for i in range(12):
    a=start+j*13+i
    f=(a,a+1,a+14,a+13)
    F.append(f if side>0 else tuple(reversed(f)))
head={'head':1}
for s in [-1,1]:
 if sail:
  oval((1.046,s*.139,.619),(.11,.047,.067),olive,head,22)
  oval((1.065,s*.167,.599),(.051,.031,.038),dark,head,22)
  oval((1.067,s*.194,.6),(.026,.006,.022),(.45,.226,.051),head,16)
  oval((1.069,s*.20,.6),(.015,.004,.016),dark,head)
  oval((1.079,s*.204,.611),(.004,.003,.004),(.94,.89,.71),head)
  oval((1.501,s*.098,.508),(.036,.013,.016),dark,head)
  for i in range(38 if not far else 0):
   x=1.056+i*.015
   tooth(x,s,i%2==0,.048 if i in (21,23) else .019)
  continue
 oval((.96,s*.124,.461),(.145,.073,.083),olive,head,24)
 oval((.995,s*.168,.478),(.055,.039,.039),dark,head,24)
 oval((1.007,s*.198,.48),(.03,.011,.028),(.69,.39,.062),head,20)
 oval((1.009,s*.208,.48),(.006,.005,.024),dark,head)
 oval((1.017,s*.211,.492),(.005,.004,.005),(.96,.92,.77),head)
 oval((1.53,s*.055,.412),(.041,.034,.021),olive,head)
 oval((1.541,s*.059,.427),(.021,.016,.009),dark,head)
 for j in range(0 if far else 39):
  x=.95+j*.0174
  tooth(x,s,j%2==0,.013+.013*(j%6==1))
legs={}
for s in [-1,1]:
 for front in [True,False]:
  x=.42 if front else -.56
  name=('fore' if front else 'hind')+str(s)
  hip=Vector((x,.159*s,.38 if sail else .31));elbow=Vector((x+(-.14 if front else .16),s*.44,.212))
  ankle=Vector((x+(.018 if front else -.07),.51*s,.052))
  legs[name]=(hip,elbow,ankle)
  for a,d,r,part in [(hip,elbow,.106,name),(elbow,ankle,.077,name+'L')]:
   start=len(V);v=(d-a).normalized();u=v.cross(Vector((0,0,1))).normalized()
   steps,segments=(5,7) if far else (7,10) if mid else (15,16)
   for j in range(steps):
    t=j/(steps-1)
    for i in range(segments):
     q=i*2*pi/segments
     point(a.lerp(d,t)+(u*cos(q)+v.cross(u)*sin(q))*r*(.77+.24*sin(t*pi)-.21*t),shade(olive,random.uniform(.52,1.22)),{part:1})
   join(start,segments,steps)
   oval(d,(r*.72,)*3,olive,{part:1})
  paw={name+'Foot':1}
  oval(ankle+Vector((.035,0,-.015)),(.089,.102,.034),olive,paw,14)
  digits=5 if front or sail else 4
  for i in range(digits):
   # splayed phalanges and tapered claws, separately planted ankle
   offset=i-(digits-1)/2
   length=.159-.017*abs(offset)
   start=len(V);width=5 if far or mid else 9
   for j,(t,radius,z) in enumerate([(0,.019,.025),(.35,.021,.027),(.6,.014,.021),(.75,.013,.025),(.84,.011,.022),(1,.001,.006)]):
    for k in range(width):
     q=2*pi*k/width
     point((ankle.x+.036+length*t,ankle.y+s*offset*(.03+t*.035)+radius*cos(q),z+radius*sin(q)),shade(olive,.65+.28*sin(q)) if j<4 else dark,paw)
   join(start,width,6)
mesh=b.data.meshes.new('Dermis');mesh.from_pydata(V,[],F);mesh.update()
obj=b.data.objects.new('River',mesh);b.context.collection.objects.link(obj)
attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C):attr.data[i].color=c
mat=b.data.materials.new('Scales');mat.use_nodes=True
nt=mat.node_tree;sh=nt.nodes.get('Principled BSDF');sh.inputs['Roughness'].default_value=.58
vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Color';nt.links.new(vc.outputs[0],sh.inputs[0]);mesh.materials.append(mat)
for p in mesh.polygons:p.use_smooth=True
if not far:
 # Dominant projection per facet preserves physical texel density on the
 # belly, toes, and dorsal fan without pinching at the taper of the tail.
 uv=mesh.uv_layers.new(name="Hide")
 for poly in mesh.polygons:
  face=max(range(3),key=lambda axis:abs(poly.normal[axis]))
  axes=((1,2),(0,2),(0,1))[face]
  for loop in poly.loop_indices:
   coord=V[mesh.loops[loop].vertex_index]
   uv.data[loop].uv=(coord[axes[0]]*1.92,coord[axes[1]]*2.32)
 def texture(suffix):
  img=b.data.images.load(os.path.abspath('generated/'+('sail' if sail else 'river')+'-'+suffix+'.png'))
  img.colorspace_settings.name='Non-Color'
  node=nt.nodes.new('ShaderNodeTexImage');node.image=img
  return node.outputs['Color']
 normal=nt.nodes.new('ShaderNodeNormalMap')
 nt.links.new(texture('normal'),normal.inputs['Color'])
 nt.links.new(normal.outputs[0],sh.inputs['Normal'])
 split=nt.nodes.new('ShaderNodeSeparateColor')
 nt.links.new(texture('orm'),split.inputs[0])
 nt.links.new(split.outputs[1],sh.inputs['Roughness'])
 nt.links.new(split.outputs[2],sh.inputs['Metallic'])

arm=b.data.armatures.new('RiverRig');rig=b.data.objects.new('Spine',arm);b.context.collection.objects.link(rig)
b.context.view_layer.objects.active=rig;b.ops.object.mode_set(mode='EDIT')
def add(name,a,d,parent=None):
 e=arm.edit_bones.new(name);e.head=a;e.tail=d
 if parent:e.parent=arm.edit_bones[parent]
 obj.vertex_groups.new(name=name)
add('body',(-.55,0,.26),(.68,0,.35))
add('head',(.68,0,.35),(1.62,0,.35),'body')
add('mandible',(hinge,0,lip(hinge)),(1.61,0,lip(1.61)),'head')
for i,(x,y) in enumerate(zip([-.55,-1.11,-1.7],[-1.11,-1.7,-2.35])):
 add('tail'+str(i+1),(x,0,.23),(y,0,.2),'body' if i==0 else 'tail'+str(i))
for name,(a,d,e) in legs.items():
 add(name,a,d,'body');add(name+'L',d,e,name);add(name+'Foot',e,e+Vector((.17,0,0)),name+'L')
b.ops.object.mode_set(mode='OBJECT')
for i,w in enumerate(W):
 for name,k in w.items():obj.vertex_groups[name].add([i],k,'REPLACE')
obj.parent=rig;obj.modifiers.new('Skin','ARMATURE').object=rig
# Bake local rotations in anatomical axes rather than relying on Blender bone roll.
from mathutils import Quaternion
def local(n):
 return arm.bones[n].matrix_local.to_quaternion()
def key(n,q,f):
 p=rig.pose.bones[n];p.rotation_mode='QUATERNION'
 p.rotation_quaternion=local(n).inverted()@q@local(n)
 p.keyframe_insert(data_path='rotation_quaternion',frame=f)
def yaw(angle):return Quaternion((0,0,1),angle)
def pitch(angle):return Quaternion((0,1,0),angle)
def limb(name,step,lift,frame,bodyRotation):
 # Two-link IK. Project knee pole into the plane orthogonal to the reach.
 hip,knee,foot=legs[name]
 # Solve the target in the swaying pelvis frame, keeping the plant
 # in world space instead of rotating the ankle around the spine.
 pivot=Vector((-.55,0,.26))
 stable=bodyRotation.inverted()
 target=pivot+stable@(foot+Vector((step,0,lift))-pivot)
 a,bone2=(knee-hip).length,(foot-knee).length
 line=target-hip;reach=min(a+bone2-.001,max(abs(a-bone2)+.001,line.length))
 line.normalize()
 pole=knee-hip;pole=(pole-line*pole.dot(line)).normalized()
 along=(a*a+reach*reach-bone2*bone2)/(2*reach)
 bend=line*along+pole*m.sqrt(max(0,a*a-along*along))
 first=(knee-hip).rotation_difference(bend)
 second=(foot-knee).rotation_difference(line*reach-bend)
 key(name,first,frame);key(name+'L',first.inverted()@second,frame)
 # Maintain a level sole even while the knee is flexed.
 key(name+'Foot',second.inverted()@stable@pitch(-lift*1.21),frame)
for index,mode in enumerate(['walk','swim','rest','feed','drink']):
 for j in range(0,49,1 if mode=="walk" else 2):
  f=1+index*50+j;phase=j*pi/24
  wave=sin(phase)
  sway={'walk':.035,'swim':.116}.get(mode,.008)
  key('body',yaw(sway*wave),f)
  for i in range(1,4):
   key('tail'+str(i),yaw(sway*3.6*sin(phase-i*.78)),f)
  # One paced approach, bite, lift and swallow. All angles in radians.
  # The chin and the upper rostrum must both clear the wood during opening.
  def ramp(begin,end):
   u=min(1,max(0,(j-begin)/(end-begin)))
   return u*u*(3-2*u)
  def envelope(a,b,c,d):return ramp(a,b)*(1-ramp(c,d))
  opening=.004
  dip=.023*wave
  if mode=='feed':
   reach=envelope(0,12,18,30)
   opening+=.171*envelope(4,12,15,20)+.073*envelope(15,20,30,39)
   opening+=.056*envelope(25,30,31,35)
   dip=(.221 if sail else .190)*reach-opening*(.655 if sail else .748)
   dip-=.117*envelope(20,29,34,48)
  if mode=='drink':
   sip=envelope(0,13,34,48)
   opening+=(.012+.009*cos(phase*3))*sip
   dip=((.321 if sail else .032)+(.015 if sail else .017)*cos(phase*3))*sip
  key('head',yaw(-sway*wave)@pitch(dip),f)
  key('mandible',pitch(opening),f)
  for n in legs:
   at=phase+(pi if ('fore' in n)==('-' in n) else 0)
   step,lift=0,0
   if mode=='walk':
    # Constant velocity through stance, smooth return on the aerial half.
    t=((at-pi/2)/(2*pi))%1
    stride=.145 if sail else .125
    if t<.5:step=stride*(1-4*t)
    else:
     step=-stride*cos((t-.5)*2*pi)
     lift=(.11 if sail else .085)*sin((t-.5)*2*pi)**2
   if mode=='swim':step,lift=-.18+.047*sin(at),.155+.033*cos(at)
   limb(n,step,lift,f,yaw(sway*wave))
b.context.scene.frame_end=249
b.ops.export_scene.gltf(filepath=os.path.abspath('public/'+('sail' if sail else 'river')+('-far' if far else '-mid' if mid else '')+'.glb'),export_format='GLB',export_yup=True)
