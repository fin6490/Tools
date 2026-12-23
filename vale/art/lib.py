"""Shared Blender helpers for VALE's models. Z up, things face -Y."""
import bpy, bmesh, math
from mathutils import Vector, Matrix
from math import sin, cos, pi, radians

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
    return sc

def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent = parent
    return o

def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; return link(o, parent)

# ---- materials: principled, with optional procedural wear ----
def mat(name, color=(1, 1, 1), rough=.5, metal=0, emit=None, k=0, coat=0, trans=0, ior=1.45, alpha=1, grime=0, stain=None, bump=0, bscale=60, sss=0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; K = nt.links; p = N["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1); p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal; p.inputs["Coat Weight"].default_value = coat; p.inputs["Coat Roughness"].default_value = .08
    p.inputs["Transmission Weight"].default_value = trans; p.inputs["IOR"].default_value = ior; p.inputs["Alpha"].default_value = alpha
    if sss: p.inputs["Subsurface Weight"].default_value = sss; p.inputs["Subsurface Radius"].default_value = (.03, .008, .005)
    if emit: p.inputs["Emission Color"].default_value = (*emit, 1); p.inputs["Emission Strength"].default_value = k
    if emit and not name.startswith("G_"): m.cycles.emission_sampling = "NONE"   # little glows show, but don't cost
    tc = N.new("ShaderNodeTexCoord")
    if grime:
        # dirt settles in the creases (AO) and streaks down in uneven patches
        ao = N.new("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = .09; ao.samples = 8
        r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .25; r.color_ramp.elements[1].position = .85
        K.new(ao.outputs["AO"], r.inputs[0])
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (7, 7, 2.6); K.new(tc.outputs["Object"], mp.inputs[0])
        no = N.new("ShaderNodeTexNoise"); no.inputs["Detail"].default_value = 9; no.inputs["Roughness"].default_value = .68; K.new(mp.outputs[0], no.inputs["Vector"]); no.inputs["Distortion"].default_value = .35
        r2 = N.new("ShaderNodeValToRGB"); r2.color_ramp.elements[0].position = .56; r2.color_ramp.elements[1].position = .70; K.new(no.outputs[0], r2.inputs[0])
        inv = N.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; K.new(r.outputs[0], inv.inputs[1])
        mx = N.new("ShaderNodeMath"); mx.operation = "MAXIMUM"; K.new(inv.outputs[0], mx.inputs[0])
        hf = N.new("ShaderNodeMath"); hf.operation = "MULTIPLY"; hf.inputs[1].default_value = .42; K.new(r2.outputs[0], hf.inputs[0]); K.new(hf.outputs[0], mx.inputs[1])
        am = N.new("ShaderNodeMath"); am.operation = "MULTIPLY"; am.inputs[1].default_value = grime; am.use_clamp = True; K.new(mx.outputs[0], am.inputs[0])
        mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.inputs[6].default_value = (*color, 1); mix.inputs[7].default_value = (color[0] * .16 + .012, color[1] * .125 + .008, color[2] * .09 + .005, 1)
        K.new(am.outputs[0], mix.inputs[0]); last = mix.outputs[2]
        if stain:  # something dried on it, in splashes with hard edges
            sn = N.new("ShaderNodeTexNoise"); sn.inputs["Scale"].default_value = 11; sn.inputs["Detail"].default_value = 5; sn.inputs["Roughness"].default_value = .62; K.new(tc.outputs["Object"], sn.inputs["Vector"])
            sr = N.new("ShaderNodeValToRGB"); sr.color_ramp.elements[0].position = .585; sr.color_ramp.elements[1].position = .61; K.new(sn.outputs[0], sr.inputs[0])
            sm = N.new("ShaderNodeMix"); sm.data_type = "RGBA"; sm.inputs[7].default_value = (*stain, 1); K.new(sr.outputs[0], sm.inputs[0]); K.new(last, sm.inputs[6]); last = sm.outputs[2]
        K.new(last, p.inputs["Base Color"])
        rr = N.new("ShaderNodeMapRange"); rr.inputs[3].default_value = rough; rr.inputs[4].default_value = min(1, rough + .45); K.new(am.outputs[0], rr.inputs[0]); K.new(rr.outputs[0], p.inputs["Roughness"])
    if bump:
        no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = bscale; no.inputs["Detail"].default_value = 6; K.new(tc.outputs["Object"], no.inputs["Vector"])
        b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump; b.inputs["Distance"].default_value = .01; K.new(no.outputs[0], b.inputs["Height"]); K.new(b.outputs[0], p.inputs["Normal"])
    return m

# ---- geometry ----
def finish(o, m=None, smooth=True, bevel=0, bseg=3, sub=0, solid=0, angle=35):
    if m: o.data.materials.append(m)
    if smooth:
        for f in o.data.polygons: f.use_smooth = True
    if solid: s = o.modifiers.new("sol", "SOLIDIFY"); s.thickness = solid; s.offset = -1
    if bevel: b = o.modifiers.new("bev", "BEVEL"); b.width = bevel; b.segments = bseg; b.limit_method = "ANGLE"; b.angle_limit = radians(angle); b.harden_normals = True
    if sub: s = o.modifiers.new("sub", "SUBSURF"); s.levels = s.render_levels = sub
    return o

def thin(o, k): d = o.modifiers.new("dec", "DECIMATE"); d.ratio = k; return o

def mesh(name, verts, faces, parent=None):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    return link(bpy.data.objects.new(name, me), parent)

def ring(z, rx, ry, cx=0, cy=0, p=2.0, seg=40, a0=0, a1=2 * pi):
    out = []; full = abs(a1 - a0 - 2 * pi) < 1e-6
    for i in range(seg if full else seg + 1):
        a = a0 + (a1 - a0) * i / seg; c, s = cos(a), sin(a)
        out.append((cx + rx * math.copysign(abs(c) ** (2 / p), c), cy + ry * math.copysign(abs(s) ** (2 / p), s), z))
    return out

def loft(name, rings, m=None, parent=None, seg=40, cap=True, a0=0, a1=2 * pi, loc=(0, 0, 0), **kw):
    """rings: (z, rx, ry[, cx, cy, p]) from bottom to top, skinned into one smooth shell."""
    if kw.get("sub"): seg = max(8, seg // 2)   # the subdivision doubles it back
    full = abs(a1 - a0 - 2 * pi) < 1e-6; V = []; F = []
    for r in rings: V += ring(*r, seg=seg, a0=a0, a1=a1)
    n = seg if full else seg + 1
    for j in range(len(rings) - 1):
        for i in range(seg): 
            k = (i + 1) % n; F.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    if cap and full: F.append(tuple(reversed(range(n)))); F.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    o = mesh(name, V, F, parent); o.location = loc; finish(o, m, **kw)
    if kw.get("sub") and kw.get("solid"): thin(o, .42)
    return o

def box(name, size, loc, m=None, parent=None, r=.01, rot=(0, 0, 0), bseg=2):
    x, y, z = (s / 2 for s in size)
    o = mesh(name, [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)],
             [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], parent)
    o.location = loc; o.rotation_euler = rot
    return finish(o, m, bevel=min(r, min(size) * .45), bseg=bseg)

def rod(name, a, b, r, m=None, parent=None, r2=None, seg=16, bevel=.003):
    """a cylinder (or cone) from a to b"""
    a, b = Vector(a), Vector(b); d = b - a; r2 = r if r2 is None else r2
    V = [(r * cos(2 * pi * i / seg), r * sin(2 * pi * i / seg), 0) for i in range(seg)] + [(r2 * cos(2 * pi * i / seg), r2 * sin(2 * pi * i / seg), d.length) for i in range(seg)]
    F = [(i, (i + 1) % seg, seg + (i + 1) % seg, seg + i) for i in range(seg)] + [tuple(reversed(range(seg))), tuple(range(seg, 2 * seg))]
    o = mesh(name, V, F, parent); o.location = a; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    return finish(o, m, bevel=bevel, bseg=1)

def ball(name, r, loc, m=None, parent=None, scale=(1, 1, 1), seg=20):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), parent); o.location = loc; o.scale = scale
    return finish(o, m)

def tube(name, pts, r, m=None, parent=None, res=6, cyclic=False, bres=3):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = bres; cu.resolution_u = res; cu.use_fill_caps = True
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts) - 1); sp.use_cyclic_u = cyclic
    for bp, p in zip(sp.bezier_points, pts): bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = link(bpy.data.objects.new(name, cu), parent)
    if m: cu.materials.append(m)
    return o

def hose(name, pts, r, m, parent=None, rib=None):
    """a ribbed hose: a tube with rings along it"""
    o = tube(name, pts, r, m, parent); return o

def seam(name, r, m, parent=None, loc=(0, 0, 0), k=1.006, h=.0022, **kw):
    """a dark panel line round a loft at ring r (z, rx, ry, cx, cy, p)"""
    z, rx, ry, cx, cy, p = r
    return loft(name, [(z - h, rx * k, ry * k, cx, cy, p), (z + h, rx * k, ry * k, cx, cy, p)], m, parent, cap=False, loc=loc, **kw)

def text(name, body, size, loc, rot, m, parent=None, target=None, off=.0015, align="CENTER"):
    cu = bpy.data.curves.new(name, "FONT"); cu.body = body; cu.size = size; cu.align_x = align; cu.align_y = "CENTER"; cu.resolution_u = 3
    t = bpy.data.objects.new(name, cu); link(t); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
    o = link(bpy.data.objects.new(name, me), parent); o.location = loc; o.rotation_euler = rot; me.materials.clear(); me.materials.append(m)
    if target:
        s = o.modifiers.new("sw", "SHRINKWRAP"); s.target = target; s.wrap_method = "PROJECT"; s.use_project_z = True; s.use_negative_direction = True; s.use_positive_direction = False; s.offset = off
    return o

def area(loc, target, size, power, color=(1, 1, 1), size_y=None):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.color = color; l.size = size
    if size_y: l.shape = "RECTANGLE"; l.size_y = size_y
    o = link(bpy.data.objects.new("a", l)); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o

def shot(path, loc, target, lens=50, w=600, h=900, samples=48, expo=0, world=(.01, .012, .015), wk=1):
    sc = bpy.context.scene; c = bpy.data.cameras.new("c"); c.lens = lens; o = link(bpy.data.objects.new("c", c)); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.camera = o
    bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (*world, 1); bg.inputs[1].default_value = wk
    r = sc.render; r.engine = "CYCLES"; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 8; sc.cycles.adaptive_threshold = .03
    r.resolution_x = w; r.resolution_y = h; r.filepath = path; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = expo
    bpy.ops.render.render(write_still=True)
