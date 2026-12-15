import { mk, type Sheet } from "./art";
import type { Look, Rank } from "./constants";

/**
 * Optional RGBA layer sheets. Each file is a 256x256 PNG:
 * 4 columns (idle, walk A, walk B, action) x 4 rows
 * (front, left, right, back), 64px per cell.
 *
 * All base layers and all three hairstyle sheets are required. The selected
 * hairstyle is composited as one mutually exclusive layer, never stacked.
 */
const URLS = import.meta.glob("/src/assets/sprites/modular/layer-*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const ORDER = [
  "body",
  "face",
  "eyes",
  "clothes",
  "hair-short",
  "hair-spiky",
  "hair-long",
  "accessories",
] as const;

type LayerName = (typeof ORDER)[number];
type DecodedLayer = { image: HTMLImageElement; url: string };

const loaded = new Map<LayerName, DecodedLayer>();
const cache = new Map<string, Sheet>();
let pending: Promise<boolean> | null = null;

function layerName(path: string): LayerName | null {
  const match = path.match(/layer-([a-z]+)\.png$/i);
  const name = match?.[1]?.toLowerCase();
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
    let hasVisible = false;
    let hasTransparent = false;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 0) hasVisible = true;
      if (pixels[i] === 0) hasTransparent = true;
      if (hasVisible && hasTransparent) break;
    }
    if (!hasVisible || !hasTransparent) return null;
    return image;
  } catch {
    return null;
  }
}

export function loadModularKit(): Promise<boolean> {
  pending ??= Promise.all(
    Object.entries(URLS).map(async ([path, url]) => {
      const name = layerName(path);
      if (!name) return;
      const image = await decode(url);
      if (image) loaded.set(name, { image, url });
    }),
  ).then(() => {
    cache.clear();
    // Never expose a partially assembled avatar: missing layers would make
    // clothing/face/hair silently disappear in the preview or in-world.
    return ORDER.every((name) => loaded.has(name));
  });
  return pending;
}

export function modularKitReady(): boolean {
  return ORDER.every((name) => loaded.has(name));
}

/** Returns null until a valid modular body sheet is present. */
export function modularPlayer(look: Look, rank: Rank): Sheet | null {
  const body = loaded.get("body");
  if (!body || !ORDER.every((name) => loaded.has(name))) return null;

  const hairLayer: LayerName =
    look.hair === "curto" ? "hair-short" :
    look.hair === "longo" ? "hair-long" : "hair-spiky";
  const selected = ORDER.filter((name) => !name.startsWith("hair-") || name === hairLayer);
  const key = [
    rank,
    look.village,
    look.hair,
    look.hairColor,
    look.skin,
    look.eyeColor,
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
    if (name !== "eyes") {
      context.drawImage(layer.image, 0, 0);
      continue;
    }

    // The eyes sheet is an iris-only overlay (sclera/outline stay on face).
    // Recolor it from the selected lineage while preserving alpha and shading.
    const [, eyeContext] = mk(256, 256);
    eyeContext.imageSmoothingEnabled = false;
    eyeContext.drawImage(layer.image, 0, 0);
    const pixels = eyeContext.getImageData(0, 0, 256, 256);
    const tint = Number.parseInt(look.eyeColor.replace("#", ""), 16);
    const tr = (tint >> 16) & 255;
    const tg = (tint >> 8) & 255;
    const tb = tint & 255;
    for (let i = 0; i < pixels.data.length; i += 4) {
      const alpha = pixels.data[i + 3];
      if (alpha === 0) continue;
      const luminance = (pixels.data[i] * 0.299 + pixels.data[i + 1] * 0.587 + pixels.data[i + 2] * 0.114) / 255;
      const shade = 0.35 + luminance * 0.65;
      pixels.data[i] = Math.round(tr * shade);
      pixels.data[i + 1] = Math.round(tg * shade);
      pixels.data[i + 2] = Math.round(tb * shade);
    }
    eyeContext.putImageData(pixels, 0, 0);
    context.drawImage(eyeContext.canvas, 0, 0);
  }

  const sheet = { canvas, cell: 64 };
  cache.set(key, sheet);
  return sheet;
}

void loadModularKit();
