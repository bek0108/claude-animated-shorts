// The whole place as one three.js scene: North End waterfront, January 1919. Sky, harbour, the wharf yard, Commercial
// Street under the elevated railway, brick rows with snowy roofs, the molasses tank (16 riveted panels that peel open),
// the molasses itself (a height field from story.ts), the el bays that buckle, a train, and per-shot props.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, Kit, Ray, setSight, quad } from "./build";
import { ctex, cobbleHD, stoneHD, waterNear, waterFar, cloudHD, beam, rng } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cards";
import { stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, V3, smooth, clamp01, TC, TR, TH, EL_Z, EL_Y, EL_TOP, FRONT_S, HARBOUR_Z, tankState, molassesH, rOf, hitS,
  LADDER_Z, BENCH, TABLE, STALL, TB, segAt,
} from "./story";
import { painterX } from "./cast";

export const loadKit = () => Promise.resolve({} as Kit); // no external models: everything is built here

// ---------------- painted textures ----------------
const TEX_W = 2048, TEX_H = 512;
/** riveted tank skin wrapped once round the tank: u = angle, v = height (15 m). brown = after the paint job */
const tankTex = (brown: boolean) => ctex(brown ? "tankBrown" : "tankGrey", TEX_W, TEX_H, (g, r) => {
  const base = brown ? "#59301a" : "#8f949b", seam = brown ? "#3a1c0e" : "#5f646c", hi = brown ? "#7a4428" : "#b1b5bb";
  g.fillStyle = base; g.fillRect(0, 0, TEX_W, TEX_H);
  // plate courses (7 rings of plate), staggered vertical seams, per-plate tint
  const rows = 7, ph = TEX_H / rows;
  for (let i = 0; i < rows; i++) {
    const n = 24, pw = TEX_W / n, off = (i % 2) * pw * 0.5;
    for (let k = -1; k < n; k++) {
      const x = off + k * pw;
      g.fillStyle = `rgba(${brown ? "40,20,10" : "30,35,45"},${(r() * 0.12).toFixed(3)})`; g.fillRect(x, i * ph, pw, ph);
      g.fillStyle = seam; g.fillRect(x, i * ph, 3, ph);
      for (let y = i * ph + 8; y < (i + 1) * ph - 4; y += 10) { g.fillStyle = seam; g.beginPath(); g.arc(x + 9, y, 2.4, 0, 7); g.fill(); }
    }
    g.fillStyle = seam; g.fillRect(0, i * ph, TEX_W, 4);
    for (let x = 4; x < TEX_W; x += 11) { g.fillStyle = seam; g.beginPath(); g.arc(x, i * ph + 11, 2.6, 0, 7); g.fill(); g.fillStyle = hi; g.beginPath(); g.arc(x - 0.8, i * ph + 10, 1.0, 0, 7); g.fill(); }
  }
  // leaks: brown streaks running down from seams (they vanish brown-on-brown once painted)
  for (let i = 0; i < 70; i++) {
    const x = r() * TEX_W, y0 = Math.floor(r() * rows) * ph + 6, len = 40 + r() * 260, w = 3 + r() * 6;
    const gr = g.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, brown ? "rgba(70,32,14,0.65)" : "rgba(92,44,16,0.95)"); gr.addColorStop(1, brown ? "rgba(70,32,14,0)" : "rgba(92,44,16,0.35)");
    g.fillStyle = gr; g.fillRect(x, y0, w, len);
    g.beginPath(); g.ellipse(x + w / 2, y0 + len, w * 0.9, w * 1.3, 0, 0, 7); g.fillStyle = brown ? "rgba(70,32,14,0.5)" : "rgba(92,44,16,0.9)"; g.fill();
  }
});
const carTex = () => ctex("elCar", 1024, 256, (g) => {
  g.fillStyle = "#3f5f45"; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "#2c4432"; g.fillRect(0, 200, 1024, 56); g.fillRect(0, 0, 1024, 26);
  g.fillStyle = "#d8c27a"; g.fillRect(0, 178, 1024, 8);
  for (let x = 40; x < 1000; x += 76) {
    g.fillStyle = "#1e2a2a"; g.fillRect(x - 4, 56, 60, 92);
    g.fillStyle = "#9cc4d8"; g.fillRect(x, 60, 52, 84);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(x + 4, 64, 10, 76);
  }
});
const yardTex = () => stoneHD("yardHD", ["#b7ab98", "#ab9f8c", "#c1b5a2", "#a49884"], "#8a7f6e");

// ---------------- geometry helpers ----------------
/** curved tank panel from angle a0 to a1 (radians, 0 = toward +z), local to its base pivot on the rim */
const panelGeo = (a0: number, a1: number, r: number, h: number, pivot: THREE.Vector3) => {
  const n = 6, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n, s = Math.sin(a), c = Math.cos(a);
    for (const y of [0, h]) {
      pos.push(r * s - pivot.x, y, r * c - pivot.z); nor.push(s, 0, c); uv.push(a / (Math.PI * 2) + 0.5, y / TH);
    }
  }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  // inner face (dark) so open panels have a back
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
/** per-shot sun (camera-relative az/el): front-light the faces, keep the tank modelled */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 155, el: 38 }, 2: { az: 125, el: 40 }, 3: { az: 150, el: 40 }, 4: { az: 140, el: 42 }, 5: { az: 160, el: 40 }, 6: { az: 150, el: 40 }, 7: { az: 120, el: 38 },
  8: { az: 140, el: 40 }, 9: { az: 110, el: 40 }, 10: { az: 150, el: 62 }, 11: { az: 10, el: 6 }, 12: { az: 140, el: 40 }, 13: { az: 150, el: 66 },
};

/** every lens position of the film looking at its subject (buildings in the way are left out) */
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

// ---------------- the molasses height field ----------------
const MX0 = -74, MX1 = 74, MZ0 = HARBOUR_Z + 0.5, MZ1 = 46, MSTEP = 0.75;
const NX = Math.round((MX1 - MX0) / MSTEP) + 1, NZM = Math.round((MZ1 - MZ0) / MSTEP) + 1;

// ---------------- el bays ----------------
const BAY = 12, BAY0 = -156, NBAY = 26;
type Bay = { g: THREE.Group; xc: number; amt: number; sa: number };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private panels: { g: THREE.Group; mid: number; fall: number; slide: number }[] = [];
  private tank = new THREE.Group(); private roof: THREE.Mesh; private tankU = { uPaintX: { value: -99 }, map2: { value: null as THREE.Texture | null } };
  private mol: THREE.Mesh; private molGeo: THREE.BufferGeometry; private molS = NaN;
  private bays: Bay[] = [];
  private cars: THREE.Group[] = [];
  private ladder = new THREE.Group(); private bench = new THREE.Group(); private table = new THREE.Group(); private stall = new THREE.Group();
  private cart = new THREE.Group(); private newTank = new THREE.Group();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + light (as the bridge template) ----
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
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground ----
    const b = new Batch();
    const cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    const yard = lam("yardHD", () => ({ map: yardTex() }));
    const pave = lam("paveHD", () => ({ map: stoneHD("paveHD", ["#cfc6b6", "#c4bba9", "#d6cebf", "#bdb3a2"], "#9a907f") }));
    const wall = lam("quayHD", () => ({ map: stoneHD("quayHD", ["#9c9488", "#918a7e", "#a69e92", "#8a8378"], "#6e675d") }));
    const snow = lam("snow", () => ({ color: "#f3f6fa" }));
    const iron = twoTone(new THREE.MeshPhongMaterial({ color: "#46574a", specular: "#6f7a70", shininess: 30 }), 0.15);
    const ironD = twoTone(new THREE.MeshPhongMaterial({ color: "#36443a", specular: "#5a645c", shininess: 30 }), 0.15);
    const wood = lam("wood", () => ({ map: beam() }));
    b.add(quadUp(-600, 600, -6, 12, 300, 9), cobble);                       // Commercial Street
    b.add(quadUp(-600, 600, 12, 15.5, 300, 1.75, 0.012), pave);             // south pavement
    b.add(quadUp(-600, 600, 15.5, 300, 150, 71), cobble);                   // behind the rows (unseen)
    b.add(quadUp(-600, 600, HARBOUR_Z, -6, 150, 9), yard);                  // wharf yard
    b.add(boxGeo(V(-600, -1.6, HARBOUR_Z - 0.01), V(600, 0.0, HARBOUR_Z + 0.6), 2), wall); // quay edge
    b.add(boxGeo(V(-600, 0, -6.4), V(600, 0.16, -6.0), 2), pave);           // kerbs
    b.add(boxGeo(V(-600, 0, 12.0), V(600, 0.16, 12.4), 2), pave);
    // snow banks along the kerbs (January), left out where a shot needs the ground
    const r = rng(7), mound = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let x = -150; x < 150; x += 5 + r() * 6) for (const z of [-6.9, 12.9]) {
      if (Math.abs(x) < 26 && z < 0) continue;
      if (z > 0 && Math.abs(x - STALL[0]) < 4) continue;
      b.add(mound, snow, new THREE.Matrix4().compose(V(x, 0, z + (r() - 0.5) * 0.4), new THREE.Quaternion(), V(1.2 + r() * 1.6, 0.3 + r() * 0.35, 0.55 + r() * 0.3)));
    }
    // ---- elevated railway: static bays far from the tank, posable bays near it ----
    const bayBatch = (bb: Batch, x0: number) => {
      for (const z of EL_Z) {
        bb.add(boxGeo(V(x0 - 0.28, 0, z - 0.28), V(x0 + 0.28, EL_Y, z + 0.28)), iron);                          // column
        bb.add(boxGeo(V(x0 - 0.42, 0, z - 0.42), V(x0 + 0.42, 0.5, z + 0.42)), ironD);                         // foot
        bb.add(boxGeo(V(x0, EL_Y, z - 0.32), V(x0 + BAY, EL_TOP, z + 0.32)), iron);                             // girder
        for (let k = 0; k < 6; k++) bb.add(boxGeo(V(x0 + k * 2 + 0.2, EL_Y + 0.1, z + 0.33), V(x0 + k * 2 + 1.8, EL_TOP - 0.1, z + 0.36)), ironD); // lattice panels (relief)
      }
      bb.add(boxGeo(V(x0 - 0.3, EL_Y - 0.65, EL_Z[0] - 0.4), V(x0 + 0.3, EL_Y, EL_Z[1] + 0.4)), iron);        // cross beam
      for (let k = 0; k < 20; k++) bb.add(boxGeo(V(x0 + k * 0.6, EL_TOP, EL_Z[0] - 0.5), V(x0 + k * 0.6 + 0.24, EL_TOP + 0.16, EL_Z[1] + 0.5)), wood); // ties
      for (const z of [2.25, 3.75]) bb.add(boxGeo(V(x0, EL_TOP + 0.16, z - 0.06), V(x0 + BAY, EL_TOP + 0.3, z + 0.06)), ironD); // rails
    };
    for (let i = 0; i < NBAY; i++) {
      const x0 = BAY0 + i * BAY, xc = x0 + BAY / 2, amt = Math.max(0, 1 - Math.abs(xc) / 32);
      if (amt <= 0) { bayBatch(b, x0); continue; }
      const g = new THREE.Group(), bb = new Batch();
      bayBatch(bb, -BAY / 2);
      bb.build(g);
      g.position.set(xc, 0, 0);
      this.bays.push({ g, xc, amt, sa: hitS(rOf(xc, EL_Z[0])) });
      R.add(g);
    }
    b.build(R);

    // ---- town: brick rows with snowy roofs, warehouses either side of the tank yard, a firehouse ----
    setSight(sightLines());
    const tb = new Batch(), rt = rng(11);
    const pick = <T,>(a: T[]) => a[Math.floor(rt() * a.length) % a.length];
    for (const zf of [FRONT_S, FRONT_S + 17, FRONT_S + 34]) {
      let x = -160 + rt() * 4;
      while (x < 160) {
        const w = pick([7, 8, 9]), h = pick([9.8, 11.2, 12.6]) - (zf > FRONT_S ? 0 : 0);
        house(tb, x + w / 2, zf + 5, Math.PI, w, 10, h, Math.floor(rt() * 8));
        x += w + (rt() < 0.12 ? 3 : 0.2);
      }
    }
    for (const sx of [-1, 1]) {
      let x = 26;
      while (x < 170) {
        const w = pick([10, 12, 14]), h = pick([9.8, 11.2]);
        house(tb, sx * (x + w / 2), -8 - 7, 0, w, 14, h, sx < 0 ? 7 : x < 40 ? 2 : Math.floor(rt() * 8));
        x += w + 1.5 + rt() * 3;
      }
    }
    tb.build(R);
    setSight([]);

    // ---- harbour water ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", WATER_DECL).replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "harbour1";
    const wm = new THREE.Mesh(quadUp(-900, 900, -900, HARBOUR_Z, 1, 1, -1.2), waterM);
    wm.receiveShadow = true; R.add(wm);
    // a few moored boats out in the harbour (hull + cabin + mast)
    const hullM = lam("hull", () => ({ color: "#3b4a63" })), cabM = lam("cabin", () => ({ color: "#ece4d2" })), redM = lam("hullRed", () => ({ color: "#a8473a" }));
    const bt = new Batch();
    for (const [x, z, L, m] of [[-60, -70, 22, hullM], [35, -82, 28, redM], [95, -66, 18, hullM], [-120, -95, 30, redM]] as const) {
      bt.add(boxGeo(V(x - L / 2, -1.8, z - 2.6), V(x + L / 2, 1.2, z + 2.6)), m);
      bt.add(boxGeo(V(x - L / 6, 1.2, z - 1.6), V(x + L / 6, 3.4, z + 1.6)), cabM);
      bt.add(boxGeo(V(x + L / 4 - 0.15, 1.2, z - 0.15), V(x + L / 4 + 0.15, 11, z + 0.15)), wood);
    }
    bt.build(R);

    // ---- the tank: 16 riveted panels on base pivots + a low conical roof ----
    const grey = tankTex(false), brown = tankTex(true);
    for (const t of [grey, brown]) { t.anisotropy = 16; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; }
    const tankM = twoTone(new THREE.MeshPhongMaterial({ map: grey, specular: "#3a3a3a", shininess: 25, side: THREE.DoubleSide }), 0.6);
    const tone = tankM.onBeforeCompile;
    this.tankU.map2.value = brown;
    tankM.onBeforeCompile = (sh, r) => {
      tone(sh, r);
      Object.assign(sh.uniforms, this.tankU);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vWX;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWX = (modelMatrix * vec4(transformed, 1.0)).x;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D map2; uniform float uPaintX; varying float vWX;")
        .replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map2, vMapUv).rgb, step(vWX, uPaintX));\n  if (!gl_FrontFacing) diffuseColor.rgb *= 0.45;");
    };
    tankM.customProgramCacheKey = () => "tankPaint1";
    const NP = 16;
    for (let i = 0; i < NP; i++) {
      const a0 = (i / NP) * Math.PI * 2 - Math.PI, a1 = ((i + 1) / NP) * Math.PI * 2 - Math.PI, mid = (a0 + a1) / 2;
      const pivot = V(TR * Math.sin(mid), 0, TR * Math.cos(mid));
      const g = new THREE.Group(), m = new THREE.Mesh(panelGeo(a0, a1, TR, TH, pivot), tankM);
      m.castShadow = true; m.receiveShadow = true; g.add(m);
      g.position.set(TC[0] + pivot.x, 0, TC[2] + pivot.z);
      // street side (+z, |mid| small) falls flat and slides; the back stays up-ish
      const front = Math.cos(mid), h = Math.sin(i * 91.7) * 0.5 + 0.5;
      this.panels.push({ g, mid, fall: front > -0.2 ? 1.25 + 0.3 * h : 0.25 + 0.5 * h, slide: front > 0 ? 3 + 4 * h : 1 + h });
      this.tank.add(g);
    }
    const roofG = new THREE.ConeGeometry(TR + 0.35, 2.6, 48, 1, true);
    this.roof = new THREE.Mesh(roofG, twoTone(new THREE.MeshPhongMaterial({ color: "#6a6f78", specular: "#444", shininess: 20, side: THREE.DoubleSide }), 0.6));
    this.roof.castShadow = true; this.roof.position.set(TC[0], TH + 1.3, TC[2]);
    this.tank.add(this.roof);
    R.add(this.tank);

    // ---- molasses height field ----
    this.molGeo = new THREE.BufferGeometry();
    const P = new Float32Array(NX * NZM * 3), UV = new Float32Array(NX * NZM * 2);
    for (let j = 0; j < NZM; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i; P[k * 3] = MX0 + i * MSTEP; P[k * 3 + 2] = MZ0 + j * MSTEP; UV[k * 2] = i / 8; UV[k * 2 + 1] = j / 8;
    }
    const I: number[] = [];
    for (let j = 0; j < NZM - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, c = a + 1, d = a + NX, e = d + 1; I.push(a, d, c, c, d, e); }
    this.molGeo.setAttribute("position", new THREE.BufferAttribute(P, 3));
    this.molGeo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(NX * NZM * 3), 3));
    this.molGeo.setAttribute("uv", new THREE.BufferAttribute(UV, 2));
    this.molGeo.setIndex(I);
    const molM = twoTone(new THREE.MeshPhongMaterial({ color: "#411d09", specular: "#2c1c10", shininess: 120 }), 0.3);
    this.mol = new THREE.Mesh(this.molGeo, molM);
    this.mol.castShadow = false; this.mol.receiveShadow = true; this.mol.frustumCulled = false;
    R.add(this.mol);

    // ---- the el train: two cars over the street by the tank ----
    const carM = lam("elCar", () => ({ map: carTex() })), carEnd = lam("elCarEnd", () => ({ color: "#3f5f45" })), carRoof = lam("elRoof", () => ({ color: "#4a4a50" }));
    for (const xc of [-7, 6.5]) {
      const g = new THREE.Group(), cb = new Batch(), L = 12.4, zc = (EL_Z[0] + EL_Z[1]) / 2;
      cb.add(quad(V(-L / 2, 0, 1.4), V(L / 2, 0, 1.4), V(L / 2, 3.0, 1.4), V(-L / 2, 3.0, 1.4)), carM);
      cb.add(quad(V(L / 2, 0, -1.4), V(-L / 2, 0, -1.4), V(-L / 2, 3.0, -1.4), V(L / 2, 3.0, -1.4)), carM);
      cb.add(boxGeo(V(-L / 2, 0, -1.4), V(-L / 2 + 0.02, 3.0, 1.4)), carEnd);
      cb.add(boxGeo(V(L / 2 - 0.02, 0, -1.4), V(L / 2, 3.0, 1.4)), carEnd);
      cb.add(boxGeo(V(-L / 2 - 0.1, 3.0, -1.55), V(L / 2 + 0.1, 3.35, 1.55)), carRoof);
      cb.add(boxGeo(V(-L / 2 + 1, -0.55, -1.0), V(L / 2 - 1, 0, 1.0)), ironD);
      cb.build(g);
      g.position.set(xc, EL_TOP + 0.85, zc);
      this.cars.push(g); R.add(g);
    }

    // ---- per-shot props ----
    const pb = (grp: THREE.Group, fn: (bb: Batch) => void) => { const bb = new Batch(); fn(bb); bb.build(grp); R.add(grp); };
    pb(this.ladder, (bb) => { // leaning against the wall: base 1.2 m out, top at the wall, 4.6 m up
      const lean = Math.atan2(1.15, 4.6);
      const rail = (x: number) => { const g = new THREE.BoxGeometry(0.08, 4.75, 0.08); g.translate(x, 2.37, 0); g.rotateX(lean); return g; };
      bb.add(rail(-0.28), wood); bb.add(rail(0.28), wood);
      for (let k = 0; k < 13; k++) { const g = new THREE.BoxGeometry(0.56, 0.05, 0.05); g.translate(0, 0.3 + k * 0.34, 0); g.rotateX(lean); bb.add(g, wood); }
      const pot = new THREE.CylinderGeometry(0.16, 0.14, 0.26, 14); pot.translate(0.52, 0.13, 0.3); bb.add(pot, lam("paintPot", () => ({ color: "#6b3416" })));
    });
    pb(this.bench, (bb) => {
      bb.add(boxGeo(V(-2.4, 0.4, -0.25), V(2.4, 0.5, 0.25)), wood);
      for (const x of [-2.1, 2.1]) bb.add(boxGeo(V(x - 0.08, 0, -0.2), V(x + 0.08, 0.4, 0.2)), wood);
    });
    this.bench.position.set(BENCH[0], 0, BENCH[2] - 0.15);
    pb(this.table, (bb) => { // drafting table, top tilted toward the engineer
      bb.add(boxGeo(V(-0.7, 0.9, -0.5), V(0.7, 0.96, 0.5)), wood);
      for (const [x, z] of [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]]) bb.add(boxGeo(V(x - 0.04, 0, z - 0.04), V(x + 0.04, 0.9, z + 0.04)), wood);
    });
    this.table.position.set(TABLE[0], 0, TABLE[2]);
    pb(this.stall, (bb) => { // vendor's stall: counter, posts, striped awning
      bb.add(boxGeo(V(-1.4, 0, -0.35), V(1.4, 0.95, 0.35)), lam("stallWood", () => ({ color: "#a8724a" })));
      bb.add(boxGeo(V(-1.45, 0.95, -0.4), V(1.45, 0.99, 0.4)), lam("counterTop", () => ({ color: "#efe3c8" })));
      for (const x of [-1.35, 1.35]) bb.add(boxGeo(V(x - 0.05, 0, 0.55), V(x + 0.05, 2.45, 0.65)), wood);
      const aw = ctex("awning", 256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4efe2" : "#c8423a"; g.fillRect(i * 32, 0, 32, 64); } });
      bb.add(quad(V(1.6, 2.6, 0.7), V(-1.6, 2.6, 0.7), V(-1.6, 2.3, 0.05), V(1.6, 2.3, 0.05)), lam("awningM", () => ({ map: aw, side: THREE.DoubleSide })));
    });
    this.stall.position.set(STALL[0], 0, STALL[2]);
    pb(this.cart, (bb) => { // a delivery cart stuck in the molasses
      bb.add(boxGeo(V(-1.4, 0.7, -0.75), V(1.4, 1.35, 0.75)), lam("cartBody", () => ({ color: "#7a4f33" })));
      for (const [x, z] of [[-0.9, -0.82], [0.9, -0.82], [-0.9, 0.82], [0.9, 0.82]]) { const w = new THREE.CylinderGeometry(0.55, 0.55, 0.1, 20); w.rotateX(Math.PI / 2); w.translate(x, 0.55, z); bb.add(w, lam("wheel", () => ({ color: "#5a3b2a" }))); }
      bb.add(boxGeo(V(1.4, 0.85, -0.05), V(3.2, 0.95, 0.05)), wood);
    });
    this.cart.position.set(4.4, -0.1, -1.6); this.cart.rotation.y = 0.35;
    pb(this.newTank, (bb) => { // years later: a new tank going up, engineer-approved; base ring + scaffold
      const ring = new THREE.CylinderGeometry(TR, TR, 3.6, 64, 1, true); ring.translate(TC[0], 1.8, TC[2]);
      bb.add(ring, twoTone(new THREE.MeshPhongMaterial({ color: "#9aa0a8", specular: "#555", shininess: 25, side: THREE.DoubleSide }), 0.6));
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2, x = TC[0] + (TR + 1.1) * Math.sin(a), z = TC[2] + (TR + 1.1) * Math.cos(a);
        bb.add(boxGeo(V(x - 0.06, 0, z - 0.06), V(x + 0.06, 9, z + 0.06)), wood);
        for (const y of [3, 6, 9]) {
          const a2 = ((i + 1) / 24) * Math.PI * 2, x2 = TC[0] + (TR + 1.1) * Math.sin(a2), z2 = TC[2] + (TR + 1.1) * Math.cos(a2);
          const len = Math.hypot(x2 - x, z2 - z), g = new THREE.BoxGeometry(len, 0.08, 0.3);
          g.rotateY(-Math.atan2(z2 - z, x2 - x)); g.translate((x + x2) / 2, y, (z + z2) / 2); bb.add(g, wood);
        }
      }
    });
  }

  /** camera-relative sun, frozen per shot */
  private shotSun(id: number, s: ShotDef, L: LightPreset, f0: number) {
    // shot 13: one sun for the stall and the crane-out (a per-set-up sun flipped the light on the cut)
    const [sa, sb] = id === 13 ? [s.a, segAt(id, s.a)[1]] : segAt(id, f0), ck = id * 100000 + sa;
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
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const sunDir = this.shotSun(id, s, L, f);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 40);
    if (id === 2 || id === 7 || id === 9) Rr = Math.max(Rr, 55);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar + 120;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;

    // ---- tank, molasses, el, train ----
    const ts = tankState(id, t);
    this.poseTank(ts, t);
    this.poseMolasses(ts.mode === "burst" ? ts.s : -1, t);
    this.poseEl(ts.mode === "burst" ? ts.s : -1);
    // ---- props ----
    this.ladder.visible = id === 4 && ts.paintX < 90;
    if (this.ladder.visible) this.ladder.position.set(painterX(t) + 0.05, 0, LADDER_Z);
    this.bench.visible = id === 6;
    this.table.visible = id === 12;
    this.stall.visible = id === 13;
    this.cart.visible = id === 10 || id === 11;
    this.newTank.visible = id >= 12;
    for (const g of this.cars) g.visible = id < 12;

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
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    return focus;
  }

  private poseTank(ts: ReturnType<typeof tankState>, t: number) {
    this.tank.visible = ts.mode !== "gone";
    if (!this.tank.visible) return;
    this.tankU.uPaintX.value = ts.paintX;
    const q = new THREE.Quaternion();
    const s = ts.s;
    this.panels.forEach((p, i) => {
      const tan = V(Math.cos(p.mid), 0, -Math.sin(p.mid)), rad = V(Math.sin(p.mid), 0, Math.cos(p.mid));
      let ang = 0, slide = 0, out = 0;
      if (ts.mode === "burst") {
        const u = clamp01(s / (0.42 + 0.25 * ((i * 37) % 5) / 5));
        ang = p.fall * (1 - (1 - u) ** 2); slide = p.slide * smooth(s / 1.6) + 1.2 * smooth(s / 0.3);
      } else {
        out = TR * 0.035 * ts.swell;
        ang = ts.shake * 0.004 * Math.sin(t * 47 + i * 2.1);
      }
      q.setFromAxisAngle(tan, ang);
      p.g.quaternion.copy(q);
      p.g.position.set(TC[0] + rad.x * (TR + out + slide), 0, TC[2] + rad.z * (TR + out + slide));
      p.g.scale.set(1, 1 + (ts.mode === "intact" ? 0.01 * ts.swell : 0), 1);
    });
    if (ts.mode === "burst") {
      const fall = Math.min(TH - 0.4, 0.5 * 9.8 * Math.max(0, s - 0.15) ** 2);
      this.roof.position.set(TC[0] + 1.5 * smooth(s), TH + 1.3 - fall, TC[2] - 1.0 * smooth(s));
      this.roof.rotation.set(-0.35 * smooth(s / 1.5), 0, 0.2 * smooth(s / 1.5));
    } else {
      this.roof.position.set(TC[0], TH + 1.3 + 0.1 * ts.swell, TC[2]);
      this.roof.rotation.set(0, 0, ts.shake * 0.002 * Math.sin(t * 39));
    }
  }

  private poseMolasses(s: number, t: number) {
    this.mol.visible = s > 0;
    if (!this.mol.visible) return;
    const key = Math.round(s * 1000) + Math.round(t * 30) * 1e6;
    if (key === this.molS) return;
    this.molS = key;
    const P = this.molGeo.attributes.position.array as Float32Array, N = this.molGeo.attributes.normal.array as Float32Array;
    const H = new Float32Array(NX * NZM);
    const calm = clamp01((s - 6) / 8); // the surface freezes as it thickens
    for (let j = 0; j < NZM; j++) for (let i = 0; i < NX; i++) {
      const x = MX0 + i * MSTEP, z = MZ0 + j * MSTEP, r = rOf(x, z);
      let h = molassesH(r, s);
      if (h > 0.25) h += (0.05 * Math.sin(0.45 * x + 0.6 * z - t * 2.2) + 0.03 * Math.sin(0.8 * z - 0.3 * x + t * 1.7)) * (1 - 0.85 * calm) * Math.min(1, h);
      H[j * NX + i] = h;
    }
    for (let j = 0; j < NZM; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, h = H[k];
      P[k * 3 + 1] = h > 0.03 ? h + 0.015 : -0.4;
      const hl = H[j * NX + Math.max(0, i - 1)], hr = H[j * NX + Math.min(NX - 1, i + 1)], hd = H[Math.max(0, j - 1) * NX + i], hu = H[Math.min(NZM - 1, j + 1) * NX + i];
      const nx = (hl - hr) / (2 * MSTEP), nz = (hd - hu) / (2 * MSTEP), l = Math.hypot(nx, 1, nz);
      N[k * 3] = nx / l; N[k * 3 + 1] = 1 / l; N[k * 3 + 2] = nz / l;
    }
    this.molGeo.attributes.position.needsUpdate = true; this.molGeo.attributes.normal.needsUpdate = true;
  }

  private poseEl(s: number) {
    let carSag = 0;
    for (const b of this.bays) {
      const u = s < 0 ? 0 : smooth((s - b.sa) / 0.45) * b.amt;
      b.g.position.set(b.xc, -1.1 * u, 1.7 * u);
      b.g.rotation.set(0.12 * u, 0, 0.05 * u * Math.sign(b.xc));
      if (Math.abs(b.xc) < 14) carSag = Math.max(carSag, u);
    }
    this.cars.forEach((g, i) => {
      const zc = (EL_Z[0] + EL_Z[1]) / 2;
      g.position.set(i ? 6.5 : -7, EL_TOP + 0.85 - 1.0 * carSag, zc + 1.9 * carSag);
      g.rotation.set(0.32 * carSag, 0, (i ? -0.05 : 0.05) * carSag);
    });
  }
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.25 * wTime, 0.1 * wTime);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
export { TB };
