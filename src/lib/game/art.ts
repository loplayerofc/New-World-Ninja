// Arte procedural em pixel art (tudo gerado em canvas, sem imagens externas).
// Tiles: 32x32. Personagens: células de 32x32. O renderizador amplia com vizinho-mais-próximo.
import { FAM } from "./world";

export type Cv = HTMLCanvasElement;
export const TS = 32;

export function mk(w: number, h: number): [Cv, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
const cl = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
export function shade(hex: string, f: number): string {
  const [r, g, b] = rgb(hex);
  return `rgb(${cl(r * f)},${cl(g * f)},${cl(b * f)})`;
}
export function mix(a: string, b: string, t: number): string {
  const A = rgb(a);
  const B = rgb(b);
  return `rgb(${cl(A[0] + (B[0] - A[0]) * t)},${cl(A[1] + (B[1] - A[1]) * t)},${cl(A[2] + (B[2] - A[2]) * t)})`;
}
function px(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

// ---------------------------------------------------------------------------------------
// TERRENO
// ---------------------------------------------------------------------------------------
const GROUND_PAL: Record<number, string[]> = {
  [FAM.GRASS]: ["#3c7032", "#3f7334", "#427637", "#46793a"],
  [FAM.DIRT]: ["#8a6942", "#8f6e47", "#94734b", "#99784f"],
  [FAM.STONE]: ["#625f68", "#6c6972", "#77747d", "#827f88"],
  [FAM.WATER]: ["#1d4a96", "#2253a2", "#285eb0", "#306bbd"],
  [FAM.SAND]: ["#c4ad78", "#cfb983", "#d9c48e", "#e3cf9b"],
  [FAM.SNOW]: ["#cfdeee", "#dae7f4", "#e5eff9", "#f0f7fd"],
  [FAM.WOOD]: ["#7a4f30", "#7f5434", "#845938", "#895e3c"],
  [FAM.BRICK]: ["#74392c", "#80423a", "#8c4a3a", "#9a5640"],
  [FAM.LAVA]: ["#c23a16", "#d24a1a", "#e05a20", "#ee6a26"],
  [FAM.VOID]: ["#05060a", "#05060a", "#05060a", "#05060a"],
};

function paintGround(g: CanvasRenderingContext2D, fam: number, shadeIdx: number, variant: number, frame = 0) {
  const R = rng(fam * 1000 + shadeIdx * 100 + variant * 7 + 13);
  const base = GROUND_PAL[fam][shadeIdx];
  px(g, 0, 0, TS, TS, base);
  const dark = shade(base, 0.82);
  const light = shade(base, 1.16);
  if (fam === FAM.GRASS) {
    for (let i = 0; i < 160; i++) px(g, (R() * TS) | 0, (R() * TS) | 0, 1, 1, R() < 0.5 ? dark : light);
    for (let i = 0; i < 12; i++) {
      const x = (R() * 30) | 0;
      const y = 2 + ((R() * 28) | 0);
      px(g, x, y, 1, 2, shade(base, 1.3));
      px(g, x, y - 1, 1, 1, shade(base, 1.45));
    }
    for (let i = 0; i < 5; i++) px(g, (R() * 30) | 0, (R() * 30) | 0, 2, 2, shade(base, 0.7));
  } else if (fam === FAM.DIRT) {
    for (let i = 0; i < 140; i++) px(g, (R() * TS) | 0, (R() * TS) | 0, 1, 1, R() < 0.55 ? dark : light);
    for (let i = 0; i < 6; i++) {
      const x = (R() * 28) | 0;
      const y = (R() * 28) | 0;
      px(g, x, y + 1, 2, 1, shade(base, 0.6));
      px(g, x, y, 2, 1, mix(base, "#cdb89a", 0.55));
    }
    for (let i = 0; i < 4; i++) px(g, (R() * 30) | 0, (R() * 30) | 0, 2, 1, shade(base, 0.7));
  } else if (fam === FAM.STONE) {
    const mortar = shade(base, 0.55);
    let y = 0;
    let row = 0;
    while (y < TS) {
      const hgt = 7 + ((R() * 3) | 0);
      let x = row % 2 ? -4 : 0;
      while (x < TS) {
        const wd = 8 + ((R() * 6) | 0);
        const tone = shade(base, 0.9 + R() * 0.25);
        px(g, x + 1, y + 1, wd - 1, hgt - 1, tone);
        px(g, x + 1, y + 1, wd - 1, 1, shade(base, 1.28));
        px(g, x + 1, y + 1, 1, hgt - 1, shade(base, 1.18));
        px(g, x + 1, y + hgt - 1, wd - 1, 1, shade(base, 0.78));
        x += wd;
      }
      px(g, 0, y, TS, 1, mortar);
      y += hgt;
      row++;
    }
    for (let i = 0; i < 40; i++) px(g, (R() * TS) | 0, (R() * TS) | 0, 1, 1, R() < 0.5 ? dark : light);
  } else if (fam === FAM.WATER) {
    for (let i = 0; i < 60; i++) px(g, (R() * TS) | 0, (R() * TS) | 0, 1, 1, R() < 0.5 ? dark : shade(base, 1.1));
    for (let l = 0; l < 4; l++) {
      const y0 = 3 + l * 8 + (variant % 2) * 2;
      const off = (frame * 4 + l * 5 + variant * 3) % TS;
      for (let x = 0; x < 12; x++) {
        const xx = (off + x) % TS;
        const yy = y0 + (x % 6 < 3 ? 0 : 1);
        px(g, xx, yy, 1, 1, shade(base, 1.45));
      }
    }
    if (frame % 2 === 0) for (let i = 0; i < 3; i++) px(g, (R() * 30) | 0, (R() * 30) | 0, 1, 1, "#cfe8ff");
  } else if (fam === FAM.SAND) {
    for (let i = 0; i < 120; i++) px(g, (R() * TS) | 0, (R() * TS) | 0, 1, 1, R() < 0.5 ? dark : light);
    for (let l = 0; l < 3; l++) {
      const y0 = 5 + l * 10 + ((R() * 3) | 0);
      for (let x = 0; x < TS; x++) if ((x + variant) % 7 < 4) px(g, x, y0 + ((x / 5) | 0) % 2, 1, 1, shade(base, 0.88));
    }
  } else if (fam === FAM.SNOW) {
    for (let i = 0; i < 6; i++) {
      const x = (R() * 24) | 0;
      const y = (R() * 26) | 0;
      px(g, x, y + 1, 6, 2, "#b9cfe6");
      px(g, x + 1, y, 4, 1, "#c6d9ec");
    }
    for (let i = 0; i < 30; i++) px(g, (R() * TS) | 0, (R() * TS) | 0, 1, 1, "#ffffff");
    for (let i = 0; i < 40; i++) px(g, (R() * TS) | 0, (R() * TS) | 0, 1, 1, shade(base, 0.93));
  } else if (fam === FAM.WOOD) {
    for (let y = 0; y < TS; y += 8) {
      px(g, 0, y, TS, 7, shade(base, 0.95 + R() * 0.12));
      px(g, 0, y + 7, TS, 1, shade(base, 0.5));
      px(g, 0, y, TS, 1, shade(base, 1.2));
      const seam = ((y / 8) * 11 + variant * 7) % 24;
      px(g, seam, y, 1, 8, shade(base, 0.55));
      for (let k = 0; k < 3; k++) px(g, (R() * 30) | 0, y + 2 + ((R() * 4) | 0), 4 + ((R() * 6) | 0), 1, shade(base, 0.82));
      px(g, seam + 2, y + 3, 1, 1, "#2a1a10");
    }
  } else if (fam === FAM.BRICK) {
    const mortar = "#3f2a26";
    px(g, 0, 0, TS, TS, mortar);
    for (let y = 0; y < TS; y += 8) {
      const off = (y / 8) % 2 ? 8 : 0;
      for (let x = -16; x < TS; x += 16) {
        const bx = x + off;
        px(g, bx + 1, y + 1, 15, 7, shade(base, 0.9 + R() * 0.25));
        px(g, bx + 1, y + 1, 15, 1, shade(base, 1.25));
      }
    }
  } else if (fam === FAM.LAVA) {
    for (let i = 0; i < 5; i++) px(g, (R() * 26) | 0, (R() * 26) | 0, 4 + ((R() * 4) | 0), 3 + ((R() * 3) | 0), "#3a1410");
    for (let i = 0; i < 40; i++) px(g, (R() * TS) | 0, (R() * TS) | 0, 1, 1, R() < 0.5 ? "#ffb030" : "#ffe070");
  }
}

function fringeCanvas(colors: string[], dir: number, seed: number, maxD = 5): Cv {
  const [c, g] = mk(TS, TS);
  const R = rng(seed);
  let d = 3;
  for (let i = 0; i < TS; i++) {
    d = Math.max(1, Math.min(maxD, d + (R() < 0.5 ? -1 : 1) * (R() < 0.6 ? 1 : 0)));
    for (let j = 0; j < d; j++) {
      const col = colors[j === d - 1 ? colors.length - 1 : (R() * (colors.length - 1)) | 0];
      let x = i;
      let y = j;
      if (dir === 1) { x = TS - 1 - j; y = i; }
      else if (dir === 2) { x = i; y = TS - 1 - j; }
      else if (dir === 3) { x = j; y = i; }
      px(g, x, y, 1, 1, col);
    }
  }
  return c;
}

// ---------------------------------------------------------------------------------------
// BLOCOS (casas, rochas) em visão oblíqua
// ---------------------------------------------------------------------------------------
export interface RoofPal { base: string; tile: string; dark: string; hi: string }
export const ROOFS: RoofPal[] = [
  { base: "#33505f", tile: "#4a6e80", dark: "#243a46", hi: "#6a93a6" },
  { base: "#9a4a2a", tile: "#bc6538", dark: "#6e301a", hi: "#e08a50" },
  { base: "#722a32", tile: "#963a44", dark: "#4e1c22", hi: "#b8565e" },
  { base: "#54402f", tile: "#725a42", dark: "#382a1e", hi: "#907458" },
];

function roofTop(g: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, pal: RoofPal, seed: number) {
  const R = rng(seed);
  px(g, x0, y0, w, h, pal.base);
  for (let r = 0; r * 4 < h; r++) {
    const off = r % 2 ? 4 : 0;
    for (let x = -8; x < w; x += 8) {
      const tx = x0 + x + off;
      const ty = y0 + r * 4;
      const tone = R() < 0.3 ? pal.base : pal.tile;
      const cw = Math.min(7, x0 + w - tx);
      const rw = tx < x0 ? 0 : cw;
      if (rw > 0) {
        px(g, tx, ty, rw, Math.min(3, y0 + h - ty), tone);
        px(g, tx, ty, rw, 1, pal.hi);
      }
      px(g, Math.max(x0, tx + 7), ty, 1, Math.min(4, y0 + h - ty), pal.dark);
    }
    px(g, x0, y0 + r * 4 + 3, w, 1, pal.dark);
  }
}

const PLASTER = ["#d8cbb0", "#cfc3a8", "#dccfb4", "#c8bba0"];

function houseFront(roofIdx: number, kind: number, seed: number): Cv {
  const [c, g] = mk(TS, TS);
  const pal = ROOFS[roofIdx];
  // beiral/telhado (14px)
  roofTop(g, 0, 0, TS, 12, pal, seed);
  px(g, 0, 11, TS, 2, pal.dark);
  px(g, 0, 10, TS, 1, pal.hi);
  px(g, 0, 13, TS, 1, "#1a1210"); // sombra
  // parede
  const plaster = PLASTER[kind % 4];
  px(g, 0, 14, TS, 18, plaster);
  px(g, 0, 14, TS, 2, shade(plaster, 0.78));
  px(g, 0, 28, TS, 4, "#6a6670");
  px(g, 0, 28, TS, 1, "#85818c");
  for (let x = 0; x < TS; x += 8) px(g, x, 29, 1, 3, "#4e4a54");
  // vigas
  px(g, 0, 14, 2, 14, "#5a3e28");
  px(g, TS - 2, 14, 2, 14, "#5a3e28");
  px(g, 0, 20, TS, 1, "#6a4a30");
  if (kind === 1) {
    // janela acesa
    px(g, 9, 17, 14, 10, "#3a2616");
    px(g, 10, 18, 12, 8, "#ffcf6a");
    px(g, 10, 18, 12, 2, "#ffe49a");
    px(g, 15, 18, 2, 8, "#3a2616");
    px(g, 10, 22, 12, 1, "#3a2616");
    px(g, 8, 27, 16, 1, "#4a3220");
  } else if (kind === 2) {
    // porta
    px(g, 11, 16, 10, 14, "#3a2616");
    px(g, 12, 17, 8, 13, "#7a4e2c");
    px(g, 15, 17, 2, 13, "#5a3820");
    px(g, 18, 24, 1, 2, "#e0c070");
    px(g, 9, 15, 14, 2, "#5a3e28");
    px(g, 13, 13, 6, 2, "#c43a2a"); // faixa vermelha
  } else if (kind === 3) {
    // fusuma / treliça
    for (let x = 6; x < 26; x += 4) px(g, x, 16, 1, 10, "#7a5a3a");
    px(g, 6, 16, 17, 1, "#7a5a3a");
    px(g, 6, 25, 17, 1, "#7a5a3a");
  } else {
    px(g, 12, 21, 8, 1, shade(plaster, 0.85));
  }
  return c;
}

function rockTop(variant: number): Cv {
  const [c, g] = mk(TS, TS);
  const R = rng(900 + variant);
  px(g, 0, 0, TS, TS, "#6f6a76");
  for (let i = 0; i < 70; i++) px(g, (R() * TS) | 0, (R() * TS) | 0, 1 + ((R() * 3) | 0), 1, R() < 0.5 ? "#5e5964" : "#87828f");
  for (let i = 0; i < 4; i++) {
    const x = (R() * 22) | 0;
    const y = (R() * 24) | 0;
    px(g, x, y, 8, 1, "#9b96a3");
    px(g, x, y + 1, 1, 5, "#8a8592");
    px(g, x + 1, y + 6, 8, 1, "#4d4953");
  }
  for (let i = 0; i < 6; i++) px(g, (R() * 30) | 0, (R() * 30) | 0, 2, 2, "#4f6a3a");
  return c;
}
function rockFront(variant: number): Cv {
  const [c, g] = mk(TS, TS);
  const R = rng(950 + variant);
  px(g, 0, 0, TS, 8, "#7d7885");
  px(g, 0, 7, TS, 1, "#5a5560");
  px(g, 0, 8, TS, 24, "#524e5a");
  for (let i = 0; i < 6; i++) {
    const x = (R() * 28) | 0;
    px(g, x, 9, 1, 8 + ((R() * 14) | 0), "#3e3a46");
    px(g, x + 1, 9, 1, 6 + ((R() * 8) | 0), "#625d6b");
  }
  for (let y = 12; y < 32; y += 6) px(g, 0, y, TS, 1, "#46424f");
  for (let i = 0; i < 40; i++) px(g, (R() * TS) | 0, 9 + ((R() * 22) | 0), 1, 1, R() < 0.5 ? "#433f4b" : "#6a6572");
  for (let i = 0; i < 3; i++) px(g, (R() * 28) | 0, 8 + ((R() * 6) | 0), 3, 2, "#4f6a3a");
  px(g, 0, 31, TS, 1, "#2e2b34");
  return c;
}
function sandTop(): Cv {
  const [c, g] = mk(TS, TS);
  const R = rng(777);
  px(g, 0, 0, TS, TS, "#c8a868");
  for (let y = 0; y < TS; y += 8) {
    px(g, 0, y, TS, 1, "#a8884a");
    for (let x = (y / 8) % 2 ? 4 : 0; x < TS; x += 8) px(g, x, y, 1, 8, "#a8884a");
  }
  for (let i = 0; i < 40; i++) px(g, (R() * TS) | 0, (R() * TS) | 0, 1, 1, "#dcc080");
  return c;
}
function sandFront(): Cv {
  const [c, g] = mk(TS, TS);
  px(g, 0, 0, TS, 8, "#d8b878");
  px(g, 0, 7, TS, 1, "#8e7040");
  px(g, 0, 8, TS, 24, "#b89658");
  for (let y = 12; y < 32; y += 6) px(g, 0, y, TS, 1, "#9a7c44");
  for (let y = 8; y < 32; y += 6) for (let x = ((y - 8) / 6) % 2 ? 6 : 0; x < TS; x += 12) px(g, x, y, 1, 6, "#9a7c44");
  px(g, 0, 31, TS, 1, "#6e5630");
  return c;
}

// ---------------------------------------------------------------------------------------
// ÁRVORES
// ---------------------------------------------------------------------------------------
export const TREE_W = 48;
export const TREE_H = 56;
type Circle = [number, number, number];

function leafTree(pal: string[], seed: number, circles: Circle[], trunk = "#5a3a22"): Cv {
  const [c, g] = mk(TREE_W, TREE_H);
  const R = rng(seed);
  // tronco
  px(g, 21, 38, 6, 16, trunk);
  px(g, 21, 38, 2, 16, shade(trunk, 1.35));
  px(g, 26, 38, 1, 16, shade(trunk, 0.6));
  px(g, 19, 51, 3, 3, trunk);
  px(g, 26, 51, 3, 3, trunk);
  px(g, 19, 53, 10, 1, "#2a1a10");
  const img = g.getImageData(0, 0, TREE_W, TREE_H);
  const d = img.data;
  for (let y = 0; y < TREE_H; y++) {
    for (let x = 0; x < TREE_W; x++) {
      let best = -1;
      let bestN = 9;
      for (let k = 0; k < circles.length; k++) {
        const [cx, cy, r] = circles[k];
        const n = Math.hypot(x - cx, (y - cy) * 1.05) / r;
        if (n < bestN) { bestN = n; best = k; }
      }
      if (best < 0 || bestN > 1) continue;
      const [cx, cy, r] = circles[best];
      let t = 0.5 + ((cx - x) / r) * 0.28 + ((cy - y) / r) * 0.42 + (R() - 0.5) * 0.34;
      t = Math.max(0, Math.min(0.999, t));
      if (bestN > 0.86) t *= 0.55; // borda mais escura
      const col = rgb(pal[Math.floor(t * pal.length)]);
      const o = (y * TREE_W + x) * 4;
      d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // sombra na base do tronco / copa
  return c;
}

function pineTree(pal: string[], snow: boolean, seed: number): Cv {
  const [c, g] = mk(TREE_W, TREE_H);
  const R = rng(seed);
  px(g, 22, 44, 4, 10, "#4a3020");
  px(g, 22, 44, 1, 10, "#6a4a30");
  const tiers: [number, number, number][] = [[24, 4, 11], [24, 14, 16], [24, 26, 21]]; // cx, topY, halfWidth at base
  for (const [cx, top, hw] of tiers) {
    const hgt = hw + 4;
    for (let r = 0; r < hgt; r++) {
      const half = Math.round((r / hgt) * hw) + 1;
      for (let x = -half; x <= half; x++) {
        const t = 0.5 + (-x / (hw + 1)) * 0.4 - (r / hgt) * 0.12 + (R() - 0.5) * 0.3;
        let col = pal[Math.max(0, Math.min(pal.length - 1, Math.floor(t * pal.length)))];
        if (snow && (r < hgt * 0.45 || R() < 0.12) && Math.abs(x) < half - 1) col = R() < 0.5 ? "#f4faff" : "#d6e6f4";
        px(g, cx + x, top + r, 1, 1, col);
      }
    }
    px(g, cx - hw - 1, top + hgt - 1, hw * 2 + 3, 1, pal[0]);
  }
  return c;
}

export const TREE_STYLES = ["green", "forest", "maple", "crimson", "sakura", "pine", "snowpine"] as const;
function bakeTrees(): Cv[] {
  const big: Circle[] = [[24, 22, 17], [13, 29, 11], [35, 29, 11], [24, 11, 11]];
  const wide: Circle[] = [[24, 24, 16], [11, 28, 11], [37, 28, 11], [17, 14, 11], [31, 14, 11]];
  const pals = {
    green: ["#1f4a28", "#2d6a34", "#3f8a42", "#63ad55"],
    forest: ["#12301c", "#1d4a29", "#2c6636", "#418448"],
    maple: ["#7a2a14", "#b8461c", "#e07a2a", "#ffb04a"],
    crimson: ["#4e1220", "#8a2030", "#c43c38", "#f27a5a"],
    sakura: ["#a04a6a", "#d27a9a", "#f0a8c0", "#ffd6e2"],
  };
  return [
    leafTree(pals.green, 11, big),
    leafTree(pals.forest, 12, wide),
    leafTree(pals.maple, 13, wide),
    leafTree(pals.crimson, 14, big),
    leafTree(pals.sakura, 15, big, "#4a3a3a"),
    pineTree(["#0f2e20", "#1a4a31", "#2a6644", "#418660"], false, 16),
    pineTree(["#0f2e20", "#1a4a31", "#2a6644", "#418660"], true, 17),
  ];
}

// ---------------------------------------------------------------------------------------
// DECORAÇÃO E PROPS
// ---------------------------------------------------------------------------------------
function bakeDecor(): Cv[] {
  const out: Cv[] = [];
  const mkd = (fn: (g: CanvasRenderingContext2D, R: () => number) => void, seed: number) => {
    const [c, g] = mk(TS, TS);
    fn(g, rng(seed));
    out.push(c);
  };
  mkd((g, R) => { for (let i = 0; i < 7; i++) { const x = 3 + ((R() * 26) | 0); const y = 6 + ((R() * 22) | 0); px(g, x, y, 1, 3, "#5aa04a"); px(g, x + 1, y + 1, 1, 2, "#74bc5e"); px(g, x - 1, y + 1, 1, 2, "#3e7a34"); } }, 1);
  const flower = (col: string, seed: number) => mkd((g, R) => { for (let i = 0; i < 5; i++) { const x = 3 + ((R() * 24) | 0); const y = 4 + ((R() * 22) | 0); px(g, x, y + 2, 1, 2, "#3e7a34"); px(g, x - 1, y, 3, 1, col); px(g, x, y - 1, 1, 3, col); px(g, x, y, 1, 1, "#ffe97a"); } }, seed);
  flower("#f4f4f4", 2);
  flower("#ff9ac0", 3);
  flower("#ffd84a", 4);
  mkd((g) => { px(g, 12, 20, 3, 4, "#e8dcc4"); px(g, 11, 17, 5, 3, "#c43a2a"); px(g, 12, 18, 1, 1, "#fff"); px(g, 14, 17, 1, 1, "#fff"); px(g, 19, 23, 2, 2, "#e8dcc4"); px(g, 18, 21, 4, 2, "#c43a2a"); }, 5);
  mkd((g, R) => { for (let i = 0; i < 5; i++) { const x = 3 + ((R() * 24) | 0); const y = 4 + ((R() * 24) | 0); px(g, x, y + 1, 3, 2, "#6a6670"); px(g, x, y, 3, 1, "#9a96a2"); px(g, x, y + 2, 3, 1, "#4a4650"); } }, 6);
  mkd((g, R) => { for (let i = 0; i < 6; i++) { const x = 3 + ((R() * 24) | 0); const y = 4 + ((R() * 24) | 0); px(g, x, y + 1, 2, 1, "#5a4028"); px(g, x, y, 2, 1, "#a8845a"); } }, 7);
  mkd((g, R) => { for (let i = 0; i < 9; i++) { const x = 2 + ((R() * 27) | 0); const y = 3 + ((R() * 25) | 0); const cols = ["#e0782a", "#c43c28", "#ffb04a", "#a8401c"]; px(g, x, y, 2, 1, cols[(R() * 4) | 0]); px(g, x + 1, y + 1, 1, 1, "#7a2a14"); } }, 8);
  return out;
}

function bakeLantern(lit: boolean): Cv {
  const [c, g] = mk(20, 40);
  px(g, 9, 14, 3, 25, "#3a2a1e");
  px(g, 9, 14, 1, 25, "#5a4430");
  px(g, 7, 37, 7, 2, "#3a3640");
  px(g, 5, 4, 11, 2, "#1c1816");
  px(g, 4, 3, 13, 1, "#1c1816");
  px(g, 5, 6, 11, 9, lit ? "#e0452e" : "#b03a2a");
  px(g, 7, 7, 7, 7, lit ? "#ffb04a" : "#e08a40");
  px(g, 9, 8, 3, 5, lit ? "#fff0b0" : "#ffd88a");
  px(g, 5, 11, 11, 1, "#8a2418");
  px(g, 5, 15, 11, 2, "#1c1816");
  px(g, 9, 17, 3, 3, "#c43a2a");
  px(g, 8, 20, 5, 1, "#c43a2a");
  return c;
}

// ---------------------------------------------------------------------------------------
// ATLAS
// ---------------------------------------------------------------------------------------
export interface Atlas {
  ground: Cv[][][]; // [fam][shade][variant]
  water: Cv[][]; // [frame][shade]
  fringe: Record<number, Cv[]>; // fam -> [N,E,S,W]
  foam: Cv[];
  bank: Cv[];
  houseTop: Cv[];
  houseFront: Cv[][]; // [roof][kind]
  rockTop: Cv[];
  rockFront: Cv[];
  sandTop: Cv;
  sandFront: Cv;
  trees: Cv[];
  decor: Cv[];
  lantern: Cv[];
}

// Luminance of WONSR ground DAT 106
const grassTexture = new Uint8Array([61,43,59,61,43,61,72,60,78,49,69,58,54,51,57,54,56,60,54,63,48,41,66,77,38,60,58,55,60,54,65,65,60,51,43,54,66,79,57,71,79,83,70,78,70,80,51,64,71,37,64,62,48,54,57,57,51,49,44,52,55,62,55,52,55,53,72,59,65,80,79,55,74,84,82,58,45,62,74,49,62,51,71,45,63,56,52,59,41,55,55,49,52,74,54,66,36,58,55,61,56,40,56,52,74,53,52,40,50,67,52,52,48,62,43,53,55,69,64,58,53,43,52,51,42,54,68,73,56,56,54,60,65,41,44,53,55,64,57,44,43,64,59,56,73,44,48,54,64,83,63,49,39,55,44,33,34,68,56,72,56,65,54,63,57,64,36,63,64,77,68,46,81,69,63,62,67,58,53,42,49,50,32,39,48,54,51,36,42,65,58,60,61,49,53,56,80,47,75,58,51,51,73,53,64,57,51,68,64,57,74,69,50,38,43,65,47,48,33,54,34,62,54,66,48,54,46,56,75,63,65,57,62,57,55,42,64,52,46,48,63,47,54,62,48,64,42,44,49,48,57,37,57,40,53,45,34,64,59,66,50,65,44,47,58,52,46,43,39,62,58,60,61,86,82,80,74,64,62,33,55,48,62,60,58,57,48,35,47,42,48,30,62,48,50,60,49,54,61,52,49,51,57,65,71,67,75,69,61,63,58,49,61,55,74,59,56,56,54,61,59,71,58,50,65,44,64,63,73,78,71,51,51,81,86,64,86,70,65,73,73,63,77,86,59,69,61,46,55,70,57,33,47,47,84,51,51,63,62,78,58,87,86,79,52,77,105,77,77,59,85,64,66,61,83,91,84,67,45,77,59,54,52,64,38,58,75,59,64,57,52,68,77,91,66,63,75,87,85,73,93,62,82,66,58,78,79,71,59,68,52,43,38,57,46,71,69,53,81,77,55,55,71,76,68,92,84,92,77,91,77,87,101,93,89,62,63,74,80,76,67,55,51,63,53,54,66,74,51,72,65,64,97,76,62,76,84,76,72,77,82,70,85,69,86,79,101,79,80,70,68,66,67,51,54,40,48,56,48,50,74,76,68,67,84,65,87,102,67,86,71,91,93,60,81,109,79,64,69,96,63,68,65,97,67,55,68,48,41,49,41,51,64,81,68,59,61,88,65,99,81,98,87,70,69,81,52,80,83,74,48,63,74,84,79,70,48,64,41,34,31,37,35,46,79,71,76,66,80,99,88,81,88,80,93,58,77,60,71,79,95,67,71,79,87,66,75,63,61,63,57,41,33,44,61,48,77,74,97,77,79,67,84,73,59,70,64,54,52,67,108,68,72,46,100,77,87,59,64,59,50,79,86,58,48,37,47,51,75,76,79,63,76,65,62,88,46,60,64,63,82,60,77,74,51,68,30,66,72,67,77,46,78,59,41,63,95,68,49,59,83,60,64,57,68,73,73,97,61,57,99,48,66,78,69,87,59,54,51,52,80,60,45,40,68,93,82,64,58,56,66,56,77,62,68,67,54,68,61,58,56,58,72,54,71,62,67,73,51,50,53,50,65,60,64,55,65,77,60,54,53,49,63,41,71,55,51,47,58,64,68,62,56,50,61,40,38,51,54,62,40,40,53,46,55,60,69,52,86,70,62,41,47,59,82,73,54,57,67,41,43,52,66,82,55,41,51,57,62,41,34,44,53,53,59,86,56,57,70,55,36,70,58,46,62,70,58,59,55,82,73,68,45,64,54,59,40,55,40,48,28,58,62,63,74,59,82,49,37,82,59,64,51,48,47,50,65,68,62,68,68,68,53,45,44,46,54,47,40,45,27,46,45,56,54,64,74,44,65,63,60,75,54,51,43,58,52,47,56,62,54,50,73,45,71,58,46,69,46,58,44,52,51,74,71,67,64,72,76,71,40,65,68,54,65,73,52,48,44,58,60,74,75,71,40,40,64,45,57,57,48,66,66,57,62,76,89,61,54,64,53,51,78,56,66,56,61,61,70,64,54,75,78,80,90,75,62,49,51,63,70,61,56,42,58,49,53,55,75,65,48,64,74,39,60,67,66,54,58,48,54,60,54,71,70,71,79,91,51,47,50,65,63,45,52,60,66,49,42,57,75,52,44,58,63,74,61,62,61,49,56,55,66,49,50,44,68,55,64,62,42,41,50,66,73,59,40,49,46,39,57,45,59,89,48,43,30,63,64,48,48,53,81,62,59,58,46,45,45,28,46,54,63,37,54,41,57,71,55,61,56,31,39,50,40,65,88,45,76,57,59,45,61,53,44,68,62,33,34,40,42,45,57,34]);
function textureGrass(g: CanvasRenderingContext2D, variant: number) {
  const pixels = g.getImageData(0, 0, TS, TS);
  for (let i = 0; i < TS * TS; i++) {
    const light = (grassTexture[(i + variant * 256) % 1024] - 65) * 0.55;
    for (let channel = 0; channel < 3; channel++) pixels.data[i*4+channel] += light;
  }
  g.putImageData(pixels, 0, 0);
}

export function createAtlas(): Atlas {
  const ground: Cv[][][] = [];
  for (let f = 0; f < 10; f++) {
    ground[f] = [];
    for (let s = 0; s < 4; s++) {
      ground[f][s] = [];
      for (let v = 0; v < 4; v++) {
        const [c, g] = mk(TS, TS);
        paintGround(g, f, s, v, 0);
        if (f === FAM.GRASS) textureGrass(g, v);
        ground[f][s][v] = c;
      }
    }
  }
  const water: Cv[][] = [];
  for (let fr = 0; fr < 4; fr++) {
    water[fr] = [];
    for (let s = 0; s < 4; s++) {
      const [c, g] = mk(TS, TS);
      paintGround(g, FAM.WATER, s, s, fr);
      water[fr][s] = c;
    }
  }
  const fringe: Record<number, Cv[]> = {
    [FAM.GRASS]: [0, 1, 2, 3].map((d) => fringeCanvas(["#3d7234", "#4a853b", "#5aa04a"], d, 100 + d, 5)),
    [FAM.SNOW]: [0, 1, 2, 3].map((d) => fringeCanvas(["#d8e6f4", "#eaf3fb", "#ffffff"], d, 200 + d, 5)),
    [FAM.SAND]: [0, 1, 2, 3].map((d) => fringeCanvas(["#cfb983", "#d9c48e", "#e3cf9b"], d, 300 + d, 4)),
    [FAM.DIRT]: [0, 1, 2, 3].map((d) => fringeCanvas(["#85643f", "#92704a", "#a07e54"], d, 400 + d, 4)),
  };
  const foam = [0, 1, 2, 3].map((d) => fringeCanvas(["rgba(210,235,255,0.45)", "rgba(235,248,255,0.75)"], d, 500 + d, 3));
  const bank = [0, 1, 2, 3].map((d) => fringeCanvas(["#2c2218", "#4a3a28", "#5a4632"], d, 600 + d, 3));

  const houseTop = ROOFS.map((p, i) => {
    const [c, g] = mk(TS, TS);
    roofTop(g, 0, 0, TS, TS, p, 40 + i);
    px(g, 0, 0, TS, 1, p.hi);
    return c;
  });
  const hf = ROOFS.map((_, r) => [0, 1, 2, 3].map((k) => houseFront(r, k, 60 + r * 7 + k)));

  return {
    ground,
    water,
    fringe,
    foam,
    bank,
    houseTop,
    houseFront: hf,
    rockTop: [rockTop(0), rockTop(1), rockTop(2), rockTop(3)],
    rockFront: [rockFront(0), rockFront(1), rockFront(2), rockFront(3)],
    sandTop: sandTop(),
    sandFront: sandFront(),
    trees: bakeTrees(),
    decor: bakeDecor(),
    lantern: [bakeLantern(false), bakeLantern(true)],
  };
}

// ---------------------------------------------------------------------------------------
// PERSONAGENS
// ---------------------------------------------------------------------------------------
export type Dir = 0 | 1 | 2 | 3; // 0 sul, 1 oeste, 2 leste, 3 norte
export const CELL = 32;

export interface HumanoidSpec {
  skin: string;
  hair: "curto" | "espetado" | "longo" | "none" | "pigtails" | "ponytail" | "bun" | "gravity";
  hairColor: string;
  eye: string;
  top: string;
  topDark: string;
  pants: string;
  shoes: string;
  belt: string;
  vest?: string;
  pads?: boolean;
  gloves?: string;
  bare?: boolean;
  headband?: string; // cor do pano
  plate?: boolean;
  mask?: string;
  hat?: "kasa" | "chef" | "kabuto" | "straw";
  scar?: boolean;
  mark?: string;
  robe?: string;
  robeTrim?: string;
  sword?: boolean;
  eyeCover?: boolean;
  mesh?: boolean;
  mustache?: boolean;
}

function drawHumanoid(g: CanvasRenderingContext2D, ox: number, oy: number, dir: "S" | "N" | "E", frame: number, s: HumanoidSpec) {
  const cx = ox + 16;
  const walk = frame === 1 || frame === 2;
  const cast = frame === 3;
  const by = walk ? -1 : 0;
  const sk = s.skin;
  const skDark = shade(sk, 0.82);
  const P = (x: number, y: number, w: number, h: number, c: string) => px(g, x, oy + y, w, h, c);
  const hairC = s.hairColor;
  const hairDark = shade(hairC, 0.7);
  const hairLight = shade(hairC, 1.25);
  const legL = frame === 1 ? 2 : 0; // pernas levantadas (encurtadas)
  const legR = frame === 2 ? 2 : 0;
  const armSwingL = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  const armSwingR = -armSwingL;

  if (dir === "S" || dir === "N") {
    const back = dir === "N";
    // robe/capa traseira
    if (s.robe) P(cx - 7, 14, 14, 17, shade(s.robe, 0.85));
    // pernas
    if (s.robe) {
      P(cx - 6, 24 + by, 12, 7, s.robe);
      P(cx - 6, 29, 12, 1, s.robeTrim ?? shade(s.robe, 0.7));
      P(cx - 1, 25, 1, 5, shade(s.robe, 0.7));
      P(cx - 3 - (legL ? 0 : 0), 30, 3, 1, s.shoes);
      P(cx + 1, 30, 3, 1, s.shoes);
    } else {
      P(cx - 4, 25, 4, 5 - legL, s.pants);
      P(cx, 25, 4, 5 - legR, s.pants);
      P(cx - 4, 25, 1, 5 - legL, shade(s.pants, 1.3));
      P(cx + 3, 25, 1, 5 - legR, shade(s.pants, 0.7));
      P(cx - 5, 29 - legL, 5, 2, s.shoes);
      P(cx, 29 - legR, 5, 2, s.shoes);
      P(cx - 5, 29 - legL, 5, 1, shade(s.shoes, 1.5));
      P(cx, 29 - legR, 5, 1, shade(s.shoes, 1.5));
    }
    // braços (atrás do tronco)
    const armCol = s.bare ? sk : s.top;
    const lAY = cast ? 11 : 16 + by + armSwingL;
    const rAY = cast ? 11 : 16 + by + armSwingR;
    if (cast) {
      P(cx - 9, 12, 4, 3, armCol);
      P(cx - 10, 11, 2, 3, s.gloves ?? sk);
      P(cx + 5, 12, 4, 3, armCol);
      P(cx + 8, 11, 2, 3, s.gloves ?? sk);
    } else {
      P(cx - 8, lAY, 3, 7, armCol);
      P(cx + 5, rAY, 3, 7, armCol);
      P(cx - 8, lAY, 1, 7, shade(armCol, 1.2));
      P(cx + 7, rAY, 1, 7, shade(armCol, 0.75));
      P(cx - 8, lAY + 6, 3, 3, s.gloves ?? sk);
      P(cx + 5, rAY + 6, 3, 3, s.gloves ?? sk);
      if (s.mesh) { P(cx - 8, lAY + 2, 3, 1, "#2a2a30"); P(cx + 5, rAY + 3, 3, 1, "#2a2a30"); }
      if (s.pads) { P(cx - 8, lAY - 1, 4, 3, s.vest ?? "#4a6a3a"); P(cx + 4, rAY - 1, 4, 3, s.vest ?? "#4a6a3a"); }
    }
    // tronco
    const tc = s.bare ? sk : s.top;
    P(cx - 5, 16 + by, 10, 9, tc);
    P(cx - 5, 16 + by, 1, 9, shade(tc, 1.18));
    P(cx + 4, 16 + by, 1, 9, shade(tc, 0.72));
    if (s.bare && !back) { P(cx - 4, 19 + by, 3, 1, skDark); P(cx + 1, 19 + by, 3, 1, skDark); P(cx, 20 + by, 1, 3, skDark); }
    if (s.mesh && !back) for (let i = 0; i < 4; i++) P(cx - 4, 17 + by + i * 2, 8, 1, "#2a2a30");
    if (s.vest) {
      P(cx - 5, 16 + by, 4, 9, s.vest);
      P(cx + 1, 16 + by, 4, 9, s.vest);
      P(cx - 5, 16 + by, 1, 9, shade(s.vest, 1.2));
      P(cx + 4, 16 + by, 1, 9, shade(s.vest, 0.7));
      if (!back) {
        P(cx - 4, 20 + by, 2, 2, shade(s.vest, 0.7));
        P(cx + 2, 20 + by, 2, 2, shade(s.vest, 0.7));
        P(cx - 1, 17 + by, 2, 8, s.topDark);
      } else {
        P(cx - 1, 16 + by, 2, 9, shade(s.vest, 0.85));
      }
    }
    if (!back && !s.vest && !s.bare) P(cx - 1, 16 + by, 2, 2, skDark);
    // cinto
    P(cx - 5, 23 + by, 10, 2, s.belt);
    P(cx - 1, 23 + by, 2, 2, "#d8c070");
    if (s.robe) { P(cx - 5, 16 + by, 10, 9, s.robe); P(cx - 1, 16 + by, 2, 9, s.robeTrim ?? "#c43a2a"); P(cx - 5, 23 + by, 10, 1, s.robeTrim ?? "#c43a2a"); }
    if (s.sword) { P(cx + 5, 9 + by, 2, 12, "#2a2630"); P(cx + 5, 7 + by, 2, 3, "#d8c070"); }
    // cabeça
    const hy = 4 + by;
    P(cx - 6, hy + 1, 12, 11, sk);
    P(cx - 5, hy, 10, 1, sk);
    P(cx - 5, hy + 12, 10, 1, sk);
    P(cx - 5, hy + 12, 10, 1, skDark);
    P(cx - 7, hy + 5, 1, 3, sk);
    P(cx + 6, hy + 5, 1, 3, sk);
    if (!back) {
      // olhos
      const ey = hy + 6;
      const eyes: [number, number][] = [[cx - 4, ey], [cx + 2, ey]];
      eyes.forEach(([ex, eyy], i) => {
        if (s.eyeCover && i === 0) return;
        P(ex, eyy, 3, 1, "#1a1a24");
        P(ex, eyy + 1, 3, 2, "#f4f4f4");
        P(ex + (i === 0 ? 1 : 0), eyy + 1, 2, 2, s.eye);
        P(ex + (i === 0 ? 1 : 0), eyy + 1, 1, 1, "#ffffff");
        P(ex + (i === 0 ? 2 : 1), eyy + 2, 1, 1, shade(s.eye, 0.5));
      });
      if (s.scar) P(cx - 3, hy + 9, 6, 1, "#9a5a4a");
      if (s.mask) {
        P(cx - 6, hy + 8, 12, 5, s.mask);
        P(cx - 6, hy + 8, 12, 1, shade(s.mask, 1.25));
        P(cx - 1, hy + 9, 2, 1, shade(s.mask, 0.7));
      } else {
        P(cx - 1, hy + 10, 2, 1, "#9a4a4a");
      }
      if (s.mustache) P(cx - 3, hy + 9, 6, 1, hairDark);
    } else {
      P(cx - 6, hy, 12, 12, hairC);
    }
    // cabelo
    const topY = hy - 2;
    P(cx - 7, topY + 1, 14, 5, hairC);
    P(cx - 6, topY, 12, 1, hairC);
    P(cx - 7, topY + 1, 14, 1, hairLight);
    if (s.hair === "curto") {
      if (!back) { P(cx - 7, hy + 4, 2, 5, hairC); P(cx + 5, hy + 4, 2, 5, hairC); P(cx - 5, hy + 4, 3, 1, hairC); P(cx + 1, hy + 4, 4, 1, hairC); P(cx - 1, hy + 4, 1, 1, hairDark); }
    } else if (s.hair === "espetado" || s.hair === "gravity") {
      const tall = s.hair === "gravity" ? 4 : 3;
      for (let i = 0; i < 5; i++) { const sx = cx - 6 + i * 3; P(sx, topY - tall + (i % 2), 2, tall + 1, hairC); P(sx, topY - tall + (i % 2), 1, 1, hairLight); }
      if (!back) { P(cx - 7, hy + 4, 2, 4, hairC); P(cx + 5, hy + 4, 2, 4, hairC); P(cx - 5, hy + 4, 2, 2, hairC); P(cx + 2, hy + 4, 3, 2, hairC); }
    } else if (s.hair === "longo") {
      P(cx - 8, hy + 2, 3, 18, hairC);
      P(cx + 5, hy + 2, 3, 18, hairC);
      P(cx - 8, hy + 2, 1, 18, hairLight);
      if (back) P(cx - 6, hy + 4, 12, 16, hairC);
      if (!back) { P(cx - 5, hy + 4, 4, 2, hairC); P(cx + 1, hy + 4, 4, 2, hairC); }
    } else if (s.hair === "pigtails") {
      P(cx - 9, hy + 2, 3, 15, hairC);
      P(cx + 6, hy + 2, 3, 15, hairC);
      P(cx - 9, hy + 6, 3, 1, "#c43a2a");
      P(cx + 6, hy + 6, 3, 1, "#c43a2a");
      if (!back) { P(cx - 6, hy + 4, 4, 2, hairC); P(cx + 2, hy + 4, 4, 2, hairC); }
    } else if (s.hair === "ponytail" || s.hair === "bun") {
      P(cx - 1, topY - 3, 3, 3, hairC);
      if (s.hair === "ponytail" && back) P(cx - 2, hy + 2, 4, 12, hairC);
      if (!back) { P(cx - 7, hy + 4, 2, 4, hairC); P(cx + 5, hy + 4, 2, 4, hairC); P(cx - 5, hy + 4, 4, 1, hairC); P(cx + 1, hy + 4, 4, 1, hairC); }
    }
    // testeira
    if (s.headband) {
      const by2 = hy + 2;
      P(cx - 7, by2, 14, 3, s.headband);
      P(cx - 7, by2, 14, 1, shade(s.headband, 1.3));
      if (!back) {
        if (s.eyeCover) {
          P(cx - 6, by2, 6, 8, s.headband);
          P(cx - 5, by2 + 1, 4, 3, "#c8d0dc");
        } else if (s.plate) {
          P(cx - 4, by2, 8, 3, "#c8d0dc");
          P(cx - 4, by2, 8, 1, "#eef2f8");
          P(cx - 1, by2 + 1, 2, 1, "#3a4050");
        }
      } else {
        P(cx - 3, by2 + 3, 2, 6, s.headband);
        P(cx + 1, by2 + 3, 2, 7, s.headband);
      }
    }
    if (s.mark && !back) P(cx - 1, hy + 2, 2, 2, s.mark);
    // chapéus
    if (s.hat === "chef") { P(cx - 6, hy - 6, 12, 7, "#f4f4f4"); P(cx - 5, hy - 8, 10, 3, "#ffffff"); P(cx - 6, hy - 1, 12, 2, "#d8d8d8"); }
    if (s.hat === "kasa") { for (let i = 0; i < 7; i++) P(cx - 3 - i, hy - 6 + i, 7 + i * 2, 1, i === 5 ? "#c43a2a" : "#f0ece0"); P(cx - 1, hy - 4, 2, 2, "#c43a2a"); }
    if (s.hat === "kabuto") { P(cx - 7, hy - 2, 14, 4, "#4a4a56"); P(cx - 7, hy - 2, 14, 1, "#8a8a96"); P(cx - 1, hy - 5, 2, 4, "#d8b040"); P(cx - 7, hy + 2, 14, 1, "#2a2a32"); }
    if (s.hat === "straw") { P(cx - 9, hy, 18, 2, "#d8c070"); P(cx - 5, hy - 3, 10, 3, "#e8d080"); }
  } else {
    // ----- LESTE (perfil virado para a direita) -----
    const lf = frame === 1 ? 2 : frame === 2 ? -2 : 0;
    if (s.robe) {
      P(cx - 6, 24 + by, 11, 7, s.robe);
      P(cx - 6, 29, 11, 1, s.robeTrim ?? shade(s.robe, 0.7));
      P(cx - 6, 14, 3, 12, shade(s.robe, 0.85));
    } else {
      // perna de trás
      P(cx - 3 - lf, 25, 4, 5 - (lf > 0 ? 1 : 0), shade(s.pants, 0.8));
      P(cx - 3 - lf, 29 - (lf > 0 ? 1 : 0), 6, 2, shade(s.shoes, 0.9));
      // perna da frente
      P(cx - 1 + lf, 25, 4, 5 - (lf < 0 ? 1 : 0), s.pants);
      P(cx - 1 + lf, 25, 1, 5, shade(s.pants, 1.25));
      P(cx - 1 + lf, 29 - (lf < 0 ? 1 : 0), 6, 2, s.shoes);
      P(cx - 1 + lf, 29 - (lf < 0 ? 1 : 0), 6, 1, shade(s.shoes, 1.5));
    }
    const tc = s.bare ? sk : s.top;
    // braço de trás
    const bax = cast ? 3 : -lf;
    P(cx - 2 + bax, 16 + by, 3, 7, shade(s.bare ? sk : s.top, 0.72));
    P(cx - 2 + bax, 22 + by, 3, 3, shade(s.gloves ?? sk, 0.8));
    // tronco
    P(cx - 4, 16 + by, 8, 9, tc);
    P(cx - 4, 16 + by, 1, 9, shade(tc, 0.75));
    P(cx + 3, 16 + by, 1, 9, shade(tc, 1.15));
    if (s.mesh) for (let i = 0; i < 4; i++) P(cx - 3, 17 + by + i * 2, 6, 1, "#2a2a30");
    if (s.vest) { P(cx - 4, 16 + by, 8, 9, s.vest); P(cx - 4, 16 + by, 1, 9, shade(s.vest, 0.7)); P(cx + 2, 19 + by, 2, 2, shade(s.vest, 0.7)); P(cx + 3, 16 + by, 1, 9, shade(s.vest, 1.2)); }
    if (s.robe) { P(cx - 4, 16 + by, 8, 9, s.robe); P(cx + 2, 16 + by, 2, 9, s.robeTrim ?? "#c43a2a"); }
    P(cx - 4, 23 + by, 8, 2, s.belt);
    P(cx + 2, 23 + by, 2, 2, "#d8c070");
    if (s.sword) { P(cx - 5, 8 + by, 2, 13, "#2a2630"); P(cx - 5, 6 + by, 2, 3, "#d8c070"); }
    // braço da frente
    const fax = cast ? 6 : lf;
    const fay = cast ? 14 : 16 + by;
    const armCol = s.bare ? sk : s.top;
    P(cx - 1 + (cast ? 1 : 0), fay, cast ? fax + 3 : 3, cast ? 3 : 7, armCol);
    if (cast) P(cx + 6, fay - 1, 3, 4, s.gloves ?? sk);
    else { P(cx - 1 + fax, fay + 6, 3, 3, s.gloves ?? sk); if (s.pads) P(cx - 2, fay - 1, 4, 3, s.vest ?? "#4a6a3a"); }
    // cabeça
    const hy = 4 + by;
    P(cx - 5, hy + 1, 11, 11, sk);
    P(cx - 4, hy, 9, 1, sk);
    P(cx - 4, hy + 12, 9, 1, skDark);
    P(cx + 6, hy + 8, 1, 2, skDark);
    // olho
    if (!(s.eyeCover)) {
      P(cx + 2, hy + 6, 3, 1, "#1a1a24");
      P(cx + 2, hy + 7, 3, 2, "#f4f4f4");
      P(cx + 3, hy + 7, 2, 2, s.eye);
      P(cx + 3, hy + 7, 1, 1, "#ffffff");
    }
    if (s.scar) P(cx + 1, hy + 9, 5, 1, "#9a5a4a");
    if (s.mask) { P(cx - 1, hy + 8, 7, 5, s.mask); P(cx - 1, hy + 8, 7, 1, shade(s.mask, 1.25)); }
    else P(cx + 3, hy + 10, 2, 1, "#9a4a4a");
    if (s.mustache) P(cx + 1, hy + 9, 5, 1, hairDark);
    // cabelo (parte de trás e topo)
    const topY = hy - 2;
    P(cx - 7, topY + 1, 13, 5, hairC);
    P(cx - 6, topY, 11, 1, hairC);
    P(cx - 7, topY + 1, 13, 1, hairLight);
    P(cx - 7, hy + 3, 5, 6, hairC);
    if (s.hair === "curto") { P(cx + 3, hy + 4, 3, 1, hairC); }
    else if (s.hair === "espetado" || s.hair === "gravity") {
      const tall = s.hair === "gravity" ? 4 : 3;
      for (let i = 0; i < 5; i++) { const sx = cx - 6 + i * 3; P(sx, topY - tall + (i % 2), 2, tall + 1, hairC); P(sx, topY - tall + (i % 2), 1, 1, hairLight); }
      P(cx + 3, hy + 4, 3, 2, hairC);
    } else if (s.hair === "longo") { P(cx - 8, hy + 2, 5, 17, hairC); P(cx - 8, hy + 2, 1, 17, hairLight); P(cx + 3, hy + 4, 3, 1, hairC); }
    else if (s.hair === "pigtails") { P(cx - 8, hy + 3, 4, 14, hairC); P(cx - 8, hy + 7, 4, 1, "#c43a2a"); P(cx + 3, hy + 4, 3, 1, hairC); }
    else if (s.hair === "ponytail" || s.hair === "bun") { P(cx - 2, topY - 3, 3, 3, hairC); if (s.hair === "ponytail") P(cx - 9, hy + 1, 4, 10, hairC); P(cx + 3, hy + 4, 3, 1, hairC); }
    if (s.headband) {
      const by2 = hy + 2;
      P(cx - 7, by2, 13, 3, s.headband);
      P(cx - 7, by2, 13, 1, shade(s.headband, 1.3));
      P(cx - 10 + (walk ? -1 : 0), by2 + 1, 4, 2, s.headband);
      P(cx - 9, by2 + 3 + (walk ? 1 : 0), 2, 3, s.headband);
      if (s.eyeCover) { P(cx + 1, by2, 6, 8, s.headband); P(cx + 2, by2 + 1, 4, 3, "#c8d0dc"); }
      else if (s.plate) { P(cx + 1, by2, 6, 3, "#c8d0dc"); P(cx + 1, by2, 6, 1, "#eef2f8"); P(cx + 3, by2 + 1, 2, 1, "#3a4050"); }
    }
    if (s.mark) P(cx + 4, hy + 2, 2, 2, s.mark);
    if (s.hat === "chef") { P(cx - 5, hy - 6, 11, 7, "#f4f4f4"); P(cx - 4, hy - 8, 9, 3, "#ffffff"); P(cx - 5, hy - 1, 11, 2, "#d8d8d8"); }
    if (s.hat === "kasa") { for (let i = 0; i < 7; i++) P(cx - 3 - i, hy - 6 + i, 7 + i * 2, 1, i === 5 ? "#c43a2a" : "#f0ece0"); }
    if (s.hat === "kabuto") { P(cx - 7, hy - 2, 13, 4, "#4a4a56"); P(cx - 7, hy - 2, 13, 1, "#8a8a96"); P(cx - 1, hy - 5, 2, 4, "#d8b040"); }
    if (s.hat === "straw") { P(cx - 9, hy, 18, 2, "#d8c070"); P(cx - 5, hy - 3, 10, 3, "#e8d080"); }
  }
}

function outline(c: Cv, color = "#15121c") {
  const g = c.getContext("2d")!;
  const w = c.width;
  const h = c.height;
  const src = g.getImageData(0, 0, w, h);
  const out = g.createImageData(w, h);
  out.data.set(src.data);
  const [r, gr, b] = rgb(color);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src.data[i + 3] > 0) continue;
      const nb = [x > 0 ? i - 4 : -1, x < w - 1 ? i + 4 : -1, y > 0 ? i - w * 4 : -1, y < h - 1 ? i + w * 4 : -1];
      for (const n of nb) {
        if (n >= 0 && src.data[n + 3] > 200) {
          out.data[i] = r; out.data[i + 1] = gr; out.data[i + 2] = b; out.data[i + 3] = 255;
          break;
        }
      }
    }
  }
  g.putImageData(out, 0, 0);
}

export interface Sheet {
  classic?: boolean;
  canvas: Cv; // frames em colunas e direções em linhas: sul, oeste, leste, norte
  cell: number; // lado da célula em px (32 = arte procedural, 64 = spritesheets do kit)
  drawSize?: number; // footprint lógico; permite células HD sem mudar o tamanho no mundo
}

function flipped(src: Cv, sx: number, sy: number): Cv {
  const [c, g] = mk(CELL, CELL);
  g.translate(CELL, 0);
  g.scale(-1, 1);
  g.drawImage(src, sx, sy, CELL, CELL, 0, 0, CELL, CELL);
  return c;
}

export function bakeHumanoid(spec: HumanoidSpec): Sheet {
  const [sheet, g] = mk(CELL * 4, CELL * 4);
  // célula por célula (para aplicar contorno em cada quadro)
  const dirs: ("S" | "E" | "N")[] = ["S", "E", "N"];
  const cells: Record<string, Cv> = {};
  for (const d of dirs) {
    for (let f = 0; f < 4; f++) {
      const [c, cg] = mk(CELL, CELL);
      drawHumanoid(cg, 0, 0, d, f, spec);
      outline(c);
      cells[d + f] = c;
    }
  }
  for (let f = 0; f < 4; f++) {
    g.drawImage(cells["S" + f], f * CELL, 0);
    g.drawImage(flipped(cells["E" + f], 0, 0), f * CELL, CELL);
    g.drawImage(cells["E" + f], f * CELL, CELL * 2);
    g.drawImage(cells["N" + f], f * CELL, CELL * 3);
  }
  return { canvas: sheet, cell: CELL };
}

// ---------------------------------------------------------------------------------------
// ANIMAIS
// ---------------------------------------------------------------------------------------
export interface BeastSpec {
  body: string;
  light: string;
  dark: string;
  eye: string;
  mouse?: boolean;
  ice?: boolean;
}

function drawBeast(g: CanvasRenderingContext2D, dir: "S" | "N" | "E", frame: number, s: BeastSpec) {
  const P = (x: number, y: number, w: number, h: number, c: string) => px(g, x, y, w, h, c);
  const bite = frame === 3;
  if (s.mouse) {
    if (dir === "E") {
      const l = frame === 1 ? 1 : frame === 2 ? -1 : 0;
      P(6, 24, 8, 1, shade(s.body, 0.6)); // cauda
      P(4, 22, 3, 2, "#c9a0a0");
      P(8, 21, 10, 6, s.body);
      P(8, 21, 10, 1, s.light);
      P(10 + l, 27, 2, 2, s.dark);
      P(15 - l, 27, 2, 2, s.dark);
      P(16, 19, 7, 6, s.body);
      P(21, 21, 3, 3, s.light);
      P(23, 22, 1, 1, "#1a1a1a");
      P(17, 17, 3, 3, "#d8a0a0");
      P(17, 17, 3, 1, s.body);
      P(19, 21, 1, 1, s.eye);
      if (bite) P(22, 24, 2, 1, "#ffffff");
    } else {
      const l = frame === 1 ? 1 : 0;
      P(13, 17 + (dir === "N" ? 1 : 0), 6, 3, s.body);
      P(11, 16, 3, 3, "#d8a0a0");
      P(18, 16, 3, 3, "#d8a0a0");
      P(11, 16, 3, 1, s.body);
      P(18, 16, 3, 1, s.body);
      P(11, 19, 10, 8, s.body);
      P(11, 19, 10, 1, s.light);
      P(12 + l, 27, 3, 2, s.dark);
      P(17 - l, 27, 3, 2, s.dark);
      if (dir === "S") {
        P(13, 22, 2, 2, "#1a1a1a");
        P(17, 22, 2, 2, "#1a1a1a");
        P(15, 24, 2, 1, "#e8a0a0");
        P(13, 22, 1, 1, s.eye);
        P(17, 22, 1, 1, s.eye);
      } else P(15, 27, 2, 3, "#c9a0a0");
    }
    return;
  }
  // lobo
  if (dir === "E") {
    const a = frame === 1 ? 2 : frame === 2 ? -2 : 0;
    const lunge = bite ? 2 : 0;
    P(2, 13, 5, 3, s.dark); // cauda
    P(1, 11, 3, 3, s.body);
    // pernas traseiras
    P(7 - a, 21, 3, 8, s.dark);
    P(12 + a, 21, 3, 8, s.body);
    // corpo
    P(6, 14, 17, 9, s.body);
    P(6, 14, 17, 2, s.dark);
    P(7, 21, 15, 2, s.light);
    P(8, 16, 4, 3, shade(s.body, 1.12));
    // pernas dianteiras
    P(17 + a, 21, 3, 8, s.body);
    P(21 - a, 21, 3, 8, s.dark);
    P(7 - a, 28, 4, 2, "#2a2630");
    P(12 + a, 28, 4, 2, "#2a2630");
    P(17 + a, 28, 4, 2, "#2a2630");
    P(21 - a, 28, 4, 2, "#2a2630");
    // cabeça
    P(20 + lunge, 10, 8, 9, s.body);
    P(20 + lunge, 10, 8, 1, s.dark);
    P(26 + lunge, 14, 5, 4, s.light);
    P(30 + lunge, 14, 2, 2, "#15121c");
    P(21 + lunge, 7, 3, 4, s.dark);
    P(25 + lunge, 8, 2, 3, s.body);
    P(25 + lunge, 12, 2, 1, s.eye);
    P(25 + lunge, 12, 1, 1, "#ffffff");
    if (bite) { P(27 + lunge, 17, 4, 2, "#a02020"); P(28 + lunge, 16, 1, 2, "#ffffff"); P(30 + lunge, 16, 1, 2, "#ffffff"); }
    if (s.ice) { P(9, 15, 2, 1, "#ffffff"); P(14, 16, 2, 1, "#ffffff"); }
  } else if (dir === "S") {
    const a = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    P(9, 17, 14, 11, s.body);
    P(9, 17, 14, 1, s.dark);
    P(10 + a, 26, 4, 4, s.dark);
    P(18 - a, 26, 4, 4, s.dark);
    P(10 + a, 29, 4, 1, "#2a2630");
    P(18 - a, 29, 4, 1, "#2a2630");
    P(10, 11, 12, 10, s.body);
    P(10, 11, 12, 1, s.dark);
    P(10, 7, 3, 5, s.dark);
    P(19, 7, 3, 5, s.dark);
    P(11, 8, 1, 3, "#e8a0a0");
    P(20, 8, 1, 3, "#e8a0a0");
    P(13, 16, 6, 5, s.light);
    P(15, 17, 2, 2, "#15121c");
    P(12, 13, 3, 2, "#1a1a24");
    P(17, 13, 3, 2, "#1a1a24");
    P(12, 13, 2, 2, s.eye);
    P(18, 13, 2, 2, s.eye);
    if (bite) { P(14, 20, 4, 2, "#a02020"); P(14, 19, 1, 2, "#ffffff"); P(17, 19, 1, 2, "#ffffff"); }
  } else {
    const a = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    P(10, 14, 12, 12, s.body);
    P(10, 14, 12, 2, s.dark);
    P(14, 22, 4, 8, s.dark);
    P(15, 28, 2, 3, s.body);
    P(10 + a, 24, 4, 5, s.dark);
    P(18 - a, 24, 4, 5, s.dark);
    P(11, 9, 10, 7, s.body);
    P(11, 6, 3, 5, s.dark);
    P(18, 6, 3, 5, s.dark);
  }
}

export function bakeBeast(spec: BeastSpec): Sheet {
  const [sheet, g] = mk(CELL * 4, CELL * 4);
  const cells: Record<string, Cv> = {};
  for (const d of ["S", "E", "N"] as const) {
    for (let f = 0; f < 4; f++) {
      const [c, cg] = mk(CELL, CELL);
      drawBeast(cg, d, f, spec);
      outline(c);
      cells[d + f] = c;
    }
  }
  for (let f = 0; f < 4; f++) {
    g.drawImage(cells["S" + f], f * CELL, 0);
    g.drawImage(flipped(cells["E" + f], 0, 0), f * CELL, CELL);
    g.drawImage(cells["E" + f], f * CELL, CELL * 2);
    g.drawImage(cells["N" + f], f * CELL, CELL * 3);
  }
  return { canvas: sheet, cell: CELL };
}

// Tronco de substituição (Kawarimi)
export function bakeLog(): Cv {
  const [c, g] = mk(CELL, CELL);
  px(g, 10, 12, 12, 17, "#6a4426");
  px(g, 10, 12, 3, 17, "#8a5a32");
  px(g, 19, 12, 3, 17, "#4a2e18");
  px(g, 10, 11, 12, 2, "#c89a62");
  px(g, 12, 11, 8, 1, "#e8c088");
  for (let y = 15; y < 28; y += 4) px(g, 12, y, 8, 1, "#4a2e18");
  px(g, 9, 29, 14, 1, "#2a1a10");
  outline(c);
  return c;
}

// Cabeça/busto (retrato do HUD) a partir da folha do personagem
export function drawPortrait(target: HTMLCanvasElement, sheet: Sheet, scale = 5) {
  const g = target.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, target.width, target.height);
  const k = sheet.cell / CELL;
  const dw = 22 * scale;
  const dx = Math.round((target.width - dw) / 2);
  g.drawImage(sheet.canvas, 5 * k, 0, 22 * k, 22 * k, dx, 2, dw, dw);
}
