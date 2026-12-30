"""Blender 4.3.2, one unit = one metre, nose towards +X."""
import bpy as b, math as m, random, os
import sys
sys.path.insert(0,os.path.abspath('tools'))
from girdle import openings, graft, verify
from mathutils import Vector
from math import sin,cos,pi
far=os.getenv("RIVER_LOD")=="far"
mid=os.getenv("RIVER_LOD")=="mid"
asset=os.getenv("SPECIES","river")
variant=None
croc=None
if asset not in ("river","sail"):
 from crocodilians import profiles
 croc=next((p for _,k,_,p in profiles() if k==asset),None)
if asset not in ("river","sail") and not croc:
 from permian import stock,skull
 variant=next(p for _,k,_,p in stock() if k==asset)
direct=bool(variant and variant.get("directHead"))
sail=asset!="river" and croc is None
random.seed(17)
b.ops.wm.read_factory_settings(use_empty=True)
V,F,C,W=[],[],[],[]
# Unrolled skin coordinates, plus the parts which use the smooth keratin swatch.
axial={}
smoothParts=set()
def hideUV(x,a):
 # Split only along the ventral midline. Keep the same angular origin
 # on both sides of the hinge. Reduce repeats towards the tapered tail.
 phase=((a+pi/2)%(2*pi))/(2*pi)
 turns=1+2*smooth((x+2.18)/1.6)+smooth((x+1.02)/.74)-2*smooth((x-.26)/.68)
 return x*1.92,phase,turns

olive=(.118,.121,.051)
if croc:olive=croc["hide"]
if sail:olive=(.222,.12,.051)
if variant:olive=variant["hide"]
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
if croc:
 # Arch, palate, skin, nares and dentition all sample the same rostral sections.
 widths=dict(zip((1.14,1.42,1.55,1.61),croc["muzzle"]))
 profile=[(x,z,widths.get(x,r),h) for x,z,r,h in profile]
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
 shadeMask=.69*smooth((bar-.36)*2.1)*smooth((up+.49)*2.6)
 # Ochre flanks break into a lighter ventral fold, with small rust flecks.
 fleck=sin(66*x+8*sin(4*a))+cos(19*a+32*x)
 umber=mix(umber,(.47,.197,.055),.54*bell(up,.18,.44)*smooth((fleck+.86)/2))
 c=mix(umber,(.036,.016,.007),shadeMask)
 c=mix(c,(.51,.363,.184),.84*throat)
 if x>.73:
  stripe=smooth((x-.73)*6)*smooth((1.53-x)*5)
  c=mix(c,(.037,.018,.012),stripe*.76*smooth(1-abs(up-.33-.10*sin(10*x))/.27))
  c=mix(c,(.49,.284,.113),stripe*.34*smooth(1-abs(up-.65)/.21))
 if variant:
  flank=.5+.5*cos(x*variant["frequency"]+1.86*sin(4*up+x*6)+.42*sin(x*48+15*up))
  c=mix(olive,variant["stripe"],smooth((flank-.23)*1.7)*smooth((up+.53)*2))
  c=mix(c,(.47,.372,.22),.74*throat)
  c=mix(c,variant["edge"],.44*bell(up,.15+.18*sin(13*x),.11)*smooth((fleck+.47)*.74))
  c=mix(c,variant["stripe"],.81*bell(up,.37,.17)*smooth((x-.76)*4))
 return c
def weight(x):
 if variant and not direct and x>=.43:
  a=smooth((x-.43)/.25)
  h=smooth((x-.68)/.26)
  return {'body':1-a,'cervical':a*(1-h),'head':h}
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
def bell(v,center,width):
 return m.exp(-((v-center)/width)**2)

def skin(x,a,lift=0):
 # Cross-section fields stay in the same coordinates as the jaw, teeth,
 # sail root and scute bases. Fade away before the hinged lip seam.
 z,r,h=section(x)
 side,up=cos(a),sin(a)
 influence=smooth((hinge-x)/.29)
 if sail:
  if variant:
   r*=1+(variant["barrel"]-1)*bell(x,-.04,.456)+(variant["tail"]-1)*smooth((-x-.69)*3)
   if variant["grazer"]:r*=1+.11*bell(x,-.38,.18)
  rib=bell(x,-.025,.41)
  shoulder=bell(x,.428,.145)
  hip=bell(x,-.575,.176)
  # Tucked lumbar flank, broad lower ribs, paired scapular ridges.
  r*=1+influence*(.13*rib*(1-up)-.17*bell(x,-.407,.135)+.26*shoulder+.19*hip)
  r+=influence*(.021*shoulder+.018*hip)*bell(up,.33,.29)
  z+=influence*(.036*shoulder+.021*hip+.03*bell(x,.65,.15))
  h+=influence*(.031*shoulder+.025*hip)*max(0,up)
  r*=1-.24*smooth((-x-.66)/.67)
  z+=.085*bell(x,-1.17,.46)
 else:
  trunk=smooth((x+1.16)/.65)*influence
  # A wide, low trunk with a flat belly and squared dorsal table.
  z-=.037*trunk
  r*=1+trunk*(.18+.14*up*up)
  h*=1-trunk*(.135-.20*side*side)
  z+=.016*trunk*bell(up,.63,.18)
  if croc:r*=1+(croc["chest"]-1)*bell(x,-.19,.56)
  blade=bell(x,-1.53,.55)
  r*=1-.24*blade
  h*=1+.20*blade*max(0,up)
  z+=.02*blade
 # Blend the brow and the shallow cheek into the skull itself. The
 # upper arch stays clear of the mandibular hinge and palatal seam.
 crest=smooth((up-.04)/.42)
 if sail:
  brow=bell(x,1.055,.122)
  r+=.026*brow*crest*bell(up,.48,.32)
  z+=.017*brow*crest*bell(up,.73,.28)
 else:
  brow=bell(x,.977,.145)
  r+=.041*brow*crest*bell(up,.57,.36)
  z+=.079*brow*crest*bell(up,.76,.38)
 return (x,side*(r+lift),z+up*(h+lift))

def crocodile(x,a):
 up=sin(a)
 if croc:
  stripe=cos(croc["bars"]*x+1.3*sin(4*a+x*3)+.32*sin(27*x-6*a))
  c=shade(olive,1+.17*cos(47*x+21*up))
  c=mix(c,(.019,.026,.021),.72*smooth((stripe-.24)*1.5)*smooth((.86-x)*4))
  return mix(c,croc["belly"],smooth((-.23-up+.06*cos(x*19))/.47))
 # Discontinuous flank rosettes and a pale ventral margin, carried
 # into the neck without wrapping the eye or the nostril.
 mark=sin(12*x+1.9*sin(a*3)+.6*sin(39*x+5*a))+.48*cos(29*x-13*up)
 base=mix(olive,(.37,.292,.14),.76*smooth((.68-up)*1.45))
 base=mix(base,(.072,.081,.049),.8*smooth((up-.24)*1.9))
 base=mix(base,(.018,.022,.012),.92*smooth((mark-.12)*1.48))
 return mix(base,(.49,.404,.24),smooth((-.28-up+.081*sin(16*x))/.39))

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
  c=pigment(x,a) if sail else crocodile(x,a)
  shift=m.asin((lip(x)-section(x)[0])/section(x)[2])*max(0,min(1,(x-hinge+.16)/.16))
  displacement=random.uniform(-.003,.003) if x<hinge else 0
  tint=random.uniform(.68,1.13)
  axial[len(V)]=hideUV(x,a)
  point(skin(x,a+shift*cos(a),displacement),shade(c,tint),weight(x))
join(0,sides,len(stations))
sockets=openings(stations,sides,sail,F)
seams=set()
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
   c=shade(olive,.78+.21*sin(13*x)) if not lower else (.322,.264,.146)
   stipple=sin(63*x+8*a)+.59*cos(133*x-7*a)
   if not sail:
    c=mix(c,(.036,.032,.013),.94*smooth((stipple-.3)*1.55)*bell(sin(a),-.06,.39))
    if not lower:c=mix(c,(.23,.213,.116),.52*bell(sin(a),.35,.24))
   if croc:c=mix(c,crocodile(x,a),.78)
   if sail:c=pigment(x,a)
   # Undulating labial border and lighter submandibular scales.
   edge=bell(sin(a),0,.16)
   c=mix(c,(.042,.018,.009),.58*edge)
   if lower:
    c=mix(c,(.54,.395,.209),.58*bell(sin(a),-.46,.32))
   axial[len(V)]=hideUV(x,a)
   point(skin(x,a+shift*cos(a)),shade(c,random.uniform(.8,1.1)),w)
  smoothParts.update(range(len(V),len(V)+3))
  for t in [-.8,0,.8]:
   point((x,t*r*cos(shift)*(-1 if lower else 1),lip(x)+(-1 if lower else 1)*.011*(1-abs(t))),(.195,.061,.048),w)
 join(start,n+4,len(snout))
 F.append(tuple(range(len(V)-n-4,len(V))))
# Each tooth tapers to a fine tip. The lower row travels with the jaw.
def tooth(x,s,lower,length):
 z,r,h=section(x)
 y=s*r*m.sqrt(1-((lip(x)-z)/h)**2)
 if croc and lower:y-=s*croc["inset"]
 start=len(V);n=4 if mid else 7
 for t in [0,.46,1]:
  for k in range(n):
   a=k*2*pi/n;radius=((.016 if length>.06 else .009) if sail else .007)*(1.01-t)
   point((x+radius*cos(a)-t*t*.005,y+radius*sin(a)+s*.002,lip(x)+(1 if lower else -1)*length*t),shade(bone,.65+.31*t),jawWeight(x) if lower else {'head':1})
 smoothParts.update(range(start,len(V)))
 join(start,n,3)
# Transverse rows narrow to paired keels, then one caudal ridge.
# The radial tangent points towards -Y on top: walk the relief perimeter
# clockwise in (axial, angular) coordinates for outward normals.
def armor():
 rng=random.Random(8241)
 for j in range(40):
  u=j/39
  anchor=-2.24+3.066*(u*.74+.26*u*u)
  interval=3.066*(.74+.52*u)/39
  tail=smooth((-anchor-.69)/.7)
  neck=smooth((anchor-.4)/.36)
  rows=0 if anchor<-1.51 else 1 if anchor< -1.21 else 2 if anchor<-.89 else 3 if neck>.34 else 4
  if anchor<-.99 and anchor>=-1.51 and rows==1: slots=[-1,1]
  else:slots=range(-rows,rows+1)
  for k in slots:
   rank=abs(k)
   key=rank==(1 if anchor<-.89 else 2) or rows==0
   if far and not key:continue
   if mid and rank>3:continue
   if rank>2 and neck>.25 and (j+k)%3==0:continue
   x=anchor+interval*(.14*sin(1.32*k+.29*j)+.065*cos(3*k+2.61*j))
   spread=.226+.092*tail+.05*neck
   a=pi/2+k*spread+(.021*sin(j*.83+rank) if rank else 0)
   span=interval*rng.uniform(.48,.57)
   width=spread*rng.uniform(.48,.62) if rows else .62
   peak=(.048+.063*bell(x,-1.48,.54)) if key else .014+.011*bell(x,-.23,.72)
   if croc:peak*=croc["keel"]
   peak*=rng.uniform(.84,1.12)*(1-.56*smooth((-x-1.94)/.33))
   col=mix(crocodile(x,a),olive,.38)
   col=shade(col,(.84+.21*sin(8*x+.8*rank))*rng.uniform(.89,1.17))
   start=len(V)
   count=4 if mid or far else 7
   for scale,height,back,light in [(1,-.009,0,.46),(.96,.008,.04,.83),(.65,peak,.42 if key else .17,1.29)]:
    for j0 in range(count):
     q=-2*pi*(j0+.5)/count
     dx=cos(q)
     da=sin(q)
     xx=x+span*(scale*dx-back)
     angle=a+width*(scale*da*(1+.24*dx) if height<peak else .17*da)
     lift=height*(1-.32*max(0,dx)) if height>0 else height
     point(skin(xx,angle,lift),shade(col,light*(.89+.12*dx)),weight(xx))
   join(start,count,3)
   F.append(tuple(range(start+2*count,start+3*count)))
   # Catch winding regressions before the exported surfaces reach Babylon.
   a0,b0,c0=[Vector(V[i]) for i in F[-1][:3]]
   assert (b0-a0).cross(c0-a0).dot(Vector((0,cos(a),sin(a))))>0
if not sail:armor()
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
   if variant:crest=variant["ridge"]*sin(t*pi)**variant["power"]*(1+variant["lean"]*(t-.5))
   spans=10 if far else 13 if mid else 22
   for i in range(spans+1):
    v=i/spans
    rib=cos(2*pi*t*(variant["ribs"] if variant else 17))
    px=x+(t-.46)*v*.24
    # Progressive taper across stretched membrane and thicker neural spines.
    raised=(.5+.5*rib)**3
    py=side*(.013+.038*(1-v)**2+.014*raised*(1-.5*v))
    py+=.008*v*sin(13*t+v)
    pz=z+h*.75+v*(crest+h*.25)+v*(.014*rib+.007*sin(38*t))
    # Speculative camouflage with a continuous darker margin. Bands
    # follow the ribs, broken by narrow pale streaks along the crest.
    wavy=v+.046*sin(21*t+3*v)+.024*cos(57*t-5*v)+.012*sin(113*t+7*v)
    umber=(.092,.039,.018)
    c=mix(pigment(x,.85),(.31,.079,.024),smooth((wavy-.12)/.5))
    stripe=sin(49*t+2.8*v+.58*sin(31*t+8*v))
    c=mix(c,umber,.79*smooth((stripe+.56)*1.7)*smooth(v*4))
    c=mix(c,(.67,.323,.079),.84*smooth(1-abs(wavy-.695-.084*stripe)/.135))
    c=mix(c,(.042,.022,.012),smooth((wavy-.77)/.145))
    c=mix(c,(.185,.112,.048),.74*smooth((v-.935)/.065))
    c=mix(c,(.54,.207,.053),.26*raised*smooth((v-.09)*6))
    pigmentBreak=sin(94*t-10*v)*cos(21*v+48*t)
    c=mix(c,(.038,.018,.009),.62*smooth((pigmentBreak-.46)*3)*bell(v,.49,.34))
    if variant:
     px+=v*variant["lean"]*(.5-t)*.46
     py*=1+.8*(1-variant["ridge"])*(1-v)
     wave=wavy+.065*cos(t*variant["frequency"]+v*6)
     c=mix(olive,variant["edge"],smooth((wave-.1)*1.72))
     c=mix(c,variant["stripe"],smooth((wave-.61+.12*stripe)*5))
     c=mix(c,variant["edge"],.45*raised+.24*smooth((wave-.89)*10))
    point((px,py,pz),shade(c,(.93+.26*rib)*random.uniform(.89,1.11)),weight(x))
  for j in range(count-1):
   for i in range(spans):
    a=start+j*(spans+1)+i
    f=(a,a+1,a+spans+2,a+spans+1)
    F.append(f if side>0 else tuple(reversed(f)))
 # Join the free margin so the crest is visible edge-on.
 stride=spans+1
 back=start-stride*count
 for j in range(count-1):
  a=back+j*stride+spans
  d=start+j*stride+spans
  F.append((a,a+stride,d+stride,d))
 if variant and variant["grazer"] and not direct:
  # Transverse processes on Edaphosaurus spines. Vary the lengths by row
  # and taper at both sides of the membrane.
  for j in range(2,variant["ribs"]-1):
   t=j/variant["ribs"]
   u=-.96+t*1.65
   z,r,h=section(u)
   crest=variant["ridge"]*sin(t*pi)**variant["power"]*(1+variant["lean"]*(t-.5))
   for k in range(3):
    v=.34+.203*k+.026*sin(j*2)
    cx=u+(t-.46)*v*.24+v*variant["lean"]*(.5-t)*.46
    cz=z+h*.75+v*(crest+h*.25)+v*.014
    start=len(V)
    n=5 if far else 7 if mid else 10
    for row in range(7):
     side=(row-3)/3
     length=.103+.025*cos(j*5+k)-.008*k
     thick=.004+.014*(1-abs(side)**2)
     for i in range(n):
      a=i*2*pi/n
      point((cx+thick*cos(a),side*length,cz+.016*side*side+thick*sin(a)),shade(variant["edge"],.49+.31*abs(side)+.16*sin(a)),weight(u))
    join(start,n,7)
    F.extend([tuple(range(start,start+n)),tuple(reversed(range(start+6*n,start+7*n)))])
head={'head':1}
def orbit(s):
 # Recessed almond opening, scaled orbital rim, iris and pupil together
 # in the same draw. Ring depth is relative to the side of the skull.
 cx,cy,cz=(1.069,.211,.602) if sail else (1.003,.208,.469)
 n=8 if far else 16 if mid else 32
 start=len(V)
 for i in range(n):
  a=2*pi*i/n
  up=sin(a)
  lateral=cos(a)
  lid=up*(1-.36*abs(lateral))
  lift=.003*lateral
  shadow=.78-.39*up
  amber=(.58,.248,.045) if sail else (.68,.405,.075)
  fleck=.88+.16*cos(13*a)+.09*sin(7*a)
  iris=shade(amber,fleck*shadow)
  small=.010 if sail else .004
  irisHeight=.011 if sail else .015
  # pupil out to overlapping eyelids
  for radius,height,depth,color in [
    (0,0,.009,dark),
    (small,irisHeight,.008,(.004,.003,.002)),
    (small+.002,irisHeight+.001,.007,shade(iris,1.4)),
    (.020,.017,.005,iris),
    (.023,.018,.004,dark),
    (.036,.020,.001,(.015,.009,.005)),
    (.039,.023,.006,shade(olive,.56)),
    (.046,.030,.006,shade(olive,1.25-.36*up)),
    (.055,.036,-.006,shade(olive,.67)),
    (.070,.052,-.023,shade(olive,1.18)),
    (.087,.055,-.061,shade(olive,.76))]:
   if radius<=.036:smoothParts.add(len(V))
   point((cx+radius*lateral,s*(cy+depth),cz+height*lid+lift*radius/.04),color,head)
 for i in range(n):
  for j in range(10):
   a=start+i*11+j
   d=start+((i+1)%n)*11+j
   f=(a,d,d+1,a+1) if j else (start,d+1,a+1)
   F.append(f if s>0 else tuple(reversed(f)))
 if not far:smoothParts.update(range(len(V),len(V)+(5 if mid else 7)*8))
 if not far:oval((cx+.008,s*(cy+.008),cz+.007),(.003,.002,.0025),(.93,.90,.71),head,8)
def naris(s):
 # A raised rim around a shallow, shaded opening follows the muzzle,
 # rather than attaching a separate dark bead to the side of the nose.
 cx,angle,dx,da=(1.494,.63,.043,.176) if sail else (1.531,1.145,.046,.31)
 n=7 if far else 12 if mid else 20
 start=len(V)
 for width,lift,tint in [(1.43,-.009,.76),(1.03,.008,.95),(.76,.017,1.32),(.61,.015,.41),(.51,.007,.10),(.05,.005,.045)]:
  for k in range(n):
   q=2*pi*k/n
   x=cx+dx*width*cos(q)
   a=angle+da*width*(sin(q)-.24*cos(q))
   if s<0:a=pi-a
   c=shade(olive,tint*(1+.16*sin(q)))
   if width<.7:smoothParts.add(len(V))
   point(skin(x,a,lift),c,head)
 for j in range(5):
  for k in range(n):
   i=start+j*n+k;d=start+j*n+(k+1)%n
   quad=(i,d,d+n,i+n)
   F.append(quad if s<0 else quad[::-1])
 cap=tuple(range(start+5*n,start+6*n))
 F.append(cap if s<0 else cap[::-1])
for s in [-1,1]:
 naris(s)
 if sail:
  orbit(s)
  for i in range(38 if not far else 0):
   x=1.056+i*.015
   if variant:
    if variant["grazer"] and i<16:continue
    if variant["fang"]>.05 and i in (20,22,24):continue
    tooth(x,s,i%2==0,variant["fang"] if i in (21,23) else (.012 if variant["grazer"] else .019))
   elif i not in (20,22,24):
    tooth(x,s,i%2==0,.074 if i in (21,23) else .018+.008*bell(i,33,5))
  continue
 orbit(s)
 count=croc["teeth"] if croc else 39
 for j in range(0 if far else count):
  x=.95+(.661*j/(count-1) if croc else j*.0174)
  tooth(x,s,j%2==0,.013+.013*(j%6==1))
if variant:
 V=[skull(*p,variant) for p in V]
legs={}
for s in [-1,1]:
 for front in [True,False]:
  x=.42 if front else -.56
  name=('fore' if front else 'hind')+str(s)
  hip=Vector((x,.159*s,.38 if sail else .31));elbow=Vector((x+(-.14 if front else .16),s*.44,.212))
  ankle=Vector((x+(.018 if front else -.07),.51*s,.052))
  legs[name]=(hip,elbow,ankle)
  # One swept limb. Round the joint along a quadratic fillet and rotate
  # its cross-section with the tangent instead of hiding two open ends.
  start=len(V)
  steps,segments=(10,7) if far else (16,10) if mid else (28,18)
  upper=elbow-hip
  lower=ankle-elbow
  bend=upper.cross(lower).normalized()
  # Start inside the shoulder/haunch. The sweep is wider across muscle
  # than along the flexion plane, where the inside skin must fold.
  origin=hip-upper*.18
  entry=elbow-upper*.44
  exit=elbow+lower*.76
  first=round(steps*(.49 if sail else .445))
  for j in range(first,steps+1):
   t=j/steps
   u=min(1,max(0,(t-.37)/.48))
   if t<.37:
    center=origin.lerp(entry,t/.37)
    axis=upper.normalized()
   elif t>.85:
    center=exit.lerp(ankle,(t-.85)/.15)
    axis=lower.normalized()
   else:
    left=entry.lerp(elbow,u)
    right=elbow.lerp(exit,u)
    center=left.lerp(right,u)
    axis=(right-left).normalized()
   radial=axis.cross(bend)
   distal=smooth((t-.42)/.39)
   root=1-smooth(t/.32)
   foot=smooth((t-.84)/.16)*.68
   weights={'body':root,name:(1-root)*(1-distal),name+'L':distal-foot,name+'Foot':foot}
   weights={k:v for k,v in weights.items() if v>0}
   muscle=m.exp(-((t-.29)/.23)**2)
   calf=m.exp(-((t-.78)/.12)**2)
   radius=.069+.042*muscle+.012*calf-.031*smooth((t-.74)/.26)
   if not front:radius+=.019*muscle
   if sail:
    if variant:radius*=1+(variant["limb"]-1)*muscle
    radius*=1+.32*muscle+.14*calf-.09*smooth((t-.81)/.19)
   else:
    radius*=.87+.065*calf
    if croc:radius*=1+(croc["limb"]-1)*muscle
   for i in range(segments):
    q=i*2*pi/segments
    ridge=1+.066*muscle*cos(3*q-.7*s)+.043*calf*cos(2*q)
    # On the concave side, shorten the radius around the elbow.
    fold=1-.38*max(0,-sin(q))*sin(pi*u)**2
    offset=bend*(cos(q)*ridge)+radial*(sin(q)*fold)
    if sail:
     offset+=bend*(.15*muscle*cos(2*q+s*.6))
    else:
     offset.z*=.82+.18*distal
    color=mix(olive,(.37,.245,.113) if sail else (.30,.277,.138),.36*smooth(-offset.z))
    stripe=sin(28*t+2*cos(q)+s*.6)
    tint=(.88+.18*offset.z-.22*smooth((stripe-.18)*1.7))*random.uniform(.83,1.15)
    if sail:
     tint*=.78+.18*t
     color=mix(color,(.069,.027,.012),.54*smooth((stripe+.12)*1.3))
    else:
     color=mix(color,(.054,.05,.029),.65*smooth((stripe-.04)*1.47))
    tint*=1-.31*bell(t,.56,.083)
    point(center+radius*offset,shade(color,tint),weights)
  join(start,segments,steps-first+1)
  # End the ankle sweep within the pad. The cap shares its rim and
  # stays closed even when a lifted wrist rolls away from the camera.
  F.append(tuple(range(len(V)-segments,len(V))))
  seams.update(graft(sockets[s,front],list(range(start,start+segments)),V,C,W,F,1 if far else 2 if mid else 4))
  paw={name+'Foot':1}
  # A loaded metapodium widens into the knuckles. Five foredigits and
  # four hind digits on the crocodile, with claws on the inner three.
  pad=len(V)
  rows=[(-.038,.014,.018,.042),(-.018,.048,.032,.038),
        (.013,.067,.033,.034),(.051,.079,.029,.02935),
        (.078,.073,.020,.022),(.092,.051,.011,.018),(.096,.001,.001,.017)]
  count=6 if far else 10 if mid else 16
  for advance,width,depth,height in rows:
   for k in range(count):
    q=2*pi*k/count-pi/2
    ridge=.004*max(0,sin(q))*cos(5*q)*smooth(advance/.05)
    point((ankle.x+advance,ankle.y+width*cos(q),max(.00035,height+depth*sin(q)+ridge)),
          shade(olive,.62+.26*sin(q)),paw)
  join(pad,count,len(rows))
  F.append(tuple(reversed(range(pad,pad+count))))
  F.append(tuple(range(len(V)-count,len(V))))
  assert abs(min(p[2] for p in V[pad:])-.00035)<1e-6
  digits=5 if front or sail else 4
  lengths=(.107,.147,.166,.132,.087) if front else ((.096,.138,.162,.172,.105) if sail else (.093,.151,.183,.142))
  for i,length in enumerate(lengths):
   offset=i-(digits-1)/2
   claw=sail or i<3
   start=len(V);width=5 if far or mid else 8
   # The digit cross section rotates with the ray. Its terminal claw
   # curves down from a raised last joint while the pad stays planted.
   angle=s*offset*(.29 if front else .24)+s*(-.04 if front else .13)
   base=ankle+Vector((.046-.004*offset**2,s*offset*.025,-ankle.z))
   rays=[(0,.017,.019),(.22,.017,.018),(.42,.012,.01235),
         (.54,.014,.015),(.67,.010,.0105),(.76,.011,.017),
         (.84,.008,.017),(.93,.004,.011),(1,.0006,.0011)]
   if mid or far:rays=[rays[k] for k in [0,2,3,5,6,8]]
   for t,radius,z in rays:
    center=base+Vector((length*t*cos(angle),length*t*sin(angle),z))
    for k in range(width):
     q=2*pi*k/width-pi/2
     nail=claw and t>=.84
     color=mix((.016,.011,.008),(.17,.125,.061),.74*t**5) if nail else shade(olive,.7+.19*cos(22*t))
     offset3=Vector((-sin(angle)*cos(q),cos(angle)*cos(q),sin(q)))
     point(center+radius*offset3,shade(color,.82+.18*sin(q)),paw)
   join(start,width,len(rays))
   F.append(tuple(range(len(V)-width,len(V))))
verify(V,F,seams)
# Discard the unused interiors of all four removed trunk patches.
used=sorted({i for f in F for i in f})
remap={v:i for i,v in enumerate(used)}
V,C,W=([src[v] for v in used] for src in (V,C,W))
F=[tuple(remap[v] for v in face) for face in F]
mesh=b.data.meshes.new('Dermis');mesh.from_pydata(V,[],F);mesh.update()
obj=b.data.objects.new('River',mesh);b.context.collection.objects.link(obj)
attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C):attr.data[i].color=c
from cavity import bake
bake(mesh,attr,0.115, 1.05)
mat=b.data.materials.new('Scales');mat.use_nodes=True
nt=mat.node_tree;sh=nt.nodes.get('Principled BSDF');sh.inputs['Roughness'].default_value=.58
vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Color';nt.links.new(vc.outputs[0],sh.inputs[0]);mesh.materials.append(mat)
for p in mesh.polygons:p.use_smooth=True
if not far:
 # Trunk and jaws use the shared wrap. Small free-form parts keep
 # their dominant projection without introducing extra materials.
 uv=mesh.uv_layers.new(name="Hide")
 for poly in mesh.polygons:
  face=max(range(3),key=lambda axis:abs(poly.normal[axis]))
  axes=((1,2),(0,2),(0,1))[face]
  ids=[used[i] for i in poly.vertices]
  shell=all(i in axial for i in ids)
  if shell:
   phases=[axial[i][1] for i in ids]
   wraps=max(phases)-min(phases)>.5
  glossy=all(i in smoothParts for i in ids)
  for loop in poly.loop_indices:
   j=mesh.loops[loop].vertex_index
   coord=V[j]
   if shell:
    u,phase,repeats=axial[used[j]]
    if wraps and phase<.5:phase+=1
    uv.data[loop].uv=(u,(phase-.5)*repeats+.15)
   elif glossy:
    uv.data[loop].uv=(.51+.003*coord[axes[0]],.50+.003*coord[axes[1]])
   else:
    uv.data[loop].uv=(coord[axes[0]]*1.92,coord[axes[1]]*2.32)
 def texture(suffix):
  img=b.data.images.load(os.path.abspath('generated/'+('sail' if sail else 'river')+('-mid-' if mid else '-')+suffix+'.png'))
  img.colorspace_settings.name='Non-Color'
  node=nt.nodes.new('ShaderNodeTexImage');node.image=img
  return node.outputs['Color']
 pigment=texture('color')
 pigment.node.image.colorspace_settings.name='sRGB'
 nt.links.new(pigment,sh.inputs[0])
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
if variant:
 anchor=skull(.94,0,lip(.94),variant)
 if direct:
  add("head",(.68,0,.35),(1.62,0,.35),"body")
 else:
  add("cervical",(.52,0,.39),anchor,"body")
  add("head",anchor,(1.62,0,.35),"cervical")
 add("mandible",anchor,(1.61,0,lip(1.61)),"head")
else:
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
   key('tail'+str(i),yaw(sway*3.6*(variant["curl"] if variant else croc["curl"] if croc else 1)*sin(phase-i*.78)),f)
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
  if variant and not direct:
   nod=.013*sin(phase*2) if mode=="walk" else 0
   key("cervical",yaw(-sway*wave*.41)@pitch(dip*.67+nod),f)
   dip*=.33
  if variant and variant["grazer"]:opening*=1.16
  key('head',yaw(-sway*wave)@pitch(dip),f)
  key('mandible',pitch(opening),f)
  for n in legs:
   at=phase+(pi if ('fore' in n)==('-' in n) else 0)
   step,lift=0,0
   if mode=='walk':
    # Constant velocity through stance, smooth return on the aerial half.
    t=((at-pi/2)/(2*pi))%1
    stride=variant["stride"]/4 if variant else .145 if sail else croc["stride"]/4 if croc else .125
    if t<.5:step=stride*(1-4*t)
    else:
     step=-stride*cos((t-.5)*2*pi)
     lift=(.11 if sail else .085)*sin((t-.5)*2*pi)**2
   if mode=="swim" and sail:step,lift=-.18+.047*sin(at),.155+.033*cos(at)
   if mode=='swim' and not sail:
    # The tail drives propulsion. Fold the limbs back in the local
    # frame rather than holding a ground-space ankle target during sway.
    side=-1 if '-' in n else 1
    fore=n.startswith('fore')
    roll=Quaternion((1,0,0),side*(.33+.045*cos(at)))
    tuck=(.47 if fore else 1.25)+.095*sin(at)
    key(n,yaw(side*tuck)@roll,f)
    key(n+'L',yaw(side*(.73 if fore else .16))@pitch(-.15+.08*cos(at)),f)
    key(n+'Foot',yaw(side*(.81+.13*sin(at-.5)))@pitch(.19),f)
    continue
   limb(n,step,lift,f,yaw(sway*wave))
b.context.scene.frame_end=249
b.ops.export_scene.gltf(filepath=os.path.abspath(os.getenv('ASSET_OUT','public')+'/'+asset+('-far' if far else '-mid' if mid else '')+'.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
