"""Fox master. Y points caudally, Z up. Mesh2Motion rest space, before scaling."""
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
P=json.loads(Path('tools/fox/profiles.json').read_text())[key]
winter=json.loads(Path('src/foxes.json').read_text())['species'][os.environ['FISH']]['winter']
level=['near','mid','far'].index(os.environ['LOD'])
bulk,ruff,cheek,ear,muzzle,brush,paw=[P[k] for k in ('bulk','ruff','cheek','ear','muzzle','brush','ankle')]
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
 w=chain(y,[(-1.02,'head'),(-.81,'spine_5'),(-.62,'spine_4'),(-.4,'spine_3'),(-.06,'spine_2'),(.32,'spine_1'),(.65,'hips'),(.87,'tail_1'),(1.17,'tail_2'),(1.58,'tail_3'),(1.89,'tail_4')])
 side='_l' if x>0 else '_r'
 if y<-.79 and z>1.37:
  w=blend(w,{'ear_1'+side:1},ease((z-1.46)/.12))
  if z>1.58:w=blend(w,{'ear_2'+side:1},ease((z-1.58)/.1))
 if y< -1.18 and z<1.19:
  w=blend(w,{'mouth':1},ease((-1.18-y)/.11)*ease((1.186-z)/.046))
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
# Ribcage, lumbar tuck and pelvic arch with a thick winter undercoat.
part([(0,y,z,r*bulk,h*bulk) for y,z,r,h in [
 (-.76,1.01,.03,.05),(-.65,.98,.156,.235),(-.49,.932,.231,.322),(-.31,.926,.246,.335),(-.07,.918,.234,.307),(.17,.954,.193,.246),(.37,.99,.18,.22),(.55,.979,.217,.274),(.71,.951,.231,.269),(.87,.965,.163,.219),(.92,1,.04,.07)]],'y')
part([(0,y,z,r*ruff,h*ruff) for y,z,r,h in [(-1.06,1.3,.08,.09),(-.92,1.24,.209,.203),(-.8,1.15,.215,.24),(-.64,1.04,.228,.294),(-.48,1.01,.211,.24),(-.36,1.04,.1,.13)]],'y')
# Tapered tail with a denser distal brush.
part([(0,y,z,r*brush,r*brush*1.1) for y,z,r in [(.72,1.03,.055),(.94,1.06,.085),(1.14,1.075,.119),(1.36,1.066,.157),(1.62,1.067,.165),(1.82,1.081,.139),(2,1.094,.087),(2.15,1.11,.012)]],'y')
ball(0,-1.051,1.326,.213*cheek,.223,.202*cheek)
snout=1.18+.293*muzzle
part([(0,-1.18-(u-1.18)*muzzle,z,r,h) for u,z,r,h in [(1.49,1.203,.02,.028),(1.45,1.2,.062,.066),(1.36,1.204,.079,.089),(1.28,1.233,.099,.117),(1.18,1.266,.146,.147),(1.07,1.29,.14,.15)]],'y')
for s in (-1,1):
 ball(s*.127,-1.025,1.248,.118*cheek,.205,.115*cheek)
 part([(s*(.111+.104*t),-1.036+.062*t,1.413+.337*ear*t,r,h) for t,r,h in [(0,.107,.097),(.28,.115,.082),(.58,.082,.055),(.83,.056 if winter else .039,.033),(1,.021 if winter else .007,.01)]])
 # Shoulder, elbow, carpus and metacarpal taper. The rear hock points backwards.
 for x,rows in [(.15,[(.05,-.415,.048,.056),(.13,-.392,.047,.048),(.21,-.391,.038,.037),(.37,-.396,.046,.061),(.5,-.38,.063,.077),(.62,-.416,.077,.107),(.81,-.476,.105,.152),(.968,-.428,.108,.16),(1.19,-.329,.031,.054)]),(.161,[(.048,.74,.053,.061),(.117,.767,.043,.044),(.256,.79,.044,.049),(.36,.8,.053,.068),(.496,.717,.071,.091),(.627,.619,.102,.146),(.771,.626,.122,.194),(.935,.674,.126,.184),(1.104,.652,.069,.115),(1.15,.638,.02,.036)])]:
  part([(s*x,y,z,r*(paw if z<.53 else bulk),h*(paw if z<.53 else bulk)) for z,y,r,h in rows])
  y=-.449 if x==.15 else .701
  ball(s*x,y,.063,.066*paw,.095,.061)
  for j in range(-2,2):ball(s*x+(j+.5)*.028*paw,y-.064+.012*abs(j+.5),.035,.022*paw,.055,.033)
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
 else:mod.ratio=min(1,[29200,12100,4600][level]/(len(obj.data.polygons)*2))
 b.ops.object.modifier_apply(modifier=mod.name)
V=[v.co.copy() for v in obj.data.vertices];F=[tuple(f.vertices) for f in obj.data.polygons]
tree=BVHTree.FromPolygons(V,F)
surface=len(F)
b.data.objects.remove(obj,do_unlink=True)
dark=(.012,.008,.006);ink=(.003,.002,.002)
ivory=(.9,.855,.73) if not winter else (.97,.973,.987)
def pelt(p):
 x,y,z=p;u=abs(x)
 dorsal=ease((z-.98)/.29)
 grain=.046*sin(36*y+7*sin(15*z))+.04*cos(54*z+21*x)
 if winter:
  col=mix((.79,.802,.82),(.346,.414,.497),.62*dorsal+grain)
 else:
  col=mix((.71,.188,.034),(.226,.048,.012),.56*dorsal+.15*sin(y*5+z*3)+grain)
 if y>.93 and z>.73:
  col=mix(col,(.14,.067,.036) if not winter else (.49,.556,.65),ease((1.12-z)/.23)*.62)
  col=mix(col,ivory,ease((y-1.795+grain*.54)/.138))
 elif y<-.82 and z>1:
  col=mix(col,ivory,ease((1.286-.16*(u-.08)+grain*.18-z)/.094))
  if z>1.47:col=mix(col,(.045,.024,.016) if not winter else (.57,.61,.654),ease((z-1.47)/.093))
  # Tear duct to lateral muzzle.
  if y< -1.17:
   col=mix(col,(.1,.041,.019) if not winter else (.29,.305,.34),exp(-((z-1.315-(y+1.2)*.75)/.027)**2)*ease((u-.04)/.06))
 else:
  chin=ease((.973-.57*(y+.76)-u*.47-z)/.176)*ease((-y-.296)/.28)
  belly=ease((.787-u*.66-z)/.13)*ease((z-.485)/.15)
  col=mix(col,ivory,max(chin,belly))
  sock=ease((.687+.05*sin(y*13)+grain*.5-z)/.293)
  col=mix(col,(.028,.016,.013) if not winter else (.57,.614,.673),sock)
 shade=(.9+.09*sin(172*y+65*z)*cos(111*x)+.065*rng.random())*(1-.21*ease((.12-u)/.09)*ease((1-z)/.22))
 return tuple(min(.999,max(.001,c*shade)) for c in col)
for v in V:C.append(pelt(v));W.append(skin(v));T.append(True)
def patch(c,bone='head'):return lambda i,a,p:(c,{bone:1},False)
# Muzzle, nasal plane and two recessed nostrils.
ball(0,-snout,1.22,.061,.043,.04,patch(dark,'nose'))
for s in [-1,1]:
 ball(s*.031,-snout-.035,1.222,.015,.009,.01,patch(ink,'nose'))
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
 eye=.131*cheek
 mask(eye,1.351,.037,.021,[(1.58,-.002,(.34,.151,.049) if not winter else (.36,.346,.313)),(1.22,.006,dark),(1,.009,ink),(.81,.012,(.19,.085,.012)),(.59,.014,(.55,.225,.024)),(.28,.015,dark),(.002,.016,ink)])
 mask(eye,1.351,.005,.015,[(1,.017,ink),(.001,.018,ink)])
 mask(eye-.008,1.36,.005,.004,[(1,.018,(.67,.7,.75)),(.01,.02,(1,1,1))])
 mask(.172,1.413+.337*ear*.56,.053,.11*ear,[(1,-.002,ivory),(.88,.006,(.79,.62,.44)),(.65,.008,(.24,.128,.086)),(.001,.012,(.074,.041,.032))],.28,True)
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
for _ in range([2600,840,0][level]):
 f=F[rng.randrange(surface)]
 p=sum((V[j] for j in f),Vector())/len(f)
 x,y,z=p
 if z<.48 or y< -1.16 or z>1.49:continue
 n=(V[f[1]]-V[f[0]]).cross(V[f[2]]-V[f[0]]).normalized()
 flow=Vector((.31*x,1 if y>.9 else .55,-.16 if y>.98 else -.68))
 tangent=flow-n*flow.dot(n)
 if tangent.length<.06:continue
 side=n.cross(tangent).normalized()*rng.uniform(.002,.008)
 length=rng.uniform(.032,.087)*bulk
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
rig.animation_data_create().action=b.data.actions.new("Brush")
scene.frame_start=1;scene.frame_end=249
for frame,row in timeline.items():
 for j,(loc,rot,scale) in row.items():
  p=rig.pose.bones[j];p.rotation_mode="QUATERNION";p.location=loc
  if frame!=1:rot.make_compatible(p.rotation_quaternion)
  p.rotation_quaternion=rot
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
scene.frame_set(1)
out=Path(os.environ['ASSET_OUT'])/(key+['','-mid','-far'][level]+'.glb')
b.ops.export_scene.gltf(filepath=str(out.resolve()),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
