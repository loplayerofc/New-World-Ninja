import { MONSTERS, type MonsterId } from "./constants";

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
    this.floodReach();
    this.buildLanterns();
    this.buildSpawns();
  }

  static async load(url = "/world/world.bin"): Promise<World> {
    const res = await fetch(url);
    if (!res.ok) throw new Error("falha ao carregar o mapa");
    return new World(await res.arrayBuffer());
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

  private floodReach() {
    const { w, h } = this;
    const q = new Int32Array(w * h);
    let head = 0;
    let tail = 0;
    const start = this.idx(this.plaza.x, this.plaza.y);
    q[tail++] = start;
    this.reach[start] = 1;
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

  private buildSpawns() {
    const CELL = 8;
    for (let cy = 0; cy < this.h; cy += CELL) {
      for (let cx = 0; cx < this.w; cx += CELL) {
        const hx = hash2(cx, cy, 11);
        const x = cx + (hx % CELL);
        const y = cy + ((hx >>> 8) % CELL);
        if (!this.isReach(x, y)) continue;
        const dPlaza = Math.max(Math.abs(x - this.plaza.x), Math.abs(y - this.plaza.y));
        if (dPlaza < 14) continue;
        const r = (hash2(cx, cy, 23) % 1000) / 1000;
        const r2 = (hash2(cx, cy, 31) % 1000) / 1000;
        let type: MonsterId | null = null;
        if (this.fam(x, y) === FAM.SNOW || this.fam(x + 3, y) === FAM.SNOW) {
          if (r < 0.3) type = r2 < 0.7 ? "icewolf" : "samurai";
        } else if (this.isUrban(x, y)) {
          const dIn = Math.min(x - URBAN.x0, URBAN.x1 - x, y - URBAN.y0, URBAN.y1 - y);
          if (dIn > 14) {
            if (r < 0.14) type = "mouse";
          } else if (r < 0.3) {
            type = r2 < 0.55 ? "mouse" : "wolf";
          }
        } else {
          const dOut = Math.max(URBAN.x0 - x, x - URBAN.x1, URBAN.y0 - y, y - URBAN.y1);
          const cold = this.fam(x, y) === FAM.STONE || this.fam(x, y) === FAM.SNOW;
          if (r < 0.32) {
            // a região nevada do mapa é uma ilha; lobos de gelo vivem nas montanhas e rochedos alcançáveis
            if (dOut >= 70 && cold && r2 < 0.7) type = "icewolf";
            else if (dOut < 45) type = r2 < 0.6 ? "wolf" : "boxer";
            else if (dOut < 110) type = r2 < 0.4 ? "boxer" : "bandit";
            else type = r2 < 0.5 ? "bandit" : "samurai";
          }
        }
        if (type) this.spawns.push({ x, y, type, alive: false, respawnAt: 0 });
      }
    }
    // sanidade: tipos válidos
    this.spawns = this.spawns.filter((s) => MONSTERS[s.type]);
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
