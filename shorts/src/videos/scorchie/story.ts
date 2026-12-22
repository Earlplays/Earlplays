// "The Skyscraper That Melted a Car": shot plan timed to walkie-scorchie/voice/words.json (Arthur, tightened take).
// Camera grammar is the bridge template's: cuts on big jumps, smootherstep glides 18-40 f, every hold creeps,
// impact kicks flip sign every frame and decay over 7 f, rolls of 4-5 deg on emphasis beats.
export const FPS = 30;
export const TOTAL = 2160;
export const D0 = 0; // street level (build.ts reads it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places ----------------
/** the tower ("Walkie-Talkie"): centre x, south-face foot z, height; the street runs along x at z = 0 */
export const TOWER = { x: 0, zS: 14, zN: 46, h: 160, w0: 17, w1: 25 };
/** Las Vegas hotel, far east of London in the same world (only seen in its own shot) */
export const VEGAS: V3 = [900, 0, 0];
/** the park for the magnifying-glass kid, far west */
export const PARK: V3 = [-600, 0, 0];
/** the parked Jaguar: centre on the road by the north kerb side, long axis along x */
export const CAR: V3 = [3, 0, -2.6];
export const SHOP: V3 = [-16, 0, -8]; // shop door on the south pavement
export const BIKES: V3 = [-25, 0, -6.6];
export const PAN: V3 = [10, 0.16, -6.3]; // the reporters' frying pan on the south pavement
export const FLATWALL = { x: 70, z: 10, w: 40, h: 46 }; // a flat glass office block on the north side (explanation)

/** hot spot (where the focused sunlight lands) per shot, or null when the beam is off */
export const hotAt = (id: number): V3 | null => {
  switch (id) {
    case 1: case 2: case 6: case 11: case 12: return [CAR[0] - 0.4, 0.02, CAR[2] - 1.3];
    case 7: return [SHOP[0], 0.16, SHOP[2] + 1.0];
    case 8: case 9: case 10: return [PAN[0], 0.16, PAN[2]];
    case 14: return [CAR[0] - 0.4, 0.02, CAR[2] - 1.3];
    case 17: return [VEGAS[0] + 2, 0.14, VEGAS[2] - 6];
    default: return null;
  }
};
/** second hot spot in shot 7: the bike rack (the spot drifts along the street) */
export const hot7b: V3 = [BIKES[0], 0.16, BIKES[2]];

// ---------------- story state ----------------
// melting of the car (word-timed): mirror droops on "drooped", badge warps on "warped", panels sag on "soft"
const W = { drooped: 633, warped: 666, soft: 713 };
export type CarState = { mirror: number; badge: number; panels: number };
export const carState = (id: number, f: number): CarState => {
  if (id === 1) return { mirror: smooth((f - 40) / 70), badge: smooth((f - 60) / 60), panels: smooth((f - 70) / 80) * 0.7 };
  if (id === 2) return { mirror: 1, badge: 1, panels: 0.8 };
  if (id < 6 || id === 7 || id === 8 || id === 9 || id === 10 || id === 12 || id === 13 || id >= 16) return { mirror: 0, badge: 0, panels: 0 };
  if (id === 6) return { mirror: smooth((f - (W.drooped - 6)) / 22), badge: smooth((f - (W.warped - 4)) / 16), panels: smooth((f - (W.soft - 14)) / 22) };
  return { mirror: 1, badge: 1, panels: 1 };
};
/** sunshade fins: 0 none .. 1 all bolted on (shot 15, two kicks) */
export const finsAt = (id: number, f: number) => (id < 15 ? 0 : id > 15 ? 1 : f < 1864 ? 0 : f < 1886 ? 0.5 : 1);
/** focused-ray drawing in the explanation (shot 12): 0..1 grow of [flat rays, curved rays] */
export const raysAt = (id: number, f: number): [number, number] =>
  id !== 12 ? [0, 0] : [clamp01((f - 1318) / 40), clamp01((f - 1405) / 45)];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 110, light: "day" },      // hook: the car in the beam, mirror drooping
  { id: 2, a: 110, b: 207, light: "day", sunAz: 140, sunEl: 45 },    // wide: the tower and its beam on the street
  { id: 3, a: 207, b: 320, light: "day" },    // Londoners look up; crane up the tower
  { id: 4, a: 320, b: 444, light: "day", sunAz: 120, sunEl: 40 }, // the curved south face
  { id: 5, a: 444, b: 572, light: "day" },    // a man parks his Jaguar, goes to work
  { id: 6, a: 572, b: 731, light: "day" },    // mirror, badge, panels melt
  { id: 7, a: 731, b: 872, light: "day" },    // shop carpet, bicycle seats
  { id: 8, a: 872, b: 1027, light: "day" },   // reporters fry an egg
  { id: 9, a: 1027, b: 1142, light: "day" },  // thermometer, sweating reporters
  { id: 10, a: 1142, b: 1214, light: "day" }, // luckily
  { id: 11, a: 1214, b: 1296, light: "day" }, // unluckily
  { id: 12, a: 1296, b: 1497, light: "day", sunAz: 150, sunEl: 35 }, // flat vs curved: rays
  { id: 13, a: 1497, b: 1645, light: "day" }, // kid + magnifying glass + leaf
  { id: 14, a: 1645, b: 1755, light: "day", sunAz: 160, sunEl: 45 }, // this magnifying glass was 38 floors tall
  { id: 15, a: 1755, b: 1928, light: "day" }, // developers pay; sunshade bolted on
  { id: 16, a: 1928, b: 2000, light: "day" }, // the architect, whistling
  { id: 17, a: 2000, b: TOTAL, light: "day" }, // Las Vegas pool
];
export const XFADE: Record<number, number> = { 13: 8, 14: 8, 17: 8 };
export const FLASH_AT = 207;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

const C = CAR, P = PAN, V = VEGAS, K = PARK, SHOPX = SHOP[0], BIKX = BIKES[0];
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => dolly([C[0] - 5.0, 1.05, C[2] - 4.2], [C[0] - 0.6, 1.9, C[2] + 0.5], pushK(f, 0, 0.0025), { fov: 44, roll: -0.03 }) },
    { f: 62, dur: 30, s: (f) => dolly([C[0] - 2.7, 1.15, C[2] - 2.75], [C[0] - 0.85, 0.98, C[2] - 1.15], pushK(f, 62, 0.003, 0.006, 30), { fov: 36, roll: 0.035 }) }, // "melted"
  ],
  2: [
    { f: 110, s: (f) => zoom([-48, 1.7, -3.5], [4, 32, 12], 52, pushK(f, 110, 0.0018)) },
    { f: 160, dur: 30, s: (f) => zoom([-48, 1.7, -3.5], [3, 20, 6], 46, pushK(f, 160, 0.002)) },
  ],
  3: [
    { f: 207, s: (f) => dolly([-2.6, 1.05, -9.7], [-2.0, 4.2, 0], pushK(f, 207, 0.002), { fov: 56 }) },
    { f: 262, cut: true, s: (f) => zoom([-120, 28, -150], [0, 80, 25], 50, pushK(f, 262, 0.0025, 0.006, 30)) }, // the whole tower "fatter as it goes up"
  ],
  4: [
    { f: 320, s: (f) => zoom([175, 55, 18], [0, 82, 22], 50, pushK(f, 320, 0.002)) },  // profile from the east: the face leans out
    { f: 384, cut: true, s: (f) => zoom([-14, 1.5, -4], [0, 90, 14], 62, pushK(f, 384, 0.002, 0.006, 30), { roll: 0.04 }) }, // "curved wall of glass"
  ],
  5: [
    { f: 444, s: (f) => dolly([C[0] + 6.5, 1.55, C[2] - 5.6], [C[0] - 0.6, 1.15, C[2] - 1.2], pushK(f, 444, 0.002), { fov: 44 }) },
    { f: 545, dur: 26, s: (f) => dolly([C[0] + 6.5, 1.9, C[2] - 5.6], [C[0] - 6, 1.4, C[2] - 2.5], pushK(f, 545, 0.002), { fov: 46 }) }, // follow him off to work
  ],
  6: [
    { f: 572, s: (f) => dolly([C[0] + 1, 1.7, C[2] - 6.3], [C[0], 1.4, C[2]], pushK(f, 572, 0.0025), { fov: 46 }) },
    { f: 611, cut: true, s: (f) => dolly([C[0] - 2.4, 1.3, C[2] - 2.9], [C[0] - 0.85, 0.95, C[2] - 1.2], pushK(f, 611, 0.003), { fov: 32, roll: -0.035 }) }, // wing mirror
    { f: 651, cut: true, s: (f) => dolly([C[0] - 4.4, 1.25, C[2] - 0.9], [C[0] - 2.45, 0.85, C[2]], pushK(f, 651, 0.003), { fov: 34, roll: 0.035 }) }, // badge
    { f: 685, cut: true, s: (f) => dolly([C[0] - 0.6, 1.45, C[2] - 5.2], [C[0], 0.65, C[2] - 0.9], pushK(f, 685, 0.0025, 0.006, 30), { fov: 40 }) }, // panels
  ],
  7: [
    { f: 731, s: (f) => dolly([SHOPX + 1.2, 1.5, -1.9], [SHOPX + 0.4, 0.8, -7.4], pushK(f, 731, 0.0025), { fov: 46 }) },
    { f: 813, cut: true, s: (f) => dolly([BIKX + 3.8, 1.3, -2.4], [BIKX, 0.75, -6.6], pushK(f, 813, 0.003, 0.006, 30), { fov: 40, roll: 0.03 }) },
  ],
  8: [
    { f: 872, s: (f) => dolly([P[0] - 1.2, 1.55, P[2] + 5.2], [P[0], 1.0, P[2] - 0.6], pushK(f, 872, 0.002), { fov: 42 }) },
    { f: 936, cut: true, s: (f) => dolly([P[0] - 0.25, 1.35, P[2] + 1.15], [P[0], 0.05, P[2] - 0.05], pushK(f, 936, 0.0025), { fov: 38, roll: 0.03 }) }, // the pan
    { f: 1000, dur: 20, s: (f) => dolly([P[0] - 0.2, 1.05, P[2] + 0.85], [P[0], 0.05, P[2] - 0.02], pushK(f, 1000, 0.003, 0.006, 30), { fov: 36, roll: -0.035 }) }, // "fried"
  ],
  9: [
    { f: 1027, s: (f) => dolly([P[0] + 1.2, 0.8, P[2] + 2.1], [P[0] + 0.55, 0.62, P[2] - 0.2], pushK(f, 1027, 0.003), { fov: 38 }) }, // thermometer
    { f: 1084, cut: true, s: (f) => dolly([P[0] - 0.4, 1.7, P[2] + 4.0], [P[0], 1.45, P[2] - 1.0], pushK(f, 1084, 0.0025, 0.006, 32), { fov: 40, roll: 0.035 }) }, // sweating reporters
  ],
  10: [
    { f: 1142, s: (f) => zoom([-40, 5, -2.5], [8, 5, -4], 48, pushK(f, 1142, 0.002)) },
  ],
  11: [
    { f: 1214, s: (f) => dolly([C[0] - 4.5, 1.7, C[2] - 4.8], [C[0] - 0.5, 1.3, C[2] + 0.3], pushK(f, 1214, 0.0022, 0.006, 30), { fov: 40, roll: 0.04 }) },
  ],
  12: [
    { f: 1296, s: (f) => zoom([38, 1.8, -4], [70, 20, 10], 60, pushK(f, 1296, 0.002)) },
    { f: 1391, cut: true, s: (f) => zoom([-38, 1.8, -3.2], [0, 46, 8], 64, pushK(f, 1391, 0.002)) },
  ],
  13: [
    { f: 1493, s: (f) => dolly([K[0] + 1.4, 1.2, K[2] - 4.2], [K[0] - 0.1, 0.9, K[2]], pushK(f, 1493, 0.002), { fov: 40 }) },
    { f: 1588, cut: true, s: (f) => dolly([K[0] + 0.15, 0.95, K[2] - 1.5], [K[0] + 0.32, 0.05, K[2] - 0.5], pushK(f, 1588, 0.003, 0.006, 30), { fov: 36, roll: 0.035 }) }, // leaf CU
  ],
  14: [
    { f: 1641, s: (f) => zoom([-12, 1.4, -8.6], [0, 70, 18], 68, pushK(f, 1641, 0.002)) },
    { f: 1700, dur: 24, s: (f) => zoom([-12, 1.4, -8.6], [0, 92, 18], 60, pushK(f, 1700, 0.002, 0.006, 32), { roll: -0.04 }) }, // "thirty-eight floors tall"
  ],
  15: [
    { f: 1755, s: (f) => dolly([C[0] + 1.0, 1.6, C[2] - 7.6], [C[0] + 0.6, 1.2, C[2] - 3.2], pushK(f, 1755, 0.002), { fov: 54 }) },
    { f: 1858, cut: true, s: (f) => zoom([40, 6, -60], [0, 78, 12], 52, pushK(f, 1858, 0.002)) },
  ],
  16: [
    { f: 1928, s: (f) => dolly([1.5, 1.7, -9.5], [0.5, 1.6, -5.4], pushK(f, 1928, 0.0025), { fov: 40 }) },
  ],
  17: [
    { f: 1996, s: (f) => zoom([V[0] - 12, 2.4, V[2] - 22], [V[0] + 1, 3.5, V[2] - 6], 46, pushK(f, 1996, 0.0018)) },
    { f: 2050, dur: 28, s: (f) => dolly([V[0] - 1.0, 1.9, V[2] - 13.6], [V[0] + 0.4, 1.5, V[2] - 6.8], pushK(f, 2050, 0.002, 0.006, 30), { fov: 42, roll: 0.04 }) }, // "exact same thing"
    { f: 2110, dur: 40, s: (f) => zoom([V[0] - 14, 3, V[2] - 32], [V[0], 40, V[2] + 10], 56, pushK(f, 2110, 0.0015)) }, // tilt up to the hotel
  ],
};

// impact kicks: the image flips sign every frame, decays to 0 over 7 f
const KICKS: [number, number][] = [[120 / 30, 0.6], [713 / 30, 0.9], [1006 / 30, 0.6], [1864 / 30, 1], [1886 / 30, 0.8], [2058 / 30, 0.5]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 14 },                 // hook CU on the car
  { f: 110, cInf: 0 },                // tower wide
  { f: 207, cInf: 10, focus: () => [-2.4, 1.5, -5.6] }, // Londoners looking up
  { f: 262, dur: 40, cInf: 0 },       // tilt up the tower
  { f: 444, cInf: 7 },                // man parks
  { f: 572, cInf: 10 },               // car MS
  { f: 611, cInf: 14 },               // mirror / badge inserts
  { f: 685, cInf: 11 },               // panels
  { f: 731, cInf: 12 },               // carpet, bikes
  { f: 872, cInf: 10 },               // reporters
  { f: 936, cInf: 15 },               // pan CU
  { f: 1027, cInf: 14 },              // thermometer
  { f: 1084, cInf: 11 },              // reporters sweating
  { f: 1142, cInf: 0 },               // street wide
  { f: 1214, cInf: 10 },              // unluckily
  { f: 1296, cInf: 0 },               // explanation (rays, kept sharp)
  { f: 1497, cInf: 7 },               // park
  { f: 1588, cInf: 14 },              // leaf CU
  { f: 1645, cInf: 0 },               // tower low wide
  { f: 1755, cInf: 10 },              // developers pay
  { f: 1858, cInf: 0 },               // sunshade
  { f: 1928, cInf: 12 },              // architect
  { f: 2000, cInf: 6 },               // Vegas
  { f: 2110, dur: 40, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
