import { missionAt } from "./constants";
import { CELL, TREE_H, TREE_W, TS, mk, type Atlas, type Cv } from "./art";
import type { Fx, GameEngine, Npc } from "./engine";
import type { SpriteBank } from "./sprites";
import { FAM, SOL, hash2 } from "./world";

const BLOCKS = new Set<number>([SOL.HOUSE, SOL.ROCK, SOL.ROOF_CLAY, SOL.ROOF_SLATE, SOL.SANDSTONE]);
const PRIO: Record<number, number> = { [FAM.SNOW]: 5, [FAM.GRASS]: 4, [FAM.DIRT]: 3, [FAM.SAND]: 2 };
const LAND = new Set<number>([FAM.GRASS, FAM.DIRT, FAM.SAND, FAM.SNOW, FAM.STONE, FAM.WOOD, FAM.BRICK]);
const NB: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// Cores ambiente por fase do dia (0 = meia-noite)
const AMBIENT: [number, [number, number, number]][] = [
  [0.0, [40, 50, 104]],
  [0.2, [58, 68, 122]],
  [0.27, [226, 150, 128]],
  [0.35, [255, 232, 204]],
  [0.5, [255, 255, 250]],
  [0.64, [255, 238, 204]],
  [0.72, [255, 158, 108]],
  [0.78, [116, 92, 156]],
  [0.86, [46, 56, 112]],
  [1.0, [40, 50, 104]],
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
    for (let i = 0; i < 46; i++) this.leaves.push(this.newLeaf(true));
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
    const night = nightness(phase);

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
    const T = this.tile;
    const sc = this.zoom;
    const now = eng.now;
    const out: { row: number; draw: (sx: (v: number) => number, sy: (v: number) => number) => void }[] = [];
    const ctx = this.ctx;

    const drawSprite = (
      sheet: Cv,
      dir: number,
      frame: number,
      wx: number,
      wy: number,
      sxf: (v: number) => number,
      syf: (v: number) => number,
      alpha = 1,
      flash = false,
      lift = 0,
    ) => {
      const cx = sxf(wx + 0.5);
      const feet = syf(wy + 1) + 1 * sc;
      // sombra
      ctx.fillStyle = `rgba(0,0,0,${0.32 * alpha})`;
      ctx.beginPath();
      ctx.ellipse(cx, feet - 2 * sc, 9 * sc, 3.6 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      const dw = CELL * sc;
      const dx = Math.round(cx - dw / 2);
      const dy = Math.round(feet - 31 * sc - lift);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sheet, frame * CELL, dir * CELL, CELL, CELL, dx, dy, dw, dw);
      if (flash) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.65 * alpha;
        ctx.drawImage(sheet, frame * CELL, dir * CELL, CELL, CELL, dx, dy, dw, dw);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.globalAlpha = 1;
    };

    // NPCs
    for (const n of eng.npcs) {
      const sheet = this.sprites.npc(n.def.id).canvas;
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
      const sheet = this.sprites.monster(m.def.id).canvas;
      let alpha = 1;
      if (m.dying > 0) alpha = Math.max(0, 1 - (now - m.dying) / 600);
      if (alpha <= 0) continue;
      out.push({
        row: Math.round(rp.y),
        draw: (sxf, syf) => {
          let frame = 0;
          if (now < m.atkUntil) frame = 3;
          else if (eng.isMoving(m)) frame = 1 + (Math.floor(now / 140) % 2);
          drawSprite(sheet, m.dir, frame, rp.x, rp.y, sxf, syf, alpha, now < m.flashUntil);
        },
      });
    }
    // jogador
    {
      const p = eng.p;
      const rp = eng.renderPos(p);
      const sheet = this.sprites.player(eng.save.look, eng.save.rank).canvas;
      out.push({
        row: Math.round(rp.y),
        draw: (sxf, syf) => {
          if (p.dead) {
            ctx.save();
            ctx.globalAlpha = 0.6;
          }
          let frame = 0;
          if (now < p.castUntil) frame = 3;
          else if (eng.isMoving(p)) frame = 1 + (Math.floor(now / 120) % 2);
          const inv = now < p.invulnUntil && Math.floor(now / 90) % 2 === 0;
          drawSprite(sheet, p.dir, frame, rp.x, rp.y, sxf, syf, p.dead ? 0.5 : inv ? 0.55 : 1);
          if (p.dead) ctx.restore();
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
      if (pr.kind === "kunai") {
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
        const alpha = t > 0.85 ? (1 - t) / 0.15 : 1;
        ctx.globalAlpha = alpha;
        ctx.drawImage(this.sprites.substitutionLog(), Math.round(sxf(f.x) - (CELL * sc) / 2), Math.round(syf(f.y + 0.5) - 29 * sc), CELL * sc, CELL * sc);
        ctx.globalAlpha = 1;
        break;
      }
      case "slash": {
        const v: [number, number][] = [[0, 1], [-1, 0], [1, 0], [0, -1]];
        const [dx, dy] = v[f.dir];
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

  private drawAmbientParticles(ctx: CanvasRenderingContext2D, dtReal: number, night: number, realNow: number) {
    const eng = this.eng;
    const dt = dtReal / 1000;
    const snowy = eng.world.fam(eng.p.x, eng.p.y) === FAM.SNOW;
    const sc = this.zoom;
    const wind = Math.sin(realNow / 4000) * 20;
    for (const l of this.leaves) {
      l.ph += dt * 2;
      l.x += (snowy ? wind * 0.3 + 6 : l.vx + wind) * dt;
      l.y += (snowy ? l.vy * 1.3 : l.vy * 0.8) * dt;
      l.r += l.vr * dt;
      if (l.y > this.H + 20 || l.x > this.W + 40) {
        const nl = this.newLeaf(false);
        nl.x = Math.random() * this.W - 40;
        Object.assign(l, nl);
      }
      const sway = Math.sin(l.ph) * 10;
      ctx.save();
      ctx.translate(l.x + sway, l.y);
      if (snowy) {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        const s = (l.s * 0.5 + 1) * (sc / 2);
        ctx.fillRect(-s / 2, -s / 2, s, s);
      } else {
        ctx.rotate(l.r);
        ctx.fillStyle = l.c;
        const s = l.s * (sc / 2);
        ctx.fillRect(-s, -s * 0.4, s * 2, s * 0.8);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(-s, -s * 0.4, s * 2, 1);
      }
      ctx.restore();
    }
    if (night > 0.35 && !snowy) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const f of this.flies) {
        const t = realNow / 1000 * f.sp + f.ph;
        const x = ((f.x * this.W + Math.sin(t * 0.9) * 60 + Math.sin(t * 2.1) * 20) % this.W + this.W) % this.W;
        const y = ((f.y * this.H + Math.cos(t * 0.7) * 40 + Math.cos(t * 1.7) * 15) % this.H + this.H) % this.H;
        const a = (0.3 + 0.7 * Math.max(0, Math.sin(t * 2.4))) * night;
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
      const top = syf(rp.y) - 3 * sc;
      const show = m === tgt || m.hp < m.hpMax;
      if (show) {
        const w = 30 * sc;
        this.bar(ctx, cx - w / 2, top, w, 4 * sc, m.hp / m.hpMax, "#e0364a");
        this.label(ctx, m.def.name, cx, top - 4, m === tgt ? "#ff9a9a" : "#e8d0d0", fs - 1);
      }
    }
    for (const n of eng.npcs) {
      const cx = sxf(n.x + 0.5);
      const top = syf(n.y) - 2 * sc;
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
    this.label(ctx, eng.save.name, sxf(pp.x + 0.5), syf(pp.y) - 3 * sc, "#ffffff", fs);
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
    for (const m of eng.monsters) if (!m.dying) dot(m.x, m.y, "#ff4a4a", 1.5);
    const blink = Math.floor(realNow / 350) % 2 === 0;
    dot(pp.x, pp.y, blink ? "#ffffff" : "#7be0ff", 2.5);
  }
}

