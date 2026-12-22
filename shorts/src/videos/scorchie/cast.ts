// Walkie-Scorchie cast: the bridge template's card machinery (pool, lit billboard actors, blobs, blinks) with a
// London cast: Londoners, the Jaguar's owner, two reporters with a frying pan, a kid with a magnifying glass,
// two developers, the architect and Las Vegas sunbathers. Everything is a pure function of (shot, time).
import * as THREE from "three";
import { Pen, bodyFront, bodySide, KID, Outfit, Expr, FrontOpts, SideOpts, SKINS, fxPuff, fxContact, fxShadow, fxStars } from "./toon";
import { FPS, D0, SHOTS, V3, smooth, clamp01, CAR, PAN, SHOP, BIKES, PARK, VEGAS, hotAt, carState } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { fxPan, fxEgg, fxThermo, fxShimmer, fxMagnifier, fxLeaf, fxSpot, fxWisp, fxBike, fxMat, fxMoney, fxDrip, fxSweat } from "./fxlondon";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const vOf = (i: number) => (i * 7 + (i >> 2)) % 4;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const SWAPS: Record<number, number[]> = {};
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- crowd by shot ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };
// ---------------- our cast ----------------
const HAIRS = ["#5a3b2a", "#2a201a", "#d9a441", "#8c3b2a", "#9a9aa0"];
const COATS = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9", "#c9773a"];
const londoner = (v: number): Outfit => {
  const o: Outfit = { jacket: COATS[v % 7], pants: ["#3b3f52", "#2a2d38", "#5a4a3a"][v % 3], boots: "#2a2228", skin: SKINS[v % 4], hat: "hair", hair: HAIRS[v % 5] };
  return v % 3 === 1 ? { ...o, dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : o;
};
const OWNER: Outfit = { jacket: "#2c3e66", pants: "#2a2d38", boots: "#1d1b22", hat: "hair", hair: "#5a3b2a", skin: SKINS[0], buttons: "#d9dde0", build: "stout" };
const REPORTER_A: Outfit = { jacket: "#c9773a", pants: "#3b3f52", boots: "#2a2228", hat: "hair", hair: "#2a201a", skin: SKINS[1] };
const REPORTER_B: Outfit = { jacket: "#3f6fb5", pants: "#2a2d38", boots: "#2a2228", hat: "hair", hair: "#d9a441", skin: SKINS[0], dress: "#5a8fc2" };
const DEV_A: Outfit = { jacket: "#5a5f6b", pants: "#3a3d46", boots: "#1d1b22", hat: "hair", hair: "#9a9aa0", skin: SKINS[2], buttons: "#d9dde0" };
const DEV_B: Outfit = { jacket: "#3a3f4a", pants: "#2a2d38", boots: "#1d1b22", hat: "hair", hair: "#2a201a", skin: SKINS[3], buttons: "#d9dde0" };
const ARCHITECT: Outfit = { jacket: "#24242c", pants: "#24242c", boots: "#141418", hat: "hair", hair: "#ecebef", skin: SKINS[1], buttons: "#c9c9d0" };
const BATHER = (v: number): Outfit => ({ jacket: ["#ff7a59", "#3fc1c9", "#ffd166", "#ef476f"][v % 4], pants: ["#2f6fb5", "#e2453c", "#2f8a4f", "#7b5ac9"][v % 4],
  boots: SKINS[(v + 1) % 4], skin: SKINS[(v + 1) % 4], hat: "hair", hair: HAIRS[(v + 2) % 5] });
const KIDO: Outfit = { ...KID };

const at = (f: number) => f / FPS - LEAD;
/** walking surface height at (x, z): London pavements are 14 cm up, the Vegas deck 12 cm */
export const groundY = (x: number, z: number) => (Math.abs(x) < 260 && Math.abs(z) > 5 && Math.abs(z) < 10 ? 0.14 : Math.abs(x - VEGAS[0]) < 17 && z > VEGAS[2] - 20 && z < VEGAS[2] + 10 ? 0.12 : 0); // a word's frame -> the reaction time (lands 0-3 f before the word)
const add = (out: Stage, cam: CamInfo, t: number, i: number, o: Outfit, okey: string, x: number, z: number, fo: FrontOpts, sc = 1, y = groundY(x, z)) => {
  out.places.push(person(cam, { i, o, okey }, x, y, z, { side: false, mirror: false }, { blink: lidAt(t, i), ...fo }, {}, sc));
  blob(out, x, y, z, sc);
};
const walker = (out: Stage, cam: CamInfo, t: number, i: number, o: Outfit, okey: string, x: number, z: number, dx: number, dz: number, phase: number, expr: Expr, sc = 1) => {
  const view = viewOf(cam, x, z, dx, dz);
  const fo: FrontOpts = { mode: "stroll", phase: q(phase % 1, 60), expr, blink: lidAt(t, i) };
  const so: SideOpts = { mode: "march", phase: q(phase % 1, 60), expr, stomp: 0.5, stride: 0.8 * view.fs, blink: lidAt(t, i) };
  const y = groundY(x, z);
  out.places.push(person(cam, { i, o, okey }, x, y, z, view, fo, so, sc));
  blob(out, x, y, z, sc);
};
const fx = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, more: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...more });
const shimmer = (out: Stage, t: number, h: V3, s = 1) =>
  [0, 1].forEach((k) => { const ph = q((t * 0.9 + k * 0.5) % 1, 20); fx(out, `shim${ph}`, 300, 400, (p) => fxShimmer(p, ph), h[0] + (k - 0.5) * 0.9 * s, h[1] + 0.55 * s, h[2], 0.6 * s, 0.8 * s, { soft: true }); });
const wisp = (out: Stage, t: number, x: number, y: number, z: number, s = 1, seed = 0) => {
  const u = q((t * 0.8 + seed) % 1, 24);
  fx(out, `wisp${u}`, 300, 500, (p) => fxWisp(p, u), x, y + 0.6 * s, z, 0.6 * s, 1.0 * s, { soft: true });
};
/** pedestrians strolling along the pavements (deterministic paths) */
const strollers = (out: Stage, cam: CamInfo, t: number, n: number, x0: number, x1: number, seed: number) => {
  for (let i = 0; i < n; i++) {
    const dir = hh(i, seed) < 0.5 ? 1 : -1, sp = 1.0 + 0.4 * hh(i, seed + 1), span = x1 - x0;
    const x = x0 + ((((hh(i, seed + 2) * span + dir * sp * t) % span) + span) % span);
    const z = (hh(i, seed + 3) < 0.5 ? -6.4 : 6.6) + (hh(i, seed + 4) - 0.5) * 1.2;
    walker(out, cam, t, 300 + i, londoner(i), `l${i % 7}`, x, z, dir, 0, t * sp / 1.4 + hh(i, seed + 5), "smile");
  }
};

/** everything with a face, and every effect card, in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], f = t * FPS, hot = hotAt(id);
  LNAME = s.light;
  findSun(cam, SUN);
  if (hot && (id === 2 || id === 10 || id === 14 || id === 17)) shimmer(out, t, hot, 2.2);
  switch (id) {
    case 1: case 6: case 11: case 15: {
      const cs = id === 1 ? smooth((f - 40) / 70) : id === 6 ? smooth((f - 600) / 30) : 1;
      if (id !== 15 && cs > 0.1) wisp(out, t, CAR[0] - 0.85, 0.95, CAR[2] - 1.25, 0.6, 0.2);
      const pn = q(carState(id, f).panels, 20);
      if (id !== 15 && pn > 0.1) for (const dx of [-1.3, -0.3, 0.7]) fx(out, `drip${pn}`, 300, 400, (p) => fxDrip(p, pn, "#1f5a3a"), CAR[0] + dx, 0.42, CAR[2] - 1.0, 0.45, 0.6);
      if (id === 11) {
        add(out, cam, t, 10, OWNER, "owner", CAR[0] - 1.8, CAR[2] - 1.9, { mode: "stand", expr: t > at(1245) ? "pained" : "shock" });
        strollers(out, cam, t, 6, -30, 30, 21);
      }
      if (id === 15) {
        const pay = t > at(1774), ok = t > at(1791);
        add(out, cam, t, 10, OWNER, "owner", CAR[0] - 0.4, CAR[2] - 3.1, { mode: "stand", expr: ok ? "grin" : "nervous" });
        add(out, cam, t, 20, DEV_A, "devA", CAR[0] + 1.3, CAR[2] - 3.5, { mode: "stand", expr: "smile", facing: -1 });
        add(out, cam, t, 21, DEV_B, "devB", CAR[0] + 2.4, CAR[2] - 2.6, { mode: "stand", expr: pay ? "nervous" : "smile", facing: -1 });
        if (pay) fx(out, "money", 500, 360, fxMoney, CAR[0] + 0.45, 1.12, CAR[2] - 3.25, 0.5, 0.36);
      }
      break;
    }
    case 2: strollers(out, cam, t, 10, -40, 40, 3); break;
    case 3: {
      const up = t > at(282);
      const spots: [number, number][] = [[-4.2, -5.4], [-2.4, -5.6], [-0.8, -5.3], [-5.6, -6.0], [0.8, -5.9], [-3.3, -6.2]];
      spots.forEach(([x, z], i) => add(out, cam, t, 40 + i, londoner(i + 2), `l${(i + 2) % 7}`, x, z,
        { mode: "stand", expr: up ? (i % 2 ? "shock" : "grin") : (i % 3 ? "smile" : "neutral"), wave: i === 1 && up ? q(Math.sin(t * 8), 20) : undefined }));
      break;
    }
    case 5: {
      const go = Math.max(0, t - at(522));
      const x = CAR[0] - 1.6 - go * 1.35, z = CAR[2] - 1.9;
      if (go <= 0) add(out, cam, t, 10, OWNER, "owner", x, z, { mode: "stand", expr: t > at(490) ? "smile_closed" : "smile" });
      else walker(out, cam, t, 10, OWNER, "owner", x, z, -1, 0, go * 1.35 / 1.4, "smile");
      strollers(out, cam, t, 4, -30, 30, 9);
      break;
    }
    case 7: {
      const sc = smooth((f - 770) / 30);
      fx(out, `mat${q(sc, 20)}`, 600, 300, (p) => fxMat(p, q(sc, 20)), SHOP[0], 0.16, SHOP[2] + 1.0, 1.4, 0.7, { flat: true });
      if (sc > 0.2) { wisp(out, t, SHOP[0] - 0.2, 0, SHOP[2] + 1.0, 1, 0); wisp(out, t, SHOP[0] + 0.3, 0, SHOP[2] + 1.1, 0.8, 0.5); }
      add(out, cam, t, 50, londoner(5), "l5", SHOP[0] + 1.3, SHOP[2] + 0.5, { mode: "stand", expr: t > at(790) ? "shock" : "neutral" });
      const bl = smooth((f - 830) / 26);
      for (const [k, dx] of [[0, 0], [1, 1.1], [2, -1.1]] as const) {
        const b = k === 0 ? q(bl, 20) : q(bl * 0.7, 20), col = ["#2f6fb5", "#e2453c", "#2f8a4f"][k];
        fx(out, `bike${col}${b}`, 900, 560, (p) => fxBike(p, b, col), BIKES[0] + dx, 0.68, BIKES[2] - 0.2 * k, 1.75, 1.09);
      }
      if (bl > 0.3) wisp(out, t, BIKES[0] - 0.12, 0.85, BIKES[2], 0.6, 0.3);
      break;
    }
    case 8: case 9: case 10: {
      const crack = (f - 938) / 24, drop = clamp01((f - 958) / 6), fry = id === 8 ? clamp01((f - 960) / 46) : 1;
      const u = id === 8 ? (f < 960 ? 0 : 0.2 + 0.8 * fry) : 1;
      fx(out, `pan${q(u, 30)}`, 600, 400, (p) => fxPan(p, q(u, 30)), PAN[0], 0.17, PAN[2], 0.62, 0.42, { flat: true });
      if (id === 8 && crack > -0.4 && drop < 1) {
        const sCr = q(clamp01(crack), 10);
        fx(out, `egg${sCr}`, 300, 300, (p) => fxEgg(p, sCr), PAN[0] - 0.05, 0.98 - 0.6 * drop * drop, PAN[2] - 0.12, 0.2, 0.2);
      }
      if (id === 10) { strollers(out, cam, t, 12, -40, 40, 5); }
      const sweat = id === 9 && t > at(1086);
      const exA: Expr = id === 8 ? (t > at(1006) ? "laugh" : "grin") : id === 9 ? (sweat ? "pained" : "grin") : "smile";
      const exB: Expr = id === 8 ? (t > at(1006) ? "shock" : "smile") : id === 9 ? (sweat ? "nervous" : "smile") : "smile";
      add(out, cam, t, 30, REPORTER_A, "repA", PAN[0] - 0.65, PAN[2] - 0.95, { mode: "stand", expr: exA, wave: id === 9 && t > at(1110) ? q(Math.sin(t * 10), 20) : undefined });
      add(out, cam, t, 31, REPORTER_B, "repB", PAN[0] + 0.75, PAN[2] - 0.85, { mode: "stand", expr: exB, facing: -1 });
      if (sweat) {
        fx(out, "sweat", 200, 200, fxSweat, PAN[0] - 0.4, 2.05, PAN[2] - 0.9, 0.28, 0.28);
        fx(out, "sweat", 200, 200, fxSweat, PAN[0] + 1.0, 2.0, PAN[2] - 0.8, 0.26, 0.26);
      }
      if (id === 9) {
        const lv = q(0.3 + 0.65 * smooth((f - 1035) / 45), 40);
        fx(out, `thermo${lv}`, 220, 900, (p) => fxThermo(p, lv), PAN[0] + 0.55, 0.58, PAN[2] - 0.15, 0.2, 0.82);
      }
      break;
    }
    case 13: {
      const kx = PARK[0] - 0.35, kz = PARK[2];
      add(out, cam, t, 60, KIDO, "kid", kx, kz, { mode: "stand", expr: t > at(1605) ? "laugh" : "grin" }, 0.72);
      if (t < at(1588)) fx(out, "magnifier", 400, 700, fxMagnifier, PARK[0] + 0.28, 0.62, PARK[2] - 0.35, 0.26, 0.45, { rot: -0.5 });
      const b = q(smooth((f - 1594) / 40), 20);
      fx(out, `leaf${b}`, 500, 300, (p) => fxLeaf(p, b), PARK[0] + 0.32, 0.03, PARK[2] - 0.5, 0.42, 0.25, { flat: true, rot: 0.3 });
      fx(out, "spot", 200, 200, fxSpot, PARK[0] + 0.33, 0.05, PARK[2] - 0.5, 0.09, 0.09, { flat: true, soft: true });
      if (b > 0.1) wisp(out, t, PARK[0] + 0.33, 0, PARK[2] - 0.5, 0.45, 0.1);
      break;
    }
    case 16: {
      const wh = t > at(1937);
      add(out, cam, t, 70, ARCHITECT, "arch", 0.5, -5.4, { mode: "stand", expr: wh ? "whistle" : "neutral", facing: 1 });
      break;
    }
    case 17: {
      const burn = t > at(2058);
      const spots: [number, number][] = [[-1.4, -6.4], [0.2, -7.4], [1.6, -6.0], [3.0, -7.0], [-2.8, -7.6]];
      spots.forEach(([dx, dz], i) => {
        const x = VEGAS[0] + dx, z = VEGAS[2] + dz;
        add(out, cam, t, 80 + i, BATHER(i), `bath${i}`, x, z, { mode: "stand", expr: burn ? (i % 2 ? "shock" : "pained") : (i % 2 ? "smile_closed" : "smile") });
        if (burn) wisp(out, t, x, 1.65, z, 0.55, i * 0.27);
      });
      break;
    }
  }
  return out;
};
export { FPS };
