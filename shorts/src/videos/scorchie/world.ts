// The whole Walkie-Scorchie world as one three.js scene: a London street (Eastcheap-ish, storybook houses), the
// curved glass tower with its focused sunbeam, the parked Jaguar (mirror, badge and panels melt), a flat glass
// office block for the explanation rays, a park (kid + magnifying glass) and a Las Vegas hotel pool far to the east.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, addVeg } from "./build";
import { rep, ctex, stoneHD, cobbleHD, grassHD, cloudHD, rng } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, V3, ShotDef, TOWER, VEGAS, PARK, CAR, FLATWALL, hotAt, hot7b, carState, finsAt, raysAt, smooth } from "./story";

// ---------------- painted textures ----------------
/** curtain-wall glass: floors every 4.2 m, mullions every 1.5 m; tile = 8 bays x 6 floors (12 x 25.2 m) */
const glassTex = (key: string, top: string, bot: string, frame: string) => ctex("glass" + key, 512, 1024, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 512, 1024);
  gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  g.fillStyle = "rgba(255,255,255,0.18)";
  for (let k = 0; k < 5; k++) { const x = r() * 512; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 140, 0); g.lineTo(x - 240, 1024); g.lineTo(x - 300, 1024); g.fill(); }
  g.fillStyle = frame;
  for (let i = 0; i < 6; i++) g.fillRect(0, i * (1024 / 6), 512, 16);       // floor slabs
  for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 4, 1024);               // mullions
});
const asphaltTex = () => ctex("asphalt", 512, 512, (g, r) => {
  g.fillStyle = "#6d6a72"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
});
const laneTex = () => ctex("lane", 512, 64, (g) => {
  g.clearRect(0, 0, 512, 64); g.fillStyle = "#f4f1e6"; g.fillRect(0, 22, 300, 20);
});
const yellowTex = () => ctex("yellow", 256, 64, (g) => { g.fillStyle = "#f2c230"; g.fillRect(0, 8, 256, 16); g.fillRect(0, 40, 256, 16); });
const flagstone = () => stoneHD("paveHD", ["#d4cdc2", "#cbc3b7", "#dcd6cc", "#c4bcb0"], "#a39b8f");
const deckTex = () => stoneHD("deckHD", ["#f0dcc0", "#ead4b5", "#f4e4cc", "#e4ccab"], "#c9ad8a");
const poolTex = () => ctex("pool", 512, 512, (g, r) => {
  g.fillStyle = "#38c3dc"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 6;
  for (let i = 0; i < 18; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y - 18, x + 60, y + 18, x + 95, y); g.stroke(); }
});
const carWin = (body: string) => ctex("carWin" + body, 512, 256, (g) => {
  g.fillStyle = body; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#2c3446";
  g.fillRect(40, 40, 190, 170); g.fillRect(270, 40, 200, 170);
  g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(60, 50, 50, 150); g.fillRect(290, 50, 40, 150);
});
const glowTex = () => ctex("glow", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,240,190,0.85)"); gr.addColorStop(1, "rgba(255,220,140,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(0.75, "#fff"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

// ---------------- the curved tower ----------------
type TowerP = { x: number; z: number; zN: number; h: number; w0: number; w1: number; lean: number; cav: number };
const halfW = (p: TowerP, v: number) => p.w0 + (p.w1 - p.w0) * v ** 1.4;
/** south (concave, leaning out over the street) face point at u in [-1, 1], height fraction v */
export const southPt = (p: TowerP, u: number, v: number): THREE.Vector3 =>
  V(p.x + u * halfW(p, v), v * p.h, p.z - p.lean * v ** 1.6 + p.cav * (1 - u * u) * (0.25 + 0.75 * v));
const northPt = (p: TowerP, u: number, v: number) => V(p.x + u * halfW(p, v), v * p.h, p.zN + 0.4 * p.lean * v ** 1.6 + 4 * (1 - u * u));
const grid = (NU: number, NVv: number, pt: (u: number, v: number) => THREE.Vector3, uvOf: (u: number, v: number, q: THREE.Vector3) => [number, number], flip = false) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NVv; j++) for (let i = 0; i <= NU; i++) {
    const u = -1 + (2 * i) / NU, v = j / NVv, q = pt(u, v);
    pos.push(q.x, q.y, q.z); uv.push(...uvOf(u, v, q));
  }
  for (let j = 0; j < NVv; j++) for (let i = 0; i < NU; i++) {
    const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1;
    if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const towerGeos = (p: TowerP) => {
  const TU = 12, TV = 25.2;
  const sUV = (u: number, v: number, q: THREE.Vector3): [number, number] => [(u * halfW(p, v)) / TU, q.y / TV];
  const south = grid(24, 24, (u, v) => southPt(p, u, v), sUV, true);
  const north = grid(24, 24, (u, v) => northPt(p, u, v), sUV, false);
  const side = (s: number) => grid(12, 24, (w, v) => { const a = southPt(p, s, v), b = northPt(p, s, v), k = (w + 1) / 2; return a.clone().lerp(b, k); },
    (w, v, q) => [(q.z - p.z) / TU, q.y / TV], s > 0);
  const roof = grid(24, 12, (u, w) => { const a = southPt(p, u, 1), b = northPt(p, u, 1), k = w; return a.clone().lerp(b, k).setY(p.h); },
    () => [0, 0], false);
  return { south, north, east: side(1), west: side(-1), roof };
};

// ---------------- helpers ----------------
const between = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => {
  const d = b.clone().sub(a), L = d.length();
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  m.scale.set(1, L, 1);
};
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  return g;
};

const SUN_SHOT: Record<number, { az: number; el: number }> = {};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 60, 900);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: THREE.Texture[];
  private beams: THREE.Mesh[] = []; private glow: THREE.Mesh; private glow2: THREE.Mesh;
  private rays: THREE.Mesh[] = [];
  private fins = new THREE.Group();
  private carBody: THREE.Mesh; private carBase: Float32Array; private mirror = new THREE.Group(); private badge = new THREE.Group();
  private london: TowerP; private vegas: TowerP;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    // ---- sky + light (template rig) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud));
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 140 + (i % 4) * 35;
      m.scale.set(w, w / 2, 1); m.layers.set(NOINK); m.userData = { a: (i / 10) * Math.PI * 2 + 0.3, d: 820 + (i % 3) * 70, y: 170 + (i % 4) * 45 };
      this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    const M = {
      asphalt: lam("asphalt", () => ({ map: rep(asphaltTex(), 1, 1) })),
      pave: lam("paveHD", () => ({ map: flagstone() })),
      kerb: lam("kerb", () => ({ color: "#bdb6aa" })),
      plaza: lam("plazaHD", () => ({ map: cobbleHD() })),
      grass: lam("grassHD", () => ({ map: grassHD() })),
      lane: lam("lane", () => ({ map: laneTex(), transparent: true, alphaTest: 0.5 })),
      yellow: lam("yellow", () => ({ map: yellowTex(), transparent: true, alphaTest: 0.5 })),
      glass: lam("glassL", () => ({ map: glassTex("L", "#8ec0e6", "#4f86bd", "#e8eef4") })),
      glassS: lam("glassS", () => ({ map: glassTex("S", "#a9d4f2", "#5d95c9", "#f2f6fa") })),
      glassV: lam("glassV", () => ({ map: glassTex("V", "#f2d9a8", "#c79d6a", "#fbf2e2") })),
      glassO: lam("glassO", () => ({ map: glassTex("O", "#9fc7de", "#6d9cc0", "#dfe7ee") })),
      roofTop: lam("roofTop", () => ({ color: "#9aa3ad" })),
      steel: twoTone(new THREE.MeshPhongMaterial({ color: "#c9ced6", specular: "#ffffff", shininess: 60 }), 0.15),
      dark: lam("darkTrim", () => ({ color: "#3a3d46" })),
      deck: lam("deckHD", () => ({ map: deckTex() })),
      sand: lam("sand", () => ({ color: "#ecd3a3" })),
      pool: lam("pool", () => ({ map: poolTex() })),
      white: lam("white", () => ({ color: "#f4f1ea" })),
      wood: lam("woodBench", () => ({ color: "#a8724a" })),
      stripeR: lam("umbR", () => ({ color: "#e2453c" })), stripeW: lam("umbW", () => ({ color: "#f7f1e1" })),
      trunk: lam("palmTrunk", () => ({ color: "#9a6a44" })), palm: lam("palmLeaf", () => ({ color: "#5aa04a", side: THREE.DoubleSide })),
    };
    for (const k of ["asphalt", "pave", "plaza", "grass", "glass", "glassS", "glassV", "glassO", "deck", "pool"] as const) {
      const m = M[k] as THREE.MeshLambertMaterial; if (m.map) { m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.anisotropy = 16; m.map.needsUpdate = true; }
    }

    // ---- London street (static batch) ----
    const b = new Batch();
    b.add(quadUp(-2000, 2000, -2000, 2000, 400, 400, -0.02), M.plaza);
    b.add(quadUp(-260, 260, -5, 5, 52, 1), M.asphalt);
    for (let x = -260; x < 260; x += 8) b.add(quadUp(x, x + 4.5, -0.12, 0.12, 1, 1, 0.01), M.lane);
    for (const s of [-1, 1]) {
      b.add(boxGeo(V(-260, -0.02, s < 0 ? -10 : 5), V(260, 0.14, s < 0 ? -5 : 10), 3), M.pave);
      b.add(boxGeo(V(-260, -0.02, s < 0 ? -5.25 : 5), V(260, 0.15, s < 0 ? -5 : 5.25), 0), M.kerb);
      b.add(quadUp(-260, 260, s < 0 ? -4.85 : 4.45, s < 0 ? -4.45 : 4.85, 65, 1, 0.012), M.yellow);
    }
    // the tower's plaza (raised slightly)
    b.add(boxGeo(V(-30, -0.02, 10), V(30, 0.2, 62), 4), M.plaza);
    // houses: south side, fronts on the pavement at z = -10, facing the tower
    const r = rng(7);
    let x = -120;
    while (x < 120) {
      const w = [8, 9, 10, 11][Math.floor(r() * 4)], h = [12.6, 14, 15.4, 16.8][Math.floor(r() * 4)];
      const cx = x + w / 2;
      const isShop = cx > -21 && cx < -11;
      house(b, isShop ? -16 : cx, -10 - 5, 0, isShop ? 10 : w, 10, isShop ? 14 : h, isShop ? 4 : Math.floor(r() * 8));
      x = isShop ? -11 + 0.2 : x + w + 0.2;
      if (x > -21 && x < -11) x = -11 + 0.2;
    }
    // second row behind (rooftops in the wides)
    for (let x2 = -140; x2 < 140; x2 += 11) house(b, x2 + 5, -32, 0, 10, 12, 18 + (Math.abs(x2) % 3) * 2.8, Math.floor(r() * 8));
    // north side, flanking the plaza, facing the street
    for (const [a0, a1] of [[-130, -32], [32, 48], [92, 140]] as const) {
      let x3 = a0;
      while (x3 < a1 - 6) {
        const w = Math.min(a1 - x3, [8, 9, 10][Math.floor(r() * 3)]), h = [14, 15.4, 16.8, 18.2][Math.floor(r() * 4)];
        house(b, x3 + w / 2, 10 + 5, Math.PI, w, 10, h, Math.floor(r() * 8));
        x3 += w + 0.2;
      }
    }
    // the flat glass office block (explanation shot): front face at z = FLATWALL.z
    const fw = FLATWALL;
    b.add(boxGeo(V(fw.x - fw.w / 2, 0, fw.z), V(fw.x + fw.w / 2, fw.h, fw.z + 24), 0), M.glassO);
    // distant city: glass and stone blocks
    const rb = rng(5);
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2, d = 230 + rb() * 260, cx2 = Math.cos(a) * d, cz2 = 60 + Math.sin(a) * d * 0.8;
      if (cz2 < 40 && Math.abs(cx2) < 300) continue;
      const w = 18 + rb() * 22, h = 30 + rb() * 110, mat = rb() < 0.6 ? (rb() < 0.5 ? M.glassO : M.glass) : lam("stoneBlk", () => ({ map: stoneHD("blkHD") }));
      b.add(boxGeo(V(cx2 - w / 2, 0, cz2 - w / 2), V(cx2 + w / 2, h, cz2 + w / 2), 12), mat);
    }
    // street trees + lamp posts
    for (let x4 = -110; x4 < 110; x4 += 22) {
      if (Math.abs(x4 + 16) < 6 || Math.abs(x4 + 25) < 4 || Math.abs(x4 - 10) < 4) continue;
      addVeg(b, "round", x4 + 3, 0.14, -8.6, 6.5, x4 * 13 + 1, 1);
    }
    // ---- park (far west) ----
    const K = PARK;
    b.add(quadUp(K[0] - 120, K[0] + 120, K[2] - 120, K[2] + 120, 24, 24, 0.005), M.grass);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, d = 14 + (i % 4) * 6;
      addVeg(b, (["round", "fat", "tall", "cone"] as const)[i % 4], K[0] + Math.cos(a) * d, 0, K[2] + Math.sin(a) * d + 6, 6 + (i % 3) * 2, i * 77 + 5, 1);
    }
    for (const [dx, dz] of [[-3, 5], [3.5, 6]] as const) addVeg(b, "bush", K[0] + dx, 0, K[2] + dz, 1.3, dx * 31 + dz, 0);
    b.add(boxGeo(V(K[0] - 3.2, 0.42, K[2] + 3.2), V(K[0] - 1.2, 0.52, K[2] + 3.7)), M.wood);
    b.add(boxGeo(V(K[0] - 3.2, 0.52, K[2] + 3.65), V(K[0] - 1.2, 0.95, K[2] + 3.75)), M.wood);
    for (const dx of [-3.1, -1.3]) b.add(boxGeo(V(K[0] + dx - 0.05, 0, K[2] + 3.25), V(K[0] + dx + 0.05, 0.42, K[2] + 3.65)), M.dark);
    // ---- Las Vegas (far east) ----
    const Vg = VEGAS;
    b.add(quadUp(Vg[0] - 160, Vg[0] + 160, Vg[2] - 160, Vg[2] + 160, 40, 40, 0.004), M.sand);
    b.add(boxGeo(V(Vg[0] - 16, -0.02, Vg[2] - 20), V(Vg[0] + 18, 0.12, Vg[2] + 10), 3), M.deck);
    b.add(quadUp(Vg[0] - 5, Vg[0] + 9, Vg[2] - 4.5, Vg[2] + 3.5, 2, 1.2, 0.08), M.pool);
    b.add(boxGeo(V(Vg[0] - 5.3, 0.0, Vg[2] - 4.8), V(Vg[0] + 9.3, 0.18, Vg[2] - 4.5)), M.white);
    b.add(boxGeo(V(Vg[0] - 5.3, 0.0, Vg[2] + 3.5), V(Vg[0] + 9.3, 0.18, Vg[2] + 3.8)), M.white);
    for (let i = 0; i < 6; i++) {
      const lx = Vg[0] - 8 + i * 3.2, lz = Vg[2] - 16.5;
      b.add(boxGeo(V(lx - 0.35, 0.12, lz - 1.0), V(lx + 0.35, 0.42, lz + 1.0)), M.white);
      b.add(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6).translate(lx + 1.4, 1.32, lz), M.white);
      const cone = new THREE.ConeGeometry(1.35, 0.6, 8, 1, true).translate(lx + 1.4, 2.6, lz);
      b.add(cone, i % 2 ? M.stripeR : M.stripeW);
    }
    for (let i = 0; i < 8; i++) {
      const px = Vg[0] - 14 + i * 4.2, pz = Vg[2] + (i % 2 ? 7.5 : -14.5);
      b.add(new THREE.CylinderGeometry(0.16, 0.26, 7.5, 8).translate(px, 3.75, pz), M.trunk);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2, leaf = new THREE.PlaneGeometry(3.2, 0.7);
        leaf.translate(1.6, 0, 0); leaf.rotateX(Math.PI / 2); leaf.rotateZ(-0.45); leaf.rotateY(a); leaf.translate(px, 7.5, pz);
        b.add(leaf, M.palm);
      }
    }
    b.build(R);

    // ---- the towers ----
    this.london = { x: TOWER.x, z: TOWER.zS, zN: TOWER.zN, h: TOWER.h, w0: TOWER.w0, w1: TOWER.w1, lean: 16, cav: 9 };
    this.vegas = { x: Vg[0], z: Vg[2] + 14, zN: Vg[2] + 40, h: 150, w0: 24, w1: 26, lean: 0, cav: 10 };
    for (const [p, face, rest] of [[this.london, M.glassS, M.glass], [this.vegas, M.glassV, M.glassV]] as const) {
      const g = towerGeos(p);
      for (const [geo, mat] of [[g.south, face], [g.north, rest], [g.east, rest], [g.west, rest], [g.roof, M.roofTop]] as const) {
        const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; R.add(m);
      }
    }
    // sky garden box on the London roof
    const sg = new THREE.Mesh(boxGeo(V(-18, TOWER.h, TOWER.zS + 4), V(18, TOWER.h + 6, TOWER.zN - 4), 6), M.glassS); sg.castShadow = true; R.add(sg);
    // sunshade fins (horizontal louvres across the upper south face), shown after shot 15's bolts
    const finM = lam("fin", () => ({ color: "#d9dee6" }));
    for (let k = 0; k < 14; k++) {
      const v = 0.36 + k * 0.035;
      const fin = new THREE.Group();
      const pts: THREE.Vector3[] = []; for (let i = 0; i <= 16; i++) pts.push(southPt(this.london, -1 + i / 8, v));
      for (let i = 0; i < 16; i++) {
        const a = pts[i], c = pts[i + 1], s = new THREE.Mesh(new THREE.BoxGeometry(1, 0.45, 2.6), finM);
        s.position.copy(a).add(c).multiplyScalar(0.5).add(V(0, 0, -1.3));
        s.scale.x = a.distanceTo(c) + 0.05; s.rotation.y = -Math.atan2(c.z - a.z, c.x - a.x);
        s.castShadow = true; fin.add(s);
      }
      fin.userData.k = k; this.fins.add(fin);
    }
    R.add(this.fins);

    // ---- the Jaguar ----
    const car = new THREE.Group();
    const paint = twoTone(new THREE.MeshPhongMaterial({ color: "#1f5a3a", specular: "#c8e0d0", shininess: 70 }), 0.15);
    const bodyG = new THREE.BoxGeometry(5.0, 0.58, 1.9, 40, 4, 8); bodyG.translate(0, 0.62, 0);
    this.carBody = new THREE.Mesh(bodyG, paint); this.carBase = (bodyG.attributes.position.array as Float32Array).slice();
    const cabG = new THREE.BoxGeometry(2.5, 0.52, 1.66, 4, 1, 2); cabG.translate(0.15, 1.17, 0);
    const cp = cabG.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) if (cp.getY(i) > 1.2) { cp.setX(i, cp.getX(i) * 0.78 + 0.05); cp.setZ(i, cp.getZ(i) * 0.9); }
    cabG.computeVertexNormals();
    const cab = new THREE.Mesh(cabG, lam("carWin#1f5a3a", () => ({ map: carWin("#1f5a3a") })));
    car.add(this.carBody, cab);
    const tyre = lam("tyre", () => ({ color: "#26242a" }));
    for (const wx of [-1.6, 1.6]) for (const wz of [-0.86, 0.86]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 18).rotateX(Math.PI / 2), tyre); w.position.set(wx, 0.36, wz); car.add(w);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.28, 12).rotateX(Math.PI / 2), M.steel); hub.position.set(wx, 0.36, wz); car.add(hub);
    }
    for (const bx of [-2.55, 2.55]) { const bp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.86), M.steel); bp.position.set(bx, 0.45, 0); car.add(bp); }
    for (const hz of [-0.6, 0.6]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 14).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.55, 1.3) }));
      hl.position.set(-2.52, 0.72, hz); car.add(hl);
    }
    // wing mirror on the tower-facing (+z) side, pivoting at the door
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.2), paint); arm.position.set(0, 0, -0.1);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.19, 0.32), paint); housing.position.set(0.02, 0.02, -0.32);
    const glassM = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.15), M.steel); glassM.position.set(0.15, 0.02, -0.32); glassM.rotation.y = Math.PI / 2;
    this.mirror.add(arm, housing, glassM); this.mirror.position.set(-0.85, 1.0, -0.92); car.add(this.mirror);
    // the bonnet badge (leaping cat: a stretched chrome blob) + grille disc
    const cat = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), M.steel); cat.scale.set(1.8, 0.55, 0.4);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16).rotateZ(Math.PI / 2), M.steel); disc.position.set(-0.08, -0.22, 0);
    this.badge.add(cat, disc); this.badge.position.set(-2.42, 0.96, 0); car.add(this.badge);
    car.position.set(...CAR);
    car.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    R.add(car);

    // ---- the sunbeam: soft additive cones from the face to the hot spot, and a glowing disc ----
    const beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.85, 0.55), transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 2.2, 1, 16, 1, true).translate(0, 0.5, 0), beamM);
      m.layers.set(NOINK); m.frustumCulled = false; this.beams.push(m); R.add(m);
    }
    const gm = new THREE.MeshBasicMaterial({ map: glowTex(), color: new THREE.Color(1.0, 0.82, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), gm);
    this.glow2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), gm);
    for (const g2 of [this.glow, this.glow2]) { g2.layers.set(NOINK); g2.renderOrder = 2; R.add(g2); }
    // explanation rays (shot 12): thin glowing rods
    const rayM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.6, 1.2), fog: false });
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1).translate(0, 0.5, 0), rayM);
      m.layers.set(NOINK); m.frustumCulled = false; m.visible = false; this.rays.push(m); R.add(m);
    }
  }

  /** sample points on a tower's concave face that feed the beam */
  private facePts(p: TowerP) {
    const out: THREE.Vector3[] = [];
    for (const v of [0.4, 0.55, 0.7]) for (const u of [-0.55, 0, 0.55]) out.push(southPt(p, u, v));
    return out;
  }

  /** camera-relative sun, frozen per shot (template rule) */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 140);
    this.sun.position.copy(focus).addScaledVector(sunDir, 400); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) {
      const { a, d, y } = m.userData as { a: number; d: number; y: number };
      m.position.set(cam.position.x + Math.cos(a) * d, y, cam.position.z + Math.sin(a) * d);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
    }
    // ---- the car ----
    const cs = carState(id, f);
    this.mirror.rotation.set(0, 0, 0);
    this.mirror.rotation.x = -cs.mirror * 1.45; this.mirror.scale.set(1 - 0.15 * cs.mirror, 1 + 0.9 * cs.mirror, 1 - 0.25 * cs.mirror);
    this.badge.rotation.set(0, 0, cs.badge * 0.6); this.badge.scale.set(1 + 0.3 * cs.badge, 1 - 0.4 * cs.badge, 1 + 0.4 * cs.badge);
    const pos = this.carBody.geometry.attributes.position as THREE.BufferAttribute, B = this.carBase;
    for (let i = 0; i < pos.count; i++) {
      const x = B[i * 3], y = B[i * 3 + 1], z = B[i * 3 + 2];
      const side = smooth((-z - 0.2) / 0.75), up = smooth((y - 0.35) / 0.55), bump = Math.exp(-((x + 0.4) ** 2) / 2.2);
      const k = cs.panels * side * up * bump;
      pos.setXYZ(i, x, y - 0.18 * k + 0.03 * k * Math.sin(x * 7), z - 0.12 * k * (0.6 + 0.4 * Math.sin(x * 5 + 1)));
    }
    pos.needsUpdate = true; this.carBody.geometry.computeVertexNormals();
    // ---- sunshade fins ----
    const fk = finsAt(id, f);
    this.fins.children.forEach((g) => { g.visible = fk > 0 && (g.userData.k as number) < Math.round(14 * fk); });
    // ---- the beam ----
    const hot = hotAt(id), inVegas = id === 17;
    const src = this.facePts(inVegas ? this.vegas : this.london);
    const showBeam = !!hot && id !== 12 && fk === 0 || (inVegas && !!hot);
    this.beams.forEach((m, i) => {
      m.visible = showBeam && i < src.length;
      if (!m.visible || !hot) return;
      const H = V(hot[0] + (i % 3 - 1) * 0.15, hot[1], hot[2] + (Math.floor(i / 3) - 1) * 0.12);
      between(m, H, src[i]);
    });
    const gl = [this.glow, this.glow2];
    gl.forEach((g2) => (g2.visible = false));
    if (hot && id !== 12 && id !== 8 && id !== 9) {
      const pulse = 1 + 0.06 * Math.sin(t * 9);
      this.glow.visible = true; this.glow.position.set(hot[0], hot[1] + 0.02, hot[2]); this.glow.scale.set(2.0 * pulse, 1, 1.5 * pulse);
      if (id === 7) { this.glow2.visible = true; this.glow2.position.set(hot7b[0], 0.04, hot7b[2]); this.glow2.scale.set(2.4 * pulse, 1, 1.8 * pulse); }
    }
    // ---- explanation rays (shot 12) ----
    const [rf, rc] = raysAt(id, f);
    this.rays.forEach((m) => (m.visible = false));
    if (id === 12) {
      let ri = 0;
      const seg = (a: THREE.Vector3, bb: THREE.Vector3, k: number, rad: number) => {
        if (k <= 0 || ri >= this.rays.length) return;
        const m = this.rays[ri++]; m.visible = true;
        between(m, a, a.clone().lerp(bb, Math.min(1, k)));
        m.scale.x = m.scale.z = rad;
      };
      const sunIn = V(-0.25, 0.75, -0.62).normalize(); // toward the sun (south, high)
      if (f < 1391) {
        const fw = FLATWALL;
        for (let i = 0; i < 6; i++) {
          const P = V(fw.x - 14 + i * 5.6, 10 + (i % 3) * 9, fw.z);
          const out = V(-sunIn.x, sunIn.y, sunIn.z); // mirror in the wall plane (normal -z): flips z of the incoming direction
          const inc = sunIn.clone(); inc.z = sunIn.z; // from the sun side (z < wall)
          seg(P.clone().addScaledVector(inc, 70), P, rf * 2, 0.35);
          seg(P, P.clone().addScaledVector(V(out.x, out.y, -Math.abs(out.z)).normalize(), 55), rf * 2 - 1, 0.35);
        }
      } else {
        const H = V(CAR[0] - 0.4, 0.05, CAR[2] - 1.3);
        for (let i = 0; i < 12; i++) {
          const u = -0.75 + (i % 4) * 0.5, v = 0.38 + Math.floor(i / 4) * 0.16, P = southPt(this.london, u, v);
          seg(P.clone().addScaledVector(sunIn, 90), P, rc * 2, 0.5);
          seg(P, H, rc * 2 - 1, 0.5);
        }
      }
    }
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
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
