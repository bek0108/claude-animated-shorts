"""Shared yard setup for the railroad short: render settings, lights, the railyard, seasons."""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
for p in (os.path.join(HERE, '..', 'lib'), HERE):
    if p not in sys.path:
        sys.path.insert(0, p)

import bpy
from mathutils import Vector

import kit
import railyard as RY

SPRING = {
    'ground_grass': ['#6f7f4a', '#82915a', '#97a067', '#a89e72'],
    'grass_blade': ['#6f8a45', '#94a85e'],
    'leaf': ['#55703f', '#6c8a4c', '#8aa35f'],
    'leaf_dark': ['#435c38', '#5f7a47'],
    'hill': ['#7c9064', '#90a274', '#a3ad84'],
    'ground_dirt': ['#85704f', '#9c8463', '#ad9573', '#bda783'],
}
SUMMER = {
    'ground_grass': ['#8f8a4e', '#a39a5c', '#b5a76a', '#bfae7a'],
    'grass_blade': ['#9a9a4e', '#b8ad66'],
    'leaf': ['#6b7a3f', '#82904c', '#9ea15d'],
    'leaf_dark': ['#56633a', '#6d7a45'],
    'hill': ['#a39d6a', '#b5ab78', '#c4b98a'],
    'ground_dirt': ['#9a8360', '#b09670', '#c2a97f', '#d1b98f'],
}


def _mix_hex(a, b, u):
    ca = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    cb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(x + (y - x) * u):02x}' for x, y in zip(ca, cb))


def set_season(u, frame=None):
    """u = 0 spring .. 1 high summer. Keys the ramp colours when frame is given."""
    for name, spring in SPRING.items():
        m = bpy.data.materials.get(name)
        if m is None:
            continue
        m['_season'] = True
        ramp = next(n for n in m.node_tree.nodes if n.type == 'VALTORGB')
        els = ramp.color_ramp.elements
        for i, e in enumerate(els):
            if i >= len(spring):
                break
            e.color = kit.boost(kit.srgb(_mix_hex(spring[i], SUMMER[name][i], u)))
            if frame is not None:
                e.keyframe_insert('color', frame=frame)


class Light:
    pass


def yard(samples=48, season=0.0, detail=1.0, sky=('#93b9d8', '#e3e7df'), sky_strength=1.05):
    kit.reset()
    sc = bpy.context.scene
    kit.setup_render(sc, samples=samples)
    w = kit.world_sky(sc, top=sky[0], horizon=sky[1], strength=sky_strength)
    L = Light()
    L.world = w
    # soft warm key from upper left (wide sun = soft shadow edges) + soft cool fill
    L.key = kit.sun('Key', (-1.0, -0.55, 1.25), 4.0, '#ffe2b8', 10.0)
    L.fill = kit.sun('Fill', (1.0, -1.0, 0.45), 1.7, '#d2e0ff', 35, shadow=False)
    M = RY.build(detail=detail)
    set_season(season)
    return sc, M, L


def finish():
    """Call once after characters/props are built: applies the colourful, glossy series look."""
    kit.stylize()


def summer_light(L, u, frame=None):
    """Blend the key light toward a high, hot midsummer sun."""
    from mathutils import Vector as V
    d0, d1 = V((-1.0, -0.55, 1.25)).normalized(), V((-0.55, -0.3, 1.6)).normalized()
    d = d0.lerp(d1, u).normalized()
    L.key.rotation_quaternion = V((0, 0, 1)).rotation_difference(d)
    L.key.data.energy = 4.0 + 3.2 * u
    c0, c1 = kit.srgb('#ffe2b8'), kit.srgb('#ffd59a')
    L.key.data.color = [a + (b - a) * u for a, b in zip(c0[:3], c1[:3])]
    bg = next(n for n in L.world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Strength'].default_value = 1.05 + 0.35 * u
    ramp = next(n for n in L.world.node_tree.nodes if n.type == 'VALTORGB')
    ramp.color_ramp.elements[1].color = kit.boost(kit.srgb(_mix_hex('#93b9d8', '#a9c9e2', u)), sat=1.25)
    ramp.color_ramp.elements[0].color = kit.boost(kit.srgb(_mix_hex('#e3e7df', '#f3ead2', u)), sat=1.25)
    if frame is not None:
        L.key.keyframe_insert('rotation_quaternion', frame=frame)
        L.key.data.keyframe_insert('energy', frame=frame)
        L.key.data.keyframe_insert('color', frame=frame)
        bg.inputs['Strength'].keyframe_insert('default_value', frame=frame)
        for e in ramp.color_ramp.elements:
            e.keyframe_insert('color', frame=frame)


def camera(focus_name='Focus', fstop=1.8, lens=50):
    cam = kit.camera('Cam', lens=lens)
    focus = kit.empty(focus_name, size=0.1)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = focus
    cam.data.dof.aperture_fstop = fstop
    cam.data.dof.aperture_blades = 7
    return cam, focus


def key_cam(cam, focus, f):
    cam.keyframe_insert('location', frame=f)
    cam.keyframe_insert('rotation_euler', frame=f)
    focus.keyframe_insert('location', frame=f)
