"""Motion helpers: easing, walk cycles."""
import math

from mathutils import Vector


def smooth(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * (3 - 2 * u)


def ramp(t, t0, t1):
    """0 before t0, 1 after t1, smooth in between."""
    if t1 <= t0:
        return 1.0 if t >= t1 else 0.0
    return smooth((t - t0) / (t1 - t0))


def lerp(a, b, u):
    return a + (b - a) * u


def walk(start, direction, dist, stride=0.34, lift=0.08, hip_w=0.07):
    """Walk state after travelling `dist` metres from `start` along `direction` (2D vector).

    Returns dict: pos (pelvis xy), feet {'L','R'} world points, swing phase per side (-1..1 for
    arm swing), bob (pelvis z offset). A full cycle = 2 strides.
    """
    d = Vector((direction[0], direction[1], 0)).normalized()
    side = Vector((-d.y, d.x, 0))      # left of travel
    start = Vector((start[0], start[1], 0))
    pos = start + d * dist
    feet = {}
    arm = {}
    for name, off, sg in (('L', 0.0, 1), ('R', stride, -1)):
        u = (dist + off) / (2 * stride)
        k = math.floor(u)
        fr = u - k
        planted = (k * 2 * stride - off) + stride / 2
        if fr < 0.5:
            along = planted
            z = 0.0
        else:
            w = (fr - 0.5) / 0.5
            w2 = smooth(w)
            along = planted + 2 * stride * w2
            z = lift * math.sin(math.pi * w)
        feet[name] = start + d * along + side * sg * hip_w + Vector((0, 0, z))
        # arm swings opposite to the same-side leg
        arm[name] = -math.cos(2 * math.pi * u)
    bob = 0.025 * abs(math.cos(2 * math.pi * dist / (2 * stride))) - 0.012
    return {'pos': pos, 'feet': feet, 'arm': arm, 'bob': bob, 'dir': d, 'side': side}


def yaw_of(direction):
    """Character yaw (deg) facing a 2D direction (yaw 0 faces -Y)."""
    return math.degrees(math.atan2(direction[0], -direction[1]))


def swing_hands(P, w, shoulder_drop=0.56, amp=0.22):
    """Hand targets for a walking character from a pose result P and walk state w."""
    out = {}
    for side, sg in (('L', 1), ('R', -1)):
        sh = P[f'shoulder_{side}']
        out[side] = sh - P['u'] * shoulder_drop + P['f'] * (amp * w['arm'][side]) + P['s'] * sg * 0.07
    return out
