import atlasUrl from "@/assets/sprites/classic/graduacoes.png";
import { mk, type Sheet } from "./art";
import { DOJUTSUS, ocularStage, rankIndex, type DojutsuId, type Look, type Rank } from "./constants";

const SIZE = 256;
const actions = ["walk", "run", "attack", "jutsu", "dash"] as const;
type Action = typeof actions[number];
const hairRow = { curto: 6, espetado: 7, longo: 8 };
let atlas: HTMLImageElement | undefined;
let pending: Promise<void> | undefined;

export function loadClassic() {
  return pending ??= (async () => {
    const image = new Image();
    image.src = atlasUrl;
    await image.decode();
    if (image.naturalWidth !== SIZE * actions.length || image.naturalHeight !== SIZE * 9) {
      throw Error("Grade de personagem inválida.");
    }
    atlas = image;
  })().catch(error => {
    pending = undefined;
    throw error;
  });
}

// Head displacement per pose, in original 64 px cells. West mirrors east.
const heads: Record<Action, { side: number[]; y: number[]; front?: number[] }> = {
  walk: { side: [0,0,0,0], y: [0,1,0,1] },
  run: { side: [7,7,7,7], y: [2,0,2,0] },
  attack: { side: [-3,5,4,0], y: [1,3,2,0], front: [-2,2,2,0] },
  jutsu: { side: [0,0,0,0], y: [0,1,0,1] },
  dash: { side: [5,6,12,6], y: [8,-5,0,7] },
};

function drawEyes(g: CanvasRenderingContext2D, action: Action, rank: Rank, id: DojutsuId) {
  const dj = DOJUTSUS[id];
  const iris = dj?.eye || "#342014";
  const stage = ocularStage(rank);
  const head = heads[action];
  for (let col = 0; col < 4; col++) {
    for (const [row, x] of [[0,27],[0,34],[1,25],[2,37]]) {
      const offset = row === 0 ? head.front?.[col] ?? 0 : head.side[col] * (row === 1 ? -1 : 1);
      const left = col * 64 + x + offset;
      const top = row * 64 + 32 + head.y[col];
      g.fillStyle = "#fff1dc";
      g.fillRect(left-1, top-1, 4, 4);
      g.fillStyle = iris;
      g.fillRect(left, top-1, 2, 3);
      if (dj?.eye && stage >= 1) {
        g.fillStyle = dj.color2;
        g.fillRect(left, top + 1, 2, 1);
      }
      if (dj?.eye && stage >= 2) {
        g.fillStyle = "#100e19";
        g.fillRect(left + (row === 1 ? 0 : 1), top, 1, 1);
      }
      if (dj?.eye && stage === 3) {
        g.fillStyle = "#fff";
        g.fillRect(left + (row === 1 ? 1 : 0), top, 1, 1);
      }
    }
  }
}

const rgb = (hex: string) => [1,3,5].map(i => parseInt(hex.slice(i, i + 2), 16));

function compose(image: HTMLImageElement, look: Look, rank: Rank, id: DojutsuId, action: Action): Sheet {
  const [canvas, g] = mk(SIZE, SIZE);
  const sx = actions.indexOf(action) * SIZE;
  g.drawImage(image, sx, rankIndex(rank) * SIZE, SIZE, SIZE, 0, 0, SIZE, SIZE);
  // Preserve existing saves with a custom skin. New characters use the authored palette.
  if (look.skin && look.skin !== "#e8b98a") {
    const layer = g.getImageData(0, 0, SIZE, SIZE);
    const p = layer.data;
    const skin = rgb(look.skin);
    for (let i = 0; i < p.length; i += 4) {
      const color = (p[i] << 16) | (p[i+1] << 8) | p[i+2];
      const scale = color === 0xecaf7b ? 1 : color === 0xc88153 ? 0.79 : color === 0xfbc99d ? 1.14 : 0;
      if (scale) for (let c = 0; c < 3; c++) p[i+c] = skin[c] * scale;
    }
    g.putImageData(layer, 0, 0);
  }
  drawEyes(g, action, rank, id);
  const [hair, h] = mk(SIZE, SIZE);
  h.drawImage(image, sx, (hairRow[look.hair] ?? 7) * SIZE, SIZE, SIZE, 0, 0, SIZE, SIZE);
  const layer = h.getImageData(0, 0, SIZE, SIZE);
  const pixels = layer.data;
  const tint = rgb(look.hairColor);
  const mid = { curto: 76, espetado: 130, longo: 168 }[look.hair] ?? 130;
  for (let i = 0; i < pixels.length; i += 4) {
    const value = pixels[i];
    if (!pixels[i+3] || value < 32) continue;
    for (let c = 0; c < 3; c++) {
      pixels[i+c] = value <= mid ? tint[c] * value / mid
        : tint[c] + (255 - tint[c]) * (value - mid) / (255 - mid) * 0.65;
    }
  }
  h.putImageData(layer, 0, 0);
  g.drawImage(hair, 0, 0);
  if (look.accessory && look.wardrobe?.includes(look.accessory)) {
    for (let row=0;row<4;row++) for(let col=0;col<4;col++){
      const head=heads[action], off=row===1?-head.side[col]:row===2?head.side[col]:row===0?head.front?.[col]??0:0;
      const x=col*64+31+off, y=row*64+19+head.y[col];
      if(look.accessory==="band"){g.fillStyle="#152136";g.fillRect(x-9,y+4,19,4);g.fillStyle="#587acc";g.fillRect(x-8,y+5,17,2);}
      if(look.accessory==="scarf"){g.fillStyle="#42121c";g.fillRect(x-6,y+17,13,4);g.fillStyle="#bd3047";g.fillRect(x-5,y+18,11,2);}
      if(look.accessory==="earring"&&row!==3){const e=row===1?x+8:x-8;g.fillStyle="#684011";g.fillRect(e,y+13,3,4);g.fillStyle="#ffcf59";g.fillRect(e+1,y+14,1,2);}
    }
  }
  return { canvas, cell: 64, drawSize: 46, classic: true };
}

const cache = new Map<string, Sheet>();
const motion = new WeakMap<Sheet, (action: Action) => Sheet>();

export function classicMotion(base: Sheet, name: string): Sheet | undefined {
  const action = name.startsWith("skill") ? "jutsu" : name;
  if (action === "walk" || action === "run" || action === "attack" || action === "dash" || action === "jutsu") {
    return motion.get(base)?.(action);
  }
}

export function classicPlayer(look: Look, rank: Rank, id: DojutsuId): Sheet | null {
  const image = atlas;
  if (!image) return null;
  const key = [look.skin, look.hair, look.hairColor, look.accessory, look.wardrobe?.join(","), rank, id].join("/");
  const cached = cache.get(key);
  if (cached) return cached;
  const base = compose(image, look, rank, id, "walk");
  const clips = new Map<Action, Sheet>([["walk", base]]);
  motion.set(base, action => {
    const sheet = clips.get(action) ?? compose(image, look, rank, id, action);
    clips.set(action, sheet);
    return sheet;
  });
  if (cache.size >= 12) cache.delete(cache.keys().next().value!);
  cache.set(key, base);
  return base;
}
