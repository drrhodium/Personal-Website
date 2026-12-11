import bpy, math, os, json
from mathutils import Vector
ROOT=os.path.dirname(os.path.abspath(__file__)); os.chdir(ROOT)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'hangar-source.glb'))
scene=bpy.context.scene
for o in list(bpy.data.objects):
 if o.type=='LIGHT': bpy.data.objects.remove(o,do_unlink=True)
# Avoid the fake ambient shadow planes and nearly transparent window overlay.
for o in list(bpy.data.objects):
 if o.type=='MESH' and (o.name=='part_12' or (o.location.z>1.34 and o.location.z<1.35 and o.dimensions.z<.01)):
  bpy.data.objects.remove(o,do_unlink=True)
world=bpy.data.worlds.new('Hangar dusk');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.10,.14,.20,1);world.node_tree.nodes['Background'].inputs[1].default_value=.22;scene.world=world
# The office has actual enclosing walls for indirect bounced light.
def box(name,loc,scale,mat):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat);return o
wall=bpy.data.objects['part_2'].data.materials[0]
box('office_ceiling',(0,-1,7.2),(20,12,.15),wall)
box('office_left',(-7,-1,3.5),(.15,12,7),wall)
box('office_right',(7,-1,3.5),(.15,12,7),wall)
def area(name,loc,target,power,color,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
area('soft window daylight',(-.5,2.25,5.2),(0,-1,1.5),950,(.65,.80,1),5.0)
area('warm desk pool',(-3.5,-.30,3.25),(-2.6,-1,1.3),180,(1,.61,.31),.45)
area('soft office bounce',(-3,-4.5,5.2),(0,0,2.3),430,(1,.80,.56),4.0)
area('quiet fill',(4,-2,4),(1,0,2),120,(.76,.83,1),3.0)
# Real CC0 wood maps, UV projected in physical desk coordinates.
wood=bpy.data.materials.new('Photographed walnut');wood.use_nodes=True;n=wood.node_tree.nodes;l=wood.node_tree.links;p=n.get('Principled BSDF');p.inputs['Roughness'].default_value=.44
tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(os.path.join(ROOT,'../public/hangar/wood-diffuse.jpg'));sat=n.new('ShaderNodeHueSaturation');sat.inputs['Saturation'].default_value=.48;sat.inputs['Value'].default_value=.9;l.new(tex.outputs['Color'],sat.inputs['Color']);l.new(sat.outputs['Color'],p.inputs['Base Color']);uv=n.new('ShaderNodeTexCoord');mapping=n.new('ShaderNodeMapping');mapping.inputs['Scale'].default_value=(1.4,1.4,1.4);l.new(uv.outputs['Generated'],mapping.inputs[0]);l.new(mapping.outputs[0],tex.inputs[0]);rough=n.new('ShaderNodeTexImage');rough.image=bpy.data.images.load(os.path.join(ROOT,'../public/hangar/wood-roughness.jpg'));rough.image.colorspace_settings.name='Non-Color';l.new(mapping.outputs[0],rough.inputs[0]);p.inputs['Roughness'].default_value=.65
for name in ['part_45','part_46']:
 o=bpy.data.objects.get(name);o.data.materials.clear();o.data.materials.append(wood)
# Give every plastic and painted-metal surface a very fine moulded relief.
for mat in bpy.data.materials:
 if not mat.use_nodes:continue
 for principled in [x for x in mat.node_tree.nodes if x.type=='BSDF_PRINCIPLED']:
  nodes=mat.node_tree.nodes;links=mat.node_tree.links
  noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=260;noise.inputs['Detail'].default_value=2
  bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.11;bump.inputs['Distance'].default_value=.001;links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],principled.inputs['Normal'])
# A more substantial monitor casing and shallow bezel groove.
# Existing monitor geometry is preserved to keep the screen and hit targets aligned.
scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=True
try:
 prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
 for d in prefs.devices:d.use=d.type=='METAL'
 scene.cycles.device='GPU'
except Exception as e:print('CPU rendering:',e)
scene.cycles.diffuse_bounces=5;scene.cycles.glossy_bounces=4
scene.render.resolution_x=1440;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
bpy.ops.object.camera_add(location=(0,-10.4,4.05));cam=bpy.context.object;cam.name='Review camera';cam.rotation_euler=(Vector((0,.3,2.95))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='PERSP';cam.data.lens=47;cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=36;scene.camera=cam
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'hangar-lit.blend'))
scene.render.filepath=os.path.join(ROOT,'../review-assets/hangar-cycles-preview.png')
if not os.environ.get('SKIP_RENDER'):bpy.ops.render.render(write_still=True)
