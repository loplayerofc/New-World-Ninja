import { missionAt } from "./constants";
import { CELL, TREE_H, TREE_W, TS, mk, type Atlas, type Cv, type Sheet } from "./art";
import type { Fx, GameEngine, Npc } from "./engine";
import type { SpriteBank } from "./sprites";
import { animationFrame, type PlayerAnimation } from "./playerAnimations";
import { FAM, SOL, URBAN, hash2 } from "./world";


const BLOCKS = new Set<number>([SOL.HOUSE, SOL.ROCK, SOL.ROOF_CLAY, SOL.ROOF_SLATE, SOL.SANDSTONE]);
const PRIO: Record<number, number> = { [FAM.SNOW]: 5, [FAM.GRASS]: 4, [FAM.DIRT]: 3, [FAM.SAND]: 2 };
const LAND = new Set<number>([FAM.GRASS, FAM.DIRT, FAM.SAND, FAM.SNOW, FAM.STONE, FAM.WOOD, FAM.BRICK]);
const NB: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// Cores ambiente por fase do dia (0 = meia-noite)
const AMBIENT: [number, [number, number, number]][] = [
  [0.0, [87, 99, 145]],
  [0.2, [100, 111, 157]],
  [0.27, [226, 150, 128]],
  [0.35, [255, 232, 204]],
  [0.5, [255, 255, 250]],
  [0.64, [255, 238, 204]],
  [0.72, [255, 158, 108]],
  [0.78, [116, 92, 156]],
  [0.86, [92, 104, 150]],
  [1.0, [87, 99, 145]],
];
export function ambientAt(phase: number): [number, number, number] {
  const p = ((phase % 1) + 1) % 1;
  for (let i = 0; i < AMBIENT.length - 1; i++) {
    const [p0, c0] = AMBIENT[i];
    const [p1, c1] = AMBIENT[i + 1];
    if (p >= p0 && p <= p1) {
      const t = (p - p0) / (p1 - p0);
      return [c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t, c0[2] + (c1[2] - c0[2]) * t];
    }
  }
  return [255, 255, 255];
}
export function nightness(phase: number): number {
  const [r, g, b] = ambientAt(phase);
  const lum = (r + g + b) / 3 / 255;
  return Math.max(0, Math.min(1, (0.95 - lum) / 0.6));
}

interface Leaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  vr: number;
  s: number;
  c: string;
  ph: number;
}
interface Fly {
  x: number;
  y: number;
  ph: number;
  sp: number;
}

interface FxCfg {
  kind: "leaf" | "snow" | "sand" | "rain" | "mote";
  n: number;
  speed: number;
  colors: string[];
  tint?: string;
  tintA: number;
  fog?: string;
  rays?: boolean;
  frost?: boolean;
  haze?: boolean;
  lightning?: boolean;
  flies?: boolean;
}
const FX_MODES: Record<string, FxCfg> = {
  konoha: { kind: "leaf", n: 46, speed: 1, colors: ["#e0782a", "#c43c28", "#ffb04a", "#a8401c", "#d8a030"], tintA: 0, flies: true },
  forest: { kind: "leaf", n: 34, speed: 0.8, colors: ["#6aa84a", "#8cc860", "#d8d070", "#4f8a3a", "#e0a040"], tint: "rgba(50,130,60,A)", tintA: 0.05, rays: true, flies: true },
  road: { kind: "mote", n: 60, speed: 1, colors: ["rgba(240,222,170,0.6)", "rgba(255,240,200,0.45)"], tint: "rgba(190,150,90,A)", tintA: 0.045 },
  dust: { kind: "mote", n: 90, speed: 1, colors: ["rgba(200,190,200,0.6)", "rgba(150,140,150,0.5)"], tint: "rgba(110,100,120,A)", tintA: 0.09, fog: "rgba(150,140,160,A)" },
  rain: { kind: "rain", n: 110, speed: 1, colors: ["rgba(190,210,255,0.5)", "rgba(160,190,240,0.4)"], tint: "rgba(25,40,75,A)", tintA: 0.2, fog: "rgba(120,140,175,A)" },
  storm: { kind: "rain", n: 175, speed: 1.5, colors: ["rgba(200,215,255,0.55)", "rgba(170,195,250,0.45)"], tint: "rgba(10,18,45,A)", tintA: 0.32, fog: "rgba(90,105,140,A)", lightning: true },
  wild: { kind: "leaf", n: 38, speed: 0.7, colors: ["#5a3a2a", "#7a4a2a", "#3a4a30", "#8a6a30"], tint: "rgba(45,25,60,A)", tintA: 0.1, fog: "rgba(70,50,85,A)", flies: true },
  snow: { kind: "snow", n: 130, speed: 1, colors: ["#ffffff"], tint: "rgba(170,200,255,A)", tintA: 0.1, frost: true },
  desert: { kind: "sand", n: 90, speed: 1, colors: ["rgba(236,208,150,0.55)", "rgba(250,225,170,0.45)", "rgba(210,175,120,0.5)"], tint: "rgba(255,190,100,A)", tintA: 0.1, haze: true },
};

function hexA(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export class Renderer {
  ctx: CanvasRenderingContext2D;
  W = 0;
  H = 0;
  zoom = 2;
  cam = { x: 0, y: 0 };
  private camInit = false;
  private light: Cv;
  private lctx: CanvasRenderingContext2D;
  private lightSprites = new Map<string, Cv>();
  private vignette: Cv | null = null;
  private leaves: Leaf[] = [];
  private flies: Fly[] = [];
  private lanternRows = new Map<number, number[]>();
  private mini: Cv;
  private lastReal = 0;
  private winLights: { x: number; y: number }[] = [];
  private fxMode = "konoha";
  private fxFade = 1;
  private fxCheckAt = 0;
  private fxTarget = "konoha";
  private lightning = 0;
  private nextBolt = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private eng: GameEngine,
    private atlas: Atlas,
    private sprites: SpriteBank,
  ) {
    this.ctx = canvas.getContext("2d")!;
    const [lc, lg] = mk(8, 8);
    this.light = lc;
    this.lctx = lg;
    for (const l of eng.world.lanterns) {
      const arr = this.lanternRows.get(l.y) ?? [];
      arr.push(l.x);
      this.lanternRows.set(l.y, arr);
    }
    this.mini = this.buildMinimap();
    for (let i = 0; i < 180; i++) this.leaves.push(this.newLeaf(true));
    for (let i = 0; i < 28; i++) this.flies.push({ x: Math.random(), y: Math.random(), ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.8 });
  }

  resize(w: number, h: number) {
    this.W = Math.max(320, Math.floor(w));
    this.H = Math.max(240, Math.floor(h));
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    const lw = Math.ceil(this.W / 2);
    const lh = Math.ceil(this.H / 2);
    this.light.width = lw;
    this.light.height = lh;
    this.lctx = this.light.getContext("2d")!;
    this.vignette = null;
  }

  get tile(): number {
    return TS * this.zoom;
  }

  setZoom(z: number) {
    this.zoom = Math.max(1.5, Math.min(3, z));
  }

  screenToTile(px: number, py: number): { x: number; y: number } {
    const t = this.tile;
    return { x: Math.floor((px - this.W / 2) / t + this.cam.x), y: Math.floor((py - this.H / 2) / t + this.cam.y) };
  }

  private newLeaf(anywhere: boolean): Leaf {
    const cols = ["#e0782a", "#c43c28", "#ffb04a", "#a8401c", "#d8a030"];
    return {
      x: Math.random() * (this.W || 1200) * 1.2,
      y: anywhere ? Math.random() * (this.H || 700) : -20,
      vx: 20 + Math.random() * 40,
      vy: 22 + Math.random() * 34,
      r: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 4,
      s: 3 + Math.random() * 3,
      c: cols[(Math.random() * cols.length) | 0],
      ph: Math.random() * 6.28,
    };
  }

  // ---------------------------------------------------------------------------------
  render(realNow: number) {
    const ctx = this.ctx;
    const eng = this.eng;
    const world = eng.world;
    const dtReal = this.lastReal ? Math.min(80, realNow - this.lastReal) : 16;
    this.lastReal = realNow;
    const T = this.tile;
    const sc = this.zoom;
    ctx.imageSmoothingEnabled = false;

    // câmera
    const pp = eng.renderPos(eng.p);
    const tx = pp.x + 0.5;
    const ty = pp.y + 0.5;
    if (!this.camInit || Math.hypot(tx - this.cam.x, ty - this.cam.y) > 8) {
      this.cam.x = tx;
      this.cam.y = ty;
      this.camInit = true;
    } else {
      const k = 1 - Math.pow(0.0015, dtReal / 1000);
      this.cam.x += (tx - this.cam.x) * k;
      this.cam.y += (ty - this.cam.y) * k;
    }
    const shx = eng.shake > 0 ? (Math.random() - 0.5) * eng.shake * 8 : 0;
    const shy = eng.shake > 0 ? (Math.random() - 0.5) * eng.shake * 8 : 0;
    const camX = this.cam.x;
    const camY = this.cam.y;
    const sx = (wx: number) => Math.round((wx - camX) * T + this.W / 2 + shx);
    const sy = (wy: number) => Math.round((wy - camY) * T + this.H / 2 + shy);

    ctx.fillStyle = "#05060a";
    ctx.fillRect(0, 0, this.W, this.H);

    const x0 = Math.floor(camX - this.W / 2 / T) - 1;
    const x1 = Math.ceil(camX + this.W / 2 / T) + 1;
    const y0 = Math.floor(camY - this.H / 2 / T) - 1;
    const y1 = Math.ceil(camY + this.H / 2 / T) + 1;
    const wf = Math.floor(realNow / 420) % 4;
    const phase = eng.dayPhase;
    const night = nightness(phase) * (eng.djNight ? 0.4 : 1);

    // ---------- chão ----------
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const fam = world.fam(x, y);
        if (fam === FAM.VOID) continue;
        const shd = world.shade(x, y);
        const h = hash2(x, y);
        const px = sx(x);
        const py = sy(y);
        const img = fam === FAM.WATER ? this.atlas.water[wf][shd] : this.atlas.ground[fam][shd][h & 3];
        ctx.drawImage(img, px, py, T + 1, T + 1);
        const prio = PRIO[fam] ?? 0;
        for (let d = 0; d < 4; d++) {
          const nx = x + NB[d][0];
          const ny = y + NB[d][1];
          const nf = world.fam(nx, ny);
          if (nf === fam || nf === FAM.VOID) continue;
          if (fam === FAM.WATER) {
            if (LAND.has(nf)) ctx.drawImage(this.atlas.foam[d], px, py, T + 1, T + 1);
          } else if (nf === FAM.WATER) {
            if (LAND.has(fam)) ctx.drawImage(this.atlas.bank[d], px, py, T + 1, T + 1);
          } else if (prio > 0 && (PRIO[nf] ?? 0) > prio) {
            ctx.drawImage(this.atlas.fringe[nf][d], px, py, T + 1, T + 1);
          }
        }
        // decoração
        if (world.solid(x, y) === SOL.NONE) {
          const hv = hash2(x, y, 3);
          let dc = -1;
          if (fam === FAM.GRASS) {
            if (world.hasObj(x, y)) dc = hv % 5;
            else if (hv % 13 === 0) dc = 0;
            else if (hv % 41 === 1) dc = 7;
          } else if (fam === FAM.DIRT) {
            if (world.hasObj(x, y) && hv % 3 === 0) dc = 5 + (hv % 3);
            else if (hv % 37 === 2) dc = 7;
          }
          if (dc >= 0) ctx.drawImage(this.atlas.decor[dc], px, py, T + 1, T + 1);
        }
      }
    }

    // ---------- objetos + entidades ordenados por linha ----------
    this.winLights.length = 0;
    const ents = this.collectEntities();
    let ei = 0;
    ents.sort((a, b) => a.row - b.row);
    while (ei < ents.length && ents[ei].row < y0 - 2) ei++;
    for (let y = y0 - 2; y <= y1 + 3; y++) {
      for (let x = x0 - 2; x <= x1 + 2; x++) {
        const k = world.solid(x, y);
        if (k === SOL.NONE) continue;
        const px = sx(x);
        const py = sy(y);
        if (k === SOL.TREE) {
          this.drawTree(ctx, x, y, px, py, T, sc);
          continue;
        }
        if (!BLOCKS.has(k) || y < y0 - 1 || y > y1) continue;
        const south = world.solid(x, y + 1);
        const open = !BLOCKS.has(south);
        const v = world.variant(x, y);
        const hh = hash2(x, y, 9);
        let img: Cv;
        if (k === SOL.HOUSE || k === SOL.ROOF_CLAY || k === SOL.ROOF_SLATE) {
          const roof = k === SOL.ROOF_CLAY ? 1 : k === SOL.ROOF_SLATE ? 0 : hash2(x >> 3, y >> 3, 5) & 3;
          if (open) {
            const kind = hh % 8 < 4 ? 0 : hh % 8 < 6 ? 1 : hh % 8 === 6 ? 2 : 3;
            img = this.atlas.houseFront[roof][kind];
            if (kind === 1) this.winLights.push({ x: x + 0.5, y: y + 0.6 });
          } else img = this.atlas.houseTop[roof];
        } else if (k === SOL.ROCK) img = open ? this.atlas.rockFront[v] : this.atlas.rockTop[v];
        else img = open ? this.atlas.sandFront : this.atlas.sandTop;
        ctx.drawImage(img, px, py, T + 1, T + 1);
      }
      // lanternas desta linha
      const lr = this.lanternRows.get(y);
      if (lr) {
        for (const lx of lr) {
          if (lx < x0 || lx > x1) continue;
          const lit = night > 0.15;
          const img = this.atlas.lantern[lit ? 1 : 0];
          const px = sx(lx) + T / 2 - 10 * sc;
          const py = sy(y) + T - 38 * sc;
          ctx.drawImage(img, px, py, 20 * sc, 40 * sc);
        }
      }
      // entidades desta linha
      while (ei < ents.length && ents[ei].row <= y) {
        ents[ei].draw(sx, sy);
        ei++;
      }
    }

    // ---------- efeitos ----------
    this.drawProjectiles(ctx, sx, sy, T);
    this.drawFx(ctx, sx, sy, T, realNow);

    // ---------- iluminação ----------
    this.drawLighting(ctx, sx, sy, T, phase, night, realNow);

    // ---------- atmosfera ----------
    this.drawAmbientParticles(ctx, dtReal, night, realNow);
    this.drawDojutsuFx(ctx, sx(pp.x + 0.5), sy(pp.y + 0.5), T, realNow);
    this.drawVignette(ctx, night);
    if (eng.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.5, eng.flash * 0.7)})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }
    if (eng.p.dead) {
      ctx.fillStyle = "rgba(60,0,0,0.55)";
      ctx.fillRect(0, 0, this.W, this.H);
    }

    // ---------- rótulos (acima da iluminação para legibilidade) ----------
    this.drawLabels(ctx, sx, sy, T, realNow);
  }

  // ---------------------------------------------------------------------------------
  private drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, px: number, py: number, T: number, sc: number) {
    const world = this.eng.world;
    const h = hash2(x, y, 21);
    const pl = world.plaza;
    const dp = Math.max(Math.abs(x - pl.x), Math.abs(y - pl.y));
    const snowy = world.fam(x, y) === FAM.SNOW || world.fam(x + 2, y + 1) === FAM.SNOW || world.fam(x - 2, y) === FAM.SNOW;
    let style: number;
    const m = h % 10;
    if (snowy) style = m < 7 ? 6 : 5;
    else if (dp < 150) style = m < 3 ? 2 : m < 5 ? 3 : m < 6 ? 4 : 0;
    else style = m < 6 ? 1 : m < 8 ? 0 : m < 9 ? 5 : 2;
    const img = this.atlas.trees[style];
    const jx = ((h >>> 8) % 5) - 2;
    const jy = ((h >>> 12) % 3) - 1;
    const dx = px + T / 2 - (TREE_W * sc) / 2 + jx * sc;
    const dy = py + T - 53 * sc + jy * sc;
    if (dx > this.W || dx + TREE_W * sc < 0 || dy > this.H || dy + TREE_H * sc < 0) return;
    ctx.drawImage(img, dx, dy, TREE_W * sc, TREE_H * sc);
  }

  private collectEntities() {
    const eng = this.eng;
    const sc = this.zoom;
    const now = eng.now;
    const out: { row: number; draw: (sx: (v: number) => number, sy: (v: number) => number) => void }[] = [];
    const ctx = this.ctx;

    const drawSprite = (
      sheet: Sheet,
      dir: number,
      frame: number,
      wx: number,
      wy: number,
      sxf: (v: number) => number,
      syf: (v: number) => number,
      alpha = 1,
      flash = false,
      lift = 0,
      sourceRow = dir,
    ) => {
      const cx = sxf(wx + 0.5);
      const feet = syf(wy + 1) + 1 * sc;
      // sombra
      ctx.fillStyle = `rgba(0,0,0,${0.32 * alpha})`;
      ctx.beginPath();
      ctx.ellipse(cx, feet - 2 * sc, 9 * sc, 3.6 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      const dw = (sheet.drawSize ?? CELL) * sc;
      const cs = sheet.cell;
      const dx = Math.round(cx - dw / 2);
      const dy = Math.round(feet - dw + sc - lift);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sheet.canvas, frame * cs, sourceRow * cs, cs, cs, dx, dy, dw, dw);
      if (flash) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.65 * alpha;
        ctx.drawImage(sheet.canvas, frame * cs, sourceRow * cs, cs, cs, dx, dy, dw, dw);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.globalAlpha = 1;
    };

    // NPCs
    for (const n of eng.npcs) {
      const sheet = this.sprites.npc(n.def.id);
      out.push({
        row: n.y,
        draw: (sxf, syf) => {
          const bob = Math.sin(now / 520 + n.x) > 0.7 ? 0 : 0;
          drawSprite(sheet, this.npcFacing(n), 0, n.x, n.y, sxf, syf, 1, false, bob);
        },
      });
    }
    // monstros
    for (const m of eng.monsters) {
      const rp = eng.renderPos(m);
      const sheet = this.sprites.monster(m.def.id);
      let alpha = 1;
      if (m.dying > 0) alpha = Math.max(0, 1 - (now - m.dying) / 600);
      if (alpha <= 0) continue;
      out.push({
        row: Math.round(rp.y),
        draw: (sxf, syf) => {
          let frame = 0;
          if (now < m.atkUntil) frame = 3;
          else if (eng.isMoving(m)) frame = 1 + (Math.floor(now / 140) % 2);
          if (m.elite) {
            // aura dourada pulsante dos monstros ELITE
            const ex = sxf(rp.x + 0.5);
            const ey = syf(rp.y + 1);
            const pulse = 0.55 + 0.45 * Math.sin(now / 170);
            ctx.save();
            ctx.globalAlpha = alpha * 0.5 * pulse;
            ctx.fillStyle = "#ffc933";
            ctx.beginPath();
            ctx.ellipse(ex, ey - 2 * sc, 14 * sc, 5.5 * sc, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha * 0.95;
            ctx.strokeStyle = "#fff0a0";
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.globalAlpha = alpha * 0.8;
            ctx.fillStyle = "#ffe58a";
            for (let i = 0; i < 3; i++) {
              const a = now / 420 + i * 2.1;
              ctx.fillRect(ex + Math.cos(a) * 11 * sc, ey - 8 * sc - ((now / 40 + i * 9) % 22) * sc * 0.6, 2 * sc / 1.5, 2 * sc / 1.5);
            }
            ctx.restore();
          }
          drawSprite(sheet, m.dir, frame, rp.x, rp.y, sxf, syf, alpha, now < m.flashUntil);
        },
      });
    }
    // jogador: cada ação escolhe uma spritesheet própria de 64px, sem tocar
    // na movimentação, nas colisões ou na temporização do combate.
    {
      const p = eng.p;
      const rp = eng.renderPos(p);
      const sheet = this.sprites.player(eng.save.look, eng.save.rank, eng.save.dojutsu ?? "nenhum");
      const timedAction = p.visualAction && (now < p.visualUntil || p.dead) ? p.visualAction : null;
      const moving = eng.isMoving(p);
      const action: PlayerAnimation = p.dead
        ? "death"
        : timedAction ?? (eng.djActive && !moving ? "buff" : moving ? (eng.held.dx || eng.held.dy ? "run" : "walk") : "idle");
      const clip = sheet.clips[action];
      const elapsed = timedAction || p.dead ? now - p.visualStarted : now;
      // Each tile consumes a half-cycle. Anchor the foot to the same clock as renderPos.
      const stride = clip.sheet.classic && (action === "walk" || action === "run");
      const frame = stride
        ? (p.walkPhase ? 0 : 2) + Number(eng.now - p.t0 >= p.dur / 2)
        : timedAction && clip.sheet.classic
          ? Math.min(clip.frames - 1, Math.floor(clip.frames * Math.max(0, elapsed) / Math.max(1, p.visualUntil - p.visualStarted)))
          : animationFrame(clip, elapsed);
      out.push({
        row: Math.round(rp.y),
        draw: (sxf, syf) => {
          // Aura discreta só existe enquanto o efeito do dojutsu estiver ativo.
          if (eng.djActive && !p.dead) {
            const cx = sxf(rp.x + 0.5);
            const cy = syf(rp.y + 0.72);
            const pulse = 0.14 + 0.06 * (0.5 + 0.5 * Math.sin(now / 210));
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = pulse;
            ctx.fillStyle = eng.dj.color;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 11 * sc, 5 * sc, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.64;
            ctx.strokeStyle = eng.dj.color;
            ctx.lineWidth = Math.max(1, sc * 0.7);
            ctx.beginPath();
            ctx.ellipse(cx, cy, 12 * sc, 5.5 * sc, 0, 0, Math.PI * 2);
            ctx.stroke();
            for (let i = 0; i < 3; i++) {
              const angle = now / 430 + i * (Math.PI * 2 / 3);
              const orbit = 13 * sc;
              ctx.globalAlpha = 0.72;
              ctx.fillRect(cx + Math.cos(angle) * orbit, cy - 8 * sc + Math.sin(angle) * 3 * sc, 1.5 * sc, 1.5 * sc);
            }
            ctx.restore();
          }
          const inv = now < p.invulnUntil && Math.floor(now / 90) % 2 === 0;
          const alpha = p.dead ? 0.62 : inv ? 0.58 : 1;
          drawSprite(clip.sheet, p.dir, frame, rp.x, rp.y, sxf, syf, alpha);
        },
      });
    }
    return out;
  }

  private npcFacing(n: Npc): number {
    const p = this.eng.p;
    const d = Math.max(Math.abs(n.x - p.x), Math.abs(n.y - p.y));
    if (d > 4) return n.dir;
    const dx = p.x - n.x;
    const dy = p.y - n.y;
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 1 : 2;
    return dy < 0 ? 3 : 0;
  }

  // ---------------------------------------------------------------------------------
  private drawProjectiles(ctx: CanvasRenderingContext2D, sxf: (v: number) => number, syf: (v: number) => number, T: number) {
    const sc = this.zoom;
    for (const pr of this.eng.projs) {
      const x = sxf(pr.x);
      const y = syf(pr.y);
      const shot = this.sprites.effect("shot-" + pr.kind);
      if (shot && shot.naturalWidth === shot.naturalHeight * 8) {
        const angle = Math.atan2(pr.ty - pr.y, pr.tx - pr.x);
        const index = (Math.round(angle * 4 / Math.PI) + 8) % 8;
        const cell = shot.naturalHeight;
        const size = (pr.kind === "fire" ? 44 : 32) * sc;
        ctx.drawImage(shot, index * cell, 0, cell, cell, Math.round(x-size/2), Math.round(y-size/2), size, size);
        continue;
      }
      if (pr.kind === "shuriken") {
        ctx.save();ctx.translate(x,y);ctx.rotate(this.eng.now/65);ctx.scale(sc,sc);
        ctx.beginPath();
        for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?2.3:8;const dx=Math.cos(a)*r,dy=Math.sin(a)*r;if(i===0)ctx.moveTo(dx,dy);else ctx.lineTo(dx,dy);}
        ctx.closePath();ctx.fillStyle="#c6d5e8";ctx.fill();ctx.strokeStyle="#2b3349";ctx.lineWidth=1;ctx.stroke();ctx.restore();
      } else if (pr.kind === "kunai") {
        const a = Math.atan2(pr.ty - pr.y, pr.tx - pr.x);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = "#2a2630";
        ctx.fillRect(-6 * sc, -1 * sc, 3 * sc, 2 * sc);
        ctx.fillStyle = "#e8edf6";
        ctx.fillRect(-3 * sc, -1.5 * sc, 7 * sc, 3 * sc);
        ctx.fillStyle = "#8a93a6";
        ctx.fillRect(-3 * sc, 0.5 * sc, 7 * sc, 1 * sc);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(4 * sc, -1 * sc, 2 * sc, 2 * sc);
        ctx.restore();
      } else {
        const r = (pr.kind === "fusion" ? 11 : 7) * sc;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.8);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.3, pr.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pr.color2;
        for (let i = 0; i < 3; i++) {
          const a = pr.rot + (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    void T;
  }

  private drawFx(ctx: CanvasRenderingContext2D, sxf: (v: number) => number, syf: (v: number) => number, T: number, realNow: number) {
    const eng = this.eng;
    const now = eng.now;
    const sc = this.zoom;
    void realNow;
    for (const f of eng.fx) {
      const t = (now - f.t0) / f.dur;
      if (t < 0 || t > 1) continue;
      this.drawOneFx(ctx, f, t, sxf, syf, T, sc);
    }
  }

  private drawOneFx(ctx: CanvasRenderingContext2D, f: Fx, t: number, sxf: (v: number) => number, syf: (v: number) => number, T: number, sc: number) {
    const play = (key: string, x: number, y: number, size: number, progress = t) => {
      const img = this.sprites.effect(key);
      if (!img || progress > 1) return false;
      const cell = img.naturalHeight;
      const n = img.naturalWidth / cell;
      const frame = Math.min(n - 1, Math.floor(progress * n));
      const side = size * sc;
      ctx.drawImage(img, frame * cell, 0, cell, cell, Math.round(x-side/2), Math.round(y-side/2), side, side);
      return true;
    };
    switch (f.k) {
      case "p": {
        const age = t * f.dur * 0.001;
        const x = sxf(f.x + f.vx * age);
        const y = syf(f.y + f.vy * age + (f.grav ?? 0.9) * age * age * (f.glow ? 0.2 : 0.6));
        const s = f.size * sc * (1 - t * 0.6);
        ctx.globalAlpha = Math.max(0, 1 - t * t);
        if (f.glow) {
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = f.color;
          ctx.fillRect(x - s, y - s, s * 2, s * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(x - s * 0.4, y - s * 0.4, s * 0.8, s * 0.8);
          ctx.globalCompositeOperation = "source-over";
        } else {
          ctx.fillStyle = f.color;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
        break;
      }
      case "ring": {
        if (f.clip) play(f.clip, sxf(f.x), syf(f.y), Math.min(132, Math.max(48, f.r * 44)));
        const x = sxf(f.x);
        const y = syf(f.y);
        ctx.strokeStyle = f.color;
        ctx.globalAlpha = 1 - t;
        ctx.lineWidth = Math.max(1, 3 * sc * (1 - t));
        ctx.beginPath();
        ctx.ellipse(x, y, f.r * T * Math.min(1, t * 1.6), f.r * T * 0.55 * Math.min(1, t * 1.6), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      }
      case "bolt": {
        const end = f.pts[f.pts.length-1];
        if (end) play("bolt", sxf(end[0]), syf(end[1]), 96);
        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.globalCompositeOperation = "lighter";
        ctx.lineJoin = "round";
        for (const [w, c] of [[7 * sc, f.color], [3 * sc, "#ffffff"]] as [number, string][]) {
          ctx.strokeStyle = c;
          ctx.lineWidth = w;
          ctx.beginPath();
          f.pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(sxf(px), syf(py)) : ctx.lineTo(sxf(px), syf(py))));
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case "spike": {
        const x = sxf(f.x);
        const y = syf(f.y + 0.4);
        const imported = this.sprites.effect("spike");
        if (imported) {
          const cell = imported.naturalHeight;
          const frameCount = imported.naturalWidth / cell;
          const frame = Math.min(frameCount - 1, Math.floor(t * frameCount));
          const size = 72 * sc;
          ctx.drawImage(imported, frame * cell, 0, cell, cell, x-size/2, y-size*0.78, size, size);
          break;
        }
        const rise = t < 0.25 ? t / 0.25 : t > 0.8 ? (1 - t) / 0.2 : 1;
        const hgt = 22 * sc * rise;
        for (let i = -1; i <= 1; i++) {
          const bx = x + i * 7 * sc;
          const hh = hgt * (i === 0 ? 1 : 0.65);
          ctx.fillStyle = "#6a4a2a";
          ctx.beginPath();
          ctx.moveTo(bx - 5 * sc, y);
          ctx.lineTo(bx, y - hh);
          ctx.lineTo(bx + 5 * sc, y);
          ctx.fill();
          ctx.fillStyle = f.color;
          ctx.beginPath();
          ctx.moveTo(bx - 5 * sc, y);
          ctx.lineTo(bx, y - hh);
          ctx.lineTo(bx - 1 * sc, y);
          ctx.fill();
        }
        break;
      }
      case "log": {
        play("smoke", sxf(f.x), syf(f.y), 52, t * f.dur / 560);
        const alpha = t > 0.85 ? (1 - t) / 0.15 : 1;
        ctx.globalAlpha = alpha;
        ctx.drawImage(this.sprites.substitutionLog(), Math.round(sxf(f.x) - (CELL * sc) / 2), Math.round(syf(f.y + 0.5) - 29 * sc), CELL * sc, CELL * sc);
        ctx.globalAlpha = 1;
        break;
      }
      case "slash": {
        const v: [number, number][] = [[0, 1], [-1, 0], [1, 0], [0, -1]];
        const [dx, dy] = v[f.dir];
        if (play("wind", sxf(f.x + dx*t*3.2), syf(f.y + dy*t*3.2), 74)) break;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 3; i++) {
          const tt = Math.max(0, Math.min(1, t * 1.3 - i * 0.12));
          const cx = sxf(f.x + dx * tt * 3.2);
          const cy = syf(f.y + dy * tt * 3.2);
          ctx.strokeStyle = f.color;
          ctx.globalAlpha = (1 - tt) * 0.9;
          ctx.lineWidth = 3 * sc;
          const base = Math.atan2(dy, dx);
          ctx.beginPath();
          ctx.arc(cx, cy, (12 + i * 5) * sc, base - 1.1, base + 1.1);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case "text": {
        const x = sxf(f.x);
        const y = syf(f.y) - t * 34 * sc;
        ctx.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
        ctx.font = `${f.big ? 700 : 600} ${(f.big ? 17 : 13) * (sc / 2) + (f.big ? 4 : 2)}px "Pixelify Sans", monospace`;
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#10080a";
        ctx.strokeText(f.text, x, y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, x, y);
        ctx.globalAlpha = 1;
        break;
      }
    }
  }

  // ---------------------------------------------------------------------------------
  private lightSprite(color: string): Cv {
    let s = this.lightSprites.get(color);
    if (!s) {
      const [c, g] = mk(128, 128);
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, color);
      gr.addColorStop(0.45, color.replace("rgb(", "rgba(").replace(")", ",0.45)"));
      gr.addColorStop(1, color.replace("rgb(", "rgba(").replace(")", ",0)"));
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
      s = c;
      this.lightSprites.set(color, c);
    }
    return s;
  }

  private drawLighting(
    ctx: CanvasRenderingContext2D,
    sxf: (v: number) => number,
    syf: (v: number) => number,
    T: number,
    phase: number,
    night: number,
    realNow: number,
  ) {
    const eng = this.eng;
    const [ar, ag, ab] = ambientAt(phase);
    const lg = this.lctx;
    const lw = this.light.width;
    const lh = this.light.height;
    lg.globalCompositeOperation = "source-over";
    lg.globalAlpha = 1;
    lg.fillStyle = `rgb(${ar | 0},${ag | 0},${ab | 0})`;
    lg.fillRect(0, 0, lw, lh);
    lg.globalCompositeOperation = "lighter";
    const put = (wx: number, wy: number, radiusTiles: number, color: string, alpha: number) => {
      const x = sxf(wx);
      const y = syf(wy);
      const r = radiusTiles * T;
      if (x + r < 0 || y + r < 0 || x - r > this.W || y - r > this.H) return;
      lg.globalAlpha = Math.min(1, alpha);
      lg.drawImage(this.lightSprite(color), (x - r) / 2, (y - r) / 2, r, r);
    };
    const flick = 0.9 + Math.sin(realNow / 140) * 0.06 + Math.sin(realNow / 53) * 0.04;
    const warm = "rgb(255,176,90)";
    const k = 0.2 + night * 0.9;
    // lanternas
    for (const l of eng.world.lanterns) {
      put(l.x + 0.5, l.y - 0.2, 4.2, warm, k * flick);
    }
    for (const w of this.winLights) put(w.x, w.y, 2.4, "rgb(255,200,110)", 0.55 * night * flick);
    // jogador
    const pp = eng.renderPos(eng.p);
    put(pp.x + 0.5, pp.y + 0.4, 5.5, "rgb(255,214,160)", 0.18 + night * 0.5);
    // projéteis e efeitos brilhantes
    for (const pr of eng.projs) {
      const c = pr.color.startsWith("#") ? this.hexToRgbStr(pr.color) : pr.color;
      put(pr.x, pr.y, pr.kind === "fusion" ? 5 : 3, c, 0.9);
    }
    for (const f of eng.fx) {
      if (f.k === "ring" || f.k === "bolt") {
        const t = (eng.now - f.t0) / f.dur;
        if (t < 0 || t > 1) continue;
        if (f.k === "ring") put(f.x, f.y, f.r * 1.6, this.hexToRgbStr(f.color), (1 - t) * 0.8);
        else put(f.pts[f.pts.length - 1][0], f.pts[f.pts.length - 1][1], 3, "rgb(255,240,150)", (1 - t));
      }
    }
    lg.globalAlpha = 1;
    lg.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.light, 0, 0, this.W, this.H);
    ctx.restore();
    ctx.imageSmoothingEnabled = false;
    // brilho de lanternas por cima (bloom suave)
    if (night > 0.2) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const l of eng.world.lanterns) {
        const x = sxf(l.x + 0.5);
        const y = syf(l.y - 0.3);
        if (x < -80 || y < -80 || x > this.W + 80 || y > this.H + 80) continue;
        const r = 1.1 * T;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255,190,100,${0.45 * night * flick})`);
        g.addColorStop(1, "rgba(255,150,60,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.restore();
    }
  }

  private hexToRgbStr(hex: string): string {
    if (!hex.startsWith("#")) return hex;
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255})`;
  }

  // ---------------------------------------------------------------------------------
  // EFEITOS DE TELA POR REGIÃO
  private biomeOf(): string {
    const eng = this.eng;
    const w = eng.world;
    const p = eng.p;
    if (w.isUrban(p.x, p.y)) return "konoha";
    const f = w.fam(p.x, p.y);
    if (f === FAM.SNOW) return "snow";
    if (f === FAM.SAND) return "desert";
    const dOut = Math.max(URBAN.x0 - p.x, p.x - URBAN.x1, URBAN.y0 - p.y, p.y - URBAN.y1);
    const block = Math.floor(eng.dayPhase * 8); // blocos de 3h de jogo: o tempo muda sozinho
    const stormy = hash2(block, 7) % 100 < 40;
    if (f === FAM.STONE) return stormy ? "rain" : "dust";
    if (dOut < 40) return "forest";
    if (dOut < 110) return stormy && hash2(block, 9) % 2 === 0 ? "rain" : "road";
    return stormy ? "storm" : "wild";
  }

  private drawAmbientParticles(ctx: CanvasRenderingContext2D, dtReal: number, night: number, realNow: number) {
    const dt = dtReal / 1000;
    const sc = this.zoom;
    const W = this.W;
    const H = this.H;
    // troca suave de região: some o efeito antigo, aparece o novo
    if (realNow > this.fxCheckAt) {
      this.fxCheckAt = realNow + 600;
      this.fxTarget = this.biomeOf();
    }
    if (this.fxTarget !== this.fxMode) {
      this.fxFade -= dt * 1.4;
      if (this.fxFade <= 0) {
        this.fxMode = this.fxTarget;
        this.fxFade = 0;
        const cfg = FX_MODES[this.fxMode];
        for (const l of this.leaves) {
          l.c = cfg.colors[(Math.random() * cfg.colors.length) | 0];
          l.x = Math.random() * W;
          l.y = Math.random() * H;
        }
      }
    } else if (this.fxFade < 1) this.fxFade = Math.min(1, this.fxFade + dt * 1.1);
    const cfg = FX_MODES[this.fxMode];
    const fade = this.fxFade;
    const wind = Math.sin(realNow / 4000) * 20;
    const n = Math.min(this.leaves.length, cfg.n);

    for (let i = 0; i < n; i++) {
      const l = this.leaves[i];
      l.ph += dt * 2;
      ctx.save();
      ctx.globalAlpha = fade;
      switch (cfg.kind) {
        case "leaf": {
          l.x += (l.vx + wind) * dt * cfg.speed;
          l.y += l.vy * 0.8 * dt * cfg.speed;
          l.r += l.vr * dt;
          if (l.y > H + 20 || l.x > W + 40) this.respawn(l, true);
          ctx.translate(l.x + Math.sin(l.ph) * 10, l.y);
          ctx.rotate(l.r);
          ctx.fillStyle = l.c;
          const sz = l.s * (sc / 2);
          ctx.fillRect(-sz, -sz * 0.4, sz * 2, sz * 0.8);
          ctx.fillStyle = "rgba(255,255,255,0.18)";
          ctx.fillRect(-sz, -sz * 0.4, sz * 2, 1);
          break;
        }
        case "snow": {
          l.x += (wind * 0.3 + 6 + Math.sin(l.ph) * 6) * dt;
          l.y += l.vy * 1.3 * dt;
          if (l.y > H + 10 || l.x > W + 20) this.respawn(l, true);
          ctx.fillStyle = "rgba(255,255,255,0.88)";
          const sz = (l.s * 0.5 + 1) * (sc / 2);
          ctx.fillRect(l.x - sz / 2, l.y - sz / 2, sz, sz);
          break;
        }
        case "sand": {
          l.x += (150 + l.vx * 3 + wind * 3) * dt;
          l.y += (Math.sin(l.ph) * 14 + 6) * dt;
          if (l.x > W + 60) {
            l.x = -60;
            l.y = Math.random() * H;
          }
          ctx.strokeStyle = l.c;
          ctx.lineWidth = Math.max(1, sc * 0.6);
          ctx.beginPath();
          ctx.moveTo(l.x, l.y);
          ctx.lineTo(l.x - (14 + l.s * 5) * (sc / 2), l.y - 1);
          ctx.stroke();
          break;
        }
        case "rain": {
          const fast = cfg.speed;
          l.x += -60 * fast * dt;
          l.y += (520 + l.vy * 6) * fast * dt;
          if (l.y > H + 20 || l.x < -40) {
            l.y = -20 - Math.random() * 60;
            l.x = Math.random() * (W + 120);
          }
          ctx.strokeStyle = l.c;
          ctx.lineWidth = Math.max(1, sc * 0.55);
          ctx.beginPath();
          ctx.moveTo(l.x, l.y);
          ctx.lineTo(l.x + 5 * fast, l.y - (12 + l.s * 2) * (sc / 2));
          ctx.stroke();
          break;
        }
        case "mote": {
          l.x += (6 + wind * 0.5 + Math.sin(l.ph * 0.7) * 8) * dt;
          l.y += (Math.cos(l.ph * 0.5) * 5 - 2) * dt;
          if (l.x > W + 10) l.x = -10;
          if (l.x < -20) l.x = W + 10;
          if (l.y > H + 10) l.y = -10;
          if (l.y < -20) l.y = H + 10;
          ctx.fillStyle = l.c;
          const sz = (1 + l.s * 0.3) * (sc / 2);
          ctx.fillRect(l.x, l.y, sz, sz);
          break;
        }
      }
      ctx.restore();
    }

    // sol filtrado entre as árvores (floresta, de dia)
    if (cfg.rays && night < 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 4; i++) {
        const x = ((i * 0.27 + realNow / 90000) % 1.2) * W - W * 0.1;
        const gr = ctx.createLinearGradient(x, 0, x + W * 0.18, H);
        const a = (0.045 + 0.02 * Math.sin(realNow / 1700 + i * 2)) * fade * (1 - night);
        gr.addColorStop(0, `rgba(255,244,190,${a})`);
        gr.addColorStop(1, "rgba(255,244,190,0)");
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + W * 0.1, 0);
        ctx.lineTo(x + W * 0.32, H);
        ctx.lineTo(x + W * 0.16, H);
        ctx.fill();
      }
      ctx.restore();
    }
    // névoa
    if (cfg.fog) {
      for (let i = 0; i < 3; i++) {
        const fx = (((realNow / 60000 + i * 0.37) % 1.4) - 0.2) * W;
        const fy = H * (0.25 + i * 0.3);
        const gr = ctx.createRadialGradient(fx, fy, 0, fx, fy, W * 0.4);
        gr.addColorStop(0, cfg.fog.replace("A", String(0.16 * fade)));
        gr.addColorStop(1, cfg.fog.replace("A", "0"));
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, W, H);
      }
    }
    // tom da região
    if (cfg.tint) {
      ctx.fillStyle = cfg.tint.replace("A", String(cfg.tintA * fade));
      ctx.fillRect(0, 0, W, H);
    }
    // calor do deserto: faixas ondulantes
    if (cfg.haze) {
      ctx.save();
      ctx.globalAlpha = 0.06 * fade;
      ctx.fillStyle = "#ffe0a0";
      for (let y = 0; y < H; y += 26) {
        const off = Math.sin(realNow / 700 + y * 0.05) * 6;
        ctx.fillRect(off, y, W, 2);
      }
      ctx.restore();
    }
    // gelo nas bordas da tela
    if (cfg.frost) {
      const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
      gr.addColorStop(0, "rgba(200,230,255,0)");
      gr.addColorStop(1, `rgba(200,230,255,${0.38 * fade})`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    }
    // relâmpagos
    if (cfg.lightning) {
      if (realNow > this.nextBolt) {
        this.nextBolt = realNow + 4000 + Math.random() * 9000;
        this.lightning = 1;
      }
    }
    if (this.lightning > 0) {
      ctx.fillStyle = `rgba(220,230,255,${this.lightning * 0.45})`;
      ctx.fillRect(0, 0, W, H);
      this.lightning = Math.max(0, this.lightning - dt * 2.6);
    }
    // vagalumes (noite, regiões verdes)
    if (night > 0.35 && cfg.flies) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const f of this.flies) {
        const t = (realNow / 1000) * f.sp + f.ph;
        const x = ((f.x * W + Math.sin(t * 0.9) * 60 + Math.sin(t * 2.1) * 20) % W + W) % W;
        const y = ((f.y * H + Math.cos(t * 0.7) * 40 + Math.cos(t * 1.7) * 15) % H + H) % H;
        const a = (0.3 + 0.7 * Math.max(0, Math.sin(t * 2.4))) * night * fade;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 9 * (sc / 2));
        g.addColorStop(0, `rgba(210,255,120,${a})`);
        g.addColorStop(1, "rgba(180,255,90,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - 10, y - 10, 20, 20);
        ctx.fillStyle = `rgba(255,255,200,${a})`;
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      ctx.restore();
    }
  }

  private respawn(l: Leaf, top: boolean) {
    const nl = this.newLeaf(false);
    nl.x = Math.random() * this.W - 40;
    nl.c = l.c;
    if (!top) nl.y = Math.random() * this.H;
    Object.assign(l, nl);
  }

  // Olhos do personagem: Sharingan (vermelho) / Byakugan (lavanda)
  private drawDojutsuFx(ctx: CanvasRenderingContext2D, px: number, py: number, T: number, realNow: number) {
    const eng = this.eng;
    if (!eng.djActive) return;
    const dj = eng.dj;
    const fade = Math.min(1, eng.djRemaining / 1200);
    const W = this.W;
    const H = this.H;
    ctx.save();
    if (dj.id === "sharingan") {
      ctx.fillStyle = `rgba(150,0,18,${0.09 * fade})`;
      ctx.fillRect(0, 0, W, H);
      const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      gr.addColorStop(0, "rgba(120,0,10,0)");
      gr.addColorStop(1, `rgba(110,0,14,${0.5 * fade})`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
      const n = Math.min(3, 1 + eng.djStage);
      const R = T * 1.15;
      for (let i = 0; i < n; i++) {
        const a = realNow / 480 + (i * Math.PI * 2) / n;
        const x = px + Math.cos(a) * R;
        const y = py + T * 0.25 + Math.sin(a) * R * 0.45;
        ctx.globalAlpha = 0.95 * fade;
        ctx.fillStyle = "#ff2a3a";
        ctx.beginPath();
        ctx.arc(x, y, T * 0.17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0a0406";
        ctx.beginPath();
        ctx.arc(x, y, T * 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#0a0406";
        ctx.lineWidth = T * 0.07;
        ctx.beginPath();
        ctx.arc(x, y, T * 0.2, a + 0.6, a + 1.9);
        ctx.stroke();
      }
    } else if (dj.id === "byakugan") {
      ctx.fillStyle = `rgba(200,200,255,${0.07 * fade})`;
      ctx.fillRect(0, 0, W, H);
      const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.7);
      gr.addColorStop(0, "rgba(190,190,255,0)");
      gr.addColorStop(1, `rgba(190,190,255,${0.4 * fade})`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
      // veias do Byakugan nas bordas
      ctx.strokeStyle = `rgba(150,150,220,${0.35 * fade})`;
      ctx.lineWidth = 1;
      const cx = W / 2;
      const cy = H / 2;
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const r0 = Math.max(W, H) * 0.42;
        const r1 = r0 + 40 + ((i * 37) % 70);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0 * 1.2, cy + Math.sin(a) * r0 * 0.9);
        ctx.lineTo(cx + Math.cos(a) * r1 * 1.2, cy + Math.sin(a) * r1 * 0.9);
        ctx.stroke();
      }
      // pulso de chakra em volta do jogador (visão 360°)
      for (let k = 0; k < 2; k++) {
        const ph = ((realNow / 1600 + k * 0.5) % 1);
        ctx.globalAlpha = (1 - ph) * 0.55 * fade;
        ctx.strokeStyle = "#e4e4ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(px, py + T * 0.3, T * (0.8 + ph * 4.5), T * (0.4 + ph * 2.2), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Rinnegan / Tenseigan / Jōgan: tom e vinheta na cor da linhagem + marcas próprias
      const col = dj.color;
      const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      gr.addColorStop(0, "rgba(0,0,0,0)");
      gr.addColorStop(1, hexA(dj.color2, 0.55 * fade));
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = hexA(col, 0.06 * fade);
      ctx.fillRect(0, 0, W, H);
      if (dj.id === "rinnegan") {
        // ondulações concêntricas (anéis do Samsara)
        for (let k = 0; k < 4; k++) {
          const ph = (realNow / 2200 + k * 0.25) % 1;
          ctx.globalAlpha = (1 - ph) * 0.6 * fade;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(px, py + T * 0.3, T * (0.6 + ph * 5), T * (0.3 + ph * 2.5), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (dj.id === "tenseigan") {
        // faíscas de chakra lunar subindo
        ctx.fillStyle = col;
        for (let i = 0; i < 14; i++) {
          const t = (realNow / 1800 + i / 14) % 1;
          ctx.globalAlpha = (1 - t) * 0.8 * fade;
          const x = px + Math.sin(i * 7.3 + realNow / 900) * T * 1.1;
          const y = py + T * 0.4 - t * T * 2.6;
          ctx.fillRect(x, y, 3, 3);
        }
        ctx.globalAlpha = 0.35 * fade;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py - T * 0.1, T * (1.2 + Math.sin(realNow / 300) * 0.06), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Jōgan: linhas de fronteira (grade) e mira ao redor do jogador
        ctx.strokeStyle = col;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.22 * fade;
        for (let x = (realNow / 40) % 64; x < W; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, H);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.7 * fade;
        const r = T * 1.1;
        ctx.strokeRect(px - r, py - r * 0.8, r * 2, r * 1.6);
      }
    }
    ctx.restore();
  }

  private drawVignette(ctx: CanvasRenderingContext2D, night: number) {
    if (!this.vignette || this.vignette.width !== this.W || this.vignette.height !== this.H) {
      const [c, g] = mk(this.W, this.H);
      const gr = g.createRadialGradient(this.W / 2, this.H / 2, Math.min(this.W, this.H) * 0.38, this.W / 2, this.H / 2, Math.max(this.W, this.H) * 0.72);
      gr.addColorStop(0, "rgba(0,0,0,0)");
      gr.addColorStop(1, "rgba(3,4,12,0.78)");
      g.fillStyle = gr;
      g.fillRect(0, 0, this.W, this.H);
      this.vignette = c;
    }
    ctx.globalAlpha = 0.55 + night * 0.4;
    ctx.drawImage(this.vignette, 0, 0);
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------------
  private label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, size: number) {
    ctx.font = `${size}px "Pixelify Sans", monospace`;
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(8,6,14,0.95)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frac: number, color: string) {
    ctx.fillStyle = "rgba(8,6,14,0.9)";
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = "#3a1218";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, w * frac), h);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(x, y, Math.max(0, w * frac), Math.max(1, h / 3));
  }

  private drawLabels(ctx: CanvasRenderingContext2D, sxf: (v: number) => number, syf: (v: number) => number, T: number, realNow: number) {
    const eng = this.eng;
    const sc = this.zoom;
    const fs = 10 + sc * 1.6;
    const mission = missionAt(eng.save.run);
    // alvo
    const tgt = eng.target;
    if (tgt && tgt.dying === 0) {
      const rp = eng.renderPos(tgt);
      const cx = sxf(rp.x + 0.5);
      const cy = syf(rp.y + 1) - 2 * sc;
      ctx.save();
      ctx.strokeStyle = "#ff3a3a";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -realNow / 60;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 13 * sc, 5.5 * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const m of eng.monsters) {
      if (m.dying) continue;
      const rp = eng.renderPos(m);
      const cx = sxf(rp.x + 0.5);
      const height = this.sprites.monster(m.def.id).drawSize ?? CELL;
      const top = syf(rp.y+1) - (height+3)*sc;
      {
        const w = (m.elite ? 36 : 30) * sc;
        this.bar(ctx, cx - w / 2, top, w, 4 * sc, m.hp / m.hpMax, m.elite ? "#ffb02e" : "#e0364a");
        this.label(ctx, (m.elite ? "★ " : "") + m.def.name, cx, top - 4, m.elite ? "#ffd75a" : m === tgt ? "#ff9a9a" : "#e8d0d0", fs - 1);
      }
    }
    for (const n of eng.npcs) {
      const cx = sxf(n.x + 0.5);
      const top = syf(n.y+1) - ((this.sprites.npc(n.def.id).drawSize ?? CELL)+2)*sc;
      const near = Math.max(Math.abs(n.x - eng.p.x), Math.abs(n.y - eng.p.y)) <= 9;
      if (!near) continue;
      this.label(ctx, n.def.name, cx, top - 3, "#ffe08a", fs);
      const wantsTalk = mission.type === "talk" && mission.npc === n.def.id;
      if (wantsTalk || n.def.shop) {
        const bob = Math.sin(realNow / 260) * 3 * sc;
        this.label(ctx, wantsTalk ? "!" : "¥", cx, top - 16 * sc - bob, wantsTalk ? "#ffd23a" : "#7be0ff", fs + 8);
      }
    }
    // jogador
    const pp = eng.renderPos(eng.p);
    this.label(ctx, eng.save.name, sxf(pp.x + 0.5), syf(pp.y+1) - ((this.sprites.player(eng.save.look, eng.save.rank, eng.save.dojutsu ?? "nenhum").drawSize ?? CELL)+3)*sc, "#ffffff", fs);
    const w = 32 * sc;
    this.bar(ctx, sxf(pp.x + 0.5) - w / 2, syf(pp.y) - 2 * sc + 3, w, 3.2 * sc, eng.save.hp / eng.stats.hpMax, "#49d36a");
    void T;
  }

  // ---------------------------------------------------------------------------------
  // MINIMAPA
  private buildMinimap(): Cv {
    const w = this.eng.world;
    const [c, g] = mk(w.w, w.h);
    const img = g.createImageData(w.w, w.h);
    const famCol: Record<number, [number, number, number]> = {
      [FAM.VOID]: [4, 5, 10],
      [FAM.GRASS]: [62, 122, 52],
      [FAM.DIRT]: [168, 134, 88],
      [FAM.STONE]: [128, 124, 136],
      [FAM.WATER]: [36, 84, 168],
      [FAM.SAND]: [218, 196, 140],
      [FAM.SNOW]: [236, 244, 252],
      [FAM.WOOD]: [150, 104, 60],
      [FAM.BRICK]: [150, 80, 64],
      [FAM.LAVA]: [220, 80, 30],
    };
    const solCol: Record<number, [number, number, number]> = {
      [SOL.TREE]: [30, 78, 40],
      [SOL.HOUSE]: [120, 74, 56],
      [SOL.ROCK]: [88, 84, 96],
      [SOL.ROOF_CLAY]: [170, 90, 50],
      [SOL.ROOF_SLATE]: [70, 100, 120],
      [SOL.SANDSTONE]: [190, 160, 100],
    };
    for (let y = 0; y < w.h; y++) {
      for (let x = 0; x < w.w; x++) {
        const s = w.solid(x, y);
        const col = s !== SOL.NONE ? solCol[s] : famCol[w.fam(x, y)];
        const sh = 0.9 + w.shade(x, y) * 0.05;
        const o = (y * w.w + x) * 4;
        img.data[o] = col[0] * sh;
        img.data[o + 1] = col[1] * sh;
        img.data[o + 2] = col[2] * sh;
        img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // Mapa-múndi (painel "N"): arrastável/zoom, com vilas, zonas de caça e pontos de viagem
  drawWorldMap(target: HTMLCanvasElement, realNow: number, view: { x: number; y: number; k: number }, selId: string | null = null) {
    const eng = this.eng;
    const w = eng.world;
    const W = target.width;
    const H = target.height;
    const k = view.k;
    const g = target.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#05060a";
    g.fillRect(0, 0, W, H);
    const sx = (tx: number) => (tx - view.x) * k + W / 2;
    const sy = (ty: number) => (ty - view.y) * k + H / 2;
    g.drawImage(this.mini, 0, 0, w.w, w.h, sx(0), sy(0), w.w * k, w.h * k);
    const night = nightness(eng.dayPhase);
    if (night > 0.05) {
      g.fillStyle = `rgba(10,14,40,${night * 0.3})`;
      g.fillRect(0, 0, W, H);
    }
    g.lineJoin = "round";
    g.textAlign = "center";
    const text = (t: string, x: number, y: number, c: string, px = 12, bold = true) => {
      g.font = `${bold ? "700 " : ""}${px}px "Pixelify Sans", monospace`;
      g.lineWidth = 3;
      g.strokeStyle = "rgba(0,0,0,0.9)";
      g.strokeText(t, x, y);
      g.fillStyle = c;
      g.fillText(t, x, y);
    };
    // Konohagakure
    g.strokeStyle = "rgba(255,210,120,0.9)";
    g.lineWidth = 2;
    g.strokeRect(sx(URBAN.x0), sy(URBAN.y0), (URBAN.x1 - URBAN.x0) * k, (URBAN.y1 - URBAN.y0) * k);
    // áreas
    for (const l of w.locs) {
      const cx = sx(l.x);
      const cy = sy(l.y);
      g.beginPath();
      g.arc(cx, cy, l.r * k, 0, Math.PI * 2);
      g.fillStyle = l.kind === "vila" ? "rgba(120,255,160,0.10)" : "rgba(255,140,90,0.06)";
      g.fill();
      g.setLineDash(l.kind === "vila" ? [] : [5, 5]);
      g.strokeStyle = l.kind === "vila" ? "rgba(140,255,170,0.6)" : "rgba(255,170,120,0.35)";
      g.lineWidth = 1.2;
      g.stroke();
      g.setLineDash([]);
    }
    // monstros
    for (const m of eng.monsters) {
      if (m.dying) continue;
      g.fillStyle = m.elite ? "#ffd23a" : "#ff4a4a";
      const r = m.elite ? 3 : 1.8;
      g.fillRect(sx(m.x) - r, sy(m.y) - r, r * 2, r * 2);
    }
    // pontos de viagem e nomes
    for (const d of eng.travelDests) {
      const x = sx(d.x);
      const y = sy(d.y);
      if (x < -60 || y < -30 || x > W + 60 || y > H + 30) continue;
      const sel = d.id === selId;
      if (d.kind === "vila") {
        const r = d.major ? 8 : 6;
        g.beginPath();
        g.arc(x, y, r + (sel ? 3 : 0), 0, Math.PI * 2);
        g.fillStyle = "#ffd23a";
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = "#1a1000";
        g.stroke();
        text(d.id === "plaza" ? "Konohagakure" : d.label, x, y - r - 6, d.major ? "#ffe9a0" : "#d8f0d0", d.major ? 14 : 12);
      } else {
        g.save();
        g.translate(x, y);
        g.rotate(Math.PI / 4);
        const r = sel ? 6 : 4.5;
        g.fillStyle = "#7be0ff";
        g.strokeStyle = "#04121a";
        g.lineWidth = 1.5;
        g.fillRect(-r, -r, r * 2, r * 2);
        g.strokeRect(-r, -r, r * 2, r * 2);
        g.restore();
        if (k >= 1 || sel) text(d.label, x, y - 10, "#cfeaff", 11, false);
        if ((k >= 1.6 || sel) && d.lv) text(`Nv ${d.lv[0]}-${d.lv[1]}`, x, y + 17, "#ffd8a0", 10, false);
      }
      if (sel) {
        g.beginPath();
        g.arc(x, y, 15 + Math.sin(realNow / 200) * 2, 0, Math.PI * 2);
        g.strokeStyle = "#ffffff";
        g.lineWidth = 2;
        g.stroke();
      }
    }
    // jogador
    const pp = eng.renderPos(eng.p);
    const blink = Math.floor(realNow / 350) % 2 === 0;
    g.fillStyle = "#000";
    g.fillRect(sx(pp.x) - 6, sy(pp.y) - 6, 12, 12);
    g.fillStyle = blink ? "#ffffff" : "#ff5a3a";
    g.fillRect(sx(pp.x) - 4.5, sy(pp.y) - 4.5, 9, 9);
    text("Você", sx(pp.x), sy(pp.y) - 11, "#ffffff", 11);
  }

  drawMinimap(target: HTMLCanvasElement, radius: number, realNow: number) {
    const g = target.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    const eng = this.eng;
    const pp = eng.renderPos(eng.p);
    const size = target.width;
    const scale = size / (radius * 2);
    g.fillStyle = "#05060a";
    g.fillRect(0, 0, size, size);
    const sxm = pp.x + 0.5 - radius;
    const sym = pp.y + 0.5 - radius;
    g.drawImage(this.mini, sxm, sym, radius * 2, radius * 2, 0, 0, size, size);
    // noite escurece
    const night = nightness(eng.dayPhase);
    if (night > 0.05) {
      g.fillStyle = `rgba(10,14,40,${night * 0.45})`;
      g.fillRect(0, 0, size, size);
    }
    const dot = (wx: number, wy: number, color: string, r: number) => {
      const x = (wx + 0.5 - sxm) * scale;
      const y = (wy + 0.5 - sym) * scale;
      if (x < 0 || y < 0 || x > size || y > size) return;
      g.fillStyle = "#000";
      g.fillRect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2);
      g.fillStyle = color;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    for (const n of eng.npcs) dot(n.x, n.y, "#ffd23a", 2);
    for (const m of eng.monsters) if (!m.dying) dot(m.x, m.y, m.elite ? "#ffd23a" : "#ff4a4a", m.elite ? 2.5 : 1.5);
    const blink = Math.floor(realNow / 350) % 2 === 0;
    dot(pp.x, pp.y, blink ? "#ffffff" : "#7be0ff", 2.5);
  }
}

