import { classicPlayer } from "./classicPlayer";
import { RANKS, villageById, type DojutsuId, type Look, type MonsterId, type Rank } from "./constants";
import { bakeBeast, bakeHumanoid, bakeLog, mk, type BeastSpec, type Cv, type HumanoidSpec, type Sheet } from "./art";
import { kitPlayer } from "./kit";
import importedOutfits from "@/assets/sprites/wonsr-outfits.json";
import importedEffects from "@/assets/sprites/wonsr-effects.json";
import { modularPlayer } from "./modularKit";
import { bakePlayerAnimationSheet, type AnimatedPlayerSheet } from "./playerAnimations";

export function playerSpec(look: Look, rank: Rank): HumanoidSpec {
  const v = villageById(look.village);
  const base: HumanoidSpec = {
    skin: look.skin,
    hair: look.hair,
    hairColor: look.hairColor,
    eye: look.eyeColor,
    top: "#cfd6df",
    topDark: "#9aa3b0",
    pants: "#2a3350",
    shoes: "#242838",
    belt: "#6a4a2a",
  };
  const idx = RANKS.indexOf(rank);
  if (idx >= 1) {
    base.top = "#1e2a4a";
    base.topDark = "#141c33";
    base.belt = "#3a2a1a";
    base.headband = v.cloth;
    base.plate = true;
  }
  if (idx >= 2) base.vest = "#4a6a3a";
  if (idx >= 3) {
    base.top = "#14182a";
    base.vest = "#3f6a35";
    base.pads = true;
    base.gloves = "#22222c";
    base.shoes = "#1a1c28";
    base.belt = "#7a2a2a";
  }
  if (idx === 0) {
    // aluno: camisa clara com detalhe da cor da vila
    base.belt = v.cloth;
  }
  return base;
}

const NPC_SPECS: Record<string, HumanoidSpec> = {
  hokage: { skin: "#e8b98a", hair: "curto", hairColor: "#c8c8cc", eye: "#2a1a10", top: "#f0ece0", topDark: "#c8c4b8", pants: "#f0ece0", shoes: "#3a3a42", belt: "#c43a2a", robe: "#f0ece0", robeTrim: "#c43a2a", hat: "kasa", mustache: true },
  tsunade: { skin: "#f0c9a0", hair: "pigtails", hairColor: "#e8c860", eye: "#a06a30", top: "#8a8a92", topDark: "#6a6a72", pants: "#2a3350", shoes: "#2a2a38", belt: "#8a2a3a", robe: "#3f7a52", robeTrim: "#d8d8d8", mark: "#8a5ac8" },
  iruka: { skin: "#e0aa7a", hair: "ponytail", hairColor: "#4a3020", eye: "#2a1a10", top: "#2a3a7a", topDark: "#1c2858", pants: "#2a3350", shoes: "#242838", belt: "#3a2a1a", vest: "#4a6a3a", headband: "#2a4a9a", plate: true, scar: true },
  kakashi: { skin: "#f0d0b0", hair: "gravity", hairColor: "#c8ccd4", eye: "#1a1a1a", top: "#1e2a4a", topDark: "#141c33", pants: "#2a3350", shoes: "#242838", belt: "#3a2a1a", vest: "#4a6a3a", headband: "#2a4a9a", plate: true, eyeCover: true, mask: "#2a3350" },
  anko: { skin: "#f0c9a0", hair: "ponytail", hairColor: "#5a3a8a", eye: "#6a3a2a", top: "#b8946a", topDark: "#8a6c48", pants: "#7a5a7a", shoes: "#3a2a2a", belt: "#8a3a2a", headband: "#2a4a9a", plate: true, mesh: true },
  teuchi: { skin: "#e0aa7a", hair: "curto", hairColor: "#3a2a20", eye: "#2a1a10", top: "#f2f2f2", topDark: "#cfcfcf", pants: "#e0e0e0", shoes: "#3a3a3a", belt: "#f2f2f2", hat: "chef", mustache: true },
};

const MONSTER_HUMANOID: Partial<Record<MonsterId, HumanoidSpec>> = {
  boxer: { skin: "#d9a070", hair: "curto", hairColor: "#15151a", eye: "#2a1a10", top: "#d9a070", topDark: "#b88050", pants: "#1c1c26", shoes: "#2a2a32", belt: "#c4382a", bare: true, gloves: "#c4382a", headband: "#c4382a" },
  bandit: { skin: "#c98f5f", hair: "curto", hairColor: "#2a1c14", eye: "#2a1a10", top: "#5a4632", topDark: "#3a2c20", pants: "#3a3228", shoes: "#2a2018", belt: "#7a2a2a", vest: "#3a3a42", mask: "#3a4660", sword: true, hat: "straw" },
  rogue: { skin: "#c98f5f", hair: "curto", hairColor: "#15151a", eye: "#a02020", top: "#2a2a38", topDark: "#1a1a26", pants: "#22222e", shoes: "#14141c", belt: "#8a2a2a", headband: "#8a8a96", plate: true, mask: "#2a2a38", sword: true },
  puppet: { skin: "#c8a070", hair: "curto", hairColor: "#2a1c14", eye: "#2a1a10", top: "#a8845a", topDark: "#7a5c38", pants: "#6a5030", shoes: "#4a3820", belt: "#8a3a2a", hat: "straw", mask: "#7a5c38", pads: true },
  cultist: { skin: "#d0b090", hair: "curto", hairColor: "#101018", eye: "#e02030", top: "#14141e", topDark: "#0a0a12", pants: "#14141e", shoes: "#0a0a10", belt: "#7a1020", robe: "#16161f", robeTrim: "#b01828", hat: "kasa" },
  golem: { skin: "#8a8a94", hair: "curto", hairColor: "#5a5a64", eye: "#ffcf4a", top: "#7a7a86", topDark: "#55555f", pants: "#55555f", shoes: "#3a3a44", belt: "#3a3a44", bare: true, pads: true, hat: "kabuto" },
  samurai: { skin: "#d9a070", hair: "curto", hairColor: "#1a1210", eye: "#2a1a10", top: "#8a2a2a", topDark: "#5a1c1c", pants: "#2a2a34", shoes: "#1a1a22", belt: "#d8b040", vest: "#5a1c1c", pads: true, hat: "kabuto", mustache: true, sword: true },
};
const MONSTER_BEAST: Partial<Record<MonsterId, BeastSpec>> = {
  mouse: { body: "#9c8f7a", light: "#b8ab94", dark: "#6a5f50", eye: "#101010", mouse: true },
  wolf: { body: "#7d8795", light: "#b8c0cc", dark: "#4e5662", eye: "#ffd84a" },
  bear: { body: "#7a5230", light: "#a07848", dark: "#4a3018", eye: "#ffcf4a" },
  hyena: { body: "#c4a46a", light: "#e8d4a0", dark: "#8a6a3a", eye: "#ff7a2a" },
  shadowwolf: { body: "#3a3050", light: "#6a5a90", dark: "#1a1428", eye: "#d070ff" },
  icewolf: { body: "#a8cde6", light: "#eef8ff", dark: "#6a98bc", eye: "#40d0ff", ice: true },
};

// Spritesheets externas (src/assets/sprites/*.png) substituem a arte procedural. Veja o README da pasta.
const SHEET_URLS = import.meta.glob("/src/assets/sprites/*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

export class SpriteBank {
  private cache = new Map<string, Sheet>();
  private over = new Map<string, Sheet>();
  private effects = new Map<string, HTMLImageElement>();
  private animatedPlayers = new WeakMap<Sheet, AnimatedPlayerSheet>();
  private log: Cv | null = null;

  constructor() {
    const urls: Record<string, string> = {};
    for (const [path, url] of Object.entries(SHEET_URLS)) {
      const key = (path.split("/").pop() ?? "").replace(/\.png$/i, "").toLowerCase();
      urls[key] = url;
    }
    // The licensed imported pack overrides matching procedural and legacy art.
    Object.assign(urls, importedOutfits);
    for (const [key, url] of Object.entries(urls)) {
      const img = new Image();
      img.onload = () => {
        const cell = img.naturalWidth / 4;
        // External sheets are accepted only when they are a clean 4×4 grid of
        // square cells. Invalid exports must not shift every direction/frame.
        if (!cell || img.naturalWidth % 4 !== 0 || img.naturalHeight !== cell * 4) return;
        const [c, g] = mk(img.naturalWidth, img.naturalHeight);
        g.imageSmoothingEnabled = false;
        g.drawImage(img, 0, 0);
        const pixels = g.getImageData(0, 0, c.width, c.height).data;
        let hasVisible = false;
        let hasTransparent = false;
        for (let i = 3; i < pixels.length; i += 4) {
          if (pixels[i] > 0) hasVisible = true;
          if (pixels[i] === 0) hasTransparent = true;
          if (hasVisible && hasTransparent) break;
        }
        if (!hasVisible || !hasTransparent) return;
        const drawSize = key === "npc-tsunade" || key === "npc-kakashi" ? 60 : key === "monster-golem" ? 64 : key === "monster-bear" || key === "monster-icewolf" ? 48 : undefined;
        this.over.set(key, { canvas: c, cell, drawSize });
      };
      img.src = url;
    }
    for (const [key, url] of Object.entries(importedEffects)) {
      const img = new Image();
      img.onload = () => {
        if (img.naturalHeight > 0 && img.naturalWidth % img.naturalHeight === 0) {
          this.effects.set(key, img);
        }
      };
      img.src = url;
    }
  }

  effect(key: string): HTMLImageElement | undefined {
    return this.effects.get(key);
  }

  player(look: Look, rank: Rank, dojutsu: DojutsuId = "nenhum"): AnimatedPlayerSheet {
    // Keep modular ocular layers, customization and legacy fallbacks while
    // baking/reusing the same 21 action sheets for each resolved avatar.
    const base =
      classicPlayer(look, rank, dojutsu) ??
      modularPlayer(look, rank, dojutsu) ??
      this.over.get(`player-${rank}`) ??
      this.over.get("player") ??
      kitPlayer(look, rank) ??
      this.proceduralPlayer(look, rank);
    let sheet = this.animatedPlayers.get(base);
    if (!sheet) {
      sheet = bakePlayerAnimationSheet(base);
      this.animatedPlayers.set(base, sheet);
    }
    return sheet;
  }

  private proceduralPlayer(look: Look, rank: Rank): Sheet {
    const key = `p|${look.village}|${look.hair}|${look.hairColor}|${look.eyeColor}|${look.skin}|${rank}`;
    let sheet = this.cache.get(key);
    if (!sheet) {
      sheet = bakeHumanoid(playerSpec(look, rank));
      this.cache.set(key, sheet);
    }
    return sheet;
  }
  npc(id: string): Sheet {
    const ov = this.over.get(`npc-${id}`);
    if (ov) return ov;
    const key = `n|${id}`;
    let s = this.cache.get(key);
    if (!s) {
      s = bakeHumanoid(NPC_SPECS[id] ?? NPC_SPECS.iruka);
      this.cache.set(key, s);
    }
    return s;
  }
  monster(id: MonsterId): Sheet {
    const ov = this.over.get(`monster-${id}`);
    if (ov) return ov;
    const key = `m|${id}`;
    let s = this.cache.get(key);
    if (!s) {
      const h = MONSTER_HUMANOID[id];
      const b = MONSTER_BEAST[id];
      s = h ? bakeHumanoid(h) : bakeBeast(b ?? MONSTER_BEAST.wolf!);
      this.cache.set(key, s);
    }
    return s;
  }
  substitutionLog(): Cv {
    if (!this.log) this.log = bakeLog();
    return this.log;
  }
}
