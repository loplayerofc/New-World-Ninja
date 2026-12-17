import body from "@/assets/sprites/classic/corpo-base.png";
import spikes from "@/assets/sprites/classic/preto-espetado.png";
import bun from "@/assets/sprites/classic/coque-castanho.png";
import fringe from "@/assets/sprites/classic/franja-prata.png";
import { mk, type Sheet } from "./art";
import { DOJUTSUS, RANK_COLOR, rankIndex, type DojutsuId, type Look, type Rank } from "./constants";

const sources = { body, spikes, bun, fringe };
type Layer = keyof typeof sources;
const layers = new Map<Layer, HTMLImageElement>();
let pending: Promise<void> | undefined;

export function loadClassic() {
  return pending ??= Promise.all((Object.keys(sources) as Layer[]).map(async key => {
    const image = new Image();
    image.src = sources[key];
    await image.decode();
    if (image.naturalWidth !== 256 || image.naturalHeight !== 256) throw Error("Grade de personagem inválida.");
    layers.set(key, image);
  })).then(() => undefined).catch(error => {
    pending = undefined;
    throw error;
  });
}

// One shared coordinate system for body, hair and eyes. Rows S/W/E/N.
const sheets = new Map<string, Sheet>();
export function classicPlayer(look: Look, rank: Rank, id: DojutsuId): Sheet | null {
  if (look.sprite !== "classic" || layers.size !== 4) return null;
  const style = look.hair === "curto" ? "bun" : look.hair === "longo" ? "fringe" : "spikes";
  const key = [style, look.hairColor, rank, id].join("/");
  const cached = sheets.get(key);
  if (cached) return cached;
  const [canvas, g] = mk(256, 256);
  g.drawImage(layers.get("body")!, 0, 0);
  const pixels = g.getImageData(0, 0, 256, 256);
  const data = pixels.data;
  const belt = parseInt(RANK_COLOR[rank].slice(1), 16);
  if (rank !== "aluno") {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] !== 222 || data[i+1] !== 40 || data[i+2] !== 50) continue;
      data[i] = belt >> 16;
      data[i+1] = (belt >> 8) & 255;
      data[i+2] = belt & 255;
    }
    g.putImageData(pixels, 0, 0);
  }
  const eye = DOJUTSUS[id]?.eye;
  if (eye) {
    for (let col = 0; col < 4; col++) {
      for (const [row, x] of [[0,27],[0,34],[1,25],[2,37]]) {
        const left = col * 64 + x;
        const top = row * 64 + 32 + col % 2;
        g.fillStyle = eye;
        g.fillRect(left, top, 2, 2);
        if (rankIndex(rank) >= 1) {
          g.fillStyle = DOJUTSUS[id].color2;
          g.fillRect(left, top + 1, 2, 1);
        }
        if (rankIndex(rank) >= 2) {
          g.fillStyle = "#100e19";
          g.fillRect(left + (row === 1 ? 0 : 1), top, 1, 1);
        }
        if (rank === "jounin") {
          g.fillStyle = "#fff";
          g.fillRect(left + (row === 1 ? 1 : 0), top, 1, 1);
        }
      }
    }
  }
  const [hair, h] = mk(256, 256);
  h.drawImage(layers.get(style)!, 0, 0);
  const original = { spikes: "#111318", bun: "#6b3f1d", fringe: "#e8e8e8" };
  if (look.hairColor !== original[style]) {
    const layer = h.getImageData(0, 0, 256, 256);
    const p = layer.data;
    const rgb = [1,3,5].map(i => parseInt(look.hairColor.slice(i, i+2), 16));
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i+3] || Math.max(p[i], p[i+1], p[i+2]) < 37 || (p[i] > 200 && p[i+1] < 60)) continue;
      const value = p[i+1] / ({ spikes: 107, bun: 118, fringe: 255 }[style]);
      for (let channel = 0; channel < 3; channel++) {
        p[i+channel] = rgb[channel] * (0.36 + value * 0.64) + Math.max(0, value - 0.78) * 155;
      }
    }
    h.putImageData(layer, 0, 0);
  }
  g.drawImage(hair, 0, 0);
  const sheet = { canvas, cell: 64, drawSize: 32, classic: true };
  if (sheets.size >= 24) sheets.clear();
  sheets.set(key, sheet);
  return sheet;
}
