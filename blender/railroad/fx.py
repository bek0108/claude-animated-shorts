"""Effects for scene 4: cartoon heat lines, buckling rails, rain, water droplets."""
import math
import random

import bmesh
import bpy
from mathutils import Vector

import kit


def _alpha_emit_mat(name, color, strength, tint=None):
    """Emissive + transparent, opacity from the object colour alpha."""
    m = kit.new_mat(name)
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(n)
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = kit.srgb(color)
    em.inputs['Strength'].default_value = strength
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    oi = nt.nodes.new('ShaderNodeObjectInfo')
    nt.links.new(oi.outputs['Alpha'], mix.inputs['Fac'])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    try:
        m.surface_render_method = 'BLENDED'
    except Exception:
        pass
    m.diffuse_color = kit.srgb(color)
    return m


class HeatLines:
    """Wavy translucent strokes rising off hot rails (a classic cartoon heat cue)."""

    def __init__(self, bases, seed=3, height=0.7):
        rng = random.Random(seed)
        self.mat = _alpha_emit_mat('heat_line', '#fff1d0', 1.6)
        self.items = []
        for i, b in enumerate(bases):
            cd = bpy.data.curves.new(f'heat_{i}', 'CURVE')
            cd.dimensions = '3D'
            cd.bevel_depth = 0.016
            cd.bevel_resolution = 2
            sp = cd.splines.new('BEZIER')
            n = 6
            sp.bezier_points.add(n - 1)
            amp = rng.uniform(0.03, 0.05)
            ph = rng.uniform(0, 6.28)
            for k in range(n):
                z = height * k / (n - 1)
                p = sp.bezier_points[k]
                p.co = (amp * math.sin(ph + k * 1.9), 0.0, z)
                p.handle_left_type = p.handle_right_type = 'AUTO'
            cd.materials.append(self.mat)
            ob = bpy.data.objects.new(f'heat_{i}', cd)
            bpy.context.scene.collection.objects.link(ob)
            ob.rotation_euler = (0, 0, rng.uniform(0, 3.14))
            self.items.append((ob, Vector(b), rng.uniform(0, 1), rng.uniform(0.55, 0.85)))

    def key(self, f, t, strength=1.0):
        for ob, base, phase, speed in self.items:
            life = (t * speed * 0.6 + phase) % 1.0
            ob.location = base + Vector((0, 0, 0.05 + 0.45 * life))
            ob.scale = (1.0 + 0.3 * math.sin(t * 5 + phase * 9), 1, 0.8 + 0.4 * life)
            ob.color = (1, 1, 1, 0.85 * strength * math.sin(math.pi * life) ** 1.5)
            ob.keyframe_insert('location', frame=f)
            ob.keyframe_insert('scale', frame=f)
            ob.keyframe_insert('color', frame=f)


def rail_bend(rails, a, b):
    """Geometry-nodes sideways buckle of the rails between local x=a..b. Returns a key(f, amp) function."""
    ng = bpy.data.node_groups.new('rail_bend', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = ng.nodes, ng.links
    gi, go = N.new('NodeGroupInput'), N.new('NodeGroupOutput')
    pos = N.new('GeometryNodeInputPosition')
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(pos.outputs[0], sep.inputs[0])
    mr = N.new('ShaderNodeMapRange')
    mr.clamp = True
    mr.inputs['From Min'].default_value = a
    mr.inputs['From Max'].default_value = b
    L.new(sep.outputs['X'], mr.inputs['Value'])
    mul = N.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = math.pi
    L.new(mr.outputs['Result'], mul.inputs[0])
    sn = N.new('ShaderNodeMath')
    sn.operation = 'SINE'
    L.new(mul.outputs[0], sn.inputs[0])
    sq = N.new('ShaderNodeMath')
    sq.operation = 'POWER'
    sq.inputs[1].default_value = 2.0
    L.new(sn.outputs[0], sq.inputs[0])
    m2 = N.new('ShaderNodeMath')
    m2.operation = 'MULTIPLY'
    L.new(sq.outputs[0], m2.inputs[0])
    val = N.new('ShaderNodeValue')
    L.new(val.outputs[0], m2.inputs[1])
    comb = N.new('ShaderNodeCombineXYZ')
    L.new(m2.outputs[0], comb.inputs['Y'])
    sp = N.new('GeometryNodeSetPosition')
    L.new(gi.outputs['Geometry'], sp.inputs['Geometry'])
    L.new(comb.outputs[0], sp.inputs['Offset'])
    L.new(sp.outputs[0], go.inputs[0])
    mod = rails.modifiers.new('bend', 'NODES')
    mod.node_group = ng

    def key(f, amp):
        val.outputs[0].default_value = amp
        val.outputs[0].keyframe_insert('default_value', frame=f)
    return key


def rain(center, size=(30, 30), height=9.0, density=60.0, speed=11.0, seed=1, streak=0.35, radius=0.003,
         alpha=0.3):
    """Falling rain streaks (geometry nodes + scene time)."""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
    emitter = kit.mesh_obj('rain_emitter', bm, None, None)
    emitter.location = (center[0], center[1], center[2] + height)
    bm = bmesh.new()
    kit.bm_cyl(bm, (0, 0, 0), (0, 0, streak), radius, seg=6)
    drop = kit.mesh_obj('rain_drop', bm, None, _rain_mat(alpha))
    drop.hide_render = True
    drop.hide_viewport = True
    ng = bpy.data.node_groups.new('rain', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = ng.nodes, ng.links
    gi, go = N.new('NodeGroupInput'), N.new('NodeGroupOutput')
    dist = N.new('GeometryNodeDistributePointsOnFaces')
    dist.inputs['Density'].default_value = density
    dist.inputs['Seed'].default_value = seed
    L.new(gi.outputs[0], dist.inputs['Mesh'])
    rnd = N.new('FunctionNodeRandomValue')
    rnd.data_type = 'FLOAT'
    fl = [i for i in rnd.inputs if i.type == 'VALUE']
    fl[0].default_value, fl[1].default_value = 0.0, height
    st = N.new('GeometryNodeInputSceneTime')
    m1 = N.new('ShaderNodeMath')
    m1.operation = 'MULTIPLY_ADD'
    L.new(st.outputs['Seconds'], m1.inputs[0])
    m1.inputs[1].default_value = speed
    L.new([o for o in rnd.outputs if o.type == 'VALUE'][0], m1.inputs[2])
    mod_ = N.new('ShaderNodeMath')
    mod_.operation = 'FLOORED_MODULO'
    mod_.inputs[1].default_value = height
    L.new(m1.outputs[0], mod_.inputs[0])
    neg = N.new('ShaderNodeMath')
    neg.operation = 'MULTIPLY'
    neg.inputs[1].default_value = -1.0
    L.new(mod_.outputs[0], neg.inputs[0])
    comb = N.new('ShaderNodeCombineXYZ')
    L.new(neg.outputs[0], comb.inputs['Z'])
    sp = N.new('GeometryNodeSetPosition')
    L.new(dist.outputs['Points'], sp.inputs['Geometry'])
    L.new(comb.outputs[0], sp.inputs['Offset'])
    oi = N.new('GeometryNodeObjectInfo')
    oi.inputs['Object'].default_value = drop
    iop = N.new('GeometryNodeInstanceOnPoints')
    L.new(sp.outputs[0], iop.inputs['Points'])
    L.new(oi.outputs['Geometry'], iop.inputs['Instance'])
    L.new(iop.outputs[0], go.inputs[0])
    emitter.modifiers.new('rain', 'NODES').node_group = ng
    return emitter


def _rain_mat(alpha=0.3):
    m = kit.mat_flat('rain_streak', '#cfe3f2', rough=0.1, spec=0.8)
    b = kit._bsdf(m)
    if 'Alpha' in b.inputs:
        b.inputs['Alpha'].default_value = alpha
    if 'Emission Color' in b.inputs:
        b.inputs['Emission Color'].default_value = kit.srgb('#dbe9f5')
        b.inputs['Emission Strength'].default_value = 0.3
    try:
        m.surface_render_method = 'BLENDED'
    except Exception:
        pass
    return m


def water_mat():
    m = kit.mat_flat('water_drop', '#4aa3df', rough=0.05, spec=0.9, coat=0.6)
    b = kit._bsdf(m)
    b.inputs['Emission Color'].default_value = kit.srgb('#5fb4ea')
    b.inputs['Emission Strength'].default_value = 0.6
    return m
