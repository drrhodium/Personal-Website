"""
bake-night.py
Bakes the lighting of hangar-night.blend and exports the browser scene.

Input : hangar-night.blend (from night-shift.py)
Output: ../public/hangar/hangar-baked.glb. KEEP_BLEND=1 also saves hangar-night-baked.blend, with the bakes
        kept beside the original materials.

Each group of objects ("bucket") shares one light atlas on a second UV channel. Printed surfaces (labels,
photographs, paperwork) are baked one by one on their own UVs so their type stays sharp. Reflections are
baked as seen from the scene camera, which is the visitor's seat.

QUALITY=draft|final (default final). Finished atlases are kept in bake-cache/ so an interrupted run resumes;
FRESH=1 ignores them.
REUSE=floor,hangar,equipment,aircraft,fans,prints reuses the newest bake of those parts even though the scene
file changed. Use it when only the office was edited: light in the bay does not depend on the desk. A final bake takes about an hour on two CPU cores and a few minutes on a GPU.
"""
import bpy, os, math, time
import numpy as np, glob
ROOT = os.path.dirname(os.path.abspath(__file__)); os.chdir(ROOT)
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'hangar-night.blend'))
scene = bpy.context.scene
DRAFT = os.environ.get('QUALITY', 'final') == 'draft'
SIZES = {'phone_handset': 512, 'desk': 4096, 'room': 2048, 'shell': 1024, 'hangar': 2048, 'equipment': 1024, 'floor': 2048, 'aircraft': 2048,
         'contact_phone': 1024, 'hobbies_robot': 1024, 'fans': 1024, 'window_blind_left': 1024, 'window_blind_right': 1024}
SECTION_SIZE = 512
scene.cycles.samples = 6 if DRAFT else 32
scene.cycles.use_adaptive_sampling = True; scene.cycles.adaptive_threshold = .02; scene.cycles.adaptive_min_samples = 8
scene.cycles.use_denoising = True
scene.cycles.device = 'CPU'
for kind in ('METAL', 'OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = kind; prefs.get_devices()
        found = [d for d in prefs.devices if d.type == kind]
        if found:
            for d in prefs.devices: d.use = d.type == kind
            scene.cycles.device = 'GPU'; print('GPU:', kind, flush=True); break
    except Exception: pass
bk = scene.render.bake
bk.view_from = 'ACTIVE_CAMERA'; bk.use_clear = True; bk.margin = 2 if DRAFT else 8; bk.use_selected_to_active = False
bk.use_pass_direct = True; bk.use_pass_indirect = True

def has_principled(o):
    return o.type == 'MESH' and any(m and m.use_nodes and any(n.type == 'BSDF_PRINCIPLED' for n in m.node_tree.nodes) for m in o.data.materials)
def image_of(o):
    for m in o.data.materials:
        if m and m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == 'TEX_IMAGE' and n.image: return n.image
    return None
def is_print(o):
    return has_principled(o) and len(o.data.vertices) == 4 and len(o.data.polygons) <= 2 and image_of(o) is not None and len(o.data.uv_layers) > 0
def ancestor(o):
    p = o.parent
    while p:
        if p.get('section'): return p.name
        p = p.parent
    return None
def bake(o, image, uv):
    for m in o.data.materials:
        if not m or not m.use_nodes: continue
        nodes = m.node_tree.nodes
        for n in nodes: n.select = False
        node = nodes.new('ShaderNodeTexImage'); node.image = image; node.select = True; nodes.active = node; node.name = 'BAKE_TARGET'
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='COMBINED', uv_layer=uv)
def baked_material(name, image, uv=None):
    mat = bpy.data.materials.new(name); mat.use_nodes = True; n = mat.node_tree.nodes; n.clear(); links = mat.node_tree.links
    out = n.new('ShaderNodeOutputMaterial'); em = n.new('ShaderNodeEmission'); tex = n.new('ShaderNodeTexImage'); tex.image = image
    if uv:
        u = n.new('ShaderNodeUVMap'); u.uv_map = uv; links.new(u.outputs[0], tex.inputs[0])
    links.new(tex.outputs['Color'], em.inputs[0]); links.new(em.outputs[0], out.inputs[0]); return mat

t0 = time.time()
prints = [o for o in scene.objects if is_print(o)]
buckets = {}
for o in list(scene.objects):
    if not has_principled(o) or o in prints or o.get('standin'): continue
    SHELL = ['part_1', 'office_ceiling', 'office_left', 'office_right']      # barely seen: floor, ceiling, side walls
    key = o.get('bucket') or ancestor(o) or ('shell' if o.name in SHELL else None) or ('room' if o.dimensions.length > 4.5 and o.name not in ['part_45', 'part_46'] else 'desk')
    buckets.setdefault(key, []).append(o)
joined = []
for key, objects in buckets.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = 'baked_' + key; joined.append((key, o))
    old = (o.data.uv_layers.active or o.data.uv_layers[0]).name if len(o.data.uv_layers) else None
    if old:      # original mapping stays explicit while the second UV channel is active
        for m in o.data.materials:
            if not m or not m.use_nodes: continue
            uv = m.node_tree.nodes.new('ShaderNodeUVMap'); uv.uv_map = old
            for node in m.node_tree.nodes:
                if node.type == 'TEX_IMAGE' and not node.inputs['Vector'].is_linked: m.node_tree.links.new(uv.outputs['UV'], node.inputs['Vector'])
    o.data.uv_layers.new(name='BakedUV'); o.data.uv_layers.active_index = len(o.data.uv_layers) - 1; o.data.uv_layers['BakedUV'].active_render = True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.00001)
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.003, area_weight=.4); bpy.ops.object.mode_set(mode='OBJECT')
print('PREPARED %d buckets, %d prints in %.0fs' % (len(joined), len(prints), time.time() - t0), flush=True)

CACHE = os.path.join(ROOT, 'bake-cache' + ('-draft' if DRAFT else '')); os.makedirs(CACHE, exist_ok=True)
REUSE = [k for k in os.environ.get('REUSE', '').split(',') if k]
REBAKE = [k for k in os.environ.get('REBAKE', '').split(',') if k]      # printed surfaces (by object name) to bake again despite REUSE=prints
_src = os.stat(os.path.join(ROOT, 'hangar-night.blend')); STAMP = '%x' % (int(_src.st_mtime) ^ _src.st_size)   # a rebuilt scene never reuses old bakes
TILE = int(os.environ.get('TILE', 2048))      # an atlas larger than this is baked in tiles, which keeps memory within reach of a laptop or a small server
def bake_atlas(o, name, size):
    """Bake o's BakedUV atlas at size x size. Finished atlases are kept in bake-cache/ so an interrupted run resumes."""
    path = os.path.join(CACHE, '%s.%s.png' % (name, STAMP)); key = name.replace('light_', '', 1)
    if key in REUSE:      # this part of the scene has not changed: take its newest bake, whatever scene it came from
        old = sorted(glob.glob(os.path.join(CACHE, name + '.*png')), key=os.path.getmtime)
        if old: im = bpy.data.images.load(old[-1]); im.name = name; im.pack(); return im, True
    if os.path.exists(path) and not os.environ.get('FRESH'):
        im = bpy.data.images.load(path); im.name = name; im.pack(); return im, True
    if size <= TILE:
        im = bpy.data.images.new(name, width=size, height=size, alpha=False, float_buffer=False); bake(o, im, 'BakedUV')
    else:
        n = size // TILE; uv = o.data.uv_layers['BakedUV']; count = len(uv.data)
        base = np.empty(count * 2, dtype=np.float32); uv.data.foreach_get('uv', base); base = base.reshape(-1, 2)
        full = np.zeros((size, size, 4), dtype=np.float32); buf = np.empty(TILE * TILE * 4, dtype=np.float32)
        for j in range(n):
            for i in range(n):
                uv.data.foreach_set('uv', (base * n - np.array([i, j], dtype=np.float32)).ravel()); o.data.update()
                tile = bpy.data.images.new('%s_tile' % name, width=TILE, height=TILE, alpha=False, float_buffer=False); bake(o, tile, 'BakedUV')
                tile.pixels.foreach_get(buf); full[j * TILE:(j + 1) * TILE, i * TILE:(i + 1) * TILE] = buf.reshape(TILE, TILE, 4)
                for m in o.data.materials:
                    if m and m.use_nodes:
                        for node in [x for x in m.node_tree.nodes if x.type == 'TEX_IMAGE' and x.image == tile]: m.node_tree.nodes.remove(node)
                bpy.data.images.remove(tile); print('  tile %d,%d of %s' % (i, j, name), flush=True)
        uv.data.foreach_set('uv', base.ravel()); o.data.update()
        im = bpy.data.images.new(name, width=size, height=size, alpha=False, float_buffer=False); im.pixels.foreach_set(full.ravel()); del full
    im.filepath_raw = path; im.file_format = 'PNG'; im.save(); im.pack(); return im, False
# The blinds' real curtains are modelled fully lowered; stand-ins hang where they rest. Everything else is baked
# with the stand-ins in place, and the curtains are baked on their own.
standins = [o for o in scene.objects if o.get('standin') and o.type == 'MESH']
curtains = [o for key, o in joined if key.startswith('window_blind')]
def stage(blinds):
    for o in standins: o.hide_render = blinds
    for o in curtains: o.hide_render = not blinds
for key, o in joined:
    size = SIZES.get(key, SECTION_SIZE); stage(key.startswith('window_blind'))
    if DRAFT: size //= 8
    t = time.time(); im, cached = bake_atlas(o, 'light_' + key, size); o['bakedMap'] = im.name
    print('BAKED %s %d in %.0fs%s (total %.0fs)' % (key, size, time.time() - t, ' from cache' if cached else '', time.time() - t0), flush=True)
stage(False)
for i, o in enumerate(prints):
    src = image_of(o); w, h = src.size; k = min(1.0, 1024 / max(w, h)); w = max(32, int(w * k) // (8 if DRAFT else 1)); h = max(32, int(h * k) // (8 if DRAFT else 1))
    tag = o.name.replace(' ', '_'); path = os.path.join(CACHE, 'print_%s.%s.png' % (tag, STAMP)); kept = os.path.join(CACHE, 'print_%s.png' % tag)
    if 'prints' in REUSE and os.path.exists(kept) and tag not in REBAKE:
        im = bpy.data.images.load(kept); im.name = 'print_%02d' % i
    elif os.path.exists(path) and not os.environ.get('FRESH'):
        im = bpy.data.images.load(path); im.name = 'print_%02d' % i
    else:
        im = bpy.data.images.new('print_%02d' % i, width=w, height=h, alpha=False, float_buffer=False)
        bake(o, im, (o.data.uv_layers.active or o.data.uv_layers[0]).name); im.filepath_raw = path; im.file_format = 'PNG'; im.save()
        import shutil; shutil.copy(path, kept)
    im.pack(); o['bakedMap'] = im.name
print('BAKED %d prints (total %.0fs)' % (len(prints), time.time() - t0), flush=True)
if os.environ.get('KEEP_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'hangar-night-baked.blend'))

for key, o in joined:
    mat = baked_material('Baked ' + key, bpy.data.images[o['bakedMap']], 'BakedUV'); o.data.materials.clear(); o.data.materials.append(mat)
    for poly in o.data.polygons: poly.material_index = 0
    # the bake atlas becomes the only UV channel the browser needs
    for layer in [l for l in o.data.uv_layers if l.name != 'BakedUV']: o.data.uv_layers.remove(layer)
for i, o in enumerate(prints):
    mat = baked_material('Baked print %02d' % i, bpy.data.images[o['bakedMap']]); o.data.materials.clear(); o.data.materials.append(mat)
for o in curtains: o.hide_render = False
for o in scene.objects: o.select_set(o.type in ['MESH', 'EMPTY'] and not o.get('standin'))
out = os.environ.get('OUT', os.path.join(ROOT, '../public/hangar/hangar-baked.glb'))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_extras=True, export_image_format='WEBP',
                          export_image_quality=88, export_cameras=False, export_lights=False, export_apply=True, export_yup=True, export_normals=False)
print('BAKE AND EXPORT COMPLETE in %.0fs' % (time.time() - t0), flush=True)
