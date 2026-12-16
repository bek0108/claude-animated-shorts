// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightName = "day" | "golden" | "night" | "fire" | "winter" | "inside" | "storm" | "summer";
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  summer: {
    // July at forty degrees: a high hard white-yellow sun, hot lit side, warm short shade, pale bleached haze
    az: 60, el: 62,
    lit: [1.72, 1.52, 1.18], shade: [0.36, 0.3, 0.3], lift: [0.08, 0.06, 0.05], lambert: 0.32, sideK: 0.84, term: 0.16,
    charTint: [1.04, 0.95, 0.86], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.98, 0.9, 0.86],
    blob: [0.66, 0.58, 0.52], actorShadow: false,
    top: "#5a92d8", hor: "#e8e2cc", skyCurve: [0.0, 0.5, 0.6], fog: "#e6dcc4", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff0c8", sunI: 3.0, sky: "#f4ead2", ground: "#c4a070", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  storm: {
    // the typhoon: an electric blue night (the reference's storm look): bright cool lit side, deep indigo shade, blue fog
    az: 120, el: 40,
    lit: [0.95, 1.1, 1.55], shade: [0.16, 0.2, 0.42], lift: [0.04, 0.07, 0.16], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.86, 0.92, 1.08], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.82, 0.88, 1.0],
    blob: [0.5, 0.55, 0.75], actorShadow: false,
    top: "#13205a", hor: "#3a5aa8", skyCurve: [0.0, 0.5, 0.6], fog: "#2a3f86", fogNear: 60, fogFar: 900, sunDisc: "#000000",
    sunCol: "#b8d0ff", sunI: 2.2, sky: "#5a78c8", ground: "#1a2048", hemiI: 0.6,
    bias: -0.00025, normalBias: 0.015,
  },
  inside: {
    // warm interiors (the shop, the kitchen, the dining room): most surfaces sit in the walls' shade, so the shade is a
    // warm, fairly bright fill (window light bouncing off wood and plaster), the lit side a soft sunny cream
    az: 140, el: 55,
    lit: [1.45, 1.36, 1.2], shade: [0.7, 0.6, 0.5], lift: [0.1, 0.08, 0.05], lambert: 0.35, sideK: 0.86, term: 0.25,
    charTint: [1.0, 0.97, 0.93], charShade: 0.9, charGrad: 0.06, bodyGrad: 0.18, sideTint: [0.98, 0.95, 0.92],
    blob: [0.6, 0.55, 0.5], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#e8d8c0", fogNear: 60, fogFar: 400, sunDisc: "#000000",
    sunCol: "#fff0dc", sunI: 2.2, sky: "#fff0dc", ground: "#a8845a", hemiI: 0.7,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  night: {
    az: 60, el: 34,
    lit: [0.3, 0.36, 0.58], shade: [0.06, 0.07, 0.14], lift: [0.02, 0.03, 0.07], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.66, 0.74, 0.98], charShade: 0.8, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.8, 0.84, 1.0],
    blob: [0.6, 0.62, 0.75], actorShadow: false,
    top: "#0b1430", hor: "#2a3b66", skyCurve: [0.0, 0.5, 0.6], fog: "#1c2848", fogNear: 40, fogFar: 520, sunDisc: "#000000",
    sunCol: "#a9c0ff", sunI: 1.3, sky: "#3a4a7a", ground: "#1a1a2a", hemiI: 0.3,
    bias: -0.00025, normalBias: 0.015,
  },
  winter: {
    az: 60, el: 22,
    lit: [1.18, 1.2, 1.3], shade: [0.46, 0.5, 0.62], lift: [0.08, 0.09, 0.13], lambert: 0.35, sideK: 0.88, term: 0.25,
    charTint: [0.94, 0.96, 1.02], charShade: 0.88, charGrad: 0.06, bodyGrad: 0.18, sideTint: [0.92, 0.94, 1.0],
    blob: [0.7, 0.72, 0.8], actorShadow: false,
    top: "#8f9cb4", hor: "#d8dde6", skyCurve: [0.0, 0.5, 0.6], fog: "#d4dae4", fogNear: 40, fogFar: 520, sunDisc: "#000000",
    sunCol: "#e8eefa", sunI: 1.6, sky: "#e4eaf4", ground: "#c8ccd4", hemiI: 0.75,
    bias: -0.00025, normalBias: 0.015,
  },
  fire: {
    az: 12, el: 9,
    lit: [1.2, 0.55, 0.24], shade: [0.08, 0.065, 0.17], lift: [0.03, 0.03, 0.1], lambert: 0.35, sideK: 0.82, term: 0.08,
    charTint: [1.0, 0.74, 0.52], charShade: 0.86, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.82, 0.78, 0.98],
    blob: [0.75, 0.72, 0.9], actorShadow: true,
    top: "#1a1430", hor: "#8a4a30", skyCurve: [0.05, 0.6, 1.0], fog: "#4a2a32", fogNear: 40, fogFar: 460, sunDisc: "#000000",
    sunCol: "#ff9a4a", sunI: 4.5, sky: "#a06050", ground: "#3a2a30", hemiI: 0.45,
    bias: -0.0006, normalBias: 0.03,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightName, WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#2b84b2", mid: "#1f62a0", far: "#4a78ae", crest: "#a6dcef", trough: "#154679", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.22,
  },
  summer: {
    sky: { c: ["#f0e6c8", "#d8dcd4", "#a8c4e0", "#7aa8dc", "#4f88d0"], e: [0, 4, 10, 20, 45] },
    water: { near: "#2b84b2", mid: "#1f62a0", far: "#4a78ae", crest: "#a6dcef", trough: "#154679", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fffaf0", mid: "#f0e8dc", shade: "#d8ccc0" },
    bounce: [0.02, 0.01, 0],
    sat: 1.18,
  },
  storm: {
    sky: { c: ["#2a4290", "#1e3274", "#16265e", "#101c4a", "#0a1236"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1a2a4a", mid: "#16264a", far: "#24345a", crest: "#4a6090", trough: "#0e1a34", glint: "#c8d8ff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#5a70b0", mid: "#34468a", shade: "#1a2660" },
    bounce: [0, 0, 0.02],
    sat: 1.25,
  },
  inside: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#2b84b2", mid: "#1f62a0", far: "#4a78ae", crest: "#a6dcef", trough: "#154679", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0.03, 0.02, 0.0],
    sat: 1.22,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  night: {
    sky: { c: ["#33467a", "#273a6a", "#1b2b55", "#121e40", "#0a1230"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1a2a4a", mid: "#16264a", far: "#24345a", crest: "#4a6090", trough: "#0e1a34", glint: "#c8d8ff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#6a7aa6", mid: "#465480", shade: "#2c3558" },
    bounce: [0, 0, 0],
    sat: 0.7,
  },
  winter: {
    sky: { c: ["#dde2ea", "#ccd4e0", "#b8c2d2", "#a6b2c6", "#8e9bb2"], e: [0, 3, 8, 16, 40] },
    water: { near: "#5a6a7a", mid: "#4a5a6e", far: "#8a9aac", crest: "#c8d4e0", trough: "#3a4a5e", glint: "#ffffff", shade: [0.6, 0.64, 0.74] },
    cloud: { lit: "#f2f4f8", mid: "#d6dbe4", shade: "#b4bccb" },
    bounce: [0, 0, 0],
    sat: 0.85,
  },
  fire: {
    sky: { c: ["#9a5232", "#7a3a30", "#4e2634", "#281a34", "#120f26"], e: [0, 4, 10, 20, 40] },
    water: { near: "#2a1a2a", mid: "#3a2230", far: "#8a4a30", crest: "#c07a4a", trough: "#1a1022", glint: "#ffd09a", shade: [0.42, 0.4, 0.62] },
    cloud: { lit: "#a05a40", mid: "#5a3040", shade: "#2e1e34" },
    bounce: [0.05, 0.02, 0.0],
    sat: 0.85,
  },
};
