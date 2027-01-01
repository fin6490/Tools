"""Modelling helpers for SpinDecks' sea art. Runs on Blender's Python package:
    pip install bpy pillow
Everything is built from code (no .blend files), so any model can be changed
and rendered again with render.py."""
import bpy, bmesh, json, math, random
from mathutils import Vector, Matrix, noise

FOG = (0.02, 0.17, 0.42)     # the colour far things fade to; None = no water between
R = random.Random(7)


def reset(fog=None, seed=7):
    global FOG, R
    bpy.ops.wm.read_factory_settings(use_empty=True)
    FOG, R = fog, random.Random(seed)
    return bpy.context.scene


def lin(h):
    if not isinstance(h, str): return tuple(h) + (1,) * (4 - len(h))
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


class Nodes:
    """A tiny wrapper so node graphs read like code."""
    def __init__(self, tree): self.N, self.L = tree.nodes, tree.links
    def add(self, kind, **props):
        n = self.N.new('ShaderNode' + kind)
        for k, v in props.items(): setattr(n, k, v)
        return n
    def math(self, op, a, b=None, clamp=False):
        n = self.add('Math', operation=op, use_clamp=clamp)
        for i, q in enumerate((a, b)):
            if q is None: continue
            if isinstance(q, (int, float)): n.inputs[i].default_value = q
            else: self.L.new(q, n.inputs[i])
        return n.outputs[0]
    def ramp(self, fac, stops):
        n = self.add('ValToRGB'); e = n.color_ramp.elements; self.L.new(fac, n.inputs[0])
        while len(e) > 1: e.remove(e[-1])
        e[0].position, e[0].color = stops[0][0], lin(stops[0][1])
        for p, c in stops[1:]: x = e.new(p); x.color = lin(c)
        return n.outputs[0]


def mat(name, col, rough=.35, metal=0, coat=0, emit=0, sss=0, trans=0, fog=True, caustic=0, bump=None, grad=None, cells=None, spots=None):
    """grad: [(z, colour)…] up the object · cells: (scale, line colour) plates · spots: (scale, colour, size)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; k = Nodes(m.node_tree); L = k.L
    m['flat'] = json.dumps(dict(col=col, grad=grad, spots=spots, emit=emit, metal=metal))     # what village.py paints on when it exports a model
    b = next(n for n in k.N if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in k.N if n.type == 'OUTPUT_MATERIAL')
    c = lin(col); b.inputs['Base Color'].default_value = c
    for key, v in (('Roughness', rough), ('Metallic', metal), ('Coat Weight', coat), ('Coat Roughness', .08), ('Transmission Weight', trans), ('Subsurface Weight', sss)): b.inputs[key].default_value = v
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    colour, tc = None, k.add('TexCoord')
    if grad:
        s = k.add('SeparateXYZ'); L.new(tc.outputs['Object'], s.inputs[0]); lo, hi = grad[0][0], grad[-1][0]
        mr = k.add('MapRange'); mr.inputs[1].default_value, mr.inputs[2].default_value = lo, hi; L.new(s.outputs[2], mr.inputs[0])
        colour = k.ramp(mr.outputs[0], [((z - lo) / (hi - lo), h) for z, h in grad])
    def over(fac, h):
        nonlocal colour
        mx = k.add('Mix', data_type='RGBA'); L.new(fac, mx.inputs[0])
        if colour: L.new(colour, mx.inputs[6])
        else: mx.inputs[6].default_value = c
        mx.inputs[7].default_value = lin(h); colour = mx.outputs[2]
    if cells:
        v = k.add('TexVoronoi', feature='DISTANCE_TO_EDGE'); v.inputs['Scale'].default_value = cells[0]; L.new(tc.outputs['Object'], v.inputs['Vector'])
        over(k.math('SUBTRACT', 1, k.math('MULTIPLY', v.outputs[0], 9, True), True), cells[1])
    if spots:
        v = k.add('TexVoronoi'); v.inputs['Scale'].default_value = spots[0]; L.new(tc.outputs['Object'], v.inputs['Vector'])
        over(k.math('MULTIPLY', k.math('SUBTRACT', spots[2], v.outputs['Distance']), 18, True), spots[1])
    if colour:
        L.new(colour, b.inputs['Base Color'])
        if emit: L.new(colour, b.inputs['Emission Color'])
    if bump:
        nz = k.add('TexNoise'); nz.inputs['Scale'].default_value = bump[0]; nz.inputs['Detail'].default_value = 6
        bp = k.add('Bump'); bp.inputs['Strength'].default_value = bump[1]; L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    last = b.outputs[0]
    if caustic:  # ripples of light on whatever faces up
        g = k.add('NewGeometry'); v = k.add('TexVoronoi', feature='SMOOTH_F1'); v.inputs['Scale'].default_value = 1.5
        nz = k.add('TexNoise'); nz.inputs['Scale'].default_value = 1.1; w = k.add('VectorMath', operation='MULTIPLY_ADD')
        L.new(nz.outputs[1], w.inputs[0]); w.inputs[1].default_value = (.9, .9, 0); L.new(g.outputs['Position'], w.inputs[2]); L.new(w.outputs[0], v.inputs['Vector'])
        s = k.add('SeparateXYZ'); L.new(g.outputs['Normal'], s.inputs[0])
        em = k.add('Emission'); em.inputs[0].default_value = (.75, 1, .95, 1)
        L.new(k.math('MULTIPLY', k.math('MULTIPLY', k.math('POWER', v.outputs['Distance'], 5), s.outputs[2], True), caustic), em.inputs[1])
        ad = k.add('AddShader'); L.new(last, ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1]); last = ad.outputs[0]
    if fog and FOG:  # water: things fade into it with distance
        cd = k.add('CameraData'); mr = k.add('MapRange', interpolation_type='SMOOTHSTEP')
        for i, v in ((1, 10), (2, 34), (4, .97)): mr.inputs[i].default_value = v
        L.new(cd.outputs['View Z Depth'], mr.inputs[0]); em = k.add('Emission'); em.inputs[0].default_value = FOG + (1,)
        mx = k.add('MixShader'); L.new(mr.outputs[0], mx.inputs[0]); L.new(last, mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); last = mx.outputs[0]
    L.new(last, out.inputs[0]); return m


def ghost(name, col, edge=2.2, body=.25, glow=1.2):
    """See-through glowing skin (jellyfish): bright at the rim, clear face on."""
    m = bpy.data.materials.new(name); m.use_nodes = True; k = Nodes(m.node_tree); k.N.clear(); L = k.L
    lw = k.add('LayerWeight'); lw.inputs[0].default_value = .5
    em = k.add('Emission'); em.inputs[0].default_value = lin(col); em.inputs[1].default_value = glow
    tr = k.add('BsdfTransparent'); mx = k.add('MixShader')
    L.new(k.math('ADD', k.math('POWER', lw.outputs[1], edge), body, True), mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2])
    o = k.add('OutputMaterial'); L.new(mx.outputs[0], o.inputs[0]); return m


def sheet(name, pts, col, a, falloff):
    """A soft glowing quad: shafts of sunlight."""
    me = bpy.data.meshes.new(name); me.from_pydata(pts, [], [(0, 1, 2, 3)]); uv = me.uv_layers.new()
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    m = bpy.data.materials.new(name); m.use_nodes = True; k = Nodes(m.node_tree); k.N.clear(); L = k.L
    tc = k.add('TexCoord'); s = k.add('SeparateXYZ'); L.new(tc.outputs['UV'], s.inputs[0])
    edge = k.math('POWER', k.math('SINE', k.math('MULTIPLY', s.outputs[0], math.pi)), 1.6)
    em = k.add('Emission'); em.inputs[0].default_value = lin(col); L.new(k.math('MULTIPLY', k.math('MULTIPLY', edge, k.math('POWER', s.outputs[1], falloff)), a), em.inputs[1])
    tr = k.add('BsdfTransparent'); ad = k.add('AddShader'); L.new(em.outputs[0], ad.inputs[0]); L.new(tr.outputs[0], ad.inputs[1])
    o = k.add('OutputMaterial'); L.new(ad.outputs[0], o.inputs[0]); me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); ob.visible_shadow = ob.visible_diffuse = ob.visible_glossy = False; return ob


# ---------------- shapes ----------------
def empty(name='root', **k): ob = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(ob); return place(ob, **k)
def place(ob, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    ob.parent = parent; ob.location = loc; ob.rotation_euler = rot; ob.scale = scale if isinstance(scale, (tuple, list)) else (scale,) * 3; return ob
def finish(bm, name, m, smooth=True, **k):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if m: me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return place(ob, **k)
def skin(rings, name, m, close=True, **k):
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in rings]; n = len(rings[0])
    for p, q in zip(V, V[1:]):
        for i in range(n if close else n - 1): bm.faces.new((p[i], p[(i + 1) % n], q[(i + 1) % n], q[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return finish(bm, name, m, **k)
def lathe(name, prof, m, axis='x', seg=64, **k):
    """Spin (along, radius) points around an axis."""
    def pt(a, u, v): return (a, u, v) if axis == 'x' else (u, v, a) if axis == 'z' else (u, a, v)
    return skin([[pt(a, max(r, 1e-4) * math.cos(2 * math.pi * i / seg), max(r, 1e-4) * math.sin(2 * math.pi * i / seg)) for i in range(seg)] for a, r in prof], name, m, **k)
def torus(name, r, t, m, axis='x', **k): return lathe(name, [(t * math.sin(2 * math.pi * i / 20), r + t * math.cos(2 * math.pi * i / 20)) for i in range(21)], m, axis, **k)
def ball(name, r, m, seg=24, **k): n = seg // 2; return lathe(name, [(-r * math.cos(math.pi * i / n), r * math.sin(math.pi * i / n)) for i in range(n + 1)], m, 'z', seg=seg, **k)
def spline(cs, n):
    """Smooth points through control tuples (Catmull-Rom)."""
    out, c = [], [cs[0]] + list(cs) + [cs[-1]]
    for j in range(n + 1):
        t = j / n * (len(cs) - 1); i = min(int(t), len(cs) - 2); u = t - i; p0, p1, p2, p3 = c[i], c[i + 1], c[i + 2], c[i + 3]
        out.append(tuple(.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u ** 3) for a, b, d, e in zip(p0, p1, p2, p3)))
    return out
def loft(name, secs, m, seg=48, n=70, **k):
    """A body through (x, centre z, half height, half width) sections."""
    return skin([[(x, max(w, 1e-4) * math.cos(2 * math.pi * i / seg), z + max(h, 1e-4) * math.sin(2 * math.pi * i / seg)) for i in range(seg)] for x, z, h, w in spline(secs, n)], name, m, **k)
def tube(name, pts, r, m, taper=None, **k):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.use_fill_caps = True
    s = cu.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 4; s.resolution_u = 10
    for i, (p, q) in enumerate(zip(s.points, pts)): p.co = (*q, 1); p.radius = taper[i] if taper else 1
    cu.materials.append(m); ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob); return place(ob, **k)
def fin(name, outline, th, m, bev=.03, turn=None, **k):
    """A soft-edged flat shape drawn in x/z. Corners are rounded off."""
    pts = spline([p for p in outline] + [outline[0]], len(outline) * 7)[:-1]
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, -th / 2, z)) for x, z in pts])
    ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, th, 0), verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ob = finish(bm, name, m, smooth=False, **k)
    if turn: ob.data.transform(turn)
    b = ob.modifiers.new('b', 'BEVEL'); b.width = min(bev, th * .48); b.segments = 4; b.limit_method = 'ANGLE'; return ob
def slab(name, outline, th, m, bev=.03, **k):
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, -th / 2, z)) for x, z in outline])
    ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, th, 0), verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ob = finish(bm, name, m, smooth=False, **k)
    b = ob.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 4; return ob
def eye(p, r, parent, side=-1, look=(-.25, 0), iris='#16233a'):
    """A glossy cartoon eye on the side of a head."""
    e = empty('eye', parent=parent, loc=p); ball('w', r, mat('w', '#ffffff', .15, coat=1), 20, parent=e)
    ball('i', r * .72, mat('i', iris, .1, coat=1), 18, parent=e, loc=(look[0] * r, side * r * .42, look[1] * r)); ball('g', r * .2, mat('g', '#ffffff', .2, emit=2), 10, parent=e, loc=(look[0] * r - r * .22, side * r * 1.04, look[1] * r + r * .3)); return e


# ---------------- light, camera, render ----------------
def light(kind, loc, energy, col, size=1, to=(0, 0, 0)):
    d = bpy.data.lights.new('l', kind); d.energy, d.color = energy, col
    if kind == 'AREA': d.size = size
    if kind == 'SUN': d.angle = size
    o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def camera(loc, to, lens=42, ortho=None, focus=None):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o
    o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.lens = lens
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    if focus: c.dof.use_dof = True; c.dof.focus_distance = focus; c.dof.aperture_fstop = 1.1
    return o
def world(stops=None, fill=(.12, .42, .75), strength=.9):
    """Water behind everything (stops: bottom to top of the picture) and a soft fill."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; k = Nodes(w.node_tree); k.N.clear(); L = k.L; o = k.add('OutputWorld')
    b2 = k.add('Background'); b2.inputs[0].default_value = lin(fill); b2.inputs[1].default_value = strength
    if not stops: L.new(b2.outputs[0], o.inputs[0]); return
    tc = k.add('TexCoord'); s = k.add('SeparateXYZ'); L.new(tc.outputs['Window'], s.inputs[0]); b1 = k.add('Background'); L.new(k.ramp(s.outputs[1], stops), b1.inputs[0])
    lp = k.add('LightPath'); mx = k.add('MixShader'); L.new(lp.outputs[0], mx.inputs[0]); L.new(b2.outputs[0], mx.inputs[1]); L.new(b1.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0])
def render(out, w, h, samples, clear=False):
    sc = bpy.context.scene; r, c = sc.render, sc.cycles; r.engine = 'CYCLES'; c.device = 'CPU'; c.samples = samples; c.use_denoising = True
    c.max_bounces, c.transparent_max_bounces, c.sample_clamp_indirect = 6, 24, 4; c.caustics_reflective = c.caustics_refractive = False
    r.film_transparent = clear; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.filepath = out; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA' if clear else 'RGB'
    sc.view_settings.view_transform = 'Khronos PBR Neutral'; bpy.ops.render.render(write_still=True)
