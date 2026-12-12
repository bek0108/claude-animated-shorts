"""Cutaway diorama: a slice of track bed showing the sharp ballast rocks packed under a tie.

Local frame: X along the track, Y across, Z up. The cut face is the plane x = origin.x.
"""
import math
import random

import bmesh
import bpy
from mathutils import Vector

import kit
import railyard as RY
from kit import bm_box, mat_flat, mat_noise, mesh_obj

W = 3.2       # across the track
D = 1.5       # along the track (thickness of the slice)
BALLAST = 0.42
SOIL = 0.9


def grip_material():
    """Rock material whose warm glow is driven per rock by the object colour (alpha = glow)."""
    m = kit.new_mat('rock_grip')
    nt = m.node_tree
    b = kit._bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 2.2
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    oi = nt.nodes.new('ShaderNodeObjectInfo')
    mix = nt.nodes.new('ShaderNodeMath')
    mix.operation = 'MULTIPLY_ADD'
    mix.inputs[1].default_value = 0.55
    r2 = nt.nodes.new('ShaderNodeMath')
    r2.operation = 'MULTIPLY'
    r2.inputs[1].default_value = 0.45
    nt.links.new(oi.outputs['Random'], r2.inputs[0])
    nt.links.new(nz.outputs['Fac'], mix.inputs[0])
    nt.links.new(r2.outputs[0], mix.inputs[2])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position, cr.elements[0].color = 0.15, kit.srgb('#5f6164')
    cr.elements[1].position, cr.elements[1].color = 0.95, kit.srgb('#b7b4ab')
    e = cr.elements.new(0.5)
    e.color = kit.srgb('#8d8e8f')
    nt.links.new(mix.outputs[0], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.6
    b.inputs['Emission Color'].default_value = kit.srgb('#ff8a10')
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(oi.outputs['Color'], sep.inputs[0])
    st = nt.nodes.new('ShaderNodeMath')
    st.operation = 'MULTIPLY'
    st.inputs[1].default_value = 2.2
    nt.links.new(oi.outputs['Alpha'], st.inputs[0])
    nt.links.new(st.outputs[0], b.inputs['Emission Strength'])
    bn = nt.nodes.new('ShaderNodeBump')
    bn.inputs['Strength'].default_value = 0.4
    nt.links.new(nz.outputs['Fac'], bn.inputs['Height'])
    nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    m.diffuse_color = kit.srgb('#8d8e8f')
    return m


def build(M, origin=Vector((0, 0, 0)), seed=5, n_target=360, back=14.0):
    """Cutaway at `origin`: the cut face is the plane x = origin.x (camera looks at it from -X).
    The track, ballast and ground continue behind it (+X)."""
    rng = random.Random(seed)
    C = kit.collection('DIORAMA')
    ox, oy, oz = origin
    top_soil = oz + SOIL
    x0 = ox
    soil_dark = mat_noise('soil_dark', [(0.3, '#5c4532'), (0.8, '#735840')], scale=6, rough=0.95, bump=0.5,
                          bump_scale=30)
    soil_clay = mat_noise('soil_clay', [(0.3, '#8a6a48'), (0.8, '#a2805a')], scale=5, rough=0.95, bump=0.5,
                          bump_scale=30)
    WW = W + 7.0
    bm = bmesh.new()
    bm_box(bm, (x0 + back / 2, oy, oz + SOIL * 0.3), (back, WW, SOIL * 0.6), mat_index=1)
    bm_box(bm, (x0 + back / 2, oy, oz + SOIL * 0.8), (back, WW, SOIL * 0.4), mat_index=0)
    soil = mesh_obj('dio_soil', bm, C, [soil_dark, soil_clay])
    # grass on top of the earth block, either side of the ballast
    bm = bmesh.new()
    for sg in (-1, 1):
        bm_box(bm, (x0 + back / 2, oy + sg * (W / 2 + 0.3 + (WW / 2 - W / 2 - 0.3) / 2), top_soil + 0.01),
               (back, WW / 2 - W / 2 - 0.3, 0.02))
    mesh_obj('dio_grass', bm, C, M.grass)
    # ballast shell along the whole length (instanced rocks on its surface)
    prof = [(-W / 2 - 0.3, 0.0), (W / 2 + 0.3, 0.0), (W / 2 - 0.2, BALLAST), (-W / 2 + 0.2, BALLAST)]
    bm = bmesh.new()
    a = [bm.verts.new((x0 + 0.02, oy + y, top_soil + z)) for y, z in prof]
    b = [bm.verts.new((x0 + back, oy + y, top_soil + z)) for y, z in prof]
    for i in range(1, 4):
        j = (i + 1) % 4
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(list(reversed(a)))
    core = mesh_obj('dio_core', bm, C, M.rock_base)
    kit.scatter(core, bpy.data.collections['ROCKS'], 260, 0.05, 0.08, seed=seed + 3)
    # the cut face: individually packed rocks in a thin front layer (spatial-hash rejection sampling)
    gm = grip_material()
    pts = []
    grid = {}
    cell = 0.18

    def near(p):
        cx, cy, cz = int(p.x // cell), int(p.y // cell), int(p.z // cell)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for k in (-1, 0, 1):
                    yield from grid.get((cx + i, cy + j, cz + k), ())

    tries = 0
    while len(pts) < n_target and tries < 60000:
        tries += 1
        z = rng.uniform(0.03, BALLAST - 0.02)
        half = W / 2 + 0.3 - 0.5 * z / BALLAST
        y = rng.uniform(-half + 0.04, half - 0.04)
        x = rng.uniform(0.0, 0.26)
        r = rng.uniform(0.05, 0.08)
        p = Vector((x, y, z))
        if any((p - q).length < (r + rq) * 0.92 for q, rq in near(p)):
            continue
        pts.append((p, r))
        grid.setdefault((int(p.x // cell), int(p.y // cell), int(p.z // cell)), []).append((p, r))
    rocks = []
    for i, (p, r) in enumerate(pts):
        bmr = kit.make_rock_bm(rng, n=rng.randint(10, 15),
                               squash=(1.0, rng.uniform(0.65, 0.95), rng.uniform(0.55, 0.8)))
        ob = mesh_obj(f'grip_{i:03d}', bmr, C, gm)
        ob.scale = (r * 1.25,) * 3
        ob.location = (x0 + p.x, oy + p.y, top_soil + p.z)
        ob.rotation_euler = (rng.uniform(0, 6.3), rng.uniform(0, 6.3), rng.uniform(0, 6.3))
        ob.color = (1, 1, 1, 0.0)
        rocks.append(ob)
    # ties (first one sits right at the cut) + plates, rails running back
    tie_z = top_soil + BALLAST - 0.06
    bm = bmesh.new()
    for k in range(int(back / 0.62)):
        xc = x0 + 0.16 + k * 0.62
        bm_box(bm, (xc, oy, tie_z + 0.09), (0.24, 2.6, 0.18), mat_index=0)
        for sg in (-1, 1):
            bm_box(bm, (xc, oy + sg * (RY.GAUGE / 2 + 0.036), tie_z + 0.19), (0.2, 0.36, 0.02), mat_index=1)
    tie = mesh_obj('dio_ties', bm, C, [M.tie, M.iron])
    pr = [(-0.075, 0), (0.075, 0), (0.075, 0.012), (0.014, 0.03), (0.010, 0.112), (0.035, 0.122), (0.035, 0.168),
          (-0.035, 0.168), (-0.035, 0.122), (-0.010, 0.112), (-0.014, 0.03), (-0.075, 0.012)]
    rails = []
    for sg in (-1, 1):
        bm = bmesh.new()
        kit.bm_extrude_profile(bm, [(y, z) for y, z in pr], 0.0, back, mat_index=0)
        bm_box(bm, (back / 2, 0, 0.169), (back, 0.064, 0.004), mat_index=1)
        r = mesh_obj(f'dio_rail_{sg}', bm, C, [M.rail, M.steel])
        r.location = (x0, oy + sg * (RY.GAUGE / 2 + 0.036), tie_z + 0.2)
        rails.append(r)
    return {'rocks': rocks, 'pts': pts, 'tie': tie, 'rails': rails, 'soil': soil, 'top': top_soil,
            'core': core, 'C': C, 'tie_z': tie_z, 'x0': x0}
