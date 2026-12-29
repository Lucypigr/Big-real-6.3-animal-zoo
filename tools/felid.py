"""Large felid master. Y points caudally, Z up. Mesh2Motion rest space, before scaling."""
from pathlib import Path
import bpy as b, os,json,random
from math import sin,cos,pi,exp,asin,atan2
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.fps=30
b.ops.import_scene.gltf(filepath=os.path.abspath("generated/fox.glb"),bone_heuristic='BLENDER')
rig,=[o for o in scene.objects if o.type=="ARMATURE"]
clips={a.name.split("_")[0]:a for a in b.data.actions}
assert len(rig.data.bones)==53
key=os.environ['SPECIES']
P=json.loads(Path('tools/felids.json').read_text())[key]
level=['near','mid','far'].index(os.environ['LOD'])
bulk,ruff,cheek,ear,muzzle,end,paw=[P[k] for k in ('bulk','ruff','cheek','ear','muzzle','tail','ankle')]
# Replace stiff brush by eight swept links. Preserve the donor's limb rest
# matrices and key the new auxiliary joints after sampling the source clips.
b.context.view_layer.objects.active=rig
b.ops.object.mode_set(mode="EDIT")
bones=rig.data.edit_bones
prev=bones['hips']
for i in range(1,10):
 name='tail_'+str(i) if i<9 else 'tail_tip'
 bone=bones.get(name) or bones.new(name)
 bone.use_connect=False
 bone.parent=prev
 bone.head=(0,.83+(end-.83)*(i-1)/8,1.07)
 bone.tail=(0,.83+(end-.83)*i/8,1.07)
 bone.roll=0
 prev=bone
for side,j in [(-1,'r'),(1,'l')]:
 bone=bones.new('mystacial_'+j)
 bone.parent=bones['head']
 bone.head=(side*.061,-1.261,1.21)
 bone.tail=(side*.145,-1.307,1.202)
b.ops.object.mode_set(mode="OBJECT")
assert len(rig.data.bones)==59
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
 w=chain(y,[(-1.02,'head'),(-.81,'spine_5'),(-.62,'spine_4'),(-.4,'spine_3'),(-.06,'spine_2'),(.32,'spine_1'),(.763,'hips')]+[(.837+(end-.84)*(j+.35)/8,'tail_'+str(j+1)) for j in range(8)])
 side='_l' if x>0 else '_r'
 if y<-.79 and z>1.37:
  w=blend(w,{'ear_1'+side:1},ease((z-1.46)/.12))
  if z>1.58:w=blend(w,{'ear_2'+side:1},ease((z-1.58)/.1))
 if y< -1.18 and z<1.21:
  w=blend(w,{'mouth':1},ease((-1.18-y)/.068)*ease((1.186-z)/.046))
 front=y<0
 if -.89<y<1.0 and z<1.2:
  limb='front_leg_' if front else 'back_leg_'
  joints=([(.036,'foot'),(.117,'ankle'),(.21,'lower'),(.42,'lower'),(.55,'upper'),(.8,'upper'),(1.04,'shoulder')] if front else [(.03,'toe'),(.09,'foot'),(.19,'ankle'),(.29,'ankle'),(.43,'lower'),(.6,'lower'),(.78,'upper'),(.93,'upper'),(1.08,'pelvis')])
  amount=ease((1.085-z)/.31)*ease((abs(y)-.17)/.21)*ease((.99-abs(y))/.17)*max(ease((abs(x)-.035)/.092),ease((.67-z)/.18))
  w=blend(w,chain(z,[(a,limb+n+side) for a,n in joints]),amount)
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
# Wide scapulae, deep ribcage, long lumbar saddle and high haunches.
# Tuck the ventral lumbar line without thinning the thorax or moving the dorsal spine.
def rib(y,z,r,h):
 tuck=P.get('tuck',0)*exp(-((y-.326)/.254)**2)
 return (0,y,z+.5*tuck,r*bulk*(1-1.67*tuck),h*bulk-.5*tuck)
part([rib(y,z,r,h) for y,z,r,h in [
 (-.794,1.06,.049,.101),(-.661,.981,.188,.274),(-.51,.947,.243,.329),(-.309,.943,.247,.325),
 (-.082,.932,.246,.309),(.155,.933,.215,.282),(.346,.965,.191,.253),
 (.543,.961,.229,.293),(.722,.973,.234,.287),(.852,.988,.194,.246),(.938,.999,.07,.084)]],'y')
part([(0,y,z,r*ruff,h*ruff) for y,z,r,h in [(-1.053,1.29,.128,.143),(-.922,1.209,.191,.225),(-.801,1.152,.212,.231),(-.653,1.067,.229,.265),(-.497,1.058,.216,.234),(-.32,1.012,.105,.134)]],'y')
# Long cylindrical tail with a thick muscular root and rounded tip.
def plume(t,r):
 return r*bulk*(1+(P.get('brush',1)-1)*ease(t/.43))
part([(0,.73+(end-.73)*t,1.07,plume(t,r),plume(t,r)) for t,r in [(0,.074),(.074,.094),(.195,.072),(.45,.052),(.618,.047),(.823,.043),(.944,.041),(.981,.038),(1,.009)]],'y')
ball(0,-1.056,1.295,.213*cheek,.225,.225*cheek)
snout=1.18+.293*muzzle
part([(0,-1.18-(u-1.18)*muzzle,z,r,h) for u,z,r,h in [(1.49,1.207,.046,.04),(1.45,1.216,.094,.079),(1.36,1.233,.115,.111),(1.24,1.258,.152,.145),(1.16,1.277,.171,.161),(1.07,1.29,.153,.166)]],'y')
for s in (-1,1):
 ball(s*.118,-1.063,1.232,.111*cheek,.184,.143*cheek)
 ball(s*.059,-snout+.049,1.196,.074,.086,.063)
 ball(s*.179,-.464,1.008,.122*bulk,.184,.277*bulk)
 ball(s*.157,.597,.818,.129*bulk,.181,.223)
 part([(s*(.119+.083*t),-1.039+.06*t,1.412+.356*ear*t,r,h) for t,r,h in [(0,.102,.084),(.306,.104,.061),(.573,.093,.044),(.787,.075,.035),(.918,.048,.028),(1,.012,.011)]])
 # Shoulder, elbow, carpus and metacarpal taper. The rear hock points backwards.
 for x,rows in [(.15,[(.05,-.415,.048,.056),(.13,-.392,.047,.048),(.21,-.391,.038,.037),(.37,-.396,.046,.061),(.5,-.38,.063,.077),(.62,-.416,.077,.107),(.81,-.476,.105,.152),(.968,-.428,.108,.16),(1.19,-.329,.031,.054)]),(.161,[(.048,.74,.053,.061),(.117,.767,.043,.044),(.256,.79,.044,.049),(.36,.8,.053,.068),(.496,.717,.071,.091),(.627,.619,.102,.146),(.771,.626,.122,.194),(.935,.674,.126,.184),(1.104,.652,.069,.115),(1.15,.638,.02,.036)])]:
  part([(s*x,y,z,r*(paw if z<.53 else bulk*1.051),h*(paw if z<.53 else bulk*1.092)) for z,y,r,h in rows])
  y=-.449 if x==.15 else .701
  ball(s*x,y,.063,.067*paw,.107,.068)
  for j in range(-2,2):ball(s*x+(j+.5)*.034*paw,y-.076+.012*abs(j+.5),.035,.026*paw,.063,.035)
def make(name):
 m=b.data.meshes.new(name);m.from_pydata(V,[],F);m.update()
 obj=b.data.objects.new(name,m);scene.collection.objects.link(obj)
 b.context.view_layer.objects.active=obj;obj.select_set(True);return obj
obj=make('Sculpt')
obj.data.remesh_voxel_size=.0135
b.ops.object.voxel_remesh()
for kind in ['SMOOTH','DECIMATE']:
 mod=obj.modifiers.new('Retopo',kind)
 if kind=='SMOOTH':mod.iterations=4;mod.factor=.55
 else:mod.ratio=min(1,[39900,16500,6560][level]/(len(obj.data.polygons)*2))
 b.ops.object.modifier_apply(modifier=mod.name)
V=[v.co.copy() for v in obj.data.vertices];F=[tuple(f.vertices) for f in obj.data.polygons]
tree=BVHTree.FromPolygons(V,F)
surface=len(F)
b.data.objects.remove(obj,do_unlink=True)
dark=(.012,.008,.006);ink=(.003,.002,.002)
ivory=(.834,.788,.659)
def pelt(p):
 x,y,z=p;u=abs(x)
 phase=1 if x>0 else -1
 grain=.038*sin(38*y+7*sin(15*z))+.024*cos(54*z+21*x)
 col=mix(P["coat"],(.196,.078,.033),.264*ease((z-.892)/.391)+grain)
 if y>.935 and z>.737:
  if P['pattern'] in ('solid','cloud'):
   # Irregular marks at the root open into rings at the tip.
   axis=(y-.935)/(end-.935)
   row=sin(35*axis+2*z+.33*sin(12*z+6*y))
   fleck=sin(18*axis+1.24*cos(4*atan2(x,z-1.07)))
   band=ease((row-.21-.68*ease((.58-axis)*8)*fleck)*3.87)
   col=mix(col,ivory,ease((axis-.908)*11))
  elif P["pattern"]=="plain":band=ease((y-end+.191)/.09)
  else:band=ease((sin(33*y+3*z)-.05)*2.79)+ease((y-end+.075)/.062)
  col=mix(col,(.018,.012,.009),min(1,band))
 elif y<-.835 and z>.966:
  cheekline=ease((1.269-.125*(u-.113)+grain*.18-z)/.094)
  col=mix(col,ivory,cheekline)
  if z>1.453 and u>.128:col=mix(col,(.045,.024,.016),ease((z-1.453)/.078))
  if y< -1.16:
   col=mix(col,(.04,.022,.019),exp(-((z-1.318+(u-.125)*.57)/.024)**2)*ease((u-.053)/.076))
  if P['pattern']=='solid' and y< -1.16:
   # Sweeping malar stripe from medial canthus to the lip.
   t=ease((1.34-z)/.175)
   line=.091+.047*t-.012*sin(t*pi)
   col=mix(col,ink,ease((.028-abs(u-line))/.014)*ease((1.369-z)/.026))
  if P["pattern"]!="plain":
   temple=ease((sin(67*z+16*y+22*u)-.24)*2)*ease((u-.128)/.068)*ease((1.492-z)/.16)
   forehead=ease((sin(84*x+19*y+4*z)-.4)*2)*ease((z-1.403)/.116)
   col=mix(col,(.027,.014,.009),max(temple,forehead))
 else:
  # Anisotropic branched stripes and broken rosettes over the flanks.
  if P['pattern'] in ('solid','cloud'):
   # Spot centres jitter in two coordinates. The broad snow-leopard rosettes
   # break into smaller solid spots on the lower legs.
   ring=P['pattern']=='cloud'
   scale=10.3 if not ring else 6.3+3.2*ease((.79-z)/.39)
   a=(y+.39*x)*scale+.18*sin(18*x+16*z+phase)+.107*cos(19*y+7*z)
   b=(z-.53*u)*scale+.19*sin(15*y+9*z)+phase*.34
   da=(a+.481*int(b+2))%1-.5
   db=b%1-.5
   rho=(da*da+db*db)**.5
   if ring:
    rosette=ease((.442-rho)*14)*ease((rho-.202*ease((z-.51)/.21))*14+.32)
    col=mix(col,(.039,.031,.029),rosette*(.91+.09*sin(38*y+z*36)))
   else:
    col=mix(col,(.012,.008,.006),ease((.315-rho+.027*sin(51*y+48*z))*11))
  if P["pattern"]=="stripe":
   t=29*y+4*z+1.43*sin(11*z+6*y+phase)+.58*sin(24*y+z*7)
   bands=ease((cos(t)-.134)*3)*ease((1.42*cos(4*y+phase)+z*5-3.83)*1.8)
   split=ease((sin(t*1.81+8*z)-.713)*4)*ease((1.25-z)*4)
   col=mix(col,(.016,.009,.008),max(bands,split))
  if P["pattern"]=="rosette":
   a=8.5*y+1.81*x+.25*sin(9*z+3*y+phase)
   b=9*z+.29*sin(16*y+phase)-3.54*u
   rho=(((a+.44*int(b))%1-.5)**2+(b%1-.5)**2)**.5
   ring=ease((.45-rho)*12)*ease((rho-.126)*13)
   col=mix(col,(.028,.015,.008),ring*(.85+.15*sin(32*y+z*21)))
  chin=ease((.98-.58*(y+.76)-u*.47-z)/.156)*ease((-y-.296)/.28)
  belly=ease((.81-u*.58-z)/.131)*ease((z-.454)/.155)
  col=mix(col,ivory,max(chin,belly))
  col=mix(col,(.264,.139,.076),.54*ease((.24-z)/.16))
 shade=(.937+.059*sin(172*y+65*z)*cos(111*x)+.055*rng.random())*(1-.143*ease((.121-u)/.091)*ease((1-z)/.24))
 return tuple(min(.999,max(.001,c*shade)) for c in col)
for v in V:C.append(pelt(v));W.append(skin(v));T.append(True)
def patch(c,bone='head'):return lambda i,a,p:(c,{bone:1},False)
# Muzzle, nasal plane and two recessed nostrils.
ball(0,-snout-.014,1.236,.064,.043,.037,patch((.113,.052,.04),'nose'))
for s in [-1,1]:
 ball(s*.031,-snout-.049,1.236,.015,.009,.01,patch(ink,'nose'))
 def mask(x,z,r,h,layers,slant=0,earPatch=False):
  n=[28,18,12][level]
  base=len(V)
  for i,(scale,lift,tone) in enumerate(layers):
   for j in range(n):
    a=2*pi*j/n;dz=scale*h*sin(a);dx=scale*r*cos(a)
    xx=s*(x+dx+slant*dz)
    zz=z+dz+(.22*dx if not earPatch else 0)
    hit=tree.ray_cast(Vector((xx,-2,zz)),Vector((0,1,0)))[0]
    if hit is None:raise ValueError((xx,zz))
    V.append((xx,hit.y-lift,zz));C.append(tone);W.append(skin(hit) if earPatch else {'head':1});T.append(False)
    if i:
     k=base+(i-1)*n+j;l=base+(i-1)*n+(j+1)%n
     F.append((k,l,l+n,k+n)[::s])
 eye=.116*cheek
 mask(eye,1.351,.037,.021,[(1.58,-.002,(.553,.362,.165)),(1.22,.006,dark),(1,.009,ink),(.81,.012,(.19,.085,.012)),(.59,.014,(.55,.225,.024)),(.28,.015,dark),(.002,.016,ink)])
 mask(eye,1.351,.005,.015,[(1,.017,ink),(.001,.018,ink)])
 mask(eye-.008,1.36,.005,.004,[(1,.018,(.67,.7,.75)),(.01,.02,(1,1,1))])
 mask(.166,1.413+.356*ear*.52,.05,.103*ear,[(1,-.002,ivory),(.88,.006,(.79,.62,.44)),(.65,.008,(.24,.128,.086)),(.001,.012,(.074,.041,.032))],.28,True)
 # Separate facial muscles project the whiskers when approaching food.
 pad="mystacial_"+("l" if s>0 else "r")
 ball(s*.063,-snout+.022,1.195,.069,.064,.055,patch((.728,.65,.517),pad))
 for k in range(7 if level==0 else 4 if level==1 else 1):
  a=k*.827
  ball(s*(.059+.032*sin(a)),-snout-.037,1.191+.016*cos(a),.005,.004,.004,patch(dark,pad))
  if level==2:continue
  first=len(V)
  for j in range(10):
   t=j/9
   for signed in (-1,1):
    V.append((s*(.083+.217*t),-snout-.027+.062*t*t+.028*sin(a)*t,1.192+.074*cos(a)*t-.034*t*t+signed*.00176*(1-.88*t)))
    C.append(ivory);W.append({pad:1});T.append(False)
   if j:
    m=len(V)
    F.append((m-4,m-2,m-1,m-3)[::s])
 # Lip line follows the lateral muzzle.
 n=22
 for j in range(n):
  t=j/(n-1);y=-1.219-(snout-1.23)*t;z=1.155+.016*t+.014*cos(t*4)
  point=tree.ray_cast(Vector((s*.6,y,z)),Vector((-s,0,0)))[0]
  if point is None:raise ValueError('muzzle')
  for dz in [-.006,.006]:
   v=(point.x+s*.003,y,z+dz);V.append(v);C.append(dark);W.append(skin(v));T.append(False)
  if j:
   m=len(V);F.append((m-4,m-2,m-1,m-3)[::-s])
# Guard hairs lie along the contour, longer at the lower cheeks and brush.
for _ in range([3220,1140,0][level]):
 f=F[rng.randrange(surface)]
 p=sum((V[j] for j in f),Vector())/len(f)
 x,y,z=p
 if z<.48 or y< -1.16 or z>1.49:continue
 n=(V[f[1]]-V[f[0]]).cross(V[f[2]]-V[f[0]]).normalized()
 flow=Vector((.31*x,1 if y>.9 else .55,-.16 if y>.98 else -.68))
 tangent=flow-n*flow.dot(n)
 if tangent.length<.06:continue
 side=n.cross(tangent).normalized()*rng.uniform(.002,.008)
 length=rng.uniform(.016,.045)*bulk*P.get('guard',1)
 a=p-n*.003
 m=len(V)
 for point,t in [(a-side,.91),(a+side,.91),(a+tangent.normalized()*length+n*length*.37,1.17)]:
  V.append(tuple(point));W.append(skin(p));T.append(True);C.append(tuple(min(.999,v*t) for v in pelt(p)))
 F.append((m,m+1,m+2))
obj=make(key)
mesh=obj.data
attr=mesh.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
for i,c in enumerate(C):attr.data[i].color=(*c,1)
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
def sample(name,t):
 action=clips[name];rig.animation_data.action=action
 first,last=action.frame_range;f=first+(last-first)*t
 scene.frame_set(int(f),subframe=f-int(f))
 return {p.name:p.matrix_basis.decompose() for p in rig.pose.bones}
# Blended bite uses only the jaw. Preserve all planted paws in a crouch.
timeline={}
for mode,name in enumerate(['walk','trot','idle','sneak','sneak']):
 for k in range(0,49,2):
  t=k/48
  if mode<2:t+=P['cadence']*sin(4*pi*t)
  row=sample(name,t%1 if mode<3 else 0)
  if mode>=3:
   idle=sample("idle",t%1)
   gape=sample("bite",.37)
   f=ease(min(t,1-t)*4.4)
   for j,(a,q,s) in idle.items():
    x,r,_=row[j]
    if j=='mouth':r=r.slerp(gape[j][1],(.23 if mode==3 else .08)*(.55+.45*cos(t*8*pi)))
    row[j]=(a.lerp(x,f),q.slerp(r,f),s)
  timeline[mode*50+k+1]=row
rig.animation_data_clear()
for a in list(b.data.actions):b.data.actions.remove(a)
rig.animation_data_create().action=b.data.actions.new("Stalk")
scene.frame_start=1;scene.frame_end=249
# Four-beat rotary gallop. Solve in the unscaled bind space (forward -Y).
# Each paw retracts exactly one stride per cycle while it carries weight.
def gallop(t):
 from mathutils import Matrix
 from math import sqrt
 bones=rig.pose.bones
 stride=next(row['gallop'] for row in json.loads(Path('src/felids.json').read_text())['species'].values() if row['asset']==key)
 def roll(angle):return Quaternion((1,0,0),angle)
 def orient(name,q):
  j=bones[name]
  j.matrix=Matrix.LocRotScale(j.head.copy(),q @ j.bone.matrix_local.to_quaternion(),None)
  b.context.view_layer.update()
 for j in bones:j.matrix_basis=Matrix.Identity(4)
 b.context.view_layer.update()
 phase=2*pi*t
 # The short collected suspension follows the foreleg push. Counter-rotate
 # the chest and neck so the cat keeps its eyes on the moving target.
 flex=(stride-1.45)*.115*cos(phase)
 lift=.048*cos(phase*2)
 # Translate hips rather than root so the runtime can ease in and out.
 hip=bones['hips']
 transform=hip.matrix.copy()
 transform.translation.z=.928+lift
 hip.matrix=transform
 b.context.view_layer.update()
 orient('hips',roll(flex))
 orient('spine_1',roll(.32*flex))
 orient('spine_2',roll(-.57*flex))
 orient('spine_3',roll(-.8*flex))
 orient('spine_4',roll(.31+.32*flex))
 orient('spine_5',roll(.27))
 orient('head',roll(.19-.035*sin(phase*2)))
 orient('mouth',roll(.09))
 for front in (False,True):
  for side in ('l','r'):
   prefix=('front' if front else 'back')+'_leg_'
   name=lambda part:prefix+part+'_'+side
   # Opposite leads at the fore and hind pairs. Flight at phases 0 and .5.
   centre=(.25 if front else .75)+(.057 if (side=='l')==front else -.057)
   d=(t-centre+.5)%1-.5
   stance=.108
   swing=max(0,(abs(d)-stance)/(.5-stance))
   arc=sin(pi*.5*swing)**2
   sweep=d if not swing else (1 if d>0 else -1)*(stance*(1-swing*swing)+(.5-stance)*swing*(1-swing)**2)
   y=(-.65 if front else .55)+stride*sweep
   z=.02+arc*(.285 if front else .32)
   lean=sweep*(1.46 if front else 1.15)
   orient(name('shoulder' if front else 'pelvis'),roll(lean))
   upper,lower,ankle,tip=[bones[name(i)] for i in ['upper','lower','ankle','tip']]
   h=upper.head.copy()
   # Fold the carpus during recovery. Extend the hock at push-off.
   wrist=roll((.83 if front else .44)*arc + (0 if front else .98*sweep))
   toe=Vector((h.x,y,z))
   delta=toe-wrist @ (tip.bone.head_local-ankle.bone.head_local)-h
   a,boneLength=upper.length,lower.length
   reach=min(delta.length,a+boneLength-.0005)
   axis=delta.normalized()
   along=(a*a-boneLength**2+reach**2)/(2*reach)
   pole=Vector((0,-axis.z,axis.y))*(1 if front else -1)
   knee=axis*along+pole*sqrt(max(0,a*a-along*along))
   for j,v in [(upper,knee),(lower,axis*reach-knee)]:
    orient(j.name,(j.bone.tail_local-j.bone.head_local).rotation_difference(v))
   orient(ankle.name,wrist)
 for i in range(8):
  j=bones['tail_'+str(i+1)]
  j.rotation_quaternion=Quaternion((0,0,1),.085*sin(phase-i*.42)) @ roll((-.24-flex if not i else .038)+.049*sin(phase*2-i*.51))
 b.context.view_layer.update()

for frame,row in timeline.items():
 for j,(loc,rot,scale) in row.items():
  p=rig.pose.bones[j];p.rotation_mode="QUATERNION";p.location=loc
  if frame!=1:rot.make_compatible(p.rotation_quaternion)
  p.rotation_quaternion=rot
 phase=(frame-1)%50/48*2*pi
 # Articulate all eight links instead of transferring the fox tail action.
 for i in range(8):
  joint=rig.pose.bones["tail_"+str(i+1)]
  fall=[-.54,-.246,-.043,.058,.105,.171,.303,.291][i]
  if i<3:fall+=P.get("brake",0)*(1 if frame<=100 else .71)
  if i>=5:fall+=P["curl"]*.69
  if frame>150 and i<3:fall*=.71
  sway=.096*sin(phase-i*.453)+.021*sin(2*phase-i*.493)
  joint.rotation_quaternion=Quaternion((0,0,1),sway) @ Quaternion((1,0,0),fall)
 for sign,side in [(1,"l"),(-1,"r")]:
  node=rig.pose.bones['mystacial_'+side]
  node.rotation_quaternion=Quaternion((0,0,1),sign*(.056 if frame<=150 else .178)*cos(2*phase))
 # Lower the neutral gaze on a stalking feline without moving planted feet.
 if frame<=150:
  spine=rig.pose.bones['spine_4']
  spine.rotation_quaternion=spine.rotation_quaternion @ Quaternion((1,0,0),.126)
 if frame>150:
  t=((frame-1)%50)/48
  f=ease(min(t,1-t)*4.4)
  neck=rig.pose.bones['spine_4']
  jaw=rig.pose.bones['mouth']
  b.context.view_layer.update()
  tip=jaw.matrix @ jaw.bone.matrix_local.inverted() @ Vector((0,-snout,1.155))
  target=(.288 if frame<201 else .118)+.018*sin(6*pi*t)
  direction=tip-neck.head
  delta=atan2(direction.z,-direction.y)-asin(max(-.94,min(.94,(target-neck.head.z)/direction.length)))
  axis=neck.matrix.to_quaternion().inverted() @ Vector((1,0,0))
  neck.rotation_quaternion=neck.rotation_quaternion @ Quaternion(axis,delta*f)
 for p in rig.pose.bones:
  p.keyframe_insert("location",frame=frame);p.keyframe_insert("rotation_quaternion",frame=frame)
scene.frame_end=299
previous={}
for k in range(49):
 gallop(k/48)
 for p in rig.pose.bones:
  if k:p.rotation_quaternion.make_compatible(previous[p.name])
  previous[p.name]=p.rotation_quaternion.copy()
  p.keyframe_insert("location",frame=251+k)
  p.keyframe_insert("rotation_quaternion",frame=251+k)
scene.frame_set(1)
out=Path(os.environ['ASSET_OUT'])/(key+['','-mid','-far'][level]+'.glb')
b.ops.export_scene.gltf(filepath=str(out.resolve()),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
