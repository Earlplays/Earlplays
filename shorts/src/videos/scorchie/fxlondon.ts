// Flat 2D effect cards for the Walkie-Scorchie short, in the same plum-ink style as toon.ts (Pen API).
// Every drawing works in its own canvas units (the canvas transform scales it); none of them carries text.
import { Pen, INK, mix } from "./toon";

type P2 = [number, number];
const ring = (cx: number, cy: number, rx: number, ry: number, n = 40, wob = 0, seed = 1): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, w = 1 + wob * Math.sin(a * 3 + seed) * Math.cos(a * 2 + seed * 1.7);
    return [cx + rx * w * Math.cos(a), cy + ry * w * Math.sin(a)] as P2;
  });

/** frying pan seen from above-ish (600 x 400): u = 0 empty, 0.2 egg dropped (clear white), 1 fried (white, brown lace) */
export const fxPan = (p: Pen, u: number) => {
  p.ol = 10;
  p.band([[300, 210], [590, 250]], "#2b2b33", 34, 8, "round");               // handle
  p.ell(300, 210, 230, 150, "#3a3a44");                                         // rim
  p.ell(300, 214, 196, 124, "#55555f", 0);                                      // pan floor
  p.ell(270, 190, 120, 60, "#6b6b77", 0);                                       // sheen
  if (u > 0.15) {
    const k = Math.min(1, (u - 0.15) / 0.85);
    const white = mix("#e9eef0", "#ffffff", k);
    p.poly(ring(300, 220, 120, 80, 48, 0.12, 3), white, 6);
    if (k > 0.4) p.clip(ring(300, 220, 120, 80, 48, 0.12, 3), () => { p.ell(300, 220, 128, 86, null, 0); p.g.globalAlpha = (k - 0.4) * 0.9; p.inkRing(ring(300, 220, 112, 74, 48, 0.12, 3), 14, 0.5, 0.4, "#c98a3c"); p.g.globalAlpha = 1; });
    p.ell(312, 212, 44, 36, "#ffb51f", 6);                                       // yolk
    p.ell(300, 200, 14, 9, "#ffe39a", 0);                                        // yolk shine
  }
  if (u > 0.3) for (let i = 0; i < 6; i++) {                                     // sizzle ticks
    const a = (i / 6) * Math.PI * 2 + u * 7, r = 150 + 18 * Math.sin(u * 40 + i);
    p.stroke([[300 + r * Math.cos(a), 210 + 0.62 * r * Math.sin(a)], [300 + (r + 26) * Math.cos(a), 210 + 0.62 * (r + 26) * Math.sin(a)]], 7, "#ffffff");
  }
};

/** cracking egg in a hand-less arc (300 x 300): s = 0 whole .. 1 split with the yolk dropping */
export const fxEgg = (p: Pen, s: number) => {
  p.ol = 9;
  if (s < 0.3) { p.ell(150, 150, 70, 92, "#fbf3e4"); p.ell(128, 120, 18, 26, "#ffffff", 0); return; }
  const o = 40 * Math.min(1, s);
  p.poly([[80 - o, 150], [100 - o, 220], [150 - o, 240], [150 - o, 160], [130 - o, 170], [115 - o, 150]], "#fbf3e4");
  p.poly([[220 + o, 150], [200 + o, 220], [150 + o, 240], [150 + o, 160], [170 + o, 172], [185 + o, 150]], "#fbf3e4");
  p.ell(150, 200 + 60 * s, 26, 22, "#ffb51f", 6);
};

/** thermometer (220 x 900): level 0..1 fills the red column; no numbers, just ticks */
export const fxThermo = (p: Pen, level: number) => {
  p.ol = 10;
  p.poly([[70, 80], [150, 80], [150, 700], [70, 700]], "#f4f6f8");
  p.ell(110, 80, 40, 40, "#f4f6f8", 0, 180, 360);
  p.ell(110, 770, 80, 80, "#e2332f");
  const top = 700 - level * 600;
  p.poly([[92, top], [128, top], [128, 720], [92, 720]], "#e2332f", 0);
  for (let i = 0; i < 9; i++) p.stroke([[150, 140 + i * 64], [125, 140 + i * 64]], 6);
  p.ell(85, 740, 18, 26, "#ff8f80", 0);
};

/** heat shimmer: three wavy lines (300 x 400), phase animates */
export const fxShimmer = (p: Pen, ph: number) => {
  for (let k = 0; k < 3; k++) {
    const pts: P2[] = [];
    for (let i = 0; i <= 20; i++) pts.push([70 + k * 80 + 16 * Math.sin(i * 0.9 + ph * 6 + k), 360 - i * 16]);
    p.stroke(pts, 10, "#fff1c4");
  }
};

/** magnifying glass (400 x 700), lens toward the top */
export const fxMagnifier = (p: Pen) => {
  p.ol = 12;
  p.band([[200, 330], [200, 660]], "#8c4b2a", 44, 10, "round");
  p.ell(200, 180, 150, 150, "#c9d3da");
  p.ell(200, 180, 120, 120, "#dff1fb", 8);
  p.ell(160, 140, 40, 28, "#ffffff", 0, 0, 360, -0.6);
};

/** a leaf (500 x 300) with a burn hole growing (b 0..1) */
export const fxLeaf = (p: Pen, b: number) => {
  p.ol = 10;
  const pts: P2[] = [];
  for (let i = 0; i <= 30; i++) { const t = i / 30, a = t * Math.PI; pts.push([40 + 420 * t, 150 - 110 * Math.sin(a)]); }
  for (let i = 30; i >= 0; i--) { const t = i / 30, a = t * Math.PI; pts.push([40 + 420 * t, 150 + 90 * Math.sin(a)]); }
  p.poly(pts, "#6fb34f");
  p.stroke([[40, 150], [450, 150]], 8, "#4f8a3a");
  for (let i = 1; i < 5; i++) { p.stroke([[60 + i * 80, 150], [100 + i * 80, 90]], 6, "#4f8a3a"); p.stroke([[60 + i * 80, 150], [100 + i * 80, 205]], 6, "#4f8a3a"); }
  if (b > 0) {
    p.ell(290, 150, 70 * b + 6, 50 * b + 5, "#2a1a14", 0);
    p.ell(290, 150, 60 * b + 3, 42 * b + 3, "#141010", 0);
    p.ell(290, 150, 14, 14, "#ffe7a0", 0);
  }
};

/** the burning dot of focused light (200 x 200), glows */
export const fxSpot = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(100, 100, 0, 100, 100, 100);
  gr.addColorStop(0, "rgba(255,255,240,1)"); gr.addColorStop(0.25, "rgba(255,240,170,0.95)"); gr.addColorStop(1, "rgba(255,200,90,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 200, 200);
};

/** smoke wisp (300 x 500), rising, t animates 0..1 */
export const fxWisp = (p: Pen, t: number) => {
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = (t + k / 3) % 1, y = 440 - u * 380, r = 40 + u * 80, x = 150 + 40 * Math.sin(u * 6 + k);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const a = 0.5 * (1 - u) * Math.min(1, u * 5);
    gr.addColorStop(0, `rgba(236,232,242,${a})`); gr.addColorStop(0.6, `rgba(214,210,224,${a * 0.6})`); gr.addColorStop(1, "rgba(214,210,224,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
};

/** a bicycle in side view (900 x 560), seat blisters with b 0..1 */
export const fxBike = (p: Pen, b: number, col = "#2f6fb5") => {
  p.ol = 9;
  const wl: P2 = [210, 400], wr: P2 = [690, 400];
  for (const w of [wl, wr]) { p.ell(w[0], w[1], 150, 150, null, 22); p.ell(w[0], w[1], 130, 130, null, 4); p.ell(w[0], w[1], 18, 18, "#cfd3d8", 6); }
  const bb: P2 = [430, 410], st: P2 = [380, 210], hd: P2 = [620, 200];
  for (const [a, c] of [[wl, bb], [bb, st], [st, wl], [st, hd], [bb, hd], [hd, wr]] as [P2, P2][]) p.band([a, c], col, 22, 6, "round");
  p.band([[620, 200], [640, 140], [700, 130]], "#3a3a44", 16, 6, "round");   // bars
  p.band([[380, 210], [370, 170]], "#3a3a44", 16, 6);                         // seat post
  // saddle, bubbling
  const sp: P2[] = [[300, 165], [430, 150], [450, 168], [420, 182], [310, 182]];
  p.poly(sp, mix("#3b2b2b", "#5a3030", b));
  if (b > 0.05) for (let i = 0; i < 5; i++) {
    const r = (8 + 14 * b) * (0.6 + 0.4 * Math.sin(i * 2.1)), x = 320 + i * 25;
    p.ell(x, 160 - r * 0.5, r, r * 0.8, "#6a3a3a", 5);
    p.ell(x - r * 0.3, 160 - r * 0.8, r * 0.3, r * 0.25, "#9a6060", 0);
  }
};

/** a doormat / carpet strip (600 x 300) seen from above, with scorch marks s 0..1 */
export const fxMat = (p: Pen, s: number) => {
  p.ol = 10;
  p.poly([[30, 40], [570, 40], [570, 260], [30, 260]], "#b8463c");
  p.poly([[60, 70], [540, 70], [540, 230], [60, 230]], null, 6);
  for (let i = 0; i < 7; i++) p.stroke([[90 + i * 70, 90], [90 + i * 70, 210]], 6, "#d9725f");
  if (s > 0) { p.ell(300, 150, 150 * s, 80 * s, "#2b1814", 0); p.ell(300, 150, 90 * s, 50 * s, "#160c0a", 0); }
};

/** a fan of banknotes (500 x 360), no text: just a portrait oval and a border */
export const fxMoney = (p: Pen) => {
  p.ol = 8;
  for (let i = 0; i < 4; i++) {
    p.rot = [(-0.35 + i * 0.22), 250, 330];
    p.poly([[90, 90], [410, 90], [410, 250], [90, 250]], i % 2 ? "#a3c28a" : "#c9a0d8");
    p.poly([[110, 110], [390, 110], [390, 230], [110, 230]], null, 4);
    p.ell(170, 170, 40, 46, "#ffffff", 4);
    p.rot = null;
  }
};

/** paint drips (300 x 400) in the car colour, length l 0..1 */
export const fxDrip = (p: Pen, l: number, col: string) => {
  p.ol = 8;
  for (let k = 0; k < 3; k++) {
    const x = 60 + k * 90, len = (90 + 150 * Math.sin(k * 2.3 + 1) ** 2) * l;
    p.poly([[x - 26, 0], [x + 26, 0], [x + 14, len], [x, len + 26], [x - 14, len]], col);
    p.ell(x - 6, 30, 6, 18, "#ffffff", 0);
  }
};

/** sweat drops (200 x 200) */
export const fxSweat = (p: Pen) => {
  p.ol = 7;
  for (const [x, y, s] of [[60, 70, 1], [140, 110, 0.75]] as const)
    p.poly([[x, y - 40 * s], [x + 22 * s, y + 6 * s], [x, y + 26 * s], [x - 22 * s, y + 6 * s]], "#9fd8ff");
};

export { INK };
