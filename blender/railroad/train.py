"""An original freight train for the railroad short: a red/cream diesel locomotive pulling a boxcar
and two ballast hoppers. Local frame: +X runs from the locomotive's front coupler back along the
train, Y across, Z up from the rail head. Place it with place(root, t_front)."""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

import kit
import railyard as RY
from kit import bm_box, bm_cyl, bm_sphere, mat_flat, mat_noise, mesh_obj

RAIL_TOP = RY.RAIL_BASE + 0.17
WHEEL_R = 0.46
HALF_GAUGE = RY.GAUGE / 2 + 0.036


def _mats():
    return {
        'body': mat_flat('loco_red', '#c4472f', rough=0.4, coat=0.3),
        'cream': mat_flat('loco_cream', '#efe3bd', rough=0.4, coat=0.3),
        'frame': mat_flat('train_frame', '#2c2c30', rough=0.55, metal=0.4),
        'roof': mat_flat('loco_roof', '#5d6267', rough=0.5, metal=0.3),
        'glass': mat_flat('loco_glass', '#24323d', rough=0.05, spec=0.9),
        'light': _emit('loco_headlight', '#fff3d6', 9.0),
        'wheel': mat_flat('train_wheel', '#3b3836', rough=0.4, metal=0.8),
        'box': mat_noise('boxcar_brown', [(0.3, '#7c4130'), (0.8, '#93513a')], scale=3, rough=0.6, bump=0.1),
        'hopper': mat_noise('hopper_green', [(0.3, '#55705f'), (0.8, '#668170')], scale=3, rough=0.55, bump=0.1),
        'yellow': mat_flat('safety_yellow', '#e6c23a', rough=0.4),
        'rail': mat_flat('handrail', '#e6e2d4', rough=0.4),
    }


def _emit(name, col, strength):
    m = kit.new_mat(name)
    nt = m.node_tree
    b = kit._bsdf(m)
    b.inputs['Base Color'].default_value = kit.srgb(col)
    b.inputs['Emission Color'].default_value = kit.srgb(col)
    b.inputs['Emission Strength'].default_value = strength
    m.diffuse_color = kit.srgb(col)
    return m


IDX = {k: i for i, k in enumerate(('body', 'cream', 'frame', 'roof', 'glass', 'light', 'wheel', 'box', 'hopper',
                                   'yellow', 'rail'))}


def _bogie(bm, xc):
    z0 = RAIL_TOP
    bm_box(bm, (xc, 0, z0 + WHEEL_R + 0.05), (3.6, 2.5, 0.42), mat_index=IDX['frame'])
    for dx in (-1.35, 0.0, 1.35):
        for sg in (-1, 1):
            y = sg * (HALF_GAUGE - 0.01)
            bm_cyl(bm, (xc + dx, y - 0.07, z0 + WHEEL_R), (xc + dx, y + 0.07, z0 + WHEEL_R), WHEEL_R, seg=24,
                   mat_index=IDX['wheel'])
            bm_cyl(bm, (xc + dx, y - sg * 0.09, z0 + WHEEL_R), (xc + dx, y - sg * 0.06, z0 + WHEEL_R),
                   WHEEL_R + 0.04, seg=24, mat_index=IDX['wheel'])          # flange
            bm_cyl(bm, (xc + dx, sg * 1.25, z0 + WHEEL_R), (xc + dx, sg * 1.32, z0 + WHEEL_R), 0.16, seg=12,
                   mat_index=IDX['yellow'])                                   # axle box cap
        bm_cyl(bm, (xc + dx, -HALF_GAUGE, z0 + WHEEL_R), (xc + dx, HALF_GAUGE, z0 + WHEEL_R), 0.08, seg=10,
               mat_index=IDX['frame'])
    for sg in (-1, 1):  # springs
        for dx in (-0.7, 0.7):
            bm_cyl(bm, (xc + dx, sg * 1.2, z0 + WHEEL_R + 0.25), (xc + dx, sg * 1.2, z0 + WHEEL_R + 0.6), 0.12,
                   seg=10, mat_index=IDX['yellow'])


def _locomotive(bm):
    z = RAIL_TOP
    deck = z + 1.45
    L = 17.0
    bm_box(bm, (L / 2, 0, deck - 0.2), (L, 3.05, 0.4), mat_index=IDX['frame'])            # underframe
    bm_box(bm, (L / 2, 0, deck - 0.43), (L - 0.4, 3.08, 0.08), mat_index=IDX['yellow'])    # sill stripe
    bm_box(bm, (8.5, 0, z + 0.95), (5.4, 2.3, 0.9), mat_index=IDX['frame'])               # fuel tank
    _bogie(bm, 3.4)
    _bogie(bm, 13.6)
    # short hood (nose)
    bm_box(bm, (1.55, 0, deck + 0.8), (2.5, 2.3, 1.6), mat_index=IDX['body'])
    bm_box(bm, (0.32, 0, deck + 0.35), (0.05, 2.32, 0.18), mat_index=IDX['yellow'])      # nose kick plate
    for sg in (-1, 1):   # headlight pair high on the cab front, ditch lights low on the pilot
        bm_box(bm, (2.76, sg * 0.28, deck + 2.78), (0.08, 0.34, 0.2), mat_index=IDX['frame'])
        bm_cyl(bm, (2.72, sg * 0.28, deck + 2.78), (2.68, sg * 0.28, deck + 2.78), 0.08, seg=14, mat_index=IDX['light'])
        bm_box(bm, (0.33, sg * 1.15, z + 0.92), (0.12, 0.2, 0.2), mat_index=IDX['frame'])
        bm_cyl(bm, (0.26, sg * 1.15, z + 0.92), (0.22, sg * 1.15, z + 0.92), 0.07, seg=12, mat_index=IDX['light'])
    # cab
    bm_box(bm, (4.4, 0, deck + 1.45), (3.2, 3.0, 2.9), mat_index=IDX['body'])
    bm_box(bm, (4.4, 0, deck + 2.95), (3.5, 3.15, 0.14), mat_index=IDX['roof'])
    for sg in (-1, 1):
        bm_box(bm, (2.78, sg * 0.7, deck + 2.15), (0.06, 1.05, 0.95), mat_index=IDX['glass'])     # windshield
        bm_box(bm, (4.4, sg * 1.51, deck + 2.1), (2.2, 0.04, 0.9), mat_index=IDX['glass'])        # side window
        bm_box(bm, (4.4, sg * 1.53, deck + 1.55), (2.6, 0.03, 0.06), mat_index=IDX['cream'])
    bm_cyl(bm, (4.9, 0.3, deck + 3.0), (4.9, 0.3, deck + 3.25), 0.05, seg=8, mat_index=IDX['frame'])  # horn
    bm_cyl(bm, (4.8, 0.3, deck + 3.25), (5.2, 0.3, deck + 3.25), 0.07, seg=8, mat_index=IDX['frame'])
    # long hood
    bm_box(bm, (11.3, 0, deck + 1.2), (11.4, 2.3, 2.4), mat_index=IDX['body'])
    bm_box(bm, (11.3, 0, deck + 2.44), (11.4, 2.2, 0.1), mat_index=IDX['roof'])
    for sg in (-1, 1):
        bm_box(bm, (11.3, sg * 1.16, deck + 1.05), (11.3, 0.03, 0.42), mat_index=IDX['cream'])     # cream band
        for k in range(6):
            bm_box(bm, (6.6 + k * 1.75, sg * 1.165, deck + 1.75), (0.04, 0.03, 0.9), mat_index=IDX['frame'])
    for k in range(4):   # roof fans
        bm_cyl(bm, (8.5 + k * 2.2, 0, deck + 2.49), (8.5 + k * 2.2, 0, deck + 2.56), 0.55, seg=20, mat_index=IDX['frame'])
    # nose band
    bm_box(bm, (1.55, 1.16, deck + 1.05), (2.4, 0.03, 0.42), mat_index=IDX['cream'])
    bm_box(bm, (1.55, -1.16, deck + 1.05), (2.4, 0.03, 0.42), mat_index=IDX['cream'])
    # pilot plow + coupler
    vs = bm_box(bm, (0.15, 0, z + 0.55), (0.3, 3.0, 0.9), mat_index=IDX['yellow'])
    for v in vs:
        if v.co.z < z + 0.5:
            v.co.x += 0.25
    bm_box(bm, (-0.25, 0, deck - 0.35), (0.6, 0.3, 0.25), mat_index=IDX['frame'])
    # handrails along the walkway
    for sg in (-1, 1):
        y = sg * 1.45
        bm_cyl(bm, (0.3, y, deck + 0.95), (2.75, y, deck + 0.95), 0.025, seg=6, mat_index=IDX['rail'])
        bm_cyl(bm, (6.05, y, deck + 0.95), (16.7, y, deck + 0.95), 0.025, seg=6, mat_index=IDX['rail'])
        for x in (0.3, 1.5, 2.75, 6.05, 8.5, 11, 13.5, 16.7):
            bm_cyl(bm, (x, y, deck), (x, y, deck + 0.95), 0.025, seg=6, mat_index=IDX['rail'])
        for k in range(3):  # steps
            bm_box(bm, (0.6, sg * 1.45, z + 0.45 + k * 0.33), (0.5, 0.2, 0.04), mat_index=IDX['yellow'])
    return L


def _boxcar(bm, x0):
    z = RAIL_TOP
    L = 15.0
    floor = z + 1.35
    bm_box(bm, (x0 + L / 2, 0, floor - 0.15), (L, 2.9, 0.3), mat_index=IDX['frame'])
    _bogie(bm, x0 + 2.6)
    _bogie(bm, x0 + L - 2.6)
    bm_box(bm, (x0 + L / 2, 0, floor + 1.8), (L - 0.3, 3.0, 3.6), mat_index=IDX['box'])
    bm_box(bm, (x0 + L / 2, 0, floor + 3.63), (L - 0.2, 3.1, 0.08), mat_index=IDX['roof'])
    for sg in (-1, 1):
        for k in range(14):
            bm_box(bm, (x0 + 0.6 + k * 1.06, sg * 1.51, floor + 1.8), (0.07, 0.03, 3.5), mat_index=IDX['frame'])
        bm_box(bm, (x0 + L / 2, sg * 1.53, floor + 1.75), (2.6, 0.04, 3.1), mat_index=IDX['box'])   # door
        bm_box(bm, (x0 + L / 2, sg * 1.555, floor + 1.75), (0.08, 0.02, 3.1), mat_index=IDX['frame'])
        bm_box(bm, (x0 + L / 2, sg * 1.55, floor + 3.33), (3.0, 0.05, 0.08), mat_index=IDX['frame'])
    bm_box(bm, (x0 - 0.35, 0, floor - 0.25), (0.7, 0.3, 0.22), mat_index=IDX['frame'])
    return L


def _hopper(bm, x0, rocks_bm=None):
    z = RAIL_TOP
    L = 13.0
    floor = z + 1.2
    _bogie(bm, x0 + 2.3)
    _bogie(bm, x0 + L - 2.3)
    bm_box(bm, (x0 + L / 2, 0, floor + 0.1), (L, 2.6, 0.25), mat_index=IDX['frame'])
    # slope-sided bins
    vs = bm_box(bm, (x0 + L / 2, 0, floor + 1.55), (L - 0.4, 3.0, 2.6), mat_index=IDX['hopper'])
    for v in vs:
        if v.co.z < floor + 1.0:
            v.co.y *= 0.55
    for sg in (-1, 1):
        for k in range(9):
            bm_box(bm, (x0 + 0.8 + k * 1.43, sg * 1.52, floor + 1.95), (0.1, 0.05, 1.8), mat_index=IDX['frame'])
        bm_box(bm, (x0 + L / 2, sg * 1.52, floor + 2.82), (L - 0.4, 0.06, 0.1), mat_index=IDX['frame'])
    for k in range(3):
        vs = bm_box(bm, (x0 + 2.5 + k * 4.0, 0, floor + 0.45), (2.0, 1.4, 0.7), mat_index=IDX['hopper'])
        for v in vs:
            if v.co.z < floor + 0.3:
                v.co.x = x0 + 2.5 + k * 4.0
    if rocks_bm is not None:  # load of ballast heaped on top
        bm_sphere(rocks_bm, (x0 + L / 2, 0, floor + 2.75), 1.0, scale=(L / 2 - 0.4, 1.4, 0.32), seg=24, rings=10)
    bm_box(bm, (x0 - 0.35, 0, floor - 0.15), (0.7, 0.3, 0.22), mat_index=IDX['frame'])
    return L


def build_train(M, coll=None):
    mats = _mats()
    order = list(IDX.keys())
    root = kit.empty('TRAIN', coll, size=1.0)
    bm = bmesh.new()
    rocks_bm = bmesh.new()
    x = 0.0
    x += _locomotive(bm) + 1.0
    x += _boxcar(bm, x) + 1.0
    x += _hopper(bm, x, rocks_bm) + 1.0
    x += _hopper(bm, x, rocks_bm)
    ob = mesh_obj('train_body', bm, coll, [mats[k] for k in order])
    ob.parent = root
    load = mesh_obj('train_load', rocks_bm, coll, M.rock_base, smooth=True)
    load.parent = root
    kit.scatter(load, bpy.data.collections['ROCKS'], 260, 0.07, 0.12, seed=77)
    root['length'] = x
    root.rotation_euler = (0, 0, math.atan2(RY.TRACK_DIR.y, RY.TRACK_DIR.x))
    return root


def place(root, t_front, frame=None):
    root.location = RY.tp(t_front)
    if frame is not None:
        root.keyframe_insert('location', frame=frame)
