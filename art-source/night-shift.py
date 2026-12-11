"""
night-shift.py
Rebuilds the scene as a late shift in the MRO office.

Input : hangar-refined.blend   (the modelled desk and room, unchanged)
Output: hangar-night.blend     (new hangar bay, airliners, extra desk props, night lighting)

Run:  blender -b -P night-shift.py     (or: python night-shift.py with the bpy module)
Then: bake-night.py, which bakes the lighting and exports public/hangar/hangar-baked.glb

Scene scale: 1 unit = 0.2 m (the desk is 10 units = 2 m wide). Blender axes: X right, Y away from the
visitor, Z up. The hangar is modelled in metres through P()/the Builder and scaled by M = 5.
"""
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'hangar-refined.blend'))
scene = bpy.context.scene
random.seed(4)

M = 5.0            # scene units per metre
FLOOR = -17.0      # hangar floor, scene units (the office sits on a mezzanine 3.4 m above it)
WALL_Y = 2.95      # outer face of the office wall

# ----------------------------------------------------------------------------- clean-up
OLD = ['hangar back wall', 'hangar apron', 'structural upright', 'roof rib', 'wall purlin', 'aircraft fuselage',
       'cockpit glazing', 'windscreen divider', 'swept wing', 'engine nacelle', 'engine intake', 'engine cone',
       'fan blade', 'cabin window', 'main gear', 'main wheel', 'tail fin', 'nose gear', 'nose wheel', 'apron lane',
       'access step', 'tool trolley', 'trolley handle', 'bay sign']
for o in list(scene.objects):
    if o.type == 'LIGHT' or any(o.name == n or o.name.startswith(n + '.') for n in OLD):
        bpy.data.objects.remove(o, do_unlink=True)
# Painted-on contact shadows from the first procedural pass. Real shadows are baked instead.
for o in list(scene.objects):
    if o.type == 'MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name in \
            ['Material_%d' % i for i in range(74, 81)]:
        bpy.data.objects.remove(o, do_unlink=True)

for name in ('part_10', 'part_15', 'window latch'):
    o = bpy.data.objects.get(name)
    if o: bpy.data.objects.remove(o, do_unlink=True)
# Photo ID: head-and-shoulders crop at the portrait's natural proportions
for n in bpy.data.objects['part_189'].data.materials[0].node_tree.nodes:
    if n.type == 'MAPPING': n.inputs['Scale'].default_value = (.34, .2587, 1); n.inputs['Location'].default_value = (.30, .3713, 0)

# ----------------------------------------------------------------------------- materials
def principled(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

def mat(name, c, metal=0.0, rough=0.5, emit=None, strength=0.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = principled(m)
    p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if emit:
        p.inputs['Emission Color'].default_value = (*emit, 1); p.inputs['Emission Strength'].default_value = strength
    if coat: p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .08
    return m

def emission(name, c, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear()
    out = n.new('ShaderNodeOutputMaterial'); e = n.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = strength
    m.node_tree.links.new(e.outputs[0], out.inputs[0]); return m

# The unlit printed labels of the first pass glow in a dark room. Make them ordinary printed surfaces so the
# lamp lights them; bake-night.py bakes each one at its own resolution so the type stays crisp.
for m in bpy.data.materials:
    if not m.use_nodes or m.name == 'Material_38': continue      # 38 is the live monitor
    nodes = m.node_tree.nodes; links = m.node_tree.links
    if any(n.type == 'BSDF_PRINCIPLED' for n in nodes): continue
    tex = next((n for n in nodes if n.type == 'TEX_IMAGE'), None)
    if not tex: continue
    out = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL')
    p = nodes.new('ShaderNodeBsdfPrincipled'); p.inputs['Roughness'].default_value = .62
    links.new(tex.outputs['Color'], p.inputs['Base Color'])
    for l in list(out.inputs['Surface'].links): links.remove(l)
    links.new(p.outputs['BSDF'], out.inputs['Surface'])

M_white = mat('Aircraft white', (.80, .81, .80), 0, .22, coat=.6)
M_belly = mat('Aircraft belly grey', (.42, .44, .46), 0, .3, coat=.4)
M_blue = mat('Livery blue', (.02, .09, .26), 0, .24, coat=.6)
M_teal = mat('Livery teal', (.02, .20, .22), 0, .24, coat=.6)
M_glass = mat('Cockpit glass', (.012, .016, .022), 0, .05)
M_alloy = mat('Polished alloy', (.62, .63, .64), 1, .16)
M_tit = mat('Fan titanium', (.28, .29, .31), 1, .34)
M_blade = mat('Fan blade', (.74, .76, .79), .15, .42)
M_spinner = mat('Fan spinner', (.05, .052, .058), .2, .32, coat=.3)
M_dark = mat('Dark metal', (.035, .037, .04), .6, .45)
M_rubber = mat('Tyre rubber', (.014, .014, .015), 0, .8)
M_strut = mat('Gear steel', (.55, .56, .57), 1, .3)
M_line = mat('Panel line', (.20, .21, .23), 0, .5)
M_floor = mat('Epoxy floor', (.36, .38, .39), 0, .16)
M_wallp = mat('Hangar wall panel', (.60, .62, .63), 0, .55)
M_walld = mat('Hangar wall dado', (.16, .19, .22), 0, .5)
M_steel = mat('Roof steel', (.10, .12, .15), .3, .5)
M_yellow = mat('Safety yellow paint', (.72, .42, .02), 0, .42)
M_red = mat('Tool chest red', (.42, .03, .025), 0, .3, coat=.3)
M_grey = mat('Equipment grey', (.33, .35, .36), .2, .45)
M_alu = mat('Stair aluminium', (.52, .54, .55), .9, .42)
M_orange = mat('Cone orange', (.85, .16, .02), 0, .5)
M_tape = mat('Cone band', (.8, .8, .78), 0, .5)
M_door = mat('Hangar door', (.44, .47, .50), .1, .5)
M_sign = mat('Sign white', (.78, .78, .74), 0, .6)
M_night = emission('Night sky glazing', (.015, .03, .07), 1.0)
M_led = emission('High bay LED', (.86, .93, 1.0), 14.0)
M_ledhouse = mat('High bay housing', (.05, .05, .055), .5, .5)

# Floor: slightly uneven polish and tone, plus painted lines added as geometry.
def floor_nodes(m):
    n = m.node_tree.nodes; l = m.node_tree.links; p = principled(m)
    co = n.new('ShaderNodeTexCoord'); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .035
    no.inputs['Detail'].default_value = 6; no.inputs['Roughness'].default_value = .62
    l.new(co.outputs['Object'], no.inputs['Vector'])
    r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value = .3; r.inputs[2].default_value = .75
    r.inputs[3].default_value = .09; r.inputs[4].default_value = .30
    l.new(no.outputs['Fac'], r.inputs[0]); l.new(r.outputs[0], p.inputs['Roughness'])
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.inputs[6].default_value = (.31, .33, .34, 1)
    mix.inputs[7].default_value = (.40, .42, .43, 1); l.new(no.outputs['Fac'], mix.inputs[0])
    l.new(mix.outputs[2], p.inputs['Base Color'])
floor_nodes(M_floor)

# ----------------------------------------------------------------------------- mesh builder
class Builder:
    """Collects geometry per material and emits one object per material, tagged with a bake bucket."""
    def __init__(self, name, bucket, parent=None):
        self.name = name; self.bucket = bucket; self.parts = {}; self.parent = parent; self.smooth = set()
    def bm(self, m):
        if m.name not in self.parts: self.parts[m.name] = (m, bmesh.new())
        return self.parts[m.name][1]
    def box(self, m, centre, size, rot=None):
        mx = Matrix.Translation(Vector(centre))
        if rot is not None: mx = mx @ rot.to_matrix().to_4x4()
        mx = mx @ Matrix.Diagonal((*size, 1))
        bmesh.ops.create_cube(self.bm(m), size=1, matrix=mx)
    def beam(self, m, a, b, w, h=None):
        a = Vector(a); b = Vector(b); d = b - a; h = h or w
        q = d.to_track_quat('Z', 'Y')
        mx = Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((w, h, d.length, 1))
        bmesh.ops.create_cube(self.bm(m), size=1, matrix=mx)
    def cyl(self, m, a, b, r, r2=None, seg=20, smooth=True):
        a = Vector(a); b = Vector(b); d = b - a
        mx = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        res = bmesh.ops.create_cone(self.bm(m), cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2,
                                    depth=d.length, matrix=mx)
        if smooth:
            for v in res['verts']:
                for f in v.link_faces:
                    if len(f.verts) == 4: f.smooth = True
    def loft(self, m, rings, close_start=False, close_end=False, flip=False, smooth=True):
        """rings: list of equal-length lists of points."""
        bm = self.bm(m); vr = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings]; n = len(rings[0])
        for i in range(len(vr) - 1):
            for j in range(n):
                q = [vr[i][j], vr[i][(j + 1) % n], vr[i + 1][(j + 1) % n], vr[i + 1][j]]
                if flip: q.reverse()
                try:
                    f = bm.faces.new(q); f.smooth = smooth
                except ValueError: pass
        for ring, on, rev in ((vr[0], close_start, False), (vr[-1], close_end, True)):
            if on:
                q = list(ring)
                if rev != flip: q.reverse()
                try: bm.faces.new(q)
                except ValueError: pass
    def quad(self, m, pts, smooth=False):
        bm = self.bm(m)
        try:
            f = bm.faces.new([bm.verts.new(Vector(p)) for p in pts]); f.smooth = smooth
        except ValueError: pass
    def grid(self, m, rows, smooth=True, flip=False):
        """rows: 2D list of points, faces between neighbours (no wrap)."""
        bm = self.bm(m); v = [[bm.verts.new(Vector(p)) for p in r] for r in rows]
        for i in range(len(v) - 1):
            for j in range(len(v[0]) - 1):
                q = [v[i][j], v[i][j + 1], v[i + 1][j + 1], v[i + 1][j]]
                if flip: q.reverse()
                try:
                    f = bm.faces.new(q); f.smooth = smooth
                except ValueError: pass
    def finish(self, extra=None):
        out = []
        for key, (m, bm) in self.parts.items():
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            me = bpy.data.meshes.new(self.name + ' ' + key); bm.to_mesh(me); bm.free(); me.materials.append(m)
            o = bpy.data.objects.new(self.name + ' ' + key, me); scene.collection.objects.link(o)
            o['bucket'] = self.bucket
            if self.parent: o.parent = self.parent
            if extra:
                for k, v in extra.items(): o[k] = v
            out.append(o)
        return out

def P(x, y, z):
    """Hangar metres (x right, y away from the office wall, z above the hangar floor) to scene units."""
    return Vector((x * M, WALL_Y + y * M, FLOOR + z * M))

# ----------------------------------------------------------------------------- airliner
def airliner(B, T, fin_paint, cowl_paint, detail=True, FAN=None):
    """A generic single-aisle twinjet, about 37.6 m long. Aircraft frame in metres: x forward (nose tip at 0),
    y to the aircraft's left, z up, fuselage centreline at z = 0. T maps that frame to scene units."""
    L = 37.6; R = 1.98; NOSE = 5.6; TAIL0 = 23.5
    def fus(s):
        if s < NOSE:
            t = max(s / NOSE, 1e-4); r = R * (1 - (1 - t) ** 1.75) ** .6; zc = -.62 * (1 - t) ** 2.2
        elif s > TAIL0:
            u = (s - TAIL0) / (L - TAIL0); r = R * (1 - .9 * u ** 1.7); zc = 1.25 * u ** 1.6
        else: r = R; zc = 0
        return r, zc
    tp = lambda x, y, z: T @ Vector((x, y, z))
    # fuselage
    st = [i * .1 for i in range(1, int(NOSE / .1) + 1)] + [NOSE + i * 1.2 for i in range(1, 15)]
    st = [s for s in st if s < TAIL0] + [TAIL0 + i * .47 for i in range(0, 31)]
    SEG = 72
    def ring(s):
        r, zc = fus(s); return [(-s, r * math.sin(a), zc + r * math.cos(a)) for a in [2 * math.pi * j / SEG for j in range(SEG)]]
    # split paint by angle: white above, grey belly below
    bmw = B.bm(M_white); bmb = B.bm(M_belly)
    rings = [ring(s) for s in st]
    tipr, tipz = fus(0.0001)
    for bm, sel in ((bmw, lambda j: True),):      # one paint colour all round: a grey chin read as a mouth from the office
        vr = [[bm.verts.new(tp(*p)) for p in rg] for rg in rings]
        tip = bm.verts.new(tp(0, 0, -.62))
        for j in range(SEG):
            if sel(j):
                try:
                    f = bm.faces.new([tip, vr[0][(j + 1) % SEG], vr[0][j]]); f.smooth = True
                except ValueError: pass
        for i in range(len(vr) - 1):
            for j in range(SEG):
                if sel(j):
                    f = bm.faces.new([vr[i][j], vr[i][(j + 1) % SEG], vr[i + 1][(j + 1) % SEG], vr[i + 1][j]]); f.smooth = True
        if bm is bmw:
            bm.faces.new(list(reversed(vr[-1])))
    # windscreen and side windows, projected onto the nose so the edges stay crisp
    def solve(y, z):
        lo, hi = .02, NOSE
        for _ in range(40):
            mid = (lo + hi) / 2; r, zc = fus(mid)
            if r * r - y * y - (z - zc) ** 2 > 0: hi = mid
            else: lo = mid
        return (lo + hi) / 2
    def pane(m, c, side, lift=.012, nu=10, nv=8):
        rows = []
        for i in range(nv + 1):
            v = i / nv; row = []
            for j in range(nu + 1):
                u = j / nu
                y = (c[0][0] * (1 - u) + c[3][0] * u) * (1 - v) + (c[1][0] * (1 - u) + c[2][0] * u) * v
                z = (c[0][1] * (1 - u) + c[3][1] * u) * (1 - v) + (c[1][1] * (1 - u) + c[2][1] * u) * v
                s = solve(y, z); r, zc = fus(s); k = 1 + lift / max(r, .2)
                row.append(tp(-s + lift * .7, side * y * k, zc + (z - zc) * k))
            rows.append(row)
        B.grid(m, rows, flip=side < 0)
    for side in (1, -1):
        # kept below the crown of the nose: the windscreen is a band, not a visor
        pane(M_glass, [(.05, .44), (.05, .90), (.72, .86), (.76, .40)], side)
        pane(M_glass, [(.82, .40), (.78, .85), (1.18, .76), (1.22, .37)], side)
        pane(M_glass, [(1.28, .37), (1.24, .75), (1.47, .62), (1.51, .42)], side)
    # surface helpers for windows and door outlines along the cabin
    def surf(s, z, side, lift=.012):
        r, zc = fus(s); y = math.sqrt(max(r * r - (z - zc) ** 2, 0)) + lift; return tp(-s, side * y, z)
    if detail:
        for side in (1, -1):
            s = 6.7
            while s < 30.4:
                if not (15.2 < s < 16.3):
                    q = [surf(s, .46, side), surf(s + .2, .46, side), surf(s + .2, .72, side), surf(s, .72, side)]
                    B.quad(M_glass, q if side > 0 else list(reversed(q)))
                s += .533
            for s0, s1, z0, z1 in ((5.25, 6.1, -.8, 1.12), (31.0, 31.85, -.75, 1.12), (15.45, 16.0, -.1, .95)):
                zs = [z0 + (z1 - z0) * i / 8 for i in range(9)]
                for sa in (s0, s1):
                    rows = [[surf(sa - .018, z, side), surf(sa + .018, z, side)] for z in zs]; B.grid(M_line, rows, flip=side > 0)
                for za in (z0, z1):
                    ss = [s0 + (s1 - s0) * i / 4 for i in range(5)]
                    rows = [[surf(s_, za - .018, side), surf(s_, za + .018, side)] for s_ in ss]; B.grid(M_line, rows, flip=side < 0)
    # lifting surfaces
    def airfoil(le, chord, t, nvec, n=14):
        """Closed loop of points for a section. le: leading-edge point, chord along -x, thickness along nvec."""
        le = Vector(le); nvec = Vector(nvec).normalized(); pts = []
        xs = [(1 - math.cos(math.pi * i / n)) / 2 for i in range(n + 1)]
        th = lambda x: 5 * t * (.2969 * math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4)
        for x in reversed(xs): pts.append(le + Vector((-x * chord, 0, 0)) + nvec * (th(x) * chord + .012 * chord * math.sin(math.pi * x)))
        for x in xs[1:-1]: pts.append(le + Vector((-x * chord, 0, 0)) - nvec * (th(x) * chord * .8))
        return pts
    def surface(m, secs, mirror=True):
        for side in ((1, -1) if mirror else (1,)):
            rings = []
            for le, c, t, nv in secs:
                pts = airfoil((le[0], le[1] * side, le[2]), c, t, (nv[0], nv[1] * side, nv[2]))
                rings.append([T @ p for p in pts])
            B.loft(m, rings, close_start=True, close_end=True, flip=side > 0)
    up = (0, 0, 1)
    surface(M_white, [((-11.5, 1.5, -1.38), 7.4, .14, up), ((-14.5, 6.3, -.98), 4.0, .12, up), ((-20.2, 16.6, -.08), 1.65, .10, up),
                      ((-20.7, 17.25, .10), 1.4, .10, (0, -.5, .87)), ((-21.25, 17.62, .9), 1.05, .09, (0, -.94, .34)),
                      ((-22.0, 17.82, 2.3), .5, .08, (0, -1, .1))])
    surface(M_white, [((-31.4, .5, 1.25), 3.7, .10, up), ((-35.0, 6.2, 1.85), 1.35, .09, up)])
    surface(fin_paint, [((-29.2, 0, 1.7), 6.3, .10, (0, 1, 0)), ((-34.4, 0, 7.95), 2.0, .09, (0, 1, 0))], mirror=False)
    # belly fairing and flap-track fairings
    def ellipsoid(m, c, rad, nu=16, nv=10):
        rows = []
        for i in range(nv + 1):
            a = math.pi * i / nv
            rows.append([tp(c[0] + rad[0] * math.cos(a), c[1] + rad[1] * math.sin(a) * math.cos(b), c[2] + rad[2] * math.sin(a) * math.sin(b))
                         for b in [2 * math.pi * j / nu for j in range(nu + 1)]])
        B.grid(m, rows)
    ellipsoid(M_belly, (-15.8, 0, -1.55), (5.6, 2.1, .85))
    for side in (1, -1):
        for y in (4.2, 8.6, 12.6):
            ellipsoid(M_white, (-17.2 - (y - 4) * .52, y * side, -1.5 + (y - 1.5) * .088), (1.9 - y * .04, .2, .3), 10, 8)
    # engines
    for side in (1, -1):
        cx, cy, cz = -10.5, 5.75 * side, -2.02
        def rev(m, prof, seg=36, flip=False):
            B.loft(m, [[tp(cx - x, cy + r * math.sin(a), cz + r * math.cos(a)) for a in [2 * math.pi * j / seg for j in range(seg)]] for x, r in prof], flip=flip)
        rev(M_alloy, [(.06, .93), (0, .99), (.02, 1.045), (.16, 1.10)])
        rev(cowl_paint, [(.16, 1.10), (.55, 1.17), (1.4, 1.21), (2.5, 1.14), (3.25, .97), (3.25, .9)])
        rev(M_dark, [(.06, .93), (.9, .95)], flip=True)
        rev(M_dark, [(3.25, .9), (3.0, .86)], flip=True)
        rev(M_tit, [(3.0, .72), (4.1, .56), (4.65, .43), (4.65, .37)])
        rev(M_dark, [(4.4, .30), (5.35, .02)])
        rev(M_dark, [(.9, .95), (.9, .28)], flip=True)                      # fan face
        rev(M_spinner, [(.32, .01), (.5, .13), (.9, .29)])                  # spinner
        if detail:
            # Fan: 18 wide-chord blades, swept and twisted, with the dark of the engine showing between them.
            # They bake on their own atlas (bucket 'fans') so the blades stay distinct at the size they are seen.
            NB = 18
            for i in range(NB):
                a0 = 2 * math.pi * i / NB; rows = []
                for k in range(7):
                    f = k / 6; r = .19 + (.925 - .19) * f
                    sweep = a0 + .30 * f ** 1.6                       # the tip leads the root
                    half = (.16 - .054 * f ** .6)                          # chord as an angle: about two thirds of the pitch, so the dark shows between blades
                    lean = .15 - .05 * f                              # leading edge sits forward of the trailing edge
                    le = sweep + half; te = sweep - half
                    rows.append([tp(cx - .62 + lean, cy + r * math.sin(le), cz + r * math.cos(le)),
                                 tp(cx - .62 + lean * .5, cy + r * math.sin(sweep), cz + r * math.cos(sweep)),
                                 tp(cx - .62 - lean * .4, cy + r * math.sin(te), cz + r * math.cos(te))])
                FAN.grid(M_blade, rows)
            # spinner with the painted swirl that shows the fan turning
            for k in range(26):
                f0 = k / 26; f1 = (k + 1) / 26
                def sp(f, d):
                    x = .34 + .5 * f; r = .03 + .245 * f ** .8 + .004; a = 5.2 * f + d
                    return tp(cx - x, cy + r * math.sin(a), cz + r * math.cos(a))
                FAN.quad(M_white, [sp(f0, 0), sp(f1, 0), sp(f1, .5), sp(f0, .5)])
        B.box(cowl_paint, tp(cx - 2.6, cy, cz + 1.28), (5.6 * T.to_scale()[0], .34 * T.to_scale()[0], .75 * T.to_scale()[0]), rot=T.to_quaternion())
    # landing gear
    def wheel(x, y, z, r, w):
        B.cyl(M_rubber, tp(x, y - w / 2, z), tp(x, y + w / 2, z), r * T.to_scale()[0], seg=24)
        B.cyl(M_alloy, tp(x, y - w / 2 - .01, z), tp(x, y + w / 2 + .01, z), r * .52 * T.to_scale()[0], seg=16)
    G = -3.78; sc = T.to_scale()[0]
    B.cyl(M_strut, tp(-5.07, 0, -1.6), tp(-5.07, 0, G + .38), .085 * sc)
    B.cyl(M_strut, tp(-5.07, -.3, G + .38), tp(-5.07, .3, G + .38), .05 * sc)
    for y in (-.26, .26): wheel(-5.07, y, G + .38, .38, .2)
    for y in (-.33, .33): B.box(M_white, tp(-5.0, y, -2.35), (1.5 * sc, .03 * sc, .7 * sc), rot=T.to_quaternion())
    for side in (1, -1):
        B.cyl(M_strut, tp(-17.6, 3.8 * side, -1.2), tp(-17.6, 3.8 * side, G + .57), .13 * sc)
        B.cyl(M_strut, tp(-17.6, 3.8 * side, -1.3), tp(-17.6, 2.4 * side, -1.45), .07 * sc)
        B.cyl(M_strut, tp(-17.6, 3.2 * side, G + .57), tp(-17.6, 4.4 * side, G + .57), .07 * sc)
        for y in (3.36, 4.24): wheel(-17.6, y * side, G + .57, .57, .42)

# ----------------------------------------------------------------------------- hangar bay
H = Builder('hangar', 'hangar')
W = 44.0; D = 86.0; ROOF = 17.5      # half width, depth, underside of roof steel (metres)
F = Builder('hangar floor', 'floor')
F.quad(M_floor, [P(-W, 0, 0), P(W, 0, 0), P(W, D, 0), P(-W, D, 0)])
F.finish()
def line(a, b, w=.12, m=M_yellow):
    a = Vector(a[:2]); b = Vector(b[:2]); d = (b - a); n = Vector((-d.y, d.x)).normalized() * w / 2
    H.quad(m, [P(*(a + n), .012), P(*(b + n), .012), P(*(b - n), .012), P(*(a - n), .012)])
# office building face under and around the window
# side walls, far door
for sx in (-1, 1):
    H.box(M_walld, P(sx * W, D / 2, 1.5), (.3 * M, D * M, 3 * M))
    H.box(M_wallp, P(sx * (W + .02), D / 2, ROOF / 2 + 2), (.3 * M, D * M, (ROOF + 4) * M))
    for z in [3 + i * 1.2 for i in range(13)]:
        H.box(M_line, P(sx * (W - .17), D / 2, z), (.03 * M, D * M, .035 * M))
    for y in [i * 6 for i in range(1, 15)]:
        H.beam(M_steel, P(sx * (W - .45), y, 0), P(sx * (W - .45), y, ROOF + 1.2), .34 * M, .5 * M)
# door wall: six leaves with ribs and a clerestory band showing the night outside
H.box(M_wallp, P(0, D + .05, ROOF + 2.3), (2 * W * M, .3 * M, 4.6 * M))
for i in range(6):
    x0 = -W + i * (2 * W / 6); xc = x0 + W / 6; off = (.35 if i % 2 else 0)
    H.box(M_door, P(xc, D - off, 6.4), ((2 * W / 6 - .1) * M, .2 * M, 12.8 * M))
    H.box(M_night, P(xc, D - off - .12, 13.9), ((2 * W / 6 - 1.2) * M, .06 * M, 1.5 * M))
    H.box(M_door, P(xc, D - off, 14.9), ((2 * W / 6 - .1) * M, .2 * M, .5 * M))
    for z in [1.0 + k * 1.15 for k in range(11)]:
        H.box(M_line, P(xc, D - off - .11, z), ((2 * W / 6 - .1) * M, .03 * M, .05 * M))
    H.box(M_steel, P(x0 + .05, D - off - .12, 7.6), (.14 * M, .1 * M, 15.2 * M))
H.box(M_yellow, P(0, D - .55, .45), (2 * W * M, .12 * M, .9 * M))
# roof: trusses across the span, purlins, deck
H.box(M_steel, P(0, D / 2, ROOF + 2.35), (2 * W * M, D * M, .1 * M))
for y in [i * 6 for i in range(1, 15)]:
    H.beam(M_steel, P(-W, y, ROOF), P(W, y, ROOF), .26 * M, .3 * M)
    H.beam(M_steel, P(-W, y, ROOF + 2.0), P(W, y, ROOF + 2.0), .26 * M, .26 * M)
    n = 22
    for k in range(n):
        xa = -W + k * 2 * W / n; xb = xa + 2 * W / n
        a, b = (P(xa, y, ROOF), P(xb, y, ROOF + 2.0)) if k % 2 == 0 else (P(xa, y, ROOF + 2.0), P(xb, y, ROOF))
        H.beam(M_steel, a, b, .11 * M)
        H.beam(M_steel, P(xa, y, ROOF), P(xa, y, ROOF + 2.0), .09 * M)
for x in [-W + 4 + i * 8 for i in range(11)]:
    H.beam(M_steel, P(x, 0, ROOF + 2.15), P(x, D, ROOF + 2.15), .16 * M, .2 * M)
# high-bay LED fittings
LED = Builder('hangar lights', 'hangar')
for y in [3 + i * 6 for i in range(14)]:
    for x in [-36 + i * 9 for i in range(9)]:
        LED.cyl(M_ledhouse, P(x, y, ROOF - .55), P(x, y, ROOF - .25), .36 * M, .2 * M, seg=14)
        LED.cyl(M_led, P(x, y, ROOF - .58), P(x, y, ROOF - .55), .31 * M, seg=14, smooth=False)
        LED.beam(M_ledhouse, P(x, y, ROOF - .25), P(x, y, ROOF), .03 * M)
LED.finish()
E_ = Builder('crane', 'equipment')
# overhead travelling crane
cy = 31.0
for dy in (-1.1, 1.1):
    E_.beam(M_yellow, P(-W + .8, cy + dy, ROOF - 2.6), P(W - .8, cy + dy, ROOF - 2.6), .55 * M, 1.25 * M)
for sx in (-1, 1):
    E_.box(M_yellow, P(sx * (W - 1.0), cy, ROOF - 2.3), (.7 * M, 4.2 * M, .9 * M))
    E_.beam(M_steel, P(sx * (W - 1.0), 0, ROOF - 3.1), P(sx * (W - 1.0), D, ROOF - 3.1), .3 * M, .45 * M)
    for y in [i * 6 for i in range(1, 15)]:
        E_.box(M_steel, P(sx * (W - .75), y, ROOF - 3.25), (.9 * M, .4 * M, .3 * M))
E_.box(M_grey, P(9, cy, ROOF - 2.2), (2.2 * M, 2.6 * M, 1.1 * M))
E_.cyl(M_dark, P(9, cy - .9, ROOF - 2.9), P(9, cy + .9, ROOF - 2.9), .32 * M)
E_.beam(M_dark, P(9, cy, ROOF - 2.9), P(9, cy, ROOF - 5.4), .04 * M)
E_.box(M_yellow, P(9, cy, ROOF - 5.6), (.45 * M, .3 * M, .55 * M))
E_.finish()
# floor markings (hangar metres on the floor plane)
NOSE = Vector((-4.6, 18.5)); HEAD = math.radians(19)          # nose tip position and yaw of the main aircraft
fwd = Vector((-math.sin(HEAD), -math.cos(HEAD))); left = Vector((-fwd.y, fwd.x))
ac = lambda s, y: NOSE - fwd * s + left * y                    # aircraft station/lateral to floor plan
line(ac(-4, 0), ac(44, 0), .15)
for s in (5.07, 17.6):
    line(ac(s, -1.2), ac(s, 1.2), .15)
box = [ac(-3, -21), ac(-3, 21), ac(41, 21), ac(41, -21)]
for i in range(4): line(box[i], box[(i + 1) % 4], .1, M_red)
for x in (-30, -15, 15, 30): line((x, 62), (x, D - 1), .12, M_sign)
line((-W + 3, 3.2), (W - 3, 3.2), .12); line((-W + 3, 3.2), (-W + 3, D - 2), .12); line((W - 3, 3.2), (W - 3, D - 2), .12)
# bay sign on the side wall, facing the office
def text(body, loc, size, m, rot, bucket='hangar', extrude=.002):
    c = bpy.data.curves.new(body, 'FONT'); c.body = body; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = extrude
    o = bpy.data.objects.new('sign ' + body, c); scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    o.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o['bucket'] = bucket; return o
text('BAY 04', P(W - .2, 44, 11.5), 2.6 * M, M_steel, (math.pi / 2, 0, -math.pi / 2))
text('BAY 04', P(-W + .2, 50, 11.5), 2.6 * M, M_steel, (math.pi / 2, 0, math.pi / 2))
text('04', P(-19, D - .25, 8.2), 5.2 * M, M_wallp, (math.pi / 2, 0, 0))
E = Builder('equipment', 'equipment')
# ground equipment around the nose
def stairs(o, yaw, top=3.2, width=1.3):
    """Mobile access steps. o: floor plan position of the platform centre, stairs descend along local -x."""
    R_ = Matrix.Rotation(yaw, 3, 'Z'); Q = R_.to_quaternion()
    L_ = lambda x, y, z: P(o[0] + (R_ @ Vector((x, y, 0))).x, o[1] + (R_ @ Vector((x, y, 0))).y, z)
    E.box(M_alu, L_(0, 0, top - .04), (1.5 * M, width * M, .08 * M), rot=Q)
    run = top * 1.25; n = 15
    for i in range(n):
        t = (i + .5) / n; E.box(M_alu, L_(-.75 - t * run, 0, top - t * top - .02), (.27 * M, (width - .1) * M, .04 * M), rot=Q)
    for y in (-width / 2, width / 2):
        E.beam(M_alu, L_(-.75, y, top - .1), L_(-.75 - run, y, .12), .05 * M, .2 * M)
        E.beam(M_yellow, L_(-.75, y, top + 1.05), L_(-.75 - run, y, 1.1), .05 * M)
        E.beam(M_yellow, L_(-.75, y, top + .55), L_(-.75 - run, y, .6), .035 * M)
        for i in range(6):
            t = i / 5; E.beam(M_yellow, L_(-.75 - t * run, y, top - t * top), L_(-.75 - t * run, y, top - t * top + 1.05), .04 * M)
        E.beam(M_yellow, L_(-.75, y, top + 1.05), L_(.75, y, top + 1.05), .05 * M)
        E.beam(M_yellow, L_(-.75, y, top + .55), L_(.75, y, top + .55), .035 * M)
        for x in (-.72, .72):
            E.beam(M_alu, L_(x, y, .12), L_(x, y, top), .07 * M)
            E.beam(M_yellow, L_(x, y, top), L_(x, y, top + 1.05), .04 * M)
            E.cyl(M_rubber, L_(x, y - .04, .1), L_(x, y + .04, .1), .1 * M, seg=12)
        E.beam(M_alu, L_(-.72, y, top * .55), L_(.72, y, .2), .04 * M)
        E.beam(M_alu, L_(-.72, y, .2), L_(.72, y, top * .55), .04 * M)
    E.beam(M_alu, L_(-.72, -width / 2, .3), L_(-.72, width / 2, .3), .05 * M)
    E.beam(M_alu, L_(.72, -width / 2, .3), L_(.72, width / 2, .3), .05 * M)
p = ac(5.7, 3.1); stairs((p.x, p.y), HEAD - math.pi / 2 + math.pi)
def cart(o, yaw, size, m, wheels=.2, handle=True):
    R_ = Matrix.Rotation(yaw, 3, 'Z'); Q = R_.to_quaternion()
    L_ = lambda x, y, z: P(o[0] + (R_ @ Vector((x, y, 0))).x, o[1] + (R_ @ Vector((x, y, 0))).y, z)
    E.box(m, L_(0, 0, wheels * 1.4 + size[2] / 2), (size[0] * M, size[1] * M, size[2] * M), rot=Q)
    for x in (-size[0] * .36, size[0] * .36):
        for y in (-size[1] / 2 - .03, size[1] / 2 + .03):
            E.cyl(M_rubber, L_(x, y - .05, wheels), L_(x, y + .05, wheels), wheels * M, seg=12)
    if handle: E.beam(M_yellow, L_(size[0] / 2, 0, wheels * 1.6), L_(size[0] / 2 + 1.0, 0, .5), .05 * M)
    return L_
p = ac(1.5, -6.5); g = cart((p.x, p.y), .5, (1.9, 1.05, 1.0), M_grey, .22)
E.box(M_dark, g(-.3, -.54, .95), (.8 * M, .03 * M, .5 * M), rot=Matrix.Rotation(.5, 3, 'Z').to_quaternion())
E.box(M_yellow, g(0, 0, 1.36), (1.95 * M, 1.1 * M, .06 * M), rot=Matrix.Rotation(.5, 3, 'Z').to_quaternion())
# power cable from the cart to the nose
pts = [Vector((ac(1.5, -5.9).x, ac(1.5, -5.9).y, .5)), Vector((ac(2.5, -4.6).x, ac(2.5, -4.6).y, .04)),
       Vector((ac(4.2, -2.6).x, ac(4.2, -2.6).y, .04)), Vector((ac(4.9, -1.3).x, ac(4.9, -1.3).y, .04)), Vector((ac(4.6, -1.1).x, ac(4.6, -1.1).y, 1.75))]
for a, b in zip(pts, pts[1:]): E.cyl(M_dark, P(*a), P(*b), .03 * M, seg=8)
for (s, y, yaw) in ((9.5, 7.5, .3), (10.9, 7.9, .25)):
    p = ac(s, y); L_ = cart((p.x, p.y), HEAD + yaw, (1.05, .5, 1.0), M_red, .07, handle=False)
    for z in (.35, .55, .75, .95):
        E.box(M_alloy, L_(0, -.26, z), (.9 * M, .02 * M, .025 * M), rot=Matrix.Rotation(HEAD + yaw, 3, 'Z').to_quaternion())
p = ac(13.2, 8.2); L_ = cart((p.x, p.y), HEAD + .2, (1.8, .8, .06), M_alu, .07, handle=False)
for (s, y) in ((-2.2, 0), (2, 7), (2, -7), (14, 19.5), (20.5, 19.5), (11, 9.6), (16, 9.8), (9.8, 3.4)):
    p = ac(s, y)
    E.cyl(M_orange, P(p.x, p.y, .03), P(p.x, p.y, .7), .17 * M, .03 * M, seg=14)
    E.cyl(M_tape, P(p.x, p.y, .33), P(p.x, p.y, .45), .105 * M, .08 * M, seg=14)
    E.box(M_orange, P(p.x, p.y, .015), (.4 * M, .4 * M, .03 * M))
# scissor lift beside the port engine
p = ac(9.0, 9.6); yaw = HEAD + .1; Q = Matrix.Rotation(yaw, 3, 'Z').to_quaternion()
L_ = cart((p.x, p.y), yaw, (2.3, 1.1, .5), M_blue, .18, handle=False)
for i in range(3):
    z0 = .8 + i * .55
    for y in (-.4, .4):
        E.beam(M_yellow, L_(-1.0, y, z0), L_(1.0, y, z0 + .55), .06 * M)
        E.beam(M_yellow, L_(1.0, y, z0), L_(-1.0, y, z0 + .55), .06 * M)
E.box(M_alu, L_(0, 0, 2.5), (2.4 * M, 1.15 * M, .08 * M), rot=Q)
for y in (-.56, .56):
    for z in (3.0, 3.55): E.beam(M_yellow, L_(-1.2, y, z), L_(1.2, y, z), .04 * M)
    for x in (-1.2, 0, 1.2): E.beam(M_yellow, L_(x, y, 2.5), L_(x, y, 3.55), .04 * M)
# tall docking stand by the far aircraft's tail, and racking against the left wall
def tower(o, w, d, h, levels):
    for x in (-w / 2, w / 2):
        for y in (-d / 2, d / 2): E.beam(M_yellow, P(o[0] + x, o[1] + y, 0), P(o[0] + x, o[1] + y, h), .1 * M)
    for i in range(1, levels + 1):
        z = h * i / levels
        E.box(M_alu, P(o[0], o[1], z), (w * M, d * M, .07 * M))
        for y in (-d / 2, d / 2):
            E.beam(M_yellow, P(o[0] - w / 2, o[1] + y, z + 1.0), P(o[0] + w / 2, o[1] + y, z + 1.0), .05 * M)
            E.beam(M_yellow, P(o[0] - w / 2, o[1] + y, z - h / levels), P(o[0] + w / 2, o[1] + y, z), .05 * M)
tower((14.5, 73.5), 5, 2.4, 9.6, 4)
for y in (40, 46, 52):
    for z in (0.15, 1.6, 3.05, 4.5):
        E.box(M_blue, P(-W + 1.3, y, z), (1.2 * M, 5.4 * M, .1 * M))
    for dy in (-2.7, 2.7): E.beam(M_blue, P(-W + 1.3, y + dy, 0), P(-W + 1.3, y + dy, 4.6), .1 * M, 1.2 * M)
    for z in (.2, 1.65, 3.1):
        for k in range(4):
            E.box([M_grey, M_alu, M_red, M_sign][(k + int(y)) % 4], P(-W + 1.3, y - 2 + k * 1.3, z + .45), (1.0 * M, 1.0 * M, .8 * M))
E.finish()
H.finish()

A = Builder('aircraft', 'aircraft')
def ac_matrix(nose, heading, scale=M, zc=3.78):
    f = Vector((-math.sin(heading), -math.cos(heading), 0)); l = Vector((-f.y, f.x, 0)); u = Vector((0, 0, 1))
    R_ = Matrix((f, l, u)).transposed().to_4x4()
    return Matrix.Translation(P(nose[0], nose[1], zc)) @ R_ @ Matrix.Diagonal((scale, scale, scale, 1))
FANS = Builder('fans', 'fans')
airliner(A, ac_matrix(NOSE, HEAD), M_blue, M_blue, FAN=FANS)
A.finish()
# The blades are open sheets, so "outward" is not defined for them and Blender's guess faced them into the engine.
# A bake lights a surface from its front only: turned the wrong way, the whole fan baked black. Face them forward.
fwd = (ac_matrix(NOSE, HEAD).to_3x3() @ Vector((1, 0, 0))).normalized()
for o in FANS.finish():
    bm = bmesh.new(); bm.from_mesh(o.data)
    for f in bm.faces:
        if f.normal.dot(fwd) < 0: f.normal_flip()
    bm.to_mesh(o.data); bm.free()
# One aircraft in the bay. A second one parked across the far end sat directly behind this one as seen from the desk:
# its nose and tail showed either side of the near fuselage and read as part of the same, misshapen aircraft.

# ----------------------------------------------------------------------------- office additions
desk = Builder('office extra', 'desk')
M_olive = mat('Model olive', (.10, .13, .06), 0, .5)
M_cream = mat('Model cream', (.62, .55, .38), 0, .5)
M_modelred = mat('Model red', (.38, .05, .03), 0, .42)
M_brass = mat('Brass', (.55, .38, .14), 1, .3)
M_prop = mat('Propeller wood', (.22, .12, .05), 0, .4)
M_canopy = mat('Model canopy', (.02, .03, .04), 0, .08)
def model_plane(B, T, body, wing, spinner, biplane=False):
    """Vintage single-engine model. Model frame: x forward, y left, z up, about 1.5 units long."""
    tp = lambda x, y, z: T @ Vector((x, y, z))
    prof = [(.72, .02), (.69, .07), (.6, .115), (.35, .135), (0, .13), (-.3, .10), (-.6, .06), (-.78, .025)]
    B.loft(body, [[tp(x, r * math.sin(a), r * 1.1 * math.cos(a) + (.02 if x < 0 else 0)) for a in [2 * math.pi * j / 20 for j in range(20)]] for x, r in prof],
           close_start=True, close_end=True)
    def panel(m, pts, th, z):
        rows = []
        for zz in (z + th / 2, z - th / 2): rows.append([tp(x, y, zz + abs(y) * .09) for x, y in pts] + [tp(pts[0][0], pts[0][1], zz + abs(pts[0][1]) * .09)])
        B.grid(m, rows, smooth=False)
        B.bm(m).faces.new([B.bm(m).verts.new(tp(x, y, z + th / 2 + abs(y) * .09)) for x, y in pts])
        B.bm(m).faces.new([B.bm(m).verts.new(tp(x, y, z - th / 2 + abs(y) * .09)) for x, y in reversed(pts)])
    wingp = [(.33, 0), (.31, .45), (.24, .8), (.12, .93), (0, .95), (-.03, .8), (-.05, 0), (-.03, -.8), (0, -.95), (.12, -.93), (.24, -.8), (.31, -.45)]
    panel(wing, wingp, .028, -.07)
    if biplane:
        panel(wing, [(x + .1, y * .95) for x, y in wingp], .028, .26)
        for y in (-.55, .55):
            for x in (.12, .3): B.cyl(M_prop, tp(x, y, -.02), tp(x + .1, y * .95, .3), .012 * T.to_scale()[0], seg=6)
    panel(wing, [(-.55, 0), (-.57, .28), (-.66, .34), (-.76, .3), (-.78, 0), (-.76, -.3), (-.66, -.34), (-.57, -.28)], .02, .03)
    fin = [(-.5, .05), (-.62, .26), (-.72, .3), (-.8, .24), (-.8, .03)]
    for side, pts in ((1, fin), (-1, list(reversed(fin)))):
        B.bm(body).faces.new([B.bm(body).verts.new(tp(x, side * .011, z)) for x, z in pts])
    B.loft(spinner, [[tp(x, r * math.sin(a), r * math.cos(a)) for a in [2 * math.pi * j / 14 for j in range(14)]] for x, r in [(.72, .075), (.78, .06), (.84, .012)]], close_end=True)
    for a in (0.6, 0.6 + math.pi):
        B.box(M_prop, tp(.76, .19 * math.sin(a), .19 * math.cos(a)), (.016 * T.to_scale()[0], .05 * T.to_scale()[0], .4 * T.to_scale()[0]),
              rot=(T.to_quaternion() @ Matrix.Rotation(-a, 3, 'X').to_quaternion()))
    # canopy
    rows = []
    for i in range(7):
        a = math.pi * i / 6
        rows.append([tp(.12 + .2 * math.cos(a), .07 * math.sin(a) * math.cos(b), .12 + .085 * math.sin(a) * math.sin(b)) for b in [math.pi * j / 8 for j in range(9)]])
    B.grid(M_canopy, rows)
    for y in (-.3, .3):
        B.cyl(M_strut, tp(.2, y, -.08), tp(.24, y, -.27), .014 * T.to_scale()[0], seg=6)
        B.cyl(M_rubber, tp(.24, y - .02, -.27), tp(.24, y + .02, -.27), .06 * T.to_scale()[0], seg=12)
def pose(loc, yaw, pitch, roll, s):
    return Matrix.Translation(loc) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'Y') @ Matrix.Rotation(roll, 4, 'X') @ Matrix.Diagonal((s, s, s, 1))
room = Builder('office models', 'desk')
T1 = pose((-5.28, 2.0, 6.42), math.radians(200), math.radians(-8), math.radians(-28), 1.08)
model_plane(room, T1, M_olive, M_olive, M_cream)
room.cyl(M_brass, (-5.28, 2.44, 6.42), (-5.28, 2.0, 6.40), .02, seg=8)
room.cyl(M_brass, (-5.28, 2.44, 6.42), (-5.28, 2.40, 6.42), .09, seg=12)
T2 = pose((5.95, .4, 5.95), math.radians(-28), math.radians(6), math.radians(20), .95)
model_plane(room, T2, M_modelred, M_cream, M_brass, biplane=True)
for dx, dy in ((.3, -.2), (-.35, .2)):
    room.cyl(M_dark, (5.95 + dx, .4 + dy, 6.08), (5.95 + dx * .2, .4 + dy * .2, 7.12), .004, seg=5)
room.finish()

# ----------------------------------------------------------------------------- desk, second pass
def remove(names=(), children_of=()):
    for n in names:
        o = bpy.data.objects.get(n)
        if o: bpy.data.objects.remove(o, do_unlink=True)
    for n in children_of:
        p = bpy.data.objects.get(n)
        if p:
            for c in list(p.children_recursive): bpy.data.objects.remove(c, do_unlink=True)
# out: dumbbell, its logbook and label, the stopwatch, the coffee mug, the old phone, the pinned papers on the board
remove(children_of=('fitness_book', 'fitness_dumbbell', 'contact_phone'))
remove(('fitness_book', 'fitness_dumbbell', 'fitness label', 'part_193', 'part_194', 'part_241', 'part_242', 'part_243',
        'part_253', 'part_254', 'part_255', 'part_256', 'part_257', 'part_258', 'part_259', 'part_260', 'part_261',
        'shift heading', 'shift list', 'daily title', 'daily list'))

def rev_z(B, m, prof, seg=32, T=None, **k):
    T = T or Matrix.Identity(4)
    B.loft(m, [[T @ Vector((r * math.cos(a), r * math.sin(a), z)) for a in [2 * math.pi * j / seg for j in range(seg)]] for z, r in prof], **k)
def label_text(body, m, parent, T, size, font=None, bucket=None, align='CENTER'):
    """Flat lettering lying in the XY plane of T, converted to mesh and parented without changing its place."""
    c = bpy.data.curves.new(body, 'FONT'); c.body = body; c.size = size; c.align_x = align; c.align_y = 'CENTER'; c.extrude = .0015
    if font: c.font = font
    o = bpy.data.objects.new('lettering ' + body, c); scene.collection.objects.link(o); o.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.matrix_world = T
    if parent: o.parent = parent; o.matrix_parent_inverse = Matrix.Identity(4); o.matrix_basis = T
    if bucket: o['bucket'] = bucket
    return o
M_cardp = mat('Label card', (.62, .56, .43), 0, .7)
M_ink = mat('Label ink', (.03, .035, .04), 0, .6)

# The reader's status lamp is a dark lens when nothing is loaded. The browser lights it green while a cartridge is in.
lens = principled(bpy.data.objects['part_169'].data.materials[0])
lens.inputs['Base Color'].default_value = (.035, .04, .035, 1); lens.inputs['Roughness'].default_value = .25
# cartridge rack, top to bottom: About Me, Work Experience, Client Engagements, Personal Projects
for name, z in (('cartridge_about', 2.42), ('cartridge_experience', 2.14), ('cartridge_clients', 1.86), ('cartridge_projects', 1.58)):
    bpy.data.objects[name].location.z = z
# protein shaker (Fitness): on top of the cartridge rack, where the lamp and the window both reach it
shaker = bpy.data.objects.new('fitness_shaker', None); scene.collection.objects.link(shaker); shaker['section'] = 'fitness'
shaker.location = (-2.28, -.04, 2.68)
S = Builder('shaker', 'fitness_shaker', parent=shaker)
M_smoke = mat('Shaker smoked body', (.05, .05, .055), 0, .1, coat=.6)
principled(M_smoke).inputs['Transmission Weight'].default_value = .55; principled(M_smoke).inputs['IOR'].default_value = 1.45
M_lid = mat('Shaker lid', (.012, .012, .013), 0, .36)
M_mark = mat('Shaker print', (.72, .72, .70), 0, .5)
rev_z(S, M_smoke, [(0, .2), (.015, .215), (.05, .222), (.55, .25), (.8, .262)], close_start=True)
rev_z(S, M_lid, [(.8, .268), (.815, .285), (.83, .29), (.96, .29), (.985, .275), (.995, .25), (.995, .0001)])
for z in (.845, .875, .905, .935): rev_z(S, M_lid, [(z, .2915), (z + .012, .2915)], seg=32)
# raised spout with a flip cap, and the hinge strap behind it
spout = Matrix.Translation((0, -.13, .995)) @ Matrix.Rotation(math.radians(-14), 4, 'X')
rev_z(S, M_lid, [(0, .11), (.07, .105), (.1, .09), (.1, .0001)], seg=20, T=spout)
S.box(M_lid, (0, .02, 1.03), (.2, .3, .05), rot=Matrix.Rotation(math.radians(-14), 4, 'X').to_quaternion())
S.box(M_lid, (0, .2, 1.0), (.16, .08, .09))
for i, z in enumerate((.14, .2, .26, .32, .38, .44, .5, .56, .62)):
    w = .055 if i % 2 == 0 else .03; r = .2 + z * .078 + .012
    S.quad(M_mark, [(-.02 - w, -r, z), (-.02, -r, z), (-.02, -r, z + .008), (-.02 - w, -r, z + .008)])
S.finish()
for i, (z, n) in enumerate(((.14, '100'), (.26, '200'), (.38, '300'), (.5, '400'), (.62, '500'))):
    r = .2 + z * .078 + .013
    label_text(n, M_mark, shaker, Matrix.Translation((.045, -r, z + .004)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), .05, bucket='fitness_shaker')
C_ = Builder('shaker card', 'fitness_shaker', parent=shaker)
C_.box(M_cardp, (.02, -.5, .1), (.74, .012, .2), rot=Matrix.Rotation(math.radians(-14), 4, 'X').to_quaternion())
C_.box(M_cardp, (.02, -.44, .09), (.74, .012, .2), rot=Matrix.Rotation(math.radians(16), 4, 'X').to_quaternion())
C_.finish()
label_text('FITNESS', M_ink, shaker, Matrix.Translation((.02, -.509, .1)) @ Matrix.Rotation(math.radians(76), 4, 'X'), .125, bucket='fitness_shaker')

# the robot climbs onto the reader, where nothing stands in front of it
robot = bpy.data.objects['hobbies_robot']; robot.location = (3.02, -.4, 2.205)

# desk telephone (Contact): a current office IP phone, turned toward the visitor, its display carrying the words
phone = bpy.data.objects['contact_phone']; phone.rotation_mode = 'XYZ'; phone.location = (4.12, -1.3, 1.34); phone.rotation_euler = (0, 0, -.34); phone.scale = (1, 1, 1)
handset = bpy.data.objects.new('phone_handset', None); scene.collection.objects.link(handset); handset.parent = phone
K = 1.3                                              # the phone is a little larger than life so it reads from the seat
TILT = math.radians(33)
Tb = Matrix.Translation((0, .06 * K, .37 * K)) @ Matrix.Rotation(TILT, 4, 'X') @ Matrix.Diagonal((K, K, K, 1))
Qb = Matrix.Rotation(TILT, 4, 'X').to_quaternion()
PB = Builder('phone', 'contact_phone', parent=phone); HB = Builder('handset', 'phone_handset', parent=handset)
M_body = mat('Phone body', (.028, .03, .033), 0, .42)
M_key = mat('Phone key', (.016, .017, .019), 0, .5)
M_silver = mat('Phone silver trim', (.5, .51, .52), .85, .3)
M_lcd = mat('Phone display', (.36, .42, .30), 0, .3, emit=(.36, .44, .28), strength=1.1)
M_lcdink = mat('Phone display ink', (.02, .035, .02), 0, .5)
M_legend = mat('Phone key legend', (.75, .76, .76), 0, .5)
def sb(B, m, u, v, w, su, sv, sw): B.box(m, Tb @ Vector((u, v, w)), (su * K, sv * K, sw * K), rot=Qb)
def bar(B, m, u, v0, v1, width, prof, w0, n=14, seg=18):
    """A soft-edged bar running up the slope. prof(t) gives its height along the length."""
    rings = []
    for i in range(n + 1):
        t = i / n; v = v0 + (v1 - v0) * t; h = prof(t); taper = min(1, .35 + 3.2 * t, .35 + 3.2 * (1 - t)); ring = []
        for j in range(seg):
            a = 2 * math.pi * j / seg; cx = math.cos(a); sy = math.sin(a)
            x = (abs(cx) ** .45) * (1 if cx >= 0 else -1) * width / 2 * (.8 + .2 * taper); z = (abs(sy) ** .45) * (1 if sy >= 0 else -1) * h / 2
            ring.append(Tb @ Vector((u + x, v, w0 + h / 2 + z)))
        rings.append(ring)
    B.loft(m, rings, close_start=True, close_end=True)
sb(PB, M_body, 0, 0, 0, 1.16, 1.06, .13)                                         # body
sb(PB, M_body, -.385, 0, .07, .37, 1.02, .03)                                    # handset cradle
PB.box(M_body, (0, .36 * K, .16 * K), (.62 * K, .05 * K, .34 * K), rot=Matrix.Rotation(math.radians(-18), 4, 'X').to_quaternion())   # stand
PB.box(M_silver, (0, .5 * K, .012), (.5 * K, .22 * K, .024))
bar(HB, M_body, -.385, -.5, .5, .3, lambda t: .13 + .075 * (abs(2 * t - 1) ** 2.4), .085)   # handset, thicker at ear and mouth
sb(PB, M_silver, .2, .3, .068, .74, .42, .012)                                    # display surround
sb(PB, M_body, .2, .31, .075, .6, .3, .006)
sb(PB, M_lcd, .2, .31, .0795, .56, .26, .004)
for u in (-.21, .61):
    for v in (.36, .27): sb(PB, M_key, u, v, .08, .075, .042, .02)
for i in range(4): sb(PB, M_key, -.01 + i * .14, .115, .08, .1, .045, .02)
# navigation ring
navT = Tb @ Matrix.Translation((.2, -.02, .066))
rev_z(PB, M_silver, [(0, .15), (.012, .15), (.014, .14), (.014, .0001)], seg=28, T=navT @ Matrix.Diagonal((1.25, .8, 1, 1)))
rev_z(PB, M_key, [(.014, .085), (.024, .082), (.026, .075), (.026, .05)], seg=24, T=navT)
rev_z(PB, M_silver, [(.014, .048), (.028, .046), (.03, .04), (.03, .0001)], seg=24, T=navT)
keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']
for i, k in enumerate(keys):
    u = .02 + (i % 3) * .165; v = -.18 - (i // 3) * .105
    sb(PB, M_key, u, v, .08, .125, .078, .026)
for (u, v) in ((-.14, -.12), (.5, -.14), (.44, -.02), (-.04, -.02)): sb(PB, M_key, u, v, .08, .1, .06, .022)
for v in (-.27, -.375, -.48): sb(PB, M_key, .52, v, .08, .1, .07, .024)
sb(PB, M_key, -.13, -.36, .08, .06, .25, .024)                                   # volume rocker
# coiled cord from the mouthpiece to the side of the body
def spline(pts, n):
    out = []
    for i in range(n + 1):
        t = i / n * (len(pts) - 1); k = min(int(t), len(pts) - 2); f = t - k
        p0 = pts[max(k - 1, 0)]; p1 = pts[k]; p2 = pts[k + 1]; p3 = pts[min(k + 2, len(pts) - 1)]
        out.append(.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f ** 3))
    return out
# It lies on the desk in front of the phone and comes back to a socket low on the phone's left side. It used to swing
# wide to the left, which took it straight through the corner of the data reader.
a = Tb @ Vector((-.385, -.53, .1)); b = Tb @ Vector((-.56, -.1, -.03))
path = spline([a, a + Vector((-.03, -.12, -.1)), Vector((-.80, -.84, .05)), Vector((-.98, -.62, .05)), Vector((-.96, -.36, .05)), Vector((-.85, -.2, .05)), b], 230)
rings = []; up0 = Vector((0, 0, 1))
for i, p in enumerate(path):
    tan = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized(); n1 = tan.cross(up0).normalized(); n2 = tan.cross(n1).normalized()
    ph = i * .62; c = p + (n1 * math.cos(ph) + n2 * math.sin(ph)) * .042
    t2 = (tan * .25 + (-n1 * math.sin(ph) + n2 * math.cos(ph))).normalized(); r1 = t2.cross(up0).normalized(); r2 = t2.cross(r1).normalized()
    rings.append([c + (r1 * math.cos(q) + r2 * math.sin(q)) * .014 for q in [2 * math.pi * j / 6 for j in range(6)]])
PB.loft(M_key, rings, close_start=True, close_end=True)
PB.finish(); HB.finish()
VT = bpy.data.fonts.load(os.path.join(ROOT, '../public/hangar/fonts/vt323.ttf'))
face = lambda u, v, w: Tb @ Matrix.Translation((u, v, w))
label_text("LET'S TALK", M_lcdink, phone, face(.2, .345, .0822), .118, font=VT, bucket='contact_phone')
label_text('WHATSAPP  EMAIL  LINKEDIN', M_lcdink, phone, face(.2, .245, .0822), .05, font=VT, bucket='contact_phone')
for i, k in enumerate(keys):
    label_text(k, M_legend, phone, face(.02 + (i % 3) * .165, -.18 - (i // 3) * .105, .0935), .052, bucket='contact_phone')

# Flight instruments on the wall (where the safety notice hung): a salvaged panel with an attitude indicator, an
# altimeter and a heading indicator. The panel plate, bezels and screws are real geometry and take baked light.
# The dial faces are one flat quad, 'instrument_panel', which the browser draws live so visitors can fly them.
M_plate = mat('Instrument plate', (.045, .048, .052), .5, .5)
M_bezel = mat('Instrument bezel', (.012, .012, .014), .3, .32, coat=.3)
M_wood = mat('Panel backboard', (.20, .11, .05), 0, .55)
PX, PY, PZ, PW, PH = 4.65, 2.262, 4.4, 1.92, 2.56
IP = Builder('instrument panel', 'desk')
IP.box(M_wood, (PX, PY, PZ), (PW + .22, .05, PH + .22))
IP.box(M_plate, (PX, PY - .04, PZ), (PW, .035, PH))
GAUGES = (((0, .64), .60), ((-.47, -.70), .40), ((.47, -.70), .40))        # centre (x, z) on the plate, radius
def ring(c, r0, r1, d, m, seg=56):
    prof = [(r0, 0), (r0 + (r1 - r0) * .25, d), (r1 - (r1 - r0) * .25, d), (r1, 0)]
    IP.loft(m, [[(PX + c[0] + r * math.cos(a), PY - .058 - y, PZ + c[1] + r * math.sin(a)) for a in [2 * math.pi * k / seg for k in range(seg)]] for r, y in prof])
for c, r in GAUGES:
    ring(c, r - .012, r + .075, .05, M_bezel)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2; q = (PX + c[0] + (r + .12) * math.cos(a), PZ + c[1] + (r + .12) * math.sin(a))
        IP.cyl(M_alloy, (q[0], PY - .058, q[1]), (q[0], PY - .072, q[1]), .026, seg=10)
for sx in (-1, 1):
    for sz in (-1, 1): IP.cyl(M_alloy, (PX + sx * (PW / 2 - .09), PY - .058, PZ + sz * (PH / 2 - .09)), (PX + sx * (PW / 2 - .09), PY - .074, PZ + sz * (PH / 2 - .09)), .034, seg=12)
# caging knob under the attitude indicator
IP.cyl(M_bezel, (PX, PY - .058, PZ - .16), (PX, PY - .13, PZ - .16), .06, .05, seg=16)
IP.finish()
me = bpy.data.meshes.new('instrument_panel'); me.from_pydata([(-PW / 2, 0, -PH / 2), (PW / 2, 0, -PH / 2), (PW / 2, 0, PH / 2), (-PW / 2, 0, PH / 2)], [], [(0, 1, 2, 3)])
uvl = me.uv_layers.new(name='UVMap')
for loop, uv in zip(me.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): uvl.data[loop.index].uv = uv
me.materials.append(emission('Instrument faces', (.05, .055, .06), .25))
faces = bpy.data.objects.new('instrument_panel', me); scene.collection.objects.link(faces); faces.location = (PX, PY - .062, PZ)
# the dial quad is transparent between the gauges in the browser, so it must not shade the plate behind it in the bake
for ray in ('camera', 'diffuse', 'glossy', 'transmission', 'shadow', 'volume_scatter'): setattr(faces, 'visible_' + ray, False)

# Venetian blinds. The headrail and pull cords are fixed. Each window light has its own curtain of slats,
# 'window_blind_left' and 'window_blind_right', modelled fully lowered with the origin at the headrail. In the
# browser a vertex shader raises it: slats keep their spacing until the bottom rail reaches them, then stack on it,
# as real blinds do. BLIND_REST is how far the rail hangs below the headrail when the page opens.
# For the bake, the lowered curtains would darken the room, so each has a stand-in ('standin') in the resting
# position. bake-night.py shows the stand-ins while it bakes everything else, shows the real curtains only while
# baking the curtains themselves, and leaves the stand-ins out of the export.
M_slat = mat('Blind slat', (.66, .65, .61), 0, .38)
M_cord = mat('Blind cord', (.5, .49, .45), 0, .8)
BLIND_TOP = 6.02; BLIND_Y = 2.12; SLATS = 38; PITCH = .108; STACK = .016; BLIND_FULL = .07 + SLATS * PITCH + .01; BLIND_REST = 1.12      # nine tenths open
BL = Builder('blinds', 'desk')
def curtain(C, w, drop):
    q = Matrix.Rotation(math.radians(16), 4, 'X').to_quaternion()
    for i in range(SLATS): C.box(M_slat, (0, 0, max(-(.07 + i * PITCH), -drop + .045 + (SLATS - 1 - i) * STACK)), (w - .04, .13, .007), rot=q)
    C.box(M_slat, (0, 0, -drop), (w - .02, .14, .07))
    for fx in (.12, .5, .88):
        for dy in (-.06, .06): C.cyl(M_cord, (-w / 2 + w * fx, dy, 0), (-w / 2 + w * fx, dy, -drop), .005, seg=5)
for side, (x0, x1) in (('left', (-4.08, -.62)), ('right', (-.5, 2.98))):
    cx = (x0 + x1) / 2; w = x1 - x0; y = BLIND_Y
    BL.box(M_slat, (cx, y, 6.09), (w, .15, .13))
    for k, dx in enumerate((.0, .035)):
        BL.cyl(M_cord, (x1 - .16 + dx, y - .09, 6.03), (x1 - .16 + dx, y - .09, 3.55 - k * .12), .006, seg=5)
        BL.cyl(M_slat, (x1 - .16 + dx, y - .09, 3.55 - k * .12), (x1 - .16 + dx, y - .09, 3.43 - k * .12), .012, .022, seg=8)
    BL.cyl(M_slat, (x0 + .14, y - .09, 6.03), (x0 + .2, y - .11, 4.5), .012, seg=8)
    hang = bpy.data.objects.new('window_blind_' + side, None); scene.collection.objects.link(hang); hang.location = (cx, y, BLIND_TOP)
    C = Builder('blind ' + side, 'window_blind_' + side, parent=hang); curtain(C, w, BLIND_FULL)
    for o in C.finish(): o.hide_render = True
    rest = bpy.data.objects.new('blind standin ' + side, None); scene.collection.objects.link(rest); rest.location = (cx, y, BLIND_TOP)
    S_ = Builder('blind standin ' + side, 'standin', parent=rest); curtain(S_, w, BLIND_REST)
    for o in S_.finish(): o['standin'] = 1
    rest['standin'] = 1
BL.finish()

# Second desk lamp, back right: a low gooseneck behind the telephone, aimed forward over the reader and the phone.
M_lampg = mat('Gooseneck lamp', (.10, .13, .12), .4, .35, coat=.4)
GL = Builder('gooseneck lamp', 'desk')
gb = Vector((5.02, .82, 1.34))
rev_z(GL, M_lampg, [(0, .36), (.03, .36), (.07, .30), (.10, .06)], T=Matrix.Translation(gb), close_start=True)
neck = spline([gb + Vector((0, 0, .1)), gb + Vector((0, .02, .9)), gb + Vector((-.06, -.02, 1.55)), gb + Vector((-.3, -.22, 1.92)), gb + Vector((-.62, -.5, 1.88))], 40)
rings = []
for i, pnt in enumerate(neck):
    tan = (neck[min(i + 1, len(neck) - 1)] - neck[max(i - 1, 0)]).normalized(); n1 = tan.cross(Vector((0, 1, .2))).normalized(); n2 = tan.cross(n1).normalized()
    rings.append([pnt + (n1 * math.cos(a) + n2 * math.sin(a)) * .034 for a in [2 * math.pi * k / 10 for k in range(10)]])
GL.loft(M_brass, rings)
head = neck[-1]; aim = (Vector((3.5, -1.25, 1.34)) - head).normalized()
Th = Matrix.Translation(head) @ aim.to_track_quat('Z', 'Y').to_matrix().to_4x4()
rev_z(GL, M_lampg, [(-.16, .07), (-.1, .13), (.12, .30), (.34, .40), (.345, .385), (.12, .285), (-.09, .115)], T=Th, seg=28)
GL.finish()
gbulb = Builder('gooseneck bulb', 'desk'); rev_z(gbulb, emission('Gooseneck bulb', (1.0, .64, .32), 26.0), [(.0, .0001), (.0, .09), (.1, .11), (.2, .08), (.24, .0001)], T=Th, seg=14); gbulb.finish()
GOOSE = (head + aim * .2, head + aim * 3)

# Bookshelf: the working library of a maintenance office in place of the plain blocks. Covers are geometry; each
# spine is a printed quad drawn by make-book-spines.py, which also holds the list of titles and sizes.
import importlib.util
_spec = importlib.util.spec_from_file_location('spines', os.path.join(ROOT, 'make-book-spines.py')); spines = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(spines)
remove(('part_263', 'part_264', 'part_265', 'part_266', 'part_267'))
def printed(name, path, corners):
    """A flat printed surface: corners run bottom-left, bottom-right, top-right, top-left as the viewer sees it."""
    img = bpy.data.images.load(path); m = bpy.data.materials.new('Print ' + name); m.use_nodes = True
    tex = m.node_tree.nodes.new('ShaderNodeTexImage'); tex.image = img
    m.node_tree.links.new(tex.outputs['Color'], principled(m).inputs['Base Color']); principled(m).inputs['Roughness'].default_value = .6
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(c) for c in corners], [], [(0, 1, 2, 3)]); uvl = me.uv_layers.new(name='UVMap')
    for loop, uv in zip(me.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): uvl.data[loop.index].uv = uv
    me.materials.append(m); o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); return o
SH = Builder('books', 'desk'); SHELF_Z = 6.09; x = 3.5; M_pages = mat('Book pages', (.78, .74, .62), 0, .8)
for name, w, h, cover, ink, title, style in spines.BOOKS:
    c = tuple((v / 255) ** 2.2 for v in cover); mcov = mat('Book ' + name, c, 0, .6)
    y0 = 1.86 + (sum(map(ord, name)) % 5) * .012      # not quite flush, as on a real shelf
    SH.box(mcov, (x + w / 2, y0 + .15, SHELF_Z + h / 2), (w, .30, h))
    SH.box(M_pages, (x + w / 2, y0 + .16, SHELF_Z + h - .012), (w - .03, .27, .03))
    printed('spine ' + name, os.path.join(ROOT, 'textures/books', name + '.png'), [(x + .004, y0 - .002, SHELF_Z + .004), (x + w - .004, y0 - .002, SHELF_Z + .004), (x + w - .004, y0 - .002, SHELF_Z + h - .004), (x + .004, y0 - .002, SHELF_Z + h - .004)])
    x += w + .012
z = SHELF_Z; x0 = x + .05
for i, (name, l, t, cover, ink, title) in enumerate(spines.STACK):
    c = tuple((v / 255) ** 2.2 for v in cover); mcov = mat('Book ' + name, c, 0, .6); xa = x0 + (.56 - l) / 2 + (.015 if i == 1 else 0)
    SH.box(mcov, (xa + l / 2, 2.0, z + t / 2), (l, .34, t))
    SH.box(M_pages, (xa + l / 2 + .012, 2.012, z + t / 2), (l - .01, .33, t - .024))
    printed('spine ' + name, os.path.join(ROOT, 'textures/books', name + '.png'), [(xa + .004, 1.828, z + .004), (xa + l - .004, 1.828, z + .004), (xa + l - .004, 1.828, z + t - .004), (xa + .004, 1.828, z + t - .004)])
    z += t
SH.finish()

# desk lamp: a visible warm bulb and a pale inner shade
bulb = bpy.data.objects.get('part_182')
if bulb:
    bulb.data.materials.clear(); bulb.data.materials.append(emission('Lamp bulb', (1.0, .62, .30), 34.0)); bulb['bucket'] = 'desk'
# slim LED strip under the shelf, washing the noticeboard
strip = Builder('shelf light', 'desk')
strip.box(M_dark, (4.75, 1.78, 5.975), (2.5, .09, .04))
strip.box(emission('Shelf strip', (1.0, .70, .42), 16.0), (4.75, 1.78, 5.952), (2.4, .05, .01))
strip.finish()

# ----------------------------------------------------------------------------- lighting
def light(name, kind, loc, target, power, color, **k):
    d = bpy.data.lights.new(name, kind); d.energy = power; d.color = color
    for a, v in k.items(): setattr(d, a, v)
    o = bpy.data.objects.new(name, d); scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
# key: the task lamp pools on the left half of the desk
light('task lamp', 'SPOT', (-3.47, -.33, 3.22), (-2.2, -1.6, 1.34), 3000, (1.0, .60, .30), spot_size=math.radians(128), spot_blend=.55, shadow_soft_size=.11)
# monitor glow on the keyboard
light('monitor glow', 'AREA', (0, -.12, 2.69), (0, -3, 2.3), 42, (.42, .58, 1.0), shape='RECTANGLE', size=2.4, size_y=1.5)
# under-shelf strip (the emissive strip is the visible source, this is its light)
light('shelf wash', 'AREA', (4.75, 1.74, 5.93), (4.75, 2.3, 3.6), 34, (1.0, .70, .42), shape='RECTANGLE', size=2.3, size_y=.05)
# a breath of warm room tone from behind the visitor so the front faces never fall to black
light('room tone', 'AREA', (1.5, -9, 6.2), (0, 0, 2.2), 105, (1.0, .74, .52), shape='DISK', size=7)
# the office's own ceiling light, dimmed for the night shift: a broad soft wash over the whole desk so every object can be seen and found
light('desk wash', 'AREA', (.4, -2.6, 6.9), (.4, -.9, 1.34), 180, (1.0, .80, .60), shape='RECTANGLE', size=9.5, size_y=2.6)
# second lamp, back right: pools on the reader, the robot and the telephone
light('gooseneck', 'SPOT', tuple(GOOSE[0]), tuple(GOOSE[1]), 1500, (1.0, .64, .34), spot_size=math.radians(118), spot_blend=.6, shadow_soft_size=.1)
# the photo ID stands with its back to the task lamp: a small soft fill from the visitor's side so the face and the name read
light('badge fill', 'AREA', (-3.3, -5.2, 3.5), (-3.75, -1.65, 2.0), 46, (1.0, .82, .64), shape='DISK', size=1.6)
# top of the cartridge rack, where the shaker and its tag now stand
light('rack fill', 'AREA', (-2.0, -4.4, 4.6), (-2.3, -.2, 3.0), 30, (1.0, .82, .64), shape='DISK', size=1.4)
# light leaking from the top of the lamp head onto the wall behind it
light('lamp spill', 'POINT', (-3.62, -.2, 3.75), (-3.62, 2, 5), 70, (1.0, .62, .32), shadow_soft_size=.25)
# The reader's status lamp casts no baked light: it is off until a cartridge is in, and the browser draws its glow.
# hangar: the LED fittings are emissive meshes. A few broad area lights carry most of the energy cleanly.
for y in (12, 30, 48, 68):
    for x in (-24, 0, 24):
        light('bay light', 'AREA', P(x, y, ROOF - .8), P(x, y, 0), 4.5e4, (.86, .93, 1.0), shape='DISK', size=9 * M)

world = bpy.data.worlds.new('Night shift'); world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (.010, .016, .03, 1); world.node_tree.nodes['Background'].inputs[1].default_value = .35
scene.world = world
scene.render.engine = 'CYCLES'; scene.cycles.samples = 64; scene.cycles.use_denoising = True
scene.cycles.diffuse_bounces = 4; scene.cycles.glossy_bounces = 4; scene.cycles.max_bounces = 8
scene.cycles.sample_clamp_indirect = 8; scene.cycles.caustics_reflective = False; scene.cycles.caustics_refractive = False
scene.view_settings.view_transform = 'Standard'; scene.view_settings.look = 'None'
cam = scene.camera; cam.location = (0, -9.6, 4.0)
cam.rotation_euler = (Vector((0, .3, 3.0)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens = 47; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.clip_end = 2000
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'hangar-night.blend'))
print('NIGHT SHIFT SCENE SAVED', flush=True)
