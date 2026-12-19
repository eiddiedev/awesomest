"""Rebuild the original Fold Labs miniature.
blender -b --factory-startup --python stage/set.py -- wide 1920 48
"""
import bpy as b, bmesh, sys, os, math, mathutils, random
from math import sin,cos,pi,radians as d
from mathutils import Vector as V
base=os.path.abspath(os.path.dirname(__file__))
sys.path.insert(0,base)
random.seed(317)
args=sys.argv[sys.argv.index('--')+1:]
view=args[0] if args else 'wide'
W=int(args[1]) if len(args)>1 else 1120
quality=int(args[2]) if len(args)>2 else 8
output=args[3] if len(args)>3 else 'view'
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=quality
sc.cycles.use_denoising=True
sc.cycles.max_bounces=6;sc.cycles.diffuse_bounces=3;sc.cycles.glossy_bounces=3
sc.cycles.transparent_max_bounces=6
sc.cycles.adaptive_threshold=.008
try:
 prefs=b.context.preferences.addons['cycles'].preferences
 prefs.compute_device_type='METAL';prefs.refresh_devices()
 for dev in prefs.devices:dev.use=(dev.type=='METAL')
 sc.cycles.device='GPU' if any(dev.use for dev in prefs.devices) else 'CPU'
except Exception: sc.cycles.device='CPU'
sc.render.resolution_x=W;sc.render.resolution_y=int(W*.625);sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.filepath=os.path.join(base,output+'.png')
sc.render.film_transparent=False
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.25
def linear(h):
 a=[v/255 for v in bytes.fromhex(h.lstrip('#'))]
 return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in a)
def paint(name,col,r=.46,m=0,e=0):
 a=b.data.materials.new(name); a.use_nodes=True
 sh=a.node_tree.nodes.get('Principled BSDF');rgb=(*linear(col),1)
 a.diffuse_color=rgb;sh.inputs['Base Color'].default_value=rgb;sh.inputs['Roughness'].default_value=r;sh.inputs['Metallic'].default_value=m
 if e: sh.inputs['Emission Color'].default_value=rgb;sh.inputs['Emission Strength'].default_value=e
 return a
def obj(name,dat,loc,par=None,rot=(0,0,0)):
 o=b.data.objects.new(name,dat);sc.collection.objects.link(o);o.parent=par;o.location=loc;o.rotation_euler=rot;return o
def group(name,x=0,y=0,z=0,rz=0,p=None):return obj(name,None,(x,y,z),p,(0,0,d(rz)))
def mesh(name,verts,faces):
 m=b.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();return m
cache={}
def shape(name,key,fn,mat,xyz,p,rot=(0,0,0)):
 if (key,mat) not in cache:
  geom=fn();geom.materials.append(mat);cache[key,mat]=geom
 return obj(name,cache[key,mat],xyz,p,rot)
def bx(p,name,x,y,z,w,l,h,a,be=.025,ang=0):
 def fn():
  bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(w,l,h),verts=bm.verts)
  if be>0:
   bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(be,.47*min(w,l,h)),segments=4,profile=.5,affect='EDGES')
  m=b.data.meshes.new(name);bm.to_mesh(m);bm.free()
  for f in m.polygons:f.use_smooth=True
  return m
 o=shape(name,('box',w,l,h,be),fn,a,(x,y,z),p,(0,0,d(ang)))
 if be:o.modifiers.new('Weighted corners','WEIGHTED_NORMAL').keep_sharp=True
 return o
def cyl(p,name,x,y,z,r,h,a,be=.012,rot=(0,0,0),r2=None,seg=48):
 if r2 is None:r2=r
 def fn():
  bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r2,depth=h)
  if be:bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<.0001],offset=min(be,h*.45,r*.35,r2*.35),segments=3,profile=.5,affect='EDGES')
  m=b.data.meshes.new(name);bm.to_mesh(m);bm.free()
  for f in m.polygons:f.use_smooth=abs(f.normal.z)<.999
  return m
 return shape(name,('cyl',r,r2,h,be,seg),fn,a,(x,y,z),p,rot)
def ball(p,name,x,y,z,u,v,w,a,rot=(0,0,0)):
 def fn():
  bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=28,v_segments=18,radius=1)
  m=b.data.meshes.new(name);bm.to_mesh(m);bm.free()
  for f in m.polygons:f.use_smooth=True
  return m
 o=shape(name,('ball',),fn,a,(x,y,z),p,rot);o.scale=(u,v,w);return o
def tube(p,name,pts,rad,ma,spline='BEZIER'):
 c=b.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=12;c.bevel_depth=rad;c.bevel_resolution=4;c.use_fill_caps=True
 s=c.splines.new(spline)
 if spline=='BEZIER':
  s.bezier_points.add(len(pts)-1)
  for q,v in zip(s.bezier_points,pts):q.co=v;q.handle_left_type=q.handle_right_type='AUTO'
 else:
  s.points.add(len(pts)-1)
  for q,v in zip(s.points,pts):q.co=(*v,1)
 c.materials.append(ma);return obj(name,c,(0,0,0),p)
def ring(p,name,x,y,z,r,b,a,start=0,end=360):
 n=max(8,int((end-start)/4))
 return tube(p,name,[(x+r*cos(d(start+(end-start)*i/n)),y+r*sin(d(start+(end-start)*i/n)),z) for i in range(n+1)],b,a,'POLY')
def label(p,s,x,y,z,size,a,rot=(pi/2,0,0),width=1):
 t=b.data.curves.new('Engraving','FONT');t.body=s;t.align_x='CENTER';t.align_y='CENTER';t.size=size;t.space_character=1.14;t.extrude=.004;t.bevel_depth=.0015;t.materials.append(a)
 o=obj(s,t,(x,y,z),p,rot);o.scale.x=width;return o
def aim(o,pt):o.rotation_euler=(V(pt)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,xyz,to,power,col,size,wide=None):
 data=b.data.lights.new(name,'AREA');data.energy=power;data.color=linear(col);data.shape='DISK' if not wide else 'RECTANGLE';data.size=size
 if wide:data.size_y=wide
 o=obj(name,data,xyz);aim(o,to);return o
# Original enameled model palette.
ink=paint('Midnight enamel','14212e',.31,.24)
iron=paint('Parkerized blue','324554',.38,.26)
steel=paint('Brushed aluminium','9fadb3',.25,.78)
rust=paint('Amber trim','ff6a19',.32,.2)
tomato=paint('Vermilion enamel','d53417',.24,.18)
iv=paint('Oat enamel','fcf2d5',.34,.09)
glacier=paint('Lagoon','46b4b1',.33,.24)
putty=paint('Canvas','c9c4a8')
slate=paint('Blue shale','527782')
leather=paint('Saddle tan','ad582b')
coal=paint('Jet rubber','0b121d',.5)
chart=paint('Racing yellow','ffbc25',.3,.25)
gold=paint('Anodised brass','df9941',.27,.55)
porc=paint('Matte eggshell','f6e1bb')
back=paint('Peacock','105660')
shine=paint('Cold light','83ffed',.33,.08,4.5)
honey=paint('Amber light','ffb034',.4,0,5)
warm=paint('Incandescent','ffdf9a',.35,0,4)
fog=paint('Foggy teal backdrop','224256',.8)
char=paint('Slate rubber','1c3341')
succ=[paint('Jade'+str(i),c) for i,c in enumerate(['097654','46a759','6fc85e','275e38','9bd65e'])]
wood=[paint('Birch'+str(i),c) for i,c in enumerate(['d78e54','d59760','dd9c62','dd9b62','d89b64','d19458'])]
floor=[paint('Stone tile'+str(i),c) for i,c in enumerate(['56747a','58767c','526e77','58777c'])]
F=(pi/2,0,0);H=(0,pi/2,0)
sc.world=b.data.worlds.new('Studio');sc.world.use_nodes=True
bg=sc.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(*linear('b2c7ee'),1);bg.inputs[1].default_value=.44
def plant(p,x,y,z,s):
 t=group('Areca',x,y,z,p=p);t.scale=(s,s,s)
 cyl(t,'Pot',0,0,.24,.247,.48,iv,.04,r2=.32);cyl(t,'Pot lip',0,0,.455,.338,.076,iv,.025);cyl(t,'Topsoil',0,0,.491,.292,.012,leather)
 for i in range(17):
  az=pi*2*i/17;ln=random.uniform(.26,.46);height=random.uniform(.67,1.42);rr=.12+(1.45-height)*.45
  a=ball(t,'Leaf',rr*cos(az),rr*sin(az),height,.12,.064,ln,random.choice(succ),(0,.31+rr*1.7,az))
  tube(t,'Stem',[(0,0,.47),(rr*.22*cos(az),rr*.22*sin(az),height*.82),(rr*cos(az),rr*sin(az),height)],.014,succ[0])
def book(p,x,y,z,w,h,col,ang=0):
 g=group('Notebook',x,y,z,ang,p);bx(g,'Pages',0,0,h*.5,w,w*.715,h*.8,iv,.01)
 for i in (.08,.92):bx(g,'Cloth book cover',0,0,h*i,w+.04,w*.75,h*.16,col,.012)
 bx(g,'Spine',-w*.5,0,h*.5,.04,w*.75,h,col,.015)
# Model plinth, distinct ceiling-free interior.
root=group('01  |  STUDIO')
bx(root,'Infinite sweep',0,0,-1.05,200,200,.22,fog,.01)
bx(root,'Shadow base',0,0,-.685,13.85,8.94,.45,coal,.19)
bx(root,'Cast chassis',0,0,-.43,14.17,9.24,.7,ink,.25)
bx(root,'Edging',0,0,-.185,14.2,9.25,.24,putty,.11)
bx(root,'Cork floor',0,0,-.07,14,9.08,.12,iron,.06)
for i in range(14):
 for j in range(9):bx(root,'Tile',i-6.5,j-4,-.035,.989,.989,.07,random.choice(floor),.01)
for side in [-1,1]:
 for j in range(10):
  bx(root,'Vent',side*(3.52+.244*j),-4.618,-.45,.136,.04,.16,coal,.04)
 for j in range(3):bx(root,'Status bar',side*(5.95+.175*j),-4.618,-.45,.11,.027,.059,honey if j==2 else rust,.012)
 for i in range(6):bx(root,'Footing',side*7.078,-3.8+i*1.5,-.49,.07,.45,.21,iron,.025)
# Back wall made of paneled enamel. Left wall lit through a tall factory window.
bx(root,'Rear',-1.6,4.33,1.61,10.76,.24,3.35,back,.08)
bx(root,'GPU wall',4.93,4.31,1.27,3.92,.26,2.52,iron,.08)
bx(root,'West wall',-6.9,1.67,.59,.22,5.46,1.2,back,.06)
bx(root,'West ledge',-6.84,1.67,1.21,.48,5.63,.19,wood[2],.06)
for k in range(14):bx(root,'Wall relief',-6.65+.37*k,4.18,1.63,.32,.068,3.16,back,.02)
bx(root,'Oak cap',-4.34,4.34,3.305,5.35,.38,.16,wood[0],.06)
for j in range(6):
 bx(root,'Window',-6.925,-.93+j*1.03,2.91,.16,.11,3.44,iron,.02)
for z in [2.91,4.6]:bx(root,'Window',-6.91,1.65,z,.17,5.3,.13,iron,.035)
bx(root,'Header',-6.84,1.65,4.74,.44,5.52,.23,wood[0],.055)
bx(root,'Lintel',-6.83,-1.0,2.32,.35,.29,4.66,iron,.045)
for z in [.41,1.27,4.4]:bx(root,'Accent stripe',-6.83,-1.01,z,.37,.31,.095,chart,.022)
glass=paint('Evening sun','ffdf99',.34,0,2)
sh=glass.node_tree;nd=sh.nodes;lk=sh.links
uv=nd.new('ShaderNodeTexCoord');sep=nd.new('ShaderNodeSeparateXYZ');shade=nd.new('ShaderNodeValToRGB')
lk.new(uv.outputs['Generated'],sep.inputs[0]);lk.new(sep.outputs['Z'],shade.inputs[0])
shade.color_ramp.elements[0].color=(*linear('ff9d46'),1);shade.color_ramp.elements[1].color=(*linear('66bfcf'),1)
shade.color_ramp.elements.new(.35).color=(*linear('ffeabe'),1)
lk.new(shade.outputs[0],nd.get('Principled BSDF').inputs['Emission Color'])
o=bx(root,'View',-7.03,1.64,2.91,.035,5.15,3.39,glass,.005);o.visible_shadow=False
# Workshop to the left: raised timber floor, shelves and desk.
bx(root,'Oak base',-4.27,1.32,.084,4.89,5.50,.16,leather,.045)
for j in range(14):bx(root,'Oak plank',-4.27,-1.246+j*.396,.209,4.89,.388,.092,random.choice(wood),.016)
bx(root,'Low sideboard',-4.83,3.68,.867,3.64,.72,1.25,wood[3],.08)
for i in range(5):
 bx(root,'Locker',-6.24+i*.70,3.29,.87,.656,.077,1.02,iv if i!=3 else chart,.035)
 bx(root,'Handle',-6.24+i*.70,3.23,1.12,.18,.07,.048,iron,.019)
plant(root,-6.18,3.65,1.49,.82);plant(root,-6.17,-.50,.25,1.14)
for i,m in enumerate([back,iv,tomato]):book(root,-5.30,3.61,1.49+.12*i,.72,.12,m,[-4,3,-7][i])
for i in range(6):
 h=.54+(.17 if i%2 else 0);x=-4.54+.153*i
 bx(root,'File',x,3.68,1.49+h/2,.137,.52,h,[back,slate,iv,leather,iv,chart][i],.012);bx(root,'Sticker',x,3.414,1.71,.075,.011,.13,porc,.002)
bx(root,'Light rail',-4.78,4.0,3.19,3.65,.28,.13,iron,.04)
bx(root,'Task light',-4.78,3.93,3.115,3.4,.15,.043,warm,.014)
# Real-time world ranking, deliberately the only large text in the room.
rank=group('02 | RANK',-.7,3.47,0,4)
bx(rank,'Back spine',0,.1,2.35,5.32,.96,4.7,iron,.24)
bx(rank,'Live board case',0,-.035,3.26,5.48,1.10,3.3,iv,.29)
bx(rank,'Recess',0,-.548,3.25,5.14,.28,2.91,coal,.125)
bx(rank,'Frame',0,-.693,3.24,4.92,.046,2.69,iron,.021)
bx(rank,'Face',0,-.723,3.24,4.78,.036,2.56,ink,.016)
for i in [-1,1]:
 for j in range(5):bx(rank,'Louver',i*2.013,-.774,2.59+j*.16,.414,.055,.089,coal,.022)
 for j in range(3):cyl(rank,'Signal',i*2.013,-.793,3.71+j*.186,.05,.077,[shine,glacier,glacier][j],.012,F)
for i in range(2):
 for j in [-1,1]:bx(rank,'Split flap',(-.81+i*1.62),-.784,3.04+.463*j,1.43,.107,.898,char,.05)
for i in range(3):bx(rank,'Hinge',-1.62+1.62*i,-.833,3.04,.095,.117,.23,steel,.025)
typeface=paint('Lemon lettering','ffcb4e',.35,0,1.25)
def digits(p,number,x,z):
 for j,g in enumerate(['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg'][number]):
  xx,zz,w,h={'a':(0,.718,.76,.16),'b':(.421,.363,.19,.61),'c':(.421,-.363,.19,.61),'d':(0,-.718,.76,.16),'e':(-.421,-.363,.19,.61),'f':(-.421,.363,.19,.61),'g':(0,0,.76,.17)}[g]
  bx(p,'Segment',x+xx,-.863,z+zz,w,.037,h,typeface,.018)
digits(rank,0,-.81,3.04);digits(rank,3 if view=='panic' else 2,.81,3.04)
label(rank,'W O R L D   R A N K',0,-.774,4.264,.238,iv)
for side in [-1,1]:
 bx(rank,'Indicator',side*1.427,-.765,4.258,.37,.058,.044,shine,.019)
 bx(rank,'Leg',side*1.88,-.36,.98,.46,.54,1.86,iv,.074)
 bx(rank,'Damper',side*1.88,-.379,.35,.63,.66,.48,iron,.059)
for j in range(18):bx(rank,'Heat sink',-1.462+j*.172,-.454,1.13,.084,.144,.86,ink,.024)
bx(rank,'Badge',0,-.63,1.41,2.72,.14,.278,chart,.032)
for j in range(11):bx(rank,'Mark',-1.16+j*.235,-.706,1.41,.108,.018,.272,iron,.004).rotation_euler.y=d(22)
for i in [-1,1]:cyl(rank,'Light',i*2.21,0,4.96,.135,.153,ink,.02);cyl(rank,'Alarm',i*2.21,0,5.1,.10,.197,honey,.06)
