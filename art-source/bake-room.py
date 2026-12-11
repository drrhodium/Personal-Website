import bpy, os, math
ROOT=os.path.dirname(os.path.abspath(__file__));os.chdir(ROOT)
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'hangar-refined.blend'))
scene=bpy.context.scene
scene.cycles.samples=32;scene.cycles.use_denoising=True
try:
 prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
 for d in prefs.devices:d.use=d.type=='METAL'
 scene.cycles.device='GPU'
except:pass
# Keep screen and printed labels crisp with their original texture coordinates.
def physical(o):
 return o.type=='MESH' and any(any(n.type=='BSDF_PRINCIPLED' for n in m.node_tree.nodes) for m in o.data.materials if m and m.use_nodes)
def ancestor(o):
 p=o.parent
 while p:
  if p.get('section'):return p.name
  p=p.parent
 return None
buckets={}
for o in list(scene.objects):
 if not physical(o):continue
 parent=ancestor(o)
 key=parent if parent else ('room' if o.dimensions.length>4.5 and o.name not in ['part_45','part_46'] else 'desk')
 buckets.setdefault(key,[]).append(o)
joined=[]
for key,objects in buckets.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 bpy.ops.object.join();o=bpy.context.object;o.name='baked_'+key;joined.append((key,o))
 # Original mapping must remain explicit while the second UV channel is active for baking.
 old=o.data.uv_layers.active.name if o.data.uv_layers else 'UVMap'
 for m in o.data.materials:
  if not m or not m.use_nodes:continue
  uv=m.node_tree.nodes.new('ShaderNodeUVMap');uv.uv_map=old
  for node in m.node_tree.nodes:
   if node.type=='TEX_IMAGE' and not node.inputs['Vector'].is_linked:m.node_tree.links.new(uv.outputs['UV'],node.inputs['Vector'])
 o.data.uv_layers.new(name='BakedUV');o.data.uv_layers.active_index=len(o.data.uv_layers)-1;o.data.uv_layers['BakedUV'].active_render=True
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=0.00001);bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.004,area_weight=.4);bpy.ops.object.mode_set(mode='OBJECT')
# Bake all lighting with the full room still present.
for key,o in joined:
 print('BAKING',key,flush=True)
 size=4096 if key=='desk' else 2048 if key=='room' else 1024
 im=bpy.data.images.new('light_'+key,width=size,height=size,alpha=False,float_buffer=False)
 for m in o.data.materials:
  if not m or not m.use_nodes:continue
  nodes=m.node_tree.nodes
  for n in nodes:n.select=False
  node=nodes.new('ShaderNodeTexImage');node.image=im;node.select=True;nodes.active=node
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 scene.render.bake.use_clear=True;scene.render.bake.margin=10;scene.render.bake.use_selected_to_active=False
 bpy.ops.object.bake(type='COMBINED',uv_layer='BakedUV')
 im.filepath_raw=os.path.join(ROOT,'light_'+key+'.png');im.file_format='PNG';im.save()
 o['bakedMap']=im.name
# Save editable scene with original materials and the bakes included.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'hangar-baked-source.blend'))
for key,o in joined:
 im=bpy.data.images.get(o['bakedMap']);mat=bpy.data.materials.new('Baked '+key);mat.use_nodes=True;n=mat.node_tree.nodes;n.clear();out=n.new('ShaderNodeOutputMaterial');em=n.new('ShaderNodeEmission');tex=n.new('ShaderNodeTexImage');tex.image=im;uv=n.new('ShaderNodeUVMap');uv.uv_map='BakedUV';links=mat.node_tree.links;links.new(uv.outputs[0],tex.inputs[0]);links.new(tex.outputs['Color'],em.inputs[0]);links.new(em.outputs[0],out.inputs[0]);o.data.materials.clear();o.data.materials.append(mat)
 for poly in o.data.polygons:poly.material_index=0
# Exclude authoring lights and camera; the browser uses the exported baked light.
for o in scene.objects:o.select_set(o.type in ['MESH','EMPTY'])
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'../public/hangar/hangar-baked.glb'),export_format='GLB',use_selection=True,export_extras=True,export_image_format='JPEG',export_jpeg_quality=90,export_cameras=False,export_lights=False)
print('BAKE AND EXPORT COMPLETE',flush=True)
