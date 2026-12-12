"""Shared Blender (bpy) helpers for the stickman shorts.

Everything here follows blender/STYLE_RULES.md: real 3D, Eevee, 1080x1920 @ 30 fps,
soft warm key from upper left + soft fill, shadows on, DOF on.
"""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector


# ---------------------------------------------------------------- basics
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)


def srgb(hexstr):
    """'#rrggbb' -> linear RGBA tuple."""
    h = hexstr.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def collection(name, parent=None, hidden=False):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in [x.name for x in (parent or bpy.context.scene.collection).children]:
        (parent or bpy.context.scene.collection).children.link(c)
    if hidden:
        lc = _find_layer_coll(bpy.context.view_layer.layer_collection, c.name)
        lc.exclude = True
    return c


def _find_layer_coll(lc, name):
    if lc.collection.name == name:
        return lc
    for ch in lc.children:
        r = _find_layer_coll(ch, name)
        if r:
            return r
    return None


def link(obj, coll=None):
    (coll or bpy.context.scene.collection).objects.link(obj)
    return obj


def mesh_obj(name, bm, coll=None, mat=None, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me)
    if mat is not None:
        mats = mat if isinstance(mat, (list, tuple)) else [mat]
        for m in mats:
            me.materials.append(m)
    return link(ob, coll)


def empty(name, coll=None, loc=(0, 0, 0), size=0.2):
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = size
    ob.location = loc
    return link(ob, coll)


# ---------------------------------------------------------------- materials
def _bsdf(m):
    nt = m.node_tree
    b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b is None:
        b = nt.nodes.new('ShaderNodeBsdfPrincipled')
        out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        nt.links.new(b.outputs[0], out.inputs[0])
    return b


def new_mat(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    return m


def mat_flat(name, color, rough=0.65, metal=0.0, spec=0.35, coat=0.0):
    m = new_mat(name)
    b = _bsdf(m)
    b.inputs['Base Color'].default_value = srgb(color) if isinstance(color, str) else color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if 'Specular IOR Level' in b.inputs:
        b.inputs['Specular IOR Level'].default_value = spec
    if coat and 'Coat Weight' in b.inputs:
        b.inputs['Coat Weight'].default_value = coat
    m.diffuse_color = srgb(color) if isinstance(color, str) else color
    return m


def mat_noise(name, colors, scale=4.0, detail=6.0, rough=0.85, bump=0.25, bump_scale=None,
              coord='Object', metal=0.0, rough_var=0.0, per_object=False, distort=0.0,
              stretch=(1, 1, 1), spec=0.3):
    """Procedural mottled material. colors: list of (pos, '#hex')."""
    m = new_mat(name)
    nt = m.node_tree
    b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = stretch
    nt.links.new(tc.outputs[coord], mp.inputs['Vector'])
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale
    nz.inputs['Detail'].default_value = detail
    nz.inputs['Distortion'].default_value = distort
    nt.links.new(mp.outputs[0], nz.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position, cr.elements[0].color = colors[0][0], srgb(colors[0][1])
    cr.elements[1].position, cr.elements[1].color = colors[-1][0], srgb(colors[-1][1])
    for pos, col in colors[1:-1]:
        e = cr.elements.new(pos)
        e.color = srgb(col)
    fac = nz.outputs['Fac']
    if per_object:
        # shift each object / instance a little so neighbours differ
        oi = nt.nodes.new('ShaderNodeObjectInfo')
        mix = nt.nodes.new('ShaderNodeMath')
        mix.operation = 'MULTIPLY_ADD'
        mix.inputs[1].default_value = 0.55
        nt.links.new(fac, mix.inputs[0])
        r2 = nt.nodes.new('ShaderNodeMath')
        r2.operation = 'MULTIPLY'
        r2.inputs[1].default_value = 0.45
        nt.links.new(oi.outputs['Random'], r2.inputs[0])
        nt.links.new(r2.outputs[0], mix.inputs[2])
        fac = mix.outputs[0]
    nt.links.new(fac, ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if 'Specular IOR Level' in b.inputs:
        b.inputs['Specular IOR Level'].default_value = spec
    if bump:
        bn = nt.nodes.new('ShaderNodeBump')
        bn.inputs['Strength'].default_value = bump
        if bump_scale:
            nz2 = nt.nodes.new('ShaderNodeTexNoise')
            nz2.inputs['Scale'].default_value = bump_scale
            nz2.inputs['Detail'].default_value = 8
            nt.links.new(mp.outputs[0], nz2.inputs['Vector'])
            nt.links.new(nz2.outputs['Fac'], bn.inputs['Height'])
        else:
            nt.links.new(nz.outputs['Fac'], bn.inputs['Height'])
        nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    m.diffuse_color = srgb(colors[len(colors) // 2][1])
    return m


def mat_wood(name, dark, light, scale=3.0, rough=0.8, axis='X', grain=18.0):
    """Plank / timber look: stretched noise grain + soft band variation."""
    stretch = {'X': (0.15, 1, 1), 'Y': (1, 0.15, 1), 'Z': (1, 1, 0.15)}[axis]
    m = new_mat(name)
    nt = m.node_tree
    b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = [s * grain for s in stretch]
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale
    nz.inputs['Detail'].default_value = 8
    nz.inputs['Distortion'].default_value = 0.6
    nt.links.new(mp.outputs[0], nz.inputs['Vector'])
    oi = nt.nodes.new('ShaderNodeObjectInfo')
    add = nt.nodes.new('ShaderNodeMath')
    add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = 0.7
    r2 = nt.nodes.new('ShaderNodeMath')
    r2.operation = 'MULTIPLY'
    r2.inputs[1].default_value = 0.3
    nt.links.new(oi.outputs['Random'], r2.inputs[0])
    nt.links.new(nz.outputs['Fac'], add.inputs[0])
    nt.links.new(r2.outputs[0], add.inputs[2])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position, cr.elements[0].color = 0.3, srgb(dark)
    cr.elements[1].position, cr.elements[1].color = 0.75, srgb(light)
    nt.links.new(add.outputs[0], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    bn = nt.nodes.new('ShaderNodeBump')
    bn.inputs['Strength'].default_value = 0.35
    nt.links.new(nz.outputs['Fac'], bn.inputs['Height'])
    nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    m.diffuse_color = srgb(light)
    return m


# ---------------------------------------------------------------- geometry
def bm_box(bm, center, size, rot_z=0.0, mat_index=0):
    """Add an axis box (optionally rotated about Z) into bm."""
    ret = bmesh.ops.create_cube(bm, size=1.0)
    vs = ret['verts']
    M = Matrix.Translation(center) @ Matrix.Rotation(rot_z, 4, 'Z') @ Matrix.Diagonal((*size, 1))
    bmesh.ops.transform(bm, matrix=M, verts=vs)
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat_index
    return vs


def bm_cyl(bm, p0, p1, r, seg=12, mat_index=0, r1=None, cap=True):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    ret = bmesh.ops.create_cone(bm, cap_ends=cap, segments=seg, radius1=r,
                                radius2=r if r1 is None else r1, depth=d.length)
    vs = ret['verts']
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    M = Matrix.Translation((p0 + p1) / 2) @ q.to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=M, verts=vs)
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat_index
    return vs


def bm_sphere(bm, center, r, scale=(1, 1, 1), seg=16, rings=10, mat_index=0, rot=None):
    ret = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    vs = ret['verts']
    M = Matrix.Translation(center)
    if rot is not None:
        M = M @ rot.to_matrix().to_4x4()
    M = M @ Matrix.Diagonal((*scale, 1))
    bmesh.ops.transform(bm, matrix=M, verts=vs)
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat_index
    return vs


def bm_extrude_profile(bm, profile_yz, x0, x1, mat_index=0):
    """Extrude a closed YZ polygon along X from x0 to x1."""
    a = [bm.verts.new((x0, y, z)) for y, z in profile_yz]
    b = [bm.verts.new((x1, y, z)) for y, z in profile_yz]
    n = len(profile_yz)
    faces = [bm.faces.new(list(reversed(a))), bm.faces.new(b)]
    for i in range(n):
        j = (i + 1) % n
        faces.append(bm.faces.new((a[i], a[j], b[j], b[i])))
    for f in faces:
        f.material_index = mat_index
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    return faces


def capsule_bm(r, length, seg=20, rings=12):
    """Capsule along +Z from 0 to length (sphere ends included)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    for v in bm.verts:
        if v.co.z > 0:
            v.co.z += length - 2 * r
        v.co.z += r
    return bm


def make_rock_bm(rng, n=14, squash=(1.0, 0.8, 0.6)):
    """A sharp, broken, angular stone: convex hull of random surface points."""
    bm = bmesh.new()
    pts = []
    for _ in range(n):
        v = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        v *= rng.uniform(0.7, 1.0)
        pts.append(Vector((v.x * squash[0], v.y * squash[1], v.z * squash[2])))
    verts = [bm.verts.new(p) for p in pts]
    res = bmesh.ops.convex_hull(bm, input=verts, use_existing_faces=False)
    junk = list({g for g in res['geom_interior'] + res['geom_unused'] if isinstance(g, bmesh.types.BMVert)})
    if junk:
        bmesh.ops.delete(bm, geom=junk, context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return bm


def rock_library(name, mat, count=12, seed=7):
    """Collection of rock variants (unit size ~1) for instancing. Excluded from render itself."""
    rng = random.Random(seed)
    coll = collection(name)
    for i in range(count):
        bm = make_rock_bm(rng, n=rng.randint(9, 16),
                          squash=(1.0, rng.uniform(0.6, 0.95), rng.uniform(0.45, 0.75)))
        ob = mesh_obj(f'{name}_{i:02d}', bm, coll, mat)
        ob.location = (0, 0, 0)
    lc = _find_layer_coll(bpy.context.view_layer.layer_collection, coll.name)
    lc.exclude = True
    return coll


def scatter(target, coll, density, smin, smax, seed=0, keep_base=True, align_normal=False,
            sink=0.0, mask_attr=None):
    """Geometry Nodes scatter of collection instances on target's faces."""
    ng = bpy.data.node_groups.new(f'scatter_{target.name}', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N = ng.nodes
    L = ng.links
    gi = N.new('NodeGroupInput')
    go = N.new('NodeGroupOutput')
    dist = N.new('GeometryNodeDistributePointsOnFaces')
    dist.distribute_method = 'RANDOM'
    dist.inputs['Density'].default_value = density
    dist.inputs['Seed'].default_value = seed
    L.new(gi.outputs[0], dist.inputs['Mesh'])
    if mask_attr:
        na = N.new('GeometryNodeInputNamedAttribute')
        na.data_type = 'FLOAT'
        na.inputs['Name'].default_value = mask_attr
        L.new(na.outputs[0] if na.outputs[0].enabled else na.outputs['Attribute'],
              dist.inputs['Density Factor'])
    ci = N.new('GeometryNodeCollectionInfo')
    ci.inputs['Collection'].default_value = coll
    ci.inputs['Separate Children'].default_value = True
    ci.inputs['Reset Children'].default_value = True
    iop = N.new('GeometryNodeInstanceOnPoints')
    L.new(dist.outputs['Points'], iop.inputs['Points'])
    L.new(ci.outputs[0], iop.inputs['Instance'])
    iop.inputs['Pick Instance'].default_value = True

    def rnd(dtype, lo, hi, s):
        r = N.new('FunctionNodeRandomValue')
        r.data_type = dtype
        stype = {'FLOAT': 'VALUE', 'INT': 'INT', 'FLOAT_VECTOR': 'VECTOR'}[dtype]
        ins = [i for i in r.inputs if i.type == stype]
        ins[0].default_value = lo
        ins[1].default_value = hi
        seed_in = [i for i in r.inputs if i.name == 'Seed'][0]
        seed_in.default_value = s
        out = [o for o in r.outputs if o.type == stype][0]
        return out

    L.new(rnd('INT', 0, len(coll.objects) - 1, seed + 1), iop.inputs['Instance Index'])
    rot = rnd('FLOAT_VECTOR', (0, 0, 0), (6.283, 6.283, 6.283), seed + 2)
    if align_normal:
        L.new(dist.outputs['Rotation'], iop.inputs['Rotation'])
    else:
        L.new(rot, iop.inputs['Rotation'])
    L.new(rnd('FLOAT', smin, smax, seed + 3), iop.inputs['Scale'])
    out_geo = iop.outputs['Instances']
    if sink:
        tr = N.new('GeometryNodeTranslateInstances')
        tr.inputs['Translation'].default_value = (0, 0, -sink)
        L.new(out_geo, tr.inputs['Instances'])
        out_geo = tr.outputs['Instances']
    if keep_base:
        j = N.new('GeometryNodeJoinGeometry')
        L.new(gi.outputs[0], j.inputs[0])
        L.new(out_geo, j.inputs[0])
        L.new(j.outputs[0], go.inputs[0])
    else:
        L.new(out_geo, go.inputs[0])
    mod = target.modifiers.new('scatter', 'NODES')
    mod.node_group = ng
    return mod


# ---------------------------------------------------------------- render / look
def setup_render(scene, w=1080, h=1920, fps=30, samples=48):
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.resolution_percentage = 100
    scene.render.fps = fps
    scene.render.image_settings.file_format = 'PNG'
    e = scene.eevee
    e.taa_render_samples = samples
    e.use_shadows = True
    e.shadow_ray_count = 2
    e.shadow_step_count = 8
    e.use_fast_gi = True
    e.fast_gi_distance = 2.0
    e.use_raytracing = False
    try:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Punchy'
    except Exception:
        try:
            scene.view_settings.view_transform = 'AgX'
        except Exception:
            pass
    scene.view_settings.exposure = 0.0


def world_sky(scene, top='#8fb7d9', horizon='#dfe6e3', strength=0.9):
    w = bpy.data.worlds.new('Sky')
    scene.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    nt = w.node_tree
    bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = srgb(horizon)
    ramp.color_ramp.elements[1].position = 0.45
    ramp.color_ramp.elements[1].color = srgb(top)
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = strength
    return w


def sun(name, direction_from, energy, color, angle_deg, shadow=True):
    """direction_from: vector pointing FROM the scene TOWARD the light."""
    ld = bpy.data.lights.new(name, 'SUN')
    ld.energy = energy
    ld.color = srgb(color)[:3]
    ld.angle = math.radians(angle_deg)
    ld.use_shadow = shadow
    if hasattr(ld, 'use_shadow_jitter'):
        ld.use_shadow_jitter = shadow
    ob = bpy.data.objects.new(name, ld)
    q = Vector((0, 0, 1)).rotation_difference(Vector(direction_from).normalized())
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = q
    return link(ob)


def camera(name, lens=50.0, sensor=36.0):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_width = sensor
    cd.sensor_fit = 'AUTO'
    cd.clip_start = 0.1
    cd.clip_end = 400
    ob = bpy.data.objects.new(name, cd)
    link(ob)
    bpy.context.scene.camera = ob
    return ob


def aim_camera(cam, target, dist, pitch_deg=25.0, yaw_deg=0.0):
    """Place cam looking at target from `dist`, pitched down pitch_deg, yaw about Z
    (yaw 0 = camera looks toward +Y)."""
    t = Vector(target)
    p, y = math.radians(pitch_deg), math.radians(yaw_deg)
    fwd = Vector((math.sin(y) * math.cos(p), math.cos(y) * math.cos(p), -math.sin(p)))
    cam.location = t - fwd * dist
    cam.rotation_mode = 'XYZ'
    cam.rotation_euler = (math.radians(90 - pitch_deg), 0, -y)


def look_quat(fwd, up=(0, 0, 1)):
    """Quaternion that maps local -Y to fwd and local +Z toward up."""
    f = Vector(fwd).normalized()
    u = Vector(up)
    yax = -f
    zax = u - yax * u.dot(yax)
    if zax.length < 1e-6:
        zax = Vector((0, 0, 1)) if abs(yax.z) < 0.9 else Vector((1, 0, 0))
        zax = zax - yax * zax.dot(yax)
    zax.normalize()
    xax = yax.cross(zax).normalized()
    M = Matrix((xax, yax, zax)).transposed()
    return M.to_quaternion()


# ---------------------------------------------------------------- look: colourful, glossy, soft
LOOK = {'sat': 1.45, 'val': 1.0, 'gloss': 0.55, 'coat': 0.4}
MATTE_PREFIXES = ('ground', 'hill', 'rock_base', 'grass_blade', 'leaf', 'bark', 'tie_wood', 'rail_rust')
SATIN_SUFFIXES = ('_limb', '_boot', '_brow', '_mustache', '_shirt')


def boost(rgba, sat=None, val=None):
    """Saturate a linear RGBA colour (in HSV), keeping greys grey."""
    import colorsys
    sat = LOOK['sat'] if sat is None else sat
    val = LOOK['val'] if val is None else val
    r, g, b = [max(0.0, c) ** (1 / 2.2) for c in rgba[:3]]   # work in display-ish space
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    s = min(1.0, s * sat)
    v = min(1.0, v * val)
    r, g, b = colorsys.hsv_to_rgb(h, s, v)
    return (r ** 2.2, g ** 2.2, b ** 2.2, rgba[3] if len(rgba) > 3 else 1.0)


def stylize():
    """Apply the series look to every material + the world (run once, after building)."""
    for m in bpy.data.materials:
        if m.get('_styled') or not m.node_tree:
            continue
        m['_styled'] = True
        matte = m.name.startswith(MATTE_PREFIXES)
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                bc = n.inputs['Base Color']
                if not bc.is_linked:
                    bc.default_value = boost(bc.default_value)
                if m.name.endswith(SATIN_SUFFIXES):
                    n.inputs['Roughness'].default_value = 0.72
                    if 'Specular IOR Level' in n.inputs:
                        n.inputs['Specular IOR Level'].default_value = 0.18
                elif not matte:
                    r = n.inputs['Roughness']
                    r.default_value = max(0.14, r.default_value * LOOK['gloss'])
                    if 'Coat Weight' in n.inputs:
                        n.inputs['Coat Weight'].default_value = max(n.inputs['Coat Weight'].default_value,
                                                                    LOOK['coat'])
                        n.inputs['Coat Roughness'].default_value = 0.08
                else:
                    r = n.inputs['Roughness']
                    r.default_value = max(0.55, r.default_value * 0.85)
            elif n.type == 'VALTORGB' and not m.get('_season'):
                for e in n.color_ramp.elements:
                    e.color = boost(e.color)
        m.diffuse_color = boost(m.diffuse_color)
    w = bpy.context.scene.world
    if w and w.node_tree:
        for n in w.node_tree.nodes:
            if n.type == 'VALTORGB':
                for e in n.color_ramp.elements:
                    e.color = boost(e.color, sat=1.25)
