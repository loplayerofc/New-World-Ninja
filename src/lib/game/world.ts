import { MONSTERS, type MonsterId } from "./constants";
import { WORLD_B64 } from "./worldData";
import { LOCATIONS, type Location } from "./locations";

// Famílias de chão e tipos de sólido (ver scripts/build-world.mjs)
export const FAM = { VOID: 0, GRASS: 1, DIRT: 2, STONE: 3, WATER: 4, SAND: 5, SNOW: 6, WOOD: 7, BRICK: 8, LAVA: 9 } as const;
export const SOL = { NONE: 0, TREE: 1, HOUSE: 2, ROCK: 3, ROOF_CLAY: 4, ROOF_SLATE: 5, SANDSTONE: 6 } as const;

export function hash2(x: number, y: number, salt = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export interface SpawnPoint {
  x: number;
  y: number;
  type: MonsterId;
  alive: boolean;
  respawnAt: number;
}

export interface ResolvedLoc extends Location {}

export interface PathStep {
  x: number;
  y: number;
}

// Konoha murada (retângulo da cidade no mapa local)
export const URBAN = { x0: 336, y0: 312, x1: 486, y1: 466 };
export const PLAZA = { x: 401, y: 400 };

const SCRATCH_R = 48;
const SCRATCH_W = SCRATCH_R * 2 + 1;
const stamp = new Uint32Array(SCRATCH_W * SCRATCH_W);
const prev = new Int32Array(SCRATCH_W * SCRATCH_W);
const queue = new Int32Array(SCRATCH_W * SCRATCH_W);
let stampGen = 0;

export class World {
  w: number;
  h: number;
  data: Uint8Array;
  walk: Uint8Array; // 1 = andável (terreno)
  reach: Uint8Array; // 1 = alcançável a partir da praça
  plaza = { x: PLAZA.x, y: PLAZA.y };
  spawns: SpawnPoint[] = [];
  locs: ResolvedLoc[] = [];
  lanterns: { x: number; y: number }[] = [];

  constructor(buf: ArrayBuffer) {
    const bytes = new Uint8Array(buf);
    const dv = new DataView(buf);
    const sig = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (sig !== "NTW1") throw new Error("mapa inválido");
    this.w = dv.getUint32(4, true);
    this.h = dv.getUint32(8, true);
    this.data = bytes.subarray(20);
    this.walk = new Uint8Array(this.w * this.h);
    for (let i = 0; i < this.w * this.h; i++) this.walk[i] = (this.data[i * 2] >> 6) & 1;
    this.reach = new Uint8Array(this.w * this.h);
    this.plaza = this.nearestWalkable(PLAZA.x, PLAZA.y, 20) ?? { x: PLAZA.x, y: PLAZA.y };
    this.resolveLocations();
    this.floodReach();
    this.buildLanterns();
    this.buildSpawns();
  }

  // Mapa real de Konoha (z7.bin → world.bin), embutido como texto (base64+zlib) e descompactado no navegador.
  static async load(): Promise<World> {
    const bin = Uint8Array.from(atob(WORLD_B64), (c) => c.charCodeAt(0));
    const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream("deflate"));
    const buf = await new Response(stream).arrayBuffer();
    return new World(buf);
  }

  /** Local nomeado que contém o ponto (vilas têm prioridade; depois a zona mais "central"). */
  locationAt(x: number, y: number): ResolvedLoc | null {
    let best: ResolvedLoc | null = null;
    let bs = 1;
    for (const l of this.locs) {
      const d = Math.hypot(x - l.x, y - l.y) / l.r;
      if (d >= 1) continue;
      const score = l.kind === "vila" ? d - 1 : d; // vilas vencem
      if (best === null || score < bs) {
        best = l;
        bs = score;
      }
    }
    return best;
  }

  zoneInfo(x: number, y: number): { name: string; hint: string } {
    if (this.isUrban(x, y)) {
      const near = Math.max(Math.abs(x - this.plaza.x), Math.abs(y - this.plaza.y)) <= 14;
      return near ? { name: "Praça de Konoha", hint: "Zona segura · NPCs e loja do Teuchi" } : { name: "Konohagakure", hint: "Cuidado com os ratos nos becos" };
    }
    const loc = this.locationAt(x, y);
    if (loc) return { name: loc.name, hint: `${loc.hint}${loc.kind === "zona" ? ` · nível ${loc.lv[0]}-${loc.lv[1]}` : ""}` };
    const f = this.fam(x, y);
    if (f === FAM.SNOW) return { name: "Montanhas Geladas", hint: "Frio intenso e lobos de gelo" };
    if (f === FAM.SAND) return { name: "Deserto", hint: "Terreno aberto e muito perigoso" };
    const dOut = Math.max(URBAN.x0 - x, x - URBAN.x1, URBAN.y0 - y, y - URBAN.y1);
    if (dOut < 45) return { name: "Arredores de Konoha", hint: "Ratos e lobos · saga 1" };
    if (dOut < 110) return { name: "Estrada dos Bandidos", hint: "Boxeadores e bandidos · saga 2" };
    return { name: "Terras Selvagens", hint: "Longe da vila. Leve poções." };
  }

  zoneAt(x: number, y: number): string {
    return this.zoneInfo(x, y).name;
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  idx(x: number, y: number): number {
    return y * this.w + x;
  }
  fam(x: number, y: number): number {
    return this.inBounds(x, y) ? this.data[(y * this.w + x) * 2] & 15 : FAM.WATER;
  }
  shade(x: number, y: number): number {
    return this.inBounds(x, y) ? (this.data[(y * this.w + x) * 2] >> 4) & 3 : 0;
  }
  hasObj(x: number, y: number): boolean {
    return this.inBounds(x, y) ? (this.data[(y * this.w + x) * 2] & 128) !== 0 : false;
  }
  solid(x: number, y: number): number {
    return this.inBounds(x, y) ? this.data[(y * this.w + x) * 2 + 1] & 15 : 0;
  }
  variant(x: number, y: number): number {
    return this.inBounds(x, y) ? (this.data[(y * this.w + x) * 2 + 1] >> 4) & 3 : 0;
  }
  isWalkable(x: number, y: number): boolean {
    return this.inBounds(x, y) && this.walk[y * this.w + x] === 1;
  }
  isReach(x: number, y: number): boolean {
    return this.inBounds(x, y) && this.reach[y * this.w + x] === 1;
  }
  isUrban(x: number, y: number): boolean {
    return x >= URBAN.x0 && x <= URBAN.x1 && y >= URBAN.y0 && y <= URBAN.y1;
  }
  isSnowy(x: number, y: number): boolean {
    return this.fam(x, y) === FAM.SNOW;
  }

  nearestWalkable(x: number, y: number, radius: number, reachOnly = false): { x: number; y: number } | null {
    for (let d = 0; d <= radius; d++) {
      for (let dy = -d; dy <= d; dy++) {
        for (let dx = -d; dx <= d; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
          const px = x + dx;
          const py = y + dy;
          if (!this.isWalkable(px, py)) continue;
          if (reachOnly && !this.isReach(px, py)) continue;
          return { x: px, y: py };
        }
      }
    }
    return null;
  }

  private resolveLocations() {
    for (const l of LOCATIONS) {
      const c = this.nearestWalkable(l.x, l.y, 40);
      if (c) this.locs.push({ ...l, x: c.x, y: c.y });
    }
  }

  // alcançável = a partir da praça + de cada vila/zona (ilhas só chegam por viagem rápida)
  private floodReach() {
    const { w, h } = this;
    const q = new Int32Array(w * h);
    let tail = 0;
    const seeds = [this.plaza, ...this.locs];
    for (const sd of seeds) {
      const st = this.idx(sd.x, sd.y);
      if (!this.walk[st] || this.reach[st]) continue;
      this.reach[st] = 1;
      let head = tail;
      q[tail++] = st;
      while (head < tail) {
        const c = q[head++];
        const cx = c % w;
        const cy = (c / w) | 0;
        const nb = [cx > 0 ? c - 1 : -1, cx < w - 1 ? c + 1 : -1, cy > 0 ? c - w : -1, cy < h - 1 ? c + w : -1];
        for (let k = 0; k < 4; k++) {
          const n = nb[k];
          if (n < 0 || this.reach[n] || !this.walk[n]) continue;
          this.reach[n] = 1;
          q[tail++] = n;
        }
      }
    }
  }

  private buildLanterns() {
    for (let y = URBAN.y0; y <= URBAN.y1; y++) {
      for (let x = URBAN.x0; x <= URBAN.x1; x++) {
        if (!this.isReach(x, y)) continue;
        if (hash2(x, y, 77) % 23 !== 0) continue;
        const nearHouse =
          this.solid(x, y - 1) === SOL.HOUSE || this.solid(x - 1, y) === SOL.HOUSE || this.solid(x + 1, y) === SOL.HOUSE;
        if (!nearHouse) continue;
        // não colar em outra lanterna
        let ok = true;
        for (const l of this.lanterns) {
          if (Math.abs(l.x - x) < 5 && Math.abs(l.y - y) < 5) {
            ok = false;
            break;
          }
        }
        if (ok) this.lanterns.push({ x, y });
      }
    }
  }

  // Acampamentos: grupos pequenos (3–5) separados por trechos vazios — bem menos monstros "espalhados".
  private buildSpawns() {
    const CELL = 40;
    const FALLBACK: { name: string; mobs: [MonsterId, number][]; density: number }[] = [
      { name: "arredores", mobs: [["wolf", 5], ["boxer", 2], ["mouse", 2]], density: 0.7 },
      { name: "estrada", mobs: [["boxer", 4], ["bandit", 5], ["wolf", 1]], density: 0.7 },
      { name: "selvagens", mobs: [["bandit", 3], ["rogue", 3], ["bear", 2], ["samurai", 2]], density: 0.7 },
      { name: "gelo", mobs: [["icewolf", 7], ["samurai", 3]], density: 0.7 },
    ];
    const pick = (mobs: [MonsterId, number][], r: number): MonsterId => {
      const total = mobs.reduce((a, [, wt]) => a + wt, 0);
      let t = r * total;
      for (const [id, wt] of mobs) {
        t -= wt;
        if (t <= 0) return id;
      }
      return mobs[0][0];
    };
    for (let cy = 0; cy < this.h; cy += CELL) {
      for (let cx = 0; cx < this.w; cx += CELL) {
        const hx = hash2(cx, cy, 11);
        const c = this.nearestWalkable(cx + (hx % CELL), cy + ((hx >>> 8) % CELL), 7, true);
        if (!c) continue;
        const dPlaza = Math.max(Math.abs(c.x - this.plaza.x), Math.abs(c.y - this.plaza.y));
        if (dPlaza < 20) continue;
        // vilas são zonas seguras
        const loc = this.locationAt(c.x, c.y);
        if (loc && loc.kind === "vila") continue;
        let mobs: [MonsterId, number][];
        let density: number;
        if (this.isUrban(c.x, c.y)) {
          if (dPlaza < 26) continue;
          mobs = [["mouse", 1]];
          density = 0.4;
        } else if (loc) {
          mobs = loc.mobs;
          density = 0.8 * (loc.density ?? 1);
        } else {
          const dOut = Math.max(URBAN.x0 - c.x, c.x - URBAN.x1, URBAN.y0 - c.y, c.y - URBAN.y1);
          const fb = this.fam(c.x, c.y) === FAM.SNOW ? FALLBACK[3] : dOut < 45 ? FALLBACK[0] : dOut < 110 ? FALLBACK[1] : FALLBACK[2];
          mobs = fb.mobs;
          density = fb.density;
        }
        if ((hash2(cx, cy, 19) % 1000) / 1000 > density) continue;
        const n = 3 + (hash2(cx, cy, 29) % 2);
        const used = new Set<number>();
        for (let k = 0; k < n; k++) {
          const hk = hash2(cx, cy, 100 + k);
          const q = this.nearestWalkable(c.x + ((hk % 9) - 4), c.y + (((hk >>> 6) % 9) - 4), 3, true);
          if (!q) continue;
          const key = q.y * this.w + q.x;
          if (used.has(key)) continue;
          used.add(key);
          const type = pick(mobs, (hash2(cx, cy, 200 + k) % 1000) / 1000);
          if (MONSTERS[type]) this.spawns.push({ x: q.x, y: q.y, type, alive: false, respawnAt: 0 });
        }
      }
    }
  }

  // BFS em 4 direções dentro de uma janela. stopDist: para ao chegar a essa distância (Chebyshev) do alvo.
  findPath(
    sx: number,
    sy: number,
    tx: number,
    ty: number,
    maxR: number,
    blocked?: (x: number, y: number) => boolean,
    stopDist = 0,
  ): PathStep[] | null {
    const R = Math.min(maxR, SCRATCH_R);
    const W = SCRATCH_W;
    if (Math.max(Math.abs(tx - sx), Math.abs(ty - sy)) > R) return null;
    if (Math.max(Math.abs(tx - sx), Math.abs(ty - sy)) <= stopDist) return [];
    stampGen++;
    const lx = (x: number) => x - sx + SCRATCH_R;
    const ly = (y: number) => y - sy + SCRATCH_R;
    let head = 0;
    let tail = 0;
    const s0 = ly(sy) * W + lx(sx);
    stamp[s0] = stampGen;
    prev[s0] = -1;
    queue[tail++] = s0;
    const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
    let found = -1;
    while (head < tail) {
      const c = queue[head++];
      const cx = (c % W) - SCRATCH_R + sx;
      const cy = ((c / W) | 0) - SCRATCH_R + sy;
      for (let k = 0; k < 8; k += 2) {
        const nx = cx + dirs[k];
        const ny = cy + dirs[k + 1];
        if (Math.abs(nx - sx) > R || Math.abs(ny - sy) > R) continue;
        const n = ly(ny) * W + lx(nx);
        if (stamp[n] === stampGen) continue;
        if (!this.isWalkable(nx, ny)) continue;
        if (blocked && blocked(nx, ny)) continue;
        stamp[n] = stampGen;
        prev[n] = c;
        if (Math.max(Math.abs(nx - tx), Math.abs(ny - ty)) <= stopDist) {
          found = n;
          head = tail; // encerra
          break;
        }
        queue[tail++] = n;
      }
    }
    if (found < 0) return null;
    const path: PathStep[] = [];
    let cur = found;
    while (cur !== s0 && cur >= 0) {
      path.push({ x: (cur % W) - SCRATCH_R + sx, y: ((cur / W) | 0) - SCRATCH_R + sy });
      cur = prev[cur];
    }
    path.reverse();
    return path;
  }
}
