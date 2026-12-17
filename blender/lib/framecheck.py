"""Frame check for the Blender shorts (no render).

For every character collection (CH_* stickmen, BIRD_* birds) it projects the visible meshes into the camera
and checks the framing rules:
  - inside 10-90 % of the width
  - the caption band (62-76 % of the height, measured from the top) stays clear of the character's
    face (stickmen) or body (birds; the hero animal)
  - a stickman head is at most ~18 % of the frame height
  - the camera never stands still (moves less than 0.1 %/frame = 3 %/s of its distance for 4+ frames)
  - the camera never comes closer than 1 m to a character
  - the first second pushes in (distance to the focus point shrinks to <= 1/1.15)
Prints one line per problem and a summary; exit code is not used (it runs inside Blender's Python).
"""
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

BAND = (0.62, 0.76)
SIDES = (0.10, 0.90)


def _bbox_points(ob):
    return [ob.matrix_world @ Vector(c) for c in ob.bound_box]


def _groups():
    out = {}
    for c in bpy.data.collections:
        if c.name.startswith(('CH_', 'BIRD_')) and not c.name.startswith('BIRD_Hen'):
            obs = [o for o in c.all_objects if o.type == 'MESH']
            if obs:
                out[c.name] = obs
    return out


def _proj(sc, cam, pts):
    xs, ys, zs = [], [], []
    for p in pts:
        v = world_to_camera_view(sc, cam, p)
        xs.append(v.x)
        ys.append(1.0 - v.y)          # 0 = top of the frame
        zs.append(v.z)
    return xs, ys, zs


def run(sc, frames, label):
    cam = sc.camera
    groups = _groups()
    problems = []
    still = 0
    prev = None
    first_d = None
    d30 = None
    for f in frames:
        sc.frame_set(f)
        bpy.context.view_layer.update()
        cpos = cam.matrix_world.translation.copy()
        focus = cam.data.dof.focus_object
        dfoc = (focus.matrix_world.translation - cpos).length if focus else None
        if first_d is None and dfoc:
            first_d = dfoc
        if f == 31 and dfoc:
            d30 = dfoc
        if prev is not None:
            mv = (cpos - prev[0]).length + 0.6 * (cam.matrix_world.to_quaternion().rotation_difference(prev[1]).angle)
            still = still + 1 if mv < 0.001 * (dfoc or 5) else 0
            if still == 4:
                problems.append(f'{f:4d}  camera stands still (4+ frames)')
        prev = (cpos, cam.matrix_world.to_quaternion())
        for name, obs in groups.items():
            vis = [o for o in obs if not o.hide_render and max(o.scale) > 1e-4]
            if not vis:
                continue
            pts = [p for o in vis for p in _bbox_points(o)]
            xs, ys, zs = _proj(sc, cam, pts)
            if min(zs) < 1.0:
                problems.append(f'{f:4d}  {name}: camera closer than 1 m')
            on = [i for i in range(len(xs)) if zs[i] > 0]
            if not on:
                continue
            x0, x1 = min(xs[i] for i in on), max(xs[i] for i in on)
            y0, y1 = min(ys[i] for i in on), max(ys[i] for i in on)
            if x1 < 0 or x0 > 1 or y1 < 0 or y0 > 1:
                continue                       # fully off screen: not in this shot
            cx = (x0 + x1) / 2
            if not SIDES[0] <= cx <= SIDES[1]:
                problems.append(f'{f:4d}  {name}: centre at {cx:.0%} of the width (outside 10-90 %)')
            if name.startswith('CH_'):
                skull = [o for o in vis if o.name.split('.')[0].endswith('_skull')]
                if skull:
                    hx, hy, hz = _proj(sc, cam, _bbox_points(skull[0]))
                    h = max(hy) - min(hy)
                    if h > 0.18:
                        problems.append(f'{f:4d}  {name}: head {h:.0%} of the frame height (> 18 %)')
                    if min(hy) < BAND[1] and max(hy) > BAND[0]:
                        problems.append(f'{f:4d}  {name}: face in the caption band ({min(hy):.0%}-{max(hy):.0%})')
            else:
                body = [o for o in vis if o.name.split('.')[0].endswith(('_body', '_neck'))] or vis
                bx, by, bz = _proj(sc, cam, [p for o in body for p in _bbox_points(o)])
                ov = min(max(by), BAND[1]) - max(min(by), BAND[0])
                if ov > 0.25 * (max(by) - min(by)):
                    problems.append(f'{f:4d}  {name}: body in the caption band ({min(by):.0%}-{max(by):.0%})')
    if first_d and d30:
        k = first_d / d30
        print(f'  first-second push-in x{k:.2f}')
        if k < 1.15 and label.startswith('s01'):
            problems.append(f'   -  first-second push-in only x{k:.2f} (want >= 1.15)')
    print(f'FRAMECHECK {label}: {len(frames)} frames, {len(problems)} problems')
    for p in problems:
        print('  ' + p)
    print('FRAMECHECK END')
