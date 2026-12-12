"""The railyard set shared by every scene of the railroad short.

World layout (metres, camera usually looks toward +Y):
  track centreline passes (2.9, 0) heading TRACK_DIR (receding up-left on screen)
  the big ballast pile sits left of the work area, Tom / Boss stand between pile and track.
"""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

import kit
from kit import bm_box, bm_cyl, bm_sphere, collection, mat_flat, mat_noise, mat_wood, mesh_obj

TRACK_O = Vector((3.35, 0.0, 0.0))
TRACK_DIR = Vector((-0.35, 1.0, 0.0)).normalized()
TRACK_SIDE = Vector((TRACK_DIR.y, -TRACK_DIR.x, 0.0))   # right-hand side of travel (away from Tom)
BALLAST_H = 0.30
TIE_TOP = BALLAST_H + 0.035
RAIL_BASE = TIE_TOP + 0.016
GAUGE = 1.435
PILE_C = Vector((-3.0, 2.9, 0.0))
PILE_R = 3.1
PILE_H = 3.0


def _extrude_segmented(bm, prof, x0, x1, step, mat_index=0):
    """Extrude a closed YZ profile along X with a ring every `step` metres (so it can bend)."""
    n = max(1, int(round((x1 - x0) / step)))
    rings = [[bm.verts.new((x0 + (x1 - x0) * i / n, y, z)) for y, z in prof] for i in range(n + 1)]
    m = len(prof)
    faces = [bm.faces.new(list(reversed(rings[0]))), bm.faces.new(rings[-1])]
    for i in range(n):
        a, b = rings[i], rings[i + 1]
        for k in range(m):
            j = (k + 1) % m
            faces.append(bm.faces.new((a[k], a[j], b[j], b[k])))
    for f in faces:
        f.material_index = mat_index
    bmesh.ops.recalc_face_normals(bm, faces=faces)


def tp(t, off=0.0, z=0.0):
    """Point on the track frame: t along the track, off to the right side."""
    return TRACK_O + TRACK_DIR * t + TRACK_SIDE * off + Vector((0, 0, z))


def track_matrix():
    ang = math.atan2(TRACK_DIR.y, TRACK_DIR.x)
    return Matrix.Translation(TRACK_O) @ Matrix.Rotation(ang, 4, 'Z')


class Mats:
    def __init__(self):
        self.rock = mat_noise('rock', [(0.15, '#5f6164'), (0.45, '#85868a'), (0.7, '#9d9c97'), (0.95, '#b7b4ab')],
                              scale=2.2, detail=4, rough=0.9, bump=0.5, bump_scale=9, per_object=True)
        self.rock_base = mat_noise('rock_base', [(0.2, '#55575a'), (0.8, '#86878a')], scale=18, rough=0.95,
                                   bump=0.6, bump_scale=40, coord='Object')
        self.grass = mat_noise('ground_grass', [(0.25, '#6f7f4a'), (0.5, '#82915a'), (0.72, '#97a067'),
                                                (0.9, '#a89e72')], scale=0.09, detail=8, rough=0.95,
                               bump=0.25, bump_scale=6, distort=0.4)
        self.dirt = mat_noise('ground_dirt', [(0.2, '#85704f'), (0.42, '#9c8463'), (0.6, '#ad9573'),
                                              (0.85, '#bda783')],
                              scale=1.1, detail=12, rough=0.97, bump=0.55, bump_scale=22, distort=0.8)
        self.tie = mat_wood('tie_wood', '#3f3229', '#6a5646', scale=2.0, axis='Y', grain=10)
        self.rail = mat_noise('rail_rust', [(0.25, '#4f382c'), (0.7, '#7a5440')], scale=12, rough=0.75,
                              metal=0.3, bump=0.15)
        self.steel = mat_flat('rail_head', '#c8c8c4', rough=0.28, metal=0.9, spec=0.8)
        self.iron = mat_flat('iron_dark', '#2e2c2b', rough=0.6, metal=0.6)
        self.fence = mat_wood('fence_wood', '#7e6b57', '#a99680', scale=2.5, axis='Z', grain=8)
        self.fence_rail = mat_wood('fence_rail', '#7e6b57', '#a99680', scale=2.5, axis='X', grain=8)
        self.pole = mat_wood('pole_wood', '#5a4636', '#7a624c', scale=1.5, axis='Z', grain=6)
        self.glass = mat_flat('insulator', '#7fb3a3', rough=0.15, spec=0.9)
        self.wire = mat_flat('wire', '#222222', rough=0.5)
        self.shed = mat_wood('shed_planks', '#9a5040', '#b8664f', scale=2.0, axis='Z', grain=5)
        self.trim = mat_flat('trim_white', '#ebe5d6', rough=0.6)
        self.roof = mat_noise('roof_metal', [(0.3, '#46504c'), (0.8, '#5f6b66')], scale=6, rough=0.55,
                              metal=0.5, bump=0.1)
        self.window = mat_flat('window_glass', '#2b3a44', rough=0.08, spec=0.9)
        self.crate = mat_wood('crate_wood', '#a07848', '#cba070', scale=2.0, axis='X', grain=10)
        self.crate2 = mat_wood('crate_wood_v', '#8f6a40', '#b58d5c', scale=2.0, axis='Z', grain=10)
        self.leaf = mat_noise('leaf', [(0.3, '#55703f'), (0.6, '#6c8a4c'), (0.9, '#8aa35f')], scale=3,
                              rough=0.85, bump=0.4, per_object=True)
        self.leaf2 = mat_noise('leaf_dark', [(0.3, '#435c38'), (0.8, '#5f7a47')], scale=3, rough=0.85,
                               bump=0.4, per_object=True)
        self.bark = mat_noise('bark', [(0.3, '#4c3b2e'), (0.8, '#6a5340')], scale=8, rough=0.9, bump=0.5)
        self.hill = mat_noise('hill', [(0.3, '#7c9064'), (0.6, '#90a274'), (0.9, '#a3ad84')], scale=0.02,
                              rough=0.95, bump=0.0, coord='Object')
        self.flower_y = mat_flat('flower_y', '#e8cf5a', rough=0.6)
        self.flower_w = mat_flat('flower_w', '#f1eee4', rough=0.6)
        self.grassblade = mat_noise('grass_blade', [(0.3, '#6f8a45'), (0.8, '#94a85e')], scale=5, rough=0.8,
                                    bump=0.0, per_object=True)
        self.metal_red = mat_flat('barrow_red', '#a9473a', rough=0.45, metal=0.3)
        self.tire = mat_flat('tire', '#1f1f20', rough=0.8)
        self.handle = mat_wood('handle_wood', '#8b6a45', '#b48d5e', scale=2.0, axis='Z', grain=6)
        self.blade = mat_noise('shovel_blade', [(0.3, '#5d6166'), (0.8, '#8b9096')], scale=10, rough=0.45,
                               metal=0.85, bump=0.1)
        self.tool_blue = mat_flat('toolbox_blue', '#3d6e9c', rough=0.4, metal=0.2)
        self.signal = mat_flat('signal_black', '#262626', rough=0.5)
        self.lamp_g = mat_flat('lamp_green', '#5fae6a', rough=0.2, spec=0.9)
        self.lamp_r = mat_flat('lamp_red', '#9b3b32', rough=0.2, spec=0.9)
        self.barrel = mat_noise('barrel', [(0.3, '#3d5a73'), (0.8, '#4f6f8a')], scale=8, rough=0.5, metal=0.4,
                                bump=0.1)


def build(seed=11, detail=1.0):
    rng = random.Random(seed)
    M = Mats()
    C = collection('SET')
    rocks = kit.rock_library('ROCKS', M.rock, count=14, seed=seed)

    # ------------------------------------------------ ground
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=160)
    g = mesh_obj('ground', bm, C, M.grass)
    g.location = (0, 40, 0)

    # dirt work area (irregular), slightly above grass
    bm = bmesh.new()
    pts = []
    cx, cy = -0.6, 1.5
    for i in range(72):
        a = i / 72 * math.tau
        r = 6.4 + 0.7 * math.sin(3 * a + 1.3) + 0.4 * math.sin(7 * a + 0.4) + rng.uniform(-0.15, 0.15)
        pts.append(bm.verts.new((cx + r * math.cos(a) * 1.1, cy + r * math.sin(a), 0.004)))
    bm.faces.new(pts)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    dirt = mesh_obj('dirt_area', bm, C, M.dirt)
    # dirt strip along the track
    bm = bmesh.new()
    vs = [bm.verts.new(tp(t, o, 0.003)) for t, o in ((-30, -3.0), (90, -3.0), (90, 3.0), (-30, 3.0))]
    bm.faces.new(vs)
    mesh_obj('dirt_track', bm, C, M.dirt)

    # ------------------------------------------------ ballast bed (trapezoid) + rocks
    prof = [(-1.85, 0.0), (1.85, 0.0), (1.48, BALLAST_H), (-1.48, BALLAST_H)]
    for name, t0, t1, dens, smin, smax in (('ballast_near', -14, 24, 300 * detail, 0.040, 0.070),
                                          ('ballast_far', 24, 95, 70 * detail, 0.05, 0.085)):
        bm = bmesh.new()
        a = [bm.verts.new((t0, y, z)) for y, z in prof]
        b = [bm.verts.new((t1, y, z)) for y, z in prof]
        for i in range(4):
            j = (i + 1) % 4
            if i == 0:
                continue  # no bottom face
            bm.faces.new((a[i], a[j], b[j], b[i]))
        bm.faces.new(list(reversed(a)))
        bm.faces.new(b)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        # subdivide lengthwise for nicer instancing distribution
        ob = mesh_obj(name, bm, C, M.rock_base)
        ob.matrix_world = track_matrix()
        kit.scatter(ob, rocks, dens, smin, smax, seed=rng.randint(0, 999))

    # ------------------------------------------------ ties, plates, spikes (one unit, arrayed)
    bm = bmesh.new()
    bm_box(bm, (0, 0, TIE_TOP - 0.09), (0.23, 2.6, 0.18), mat_index=0)
    for sg in (-1, 1):
        yr = sg * (GAUGE / 2 + 0.036)
        bm_box(bm, (0, yr, TIE_TOP + 0.008), (0.19, 0.36, 0.016), mat_index=1)
        for dy in (-0.105, 0.105):
            for dx in (-0.05, 0.05):
                bm_box(bm, (dx, yr + dy, TIE_TOP + 0.03), (0.025, 0.025, 0.03), mat_index=1)
    tie = mesh_obj('ties', bm, C, [M.tie, M.iron])
    spacing = 0.62
    n = int((95 + 14) / spacing)
    arr = tie.modifiers.new('arr', 'ARRAY')
    arr.count = n
    arr.use_relative_offset = False
    arr.use_constant_offset = True
    arr.constant_offset_displace = (spacing, 0, 0)
    tie.matrix_world = track_matrix() @ Matrix.Translation((-14, 0, 0))

    # ------------------------------------------------ rails
    pr = [(-0.075, 0), (0.075, 0), (0.075, 0.012), (0.014, 0.03), (0.010, 0.112), (0.035, 0.122), (0.035, 0.168),
          (-0.035, 0.168), (-0.035, 0.122), (-0.010, 0.112), (-0.014, 0.03), (-0.075, 0.012)]
    bm = bmesh.new()
    for sg in (-1, 1):
        yr = sg * (GAUGE / 2 + 0.036)
        _extrude_segmented(bm, [(yr + y, RAIL_BASE + z) for y, z in pr], -14, 95, 0.5, mat_index=0)
        _extrude_segmented(bm, [(yr - 0.032, RAIL_BASE + 0.1665), (yr + 0.032, RAIL_BASE + 0.1665),
                                (yr + 0.032, RAIL_BASE + 0.1705), (yr - 0.032, RAIL_BASE + 0.1705)],
                           -14, 95, 0.5, mat_index=1)
    rails = mesh_obj('rails', bm, C, [M.rail, M.steel])
    rails.matrix_world = track_matrix()

    # ------------------------------------------------ the big ballast pile
    pile = build_pile(rng, M, C, rocks, detail)

    # loose stones spilling around pile toe and on the work area
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=True, segments=48, radius=PILE_R + 0.7)
    bmesh.ops.translate(bm, vec=(PILE_C.x, PILE_C.y, 0.01), verts=bm.verts)
    spill = mesh_obj('pile_spill', bm, C, M.rock_base)
    kit.scatter(spill, rocks, 26 * detail, 0.03, 0.06, seed=5, keep_base=False)
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=True, segments=48, radius=5.5)
    bmesh.ops.translate(bm, vec=(-0.6, 1.0, 0.01), verts=bm.verts)
    loose = mesh_obj('loose_stones', bm, C, M.rock_base)
    kit.scatter(loose, rocks, 5.0 * detail, 0.02, 0.05, seed=9, keep_base=False)

    # ------------------------------------------------ telegraph poles + wires (left of track, beyond pile)
    pole_tops = []
    for t in (-18, 8, 34, 60, 86):
        base = tp(t, -4.6)
        pole_tops.append(build_pole(M, C, base, rng))
    for a, b in zip(pole_tops, pole_tops[1:]):
        for k in range(len(a)):
            wire(C, M.wire, a[k], b[k], sag=0.35)

    # ------------------------------------------------ fence (right of track)
    build_fence(M, C, rng, -12, 70, 5.2)

    # ------------------------------------------------ tool shed + yard props right of track
    build_shed(M, C, tp(13, 9.0), math.atan2(TRACK_DIR.y, TRACK_DIR.x) + math.pi / 2)
    for i, (t, o, s, r) in enumerate(((9.5, 7.0, 0.7, 0.2), (10.3, 7.1, 0.6, -0.1), (9.9, 7.0, 0.55, 0.4))):
        p = tp(t, o)
        crate(M, C, p + Vector((0, 0, 0.7 if i == 2 else 0)), s, r)
    for t, o in ((16.5, 6.8), (17.2, 7.2)):
        barrel(M, C, tp(t, o))
    # spare ties stack beside the track
    for row in range(3):
        for k in range(4 - row):
            p = tp(7.5 + k * 0.26 + row * 0.13, 2.6, 0.09 + row * 0.18)
            bm = bmesh.new()
            bm_box(bm, (0, 0, 0), (0.23, 2.6, 0.17))
            ob = mesh_obj(f'spare_tie_{row}_{k}', bm, C, M.tie)
            ob.location = p
            ob.rotation_euler = (0, 0, math.atan2(TRACK_DIR.y, TRACK_DIR.x) + rng.uniform(-0.04, 0.04))

    # signal mast on the left of the track
    build_signal(M, C, tp(19, -2.6))

    # ------------------------------------------------ foreground props in the work area
    crate(M, C, Vector((0.95, -1.55, 0)), 0.55, 0.35)
    toolbox(M, C, Vector((0.9, -1.0, 0.0)), 0.5)
    wheelbarrow(M, C, Vector((-1.55, -1.35, 0)), math.radians(-35), rocks, M)
    pickaxe(M, C, Vector((0.15, -1.75, 0.0)), math.radians(28))
    bucket(M, C, Vector((0.78, -0.55, 0.0)))

    # ------------------------------------------------ plants
    plants(M, C, rng, detail)
    trees(M, C, rng)
    hills(M, C, rng)
    return M


# ------------------------------------------------------------------ pieces
def build_pile(rng, M, C, rocks, detail):
    bm = bmesh.new()
    rings, segs = 34, 96
    phase = [rng.uniform(0, 6.28) for _ in range(4)]
    top = bm.verts.new((PILE_C.x, PILE_C.y, PILE_H * 0.93))
    prev = None
    rows = []
    for i in range(1, rings + 1):
        fr = i / rings
        row = []
        for j in range(segs):
            a = j / segs * math.tau
            rr = PILE_R * (1 + 0.07 * math.sin(3 * a + phase[0]) + 0.04 * math.sin(5 * a + phase[1]))
            d = fr * rr
            h = PILE_H * (1 - fr) * (1 - 0.12 * math.exp(-(fr / 0.16) ** 2))
            h += 0.08 * math.sin(4 * a + phase[2] + fr * 6) * math.sin(fr * math.pi)
            h += 0.05 * math.sin(9 * a + phase[3]) * math.sin(fr * math.pi)
            h = max(h, 0.0) + 0.01
            row.append(bm.verts.new((PILE_C.x + d * math.cos(a), PILE_C.y + d * math.sin(a), h)))
        rows.append(row)
    for j in range(segs):
        bm.faces.new((top, rows[0][j], rows[0][(j + 1) % segs]))
    for i in range(rings - 1):
        for j in range(segs):
            k = (j + 1) % segs
            bm.faces.new((rows[i][j], rows[i + 1][j], rows[i + 1][k], rows[i][k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    pile = mesh_obj('rock_pile', bm, C, M.rock_base, smooth=True)
    kit.scatter(pile, rocks, 420 * detail, 0.04, 0.075, seed=3)
    return pile


def build_pole(M, C, base, rng):
    H = 7.2
    bm = bmesh.new()
    bm_cyl(bm, base, base + Vector((0, 0, H)), 0.13, seg=14, r1=0.10)
    arm_dir = TRACK_SIDE
    top = base + Vector((0, 0, H - 0.45))
    bm_box(bm, top, (0.12, 1.7, 0.1), rot_z=math.atan2(arm_dir.y, arm_dir.x) - math.pi / 2, mat_index=0)
    pole = mesh_obj('pole', bm, C, M.pole, smooth=False)
    tops = []
    bm = bmesh.new()
    for k in (-0.7, -0.3, 0.3, 0.7):
        p = top + arm_dir * k + Vector((0, 0, 0.05))
        bm_cyl(bm, p, p + Vector((0, 0, 0.1)), 0.035, seg=10, r1=0.025)
        tops.append(p + Vector((0, 0, 0.09)))
    mesh_obj('insulators', bm, C, M.glass, smooth=True)
    return tops


def wire(C, mat, a, b, sag=0.3, n=24):
    cd = bpy.data.curves.new('wire', 'CURVE')
    cd.dimensions = '3D'
    cd.bevel_depth = 0.008
    cd.bevel_resolution = 2
    sp = cd.splines.new('POLY')
    sp.points.add(n)
    for i in range(n + 1):
        t = i / n
        p = a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t)))
        sp.points[i].co = (*p, 1)
    ob = bpy.data.objects.new('wire', cd)
    cd.materials.append(mat)
    C.objects.link(ob)
    return ob


def build_fence(M, C, rng, t0, t1, off):
    step = 2.4
    t = t0
    ang = math.atan2(TRACK_DIR.y, TRACK_DIR.x)
    posts = []
    while t <= t1:
        p = tp(t, off + rng.uniform(-0.04, 0.04))
        bm = bmesh.new()
        bm_box(bm, p + Vector((0, 0, 0.6)), (0.12, 0.12, 1.2), rot_z=ang + rng.uniform(-0.1, 0.1))
        ob = mesh_obj('fence_post', bm, C, M.fence)
        ob.rotation_euler = (rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.02), 0)
        posts.append(p)
        t += step
    for a, b in zip(posts, posts[1:]):
        for hgt in (0.45, 0.95):
            bm = bmesh.new()
            mid = (a + b) / 2 + Vector((0, 0, hgt + rng.uniform(-0.03, 0.03)))
            bm_box(bm, Vector((0, 0, 0)), ((b - a).length + 0.1, 0.05, 0.11))
            ob = mesh_obj('fence_rail', bm, C, M.fence_rail)
            ob.location = mid
            ob.rotation_euler = (0, rng.uniform(-0.015, 0.015), ang)


def build_shed(M, C, p, rot):
    W, D, H = 4.2, 3.2, 2.5
    bm = bmesh.new()
    bm_box(bm, (0, 0, H / 2), (W, D, H), mat_index=0)
    # gable ends
    for sy in (-1, 1):
        y = sy * D / 2
        vs = [bm.verts.new((-W / 2, y, H)), bm.verts.new((W / 2, y, H)), bm.verts.new((0, y, H + 1.2))]
        f = bm.faces.new(vs if sy > 0 else list(reversed(vs)))
        f.material_index = 0
    # plank grooves (thin dark strips)
    # trim corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            bm_box(bm, (sx * W / 2, sy * D / 2, H / 2), (0.12, 0.12, H), mat_index=1)
    # door + window on the -Y face (front)
    bm_box(bm, (-0.8, -D / 2 - 0.02, 1.0), (1.0, 0.05, 2.0), mat_index=1)
    bm_box(bm, (-0.8, -D / 2 - 0.04, 1.0), (0.84, 0.05, 1.84), mat_index=0)
    bm_box(bm, (1.0, -D / 2 - 0.02, 1.45), (1.0, 0.05, 0.8), mat_index=1)
    bm_box(bm, (1.0, -D / 2 - 0.04, 1.45), (0.84, 0.05, 0.64), mat_index=3)
    bm_box(bm, (1.0, -D / 2 - 0.05, 1.45), (0.05, 0.05, 0.66), mat_index=1)
    bm_box(bm, (1.0, -D / 2 - 0.05, 1.45), (0.86, 0.05, 0.05), mat_index=1)
    bm_box(bm, (-0.45, -D / 2 - 0.08, 1.0), (0.06, 0.06, 0.06), mat_index=4)  # knob
    # roof: two slabs
    for sx in (-1, 1):
        ln = math.hypot(W / 2 + 0.35, 1.2 + 0.25)
        ang = math.atan2(1.2, W / 2)
        c = Vector((sx * (W / 4 + 0.08), 0, H + 0.6 + 0.12))
        vs = bm_box(bm, (0, 0, 0), (ln, D + 0.6, 0.1), mat_index=2)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Matrix.Rotation(-sx * ang, 4, 'Y'), verts=vs)
    ob = mesh_obj('shed', bm, C, [M.shed, M.trim, M.roof, M.window, M.iron])
    ob.location = p
    ob.rotation_euler = (0, 0, rot)
    return ob


def crate(M, C, p, s, rot):
    bm = bmesh.new()
    bm_box(bm, (0, 0, s / 2), (s, s, s), mat_index=0)
    e = 0.06 * s / 0.6
    for sx in (-1, 1):
        for sy in (-1, 1):
            bm_box(bm, (sx * (s / 2 - e / 2 + 0.005), sy * (s / 2 - e / 2 + 0.005), s / 2), (e, e, s + 0.01),
                   mat_index=1)
    for sz in (0, 1):
        for sx in (-1, 1):
            bm_box(bm, (sx * (s / 2 - e / 2 + 0.006), 0, e / 2 + sz * (s - e)), (e, s + 0.012, e), mat_index=1)
        for sy in (-1, 1):
            bm_box(bm, (0, sy * (s / 2 - e / 2 + 0.006), e / 2 + sz * (s - e)), (s + 0.012, e, e), mat_index=1)
    # diagonal brace on two faces
    for sy in (-1, 1):
        vs = bm_box(bm, (0, 0, 0), (s * 1.25, e * 0.8, e * 0.9), mat_index=1)
        bmesh.ops.transform(bm, matrix=Matrix.Translation((0, sy * (s / 2 + 0.008), s / 2))
                            @ Matrix.Rotation(math.radians(45), 4, 'Y'), verts=vs)
    ob = mesh_obj('crate', bm, C, [M.crate, M.crate2])
    ob.location = p
    ob.rotation_euler = (0, 0, rot)
    return ob


def barrel(M, C, p):
    bm = bmesh.new()
    bm_cyl(bm, (0, 0, 0), (0, 0, 0.9), 0.3, seg=24)
    for z in (0.15, 0.45, 0.75):
        bm_cyl(bm, (0, 0, z - 0.02), (0, 0, z + 0.02), 0.31, seg=24, mat_index=1)
    ob = mesh_obj('barrel', bm, C, [M.barrel, M.iron], smooth=True)
    ob.location = p


def toolbox(M, C, p, rot):
    bm = bmesh.new()
    bm_box(bm, (0, 0, 0.11), (0.5, 0.22, 0.22), mat_index=0)
    bm_box(bm, (0, 0, 0.225), (0.5, 0.18, 0.03), mat_index=0)
    bm_box(bm, (0, 0, 0.3), (0.3, 0.025, 0.025), mat_index=1)
    for sx in (-1, 1):
        bm_box(bm, (sx * 0.14, 0, 0.27), (0.025, 0.025, 0.08), mat_index=1)
    bm_box(bm, (0, -0.112, 0.2), (0.06, 0.01, 0.04), mat_index=2)
    ob = mesh_obj('toolbox', bm, C, [M.tool_blue, M.iron, M.steel])
    ob.location = p
    ob.rotation_euler = (0, 0, rot)


def wheelbarrow(M, C, p, rot, rocks, Mm):
    bm = bmesh.new()
    # tray: tapered box
    vs = bm_box(bm, (0, 0, 0), (0.7, 1.0, 0.32), mat_index=0)
    for v in vs:
        if v.co.z < 0:
            v.co.x *= 0.7
            v.co.y *= 0.75
    bmesh.ops.translate(bm, vec=(0, 0, 0.55), verts=vs)
    # handles
    for sx in (-1, 1):
        bm_cyl(bm, (sx * 0.28, -0.2, 0.42), (sx * 0.3, 1.05, 0.62), 0.022, seg=8, mat_index=1)
        bm_cyl(bm, (sx * 0.24, 0.35, 0.4), (sx * 0.24, 0.55, 0.0), 0.02, seg=8, mat_index=3)  # legs
    # wheel
    bm_cyl(bm, (-0.05, -0.62, 0.2), (0.05, -0.62, 0.2), 0.2, seg=24, mat_index=2)
    bm_cyl(bm, (-0.06, -0.62, 0.2), (0.06, -0.62, 0.2), 0.08, seg=16, mat_index=3)
    for sx in (-1, 1):
        bm_cyl(bm, (sx * 0.06, -0.62, 0.2), (sx * 0.2, -0.3, 0.45), 0.018, seg=8, mat_index=3)
    ob = mesh_obj('wheelbarrow', bm, C, [M.metal_red, M.handle, M.tire, M.iron], smooth=False)
    ob.location = p
    ob.rotation_euler = (0, 0, rot)
    # heap of rocks inside the tray
    bm = bmesh.new()
    bm_sphere(bm, (0, 0, 0.66), 1.0, scale=(0.3, 0.42, 0.1), seg=16, rings=8)
    heap = mesh_obj('barrow_rocks', bm, C, Mm.rock_base, smooth=True)
    heap.parent = ob
    kit.scatter(heap, rocks, 500, 0.035, 0.055, seed=21)


def pickaxe(M, C, p, rot):
    bm = bmesh.new()
    bm_cyl(bm, (0, -0.45, 0.035), (0, 0.45, 0.035), 0.022, seg=10, mat_index=0)
    # curved head: two tapered prongs
    bm_cyl(bm, (0, 0.40, 0.035), (0.30, 0.47, 0.03), 0.03, seg=8, r1=0.006, mat_index=1)
    bm_cyl(bm, (0, 0.40, 0.035), (-0.26, 0.46, 0.03), 0.03, seg=8, r1=0.012, mat_index=1)
    bm_cyl(bm, (0, 0.36, 0.035), (0, 0.44, 0.035), 0.04, seg=10, mat_index=1)
    ob = mesh_obj('pickaxe', bm, C, [M.handle, M.blade])
    ob.location = p
    ob.rotation_euler = (0, 0, rot)


def bucket(M, C, p):
    bm = bmesh.new()
    ret = bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.14, radius2=0.18, depth=0.3)
    bmesh.ops.translate(bm, vec=(0, 0, 0.15), verts=ret['verts'])
    top = [f for f in bm.faces if f.normal.z > 0.9 and f.calc_center_median().z > 0.29]
    bmesh.ops.inset_region(bm, faces=top, thickness=0.012)
    bmesh.ops.translate(bm, vec=(0, 0, -0.06), verts=list({v for f in top for v in f.verts}))
    for f in top:
        f.material_index = 1
    # handle
    for i in range(12):
        a0, a1 = math.pi * i / 12, math.pi * (i + 1) / 12
        bm_cyl(bm, (0.18 * math.cos(a0), 0, 0.3 + 0.16 * math.sin(a0)),
               (0.18 * math.cos(a1), 0, 0.3 + 0.16 * math.sin(a1)), 0.006, seg=6, mat_index=2)
    # spikes poking out
    for k in range(6):
        a = k * 1.1
        bm_cyl(bm, (0.07 * math.cos(a), 0.07 * math.sin(a), 0.2), (0.09 * math.cos(a), 0.09 * math.sin(a), 0.33),
               0.008, seg=6, mat_index=2)
    ob = mesh_obj('spike_bucket', bm, C, [M.steel, M.rock_base, M.iron], smooth=False)
    ob.location = p


def build_signal(M, C, p):
    bm = bmesh.new()
    bm_cyl(bm, p, p + Vector((0, 0, 4.2)), 0.07, seg=12, mat_index=0)
    bm_box(bm, p + Vector((0, 0, 0.1)), (0.5, 0.5, 0.2), mat_index=0)
    head = p + Vector((0, 0, 4.0))
    face = -TRACK_DIR
    bm_box(bm, head, (0.36, 0.3, 0.8), rot_z=math.atan2(TRACK_DIR.y, TRACK_DIR.x), mat_index=0)
    for k, mi in ((0.2, 1), (-0.2, 2)):
        c = head + Vector((0, 0, k)) + face * 0.17
        bm_sphere(bm, c, 0.09, scale=(1, 1, 1), seg=14, rings=8, mat_index=mi)
    # ladder rungs
    for i in range(10):
        z = 0.5 + i * 0.32
        bm_box(bm, p + TRACK_SIDE * 0.12 + Vector((0, 0, z)), (0.05, 0.05, 0.02), mat_index=0)
    mesh_obj('signal', bm, C, [M.signal, M.lamp_g, M.lamp_r])


def _bush_bm(bm, rng, c, size, mi=0):
    for k in range(rng.randint(4, 7)):
        off = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(0.2, 0.9))) * size * 0.6
        r = size * rng.uniform(0.45, 0.75)
        ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
        for v in ret['verts']:
            v.co += Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))) * r * 0.12
            v.co += c + off
        for f in {f for v in ret['verts'] for f in v.link_faces}:
            f.material_index = mi


def plants(M, C, rng, detail):
    # grass tuft library
    lib = collection('GRASS_LIB')
    for i in range(6):
        bm = bmesh.new()
        for b in range(rng.randint(7, 12)):
            a = rng.uniform(0, math.tau)
            h = rng.uniform(0.12, 0.3)
            lean = rng.uniform(0.0, 0.35)
            w = 0.012
            base = Vector((math.cos(a), math.sin(a), 0)) * rng.uniform(0, 0.05)
            tip = base + Vector((math.cos(a) * lean * h, math.sin(a) * lean * h, h))
            side = Vector((-math.sin(a), math.cos(a), 0)) * w
            v = [bm.verts.new(base - side), bm.verts.new(base + side), bm.verts.new(tip)]
            bm.faces.new(v)
        mesh_obj(f'tuft_{i}', bm, lib, M.grassblade)
    for i in range(2):
        bm = bmesh.new()
        for b in range(5):
            a = rng.uniform(0, math.tau)
            base = Vector((math.cos(a), math.sin(a), 0)) * 0.05
            top = base + Vector((0, 0, rng.uniform(0.2, 0.35)))
            bm_cyl(bm, base, top, 0.006, seg=5, mat_index=0)
            bm_sphere(bm, top, 0.03, seg=8, rings=5, mat_index=1)
        mesh_obj(f'flower_{i}', bm, lib, [M.grassblade, M.flower_y if i == 0 else M.flower_w])
    kit._find_layer_coll(bpy.context.view_layer.layer_collection, lib.name).exclude = True

    # grass rings: everywhere outside the dirt area (big ring), denser along the fence line
    bm = bmesh.new()
    inner, outer = 8.6, 26
    segs = 64
    vi = [bm.verts.new((-0.6 + inner * math.cos(a) * 1.1, 1.5 + inner * math.sin(a), 0))
          for a in [i / segs * math.tau for i in range(segs)]]
    vo = [bm.verts.new((-0.6 + outer * math.cos(a), 1.5 + outer * math.sin(a), 0))
          for a in [i / segs * math.tau for i in range(segs)]]
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((vi[i], vo[i], vo[j], vi[j]))
    ring = mesh_obj('grass_ring', bm, C, M.grass)
    ring.hide_render = False
    kit.scatter(ring, lib, 7 * detail, 0.6, 1.15, seed=13, keep_base=False, align_normal=False)
    # tufts near fence and track sides
    bm = bmesh.new()
    for o0, o1 in ((2.2, 4.8), (5.6, 8.0)):
        vs = [bm.verts.new(tp(t, o, 0.005)) for t, o in ((-10, o0), (70, o0), (70, o1), (-10, o1))]
        bm.faces.new(vs)
    side = mesh_obj('grass_trackside', bm, C, M.grass)
    side.hide_render = True
    kit.scatter(side, lib, 6 * detail, 0.6, 1.1, seed=17, keep_base=False)
    side.hide_render = False
    # bushes
    bm = bmesh.new()
    for t, o, sz in ((3, 6.4, 0.55), (11.5, 5.9, 0.7), (21, 6.2, 0.8), (28, 5.8, 0.6), (-3, 6.1, 0.6),
                     (5, -5.3, 0.5), (14, -5.6, 0.8), (24, -5.0, 0.6)):
        _bush_bm(bm, rng, tp(t, o), sz, mi=rng.randint(0, 1))
    # a few bushes around the work area edge (left / back)
    for p, sz in (((-6.8, 4.5, 0), 0.8), ((-5.5, 6.8, 0), 0.6), ((-7.6, 1.0, 0), 0.7), ((-4.6, -2.6, 0), 0.45)):
        _bush_bm(bm, rng, Vector(p), sz, mi=rng.randint(0, 1))
    mesh_obj('bushes', bm, C, [M.leaf, M.leaf2], smooth=True)


def trees(M, C, rng):
    spots = []
    for i in range(60):
        t = rng.uniform(-10, 90)
        o = rng.choice((-1, 1)) * rng.uniform(10, 26)
        p = tp(t, o)
        if (p - PILE_C).length < 6 or (p - tp(13, 9)).length < 5:
            continue
        spots.append(p)
    for p in spots:
        bm = bmesh.new()
        h = rng.uniform(2.6, 4.2)
        bm_cyl(bm, p, p + Vector((0, 0, h)), 0.16, seg=8, r1=0.09, mat_index=0)
        _bush_bm(bm, rng, p + Vector((0, 0, h * 0.8)), rng.uniform(1.0, 1.6), mi=rng.randint(1, 2))
        mesh_obj('tree', bm, C, [M.bark, M.leaf, M.leaf2], smooth=True)


def hills(M, C, rng):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=60, y_segments=20, size=1)
    for v in bm.verts:
        x = v.co.x * 220
        y = 95 + (v.co.y + 1) * 45
        z = (6 + 5 * math.sin(x * 0.03 + 1) + 3 * math.sin(x * 0.071 + 2)) * (0.35 + 0.65 * (v.co.y + 1) / 2)
        v.co = Vector((x, y, z - 0.5))
    mesh_obj('hills', bm, C, M.hill, smooth=True)


def shovel(M, C, name='shovel'):
    """Shovel with origin at the blade tip, shaft along local +Z, blade face toward -Y. Length 1.45 m."""
    bm = bmesh.new()
    # blade: slightly cupped plate with pointed tip
    pts = [(-0.13, 0.30), (0.13, 0.30), (0.135, 0.12), (0.06, 0.02), (0.0, 0.0), (-0.06, 0.02), (-0.135, 0.12)]
    top = [bm.verts.new((x, -0.012 * (1 - (x / 0.135) ** 2), z)) for x, z in pts]
    bot = [bm.verts.new((x, 0.012 - 0.012 * (1 - (x / 0.135) ** 2), z)) for x, z in pts]
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((top[i], top[j], bot[j], bot[i]))
    for f in bm.faces:
        f.material_index = 0
    bm_cyl(bm, (0, 0, 0.26), (0, 0, 0.42), 0.03, seg=12, r1=0.022, mat_index=0)   # socket
    bm_cyl(bm, (0, 0, 0.40), (0, 0, 1.30), 0.019, seg=12, mat_index=1)            # shaft
    bm_cyl(bm, (-0.07, 0, 1.30), (0.07, 0, 1.30), 0.012, seg=8, mat_index=0)       # D-grip base
    bm_cyl(bm, (-0.07, 0, 1.30), (0.0, 0, 1.45), 0.012, seg=8, mat_index=0)
    bm_cyl(bm, (0.07, 0, 1.30), (0.0, 0, 1.45), 0.012, seg=8, mat_index=0)
    bm_cyl(bm, (-0.06, 0, 1.43), (0.06, 0, 1.43), 0.017, seg=10, mat_index=1)      # grip bar
    ob = mesh_obj(name, bm, C, [M.blade, M.handle], smooth=False)
    ob.rotation_mode = 'QUATERNION'
    return ob
