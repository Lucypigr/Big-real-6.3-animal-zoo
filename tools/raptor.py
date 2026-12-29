"""Original raptor surfaces for the CC0 Avian action library, Blender 4.3."""
import bpy as b, math, json, os, random
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
b.ops.wm.open_mainfile(filepath=str(Path('generated/flight.blend').resolve()))
rig=b.data.objects['Avian']
rig.animation_data_create()
rig.animation_data.action=None
for j in rig.pose.bones:j.matrix_basis.identity()
profile=json.load(open('src/raptors.json'))[os.environ.get('BIRD','黑鳶')]
asset=profile['asset']
lod=os.getenv('LOD','near')
rank=['far','mid','near'].index(lod)
def count(*nums):return nums[rank]
random.seed(318)
V=[];W=[];C=[];F=[];UV=[]
def shade(c,k):return tuple(min(1,max(0,v*k)) for v in c)
def mix(a,d,t):return tuple(x+(y-x)*t for x,y in zip(a,d))
def vertex(v,c,w,u=0,t=0):
 V.append(v);W.append({w:1} if isinstance(w,str) else w);C.append((*c,1));UV.append((.006,.012) if (u,t)==(0,0) else (u,t))
def grid(start,n,rows,rev=False):
 for j in range(rows-1):
  for k in range(n-1):
   i=start+j*n+k
   q=(i,i+1,i+1+n,i+n)
   F.append(q[::-1] if rev else q)
def skin(x,keys):
 for (v,k),(v2,k2) in zip(keys,keys[1:]):
  if x<v2:
   t=max(0,(x-v)/(v2-v));t=t*t*(3-2*t)
   return {k:1-t,k2:t}
 return keys[-1][1]
# Stations are transverse sections from beak to rump. Blend neck into thorax.
body=[(-.914,.012,.019,.55),(-.885,.068,.076,.553),(-.815,.118,.119,.568),(-.74,.133,.135,.568),(-.68,.134,.127,.547),(-.586,.134,.132,.515),(-.46,.158,.168,.48),(-.355,.202,.211,.467),(-.221,.235,.231,.461),(-.055,.222,.215,.465),(.127,.172,.167,.486),(.265,.122,.116,.515),(.383,.077,.062,.552),(.421,.01,.015,.563)]
def axial(y):return skin(y,[(-.727,'head'),(-.598,'spine_3'),(-.453,'spine_2'),(-.29,'spine_1'),(-.105,'spine_0'),(.135,'hips'),(.368,'tail_1')])
def contour(y):
 # Smooth transverse sections, using physical spacing for the tangents.
 # Sample both the base skin and feather roots on the same curve.
 j=next((i for i in range(len(body)-1) if body[i+1][0]>=y),len(body)-2)
 left,right=body[j:j+2]
 prev,nxt=body[max(0,j-1)],body[min(len(body)-1,j+2)]
 delta=right[0]-left[0]
 t=(y-left[0])/delta
 r,h,z=[left[k]+(right[k]-left[k])*t*t*(3-2*t)
   +t*(1-t)**2*delta*(right[k]-prev[k])/(right[0]-prev[0])
   -t*t*(1-t)*delta*(nxt[k]-left[k])/(nxt[0]-left[0]) for k in range(1,4)]
 breast=math.exp(-((y+.30)/.19)**2)
 h*=1+breast*(.12+.38*(profile.get('build',1)-1))
 return r,h,z-breast*.018

def tintAt(y,a):
 dorsal=max(0,min(1,.54+.95*sin(a)))
 base=mix(profile['breast'],profile['back'],dorsal)
 hue=mix(profile['head'],base,max(0,min(1,(y+.61)*6)))
 throat=max(0,min(1,(-.48-y)*6))*max(0,-sin(a))
 hue=mix(hue,shade(profile['head'],1.48),.68*throat)
 if asset=='sea-eagle':
  hue=mix(hue,profile['breast'],max(0,min(1,1.16-1.5*sin(a))))
 # Dark lores, an arcing supercilium, and a paler throat.
 eye=math.exp(-((y+.806)/.081)**2)
 mask=eye*math.exp(-((sin(a)-.13-1.2*(y+.81))/.19)**2)
 brow=eye*math.exp(-((sin(a)-.39-1.45*(y+.81))/.10)**2)
 streak=cos(a*17+.75*sin(14*y)+.28*sin(32*y))
 patch=.55+.45*sin(36*y+3*cos(5*a))
 return shade(hue,(1-.71*mask+.27*brow)*(.98+.035*cos(71*y)
    +profile['streaks']*(.19*streak-.48*max(0,streak)**3*patch+.12*sin(5*a))))

n=count(10,22,52);steps=count(1,2,4)
for i in range((len(body)-1)*steps+1):
 j=min(i//steps,len(body)-2)
 y=mix(body[j],body[j+1],i/steps-j)[0]
 r,h,z=contour(y)
 for k in range(n+1):
  a=2*pi*k/n
  vertex((r*cos(a),y,z+h*sin(a)),tintAt(y,a),axial(y),k/n*.5,(y+.92)/1.35)
grid(0,n+1,len(V)//(n+1),True)

# Shingled contour feathers. Their cross section cups the body; distal
# edges rise above the next row. No transparency, separate draw or new bone.
skinEnd=len(V)
plumeNormals=[]
if rank:
 rng=random.Random(758)
 plumage=profile['contour']
 for row,y0 in enumerate([-.837,-.80,-.761,-.719,-.67,-.616,-.554,-.486,-.411,-.327,-.234,-.13]):
  head=row<4
  # Reserve the face for the orbit and beak. Leave room for folded wings.
  for k in range(30):
   a0=2*pi*(k+.5*(row%2)+rng.uniform(-.15,.15))/30
   if row<2 and -.45<sin(a0)<.56:continue
   if row>=8 and sin(a0)>-.17:continue
   if rank==1 and (k%2 or row%2):continue
   length=(.068+.010*row)*rng.uniform(.86,1.15)*plumage['length']
   drift=.13*cos(a0)+rng.uniform(-.07,.07)
   root=y0+length*rng.uniform(-.10,.10)
   width=(.16 if rank==2 else .28)*rng.uniform(.88,1.14)
   tone=rng.uniform(.90,1.10)
   start=len(V)
   sections=[(0,.56,-.004),(.47,1,.005),(.81,.70,.007),(1,.08,.009)] if rank==2 else [(0,.8,-.003),(.65,1,.006),(1,.13,.009)]
   for t,breadth,raiseBy in sections:
    for side in (-1,0,1):
     a=a0+side*width*breadth*.83+drift*t
     y=root+length*(t-.075*abs(side)*t)
     r,h,z=contour(y)
     lift=raiseBy*plumage['lift']*(.62 if head else 1)-.0016*abs(side)
     # Dark central streaks break up the brown bib. The sea eagle
     # retains a substantially unmarked white neck.
     line=plumage['shaft']*(1-abs(side))*(1-.65*t)
     value=tone*(1.07+.06*t-line*.84)
     color=shade(tintAt(y,a),value)
     # Align the downy edges to the underlying skin. The rachis
     # keeps more of the vane curvature than the fine outer barbs.
     r2,h2,z2=contour(y+.001)
     slope=((r2-r)*cos(a)**2+(h2-h)*sin(a)**2+(z2-z)*sin(a))/.001
     plumeNormals.append((Vector((cos(a),-slope,sin(a))).normalized(),.58+.24*abs(side)))
     vertex(((r+lift)*cos(a),y,z+(h+lift)*sin(a)),color,axial(y),.75+.21*side*breadth,.11+.59*t)
   grid(start,3,len(sections),True)
def tube(points,radii,c,w,sidecount=None):
 start=len(V);m=sidecount or count(5,8,14)
 for i,pt in enumerate(points):
  d=(Vector(points[min(i+1,len(points)-1)])-Vector(points[max(i-1,0)])).normalized()
  u=d.cross(Vector((1,0,0)) if abs(d.x)<.94 else Vector((0,1,0))).normalized()
  v=d.cross(u)
  for k in range(m+1):
   a=2*pi*k/m
   p=Vector(pt)+radii[i]*(u*cos(a)+v*sin(a))
   vertex(tuple(p),c[i] if isinstance(c,list) and type(c[0])!=float and type(c[0])!=int else c,w[i] if isinstance(w,list) else w)
 grid(start,m+1,len(points))
gold=(.74,.345,.029);black=(.007,.005,.004)
horn=profile['beak'];bill=profile['bill']*.89
for lower in [False,True]:
 contour=[(0,.514,.048),(.065,.493,.046),(.114,.489,.023),(.15,.485,.003)] if lower else [(0,.556,.067),(.055,.56,.065),(.118,.545,.048),(.163,.522,.025),(.174,.498,.016),(.172,.48,.011),(.152,.461,.001)]
 tube([(0,-.846-d*bill,z) for d,z,r in contour],[r*bill for d,z,r in contour],[gold if i<2 and not lower else shade(horn,1.14 if lower else .8) for i in range(len(contour))],'mouth_lower' if lower else 'mouth_upper')
for sign,side in [(1,'L'),(-1,'R')]:
 # Orbital skin, pupil and brow embedded in the cranial section.
 for depth,r,c in [(0,.035,shade(profile['head'],.41)),(.005,.026,black),(.009,.022,profile['iris']),(.012,.014,black),(.014,.004,(1,.99,.93))]:
  start=len(V);n=count(6,12,20)
  for f in [1,.64,0]:
   for k in range(n+1):
    a=2*pi*k/n
    dy=r*f*cos(a)
    vertex((sign*(.108+depth+.48*dy+.004*(1-f)),-.818+dy-(.005 if r<.005 else 0),.586+r*f*sin(a)+(.007 if r<.005 else 0)),c,'head')
  grid(start,n+1,3,sign<0)
 tube([(sign*x,y,z) for x,y,z in [(.073,-.873,.603),(.119,-.816,.611),(.127,-.768,.633)]],[.005,.013,.002],shade(profile['head'],.82),'head')
 if rank:tube([(sign*.045,-.927,.559),(sign*.057,-.914,.568),(sign*.05,-.906,.572)],[.001,.008,.001],black,'mouth_upper')
 s='_'+side
 # Feathered breeches extend from the flank down the tibia. Blend the
 # hock weights across the transition to the exposed scaled tarsus.
 upper,lower,ankle,foot,toes=[q+s for q in ['UpperLeg','LowerLeg','AnkleLeg','Foot','Toes']]
 feather=profile['breast']
 tibia=[(.083,.015,.446,.081),(.106,.055,.401,.102),(.112,.085,.372,.104),
        (.111,.112,.333,.093),(.102,.146,.291,.081),(.094,.171,.256,.063),
        (.087,.194,.234,.055),(.086,.196,.214,.037),(.086,.185,.201,.022)]
 start=len(V);segments=count(6,12,24)
 for j,(axis,y,z,r) in enumerate(tibia):
  weight=skin(j,[(0,upper),(3,lower),(8,ankle)])
  for k in range(segments+1):
   a=k*2*pi/segments
   edge=.5+.5*cos(a*6)
   depth=.017*edge*max(0,(j-3)/5)
   vertex((sign*(axis+r*.78*cos(a)),y+r*sin(a),z-depth+.32*r*sin(a)),
    shade(feather,(1-.22*edge)*(.93-.26*j/8)),weight,k/segments*.5,.27+j*.061)
 grid(start,segments+1,len(tibia),sign<0)
 shank=profile["shank"]
 tarsus=[(.198,.23,.026),(.187,.201,.025),(.155,.154,.018),(.105,.089,.018),(.078,.047,.022),(.063,.03,.025)]
 tube([(sign*.086,y,z) for y,z,r in tarsus],[r for y,z,r in tarsus],
      [shade(shank,k) for k in [.58,.77,1,.88,.72,.82]],[ankle]*5+[foot])
 if rank:
  for j in range(8):
   t=(j+.5)/8
   y=.177-.097*t;z=.186-.138*t
   tube([(sign*.086,y+.003,z+.004),(sign*.086,y,z),(sign*.086,y-.004,z-.005)],
        [.018,.021,.018],[shade(shank,.74),shade(shank,1.16),shade(shank,.66)],ankle,7)
 # Model lengths around the pad directly. Do not resize a digit according
 # to which joint happens to have the largest weight at a given ring.
 gain=profile.get("talon",1)-1
 for i in [-1,0,1,2]:
  rear=i==2
  inner=i==-1
  power=profile["hook"]*(1.17 if rear else 1.09 if inner else .82)
  length={-1:.133,0:.168,1:.145,2:-.085}[i]*(1+.65*gain)
  # The medial toe must clear the other foot even in a large eagle.
  spread={-1:-.057,0:.003,1:.065,2:-.031}[i]*(1+(.12 if inner else .88)*gain)
  pts=[];weights=[];radii=[];tones=[]
  rings=count(5,8,16)
  for j in range(rings+1):
   t=j/rings
   pad=sin(pi*t*(2 if rear else 3))**2
   scute=cos(pi*j) if rank==2 else 0
   radius=(.016-.007*t+.0027*pad+.0007*scute)*(1+.27*gain)
   pts.append((sign*(.086+spread*t),.063-length*t,.026-.010*t+.002*pad))
   radii.append(radius)
   tones.append(shade(shank,.66+.17*pad+.13*scute))
   weights.append(foot if rear else skin(t,[(.55,foot),(.88,toes)]))
  tube(pts,radii,tones,weights,count(5,7,9))
  # Thicker inner and opposing claws with a hooked, ground-level point.
  x,y,z=pts[-1];d=1 if rear else -1
  curve=[(0,0),(.012,.009),(.026,.013),(.039,.008),(.046,-.003),(.044,-.012)]
  hook=[(x,y+d*u*power,z+v*power*.7) for u,v in curve]
  hook.append((x,y+d*.038*power,0))
  # End the arc above its tip even for the strongest hallux.
  hook[-2]=(x,hook[-2][1],.005)
  tube(hook,[r*power**.62 for r in [.010,.012,.010,.008,.005,.003,.0006]],
       [shade((.038,.027,.021),k) for k in [1,.88,.72,.58,.39,.28,.25]],weights[-1],count(5,7,10))
# Each primary stores its shaft position and cross section for folding.
# Folding the entire fan as a single wing chord crushed the outer primaries.
remiges={}
coverts={}
def plume(p,q,width,color,bone,bow=0,rev=False,layer=0,slot=0,spread=0,ray=None):
 start=len(V);rows=count(4,7,10);cols=count(3,5,7)
 value=random.uniform(.83,1.12)
 # Feather groups follow the elbow and wrist, with individual wear at the
 # distal margin. These perturbations leave shafts and hand slots intact.
 phase=slot*2.39996+layer*1.671
 if layer:
  value=.94+.069*sin(phase)+.092*cos(slot*.63+layer)
 dx=q[0]-p[0];dy=q[1]-p[1];length=math.hypot(dx,dy)
 for j in range(rows):
  t=j/(rows-1)
  center=mix(p,q,t)
  for k in range(cols):
   u=2*k/(cols-1)-1
   side=u if ray is None else u*ray[0]
   r=width*(.24+.84*sin(pi*t**1.52)**.49)*(1-.21*side)
   # Narrow the outer vanes of the primary tips. The inner vane remains broad.
   r*=1-spread*max(0,(t-.56)/.44)*.72
   if ray is not None:
    # Broad inner vane, slotted distal vane, gently upturned shaft.
    r=width*(.40+.60*sin(pi*t)**.45)*(1-.21*side)
    r*=1-spread*.52*min(1,max(0,(t-.43)/.31))
    r*=1-.80*max(0,(t-.87)/.13)
    remiges[len(V)]=(ray[1],t,side,r)
   if layer:
    # Shorter inner web, cupped edge, offset tip. Mirror the stagger.
    side=u*(1 if p[0]>0 else -1)
    r*=1+.135*side+.062*sin(phase+side*1.4)
    r*=1-.26*max(0,(t-.85)/.15)
    center=mix(p,q,t-(.055*side*side+.031*side*sin(phase))*t**3)
   f=r*u+bow*sin(t*pi)
   pt=(center[0]+f*dy/length,center[1]-f*dx/length,center[2]+.14*r*(1-u*u)+.018*sin(t*pi))
   edge=math.exp(-((t-.91)/.067)**2)
   bars=profile['barring']*max(0,cos(21*t+1.6*abs(u)+.36*sin(slot)))**3
   pigment=mix(color,profile['breast'],profile['fringe']*edge*(.54 if layer else .17))
   light=value*(1.16 if u==0 else 1-.24*u*u)*(1-.32*bars)
   c=shade(pigment,light*(1+.18*edge-.2*t**15))
   if layer:
    coverts[len(V)]=(layer,t)
    loft=.013*(1-u*u)*sin(t*pi)+.009*t*t*(.5+.5*sin(phase))
    pt=(pt[0],pt[1],pt[2]+loft)
    # Sample the curved pale tip also at the LOD row endpoints.
    # A narrow band centred at .912 was missed by all mid-level rows.
    fringe=math.exp(-((t-.965+.045*side**2)/.092)**2)
    # Weathered margins remain pigment, independent of breast colour.
    # Streaked inner coverts turn paler at their tips, dark at the shaft.
    wear=profile["fringe"]*(.72+.24*sin(phase))
    margin=abs(side)**3*math.sin(t*pi)**.6
    rachis=math.exp(-side*side*22)*profile['contour']['shaft']
    c=shade(c,(1.06+.078*side+.073*sin(phase+6*t))*
      (1+wear*(1.28*fringe+1.12*margin)-.36*rachis*(1-t)))
    # Warm worn edges on the brown birds and slate-grey ones on the
    # sea eagle. Work in linear colour: pigment, never emissive light.
    pale=(.38,.39,.41) if asset=='sea-eagle' else (.51,.309,.149)
    # The outermost row is almost entirely covered in the folded
    # silhouette. Carry the vane gradient onto the exposed second row.
    distal=math.exp(-((t-.84+.09*side**2)/.16)**2)
    edgeWear=wear*(.55+.17*sin(phase+1.7))*(.75*fringe+.55*distal)
    vane=wear*.46*abs(side)**2*math.sin(pi*t)**.72
    c=mix(c,pale,(edgeWear+vane)*(.89+.11*side))
    valueShift=.24*sin(phase*2)+.12*cos(phase+.8)
    c=shade(c,1+valueShift+.22*side-.16*(1-t))
   vertex(pt,c,bone(pt,t) if callable(bone) else bone,.75+.248*u,.002+.996*t)
 grid(start,cols,rows,rev)
def wing(x,s):
 return skin(x,[(v,'wing_'+name+s) for v,name in [(.32,'1'),(.5,'2'),(.77,'3'),(1.13,'4'),(1.38,'5'),(1.65,'tip')]])
for sign,s in [(1,'_L'),(-1,'_R')]:
 # Leading edge and layered mantle. Bridge humerus, carpus and primaries.
 def surface(u,t):
  x=.105+1.521*u
  lead=-.35+.052*sin(6*u)+.655*u**3
  chord=(.696-.13*u)*min(1,.02+3.1*(1-u))*profile['chord']
  return (sign*x,lead+chord*t,.65-.043*u+.054*sin(pi*u)-.082*t*t-.097*max(0,1-u*6))
 start=len(V);n=count(11,25,53);m=count(3,6,12)
 for j in range(m+1):
  for k in range(n+1):
   u=.774*k/n;t=j/m;pt=surface(u,t*(.88-.24*max(0,(u-.62)/.38)))
   vertex(pt,mix(profile['back'],profile['flight'],t*t),wing(abs(pt[0]),s),.502+u*.496,.002+.996*t)
 grid(start,n+1,m+1,sign<0)
 for layer in range(count(1,2,4)):
  n=count(9,14,16)+layer*3
  for i in range(n):
   u=(.805 if layer else .63)*(i+.5+.155*sin(3.81*i+layer))/n
   p=surface(u,.10 if layer else .28)
   extent=(1.08,.765,.525,.315)[layer]+.045*sin(14*u+layer)+.034*cos(7.7*i)
   if layer:
    # Greater coverts flow aft over the elbow. Lesser coverts turn
    # towards the leading edge, without parallel bands across the wing.
    extent+=.078*sin(6.9*u+layer*.89)+.028*cos(3.42*i+layer)+.019*sin(19*u+layer)
   q=surface(u,extent)
   reach=max(0,(u-.63)*2.7)
   # Separate the last rays, keeping their tips inside the span envelope.
   tip=profile['fingers']*reach+.026*sin(pi*reach)
   if not layer:
    q=(q[0],q[1]+reach*(.22-.33*reach),q[2]+.07*reach**2)
   else:
    tip=tip*.26+.032*sin(u*6.1+layer*.9)+.011*cos(i*2.4+layer)
   q=(q[0]+sign*(tip-.064*(1-reach)),q[1]+.054*(1-reach),q[2]+.012*layer)
   p=(p[0],p[1],p[2]+.008*layer)
   def wt(pt,t):
    w=wing(abs(pt[0]),s)
    if t<.25 or layer or u>.86:return w
    f=min(1,(t-.25)*1.62)
    g=skin(u,[(v,'wing_feather_'+str(idx)+'_1'+s) for idx,v in enumerate([.13,.36,.59,.8],1)])
    if type(g)==str:g={g:1}
    if type(w)==str:w={w:1}
    return {**{k:v*(1-f) for k,v in w.items()},**{k:v*f for k,v in g.items()}}
   plume(p,q,(1.49-.51*reach)/n,profile['back'] if layer else profile['flight'],wt,sign*(.018+.012*sin(i*1.9)),layer=layer,slot=i,spread=0 if layer else min(1,reach*2.4))
 # Ten primaries grow from the hand. At distance retain the same fan
 # silhouette instead of changing feather count between levels.
 for i,(tipX,tipY) in enumerate(profile["primaries"]):
  j=i/9
  p=surface(.565+.208*j,.28-.21*j)
  q=(sign*tipX,tipY,.555+.051*j+.036*sin(pi*j))
  def hand(pt,t):
   return wing(abs(pt[0]),s)
  plume(p,q,.071*profile["chord"]**.46,profile["flight"],hand,
        sign*(.019+.026*j),slot=i,spread=min(1,.28*i),ray=(sign,j))
for k in range(12):
 f=(k-5.5)/5.5
 plume((f*.061,.187,.549),(f*.212,.859+profile['fork']*(abs(f)-1),.568-.03*abs(f)),.045,profile['tail'],lambda pt,t:skin(t,[(0,'hips'),(.28,'tail_1'),(.64,'tail_2'),(1,'tail_3')]),.009*f)
# Scale head and feet about their own joints rather than globally growing the bird.
for i,(x,y,z) in enumerate(V):
 weights=W[i]
 if next(iter(weights)).startswith("wing_"):continue
 if y<-.52:
  f=1+(profile.get('skull',1)-1)*min(1,(-.52-y)/.18)
  V[i]=(x*f,y,.56+(z-.56)*f)
 elif any(k.startswith(('Foot','Toes')) for k in weights):
  continue
 elif z<.24 and any(k.startswith(('AnkleLeg','LowerLeg')) for k in weights):
  f=profile.get("talon",1)
  mid=.086*(1 if x>0 else -1)
  V[i]=(mid+(x-mid)*(1+.27*(f-1)),y,z)
 elif y<.28:
  V[i]=(x*profile.get('build',1),y,z)
mesh=b.data.meshes.new(asset);mesh.from_pydata(V,[],F);mesh.update()
obj=b.data.objects.new(asset,mesh);b.context.collection.objects.link(obj)
attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C):attr.data[i].color=c
import sys
sys.path.insert(0,os.path.abspath('tools'))
from cavity import bake
bake(mesh,attr,0.060, 0.85)
# Avoid baking permanent dark cracks under feathers that move with the neck.
for i in range(skinEnd+len(plumeNormals)):
 factor=.46 if i<skinEnd else .34
 attr.data[i].color=mix(attr.data[i].color,C[i],factor)
# Closed wings expose parts of the coverts that were shadowed in
# the spread bind pose. Preserve occlusion primarily at their roots.
for i,(layer,t) in coverts.items():
 attr.data[i].color=mix(attr.data[i].color,C[i],.17+.44*t)
uv=mesh.uv_layers.new(name='Vane')
for loop in mesh.loops:uv.data[loop.index].uv=UV[loop.vertex_index]
for poly in mesh.polygons:poly.use_smooth=True
if plumeNormals:
 normals=[v.normal.copy() for v in mesh.vertices]
 for i,(normal,weight) in enumerate(plumeNormals,skinEnd):
  normals[i]=normals[i].lerp(normal,weight).normalized()
 mesh.normals_split_custom_set_from_vertices(normals)
mat=b.data.materials.new('Plumage');mat.use_nodes=True;mat.use_backface_culling=False
nt=mat.node_tree;sh=nt.nodes.get('Principled BSDF');sh.inputs['Roughness'].default_value=.65
color=nt.nodes.new('ShaderNodeVertexColor');color.layer_name='Color'
nt.links.new(color.outputs[0],sh.inputs[0]);mesh.materials.append(mat)
for bone in rig.data.bones:obj.vertex_groups.new(name=bone.name)
for i,w in enumerate(W):
 assert abs(sum(w.values())-1)<.001 and len(w)<=4
 for name,k in w.items():
  if k:obj.vertex_groups[name].add([i],k,'REPLACE')
obj.parent=rig;obj.modifiers.new('BirdSkin','ARMATURE').object=rig
scene=b.context.scene
rig.scale=(profile['span']/3.5,)*3
rig.rotation_euler.z=pi/2
print('mesh',asset,len(V),len(F)*2)
# Compute one corrective shape in bind space, relative to each vertex's
# blended inverse skin transform. The folded primaries nest against the flanks.
rig.animation_data.action=b.data.actions['idle_Armature']
scene.frame_set(0)
obj.shape_key_add(name="Basis")
fold=obj.shape_key_add(name="Mantle")
from mathutils import Matrix
transforms={j.name:j.matrix @ j.bone.matrix_local.inverted() for j in rig.pose.bones}
for i,(x,y,z) in enumerate(V):
 if not next(iter(W[i])).startswith('wing_'):continue
 sign=1 if x>0 else -1
 u=min(1.05,max(0,(abs(x)-.105)/1.521))
 lead=-.35+.052*sin(6*u)+.655*u**3
 t=max(-.1,min(1.2,(y-lead)/max(.22,(.696-.13*u)*min(1,.02+3.1*(1-u))*profile['chord'])))
 # Curve across the back into a tapered bundle with the long tips aft.
 # Fold the leading edge over the shoulder and sweep the vane tips
 # down and aft. Outer primaries stack more horizontally than coverts.
 r=(.104+.154*sin(pi*(.31+.69*u))-.052*u)*profile.get('build',1)
 phi=.91-1.58*t
 offset=(z-(.65-.043*u+.054*sin(pi*u)-.082*t*t-.097*max(0,1-u*6)))
 aft=-.382+1.15*u+t*(.445-.33*u)
 # Wrap the inner wing over the shoulder rather than shearing its
 # chord into a flat diagonal. Fade out before the carpal joint.
 shoulder=max(0,1-u/.48)**2
 arc=sin(pi*max(0,min(1,t)))
 aft+=shoulder*(.028-.140*arc)
 r+=shoulder*(.006+.012*arc)
 taper=max(.03,1-u**1.5)
 q=Vector((sign*(r*cos(phi)+offset*.66),aft,
           .493+.236*sin(phi)*taper-.059*u+.028*sin(5*u)))
 if i in remiges:
  # Stack tips aft in chord order. Keep the leading side above the tail
  # and the outer vanes tucked inside the resting contour.
  j,f,v,rad=remiges[i]
  heel=(.204-.025*j,.278+.213*j,.478+.11*j)
  tip=(.099-.031*j,.63+.205*math.sin(j*2.25),.394+.081*j)
  a,d,h=mix(heel,tip,f)
  q=Vector((sign*(a+.017*sin(f*pi)+.16*rad*v),d,h-.72*rad*v+.012*(1-v*v)))
 mat=Matrix(((0,)*4,)*4)
 for key,w in W[i].items():mat+=transforms[key]*w
 fold.data[i].co=mat.inverted_safe() @ q

if os.getenv('CHECK'):
 scene.render.engine='BLENDER_WORKBENCH'
 scene.render.resolution_x=720;scene.render.resolution_y=520;scene.render.resolution_percentage=100
 scene.display.shading.color_type='VERTEX'
 scene.display.shading.light='STUDIO'
 scene.display.shading.show_cavity=True
 scene.world=b.data.worlds.new('Dusk');scene.world.color=(.17,.24,.22)
 b.ops.object.camera_add();cam=b.context.object;scene.camera=cam;cam.data.type='ORTHO'
 for clip,t in [('idle',4),('glide',3),('flap',5)]:
  rig.animation_data.action=b.data.actions[clip+'_Armature'];scene.frame_set(t)
  fold.value=float(clip=='idle')
  target=Vector((.02,0,(.48 if clip=='idle' else 1.6)*rig.scale.x))
  cam.location=target+Vector((1.9,-4,1.03) if clip=='idle' else (2.2,-2.35,4.2))
  cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
  cam.data.ortho_scale=profile['span']*(.66 if clip=='idle' else 1.2)
  scene.render.filepath='/tmp/'+asset+clip+'.png'
  b.ops.render.render(write_still=True)
else:
 if rank:
  def tex(suffix):
   img=b.data.images.load(str(Path('generated/vane-'+('mid-' if rank==1 else '')+suffix+'.png').resolve()))
   img.colorspace_settings.name='Non-Color'
   node=nt.nodes.new('ShaderNodeTexImage');node.image=img
   return node.outputs[0]
  pigment=tex('color')
  pigment.node.image.colorspace_settings.name='sRGB'
  nt.links.new(pigment,sh.inputs[0])
  normal=nt.nodes.new('ShaderNodeNormalMap')
  nt.links.new(tex('normal'),normal.inputs['Color'])
  nt.links.new(normal.outputs[0],sh.inputs['Normal'])
  split=nt.nodes.new('ShaderNodeSeparateColor')
  nt.links.new(tex('orm'),split.inputs[0])
  nt.links.new(split.outputs[1],sh.inputs['Roughness'])
  nt.links.new(split.outputs[2],sh.inputs['Metallic'])
 # Concatenate at native source frame rate, leaving one interpolation guard.
 reel=b.data.actions.new('Flight')
 offset=0
 for name,last in [('idle',28),('walk',10),('take-off',32),('flap',13),('glide',13),('land',40)]:
  act=b.data.actions[name+'_Armature']
  for c in act.fcurves:
   if c.data_path.endswith('scale') or c.data_path.endswith('location') and 'hips' not in c.data_path:continue
   dest=reel.fcurves.find(c.data_path,index=c.array_index)
   if not dest:dest=reel.fcurves.new(c.data_path,index=c.array_index)
   for k in range(last+1):
    key=dest.keyframe_points.insert(offset+k,c.evaluate(k),options={'FAST'})
    key.interpolation='LINEAR'
   dest.update()
  rig.animation_data.action=act
  for k in range(last+1):
   scene.frame_set(k)
   wings=rig.pose.bones
   span=(wings['wing_tip_L'].head-wings['wing_tip_R'].head).length
   fold.value=1 if name in ['idle','walk'] else max(0,min(1,(1.32-span)/1.04)) if name in ['land','take-off'] else 0
   fold.keyframe_insert(data_path='value',frame=k+offset)
  offset+=last+2
 # Peck with the neck and upper spine, leaving both feet on the ground.
 from mathutils import Quaternion
 idle=b.data.actions['idle_Armature']
 rig.animation_data.action=idle
 scene.frame_set(3)
 axes={}
 for name,angle in [('spine_0',.51),('spine_2',.48),('head',.37)]:
  joint=rig.pose.bones[name]
  axes[joint.path_from_id('rotation_quaternion')]=(joint.matrix.to_quaternion().inverted()@Vector((1,0,0)),joint.rotation_quaternion.copy(),angle)
 for k in range(25):
  for c in reel.fcurves:
   src=idle.fcurves.find(c.data_path,index=c.array_index)
   value=src.evaluate(3)
   if c.data_path in axes:
    axis,rest,angle=axes[c.data_path]
    value=(rest@Quaternion(axis,angle*sin(pi*k/24)**2))[c.array_index]
   c.keyframe_points.insert(offset+k,value,options={'FAST'}).interpolation='LINEAR'
  fold.value=1;fold.keyframe_insert(data_path='value',frame=k+offset)
 offset+=26
 from perch import plant
 plant(scene,rig,reel,profile)
 rig.animation_data.action=reel
 for old in list(b.data.actions):
  if old!=reel and old!=obj.data.shape_keys.animation_data.action:b.data.actions.remove(old)
 rig.rotation_mode='XYZ';rig.rotation_euler=(0,0,pi/2)
 scene.frame_start=0;scene.frame_end=offset-2;scene.frame_set(0)
 f=Path(os.getenv('ASSET_OUT','generated'))/(asset+('' if rank==2 else '-'+lod)+'.glb')
 b.ops.export_scene.gltf(filepath=str(f.resolve()),export_format='GLB',export_yup=True,export_animation_mode='SCENE',export_frame_range=True,export_morph_normal=False,export_vertex_color='ACTIVE')
