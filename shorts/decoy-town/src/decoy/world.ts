// The whole place as one three.js scene: wartime England at night. Sky (stars, moon), farmland, the real city under the
// blackout (windows that go dark, searchlights), Colonel Turner's decoy field (fire baskets, light poles, plywood
// facades, oil tanks + the water-drip boiler fire, the control bunker), German bombers, and the film-studio lot (day).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, Kit, Ray, setSight, quad } from "./build";
import { ctex, cobbleHD, stoneHD, grassHD, cloudHD, beam, rng, facadeHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import type { LightName } from "./lights";
import { TONE, CHAR, untone, twoTone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, CITY_Z, STUDIO_X, BUNKER, DOOR, TANKS, BOILER, FIRES, POLES, FACADES,
  LONE_WINDOW, cityWindow, loneWindow, poleOn, bomberPos, FACADE_FALL_T, FLAT_STUDIO, FLAT_UP0, FLAT_UP1, PLANE_STUDIO, segAt, hh,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- textures ----------------
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 54, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,0.6)"); gr.addColorStop(0.3, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const camoTex = () => ctex("camo", 512, 256, (g, r) => {
  g.fillStyle = "#6b6a3e"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? "#4f4a2e" : "#7d7550"; g.beginPath(); g.ellipse(r() * 512, r() * 256, 30 + r() * 60, 20 + r() * 40, r() * 3, 0, 7); g.fill(); }
});
const bunkerTex = () => stoneHD("bunkerHD", ["#a9a69c", "#9f9c92", "#b1aea4", "#98958b"], "#7d7a71");
const plyTex = () => ctex("plyBack", 512, 512, (g, r) => {
  g.fillStyle = "#c9a46a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(120,80,40,${(0.1 + r() * 0.15).toFixed(2)})`; g.lineWidth = 2 + r() * 3; g.beginPath(); const y = r() * 512; g.moveTo(0, y); g.bezierCurveTo(170, y + 10 * r(), 340, y - 10 * r(), 512, y); g.stroke(); }
  g.fillStyle = "rgba(80,50,30,0.6)"; for (const x of [0, 254]) g.fillRect(x, 0, 4, 512);
});

/** per-shot moon / fire key (camera-relative az/el) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 15, el: 10 }, 2: { az: 120, el: 18 }, 3: { az: 140, el: 42 }, 4: { az: 150, el: 32 }, 5: { az: 100, el: 30 },
  6: { az: 25, el: 12 }, 7: { az: 20, el: 14 }, 8: { az: 10, el: 10 }, 9: { az: 160, el: 14 }, 10: { az: 120, el: 50 },
  11: { az: 30, el: 8 }, 12: { az: 8, el: 10 },
};

const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 2) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
const glow = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true });

/** a twin-engine bomber (fuselage along +x), about 17 m long, 22 m span */
const bomberGroup = (mat: THREE.Material, glass: THREE.Material, prop: THREE.Material) => {
  const b = new Batch(), g = new THREE.Group();
  const fus = new THREE.CylinderGeometry(0.9, 0.55, 15, 14); fus.rotateZ(Math.PI / 2); b.add(fus, mat);
  const nose = new THREE.SphereGeometry(0.95, 14, 10); nose.scale(1.4, 1, 1); nose.translate(7.6, 0, 0); b.add(nose, glass);
  b.add(boxGeo(V(1.2, -0.25, -11), V(4.2, 0.05, 11)), mat);                   // wings
  b.add(boxGeo(V(-7.6, -0.1, -3.4), V(-6.0, 0.1, 3.4)), mat);                 // tailplane
  b.add(boxGeo(V(-7.6, 0, -0.12), V(-6.0, 2.6, 0.12)), mat);                  // fin
  for (const z of [-4.2, 4.2]) {
    const eng = new THREE.CylinderGeometry(0.55, 0.45, 3.4, 12); eng.rotateZ(Math.PI / 2); eng.translate(3.6, -0.2, z); b.add(eng, mat);
    const disc = new THREE.CylinderGeometry(1.5, 1.5, 0.04, 20); disc.rotateZ(Math.PI / 2); disc.translate(5.35, -0.2, z); b.add(disc, prop);
  }
  b.build(g);
  return g;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private moon: THREE.Sprite; private moonHalo: THREE.Sprite; private stars: THREE.Points;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<LightName, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private winMesh: THREE.InstancedMesh; private winCount = 0; private lone: THREE.Mesh;
  private beams: THREE.Mesh[] = [];
  private poleWin: THREE.InstancedMesh; private poleTop: THREE.InstancedMesh; private signals: THREE.Mesh[] = [];
  private facades: THREE.Group[] = [];
  private bombers: THREE.Group[] = [];
  private props: THREE.Mesh[] = [];
  private flat = new THREE.Group();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky, moon, stars ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    const sp: number[] = [], r0 = rng(3);
    for (let i = 0; i < 1400; i++) {
      const a = r0() * Math.PI * 2, el = Math.asin(0.08 + 0.92 * r0()), d = 1300;
      sp.push(Math.cos(a) * Math.cos(el) * d, Math.sin(el) * d, Math.sin(a) * Math.cos(el) * d);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(1.6, 1.6, 1.8), size: 2.2, sizeAttenuation: false, fog: false, depthWrite: false }));
    this.stars.layers.set(NOINK); this.stars.frustumCulled = false; this.stars.renderOrder = -0.8;
    R.add(this.stars);
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(2.2, 2.2, 2.0), fog: false, depthWrite: false }));
    this.moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.5, 0.6, 0.9), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    for (const m of [this.moon, this.moonHalo]) { m.frustumCulled = false; m.layers.set(NOINK); m.renderOrder = -0.6; R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const names: LightName[] = ["day", "golden", "night", "fire"];
    this.cloudMaps = Object.fromEntries(names.map((n) => [n, [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[n].cloud))])) as unknown as Record<LightName, THREE.Texture[]>;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, d = 820 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 170 + (i % 4) * 40;
      m.position.set(Math.cos(a) * d, 130 + (i % 4) * 45, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: farmland around the field, cobbles in the city, the studio yard ----
    const b = new Batch();
    const grass = lam("grassHD", () => ({ map: grassHD() }));
    const cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    const pave = lam("paveHD", () => ({ map: stoneHD("paveHD", ["#cfc6b6", "#c4bba9", "#d6cebf", "#bdb3a2"], "#9a907f") }));
    const wood = lam("wood", () => ({ map: beam() }));
    const iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3d3f46", specular: "#6a6a6a", shininess: 30 }), 0.15);
    const soil = lam("soil", () => ({ color: "#6b5440" }));
    b.add(quadUp(-1200, 1200, -1200, 1200, 600, 600), grass);
    b.add(quadUp(-150, 150, CITY_Z - 110, CITY_Z + 36, 75, 37, 0.01), cobble);
    b.add(quadUp(STUDIO_X - 40, STUDIO_X + 40, -40, 40, 20, 20, 0.01), pave);
    b.add(quadUp(-3, 3, CITY_Z + 36, -60, 2, 120, 0.008), soil); // farm track from the city towards the field
    // ---- the real city: rows of houses facing the decoy side (+z), a church ----
    setSight(sightLines());
    const tb = new Batch(), rt = rng(17), winPos: THREE.Matrix4[] = [];
    const pick = <T,>(a: T[]) => a[Math.floor(rt() * a.length) % a.length];
    const addWins = (cx: number, front: number, w: number, h: number) => {
      const floors = Math.max(1, Math.floor(h / 2.8)), n = Math.max(1, Math.floor(w / 2.2));
      for (let fl = 0; fl < floors; fl++) for (let i = 0; i < n; i++) {
        if (fl === 0 && i === Math.floor(n / 2)) continue;
        if (rt() < 0.12) continue;
        winPos.push(new THREE.Matrix4().makeTranslation(cx - w / 2 + ((i + 0.5) * w) / n, fl * 2.8 + 1.6, front + 0.07));
      }
    };
    for (const zf of [CITY_Z + 30, CITY_Z + 6, CITY_Z - 18, CITY_Z - 42, CITY_Z - 66, CITY_Z - 90]) {
      let x = -140 + rt() * 4;
      while (x < 140) {
        const w = pick([7, 8, 9]), h = pick([7, 8.4, 9.8, 11.2]);
        const cx = x + w / 2;
        if (zf === CITY_Z + 30 && Math.abs(cx) < 4.5) { x = 4.0; continue; } // the lone-window house goes here (below)
        house(tb, cx, zf - 5, 0, w, 10, h, Math.floor(rt() * 8));
        addWins(cx, zf, w, h);
        x += w + (rt() < 0.15 ? 4 : 0.2);
      }
    }
    house(tb, 0, CITY_Z + 25, 0, 8, 10, 9.8, 1);
    const st = lam("church", () => ({ map: stoneHD("tstoneHD") })), sl = lam("slate", () => ({ color: "#5a6070" }));
    tb.add(boxGeo(V(30, 0, CITY_Z - 30), V(36, 22, CITY_Z - 24), 4), st);
    const spire = new THREE.ConeGeometry(4.4, 16, 4); spire.rotateY(Math.PI / 4); tb.add(spire, sl, new THREE.Matrix4().makeTranslation(33, 30, CITY_Z - 27));
    // ---- the decoy field ----
    const basket = new THREE.CylinderGeometry(0.75, 0.55, 0.8, 10, 1, true);
    for (const [x, , z] of FIRES) {
      tb.add(basket, iron, new THREE.Matrix4().makeTranslation(x, 0.55, z));
      for (const s of [-1, 1]) tb.add(boxGeo(V(x + s * 0.6 - 0.05, 0, z - 0.05), V(x + s * 0.6 + 0.05, 0.6, z + 0.05)), iron);
    }
    const tank = new THREE.CylinderGeometry(1.6, 1.6, 3.2, 20);
    for (const dx of [-3.6, 0, 3.6]) tb.add(tank, lam("tankGreen", () => ({ color: "#4f5a44" })), new THREE.Matrix4().makeTranslation(TANKS[0] + dx, 1.9, TANKS[2]));
    for (const dx of [-3.6, 0, 3.6]) for (const s of [-1, 1]) tb.add(boxGeo(V(TANKS[0] + dx + s * 1.1 - 0.1, 0, TANKS[2] - 0.1), V(TANKS[0] + dx + s * 1.1 + 0.1, 0.4, TANKS[2] + 0.1)), iron);
    // boiler: an oil basin with a water pipe gantry over it
    tb.add(new THREE.CylinderGeometry(2.0, 2.2, 0.6, 18, 1, true), iron, new THREE.Matrix4().makeTranslation(BOILER[0], 0.3, BOILER[2]));
    const pipe = (a: THREE.Vector3, c: THREE.Vector3) => {
      const g = new THREE.CylinderGeometry(0.09, 0.09, a.distanceTo(c), 8);
      return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.clone().sub(a).normalize()), V(1, 1, 1)));
    };
    tb.add(pipe(V(TANKS[0], 3.4, TANKS[2]), V(TANKS[0], 4.2, TANKS[2])), iron);
    tb.add(pipe(V(TANKS[0], 4.2, TANKS[2]), V(BOILER[0], 4.2, BOILER[2])), iron);
    tb.add(pipe(V(BOILER[0], 4.2, BOILER[2]), V(BOILER[0], 3.2, BOILER[2])), iron);
    for (const s of [-1, 1]) tb.add(boxGeo(V(BOILER[0] + s * 2.4 - 0.08, 0, BOILER[2] - 0.08), V(BOILER[0] + s * 2.4 + 0.08, 4.3, BOILER[2] + 0.08)), wood);
    tb.add(boxGeo(V(BOILER[0] - 2.5, 4.25, BOILER[2] - 0.1), V(BOILER[0] + 2.5, 4.4, BOILER[2] + 0.1)), wood);
    // light poles
    for (const { p } of POLES) tb.add(boxGeo(V(p[0] - 0.08, 0, p[2] - 0.08), V(p[0] + 0.08, 3.2, p[2] + 0.08)), wood);
    // bunker: concrete box, earth mound, sandbags by the west door
    const conc = lam("bunker", () => ({ map: bunkerTex() }));
    tb.add(boxGeo(V(BUNKER[0] - 3.5, 0, BUNKER[2] - 2.5), V(BUNKER[0] + 3.5, 2.6, BUNKER[2] + 2.5), 2), conc);
    const mound = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    tb.add(mound, lam("turf", () => ({ color: "#5d7a40" })), new THREE.Matrix4().compose(V(BUNKER[0] + 1.2, 0, BUNKER[2]), new THREE.Quaternion(), V(4.6, 3.1, 4.4)));
    tb.add(quad(V(DOOR[0] - 0.02, 0, DOOR[2] + 0.8), V(DOOR[0] - 0.02, 0, DOOR[2] - 0.8), V(DOOR[0] - 0.02, 2.0, DOOR[2] - 0.8), V(DOOR[0] - 0.02, 2.0, DOOR[2] + 0.8)), lam("doorDark", () => ({ color: "#1c1a20" })));
    const bag = new THREE.SphereGeometry(1, 10, 6); bag.scale(0.42, 0.18, 0.26);
    for (let i = 0; i < 18; i++) {
      const side = i < 9 ? -1 : 1, k = i % 9, row = Math.floor(k / 3), col = k % 3;
      tb.add(bag, lam("sandbag", () => ({ color: "#b59b6c" })), new THREE.Matrix4().makeTranslation(DOOR[0] - 0.7 - col * 0.02, 0.18 + row * 0.33, DOOR[2] + side * (1.3 + col * 0.8)));
    }
    tb.add(boxGeo(V(BUNKER[0] + 1, 2.6, BUNKER[2] - 0.08), V(BUNKER[0] + 1.16, 3.6, BUNKER[2] + 0.08)), iron); // periscope
    // the studio lot (day): sound stage + workshop
    const stageM = lam("stageWall", () => ({ map: facadeHD("stageWall", 36, 14, { wall: "#d8cdb6", shutter: "#3f5f6a" }) }));
    tb.add(boxGeo(V(STUDIO_X - 22, 0, -34), V(STUDIO_X + 14, 14, -12), 6), stageM);
    tb.add(quad(V(STUDIO_X - 9, 0, -11.97), V(STUDIO_X + 1, 0, -11.97), V(STUDIO_X + 1, 9, -11.97), V(STUDIO_X - 9, 9, -11.97)), lam("stageDoor", () => ({ color: "#2a2630" })));
    house(tb, STUDIO_X + 26, -20, 0, 12, 10, 7, 4);
    for (const [x, z] of [[STUDIO_X + 3, 3], [STUDIO_X + 5.5, 4]]) {
      for (const s of [-1, 1]) tb.add(boxGeo(V(x + s * 0.5 - 0.05, 0, z - 0.25), V(x + s * 0.5 + 0.05, 0.8, z + 0.25)), wood);
      tb.add(boxGeo(V(x - 0.7, 0.8, z - 0.3), V(x + 0.7, 0.9, z + 0.3)), wood);
    }
    tb.build(R);
    setSight([]);
    b.build(R);

    // ---- city windows (instanced, emissive) + the lone window + searchlights ----
    this.winCount = winPos.length;
    this.winMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 1.25), glow(3.2, 2.3, 1.0), winPos.length);
    winPos.forEach((m, i) => this.winMesh.setMatrixAt(i, m));
    this.winMesh.frustumCulled = false; this.winMesh.layers.set(NOINK); R.add(this.winMesh);
    this.lone = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), glow(4.5, 3.2, 1.3));
    this.lone.position.set(...LONE_WINDOW); this.lone.layers.set(NOINK); R.add(this.lone);
    const beamG = new THREE.CylinderGeometry(4, 0.6, 600, 16, 1, true); beamG.translate(0, 300, 0);
    for (const [x, z] of [[-70, CITY_Z + 10], [60, CITY_Z - 20], [-10, CITY_Z - 80], [110, CITY_Z + 20]]) {
      const m = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.38, 0.5), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.position.set(x, 0, z); m.layers.set(NOINK); m.frustumCulled = false; this.beams.push(m); R.add(m);
    }
    // ---- decoy lights: lit "window" boards (vertical + a face to the sky), signals ----
    const nW = POLES.filter((p) => p.kind === "window").length;
    this.poleWin = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.3, 0.85), glow(3.4, 2.4, 1.0), nW);
    this.poleTop = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), glow(3.0, 2.1, 0.9), nW);
    let wi = 0;
    for (const { p, kind } of POLES) {
      if (kind === "window") {
        this.poleWin.setMatrixAt(wi, new THREE.Matrix4().makeTranslation(p[0], 2.7, p[2] + 0.12));
        this.poleTop.setMatrixAt(wi, new THREE.Matrix4().makeTranslation(p[0], 3.25, p[2])); wi++;
      } else if (kind === "signal") {
        for (const [dy, col] of [[0, [5, 0.4, 0.3]], [-0.4, [0.3, 4, 1]]] as const) {
          const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), glow(col[0], col[1], col[2]));
          m.position.set(p[0], 3.0 + dy, p[2] + 0.12); m.layers.set(NOINK); this.signals.push(m); R.add(m);
        }
      }
    }
    for (const im of [this.poleWin, this.poleTop]) { im.frustumCulled = false; im.layers.set(NOINK); R.add(im); }
    // tram wire between the tram poles
    const tram = POLES.filter((p) => p.kind === "tram").map((p) => p.p);
    const wb = new Batch();
    for (let i = 0; i + 1 < tram.length; i++) wb.add(pipe(V(tram[i][0], 3.1, tram[i][2]), V(tram[i + 1][0], 3.1, tram[i + 1][2])).scale(1, 1, 1), iron);
    wb.build(R);
    // ---- plywood facades: painted house fronts on +z, bare boards and struts behind ----
    FACADES.forEach(([x, , z], i) => {
      const g = new THREE.Group(), fb = new Batch(), w = 8, h = 7 + (i % 2) * 1.4;
      const front = lam(`ff${i}`, () => ({ map: facadeHD(`ff${i}`, w, h, { wall: ["#c47a5c", "#d8a95f", "#b5583e"][i % 3], shutter: "#2f5f6a", door: true, brick: i % 2 === 0 }) }));
      fb.add(quad(V(-w / 2, 0, 0.02), V(w / 2, 0, 0.02), V(w / 2, h, 0.02), V(-w / 2, h, 0.02)), front);
      fb.add(quad(V(w / 2, 0, -0.02), V(-w / 2, 0, -0.02), V(-w / 2, h, -0.02), V(w / 2, h, -0.02), 2, 2), lam("plyBack", () => ({ map: plyTex() })));
      for (const sx of [-w / 2 + 0.6, 0, w / 2 - 0.6]) {
        const strut = new THREE.BoxGeometry(0.14, h * 1.05, 0.14); strut.rotateX(-0.55); strut.translate(sx, h * 0.45, -h * 0.27); fb.add(strut, wood);
      }
      fb.build(g);
      g.position.set(x, 0, z); this.facades.push(g); R.add(g);
    });
    // ---- bombers ----
    const bm = twoTone(new THREE.MeshPhongMaterial({ color: "#4a5048", specular: "#555", shininess: 25 }), 0.2);
    const gl = twoTone(new THREE.MeshPhongMaterial({ color: "#7a96a8", specular: "#ddd", shininess: 80 }), 0.2);
    const pr = new THREE.MeshBasicMaterial({ color: "#222", transparent: true, opacity: 0.35, depthWrite: false });
    for (let k = 0; k < 3; k++) { const g = bomberGroup(bm, gl, pr); g.visible = false; this.bombers.push(g); R.add(g); }
    // ---- studio props: the plywood fighter being painted, the fake factory front being raised ----
    const pb = new Batch(), pg = new THREE.Group(), camo = lam("camo", () => ({ map: camoTex() }));
    const fus = new THREE.CylinderGeometry(0.55, 0.3, 8.5, 4); fus.rotateZ(Math.PI / 2); fus.rotateX(Math.PI / 4); pb.add(fus, camo);
    pb.add(boxGeo(V(-0.4, -0.2, -5.4), V(1.6, -0.08, 5.4)), camo);
    pb.add(boxGeo(V(-4.4, -0.05, -1.7), V(-3.4, 0.05, 1.7)), camo);
    pb.add(boxGeo(V(-4.4, 0, -0.06), V(-3.4, 1.4, 0.06)), camo);
    const spin = new THREE.CylinderGeometry(0.25, 0.4, 0.6, 8); spin.rotateZ(-Math.PI / 2); spin.translate(4.5, 0, 0); pb.add(spin, lam("prop", () => ({ color: "#2a2a2a" })));
    for (const s of [-1, 1]) pb.add(boxGeo(V(0.4 - 0.06, -1.3, s * 1.4 - 0.06), V(0.4 + 0.06, -0.2, s * 1.4 + 0.06)), wood);
    pb.build(pg);
    pg.position.set(PLANE_STUDIO[0], 1.35, PLANE_STUDIO[2]); pg.rotation.y = 0.5; R.add(pg);
    this.props.push(...(pg.children as THREE.Mesh[]));
    const fb = new Batch();
    fb.add(quad(V(-7, 0, 0.02), V(7, 0, 0.02), V(7, 9, 0.02), V(-7, 9, 0.02)), lam("factoryFlat", () => ({ map: facadeHD("factoryFlat", 14, 9, { wall: "#a4523d", shutter: "#3b3f52", brick: true }) })));
    fb.add(quad(V(7, 0, -0.02), V(-7, 0, -0.02), V(-7, 9, -0.02), V(7, 9, -0.02), 3, 2), lam("plyBack", () => ({ map: plyTex() })));
    for (const x of [-4.5, 3.5]) fb.add(quad(V(x - 0.8, 9, 0.02), V(x + 0.8, 9, 0.02), V(x + 0.6, 13, 0.02), V(x - 0.6, 13, 0.02)), lam("chimFlat", () => ({ color: "#8a4a3a" })));
    fb.build(this.flat);
    this.flat.position.set(...FLAT_STUDIO); R.add(this.flat);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset, f0: number) {
    const [sa, sb] = segAt(id, f0), ck = id * 100000 + sa;
    let v = this.sunCache.get(ck);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = sa; f < sb; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(ck, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 110);
    if (s.light === "fire" || s.light === "golden") Rr = Math.max(Rr, 45);
    if (dist > 200) Rr = 140;
    this.sun.position.copy(focus).addScaledVector(sunDir, 260); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 600; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.stars.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = Math.max(L.fogNear, dist * 0.6); this.fog.far = Math.max(L.fogFar, dist * 1.8);
    scene.fog = this.fog; scene.background = null;
    const dark = s.light === "night" || s.light === "fire";
    this.stars.visible = dark;
    (this.stars.material as THREE.PointsMaterial).opacity = 1;
    this.moon.visible = this.moonHalo.visible = s.light === "night";
    if (this.moon.visible) {
      const md = V(-0.45, 0.42, -0.79).normalize();
      this.moon.position.copy(cam.position).addScaledVector(md, 1200); this.moon.scale.setScalar(52);
      this.moonHalo.position.copy(this.moon.position); this.moonHalo.scale.setScalar(380);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    // ---- the city: windows going dark, searchlights sweeping ----
    const hide = new THREE.Matrix4().makeScale(0, 0, 0), m = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), one = V(1, 1, 1);
    for (let i = 0; i < this.winCount; i++) {
      if (cityWindow(id, t, i)) { this.winMesh.getMatrixAt(i, m); m.decompose(pos, q, one.set(1, 1, 1)); this.winMesh.setMatrixAt(i, m.compose(pos, q, V(1, 1, 1))); }
      else { this.winMesh.getMatrixAt(i, m); m.decompose(pos, q, one); this.winMesh.setMatrixAt(i, m.compose(pos, q, V(0.0001, 0.0001, 0.0001))); }
    }
    void hide;
    this.winMesh.instanceMatrix.needsUpdate = true;
    this.lone.visible = loneWindow(id, t) > 0;
    this.beams.forEach((bm, i) => {
      bm.visible = id === 2 || id === 1 || id === 7 || id === 12;
      bm.rotation.set(0.35 * Math.sin(t * 0.5 + i * 1.7), 0, 0.4 * Math.cos(t * 0.37 + i * 2.3));
    });
    // ---- decoy lights ----
    let wi = 0;
    POLES.forEach((p, i) => {
      if (p.kind !== "window") return;
      const on = poleOn(id, t, i) > 0;
      for (const im of [this.poleWin, this.poleTop]) {
        im.getMatrixAt(wi, m); m.decompose(pos, q, one);
        im.setMatrixAt(wi, m.compose(pos, q, on ? V(1, 1, 1) : V(0.0001, 0.0001, 0.0001)));
      }
      wi++;
    });
    this.poleWin.instanceMatrix.needsUpdate = true; this.poleTop.instanceMatrix.needsUpdate = true;
    const sigOn = poleOn(id, t, POLES.length - 7) > 0;
    this.signals.forEach((sg, i) => { sg.visible = sigOn && (i % 2 === 0 ? Math.sin(t * 0.7 + i) > -0.3 : Math.sin(t * 0.7 + i) <= -0.3); });
    // ---- plywood facades: one is blown over on "town" in shot 8 ----
    this.facades.forEach((g, i) => {
      const fall = id === 8 && i === 2 ? smooth((t - FACADE_FALL_T) / 0.55) : id === 11 && i === 2 ? 1 : 0;
      g.rotation.x = 1.52 * fall * fall; // blown flat on its face: nothing behind it
    });
    // ---- bombers ----
    this.bombers.forEach((g, k) => {
      const p = bomberPos(id, t, k);
      g.visible = !!p;
      if (p) { g.position.set(...p); g.rotation.set(0.02 * Math.sin(t * 1.3 + k), 0, 0.03 * Math.sin(t * 0.9 + k)); }
    });
    // ---- studio: the factory front being hauled upright ----
    const up = id === 3 ? smooth((t - FLAT_UP0) / (FLAT_UP1 - FLAT_UP0)) : 1;
    this.flat.rotation.x = -(Math.PI / 2 - 0.02) * (1 - up);

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      e2.glow(p.glow ?? null, !!p.additive);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    return focus;
  }
}
export { clamp01, hh };
