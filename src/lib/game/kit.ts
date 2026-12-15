import bodyUrl from "@/assets/sprites/kit/body.png";
import hairUrl from "@/assets/sprites/kit/hair.png";
import { mk, type Sheet } from "./art";
import { RANKS, villageById, type HairStyle, type Look, type Rank } from "./constants";

export const KIT_CELL = 64;
const HAIR_COUNT = 28;
const BAND_FRONT = 28;
const BAND_KNOT = 29;
const HAIR_CELL: Record<HairStyle, number> = { curto: 16, espetado: 11, longo: 13 };
const LONG_HAIR = new Set([7, 8, 9, 10, 11, 12, 13, 15, 22]);

type Rgb = [number, number, number];
type Pal = Record<number, Rgb>;
interface Kit {
  body: ImageData;
  hair: ImageData;
}

let kit: Kit | null = null;
let pending: Promise<boolean> | null = null;
const cache = new Map<string, Sheet>();

const OUTLINE: Rgb = [16, 10, 20];
const WHITE: Rgb = [240, 240, 244];

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  if (hex.length !== 7 || Number.isNaN(n)) return [0, 0, 0.5];
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  const f = (p: number, q: number, t0: number) => {
    const t = (t0 + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
}

function hexToRgb(hex: string): Rgb {
  const [h, s, l] = hexToHsl(hex);
  return hslToRgb(h, s, l);
}

function tones(hex: string, dl: number[], sm: number[]): Rgb[] {
  const [h, s, l] = hexToHsl(hex);
  return dl.map((d, i) => hslToRgb(h, Math.min(1, s * sm[i]), Math.min(0.97, Math.max(0.03, l + d))));
}

function outfit(rank: Rank, village: string) {
  const idx = RANKS.indexOf(rank);
  const suit = idx === 0 ? ["#e6eaef", "#cfd6df", "#9aa3b0"] : idx === 3 ? ["#2c3356", "#171c30", "#0d101e"] : ["#3d4d80", "#1f2b4d", "#151d36"];
  const vest = idx >= 3 ? ["#5f8048", "#3f6a35", "#2b4a22"] : idx === 2 ? ["#6f9058", "#4d6f3c", "#365228"] : suit;
  const accent = idx === 0 ? tones(villageById(village).cloth, [0.1, 0, -0.1], [0.9, 1, 1]) : ["#ff5f6f", "#c8383f", "#8a1f2a"].map(hexToRgb);
  return { suit: suit.map(hexToRgb), vest: vest.map(hexToRgb), accent };
}

function palettes(look: Look, rank: Rank) {
  const skin = tones(look.skin, [0.07, 0, -0.1, -0.18], [1, 1, 1.05, 1.1]);
  const hair = tones(look.hairColor, [-0.1, 0, 0.12, 0.24], [1.05, 1, 0.95, 0.85]);
  const cloth = villageById(look.village).cloth;
  const { suit, vest, accent } = outfit(rank, look.village);
  const body: Pal = { 1: skin[0], 2: skin[1], 3: skin[2], 4: skin[3], 5: OUTLINE, 6: suit[0], 7: suit[1], 8: suit[2], 9: vest[0], 10: vest[1], 11: vest[2], 12: accent[0], 13: accent[1], 14: accent[2], 15: WHITE };
  const hairPal: Pal = { 1: hair[0], 2: hair[1], 3: hair[2], 4: hair[3], 5: [hair[0][0] * 0.3, hair[0][1] * 0.3, hair[0][2] * 0.3] };
  const band: Pal = { 1: tones(cloth, [0.08], [1])[0], 2: tones(cloth, [-0.1], [1])[0], 3: [233, 237, 243], 4: [167, 175, 189], 5: OUTLINE, 6: [92, 99, 115] };
  return { body, hair: hairPal, band };
}

function compose(look: Look, rank: Rank): Sheet {
  const src = kit as Kit;
  const [canvas, g] = mk(4 * KIT_CELL, 4 * KIT_CELL);
  const img = g.createImageData(KIT_CELL, KIT_CELL);
  const out = img.data;
  const style = HAIR_CELL[look.hair] ?? HAIR_CELL.espetado;
  const long = LONG_HAIR.has(style);
  const band = RANKS.indexOf(rank) >= 1;
  const pal = palettes(look, rank);
  const side: Pal = { 1: pal.band[1], 3: pal.band[2] };
  const ext: Pal = { 6: pal.hair[1], 7: pal.hair[2], 9: pal.hair[5] };
  const bd = src.body.data;
  const hd = src.hair.data;
  const bw = src.body.width;
  const hw = src.hair.width;

  for (let dir = 0; dir < 4; dir++) {
    const row = dir === 0 ? 0 : dir === 3 ? 2 : 1;
    const overlays = dir === 0 ? (band ? [BAND_FRONT, style] : [style]) : dir === 3 && band ? [BAND_KNOT] : [];
    for (let frame = 0; frame < 4; frame++) {
      out.fill(0);
      for (let y = 0; y < KIT_CELL; y++) {
        for (let x = 0; x < KIT_CELL; x++) {
          const i = ((row * KIT_CELL + y) * bw + frame * KIT_CELL + (dir === 2 ? KIT_CELL - 1 - x : x)) * 4;
          const o = (y * KIT_CELL + x) * 4;
          let c: Rgb | undefined;
          if (bd[i + 3] > 0) {
            const bodyIndex = bd[i] >> 4;
            // The indexed base sheet reserves palette index 15 for the light eye pixels.
            // Tint only the small frontal eye area so white outfit/metal accents stay intact.
            if (dir !== 3 && bodyIndex === 15 && y >= 19 && y <= 27 && x >= 20 && x <= 41) {
              c = hexToRgb(look.eyeColor);
            }
            if (!c && dir !== 0) {
              const b = bd[i + 2] >> 4;
              const h = bd[i + 1] >> 4;
              if (band && b) c = side[b];
              else if (h) c = h >= 6 ? (long ? ext[h] : undefined) : pal.hair[h];
            }
            c ??= pal.body[bodyIndex];
          }
          for (const cell of overlays) {
            const j = (y * hw + cell * KIT_CELL + x) * 4;
            if (hd[j + 3] > 0) c = (cell < HAIR_COUNT ? pal.hair : pal.band)[hd[j] >> 4];
          }
          if (c) {
            out[o] = c[0];
            out[o + 1] = c[1];
            out[o + 2] = c[2];
            out[o + 3] = 255;
          }
        }
      }
      g.putImageData(img, frame * KIT_CELL, dir * KIT_CELL);
    }
  }
  return { canvas, cell: KIT_CELL };
}

async function decode(url: string): Promise<ImageData | null> {
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const [c, g] = mk(img.naturalWidth, img.naturalHeight);
    g.drawImage(img, 0, 0);
    return g.getImageData(0, 0, c.width, c.height);
  } catch {
    return null;
  }
}

export function loadKit(): Promise<boolean> {
  pending ??= Promise.all([decode(bodyUrl), decode(hairUrl)]).then(([body, hair]) => {
    if (!body || !hair || body.width !== 4 * KIT_CELL || body.height !== 3 * KIT_CELL || hair.height !== KIT_CELL) return false;
    kit = { body, hair };
    cache.clear();
    return true;
  });
  return pending;
}

export function kitReady(): boolean {
  return kit !== null;
}

export function kitPlayer(look: Look, rank: Rank): Sheet | null {
  if (!kit) return null;
  const key = `${look.hair}|${look.hairColor}|${look.eyeColor}|${look.skin}|${look.village}|${rank}`;
  let s = cache.get(key);
  if (!s) {
    s = compose(look, rank);
    cache.set(key, s);
  }
  return s;
}

void loadKit();
