"""Chicken rig for the headless chicken short (pure Python 'puppet' rig, keyed per frame like Stickman).

Local frame (yaw 0): the bird faces -Y, its own left is +X, up is +Z. Units: metres.
Mike is a silver-laced Wyandotte rooster: white feathers edged in black (lacing), black tail with a
green sheen, yellow legs. With head=False he is Mike after the axe: the neck ends in a smooth,
rounded pink stump (cartoon, no gore).

Pose dict keys:
  pos (x, y), yaw (deg), pitch (deg, + = breast up), bob (m), z0 (ground height)
  feet {'L','R'} world points (from motion.walk), neck (deg, + = neck pumps forward)
  neck_up (0..1 stretch the neck tall, e.g. crowing), wing (0..1 flap open), tail (deg lift)
  head_turn (deg), blink (0..1)
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

from kit import bm_cyl, bm_sphere, collection, empty, look_quat, mat_flat, mesh_obj, new_mat, srgb, _bsdf

Z = Vector((0, 0, 1))


class Bird:
    def __init__(self, name, **kw):
        self.name = name
        self.scale = 1.0
        self.head = True
        self.rooster = True
        self.body_col = '#f7f4ec'       # feather centre
        self.lace_col = '#4a4c57'       # feather edge (lacing)
        self.lace = 0.06                # lacing softness (0 = plain)
        self.tail_col = '#17211d'
        self.leg_col = '#f0b432'
        self.comb_col = '#d6302a'
        self.beak_col = '#f2c04a'
        self.stump_col = '#eaa596'
        self.thigh = 0.135
        self.shank = 0.15
        self.body_h = 0.315             # body centre height when standing
        self.__dict__.update(kw)


def mat_laced(name, base, edge, width, scale=34.0):
    """Silver-laced feathers: each Voronoi cell = a white feather with a dark rim."""
    m = new_mat(name)
    nt = m.node_tree
    b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 0.75, 1.25)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.feature = 'F1'
    vo.inputs['Scale'].default_value = scale
    nt.links.new(mp.outputs[0], vo.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position, cr.elements[0].color = 0.6 - width, srgb(base)
    cr.elements[1].position, cr.elements[1].color = 0.76, srgb(edge)
    cr.interpolation = 'EASE'
    nt.links.new(vo.outputs['Distance'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.5
    bn = nt.nodes.new('ShaderNodeBump')
    bn.inputs['Strength'].default_value = 0.12
    nt.links.new(vo.outputs['Distance'], bn.inputs['Height'])
    nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    m.diffuse_color = srgb(base)
    return m


def _feather(bm, p0, p1, p2, w, th, side, n=12, mat_index=0):
    """A curved, flattened feather along the quadratic Bezier p0-p1-p2. `side` = flat direction."""
    p0, p1, p2, side = Vector(p0), Vector(p1), Vector(p2), Vector(side).normalized()
    rings = []
    seg = 8
    for i in range(n + 1):
        t = i / n
        c = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2
        d = (2 * (1 - t) * (p1 - p0) + 2 * t * (p2 - p1)).normalized()
        sd = (side - d * side.dot(d)).normalized()
        nd = d.cross(sd).normalized()
        width = w * math.sin(math.pi * min(1.0, 0.12 + t * 0.95)) ** 0.6
        if i == n:
            width = 0.002
        ring = []
        for k in range(seg):
            a = k / seg * math.tau
            ring.append(bm.verts.new(c + sd * math.cos(a) * width + nd * math.sin(a) * th * (width / w + 0.2)))
        rings.append(ring)
    faces = []
    for i in range(n):
        for k in range(seg):
            j = (k + 1) % seg
            faces.append(bm.faces.new((rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k])))
    faces.append(bm.faces.new(list(reversed(rings[0]))))
    faces.append(bm.faces.new(rings[-1]))
    for f in faces:
        f.material_index = mat_index
    bmesh.ops.recalc_face_normals(bm, faces=faces)


def _unit_cyl(name, r, mat):
    me = bpy.data.meshes.get(name)
    if me:
        return me
    bm = bmesh.new()
    bm_cyl(bm, (0, 0, 0), (0, 0, 1), r, seg=10, cap=True)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    return me


def _ik(a, t, l1, l2, pole):
    d_vec = t - a
    d = max(min(d_vec.length, (l1 + l2) * 0.999), 1e-4)
    dir_ = d_vec.normalized()
    ca = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(l1 * l1 - ca * ca, 0.0))
    p = Vector(pole) - dir_ * Vector(pole).dot(dir_)
    if p.length < 1e-6:
        p = Vector((0, 1, 0))
    p.normalize()
    return a + dir_ * ca + p * h, a + dir_ * d


class Chicken:
    def __init__(self, look: Bird, coll_name=None):
        L = self.L = look
        S = L.scale
        self.coll = collection(coll_name or f'BIRD_{L.name}')
        n = L.name
        self.m_body = mat_laced(f'{n}_feather', L.body_col, L.lace_col, L.lace) if L.lace else \
            mat_flat(f'{n}_feather', L.body_col, rough=0.5)
        self.m_hackle = mat_laced(f'{n}_hackle', L.body_col, L.lace_col, L.lace, scale=60) if L.lace else \
            self.m_body
        self.m_tail = mat_flat(f'{n}_tail', L.tail_col, rough=0.22, metal=0.25, spec=0.8, coat=0.5)
        self.m_wingtip = mat_flat(f'{n}_wingtip', L.lace_col if L.lace else _darker(L.body_col), rough=0.35)
        self.m_leg = mat_flat(f'{n}_leg', L.leg_col, rough=0.35, spec=0.5)
        self.m_comb = mat_flat(f'{n}_comb', L.comb_col, rough=0.35, spec=0.5)
        self.m_beak = mat_flat(f'{n}_beak', L.beak_col, rough=0.3, spec=0.5)
        self.m_eye = mat_flat(f'{n}_eye', '#0c0c0e', rough=0.25, spec=0.6)
        self.m_stump = mat_flat(f'{n}_stump', L.stump_col, rough=0.45, spec=0.35)

        # ---------------- body (root of the bird): origin at the body centre
        self.body = self._build_body()
        self.neck = self._build_neck()
        self.neck.parent = self.body
        self.wings = {}
        for side in 'LR':
            w = self._build_wing(side)
            w.parent = self.body
            self.wings[side] = w
        # ---------------- legs (world-space IK each frame)
        leg_me = _unit_cyl(f'{n}_legseg', 0.0135 * S, self.m_leg)
        self.seg = {}
        for k in ('shank_L', 'shank_R'):
            ob = bpy.data.objects.new(f'{n}_{k}', leg_me)
            self.coll.objects.link(ob)
            self.seg[k] = ob
        self.thigh = {}
        self.foot = {}
        for side in 'LR':
            # feathered drumstick: a fluffy teardrop hanging from the hip to the hock
            bm = bmesh.new()
            bm_sphere(bm, (0, 0, -0.5), 1.0, scale=(0.055 * S, 0.055 * S, 0.5), seg=14, rings=10)
            for v in bm.verts:
                k = (v.co.z + 1.0)          # 0 at hock end .. 1 at hip end
                v.co.x *= 0.55 + 0.75 * k
                v.co.y *= 0.55 + 0.75 * k
            self.thigh[side] = mesh_obj(f'{n}_thigh_{side}', bm, self.coll, self.m_body, smooth=True)
            bm = bmesh.new()
            bm_sphere(bm, (0, 0, 0.012 * S), 0.017 * S, seg=10, rings=6)
            for a in (-28, 0, 28):
                ar = math.radians(a)
                tip = Vector((math.sin(ar), -math.cos(ar), 0)) * 0.075 * S
                bm_cyl(bm, (0, 0, 0.010 * S), (tip.x, tip.y, 0.006 * S), 0.0105 * S, seg=8, r1=0.007 * S)
                bm_sphere(bm, (tip.x, tip.y, 0.006 * S), 0.0075 * S, seg=8, rings=5)
            bm_cyl(bm, (0, 0, 0.010 * S), (0, 0.035 * S, 0.006 * S), 0.009 * S, seg=8, r1=0.006 * S)
            self.foot[side] = mesh_obj(f'{n}_foot_{side}', bm, self.coll, self.m_leg, smooth=True)
        for ob in self.all_objects():
            ob.rotation_mode = 'QUATERNION'

    # ------------------------------------------------------------ build
    def _build_body(self):
        L, S = self.L, self.L.scale
        bm = bmesh.new()
        # main body + full breast + saddle, all one smooth white mass
        bm_sphere(bm, (0, 0.02 * S, 0), 1.0, scale=(0.135 * S, 0.19 * S, 0.135 * S), seg=32, rings=20)
        bm_sphere(bm, (0, -0.105 * S, 0.02 * S), 0.115 * S, seg=28, rings=18)
        bm_sphere(bm, (0, 0.12 * S, 0.055 * S), 1.0, scale=(0.10 * S, 0.11 * S, 0.085 * S), seg=24, rings=14)
        # fluff under the tail
        bm_sphere(bm, (0, 0.16 * S, -0.03 * S), 1.0, scale=(0.09 * S, 0.08 * S, 0.075 * S), seg=20, rings=12)
        for v in bm.verts:
            pass
        ob = mesh_obj(f'{L.name}_body', bm, self.coll, [self.m_body, self.m_tail], smooth=True)
        # tail
        bm = bmesh.new()
        if L.rooster:
            specs = [(-0.045, 0.27, 0.34, 0.040), (0.045, 0.27, 0.34, 0.040), (-0.025, 0.25, 0.40, 0.038),
                     (0.025, 0.25, 0.40, 0.038), (0.0, 0.24, 0.43, 0.040), (-0.06, 0.21, 0.27, 0.034),
                     (0.06, 0.21, 0.27, 0.034)]
            for x, reach, hgt, w in specs:
                p0 = Vector((x * S, 0.14 * S, 0.07 * S))
                p1 = Vector((x * 1.3 * S, (0.14 + reach * 0.45) * S, (0.07 + hgt * 0.72) * S))
                p2 = Vector((x * 1.5 * S, (0.14 + reach) * S, (0.07 + hgt * 0.18) * S))
                _feather(bm, p0, p1, p2, w * S, 0.010 * S, (1, 0, 0))
            # short covert feathers at the base of the tail
            for x in (-0.06, -0.02, 0.02, 0.06):
                _feather(bm, (x * S, 0.13 * S, 0.06 * S), (x * 1.2 * S, 0.2 * S, 0.17 * S),
                         (x * 1.3 * S, 0.27 * S, 0.17 * S), 0.035 * S, 0.01 * S, (1, 0, 0))
        else:
            for x in (-0.05, -0.017, 0.017, 0.05):
                _feather(bm, (x * S, 0.12 * S, 0.06 * S), (x * 1.2 * S, 0.19 * S, 0.17 * S),
                         (x * 1.3 * S, 0.22 * S, 0.23 * S), 0.04 * S, 0.012 * S, (1, 0, 0))
        tail = mesh_obj(f'{L.name}_tail', bm, self.coll, self.m_tail, smooth=True)
        tail.parent = ob
        tail.rotation_mode = 'QUATERNION'
        self.tail = tail
        return ob

    def _build_neck(self):
        """Neck root at the top front of the body. Hackles flare over the shoulders."""
        L, S = self.L, self.L.scale
        root = empty(f'{L.name}_NECK', self.coll, size=0.05)
        root.rotation_mode = 'QUATERNION'
        root.location = (0, -0.115 * S, 0.075 * S)
        bm = bmesh.new()
        top = Vector((0, -0.045 * S, 0.215 * S))
        # tapered neck with flared hackle cape at the base
        rings = 14
        prof = []
        for i in range(rings + 1):
            t = i / rings
            c = Vector((0, 0, 0)).lerp(top, t)
            r = (0.062 - 0.02 * t + 0.035 * (1 - t) ** 4) * S
            prof.append((c, r))
        vs = []
        seg = 20
        for c, r in prof:
            ring = [bm.verts.new(c + Vector((math.cos(a) * r, math.sin(a) * r * 1.05, 0)))
                    for a in [k / seg * math.tau for k in range(seg)]]
            vs.append(ring)
        for i in range(rings):
            for k in range(seg):
                j = (k + 1) % seg
                bm.faces.new((vs[i][k], vs[i][j], vs[i + 1][j], vs[i + 1][k]))
        bm.faces.new(list(reversed(vs[0])))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        r_top = prof[-1][1]
        if L.head:
            # head on top: skull, beak, rose comb, wattles, eyes
            hc = top + Vector((0, -0.02 * S, 0.035 * S))
            bm_sphere(bm, hc, 0.055 * S, scale=(0.9, 1.15, 1.0), seg=24, rings=16)
            self.head_c = hc
            bmesh.ops.create_cone  # (beak built below as its own material slot)
            # beak
            ret = bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=0.022 * S, radius2=0.002 * S,
                                        depth=0.05 * S)
            M = Matrix.Translation(hc + Vector((0, -0.075 * S, -0.008 * S))) @ \
                Matrix.Rotation(math.radians(90 + 12), 4, 'X')
            bmesh.ops.transform(bm, matrix=M, verts=ret['verts'])
            for f in {f for v in ret['verts'] for f in v.link_faces}:
                f.material_index = 2
            # rose comb (low, bumpy, with a spike to the back) and wattles
            if L.rooster:
                for k in range(6):
                    t = k / 5
                    bm_sphere(bm, hc + Vector((0, (-0.04 + 0.075 * t) * S, (0.055 - 0.01 * t) * S)),
                              (0.020 - 0.006 * t) * S, scale=(0.75, 1, 0.8), seg=12, rings=8, mat_index=1)
                bm_cyl(bm, hc + Vector((0, 0.03 * S, 0.048 * S)), hc + Vector((0, 0.07 * S, 0.06 * S)),
                       0.009 * S, seg=8, r1=0.002 * S, mat_index=1)
                for sx in (-1, 1):
                    bm_sphere(bm, hc + Vector((sx * 0.012 * S, -0.055 * S, -0.06 * S)), 0.02 * S,
                              scale=(0.7, 0.9, 1.4), seg=12, rings=8, mat_index=1)
            else:
                for k in range(3):
                    bm_sphere(bm, hc + Vector((0, (-0.03 + 0.03 * k) * S, 0.052 * S)), 0.012 * S, seg=10,
                              rings=6, mat_index=1)
                for sx in (-1, 1):
                    bm_sphere(bm, hc + Vector((sx * 0.008 * S, -0.05 * S, -0.05 * S)), 0.012 * S,
                              scale=(0.7, 0.9, 1.3), seg=10, rings=6, mat_index=1)
            # red earlobes
            for sx in (-1, 1):
                bm_sphere(bm, hc + Vector((sx * 0.047 * S, 0.012 * S, -0.012 * S)), 0.011 * S,
                          scale=(0.5, 1, 1.2), seg=10, rings=6, mat_index=1)
        else:
            # the stump: neck tapers and closes in a smooth, rounded pink cap
            bm_sphere(bm, top + Vector((0, 0, -0.004 * S)), r_top * 0.97, scale=(1, 1.05, 0.62), seg=20,
                      rings=12, mat_index=3)
        neck = mesh_obj(f'{L.name}_neck', bm, self.coll, [self.m_hackle, self.m_comb, self.m_beak, self.m_stump],
                        smooth=True)
        neck.parent = root
        self.eyes = {}
        if L.head:
            for side, sg in (('L', 1), ('R', -1)):
                bm = bmesh.new()
                bm_sphere(bm, (0, 0, 0), 1.0, scale=(0.008 * S, 0.012 * S, 0.016 * S), seg=12, rings=8)
                e = mesh_obj(f'{L.name}_eye_{side}', bm, self.coll, self.m_eye, smooth=True)
                e.parent = root
                e.rotation_mode = 'QUATERNION'
                hc = self.head_c
                e.location = hc + Vector((sg * 0.046 * S, -0.022 * S, 0.012 * S))
                e.rotation_quaternion = Quaternion(Z, math.radians(sg * 35))
                self.eyes[side] = e
        return root

    def _build_wing(self, side):
        L, S = self.L, self.L.scale
        sg = 1 if side == 'L' else -1
        root = empty(f'{L.name}_WING_{side}', self.coll, size=0.04)
        root.rotation_mode = 'QUATERNION'
        root.location = (sg * 0.118 * S, -0.06 * S, 0.06 * S)   # shoulder
        bm = bmesh.new()
        # covert shield + secondaries, swept back and slightly down
        bm_sphere(bm, (sg * 0.02 * S, 0.075 * S, -0.025 * S), 1.0, scale=(0.034 * S, 0.135 * S, 0.085 * S),
                  seg=20, rings=12, rot=Quaternion((1, 0, 0), math.radians(-12)))
        # black-tipped primaries tucked under at the back
        for k in range(4):
            _feather(bm, (sg * 0.015 * S, (0.08 + 0.012 * k) * S, (-0.05 - 0.01 * k) * S),
                     (sg * 0.02 * S, (0.14 + 0.01 * k) * S, (-0.065 - 0.01 * k) * S),
                     (sg * 0.018 * S, (0.19 + 0.01 * k) * S, (-0.05 - 0.012 * k) * S), 0.024 * S, 0.006 * S,
                     (0, 0, 1), mat_index=1)
        w = mesh_obj(f'{L.name}_wing_{side}', bm, self.coll, [self.m_body, self.m_wingtip], smooth=True)
        w.parent = root
        return root

    # ------------------------------------------------------------ pose
    def pose(self, P):
        L, S = self.L, self.L.scale
        x, y = P.get('pos', (0, 0))
        z0 = P.get('z0', 0.0)
        yaw = math.radians(P.get('yaw', 0.0))
        pitch = math.radians(P.get('pitch', 0.0))
        roll = math.radians(P.get('roll', 0.0))
        f = Vector((math.sin(yaw), -math.cos(yaw), 0))
        s = Vector((math.cos(yaw), math.sin(yaw), 0))
        q = Quaternion(Z, yaw) @ Quaternion((1, 0, 0), -pitch) @ Quaternion((0, 1, 0), roll)
        crouch = P.get('crouch', 0.0)
        bc = Vector((x, y, z0 + L.body_h * S + P.get('bob', 0.0) - crouch))
        self.body.location = bc
        self.body.rotation_quaternion = q
        Mb = Matrix.Translation(bc) @ q.to_matrix().to_4x4()
        # neck: pump forward/back, stretch up, turn
        nk = math.radians(P.get('neck', 0.0))
        up = P.get('neck_up', 0.0)
        turn = math.radians(P.get('head_turn', 0.0))
        self.neck.rotation_quaternion = Quaternion(Z, turn) @ Quaternion((1, 0, 0), -nk + math.radians(10) * up)
        self.neck.scale = (1 - 0.1 * up, 1 - 0.1 * up, 1 + 0.45 * up)
        # tail lift
        self.tail.rotation_quaternion = Quaternion((1, 0, 0), math.radians(P.get('tail', 0.0)))
        # wings: open out and up around the shoulder
        wing = P.get('wing', 0.0)
        for side, sg in (('L', 1), ('R', -1)):
            open_ = Quaternion((0, 1, 0), math.radians(-sg * 118 * wing)) @ \
                Quaternion((1, 0, 0), math.radians(-30 * wing))
            self.wings[side].rotation_quaternion = open_
            self.wings[side].scale = (1, 1 + 0.45 * wing, 1 + 0.25 * wing)
        # legs
        feet = P.get('feet', {})
        for side, sg in (('L', 1), ('R', -1)):
            hip = Mb @ Vector((sg * 0.058 * S, 0.035 * S, -0.075 * S))
            fp = feet.get(side)
            if fp is None:
                fp = Vector((x, y, z0)) + s * sg * 0.055 * S
            fp = Vector(fp)
            ankle = fp + Vector((0, 0, 0.018 * S))
            pole = -f * 0.2 + Vector((0, 0, -0.05)) + f * -1.0   # hock points backwards
            hock, ank = _ik(hip, ankle, L.thigh * S, L.shank * S, pole)
            th = self.thigh[side]
            d = hip - hock
            th.location = hip
            th.rotation_quaternion = Z.rotation_difference(d.normalized())
            th.scale = (1, 1, d.length / 1.0)
            self._seg(f'shank_{side}', hock, ank)
            fo = self.foot[side]
            fo.location = Vector((ank.x, ank.y, fp.z))
            fyaw = yaw + math.radians(P.get('foot_yaw', {}).get(side, sg * 6))
            fo.rotation_quaternion = Quaternion(Z, fyaw) @ Quaternion((1, 0, 0), math.radians(
                P.get('toe_curl', {}).get(side, 0.0)))
        for side, e in self.eyes.items():
            b = P.get('blink', 0.0)
            e.scale = (1, 1, max(0.08, 1 - b))
        return {'body': bc, 'f': f, 's': s, 'neck_top': Mb @ (Vector(self.neck.location) +
                                                             Vector((0, -0.03 * S, 0.19 * S)))}

    def _seg(self, k, a, b):
        ob = self.seg[k]
        d = b - a
        ob.location = a
        ob.rotation_quaternion = Z.rotation_difference(d.normalized())
        ob.scale = (1, 1, d.length)

    def all_objects(self):
        return ([self.body, self.neck, self.tail] + list(self.wings.values()) + list(self.seg.values())
                + list(self.thigh.values()) + list(self.foot.values()) + list(self.eyes.values()))

    def key(self, frame):
        for ob in self.all_objects():
            ob.keyframe_insert('location', frame=frame)
            ob.keyframe_insert('rotation_quaternion', frame=frame)
            ob.keyframe_insert('scale', frame=frame)


def _darker(hexstr, k=0.6):
    h = hexstr.lstrip('#')
    return '#' + ''.join(f'{int(int(h[i:i + 2], 16) * k):02x}' for i in (0, 2, 4))
