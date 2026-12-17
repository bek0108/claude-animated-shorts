"""The Olsen farm, Fruita, Colorado, 1945: the set shared by every farm scene of the headless chicken short.

World layout (metres, the camera usually looks toward +Y):
  the chopping block stands at BLOCK, the yard is bare dirt around the origin,
  red barn back-left, white farmhouse with porch back-right, chicken coop + wire run on the right,
  split-rail fence behind the yard, windmill and cottonwoods beyond, red sandstone cliffs far away.
"""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

import kit
from kit import bm_box, bm_cyl, bm_sphere, collection, mat_flat, mat_noise, mat_wood, mesh_obj, new_mat, srgb, _bsdf

BLOCK = Vector((-1.2, 1.25, 0.0))
COOP = Vector((3.2, 4.7, 0.0))
BARN = Vector((-4.8, 12.5, 0.0))
HOUSE = Vector((6.2, 15.0, 0.0))
FENCE_Y = 7.6


class Mats:
    def __init__(self):
        self.grass = mat_noise('ground_grass', [(0.25, '#6f8a45'), (0.5, '#86a052'), (0.72, '#9db264'),
                                                (0.9, '#b3b178')], scale=0.09, detail=8, rough=0.95,
                               bump=0.25, bump_scale=6, distort=0.4)
        self.dirt = mat_noise('ground_dirt', [(0.2, '#9a7a55'), (0.42, '#ad8d65'), (0.6, '#bf9f76'),
                                              (0.85, '#cfb38a')],
                              scale=1.1, detail=12, rough=0.97, bump=0.55, bump_scale=22, distort=0.8)
        self.barn = mat_wood('barn_red', '#a4302a', '#c4433a', scale=2.0, axis='Z', grain=5, rough=0.6)
        self.trim = mat_flat('trim_white', '#f2eee4', rough=0.5)
        self.roof_tin = mat_noise('roof_tin', [(0.3, '#6d7672'), (0.8, '#8a9490')], scale=6, rough=0.45,
                                  metal=0.55, bump=0.1)
        self.shingle = mat_noise('roof_shingle', [(0.3, '#4c4f57'), (0.8, '#636874')], scale=14, rough=0.7,
                                 bump=0.3, bump_scale=30)
        self.clap = mat_wood('house_clapboard', '#e8e2d2', '#f6f2e8', scale=1.0, axis='X', grain=3, rough=0.55)
        self.window = mat_flat('window_glass', '#2f4a5c', rough=0.06, spec=0.9)
        self.door_red = mat_flat('door_red', '#b03a2e', rough=0.4)
        self.porch = mat_wood('porch_boards', '#8c6c4c', '#b08a62', scale=2.0, axis='X', grain=10)
        self.fence = mat_wood('fence_wood', '#7e6b57', '#a99680', scale=2.5, axis='Z', grain=8)
        self.fence_rail = mat_wood('fence_rail', '#7e6b57', '#a99680', scale=2.5, axis='X', grain=8)
        self.coop = mat_wood('coop_wood', '#c79a55', '#e0b874', scale=2.0, axis='Z', grain=6)
        self.mesh = self._wire_mesh()
        self.stump = mat_noise('bark', [(0.3, '#5a4330'), (0.8, '#7a5c40')], scale=9, rough=0.9, bump=0.6)
        self.stump_top = mat_wood('stump_top', '#b88f5f', '#dcb882', scale=6.0, axis='Z', grain=1.5)
        self.chip = mat_flat('wood_chip', '#e2c08c', rough=0.7)
        self.hay = mat_noise('hay', [(0.3, '#c9a24a'), (0.6, '#dcb85a'), (0.9, '#ebcf78')], scale=30,
                             stretch=(1, 1, 0.08), rough=0.8, bump=0.6)
        self.twine = mat_flat('twine', '#8a6a3a', rough=0.8)
        self.galv = mat_noise('galvanized', [(0.3, '#9aa2a6'), (0.8, '#c3c9cc')], scale=14, rough=0.35,
                              metal=0.85, bump=0.05)
        self.iron = mat_flat('iron_dark', '#2e2c2b', rough=0.6, metal=0.6)
        self.water = mat_flat('water', '#5f9fc4', rough=0.05, spec=1.0)
        self.sack = mat_noise('feed_sack', [(0.3, '#d8c8a0'), (0.8, '#ece0bf')], scale=60, rough=0.9, bump=0.3)
        self.sack_print = mat_flat('sack_print', '#b8473a', rough=0.8)
        self.grain = mat_flat('grain', '#f0c43c', rough=0.5)
        self.leaf = mat_noise('leaf', [(0.3, '#4f7a3a'), (0.6, '#67954a'), (0.9, '#86b05a')], scale=3,
                              rough=0.85, bump=0.4, per_object=True)
        self.leaf2 = mat_noise('leaf_dark', [(0.3, '#3d6534'), (0.8, '#5a8442')], scale=3, rough=0.85,
                               bump=0.4, per_object=True)
        self.bark = mat_noise('bark_tree', [(0.3, '#5c4a3a'), (0.8, '#7a6450')], scale=8, rough=0.9, bump=0.5)
        self.grassblade = mat_noise('grass_blade', [(0.3, '#6f9a45'), (0.8, '#9cbc5e')], scale=5, rough=0.8,
                                    bump=0.0, per_object=True)
        self.flower_y = mat_flat('flower_y', '#f2c230', rough=0.5)
        self.flower_c = mat_flat('flower_center', '#5a3a1e', rough=0.7)
        self.flower_w = mat_flat('flower_w', '#f4f1e8', rough=0.6)
        self.flower_p = mat_flat('flower_p', '#d9608a', rough=0.6)
        self.cliff = mat_noise('hill_cliff', [(0.2, '#a9502e'), (0.45, '#c46a3c'), (0.6, '#d9925e'),
                                              (0.8, '#b85a34'), (0.95, '#e0b48a')],
                               scale=0.35, detail=3, rough=0.95, bump=0.0, stretch=(0.05, 0.05, 1.0))
        self.sage = mat_noise('hill_sage', [(0.3, '#8f9a6a'), (0.7, '#a7ad7e'), (0.95, '#c2b98c')],
                              scale=0.05, rough=0.95, bump=0.0)
        self.windmill = mat_flat('windmill_steel', '#d9dcdc', rough=0.3, metal=0.6)
        self.blade = mat_flat('windmill_blade', '#eeeae0', rough=0.35, metal=0.3)
        self.vane = mat_flat('windmill_vane', '#b5342b', rough=0.4)
        self.wheel = mat_wood('wagon_wheel', '#7a5a3a', '#a07a50', scale=2.0, axis='Z', grain=6)
        self.can = mat_flat('milk_can', '#c9cfd2', rough=0.25, metal=0.9)
        self.axe_head = mat_noise('axe_head', [(0.3, '#55595e'), (0.8, '#7d8288')], scale=10, rough=0.4,
                                  metal=0.85, bump=0.1)
        self.axe_edge = mat_flat('axe_edge', '#d8dcdf', rough=0.2, metal=1.0)
        self.handle = mat_wood('handle_wood', '#9a7246', '#c49a64', scale=2.0, axis='Z', grain=6)
        self.trough = mat_wood('trough_wood', '#6f5a44', '#927a5e', scale=2.0, axis='X', grain=8)
        self.pump = mat_flat('pump_green', '#3f7a52', rough=0.4, metal=0.4)
        self.lamp = mat_flat('lamp_glass', '#ffe9b0', rough=0.1)

    def _wire_mesh(self):
        """Chicken wire: hex-ish grid via two crossed sine bands, alpha-cut."""
        m = new_mat('chicken_wire')
        nt = m.node_tree
        b = _bsdf(m)
        tc = nt.nodes.new('ShaderNodeTexCoord')
        brick = nt.nodes.new('ShaderNodeTexBrick')
        brick.inputs['Scale'].default_value = 30
        brick.inputs['Mortar Size'].default_value = 0.08
        brick.inputs['Brick Width'].default_value = 0.6
        brick.inputs['Row Height'].default_value = 0.5
        brick.offset = 0.5
        nt.links.new(tc.outputs['UV'], brick.inputs['Vector'])
        b.inputs['Base Color'].default_value = srgb('#b9bfc2')
        b.inputs['Metallic'].default_value = 0.8
        b.inputs['Roughness'].default_value = 0.35
        nt.links.new(brick.outputs['Fac'], b.inputs['Alpha'])
        try:
            m.surface_render_method = 'DITHERED'
        except Exception:
            m.blend_method = 'CLIP'
        m.diffuse_color = srgb('#b9bfc2')
        return m


# ------------------------------------------------------------------ build
def build(seed=5, detail=1.0):
    rng = random.Random(seed)
    M = Mats()
    C = collection('SET')

    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=170)
    g = mesh_obj('ground', bm, C, M.grass)
    g.location = (0, 60, 0)

    # bare dirt yard, irregular, with a worn path to the barn and the house
    bm = bmesh.new()
    pts = []
    cx, cy = 0.2, 2.2
    for i in range(80):
        a = i / 80 * math.tau
        r = 6.0 + 0.7 * math.sin(3 * a + 0.7) + 0.4 * math.sin(7 * a + 2.1) + rng.uniform(-0.15, 0.15)
        pts.append(bm.verts.new((cx + r * math.cos(a) * 1.25, cy + r * math.sin(a), 0.004)))
    bm.faces.new(pts)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    mesh_obj('ground_dirt_yard', bm, C, M.dirt)
    for a, b, w in ((Vector((-1.6, 6.5)), BARN + Vector((0.0, -4.2, 0)), 1.8),
                    (Vector((1.4, 7.0)), HOUSE + Vector((-1.0, -5.2, 0)), 1.2)):
        bm = bmesh.new()
        d = (Vector((b.x, b.y)) - a)
        sd = Vector((-d.y, d.x)).normalized() * w / 2
        vs = [bm.verts.new((p.x, p.y, 0.003)) for p in (a - sd, a + sd, Vector((b.x, b.y)) + sd,
                                                         Vector((b.x, b.y)) - sd)]
        bm.faces.new(vs)
        mesh_obj('ground_dirt_path', bm, C, M.dirt)

    barn(M, C, BARN)
    house(M, C, HOUSE)
    coop(M, C, COOP, rng)
    chopping_block(M, C, BLOCK, rng)
    split_rail_fence(M, C, rng, -18.0, -2.4, FENCE_Y)
    split_rail_fence(M, C, rng, 2.3, 12.7, FENCE_Y)
    windmill(M, C, Vector((-11.0, 22.0, 0)))
    # props
    for p, r in ((BARN + Vector((3.6, -4.6, 0)), 0.1), (BARN + Vector((4.3, -3.6, 0)), -0.3),
                 (BARN + Vector((3.9, -4.1, 0.46)), 0.05)):
        hay_bale(M, C, p, r)
    for p in (HOUSE + Vector((-4.1, -3.9, 0)), HOUSE + Vector((-3.6, -4.2, 0))):
        milk_can(M, C, p)
    trough(M, C, COOP + Vector((-1.3, -1.9, 0)), 0.2)
    feed_sack(M, C, COOP + Vector((-1.2, -0.3, 0)), -0.4)
    pail(M, C, COOP + Vector((-0.6, -1.25, 0)))
    wagon_wheel(M, C, Vector((-3.5, FENCE_Y - 0.12, 0)), 0.0)
    pump(M, C, Vector((1.4, 8.6, 0)))
    scatter_grain(M, C, Vector((0.5, 0.2, 0)), 1.5, rng, n=int(200 * detail))
    scatter_grain(M, C, COOP + Vector((-0.4, -1.0, 0)), 1.0, rng, n=int(140 * detail))

    plants(M, C, rng, detail)
    trees(M, C, rng)
    backdrop(M, C, rng)
    return M


# ------------------------------------------------------------------ buildings
def barn(M, C, p):
    """Red gambrel barn, white trim, big X-braced doors and a hayloft door. Front faces -Y."""
    W, D, H = 7.0, 8.0, 4.2
    bm = bmesh.new()
    bm_box(bm, (0, 0, H / 2), (W, D, H), mat_index=0)
    # gambrel profile on both gable ends
    prof = [(-W / 2, H), (W / 2, H), (W / 2 - 0.9, H + 1.9), (0.9, H + 2.9), (-0.9, H + 2.9), (-W / 2 + 0.9, H + 1.9)]
    for sy in (-1, 1):
        y = sy * D / 2
        vs = [bm.verts.new((x, y, z)) for x, z in prof]
        f = bm.faces.new(vs if sy > 0 else list(reversed(vs)))
        f.material_index = 0
    # roof slabs (4 planes per side) following the gambrel
    segs = [((-W / 2 - 0.25, H - 0.15), (-W / 2 + 0.9, H + 1.9)), ((-W / 2 + 0.9, H + 1.9), (0.0, H + 3.05))]
    for (x0, z0), (x1, z1) in segs:
        for sx in (-1, 1):
            a = Vector((sx * x0, 0, z0))
            b = Vector((sx * x1, 0, z1))
            ln = (b - a).length + 0.05
            ang = math.atan2(b.z - a.z, b.x - a.x)
            vs = bm_box(bm, (0, 0, 0), (ln, D + 0.7, 0.12), mat_index=2)
            c = (a + b) / 2 + Vector((-math.sin(ang), 0, math.cos(ang))) * 0.06
            bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Matrix.Rotation(-ang, 4, 'Y'), verts=vs)
    # white corner trim, eaves trim, front doors with X braces, hayloft door, louvred window
    for sx in (-1, 1):
        for sy in (-1, 1):
            bm_box(bm, (sx * W / 2, sy * D / 2, H / 2), (0.16, 0.16, H), mat_index=1)
    fy = -D / 2 - 0.03
    for dx in (-0.95, 0.95):
        bm_box(bm, (dx, fy, 1.45), (1.8, 0.06, 2.9), mat_index=0)
        for vx in (-0.85, 0.85):
            bm_box(bm, (dx + vx, fy - 0.04, 1.45), (0.12, 0.06, 2.9), mat_index=1)
        for vz in (0.06, 1.45, 2.84):
            bm_box(bm, (dx, fy - 0.04, vz), (1.8, 0.06, 0.12), mat_index=1)
        for sgn in (-1, 1):
            vs = bm_box(bm, (0, 0, 0), (2.05, 0.06, 0.12), mat_index=1)
            bmesh.ops.transform(bm, matrix=Matrix.Translation((dx, fy - 0.05, 0.76)) @
                                Matrix.Rotation(sgn * math.atan2(1.38, 1.7), 4, 'Y'), verts=vs)
            vs = bm_box(bm, (0, 0, 0), (2.05, 0.06, 0.12), mat_index=1)
            bmesh.ops.transform(bm, matrix=Matrix.Translation((dx, fy - 0.05, 2.14)) @
                                Matrix.Rotation(sgn * math.atan2(1.38, 1.7), 4, 'Y'), verts=vs)
    bm_box(bm, (0, fy, 4.95), (1.6, 0.06, 1.5), mat_index=0)
    for vx in (-0.8, 0.8):
        bm_box(bm, (vx, fy - 0.04, 4.95), (0.12, 0.06, 1.5), mat_index=1)
    for vz in (4.2, 5.7):
        bm_box(bm, (0, fy - 0.04, vz), (1.6, 0.06, 0.12), mat_index=1)
    vs = bm_box(bm, (0, 0, 0), (2.05, 0.06, 0.12), mat_index=1)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, fy - 0.05, 4.95)) @
                        Matrix.Rotation(math.atan2(1.38, 1.5), 4, 'Y'), verts=vs)
    # hay hood beam
    bm_box(bm, (0, -D / 2 - 0.5, H + 2.75), (0.2, 1.1, 0.2), mat_index=1)
    # side windows
    for y in (-2.0, 1.0):
        for sx in (-1, 1):
            bm_box(bm, (sx * (W / 2 + 0.03), y, 2.3), (0.06, 0.95, 0.95), mat_index=1)
            bm_box(bm, (sx * (W / 2 + 0.05), y, 2.3), (0.06, 0.75, 0.75), mat_index=3)
    # cupola on the ridge
    bm_box(bm, (0, 0.5, H + 3.35), (0.9, 0.9, 0.7), mat_index=1)
    vs = bm_box(bm, (0, 0.5, H + 3.85), (1.15, 1.15, 0.12), mat_index=2)
    bm_cyl(bm, (0, 0.5, H + 3.9), (0, 0.5, H + 4.3), 0.62, seg=4, r1=0.02, mat_index=2)
    bm_cyl(bm, (0, 0.5, H + 4.3), (0, 0.5, H + 4.9), 0.02, seg=6, mat_index=4)
    bm_box(bm, (0.12, 0.5, H + 4.75), (0.35, 0.02, 0.12), mat_index=4)   # weathervane arrow
    ob = mesh_obj('barn', bm, C, [M.barn, M.trim, M.roof_tin, M.window, M.iron])
    ob.location = p
    ob.rotation_euler = (0, 0, math.radians(8))
    return ob


def house(M, C, p):
    """White clapboard farmhouse with a deep front porch, red door, shutters. Front faces -Y."""
    W, D, H = 7.2, 6.0, 3.3
    bm = bmesh.new()
    bm_box(bm, (0, 0, H / 2 + 0.45), (W, D, H), mat_index=0)
    bm_box(bm, (0, 0, 0.225), (W + 0.1, D + 0.1, 0.45), mat_index=5)          # foundation
    for sx in (-1, 1):
        x = sx * W / 2
        vs = [bm.verts.new((x, -D / 2, H + 0.45)), bm.verts.new((x, D / 2, H + 0.45)),
              bm.verts.new((x, 0, H + 0.45 + 2.0))]
        f = bm.faces.new(vs if sx > 0 else list(reversed(vs)))
        f.material_index = 0
    for sy in (-1, 1):
        ln = math.hypot(D / 2 + 0.5, 2.0 + 0.3)
        ang = math.atan2(2.0, D / 2)
        vs = bm_box(bm, (0, 0, 0), (W + 0.7, ln, 0.14), mat_index=2)
        bmesh.ops.transform(bm, matrix=Matrix.Translation((0, sy * (D / 4 + 0.12), H + 0.45 + 1.06)) @
                            Matrix.Rotation(sy * ang, 4, 'X'), verts=vs)
    bm_box(bm, (1.8, 0.6, H + 2.6), (0.55, 0.55, 1.6), mat_index=6)            # chimney
    for sx in (-1, 1):
        for sy in (-1, 1):
            bm_box(bm, (sx * W / 2, sy * D / 2, H / 2 + 0.45), (0.14, 0.14, H), mat_index=1)
    fy = -D / 2 - 0.03
    # door + windows with shutters
    bm_box(bm, (0, fy, 1.5), (1.15, 0.06, 2.2), mat_index=1)
    bm_box(bm, (0, fy - 0.03, 1.47), (0.95, 0.06, 2.05), mat_index=3)
    bm_sphere(bm, (0.33, fy - 0.08, 1.45), 0.04, mat_index=4)
    for x in (-2.3, 2.3):
        for z in (1.9,):
            bm_box(bm, (x, fy, z), (1.2, 0.06, 1.45), mat_index=1)
            bm_box(bm, (x, fy - 0.03, z), (1.0, 0.06, 1.25), mat_index=7)
            bm_box(bm, (x, fy - 0.06, z), (0.05, 0.05, 1.25), mat_index=1)
            bm_box(bm, (x, fy - 0.06, z), (1.0, 0.05, 0.05), mat_index=1)
            for s in (-1, 1):
                bm_box(bm, (x + s * 0.82, fy - 0.03, z), (0.36, 0.06, 1.4), mat_index=8)
    for x in (-1.8, 1.8):
        bm_box(bm, (x, fy, H + 1.25), (0.9, 0.06, 0.9), mat_index=1)
        bm_box(bm, (x, fy - 0.03, H + 1.25), (0.74, 0.06, 0.74), mat_index=7)
    # porch: deck, posts, railing, roof
    PD = 2.0
    bm_box(bm, (0, -D / 2 - PD / 2, 0.38), (W + 0.3, PD, 0.12), mat_index=9)
    for k in range(3):
        bm_box(bm, (0, -D / 2 - PD - 0.18 - 0.28 * k, 0.32 - 0.12 * k), (1.6, 0.3, 0.1), mat_index=9)
    for x in (-W / 2, -W / 4 - 0.4, W / 4 + 0.4, W / 2):
        bm_box(bm, (x, -D / 2 - PD + 0.1, 1.55), (0.14, 0.14, 2.3), mat_index=1)
    for x0, x1 in ((-W / 2, -W / 4 - 0.4), (W / 4 + 0.4, W / 2)):
        bm_box(bm, ((x0 + x1) / 2, -D / 2 - PD + 0.1, 1.25), (x1 - x0, 0.08, 0.08), mat_index=1)
        n = int((x1 - x0) / 0.16)
        for k in range(1, n):
            bm_box(bm, (x0 + k * (x1 - x0) / n, -D / 2 - PD + 0.1, 0.83), (0.04, 0.04, 0.8), mat_index=1)
    vs = bm_box(bm, (0, 0, 0), (W + 0.5, PD + 0.35, 0.12), mat_index=2)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, -D / 2 - PD / 2 + 0.05, 2.85)) @
                        Matrix.Rotation(math.radians(-10), 4, 'X'), verts=vs)
    bm_cyl(bm, (-1.2, -D / 2 - 0.4, 2.2), (-1.2, -D / 2 - 0.4, 2.55), 0.012, seg=6, mat_index=4)
    bm_sphere(bm, (-1.2, -D / 2 - 0.4, 2.12), 0.09, scale=(1, 1, 1.3), seg=12, rings=8, mat_index=10)
    stone = mat_noise('stone_found', [(0.3, '#8f8678'), (0.8, '#b2a998')], scale=6, rough=0.85, bump=0.4)
    brick = mat_noise('chimney_brick', [(0.3, '#8f3f30'), (0.8, '#b4573f')], scale=8, rough=0.8, bump=0.3)
    shutter = mat_flat('shutter_green', '#2f6a4e', rough=0.45)
    ob = mesh_obj('house', bm, C, [M.clap, M.trim, M.shingle, M.door_red, M.iron, stone, brick, M.window,
                                   shutter, M.porch, M.lamp])
    ob.location = p
    ob.rotation_euler = (0, 0, math.radians(-12))
    # porch rocking chair + flower boxes
    rocker(M, C, p + Vector((-2.4, -3.8, 0.44)), math.radians(-30))
    return ob


def rocker(M, C, p, rot):
    bm = bmesh.new()
    for sx in (-1, 1):
        for i in range(10):
            a0, a1 = -0.5 + i / 10, -0.5 + (i + 1) / 10
            bm_cyl(bm, (sx * 0.24, a0 * 0.8, 0.05 + 0.25 * a0 * a0), (sx * 0.24, a1 * 0.8, 0.05 + 0.25 * a1 * a1),
                   0.02, seg=6)
        for y in (-0.2, 0.2):
            bm_cyl(bm, (sx * 0.24, y, 0.06), (sx * 0.24, y, 0.45), 0.022, seg=6)
        bm_cyl(bm, (sx * 0.24, 0.2, 0.45), (sx * 0.24, 0.3, 1.05), 0.022, seg=6)
        bm_box(bm, (sx * 0.24, -0.02, 0.66), (0.05, 0.46, 0.04))
    bm_box(bm, (0, 0, 0.45), (0.5, 0.45, 0.05))
    for k in range(4):
        bm_box(bm, (0, 0.25 + 0.012 * k * 2, 0.6 + 0.13 * k), (0.48, 0.03, 0.08))
    ob = mesh_obj('rocker', bm, C, M.porch)
    ob.location = p
    ob.rotation_euler = (0, 0, rot)


def coop(M, C, p, rng):
    """Wooden hen house on short legs with a ramp, nest box and a wire run in front."""
    bm = bmesh.new()
    W, D, H = 2.0, 1.5, 1.2
    z0 = 0.45
    for sx in (-1, 1):
        for sy in (-1, 1):
            bm_box(bm, (sx * (W / 2 - 0.06), sy * (D / 2 - 0.06), z0 / 2 + 0.3), (0.1, 0.1, z0 + 0.6), mat_index=1)
    bm_box(bm, (0, 0, z0 + H / 2), (W, D, H), mat_index=0)
    # slanted roof
    vs = bm_box(bm, (0, 0, 0), (W + 0.35, D + 0.45, 0.07), mat_index=2)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0.05, z0 + H + 0.2)) @
                        Matrix.Rotation(math.radians(-14), 4, 'X'), verts=vs)
    # pop door, window, nest box on the side
    bm_box(bm, (-0.45, -D / 2 - 0.02, z0 + 0.25), (0.36, 0.05, 0.44), mat_index=3)
    bm_box(bm, (0.45, -D / 2 - 0.02, z0 + 0.75), (0.5, 0.05, 0.36), mat_index=4)
    bm_box(bm, (0.45, -D / 2 - 0.04, z0 + 0.75), (0.4, 0.05, 0.26), mat_index=5)
    bm_box(bm, (W / 2 + 0.25, 0.1, z0 + 0.45), (0.5, 0.9, 0.5), mat_index=0)
    vs = bm_box(bm, (0, 0, 0), (0.62, 1.0, 0.05), mat_index=2)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((W / 2 + 0.27, 0.1, z0 + 0.76)) @
                        Matrix.Rotation(math.radians(22), 4, 'Y'), verts=vs)
    # corner trim
    for sx in (-1, 1):
        for sy in (-1, 1):
            bm_box(bm, (sx * W / 2, sy * D / 2, z0 + H / 2), (0.08, 0.08, H), mat_index=4)
    # ramp with cleats
    ln = math.hypot(z0 + 0.05, 1.1)
    ang = math.atan2(z0 + 0.05, 1.1)
    vs = bm_box(bm, (0, 0, 0), (0.34, ln, 0.04), mat_index=1)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((-0.45, -D / 2 - 0.55, (z0 + 0.05) / 2)) @
                        Matrix.Rotation(-ang, 4, 'X'), verts=vs)
    for k in range(5):
        t = (k + 0.5) / 5
        bm_box(bm, (-0.45, -D / 2 - 1.1 * (1 - t), (z0 + 0.05) * t + 0.03), (0.34, 0.025, 0.025), mat_index=1)
    ob = mesh_obj('coop', bm, C, [M.coop, M.fence, M.roof_tin, M.iron, M.trim, M.window])
    ob.location = p
    ob.rotation_euler = (0, 0, math.radians(-8))
    # wire run in front: posts + chicken-wire panels
    corners = [p + Vector(v) for v in ((-1.3, -0.9, 0), (-1.3, -3.6, 0), (1.6, -3.6, 0), (1.6, -0.9, 0))]
    for a, b in zip(corners, corners[1:]):
        _wire_panel(M, C, a, b, 0.95, rng)


def _wire_panel(M, C, a, b, h, rng):
    d = b - a
    n = max(1, int(d.length / 1.4))
    bm = bmesh.new()
    for k in range(n + 1):
        q = a + d * (k / n)
        bm_box(bm, q + Vector((0, 0, h / 2 + 0.05)), (0.08, 0.08, h + 0.1), rot_z=math.atan2(d.y, d.x))
    mesh_obj('run_post', bm, C, M.fence)
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in (a + Vector((0, 0, 0.02)), b + Vector((0, 0, 0.02)),
                                     b + Vector((0, 0, h)), a + Vector((0, 0, h)))]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new()
    L = d.length
    for loop, (u, v) in zip(f.loops, ((0, 0), (L, 0), (L, h), (0, h))):
        loop[uv].uv = (u * 0.6, v * 0.6)
    ob = mesh_obj('chicken_wire', bm, C, M.mesh)
    bm = bmesh.new()
    bm_cyl(bm, a + Vector((0, 0, h)), b + Vector((0, 0, h)), 0.02, seg=6)
    mesh_obj('run_top_rail', bm, C, M.fence)


def chopping_block(M, C, p, rng):
    """The famous stump: a round chopping block with a pale cut top, scattered wood chips and a log pile."""
    bm = bmesh.new()
    bm_cyl(bm, (0, 0, 0), (0, 0, 0.52), 0.30, seg=28, r1=0.27)
    for k in range(5):
        a = k / 5 * math.tau + 0.3
        bm_cyl(bm, (0.24 * math.cos(a), 0.24 * math.sin(a), 0.0), (0.18 * math.cos(a), 0.18 * math.sin(a), 0.2),
               0.07, seg=8, r1=0.04)
    st = mesh_obj('stump', bm, C, M.stump, smooth=True)
    st.location = p
    bm = bmesh.new()
    bm_cyl(bm, (0, 0, 0.515), (0, 0, 0.53), 0.265, seg=28)
    top = mesh_obj('stump_top_ring', bm, C, M.stump_top)
    top.location = p
    # wood chips
    bm = bmesh.new()
    for k in range(48):
        a = rng.uniform(0, math.tau)
        r = rng.uniform(0.35, 1.0)
        c = p + Vector((math.cos(a) * r, math.sin(a) * r, 0.008))
        vs = bm_box(bm, (0, 0, 0), (rng.uniform(0.03, 0.07), rng.uniform(0.015, 0.03), 0.008))
        bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Matrix.Rotation(rng.uniform(0, 3.14), 4, 'Z'),
                            verts=vs)
    mesh_obj('wood_chips', bm, C, M.chip)
    # a few loose white feathers on the ground around the block
    fm = mat_flat('loose_feather', '#f6f3ea', rough=0.5)
    bm = bmesh.new()
    for k in range(9):
        a = rng.uniform(0, math.tau)
        r = rng.uniform(0.4, 1.3)
        c = p + Vector((math.cos(a) * r, math.sin(a) * r - 0.2, 0.012))
        q = __import__('mathutils').Quaternion((0, 0, 1), rng.uniform(0, 6.28))
        bm_sphere(bm, c, 1.0, scale=(0.05, 0.016, 0.006), seg=10, rings=5, rot=q)
        bm_cyl(bm, c + q @ Vector((-0.06, 0, 0)), c + q @ Vector((0.05, 0, 0.004)), 0.002, seg=4)
    mesh_obj('loose_feathers', bm, C, fm, smooth=True)
    # split firewood stacked behind
    for row in range(3):
        for k in range(5 - row):
            bm = bmesh.new()
            bm_cyl(bm, (-0.3, 0, 0), (0.3, 0, 0), 0.075, seg=7)
            ob = mesh_obj('firewood', bm, C, [M.stump])
            ob.location = p + Vector((-0.55 + 0.155 * k + 0.077 * row, 0.85, 0.075 + 0.13 * row))
            ob.rotation_euler = (rng.uniform(0, 3), 0, math.radians(90) + rng.uniform(-0.08, 0.08))


def split_rail_fence(M, C, rng, x0, x1, y):
    step = 2.6
    posts = []
    x = x0
    while x <= x1 + 0.01:
        q = Vector((x, y + rng.uniform(-0.05, 0.05), 0))
        bm = bmesh.new()
        bm_box(bm, q + Vector((0, 0, 0.65)), (0.13, 0.13, 1.3), rot_z=rng.uniform(-0.1, 0.1))
        mesh_obj('fence_post', bm, C, M.fence)
        posts.append(q)
        x += step
    for a, b in zip(posts, posts[1:]):
        for hgt in (0.45, 0.95):
            bm = bmesh.new()
            bm_cyl(bm, a + Vector((-0.05, 0, hgt + rng.uniform(-0.03, 0.03))),
                   b + Vector((0.05, 0, hgt + rng.uniform(-0.03, 0.03))), 0.055, seg=7)
            mesh_obj('fence_rail', bm, C, M.fence_rail)


def windmill(M, C, p):
    """American farm windmill: steel lattice tower, multi-blade wheel (object 'windmill_wheel'), red tail."""
    H = 9.0
    bm = bmesh.new()
    for sx in (-1, 1):
        for sy in (-1, 1):
            bm_cyl(bm, (sx * 1.1, sy * 1.1, 0), (sx * 0.18, sy * 0.18, H), 0.04, seg=6)
    for k in range(6):
        z0, z1 = k * H / 6, (k + 1) * H / 6
        w0, w1 = 1.1 - 0.92 * z0 / H, 1.1 - 0.92 * z1 / H
        for (ax, ay), (bx, by) in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
            bm_cyl(bm, (ax * w0, ay * w0, z0), (bx * w1, by * w1, z1), 0.018, seg=5)
            bm_cyl(bm, (ax * w1, ay * w1, z1), (bx * w1, by * w1, z1), 0.022, seg=5)
    bm_box(bm, (0, 0, H + 0.15), (0.4, 0.5, 0.3))
    bm_cyl(bm, (0, 0.2, H + 0.25), (0, 1.9, H + 0.25), 0.03, seg=6)
    ob = mesh_obj('windmill_tower', bm, C, M.windmill)
    ob.location = p
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in ((-0.02, 1.4, H - 0.2), (-0.02, 2.4, H - 0.5), (-0.02, 2.4, H + 0.9),
                                     (-0.02, 1.4, H + 0.6))]
    bm.faces.new(vs)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.03)
    ob = mesh_obj('windmill_vane', bm, C, M.vane)
    ob.location = p
    bm = bmesh.new()
    bm_cyl(bm, (0, 0, -0.1), (0, 0, 0.1), 0.18, seg=12)
    for k in range(18):
        a = k / 18 * math.tau
        vs = bm_box(bm, (0, 0, 0), (0.95, 0.26, 0.02))
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0.85, 0, 0)) @
                            Matrix.Rotation(math.radians(25), 4, 'X'), verts=vs)
    bm_cyl(bm, (0, 0, 0.02), (0, 0, 0.04), 1.32, seg=36)
    bm_cyl(bm, (0, 0, 0.02), (0, 0, 0.04), 0.5, seg=24)
    wheel = mesh_obj('windmill_wheel', bm, C, M.blade)
    wheel.location = p + Vector((0, -0.35, H + 0.25))
    wheel.rotation_euler = (math.radians(90), 0, 0)
    wheel.rotation_mode = 'XYZ'
    return wheel


# ------------------------------------------------------------------ props
def hay_bale(M, C, p, rot):
    bm = bmesh.new()
    bm_box(bm, (0, 0, 0.23), (0.95, 0.48, 0.46))
    for x in (-0.22, 0.22):
        bm_box(bm, (x, 0, 0.23), (0.025, 0.5, 0.48), mat_index=1)
    ob = mesh_obj('hay_bale', bm, C, [M.hay, M.twine])
    bev = ob.modifiers.new('bev', 'BEVEL')
    bev.width = 0.05
    bev.segments = 3
    ob.location = p
    ob.rotation_euler = (0, 0, rot)


def milk_can(M, C, p):
    bm = bmesh.new()
    bm_cyl(bm, (0, 0, 0), (0, 0, 0.45), 0.16, seg=24)
    bm_cyl(bm, (0, 0, 0.45), (0, 0, 0.58), 0.16, seg=24, r1=0.08)
    bm_cyl(bm, (0, 0, 0.58), (0, 0, 0.66), 0.085, seg=24)
    bm_cyl(bm, (0, 0, 0.66), (0, 0, 0.7), 0.1, seg=24)
    for sx in (-1, 1):
        bm_cyl(bm, (sx * 0.12, 0, 0.5), (sx * 0.2, 0, 0.56), 0.015, seg=6)
    for z in (0.08, 0.38):
        bm_cyl(bm, (0, 0, z), (0, 0, z + 0.025), 0.168, seg=24)
    ob = mesh_obj('milk_can', bm, C, M.can, smooth=True)
    ob.location = p


def trough(M, C, p, rot):
    bm = bmesh.new()
    bm_box(bm, (0, 0, 0.05), (1.4, 0.5, 0.1))
    for sy in (-1, 1):
        bm_box(bm, (0, sy * 0.225, 0.2), (1.4, 0.05, 0.4))
    for sx in (-1, 1):
        bm_box(bm, (sx * 0.675, 0, 0.2), (0.05, 0.4, 0.4))
    bm_box(bm, (0, 0, 0.3), (1.3, 0.4, 0.02), mat_index=1)
    ob = mesh_obj('trough', bm, C, [M.trough, M.water])
    ob.location = p
    ob.rotation_euler = (0, 0, rot)


def feed_sack(M, C, p, rot):
    bm = bmesh.new()
    bm_sphere(bm, (0, 0, 0.3), 1.0, scale=(0.24, 0.17, 0.3), seg=20, rings=12)
    for v in bm.verts:
        v.co.x *= 1 + 0.25 * max(0, -(v.co.z - 0.3) / 0.3)
        if v.co.z < 0.02:
            v.co.z = 0.02
    bm_box(bm, (0, -0.15, 0.3), (0.22, 0.02, 0.16), mat_index=1)
    bm_cyl(bm, (0, 0, 0.56), (0, 0, 0.66), 0.05, seg=10, r1=0.08)
    ob = mesh_obj('feed_sack', bm, C, [M.sack, M.sack_print], smooth=True)
    ob.location = p
    ob.rotation_euler = (0, 0, rot)


def pail(M, C, p):
    bm = bmesh.new()
    ret = bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.13, radius2=0.16, depth=0.28)
    bmesh.ops.translate(bm, vec=(0, 0, 0.14), verts=ret['verts'])
    for i in range(12):
        a0, a1 = math.pi * i / 12, math.pi * (i + 1) / 12
        bm_cyl(bm, (0.16 * math.cos(a0), 0, 0.28 + 0.13 * math.sin(a0)),
               (0.16 * math.cos(a1), 0, 0.28 + 0.13 * math.sin(a1)), 0.006, seg=6)
    ob = mesh_obj('pail', bm, C, M.galv, smooth=True)
    ob.location = p


def wagon_wheel(M, C, p, rot):
    bm = bmesh.new()
    R = 0.55
    ring = bmesh.ops.create_circle(bm, segments=32, radius=R)
    for k in range(32):
        a0, a1 = k / 32 * math.tau, (k + 1) / 32 * math.tau
        bm_cyl(bm, (R * math.cos(a0), 0, R * math.sin(a0)), (R * math.cos(a1), 0, R * math.sin(a1)), 0.035, seg=6)
    bmesh.ops.delete(bm, geom=ring['verts'], context='VERTS')
    for k in range(12):
        a = k / 12 * math.tau
        bm_cyl(bm, (0, 0, 0), (R * math.cos(a), 0, R * math.sin(a)), 0.016, seg=6)
    bm_cyl(bm, (0, -0.08, 0), (0, 0.08, 0), 0.08, seg=12)
    ob = mesh_obj('wagon_wheel', bm, C, M.wheel)
    ob.location = p + Vector((0, -0.1, R + 0.02))
    ob.rotation_euler = (math.radians(-10), 0, rot)


def pump(M, C, p):
    bm = bmesh.new()
    bm_cyl(bm, (0, 0, 0), (0, 0, 1.0), 0.07, seg=14)
    bm_cyl(bm, (0, 0, 1.0), (0, 0, 1.12), 0.09, seg=14)
    bm_cyl(bm, (0, 0, 0.8), (0, -0.3, 0.72), 0.03, seg=8)
    bm_cyl(bm, (0, 0.05, 1.12), (0, 0.55, 1.35), 0.02, seg=8)
    bm_box(bm, (0, 0, 0.04), (0.3, 0.3, 0.08))
    ob = mesh_obj('water_pump', bm, C, M.pump, smooth=False)
    ob.location = p
    pail(M, C, p + Vector((0, -0.42, 0)))


def feed_pan(M, C, p, rng):
    """Shallow tin feed pan heaped with corn, a few kernels spilled."""
    bm = bmesh.new()
    ret = bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=0.24, radius2=0.29, depth=0.08)
    bmesh.ops.translate(bm, vec=(0, 0, 0.04), verts=ret['verts'])
    bm_cyl(bm, (0, 0, 0.075), (0, 0, 0.09), 0.295, seg=32)
    ob = mesh_obj('feed_pan', bm, C, M.galv, smooth=True)
    ob.location = p
    bm = bmesh.new()
    bm_sphere(bm, (0, 0, 0.06), 1.0, scale=(0.25, 0.25, 0.04), seg=24, rings=10)
    mesh_obj('feed_heap', bm, C, M.grain, smooth=True).location = p
    bm = bmesh.new()
    for _ in range(90):
        a = rng.uniform(0, math.tau)
        d = 0.22 * math.sqrt(rng.random())
        bm_sphere(bm, (p.x + d * math.cos(a), p.y + d * math.sin(a), p.z + 0.095 + 0.012 * rng.random()), 0.012,
                  scale=(1, 0.75, 0.6), seg=6, rings=4)
    mesh_obj('grain_pan', bm, C, M.grain, smooth=True)


def weeds(M, C, pts, rng):
    """Small weed tufts growing in the bare dirt (instances of the grass library made by plants())."""
    lib = bpy.data.collections['GRASS_LIB']
    tufts = [o for o in lib.objects if o.name.startswith('tuft_')]
    flowers = [o for o in lib.objects if o.name.startswith('flower_')]
    for i, p in enumerate(pts):
        src = flowers[i % len(flowers)] if i % 3 == 2 else tufts[i % len(tufts)]
        ob = bpy.data.objects.new(f'weed_{i}', src.data)
        C.objects.link(ob)
        ob.location = p
        ob.rotation_euler = (0, 0, rng.uniform(0, 6.28))
        s = rng.uniform(0.7, 1.1)
        ob.scale = (s, s, s)


def scatter_grain(M, C, c, r, rng, n=200):
    bm = bmesh.new()
    for _ in range(n):
        a = rng.uniform(0, math.tau)
        d = r * math.sqrt(rng.random())
        bm_sphere(bm, (c.x + d * math.cos(a), c.y + d * math.sin(a), 0.008), 0.009, scale=(1, 0.7, 0.6), seg=6,
                  rings=4)
    mesh_obj('grain', bm, C, M.grain, smooth=True)


def axe(M, C, name='axe'):
    """Felling axe. Origin at the bottom of the handle, handle along local +Z (0.8 m),
    the blade edge points toward local -Y."""
    bm = bmesh.new()
    bm_cyl(bm, (0, 0, 0), (0, 0, 0.82), 0.017, seg=10, r1=0.015, mat_index=0)
    bm_cyl(bm, (0, 0, -0.01), (0, 0, 0.05), 0.021, seg=10, mat_index=0)       # knob
    # head: tapered wedge
    prof = [(-0.025, 0.0), (0.06, 0.0), (0.145, -0.035), (0.145, 0.105), (0.06, 0.07), (-0.025, 0.07)]
    a = [bm.verts.new((-0.022, -y, 0.72 + z)) for y, z in prof]
    b = [bm.verts.new((0.022, -y, 0.72 + z)) for y, z in prof]
    for i, v in enumerate(a):
        if prof[i][0] > 0.1:
            v.co.x = -0.004
            b[i].co.x = 0.004
    fa = bm.faces.new(list(reversed(a)))
    fb = bm.faces.new(b)
    fs = [fa, fb]
    for i in range(len(prof)):
        j = (i + 1) % len(prof)
        fs.append(bm.faces.new((a[i], a[j], b[j], b[i])))
    for f in fs:
        f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=fs)
    bm_box(bm, (0, -0.146, 0.755), (0.012, 0.01, 0.135), mat_index=2)        # bright edge
    ob = mesh_obj(name, bm, C, [M.handle, M.axe_head, M.axe_edge], smooth=False)
    ob.rotation_mode = 'QUATERNION'
    return ob


# ------------------------------------------------------------------ plants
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


def sunflower(bm, rng, base, h):
    top = base + Vector((rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05), h))
    bm_cyl(bm, base, top, 0.018, seg=6, mat_index=0)
    for k in range(3):
        z = 0.3 + 0.25 * k
        a = rng.uniform(0, math.tau)
        bm_sphere(bm, base + Vector((math.cos(a) * 0.1, math.sin(a) * 0.1, z * h)), 0.09,
                  scale=(1, 0.5, 0.15), seg=8, rings=4, mat_index=0)
    face = Vector((0, -1, 0.25)).normalized()
    q = Vector((0, 0, 1)).rotation_difference(face)
    for k in range(14):
        a = k / 14 * math.tau
        d = q @ Vector((math.cos(a), math.sin(a), 0))
        bm_sphere(bm, top + d * 0.11, 0.06, scale=(1, 0.45, 0.12), seg=8, rings=4, mat_index=1,
                  rot=q @ __import__('mathutils').Quaternion((0, 0, 1), a))
    bm_sphere(bm, top + face * 0.01, 0.07, scale=(1, 1, 0.35), seg=12, rings=6, mat_index=2, rot=q)


def plants(M, C, rng, detail):
    lib = collection('GRASS_LIB')
    for i in range(6):
        bm = bmesh.new()
        for b in range(rng.randint(8, 13)):
            a = rng.uniform(0, math.tau)
            h = rng.uniform(0.14, 0.34)
            lean = rng.uniform(0.0, 0.35)
            w = 0.013
            base = Vector((math.cos(a), math.sin(a), 0)) * rng.uniform(0, 0.05)
            tip = base + Vector((math.cos(a) * lean * h, math.sin(a) * lean * h, h))
            side = Vector((-math.sin(a), math.cos(a), 0)) * w
            bm.faces.new([bm.verts.new(base - side), bm.verts.new(base + side), bm.verts.new(tip)])
        mesh_obj(f'tuft_{i}', bm, lib, M.grassblade)
    for i, fm in enumerate((M.flower_y, M.flower_w, M.flower_p)):
        bm = bmesh.new()
        for b in range(5):
            a = rng.uniform(0, math.tau)
            base = Vector((math.cos(a), math.sin(a), 0)) * 0.05
            top = base + Vector((0, 0, rng.uniform(0.2, 0.35)))
            bm_cyl(bm, base, top, 0.006, seg=5, mat_index=0)
            bm_sphere(bm, top, 0.03, seg=8, rings=5, mat_index=1)
        mesh_obj(f'flower_{i}', bm, lib, [M.grassblade, fm])
    kit._find_layer_coll(bpy.context.view_layer.layer_collection, lib.name).exclude = True

    # grass ring outside the yard
    bm = bmesh.new()
    segs = 64
    vi = [bm.verts.new((0.2 + 7.4 * math.cos(a) * 1.25, 2.2 + 7.4 * math.sin(a), 0))
          for a in [i / segs * math.tau for i in range(segs)]]
    vo = [bm.verts.new((0.2 + 30 * math.cos(a), 2.2 + 30 * math.sin(a), 0))
          for a in [i / segs * math.tau for i in range(segs)]]
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((vi[i], vo[i], vo[j], vi[j]))
    ring = mesh_obj('grass_ring', bm, C, M.grass)
    kit.scatter(ring, lib, 8 * detail, 0.6, 1.2, seed=13, keep_base=False)
    # a few tufts creeping into the yard edge
    bm = bmesh.new()
    vi = [bm.verts.new((0.2 + 5.6 * math.cos(a) * 1.25, 2.2 + 5.6 * math.sin(a), 0))
          for a in [i / segs * math.tau for i in range(segs)]]
    vo = [bm.verts.new((0.2 + 7.5 * math.cos(a) * 1.25, 2.2 + 7.5 * math.sin(a), 0))
          for a in [i / segs * math.tau for i in range(segs)]]
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((vi[i], vo[i], vo[j], vi[j]))
    edge = mesh_obj('grass_edge', bm, C, M.grass)
    edge.hide_render = True
    kit.scatter(edge, lib, 3 * detail, 0.5, 1.0, seed=21, keep_base=False)
    edge.hide_render = False
    # bushes along the fence and buildings
    bm = bmesh.new()
    for p, sz in (((-15.5, 7.4, 0), 0.8), ((-9.8, 7.1, 0), 0.6), ((-2.7, 7.3, 0), 0.7), ((5.3, 7.2, 0), 0.55),
                  ((11.8, 8.4, 0), 0.75), ((-11.2, 5.8, 0), 0.5), ((6.4, 2.0, 0), 0.6), ((-6.0, -2.5, 0), 0.55)):
        _bush_bm(bm, rng, Vector(p), sz, mi=rng.randint(0, 1))
    mesh_obj('bushes', bm, C, [M.leaf, M.leaf2], smooth=True)
    # sunflowers along the house front and the coop
    bm = bmesh.new()
    for k in range(9):
        sunflower(bm, rng, HOUSE + Vector((-3.2 + 0.4 * k, -6.4 + rng.uniform(-0.1, 0.1), 0)),
                  rng.uniform(1.4, 2.0))
    for k in range(4):
        sunflower(bm, rng, COOP + Vector((1.4 + 0.35 * k, 0.95, 0)), rng.uniform(1.3, 1.8))
    mesh_obj('sunflowers', bm, C, [M.leaf2, M.flower_y, M.flower_c], smooth=True)


def trees(M, C, rng):
    spots = [(-14, 15), (-8, 19), (13, 19), (17, 10), (-17, 5), (1.5, 24), (10, 28), (-4, 27), (20, 24),
             (-20, 17), (-18, 27), (6, 33), (24, 15), (-1, 38), (14, 40), (-12, 36)]
    for x, y in spots:
        p = Vector((x + rng.uniform(-1, 1), y + rng.uniform(-1, 1), 0))
        bm = bmesh.new()
        h = rng.uniform(3.6, 5.5)
        bm_cyl(bm, p, p + Vector((0, 0, h)), 0.26, seg=10, r1=0.13, mat_index=0)
        for k in range(3):
            a = rng.uniform(0, math.tau)
            bm_cyl(bm, p + Vector((0, 0, h * 0.55)),
                   p + Vector((math.cos(a) * 1.1, math.sin(a) * 1.1, h * 0.85)), 0.08, seg=6, r1=0.04)
        _bush_bm(bm, rng, p + Vector((0, 0, h * 0.85)), rng.uniform(1.6, 2.3), mi=rng.randint(1, 2))
        mesh_obj('tree', bm, C, [M.bark, M.leaf, M.leaf2], smooth=True)


def backdrop(M, C, rng):
    """Sagebrush flats, then the red sandstone cliffs of the Colorado National Monument."""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=80, y_segments=10, size=1)
    for v in bm.verts:
        x = v.co.x * 260
        y = 70 + (v.co.y + 1) * 25
        z = (1.2 + 1.0 * math.sin(x * 0.04 + 1) + 0.6 * math.sin(x * 0.11 + 2)) * ((v.co.y + 1) / 2) - 0.3
        v.co = Vector((x, y, z))
    mesh_obj('hill_sage_flats', bm, C, M.sage, smooth=True)
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=160, y_segments=16, size=1)
    for v in bm.verts:
        x = v.co.x * 300
        t = (v.co.y + 1) / 2
        y = 115 + t * 40
        top = 24 + 6 * math.sin(x * 0.013 + 0.4) + 3 * math.sin(x * 0.05 + 1.1)
        # steep cliff face with a talus slope at its foot, flat mesa top
        cliff = min(1.0, max(0.0, (t - 0.12) / 0.25))
        z = 3.0 * min(1.0, t / 0.12) + (top - 3.0) * (cliff ** 0.6)
        z += 1.2 * math.sin(x * 0.3) * (1 - cliff) * min(1.0, t / 0.12)
        v.co = Vector((x, y, z))
    mesh_obj('hill_cliffs', bm, C, M.cliff, smooth=True)
