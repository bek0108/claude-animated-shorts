"""Stickman character rig (pure Python 'puppet' rig, keyed per frame).

Style rules: white sphere head, thin dark cylinder arms/legs, small simple body,
black oval cartoon eyes + eyebrows. Same character = same Look in every scene.

Coordinates: a character with yaw 0 faces the camera direction -Y.
  f = forward, s = the character's own LEFT side, u = torso up.
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

from kit import (bm_box, bm_cyl, bm_sphere, capsule_bm, collection, empty, look_quat,
                 mat_flat, mat_noise, mesh_obj, srgb)

Z = Vector((0, 0, 1))


class Look:
    def __init__(self, name, **kw):
        self.name = name
        self.thigh = 0.42
        self.shin = 0.42
        self.upper = 0.31
        self.fore = 0.31
        self.torso_len = 0.52
        self.torso_r = 0.125
        self.neck = 0.06
        self.head_r = 0.23
        self.limb_r = 0.030
        self.leg_r = 0.038
        self.shoulder_w = 0.155
        self.hip_w = 0.065
        self.limb_col = '#2a2b31'
        self.skin_col = '#f4f2ec'      # head
        self.vest_col = '#e8792b'
        self.stripe_col = '#d9dde0'
        self.shirt_col = '#3c4a5c'
        self.hat_col = '#f0c330'
        self.boot_col = '#3a2c22'
        self.brow_col = '#1d1d1f'
        self.eye_az = 0.30
        self.eye_el = 0.02
        self.eye_size = (0.030, 0.016, 0.050)
        self.brow_len = 0.090
        self.brow_r = 0.014
        self.mustache = False
        self.mustache_col = '#5a554f'
        self.belly = 1.0
        # outfit: 'vest' (railroad hi-vis vest), 'overalls' (bib overalls over a shirt), 'dress' (dress + apron)
        self.outfit = 'vest'
        # hat: 'hard' (hard hat), 'straw' (wide-brim straw hat), 'bun' (hair cap + bun), 'none'
        self.hat = 'hard'
        self.stripe_metal = 0.4
        self.hat_band_col = '#7a2a22'
        self.hair_col = '#6b4428'
        self.button_col = '#c9a24a'
        self.__dict__.update(kw)

    @property
    def stand_hip(self):
        return 0.07 + 0.975 * (self.thigh + self.shin)


def _unit_cyl_mesh(name, r, mat):
    me = bpy.data.meshes.get(name)
    if me:
        return me
    bm = bmesh.new()
    bm_cyl(bm, (0, 0, 0), (0, 0, 1), r, seg=14, cap=True)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    return me


def _ik(a, t, l1, l2, pole):
    """2-bone IK: returns middle joint."""
    d_vec = t - a
    d = max(min(d_vec.length, (l1 + l2) * 0.999), 1e-4)
    dir_ = d_vec.normalized()
    ca = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(l1 * l1 - ca * ca, 0.0))
    p = Vector(pole) - dir_ * Vector(pole).dot(dir_)
    if p.length < 1e-6:
        p = Vector((0, 0, 1)) - dir_ * dir_.z
    p.normalize()
    return a + dir_ * ca + p * h, a + dir_ * d


class Stickman:
    def __init__(self, look: Look, coll_name=None):
        L = self.L = look
        self.coll = collection(coll_name or f'CH_{L.name}')
        self.m_limb = mat_flat(f'{L.name}_limb', L.limb_col, rough=0.8, spec=0.25)
        self.m_skin = mat_flat(f'{L.name}_skin', L.skin_col, rough=0.45, spec=0.4)
        self.m_eye = mat_flat(f'{L.name}_eye', '#0c0c0e', rough=0.25, spec=0.6)
        self.m_brow = mat_flat(f'{L.name}_brow', L.brow_col, rough=0.7)
        self.m_vest = mat_noise(f'{L.name}_vest', [(0.2, _shade(L.vest_col, 0.9)), (0.8, L.vest_col)],
                                scale=40, rough=0.75, bump=0.08)
        self.m_stripe = mat_flat(f'{L.name}_stripe', L.stripe_col, rough=0.3 if L.stripe_metal else 0.6,
                                 metal=L.stripe_metal, spec=0.7 if L.stripe_metal else 0.35)
        self.m_band = mat_flat(f'{L.name}_hatband', L.hat_band_col, rough=0.6)
        self.m_hair = mat_noise(f'{L.name}_hair', [(0.3, _shade(L.hair_col, 0.8)), (0.8, L.hair_col)],
                                scale=60, rough=0.55, bump=0.15, stretch=(1, 1, 0.2))
        self.m_button = mat_flat(f'{L.name}_button', L.button_col, rough=0.3, metal=0.8, spec=0.8)
        self.m_shirt = mat_flat(f'{L.name}_shirt', L.shirt_col, rough=0.8)
        self.m_hat = mat_flat(f'{L.name}_hat', L.hat_col, rough=0.35, spec=0.5, coat=0.3)
        self.m_boot = mat_flat(f'{L.name}_boot', L.boot_col, rough=0.7)
        self.m_must = mat_flat(f'{L.name}_mustache', L.mustache_col, rough=0.9)
        arm_me = _unit_cyl_mesh(f'{L.name}_armseg', L.limb_r, self.m_limb)
        leg_me = _unit_cyl_mesh(f'{L.name}_legseg', L.leg_r, self.m_limb)
        self.seg = {}
        for k in ('upper_L', 'fore_L', 'upper_R', 'fore_R'):
            self.seg[k] = self._obj(k, arm_me)
        for k in ('thigh_L', 'shin_L', 'thigh_R', 'shin_R'):
            self.seg[k] = self._obj(k, leg_me)
        self.ball = {}
        for k, r in (('elbow_L', L.limb_r), ('elbow_R', L.limb_r), ('knee_L', L.leg_r),
                     ('knee_R', L.leg_r), ('shoulder_L', L.limb_r * 1.15),
                     ('shoulder_R', L.limb_r * 1.15), ('hand_L', L.limb_r * 1.55),
                     ('hand_R', L.limb_r * 1.55)):
            bm = bmesh.new()
            bm_sphere(bm, (0, 0, 0), r, seg=14, rings=8)
            self.ball[k] = mesh_obj(f'{L.name}_{k}', bm, self.coll, self.m_limb, smooth=True)
        self.boot = {}
        for side in 'LR':
            bm = bmesh.new()
            bm_sphere(bm, (0, -0.03, 0.035), 1.0, scale=(0.05, 0.095, 0.042), seg=16, rings=10)
            bm_box(bm, (0, -0.03, 0.008), (0.1, 0.19, 0.016))  # sole
            self.boot[side] = mesh_obj(f'{L.name}_boot_{side}', bm, self.coll, self.m_boot, smooth=True)
        self.torso = self._build_torso()
        self.head = self._build_head()
        for ob in list(self.seg.values()) + list(self.ball.values()) + list(self.boot.values()) + [self.torso]:
            ob.rotation_mode = 'QUATERNION'
        self.pose_state = {}

    # ------------------------------------------------------------ build
    def _obj(self, k, me):
        ob = bpy.data.objects.new(f'{self.L.name}_{k}', me)
        self.coll.objects.link(ob)
        return ob

    def _build_torso(self):
        L = self.L
        r, T = L.torso_r, L.torso_len
        bm = capsule_bm(r, T + 0.06, seg=24, rings=14)
        for v in bm.verts:
            v.co.z -= 0.06
            # tiny belly for stockier characters
            if L.belly != 1.0 and v.co.y < 0:
                k = math.exp(-((v.co.z - T * 0.35) / (T * 0.3)) ** 2)
                v.co.y *= 1 + (L.belly - 1) * k
        # neck (dark)
        bm_cyl(bm, (0, 0, T - 0.03), (0, 0, T + L.neck + 0.05), 0.034, seg=12, mat_index=3)
        if L.outfit == 'vest':
            # reflective vest stripes: two rings + two front/back straps
            for zz in (T * 0.30, T * 0.52):
                bm_cyl(bm, (0, 0, zz - 0.018), (0, 0, zz + 0.018), r * 1.035 * _belly_r(L, zz), seg=28,
                       mat_index=1)
            for sx in (-1, 1):
                for sy in (-1, 1):
                    x = sx * r * 0.42
                    y = sy * math.sqrt(max(r * r - x * x, 0)) * 1.02
                    bm_box(bm, (x, y * (L.belly if sy < 0 else 1.0) ** 0.5, T * 0.62), (0.03, 0.012, T * 0.62),
                           mat_index=1)
        elif L.outfit == 'overalls':
            _overalls(bm, L, r, T)
        elif L.outfit == 'dress':
            _dress(bm, L, r, T)
        # shirt collar band where vest meets neck
        bm_cyl(bm, (0, 0, T - 0.07), (0, 0, T - 0.02), r * 0.78, seg=20, mat_index=2)
        ob = mesh_obj(f'{L.name}_torso', bm, self.coll, [self.m_vest, self.m_stripe, self.m_shirt, self.m_limb,
                                                         self.m_button], smooth=True)
        return ob

    def _build_head(self):
        L = self.L
        r = L.head_r
        root = empty(f'{L.name}_HEAD', self.coll, size=0.1)
        root.rotation_mode = 'QUATERNION'
        bm = bmesh.new()
        bm_sphere(bm, (0, 0, 0), r, seg=32, rings=20)
        skull = mesh_obj(f'{L.name}_skull', bm, self.coll, self.m_skin, smooth=True)
        skull.parent = root
        if L.hat == 'hard':
            self._hard_hat(root, r)
        elif L.hat == 'straw':
            self._straw_hat(root, r)
        elif L.hat == 'bun':
            self._hair_bun(root, r)
        # eyes + brows (positioned every frame in pose())
        self.eyes = {}
        self.brows = {}
        for side in 'LR':
            bm = bmesh.new()
            bm_sphere(bm, (0, 0, 0), 1.0, scale=L.eye_size, seg=16, rings=10)
            e = mesh_obj(f'{L.name}_eye_{side}', bm, self.coll, self.m_eye, smooth=True)
            e.parent = root
            e.rotation_mode = 'QUATERNION'
            self.eyes[side] = e
            bm = bmesh.new()
            bm_sphere(bm, (0, 0, 0), 1.0, scale=(L.brow_len / 2, L.brow_r * 0.8, L.brow_r), seg=12, rings=8)
            b = mesh_obj(f'{L.name}_brow_{side}', bm, self.coll, self.m_brow, smooth=True)
            b.parent = root
            b.rotation_mode = 'QUATERNION'
            self.brows[side] = b
        if L.mustache:
            for side, sg in (('L', 1), ('R', -1)):
                az, el = sg * 0.17, -0.20
                n = _sph(az, el)
                th = Vector((math.cos(az), math.sin(az), 0))
                tv = n.cross(th).normalized()
                tilt = 0.40
                xa = th * math.cos(tilt) - tv * math.sin(tilt) * sg   # outer end droops
                bm = bmesh.new()
                bm_sphere(bm, (0, 0, 0), 1.0, scale=(0.072, 0.030, 0.032), seg=16, rings=10)
                m = mesh_obj(f'{L.name}_mustache_{side}', bm, self.coll, self.m_must, smooth=True)
                m.parent = root
                m.rotation_mode = 'QUATERNION'
                m.location = n * (r * 0.985)
                m.rotation_quaternion = _frame(xa, n).to_quaternion()
        return root

    def _hard_hat(self, root, r):
        L = self.L
        bm = bmesh.new()
        hr = r * 1.07
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=hr)
        cut = r * 0.58
        bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0.0, 0.03)), verts=bm.verts)
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, cut), plane_no=(0, 0, 1), clear_inner=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
        # brim ring + front peak + top ridge
        rim_r = math.sqrt(max(hr * hr - (cut - 0.03) ** 2, 0)) + 0.012
        bm_cyl(bm, (0, 0, cut - 0.010), (0, 0, cut + 0.010), rim_r + 0.008, seg=32)
        bm_sphere(bm, (0, -rim_r * 0.92, cut - 0.002), 1.0, scale=(rim_r * 0.62, rim_r * 0.22, 0.012), seg=24, rings=8)
        hat = mesh_obj(f'{L.name}_hat', bm, self.coll, self.m_hat, smooth=True)
        hat.parent = root

    def _straw_hat(self, root, r):
        L = self.L
        bm = bmesh.new()
        z0 = r * 0.58
        # wide brim, turned up a little so the eyes stay visible from the 3/4 camera
        ret = bmesh.ops.create_circle(bm, cap_ends=True, segments=40, radius=r * 1.62)
        for v in ret['verts']:
            v.co.z = z0 + 0.018 * (v.co.length / (r * 1.62)) ** 2
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.014)
        # crown
        bm_cyl(bm, (0, 0, z0 - 0.01), (0, 0, z0 + 0.15), r * 0.86, seg=32, r1=r * 0.80)
        bm_sphere(bm, (0, 0, z0 + 0.15), 1.0, scale=(r * 0.80, r * 0.80, 0.035), seg=24, rings=8)
        bm_cyl(bm, (0, 0, z0 + 0.005), (0, 0, z0 + 0.05), r * 0.875, seg=32, r1=r * 0.865, mat_index=1)
        hat = mesh_obj(f'{L.name}_hat', bm, self.coll, [self.m_hat, self.m_band], smooth=True)
        hat.parent = root

    def _hair_bun(self, root, r):
        L = self.L
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=r * 1.045)
        n = Vector((0, 0.42, 1)).normalized()
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, r * 0.36), plane_no=n, clear_inner=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
        bm_sphere(bm, (0, r * 0.62, r * 0.72), r * 0.36, seg=20, rings=12)
        hair = mesh_obj(f'{L.name}_hair', bm, self.coll, self.m_hair, smooth=True)
        hair.parent = root

    # ------------------------------------------------------------ pose
    def pose(self, P):
        """Compute and apply a full pose. Returns dict of key world points."""
        L = self.L
        x, y = P.get('pos', (0, 0))
        z0 = P.get('z0', 0.0)
        yaw = math.radians(P.get('yaw', 0.0))
        f = Vector((math.sin(yaw), -math.cos(yaw), 0))
        s = Vector((math.cos(yaw), math.sin(yaw), 0))
        lean = math.radians(P.get('lean', 0.0))
        side_lean = math.radians(P.get('side_lean', 0.0))
        twist = math.radians(P.get('twist', 0.0))  # shoulders twist vs hips
        hip_h = P.get('hip_h', L.stand_hip)
        pel = Vector((x, y, z0 + hip_h)) + Vector(P.get('pel_off', (0, 0, 0)))
        u = (Z * math.cos(lean) + f * math.sin(lean))
        u = (u * math.cos(side_lean) + s * math.sin(side_lean)).normalized()
        # torso frame (twisted)
        fq = Quaternion(u, twist) @ f
        ft = (fq - u * fq.dot(u)).normalized()
        st = ft.cross(u) * -1  # character left
        st = st.normalized()
        T = L.torso_len
        tq = look_quat(ft, up=u)
        self.torso.location = pel
        self.torso.rotation_quaternion = tq
        neck_base = pel + u * T
        sh = {'L': pel + u * (T - 0.075) + st * L.shoulder_w,
              'R': pel + u * (T - 0.075) - st * L.shoulder_w}
        hips = {'L': pel + s * L.hip_w + u * 0.02, 'R': pel - s * L.hip_w + u * 0.02}
        # feet
        feet = P.get('feet', {})
        out = {'pel': pel, 'f': f, 's': s, 'u': u, 'neck': neck_base}
        for side, sg in (('L', 1), ('R', -1)):
            fp = feet.get(side)
            if fp is None:
                fp = Vector((x, y, z0)) + s * sg * (L.hip_w + 0.025) + f * 0.0
            fp = Vector(fp)
            ankle = fp + Vector((0, 0, 0.065))
            pole = Vector(P.get('knee_pole', {}).get(side, f + s * sg * 0.15))
            knee, ankle2 = _ik(hips[side], ankle, L.thigh, L.shin, pole)
            self._seg(f'thigh_{side}', hips[side], knee)
            self._seg(f'shin_{side}', knee, ankle2)
            self.ball[f'knee_{side}'].location = knee
            fyaw = math.radians(P.get('foot_yaw', {}).get(side, 0.0)) + yaw
            self.boot[side].location = Vector((ankle2.x, ankle2.y, fp.z)) - Vector((0, 0, 0.0))
            self.boot[side].rotation_quaternion = Quaternion(Z, fyaw)
            out[f'knee_{side}'] = knee
            out[f'foot_{side}'] = fp
        # arms
        hands = P.get('hands', {})
        for side, sg in (('L', 1), ('R', -1)):
            hp = hands.get(side)
            if hp is None:
                hp = sh[side] - u * 0.58 + st * sg * 0.06 + ft * 0.04
            hp = Vector(hp)
            pole = Vector(P.get('elbow_pole', {}).get(side, -ft * 1.0 + st * sg * 0.5 - u * 0.2))
            elbow, hand = _ik(sh[side], hp, L.upper, L.fore, pole)
            self._seg(f'upper_{side}', sh[side], elbow)
            self._seg(f'fore_{side}', elbow, hand)
            self.ball[f'elbow_{side}'].location = elbow
            self.ball[f'shoulder_{side}'].location = sh[side]
            self.ball[f'hand_{side}'].location = hand
            out[f'hand_{side}'] = hand
            out[f'elbow_{side}'] = elbow
            out[f'shoulder_{side}'] = sh[side]
        # head
        hy, hp_, hr = P.get('head', (0.0, 0.0, 0.0))
        hyaw = yaw + math.radians(hy) + twist
        hpitch = math.radians(hp_)
        hf = Vector((math.sin(hyaw) * math.cos(hpitch), -math.cos(hyaw) * math.cos(hpitch), math.sin(hpitch)))
        hq = look_quat(hf, up=Z)
        hq = Quaternion(hf, math.radians(hr)) @ hq
        head_c = neck_base + u * (L.neck + L.head_r * 0.92)
        self.head.location = head_c
        self.head.rotation_quaternion = hq
        out['head'] = head_c
        self._face(P)
        return out

    def _face(self, P):
        L = self.L
        r = L.head_r
        gx, gy = P.get('gaze', (0.0, 0.0))
        blink = P.get('blink', 0.0)
        brow = P.get('brows', {})
        tilt = brow.get('tilt', 0.0)        # + = inner ends up (worried / surprised)
        raise_ = brow.get('raise', 0.0)     # + = brows higher
        tilts = brow.get('tilts', {'L': tilt, 'R': tilt})
        raises = brow.get('raises', {'L': raise_, 'R': raise_})
        for side, sg in (('L', 1), ('R', -1)):
            az = sg * L.eye_az + gx
            el = L.eye_el + gy
            n = _sph(az, el)
            e = self.eyes[side]
            e.location = _sph_to_head(n, r * 0.985)
            th = Vector((math.cos(az), math.sin(az), 0))
            e.rotation_quaternion = _frame(th, n).to_quaternion()
            sy = max(0.06, 1.0 - blink)
            e.scale = (1, 1, sy)
            # brows
            baz = sg * (L.eye_az + 0.02) + gx * 0.35
            bel = L.eye_el + 0.215 + raises[side] + gy * 0.3
            bn = _sph(baz, bel)
            bth = Vector((math.cos(baz), math.sin(baz), 0))
            btv = bn.cross(bth).normalized()  # points 'up' on face? ensure
            if btv.z < 0:
                btv = -btv
            t = math.radians(tilts[side])
            # inner end up: left brow (outward = +th) -> outward end down
            xa = bth * math.cos(t) - btv * math.sin(t) * sg
            b = self.brows[side]
            b.location = _sph_to_head(bn, r * 1.008)
            b.rotation_quaternion = _frame(xa, bn).to_quaternion()

    def _seg(self, k, a, b):
        ob = self.seg[k]
        d = b - a
        ob.location = a
        ob.rotation_quaternion = Z.rotation_difference(d.normalized())
        ob.scale = (1, 1, d.length)

    # ------------------------------------------------------------ keys
    def all_objects(self):
        obs = list(self.seg.values()) + list(self.ball.values()) + list(self.boot.values())
        obs += [self.torso, self.head] + list(self.eyes.values()) + list(self.brows.values())
        return obs

    def key(self, frame):
        for ob in self.all_objects():
            ob.keyframe_insert('location', frame=frame)
            ob.keyframe_insert('rotation_quaternion', frame=frame)
            ob.keyframe_insert('scale', frame=frame)


def _overalls(bm, L, r, T):
    """Bib overalls: denim (vest material, index 0) below the bib line, shirt (index 2) above,
    a front bib, two straps over the shoulders (index 1) and brass buttons (index 4)."""
    zb = T * 0.62
    for f in bm.faces:
        if f.calc_center_median().z > zb and f.material_index == 0:
            f.material_index = 2
    # bib panel on the front (-Y)
    bm_box(bm, (0, -r * 0.93, zb - 0.02), (r * 1.05, 0.03, T * 0.36), mat_index=0)
    bm_box(bm, (0, -r * 0.965, zb - 0.06), (r * 0.55, 0.02, 0.07), mat_index=1)   # bib pocket
    for sx in (-1, 1):
        x = sx * r * 0.40
        # front strap from the bib corner up over the shoulder, then down the back
        bm_box(bm, (x, -r * 0.80, T * 0.86), (0.034, 0.03, T * 0.40), mat_index=1)
        bm_box(bm, (x, 0.0, T + 0.015), (0.036, r * 1.6, 0.03), mat_index=1)
        bm_box(bm, (x, r * 0.86, T * 0.78), (0.034, 0.03, T * 0.5), mat_index=1)
        bm_sphere(bm, (x, -r * 0.985, zb + 0.09), 0.016, scale=(1, 0.6, 1), seg=10, rings=6, mat_index=4)
    # waistband
    bm_cyl(bm, (0, 0, T * 0.06), (0, 0, T * 0.12), r * 1.04, seg=28, mat_index=1)


def _dress(bm, L, r, T):
    """Dress (vest material, index 0) with a flared skirt to the knee and a white apron (index 1)."""
    ret = bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=r * 2.05, radius2=r * 1.02,
                                depth=0.46)
    bmesh.ops.translate(bm, vec=(0, 0, -0.18), verts=ret['verts'])
    # gentle hem wave
    for v in ret['verts']:
        if v.co.z < -0.4:
            a = math.atan2(v.co.y, v.co.x)
            v.co.z += 0.012 * math.sin(a * 7)
    for f in {f for v in ret['verts'] for f in v.link_faces}:
        f.material_index = 0
    # apron: front panel from waist to near the hem + bib + waist tie
    slope = math.atan2(r * 1.03, 0.46)
    vs = bm_box(bm, (0, 0, 0), (r * 1.3, 0.018, 0.40), mat_index=1)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, -(r * 1.535 + 0.012), -0.19))
                        @ Matrix.Rotation(-slope, 4, 'X'), verts=vs)
    bm_box(bm, (0, -r * 0.96, T * 0.48), (r * 0.95, 0.02, T * 0.40), mat_index=1)
    bm_cyl(bm, (0, 0, T * 0.06), (0, 0, T * 0.12), r * 1.05, seg=28, mat_index=1)
    # collar
    bm_cyl(bm, (0, 0, T - 0.09), (0, 0, T - 0.05), r * 0.86, seg=24, mat_index=1)


def _belly_r(L, zz):
    return 1.0


def _shade(hexstr, k):
    h = hexstr.lstrip('#')
    c = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    return '#' + ''.join(f'{max(0, min(255, int(v * k))):02x}' for v in c)


def _sph(az, el):
    """Head-local outward normal: az + toward character's left (+X), face forward is -Y."""
    return Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))


def _sph_to_head(n, r):
    return n * r


def _frame(xa, n):
    """Rotation matrix with X along xa (projected tangent), Y along normal n."""
    yv = n.normalized()
    xv = (xa - yv * xa.dot(yv)).normalized()
    zv = xv.cross(yv).normalized()
    return Matrix((xv, yv, zv)).transposed()
