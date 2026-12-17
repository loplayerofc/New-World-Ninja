import { mk, type Sheet } from "./art";
import { DOJUTSUS, ocularStage, type DojutsuId, type Look, type Rank } from "./constants";

/**
 * Modular avatar atlas: 4 columns (idle, walk A, walk B, action) x 4 rows
 * (front, left, right, back), with 64px cells on a 256px transparent canvas.
 * The body/outfit feet line is the exclusive y=61 edge in every cell.
 */
const URLS = import.meta.glob("/src/assets/sprites/modular/layer-*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const ORDER = [
  "body",
  "clothes",
  "face",
  "eyes",
  "hair-short",
  "hair-spiky",
  "hair-long",
  "accessories",
] as const;
type LayerName = (typeof ORDER)[number];
type DecodedLayer = { image: HTMLImageElement; url: string };

const REQUIRED: LayerName[] = [
  "body", "clothes", "face", "eyes", "hair-short", "hair-spiky", "hair-long",
];
const loaded = new Map<LayerName, DecodedLayer>();
const eyeVariants = new Map<string, DecodedLayer>();
const cache = new Map<string, Sheet>();
const recolorCache = new Map<string, HTMLCanvasElement>();
let pending: Promise<boolean> | null = null;
let atlasValidated = false;

function layerName(path: string): LayerName | null {
  const match = path.match(/layer-([a-z_-]+)\.png$/i);
  const raw = match?.[1]?.toLowerCase().replace(/_/g, "-");
  const name = raw === "outfit" ? "clothes" : raw;
  return ORDER.includes(name as LayerName) ? (name as LayerName) : null;
}

async function decode(url: string): Promise<HTMLImageElement | null> {
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (image.naturalWidth !== 256 || image.naturalHeight !== 256) return null;

    // Reject flattened/checkerboard exports: every modular layer must contain
    // real transparent pixels as well as visible pixels.
    const [, context] = mk(256, 256);
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, 256, 256).data;
    let visible = false;
    let transparent = false;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 0) visible = true;
      if (pixels[i] === 0) transparent = true;
      if (visible && transparent) break;
    }
    return visible && transparent ? image : null;
  } catch {
    return null;
  }
}

function cellBounds(image: HTMLImageElement, col: number, row: number) {
  const [, context] = mk(64, 64);
  context.drawImage(image, col * 64, row * 64, 64, 64, 0, 0, 64, 64);
  const alpha = context.getImageData(0, 0, 64, 64).data;
  let left = 64, top = 64, right = -1, bottom = -1;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      if (alpha[(y * 64 + x) * 4 + 3] === 0) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  return right < 0 ? null : { left, top, right: right + 1, bottom: bottom + 1 };
}

/** Validate all sixteen matching poses and the shared ground/feet anchor. */
function validateLayer(name: LayerName, image: HTMLImageElement): boolean {
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const bounds = cellBounds(image, col, row);
      if (name === "eyes" && row === 3) {
        if (bounds) return false;
        continue;
      }
      if (!bounds) return false;
      if ((name === "body" || name === "clothes") && bounds.bottom !== 61) return false;
    }
  }
  return true;
}

function validateAtlas(): boolean {
  for (const name of REQUIRED) {
    const layer = loaded.get(name);
    if (!layer || !validateLayer(name, layer.image)) return false;
  }
  // Base, outfit, face, and each hairstyle must share the same horizontal anchor.
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const body = cellBounds(loaded.get("body")!.image, col, row);
      const clothes = cellBounds(loaded.get("clothes")!.image, col, row);
      const face = cellBounds(loaded.get("face")!.image, col, row);
      if (!body || !clothes || !face || body.bottom !== clothes.bottom) return false;
      const center = (bounds: NonNullable<typeof body>) => (bounds.left + bounds.right) / 2;
      if (Math.abs(center(body) - center(clothes)) > 2) return false;
      if (Math.abs(center(body) - center(face)) > 2) return false;
      for (const hairName of ["hair-short", "hair-spiky", "hair-long"] as const) {
        const hair = cellBounds(loaded.get(hairName)!.image, col, row);
        if (!hair || Math.abs(center(face) - center(hair)) > 2) return false;
      }
    }
  }
  return true;
}

export function loadModularKit(): Promise<boolean> {
  pending ??= Promise.all(Object.entries(URLS).map(async ([path, url]) => {
    const variant = path.match(/layer-eyes-([a-z]+)-(\d)\.png$/i);
    const image = await decode(url);
    if (!image) return;
    if (variant) {
      eyeVariants.set(variant[1].toLowerCase() + "-" + variant[2], { image, url });
      return;
    }
    const name = layerName(path);
    if (name) loaded.set(name, { image, url });
  })).then(() => {
    cache.clear();
    recolorCache.clear();
    atlasValidated = validateAtlas();
    return atlasValidated;
  });
  return pending;
}

export function modularKitReady(): boolean {
  return atlasValidated;
}

function parseHex(hex: string): [number, number, number] | null {
  const value = hex.trim().replace(/^#/, "");
  if (!/^[\da-f]{6}$/i.test(value)) return null;
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)].map((v) => Math.round(v * 255)) as [number, number, number];
}

/** Recolors authored skin/hair pixels while preserving transparency and dark outlines. */
function recolored(layer: DecodedLayer, color: string, kind: "skin" | "hair"): HTMLCanvasElement {
  const key = layer.url + "|" + kind + "|" + color;
  const cached = recolorCache.get(key);
  if (cached) return cached;
  const [canvas, context] = mk(256, 256);
  context.imageSmoothingEnabled = false;
  context.drawImage(layer.image, 0, 0);
  const imageData = context.getImageData(0, 0, 256, 256);
  const data = imageData.data;
  const rgb = parseHex(color);
  if (rgb) {
    const [targetH, targetS] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      const isSkin = kind === "skin" && h > 0.015 && h < 0.12 && s > 0.18 && l > 0.22;
      // Near-black pixels are the contour. Keep their original neutral color.
      const isHair = kind === "hair" && l > 0.16 && l < 0.72;
      if (!isSkin && !isHair) continue;
      const [r, g, b] = hslToRgb(targetH, targetS, l);
      data[i] = r; data[i + 1] = g; data[i + 2] = b;
    }
  }
  context.putImageData(imageData, 0, 0);
  recolorCache.set(key, canvas);
  return canvas;
}

/** Returns null until all seven sheets pass dimension, pose, and feet-anchor checks. */
export function modularPlayer(look: Look, rank: Rank, dojutsu: DojutsuId = "nenhum"): Sheet | null {
  if (!modularKitReady()) return null;

  const hairLayer: LayerName = look.hair === "curto" ? "hair-short" : look.hair === "longo" ? "hair-long" : "hair-spiky";
  const eyeStage = ocularStage(rank) + 1;
  const hasOcularTechnique = DOJUTSUS[dojutsu]?.kind === "dojutsu" && Boolean(DOJUTSUS[dojutsu]?.eye);
  const eyeVariant = hasOcularTechnique ? dojutsu + "-" + eyeStage : "";
  const selectedEyes = (eyeVariant && eyeVariants.get(eyeVariant)) || loaded.get("eyes")!;
  const selected = ORDER.filter((name) => !name.startsWith("hair-") || name === hairLayer);
  const key = [
    rank, dojutsu, eyeVariant, selectedEyes.url, look.village, look.hair, look.hairColor, look.skin,
    ...selected.map((name) => loaded.get(name)?.url ?? "-"),
  ].join("|");
  const cached = cache.get(key);
  if (cached) return cached;

  const [canvas, context] = mk(256, 256);
  context.clearRect(0, 0, 256, 256);
  context.imageSmoothingEnabled = false;

  for (const name of selected) {
    const layer = loaded.get(name);
    if (!layer) continue;
    if (name === "body" || name === "face" || name === "clothes") {
      // Hands, neck, face and exposed skin must use the same selected skin tone.
      context.drawImage(recolored(layer, look.skin, "skin"), 0, 0);
    } else if (name === "eyes") {
      // Eye overlays are only allowed to change through an actual ocular lineage.
      // The neutral overlay is retained for natural eyes; no free color picker exists.
      context.drawImage(selectedEyes.image, 0, 0);
    } else if (name.startsWith("hair-")) {
      context.drawImage(recolored(layer, look.hairColor, "hair"), 0, 0);
    } else {
      context.drawImage(layer.image, 0, 0);
    }
  }

  const sheet = { canvas, cell: 64 };
  cache.set(key, sheet);
  return sheet;
}

void loadModularKit();
