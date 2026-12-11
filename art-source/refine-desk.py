import bpy,os,math
from mathutils import Vector
R=os.path.dirname(os.path.abspath(__file__));bpy.ops.wm.open_mainfile(filepath=R+'/hangar-lit.blend')
def mat(name,c,metal=0,rough=.5):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
blue=mat('Hangar enamel',(.15,.23,.28),.25);ivory=mat('Aircraft warm white',(.68,.70,.67),.12);dark=mat('Rubber',(.018,.027,.031));steel=mat('Brushed alloy',(.42,.47,.47),.65);yellow=mat('Safety yellow',(.70,.45,.10));paper=mat('Notice paper',(.75,.68,.51));ink=mat('Printed ink',(.05,.10,.13));red=mat('Training red',(.42,.11,.075))
def box(name,p,s,m,bevel=.025,parent=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=name;o.dimensions=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bevel:
  mod=o.modifiers.new('Soft edges','BEVEL');mod.width=bevel;mod.segments=3;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
 if parent:o.parent=parent
 return o
def sphere(name,p,s,m,parent=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=p);o=bpy.context.object;o.name=name;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 for f in o.data.polygons:f.use_smooth=True
 if parent:o.parent=parent
 return o
def cylinder(name,p,r,d,m,axis='Z',parent=None,verts=32):
 bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d,location=p);o=bpy.context.object;o.name=name
 if axis=='X':o.rotation_euler[1]=math.pi/2
 if axis=='Y':o.rotation_euler[0]=math.pi/2
 o.data.materials.append(m)
 if parent:o.parent=parent
 return o
def text(name,body,p,size,m,parent=None):
 c=bpy.data.curves.new(name,'FONT');c.body=body;c.size=size;c.align_x='CENTER';c.extrude=.0002;o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=(math.pi/2,0,0);o.data.materials.append(m)
 if parent:o.parent=parent
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return bpy.context.object
# Consistent 3D hangar and aircraft, replacing the photographic scenic plate.
bpy.data.objects.remove(bpy.data.objects['part_11'],do_unlink=True)
box('hangar back wall',(0,17,5),(24,.2,10),blue)
box('hangar apron',(0,10,.02),(24,15,.08),mat('Concrete',(.29,.33,.33)))
for x in [-10,-6,-2,2,6,10]:
 box('structural upright',(x,16.7,4.5),(.14,.22,9),steel)
 box('roof rib',(x,10,8.7),(.15,14,.18),steel)
for z in [2,4,6,8]:box('wall purlin',(0,16.6,z),(23,.12,.10),steel)
# Regional jet parked nose-in, with smooth enamel matching the desk's rendered materials.
sphere('aircraft fuselage',(.1,8.3,3.1),(1.05,3.65,1.02),ivory)
sphere('cockpit glazing',(.1,4.96,3.49),(.68,.18,.27),dark)
box('windscreen divider',(.1,4.77,3.48),(.045,.045,.46),ivory)
for side in [-1,1]:
 wing=box('swept wing',(side*2.45,8.2,2.85),(3.8,1.4,.12),ivory,.06);wing.rotation_euler[2]=side*.18
 cylinder('engine nacelle',(side*2.15,7.0,2.18),.48,1.55,ivory,'Y')
 cylinder('engine intake',(side*2.15,6.21,2.18),.40,.025,dark,'Y')
 sphere('engine cone',(side*2.15,6.15,2.18),(.12,.16,.12),steel)
 for i in range(12):
  a=i*math.pi/6;blade=box('fan blade',(side*2.15+math.cos(a)*.23,6.18,2.18+math.sin(a)*.23),(.28,.025,.035),steel,.005);blade.rotation_euler[1]=-a
 for y in [6.5,7.0,7.5,8,8.5,9,9.5]:sphere('cabin window',(side*1.027+.1,y,3.48),(.022,.105,.13),dark)
 cylinder('main gear',(side*.8,8,1.55),.055,1.1,steel)
 cylinder('main wheel',(side*.8,8,1.04),.23,.18,dark,'X')
box('tail fin',(.1,10.9,4.25),(.12,1.2,2),blue,.08)
cylinder('nose gear',(.1,5.5,1.65),.065,1.0,steel);cylinder('nose wheel',(.1,5.5,1.12),.23,.20,dark,'X')
for x in [-3.5,3.5]:box('apron lane',(x,10,.072),(.055,12,.01),yellow,.001)
# Service steps, tool cabinet and bay marker.
for i in range(5):box('access step',(-2.5,5.7+i*.27,.35+i*.27),(1,.28,.14),steel)
box('tool trolley',(-3.8,7,.65),(.8,.6,1.05),red)
for z in [.35,.6,.85]:box('trolley handle',(-3.8,6.68,z),(.6,.05,.035),steel)
text('bay sign','BAY 04',(0,16.45,6.4),.65,paper)
# Deep window reveal, horizontal transom, seals, handles and a broad sill.
box('window transom',(-.55,2.32,5.25),(7.4,.23,.10),blue)
for x in [-4.2,3.1]:box('window reveal',(x,2.30,4),(.12,.48,4.5),steel)
box('deep sill',(-.55,2.05,1.72),(7.8,.85,.14),paper)
for x in [-1.55,2.90]:box('window latch',(x,2.15,3.85),(.055,.10,.38),steel)
# Dumbbell, sized to read as a desk collectible and independently selectable.
g=bpy.data.objects.new('fitness_dumbbell',None);bpy.context.collection.objects.link(g);g.location=(2.60,-1.72,1.70);g['section']='fitness'
cylinder('dumbbell grip',(0,0,0),.075,.72,steel,'X',g)
for x in [-.45,.45]:
 cylinder('dumbbell weight',(x,0,0),.24,.20,red,'X',g,12)
 cylinder('weight cap',(x+(.11 if x>0 else -.11),0,0),.10,.035,dark,'X',g)
book=bpy.data.objects['fitness_book'];book.location=(2.60,-1.4,1.40);book.scale=(.9,.9,.9)
text('fitness label','FITNESS',(2.6,-2.06,1.42),.11,paper)
# Larger recognizable desk telephone and receiver.
p=bpy.data.objects['contact_phone']
for c in list(p.children):bpy.data.objects.remove(c,do_unlink=True)
p.location=(4.05,-.35,1.50);p.rotation_euler=(0,0,0)
box('phone base',(0,0,0),(1.0,.85,.30),paper,.07,p)
box('phone handset bridge',(0,.20,.38),(.85,.18,.13),dark,.06,p)
for x in [-.36,.36]:sphere('receiver earpiece',(x,.18,.31),(.18,.20,.14),dark,p)
for row in range(4):
 for col in range(3):box('phone keypad',(-.18+col*.18,-.03-row*.12,.17),(.13,.09,.035),dark,.015,p)
for i in range(40):
 a=i*.8;sphere('curled phone cord',(-.54+math.cos(a)*.04,.15-i*.016,.10+math.sin(a)*.04),(.025,.025,.025),dark,p)
text('contact label',"LET'S TALK",(0,-.435,-.035),.12,ink,p)
# More readable hobby label facing the visitor.
o=bpy.data.objects['part_237'];o.scale*=1.7;o.location.z=.12;o.location.y=-.34
# Portrait UVs: square crop with correct source aspect ratio.
photo=bpy.data.objects['part_189'];m=photo.data.materials[0]
for n in m.node_tree.nodes:
 if n.type=='MAPPING':n.inputs['Scale'].default_value=(.65,.4805,1);n.inputs['Location'].default_value=(.175,.36,0)
# Readable maintenance planning notes, replacing a redundant aircraft sketch on the noticeboard.
text('shift heading','SHIFT HANDOVER',(5.02,2.20,4.92),.115,ink)
text('shift list','01  Review open work\n02  Check material holds\n03  Confirm next shift',(5.02,2.19,4.68),.070,ink)
text('daily title','TODAY / BAY 04',(4.25,2.18,3.96),.10,ink)
text('daily list','Tool check\nParts follow-up\nHandover notes',(4.25,2.17,3.72),.085,ink)
# Diffuse illumination inside the hangar.
d=bpy.data.lights.new('hangar overhead','AREA');d.energy=1600;d.shape='DISK';d.size=8;ob=bpy.data.objects.new('hangar overhead',d);bpy.context.collection.objects.link(ob);ob.location=(0,8,8)
# Offset the aircraft so its nose and cockpit remain visible beside the monitor.
for o in list(bpy.context.scene.objects):
 if any(o.name.startswith(n) for n in ['aircraft fuselage','cockpit glazing','windscreen divider','swept wing','engine nacelle','engine intake','engine cone','fan blade','cabin window','main gear','main wheel','tail fin','nose gear','nose wheel']):
  o.location.x-=1.35;o.location.y-=.65;o.location.z+=.65
bpy.ops.wm.save_as_mainfile(filepath=R+'/hangar-refined.blend')
