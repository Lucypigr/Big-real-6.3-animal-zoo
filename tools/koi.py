"""Original Kohaku carp study. Blender 4.3, metres, forward +X."""
import bpy as b, math, os, json
import sys
sys.path.insert(0,os.path.abspath("tools"))
from percids import profiles, bars
species=os.getenv("FISH","錦鯉")
profile=json.load(open("src/salmonids.json")).get(species) or profiles().get(species)
if not profile and species!="錦鯉":
 from cyprinids import profiles as carp_profiles
 profile=carp_profiles()[species]
carp=profile and profile.get("carp")
split=profile and profile.get("split")
asset=profile["asset"] if profile else "koi"
scale=profile["length"]/.789 if profile else 1
def metric(p): return tuple(v*scale for v in p)
from math import sin,cos,pi
from mathutils import Vector,Quaternion
b.ops.wm.read_factory_settings(use_empty=True)
lod=os.environ.get("RIVER_LOD","near")
near=lod=="near";far=lod=="far"
V=[];C=[];F=[];W=[];UV=[]
white=(.86,.79,.629);vermilion=(.83,.063,.012)
def point(p,c,w,u=(0,0)):
 if u==(0,0):u=(.985,.5)
 V.append(metric(p));C.append((*c,1));W.append(w);UV.append(u)
def tint(c,k):return tuple(min(1,v*k) for v in c)
def strip(start,n,rows,flip=False):
 for j in range(rows-1):
  for k in range(n-1):
   i=start+j*n+k
   f=(i,i+1,i+1+n,i+n)
   F.append(f[::-1] if flip else f)
# Each station has body radius, depth and the offset of its centre line.
stations=[(-.307,.008,.030,.006),(-.256,.017,.033,.004),(-.21,.032,.052,.004),(-.133,.054,.077,.002),(-.048,.072,.103,0),(.037,.086,.115,0),(.118,.084,.116,.001),(.187,.073,.102,.002),(.246,.063,.080,-.004),(.308,.042,.047,-.022),(.349,.023,.019,-.034),(.356,.006,.006,-.036)]
sail=profile and profile.get("sail")
if profile:
 # Straight terminal jaw, narrow peduncle, lower dorsal line than a carp.
 stations=[(x,r*profile["width"],d*profile["depth"]*(.91 if -.095<x<.14 else 1),
            .002+profile["hook"]*max(0,(x-.285)/.071)**2) for x,r,d,z in stations]
if profile:
 face=profile["cranium"]
 # Sculpt cheekbone and bridge independently, retaining the terminal bite anchor.
 def skull(x,r,d,z):
  cheek=math.exp(-((x-.267)/.051)**2)*min(1,max(0,(.349-x)/.037))
  bridge=math.exp(-((x-.302)/.037)**2)*min(1,max(0,(.349-x)/.035))
  return x,r*(1+(face["breadth"]-1)*cheek),d*(1+(face["brow"]-1)*bridge),z+face["rise"]*bridge
 stations=[skull(*row) for row in stations]
if carp:
 # Arch the shoulder above the lateral line without lifting the belly.
 stations=[(x,r,d+h/2,z+h/2) for x,r,d,z in stations
           for h in [carp["arch"]*math.exp(-((x-.072)/.107)**2)]]
if sail:
 # Shorter, deeper cheek, longer flattened flank and narrow caudal wrist.
 stations=[(x,r*(1-.10*cos(8*x)),d*(1+.14*sin(9*(.11-x))),z) for x,r,d,z in stations]
if split:
 # A compressed, keeled shoulder rising above the eye and a stout caudal wrist.
 stations=[(x,r*(1-.12*math.exp(-((x-.065)/.109)**2)),
            d+split["hump"]*.5*math.exp(-((x-.123)/.104)**2),
            z+split["hump"]*.5*math.exp(-((x-.123)/.104)**2)) for x,r,d,z in stations]
def shape(x):
 for a,d in zip(stations,stations[1:]):
  if x<=d[0]+1e-6:
   t=(x-a[0])/(d[0]-a[0]);return tuple(u+(v-u)*t for u,v in zip(a[1:],d[1:]))
def axial(x):
 for joint,front,back in [(.18,"head","thorax"),(.014,"thorax","waist"),(-.09,"waist","peduncle"),(-.18,"peduncle","caudal"),(-.265,"caudal","fan")]:
  if x>joint-.04:
   t=min(1,(x-joint+.04)/.08);t=t*t*(3-2*t)
   return {front:t,back:1-t}
 return {"fan":1}
def pattern(x,a):
 if not far:return (1,1,1)
 if profile:
  c=profile["back" if sin(a)>.38 else "belly" if sin(a)<-.38 else "stripe" if abs(sin(a))<.16 else "flank"]
  if split:
   k=bars(x,sin(a),profile,sin,cos,lambda x:max(0,min(1,x)))
   c=[v*(1-.76*k)+.76*k*j for v,j in zip(c,profile["spots"])]
  return tuple((v/255)**2.2 for v in c)
 # Broken asymmetric dorsal saddle markings, leaving the ventral area ivory.
 y=cos(a);h=sin(a)
 boundary=min(((x-u+.012*sin(13*y+u)+.009*cos(x*83)) /r)**2+((y-v)/w)**2 for u,r,v,w in [(.259,.061,-.11,.94),(.112,.09,.21,1.28),(-.038,.061,-.25,1.21),(-.147,.044,.06,.94)])
 red=(boundary<1 and h>-.16+.11*sin(66*x+3*y)) or (.026<x<.08 and y>.62 and h>-.29)
 return tint(vermilion if red else white,.92+.08*sin(3*a+19*x)+.055*cos(63*x))
rings,n=(24,12) if far else (56,24) if not near else (122,56)
xs=sorted(set([p[0] for p in stations]+[round(-.307+.663*i/rings,6) for i in range(rings+1)]))
if carp and far:
 # Preserve both opercular margins when the regular grid skips a cheek.
 xs=sorted(set(xs).union(round(face["gill"]+u,6) for u in (.006,.015,.026,.037)))
for x in xs:
 r,d,z=shape(x)
 for k in range(n+1):
  a=2*pi*k/n
  w=axial(x)
  # Round the gill plate into the flank and recess its trailing margin.
  theta=math.asin(sin(a))
  arc=x-.195-.033*(1-cos(theta*1.9))
  if profile:arc=x-face["gill"]-face["sweep"]*(1-cos(theta*1.9))-face["tilt"]*sin(theta)
  window=max(0,min(1,(1.2-abs(theta))*5))
  relief=window*(.0031*math.exp(-((arc-.016)/.016)**2)-.0016*math.exp(-(arc/.0045)**2)) if not far else 0
  # Fan out the posterior edge of each operculum. Blend through the
  # existing cheek rings, preserving the dorsal seam and orbital socket.
  orbit=face["eye"]-face["radius"]*1.8 if profile else .247
  plate=window*math.exp(-((arc-.009)/(.015 if arc<.009 else .027))**2)
  plate*=max(0,min(1,(orbit-x)/.018))
  if plate>.001:
   w={joint:value*(1-plate) for joint,value in w.items()}
   w["operculum"+str(1 if cos(a)>0 else -1)]=plate
  hinge=face["gape"] if profile else .266
  if x>hinge and sin(a)<-.08:
   # Deform a gradual hinge at the cheek, keep the upper lip on the skull.
   opening=min(1,(x-hinge)/(.327-hinge if profile else .052))*min(1,(-sin(a)-.08)/.27)
   w={"jaw":opening,"head":1-opening}
  point((x,(r+relief)*cos(a)*(1+.06*sin(a)),z+d*sin(a)),pattern(x,a),w,((x+.307)*1.44+.004,k/n))
strip(0,n+1,len(xs))
# Closed elliptical tubes for barbels, lips and iris.
def tube(points,radii,color,weights,sides=6):
 start=len(V)
 for j,p in enumerate(points):
  t=(Vector(points[min(j+1,len(points)-1)])-Vector(points[max(0,j-1)])).normalized()
  u=t.cross(Vector((0,0,1)) if abs(t.z)<.85 else Vector((1,0,0))).normalized()
  for k in range(sides+1):
   a=k*2*pi/sides
   point(Vector(p)+(u*cos(a)+t.cross(u)*sin(a))*radii[j],color,weights[j])
 strip(start,sides+1,len(points))
def band(points,r,color,bone):
 tube(points,[r]*len(points),color,[{bone:1}]*len(points),4 if far else 7)
for side in [-1,1]:
 if not far:
  # Operculum and cheek follow the skinned surface atlas. No rigid piping.
  pts=[(.336+.012*sin(t*pi),side*(.014+.045*t),-.04-.004*t-.027*t*t) for t in [k/9 for k in range(10)]]
  if not profile:tube(pts,[.0035*(1-k*.102) for k in range(10)],(.85,.62,.36),[{"head":1}]*10)
 # Recessed orbit, iridescent iris and corneal highlight. Set the
 # pupil on the same tilted plane as the iris on both sides.
 if profile:
  # One continuous surface over the cheek, socket, limbus and domed pupil.
  # Project every ring back onto the sloping skull, including on the far LOD.
  ex=face["eye"];ez=face["height"];radius=face["radius"]
  def cheek(x,z):
   r,d,h=shape(x)
   f=(z-h)/d
   return r*math.sqrt(max(0,1-f*f))*(1+.06*f)
  iris=face["iris"]
  rim=tuple(((q+a)/510)**2.2 for q,a in zip(profile["flank"],profile["back"]))
  pupil=(.003,.009,.012)
  rings=[(1.65,-.10,rim),(1.32,.073,tint(rim,.69)),(1.12,.014,(.018,.023,.02)),(1,.102,tint(iris,.33)),(.91,.189,iris),(.68,.243,tint(iris,1.24)),(.63,.25,pupil),(.38,.301,pupil),(.001,.33,pupil)]
  steps=36 if near else 20 if not far else 12
  if far:rings=[rings[i] for i in [0,2,4,6,8]]
  start=len(V)
  for size,lift,c in rings:
   for k in range(steps+1):
    a=k*2*pi/steps
    x=ex+radius*size*cos(a)
    z=ez+radius*size*sin(a)*(.92 if size>1 else .98)
    h=lift+(.09*max(0,sin(a)) if size==1.32 else 0)
    light=(.85-.29*sin(a)+.14*cos(15*a)+.083*sin(9*a)) if .65<size<=1 else 1
    point((x,side*(cheek(x,z)+radius*h),z),tint(c,light),{"head":1})
  strip(start,steps+1,len(rings),side>0)
  if not far:
   start=len(V)
   for f in [1,.001]:
    for k in range(13):
     a=k*pi/6
     x=ex+radius*(.22+.134*f*cos(a))
     z=ez+radius*(.32+.081*f*sin(a))
     point((x,side*(cheek(x,z)+radius*.345),z),(.82,.92,1),{"head":1})
   strip(start,13,2,side>0)
 else:
  radius=.0145
  ex=.273;ez=.008
  r,d,z=shape(ex)
  ey=r*math.sqrt(1-((ez-z)/d)**2)*(1+.06*(ez-z)/d)
  for layer,(size,lift,c) in enumerate([(1.17,.0015,(.046,.029,.014)),(1,.003,(.59,.36,.12)),(.69,.0048,(.006,.012,.014)),(.15,.007,(1,.95,.8))]):
   start=len(V);steps=8 if far else 20
   for f in [1,.64,.004]:
    for k in range(steps+1):
     a=k*2*pi/steps
     dx=cos(a)*radius*size*f+(.003 if layer==3 else 0)
     dz=sin(a)*radius*size*f+(.004 if layer==3 else 0)
     glint=.69+.31*sin(a)+.13*sin(7*a) if layer==1 else 1
     point((ex+dx,side*(ey+lift+.002*(1-f*f)-.37*dx-.21*dz),ez+dz),tint(c,glint),{"head":1})
   strip(start,steps+1,3,side>0)
 if not far:
  # Paired nares, forward of the orbit.
  pts=[]
  for i in range(13):
   a=i*pi/6
   q=(max(.313,ex+1.95*radius) if profile else .313)+.004*cos(a)
   r,d,z=shape(q)
   if profile:
    height=z+.52*d+.0018*sin(a)
    pts.append((q,side*(cheek(q,height)+.00065),height))
   else:pts.append((q,side*(.80*r+.001),z+.62*d+.0018*sin(a)))
  band(pts,.00115,(.07,.038,.022),"head")
if profile:
 # Conform two labial folds to the taper of the snout. Pull the ventral
 # fold down with the same hinge as the soft tissue under the maxilla.
 for side in (-1,1):
  for lip in (-1,1):
   start=len(V)
   samples=10 if far else 22
   for k in range(samples+1):
    t=k/samples
    x=.314+.042*t
    r,d,z=shape(x)
    seam=-.025-.21*max(0,(.353-x)/(.353-face["gape"]))
    for f in (0,.36,.72,1):
     a=seam+lip*f*(.0051/d)*(.65+.35*t)
     lift=sin(pi*f)*(.0003+.0016*t)
     y=(r+lift)*cos(a)*(1+.06*sin(a))
     opening=min(1,max(0,(x-face["gape"])/(.327-face["gape"])))*min(1,max(0,(-sin(a)-.08)/.27))
     color=tint((.245,.111,.069) if lip<0 else (.129,.067,.038),.21+.79*sin(pi*f))
     point((x,side*y,z+d*sin(a)),color,{"head":1-opening,"jaw":opening})
   strip(start,4,samples+1,side*lip<0)
else:
 for j in [-1,1]:
  pts=[(.35+.008*sin(a*pi/16),.023*cos(a*pi/16),-.036+j*.006*sin(a*pi/16)) for a in range(17)]
  band(pts,.0038,(.73,.382,.18),"jaw" if j<0 else "head")
# Parametric ruled fins. Fin rays follow the same bone weights as their web.
# The web and supporting rays share the same seven hinges across LODs.
# Keep the buried root on the trunk. At most two spinal and two fin
# influences are used, including at the transition between adjacent rays.
front,base=(sail["front"],sail["base"]) if sail else ((.063,.122) if profile else (.142,.306))
if carp:front,base=carp["front"],carp["base"]
if split:
 front,base=.154,.191
 rear,span=-.052,.129
def hinge_weights(u,t,soft=False):
 q=rear-span*u if soft else front-base*u
 prefix="soft_" if soft else "dorsal_"
 f=min(1,t*5);f=f*f*(3-2*f)
 j=min(5,int(u*6));s=u*6-j
 weights={name:(1-f)*w for name,w in axial(q).items()}
 weights[prefix+str(j)]=f*(1-s)
 weights[prefix+str(j+1)]=f*s
 return {name:w for name,w in weights.items() if w>0}
def fin(fn,bone,red=False,leading=False,dorsal=False):
 # Sample each rib and the membrane between ribs on one connected surface.
 # Separate subpixel cylinders alias against the membrane at grazing angles.
 paired=bone and bone!="fan"
 intervals=(18 if bone=="fan" else (13 if profile else 17) if dorsal
            else 8 if bone and bone.startswith("pelvic") else 12 if paired else 10)
 if carp and dorsal:intervals=carp["rays"]-1
 if split and dorsal:intervals=split["rays" if dorsal==2 else "spines"]-1
 start=len(V);n=8 if far else 16 if not near else intervals*5
 rows=3 if far else 12 if near else 7
 def wt(p,u,t):
  if dorsal:return hinge_weights(u,t,dorsal==2)
  return axial(p[0]) if bone is None else {bone:1}
 for j in range(rows+1):
  for k in range(n+1):
   u=k/n;t=j/rows
   wave=cos(2*pi*intervals*u) if near else 0
   tip=t-.012*t**3*(1-wave) if near else t
   if split and dorsal==1 and near:tip-=.061*t**4*(1-wave)
   p=fn(u,tip)
   if near:
    # Fold across the local normal. Cap relief by the gap between rays
    # at this station, especially where the caudal rays converge.
    across=Vector(fn(min(1,u+.001),tip))-Vector(fn(max(0,u-.001),tip))
    along=Vector(fn(u,min(1,tip+.001)))-Vector(fn(u,max(0,tip-.001)))
    width=across.length/(.002*intervals)
    relief=min(.00078,.049*width)*sin(t*pi*.83)*wave
    p=Vector(p)+across.cross(along).normalized()*relief
   c=vermilion if red and t<.33 and .21<u<.77 else (.85,.69,.454)
   if profile:
    c=profile["leading"] if leading and u<.10 else profile["fin"]
    if not leading:
     c=tint(c,.65+.18*cos(31*u+13*t)*sin(19*t))
     if asset=="rainbow" and cos(45*u+5*sin(t*7))*cos(t*19+7*u)>.59:c=tint(c,.24)
   if split:
    if dorsal==1:
     c=tint(profile["fin"],.66+.27*wave+.17*t)
     if ((u-.885)/.114)**2+((t-.59)/.43)**2<1:c=(.022,.025,.017)
    if leading and not (bone and bone.startswith("pectoral")):
     c=tint(profile["leading"],.75+.16*wave)
    if bone=="fan":
     if asset=="walleye" and u<.23 and t>.72:c=(.91,.88,.72)
     elif asset!="walleye":c=tint(profile["leading"],.67+.19*wave)
   if sail and bone and bone.startswith("pelvic"):
    c=tint((.73,.20,.072),.62+.30*wave)
   if not profile and not red:c=tint(c,.84+.16*u)
   # Taper toward a pale, flexible distal margin.
   gain=.70+.25*t+.16*wave*(1-.45*t)
   point(p,tint(c,gain),wt(p,u,t))
 strip(start,n+1,rows+1)
if profile:
 fin(lambda u,t:(-.27-t*(.161-profile["fork"]*(1-abs(2*u-1)**1.55)),.007*sin(4*pi*u)*t,(u-.5)*(.038+.145*t)+.004),"fan")
 def median(x,length,sweep,height,side=1,dorsal=False):
  def curve(u,t):
   q=x-length*u
   r,d,z=shape(q)
   return (q-sweep*t,.002*t*sin(8*u),z+side*(d*.89+t*height*(.26+.74*(1-u)**.77)*min(1,u*12+.53)))
  fin(curve,None,leading=side<0,dorsal=dorsal)
 if sail:
  import sys
  sys.path.insert(0,os.path.abspath("tools"))
  from dorsal import pennant
  pennant(sail,profile["dorsal"],near,far,V,shape,point,strip,hinge_weights,tint)
 elif carp:
  def dorsal_web(u,t):
   q=front-base*u
   _,d,z=shape(q)
   height=(.54+.46*sin(pi*u)**.65) if base>.2 else (.25+.75*(1-u)**.7)
   return q-t*(.023+.031*u),.002*t*sin(u*8),z+.89*d+t*profile["dorsal"]*height
  fin(dorsal_web,None,dorsal=True)
 elif split:
  def spine(u,t):
   q=front-base*u
   _,d,z=shape(q)
   rise=(.32+.68*sin(pi*u**.78)**.72)*(1-.35*u)
   return q-.021*t-.013*u*t,.001*sin(u*9)*t,z+.89*d+t*profile["dorsal"]*rise
  fin(spine,None,dorsal=True)
  median(rear,span,.027,split["rear"],dorsal=2)
 else:
  median(front,base,.039,profile["dorsal"],dorsal=True)
 if not split and not carp:
  # The salmonid adipose fin is fleshy and lacks supporting rays.
  # The lower arc is embedded in the back, with a rounded trailing lobe.
  start=len(V); slices=22 if near else 12 if not far else 8
  rings=9 if near else 5 if not far else 3
  for j in range(rings+1):
   t=j/rings; shrink=math.sqrt(1-.998*t*t)
   for k in range(slices):
    a=2*pi*k/slices
    x=-.1825-.013*t+.020*shrink*cos(a)
    _,d,z=shape(x)
    y=.0048*shrink*sin(a)
    point((x,y,z+d-.006+.024*t),tint(profile["fin"],.63+.32*t),axial(x))
  for j in range(rings):
   for k in range(slices):
    i=start+j*slices+k;r=start+j*slices+(k+1)%slices
    F.append((i,r,r+slices,i+slices))
  F.append(tuple(range(start+rings*slices,len(V))))
 median(-.113,.078,.03,.044,-1)
 for side in [-1,1]:
  fin(lambda u,t:(.168-.045*u-t*(.117-.044*u+.021*sin(pi*u)),side*(.042+t*(.088-.046*u+.018*sin(pi*u))),-.015-.035*u-t*(.046+.027*sin(pi*u))+.012*t*t),"pectoral"+str(side),leading=True)
  if split:
   hip=shape(.128)[2]-.84*shape(.128)[1]
   fin(lambda u,t:(.144-.043*u-t*(.082-.03*u),side*(.019+.047*t*(1-.52*u)),hip-t*(.038+.019*sin(pi*u))),"pelvic"+str(side),leading=True)
   continue
  if carp:
   hip=shape(-.044)[2]-.81*shape(-.044)[1]
   fin(lambda u,t:(-.024-.042*u-t*(.076-.042*u),side*(.014+.056*t*(1-.6*u)),hip-t*.044),"pelvic"+str(side),leading=True)
   continue
  fin(lambda u,t:(-.024-.042*u-t*(.064-.04*u),side*(.021+.048*t*(1-.6*u)),-.055-t*.042),"pelvic"+str(side),leading=True)
else:
 fin(lambda u,t:(-.27-t*(.093+.068*abs(2*u-1)**1.4),.009*sin(4*pi*u)*t,(u-.5)*(.045+.184*t)+.005),"fan",True)
 def crest(u,t):
  x=.142-.306*u
  return (x-.048*t,.004*t*sin(u*12),shape(x)[1]*.92+t*(.018+.069*sin(pi*u)**.5)*(1-.64*u))
 fin(crest,None,True,dorsal=True)
 for side in [-1,1]:
  fin(lambda u,t:(.16-.047*u-t*(.045+.064*u+.022*sin(pi*u)),side*(.062+t*(.062+.058*sin(pi*u))),-.034-.033*u-t*(.015+.021*sin(pi*u))),"pectoral"+str(side),True)
  fin(lambda u,t:(-.026-.042*u-t*.064,side*(.03+.052*t*sin(pi*u)),-.084-t*.044),"pelvic"+str(side))
mesh=b.data.meshes.new(asset if profile else "Kohaku");mesh.from_pydata(V,[],F);mesh.update()
obj=b.data.objects.new(asset if profile else "Koi",mesh);b.context.collection.objects.link(obj)
attr=mesh.color_attributes.new(name="Color",type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C):attr.data[i].color=c
import sys
sys.path.insert(0,os.path.abspath('tools'))
from cavity import bake
bake(mesh,attr,0.036*scale, 0.95)
uv=mesh.uv_layers.new(name="Scale")
for l in mesh.loops:uv.data[l.index].uv=UV[l.vertex_index]
for p in mesh.polygons:p.use_smooth=True
mat=b.data.materials.new('Pearl');mat.use_nodes=True;mat.use_backface_culling=False
nt=mat.node_tree;sh=nt.nodes.get('Principled BSDF');sh.inputs['Roughness'].default_value=.32
vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Color';nt.links.new(vc.outputs[0],sh.inputs[0]);mesh.materials.append(mat)
if not far:
 def texture(suffix):
  img=b.data.images.load(os.path.abspath('generated/'+asset+('-mid-' if not near else '-')+suffix+'.png'));img.colorspace_settings.name='Non-Color'
  node=nt.nodes.new('ShaderNodeTexImage');node.image=img;return node.outputs['Color']
 pigment=texture('color')
 pigment.node.image.colorspace_settings.name='sRGB'
 nt.links.new(pigment,sh.inputs[0])
 normal=nt.nodes.new('ShaderNodeNormalMap')
 nt.links.new(texture('normal'),normal.inputs['Color']);nt.links.new(normal.outputs[0],sh.inputs['Normal'])
 orm_channels=nt.nodes.new('ShaderNodeSeparateColor');nt.links.new(texture('orm'),orm_channels.inputs[0])
 nt.links.new(orm_channels.outputs[1],sh.inputs['Roughness']);nt.links.new(orm_channels.outputs[2],sh.inputs['Metallic'])
arm=b.data.armatures.new("Teleost");rig=b.data.objects.new('Swimmer',arm);b.context.collection.objects.link(rig)
b.context.view_layer.objects.active=rig;b.ops.object.mode_set(mode="EDIT")
def add(name,p,q,parent=None):
 a=arm.edit_bones.new(name);a.head=metric(p);a.tail=metric(q)
 if parent:a.parent=arm.edit_bones[parent]
 obj.vertex_groups.new(name=name)
add("thorax",(.014,0,0),(.18,0,0))
add("head",(.18,0,0),(.34,0,0),"thorax")
if profile:add("jaw",(face["gape"],0,-.014),(.356,0,profile["hook"]),"head")
else:add("jaw",(.285,0,-.035),(.356,0,-.04),"head")
for name,x,y,parent in [("waist",.014,-.09,"thorax"),("peduncle",-.09,-.18,"waist"),("caudal",-.18,-.265,"peduncle"),("fan",-.265,-.44,"caudal")]:
 add(name,(x,0,0),(y,0,0),parent)
for s in [-1,1]:
 # Hinge anterior to the trailing rim and below the orbit.
 hinge=(face["gill"] if profile else .195)+.063
 radius=shape(hinge)[0]
 add("operculum"+str(s),(hinge,radius*.83*s,0),(hinge-.06,radius*.83*s,0),"head")
 if profile:
  add("pectoral"+str(s),(.16,.042*s,-.029),(.08,.118*s,-.05),"thorax")
  if split:
   add("pelvic"+str(s),(.128,.019*s,hip),(.056,.062*s,hip-.046),"thorax")
   continue
  if carp:
   add("pelvic"+str(s),(-.026,.014*s,hip),(-.09,.07*s,hip-.044),"waist")
   continue
  add("pelvic"+str(s),(-.026,.021*s,-.055),(-.09,.07*s,-.097),"waist")
  continue
 add("pectoral"+str(s),(.16,.06*s,-.04),(.08,.16*s,-.05),"thorax")
 add("pelvic"+str(s),(-.026,.03*s,-.084),(-.09,.08*s,-.126),"waist")
for j in range(7):
 x=front-base*j/6
 _,d,z=shape(x)
 pivot=z+d*(.91 if sail else .89) if profile else d*.92
 parent=max(axial(x),key=axial(x).get)
 add("dorsal_"+str(j),(x,0,pivot),(x,0,pivot+.05),parent)
 if split:
  q=rear-span*j/6
  _,depth,height=shape(q)
  root=height+.89*depth
  add("soft_"+str(j),(q,0,root),(q,0,root+.041),max(axial(q),key=axial(q).get))
b.ops.object.mode_set(mode='OBJECT')
for i,w in enumerate(W):
 for name,k in w.items():obj.vertex_groups[name].add([i],k,'REPLACE')
obj.parent=rig;obj.modifiers.new("Skin","ARMATURE").object=rig
def key(name,axis,angle,frame):
 local=arm.bones[name].matrix_local.to_quaternion()
 p=rig.pose.bones[name];p.rotation_mode="QUATERNION"
 p.rotation_quaternion=local.inverted()@Quaternion(axis,angle)@local
 p.keyframe_insert(data_path="rotation_quaternion",frame=frame)
for index,gain in enumerate([.96,1,.17,.37,.54]):
 if profile:gain*=profile["gain"]
 for k in range(0,49,2):
  phase=k*pi/24;f=index*50+k+1
  for n,(name,amp) in enumerate([("thorax",.095),("head",-.071),("waist",.18),("peduncle",.23),("caudal",.32),("fan",.43)]):
   key(name,(0,0,1),gain*amp*sin(phase-n*.74),f)
  # Sweep back in forward travel, fan out during braking and feeding.
  # A wave propagates aft instead of rotating the web as a rigid plate.
  sweep=(.31 if sail else .245 if profile else .22)
  for j in range(7):
   pulse=phase-j*.24
   fold=[.83,1,.32,.12,.43][index]+.19*sin(pulse)
   axis=(.22*cos(pulse),-1,0)
   if split:
    sweep=.49
    key("soft_"+str(j),(.38*sin(pulse-.8),-1,0),.32*(fold+.16*sin(pulse-1.1)),f)
   key("dorsal_"+str(j),axis,sweep*fold*(1-.32*j/6),f)
  key("jaw",(0,1,0),(.15 if index==3 else .045)*(1+sin(phase*2)),f)
  for s in [-1,1]:
   # Buccal expansion leads the opening of the opercular valves.
   # Both sides abduct together, with a narrower excursion during feeding.
   lift=(.067 if profile else .085)*(.72 if index==3 else 1)
   key("operculum"+str(s),(0,0,1),-s*lift*(1+sin(phase*2-1.57)),f)
   key("pectoral"+str(s),(1,0,0),s*(.25 if profile else .32)*sin(phase+.3),f)
   key("pelvic"+str(s),(1,0,0),s*.21*sin(phase-1),f)
b.context.scene.frame_end=249
b.ops.export_scene.gltf(filepath=os.path.abspath(os.path.join(os.getenv('ASSET_OUT','public'),asset)+('' if near else '-'+lod)+'.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
